
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/ai-storage-and-fabric/">Storage and Fabric for AI Clusters</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/ai-storage-and-fabric/storage-docs-boiled-down">📍 Find in the palace</a></nav>

# Fifteen Hours of Manual in One Cup: the Storage Docs, Boiled Down

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 15 min read · Updated 24 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/storage">storage</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Follow One Shard: From the Object Store to the GPU and Back](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md)

</div>


> **Part 7 of the [Storage and Fabric for AI Clusters series](/fields/system-administration/ai-storage-and-fabric/README.md).** What the official docs say that parts 1 to 6 didn't, which chapters deserve your evening, and five things to do with your own hands. Facts come from the docs linked at the end, read in December 2026. Where I ran something myself, it says so.

---

## The advice that takes fifteen hours

Ask how to learn parallel storage and somebody will tell you: "read the documentation". It is good advice, in the way "just get fit" is good advice.

I counted the Lustre manual. It has 45 chapters and about 176,000 words, so close to **15 hours** of plain reading, without one coffee. That is *one* file system, and [part 5](/fields/system-administration/ai-storage-and-fabric/ddn-and-the-storage-families.md) had nine of them.

![The 45 chapters of the Lustre manual as bars, by reading time. Chapters 1, 3, 19, 23 and 35 are marked to read first, two hours together. Chapters 12, 18, 25, 33 and 38 are marked for when you run one, two more hours](images/docs-manual-chapters.svg ':size=560')

Most of those bars are for a day you haven't had yet. And when you put the manuals side by side, they keep answering the same few questions. So here are the questions, with the answers.

You need four words from the earlier parts. An **[OST](/references/glossary?id=ost "Object Storage Target: In Lustre, a disk that holds pieces of files, the bytes themselves. A big system has hundreds, and one large file can be spread over many.")** is a Lustre disk that holds the contents of files. An **[MDT](/references/glossary?id=mdt "Metadata Target: In Lustre, the disk that holds file names, permissions and the map of where each file's bytes are. The MDS is the server in front of it.")** is the disk that holds their names. An **[OSS](/references/glossary?id=oss "Object Storage Server: In Lustre, a server that hands out the contents of files from the disks behind it, which are called OSTs.")** and an **[MDS](/references/glossary?id=mds "Metadata Server: In Lustre, the server you ask 'where is this file, and may I read it?'. It answers, and never carries the file's bytes itself.")** are the servers in front of them.

---

## A server dies. Who still has your bytes?

This is the first question to ask any storage system, and the answers fall into two camps.

![Two ways to survive a dead server. Top: one set of disks wired to two servers, so the second takes over the same disks. Bottom: each server has its own disk with its own copy](images/docs-dead-server.svg ':size=560')

**One copy, two servers wired to it.** This is Lustre. The manual says it without blushing: Lustre assumes that the storage underneath is reliable, and adds no safety of its own. A dead *disk* is handled by RAID, which keeps spare pieces so the lost ones can be rebuilt. A dead *server* is handled by its partner, which is wired to the same disks and takes over.

There is a sharp edge here. If both servers write to the same disks at once, the data can be badly damaged. So before the partner takes over, something must make sure the first server is really off, usually by cutting its power. That is called **fencing**, and Lustre leaves it to separate high-availability software. When someone shows you a Lustre with failover, ask what does the fencing.

**Every byte on more than one server.** The others spread the risk instead. The details differ, and the details are what you ask about:

| System | What keeps your bytes safe | The line in the docs to remember |
|---|---|---|
| **Lustre** | RAID under each OST and MDT, plus a partner server | can also mirror chosen files over several OSTs, but after a write the other copies are out of date until someone syncs them |
| **BeeGFS** | pairs of targets called *buddy groups* | mirroring is **off** in a new system; you turn it on per directory |
| **CephFS** | the object store below it keeps copies, or spare pieces | the docs recommend at least 3 copies of the metadata: lose that and you lose the file system |
| **Storage Scale** | copies in different *failure groups*, sets of disks that could die together | the file system keeps three copies of its own description and needs two of them. With only two groups, one group holds two, and losing that one stops everything. A tiny third group (128 MB is enough) breaks the tie |
| **WEKA** | spare pieces spread over the servers | a "+2" or "+4" says how many failures the data survives |
| **DAOS** | copies or spare pieces, chosen per object | one target alone has no protection at all |

And one sentence BeeGFS prints as a warning, twice, which is true for every row: **mirroring is not a backup.** A mirror copies your `rm` just as carefully as it copies your data.

The Lustre manual adds a cheap habit. Even if you can't back up everything, back up the MDT, for example twice a week. Without the names, all those healthy OSTs are a very expensive pile of anonymous bytes.

---

## "Full" has three meanings

[Part 4](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md#no-space-left-with-45-gb-free) showed a file system that was 32% used and full. The docs list two more ways to get there.

**Out of names.** Every file needs an entry on the MDT, whatever its size. With enough tiny files the entries run out while the OSTs still have room, and the error is the same `No space left on device`. The command that shows it has one more letter: `lfs df -i`.

**Out of *your* share.** A **quota** is a limit per user, group or project. Going over gives a different error, `Disk quota exceeded`. Two things in the manual surprise people: the usage it reports is only exact when nobody is writing, and root has no limit.

So the MDT is small, precious, and easy to forget when buying. The manual's sizing is 1 to 2% of the total space for names, and 5% or more if you also keep small files there (Data-on-MDT, from part 4). CephFS has the same story in different clothes: put the metadata on SSDs, and give its MDS plenty of memory. Their tests started choking when the names no longer fit in RAM.

---

## Who is eating the storage?

"The storage is slow" is usually one job and two hundred victims. You don't need a clever tool to find that job. The servers have been counting all along.

Lustre can label each request with its Slurm job number and keep a total per job. Switching it on takes one command, and reading it takes another:

```bash
# on the MGS, once: label every request with the Slurm job that sent it
lctl set_param -P jobid_var=SLURM_JOB_ID
# on an MDS: opens, closes and creates, one block per job
lctl get_param mdt.*.job_stats
```

On an OSS the same counters are under `obdfilter.*.job_stats`, with bytes read and written.

I tried it on a small real Lustre 2.17, with two pretend jobs. Job 1001 made 3,000 tiny files. Job 1002 wrote one file of 200 MiB. This is what the servers had written down, shortened:

```text
# lctl get_param mdt.*.job_stats
- job_id: 1001    open: samples 3000    close: samples 3000
- job_id: 1002    open: samples 1       close: samples 1
# lctl get_param obdfilter.*.job_stats
- job_id: 1002    write_bytes: samples 50, min 4194304, sum 209715200
```

Nobody gets away with anything. 50 writes of 4 MiB is 200 MiB, to the byte. And 1001, which moved almost no data at all, is the one that kept the MDS busy. On a real cluster, the job with a few million `open` calls is the one to have a coffee with.

If talking doesn't help, there is a brake. Lustre can cap how many requests per second a job or a node may send. The manual calls it the **token bucket filter**: you get a token per request, and when your bucket is empty, you wait. On the OSS:

```bash
# hand out tokens per job
lctl set_param ost.OSS.ost_io.nrs_policies="tbf jobid"
# job 1002 gets 10 requests per second
lctl set_param ost.OSS.ost_io.nrs_tbf_rule="start slowjob jobid={1002} rate=10"
# let it go again
lctl set_param ost.OSS.ost_io.nrs_tbf_rule="stop slowjob"
```

Each job then wrote 100 MiB in requests of 1 MiB, one job after the other:

| | Job 1001 | Job 1002 |
|---|---|---|
| No rule | 51.4 MB/s | 51.4 MB/s |
| 1002 capped at 10 requests per second | 58.9 MB/s | **10.5 MB/s** |
| Rule stopped | not repeated | 52.7 MB/s |

Ten requests of 1 MiB per second is 10.5 MB/s, so the brake does exactly what it says. It counts *requests*, not bytes: the same rule lets a job with 4 MiB requests move four times as much.

For any other system, turn it into a question for the vendor: *show me the one job that is hurting everybody, and show me how to slow it down.*

---

## The benchmark that measured your RAM

Now the page I'd give to anybody about to buy storage. It is a tutorial for **IOR**, the standard tool for measuring parallel file systems, and it catches itself lying twice.

Its authors ran the same test on the same Lustre from four nodes, and changed only the options.

![Four runs of the same IOR test on the same Lustre, in MiB per second. Shared file: write 427, read 239. One file per process: 33,645 and 149,473. Reading a neighbour's file: 41,326 and 3,310. Waiting for the storage: 2,938 and 2,713](images/docs-sc-four-answers.svg ':class=scrolly')

1. 64 processes write one shared file. It crawls, because they keep taking the same locks from each other.
2. `-F` gives each process its own file. Reads jump to 149,473 MiB/s, more than the network could carry. The nodes were reading back their own memory.
3. `-C` makes each node read what its *neighbour* wrote. Reads fall to 3,310. Writes still look heroic, because they only reached RAM.
4. `-e` waits until the data has really been written. Both numbers land near 2,800, and now they mean something.

From 149,473 down to 2,713, and nobody touched the storage. If a slide shows a read speed and no options, you don't know which of these four it is.

I ran IOR 4.0.0 too, with 4 processes on that same small Lustre. There, client and servers share one virtual machine, so the speeds say nothing about Lustre. How they *move* says a lot:

| What I asked for | MiB/s |
|---|---|
| Write, without `-e`, nine times | from 22 to 893 |
| Write, with `-e`, three times | 253 to 273 |
| Read back with `-F` | 4,054 to 6,442 |
| The same, with `-C` | 4,779 to 7,737 |

Without `-e`, the same test gave answers 40 times apart. With it, they agree. And `-C` slowed nothing down, because on one machine your neighbour's memory is your own. It needs at least two nodes to mean anything.

Then I found a trap that the tutorial doesn't mention. `--posix.odirect` tells IOR to go around the client's memory. Three rounds:

| Read | MiB/s |
|---|---|
| Normal | 7,192 to 7,788 |
| Around the client's memory | 3,332 to 4,390 |
| The same, after emptying the memory of the servers too | 1,794 to 1,925 |

The *servers* keep recently used data in RAM as well. So "we used direct I/O" still isn't "we measured the disks". The usual way out is to write much more data than all the RAM involved, clients and servers together.

You don't need a cluster to see the idea. This is my laptop, with one SSD, run twice:

```bash
# 1. write 1 GiB: dd says "done" when RAM has it
dd if=/dev/zero of=t.bin bs=1M count=1024
# 2. the same, but wait until the disk has it
dd if=/dev/zero of=t.bin bs=1M count=1024 conv=fsync
# 3. read it back: it is still in RAM from step 2
dd if=t.bin of=/dev/null bs=1M
# 4. read it again, going around the RAM
dd if=t.bin of=/dev/null bs=1M iflag=direct
# clean up
rm t.bin
```

| | From RAM | From the disk |
|---|---|---|
| Write | 4.1 and 5.2 GB/s | 0.27 and 0.48 GB/s |
| Read | 8.6 and 7.7 GB/s | 2.1 and 1.8 GB/s |

The write is about ten times "faster" when it doesn't happen.

<details class="callout tip hint ari">
<summary>Ari's rule: a speed without its options is a rumour</summary>

Ask three things about any number: was it one file or many, could the data have come from memory (the client's *or* the server's), and did the clock stop before or after the bytes were safe?

</details>

One more habit from the Lustre manual: measure from the bottom up. First one bare disk, then one OST, then the network, then everything together. A healthy Lustre should give you about 85 to 90% of what the bare disks can do. If you start at the top and it is slow, you know only that it is slow.

---

## When the docs and the machine disagree

Docs age. I met two places where the Lustre manual and my small Lustre 2.17 in part 4 did not say the same thing:

- **Default chunk size.** The manual says 1 MB. My new files got 4 MiB.
- **Stopping a stuck program.** The manual says a program waiting for a missing OST can be interrupted, for example with Ctrl-C. I stopped one OST and tried three times, with Ctrl-C's signal, a plain `kill` and `kill -9`. Each time the program was still there 90 seconds later. It died when the OST came back, and not before.

So on 2.17, for a read that has already started waiting, plan to bring the OST back instead of hunting the process. The manual covers many versions; your machine runs one. It is a good reason to end every chapter the same way: ask the machine.

---

## What to read, in this order

**First, two hours of Lustre.** Even if you end up with something else, because the other docs describe themselves by how they differ from this design.

| Chapter | Minutes | You leave with |
|---|---|---|
| 1. Understanding Lustre | 18 | the parts, and how a read travels |
| 3. Understanding failover | 7 | the partner servers from the picture above |
| 19. File layout | 52 | striping, properly. The one command users need most |
| 23. Managing the file system and I/O | 17 | what to do with a full OST |
| 35. Troubleshooting | 22 | error numbers, and what a missing OST looks like |

**Then something shorter, for contrast:**

- [The IOR tutorial](https://ior.readthedocs.io/en/latest/userDoc/tutorial.html), about 10 minutes. The best return on this whole page.
- [CephFS: best practices for applications](https://docs.ceph.com/en/latest/cephfs/app-best-practices/), 8 minutes. The opening part, on `ls -l`, huge folders and hard links, is useful on any shared file system.
- [BeeGFS architecture](https://doc.beegfs.io/latest/architecture/overview.html), 11 minutes. The same idea as Lustre, told more simply. If chapter 1 above was heavy, start here.
- [DeepSeek's 3FS design notes](https://github.com/deepseek-ai/3FS/blob/main/docs/design_notes.md), 24 minutes. A team explaining *why* they built a file system for training, including what they decided not to do.

**If you like a course better than a manual**, the [Cornell Virtual Workshop on parallel I/O](https://cvw.cac.cornell.edu/parallel-io) goes from the basics to Lustre to **MPI-IO**, the library that lets many processes write one file without fighting. The text is open to read. The exercises need an account on their machines, and it expects some [MPI](/references/glossary?id=mpi "Message Passing Interface: The standard way for processes, on one machine or many, to exchange messages; Open MPI is a common implementation.").

**When you are the one holding the pager**, two more hours of the Lustre manual: monitoring (12), backup (18), quotas (25), benchmarking (33) and recovery (38).

**Leave for the day you need it:** chapter 34 on tuning, almost an hour of knobs. Turning them before you have measured is how a slow system becomes a slow and *mysterious* one. The same goes for chapter 39, which lists parameters, and everything from 41 on.

---

## Five things to do, not read

Reading makes you nod. These make you remember. They go from "right now, on a laptop" to "ask someone first".

1. **Catch your own machine lying.** Run the `dd` commands above. *Done when* you can say which of your four numbers belongs to the disk.
2. **Look at a real one.** If you have an account on any cluster with Lustre, these only read, so they are safe:

   ```bash
   # every disk on its own line, then the same for names
   lfs df -h
   lfs df -i
   # where one of your big files lives
   lfs getstripe FILE
   ```

   *Done when* you can name the OST your file is on.
3. **Break a small one.** Client and servers can share one virtual machine for testing. Put a file on one OST, unmount that OST, and compare `ls` with `cat`. [Part 4](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md#the-ost-that-went-away) shows what you should see. *Done when* the stuck `cat` finishes by itself after you mount it again.
4. **Fill it up.** Same machine: write one big file on one stripe until it fails, then set a growing layout and write it again. *Done when* you've seen "No space left" with free space next to it.
5. **Measure it honestly.** Run IOR four times, with the four sets of options from the picture. On a shared cluster ask the admins first, or you will become the job in the section above. *Done when* you can explain why your numbers go down each time.

Numbers 1, 3 and 4 were run for this series, and their output is on these pages. For number 5, I ran IOR on one machine only. The four-node numbers are the tutorial's.

---

## Do you know it yet?

☕ Try each one out loud before you open it. If you can answer all five, you know more than the slide that was trying to sell you something.

<details class="callout note hint">
<summary>A disk dies under a Lustre OST. What saves the data?</summary>

RAID under the OST, not Lustre. The partner server helps with a dead server, not with a dead disk.

</details>

<details class="callout note hint">
<summary>"No space left on device", and lfs df -h shows plenty free on every OST. Where do you look?</summary>

At the names: `lfs df -i`. The MDT may be out of entries because of millions of small files.

</details>

<details class="callout note hint">
<summary>A vendor shows 150 GB/s read from four nodes. What is your first question?</summary>

Could the nodes have been reading their own memory? Ask whether each node read data that *another* node wrote.

</details>

<details class="callout note hint">
<summary>We have mirroring, so do we still need backups?</summary>

Yes. The mirror deletes the file too.

</details>

<details class="callout note hint">
<summary>Everything is slow since this morning. What do you ask the servers?</summary>

Which job sends the most requests. On Lustre that is `job_stats`, on the MDS for opens and on the OSS for bytes.

</details>

---

## 📜 The Scroll (keep this)

```text
Lustre = one copy + RAID + a partner server; ask what does the fencing
others = copies or spare pieces on several servers (BeeGFS: switched off at first)
mirror is not backup         back up the MDT, even if nothing else
full = one OST (lfs df -h), or no names left (lfs df -i), or your quota
slow for everybody = look for one job (job_stats), then cap it
benchmark: many files?  from RAM?  did it wait for the disk?
IOR: -F own file   -C read a neighbour's (2+ nodes)   -e wait for the storage
direct I/O skips the client's RAM, not the server's
measure bottom up: disk, OST, network, all       expect 85-90% of the disks
Lustre manual: 1, 3, 19, 23, 35 first      12, 18, 25, 33, 38 when you run one
tune last
```

**Next:** the [quick guide](/fields/system-administration/ai-storage-and-fabric/quick-guide.md), for the day something hangs. Or make a coffee and run the four `dd` lines. The kettle takes longer.

### References

- [Lustre Operations Manual](https://doc.lustre.org/lustre_manual.xhtml): chapters 1, 3, 5, 12, 18, 19, 22, 25, 33, 34, 35 and 38 for the facts here. Reading times are my word count at 200 words a minute, without the tables of contents
- [IOR: first steps](https://ior.readthedocs.io/en/latest/userDoc/tutorial.html), the source of the four measurements
- [BeeGFS: architecture](https://doc.beegfs.io/latest/architecture/overview.html) and [mirroring](https://doc.beegfs.io/latest/advanced_topics/mirroring.html)
- [CephFS: creating a file system](https://docs.ceph.com/en/latest/cephfs/createfs/) and [application best practices](https://docs.ceph.com/en/latest/cephfs/app-best-practices/)
- [DAOS: fault model](https://docs.daos.io/latest/overview/fault/) and [architecture](https://docs.daos.io/latest/overview/architecture/)
- [WEKA: capacity and redundancy](https://docs.weka.io/weka-system-overview/ssd-capacity-management)
- Storage Scale: [IBM Redbook SG24-8254](https://www.redbooks.ibm.com/redbooks/pdfs/sg248254.pdf), "File system descriptor quorum", for the rule and the reason (written for version 4.1), and [synchronous mirroring](https://www.ibm.com/docs/en/storage-scale/5.2.1?topic=data-synchronous-mirroring-gpfs-replication) in the 5.2.1 docs, which still asks for that small third group
- [3FS design notes](https://github.com/deepseek-ai/3FS/blob/main/docs/design_notes.md)

<!-- related-block -->
<div class="see-also">

**See also**

- [Find Out Why Storage Hangs, and Set Up a Folder That Won't](/fields/system-administration/ai-storage-and-fabric/quick-guide.md) — Quick guide: tell a dead NFS server from a missing Lustre target, find a full OST, stripe a new project folder and work out checkpoint bandwidth.
- [ls Works, cat Hangs: Lustre Under the Hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md) — A real Lustre 2.17, taken apart: striping, 40,000 messages for small files against 60 for a shard, one full OST, and what happens when a storage target disappears.
- [Three Quotes That All Say Parallel: DDN, WEKA, VAST and the Rest](/fields/system-administration/ai-storage-and-fabric/ddn-and-the-storage-families.md) — What DDN really sells, how Storage Scale, BeeGFS, WEKA, VAST, pNFS, CephFS, DAOS and 3FS differ, and three questions that sort any storage quote.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Follow One Shard: From the Object Store to the GPU and Back](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md) — Where object storage, Lustre, local NVMe and page cache each fit in an AI cluster, how a checkpoint travels back, and how to size write bandwidth with one short sum.

</div>
