
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-memory-pressure/">Linux Memory Pressure</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-memory-pressure/memory-pressure-psi">📍 Find in the palace</a></nav>

# Pressure Stall Information: Measuring Time Lost, Not Bytes Left

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 10 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [How Linux Reclaims Memory: Cache, Swap and the Two Kinds of Stall](/fields/system-administration/linux-memory-pressure/how-linux-reclaims-memory.md)

</div>


> **Part 2 of the [Linux Memory Pressure series](/fields/system-administration/linux-memory-pressure/README.md).** "How much memory is left?" is the wrong question, because Linux keeps it nearly all in use on purpose. The right question is "how much time are programs losing waiting for memory?", and the kernel counts exactly that. By the end you'll read the three lines of `/proc/pressure/memory` at a glance and know how a rescuer program gets woken by them.

---

## The restaurant that watches the queue, not the pantry

![Comic panel. Caption: the pantry. The restaurant manager, in an apron with a clipboard, looks at a pantry with four eggs on a shelf and wonders: four eggs left. Is that bad?](images/restaurant-pantry.svg ':class=story-sketch')

A restaurant manager wants to know when the kitchen is in trouble. She could watch the pantry: "how many eggs are left?" But a full pantry says nothing about whether customers are waiting, and an almost-empty one might be fine if a delivery is due. Pantry counts are a guess about trouble.

![Comic panel. Caption: the queue. Customers sit at two tables with empty plates, tapping their fingers. Ari points a finger up and says: watch the queue, not the eggs.](images/restaurant-queue.svg ':class=story-sketch')

What she really cares about is the **queue**: "what share of the evening are customers sitting at a table with no food, waiting?" That number is trouble itself. It does not need interpreting.

| Restaurant | Linux machine |
|------------|---------------|
| The pantry stock | Free or available memory |
| Customers waiting with no food | Tasks stalled on memory |
| "Share of the evening someone was waiting" | **PSI**, Pressure Stall Information |

PSI (kernel 4.20 and up) is that queue measurement. It turns the stalls from [part 1](/fields/system-administration/linux-memory-pressure/how-linux-reclaims-memory.md) (direct reclaim, swap-ins, refaults) into a percentage of wall-clock time. In one line each: a program clearing memory itself before it gets a page, a page read back from swap, and a page read back right after it was evicted.

<details class="callout note hint">
<summary>Quick hint: What is a task?</summary>

The scheduler doesn't see "programs", it sees things that can run on a [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU."). The kernel calls each of those a **task**: one per thread, so a program with eight threads is eight <span class="echo" tabindex="0" data-echo="one per thread; the thing the scheduler sees as able to run on a CPU">tasks</span>. A task is *stalled on memory* when it is ready to run but has to wait for a page first.

</details>

**The short of it:** <span class="echo" tabindex="0" data-echo="Pressure Stall Information: the share of time tasks sit waiting for memory, not the bytes left">PSI</span> measures the queue, the share of time <span class="echo" tabindex="0" data-echo="one per thread; the thing the scheduler sees as able to run on a CPU">tasks</span> sit waiting for memory, not the bytes in the pantry.

---

## Reading the file

```
# some = share of time at least one task was stalled, full = all tasks stalled;
# avg10/60/300 = averages over 10/60/300 s; total = stall time in microseconds.
$ cat /proc/pressure/memory
some avg10=0.00 avg60=0.00 avg300=0.00 total=687177
full avg10=0.00 avg60=0.00 avg300=0.00 total=680771
```

Two lines, each with the same four numbers.

| Field | Meaning |
|-------|---------|
| `avg10`, `avg60`, `avg300` | The **percentage of time** spent stalled, averaged over the last 10, 60 and 300 seconds |
| `total` | Stall time since boot, in **microseconds**. A raw counter you can diff yourself |

The three averages tell you the *trend*: if `avg10` is much higher than `avg300`, the pressure just started. If they're all high, it has been going on a while.

The zeros above are a calm machine. The thing to remember: **0.00 here means no <span class="echo" tabindex="0" data-echo="one per thread; the thing the scheduler sees as able to run on a CPU">task</span> lost any time to memory in that window, whatever `MemFree` says.**

**The short of it:** three averages for the trend, one raw counter for your own maths, and 0.00 means nobody waited.

---

## Try it before you scroll

☕ Two machines.

- **A:** `MemFree` is 200 MB of 32 GB. <span class="echo" tabindex="0" data-echo="Pressure Stall Information: the share of time tasks sit waiting for memory, not the bytes left">PSI</span> memory `some avg60=0.00`.
- **B:** `MemFree` is 8 GB of 32 GB. <span class="echo" tabindex="0" data-echo="Pressure Stall Information: the share of time tasks sit waiting for memory, not the bytes left">PSI</span> memory `some avg60=35.00`.

Which one needs attention?

Got your answer? Scroll on.

Answer: **B**. A has a full cache and is losing no time at all. B has plenty of free memory and <span class="echo" tabindex="0" data-echo="one per thread; the thing the scheduler sees as able to run on a CPU">tasks</span> are <span class="echo" tabindex="0" data-echo="a task is stalled on memory when it is ready to run but waiting for memory">stalled</span> a third of the time: perhaps one job is thrashing inside a small cgroup limit, or a burst of allocations just drained the free pool. The pantry looked fine; the queue was long.

![The two quiz machines as restaurants. Machine A has almost nothing left in the pantry, MemFree 200 MB of 32 GB, but every table has its food: PSI some avg60 is 0.00. Machine B has plenty left, MemFree 8 GB of 32 GB, but every customer waits with an empty plate: some avg60 is 35.00, tasks stalled a third of the time.](images/pantry-vs-queue.svg)

*Bytes are the pantry. <span class="echo" tabindex="0" data-echo="Pressure Stall Information: the share of time tasks sit waiting for memory, not the bytes left">PSI</span> is the share of the evening someone sat waiting with no food.*

---

## Some versus full

There are two lines because "someone is waiting" and "everyone is waiting" are different emergencies.

| Line | It counts the time when... | Think of it as |
|------|---------------------------|----------------|
| `some` | **At least one** runnable task was stalled on memory | A customer is waiting. Annoying |
| `full` | **All** non-idle tasks were stalled on memory at the same moment | Every customer is waiting and nobody is being served. The kitchen has stopped |

![PSI some and full as a restaurant: first every table has its food and both read 0.00; then one customer waits and some rises, the early warning; then every customer waits and the kitchen stops, and full rises too.](images/psi-some-full.svg)

*One customer waiting moves `some`. Everyone waiting moves `full`. The bars show the idea, not measured values.*

`some` is the early warning, `full` is the "the machine is effectively down" signal. A single-threaded program that stalls shows up as `some` *and* `full` together, because its one thread is every non-idle task it has.

**The short of it:** `some` is one customer waiting, `full` is the whole kitchen stopped.

---

## Bytes versus time, with two examples

Why is time a better alarm than bytes?

**Low free memory, no pressure.** A file server reads a lot of files, and the cache fills RAM. `MemFree` is 2% and PSI is 0. The kernel is using the spare as it should. An alert on `MemFree` fires every night for nothing.

**Plenty free, high pressure.** A container is limited to 2 GiB with `memory.max` while the host has 20 GiB free. The container's working set is 2.5 GiB. The host looks relaxed. The container is thrashing and its PSI is high. An alert on host `MemFree` never fires.

<details class="callout note hint">
<summary>Quick hint: What is a cgroup?</summary>

The kernel can put processes into named groups and apply limits and counters to the whole group at once: a **control group**, or cgroup. Every container and every systemd service is one. Each group is a folder under `/sys/fs/cgroup`, and files in it such as `memory.max` (the hard limit) set its rules. [Part 4](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md) covers them in depth.

</details>

In both cases the stall time was the thing that mattered, and bytes pointed the wrong way. PSI also measures the **cost**: how bad a given level of use feels to the programs running on it.

That is why it is the right input for a rescuer. A threshold on bytes has to be tuned per machine, and a threshold on <span class="echo" tabindex="0" data-echo="a task is stalled on memory when it is ready to run but waiting for memory">stalled</span> time means the same thing everywhere.

<details class="callout tip hint ari">
<summary>Ari's rule: alarm on stall time, not on bytes free</summary>

Bytes can be low on a healthy machine and plentiful while a container thrashes. Time lost waiting is the trouble itself: `some` warns early, `full` says the machine has stopped.

</details>

PSI also exists for `cpu` and `io` (`/proc/pressure/cpu`, `/proc/pressure/io`), with the same format.

**The short of it:** bytes can be low with no trouble, or plenty while a container thrashes. Stall time is the trouble itself.

---

## Getting woken up: triggers

Polling a file every second is fine. The kernel also lets a program say "wake me when pressure crosses this line", with no polling at all.

You write a threshold to the file, then wait on it with `poll`/`epoll`:

<details class="callout note hint">
<summary>Quick hint: What are <code>poll</code> and <code>epoll</code>?</summary>

A program that checks a file in a loop burns CPU even when nothing happens. `poll` and `epoll` let it hand the kernel a list of files and go to sleep; the kernel wakes it only when one of them has news. For a PSI trigger, the news is the stall line being crossed, reported as the `POLLPRI` event.

</details>

```python
import os, select

# Open the pressure file for reading and writing, without blocking.
fd = os.open("/proc/pressure/memory", os.O_RDWR | os.O_NONBLOCK)
# Format: some|full, stall time in microseconds, window in microseconds.
os.write(fd, b"some 150000 1000000\0")   # 150 ms of stall inside any 1-second window

# poll() waits for events on a file.
p = select.poll()
# POLLPRI: the kernel signals this when the threshold is crossed.
p.register(fd, select.POLLPRI)
while True:
    for _fd, ev in p.poll():
        if ev & select.POLLPRI:
            print("memory pressure threshold crossed")   # act here
```

The string means: *stall time (150000 µs) within a window (1000000 µs)*. If tasks lose 150 ms or more out of any second, the program is woken. Windows run from 500 ms to 10 s.

Two notes, both tested in clean VMs on Ubuntu 22.04 (Linux 5.15) and Ubuntu 26.04 (Linux 7.0).

**A trigger keeps firing while the stall lasts.** The kernel docs say notifications are rate-limited to one per tracking window. In a test, a 150 ms-in-1 s trigger on a cgroup under sustained pressure woke the program 14 times in 15 seconds on 5.15 and 15 times on 7.0, about once per window. Don't assume a single wake-up, and re-read the file after you act to decide from the numbers.

![A PSI trigger, some 150000 1000000, on a timeline of one-second windows: the rescuer sleeps while each window stays under the 150 ms line, is woken when one crosses it, and is woken again about once per window while the stall lasts; tested 14 wake-ups in 15 s on Linux 5.15 and 15 on Linux 7.0.](images/psi-trigger.svg)

*Asleep at zero cost, then woken once per window for as long as it hurts.*

**Who may register a trigger depends on the kernel.** The kernel docs say unprivileged users can create triggers if the window is a multiple of 2 seconds. What an ordinary user got:

| Trigger | Linux 5.15 | Linux 7.0 |
|---------|------------|-----------|
| 2 s window on `/proc/pressure/memory` | `EPERM` | Registered |
| The 1 s window above | `EPERM` | Refused with `EINVAL` |
| The user's own `user@1000.service` cgroup file | `EACCES` (owned by root) | `EACCES` (owned by root) |

So a rescuer that watches a group needs a file it can write. If you must support older kernels, run the rescuer as root.

This is how a lightweight rescuer can sleep at zero cost until it is needed.

And because it sleeps in the kernel until it is woken, it fits the memory-locking idea: the program is **idle until the worst moment**, the exact profile that [part 5](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md) protects. Idle pages are the least recently used ones, the first that reclaim pushes out; part 5 shows how to lock them in RAM.

**The short of it:** write a threshold, sleep in `poll`, and expect to be woken about once per window while the stall lasts.

---

## Per group, and who uses it

Every cgroup v2 group has its own `memory.pressure` (and `cpu.pressure`, `io.pressure`), in the same format. So you can ask "is *this container* <span class="echo" tabindex="0" data-echo="a task is stalled on memory when it is ready to run but waiting for memory">stalled</span>?" while the rest of the machine is calm. That is the data a rescuer needs to decide **which** group to act on, not just *whether* to act.

| Tool | What it watches | Notes |
|------|-----------------|-------|
| **`systemd-oomd`** | Per-cgroup memory PSI (plus swap use) | Kills a whole cgroup when pressure stays above a limit for a set time. Defaults to 60% for 20 seconds |
| **`earlyoom`** | `MemAvailable` and swap free, in percent | A simpler, older approach: bytes, not time |
| A custom rescuer | Anything you choose | PSI triggers plus the per-group files give the finest control |

On the machine this page was written on (Ubuntu 26.04, Linux 7.0), `systemd-oomd` is running and `earlyoom` is not.

**The short of it:** every cgroup has its own pressure file, so you can tell which group is in trouble, not just that something is.

---

## Check it on your own machine

```bash
cat /proc/pressure/memory /proc/pressure/cpu /proc/pressure/io
cat /sys/fs/cgroup/memory.pressure                  # the root group, same numbers as above
cat /sys/fs/cgroup/user.slice/memory.pressure       # just the user sessions
systemctl status systemd-oomd                       # is a pressure-based killer running?
```

If `/proc/pressure/memory` doesn't exist, the kernel was built without PSI, or booted with `psi=0`. Some distribution kernels ship PSI switched off by default (they need `psi=1` on the kernel command line), so check the file before you build on it.

To watch it move, put a deliberately small memory limit on a throwaway group and run something greedy inside it (see the [cgroup page](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md)). Its `memory.pressure` climbs while the host's stays near zero.

**Takeaway:** don't alarm on how many bytes are free; alarm on the share of time tasks spend <span class="echo" tabindex="0" data-echo="a task is stalled on memory when it is ready to run but waiting for memory">stalled</span> on memory (`some` for early warning, `full` for "the machine has stopped"), because that measures the trouble itself and means the same on every machine.

You can now see pressure coming. If nothing relieves it, the kernel eventually loses patience and kills something: who, and when? That's [part 3](/fields/system-administration/linux-memory-pressure/the-oom-killer.md).

## References
- [Linux kernel docs: PSI, Pressure Stall Information](https://www.kernel.org/doc/html/latest/accounting/psi.html) (trigger rate limit, window range, unprivileged monitors)
- [Facebook Engineering: PSI and cgroup2-based OOM handling (oomd)](https://facebookmicrosites.github.io/oomd/)
- [systemd-oomd.service(8)](https://www.freedesktop.org/software/systemd/man/latest/systemd-oomd.service.html)
- [earlyoom](https://github.com/rfjakob/earlyoom)

<!-- related-block -->
<div class="see-also">

**See also**

- [cgroup v2 Memory Control: The Levers Between Doing Nothing and Killing](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md) — The memory files of a cgroup v2 group, from protection (min, low) to throttling (high) to the hard cap (max), plus the active levers: reclaim, freeze and kill, and why they need privilege.
- [Making a Rescuer Survive: CPU, Protection and a Checklist](/fields/system-administration/linux-memory-pressure/rescuer-checklist.md) — Beyond memory locking, what keeps an emergency program running under load - real-time priority, an OOM shield, restart and watchdog - and one checklist that ties all six pages together.
- [The OOM Killer: Who Gets Thrown Overboard, and Why So Late](/fields/system-administration/linux-memory-pressure/the-oom-killer.md) — How the kernel decides when it is out of memory and whom to kill, how oom_score_adj shields or sacrifices a process, and why userspace killers like systemd-oomd act earlier than the kernel.
- [The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early](/fields/system-administration/cluster-reliability-journey.md) — A field told as a role, from one sick node eating a queue through health checks, memory pressure and failing GPUs to safe automatic action, and where it branches.
- [The Server That Looked Full: Free vs Available Memory, Cache, and What Is Really Used](/fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available.md) — One real free -h snapshot explained - why free is the wrong number, what buff/cache and shared hold, why the columns sum above total, and how to find what is really used.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [cgroup v2 Memory Control: The Levers Between Doing Nothing and Killing](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md) — The memory files of a cgroup v2 group, from protection (min, low) to throttling (high) to the hard cap (max), plus the active levers: reclaim, freeze and kill, and why they need privilege.
- [How Linux Reclaims Memory: Cache, Swap and the Two Kinds of Stall](/fields/system-administration/linux-memory-pressure/how-linux-reclaims-memory.md) — Why free memory near zero is normal, which pages the kernel can drop for free and which need swap, how kswapd and direct reclaim differ, and why the second one is where programs stall.
- [Making a Rescuer Survive: CPU, Protection and a Checklist](/fields/system-administration/linux-memory-pressure/rescuer-checklist.md) — Beyond memory locking, what keeps an emergency program running under load - real-time priority, an OOM shield, restart and watchdog - and one checklist that ties all six pages together.
- [The OOM Killer: Who Gets Thrown Overboard, and Why So Late](/fields/system-administration/linux-memory-pressure/the-oom-killer.md) — How the kernel decides when it is out of memory and whom to kill, how oom_score_adj shields or sacrifices a process, and why userspace killers like systemd-oomd act earlier than the kernel.
- [The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early](/fields/system-administration/cluster-reliability-journey.md) — A field told as a role, from one sick node eating a queue through health checks, memory pressure and failing GPUs to safe automatic action, and where it branches.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
