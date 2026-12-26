
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-memory-pressure/">Linux Memory Pressure</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control">📍 Find in the palace</a></nav>

# cgroup v2 Memory Control: The Levers Between Doing Nothing and Killing

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 15 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [How Linux Reclaims Memory: Cache, Swap and the Two Kinds of Stall](/fields/system-administration/linux-memory-pressure/how-linux-reclaims-memory.md)  ·  **Read next:** [Making a Rescuer Survive: CPU, Protection and a Checklist](/fields/system-administration/linux-memory-pressure/rescuer-checklist.md)

</div>


> **Part 4 of the [Linux Memory Pressure series](/fields/system-administration/linux-memory-pressure/README.md).** Detection ([part 2](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md)) is only half a rescuer. The other half is a set of levers it can pull, and cgroups have a surprisingly fine one for every stage, from "slow this group down" to "remove it". By the end you'll know what each memory file does, in which order you'd pull them, and which ones an ordinary user can't touch.

---

## The hotel with a group booking

![Comic panel. At the hotel front desk, Ari, the manager, points at a wall panel of four dials labelled min, low, high and max, the controls for one conference booking, and says: four dials, one group.](images/hotel-booking.svg ':class=story-sketch')

A conference books a block of rooms in a busy hotel. The manager has a set of controls for that one group, and they escalate:

1. **Guaranteed rooms**: "these 20 are theirs; nobody else may be given them."
2. **Preferred rooms**: "we'll try to keep these 30 free for them, but in an emergency we may need them back."
3. **Slow check-in**: past 50 rooms, each extra guest is made to wait at the desk.
4. **No more rooms**: past 60, the desk turns people away, and if the group insists, someone is asked to leave.

![Comic panel. Three big buttons in a row: reclaim in green, freeze in blue, and kill in red under a glass guard. Ari points at the reclaim button and says: gentlest button first. Always.](images/hotel-levers.svg ':class=story-sketch')

Beyond the booking, the manager can also act directly: ask the group to give some rooms back, send everyone to their rooms and shut the doors (nobody leaves or arrives), or clear the whole block.

That list is the memory controller of <span class="echo" tabindex="0" data-echo="a control group: a set of processes the kernel accounts for and limits together">cgroup</span> v2, almost one for one.

| Hotel | cgroup v2 file |
|-------|----------------|
| Guaranteed rooms | `memory.min` |
| Preferred rooms | `memory.low` |
| Slow check-in | `memory.high` |
| No more rooms | `memory.max` |
| Ask them to give rooms back | `memory.reclaim` |
| Shut the doors | `cgroup.freeze` |
| Clear the block | `cgroup.kill` |

**Carry forward:** four standing rules (min, low, high, max) and three on-demand actions (reclaim, freeze, kill).

---

## What a cgroup is, in one paragraph

A **control group** is a set of processes that the kernel accounts for and limits together.

On modern systems with <span class="echo" tabindex="0" data-echo="a control group: a set of processes the kernel accounts for and limits together">cgroup</span> v2 there's a single tree under `/sys/fs/cgroup`. Each systemd service, user session and container is a directory in it. The files in that directory are both the measurements (`memory.current`, `memory.pressure`) and the controls.

You change a limit by writing a number to a file. There is no special API. If you can `echo`, you can manage memory.

<details class="callout note hint">
<summary>Quick hint: Slice, service, scope?</summary>

systemd names the folders by what they hold. A **service** is one daemon it started, such as `sshd.service`. A **scope** is a group of processes started some other way, such as a container or a `systemd-run --scope` command. A **slice** is a folder that holds others, such as `user.slice` for every login session.

</details>

![The cgroup v2 tree under /sys/fs/cgroup: system.slice holds sshd.service and a docker container scope, user.slice holds user-1000.slice. Opening the container's directory shows files to read, memory.current and memory.pressure, and files to write, memory.high and memory.max; echo 300M > memory.max sets the limit, which reads back as 314572800 bytes.](images/cgroup-tree.svg)

*One tree, one folder per service, session and container. Read some files, write others.*

---

## The four limit files

All values are in bytes (or the word `max` for "no limit"). Think of them as four lines on a ruler, from protection to hard stop.

| File | Name | What the kernel does | Never OOM-kills? |
|------|------|----------------------|------------------|
| `memory.min` | Hard protection | Memory below this is **not reclaimed**, even under pressure | n/a |
| `memory.low` | Soft protection | Memory below this is reclaimed **only if nothing unprotected is left** | n/a |
| `memory.high` | Throttle | Above this, the group is put under heavy reclaim pressure and its tasks are **slowed down** | **Yes: it never kills** |
| `memory.max` | Hard limit | Above this, the group runs OOM handling and a process in it is **killed** | No, this is the kill |

![A hotel tower for one cgroup whose floors light up as it uses memory: guaranteed rooms below memory.min are never reclaimed, preferred rooms up to memory.low are reclaimed last, ordinary rooms are reclaimed as usual, slow check-in up to memory.high and memory.max slows the group but never kills it, and past memory.max a process is OOM-killed. The memory.current marker stalls in the slow zone.](images/cgroup-limits-ruler.svg)

*Four lines on one tower: protection at the bottom, the penalty at the top. Only crossing `memory.max` kills.*

Two pieces of fine print on that table, both learned the hard way by somebody:

- **`memory.min` is not absolute.** The kernel docs say that if there is no unprotected reclaimable memory left, the [OOM](/references/glossary?id=oom "Out Of Memory: The moment a machine or container has no memory left; Linux then kills a process, the OOM killer.") killer is invoked anyway. "Guaranteed" means "last to go", not "untouchable".
- **`memory.low` is capped by the `memory.low` of the group's ancestors.** Protecting one service while its parent <span class="echo" tabindex="0" data-echo="a folder that holds other groups">slice</span> has none protects little. Protection has to run all the way up the tree.

The distinction people trip on is **`high` versus `max`**:

- `memory.high` is a speed limit. The group can go over it, but every allocation past the line turns into forced reclaim and sleeping, so it runs slower and slower. It cannot kill anything.
- `memory.max` is a wall. There the OOM killer ([part 3](/fields/system-administration/linux-memory-pressure/the-oom-killer.md)) is invoked inside the group.

Setting `memory.high` a bit below `memory.max` gives a working group a warning zone: it slows down *before* it dies, and the <span class="echo" tabindex="0" data-echo="a control group: a set of processes the kernel accounts for and limits together">cgroup</span>'s `memory.pressure` ([part 2](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md)) rises as a signal that you could see.

**Carry forward:** `min` and `low` protect, `high` slows and never kills, `max` kills.

### When the speed limit turns into a parking lot

This is my favourite trap in the whole controller, because it follows straight from one fact you already know.

`memory.high` doesn't free anything. All it does is make the group **reclaim** its own pages before it may grab new ones. Past the line, the group pays for that reclaim itself and is made to sleep on top: a close cousin of the [direct reclaim stall](/fields/system-administration/linux-memory-pressure/how-linux-reclaims-memory.md) from part 1, applied to one group on purpose.

One fact from part 1 decides it: what reclaim can actually take. Cache can be dropped, because the file is still on disk. Anonymous pages are the handwritten notes: with no swap there is nowhere to put them. So if **nothing in the group can be reclaimed** (all anonymous pages and no swap), it can't get under the line, and the throttling just gets heavier.

![The memory.high trap as a hotel in four steps: residents (anonymous pages) and visitors (file cache) check in; the block reaches memory.high and check-in slows; visitors go home because their file is on disk and residents take their rooms; with the annex (swap) closed, the next resident waits at the desk while memory.pressure climbs to some avg10=43.67 and memory.events high reaches 997.](images/memory-high-trap.svg)

*Visitors leave first because they have a home: the file on disk. Residents can only go to the annex, and the annex is closed, so the group stops at the line and waits.*

The job doesn't crash. It doesn't get killed. It just stops moving, which is the worst kind of failure to debug at 2 AM.

I wanted to see how bad it gets. A small program in a <span class="echo" tabindex="0" data-echo="a group of processes started some other way than as a daemon, such as a container">scope</span> with a 100 MiB `memory.high`, swap disabled for it, allocating 130 MiB. After 40 seconds it had not finished (Ubuntu 26.04, Linux 7.0).

Then the obvious follow-up: is that the kernel being harsh, or the physics? I repeated it in clean VMs with a 60-second cap, on an old and a new release:

| Release | Touch 105 MiB (5 MiB over the line) | Touch 130 MiB |
|---|---|---|
| Ubuntu 22.04 (Linux 5.15, systemd 249) | Did not finish | Did not finish |
| Ubuntu 26.04 (Linux 7.0) | Finished in 9 seconds | Did not finish |

Read it like this: a small overshoot is throttled hard on the old kernel and survivable on the new one. A big overshoot is stuck on both, because no kernel can reclaim pages that have nowhere to go.

And here's what "stuck" looks like when you go looking. After 8 seconds the group sat at about 106 MiB, `memory.events` showed `high` at 997, and its `memory.pressure` read `some avg10=43.67`.

Some task in the group stalled for over 40% of the last ten seconds, a counter climbing, and memory perfectly flat. From a terminal it looks exactly like a hang.

Try it once on a test box; you'll recognise it forever after. Use the throwaway-scope command at the end of this page with `MemoryHigh=100M` and `MemorySwapMax=0`, and allocate and touch more than 100 MiB inside it.

<details class="callout tip hint ari">
<summary>Ari's rule: never set memory.high until you can say what it would give back</summary>

`memory.high` frees nothing on its own; it only makes the group reclaim before it grows. If everything in the group is anonymous memory and there is no swap, nothing can be reclaimed, and the group stalls at the line instead of dying.

</details>

> [!WARNING]
> A group throttled by `memory.high` that has nothing to reclaim looks hung, not dead, and it never gets OOM-killed for it. Watch `memory.events` (`high` counting up) and the group's `memory.pressure`, or you'll wait on a job that can't finish.

Writing `memory.high` is itself an action with a cost: the kernel docs say a normal write triggers synchronous reclaim, and that **opening the file with `O_NONBLOCK` bypasses it**. A rescuer that lowers `memory.high` under pressure should open the file that way.

Two companions: `memory.swap.max` caps how much of the group can go to swap (0 means none), and `memory.events` counts what has happened: times `high` and `max` were reached, `oom` and `oom_kill` events.

**Carry forward:** a group over `memory.high` with nothing to reclaim doesn't die, it stalls; `memory.events` and `memory.pressure` give it away.

---

## Try it before you scroll

☕ Grab a pen. A container has `memory.high` = 4 GiB and `memory.max` = 6 GiB. It's growing steadily, and nothing in it can be swapped.

1. At 3 GiB, what happens?
2. At 5 GiB?
3. At 6 GiB?

Got your answers? Scroll on.

Answers:

- **3 GiB: nothing.** It is below every line.
- **5 GiB: throttled.** It is still alive but slowed, with its pressure rising and `memory.events` `high` counting up.
- **6 GiB: out of room.** The kernel's OOM handling kills a process in it.

The trick answer: if it throttles so hard it can't grow, it may never reach 6 GiB at all.

---

## The active levers: reclaim, freeze, kill

The limit files are *standing rules*. Three more files are **actions** a rescuer can take on demand.

**`memory.reclaim`.** If `memory.high` is a speed limit, this is a polite tap on the shoulder: "give me some memory back, please." It's the lever I reach for first, and here's why.

- **What it does.** Writing an amount, such as `echo 512M > memory.reclaim`, asks the kernel to reclaim that much from the group *now*, pushing its cold pages to swap or dropping its cache. Same reclaim the kernel does under pressure, just on your schedule.
- **What it doesn't do.** It does **not** change any limit. Nothing stays throttled afterwards. It is a polite request that returns an error (`EAGAIN`) if the group couldn't give back the full amount.
- **Why it's first on the ladder.** Since it is proactive, it is the gentlest way to free memory from a specific group. Nobody slows down, nobody dies.
- **Check your kernel.** It needs **Linux 5.19 or newer**. On Ubuntu 22.04 (5.15) the file does not exist in a new <span class="echo" tabindex="0" data-echo="a control group: a set of processes the kernel accounts for and limits together">cgroup</span>, while `cgroup.kill`, `cgroup.freeze`, `memory.high`, `memory.low` and `memory.min` do.

![memory.reclaim as a polite note in four steps: the block holds busy and idle guests; the manager writes echo 512M > memory.reclaim; idle visitors (cold cache) go home and the idle resident (a cold anonymous page) moves to the open annex (swap) while busy guests stay; memory.high and memory.max are unchanged. With nothing idle to give, the write returned EAGAIN at once on Linux 7.0.](images/memory-reclaim-tap.svg)

*`memory.reclaim` sends the idle guests out and leaves every line where it was.*

The question a rescuer's author should ask next: does the write wait for the reclaim? The docs don't say, so I measured what I could:

- On Linux 7.0, a request against a group holding 200 MiB of anonymous memory with no swap returned `EAGAIN` immediately (under a millisecond). It did not block when nothing could be reclaimed, which fits what we know: there was nothing in that group it was allowed to take.
- I did not time one where pages could be reclaimed. Time it on your kernel before you put it in a rescuer's hot path.

Newer kernels add a per-request knob to it: see [For the curious](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md?id=for-the-curious).

**`cgroup.freeze`.** Writing `1` freezes every process in the group: they stop being scheduled, like a paused video. It does **not** release their memory; it only stops it growing. Writing `0` thaws them. This is how `docker pause` works. It is a good emergency brake: it buys time without destroying anyone's work. Frozen processes can still be killed.

**`cgroup.kill`.** Writing `1` kills **every process in the group and its child groups**. No sequence of signals, no waiting for children. It is the clean "remove this entire container" action, and it frees the memory. It needs Linux 5.14 or newer (`cgroup.freeze` needs 5.2).

![One hotel block with a child block inside. Writing 1 to cgroup.freeze stops every guest, but their rooms stay taken, so no memory is freed; writing 0 thaws them with nothing lost. Writing 1 to cgroup.kill removes every guest in the block and its child block at once: the memory is freed and it cannot be undone.](images/freeze-and-kill.svg)

*Freeze is a pause button that frees nothing. Kill frees everything, including the child groups, and has no undo.*

> [!CAUTION]
> `cgroup.kill` is not reversible and takes down the whole subtree. Never point it at a group you picked by a name pattern without a dry run: log which group the rescuer *would* kill for a few days before you let it write `1`.

| Lever | Frees memory? | Loses work? | Reversible? |
|-------|---------------|-------------|-------------|
| `memory.high` lowered | Gradually, by throttling | No | Yes |
| `memory.reclaim` | Some (cold pages) | No | Yes (pages come back on use) |
| `cgroup.freeze` | **No**: stops growth | No | Yes |
| `cgroup.kill` | **Yes**, all of it | **Yes** | No |

**Carry forward:** reclaim frees without harm, freeze stops growth without freeing, kill frees everything and has no undo.

---

## The escalation ladder

Put them in order of how much damage each does, and you have the plan of a graduated rescuer. Lowest rung first, moving up only while pressure stays high:

```mermaid
flowchart LR
    A["Watch<br/>PSI / events"] --> B["Throttle<br/>lower memory.high"]
    B --> C["Reclaim<br/>write memory.reclaim"]
    C --> D["Freeze<br/>cgroup.freeze = 1"]
    D --> E["Kill<br/>cgroup.kill = 1"]
```

Two design points make this practical:

- **Choose the victim by priority.** Because every service and container is a cgroup, a rescuer can act on the *lowest-priority* group first and leave the important ones alone, which the kernel's blunt per-process OOM killer cannot do.
- **Each rung is a single `write`.** That is what makes it fit with the memory-locking page, whose rule is that a rescuer must not open or allocate anything once pressure hits: open the files for the groups you might act on **ahead of time**, keep the handles, and the action under pressure becomes one `pwrite` on a handle you already hold, with nothing to open or allocate in your own program. The kernel may still do work inside that write: a normal `memory.high` write reclaims synchronously (open it with `O_NONBLOCK` to skip that), and `memory.reclaim` may take time. See [part 5](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md).

---

## Who may pull the levers

Writing these files requires **ownership of the cgroup**. A normal user typically owns only a *delegated* subtree, such as their own user session's <span class="echo" tabindex="0" data-echo="a folder that holds other groups">slice</span>, and only the controllers that systemd has enabled for it (`cat /sys/fs/cgroup/user.slice/user-1000.slice/user@1000.service/cgroup.controllers` shows them; on my machine it lists `cpu memory pids`).

<details class="callout note hint">
<summary>Quick hint: What does delegated mean?</summary>

The cgroup tree belongs to root, and systemd manages it. **Delegating** a subtree means systemd hands one folder, and everything under it, to a user: they own those files and may create groups inside. They still can't touch anything outside it, which is why an ordinary user's levers stop at their own session.

</details>

![Who may write a cgroup's files, as hotel keys. An ordinary user's key opens only user.slice/user-1000.slice/user@1000.service with the controllers enabled for it, such as cpu memory pids. A docker group member can pause or stop containers through the Docker API, which is effectively root. Root's key opens every group.](images/cgroup-keys.svg)

*Your key opens your own floor. The `docker` group key is as good as the master key. Root holds the whole ladder.*

| | Ordinary user | Root |
|-|---------------|------|
| Groups it can control | Only a delegated user subtree | Every group, including other services and containers |
| Container actions | Through the Docker API, if in the `docker` group (`pause`, `stop`) | Directly: freeze, throttle, reclaim and kill any container's cgroup |
| Typical rescue ability | Pause or stop the containers it can reach | The full ladder above |

> [!WARNING]
> Membership of the `docker` group is effectively root on that host: anyone in it can start a privileged container. Treat "an unprivileged rescuer that talks to Docker" as a root-equivalent service when you decide who may run it.

This is the same split as in the [memory-locking page](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md), where an ordinary user may lock only a small amount of memory and root may lock all of it: a rescuer without root is **best effort** and uses the few tools it can reach, while a root service has the whole ladder and the lock.

**Carry forward:** you can pull the levers only on groups you own; root owns them all.

---

## Look at your own groups

```bash
cat /proc/self/cgroup                              # which group is this shell in?
cd /sys/fs/cgroup/user.slice                       # one of your parent groups
cat memory.current memory.high memory.max          # how much it uses, and its limits
cat memory.events memory.pressure                  # what has happened, and the PSI for just this group
systemd-cgtop -m                                   # live memory per group, like top for cgroups
```

To set a limit safely, let systemd do it on a throwaway group, which cleans up after itself:

```bash
# Run a command in a temporary scope with limits: MemoryHigh = start throttling,
# MemoryMax = hard limit, MemorySwapMax=0 = no swap.
systemd-run --user --scope -p MemoryHigh=200M -p MemoryMax=300M -p MemorySwapMax=0 <command>
```

Success: it prints `Running scope as unit: run-<id>.scope` and then your command's output. Tested as an ordinary user on Ubuntu 22.04, where the user's `cgroup.controllers` was `memory pids`.

Check that `memory` is in that listing first: a user session without a delegated `memory` controller can't apply these limits. To watch `memory.events` while it runs, find the <span class="echo" tabindex="0" data-echo="a group of processes started some other way than as a daemon, such as a container">scope</span>'s directory with `cat /proc/<pid>/cgroup` for the command's PID.

Do not point experiments at your login session's group. Create a new <span class="echo" tabindex="0" data-echo="a group of processes started some other way than as a daemon, such as a container">scope</span> as above and watch it from a second terminal.

**Takeaway:** cgroup v2 gives a rescuer a graduated ladder (`memory.high` to slow a group, `memory.reclaim` to ask for pages back, `cgroup.freeze` to stop it growing, `cgroup.kill` to remove it), so it can take the gentlest step that works and choose the victim by priority; most of the ladder needs ownership of the group, which in practice means root.

You now have pressure to *see* and levers to *pull*. What keeps the program that holds the levers alive and fast when the machine is at its worst? That's the memory-locking page, next, and [part 6](/fields/system-administration/linux-memory-pressure/rescuer-checklist.md) ties everything into one checklist.

---

## For the curious

- **A per-request swappiness.** On Linux 7.0 `memory.reclaim` also accepts a `swappiness=` argument that overrides `vm.swappiness` for that one request. 0, 60 and `max` were accepted and 201 was refused. So you can steer one request between cache and swap without touching the system-wide setting. It is not available on 5.15, where the whole file is missing.

## References
- [Linux kernel docs: Control Group v2, Memory](https://www.kernel.org/doc/html/latest/admin-guide/cgroup-v2.html#memory)
- [Linux kernel docs: Control Group v2, cgroup.freeze and cgroup.kill](https://www.kernel.org/doc/html/latest/admin-guide/cgroup-v2.html#core-interface-files)
- [systemd.resource-control(5): MemoryHigh, MemoryMax, MemorySwapMax](https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html)
- [Docker: pause and the freezer cgroup](https://docs.docker.com/reference/cli/docker/container/pause/)

<!-- related-block -->
<div class="see-also">

**See also**

- [Memory Locking: Keeping a Rescuer in RAM with mlockall](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md) — Why a program that rescues a machine under memory pressure must pin its own pages in RAM, what mlockall does, why the 8 MiB limit exists, and why root gets the real lock - explained with a tow truck.
- [Pressure Stall Information: Measuring Time Lost, Not Bytes Left](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md) — How to read /proc/pressure/memory, why the share of time tasks spend stalled is a better alarm than free bytes, and how to get woken by the kernel the moment a threshold is crossed.
- [The OOM Killer: Who Gets Thrown Overboard, and Why So Late](/fields/system-administration/linux-memory-pressure/the-oom-killer.md) — How the kernel decides when it is out of memory and whom to kill, how oom_score_adj shields or sacrifices a process, and why userspace killers like systemd-oomd act earlier than the kernel.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Containers 101](/fields/libraries-frameworks-containers/101-containers.md) — Containers from the ground up: the kernel they share, namespaces (what a process sees), cgroups (what it may use), and one built by hand without Docker.
- [Making a Rescuer Survive: CPU, Protection and a Checklist](/fields/system-administration/linux-memory-pressure/rescuer-checklist.md) — Beyond memory locking, what keeps an emergency program running under load - real-time priority, an OOM shield, restart and watchdog - and one checklist that ties all six pages together.
- [Pressure Stall Information: Measuring Time Lost, Not Bytes Left](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md) — How to read /proc/pressure/memory, why the share of time tasks spend stalled is a better alarm than free bytes, and how to get woken by the kernel the moment a threshold is crossed.
- [The Kubernetes Journey: From Inheriting a Cluster to Running an 8-GPU Job](/fields/devops/kubernetes/kubernetes-journey.md) — A field told as a role, why Kubernetes lands on you before you chose it, the stages from the five nouns through reading sick pods, access and GPUs to a job's whole life, and where the work branches.
- [The OOM Killer: Who Gets Thrown Overboard, and Why So Late](/fields/system-administration/linux-memory-pressure/the-oom-killer.md) — How the kernel decides when it is out of memory and whom to kill, how oom_score_adj shields or sacrifices a process, and why userspace killers like systemd-oomd act earlier than the kernel.

</div>
