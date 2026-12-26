<div class="ctx-data" hidden data-section="the-core-concepts-every-scheduler-shares" data-text="Partition = pool of nodes with shared limits · Backfill fills idle gaps · Preemption off by default"></div>
<div class="ctx-data" hidden data-section="the-slurm-architecture-at-a-glance" data-text="slurmctld decides · slurmdbd remembers (accounting) · slurmd runs jobs, one per compute node"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-intro">📍 Find in the palace</a></nav>

# Schedulers: The Traffic Controller Nobody Thanks Until It Breaks

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 13 min read · Updated 26 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [The Tale of a Slurm Job Script: Submission Is a Commitment, Not a Promise](/fields/schedulers/slurm-inside-a-job/slurm-job-script-tale.md)

</div>


> **Directory index for `schedulers/`.** What a scheduler is, what it decides, who else does the job, and how Slurm is put together. If you keep one thing from this page: one question (who runs, where, when) and three daemons. Everything else here is a door to a deeper page.

---

## What a scheduler actually does

![Terminal strip. In: limited resources and competing demands. Out: who runs, where and when. Queues, fairshare, backfill, cgroups and reservations all answer that one question.](images/in-what.svg)

Dana looks after a cluster that forty people share, and every one of them wants the nodes now.

<details class="callout note hint">
<summary>Quick hint: What are a cluster, a node and a job?</summary>

A **cluster** is many computers wired together to work as one. Each computer in it is a **node**. A **job** is a request for some of those nodes for some time, plus the program to run on them.

</details>

![Terminal panel. squeue shows job 1201 pending with the reason Resources and job 1202 running on node07. Forty people share one cluster.](images/in1-queue.svg ':class=story-sketch')

You have jobs. You have people who want them to run. You have machines that can only hold so many at once. Somebody has to decide, and that somebody is the scheduler. Strip away the vendor jargon and every one of them, from a single [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") to a 10,000-node cluster, answers the same question:

> **Given limited resources and competing demands for them, decide who runs, where, and when.**

![Terminal panel. Limited resources and competing demands, so the scheduler decides who runs, where and when. That is the whole job of a scheduler.](images/in1-who.svg ':class=story-sketch')

That's the whole job. It's why your job sits at `PD` and nothing is broken: the scheduler is telling you it isn't your turn, and the reason column says why.

Priority queues, <span class="echo" tabindex="0" data-echo="the more of the cluster you used recently, the further back you stand in the queue">fairshare</span>, backfilling, cgroups and reservations are the rules it uses to decide, so nobody has to babysit the queue by hand.

If those five words flew past you, good: that is the intended speed. Each one gets a few lines further down this very page, and most get a whole page of their own later. For now just catch the keywords, like a tourist collecting postcards. (And `PD` is simply *pending*: waiting.)

One catch before we go on: the word "scheduler" means two very different things, and one of them is running inside the machine you're reading this on.

## Two very different meanings of "scheduler"

The word means two different things, and mixing them up costs you an afternoon. Here is the real output of each.

The first, on the machine I'm typing on (Linux 7.0.0-48, my own run):

```text
# $$ is the process ID of this very shell; -o picks the columns:
# PSR = the CPU it last ran on, CLS = scheduling class (TS = time-sharing)
$ ps -o pid,psr,cls,pri,comm -p $$
    PID PSR CLS PRI COMMAND
 194642   7  TS  19 bash

# chrt -p prints the scheduling policy of that process:
# SCHED_OTHER is the normal time-sharing policy of Linux
$ chrt -p $$
pid 194642's current scheduling policy: SCHED_OTHER
pid 194642's current scheduling priority: 0
pid 194642's current runtime parameter: 2800000
```

The kernel put this shell on CPU core 7 (`PSR`), in the ordinary time-sharing class (`TS`, `SCHED_OTHER`). Nobody asked it to.

The runtime parameter is in nanoseconds: 2,800,000 is 2.8 milliseconds.

That is the **OS process scheduler**. It lives inside the Linux kernel (e.g. CFS, the Completely Fair Scheduler) and decides which thread runs on which core *right now*, for a few milliseconds at a time. Its unit of work is a thread or process. You never see it work: it just happens, at microsecond to millisecond timescale.

The second, from the cluster side (an example in the format `squeue` documents, not a real cluster):

```text
# the queue, only dana's jobs (-u); ST: PD = pending, R = running;
# for a pending job the reason is in brackets at the end
$ squeue -u dana
 JOBID PARTITION  NAME  USER ST   TIME NODES NODELIST(REASON)
  1201       gpu train  dana PD   0:00     4 (Resources)
  1202       gpu  eval  dana  R  13:02     1 node07
```

Here a person is *waiting*, and watching.

This is the **cluster job scheduler**: a separate daemon layered on top of many machines (Slurm, PBS, LSF...), deciding which multi-hour or multi-day job runs on which set of nodes, potentially hours or days from now.

Its unit of work is a job, and one job spawns many processes and threads. Timescale: minutes to days. Everyone can see it, because everyone is standing in its queue.

One word, two schedulers: the kernel's picks a thread for milliseconds, the cluster's picks a job for minutes to days.

**This directory is about the second kind**: cluster and workload managers, with Slurm as the primary subject, since that's what the majority of production [HPC](/references/glossary?id=hpc "High-Performance Computing: Using many machines together, usually through a scheduler such as Slurm, to solve problems one computer cannot.") and AI-training clusters run today.

The OS-level scheduler still matters. It's *why* CPU affinity and [NUMA](/references/glossary?id=numa "Non-Uniform Memory Access: A design where memory is attached to particular CPU sockets, so reaching near memory is faster than reaching far memory.") binding are worth caring about (see the [parallel execution & affinity guide](/fields/benchmarks/parallel-execution-affinity-master-guide.md) in the benchmarks series), but it's not what `schedulers/` is documenting.

So Slurm runs the show here. Who else is in this business?

## The job-scheduler landscape

Slurm isn't the only option. You'll meet the others on legacy systems, in vendor documentation and in job-portability arguments, and knowing them makes it clear *why* Slurm became the default on most modern clusters.

| Scheduler | Comes from | What it is good at | Where you'll meet it |
| --- | --- | --- | --- |
| **Slurm** | Open source, SchedMD | Plugin-based, scales to the largest systems on the TOP500: the closest thing to a current default | Most modern academic and national HPC centers, most GPU and AI training clusters |
| **PBS / PBS Pro / OpenPBS** | Originally NASA | Mature and well documented | Many legacy HPC centers, some commercial HPC, industry HPC (aerospace, oil and gas) |
| **LSF** (Load Sharing Facility) | IBM | Strong commercial support, heavy enterprise integration | Enterprise and pharma or life-sciences HPC |
| **SGE / Grid Engine** (and descendants like UGE) | Sun Microsystems, then various forks | Historically very common before Slurm's rise | Older academic clusters, some bioinformatics shops |
| **Kubernetes schedulers** (kube-scheduler, Volcano, Kueue) | The cloud-native ecosystem | Elastic, container-first workloads rather than batch HPC jobs (see [isolating GPU workloads](/fields/devops/kubernetes/isolating-gpu-workloads.md) for how the two compare) | Increasingly, containerized ML training |
| **HTCondor** | University of Wisconsin–Madison | Opportunistic, loosely coupled workloads rather than tightly coupled MPI jobs | High-throughput computing (many small, independent jobs) and grid computing |

If you're moving between sites or reading someone else's job scripts, here is the good news: the *concepts* in the next section translate almost directly across all of these. Only the command names and config file syntax change.

| | Slurm | PBS | LSF |
| --- | --- | --- | --- |
| Submit a job | `sbatch` | `qsub` | `bsub` |
| Look at the queue | `squeue` | `qstat` | `bjobs` |

Different command names, same ideas. Which ideas, exactly?

## The core concepts every scheduler shares

![Terminal list of the concepts every scheduler shares: partition, job, fairshare, backfill, preemption and reservation, each in a few words.](images/in-core.svg)

Whichever tool sits on top, the same eight ideas keep showing up. Learn them once and every scheduler's documentation gets easier to read. Dana runs a cluster, so let's spend a Monday with her and meet them as they walk in.

**9:00. Two groups, one set of nodes.** The genomics lab and the ML team both want the same machines, and each has its own rules. Dana splits the cluster into pools with their own limits (max walltime, max job size, who may submit). Slurm calls such a pool a **partition**; PBS and others usually say *queue*.

**9:05. The first request lands.** Nobody asks for "some computer". They ask for `N` nodes, `M` cores and `T` time, plus a command to run once those are granted. That bundle is a **job**.

**9:30. Dana's phone: "why did *their* job start first?"** Because the scheduler ranks the queue. **Priority** decides whose job is next, and **fairshare** bends it: the more of the cluster you used recently, the further back you stand, so one heavy user can't crowd out everybody else forever.

**10:15. A tiny job starts ahead of a giant one that has waited longer.** Not favouritism. The giant is waiting for enough nodes to free up, the tiny one fits in the gap meanwhile, and **backfill** allows exactly that, as long as the giant's promised start time doesn't slip.

**11:40. Someone urgent walks in.** **Preemption** lets their job evict a running, lower-priority one. The victim is cancelled, suspended, or put back in the queue (*requeued*) to start again later. Slurm ships with it off. [Dying Politely](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) covers what the victim must do to survive it.

**14:00. A reminder: maintenance is Thursday.** Dana doesn't hope the nodes will be idle; she blocks them off ahead of time. A **reservation** holds nodes for a purpose (maintenance, a guaranteed-start job, a demo) and bypasses normal queue ordering for that block. [Calling Dibs on Nodes](/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance.md) shows how, including what happens to jobs still running when the window opens.

**15:30. A node starts failing quietly.** If the scheduler keeps sending real work there, jobs die one by one. **Node health checking** runs automated checks before and after jobs (memory, GPUs, filesystem mounts, network) so the node is trusted only while it is healthy. [NHC](/references/glossary?id=nhc "Node Health Check: A script that runs on a cluster node, tests it, and tells the scheduler to take the node out of service when a check fails.") is the usual open-source tool on Slurm clusters.

**17:45. Someone SSHes into a compute node to "just check something".** And their process quietly runs outside everything the scheduler tracks. That's why **accounting and cgroup containment** exists: tracking and *enforcing* what a job actually uses, not just what it asked for. [`pam_slurm_adopt`](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md) closes exactly that gap for [SSH](/references/glossary?id=ssh "Secure Shell: The encrypted protocol for logging in to a remote machine and running commands on it.") sessions.

Plenty to juggle, then, and yet one tool became the default way to juggle it. Why that one?

## Why Slurm, specifically

![Terminal list of reasons Slurm became the default: open source with no licence cost, a plugin architecture, proven at the largest scale, and first-class GPU awareness. Listed in rough order of practical impact.](images/in-why.svg)

<details class="callout note hint">
<summary>Quick hint: What is the TOP500?</summary>

A twice-yearly public ranking of the 500 fastest supercomputers in the world. It is a rough guide to which software runs at the largest scale.

</details>

A few reasons Slurm has become the default choice for new HPC and AI-training clusters, in rough order of practical impact.

First, it's open source with no licensing cost, a real factor at scale, where commercial per-node licensing adds up fast. Second, it has a plugin architecture: cgroups, PAM integration, accounting backends (like `slurmdbd` + MariaDB), health checks, and [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") and topology-aware scheduling are all pluggable rather than bolted on.

Third, it's proven at the largest scales. It's what a large share of TOP500 systems run, which means the rough edges at extreme scale have mostly already been found and fixed by someone else.

Fourth, it treats GPUs and accelerators as first-class: `--gres`, `--gpu-bind` and topology-aware placement make it a natural fit for the GPU-dense clusters most new HPC and AI infrastructure is built around today.

(`--gres`, `--gpu-bind`: yes, they look like cat-on-keyboard flags. They arrive on the GPU pages, and nobody will quiz you before then.)

Good reasons. But what is it actually made of? Three programs, it turns out, and each has one job.

## The Slurm architecture, at a glance

Read the amber tags as road signs: settings and PAM modules you haven't met yet. You pass them at speed and we stop at each one later.

![The Slurm daemons. slurmctld, the brain, tracks partition and node state, runs the scheduling algorithm and enforces account limits when AccountingStorageEnforce says so. slurmd runs on every compute node, launches job steps, contains them with task/cgroup and PrologFlags=contain and adopts SSH logins with pam_slurm_adopt, which needs pam_systemd out of the way. slurmdbd, the memory, keeps accounting data, accounts, limits and QOS in a database. sacctmgr, sacct and sreport go through slurmdbd. MUNGE signs every message. The amber tags are settings and PAM modules not met yet.](images/in-sc-arch.svg ':class=scrolly')

1. **slurmctld**, the brain: one per cluster. It tracks <span class="echo" tabindex="0" data-echo="a pool of nodes with its own limits: max walltime, max job size, who may submit">partition</span> and node state, runs the scheduling algorithm, decides what runs where and when, and *enforces* account limits when `AccountingStorageEnforce` tells it to.
2. **slurmd**, the muscle: one on every compute node, it launches the job steps. With `task/cgroup` and `PrologFlags=contain` it also contains them, and `pam_slurm_adopt` (which needs `pam_systemd` out of the way) adopts SSH logins.
3. **slurmdbd**, the memory: it keeps accounting data (who ran what, for how long, using how much) plus accounts, limits and [QOS](/references/glossary?id=qos "Quality of Service: Slurm's spelling of QoS: a named set of limits and priorities attached to jobs.") in a database. <span class="echo" tabindex="0" data-echo="the more of the cluster you used recently, the further back you stand in the queue">Fairshare</span> and usage reports draw from it.
4. The clients **sacctmgr**, **sacct** and **sreport** are not daemons: they read and write that data *through* <span class="echo" tabindex="0" data-echo="the memory: keeps accounting data, accounts, limits and QOS in a database">slurmdbd</span>.
5. **MUNGE** signs every message between all of them.

<details class="callout note hint">
<summary>Quick hint: What is MUNGE?</summary>

A small service that signs every message between Slurm's programs, so one program can trust that another is who it says it is.

</details>

The brain decides, the muscle runs, the memory remembers. Every operational task you'll do (a rolling reboot, a security hardening pass, a Slurm version upgrade) ultimately comes down to safely coordinating these roles without letting them get out of sync with each other.

> [!NOTE]
> "`slurmdbd` stores the limits" and "`slurmdbd` enforces the limits" are different claims, and only the first is true. See [Slurm multi-tenancy: who stores the rules, who enforces them](/fields/schedulers/slurm-accounting-multi-tenancy.md).

That's the whole machine. The only question left is which door to open first.

## Where to go from here

![Terminal list of where to go next: a shared cluster leads to multi-tenancy, a job that will not start to pending jobs, a vanished job to sacct forensics, GPU training to AI clusters, and a maintenance window to the reboot order.](images/in-where.svg)

Pick the line that matches your problem, and ignore the rest for now.

| If you are... | Go here |
| --- | --- |
| New to Slurm, and you want to run something today | [Your first job script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md): the user's side of the desk, from the first `sbatch` to a script you can copy. It's day 2 of [First Week on a Cluster](/fields/system-administration/first-week-on-a-cluster/README.md) |
| Looking for the official version of the same | The [official Slurm quickstart](https://slurm.schedmd.com/quickstart.html) for the user-facing side (`sbatch`, `srun`, `squeue`), before the admin-focused posts here |
| Sharing a cluster between teams | [Slurm multi-tenancy](/fields/schedulers/slurm-accounting-multi-tenancy.md): associations, limits, QOS and fairshare, and the one missing `slurm.conf` line that makes limits do nothing |
| Running more than one GPU generation | [Mixing GPU types in Slurm](/fields/schedulers/slurm-mixed-gpus/README.md): heterogeneous jobs, the bare-pipe constraint trap, and why mixed training disappoints |
| Answering users who ask why their job won't start | [Why Is My Job Still Pending?](/fields/schedulers/slurm-pending-jobs/README.md): the reason column, the priority number, and the limits that make jobs wait forever |
| Running GPU training | [Slurm for AI Clusters](/fields/schedulers/slurm-ai-clusters/README.md): topology-aware placement, launching PyTorch across nodes, containers with Pyxis, GPU health checks and metrics, with a [lab cheatsheet](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) to build your own test cluster |
| Running a cluster and hardening it | [pam_slurm_adopt](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md): a small config change that closes a real, commonly overlooked gap |
| Planning your next maintenance window | [The reboot order](/fields/schedulers/slurm-cluster-operations/slurm-reboot-order.md): the checklist to have open in a second tab while you work |
| Wanting urgent jobs to bump low-priority ones, and the bumped ones to restart | [The Guest List](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) sets up QOS preemption, [The Receptionist Who Rewrites Your Badge](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) adds a Lua submit script that routes jobs for you, and [Who Gets Told What](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md) lists every signal a job receives and who hears it |
| Planning to upgrade from an older Slurm | [The Changelog Nobody Reads](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md): what changed between 23.11 and 26.05, with the security-fix timeline |
| Wanting to know the cluster still works after a change | [Slurm Smoke Tests](/fields/schedulers/slurm-smoke-tests/README.md): a six-part series of tested checks for the control plane, config changes, upgrades, policy and nodes |
| Facing a job that vanished | [Autopsy of a Job](/fields/schedulers/slurm-sacct-job-forensics.md) reads the record `sacct` keeps of how it ended |
| Curious what one job goes through | [The job-script tale](/fields/schedulers/slurm-inside-a-job/slurm-job-script-tale.md) follows one script from `sbatch` to exit, and [slurmstepd](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md) explains the process that babysits it on the node |
| Wondering how scheduler decisions connect to the performance numbers you measure | The [benchmarks series](/fields/benchmarks/benchmarking-guide.md), specifically the [parallel execution & affinity guide](/fields/benchmarks/parallel-execution-affinity-master-guide.md), which picks up exactly where Slurm's node allocation leaves off |

<details class="callout tip hint ari">
<summary>Ari's rule: ask which of the three questions is stuck</summary>

Every scheduling problem is one of three: who goes first, where does it run, when does it start. Name which one is stuck before you touch any setting.

</details>

---

## References

- [Slurm Quick Start User Guide](https://slurm.schedmd.com/quickstart.html): commands and the daemon architecture.
- [Slurm Quick Start Administrator Guide](https://slurm.schedmd.com/quickstart_admin.html): slurmctld, slurmd, <span class="echo" tabindex="0" data-echo="the memory: keeps accounting data, accounts, limits and QOS in a database">slurmdbd</span> and how they're configured.
- [Slurm overview](https://slurm.schedmd.com/overview.html): what Slurm does and its plugin design.
- [Slurm accounting](https://slurm.schedmd.com/accounting.html): <span class="echo" tabindex="0" data-echo="the memory: keeps accounting data, accounts, limits and QOS in a database">slurmdbd</span>, sacctmgr and `AccountingStorageEnforce`.
- [MUNGE](https://github.com/dun/munge): the authentication service the daemons use.

<!-- related-block -->
<div class="see-also">

**See also**

- [First Week on a Cluster](/fields/system-administration/first-week-on-a-cluster/README.md) — Five short pages for someone who just got a cluster account. Find the right compiler, write a job script, make Python work in a job, use eight cores properly, and question 200 logs at once.
- [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) — Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.
- [Sixteen Workers, Four Times Faster](/business/hpc-industry/102-hpc.md) — A gentler HPC introduction from a Coursera course: filesystems, supercomputer architecture, modules, Slurm jobs, memory models, parallelism and high throughput computing.
- [slurmstepd: The Small Daemon That Actually Runs Your Job](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md) — slurmstepd (1/step/node) bridges slurmd's fork and task start. Jobs survive slurmd restarts via SlurmdSpoolDir sockets. Covers how to find, count, and read stepds on busy nodes.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Core AI Infrastructure Concepts: A Map](/business/hpc-industry/ai-infrastructure-core-concepts.md) — Six concepts every AI-infrastructure engineer gets asked about, each fact-checked with a 30-second answer and a pointer to where to go deeper.
- [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) — Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.
- [Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them](/fields/schedulers/slurm-accounting-multi-tenancy.md) — How slurmctld, slurmd, slurmdbd and sacctmgr split the work of multi-tenant accounting, why limits you set can silently do nothing, and how associations, TRES limits, QOS and fairshare fit together.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.
- [tmux - Keep Your Terminal Alive](/tips/tmux.md) — tmux keeps your shells running when the SSH connection drops, and puts several in one window: sessions, windows, panes, a short configuration and a workspace script.
- [Your GPU Has Core Affinity. Slurm Has Socket Affinity. They Are Not Speaking.](/fields/schedulers/slurm-inside-a-job/slurm-gpu-affinity-socket-lie.md) — gres.conf Cores= schedules per socket, not core. Fix topology via l3cache_as_socket or numa_node_as_socket. Also covers four 1-GPU schemes and how MIG, MPS, and sharding isolate workloads.

</div>
