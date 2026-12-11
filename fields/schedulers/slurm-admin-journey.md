---
id: slurm-admin-journey
title: "The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster"
sidebar_label: "The Slurm admin journey"
summary: A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
level: beginner
type: journey
status: stable
domains: [schedulers, systems-and-hpc]
relations:
  related: [slurm-intro, slurm-pending-reasons, slurm-accounting-multi-tenancy, slurm-preemption-requeue-signals, slurm-reboot-order, slurm-smoke-control-plane, sysadmin-journey, kubernetes-journey]
---
# The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster

> One field, told from the inside. Ari is a composite, not a real person, and this is the seat where the machine meets forty people who all want it now. The order of the stages is the usual one, and every page this points to is real. Read it once from above, then follow whichever door pulls at you.

---

## The question in the hallway

*"My job has been pending for three days. Is the cluster broken?"*

It almost never is. The cluster is doing exactly what it was told, and what it was told is the real subject: forty people share a set of GPUs, and somebody has to decide who goes first, where each job lands, and what happens when one misbehaves. Slurm does that deciding. A Slurm administrator is the person who wrote the rules, and who has to explain them kindly when they surprise someone.

Ari took the job the usual way: by being the person who knew where to look.

---

## Stage 1: the queue, and who goes first

*Why is my job pending?* The first skill is reading the scheduler's own explanation. A pending job carries a reason, and each reason means something different: some fix themselves, some never will.

- What a scheduler is, and where Slurm's pieces sit: [Schedulers: The Traffic Controller Nobody Thanks](/fields/schedulers/slurm-intro.md).
- The reason column: [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md).
- The order of the line: [Who Goes First](/fields/schedulers/slurm-pending-jobs/who-goes-first.md), where every priority weight defaults to zero.
- Why a long job can be invisible to the planner: [Backfill Tuning](/fields/schedulers/slurm-backfill-tuning.md).

Ari's habit from this stage is one the rest of the job leans on: **let the system explain itself before you guess.** `squeue`, the reason, `sdiag`. The answer is usually already written down.

## Stage 2: rules for many people

*Who may use how much?* Once there are many users, the rules need a home. Limits you set can silently do nothing if the wrong daemon enforces them, and a limit can make a job wait forever for a reason that is correct.

- Who stores the rules and who enforces them: [Slurm Multi-Tenancy](/fields/schedulers/slurm-accounting-multi-tenancy.md).
- A limit that waits forever: [Limits That Wait Forever](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md).

## Stage 3: look inside a job

*What actually ran?* A job is more than a script. The script is frozen at submission, a small daemon runs it, and cgroups decide what it may touch. When a job is gone, there are still records to read.

- [The Tale of a Slurm Job Script](/fields/schedulers/slurm-inside-a-job/slurm-job-script-tale.md): editing a script after `sbatch` changes nothing.
- [slurmstepd](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md): the small daemon that actually runs your job.
- [Slurm cgroups in Practice](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md): what really fences a job.
- [Autopsy of a Job](/fields/schedulers/slurm-sacct-job-forensics.md): reading `sacct` like a coroner.

## Stage 4: jobs must sometimes die, politely

*How do I make room without wrecking anyone's work?* Preemption is where policy meets a three-day training run. The job has to be told, given time, and able to restart.

- Setting it up: [The Guest List](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md).
- What a job is told, and when: [Dying Politely](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md).
- Routing at submit time: [The Receptionist Who Rewrites Your Badge](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md).
- When a job refuses to die: [Kill Task Failed](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md).

## Stage 5: change a live cluster

*How do I touch it without breaking anyone?* This is the stage where the job stops being reactive. Reservations block nodes ahead of time, reboots and upgrades have an order, and every change needs a way to prove it worked.

- [Calling Dibs on Nodes](/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance.md): reservations and maintenance windows.
- [Rebooting a Slurm Cluster Without Losing Your Job](/fields/schedulers/slurm-cluster-operations/slurm-reboot-order.md).
- [Upgrading Slurm](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md): the order, the window and the parts that bite.
- The proof: [The Cluster That Worked Perfectly and Remembered Nothing](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md) is a two-minute check, and [Measure Twice, Reconfigure Once](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) covers a `slurm.conf` change.

The second habit lives here: **take a baseline before you change anything.** A result only means something against a baseline taken before the change ([When Smoke Becomes a Fire Drill](/fields/schedulers/slurm-smoke-tests/slurm-smoke-regression-suites.md)).

## Stage 6: the GPU cluster

*Why is a good node a bad node?* GPUs bring their own failures and their own placement. A node can look idle and not be fit to run work, and a two-node job can run on one node.

- Drain on failure: [When a GPU Falls Off the Bus](/fields/schedulers/slurm-ai-clusters/gpu-health-checks.md).
- Place jobs sensibly: [Keep the Job on One Switch](/fields/schedulers/slurm-ai-clusters/topology-aware-placement.md) and [Your GPU Has Core Affinity. Slurm Has Socket Affinity.](/fields/schedulers/slurm-inside-a-job/slurm-gpu-affinity-socket-lie.md).
- Launch the real workload: [Launching Distributed Training on Slurm](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md).

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Reading the system's own reason | the scheduler already wrote down why |
| Thinking in policy, not machines | the rules decide who runs, not the hardware |
| Ordering operations | a reboot or upgrade done in the wrong order costs somebody's jobs |
| Proving a change | "it seems fine" is not a result, a before-and-after is |

## From above: where this field branches

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| Systems administration | the node under the scheduler | [The Sysadmin Journey](/fields/system-administration/sysadmin-journey.md) |
| Kubernetes | "drain" means the opposite there | [Draining a GPU Node With a Three-Day Run on It](/fields/devops/kubernetes/draining-a-gpu-node.md) |
| Security | users escaping their job's limits over SSH | [pam_slurm_adopt](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md) |
| Performance | where the job lands matters as much as what it runs | [The Performance Engineer's Journey](/fields/benchmarks/performance-engineering-journey.md) |
| Monitoring | seeing the queue as numbers | [Slurm Metrics Without an Exporter](/fields/schedulers/slurm-ai-clusters/metrics-openmetrics.md) |
| The people who submit | what their training jobs need | [The LLM Engineer's Journey](/fields/generative-ai/llm-engineer-journey.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one and which other worlds they reach, and lets you look at a neighbour without leaving.
