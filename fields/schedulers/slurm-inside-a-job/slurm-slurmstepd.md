
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-inside-a-job/">Inside a Slurm Job</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-inside-a-job/slurm-slurmstepd">📍 Find in the palace</a></nav>

# slurmstepd: The Small Daemon That Actually Runs Your Job

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 14 min read · Updated 19 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> The intro draws `slurmctld` and `slurmd` and then waves at "the job". This page is about the process that sits between `slurmd` and your code. Facts come from SchedMD's Job Launch Design Guide, support tickets, slurmd man pages and the Slurm source as I read it. Nothing was run on a live cluster for this page, and some details (such as socket handling) are from source files of different versions, so they are marked where it matters.

* * *

## The middle manager nobody draws

Dana, an admin, is about to restart `slurmd` on a node full of running jobs. What will happen to them? To answer, we need the part the usual diagram leaves out.

![Terminal panel. The usual diagram: slurmctld, then slurmd, then a box labelled job. Comments say the picture skips the part where the work happens.](images/sd1-boxes.svg ':class=story-sketch')

Every architecture diagram of Slurm has the same three boxes: the controller, the compute-node daemon and the job. It is a clean picture, and it skips the part where the work happens.

<details class="callout note hint">
<summary>Quick hint: What is a daemon?</summary>

A program that runs in the background on a machine and waits for work, such as `slurmctld` on the head node and `slurmd` on each compute node. The `d` stands for <span class="echo" tabindex="0" data-echo="a program that runs in the background on a machine and waits for work">daemon</span>.

</details>

![Terminal panel. On a compute node, slurmd has a child slurmstepd for step 12345.batch, which in turn runs job.sh. The middle manager nobody draws.](images/sd1-tree.svg ':class=story-sketch')

A better org chart looks like this:

![An org chart built left to right. slurmctld, the executive, is on the head node. On the compute node slurmd, the receptionist, forks slurmstepd, the middle manager, which runs your tasks.](images/sd-sc-chart.svg ':class=scrolly')

1. **Executive**, `slurmctld`: decides who gets what and when. Deliberately kept out of task launch to protect itself from load.
2. **Receptionist**, `slurmd`: accepts requests, validates credentials, and **forks** a stepd for each step.
3. **Middle manager**, `slurmstepd`: runs one step, start to finish, on one node.
4. **Staff**, your tasks: the reason anyone showed up.

The Job Launch Design Guide says it in one dry sentence: each `slurmstepd` program executes a single job step. That sentence has consequences, and the rest of this page unpacks them.

So how many of these managers are there?

* * *

## One stepd per step per node

![Terminal count. For a two-node job with two srun steps: node 1 runs an extern, a batch and two normal stepds, four in all; node 2 runs an extern and two normal stepds, three in all. Seven small processes, none of them yours.](images/sd-count.svg)

<details class="callout note hint">
<summary>Quick hint: What is a job step?</summary>

One command run inside a job. The batch script is a step, and each `srun` inside it starts another. Every step runs on one or more nodes.

</details>

Per the guide, `slurmd` tests that the job was not cancelled since the credential was issued, then spawns a `slurmstepd` to manage the step. Every step type works this way:

| Step type | Where it runs | What it runs |
|---|---|---|
| **extern** | every node of the job, if `PrologFlags=contain` is set | Nothing of yours. It exists to hold processes started outside Slurm, like `ssh` sessions adopted by [`pam_slurm_adopt`](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md) |
| **batch** | the first node of an `sbatch` job | Your batch script |
| **interactive** | the node with your shell, for `salloc` with `LaunchParameters=use_interactive_step` | The shell or command |
| **normal** | every node of each `srun` inside the job, shown in `sacct` as `jobid.stepid` | The command given to `srun` |

A normal step has **one <span class="echo" tabindex="0" data-echo="the small process that runs one job step, start to finish, on one node">stepd</span> per node** in that step, and each stepd can run several tasks.

An invented but typical case: a two-node `sbatch` job that calls `srun` twice. On the first node you can expect an extern <span class="echo" tabindex="0" data-echo="the small process that runs one job step, start to finish, on one node">stepd</span>, a batch stepd and one stepd for each of the two `srun` steps. On the second node you can expect the extern stepd and the two step stepds. That makes four stepds on the first node and three on the second, seven small processes for one job, none of them yours.

That count matters when you hear a story about a node with a job count of 40 and a process list that looks like a small town.

And what does the <span class="echo" tabindex="0" data-echo="the small process that runs one job step, start to finish, on one node">stepd</span> do before your code runs?

* * *

## What it does before your code runs

![Terminal list of what slurmstepd does before your code runs: MPI setup, the switch plugin, the process container, then a change of user so it runs as you and not root, then I/O, environment, and finally fork and exec. slurmd runs as root and the stepd drops it.](images/sd-before.svg)

<details class="callout note hint">
<summary>Quick hint: What is a process container?</summary>

A way to mark every process of a step as belonging to it, so that cancelling the job reaches all of them, even the ones your script started in the background. Slurm builds it with the `proctrack` plugin.

</details>

The guide lists the <span class="echo" tabindex="0" data-echo="the small process that runs one job step, start to finish, on one node">stepd</span>'s functions in order. Between the fork and your first instruction, it:

1. Performs [MPI](/references/glossary?id=mpi "Message Passing Interface: The standard way for processes, on one machine or many, to exchange messages; Open MPI is a common implementation.") setup, using the appropriate plugin
2. Calls the `switch` plugin to do any network configuration
3. Creates a container for the step using a `proctrack` plugin
4. **Changes user ID** to that of the user
5. Configures I/O for the tasks, either with files or with a socket connection back to `srun`
6. Sets up environment variables, including many task-specific ones
7. Forks and execs the tasks

And in between, it runs several SPANK plugin hooks at various points.

Three observations explain things people find odd.

**The stepd is why your job runs as you.** `slurmd` runs as root. The step changes to your UID in step 4, before any task starts. A root-owned `slurmd` never runs your code directly.

**The stepd owns the container.** Process tracking (and, with the cgroup plugins, the resource limits described on the [cgroups page](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md)) is set up here, which is how "kill the job" later reaches every process.

**Output does not travel through `slurmd`.** The stepd sets up the I/O path itself, either writing to files or connecting back to `srun`.

That is the whole shape of it: `slurmd` forks and steps back, and the stepd does the preparing. Which brings us back to Dana and her restart.

* * *

## Why restarting slurmd does not kill jobs

Back to Dana's restart. An old SchedMD ticket answers the question she is asking, and every new admin eventually does: can I restart the <span class="echo" tabindex="0" data-echo="a program that runs in the background on a machine and waits for work">daemons</span> while jobs run? The reply is worth quoting in spirit. The controller keeps its state in the `StateSaveLocation` directory and the job information in the `SlurmdSpoolDir`, so as long as those directories exist, the information needed to restore state is there.

And each job is administered by its stepd, which is forked from `slurmd` and responsible for monitoring the job and collecting its resource data. **The stepd is unaffected by a `slurmd` restart**, so restarting `slurmd` does not affect the job.

![On the left the first slurmd forks the stepd for 12345.batch, which runs job.sh with PID 4242. When slurmd is restarted the old one is gone and a new one starts. The stepd is still there with the same PID, and the new slurmd finds it.](images/sd-sc-restart.svg ':class=scrolly')

1. The stepd for `12345.batch` was forked by `slurmd`, and runs the job as PID 4242.
2. Dana restarts `slurmd`. The old one goes away and a new one starts.
3. The stepd is unaffected: same process, same PID. How the new `slurmd` finds it is the next section.

The reply adds a caveat in the same breath: lose the stepd and you lose the job. It also says that in practice this almost never happens, because the stepd is small and stable. The ticket dates from 2014, so treat the folklore with some age in mind, but the design has not changed in shape.

This is why [the upgrade page](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md) can say that running jobs survive a `slurmd` upgrade, and why the same page warns that a job started before the upgrade keeps running with the old stepd.

How does `slurmd` find a running step again? Through a socket.

* * *

## The socket in the spool directory

![Terminal strip. Each stepd makes a socket in SlurmdSpoolDir named node, job id and step id; it is how a restarted slurmd finds a stepd it did not start. Do not clean this directory by hand while jobs are running.](images/sd-socket.svg)

<details class="callout note hint">
<summary>Quick hint: What is a socket?</summary>

A special file that two programs on the same machine use to talk to each other. One listens on it, the other connects to it, and the file's name tells you whose it is.

</details>

How does a freshly restarted `slurmd` find a stepd it did not start? Through the filesystem. In the source I read, each stepd creates a Unix domain socket in `SlurmdSpoolDir` with a name built from the node name, job ID and step ID:

```
# node name, job ID and step ID make up the socket's file name
<SlurmdSpoolDir>/<nodename>_<jobid>.<stepid>
```

Other tools use the same naming to talk to a running step. The stepd API describes scanning a directory for sockets whose names begin with the node name as the way to find running step <span class="echo" tabindex="0" data-echo="a program that runs in the background on a machine and waits for work">daemons</span>, and the request types on that socket include signalling tasks, asking for state and info, attaching, and listing PIDs in the container.

The older source I read creates the socket world-accessible and enforces who may do what inside the request handler, which checks for root or `SlurmUser` on privileged requests.

Two details from the source matter in practice.

**A stale socket is cleaned up with some patience.** If a connection to a socket is refused (nothing is listening), the client treats it as stray, and in the version I read it removes the socket if it is at least ten minutes old.

**A step cannot be created twice.** If a socket with the same name already exists, the stepd logs that the socket already exists and fails to start the step.

The practical rule that follows is a simple one, and the [spool directory page](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) builds on it: **do not clean up `SlurmdSpoolDir` by hand while jobs are running.** The directory is where `slurmd` and its stepds find each other. That rule is my inference from the design rather than a sentence in the docs, so check with `ls` and a test node before you improvise.

Sockets aside, who actually kills the job?

* * *

## Who actually kills the job

![Terminal list of the termination sequence: SIGCONT and SIGTERM, wait KillWait, SIGKILL, wait for all tasks, run the Epilog, send epilog_complete. If step 4 never ends, the node is drained.](images/sd-kill.svg)

A subtle point from the Job Launch Design Guide. When a job is cancelled or hits its limit, the termination sequence is described as work done by **`slurmd`**:

1. Send `SIGCONT` and `SIGTERM` to user tasks
2. Wait `KillWait` seconds if tasks remain
3. Send `SIGKILL`
4. Wait for all tasks to complete
5. Run the `Epilog`
6. Send an `epilog_complete` RPC to `slurmctld`

The stepd is the one holding the container that makes step 3 reach every process, and it is the one that reports when tasks exit. When step 4 never finishes, you get the drained node described in [Kill Task Failed](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md). One log line from a support ticket on that failure reads "STEPD TERMINATED ON <node> ... DUE TO JOB NOT ENDING WITH SIGNALS", which is the stepd's side of the same story.

The stepd is small, but it has a memory footprint too.

* * *

## The stepd has a memory footprint too

![Terminal list. MemSpecLimit reserves memory for the daemons. slurmd with the M option locks it in memory. The limits stepds and tasks run under come from the slurmd systemd service, not /etc/security/limits.conf.](images/sd-mem.svg)

The stepd is small, but on a busy node there are a lot of them, and some jobs make theirs grow. Slurm's documentation makes a few separate points:

**Reserving memory for the <span class="echo" tabindex="0" data-echo="a program that runs in the background on a machine and waits for work">daemons</span>.** `MemSpecLimit` reserves memory for system use. The `slurm.conf` description says that, with `task/cgroup` and `ConstrainRAMSpace=yes`, the compute node daemons (`slurmd` plus `slurmstepd`) are allocated that limit, and the [OOM](/references/glossary?id=oom "Out Of Memory: The moment a machine or container has no memory left; Linux then kills a process, the OOM killer.") killer is disabled for the daemons' memory cgroup.

**A version caveat.** The cgroups guide says that under cgroup v1 the reserved resources are also used by `slurmstepd`, while under cgroup v2 `slurmstepd` is **not** constrained by resource specialization. Its example is an MPI job whose PMI setup makes `slurmstepd` use a lot of memory. If those two statements seem to disagree on your version, trust a test over my summary.

**Pinning it in memory.** `slurmd -M` locks `slurmd` into memory, and the man page suggests setting `LaunchParameters=slurmstepd_memlock` in `slurm.conf` along with it. That helps on nodes that get marked DOWN during heavy swap activity.

**Limits are inherited.** The stepds, and so your tasks, run under the limits of the `slurmd` systemd service (`LimitNOFILE`, `LimitMEMLOCK`, `LimitSTACK`, `LimitCORE`), not the ones in `/etc/security/limits.conf`. Check them with `cat /proc/$(pgrep -u 0 slurmd)/limits`.

A note from Niflheim's documentation adds a multiplication that is easy to forget: `LimitNOFILE` applies per job step, so a node running N jobs needs the kernel's `fs.file-max` to allow N times that value.

There is also a variant: the step manager, a stepd with a promotion.

* * *

## The step manager: stepd with a promotion

![Terminal comparison. Before, srun asks slurmctld to create the step. With the step manager, srun asks one stepd of the job instead, which means less load and locking on the controller. Check your version's release notes.](images/sd-mgr.svg)

Newer Slurm releases changed who creates steps. Traditionally `srun` asks `slurmctld` for a step, and the controller does the work. SchedMD's SLUG 2024 slides describe a **step manager (stepmgr)** design that reduces RPC congestion and locking on the controller: one stepd of the job (the batch, extern or interactive one) is designated as the step manager, the job allocation tells clients which `slurmd` hosts it, and `srun` sends its step-create request there instead.

The slides also say that `scontrol show steps` without a job ID lists the steps managed by the controller, including the extern, batch and interactive ones.

I have only read the slides, not the release notes, so check your version's release notes for how it is enabled and which commands behave differently.

Last, how to find one on a real node.

* * *

## Field guide: find it, count it, read it

![Terminal strip. ps with grep finds the stepds, scontrol listpids lists the PIDs Slurm tracks for the job, and ls on the spool directory shows the sockets. A process missing from the list has escaped containment.](images/sd-field.svg)

**Find stepds on a node.** Their process titles carry the step ID in brackets, such as `[12345.batch]`, `[12345.extern]` and `[12345.0]`:

```bash
# list every process with its parent and age, keep the slurmstepd ones
# ([s] stops grep from matching its own command line)
ps -eo pid,ppid,etime,args | grep '[s]lurmstepd'
```

To see the independence for yourself on a test node, note a stepd's PID and parent PID, restart `slurmd`, and look again. The stepd keeps running with its PID unchanged. That is a test, not a documented guarantee, so try it before you rely on it.

**Count steps per job.**

```bash
# take every command line, cut out the [jobid.step] tags,
# count each tag and show the busiest ones first
ps -eo args | grep -o '\[[0-9]*\.[a-z0-9]*\]' | sort | uniq -c | sort -rn | head
```

**See the job's processes.** `scontrol listpids <jobid>` on the node lists the PIDs Slurm tracks for the job. If your process is running on the node and missing from that list, it escaped containment.

**Look at the sockets.**

```bash
# where this node keeps its spool directory
scontrol show config | grep SlurmdSpoolDir
# one socket per running step lives there
ls -l <that directory> | head
```

**Read the logs.** Step messages land in the node's `slurmd` log, prefixed with the step in brackets, as in `[91099.batch] error: ...`. `SlurmdDebug=debug2` gives more detail on the node while you test. Typical lines from support tickets include "Abandoning IO 60 secs after job shutdown initiated" and "done with job".

<details class="callout tip hint ari">
<summary>Ari's rule: when a node looks strange, ask which stepd owns it</summary>

Every process of your job lives under one stepd. Find that one first, and the logs, the limits and the leftover processes all start to make sense.

</details>

* * *

## Version notes

Nothing was run when this page was written. On a throwaway two-node cluster (Slurm 26.05.5), a two-node `sbatch` job that ran two `srun` steps at the same time gave these results:

- **The count.** Node 1 had three stepds, `[N.batch]`, `[N.0]` and `[N.1]`, and node 2 had two, `[N.0]` and `[N.1]`, each with parent PID 1. The page's extern stepds were not there, because the cluster does not set `PrologFlags=contain`, which matches the page's own table. A first attempt showed one `srun` step waiting (`StepId=N.TBD`) because the first step took the job's whole memory; `srun --mem=100M --exact` for each step fixed it.
- **A `slurmd` restart does not touch the stepds.** After `pkill slurmd` on node 1 (the supervisor started a new one, PID 61 then 1577) the stepds kept their PIDs and the job stayed `RUNNING`.
- **The sockets.** `SlurmdSpoolDir` held `cn001_<jobid>.0`, `cn001_<jobid>.1` and `cn001_<jobid>.4294967291` for the batch step (`4294967291` is the batch step's id), plus `cred_state` and a `job0000N` directory. `scontrol listpids <jobid>` on the node listed the batch and step PIDs, and `scontrol show steps <jobid>` showed each step with its node list.
- **The page's inference about the spool directory holds, with a sharp edge.** With the three socket files moved out of the directory and `slurmd` restarted, the stepds and their `sleep` tasks stayed alive, but the new `slurmd` answered `scontrol listpids` with "JobId does not exist on node". After `scancel`, the controller showed the job `CANCELLED` and the node idle, but two stepds and their tasks were still running on that node a minute later, invisible to Slurm. The batch step did end. The node with its sockets in place cleaned up normally.

Not run: the extern stepd, a restart during an `srun` I/O phase, `slurmstepd_memlock`, the stepmgr behaviour, and the limits that `slurmd` passes on (inside the container `/proc/<pid>/limits` showed almost everything unlimited, so there was nothing to compare).

---

## 📜 The Scroll (keep this)

```text
slurmctld  decides       slurmd  receives, validates, forks       slurmstepd  runs ONE step on ONE node

stepd types:  extern (PrologFlags=contain) | batch | interactive | normal (jobid.stepid)
before tasks: MPI setup -> switch plugin -> proctrack container -> setuid -> I/O -> env -> fork/exec
survives:     slurmd restarts (it is not slurmd's child in any way that matters)
rendezvous:   <SlurmdSpoolDir>/<nodename>_<jobid>.<stepid>   (unix socket)
dies how:     slurmd sends signals; the stepd holds the container; a stuck process leaves the stepd waiting
```

The middle manager is small, quiet, and holds the keys. Most of what is strange about Slurm on a compute node becomes less strange once you ask which stepd it belongs to.

* * *

## References

- [Slurm: Job Launch Design Guide](https://slurm.schedmd.com/job_launch.html)
- [SchedMD ticket 689: advice for running in production (restarting daemons and stepds)](https://support.schedmd.com/show_bug.cgi?id=689)
- [SchedMD ticket 11103: unkillable step log lines](https://support.schedmd.com/show_bug.cgi?id=11103)
- [SchedMD ticket 22425: STEPD TERMINATED ... DUE TO JOB NOT ENDING WITH SIGNALS](https://support.schedmd.com/show_bug.cgi?id=22425)
- [Slurm: slurmd man page (-M, `slurmstepd_memlock`)](https://www.mankier.com/8/slurmd)
- [Slurm: Control Group in Slurm](https://slurm.schedmd.com/cgroups.html)
- [Slurm source: stepd_api.c (socket naming and stale-socket cleanup)](https://third-party-mirror.googlesource.com/SchedMD/slurm/+/refs/heads/slurm-2.5/src/common/stepd_api.c)
- [SchedMD SLUG 2024: Step Management slides](https://slurm.schedmd.com/SLUG24/Step-Management.pdf)
- [Niflheim: Slurm configuration (slurmd systemd limits)](https://niflheim-system.readthedocs.io/en/latest/Slurm_configuration.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
- [Memory Locking: Keeping a Rescuer in RAM with mlockall](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md) — Why a program that rescues a machine under memory pressure must pin its own pages in RAM, what mlockall does, why the 8 MiB limit exists, and why root gets the real lock - explained with a tow truck.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [Slurm cgroups in Practice: What Gets Constrained, and Where the Numbers Lie](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md) — Which cgroup.conf switches actually fence a Slurm job, why every one of them defaults to off, how v1 and v2 differ, and why sacct's memory numbers are samples and not measurements.
- [SlurmdSpoolDir Is Full: The Drain That Is Not About the Spool Directory](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) — Why slurmd drains node with reason "SlurmdSpoolDir is full", why culprit is filesystem underneath, what slurmd keeps in spool directory, a triage runbook, how to stop jobs from filling the disk.
- [The Tale of a Slurm Job Script: Submission Is a Commitment, Not a Promise](/fields/schedulers/slurm-inside-a-job/slurm-job-script-tale.md) — Why editing a script after sbatch changes nothing, where Slurm keeps the frozen copy, what stays live, how to read the script back, and how to keep runs traceable.
- [Who Gets Told What: Every Signal Slurm Sends, and Who Actually Hears It](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md) — Which signals Slurm sends at preemption, GraceTime, --signal, time limits and scancel, whether the batch shell or the srun steps receive them, and how late they really arrive.
- [Who Starts the Ranks? OpenMP and MPI Under Slurm](/fields/system-administration/openmp-and-open-mpi/mpi-and-openmp-under-slurm.md) — How Slurm launches MPI ranks and OpenMP threads - srun direct launch, mpirun inside an allocation, PMIx as the address book, and how ntasks and cpus-per-task decide the binding trap from part 5.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Memory Locking: Keeping a Rescuer in RAM with mlockall](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md) — Why a program that rescues a machine under memory pressure must pin its own pages in RAM, what mlockall does, why the 8 MiB limit exists, and why root gets the real lock - explained with a tow truck.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) — Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.
- [SlurmdSpoolDir Is Full: The Drain That Is Not About the Spool Directory](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) — Why slurmd drains node with reason "SlurmdSpoolDir is full", why culprit is filesystem underneath, what slurmd keeps in spool directory, a triage runbook, how to stop jobs from filling the disk.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [The Tale of a Slurm Job Script: Submission Is a Commitment, Not a Promise](/fields/schedulers/slurm-inside-a-job/slurm-job-script-tale.md) — Why editing a script after sbatch changes nothing, where Slurm keeps the frozen copy, what stays live, how to read the script back, and how to keep runs traceable.
- [Who Starts the Ranks? OpenMP and MPI Under Slurm](/fields/system-administration/openmp-and-open-mpi/mpi-and-openmp-under-slurm.md) — How Slurm launches MPI ranks and OpenMP threads - srun direct launch, mpirun inside an allocation, PMIx as the address book, and how ntasks and cpus-per-task decide the binding trap from part 5.

</div>
