<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-admin-journey">📍 Find in the palace</a></nav>

# The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster

<!-- related-block -->
<div class="reading-time">Beginner · Journey · 6 min read · Updated 11 Dec 2026</div>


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

<!-- related-block -->
<div class="see-also">

**See also**

- [Before the Tea Goes Cold: One Ticket, Seven Causes](/fields/schedulers/before-the-tea-goes-cold.md) — A small Slurm cluster in your browser. The same ticket hides seven different causes, every command cools your tea, and the debrief shows what you knew before you touched anything.
- [Dying Politely: Preemption, Requeue and the Signals Your Training Job Ignores](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) — How Slurm preemption modes differ, what GraceTime and --signal send and to whom, why a bash trap never fires while the trainer runs, and a requeue-safe checkpoint wrapper that cannot loop.
- [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) — What Slurm's common pending reasons mean, which ones fix themselves and which never will, what users can fix without an admin, and a small triage script tested against each reason.
- [Rebooting a Slurm Cluster Without Losing Your Job (Or Anyone Else's)](/fields/schedulers/slurm-cluster-operations/slurm-reboot-order.md) — The step-by-step order for rebooting a Slurm cluster: drain, lock access, control plane first, then front-end and compute nodes, and reopen in a controlled way.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them](/fields/schedulers/slurm-accounting-multi-tenancy.md) — How slurmctld, slurmd, slurmdbd and sacctmgr split the work of multi-tenant accounting, why limits you set can silently do nothing, and how associations, TRES limits, QOS and fairshare fit together.
- [The Cluster That Worked Perfectly and Remembered Nothing: a Two-Minute Slurm Smoke Test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md) — A six-check, two-minute Slurm smoke test (MUNGE, controller, nodes, srun, sbatch, sacct) as one script with three outcomes, tested against four injected failures and a busy cluster.
- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.
- [The Kubernetes Journey: From Inheriting a Cluster to Running an 8-GPU Job](/fields/devops/kubernetes/kubernetes-journey.md) — A field told as a role, why Kubernetes lands on you before you chose it, the stages from the five nouns through reading sick pods, access and GPUs to a job's whole life, and where the work branches.
- [The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early](/fields/system-administration/cluster-reliability-journey.md) — A field told as a role, from one sick node eating a queue through health checks, memory pressure and failing GPUs to safe automatic action, and where it branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Deep Learning Journey: From One Neuron to a Face in a Crowd](/fields/deep-learning/deep-learning-journey.md) — A field told as a role, from a single neuron through convolution and sequence models to state-of-the-art face recognition, and where the work branches into language models and image processing.
- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.
- [The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early](/fields/system-administration/cluster-reliability-journey.md) — A field told as a role, from one sick node eating a queue through health checks, memory pressure and failing GPUs to safe automatic action, and where it branches.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.

</div>
