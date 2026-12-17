---
id: slurm-intro
sidebar_label: Schedulers Intro
order: 1
summary: What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
level: beginner
type: concept
domains: [systems-and-hpc, schedulers]
tags: [slurm, hpc]
relations:
  related: [slurm-job-script-tale, slurm-slurmstepd]
---
# Schedulers: The Traffic Controller Nobody Thanks Until It Breaks

> **Directory index for `schedulers/`.** What a scheduler is, what it decides, who else does the job, and how Slurm is put together. **What to keep:** one question (who runs, where, when) and three daemons. Everything else on this page is a door to a deeper page.

**Where this page goes:** what a scheduler decides → the two things called "scheduler" → who else does the job → the ideas they share → why Slurm → its three daemons → where to read next.

---

## What a scheduler actually does

![Terminal strip. In: limited resources and competing demands. Out: who runs, where and when. Queues, fairshare, backfill, cgroups and reservations all answer that one question.](images/in-what.svg)

Dana looks after a cluster that forty people share, and every one of them wants the nodes now.

<details class="callout note hint">
<summary>Quick hint: What are a cluster, a node and a job?</summary>

A **cluster** is many computers wired together to work as one. Each computer in it is a **node**. A **job** is a request for some of those nodes for some time, plus the program to run on them.

</details>

![Terminal panel. squeue shows job 1201 pending with the reason Resources and job 1202 running on node07. Forty people share one cluster.](images/in1-queue.svg ':class=story-sketch')

You have jobs. You have people who want them to run. You have machines that can only hold so many at once. Somebody has to decide, and that somebody is the scheduler. Strip away the vendor jargon and every one of them, from a single CPU to a 10,000-node cluster, answers the same question:

> **Given limited resources and competing demands for them, decide who runs, where, and when.**

![Terminal panel. Limited resources and competing demands, so the scheduler decides who runs, where and when. That is the whole job of a scheduler.](images/in1-who.svg ':class=story-sketch')

That's the whole job. It's why your job sits at `PD` and nothing is broken: the scheduler is telling you it isn't your turn, and the reason column says why. Priority queues, fairshare, backfilling, cgroups and reservations are the rules it uses to decide, so nobody has to babysit the queue by hand.

If those five words flew past you, good: that is the intended speed. Each one gets a few lines further down this very page, and most get a whole page of their own later. For now just catch the keywords, like a tourist collecting postcards. (And `PD` is simply *pending*: waiting.)

One catch before we go on: the word "scheduler" means two very different things, and one of them is running inside the machine you're reading this on.

## Two very different meanings of "scheduler"

The word means two different things, and mixing them up costs you an afternoon. Here is the real output of each.

The first, on the machine I'm typing on (Linux 7.0.0-48, my own run):

```text
$ ps -o pid,psr,cls,pri,comm -p $$
    PID PSR CLS PRI COMMAND
 194642   7  TS  19 bash

$ chrt -p $$
pid 194642's current scheduling policy: SCHED_OTHER
pid 194642's current scheduling priority: 0
pid 194642's current runtime parameter: 2800000
```

The kernel put this shell on CPU core 7 (`PSR`), in the ordinary time-sharing class (`TS`, `SCHED_OTHER`). Nobody asked it to, and the runtime parameter is in nanoseconds: 2,800,000 is 2.8 milliseconds. That is the **OS process scheduler**. It lives inside the Linux kernel (e.g. CFS, the Completely Fair Scheduler), decides which thread runs on which core *right now* for a few milliseconds at a time, and its unit of work is a thread or process. You never see it work. It just happens, at microsecond to millisecond timescale.

The second, from the cluster side (an example in the format `squeue` documents, not a real cluster):

```text
$ squeue -u dana
 JOBID PARTITION  NAME  USER ST   TIME NODES NODELIST(REASON)
  1201       gpu train  dana PD   0:00     4 (Resources)
  1202       gpu  eval  dana  R  13:02     1 node07
```

Here a person is *waiting*, and watching. This is the **cluster job scheduler**: a separate daemon layered on top of many machines (Slurm, PBS, LSF...), deciding which multi-hour or multi-day job runs on which set of nodes, potentially hours or days from now. Its unit of work is a job, and one job spawns many processes and threads. Timescale: minutes to days. Everyone can see it, because everyone is standing in its queue.

**So far:** one word, two schedulers. The kernel's picks a thread for milliseconds; the cluster's picks a job for minutes to days.

**This directory is about the second kind** — cluster/workload managers, with Slurm as the primary subject, since that's what the majority of production HPC and AI-training clusters run today. The OS-level scheduler still matters (it's *why* CPU affinity and NUMA binding are worth caring about — see the [parallel execution & affinity guide](/fields/benchmarks/parallel-execution-affinity-master-guide.md) in the benchmarks series), but it's not what `schedulers/` is documenting.

So Slurm runs the show here. Who else is in this business?

---

## The job-scheduler landscape

**You are here:** part 3 of 6. Slurm isn't alone, so first, who else does this job.

![Terminal list of schedulers. Slurm, the closest thing to a default. PBS, mature and common in industry. LSF, enterprise with commercial support. Grid Engine, older academic clusters. Kubernetes, container-first workloads. HTCondor, many small loose jobs.](images/in-land.svg)

Slurm isn't the only option. You'll meet the others on legacy systems, in vendor documentation and in job-portability arguments, and knowing them makes it clear *why* Slurm became the default on most modern clusters.

- **Slurm** (Open source, SchedMD): Plugin-based, scales to the largest systems on TOP500, the closest thing to a current default. Where you'll find it: most modern academic & national HPC centers, most GPU/AI training clusters.
- **PBS / PBS Pro / OpenPBS** (Originally NASA-developed): Mature, well-documented, still common in industry HPC (aerospace, oil & gas). Where you'll find it: many legacy HPC centers, some commercial HPC.
- **LSF (Load Sharing Facility)** (IBM): Strong commercial support, heavy enterprise integration features. Where you'll find it: enterprise & pharma/life-sciences HPC.
- **SGE / Grid Engine** (and descendants like UGE) (Sun Microsystems → various forks): Historically very common before Slurm's rise. Where you'll find it: older academic clusters, some bioinformatics shops.
- **Kubernetes schedulers** (kube-scheduler, Volcano, Kueue) (Cloud-native ecosystem): Built for elastic, container-first workloads rather than batch HPC jobs — see [isolating GPU workloads](/fields/devops/kubernetes/isolating-gpu-workloads.md) for how the two compare. Where you'll find it: increasingly common for containerized ML training workloads.
- **HTCondor** (University of Wisconsin–Madison): Optimized for opportunistic, loosely-coupled workloads rather than tightly-coupled MPI jobs. Where you'll find it: high-throughput (many small/independent jobs) computing, grid computing.

> [!TIP]
> If you're moving between sites or reading someone else's job scripts, the *concepts* below translate almost directly across all of these — only the command names and config file syntax change (`sbatch` ↔ `qsub` ↔ `bsub`, `squeue` ↔ `qstat` ↔ `bjobs`, and so on).

Different command names, same ideas. Which ideas, exactly?

---

## The core concepts every scheduler shares

**You are here:** part 4 of 6. **What to keep:** these names; the rest of the directory is each one in depth.

![Terminal list of the concepts every scheduler shares: partition, job, fairshare, backfill, preemption and reservation, each in a few words.](images/in-core.svg)

Whichever tool sits on top, the same ideas keep showing up. Learn them once and every scheduler's documentation gets easier to read:

- **Queue / Partition** — a logical pool of nodes with shared limits (max walltime, max job size, which users can submit). Slurm calls these *partitions*; PBS and others usually call them *queues*.
- **Job** — a request for resources (`N` nodes, `M` cores, `T` time) plus something to run once those resources are granted.
- **Priority & Fairshare** — the algorithm deciding *whose* queued job runs next. Fairshare specifically balances priority against how much of the cluster a user/group has already consumed recently, so heavy recent users don't perpetually crowd out lighter ones.
- **Backfill scheduling** — letting *smaller* jobs jump ahead in the queue and fill idle gaps, as long as doing so doesn't delay the start time already promised to a larger, higher-priority job waiting for enough nodes to free up. This is why a tiny job sometimes starts before a big one that's been queued longer — it's not favoritism, it's gap-filling.
- **Preemption** — letting an urgent job evict a running, lower-priority one: the victim is cancelled, suspended, or put back in the queue (*requeued*) to start again later. It is off by default in Slurm. [Dying Politely](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) covers what the victim must do to survive it.
- **Reservations** — blocking off nodes for a specific purpose (maintenance, a guaranteed-start job, a demo) ahead of time, bypassing normal queue ordering for that block. [Calling Dibs on Nodes](/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance.md) shows how it works in Slurm, including what happens to jobs that are running when the window opens.
- **Node health checking** — automated pre/post-job verification that a node is actually healthy (memory, GPUs, filesystem mounts, network) before the scheduler trusts it with real work. NHC is the common open-source tool for this on Slurm clusters.
- **Accounting / cgroup containment** — tracking and *enforcing* what a job actually consumes, not just what it requested — this is exactly the gap [`pam_slurm_adopt`](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md) closes for SSH sessions that would otherwise slip outside this accounting entirely.

Plenty to juggle, then, and yet one tool became the default way to juggle it. Why that one?

---

## Why Slurm, specifically

**You are here:** part 5 of 6.

![Terminal list of reasons Slurm became the default: open source with no licence cost, a plugin architecture, proven at the largest scale, and first-class GPU awareness. Listed in rough order of practical impact.](images/in-why.svg)

<details class="callout note hint">
<summary>Quick hint: What is the TOP500?</summary>

A twice-yearly public ranking of the 500 fastest supercomputers in the world. It is a rough guide to which software runs at the largest scale.

</details>

A few reasons Slurm has become the default choice for new HPC and AI-training clusters, in rough order of practical impact:

1. **Open source, no licensing cost** — a real factor at scale, where commercial per-node licensing adds up fast.
2. **Plugin architecture** — cgroups, PAM integration, accounting backends (like `slurmdbd` + MariaDB), health checks, and GPU/topology-aware scheduling are all pluggable rather than bolted on.
3. **Proven at the largest scales** — it's what a large share of TOP500 systems run, which means the rough edges at extreme scale have mostly already been found and fixed by someone else.
4. **First-class GPU/accelerator awareness** — `--gres`, `--gpu-bind`, and topology-aware placement make it a natural fit for the GPU-dense clusters most new HPC and AI infrastructure is built around today.

(`--gres`, `--gpu-bind`: yes, they look like cat-on-keyboard flags. They arrive on the GPU pages, and nobody will quiz you before then.)

Good reasons. But what is it actually made of? Three programs, it turns out, and each has one job.

---

## The Slurm architecture, at a glance

**You are here:** part 6 of 6. **What to keep:** three daemons, one job each: the brain, the memory, the muscle.

![The Slurm daemons: slurmctld, the brain, decides what runs where and when; slurmd on every compute node launches job steps; slurmdbd, the memory, stores accounting; sacct, sacctmgr and sreport talk to slurmdbd; MUNGE signs every message.](images/in-sc-arch.svg ':class=scrolly')

1. **slurmctld**, the brain: one per cluster, it decides what runs where and when.
2. **slurmd**, the muscle: one on every compute node, it launches and contains the job steps.
3. **slurmdbd**, the memory: it records who ran what, for how long.
4. The clients **sacctmgr**, **sacct** and **sreport** are not daemons: they go through slurmdbd.
5. **MUNGE** signs every message between all of them.

Every page in this directory uses this shape. The same three, with the detail:

<details class="callout note hint">
<summary>Quick hint: What is MUNGE?</summary>

A small service that signs every message between Slurm's programs, so one program can trust that another is who it says it is.

</details>

Fair warning: the list below name-drops config settings (`AccountingStorageEnforce`, `task/cgroup`, `PrologFlags=contain`) and two PAM modules (`pam_slurm_adopt`, `pam_systemd`) you haven't met. That's fine. Read them as road signs: you pass them at speed, and we stop at each one later.

- **`slurmctld`** — the decision-maker. Tracks partition/node state, runs the scheduling algorithm, decides what runs where and when — and *enforces* account limits, when `AccountingStorageEnforce` tells it to.
- **`slurmdbd`** — the memory. Persists accounting data (who ran what, for how long, using how much) plus accounts, limits and QOS definitions to a database, which is what fairshare calculations and usage reporting draw from.
- **`slurmd`** — the muscle. Runs on every compute node, actually launches job steps, and (with `task/cgroup` + `PrologFlags=contain` enabled) enforces resource containment — including adopting SSH sessions via `pam_slurm_adopt` (which also needs `pam_systemd` out of the way).
- **`sacctmgr`** and friends (`sacct`, `sreport`) — not daemons, but command-line clients that read and write accounting data *through* `slurmdbd`. All of this traffic is authenticated with **MUNGE**.

**So far:** the brain decides, the muscle runs, the memory remembers. Every operational task you'll do — a rolling reboot, a security hardening pass, a Slurm version upgrade — ultimately comes down to safely coordinating these roles without letting them get out of sync with each other.

> [!NOTE]
> "`slurmdbd` stores the limits" and "`slurmdbd` enforces the limits" are different claims, and only the first is true. See [Slurm multi-tenancy: who stores the rules, who enforces them](/fields/schedulers/slurm-accounting-multi-tenancy.md).

That's the whole machine. The only question left is which door to open first.

---

## Where to go from here

**You are here:** the end of the page, so this is the door list. **What to keep:** pick the line that matches your problem; ignore the rest for now.

![Terminal list of where to go next: a shared cluster leads to multi-tenancy, a job that will not start to pending jobs, a vanished job to sacct forensics, GPU training to AI clusters, and a maintenance window to the reboot order.](images/in-where.svg)

- New to Slurm entirely? Start with the [official Slurm quickstart](https://slurm.schedmd.com/quickstart.html) for the user-facing side (`sbatch`, `srun`, `squeue`) before diving into the admin-focused posts here.
- Sharing a cluster between teams? [Slurm multi-tenancy](/fields/schedulers/slurm-accounting-multi-tenancy.md) covers associations, limits, QOS and fairshare — and the one missing `slurm.conf` line that makes limits do nothing.
- Running more than one GPU generation? [Mixing GPU types in Slurm](/fields/schedulers/slurm-mixed-gpus/README.md) explains heterogeneous jobs, the bare-`|` constraint trap, and why mixed training disappoints.
- Users asking why their job won't start? [Why Is My Job Still Pending?](/fields/schedulers/slurm-pending-jobs/README.md) reads the reason column, opens up the priority number, and finds the limits that make jobs wait forever.
- Running GPU training? [Slurm for AI Clusters](/fields/schedulers/slurm-ai-clusters/README.md) covers topology-aware placement, launching PyTorch across nodes, containers with Pyxis, GPU health checks and metrics, with a [lab cheatsheet](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) to build your own test cluster.
- Already running a cluster and hardening it? Start with [pam_slurm_adopt](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md) — it's a small config change that closes a real, commonly-overlooked gap.
- Planning your next maintenance window? [the reboot order](/fields/schedulers/slurm-cluster-operations/slurm-reboot-order.md) is the checklist to have open in a second tab while you work.
- Want urgent jobs to bump low-priority ones, and the bumped ones to restart? [The Guest List](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) sets up QOS preemption, [The Receptionist Who Rewrites Your Badge](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) adds a Lua submit script that routes jobs for you, and [Who Gets Told What](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md) lists every signal a job receives and who hears it.
- Planning to upgrade from an older Slurm? [The Changelog Nobody Reads](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) collects what changed between 23.11 and 26.05, with the security-fix timeline.
- Want to know the cluster still works after a change? [Slurm Smoke Tests](/fields/schedulers/slurm-smoke-tests/README.md) is a six-part series of tested checks for the control plane, config changes, upgrades, policy and nodes.
- A job vanished and nobody knows why? [Autopsy of a Job](/fields/schedulers/slurm-sacct-job-forensics.md) reads the record `sacct` keeps of how it ended.
- Curious what a single job actually goes through? [The job-script tale](/fields/schedulers/slurm-inside-a-job/slurm-job-script-tale.md) follows one script from `sbatch` to exit, and [slurmstepd](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md) explains the process that babysits it on the node.
- Wondering how scheduler decisions (rank placement, node allocation) connect to the performance numbers you actually measure? That's where this directory hands off to the [benchmarks series](/fields/benchmarks/benchmarking-guide.md) — specifically the [parallel execution & affinity guide](/fields/benchmarks/parallel-execution-affinity-master-guide.md), which picks up exactly where Slurm's node allocation leaves off.

<details class="callout tip hint ari">
<summary>Ari's rule: ask which of the three questions is stuck</summary>

Every scheduling problem is one of three: who goes first, where does it run, when does it start. Name which one is stuck before you touch any setting.

</details>

---

## References

- [Slurm Quick Start User Guide](https://slurm.schedmd.com/quickstart.html): commands and the daemon architecture.
- [Slurm Quick Start Administrator Guide](https://slurm.schedmd.com/quickstart_admin.html): slurmctld, slurmd, slurmdbd and how they're configured.
- [Slurm overview](https://slurm.schedmd.com/overview.html): what Slurm does and its plugin design.
- [Slurm accounting](https://slurm.schedmd.com/accounting.html): slurmdbd, sacctmgr and `AccountingStorageEnforce`.
- [MUNGE](https://github.com/dun/munge): the authentication service the daemons use.
