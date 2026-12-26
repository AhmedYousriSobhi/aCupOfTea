<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/business/">Data Science in Business</a> / <a href="#/business/hpc-industry/">HPC Industry</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=business/hpc-industry/hpc-career-journey">📍 Find in the palace</a></nav>

# The HPC Journey: From a Job Interview to Owning a Cluster

<!-- related-block -->
<div class="reading-time">Beginner · Journey · 3 min read · Updated 11 Dec 2026</div>


> One field, told from the inside. Ari is a composite, not a real person, and this is the front door: the page to read first, before picking a seat. The order of the stages is the usual one, and every page this points to is real. Read it once from above, then follow whichever door pulls at you.

---

## Two ways in

Some people arrive with an interview coming. Others arrive because a cluster just became their problem. (The [HPC Industry overview](/business/hpc-industry/README.md) is written for both.)

HPC means many machines working together on one big problem. The odd thing about the field is that it is not one job. It is a stack of jobs that depend on each other, and this page is the map of the stack.

---

## Stage 1: what an HPC systems team is

*What do these people actually do?* [HPC Systems](/business/hpc-industry/101-hpc.md) covers what HPC systems are, what the team does, the skills the role needs, and how it compares with MLOps for someone coming from data science.

## Stage 2: what runs on it

*Who are the users?* [HPC Workloads](/business/hpc-industry/workloads.md) covers the common types, how Linux relates to them, and where [RDMA](/references/glossary?id=rdma "Remote Direct Memory Access: One machine's network card reads or writes another machine's memory by itself, so neither CPU has to copy the data.") and data science fit.

## Stage 3: the AI layer

*What changed when AI arrived?* The same cluster, with new questions. [Core AI Infrastructure Concepts](/business/hpc-industry/ai-infrastructure-core-concepts.md) gives six concepts every AI-infrastructure engineer gets asked about, each with a 30-second answer and a pointer to where to go deeper.

## Stage 4: pick the seat

*Which seat is yours?* The field is the same cluster seen from different chairs. Each chair has its own story in this repo, told the same way:

- The one who keeps the machines alive: [The Sysadmin Journey](/fields/system-administration/sysadmin-journey.md).
- The one who runs the queue: [The Slurm Admin's Journey](/fields/schedulers/slurm-admin-journey.md).
- The one who proves it is fast: [The Performance Engineer's Journey](/fields/benchmarks/performance-engineering-journey.md).
- The one who automates it: [The DevOps Journey](/fields/devops/devops-journey.md).

Ari's habit: **name the seat.** An interview answer, or a hiring plan, gets sharper when you say which chair it is for.

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Seeing the whole stack | each team's problem lands on the next |
| Naming the workload | what runs on the cluster decides what the cluster needs |
| Separating roles | an HPC team and an MLOps team overlap, but are not the same |
| Answering in thirty seconds, then going deeper | that is how the field's questions are asked |

## From above: where this field branches

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| The hardware and the network | feeding the GPUs | [The Network and Storage Journey](/fields/system-administration/cluster-network-journey.md) |
| Keeping it healthy | finding the sick node early | [The Reliability Engineer's Journey](/fields/system-administration/cluster-reliability-journey.md) |
| The code that runs on it | parallel programs | [The Parallel Programmer's Journey](/programming/parallel-programming/parallel-programmer-journey.md) |
| The users' side | models and training jobs | [The LLM Engineer's Journey](/fields/generative-ai/llm-engineer-journey.md) |
| Containers and orchestration | the other way to schedule work | [The Kubernetes Journey](/fields/devops/kubernetes/kubernetes-journey.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one and which other worlds they reach, and lets you look at a neighbour without leaving.

<!-- related-block -->
<div class="see-also">

**See also**

- [A Job That Used 0% of the CPU and Was Not Broken](/business/hpc-industry/workloads.md) — What an HPC workload is, the common types, how Linux relates to them, and how RDMA and data science workloads fit in.
- [Core AI Infrastructure Concepts: A Map](/business/hpc-industry/ai-infrastructure-core-concepts.md) — Six concepts every AI-infrastructure engineer gets asked about, each fact-checked with a 30-second answer and a pointer to where to go deeper.
- [Four Failed Jobs on the HPC Team's First Morning](/business/hpc-industry/101-hpc.md) — What HPC systems are, what an HPC systems team does, the skills the role needs, and how it compares with MLOps for someone coming from data science.
- [The DevOps Journey: From Doing It by Hand to Changing a Fleet Safely](/fields/devops/devops-journey.md) — A field told as a role, why DevOps starts the second time you do something by hand, the stages from one command on many machines to safe changes, and where it branches.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
