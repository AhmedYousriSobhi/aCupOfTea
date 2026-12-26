
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/ai-storage-and-fabric/">Storage and Fabric for AI Clusters</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/ai-storage-and-fabric/quick-guide">📍 Find in the palace</a></nav>

# Find Out Why Storage Hangs, and Set Up a Folder That Won't

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 3 min read · Updated 24 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/quick">quick</a> <a class="chip" href="#/.docs/generated/explore/tags/storage">storage</a></div>


> **Quick guide for** [NFS](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md), [Lustre under the hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md) and [Tiers and sizing](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md).

## Before you start

- Run the checks from a node that has the problem, in a second session. The first one may be stuck.
- `lfs` commands need a node with the Lustre client. Reading layouts needs no root; mounting does.
- A Lustre *target* is one of its disks: an **[OST](/references/glossary?id=ost "Object Storage Target: In Lustre, a disk that holds pieces of files, the bytes themselves. A big system has hundreds, and one large file can be spread over many.")** holds the contents of files, an **[MDT](/references/glossary?id=mdt "Metadata Target: In Lustre, the disk that holds file names, permissions and the map of where each file's bytes are. The MDS is the server in front of it.")** holds their names.

## Part 1: something hangs

1. Find out which file system it is.

   ```bash
   # reads a local kernel list, so it cannot hang on a dead mount
   grep -E ' (nfs4?|lustre) ' /proc/mounts
   ```

   **Expect:** the mount point and its type. **If not:** the problem is not a network mount.

2. Look at the stuck processes.

   ```bash
   # state, kernel wait function and command of every process
   ps -eo pid,stat,wchan:32,cmd | grep -E ' [DI] .*(/nfs|/lustre)'
   ```

   **Expect:** `D` for [NFS](/references/glossary?id=nfs "Network File System: One computer keeps the files, and many others use them over the network as if the folder were their own. If that one computer stops, everybody waits."), `I` for Lustre. Use your own mount paths in the pattern.

3. **NFS:** ask the kernel log, then go to the server.

   ```bash
   # the client names the server it is waiting for
   dmesg -T | grep 'not responding'
   ```

   **Expect:** `nfs: server NAME not responding, still trying`. Fix the *server*; with a `hard` mount the clients continue by themselves.

4. **Lustre:** find the target.

   ```bash
   # which targets answer (in the background: it may hang too)
   lfs check osts &
   # the OST that holds the first piece of the stuck file
   lfs getstripe -i FILE
   ```

   **Expect:** one target that is not `active`, and the same number from `getstripe`. **If not:** check `lfs check mds`.

5. When the target is back, read the server's log.

   ```bash
   # recovered = jobs continued, evicted = jobs got I/O errors
   dmesg -T | grep -E 'recovered|evicted'
   ```

## Part 2: "No space left" on a Lustre with space

```bash
# one line per target; look for the one at 100%
lfs df -h /lustre
```

Free that target by deleting or moving its biggest files. New large files belong in a folder with a wider layout, which is part 3.

## Part 3: a new project folder

```bash
# narrow while small, wider as the file grows
lfs setstripe -E 4M -c 1 -E 64M -c 2 -E -1 -c 4 DIR
# check what new files will get
lfs getstripe -d DIR
```

**Expect:** three components. Only *new* files use the layout. On a large system choose larger sizes: the Lustre wiki's example widens at 256 MiB and 4 GiB.

**Undo:** `lfs setstripe -d DIR` removes the folder's own layout. (From the Lustre docs; not run for this page.)

## Part 4: how much write speed

```text
write speed = checkpoint size / seconds of pause you accept
15 TB / 60 s   = 250 GB/s
15 TB / 242 s  =  62 GB/s
```

## Symptoms

| You see | It is probably | Do |
|---|---|---|
| High load, idle CPU, `D` processes | a dead NFS server | restart the server, not the node |
| `ls` works, `cat` and `ls -l` hang | a missing Lustre target | `lfs check osts` |
| `No space left`, `df` says 32% | one full OST | `lfs df -h` |
| Slow, but bandwidth is nowhere near the limit | too many small files | pack them into shards |
| Another node doesn't see a new file yet | NFS attribute cache | open it, or wait a few seconds |

<!-- related-block -->
<div class="see-also">

**See also**

- [Fifteen Hours of Manual in One Cup: the Storage Docs, Boiled Down](/fields/system-administration/ai-storage-and-fabric/storage-docs-boiled-down.md) — What the Lustre, BeeGFS, CephFS, DAOS, WEKA and IOR docs agree on: who keeps your bytes when a server dies, how benchmarks lie, which chapters to read and what to try.
- [Follow One Shard: From the Object Store to the GPU and Back](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md) — Where object storage, Lustre, local NVMe and page cache each fit in an AI cluster, how a checkpoint travels back, and how to size write bandwidth with one short sum.
- [ls Works, cat Hangs: Lustre Under the Hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md) — A real Lustre 2.17, taken apart: striping, 40,000 messages for small files against 60 for a shard, one full OST, and what happens when a storage target disappears.
- [NFS: Everyone's File Server, Until It Stops Answering](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md) — What one cat costs over NFS, why 10,000 small files are slow, why a hung server freezes every login, and where nconnect and pNFS help. Measured on a real server.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Fifteen Hours of Manual in One Cup: the Storage Docs, Boiled Down](/fields/system-administration/ai-storage-and-fabric/storage-docs-boiled-down.md) — What the Lustre, BeeGFS, CephFS, DAOS, WEKA and IOR docs agree on: who keeps your bytes when a server dies, how benchmarks lie, which chapters to read and what to try.
- [Follow One Shard: From the Object Store to the GPU and Back](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md) — Where object storage, Lustre, local NVMe and page cache each fit in an AI cluster, how a checkpoint travels back, and how to size write bandwidth with one short sum.
- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.

</div>
