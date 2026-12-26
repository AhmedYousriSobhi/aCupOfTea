
# Storage and Fabric for AI Clusters - Overview


> A series on the least glamorous way to waste a GPU: making it wait for data. By the end you'll know how parallel filesystems and RDMA fabrics keep 10,000 GPUs fed, and how to tell when they don't.

---

## The claim, and what's missing from it

A common summary of AI infrastructure says: *scaling to 10,000+ GPUs needs data ingestion built on high-performance distributed filesystems such as Lustre or GPFS, paired with InfiniBand or RDMA networks, to prevent GPU starvation.*

True, and incomplete in three useful ways:

- **Bandwidth isn't the usual bottleneck; metadata is.** Metadata is everything about a file except its contents: its name, its owner, where it is stored. Millions of small files starve GPUs on storage with petabytes free. ([Part 1](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md))
- **Checkpoints, not datasets, set the peak.** Meta's Llama 3 paper names bursty checkpoint writes as a major storage challenge. ([Part 1](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md#the-checkpoint-storm))
- **"InfiniBand or RDMA" is not either/or.** RDMA means the network card moves data by itself, without the CPU. InfiniBand is one way to run it; RoCE is another, and Llama 3 405B trained on RoCE. And the last hop into GPU memory needs GPUDirect. ([Part 2](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md))

---

## The route

| # | Page | The question it answers |
|---|------|-------------------------|
| 1 | [Parallel filesystems](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md) | Why can GPUs starve on storage with petabytes free and bandwidth to spare? |
| 2 | [RDMA, InfiniBand and GPUDirect](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) | Why does a 400 Gb/s network still leave GPUs waiting, and how do you take the CPU out of the way? |
| 3 | [NFS](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md) | Why does one silent server freeze every login, and what does a single `cat` cost? |
| 4 | [Lustre under the hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md) | Why does `ls` work while `cat` hangs? |
| 5 | [DDN and the storage families](/fields/system-administration/ai-storage-and-fabric/ddn-and-the-storage-families.md) | Three quotes all say "parallel": what are you actually buying? |
| 6 | [Tiers and sizing](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md) | What belongs where, and how much write speed does a checkpoint need? |
| 7 | [The docs, boiled down](/fields/system-administration/ai-storage-and-fabric/storage-docs-boiled-down.md) | The manuals take years: what do they agree on, and what do I read and try first? |

Parts 1 and 2 give the ideas. Parts 3 to 6 open the systems themselves; parts 3 and 4 show real output from a test machine. Part 7 is where to go from here.

## Contents

| File | Description |
|------|-------------|
| [parallel-filesystems-for-ai](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md) | Lustre architecture, striping, the small-file trap, checkpoint storms |
| [rdma-infiniband-gpudirect](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) | Two fabrics, RDMA, InfiniBand vs RoCE, GPUDirect RDMA and Storage |
| [nfs-for-ai-clusters](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md) | NFS on the wire, small files, hard and soft mounts, nconnect, pNFS |
| [lustre-under-the-hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md) | A real Lustre 2.17: striping, message counts, a full OST, a missing OST |
| [ddn-and-the-storage-families](/fields/system-administration/ai-storage-and-fabric/ddn-and-the-storage-families.md) | DDN EXAScaler and Infinia, Storage Scale, BeeGFS, WEKA, VAST, CephFS, DAOS, 3FS |
| [storage-tiers-and-sizing](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md) | Object store, parallel file system, NVMe, page cache, and checkpoint sizing |
| [storage-docs-boiled-down](/fields/system-administration/ai-storage-and-fabric/storage-docs-boiled-down.md) | What survives a dead server, how benchmarks lie, which manual chapters to read, five exercises |
| [quick-guide](/fields/system-administration/ai-storage-and-fabric/quick-guide.md) | Steps: a hanging mount, a full Lustre, a new project folder, checkpoint bandwidth |

## Related reading in this repo

- [NCCL](/fields/benchmarks/nccl.md) and [OSU](/fields/benchmarks/osu.md) benchmarks: measuring the compute fabric.
- [Node Health Check series](/fields/system-administration/node-health-check/README.md): catching a node whose storage mount or link has gone bad.
- [Predicting GPU Node Failures](/fields/system-administration/gpu-failure-prediction/README.md): why checkpoint frequency matters at scale.

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Core AI Infrastructure Concepts: A Map](/business/hpc-industry/ai-infrastructure-core-concepts.md) — Six concepts every AI-infrastructure engineer gets asked about, each fact-checked with a 30-second answer and a pointer to where to go deeper.
- [Fifteen Hours of Manual in One Cup: the Storage Docs, Boiled Down](/fields/system-administration/ai-storage-and-fabric/storage-docs-boiled-down.md) — What the Lustre, BeeGFS, CephFS, DAOS, WEKA and IOR docs agree on: who keeps your bytes when a server dies, how benchmarks lie, which chapters to read and what to try.
- [Follow One Shard: From the Object Store to the GPU and Back](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md) — Where object storage, Lustre, local NVMe and page cache each fit in an AI cluster, how a checkpoint travels back, and how to size write bandwidth with one short sum.
- [ls Works, cat Hangs: Lustre Under the Hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md) — A real Lustre 2.17, taken apart: striping, 40,000 messages for small files against 60 for a shard, one full OST, and what happens when a storage target disappears.
- [Making a Rescuer Survive: CPU, Protection and a Checklist](/fields/system-administration/linux-memory-pressure/rescuer-checklist.md) — Beyond memory locking, what keeps an emergency program running under load - real-time priority, an OOM shield, restart and watchdog - and one checklist that ties all six pages together.
- [NFS: Everyone's File Server, Until It Stops Answering](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md) — What one cat costs over NFS, why 10,000 small files are slow, why a hung server freezes every login, and where nconnect and pNFS help. Measured on a real server.
- [Parallel Filesystems: Why 10,000 GPUs Can Starve on a Full Disk](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md) — How Lustre-style parallel filesystems split metadata from data, why millions of small files starve GPUs, how striping works, and why checkpoints - not datasets - set your storage peak.
- [RDMA, InfiniBand and GPUDirect: Taking the CPU Out of the Way](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) — Why AI clusters use RDMA fabrics (InfiniBand or RoCE), what kernel bypass and zero-copy mean, and how GPUDirect RDMA and GPUDirect Storage move data straight into GPU memory.
- and 1 more

</div>
