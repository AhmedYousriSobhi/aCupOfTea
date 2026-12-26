
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/ai-storage-and-fabric/">Storage and Fabric for AI Clusters</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai">📍 Find in the palace</a></nav>

# Parallel Filesystems: Why 10,000 GPUs Can Starve on a Full Disk

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 11 min read · Updated 24 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/storage">storage</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [RDMA, InfiniBand and GPUDirect: Taking the CPU Out of the Way](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md), [NFS: Everyone's File Server, Until It Stops Answering](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md)

</div>


> **Part 1 of the [Storage and Fabric for AI Clusters series](/fields/system-administration/ai-storage-and-fabric/README.md).** A [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") that's waiting for data is the most expensive idle hardware in your building. This page explains how parallel filesystems like Lustre keep thousands of GPUs fed, the two workloads that break them (small files and checkpoints), and what to do about each. By the end you'll be able to diagnose a data-starved training job and explain the fix.

---

## The training run with a heartbeat

A team trains an image model on 512 GPUs. The GPU utilization graph has a heartbeat: long stretches near 100%, then a sharp dip to 30% at the start of every epoch (one full pass over the dataset), and smaller dips every few minutes in between.

![A graph of GPU use over three epochs: close to 100 percent, with a deep dip to 30 percent at the start of every epoch while files are opened, and small dips in between](images/pfs-heartbeat.svg ':size=560')

The model is fine. The GPUs are fine. The network is fine. The dataset is 40 million JPEG files in one directory tree, and every epoch begins with 512 GPUs' worth of data loaders (the programs that fetch training samples) asking the filesystem to open millions of tiny files at once.

The storage system has petabytes free and hundreds of gigabytes per second of bandwidth. It's starving the GPUs anyway, because the bottleneck isn't **bytes**. It's **opens**: every file must be looked up and opened before its first byte can move.

To see why, you need to know how a parallel filesystem is built.

---

## Why a normal file server can't do this

A single [NFS](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md) server is one machine with one set of disks and one network link. (It's the classic way to share a folder over the network. No need to look it up: part 3 is all about it.) Every client goes through it. Ten clients are fine. Ten thousand GPUs reading training data are not: the server's network port and [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") become the ceiling for the whole cluster.

![Above, all GPU nodes squeeze through one NFS server, which is full while the disks behind it wait. Below, the same nodes read from three servers at once, each with its own disks](images/pfs-one-door.svg ':size=560')

A **parallel filesystem** spreads one shared namespace (one `/data`, visible identically everywhere) across many servers, so clients read from many servers at once. Total bandwidth grows as you add servers. The two classic examples in [HPC](/references/glossary?id=hpc "High-Performance Computing: Using many machines together, usually through a scheduler such as Slurm, to solve problems one computer cannot.") are **Lustre**, which this page uses from here on, and **IBM Storage Scale** (formerly Spectrum Scale, originally GPFS), which waits for you in [part 5](/fields/system-administration/ai-storage-and-fabric/ddn-and-the-storage-families.md).

---

## Lustre in one picture: the librarian and the shelves

A file is really two things. There is what's inside it, the **data**. And there are the facts about it, such as its name, its owner and where it is stored; those facts are called **metadata**. Lustre keeps the two on different machines, and that split explains almost everything about its behavior.

![Lustre built up one machine at a time: a GPU node that sees one folder, a metadata server with its disk, two object storage servers with two disks each, and a management server, then a read that asks the metadata server and fetches from the storage servers](images/lustre-sc-architecture.svg ':class=scrolly')

1. Start at the GPU node, the **client**. It sees a folder, `/lustre`. Everything else is hidden behind that folder.
2. The **[MDS](/references/glossary?id=mds "Metadata Server: In Lustre, the server you ask 'where is this file, and may I read it?'. It answers, and never carries the file's bytes itself.")** is a server that knows every file by name: where it lives, and who may read it. It keeps that list on its own disk, the **[MDT](/references/glossary?id=mdt "Metadata Target: In Lustre, the disk that holds file names, permissions and the map of where each file's bytes are. The MDS is the server in front of it.")**.
3. The **[OSS](/references/glossary?id=oss "Object Storage Server: In Lustre, a server that hands out the contents of files from the disks behind it, which are called OSTs.")** servers hold what is inside the files. Each has a few disks behind it, the **OSTs**. Need more speed or space? Add another OSS with its <span class="echo" tabindex="0" data-echo="a storage disk that holds pieces of files, the bytes themselves">OSTs</span>.
4. The **[MGS](/references/glossary?id=mgs "Management Server: In Lustre, the address book: a machine asks it which servers exist when it mounts the file system.")** is the address book. A node goes there first, when it mounts Lustre, to learn which servers exist.
5. Now a read. The node asks the MDS where the file is, and gets back a short answer: "on [OST](/references/glossary?id=ost "Object Storage Target: In Lustre, a disk that holds pieces of files, the bytes themselves. A big system has hundreds, and one large file can be spread over many.") 0 and <span class="echo" tabindex="0" data-echo="a storage disk that holds pieces of files, the bytes themselves">OST</span> 2".
6. Then it fetches the bytes from those servers directly, both at once. The <span class="echo" tabindex="0" data-echo="the server that knows where every file is, but never carries its bytes">MDS</span> is already out of the picture.

If the names blur together, look only at the last letter. **S is a server**, a machine that answers. **T is a target**, the disk where that machine keeps things. The letters before it say what kind of things:

| Letters | The server | Its disk | What is kept there | How many |
|---------|------------|----------|--------------------|----------|
| **MG**, management | MGS | MGT | the addresses and settings of the file system | one |
| **MD**, metadata | MDS | MDT | names, folders, permissions, and where each file's bytes are | one or a few |
| **OS**, object storage | OSS | OST | the bytes themselves | as many as you need |

So one file is in two places at once: its name on an MDT, its content on one or more <span class="echo" tabindex="0" data-echo="a storage disk that holds pieces of files, the bytes themselves">OSTs</span>. To read it you need both.

The key behavior, from the Lustre project's architecture guide: **<span class="echo" tabindex="0" data-echo="the facts about a file (name, owner, permissions, location), not what is inside it">metadata</span> operations go to the <span class="echo" tabindex="0" data-echo="the server that knows where every file is, but never carries its bytes">MDS</span>, data operations go directly to the <span class="echo" tabindex="0" data-echo="a server that hands out file contents from the disks behind it">OSSs</span>. The MDS is never in the data path for reads and writes.** That's what makes Lustre scale.

Think of a library. The **<span class="echo" tabindex="0" data-echo="the server that knows where every file is, but never carries its bytes">MDS</span> is the librarian** with the catalog: "where is `train/000123.jpg`, and may I read it?" The **<span class="echo" tabindex="0" data-echo="a server that hands out file contents from the disks behind it">OSSs</span> are the shelves**. Once the librarian tells you which shelves hold your book, you walk to the shelves yourself, and thousands of readers can do that in parallel without queuing at the desk.

To see these names on a real system, [part 4](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md) builds a small Lustre and prints its <span class="echo" tabindex="0" data-echo="the disk where Lustre keeps names, permissions and locations">MDT</span> and four <span class="echo" tabindex="0" data-echo="a storage disk that holds pieces of files, the bytes themselves">OSTs</span>.

Two operational facts from the same guide worth knowing: Lustre supports up to 256 <span class="echo" tabindex="0" data-echo="the disk where Lustre keeps names, permissions and locations">MDTs</span>, and if the MGS is down, running filesystems keep working, but new mounts and configuration changes fail.

Hold onto the library picture. It tells you which workloads Lustre loves (big files: one trip to the librarian, then lots of shelf reading) and which it hates (tiny files: a trip to the librarian for every few kilobytes).

---

## Striping: one file, many servers

Lustre can split one file across several OSTs, the storage disks in the figure above. That's **striping**, controlled by two settings:

| Setting | Meaning | Default (per the Lustre architecture guide) |
|---------|---------|---------------------------------------------|
| `stripe_count` | How many OSTs the file is spread across | 1 (the whole file on one OST) |
| `stripe_size` | How big each chunk is before moving to the next OST | 4 MiB |

With `stripe_count=1`, a file lives on one disk (one OST), so the one server in front of that disk caps how fast anyone can read it. With a wider stripe, many clients reading different parts of one big file hit different servers at once.

The rule of thumb: **stripe big shared files wide; leave small files at 1.** A 2 TB dataset shard read by hundreds of nodes wants many OSTs. A 100 KB file gains nothing from striping, and every extra stripe is extra bookkeeping.

You set striping per directory, so new files inherit it:

```bash
# lfs setstripe: -c number of OSTs to spread over, -S chunk size.
lfs setstripe -c 8 -S 4M /lustre/project/shards   # new files: 8 OSTs, 4 MiB chunks
# Show how an existing file is striped.
lfs getstripe /lustre/project/shards/shard-0001.tar
```

(Standard `lfs` commands from the Lustre documentation; not run for this page. They do run in [part 4](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md#ask-a-file-where-it-lives), where a 64 MiB file shows its sixteen chunks.)

---

## Try it before you scroll

☕ Two datasets, the same 10 TB of images:

- **A:** 50 million individual JPEG files of about 200 KB.
- **B:** 5,000 archive files ("shards") of about 2 GB, each containing 10,000 images.

Same bytes. Which one starves 512 GPUs, and why?

**A.** Every image is a separate open: a permission check, and a "where is it?", both answered by the <span class="echo" tabindex="0" data-echo="the server that knows where every file is, but never carries its bytes">MDS</span>: 50 million trips to the librarian per epoch. **B** needs 5,000 trips, then long sequential reads straight from the <span class="echo" tabindex="0" data-echo="a server that hands out file contents from the disks behind it">OSSs</span>, which is exactly what Lustre is built for.

![The same 10 TB twice: 50 million loose files send 50 million questions to the metadata server, 5,000 tar shards send 5,000](images/pfs-small-trips.svg ':size=560')

---

## The small-file trap

That puzzle is the most common cause of data-starved GPUs. The bandwidth number on the storage system's spec sheet is about **bytes**; small files are limited by **<span class="echo" tabindex="0" data-echo="the facts about a file (name, owner, permissions, location), not what is inside it">metadata</span> operations**, a completely different resource, and usually the scarcer one.

Fixes, roughly from most to least effective:

| Fix | How it helps |
|-----|-------------|
| **Pack samples into large shards** (tar-based or record formats, a few hundred MB to a few GB each) | Turns millions of metadata operations into thousands, and random reads into sequential ones |
| **Stage data to local NVMe** (the fast SSDs inside each node) before or during training | Each epoch after the first reads from local disk, not the shared filesystem |
| **Spread metadata load** (several MDTs, the disks that hold the names, with directories shared out between them) | More librarians; helps but doesn't remove the per-file cost |
| **Raise data-loader parallelism and prefetching** | Hides latency, but multiplies the load on a struggling MDS if files are tiny |

The opinionated default: **shard first.** It's a one-time data preparation step that fixes the problem at its source, and it works on every filesystem, not just Lustre.

---

## The checkpoint storm

Reading data is a steady stream. **Writing checkpoints** is a flash flood.

![Storage load over time: a low, steady band of dataset reads, and tall spikes each time a checkpoint is written. A dashed line at the top of the spikes marks the peak the storage must survive](images/pfs-storm.svg ':size=560')

Every so often, a training job saves its full state so a failure doesn't cost days. For a large run, every GPU writes its share at the same moment. Meta's Llama 3 paper describes exactly this: its storage system offered 240 PB across 7,500 SSD servers, with 2 TB/s of sustainable throughput and 7 TB/s peak, and **a major challenge was highly bursty checkpoint writes that saturated the storage fabric for short durations.** (The *storage fabric* is the network that leads to the storage.) Each GPU's saved state ranged from 1 MB to 4 GB.

Why checkpoints matter so much: while a synchronous job checkpoints, training typically pauses. And at scale, failures are frequent: the same paper reports 419 unexpected interruptions in 54 days ([see the GPU failure series](/fields/system-administration/gpu-failure-prediction/what-fails-and-what-warns.md#why-one-gpu-stops-a-thousand)). Checkpoint too rarely and each failure costs hours. Checkpoint too often and the storms eat your training time.

So the **peak** your storage must survive is usually set by checkpoints, not by dataset reads. Size for the storm, not the stream. Common mitigations: write checkpoints asynchronously (copy to host memory, keep training, flush in the background), stagger writes, and write to a fast tier first. How big is "the storm" for your model? [Part 6](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md#the-sum-that-decides-the-purchase) works it out with one short sum.

---

## Lustre, GPFS, or something else?

The common advice is "use Lustre or GPFS." Those are proven choices for HPC-style AI clusters, especially with InfiniBand. But it's worth knowing the real options (a short list; [part 5](/fields/system-administration/ai-storage-and-fabric/ddn-and-the-storage-families.md) has the long one, with the names you'll see on quotes):

| Option | Strengths | Watch out for |
|--------|-----------|---------------|
| **Lustre** | Open source, very high aggregate bandwidth, widely used in large HPC systems | Metadata limits with small files; needs expertise to run |
| **IBM Storage Scale (GPFS)** | Mature, enterprise support, flexible metadata handling | Commercial licensing |
| **Other distributed or object storage** with caching | Scales capacity cheaply; cloud-native | Not an ordinary folder by default (no POSIX, the usual open, read and write calls); needs a fast cache tier for training reads |

Meta's Llama 3 training didn't use either of the classic two: the paper describes **Tectonic**, Meta's own distributed filesystem. The underlying principle is the same everywhere: **separate <span class="echo" tabindex="0" data-echo="the facts about a file (name, owner, permissions, location), not what is inside it">metadata</span> from data, spread data across many servers, and connect it over a fast fabric.** That fabric is [part 2](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md).

---

## Symptom, cause, fix

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| GPU utilization dips at each epoch start | Data loaders opening millions of small files | Shard the dataset; stage to local NVMe |
| Steady low GPU utilization, storage bandwidth far from its limit | Metadata-bound (opens and stats), or too few loader workers | Shard; check MDS load before adding workers |
| Throughput capped near one server's bandwidth | Big files with `stripe_count=1` | Stripe large shared files across more OSTs |
| Training stalls for minutes at regular intervals | Synchronous checkpoint writes saturating storage | Asynchronous checkpoints, staggered writes, a fast tier |
| One slow node drags the whole job | That node's storage path is degraded (link errors, a bad mount) | Health-check storage mounts and links per node ([NHC series](/fields/system-administration/node-health-check/README.md)) |

**Takeaway:** a parallel filesystem scales by keeping the <span class="echo" tabindex="0" data-echo="the facts about a file (name, owner, permissions, location), not what is inside it">metadata</span> librarian out of the data path, so feed it few large files instead of millions of small ones, stripe what's big, and size the storage for checkpoint storms, not steady reads.

Next: [part 2, RDMA, InfiniBand and GPUDirect](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md).

### References
- [Lustre wiki: Lustre Architecture for Admins (MGS, MDS, OSS, data path, striping defaults)](https://wiki.lustre.org/Lustre_Architecture_for_Admins)
- [Lustre wiki: Understanding Lustre Internals](https://wiki.lustre.org/Understanding_Lustre_Internals)
- [Grattafiori et al., "The Llama 3 Herd of Models", arXiv:2407.21783 (section 3.3.1, storage and network)](https://arxiv.org/abs/2407.21783)
- [IBM Storage Scale documentation](https://www.ibm.com/docs/en/storage-scale)

<!-- related-block -->
<div class="see-also">

**See also**

- [ls Works, cat Hangs: Lustre Under the Hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md) — A real Lustre 2.17, taken apart: striping, 40,000 messages for small files against 60 for a shard, one full OST, and what happens when a storage target disappears.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.
- [Under the Hood: What scp Really Runs, What a Directory Holds, and What Makes a System Unix-like](/fields/system-administration/linux-basics/under-the-hood.md) — Deeper answers to three questions, why scp is secure and what it runs on the other side, what it means that a directory is a logical container, and what makes a system Unix-like.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [A Job That Used 0% of the CPU and Was Not Broken](/business/hpc-industry/workloads.md) — What an HPC workload is, the common types, how Linux relates to them, and how RDMA and data science workloads fit in.
- [Glossary](/references/glossary.md) — Short definitions of the acronyms used across the pages (GPU, MPI, NUMA, RDMA, QoS and more), each with a pointer to the page that explains it properly.
- [RDMA, InfiniBand and GPUDirect: Taking the CPU Out of the Way](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) — Why AI clusters use RDMA fabrics (InfiniBand or RoCE), what kernel bypass and zero-copy mean, and how GPUDirect RDMA and GPUDirect Storage move data straight into GPU memory.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.
- [Under the Hood: What scp Really Runs, What a Directory Holds, and What Makes a System Unix-like](/fields/system-administration/linux-basics/under-the-hood.md) — Deeper answers to three questions, why scp is secure and what it runs on the other side, what it means that a directory is a logical container, and what makes a system Unix-like.

</div>
