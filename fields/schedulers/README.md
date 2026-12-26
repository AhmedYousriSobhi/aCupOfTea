
# Schedulers - Overview


How a cluster scheduler decides who runs where, with Slurm as the working example.

Forty people share a cluster. Everyone wants the GPUs now. Somebody has to decide who goes first, where the job lands and what happens when it misbehaves. That somebody is the scheduler, and these pages show how Slurm does it.

## Contents

| File | Description |
|------|-------------|
| [slurm-admin-journey](/fields/schedulers/slurm-admin-journey.md) | The field told as a role: from "why is my job pending" to changing a live cluster, and where it branches |
| [slurm-intro](/fields/schedulers/slurm-intro.md) | What a scheduler does and why it matters |
| [first-job-script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) | From the user's side: tasks or CPUs, memory and time, and a script to copy. Lives in the series [First Week on a Cluster](/fields/system-administration/first-week-on-a-cluster/README.md) |
| [before-the-tea-goes-cold](/fields/schedulers/before-the-tea-goes-cold.md) | A playground: one ticket, seven hidden causes, a small cluster in your browser and a cup that cools with every command |
| [slurm-accounting-multi-tenancy](/fields/schedulers/slurm-accounting-multi-tenancy.md) | Who stores and who enforces multi-tenant rules: slurmdbd, associations, QOS, fairshare |
| [slurm-backfill-tuning](/fields/schedulers/slurm-backfill-tuning.md) | Why a short bf_window hides long jobs, and how to tune backfill with sdiag |
| [slurm-sacct-job-forensics](/fields/schedulers/slurm-sacct-job-forensics.md) | Reading sacct to find out how a job ended: states, exit codes, requeued runs |
| [slurm-inside-a-job](/fields/schedulers/slurm-inside-a-job/README.md) | Series: one job from script to node - the frozen script, slurmstepd, cgroups and GPU affinity |
| [slurm-preemption](/fields/schedulers/slurm-preemption/README.md) | Series: preemption, requeue, QOS setup, job_submit.lua and every signal Slurm sends |
| [slurm-cluster-operations](/fields/schedulers/slurm-cluster-operations/README.md) | Series: reservations, reboots, upgrades, version changes, SSH access and drain runbooks |
| [slurm-smoke-tests](/fields/schedulers/slurm-smoke-tests/README.md) | Series: smoke tests for Slurm - control plane, config changes, upgrades, policy, node readiness, and regression suites |
| [slurm-mixed-gpus](/fields/schedulers/slurm-mixed-gpus/README.md) | Series: mixing H100s and A100s in one Slurm job, and when it pays off |
| [slurm-pending-jobs](/fields/schedulers/slurm-pending-jobs/README.md) | Series: why is my job still pending - reason codes, multifactor priority, and QOS limits that wait forever |
| [slurm-ai-clusters](/fields/schedulers/slurm-ai-clusters/README.md) | Series: Slurm for AI clusters - topology, distributed training, containers, GPU health checks, metrics, and a lab cheatsheet |

## Interactive labs

| Lab | What you can do |
|---|---|
| [Before the tea goes cold](/fields/schedulers/before-the-tea-goes-cold.md?id=try-it-one-ticket-seven-causes) | Type real commands on a small cluster that remembers what you did, find out why job 14 is pending this time, and answer Laila while the tea is warm |
| [Where does the job land? lab](/fields/schedulers/slurm-ai-clusters/topology-aware-placement.md?id=try-it-where-does-the-job-land) | Pick the topology plugin and busy nodes and see whether a two-node job straddles the leaf switches |
| [Can backfill see the big job? lab](/fields/schedulers/slurm-backfill-tuning.md?id=try-it-can-backfill-see-the-big-job) | Set the backfill window, resolution and depth and see whether a 6-day job can be planned |
| [How fast does the boat go? lab](/fields/schedulers/slurm-mixed-gpus/why-mixed-training-disappoints.md?id=try-it-how-fast-does-the-boat-go) | Pick H100s and A100s and see what a synchronous training run is worth, with and without rebalancing |
| [What does each fence stop? lab](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md?id=try-it-what-does-each-fence-stop) | Flip `ConstrainDevices`, `ConstrainCores` and `ConstrainRAMSpace` and see which of the page's probes leak |
| [Who hears the warning? lab](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md?id=try-it-who-hears-the-warning) | Set `--requeue`, `JobRequeue`, `GraceTime` and `send_user_signal`, and see whether an evicted job comes back and who hears the early warning |
| [Will this job ever start? lab](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md?id=try-it-will-this-job-ever-start) | Guess the fate of eight pending jobs from what the user did, then ask for more time than the partition allows and try to fix it |
| [Who ended the job? lab](/fields/schedulers/slurm-sacct-job-forensics.md?id=try-it-who-ended-the-job) | Guess the cause of six real `sacct` records, switch `-X` and `-D` on and off, and decode any `exit:signal` pair |

## The route

| Start here if... | Read |
|------------------|------|
| You just got an account and want to run something | [Your first job script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md), day 2 of [First week on a cluster](/fields/system-administration/first-week-on-a-cluster/README.md) |
| You are new to schedulers | [slurm-intro](/fields/schedulers/slurm-intro.md), then [Inside a Slurm job](/fields/schedulers/slurm-inside-a-job/README.md) |
| Jobs misbehave or nodes drain | [slurm-kill-task-failed](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md), [slurm-spool-dir-full](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) |
| You run a multi-user cluster | [slurm-accounting-multi-tenancy](/fields/schedulers/slurm-accounting-multi-tenancy.md), [slurm-backfill-tuning](/fields/schedulers/slurm-backfill-tuning.md), [Preemption and signals](/fields/schedulers/slurm-preemption/README.md) |
| Users ask why their job isn't running, or where it went | [slurm-pending-jobs](/fields/schedulers/slurm-pending-jobs/README.md), [slurm-sacct-job-forensics](/fields/schedulers/slurm-sacct-job-forensics.md) |
| You maintain the cluster | [Cluster operations](/fields/schedulers/slurm-cluster-operations/README.md), [Smoke tests](/fields/schedulers/slurm-smoke-tests/README.md) |
| You run GPU training jobs | [slurm-signals-cheatsheet](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md), [slurm-ai-clusters](/fields/schedulers/slurm-ai-clusters/README.md), [slurm-gpu-affinity-socket-lie](/fields/schedulers/slurm-inside-a-job/slurm-gpu-affinity-socket-lie.md) |
| You want to build a lab to try all this | [lab build cheatsheet](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) |

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) — Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.

</div>
