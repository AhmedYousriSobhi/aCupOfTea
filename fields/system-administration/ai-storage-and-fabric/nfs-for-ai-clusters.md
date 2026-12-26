
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/ai-storage-and-fabric/">Storage and Fabric for AI Clusters</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters">📍 Find in the palace</a></nav>

# NFS: Everyone's File Server, Until It Stops Answering

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 9 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/networking">networking</a> <a class="chip" href="#/.docs/generated/explore/tags/storage">storage</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Parallel Filesystems: Why 10,000 GPUs Can Starve on a Full Disk](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md)  ·  **Read next:** [ls Works, cat Hangs: Lustre Under the Hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md)

</div>


> **Part 3 of the [Storage and Fabric for AI Clusters series](/fields/system-administration/ai-storage-and-fabric/README.md).** The story is invented. The output is real: one throwaway [VM](/references/glossary?id=vm "Virtual Machine: A computer emulated in software, running its own operating system on top of a host.") (Rocky Linux 9, kernel 5.14, nfs-utils 2.5.4) that was both server and client, mounted over NFS 4.2.

---

## The morning nobody could log in

At 09:05 the chat fills up. Logins hang. `ls` hangs. A training job that was fine at 09:00 is still "running" and has printed nothing since.

Dana opens a session on a compute node, types `cat /nfs/two.bin`, and gets the most annoying answer a computer can give: none.

![Terminal recording: the NFS server is stopped, cat on a file prints nothing, the kernel logs that the server is not responding, and 21 seconds later the server returns and cat finishes with all 20480 bytes](images/nfs-server-stop.gif ':size=680')

No error, no timeout, no prompt. She does what everyone does and reaches for the reboot button on the *node*.

Wrong machine. The node is doing exactly what it was told. To see why, let's look at what it was told, starting with a day when everything works.

---

## What one `cat` really does

You have files. You have many machines that want to see the same files. So one machine keeps them and answers questions, and the others ask. That is NFS, and it has been the answer since 1984. Hanging the remote folder somewhere on your node, such as `/nfs`, is called **mounting** it, and from then on it looks like any other folder.

The word to hold on to is *ask*. The disk isn't on your node, so everything you do to a file becomes a message to the server, and a reply. Here is a 20 KB file being read, caught on the wire:

```text
# tshark on port 2049, while "cat /nfs/one.bin" runs (trimmed)
Call   ACCESS                      # may this user look in the folder?
Reply  ACCESS
Call   OPEN   one.bin              # open this name for me
Reply  OPEN
Call   READ   Offset: 0 Len: 20480 # give me the bytes
Reply  READ
Call   CLOSE                       # done
Reply  CLOSE
```

![A GPU node and an NFS server exchanging four messages for one cat: ACCESS, OPEN, READ and CLOSE](images/nfs-sc-cat.svg ':class=scrolly')

1. A node wants `one.bin`. The disk is on the other side.
2. ACCESS: is this user allowed in the folder?
3. OPEN: the name travels with the request.
4. READ: the only one of the four that carries your data.
5. CLOSE: four round trips, for 20 KB.

Four questions, one of them useful. Harmless for one file. So what happens when a data loader asks for ten thousand?

---

## Same bytes, sixty times the wait

I made 10,000 files of 20 KB, then packed the same files into one `shard.tar`. Then I read both over NFS, one after the other.

The first run had almost no network in the way. For the second I added 0.1 ms of delay in each direction, to stand in for the switches between a node and its server.

| Read over NFS | Round trip 0.05 ms | Round trip 0.3 ms |
|---|---|---|
| 10,000 small files, 205 MB | 1.75 s | **8.29 s** |
| one `shard.tar`, 220 MB | 0.10 s | **0.14 s** |

Same samples. With a very ordinary network delay, the loose files took about 60 times longer.

The client's own counters say why:

```text
# per-operation counts from /proc/self/mountstats
                 small files    shard.tar
OPEN                   10000            1
READ                   10000          420
CLOSE                  10000            1
```

![Small files go one question at a time: open, wait, read, wait, close, wait. One shard is opened once and then many reads are in flight together](images/nfs-in-flight.svg ':size=560')

30,000 questions against about 420. And the shard's 420 reads are sent ahead, many at once, while the small files wait politely: open, wait, read, wait, close, wait.

So a faster disk in the server fixes nothing here. The disk was never what you were waiting for. You were waiting for the *trips*.

<details class="callout tip hint ari">
<summary>Ari's rule: count the questions before you count the bytes</summary>

Time lost is roughly the number of <span class="echo" tabindex="0" data-echo="one question to the server and its answer, there and back">round trips</span>, times the round-trip time, divided by how many are in flight at once. Bandwidth isn't in that sentence at all. Packing files attacks the first number, and more loader workers attack the last one.

</details>

Fine, that is slow. Dana's problem is not slow. It is *stopped*.

---

## Why it hangs instead of failing

Picture the client's position. It asked a question and no reply came. The server could be gone, or rebooting, or just slow. The client can't tell which.

So somebody has to choose what happens next, and that somebody was whoever wrote the mount options.

**Hard** is the default: keep asking, forever. The program waits, and nothing is lost. **Soft** (and its more honest cousin **softerr**): give up after a few tries and hand the program an error.

I stopped the server and tried both.

| | `hard` (the default) | `softerr,timeo=50,retrans=2` |
|---|---|---|
| While the server was down | `cat` waited | `cat` waited 15 s |
| What `cat` got | all 20,480 bytes, one second after the server came back | `Connection timed out` |
| The kernel log | `not responding, still trying`, later `server ... OK` | not captured |

![Three timelines. The server does not answer for 20 seconds, then is back. With hard, cat waits and then gets all its bytes. With softerr, cat gives up after 15 seconds with a time-out](images/nfs-hard-soft.svg ':size=560')

Read the left column again: the server was gone for 20 seconds, and the program never knew. That is the design working. A training job survives a server reboot, and all it loses is time.

"Then soft sounds friendlier, at least I get my prompt back." It does, until a *write* gives up halfway and the program doesn't check. The man page says it plainly: a soft timeout can cause silent data corruption in certain cases. Hung is annoying. Corrupt is a different week.

### What a hang looks like from outside

This is the waiting `cat`, in `ps`:

```text
# the state column and the kernel function it sleeps in
 PID STAT WCHAN                   CMD
2249 D    rpc_wait_bit_killable   cat /nfs/two.bin
```

`D` is uninterruptible sleep, and Linux counts it as load. After 20 seconds with one stuck `cat`, this idle VM's one-minute load was 0.49 and climbing towards 1. Now picture 500 stuck processes on a login node: a load average in the hundreds and an idle [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU."). That pair is the signature of a dead NFS mount.

So the pager was right that something was wrong, and Dana was one click away from rebooting the only healthy machine in the story. She restarts `nfs-server` on the *server*, and 500 prompts come back at once.

One more surprise is worth meeting before it meets you. It shows up when everything is healthy.

---

## Two nodes, one file, two answers

Two nodes watch the same log. Node A adds a line. What does node B see?

It depends how B looks. Asking the server about every `stat` would drown it in questions, so the client remembers file attributes for a few seconds. I mounted the shared folder (NFS calls it the *export*) twice, to play both nodes:

![Two nodes sharing one file: node A appends, node B's stat still says 4 bytes from its cache, and opening the file reads all 8](images/nfs-sc-stale.svg ':class=scrolly')

1. Both nodes know the file: 4 bytes.
2. A appends a line and closes the file. The server has 8 bytes now.
3. B runs `stat` and still sees 4, from its own cache. It took about 2 seconds to catch up.
4. B *opens* the file and gets the new content at once.

Step 4 is a promise with a name, **close-to-open**: what one client wrote and closed, the next client to *open* the file will see. Between those two moments, no promises.

In a cluster this appears as "the job says the file isn't there, but I can see it". The usual cause is a script that polls for a marker file from another node. Give it a few seconds before you call it a bug.

(Newer mounts can hide this by accident. Two processes on the *same* node share one cache, so test it from two nodes.)

---

## Making one server go further

At some point the single server is the limit, and you have three honest ways to push.

| Option | What it changes | What it doesn't |
|---|---|---|
| `nconnect=8` | the client opens 8 TCP connections instead of 1 (up to 16) | the server is still one server |
| NFS over [RDMA](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md#rdma-three-things-the-cpu-stops-doing) (`proto=rdma`) | less CPU and latency per message | needs an RDMA network and a server that speaks it |
| **pNFS** | the server hands out a map, and clients read from several data servers directly | only helps if your server supports it |

The first is one word in the mount options. I checked it by counting connections: 1 without it, 8 with it.

```bash
# mount with eight TCP connections instead of one
mount -t nfs -o vers=4.2,nconnect=8 server:/export/data /nfs
# count the connections to the NFS port
ss -tn state established '( dport = :2049 )'
```

The third one is a bigger idea. In parallel NFS, one server keeps the names and tells the client where the bytes are, and the client then collects them from many machines. The Linux client has it built in. The plain Linux *server* only offers it for shared block devices (disks that several machines can reach directly), so in practice pNFS means a vendor's server.

If "ask one, then fetch from many" sounds familiar, it should: it's the whole idea of Lustre. That is where we go next.

---

## So where does NFS belong in an AI cluster?

In the middle of everything, and in the path of nothing heavy.

| Give it to NFS | Keep it off NFS |
|---|---|
| home folders, dotfiles, small scripts | checkpoints from many nodes at once |
| shared software and configs | the live training dataset, unless the server is built for it |
| anything edited by people | anything written by 500 processes together |

One caution in the other direction: "NFS" on a quote doesn't always mean one little server. Several AI storage products speak NFS to your nodes and spread the work over many machines behind it. [Part 5](/fields/system-administration/ai-storage-and-fabric/ddn-and-the-storage-families.md) opens those boxes.

---

## Never again...

- **Reboot the server, not the client.** High load, idle CPU and processes in `D` state point at the mount.
- **Keep `hard` for anything you write.** Choose `softerr` only for mounts you could lose without crying.
- **Don't put login on a mount that can hang.** If a home server is down, admins still need a local account to get in.
- **Pack small files** before you ask for a faster server.
- **Poll from another node with patience.** `stat` can be a few seconds behind, an `open` is not.

**Next:** [part 4, Lustre under the hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md), where a server dies too, and this time `ls` keeps working.

---

## 📜 The Scroll (keep this)

```text
one cat over NFS 4.2 = ACCESS, OPEN, READ, CLOSE   (4 round trips)
time lost = round trips x round-trip time / how many in flight
hard (default) = wait forever, lose nothing
softerr        = give up with ETIMEDOUT; dangerous for writes
D state + high load + idle CPU = a mount is hanging; look at the SERVER
close-to-open: written and closed there, then opened here = you see it
nconnect=N  more TCP connections (max 16)      pNFS  data from many servers
mountstats /nfs      what your client is really asking for
```

### References

- [nfs(5): mount options, `hard` / `soft` / `softerr`, `nconnect`, close-to-open](https://man7.org/linux/man-pages/man5/nfs.5.html)
- [RFC 8881: NFS version 4.1, including pNFS](https://www.rfc-editor.org/rfc/rfc8881.html)
- [Linux kernel docs: NFS over RDMA](https://docs.kernel.org/admin-guide/nfs/nfs-rdma.html) and [pNFS block layout server](https://docs.kernel.org/admin-guide/nfs/pnfs-block-server.html)
- [Oracle Linux blog: Parallelize NFS with pNFS](https://blogs.oracle.com/linux/parallelize-nfs-with-pnfs)
- [The VAST white paper: NFS history and `nconnect`](https://www.vastdata.com/whitepaper/)

<!-- related-block -->
<div class="see-also">

**See also**

- [Find Out Why Storage Hangs, and Set Up a Folder That Won't](/fields/system-administration/ai-storage-and-fabric/quick-guide.md) — Quick guide: tell a dead NFS server from a missing Lustre target, find a full OST, stripe a new project folder and work out checkpoint bandwidth.
- [Three Quotes That All Say Parallel: DDN, WEKA, VAST and the Rest](/fields/system-administration/ai-storage-and-fabric/ddn-and-the-storage-families.md) — What DDN really sells, how Storage Scale, BeeGFS, WEKA, VAST, pNFS, CephFS, DAOS and 3FS differ, and three questions that sort any storage quote.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Chapter 14: Accessing Linux File Systems](/fields/system-administration/linux-basics/linux-administration/file-systems.md) — See disks with df and lsblk, mount and unmount them, make hard and symbolic links with ln, and search with find and locate.
- [Find Out Why Storage Hangs, and Set Up a Folder That Won't](/fields/system-administration/ai-storage-and-fabric/quick-guide.md) — Quick guide: tell a dead NFS server from a missing Lustre target, find a full OST, stripe a new project folder and work out checkpoint bandwidth.
- [Glossary](/references/glossary.md) — Short definitions of the acronyms used across the pages (GPU, MPI, NUMA, RDMA, QoS and more), each with a pointer to the page that explains it properly.
- [ls Works, cat Hangs: Lustre Under the Hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md) — A real Lustre 2.17, taken apart: striping, 40,000 messages for small files against 60 for a shard, one full OST, and what happens when a storage target disappears.
- [NHC Troubleshooting: Symptom First](/fields/system-administration/node-health-check/checks-and-remediation/troubleshooting.md) — Symptom-first fixes for false drains, nodes that never resume, slurmd that won't register, timeouts, hanging df, and checks that pass by hand but fail under Slurm.
- [Parallel Filesystems: Why 10,000 GPUs Can Starve on a Full Disk](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md) — How Lustre-style parallel filesystems split metadata from data, why millions of small files starve GPUs, how striping works, and why checkpoints - not datasets - set your storage peak.
- [RDMA, InfiniBand and GPUDirect: Taking the CPU Out of the Way](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) — Why AI clusters use RDMA fabrics (InfiniBand or RoCE), what kernel bypass and zero-copy mean, and how GPUDirect RDMA and GPUDirect Storage move data straight into GPU memory.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- and 1 more

</div>
