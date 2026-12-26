
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/ai-storage-and-fabric/">Storage and Fabric for AI Clusters</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing">📍 Find in the palace</a></nav>

# Follow One Shard: From the Object Store to the GPU and Back

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 11 min read · Updated 24 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/storage">storage</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [ls Works, cat Hangs: Lustre Under the Hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md)  ·  **Read next:** [Fifteen Hours of Manual in One Cup: the Storage Docs, Boiled Down](/fields/system-administration/ai-storage-and-fabric/storage-docs-boiled-down.md)

</div>


> **Part 6 of the [Storage and Fabric for AI Clusters series](/fields/system-administration/ai-storage-and-fabric/README.md).** One 200 MB file, the places it lives, and the much bigger file that travels the other way. By the end you can say what belongs where, and how many GB/s of *write* to ask for.

---

## One file, several homes

Somebody asks Dana a fair question: "We bought a parallel file system. Why is there still an object store, an [NFS](/references/glossary?id=nfs "Network File System: One computer keeps the files, and many others use them over the network as if the folder were their own. If that one computer stops, everybody waits.") server and a disk in every node?"

Because a file is not one kind of thing during its life. A training shard, `shard-0001.tar`, is archived for years, read hard for a week, and needed by a GPU for a few milliseconds. No single system is good at all three, or rather, the one that is will send an invoice to match.

So the shard moves, and each stop is smaller and faster than the last.

![A training shard moving from the object store through Lustre, local NVMe and page cache to GPU memory, then a checkpoint travelling back out](images/tiers-sc-journey.svg ':class=scrolly')

1. It rests in the <span class="echo" tabindex="0" data-echo="storage where you put and get whole objects by name over HTTP; no folders, no edits">object store</span>: cheap, huge, and slow to answer the first byte.
2. Before the job, it is staged to the parallel file system, where every node can see it.
3. The first epoch pulls it to the node: into page cache (spare RAM), or onto local [NVMe](/references/glossary?id=nvme "Non-Volatile Memory Express: The fast way to connect an SSD to a computer. 'Local NVMe' means the fast SSDs inside the machine itself.") (the SSDs inside the node).
4. Later epochs read the near copy, and the batch goes on to GPU memory.
5. A <span class="echo" tabindex="0" data-echo="the full state of a training run, saved so a failure doesn&#x27;t send you back to the start">checkpoint</span> travels the other way: out of the GPUs, to the parallel file system, then to the <span class="echo" tabindex="0" data-echo="storage where you put and get whole objects by name over HTTP; no folders, no edits">object store</span>.

Follow it stop by stop, and at each one ask the same thing: what would break if we skipped this?

---

## Stop 1: the object store, where nothing is ever "opened"

An <span class="echo" tabindex="0" data-echo="storage where you put and get whole objects by name over HTTP; no folders, no edits">object store</span> has no directories, no open files and no partial edits. You PUT a whole object under a name and GET it back, over HTTP. That sounds like a step backwards, and it is exactly why it grows so well: there is no shared "who has this file open" for thousands of clients to agree on.

You pay in latency and in habits. Every request is an HTTP round trip, and renaming a "folder" of a million objects means copying a million objects, because the folder was only ever part of the name.

It also has its own version of the small-file problem. Amazon S3 documents at least 3,500 writes or 11,000 reads per second *per partitioned prefix*, growing as traffic grows. Ten million tiny samples through one prefix would need about 15 minutes of nothing but asking.

The fix is the one from every page of this series: pack the samples into shards.

Many clusters stop here for data loading and stream shards straight from the <span class="echo" tabindex="0" data-echo="storage where you put and get whole objects by name over HTTP; no folders, no edits">object store</span>. It works when each shard is big and the loader reads ahead. What it can't give you is a shared folder that behaves like a normal one (the word on the data sheet is POSIX), where a hundred nodes append, lock and rename. For that, the shard has to move in.

---

## Stop 2: the parallel file system, the shared workbench

This is Lustre, Storage Scale, WEKA or one of their cousins, and [part 5](/fields/system-administration/ai-storage-and-fabric/ddn-and-the-storage-families.md) sorts them. Its job is the week when the data is hot: every node sees the same path, and hundreds read at once.

It is a workbench, not a cupboard. Two rules follow, and both are usually learned the expensive way:

- **It is not a backup.** One wrong `rm -rf` reaches every node at the speed of a parallel file system.
- **It fills up.** Most sites delete old files from scratch space on a schedule. If the only copy of your shard lives there, the schedule is your data policy.

Lustre can link files to an object store and fetch them on first use (its HSM feature), and the cloud versions offer that kind of link as a setting. Handy, as long as you know the first read pays for the trip.

The shard is now one hop from the GPU node. Is one hop close enough?

---

## Stop 3: the copy next to the GPU

Training reads the same data again and again. NVIDIA's own SuperPOD guide calls re-read the key I/O operation in deep learning. So the cheapest byte is the one that never crosses the network twice.

Two places on the node can keep it:

| | Page cache | Local NVMe |
|---|---|---|
| What it is | spare RAM, filled by the kernel without being asked | the SSDs inside the node |
| Good for | datasets smaller than spare RAM | datasets smaller than the disks |
| What bites | it shrinks the moment your loaders need the memory | you copy the data in, and clean it up after |

I measured the first one on the test [VM](/references/glossary?id=vm "Virtual Machine: A computer emulated in software, running its own operating system on top of a host.") from [part 4](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md). It has no real network, so even the slow read is fast. Look at the gap:

```text
# one 220 MB shard.tar, read twice in a row on the same client
first read    1 files 220 MB 0.15 s
second read   1 files 220 MB 0.03 s
```

Nobody configured anything between those two lines. The second read came from the client's own RAM, and the servers never heard about it. That is also why a storage benchmark with a small file is a benchmark of your memory.

From here the last centimetres are into GPU memory. Normally the bytes land in [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") memory first and are copied over. GPUDirect Storage lets the network card or the NVMe drive write to GPU memory directly, which [part 2](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) covers.

The shard has arrived, and it was the easy direction. Now the traffic turns around.

---

## The way back: a checkpoint is not a small file with a big name

A **checkpoint** holds everything needed to continue the run, and the model is the small part. In the numbers IBM published from MLPerf Storage, a 1-trillion-parameter <span class="echo" tabindex="0" data-echo="the full state of a training run, saved so a failure doesn&#x27;t send you back to the start">checkpoint</span> is **15 TB**, and 13.2 TB of it is the optimizer's state, the notes training keeps about every weight.

And everyone saves at once. A plain synchronous save stops the training until the last byte is safe, so write bandwidth turns directly into GPUs doing nothing:

| Storage write speed | Time to save 15 TB |
|---|---|
| 20 GB/s | 12.5 minutes |
| 62 GB/s | 4 minutes |
| 250 GB/s | 1 minute |

Those three speeds are not random. They are NVIDIA's SuperPOD B200 write guidelines: *standard* for 256 GPUs, *enhanced* for 256, and *enhanced* for 1,024.

Four minutes doesn't sound terrible. It depends how often you pay it, and that is not up to you. It is up to how often things break.

---

## The sum that decides the purchase

☕ Ten seconds, before you read on: your machines fail every few hours. Do you save every 10 minutes, or every 2 hours?

Save too often and you pay for saves. Save too rarely and each failure throws away more work. ![Three timelines with a failure at the same moment. Saving too often spends the time on saves, saving too rarely means a long stretch is done again, in between loses the least](images/tiers-save-often.svg ':size=560')

There is a sweet spot, and John Young wrote it down in 1974:

$$T \approx \sqrt{2 \cdot C \cdot M}$$

`T` is the time between saves, `C` is how long one save takes, and `M` is the average time between failures.

For `M`, use a real run. Meta reported 419 unexpected interruptions in 54 days of Llama 3 training. That is one about every 3 hours. Put in the same 15 TB <span class="echo" tabindex="0" data-echo="the full state of a training run, saved so a failure doesn&#x27;t send you back to the start">checkpoint</span>:

| Write speed | One save (`C`) | Save every (`T`) | Time lost to saving and redoing |
|---|---|---|---|
| 20 GB/s | 12.5 min | 68 min | about 37% |
| 62 GB/s | 4 min | 39 min | about 21% |
| 250 GB/s | 1 min | 19 min | about 10% |

Read the last column as money. On the slow storage, more than a third of the cluster's time goes into saving and repeating work. Nobody will see it on a utilization graph labelled "storage". They will just say training is slow.

Two honest limits. This mixes one company's failure rate with another's <span class="echo" tabindex="0" data-echo="the full state of a training run, saved so a failure doesn&#x27;t send you back to the start">checkpoint</span> size, to show the shape rather than to predict your run. And the formula is a rough one, at its best when a save is short next to the time between failures, so the first row is the shakiest.

<details class="callout tip hint ari">
<summary>Ari's rule: buy the write speed that makes a checkpoint boring</summary>

Take your checkpoint size and divide it by the seconds of pause you can live with. That is the write bandwidth to ask for, sustained, at the file system and not at one box. Reads can hide behind caches. A synchronous save can't hide behind anything.

</details>

There is a second way to shrink `C`, and it costs no hardware.

---

## Don't wait for the slow part

Split the save in two. First copy the state from GPU memory to CPU memory, which is quick because it stays inside the node. Then let the training go on while a background thread writes that copy to storage.

![Two timelines: a synchronous save stops the GPUs until storage has everything, an asynchronous save stops them only for the copy to RAM](images/tiers-sc-async.svg ':class=scrolly')

1. Synchronous: training stops, and the GPUs wait until storage has every byte.
2. Asynchronous: the GPUs stop only for the copy into CPU memory.
3. Storage still needs the same time to write, now behind the training.
4. The catch: the write must finish before the next save starts, and the node needs RAM for the copy.

PyTorch ships this as `async_save` in its distributed checkpoint module:

```python
# the distributed checkpoint module that comes with PyTorch
import torch.distributed.checkpoint as dcp

# wait for the previous background write, so two never overlap
if previous is not None:
    previous.result()

# copy the state to CPU memory, then write it from a background thread
previous = dcp.async_save(state, checkpoint_id=f"/lustre/ckpt/step-{step}")
# training continues here while the bytes travel
```

(Written from the PyTorch documentation; I have not run it on a cluster.)

Notice what this does *not* do: it doesn't make the storage faster. The same 15 TB must land before the next save, so the bandwidth sum still holds. You bought back the pause, not the bytes.

---

## So what goes where

Dana's answer to that first question fits in one picture. Start from what you are storing, not from what you bought.

![Four kinds of data and where each belongs: home folders and code on NFS, raw data and old checkpoints in the object store, shards in use and fresh checkpoints on the parallel file system, one node's scratch on local NVMe](images/tiers-homes.svg ':size=560')

*Four kinds of data, four homes. The arrows between them are your staging scripts.*

And the mistakes, each one a real system used for its neighbour's job:

| What people do | What happens | Move it to |
|---|---|---|
| Python environments on Lustre | thousands of tiny opens per `import`, times every rank | a container image, or NFS or local disk |
| Checkpoints on the NFS home server | one door for the whole cluster, and logins freeze with it | the parallel file system |
| The only copy of the dataset on scratch | a cleanup policy or one `rm` ends it | the object store, then stage it |
| Millions of loose samples, anywhere | every tier runs out of requests before bytes | shards, before anything else |

There is one new resident worth a line. Inference servers keep a **KV cache**, the model's working notes on a conversation, and it outgrows GPU memory quickly. Vendors now offer shared storage as an extra shelf for it, and MLPerf Storage 3.0 added a test for exactly that. A road sign for now, not a stop on this page.

**Takeaway:** keep the archive in objects, the hot week on the parallel file system, the re-reads on the node, and size the whole thing by how long a checkpoint may stop your GPUs.

Your turn: take the checkpoint size of the last model you trained and divide it by your file system's *write* speed. If you don't know the second number, that is this week's coffee break. The sum, and the steps for when storage hangs, are in the [quick guide](/fields/system-administration/ai-storage-and-fabric/quick-guide.md). And if you want to go further without reading every manual, [part 7 read them for you](/fields/system-administration/ai-storage-and-fabric/storage-docs-boiled-down.md).

### References

- [NVIDIA DGX SuperPOD B200: storage architecture (tables 5 and 6)](https://docs.nvidia.com/dgx-superpod/reference-architecture-scalable-infrastructure-b200/latest/storage-architecture.html)
- [IBM Research: Storage Scale in MLPerf Storage v2.0, with checkpoint sizes](https://research.ibm.com/blog/ibm-storage-scale-mlperf)
- [Grattafiori et al., "The Llama 3 Herd of Models"](https://arxiv.org/abs/2407.21783)
- [J. W. Young, "A first order approximation to the optimum checkpoint interval", CACM 1974](https://doi.org/10.1145/361147.361115)
- [Amazon S3: performance design patterns](https://docs.aws.amazon.com/AmazonS3/latest/userguide/optimizing-performance.html)
- [PyTorch: distributed checkpoint and `async_save`](https://docs.pytorch.org/docs/stable/distributed.checkpoint.html) and the [async checkpoint recipe](https://docs.pytorch.org/tutorials/recipes/distributed_async_checkpoint_recipe.html)
- [StorageReview on MLPerf Storage v3.0](https://www.storagereview.com/news/mlperf-storage-v3-0-877-gib-s-checkpoints-a-cloud-first-and-a-leaderboard-turned-over)
- [NVIDIA GPUDirect Storage overview](https://docs.nvidia.com/gpudirect-storage/overview-guide/index.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [Find Out Why Storage Hangs, and Set Up a Folder That Won't](/fields/system-administration/ai-storage-and-fabric/quick-guide.md) — Quick guide: tell a dead NFS server from a missing Lustre target, find a full OST, stripe a new project folder and work out checkpoint bandwidth.
- [RDMA, InfiniBand and GPUDirect: Taking the CPU Out of the Way](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) — Why AI clusters use RDMA fabrics (InfiniBand or RoCE), what kernel bypass and zero-copy mean, and how GPUDirect RDMA and GPUDirect Storage move data straight into GPU memory.
- [Three Quotes That All Say Parallel: DDN, WEKA, VAST and the Rest](/fields/system-administration/ai-storage-and-fabric/ddn-and-the-storage-families.md) — What DDN really sells, how Storage Scale, BeeGFS, WEKA, VAST, pNFS, CephFS, DAOS and 3FS differ, and three questions that sort any storage quote.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Draining a GPU Node With a Three-Day Run on It](/fields/devops/kubernetes/draining-a-gpu-node.md) — Why kubectl drain means the opposite of Slurm's drain, how the SIGTERM-to-SIGKILL clock works, five ways a long training run dies anyway, and a runbook that keeps the checkpoint.
- [Dying Politely: Preemption, Requeue and the Signals Your Training Job Ignores](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) — How Slurm preemption modes differ, what GraceTime and --signal send and to whom, why a bash trap never fires while the trainer runs, and a requeue-safe checkpoint wrapper that cannot loop.
- [Find Out Why Storage Hangs, and Set Up a Folder That Won't](/fields/system-administration/ai-storage-and-fabric/quick-guide.md) — Quick guide: tell a dead NFS server from a missing Lustre target, find a full OST, stripe a new project folder and work out checkpoint bandwidth.
- [Glossary](/references/glossary.md) — Short definitions of the acronyms used across the pages (GPU, MPI, NUMA, RDMA, QoS and more), each with a pointer to the page that explains it properly.
- [Parallel Filesystems: Why 10,000 GPUs Can Starve on a Full Disk](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md) — How Lustre-style parallel filesystems split metadata from data, why millions of small files starve GPUs, how striping works, and why checkpoints - not datasets - set your storage peak.
- [RDMA, InfiniBand and GPUDirect: Taking the CPU Out of the Way](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) — Why AI clusters use RDMA fabrics (InfiniBand or RoCE), what kernel bypass and zero-copy mean, and how GPUDirect RDMA and GPUDirect Storage move data straight into GPU memory.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Server That Looked Full: Free vs Available Memory, Cache, and What Is Really Used](/fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available.md) — One real free -h snapshot explained - why free is the wrong number, what buff/cache and shared hold, why the columns sum above total, and how to find what is really used.
- and 1 more

</div>
