<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/cluster-reliability-journey">📍 Find in the palace</a></nav>

# The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early

<!-- related-block -->
<div class="reading-time">Beginner · Journey · 5 min read · Updated 11 Dec 2026</div>


> One field, told from the inside. Ari is a composite, not a real person, and this is the seat of the one who keeps a large cluster's machines honest. The order of the stages is the usual one, and every page this points to is real. Read it once from above, then follow whichever door pulls at you.

---

## The node that ate the queue

One node is quietly broken. It looks idle, so the scheduler keeps handing it jobs, and each one dies in seconds. Within an hour a whole queue has been burned through, and every user thinks the cluster is down. Nothing is down. One machine is, and nobody told the scheduler.

That story is [Why Your Cluster Needs a Bouncer](/fields/system-administration/node-health-check/getting-started/why-node-health-check.md), and it is the field's reason to exist: at scale, something is always broken, and reliability is the work of finding out early, quietly and safely.

---

## Stage 1: a bouncer at the node

*Is this node fit to take work?* A health check is a small script the scheduler runs on each node, and a failing one takes the node out of rotation. The craft is in the details: what to check, and how not to drain everything on a bad day.

- Wiring it into the scheduler: [Plugging NHC into Slurm](/fields/system-administration/node-health-check/getting-started/slurm-integration.md).
- Checks that fit your hardware: [Writing nhc.conf That Actually Fits Your Cluster](/fields/system-administration/node-health-check/getting-started/writing-nhc-conf.md) and [Writing Your Own NHC Checks](/fields/system-administration/node-health-check/checks-and-remediation/custom-checks.md).
- Turning it on without a disaster: [Rolling NHC Out to a Fleet Without Draining Everything](/fields/system-administration/node-health-check/getting-started/rollout-at-scale.md), with dry run, canary and a circuit breaker.

Ari's first habit: **a check that can drain the cluster needs its own safety.** Try it in dry-run first, then on a canary.

## Stage 2: memory that looks full

*Is the machine really out of memory?* Often the alarm is wrong before the machine is. Free memory near zero is normal, and the number that matters is time lost, not bytes.

- [The Server That Looked Full](/fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available.md): free versus available.
- [Pressure Stall Information](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md): the share of time tasks spend stalled, a better alarm than free bytes.
- [The OOM Killer](/fields/system-administration/linux-memory-pressure/the-oom-killer.md): who gets thrown overboard, and why so late.

## Stage 3: hardware that fails slowly

*Can I see a [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") dying before it dies?* Often yes. GPU memory errors repeat and cluster, and the signals are there for anyone who reads them.

- [How GPU Memory Fails, and Why You Can See It Coming](/fields/system-administration/gpu-failure-prediction/what-fails-and-what-warns.md).
- [Reading the GPU's Vital Signs](/fields/system-administration/gpu-failure-prediction/collecting-the-signals.md).
- In a health check: [When a GPU Falls Off the Bus](/fields/schedulers/slurm-ai-clusters/gpu-health-checks.md), and [GPU Temperature in a Health Check: The Ceiling Rule](/fields/system-administration/node-health-check/gpu-temperature/gpu-temperature-ceiling.md).

## Stage 4: act, without making it worse

*What may a machine do on its own?* Detecting a sick node is half the work. The other half is the response: drain, don't kill; restore, don't guess. [Acting Without Making It Worse](/fields/system-administration/gpu-failure-prediction/from-alert-to-drain.md) sets the principles, and [Auto-Remediation](/fields/system-administration/node-health-check/checks-and-remediation/auto-remediation.md) builds the escalation ladder. When a job refuses to die, [Kill Task Failed](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) is the case.

Ari's second habit: **prefer the reversible action.** Draining can be undone in a second; killing a three-day run cannot.

## Stage 5: is the prediction any good?

*Did that alert earn its place?* A rule that fires constantly is worse than none. [From Signals to Decisions](/fields/system-administration/gpu-failure-prediction/rules-that-predict.md) designs the rules, and [Is the Prediction Any Good?](/fields/system-administration/gpu-failure-prediction/scoring-and-backtesting.md) judges them with base rates, precision, recall and lead time. The hands-on version is the [Runbook](/fields/system-administration/gpu-failure-prediction/runbook.md).

## Stage 6: the rescuer must survive

*What if the emergency program itself gets starved?* A tool that rescues a machine under pressure has to stay alive when the machine does not: [Memory Locking](/fields/system-administration/linux-memory-pressure/memory-locking-mlockall.md) and [Making a Rescuer Survive](/fields/system-administration/linux-memory-pressure/rescuer-checklist.md).

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Expecting failure | at scale, something is always broken, so the question is how fast you find out |
| Reversible actions | the cheap mistake is the one you can undo |
| Measuring alerts, not only machines | an alert nobody trusts is as bad as no alert |
| Testing the safety net | a check that never ran is a hope |

## From above: where this field branches

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| Systems administration | the machine all of this protects | [The Sysadmin Journey](/fields/system-administration/sysadmin-journey.md) |
| Schedulers | drain, reservations and how jobs react | [The Slurm Admin's Journey](/fields/schedulers/slurm-admin-journey.md) |
| DevOps | rolling a change out safely | [The DevOps Journey](/fields/devops/devops-journey.md) |
| Kubernetes | the same drain question in another system | [Draining a GPU Node With a Three-Day Run on It](/fields/devops/kubernetes/draining-a-gpu-node.md) |
| Statistics | judging a prediction honestly | [The Data Scientist's Journey](/fields/data-science/data-scientist-journey.md) |
| Containers | where the memory limit really lives | [The Pod Killed With Memory to Spare](/fields/devops/kubernetes/oomkilled-with-memory-to-spare.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one and which other worlds they reach, and lets you look at a neighbour without leaving.

<!-- related-block -->
<div class="see-also">

**See also**

- [Acting Without Making It Worse](/fields/system-administration/gpu-failure-prediction/from-alert-to-drain.md) — The principles of safe automated response to GPU failure predictions - reversibility, drain semantics, blast radius, drain budgets, staged rollout and rollback.
- [Auto-Remediation: From Detected to Fixed, Safely](/fields/system-administration/node-health-check/checks-and-remediation/auto-remediation.md) — Turn NHC drains into automatic fixes with an escalation ladder, built-in fix actions, a node-doctor loop on the controller, and guard rails against reboot storms.
- [How GPU Memory Fails, and Why You Can See It Coming](/fields/system-administration/gpu-failure-prediction/what-fails-and-what-warns.md) — How ECC, row remapping and error containment work on NVIDIA GPUs, why memory errors repeat and cluster, and the error ladder that makes failure predictable.
- [Pressure Stall Information: Measuring Time Lost, Not Bytes Left](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md) — How to read /proc/pressure/memory, why the share of time tasks spend stalled is a better alarm than free bytes, and how to get woken by the kernel the moment a threshold is crossed.
- [The OOM Killer: Who Gets Thrown Overboard, and Why So Late](/fields/system-administration/linux-memory-pressure/the-oom-killer.md) — How the kernel decides when it is out of memory and whom to kill, how oom_score_adj shields or sacrifices a process, and why userspace killers like systemd-oomd act earlier than the kernel.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.
- [When a GPU Falls Off the Bus: Health Checks That Drain the Node](/fields/schedulers/slurm-ai-clusters/gpu-health-checks.md) — A tested Slurm HealthCheckProgram that drains a node when a GPU disappears, the bug where it overwrote the admin's drain reason, what slurmd does on restart, and the per-GPU drain coming in 26.11.
- [Why Your Cluster Needs a Bouncer](/fields/system-administration/node-health-check/getting-started/why-node-health-check.md) — One broken node can eat a whole queue of jobs; this is what NHC is, how it decides a node is sick, and how it tells the scheduler.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
