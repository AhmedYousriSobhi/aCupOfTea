
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-memory-pressure/">Linux Memory Pressure</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-memory-pressure/rescuer-checklist">📍 Find in the palace</a></nav>

# Making a Rescuer Survive: CPU, Protection and a Checklist

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 10 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [cgroup v2 Memory Control: The Levers Between Doing Nothing and Killing](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md), [Memory Locking: Keeping a Rescuer in RAM with mlockall](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md)

</div>


> **Part 6 of the [Linux Memory Pressure series](/fields/system-administration/linux-memory-pressure/README.md).** Pinning a program in RAM stops one kind of stall. A machine in trouble has others: the program can be starved of CPU, killed by the [OOM](/references/glossary?id=oom "Out Of Memory: The moment a machine or container has no memory left; Linux then kills a process, the OOM killer.") killer, or simply hung. This page covers the rest of what a rescuer needs, then gives one checklist for the whole series.

---

## The ambulance that is stuck in traffic

![Comic panel. An ambulance sits safe in a garage marked locked, but the street outside is a honking traffic jam. Ari shrugs and says: locked is one gap. Three to go.](images/ambulance-jam.svg ':class=story-sketch')

A city gives its ambulance a reserved garage so it is never towed (that's [memory locking](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md)), and keys always in the ignition (pre-allocation). On the day of the big traffic jam it is parked, intact, in its garage, and cannot get out. Three more things were needed:

| Gap | What goes wrong | The ambulance equivalent |
|-----|-----------------|--------------------------|
| **CPU** | The machine is so busy the rescuer isn't scheduled | Stuck in the jam: needs lights and siren, the right to jump the queue |
| **Being killed** | The OOM killer picks it as the heaviest crate | Someone impounds it for taking up space |
| **Hanging** | It's alive but stuck, and nobody notices | The driver fell asleep at the wheel; no dispatcher is checking |

![The rescuer as an ambulance already locked in its garage with keys in the ignition, and three more gaps: stuck in traffic, fixed by real-time scheduling (CPUSchedulingPolicy=fifo, priority 50); impounded, fixed by OOMScoreAdjust=-900 and MemoryLow=64M, a victim of last resort but not exempt; driver asleep, fixed by Restart=always and WatchdogSec=30. Most of these need privilege.](images/ambulance-gaps.svg)

*Locked in RAM is one gap closed. CPU, the OOM shield and a watchdog close the other three.*

---

## Gap 1: CPU time

Under memory pressure the machine is busy: reclaim threads, a thrashing workload, a disk queue. A rescuer in RAM still has to be *given the CPU*.

<details class="callout note hint">
<summary>Quick hint: What is the scheduler?</summary>

A CPU core runs one task at a time, and there are usually far more tasks than cores. The kernel's **scheduler** decides who runs next. Ordinary tasks share the CPU fairly, so a busy machine makes everyone wait a little. Real-time classes skip that sharing: a ready real-time task is always picked first.

</details>

Linux has **real-time scheduling classes**, `SCHED_FIFO` and `SCHED_RR`, which always beat ordinary processes. A real-time task runs the moment it is ready, and keeps the CPU until it blocks.

```bash
chrt -f 50 ./rescuer          # run with SCHED_FIFO, priority 50
chrt -p <pid>                 # show a running process's policy and priority
```

In a systemd unit: `CPUSchedulingPolicy=fifo` and `CPUSchedulingPriority=50`.

> [!CAUTION]
> `SCHED_FIFO` can freeze a machine. A real-time rescuer that loops without blocking starves everything, including the [SSH](/references/glossary?id=ssh "Secure Shell: The encrypted protocol for logging in to a remote machine and running commands on it.") session you'd use to stop it. Try it on one canary node first, and keep a second root shell open.

The cost: this is a power that can freeze a machine. A real-time program that loops without blocking would starve everything, including the programs it was meant to rescue, which is why the kernel limits it:

- A normal user needs `CAP_SYS_NICE` or an `RLIMIT_RTPRIO` allowance to ask for it, so it is **privileged**, just like the memory lock.
- Real-time tasks get at most **95% of each second** by default (`sched_rt_runtime_us` is 950000 of 1000000 µs on my machine), leaving 5% for everyone else. That reserve is the safety net against a runaway.

![One second of one CPU under real-time scheduling. A good rescuer runs short bursts and blocks; a runaway loop that never blocks takes up to 950 ms of every second (sched_rt_runtime_us 950000 of sched_rt_period_us 1000000), leaving everything else, even the SSH session you would use to stop it, the 5% reserve.](images/realtime-budget.svg)

*Real-time priority is for latency. A loop that never blocks leaves the rest of the machine 50 ms a second.*

<details class="callout tip hint ari">
<summary>Ari's rule: work in short bursts, then block</summary>

A real-time task keeps the CPU until it blocks, so a loop that never waits starves everything else, up to 95% of each second by default. Do a little work, then wait on a PSI trigger or a timer (`block`): real-time priority is for *latency*, not for throughput.

</details>

A softer version: a negative nice value (`Nice=-10`, a bigger share of ordinary CPU time) and a higher IO class (`IOSchedulingClass=realtime`, which usually needs privilege too).

**Gap closed:** real-time priority gets the CPU at once; the rescuer must block between bursts, and the 5% reserve guards against a runaway.

---

## Gap 2: being killed

Even locked and prioritized, the rescuer is a process. When the kernel is out of memory, it is scored like any other ([part 3](/fields/system-administration/linux-memory-pressure/the-oom-killer.md)). The shield is `OOMScoreAdjust=-900`.

Why `-900` and not `-1000`? Because `-1000` makes the process **exempt from the OOM killer entirely**. If the rescuer itself ever leaks, the kernel has no way to remove it, and the machine can wedge. `-900` makes it a victim of last resort: almost any other process dies first, but a real bug in the rescuer is still correctable.

One more shield sits in the cgroup. Giving the rescuer's service a **`MemoryLow=`** (or `memory.low`) tells reclaim to take memory from other groups first when the machine is short. It's a cousin of the lock for pages that are *not* worth pinning individually.

The kernel docs say the effective protection is limited by the `memory.low` of the **ancestor** groups, so also protect the parent slice, or the line may do little.

**Gap closed:** `-900` makes the rescuer a victim of last resort without making it unkillable; `MemoryLow=` keeps its group's pages longest.

---

## Gap 3: hanging, and who watches the watcher

A rescuer that crashes is bad. One that is alive but stuck is worse, because nothing restarts it.

Two systemd settings handle this:

- `Restart=always` brings it back after a crash or a kill.
- `WatchdogSec=30` makes the service send an "I'm alive" message (via `sd_notify`) at least that often. If it goes quiet, systemd treats it as hung and restarts it.

This turns the rescuer's own failure into a short gap instead of a silent one. The `sd_notify` call must itself be allocation-free, so the same rule from [part 5](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md) applies (nothing opened or allocated during the crisis): open the notification socket at startup.

<details class="callout note hint">
<summary>Quick hint: What is <code>sd_notify</code>?</summary>

systemd listens on a socket for messages from the services it started; the socket's path is in the `NOTIFY_SOCKET` variable it gives the service. `sd_notify` sends a short text line there, such as `READY=1` or `WATCHDOG=1`. It is the "I'm alive" ping the watchdog counts.

</details>

**Gap closed:** `Restart=always` brings a crashed rescuer back; `WatchdogSec=` notices one that is alive but stuck.

---

## Try it before you scroll

☕ Grab a pen. A rescuer has `mlockall` and `OOMScoreAdjust=-900`. During a memory spike it still reacts three seconds late. Name two things that could still be wrong.

Got yours? Scroll on.

Answers:

- (1) It isn't getting **CPU** quickly. It is a normal-priority process competing with a busy machine.
- (2) Its **action** allocates. If acting means starting a subprocess like `docker stop`, the child process needs new memory and can stall in direct reclaim, even though the parent is locked.
- A third: its **trigger** is slow. Polling once every few seconds is itself a three-second delay, which a PSI trigger would remove.

---

## The whole unit file

Putting every gap together, a privileged rescuer's unit might look like this:

```ini
[Unit]
Description=Memory-pressure rescuer

[Service]
# The program to run.
ExecStart=/usr/local/bin/rescuer
# Start it again whenever it stops.
Restart=always
# systemd restarts it if it does not report in within 30 seconds.
WatchdogSec=30

# part 5: never swapped out
LimitMEMLOCK=infinity

# part 3: shield from the kernel OOM killer, but not exempt
OOMScoreAdjust=-900

# gap 1: get the CPU when it matters
CPUSchedulingPolicy=fifo
CPUSchedulingPriority=50

# keep its group's memory when others are reclaimed
MemoryLow=64M
```

Most lines here need privilege (everything except `Restart=` and `WatchdogSec=`), which is the reason an unprivileged rescuer is "best effort" and a root service is "the real thing".

`WatchdogSec=` works without `Type=notify`: systemd sets `NotifyAccess=main` for you when `WatchdogSec=` is set and `NotifyAccess=` isn't. Tested on Ubuntu 22.04 (systemd 249): `systemctl show -p NotifyAccess` printed `main` for a plain `Type=simple` unit that never set it.

**Roll it out safely.** Install it on one canary node first, as a drop-in, so you can undo it:

1. Run it for a few days in log-only mode (it names the group it *would* act on and does nothing).
2. Turn on the real action on the canary node only, and keep a second root shell open.
3. Roll back with `systemctl stop rescuer`, delete the unit or drop-in, and `systemctl daemon-reload`.

**Prove the watchdog works.** Freeze the process with `kill -STOP $(pidof rescuer)`. Within about `WatchdogSec` (30 seconds here) the journal should show a watchdog timeout and systemd restarting the service. If nothing happens, the service isn't sending its keep-alive pings.

I ran this on Ubuntu 22.04 with `WatchdogSec=6` and a small Python process sending `WATCHDOG=1` every 2 seconds:

- Healthy for 14 seconds, it kept the same PID.
- After `kill -STOP` and 12 seconds it had a new PID, and the journal showed:

```text
wdtest.service: Watchdog timeout (limit 6s)!
wdtest.service: Failed with result 'watchdog'.
wdtest.service: Scheduled restart job, restart counter is at 1.
```

![The watchdog test on a timeline: WATCHDOG=1 pings every 2 seconds with the same PID, then kill -STOP stops them, and after 6 seconds of silence systemd logs Watchdog timeout (limit 6s), Failed with result watchdog, and Scheduled restart job, and the service comes back with a new PID.](images/watchdog-proof.svg)

*Pings, silence, timeout, a new PID: the restart you want to see before you trust the rescuer.*

---

## The checklist

One row per page of the series.

| # | Question | What to do | Page |
|---|----------|------------|------|
| 1 | Am I looking at the right number? | Alert on `MemAvailable` and `pgscan_direct`, never `MemFree` | [How Linux reclaims memory](/fields/system-administration/linux-memory-pressure/how-linux-reclaims-memory.md) |
| 2 | How will I know pressure is coming? | Read PSI (`some` early, `full` late), or use a PSI trigger to wake up | [Memory pressure (PSI)](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md) |
| 3 | What happens if I'm too late? | Know the kernel OOM victim rule; shield what matters with `oom_score_adj` | [The OOM killer](/fields/system-administration/linux-memory-pressure/the-oom-killer.md) |
| 4 | What can I do, gentlest first? | `memory.high`, then `memory.reclaim`, then `cgroup.freeze`, then `cgroup.kill`, chosen per group by priority | [cgroup v2 memory control](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md) |
| 5 | Will I be fast when it happens? | `mlockall`, plus pre-open handles and pre-touch buffers before the lock | [Memory locking (mlockall)](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md) |
| 6 | Will I get CPU, survive and be noticed if I hang? | Real-time priority, `-900` OOM adjust, `Restart=` and `WatchdogSec=` | This page |

And the one rule that holds them all: **everything the rescuer needs under pressure must be acquired before the pressure.** Memory, file handles, sockets, buffers, the decision about whom to act on. If any step opens, allocates or looks something up during the crisis, the crisis can delay it.

The unprivileged fallback is a sensible product decision, not a failure: try each privileged step, log the ones that fail, and keep running with what worked.

---

## Other uses of locked memory

Locking isn't only for rescuers. The same call shows up wherever *the kernel moving a page* would be a problem:

- **Secrets.** Keys and passwords are locked so they never reach a swap file. Newer kernels also offer `memfd_secret`, memory even the kernel cannot read directly.
- **Latency-critical programs.** Audio, trading and packet-processing code lock memory so a page fault never interrupts a deadline. Often paired with huge pages and real-time priority, the same recipe as above.
- **Hardware access.** Devices that read memory directly ([RDMA](/references/glossary?id=rdma "Remote Direct Memory Access: One machine's network card reads or writes another machine's memory by itself, so neither CPU has to copy the data."), [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") transfers) need pages that cannot move, which is why this series is related to [the GPU storage and fabric pages](/fields/system-administration/ai-storage-and-fabric/README.md).

**Takeaway:** a rescuer that is only locked in RAM can still be starved of CPU, killed by the OOM killer or hang unnoticed; give it real-time priority, a `-900` OOM shield and a watchdog, and acquire every resource it will need before the pressure begins.

## References
- [sched(7): real-time scheduling policies](https://man7.org/linux/man-pages/man7/sched.7.html) and [chrt(1)](https://man7.org/linux/man-pages/man1/chrt.1.html)
- [systemd.service(5): Restart, WatchdogSec](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html) and [sd_notify(3)](https://www.freedesktop.org/software/systemd/man/latest/sd_notify.html)
- [systemd.exec(5): CPUSchedulingPolicy, OOMScoreAdjust, LimitMEMLOCK](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html)
- [memfd_secret(2)](https://man7.org/linux/man-pages/man2/memfd_secret.2.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [Pressure Stall Information: Measuring Time Lost, Not Bytes Left](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md) — How to read /proc/pressure/memory, why the share of time tasks spend stalled is a better alarm than free bytes, and how to get woken by the kernel the moment a threshold is crossed.
- [The OOM Killer: Who Gets Thrown Overboard, and Why So Late](/fields/system-administration/linux-memory-pressure/the-oom-killer.md) — How the kernel decides when it is out of memory and whom to kill, how oom_score_adj shields or sacrifices a process, and why userspace killers like systemd-oomd act earlier than the kernel.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [cgroup v2 Memory Control: The Levers Between Doing Nothing and Killing](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md) — The memory files of a cgroup v2 group, from protection (min, low) to throttling (high) to the hard cap (max), plus the active levers: reclaim, freeze and kill, and why they need privilege.
- [Memory Locking: Keeping a Rescuer in RAM with mlockall](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md) — Why a program that rescues a machine under memory pressure must pin its own pages in RAM, what mlockall does, why the 8 MiB limit exists, and why root gets the real lock - explained with a tow truck.
- [The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early](/fields/system-administration/cluster-reliability-journey.md) — A field told as a role, from one sick node eating a queue through health checks, memory pressure and failing GPUs to safe automatic action, and where it branches.

</div>
