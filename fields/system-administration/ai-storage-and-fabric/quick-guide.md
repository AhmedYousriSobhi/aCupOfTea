---
id: ai-storage-quick
title: "Find Out Why Storage Hangs, and Set Up a Folder That Won't"
sidebar_label: "Quick guide: storage"
order: 8
summary: "Quick guide: tell a dead NFS server from a missing Lustre target, find a full OST, stripe a new project folder and work out checkpoint bandwidth."
level: intermediate
type: [guide, reference]
domains: [system-administration, systems-and-hpc]
tags: [hpc, storage, quick]
relations:
  related: [ai-storage-nfs, ai-storage-lustre-under-the-hood, ai-storage-tiers-and-sizing]
---

# Find Out Why Storage Hangs, and Set Up a Folder That Won't

> **Quick guide for** [NFS](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md), [Lustre under the hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md) and [Tiers and sizing](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md).

## Before you start

- Run the checks from a node that has the problem, in a second session. The first one may be stuck.
- `lfs` commands need a node with the Lustre client. Reading layouts needs no root; mounting does.
- A Lustre *target* is one of its disks: an **OST** holds the contents of files, an **MDT** holds their names.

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

   **Expect:** `D` for NFS, `I` for Lustre. Use your own mount paths in the pattern.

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
