---
id: ai-storage-ddn-and-families
title: "Three Quotes That All Say Parallel: DDN, WEKA, VAST and the Rest"
sidebar_label: "5. DDN and the storage families"
order: 5
summary: What DDN really sells, how Storage Scale, BeeGFS, WEKA, VAST, pNFS, CephFS, DAOS and 3FS differ, and three questions that sort any storage quote.
level: intermediate
type: concept
domains: [systems-and-hpc, system-administration]
tags: [hpc, gpu, storage]
relations:
  prerequisites: [ai-storage-lustre-under-the-hood]
  related: [ai-storage-tiers-and-sizing, ai-storage-nfs]
echoes:
  metadata: "the facts about a file (name, owner, permissions, location), not what is inside it"
---

# Three Quotes That All Say Parallel: DDN, WEKA, VAST and the Rest

> **Part 5 of the [Storage and Fabric for AI Clusters series](/fields/system-administration/ai-storage-and-fabric/README.md).** The scene is invented; the products, numbers and designs come from the vendors' own docs, papers and published results, linked at the end. Nothing here was benchmarked by me, and vendor numbers are vendor numbers.

---

## The meeting with three winners

Dana has three storage quotes on the table and a cluster to feed. Quote A is a DDN appliance. Quote B is a "scale-out NAS with parallel NFS" (a NAS is a file server sold as a box; *scale-out* means you can keep adding boxes). Quote C is an "AI data platform" (nobody at the table could say).

All three slides say *parallel*. All three have a line going up and to the right, labelled *linear*. All three won some benchmark, which is impressive, because somebody must have lost one.

She can't compare adjectives. So she asks each vendor the same three questions, and the three quotes stop looking alike:

1. **Who knows where the bytes are?** (the **metadata**: names, permissions, locations)
2. **Who carries the bytes to my GPU node?** (the data path)
3. **What do I install on that node?** (the client, which is the part *you* will be patching at 2 AM)

Let's start with the name you hear most, because it is two different answers wearing one logo.

---

## DDN: the company, the box, and the file system inside

People say "we run DDN" the way they say "we run Cisco". It is a company, not a file system. What sits in the rack is usually one of two products:

| Product | What it is underneath | What DDN points it at |
|---|---|---|
| **EXAScaler** | Lustre, packaged with DDN's hardware, tools and support | training and checkpoints |
| **Infinia** | a separate design: one key-value store that serves objects and KV cache (a chatbot's working notes; one line on it at the end of [part 6](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md#so-what-goes-where)), with file access being added | inference, retrieval, object data |

So if quote A says EXAScaler, you already know this machine. A server for the names, servers for the bytes, files cut into stripes across disks, a client in the kernel: [part 4](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md) took one apart. `lfs getstripe` works on a DDN box because it *is* Lustre.

What are you paying for, then, if Lustre is free? For someone else having done the hard part: hardware and Lustre already fitted together and tuned, tools to run it, and a phone number that answers.

![Peeling a DDN EXAScaler appliance: the box in the rack, the servers inside it, the Lustre services they run, and the flash underneath](images/ddn-sc-box.svg ':class=scrolly')

1. In the rack: one 2U box with 24 SSDs. The quote has one line for it.
2. On the network: every GPU node sees a mount point, `/lustre`, and nothing else.
3. Inside: the box runs Lustre's metadata service (MDS) and object storage service (OSS).
4. Underneath: the disks, all flash. The names are on MDTs, the bytes on OSTs. Add a second box and the same `/lustre` gets more OSTs.

The current box, the AI400X3M, was announced in June 2026 at up to 190 GB/s read and 110 GB/s write. Two numbers, and the second is the one people skip. Keep it in sight; the last section does sums with it.

One more knot to untie: is Lustre DDN's?

---

## Who owns Lustre

Nobody, and many people have tried. The code is open source (GPL v2), and the team around it has changed employers more often than some people change passwords.

| When | What happened |
|---|---|
| around 2000 | Lustre starts as a research project at Carnegie Mellon |
| 2007 | Sun buys the company behind it, and Oracle then buys Sun |
| 2012 | Intel buys Whamcloud, the start-up where the developers went |
| 2018 | DDN buys the Lustre team and assets from Intel, and revives the Whamcloud name |
| late 2025 | several long-time developers leave DDN and form The Lustre Collective |

You can buy Lustre from more than one place, too. HPE Cray builds large systems on it. AWS (FSx for Lustre), Azure (Managed Lustre) and Google (Managed Lustre, built with DDN) rent it by the hour.

That matters for Dana: with quote A, the box is DDN's, but the skills and the `lfs` commands survive a change of vendor. Now the other families, where that is not always so.

---

## The same three questions, asked of everyone

Every design below solves the same problem as Lustre: one server can't carry everybody's bytes. They differ in who does the knowing and who does the carrying.

![Three ways a GPU node reaches its bytes: a dedicated metadata server then direct to storage, every server sharing both jobs, and stateless front doors that all see every drive](images/families-sc-paths.svg ':class=scrolly')

1. One NFS server: it knows and it carries. Everything passes through one door.
2. Ask one, fetch from many: a metadata server says where, then the node goes straight to the data servers. Lustre, BeeGFS, CephFS and pNFS live here.
3. Everybody knows, everybody carries: metadata is spread over all the servers too. Storage Scale and WEKA live here.
4. Any door, every drive: stateless servers that can all reach all the SSDs. That is VAST.

The names in the figure, one row each. No need to learn the table; it is here to be looked at when a quote arrives.

| System | Who knows where the bytes are | Who carries them | On the GPU node |
|---|---|---|---|
| **Lustre** | metadata servers (MDS) | object storage servers, directly | Lustre kernel client |
| **pNFS** (Flex Files) | an NFSv4 metadata server that hands out a layout | storage devices that speak plain NFS, directly | the Linux NFS client |
| **BeeGFS** | metadata servers, each directory on one of them | storage servers, directly | BeeGFS client |
| **CephFS** | a cluster of MDS daemons | the Ceph object store, directly | a client in the Linux kernel, or one outside it (FUSE) |
| **IBM Storage Scale** | the nodes themselves, coordinated with lock tokens | NSD servers (they share their disks over the network), or shared disks | Storage Scale software |
| **WEKA** | spread over all backend servers | the same servers | WEKA client, or NFS / SMB / S3 |
| **VAST** | shared state on SSDs that every server can read | any stateless server (CNode) | NFS, SMB or S3 client |
| **DAOS** | the DAOS engines, in user space | the same engines, bypassing the kernel | DAOS library |
| **3FS** (DeepSeek) | stateless metadata services over a transactional key-value store | storage services, over RDMA | FUSE client, or a native API |

Three of these deserve a paragraph, because the table hides the interesting part.

### Storage Scale: a lock you get to keep

If two nodes can write the same file, somebody has to referee. Asking a referee before every write would be slow. So GPFS (the old name, and still the one you will hear) hands out **tokens**.

The first node to write a file gets a token for the *whole* file and stops asking. When a second node wants part of it, the token manager takes back that part only. One polite writer costs one message. Two nodes fighting over the same bytes cost a message every time, and now you know what "token thrashing" in a ticket means.

![Three moments of one file: node A holds a token for all of it, node B takes over only the end, then both want the middle and every write needs a message](images/families-tokens.svg ':size=560')

### VAST: servers that own nothing

In most designs a server owns its disks, so a dead server is a hole that others must cover. VAST separates the two: the servers (CNodes) hold no state, and each of them mounts every SSD over NVMe over Fabrics (the NVMe protocol, spoken across the network). Lose a server and nothing is missing, there is just one door fewer.

The clients speak ordinary NFS, so nothing exotic goes on the GPU node. The price is that you buy the whole design from one vendor.

### pNFS: Lustre's idea with the client you already have

Parallel NFS splits the jobs the way Lustre does: a metadata server returns a **layout**, and the client goes to the data servers itself. With the Flex Files layout (RFC 8435) those data servers can be plain NFSv3 boxes.

The appeal is question 3: the client ships in the Linux kernel. No out-of-tree module that must be rebuilt when you patch. [Part 3](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md) covers the protocol under it. Ask quote B which layout types it serves and which client kernels were tested, because "supports pNFS" alone says neither.

So, every design has a story. Do any of them actually win?

---

## Reading a scoreboard without getting dizzy

Two public lists come up in every sales call.

**IO500** ranks storage systems by one score: bandwidth and metadata rate, combined as a geometric mean so that being great at one can't hide being terrible at the other. Here are three rows from the November 2026 production list (SC26). The last column counts thousands of operations a second (kIOP/s), such as creating or looking up a file:

| Rank | System | File system | Client nodes | Bandwidth | Metadata |
|---|---|---|---|---|---|
| 1 | Aurora, Argonne | DAOS | 4,096 | 12,296 GiB/s | 173,525 kIOP/s |
| 2 | SuperMUC-NG Phase 2, LRZ | DAOS | 192 | 861 GiB/s | 13,983 kIOP/s |
| 3 | KISTI-6 HANGANG | Lustre | 1,632 | 1,274 GiB/s | 1,049 kIOP/s |

Look at rows 2 and 3. The Lustre system moves *more* bytes and still ranks lower, because the DAOS one does about 13 times the metadata work. If your job reads huge shards, row 3 is the better fit. If it opens millions of files, row 2. The rank alone would have told you the opposite for half of those jobs.

**MLPerf Storage** is closer to home: it replays training reads and checkpoint writes with simulated GPUs. In version 3.0 (September 2026) the largest checkpoint write was 877.5 GiB/s, and a rented Azure Managed Lustre came second at 642.2 GiB/s.

Two traps there. Version 3.0 simulates a faster GPU than 2.0 did, so numbers from the two rounds can't be compared. And a missing name proves nothing: DDN, for one, did not submit this round.

<details class="callout tip hint ari">
<summary>Ari's rule: a benchmark answers the question it was asked, so ask yours first</summary>

Write down your file count, your file size and your checkpoint size before you open the scoreboard. A system is only "faster" at one mix of opens and bytes, and the winner changes with the mix.

</details>

Enough lists. Back to the table with three quotes on it.

---

## What Dana does with the three quotes

She stops asking "which is the fastest" and does the sum for her own cluster.

NVIDIA publishes storage guidelines for its DGX SuperPOD B200 design, where one scalable unit (SU) is 32 machines, 256 GPUs. The "enhanced" level for four units, 1,024 GPUs, is **500 GB/s read and 250 GB/s write**.

Now the AI400X3M from quote A, at up to **190 GB/s read and 110 GB/s write** per box:

| | Needed | Per box | Boxes on paper |
|---|---|---|---|
| Read | 500 GB/s | 190 GB/s | 2.6, so 3 |
| Write | 250 GB/s | 110 GB/s | 2.3, so 3 |

Three boxes, *if* every "up to" comes true at once, and with nothing left when one is down. That is a floor for the conversation, not a design. The same sum works for quotes B and C, and it is more useful than any adjective on the slide.

Then the questions that no benchmark answers:

| Ask every vendor | Because |
|---|---|
| What is the *write* number, sustained, with one node down? | checkpoints are writes, and failures don't wait for a good day |
| What are the opens per second, not only the GB/s? | small files run out of opens long before bytes |
| Which client, on which kernels, and who rebuilds it when we patch? | this is the part that lives on every GPU node |
| Does RDMA and [GPUDirect Storage](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md#gpudirect-skipping-one-more-stop) work with it, on our network? | "supported" and "supported on your NIC" are different words |
| How do we get the data *out* if we leave? | nobody asks this one until it is urgent |

Quote A won, by the way. Not because it was fastest. Dana's team already knew what `lfs getstripe` prints, and nobody else in the building did.

**Takeaway:** DDN is a vendor, EXAScaler is Lustre in a box, and every "parallel" product becomes comparable once you ask who knows, who carries, and what goes on your nodes.

One thing the three quotes had in common: each wanted to be *the* storage. A real cluster has four or five of them, and the data travels. [Part 6 follows one shard the whole way](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md).

### References

- [Blocks & Files: DDN AI400X3M, EXAScaler and Infinia (June 2026)](https://www.blocksandfiles.com/ai-ml/2026/06/24/ddn-launches-faster-array-hw-and-kv-cache-sw-for-ai/5261447)
- [DDN: Infinia](https://www.ddn.com/infinia/)
- [About Lustre](https://www.lustre.org/about/) and [Lustre's history on Wikipedia](https://en.wikipedia.org/wiki/Lustre_(file_system))
- [Blocks & Files: The Lustre Collective (November 2025)](https://blocksandfiles.com/ai-ml/2025/11/21/storage-news-ticker-21-november-2025/1720517)
- [Google Cloud Managed Lustre](https://cloud.google.com/managed-lustre/docs/overview), [Azure Managed Lustre](https://learn.microsoft.com/en-us/azure/azure-managed-lustre/amlfs-overview), [Amazon FSx for Lustre](https://docs.aws.amazon.com/fsx/latest/LustreGuide/performance.html)
- [Schmuck and Haskin, "GPFS: A Shared-Disk File System for Large Computing Clusters", FAST 2002](https://www.usenix.org/legacy/publications/library/proceedings/fast02/full_papers/schmuck/schmuck_html/index.html)
- [WEKA system overview](https://docs.weka.io/weka-system-overview/about) and [the VAST white paper](https://www.vastdata.com/whitepaper/)
- [RFC 8435: pNFS Flexible File Layout](https://www.rfc-editor.org/rfc/rfc8435.html)
- [BeeGFS architecture](https://doc.beegfs.io/latest/architecture/overview.html), [CephFS](https://docs.ceph.com/en/latest/cephfs/), [DAOS architecture](https://docs.daos.io/latest/overview/architecture/), [3FS design notes](https://github.com/deepseek-ai/3FS/blob/main/docs/design_notes.md)
- [IO500](https://io500.org/) and [StorageReview on MLPerf Storage v3.0](https://www.storagereview.com/news/mlperf-storage-v3-0-877-gib-s-checkpoints-a-cloud-first-and-a-leaderboard-turned-over)
- [NVIDIA DGX SuperPOD B200: storage architecture](https://docs.nvidia.com/dgx-superpod/reference-architecture-scalable-infrastructure-b200/latest/storage-architecture.html)
