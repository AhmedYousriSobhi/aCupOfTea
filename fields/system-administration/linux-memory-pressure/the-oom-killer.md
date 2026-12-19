
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-memory-pressure/">Linux Memory Pressure</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-memory-pressure/the-oom-killer">📍 Find in the palace</a></nav>

# The OOM Killer: Who Gets Thrown Overboard, and Why So Late

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 11 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [How Linux Reclaims Memory: Cache, Swap and the Two Kinds of Stall](/fields/system-administration/linux-memory-pressure/how-linux-reclaims-memory.md)

</div>


> **Part 3 of the [Linux Memory Pressure series](/fields/system-administration/linux-memory-pressure/README.md).** When reclaim can't free another page, the kernel kills a process. It will tell you which one in `dmesg`, but never why that one, and rarely early enough. By the end you'll be able to predict the victim, protect or sacrifice a process on purpose, and explain why the kernel is the *last* line of defence, not the first.

---

## The overloaded ship

![Comic panel. Rain over a cargo ship riding low in rough waves, loaded with crates, the biggest labelled DB. The captain, in a dark cap, says: heavy? Yes. Throw? Not yet.](images/ship-storm.svg ':class=story-sketch')

A cargo ship is caught in a storm, riding too low. The captain will not throw cargo overboard while the ship is merely heavy. She waits until water is coming over the deck and nothing else can be done. Then she picks the crate that frees the most weight and sends it into the sea.

![Comic panel. Water washes over the ship. The biggest crate, labelled 8 GiB, flies overboard towards a splash, while a small crate labelled -900 stays safe on deck. In a lifeboat in front, Ari points a finger up and says: biggest goes, not guiltiest.](images/ship-overboard.svg ':class=story-sketch')

Two things about this are true of the Linux OOM killer too:

1. It is a **last resort**. It only fires after everything else, including all the reclaim from the previous pages, has failed.
2. It picks the **heaviest crate**, with a way for the crates to wear labels like "medical supplies: do not throw".

| Ship | Linux machine |
|------|---------------|
| Water over the deck | An allocation that reclaim cannot satisfy |
| The captain | The kernel's OOM killer |
| A crate | A process |
| Weight of the crate | Memory the process holds (RSS plus swap and page tables) |

RSS is the RAM a process holds right now; page tables are the kernel's map from the process's addresses to real pages.

**In one line:** the captain throws only when water is over the deck, and picks the heaviest crate unless a label says otherwise.
| The label on the crate | `oom_score_adj` |

---

## When the kernel decides it is out of memory

It does not trigger on "memory is low". It triggers on a **failure**:

1. A program asks for a page.
2. There isn't one, so the kernel tries direct reclaim ([part 1](/fields/system-administration/linux-memory-pressure/how-linux-reclaims-memory.md): the program clears pages itself), and compaction (moving pages around to make a free block), repeating several times.
3. Still nothing. Only now it calls the OOM killer.

<details class="callout note hint">
<summary>Quick hint: Why promise memory you don't have?</summary>

Programs often ask for more memory than they ever touch: a big buffer just in case, a forked child that never writes. Handing over real pages for all of it would waste RAM, so the kernel hands out promises and supplies a page only when it is first used. That bet is **overcommit**, and it usually pays.

</details>

Because of memory **<span class="echo" tabindex="0" data-echo="the kernel promises memory and supplies a real page only when it is first touched, so malloc almost always succeeds">overcommit</span>** (`vm.overcommit_memory`, default 0), a program's `malloc` almost always *succeeds*: the kernel promises memory without handing over real pages until each page is first touched.

The bill arrives at touch time, which is why a program can crash with an OOM kill in the middle of an ordinary loop, long after the allocation call that "worked".

**In one line:** the OOM killer runs on a failed page request after reclaim gave up, not on "memory is low".

---

## How the victim is chosen

For every candidate process the kernel computes a **badness** score. The base is how much real memory it holds:

$$\text{points} = \text{RSS} + \text{swap used} + \text{page-table pages}$$

and that is scaled to a number from 0 to 1000 by the share of the machine's memory it represents. A process holding half of all RAM scores about 500. Then the label is added:

$$\text{oom\_score} = \frac{\text{points} \times 1000}{\text{total pages}} + \text{oom\_score\_adj}$$

"Total pages" is the memory the process is *allowed* to use: RAM plus swap on the whole machine, or the cgroup's limit inside a cgroup (so the same process scores higher in a small cgroup). The proc(5) man pages describe it as an estimate of memory and swap use relative to allowed memory.

The process with the **highest** score is killed. Its memory is released quickly by a helper (the *OOM reaper*), so the system recovers without waiting for the victim to finish exiting.

Notes that explain real surprises:

- It's the **biggest**, not the **guilty**. A small leaky service filled the machine, but a large database holding more RAM scores higher and gets killed instead.
- Memory is counted *per process*. Ten workers at 1 GiB each score lower than one process at 8 GiB, even though together they use more.
- You can read any process's current score in `/proc/<pid>/oom_score`.

**In one line:** score = share of allowed memory held (0 to 1000) + `oom_score_adj`; the highest score goes overboard.

---

## Try it before you scroll

☕ Grab a pen. On a 16 GiB machine that has run out of memory:

| Process | RSS | `oom_score_adj` |
|---------|-----|-----------------|
| A: database | 8 GiB | 0 |
| B: a rescue daemon | 0.05 GiB | -900 |
| C: a build job | 5 GiB | 0 |
| D: a browser | 3 GiB | +500 |

Which process is killed first?

Got your answer? Scroll on.

Answer: the **browser (D)**. The scores are roughly A: 500, B: -897, C: 312, D: about 690 (3 GiB is 188 on its own, plus 500). Even though it is the smallest of the big three, its label of +500 pushes it to the top. The rescue daemon, at -900, is nearly untouchable. Labels, not just size, decide.

![The quiz as crates on a ship. Each crate's weight is the memory it holds as a share of 16 GiB: database A 500 points, rescue daemon B 3, build job C 312, browser D 188. The oom_score_adj labels are then added, B -900 and D +500, giving A 500, B -897, C 312 and D about 690, so the browser goes overboard.](images/oom-captains-choice.svg)

*Weight first, then the label. The +500 label throws the browser over before the much heavier database.*

---

## Shielding and sacrificing: oom_score_adj

`oom_score_adj` is a number from **-1000 to +1000** written to `/proc/<pid>/oom_score_adj`.

| Value | Effect |
|-------|--------|
| `-1000` | **Never kill.** The process is exempt (its badness score is always 0). Use sparingly: if it leaks, the kernel has nothing else left to sacrifice |
| `-900` | Very strongly protected, but not exempt. The usual choice for something that must survive |
| `0` | Default: judged on size alone |
| `+500` to `+1000` | Prefer to kill this first. Good for disposable batch work |

<details class="callout tip hint ari">
<summary>Ari's rule: shield with -900, never -1000</summary>

`-1000` exempts a process entirely, so if it leaks the kernel has nothing left to sacrifice. `-900` makes it a victim of <span class="echo" tabindex="0" data-echo="the OOM killer only fires after everything else, including all the reclaim, has failed">last resort</span>: almost anything else dies first, but a real bug can still be stopped.

</details>

The rule that matters for permissions: **an ordinary user can raise the value of their own processes**. Lowering it below the value the process started with, which is what shields it, needs `CAP_SYS_RESOURCE`, which in practice means root.

<details class="callout note hint">
<summary>Quick hint: What is a capability?</summary>

Root used to be all or nothing. Linux splits root's powers into named pieces, **capabilities**, so a program can be given one power without the rest. `CAP_SYS_RESOURCE` is the one for going past resource limits. Root holds them all, which is why "needs a capability" usually means "needs root".

</details>

- **Source:** this rule is from the kernel source, `fs/proc/base.c`, not from the man pages, which don't spell it out.
- **Tested** as an ordinary user on Linux 5.15: raising to 100, then lowering to 50 and back to the starting 0, worked; lowering to -100 failed with `Permission denied`.

This is the same shape as `RLIMIT_MEMLOCK` from [part 5](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md), the limit on how much memory a program may lock in RAM: protection from the machine's limits is rationed to privileged code.

In systemd you don't write the file yourself:

```ini
[Service]
OOMScoreAdjust=-900          # shield this service
# OOMScoreAdjust=500         # or: sacrifice it first
```

Locking a program in RAM (part 5) keeps it from being *slow* under pressure. A low `oom_score_adj` keeps it from being *killed*. A rescuer needs both, and they are separate settings.

**In one line:** anyone can volunteer their own process to go first; only root can shield one.

---

## A smaller ship: OOM inside a cgroup

A cgroup with a hard `memory.max` has its own, smaller ship. When the group tries to go past its cap and reclaim inside it fails, the kernel runs an OOM kill **within that cgroup only**, and the rest of the machine is untouched. The kernel's log says so: `Memory cgroup out of memory`, and in the constraint line `CONSTRAINT_MEMCG`.

Two files in the group show what happened:

| File | What it tells you |
|------|-------------------|
| `memory.events` | Counters: how often `max` was hit, how many times `oom` fired, how many processes were killed (`oom_kill`) |
| `memory.oom.group` | If set to `1`, an OOM kill takes down **the whole group** together, instead of one process. Right for a container that is useless once any part dies |

![A cgroup as a small boat beside the host ship. One process goes over the boat's memory.max line and is killed inside that group only, logged as Memory cgroup out of memory and CONSTRAINT_MEMCG, while the host is untouched. With memory.oom.group set to 1, the whole group goes together.](images/oom-smaller-ship.svg)

*The small boat sinks alone. `memory.oom.group` decides whether one crate goes or the whole boat.*

This is why a container is "OOM-killed" with the host looking healthy: its ship was small, and it sank on its own. The files are covered in [part 4](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md).

**In one line:** a cgroup at its `memory.max` gets its own OOM kill, and `memory.events` counts it.

---

## Why the kernel is late, and who acts earlier

The kernel OOM killer only runs when reclaim *fails outright*. But think of thrashing, from part 1: when the pages programs use don't fit in RAM, a page is evicted, needed straight back, and evicted again.

A machine can spend minutes swapping the same pages in and out, where every allocation technically **succeeds**, slowly. The OOM killer never fires, and the machine is unusable. People then power-cycle it, which is worse than a kill.

![A timeline of how responsive the machine is. Pressure rises and it slows, where a userspace killer watching PSI can act. Then thrashing: the machine is unusable for what can be minutes, yet every allocation still succeeds. Only when an allocation finally fails does the kernel OOM killer act.](images/oom-why-late.svg)

*The kernel waits for a failure; a userspace killer acts on time lost. The curve shows the idea, not measured values.*

That gap, from "unusable" to "kernel notices", is why userspace killers exist. They watch pressure ([part 2](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md)) and act early, on purpose, and on a chosen victim:

| | Kernel OOM killer | Userspace killer (systemd-oomd, earlyoom, your own rescuer) |
|-|-------------------|--------------------------------------------------------------|
| Trigger | An allocation failed after reclaim | Pressure stays high, or available memory is low |
| Timing | Last resort, can be minutes late | Early, while the machine still works |
| Victim | Biggest score | Chosen by policy: a whole cgroup, a low-priority job |
| Gentler options | None, it kills | Can throttle, freeze or pause first |
| Needs memory to act? | It's the kernel | **Yes**, which is the reason for memory locking |

Note the last row. The userspace killer is the program whose pages could have been swapped out.

It is the tow truck from [part 5](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md): a rescuer that sat idle, got its pages swapped out, and has to wait for them in the very jam it was meant to clear.
systemd adds a policy setting: `OOMPolicy=` decides what happens to a *service* when one of its processes is OOM-killed (`stop` the whole service, `kill` it, or `continue`), and `ManagedOOMMemoryPressure=kill` opts a cgroup into `systemd-oomd`.

**In one line:** the kernel acts on failure, often minutes late; a userspace killer acts on pressure, early, and must keep itself in RAM to do it.

---

## Read the crime scene

When something was killed, the kernel writes a report. Read it with:

<details class="callout note hint">
<summary>Quick hint: Where does the kernel write?</summary>

The kernel has no terminal of its own, so it writes its messages into a buffer in memory, the **kernel log**. `dmesg` reads that buffer directly; `journalctl -k` reads the copy systemd's journal keeps, which survives the buffer filling up. Both show the same OOM report.

</details>

```bash
# Search the kernel log for OOM killer messages (-i ignore case, -E regex).
journalctl -k | grep -i -E "out of memory|oom-kill|killed process"
dmesg -T | grep -i -E "out of memory|oom-kill|killed process"
```

You'll see lines like `Out of memory: Killed process 1234 (python) ... anon-rss: ...`, a table of every process's memory at that moment, and the constraint (`CONSTRAINT_NONE` for the whole machine, `CONSTRAINT_MEMCG` for a cgroup).

To see how exposed a process is right now:

```bash
cat /proc/<pid>/oom_score          # its current badness
cat /proc/<pid>/oom_score_adj      # its label
cat /sys/fs/cgroup/<group>/memory.events    # oom, oom_kill counts for a cgroup
```

**Takeaway:** the kernel kills only after reclaim has failed, picks the process holding the most memory adjusted by `oom_score_adj`, and often acts long after the machine became unusable; so shield what must survive with a low `oom_score_adj`, and use a userspace killer on pressure for the early, gentler action.

The kernel's tool is a blunt kill. The cgroup files give you gentler levers, such as throttling, asking a group to give memory back, freezing it. That's [part 4](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md).

## References
- [Linux kernel docs: Out of memory management](https://www.kernel.org/doc/html/latest/admin-guide/mm/concepts.html#oom-killer)
- [proc(5): oom_score, oom_score_adj](https://man7.org/linux/man-pages/man5/proc.5.html)
- [Linux kernel docs: Control Group v2, memory.events and memory.oom.group](https://www.kernel.org/doc/html/latest/admin-guide/cgroup-v2.html#memory)
- [systemd.exec(5): OOMScoreAdjust](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html) and [systemd.service(5): OOMPolicy](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [cgroup v2 Memory Control: The Levers Between Doing Nothing and Killing](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md) — The memory files of a cgroup v2 group, from protection (min, low) to throttling (high) to the hard cap (max), plus the active levers: reclaim, freeze and kill, and why they need privilege.
- [Making a Rescuer Survive: CPU, Protection and a Checklist](/fields/system-administration/linux-memory-pressure/rescuer-checklist.md) — Beyond memory locking, what keeps an emergency program running under load - real-time priority, an OOM shield, restart and watchdog - and one checklist that ties all six pages together.
- [Pressure Stall Information: Measuring Time Lost, Not Bytes Left](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md) — How to read /proc/pressure/memory, why the share of time tasks spend stalled is a better alarm than free bytes, and how to get woken by the kernel the moment a threshold is crossed.
- [The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early](/fields/system-administration/cluster-reliability-journey.md) — A field told as a role, from one sick node eating a queue through health checks, memory pressure and failing GPUs to safe automatic action, and where it branches.
- [Three of Four Exited Zero: Memory Bugs in C and the Tools That Catch Them](/programming/operating-system/memory-bugs.md) — Segfaults, leaks, buffer overflows and use after free in C, what each does when run, and which of GCC, Clang, ASan and Valgrind catches it, with real output.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [cgroup v2 Memory Control: The Levers Between Doing Nothing and Killing](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md) — The memory files of a cgroup v2 group, from protection (min, low) to throttling (high) to the hard cap (max), plus the active levers: reclaim, freeze and kill, and why they need privilege.
- [Glossary](/references/glossary.md) — Short definitions of the acronyms used across the pages (GPU, MPI, NUMA, RDMA, QoS and more), each with a pointer to the page that explains it properly.
- [How Linux Reclaims Memory: Cache, Swap and the Two Kinds of Stall](/fields/system-administration/linux-memory-pressure/how-linux-reclaims-memory.md) — Why free memory near zero is normal, which pages the kernel can drop for free and which need swap, how kswapd and direct reclaim differ, and why the second one is where programs stall.
- [Making a Rescuer Survive: CPU, Protection and a Checklist](/fields/system-administration/linux-memory-pressure/rescuer-checklist.md) — Beyond memory locking, what keeps an emergency program running under load - real-time priority, an OOM shield, restart and watchdog - and one checklist that ties all six pages together.
- [Pressure Stall Information: Measuring Time Lost, Not Bytes Left](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md) — How to read /proc/pressure/memory, why the share of time tasks spend stalled is a better alarm than free bytes, and how to get woken by the kernel the moment a threshold is crossed.
- [The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early](/fields/system-administration/cluster-reliability-journey.md) — A field told as a role, from one sick node eating a queue through health checks, memory pressure and failing GPUs to safe automatic action, and where it branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.
- [Three of Four Exited Zero: Memory Bugs in C and the Tools That Catch Them](/programming/operating-system/memory-bugs.md) — Segfaults, leaks, buffer overflows and use after free in C, what each does when run, and which of GCC, Clang, ASan and Valgrind catches it, with real output.

</div>
