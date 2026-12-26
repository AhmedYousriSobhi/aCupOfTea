
<div class="ctx-data" hidden data-section="pulling-a-gpu-out" data-text="Lab: Slurm 23.11.4 · gpu001 has four fake GPU device files · deleting one simulates a GPU falling off"></div>
<div class="ctx-data" hidden data-section="the-bug-it-overwrote-the-admins-reason" data-text="Lab: Slurm 23.11.4 · gpu001 has four fake GPU device files · deleting one simulates a GPU falling off"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-ai-clusters/">Slurm for AI Clusters</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-ai-clusters/gpu-health-checks">📍 Find in the palace</a></nav>

# When a GPU Falls Off the Bus: Health Checks That Drain the Node

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 9 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/nvidia">nvidia</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> **Part 4 of [Slurm for AI Clusters](/fields/schedulers/slurm-ai-clusters/README.md)** GPUs fail in ways the scheduler can't see on its own. By the end you'll have a health check that takes a node with a missing GPU out of service within one interval, leaves running jobs alone, and doesn't trample a <span class="echo" tabindex="0" data-echo="a draining node finishes its running jobs and takes no new ones; setting it DOWN would kill them">drain</span> an admin set by hand.

---

## The node that ate the queue

![Terminal panel. After a GPU drops off the PCIe bus, the driver sees 7 GPUs while Slurm still thinks 8, because it read gres.conf when slurmd started and never looked again.](images/hc1-seven.svg ':class=story-sketch')

One GPU in an 8-GPU node drops off the PCIe bus overnight. The driver now sees seven. Slurm still thinks there are eight, because it read `gres.conf` when `slurmd` started. Every job that lands there with `--gpus-per-node=8` dies in its first minute with a [CUDA](/references/glossary?id=cuda "Compute Unified Device Architecture: NVIDIA's platform and programming model for running general-purpose code on its GPUs.") error.

Each failure frees the node, so the scheduler gives it to the next job in the queue. By morning, forty jobs have failed on one node, and to the scheduler it looks like the healthiest node in the cluster, because it's always free.

![Terminal panel. Every job with 8 GPUs per node that lands on gpu014 dies in its first minute, forty jobs in a row. Nothing checked the GPUs between job starts.](images/hc1-jobs.svg ':class=story-sketch')

Nothing checked the GPUs between job starts.

<details class="callout note hint">
<summary>Quick hint: What is the PCIe bus?</summary>

The wiring inside a machine that connects the GPUs to the rest of it. A GPU that drops off the bus disappears from the driver even though the card is still in its slot.

</details>

> [!NOTE]
> Lab: Slurm **23.11.4**, `gpu001` with four GPUs that are **fake device files** (`/dev/nvidia0`–`3`). "A GPU falls off" is simulated by deleting one device file. On a real node you'd count GPUs with `nvidia-smi`; the Slurm behaviour (<span class="echo" tabindex="0" data-echo="a draining node finishes its running jobs and takes no new ones; setting it DOWN would kill them">drain</span>, reasons, states) is the same and is what we tested.

What does Slurm do on its own?

---

## What Slurm does on its own

![Terminal strip. Delete a GPU device file and restart slurmd: it exits with a fatal error. Slurm notices a missing device only when slurmd starts, and while it runs it never looks again.](images/hc-own.svg)

We tried the obvious thing first: delete `/dev/nvidia1`, restart `slurmd` on `gpu001`.

```text
error: Waiting for gres.conf file /dev/nvidia1
fatal: can't stat gres.conf file /dev/nvidia1: No such file or directory
```

`slurmd` refused to start, and the node showed `idle*` (not responding) until it would be marked `DOWN`. So Slurm notices a missing device **at `slurmd` start**. While `slurmd` keeps running, it doesn't look again. A GPU that disappears between restarts is invisible to it, which is the story above.

Not much. So we use `HealthCheckProgram`.

---

## HealthCheckProgram in one paragraph

![Terminal strip. HealthCheckProgram points at a script and HealthCheckInterval sets how often it runs, as root on every responding node. Drain lets running jobs finish and takes no new ones; down would kill them.](images/hc-prog.svg)

`slurm.conf` can name a **`HealthCheckProgram`**: a script that `slurmd` runs as root, every `HealthCheckInterval` seconds, on every node that is responding. The script decides what "healthy" means and takes any action itself, usually `scontrol update ... state=drain`.

From `slurm.conf(5)`: it runs at the same time on all nodes, it's killed if it doesn't finish within 60 seconds, and it also runs when `slurmd` starts, before the node registers. `HealthCheckNodeState` limits which node states run it; the default is `ANY`.

**Drain**, not down: a draining node finishes its running jobs and takes no new ones. Setting a node `DOWN` kills its jobs.

Here is a GPU health check.

---

## A GPU health check

![Terminal strip. The check compares the GPUs Slurm expects with the GPUs the node sees. If the node is already drained it leaves it alone. If fewer are visible it drains and says how many. It never resumes and never overwrites a reason.](images/hc-check.svg)

The check compares the GPUs Slurm expects with the GPUs the node can see:

```bash
#!/usr/bin/env bash
# gpu-health - Slurm HealthCheckProgram: drain this node if it sees fewer GPUs than Slurm expects.
node=$(hostname -s)                    # this node's short name
info=$(scontrol show node "$node")     # its record, as Slurm sees it
# GPUs Slurm expects: the number after Gres=gpu:<type>: (-o only match, -P Perl regex)
want=$(grep -oP '\bGres=gpu:[^:]+:\K[0-9]+' <<<"$info")
[ -z "$want" ] && exit 0                                  # not a GPU node
grep -qP '\bState=\S*DRAIN' <<<"$info" && exit 0          # already drained: keep the existing reason
have=$(ls -d /dev/nvidia[0-9]* 2>/dev/null | wc -l)       # real nodes: nvidia-smi -L | wc -l
# fewer GPUs visible than configured? take the node out of service
if [ "$have" -lt "$want" ]; then
  scontrol update nodename="$node" state=drain reason="gpu-health: $have/$want GPUs visible"
fi
exit 0                                                    # never fail the health check itself
```

That's the second version. The first didn't have the `already drained` line, and the bug it caused is [below](#the-bug-it-overwrote-the-admins-reason).

Install it on **every** node, [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") nodes included (it exits at once when the node has no GPUs), then in `slurm.conf`:

```text
HealthCheckProgram=/usr/local/sbin/gpu-health
HealthCheckInterval=30
```

```text
$ scontrol show config | grep HealthCheck
HealthCheckInterval     = 30 sec
HealthCheckNodeState    = ANY
HealthCheckProgram      = /usr/local/sbin/gpu-health
```

30 seconds is a lab value to keep the test short. Production clusters usually check every few minutes; a check that runs `nvidia-smi` on 8 GPUs isn't free.

Now pull a GPU out and watch.

---

## Pulling a GPU out

![Terminal strip. At 06:20:48 a device file is removed. By 06:21:08 the node is draining with the reason 3 of 4 GPUs visible. Laila's job keeps running, and Bob's one-GPU job waits while three GPUs sit idle. The check drains and never undrains.](images/hc-pull.svg)

Laila had a 1-GPU job running on `gpu001`. At 06:20:48 we deleted `/dev/nvidia2`:

```text
06:20:58 alloc|none
06:21:08 drng|gpu-health: 3/4 GPUs visible
```

Within one interval the node was **draining** (`drng`): laila's job kept running, and the reason says exactly what's wrong. A new 1-GPU job from bob waited:

```text
JOBID USER STATE NODELIST REASON
96 bob PENDING  Nodes required for job are DOWN, DRAINED or reserved for jobs in higher priority partitions
95 laila RUNNING gpu001 None
```

Then we put the device back. Forty seconds later the node was still `drng` with the same reason: the check <span class="echo" tabindex="0" data-echo="a draining node finishes its running jobs and takes no new ones; setting it DOWN would kill them">drains</span>, it never undrains. That's deliberate. A GPU that fell off once will fall off again; a person should look at it and run `scontrol update nodename=gpu001 state=resume`. After that, bob's job started.

Notice that bob asked for **one** GPU, and three healthy ones sat idle the whole time. <span class="echo" tabindex="0" data-echo="a draining node finishes its running jobs and takes no new ones; setting it DOWN would kill them">Drain</span> works on whole nodes. That's what 26.11 changes, [below](#2611-drain-one-gpu-not-the-node).

The first version had a bug.

---

## The bug: it overwrote the admin's reason

![Terminal strip. A node drained by hand with the reason CHG-2044 firmware update. Version 1 of the check overwrote it with gpu-health 3 of 4 GPUs. Version 2 skips nodes that are already drained, so the admin's reason survives.](images/hc-bug.svg)

Version 1 drained whenever GPUs were missing, whatever state the node was in. We drained `gpu001` by hand for planned work, then removed a GPU:

```bash
# drain gpu001: running jobs finish, no new ones start; the reason shows in
# sinfo -R
scontrol update nodename=gpu001 state=drain reason="CHG-2044 firmware update"
```

```text
drain|gpu-health: 3/4 GPUs visible|root(0)
```

The change ticket's reason was gone, replaced by the health check's. The next admin to look sees a hardware problem and opens a hardware ticket for a node that's down for planned firmware work. Worse, when the firmware work ends and someone resumes the node, nothing records that it was ever drained for a change.

Version 2 skips nodes that are already drained. Same test:

```text
drain|CHG-2044 firmware update|root(0)
```

The admin's reason survives. When the admin resumed the node with the GPU still missing, the next check drained it with `gpu-health: 3/4 GPUs visible`, which is the behaviour you want.

> [!TIP]
> If you run several checks (GPUs, disks, Pyxis, mounts), have one `HealthCheckProgram` call them all and drain once with the first failure as the reason. Several scripts racing to set a reason produce the same overwrite problem.

What should a real check test?

---

## What a real check should test

![Terminal list of real checks: GPU count with nvidia-smi, ECC and retired pages, a quick DCGM test, and NHC for everything else. Keep the periodic check short and run slow tests elsewhere.](images/hc-real.svg)

<details class="callout note hint">
<summary>Quick hint: What is ECC?</summary>

Error-correcting memory: it fixes some memory errors on its own. Uncorrectable errors, and memory pages the GPU has retired, are a sign that the card is unreliable.

</details>

The device count catches "the GPU is gone". It doesn't catch a GPU that's present but broken. On real hardware, sites usually add (docs-only here, no GPUs in the lab):

| Check | Tool |
| --- | --- |
| Expected GPU count | `nvidia-smi -L \| wc -l` |
| Uncorrectable ECC errors, retired or remapped pages | `nvidia-smi -q -d ECC,PAGE_RETIREMENT` (fields vary by GPU generation) |
| A quick functional test | NVIDIA DCGM: `dcgmi diag -r 1` |
| Everything else (mounts, disk, daemons) | LBNL Node Health Check (NHC), a framework built for `HealthCheckProgram` |

Keep the periodic check short (it's killed after 60 seconds) and run the slow diagnostics from a prolog or epilog, or on demand.

One more thing arrives in 26.11: drain one GPU, not the node.

---

## 26.11: drain one GPU, not the node

![Terminal comparison. Through 26.05 one bad GPU drains the whole node. In 26.11 only that GPU is drained and the node becomes DEGRADED, using scontrol update with TresName gres gpu, Index 3 and Action Drain. The rest of the node stays schedulable.](images/hc-2611.svg)

Docs-only: Slurm 26.11 was at rc1 when this was written, and these come from its release notes and man pages.

The 26.11 release notes list "per-device drain of [GRES](/references/glossary?id=gres "Generic RESource: Slurm's way of describing things other than CPUs and memory, such as GPUs, that a job can ask for.") devices, CPUs, and memory with `scontrol update TresName=... Action=Drain`" and "the DEGRADED node state for nodes with drained TRES". From `scontrol(1)`:

```bash
# drain one GPU (index 3) on tux1; the rest of the node keeps working
scontrol update TresName=gres/gpu NodeName=tux1 Index=3 Action=Drain Reason=bad_gpu
# list the GPUs drained this way
scontrol show drainedtres
```

```text
NodeName=tux1 TresName=gres/gpu Index=0,2 Uuid=GPU-aaa,GPU-bbb Reason=ecc
```

What changes for the story above:

- One GPU bad: through 26.05: drain the whole node. In 26.11: drain that GPU; node becomes `DEGRADED`.
- Other GPUs on the node: through 26.05: idle until resume. In 26.11: `sinfo(1)`: "The rest of the node stays schedulable".
- A UUID-tracked GPU stops being reported: through 26.05: `slurmd` won't start (our test). In 26.11: its index is drained automatically, shown as `gpu(IDX:1)(gres/gpu:not_found)`. The node is also marked `INVAL` unless `SlurmctldParameters=drain_absent_gres` is set, which keeps it up.
- Return to service: through 26.05: `state=resume`. In 26.11: `TresName=... Action=Resume`; `state=RESUME_KEEP_TRES` returns the node but keeps drained GPUs drained.

`MaxDrainedTres` on a `NodeName` line drains the whole node once too many of its parts are drained. With these, the check above would drain the missing index instead of the node, and bob's 1-GPU job would have run on one of the three good GPUs.

Back to the queue that got eaten.

---

## Back to the queue

With the check in place, the GPU falls off at 02:13, and at the next interval the node drains with `gpu-health: 7/8 GPUs visible`. The job running on it finishes or fails on its own; no new job lands there. The forty jobs that would have failed run elsewhere. In the morning there's one drained node with a precise reason, and a hardware ticket.

Nothing changed in the GPU. Slurm got told to look.

**Takeaway:** `slurmd` only checks GPU devices when it starts; a `HealthCheckProgram` that compares expected and visible GPUs and drains (never resumes, never overwrites an existing drain) keeps a broken node from eating the queue, and 26.11 can drain just the bad GPU.

**Next:** [Part 5, Metrics into VictoriaMetrics](/fields/schedulers/slurm-ai-clusters/metrics-openmetrics.md), puts drained nodes, idle CPUs and pending jobs on a graph.

<details class="callout tip hint ari">
<summary>Ari's rule: a check drains, it never resumes</summary>

Let the script take a node out and write the reason, but leave putting it back to a person, and never overwrite a reason someone already wrote.

</details>

---

## Version notes

**Rerun on 26.05.5.** The page's check ran as the node's `HealthCheckProgram` (every 30 seconds) on a throwaway GPU node with eight stand-in device files, with the device path changed to match. The results were the page's:

- With the plain `slurmd` and one device file removed, a restart gave `error: Waiting for gres.conf file ...`, then about 19 seconds later `fatal: can't stat gres.conf file ...: No such file or directory`, in a loop, and the node went `DOWN+NOT_RESPONDING`.
- With the check installed and a 1-GPU job running, removing one device made the node `draining` with `gpu-health: 7/8 GPUs visible` within about 16 to 24 seconds. The running job kept going. A second 1-GPU job from another user waited with `Nodes required for job are DOWN, DRAINED or reserved for jobs in higher priority partitions`, while seven GPUs were idle.
- With the device back for 40 seconds the node stayed drained. After `scontrol update ... state=resume` the waiting job started.
- The bug reproduces: with version 1 (no "already drained" line), a node drained by hand with `CHG-2044 firmware update` had its reason replaced by `gpu-health: 7/8 GPUs visible` at the next run, and with version 2 the reason survived. After a resume with the GPU still missing, the next run drained the node again with the health check's reason.

Docs-only still: the per-device drain and `DEGRADED` state of 26.11, a check built on `nvidia-smi`, and the 60-second limit on the program.

---

---

## References

- [slurm.conf(5)](https://slurm.schedmd.com/slurm.conf.html#OPT_HealthCheckProgram): `HealthCheckProgram`, `HealthCheckInterval`, `HealthCheckNodeState`.
- [scontrol(1)](https://slurm.schedmd.com/scontrol.html): `update NodeName=... State=DRAIN|RESUME`, and in 26.11 `TresName=... Action=Drain`, `show drainedtres`, `RESUME_KEEP_TRES`.
- [gres.conf(5)](https://slurm.schedmd.com/gres.conf.html): `File=` device paths.
- [Slurm 26.11 release notes](https://github.com/SchedMD/slurm/blob/master/RELEASE_NOTES.md): per-device drain and the DEGRADED state.
- [LBNL Node Health Check](https://github.com/mej/nhc): a health-check framework for Slurm.
- [NVIDIA DCGM: diagnostics](https://docs.nvidia.com/datacenter/dcgm/latest/user-guide/dcgm-diagnostics.html): `dcgmi diag` run levels.
- [When jobs won't die](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) and [SlurmdSpoolDir is full](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md): two other reasons nodes drain.

<!-- related-block -->
<div class="see-also">

**See also**

- [Back From the Repair Shop: Is This Node Fit to Return to Service?](/fields/schedulers/slurm-smoke-tests/slurm-smoke-node-readiness.md) — Why idle does not mean a node is healthy, what Slurm does when hardware and slurm.conf disagree (and how config_overrides hides it), and a reservation fence for a probe job.
- [Containers on Slurm with Pyxis and Enroot](/fields/schedulers/slurm-ai-clusters/containers-with-pyxis.md) — Running Slurm job steps in containers with Pyxis and Enroot - the node that silently ran outside the container, read-only images, mounts, node-local paths, named containers, and the PyTorch env hook.
- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [Slurm Metrics Without an Exporter: OpenMetrics into VictoriaMetrics](/fields/schedulers/slurm-ai-clusters/metrics-openmetrics.md) — Slurm 25.11+ serves OpenMetrics from slurmctld - scraping it into VictoriaMetrics, idle CPUs fixed by DefMemPerCPU, MiB in _bytes metrics until 26.11, open access, and a tested alert.
- [SlurmdSpoolDir Is Full: The Drain That Is Not About the Spool Directory](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) — Why slurmd drains node with reason "SlurmdSpoolDir is full", why culprit is filesystem underneath, what slurmd keeps in spool directory, a triage runbook, how to stop jobs from filling the disk.
- [The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early](/fields/system-administration/cluster-reliability-journey.md) — A field told as a role, from one sick node eating a queue through health checks, memory pressure and failing GPUs to safe automatic action, and where it branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Back From the Repair Shop: Is This Node Fit to Return to Service?](/fields/schedulers/slurm-smoke-tests/slurm-smoke-node-readiness.md) — Why idle does not mean a node is healthy, what Slurm does when hardware and slurm.conf disagree (and how config_overrides hides it), and a reservation fence for a probe job.
- [Containers on Slurm with Pyxis and Enroot](/fields/schedulers/slurm-ai-clusters/containers-with-pyxis.md) — Running Slurm job steps in containers with Pyxis and Enroot - the node that silently ran outside the container, read-only images, mounts, node-local paths, named containers, and the PyTorch env hook.
- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early](/fields/system-administration/cluster-reliability-journey.md) — A field told as a role, from one sick node eating a queue through health checks, memory pressure and failing GPUs to safe automatic action, and where it branches.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.

</div>
