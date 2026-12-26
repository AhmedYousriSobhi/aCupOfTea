
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-inside-a-job/">Inside a Slurm Job</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice">📍 Find in the palace</a></nav>

# Slurm cgroups in Practice: What Gets Constrained, and Where the Numbers Lie

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 13 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> The intro says `slurmd` "enforces resource containment" with `task/cgroup`. This page opens that sentence up: what exactly is fenced, what is not, and how to check which one you have. Commands and option names come from SchedMD's documentation for Slurm 26.05. They were not run on a live cluster for this page, so try them on a test node first.

* * *

## The eight-GPU job that could see eight GPUs

![Terminal strip. CUDA_VISIBLE_DEVICES is a polite request that nvidia-smi ignores. Only the kernel can refuse access to a device, and ConstrainDevices asks it to; the default is no.](images/cg-hint.svg)

Picture a node with eight GPUs. A user submits a job with `--gres=gpu:2`. Slurm allocates two, sets `CUDA_VISIBLE_DEVICES` to match, and the training script behaves.

Then Dana, the admin, runs `nvidia-smi` inside the job and sees all eight.

![Terminal panel. A job that asked for two GPUs runs nvidia-smi and lists GPU 0 to GPU 7, all eight. The comment says it asked for 2 and sees all 8.](images/cg1-eight.svg ':class=story-sketch')

![Terminal panel. After CUDA_VISIBLE_DEVICES is unset, PyTorch opens GPU 5, which belongs to someone else's job. The variable was only a polite request.](images/cg1-unset.svg ':class=story-sketch')

A more curious user unsets `CUDA_VISIBLE_DEVICES`, and PyTorch happily opens a [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") that belongs to someone else's job.

<details class="callout note hint">
<summary>Quick hint: What is a cgroup?</summary>

A kernel feature that puts a fence round a group of processes. The fence can limit what they use (cores, memory) and what they may touch (devices such as GPUs). Slurm asks the kernel to build one per job.

</details>

Nothing is misconfigured here, at least not by the usual definition. `CUDA_VISIBLE_DEVICES` is a request that the [CUDA](/references/glossary?id=cuda "Compute Unified Device Architecture: NVIDIA's platform and programming model for running general-purpose code on its GPUs.") runtime politely honors. NVML tools such as `nvidia-smi` ignore it. What actually stops a process from touching a device file is the kernel, and the kernel only gets involved if Slurm asks it to. The setting that asks is `ConstrainDevices`, and its documented default is `no`.

That is the whole theme of this page. **Slurm's containment is a set of independent opt-in switches, and the shipped default for each one is off.** A cluster can run `task/cgroup` for years and still leak GPUs, cores or memory, because the plugin being loaded and the constraint being applied are two different things.

So where are the switches?

* * *

## One switchboard, two files

![Terminal list. slurm.conf loads the plugins and cgroup.conf switches the fences on. ConstrainCores, ConstrainDevices, ConstrainRAMSpace and ConstrainSwapSpace all default to no.](images/cg-switch.svg)

Two files cooperate. `slurm.conf` loads the plugins. `cgroup.conf` (same directory) decides what they enforce. Of the eight settings below, the four `Constrain*` ones are the fences the page is about. The other four are plumbing, so skim them.

| Setting | File | What it does | Default |
| --- | --- | --- | --- |
| `ProctrackType=proctrack/cgroup` | `slurm.conf` | Tracks every process in a step, so a cancel reaches all of them. | n/a |
| `TaskPlugin=task/cgroup,task/affinity` | `slurm.conf` | Loads the plugin that applies the `Constrain*` switches below. | n/a |
| `PrologFlags=Contain` | `slurm.conf` | Creates the "extern" step that [`pam_slurm_adopt`](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md) needs. | off |
| `ConstrainCores` | `cgroup.conf` | Limits a job to its allocated cores (cpuset). | `no` |
| `ConstrainDevices` | `cgroup.conf` | Limits access to GRES devices, meaning GPUs. | `no` |
| `ConstrainRAMSpace` | `cgroup.conf` | Sets soft and hard RAM limits from the allocation. | `no` |
| `ConstrainSwapSpace` | `cgroup.conf` | Limits swap on top of RAM. | `no` |
| `SignalChildrenProcesses` | `cgroup.conf` | Sends signals to all children, not just the parent process of a step. | `no` |

Two small prerequisites trip people up.

Memory constraints do nothing unless `slurm.conf` selects a memory-aware consumable resource mode (a `CR_*_Memory` value in `SelectTypeParameters`).

SchedMD's example config pairs `task/cgroup` with `task/affinity`. The `ConstrainCores` entry notes that an old hwloc bug can make `task/affinity` necessary for cpuset binding to work properly.

SchedMD's own example `cgroup.conf` turns on cores, devices, RAM and swap together. If your file is shorter than that, it is worth asking which of the four you decided to leave out and why.

> [!NOTE]
> The same example config says nodes should either set `MemSpecLimit` or declare `RealMemory` below the physical total, so the OS and daemons always have memory the jobs cannot take. Compare your node definitions with the output of `slurmd -C`.

Before you debug any of them, check which cgroup version you are on.

* * *

## cgroup v1 or v2: check before you debug

![Terminal strip. stat on /sys/fs/cgroup prints cgroup2fs for version 2 and tmpfs for version 1, legacy or hybrid. Check before you debug.](images/cg-v.svg)

`CgroupPlugin` defaults to `autodetect`, so Slurm picks whichever the node has, and mixed v1/v2 fleets are supported. The v1 plugin is marked deprecated with no new features coming, so any cluster still on v1 has a migration waiting for it.

A quick way to see which one a node runs:

```bash
stat -fc %T /sys/fs/cgroup     # cgroup2fs  -> v2 (unified)
                               # tmpfs      -> v1 (legacy or hybrid)
cat /proc/self/cgroup          # a single line starting with 0:: -> v2
```

<details class="callout note hint">
<summary>Quick hint: What is eBPF?</summary>

A way to give the kernel a tiny program that it runs on the spot. On cgroup v2, such a program is what decides which device files a process may open.

</details>

Four differences matter in practice.

**Devices are enforced with eBPF on v2.** The device controller of cgroup v2 is eBPF-based, which is why Slurm's v2 documentation tells you to read up on eBPF before debugging odd GPU-access behavior.

**Job paths changed in 26.05.** On v2 the job directories used to be named by job ID, as in `/sys/fs/cgroup/system.slice/slurmstepd.scope/job_123/`. In 26.05 they are named with an opaque ID unless you set `CgroupJobIdPaths=yes`. If you run exporters or scripts that find a job's cgroup by number, this is the first thing to check after an upgrade.

**Resource specialization behaves differently.** With v1, the cores and memory you reserve for the system are also used by `slurmstepd`. With v2, `slurmstepd` is not constrained by that reservation. SchedMD's example is an [MPI](/references/glossary?id=mpi "Message Passing Interface: The standard way for processes, on one machine or many, to exchange messages; Open MPI is a common implementation.") job whose PMI setup makes `slurmstepd` grow.

**Debian and Ubuntu** historically ship without the memory and swap controllers enabled. The `cgroup.conf` man page still lists `cgroup_enable=memory swapaccount=1` on the kernel command line for those systems, so check your distro before assuming `ConstrainRAMSpace` is doing anything.

Moving a node from v1 to v2 is a boot-parameter change (the docs list `systemd.unified_cgroup_hierarchy=1 systemd.legacy_systemd_cgroup_controller=0 cgroup_no_v1=all`), but plan it like a maintenance task: it touches every job on the node.

Now memory: two things can kill your job, and you pick one.

* * *

## Memory: two killers, pick one

![Terminal comparison. ConstrainRAMSpace: the kernel kills as soon as the limit is hit, and the step may keep running. OverMemoryKill: Slurm kills the whole step at the next sample. Pick one on purpose.](images/cg-two.svg)

<details class="callout note hint">
<summary>Quick hint: What is the OOM killer?</summary>

The kernel's last resort when memory runs out: it picks a process and kills it to free some. [OOM](/references/glossary?id=oom "Out Of Memory: The moment a machine or container has no memory left; Linux then kills a process, the OOM killer.") stands for out of memory.

</details>

Slurm has two separate mechanisms that can kill a job for using too much memory, and they behave very differently.

| | The cgroup limit | `OverMemoryKill` |
|---|---|---|
| **Who kills** | the kernel OOM killer | slurm, after polling usage |
| **What dies** | one or more processes in the step | the whole step |
| **When** | as soon as the cgroup limit is hit | at the next sample |
| **Step afterwards** | marked OOM, but may keep running | killed or cancelled |

Per the man page, with cgroup enforcement the step is flagged as OOM but keeps running, and other processes in it may carry on. For a single-process job that is invisible. For a multi-rank job it can mean one rank dies while the rest sit waiting for it. Whether that shows up as a hang or a clean failure depends on your launcher, so check what your own stack does before the first big run.

There is a middle option for exactly this problem. `TaskPluginParam=OOMKillStep` in `slurm.conf` makes Slurm kill the whole step, on all nodes, when an OOM event hits any task in it. It does not apply to the extern step, and a user can override it.

It requires the `task/cgroup` plugin, cgroup v2 and a kernel newer than 4.19. I found it in the Niflheim site documentation, which cites SchedMD ticket 25478, so read the current `slurm.conf` page for the exact wording before enabling it.

SchedMD's release notes and support replies treat the two mechanisms as incompatible: since 18.08 the default is to enforce memory with neither, and the advice is not to combine cgroup enforcement with `OverMemoryKill`. Pick one deliberately.

Three details from the man page save an afternoon.

**Soft and hard limits.** `ConstrainRAMSpace` sets the soft limit at the allocation and the hard limit at the allocation times `AllowedRAMSpace` (default 100%). Setting it above 100 can cause system-wide OOM events, because jobs may then take more than the node has.

**`AllowedSwapSpace=0` does not forbid swapping.** It limits RAM plus swap to the RAM limit. How eagerly the kernel swaps is a separate knob, and `MemorySwappiness` applies only to v1.

**There is a throughput cost.** The docs warn that `ConstrainRAMSpace` can noticeably reduce per-node job throughput, so high-throughput sites have a real trade-off to weigh.

When an OOM kill does happen, the kernel logs it. `dmesg` or the journal on the node will say so, and `sacct` should report the state as `OUT_OF_MEMORY`.

So the kernel kills the moment the limit is hit, Slurm kills at the next sample, and you pick one on purpose. But after a kill, what does `sacct` show, and can you trust it?

* * *

## Where the numbers lie

![Terminal strip. sacct shows a job in state OUT_OF_MEMORY with a MaxRSS far below its request. MaxRSS is a sample every 30 seconds, so a fast spike between two polls leaves no trace. Believe the state, not the number.](images/cg-lie.svg)

After a job dies of memory, the natural next step is `sacct -o JobID,State,ReqMem,MaxRSS`. Sometimes `MaxRSS` is far below `ReqMem`, and the job still says `OUT_OF_MEMORY`. Believe the state, not the number.

<details class="callout note hint">
<summary>Quick hint: What is RSS?</summary>

The part of a process's memory that is really sitting in RAM right now. `MaxRSS` is the largest value Slurm saw.

</details>

`MaxRSS` is a **sample**. The task-level gather plugin polls on a timer, and the default `JobAcctGatherFrequency` is 30 seconds. A process that allocates fast, spikes and dies between two polls leaves no trace in the accounting data. SchedMD staff say exactly this when users ask why a fast-growing task is under-reported.

Four more ways the number can mislead.

**The plugin decides what "RSS" means.** `jobacct_gather/linux` reads RSS from `/proc`, with `UsePSS` and `NoShare` options that change the calculation. Two clusters with different settings can report different `MaxRSS` for the same job.

**`jobacct_gather/cgroup` on v2 has no virtual memory.** The `sstat` man page notes that combination reports 0 for the virtual-memory fields, because of what the kernel exposes.

**Sampling can be switched off.** With the task interval set to 0 (as in `JobAcctGatherFrequency=task=0`), data is collected only when the job ends.

**Gathering costs something.** SchedMD's large-cluster guidance calls `jobacct_gather/none` the best choice for throughput and, if you need job accounting, says to tune the sampling interval.

If you want a number you can trust, read it from the kernel while the job is alive. On cgroup v2 each job's cgroup has `memory.events` (look for `oom_kill`) and, on newer kernels, `memory.peak`. The cgroup is removed when the job ends, so this is a live-debugging tool, not a post-mortem one:

```bash
# on the compute node, while the job runs
# the job directory name depends on your version and CgroupJobIdPaths, so look first
ls /sys/fs/cgroup/system.slice/slurmstepd.scope/
# the kernel's own event counters for the job (look for oom_kill)
cat /sys/fs/cgroup/system.slice/slurmstepd.scope/<job-dir>/memory.events
# the highest memory use the kernel saw (newer kernels)
cat /sys/fs/cgroup/system.slice/slurmstepd.scope/<job-dir>/memory.peak
```

And one more place nobody looks: the scope systemd keeps for Slurm.

* * *

## systemd and the scope nobody sees

![Terminal strip. systemd owns the cgroup tree and hands slurmstepd.scope to Slurm. Step processes live there and not under slurmd, so restarting slurmd leaves the jobs running.](images/cg-scope.svg)

<details class="callout note hint">
<summary>Quick hint: What is systemd?</summary>

The program that starts and supervises services on most Linux machines. A scope is a named group of processes that it keeps track of.

</details>

On cgroup v2, Slurm cannot just build a directory tree and walk away, because systemd owns the hierarchy and will tidy up anything it did not create. Slurm's answer is a dedicated scope, `slurmstepd.scope`, delegated to Slurm. Step processes live there rather than under the `slurmd` service, so restarting `slurmd` does not take running jobs with it. A small `slurmstepd infinity` process sits in the scope to keep it alive.

Four knobs are worth knowing.

| Knob | What it does |
| --- | --- |
| `CgroupSlice` | moves the scope out of the default `system.slice`. |
| `SystemdTimeout` | is how long Slurm waits for the scope at `slurmd` start. It defaults to 1000 ms, which can be too short on a busy or virtualized node. |
| `IgnoreSystemd` | exists for development. The docs call it dangerous on a systemd machine, because systemd may modify the cgroups under running jobs. |
| `EnableControllers` | is for old kernels and old systemd (RHEL8 is the documented example) where not every controller is enabled down the tree. |

This is also where [`pam_slurm_adopt`](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md) plugs in. The `cgroup.conf` example says sites should configure it so users cannot escape the cgroups through `ssh`, and the cgroup v2 guide has its own section on running it there.

Enough theory. Here is how to verify it in ten minutes.

* * *

## Verify it in ten minutes

![Terminal list of four probes to run on a test node: show the config, list the GPUs, count the cores, and try to allocate 2 GB under a 500 MB limit. One probe per fence: it leaks, or it does not.](images/cg-verify.svg)

On a test node, with a test account:

```bash
# 1. What is Slurm configured to do?
scontrol show config | grep -E 'ProctrackType|TaskPlugin|JobAcctGather|PrologFlags|SelectTypeParameters'
cat /etc/slurm/cgroup.conf

# 2. GPUs: should list exactly the GPUs you asked for
srun --gres=gpu:1 nvidia-smi -L

# 3. Cores: affinity should match the allocation
srun --cpus-per-task=2 bash -c 'nproc; taskset -cp $$'

# 4. Memory: should die and be reported as OUT_OF_MEMORY
srun --mem=500M python3 -c "x = bytearray(2 * 1024**3); print('survived')"
# the state, what you asked for, and the sampled peak
sacct -j <jobid> -o JobID,State,ReqMem,MaxRSS
```

Read the results like this:

| Result | Meaning |
|---|---|
| `nvidia-smi -L` lists every GPU on the node | `ConstrainDevices` is off, or the GPU device files are not known to Slurm |
| `nproc` shows more cores than requested | `ConstrainCores` is off, or affinity binding is not working |
| The Python line prints `survived` | Memory is not being constrained (check `ConstrainRAMSpace`, `CR_*_Memory` and the memory controller) |
| `MaxRSS` is tiny but the state says OOM | Sampling missed the spike; the state is the truth |

> [!TIP]
> Run test 2 before and after switching on `ConstrainDevices`. Seeing eight GPUs shrink to one is the clearest way to explain this page to a colleague.

### Try it: What does each fence stop?

> **What it shows:** flip `ConstrainDevices`, `ConstrainCores` and `ConstrainRAMSpace`, and see which of the page's three probes leak.
> **Start with:** Experiment 1 (the polite hint).

[What does each fence stop? lab](/fields/schedulers/labs/cgroup-fences.html#embed ':ignore')

<details>
<summary>No lab here? The three probes, written out</summary>

**`ConstrainDevices=no`:** `srun --gres=gpu:1 nvidia-smi -L` lists every GPU on the node, not the one asked for.

**`ConstrainCores=no`:** `nproc` shows more cores than the two requested.

**`ConstrainRAMSpace=no`:** the 2 GB Python line prints `survived` under a 500 MB limit; with it on, the job dies and `sacct` says `OUT_OF_MEMORY`.

</details>

<details class="callout tip hint ari">
<summary>Ari's rule: loaded is not applied, so check the switch, not the plugin</summary>

`task/cgroup` can run for years with every fence off. Ask which `Constrain*` lines are on, then run the probe that proves each one.

</details>

* * *

## 📜 The Scroll (keep this)

```text
slurm.conf  : loads the plugins     (task/cgroup, proctrack/cgroup, PrologFlags=Contain)
cgroup.conf : switches on the fences (cores, devices, RAM, swap) -> all default OFF

            slurmstepd.scope           (v2: delegated to Slurm by systemd)
            └── job
                ├── extern step        <- pam_slurm_adopt sessions land here
                ├── batch step
                └── step 0, 1, ...     <- cpuset, devices, memory limits apply here

accounting numbers (MaxRSS ...) = periodic samples; the kernel's OOM log = the truth
```

Loading `task/cgroup` is not the same as constraining anything, and `sacct` is a sampled summary, not a flight recorder.

* * *

## References

- [Slurm: cgroup.conf man page](https://slurm.schedmd.com/cgroup.conf.html)
- [Slurm: Control Group in Slurm](https://slurm.schedmd.com/cgroups.html)
- [Slurm: Control Group v2 plugin](https://slurm.schedmd.com/cgroup_v2.html)
- [slurm-users: accounting sampling and fast-growing tasks](https://lists.schedmd.com/pipermail/slurm-users/2023-November/010597.html)
- [slurm-users: memory enforcement mechanisms and OverMemoryKill](https://lists.schedmd.com/pipermail/slurm-users/2019-October/004260.html)
- [SchedMD ticket 10538: how MaxRSS is calculated per plugin](https://support.schedmd.com/show_bug.cgi?id=10538)
- [sstat man page: jobacct_gather/cgroup on v2 and virtual memory](https://dokk.org/manpages/debian/13/slurm-client/sstat.1.en)

<!-- related-block -->
<div class="see-also">

**See also**

- [Autopsy of a Job: Reading sacct Like a Coroner](/fields/schedulers/slurm-sacct-job-forensics.md) — How to find out what happened to a job that has gone, with sacct states, exit codes (exit:signal), requeued runs, useful fields, and the neighbors scontrol, sstat and sreport.
- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
- [Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them](/fields/schedulers/slurm-accounting-multi-tenancy.md) — How slurmctld, slurmd, slurmdbd and sacctmgr split the work of multi-tenant accounting, why limits you set can silently do nothing, and how associations, TRES limits, QOS and fairshare fit together.
- [slurmstepd: The Small Daemon That Actually Runs Your Job](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md) — slurmstepd (1/step/node) bridges slurmd's fork and task start. Jobs survive slurmd restarts via SlurmdSpoolDir sockets. Covers how to find, count, and read stepds on busy nodes.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- [The Pod Killed With Memory to Spare](/fields/devops/kubernetes/oomkilled-with-memory-to-spare.md) — Why a training pod is OOMKilled on a node with memory free: three killers, per-container limits, working set, /dev/shm, QoS and a spike no dashboard caught.
- [The Server That Looked Full: Free vs Available Memory, Cache, and What Is Really Used](/fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available.md) — One real free -h snapshot explained - why free is the wrong number, what buff/cache and shared hold, why the columns sum above total, and how to find what is really used.
- [The SSH Backdoor Every Slurm Cluster Has (Until You Close It)](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md) — Why users can SSH into a node and escape their job's limits, and how pam_slurm_adopt closes the backdoor by admitting only users with a job there and adopting the session into its cgroup.
- [Your GPU Has Core Affinity. Slurm Has Socket Affinity. They Are Not Speaking.](/fields/schedulers/slurm-inside-a-job/slurm-gpu-affinity-socket-lie.md) — gres.conf Cores= schedules per socket, not core. Fix topology via l3cache_as_socket or numa_node_as_socket. Also covers four 1-GPU schemes and how MIG, MPS, and sharding isolate workloads.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Autopsy of a Job: Reading sacct Like a Coroner](/fields/schedulers/slurm-sacct-job-forensics.md) — How to find out what happened to a job that has gone, with sacct states, exit codes (exit:signal), requeued runs, useful fields, and the neighbors scontrol, sstat and sreport.
- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
- [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) — Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.
- [slurmstepd: The Small Daemon That Actually Runs Your Job](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md) — slurmstepd (1/step/node) bridges slurmd's fork and task start. Jobs survive slurmd restarts via SlurmdSpoolDir sockets. Covers how to find, count, and read stepds on busy nodes.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- [The Pod Killed With Memory to Spare](/fields/devops/kubernetes/oomkilled-with-memory-to-spare.md) — Why a training pod is OOMKilled on a node with memory free: three killers, per-container limits, working set, /dev/shm, QoS and a spike no dashboard caught.
- [The Server That Looked Full: Free vs Available Memory, Cache, and What Is Really Used](/fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available.md) — One real free -h snapshot explained - why free is the wrong number, what buff/cache and shared hold, why the columns sum above total, and how to find what is really used.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- and 1 more

</div>
