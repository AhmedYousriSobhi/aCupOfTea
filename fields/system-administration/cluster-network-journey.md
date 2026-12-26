<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/cluster-network-journey">📍 Find in the palace</a></nav>

# The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU

<!-- related-block -->
<div class="reading-time">Beginner · Journey · 5 min read · Updated 25 Dec 2026</div>


> One field, told from the inside. Ari is a composite, not a real person, and this is the seat of the one who makes sure the machines can reach each other and the data. The order of the stages is the usual one, and every page this points to is real. Read it once from above, then follow whichever door pulls at you.

---

## The node that could see half the cluster

A new node joins. It reaches its neighbours and can't reach the storage. Nothing is broken in the cable, the switch or the node. A mask was off by a few bits, so the node believed the storage was a neighbour on its own network. It called for it there, where nobody has that address, and never asked the router. (That is the story of [The Node That Could See Half the Cluster](/fields/system-administration/networking/network.md).)

It is a good first lesson: the network is mostly arithmetic and agreements, and the failures look like physical faults until you read the numbers.

---

## Stage 1: addresses, masks, and who can talk to whom

*Which machines can reach which?* An address, a mask, a route and a VLAN decide it all, and you can work most of it out with a pencil. The quick version is [Find Why Two Machines Can't Talk, and Fix It](/fields/system-administration/networking/quick-guide.md), with the words in one table and a fix for each `ping` error.

Ari's first habit: **work out the range before you blame the wire.**

## Stage 2: a fabric made for GPUs

*Why not just use ordinary networking?* Because at this scale the [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") in the middle becomes the bottleneck. AI clusters use [RDMA](/references/glossary?id=rdma "Remote Direct Memory Access: One machine's network card reads or writes another machine's memory by itself, so neither CPU has to copy the data.") fabrics (InfiniBand or [RoCE](/references/glossary?id=roce "RDMA over Converged Ethernet: RDMA, where the network card moves data without the CPU, running on Ethernet instead of InfiniBand.")) with kernel bypass and zero-copy, and GPUDirect lets data move between GPUs and the network without a detour: [RDMA, InfiniBand and GPUDirect](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md).

## Stage 3: the data has to arrive too

*Why can 10,000 GPUs starve on a full disk?* Because storage has its own limits. A parallel filesystem splits metadata from data, millions of small files starve the readers, and the real danger is the checkpoint, not the dataset: [Parallel Filesystems](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md).

From there, follow whatever is in front of you:

- The home folders froze and nobody can log in: [NFS](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md).
- `ls` works and `cat` hangs: [Lustre Under the Hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md).
- Three vendors, one budget: [DDN and the storage families](/fields/system-administration/ai-storage-and-fabric/ddn-and-the-storage-families.md).
- "How much write speed do we need?": [Follow One Shard](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md).

## Stage 4: the GPUs talking to each other

*What does the speed number actually mean?* Training moves gradients between GPUs with collective operations, and the number you see is not the link's number. [481 GB/s on a 900 GB/s Link](/fields/benchmarks/nccl.md) explains why a healthy node can show about half of its link speed. When it really is broken, [Eight GPUs in nvidia-smi, Zero in CUDA](/fields/benchmarks/nccl-failure-symptoms.md) sorts failures by what you see.

The second habit: **name the layer before you tune it.** Address, fabric, storage or collective: each has its own measurement, and mixing them wastes the week.

## Stage 5: keep the job on the fast part

*Where should a multi-node job land?* The scheduler can know the switch layout and keep a job near itself: [Keep the Job on One Switch](/fields/schedulers/slurm-ai-clusters/topology-aware-placement.md). Inside a node, placement matters as well: [Parallel Execution and Affinity](/fields/benchmarks/parallel-execution-affinity-master-guide.md).

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Reading the numbers behind a fault | a wrong mask looks exactly like a dead link |
| Knowing each layer's ceiling | the link, the fabric, the storage and the collective all have their own |
| Separating healthy from fast | a node can be fine and still not reach its datasheet |
| Thinking about placement | distance in the switch tree costs real time |

## From above: where this field branches

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| Systems administration | the machines the network connects | [The Sysadmin Journey](/fields/system-administration/sysadmin-journey.md) |
| Performance engineering | measuring what the fabric can do | [The Performance Engineer's Journey](/fields/benchmarks/performance-engineering-journey.md) |
| Schedulers | placement as policy | [The Slurm Admin's Journey](/fields/schedulers/slurm-admin-journey.md) |
| Security | who may reach what | [The Security Journey](/fields/system-administration/security-journey.md) |
| Machine learning | the jobs that fill the fabric | [The LLM Engineer's Journey](/fields/generative-ai/llm-engineer-journey.md) |
| Reliability | finding the sick node on a healthy network | [The Reliability Engineer's Journey](/fields/system-administration/cluster-reliability-journey.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one and which other worlds they reach, and lets you look at a neighbour without leaving.

<!-- related-block -->
<div class="see-also">

**See also**

- [481 GB/s on a 900 GB/s Link: What NCCL's Numbers Really Measure](/fields/benchmarks/nccl.md) — Why an 8×H200 node that shows 481.88 GB/s on a 900 GB/s NVLink is healthy: what NCCL and all-reduce do, ring vs tree, how all_reduce_perf runs, and how to read time, algbw and busbw.
- [Eight GPUs in nvidia-smi, Zero in CUDA: NCCL Failures by Their Symptoms](/fields/benchmarks/nccl-failure-symptoms.md) — NCCL failures by what you see: error 802 from a missing NVSwitch fabric, a launch asking for 64 GPUs, slow traffic between nodes without GPUDirect RDMA, and the NCCL_DEBUG log.
- [Keep the Job on One Switch: Topology-Aware Placement in Slurm](/fields/schedulers/slurm-ai-clusters/topology-aware-placement.md) — How Slurm places multi-node jobs with and without a topology plugin - topology/tree, --switches, topology/block that refuses to straddle, the 25.05 topology.yaml, and a fatal block config.
- [Parallel Filesystems: Why 10,000 GPUs Can Starve on a Full Disk](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md) — How Lustre-style parallel filesystems split metadata from data, why millions of small files starve GPUs, how striping works, and why checkpoints - not datasets - set your storage peak.
- [RDMA, InfiniBand and GPUDirect: Taking the CPU Out of the Way](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) — Why AI clusters use RDMA fabrics (InfiniBand or RoCE), what kernel bypass and zero-copy mean, and how GPUDirect RDMA and GPUDirect Storage move data straight into GPU memory.
- [The Node That Could See Half the Cluster: IP Addresses, Masks, Switches, Routers and VLANs](/fields/system-administration/networking/network.md) — Short notes on IP addresses and masks, how to work out an address range, and what a switch, a router and a VLAN do, told through a GPU node with one wrong netmask.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.

</div>
