---
id: ai-storage-lustre-under-the-hood
title: "ls Works, cat Hangs: Lustre Under the Hood"
sidebar_label: "4. Lustre under the hood"
order: 4
summary: "A real Lustre 2.17, taken apart: striping, 40,000 messages for small files against 60 for a shard, one full OST, and what happens when a storage target disappears."
level: intermediate
type: concept
domains: [systems-and-hpc, system-administration]
tags: [hpc, storage]
relations:
  prerequisites: [ai-storage-nfs]
  related: [ai-storage-parallel-filesystems, ai-storage-ddn-and-families]
echoes:
  OST: "a storage disk that holds pieces of files, the bytes themselves"
  MDT: "the disk where Lustre keeps names, permissions and locations"
  MDS: "the server that knows where every file is, but never carries its bytes"
  layout: "the map of one file: chunk size, and which disks hold the chunks"
  stripe: "the part of a file that sits on one disk"
story:
  hook: "the folder where one file opens and the one next to it hangs forever"
  tell: "Same folder, same second. Dana opened a file, it was fine, and Dana wrote back the three most expensive words in support: works for me."
  terms: [Lustre, OST, MDT, stripe, striping]
---

# ls Works, cat Hangs: Lustre Under the Hood

> **Part 4 of the [Storage and Fabric for AI Clusters series](/fields/system-administration/ai-storage-and-fabric/README.md).** The story is invented, the output is not. It comes from a small Lustre 2.17.0 built for this page in a throwaway VM: one disk for the names, four disks for the contents of files, one client, all on the same machine. Read the *counts* as true and the *speeds* as toys.

---

## The file system that is half dead

A user writes: "Lustre is down." Dana checks. `ls` answers instantly. She opens a file: fine. She writes back "works for me", the three most expensive words in support.

Then she opens *their* file.

![Terminal recording: one storage target is unmounted, ls still answers, reading a file on another target works, cat on a file stored on the missing target hangs, and it finishes with all its bytes once the target is mounted again](images/lustre-ost-stop.gif ':size=680')

Same folder, same mount, same second. One file opens and its neighbour hangs. On NFS a dead server took everything with it. Here three quarters of the file system didn't notice.

There is no mystery once you know where a Lustre file actually lives. So let's go and find one.

---

## One folder, two kinds of servers

You have more bytes than one server can carry. So put the bytes on many servers. Now a new problem: which server has *my* bytes? Somebody must keep the list. Lustre gives the two jobs to two kinds of machines.

`lfs df` shows them. This is the whole test file system:

```text
# lfs df -h /lustre   (trimmed)
UUID                 Size    Used  Avail   Mounted on
cup-MDT0000_UUID     1.6G    1.7M   1.4G   /lustre[MDT:0]
cup-OST0000_UUID     1.7G    1.4M   1.6G   /lustre[OST:0]
cup-OST0001_UUID     1.7G    1.4M   1.6G   /lustre[OST:1]
cup-OST0002_UUID     1.7G    1.4M   1.6G   /lustre[OST:2]
cup-OST0003_UUID     1.7G    1.4M   1.6G   /lustre[OST:3]
```

Every line is a disk. Lustre calls a disk a **target**, which is the T at the end of both names:

- One **MDT** (metadata target): the disk with the names, the permissions, and the map that says where each file is.
- Four **OSTs** (object storage targets): the disks with the bytes. When you read OST, think "a disk with pieces of files on it".

The servers in front of them end in S: the **MDS** serves the MDT, and an **OSS** serves OSTs. That is all the vocabulary this page needs.

![A GPU node asks the metadata server once for a file's layout, then reads from four storage targets directly](images/lustre-sc-open.svg ':class=scrolly')

1. One mount point, `/lustre`, with two kinds of server behind it.
2. To open a file, the client asks the MDS: may I, and where is it?
3. The reply is a layout: the chunk size and the list of OSTs.
4. The client reads from the OSTs directly. The MDS is out of the way.

`ls` needs names, and names live on the MDT. `cat` needs bytes, and the bytes of that one file live on an OST that is gone. Half the story is solved, and we've only read `df`.

The other half: which OST? You can ask.

---

## Ask a file where it lives

I told a folder to spread its files over four OSTs in 4 MiB chunks, then wrote 64 MiB into it:

```bash
# new files in "wide" use 4 OSTs, 4 MiB per chunk
lfs setstripe -c 4 -S 4M wide
# write 64 MiB of random data into it
dd if=/dev/urandom of=wide/model.bin bs=1M count=64
# ask where the pieces went
lfs getstripe wide/model.bin
```

```text
lmm_stripe_count:  4
lmm_stripe_size:   4194304        # 4 MiB, also the default in 2.17
lmm_stripe_offset: 1              # the first chunk is on OST 1
      obdidx                      # the OSTs, in order
           1
           2
           3
           0
```

![A 64 MiB file cut into sixteen 4 MiB chunks, dealt in turn to OST1, OST2, OST3 and OST0, four chunks on each](images/lustre-sc-stripe.svg ':class=scrolly')

1. 64 MiB at 4 MiB per chunk is 16 chunks.
2. The layout starts at OST1, so chunk 0 lands there.
3. Chunks 1, 2 and 3 go to the next OSTs in the list.
4. Then round again. Every OST ends up with four chunks.

I read the file back and counted: exactly 4 read requests went to each OST. The picture is not a metaphor.

Notice the default, too. If you never touch `setstripe`, the stripe *count* is 1: a whole file on one OST. That is the right default for small files, and it quietly puts a ceiling on your 2 TB one.

So, stripe everything over everything? Let's try the opposite end first: files so small that there is nothing to split.

---

## 40,000 messages for 200 MB

☕ A guess before you scroll. 10,000 files of 20 KB, against the same files in one `shard.tar`. How many messages does the client send to read each?

| Read from Lustre | To the metadata server | To the storage servers |
|---|---|---|
| 10,000 small files | about 20,000 | 20,000 |
| one `shard.tar` | 5 | 55 |

About 40,000 against 60. Each little file costs an open and a close at the MDS, then a size check and a read at an OST.

Here Lustre does *worse* than plain NFS, which needed 30,000 [for the same files](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md#same-bytes-sixty-times-the-wait). All that splitting of jobs means a small file now has two servers to visit instead of one. Lustre was built for files where that visit is a rounding error.

And the metadata side is the scarce one. You add OSTs when you want more bandwidth, while every open in the cluster still knocks on the MDS.

<details class="callout note hint">
<summary>Quick hint: What was that "size check"?</summary>

The bytes are on the OSTs, so the OSTs are the ones that know how long a file really is while people are writing to it. Lustre asks them with a quick lock request called a **glimpse**. It is why `ls -l`, which wants sizes, can be slow or hang in a folder where plain `ls` is instant.

</details>

### Two tricks for files you can't pack

**Data-on-MDT** stores the first piece of every file next to its metadata. The open already goes to the MDS, so the bytes can come back from the same place:

```bash
# the first 64 KiB live on the MDT, anything longer goes to an OST
lfs setstripe -E 64K -L mdt -E -1 -c 1 -S 4M dom
```

The same 10,000 files, read again: still about 20,000 messages to the MDS, and **not one read** sent to the OSTs. Half the traffic disappeared. The price is that small files now eat MDT space, which is usually the smallest disk you own.

**Progressive layouts** (PFL) are for folders where you don't know what's coming. The file starts narrow and widens as it grows:

```bash
# up to 4 MiB: 1 OST. up to 64 MiB: 2 OSTs. beyond that: 4 OSTs
lfs setstripe -E 4M -c 1 -E 64M -c 2 -E -1 -c 4 pfl
```

I wrote a 1 MiB file and a 100 MiB file there. The small one took one object on one OST and stopped. The big one had filled in all three parts, on 1, then 2, then 4 OSTs. One rule for the folder, and nobody had to guess.

If you set one thing on a new project folder, set this one. It also softens the next trap.

---

## "No space left", with 4.5 GB free

A second user, same afternoon: "Lustre says it's full. It's at 32%." Both halves of that sentence are true:

```text
# writing one big file into a folder with stripe count 1
dd: error writing 'full/big.bin': No space left on device

# lfs df -h, straight after (trimmed)
OST0000    68.1M used    1.6G free     5%
OST0001     1.6G used    892K free   100%   # <- the file is here
OST0002    68.1M used    1.6G free     5%
OST0003   278.1M used    1.4G free    17%
summary     2.0G used    4.5G free    32%
```

![Four storage targets: OST1 is 100 percent full because the whole of big.bin is on it, the others are at 5, 5 and 17 percent](images/lustre-one-full.svg ':size=560')

One file on one stripe can only be as big as one OST. When that OST fills, the write fails, and three empty neighbours can't help.

Plain `df` shows only the last line, which is how this hides for days. On Lustre, always use `lfs df`.

Everything so far was design. Back to the thing that broke.

---

## The OST that went away

Now Dana knows how to look. She asks the hanging file where it lives:

```bash
# which OST holds this file? (-i prints only its number)
lfs getstripe -i /lustre/f/on-ost2
# and which OSTs can this client reach right now?
lfs check osts
```

The first answer is 2. The second one, in my run, listed every target as `active` except one:

```text
check 'cup-OST0002-osc-...': Resource temporarily unavailable (11)
```

Here is the full list of what worked while OST 2 was missing, and what didn't. Each line was run:

| Command | Result |
|---|---|
| `ls /lustre/f` | instant |
| reading a file on another OST | fine |
| creating a *new* file | fine, it landed on OST 0 |
| `cat` of the file on OST 2 | hangs |
| `ls -l` of the folder | hangs, because it wants that file's size |
| `lfs df` | prints up to OST 1, then hangs |

That `ls -l` is the cruel one. One missing target makes the whole folder look dead to anyone whose `ls` is an alias for `ls -l`. The user who said "Lustre is down" was not being dramatic.

### It hangs more quietly than NFS

Two details I didn't expect, and both can cost you an hour.

**The load average stays calm.** The stuck `cat` was in state `I`, not `D`, and Linux doesn't count that one as load. After more than three minutes with one process stuck, the VM's load was 0.03. If your alert for a dead mount is "load goes up", it was written for NFS.

**Killing it didn't work.** `timeout 6 cat` was still there more than three minutes later. In that same run a `kill -9` had not removed it 3 seconds on. A later run waited longer: Ctrl-C's signal, a plain `kill` and `kill -9` each left the program there for 90 seconds, until the OST came back. So a health check that tries to read a file on Lustre "with a timeout" can get stuck as well, and then you have two problems. Run such checks in the background and let the parent give up on them.

### And then it just continues

I mounted the OST again and touched nothing else:

```text
# the server's log, then the client's cat
cup-OST0002: Will be in recovery for at least 5:00, or until 2 clients reconnect
cup-OST0002: Recovery over after 0:01, of 2 clients 2 recovered and 0 were evicted.
2000000                       # cat | wc -c, complete, 13 seconds after it started
```

The server came back and waited for the clients it remembered. They reconnected, asked again for whatever was unanswered, and the program never saw an error. A job caught in this just has a hole in its timeline.

The word to look for is **evicted**. In an earlier run I forced the unmount, the server forgot its clients, and the same `cat` came back with `Input/output error`. "Recovered" means jobs continue. "Evicted" means they got errors, so go and look at them.

<details class="callout tip hint ari">
<summary>Ari's rule: when one file hangs, ask where it lives before you say what is down</summary>

`lfs getstripe -i` turns "Lustre is down" into "OST 2 is down", and that is a sentence somebody can act on. It also tells you who is *not* affected, which is most people.

</details>

<details class="callout note hint">
<summary>For the curious: what was special about my test</summary>

The `lfs check`, `lfs df` and kill results come from a run where I forced the unmount; the rest of the table and the recovery come from a clean one.

Client and servers shared one machine, and Lustre skips recovery for such local clients by default. I mounted the target with `localrecov` to get the behaviour a normal remote client has.

Nothing crossed a real network, so I give message counts here and no speeds. A production system also has a second server ready to take over a target, which I didn't build.

</details>

Dana's reply to the user, second attempt: "OST 2 is out, your file is on it, your job will continue by itself when it's back." Shorter than "works for me", if you count the whole ticket.

---

## Which version you will meet

| Version | Where it stands (December 2026) |
|---|---|
| 2.15.x | the long-term support line, still the most common on big systems; 2.15.8 is from December 2025 |
| 2.17.0 | feature release, December 2025; the one used on this page |
| 2.18 | in development; planned to add erasure coding for files (spare pieces, so a lost one can be rebuilt) and a read cache on the client's own SSDs |

The commands on this page all predate 2.15, so they apply to every row. The next long-term line was still being chosen between 2.17 and 2.18 in the last public notes I found.

---

## Never again...

- **Use `lfs df`, not `df`.** One full or missing target hides inside the total.
- **Set a progressive layout on project folders**, so nobody has to think about stripes.
- **Pack small files.** If you can't, look at Data-on-MDT, and watch the MDT fill.
- **Alert on `lfs check`, not on load.** A Lustre hang doesn't raise it.
- **Never let a health check read Lustre in the foreground.** `timeout` may not save you.
- **After an outage, search the logs for "evicted".** Those are the jobs to check.

**Next:** [part 5](/fields/system-administration/ai-storage-and-fabric/ddn-and-the-storage-families.md). You now know what is inside a box that costs more than your house. Who sells it, and what are the others selling?

---

## 📜 The Scroll (keep this)

```text
MDT = names, permissions, layouts        OST = bytes
lfs df -h                 every target on its own line
lfs getstripe FILE        where a file lives      -i  only the first OST
lfs setstripe -c 4 -S 4M DIR       4 OSTs, 4 MiB chunks, for new files
lfs setstripe -E 4M -c 1 -E 64M -c 2 -E -1 -c 4 DIR      grows with the file
lfs setstripe -E 64K -L mdt -E -1 -c 1 DIR     small files on the MDT
lfs check osts            which targets answer
ls works + cat hangs      = one OST is missing
ENOSPC with space free    = one OST is full
"recovered" = jobs go on       "evicted" = jobs got I/O errors
```

### References

- [Lustre wiki: architecture for admins](https://wiki.lustre.org/Lustre_Architecture_for_Admins) and [striping best practices](https://wiki.lustre.org/Lustre_Striping_Best_Practices)
- [Lustre wiki: progressive file layouts](https://wiki.lustre.org/Progressive_File_Layouts) and [Data on MDT](https://wiki.lustre.org/Data_on_MDT)
- [Lustre 2.17.0 packages](https://downloads.whamcloud.com/public/lustre/lustre-2.17.0/) used for the test
- [Lustre.org: releases](https://www.lustre.org/), [community release update, April 2026](https://www.opensfs.org/wp-content/uploads/01-Community-Release-Update-LUG-2026-FINAL.pdf) and [Lustre 2.18 and beyond, September 2026](https://www.eofs.eu/wp-content/uploads/2026/10/02-Andreas-Dilger.pdf)
