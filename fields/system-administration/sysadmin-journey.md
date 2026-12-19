<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/sysadmin-journey">📍 Find in the palace</a></nav>

# The Sysadmin Journey: How You End Up Keeping the GPUs Busy

<!-- related-block -->
<div class="reading-time">Beginner · Journey · 6 min read · Updated 11 Dec 2026</div>


> One field, told from the inside. Ari is a composite, not a real person: the order of the stages is the usual one, and every page this story points to is real. Read it once from above, then follow whichever door pulls at you.

---

## 3 AM

The training run died at 3 AM. Nobody asks whether it was the model first. They ask the person who can look at the machine.

That is the whole reason the job exists. A computer on its own is simple. Computers that are shared are not: a kernel decides who gets memory, a network decides who can talk, a filesystem decides who can read, a scheduler decides who goes first, and a person decides who is allowed to do any of it. Things break in the gaps between those layers, and somebody has to know every layer well enough to find the gap.

That somebody is a systems administrator. Ari became one by accident, which is the usual way.

---

## Stage 1: someone has to own the box

Ari started as a developer, the one who "knew a bit of Linux". Then a teammate could not read a file, and the first real question of the job arrived: *who is allowed to do what?* The answer is nine characters long, `rw-r-----`, and it takes a week to really understand. It is the same idea as everything that follows, only small: a rule, who it applies to, and who checks it.

- The first surprise was permissions: [The Checkpoint Nobody Else Could Overwrite](/fields/system-administration/linux-basics/permissions/file-permissions.md).
- The second was a script that worked by hand and failed from cron: [It Worked Every Time I Ran It](/fields/system-administration/linux-basics/bash-scripting.md).
- The third was a server that looked full and was fine: [The Server That Looked Full](/fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available.md), and later the day it really was not fine: [The OOM Killer](/fields/system-administration/linux-memory-pressure/the-oom-killer.md).

Ari's habit from this stage is the one that matters most: do not trust the explanation, run the command. `free`, `ls -l`, `strace`. [Under the Hood](/fields/system-administration/linux-basics/under-the-hood.md) shows the habit one level lower, and [Questions & Answers](/fields/system-administration/linux-basics/q-and-a.md) is where to practise it.

## Stage 2: the machine is not alone

A node could reach half the cluster and not the other half. Nothing was broken except an assumption about a mask. After that Ari stopped treating the network as plumbing and started treating it as a map: [The Node That Could See Half the Cluster](/fields/system-administration/networking/network.md).

Then people arrived, and with them a new question: *who is this user, on every machine at once?* That led to directories and logins: [The Directory Nobody Could Reach](/fields/system-administration/directory-services/ldap.md) and [Whose File Is This?](/fields/system-administration/directory-services/join-linux-to-ad.md). Identity turned out to be the quiet backbone of everything else.

## Stage 3: many machines, one queue

Once there were a hundred nodes and a hundred users, nobody could run jobs by hand. A scheduler decides, and a scheduler's decisions need explaining to angry people: [Schedulers: The Traffic Controller Nobody Thanks](/fields/schedulers/slurm-intro.md) and [Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md).

A scheduler also hands jobs to broken nodes unless something stops it. Ari's answer was a bouncer at the door: [Why Your Cluster Needs a Bouncer](/fields/system-administration/node-health-check/getting-started/why-node-health-check.md). It is the first place the work stops being reactive.

## Stage 4: a fleet, not a pet

Fixing one node by hand is craft. Fixing two hundred the same way is a risk. So Ari learned to change things in a way that is safe to repeat: [The Playbook That Restarted slurmd Every Night](/fields/devops/ansible/idempotence-and-handlers.md), and to know when the numbers go wrong before the users do: [The Prometheus That Ate the Head Node](/fields/devops/victoriametrics/why-victoriametrics.md). Some of the work moved onto Kubernetes, with a different vocabulary and the same instincts: [Kubernetes in Five Nouns](/fields/devops/kubernetes/kubernetes-in-five-nouns.md).

## Stage 5: the expensive layer

GPUs changed what a mistake costs. A failing card in the middle of a three-day run is not a ticket, it is money. This is where the job turned into engineering, with a question that can be measured: *is this hardware doing what it promised?*

- Measure it: [HPL](/fields/benchmarks/hpl.md), [STREAM](/fields/benchmarks/stream.md), [NCCL](/fields/benchmarks/nccl.md).
- Feed it: [Parallel Filesystems](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md) and [RDMA and GPUDirect](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md).
- Predict its failure: [How GPU Memory Fails, and Why You Can See It Coming](/fields/system-administration/gpu-failure-prediction/what-fails-and-what-warns.md).

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Reading evidence before theory | the first answer from a user is rarely the cause |
| Layers and where they leak | every outage is a boundary: kernel and network, scheduler and cgroup, identity and file |
| Changing things safely | an operation that works on one node is a different thing on two hundred |
| Explaining to non-experts | the person with the dead job is not asking for a kernel lecture |

## From above: where this field branches

Nobody stays inside one field. Each door below leads out of system administration, and each one is a reason to learn something else.

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| Security | identity, who can reach which node, keys in the wrong place | [pam_slurm_adopt](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md), [Your kubeconfig Is a House Key](/fields/devops/kubernetes/your-kubeconfig-is-a-house-key.md) |
| Automation and DevOps | the second time you do something by hand | [Rolling Maintenance](/fields/devops/ansible/rolling-maintenance.md), [Kubernetes at HPC Scale](/fields/devops/kubernetes/kubernetes-at-hpc-scale.md) |
| Performance engineering | the number that is lower than it should be | [Parallel Execution and Affinity](/fields/benchmarks/parallel-execution-affinity-master-guide.md) |
| The machine learning side | the people your cluster serves, and what their jobs need | [Launching Distributed Training on Slurm](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md), [PyTorch DDP](/fields/libraries-frameworks-containers/102-pytorch-ddp.md) |
| The business side | what an HPC team is for, and what it is asked | [HPC Systems](/business/hpc-industry/101-hpc.md), [Core AI Infrastructure Concepts](/business/hpc-industry/ai-infrastructure-core-concepts.md) |
| Virtualization | testing a change without risking the real machine | [Vagrant and libvirt for Throwaway VMs](/fields/system-administration/virtualization/virtual-machines.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one, and which other worlds they reach, and lets you look at a neighbour without leaving. When you want the whole picture at once, open the Map.

<!-- related-block -->
<div class="see-also">

**See also**

- [HPL: The Benchmark That Built the TOP500 (and Why Your GFLOPS Number Lies a Little)](/fields/benchmarks/hpl.md) — A deep dive into HPL: what it measures, how to calculate theoretical peak, why GFLOPS fall short of it, and how HPL-GPU differs.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [The Checkpoint Nobody Else Could Overwrite: Linux File Permissions](/fields/system-administration/linux-basics/permissions/file-permissions.md) — Read, write and execute for owner, group and others, symbolic and numeric chmod, chown and chgrp, and what umask really does, told through a shared checkpoint a teammate could not overwrite.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The DevOps Journey: From Doing It by Hand to Changing a Fleet Safely](/fields/devops/devops-journey.md) — A field told as a role, why DevOps starts the second time you do something by hand, the stages from one command on many machines to safe changes, and where it branches.
- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.
- [The Node That Could See Half the Cluster: IP Addresses, Masks, Switches, Routers and VLANs](/fields/system-administration/networking/network.md) — Short notes on IP addresses and masks, how to work out an address range, and what a switch, a router and a VLAN do, told through a GPU node with one wrong netmask.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- [The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early](/fields/system-administration/cluster-reliability-journey.md) — A field told as a role, from one sick node eating a queue through health checks, memory pressure and failing GPUs to safe automatic action, and where it branches.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.
- [The Server That Looked Full: Free vs Available Memory, Cache, and What Is Really Used](/fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available.md) — One real free -h snapshot explained - why free is the wrong number, what buff/cache and shared hold, why the columns sum above total, and how to find what is really used.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.
- [Why Your Cluster Needs a Bouncer](/fields/system-administration/node-health-check/getting-started/why-node-health-check.md) — One broken node can eat a whole queue of jobs; this is what NHC is, how it decides a node is sick, and how it tells the scheduler.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The DevOps Journey: From Doing It by Hand to Changing a Fleet Safely](/fields/devops/devops-journey.md) — A field told as a role, why DevOps starts the second time you do something by hand, the stages from one command on many machines to safe changes, and where it branches.
- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.
- [The Kubernetes Journey: From Inheriting a Cluster to Running an 8-GPU Job](/fields/devops/kubernetes/kubernetes-journey.md) — A field told as a role, why Kubernetes lands on you before you chose it, the stages from the five nouns through reading sick pods, access and GPUs to a job's whole life, and where the work branches.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- and 4 more

</div>
