
<div class="ctx-data" hidden data-section="the-puzzle-the-columns-do-not-add-up" data-text="host ps331 · used 9.7Gi · free 789Mi · buff/cache 5.9Gi · total 14Gi"></div>
<div class="ctx-data" hidden data-section="verdict-on-ps331" data-text="free 789Mi · available 5.2Gi · shared 1.3Gi · swap used 1.2Gi · used 9.7Gi"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-memory-pressure/">Linux Memory Pressure</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available">📍 Find in the palace</a></nav>

# The Server That Looked Full: Free vs Available Memory, Cache, and What Is Really Used

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 16 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="keep-note"><div><span class="keep-label">Hold onto</span> a falling available together with swap that is moving is the warning; one snapshot of free says nothing</div><div><span class="keep-label">Fine to forget</span> the 14.9Gi versus 14Gi detail and the 0.2Gi margin; both sit in For the curious</div></div>


> **Facts in this page come from the `free` man pages, `proc_meminfo(5)` and the kernel commit that added `MemAvailable`.** The scenario is invented. The numbers are a real `free -h` snapshot, and a few derived figures depend on one assumption that is flagged where it appears. Verify with the commands in each section, on your own machine.

* * *

## The server that looked full

![Comic panel. Caption: Thursday 17:13. A monitor on a desk shows watch free -h, with free at 789Mi in red and available at 5.2Gi in blue. An engineer with spiky hair stares at it.](images/snapshot-terminal.svg ':class=story-sketch')

An engineer, invented for this story, has a terminal open on a host called `ps331`, running `free -h` every two seconds. At 17:13 on a Thursday it shows this:

```
Every 2.0s: free -h                                  ps331: Thu Nov  5 17:13:47 2026

               total        used        free      shared  buff/cache   available
Mem:            14Gi       9.7Gi       789Mi       1.3Gi       5.9Gi       5.2Gi
Swap:          2.0Gi       1.2Gi       780Mi
```

![Comic panel. The engineer panics, arms up, in front of a monitor showing free 789Mi and swap 1.2Gi, and shouts: 789Mi free?! We are swapping!](images/snapshot-panic.svg ':class=story-sketch')

The engineer's first reaction is the one most of us have: **789Mi free out of 14Gi. This machine is nearly out of memory, and it is already swapping.**

<details class="callout note hint">
<summary>Quick hint: Gi or GB?</summary>

Memory is addressed in binary: n address bits reach 2ⁿ bytes, so memory sizes come in powers of two and are counted in 1024s. 1 Gi (gibibyte) is 1024 × 1024 × 1024 = 1,073,741,824 bytes; 1 GB is 1,000,000,000. `free -h` uses the 1024 kind (Ki, Mi, Gi), so 14Gi is about 15 GB. `free --si` switches to powers of 1000.

</details>

![Comic panel. Ari, with glasses and a tea mug, smirks next to a monitor that marks free 789Mi with a cross and available 5.2Gi with a tick, and says: six numbers. You read the scary one.](images/snapshot-ari.svg ':class=story-sketch')

Is it? The answer depends on which of six numbers you read, and the one that jumps out, `free`, is the least useful of them.

We'll walk the snapshot left to right, one column at a time. Each section repeats just the columns it talks about, so you never have to scroll back up. `free` just parses `/proc/meminfo`, so each column also gets the `/proc/meminfo` field it comes from.

<details class="callout note hint">
<summary>Quick hint: What is <code>/proc/meminfo</code>?</summary>

Not a file on any disk. `/proc` is a window into the kernel's own bookkeeping: when you read `/proc/meminfo`, the kernel writes out its memory counters at that moment. `free` reads them and does the arithmetic for you.

</details>

* * *

## A hotel that is never empty

First the picture, then the numbers. And the picture starts with two small facts.

<details class="callout note hint">
<summary>Quick hint: What is a page?</summary>

The kernel can't track RAM byte by byte, so it cuts it into fixed blocks called pages: 4 KiB each on most PCs and servers (`getconf PAGESIZE` prints yours). Everything in this series (cache, swap, reclaim) moves whole pages.

</details>

<details class="callout note hint">
<summary>Quick hint: What is a cache?</summary>

A copy of something, kept close because fetching the original is slow. Disk is far slower than RAM, so the kernel keeps copies of file pages in RAM: the **page cache**. The original is still on disk, so a copy that hasn't been changed can be thrown away at any moment.

</details>

Why is `free` so small? Because the kernel is doing its job. RAM that holds nothing is wasted, so Linux fills spare memory with cached copies of files it has read recently. Next time a program asks for that file, the answer comes from RAM instead of disk. You can see it with a stopwatch: a 220 MB file on a test Lustre took 0.15 s the first time and 0.03 s the second, with nothing configured in between ([the copy next to the GPU](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md#stop-3-the-copy-next-to-the-gpu)).

A hotel is a good picture:

| Hotel | Memory |
|---|---|
| Empty rooms | `free` |
| Guests who agreed to check out the moment someone arrives | Clean page cache and reclaimable slab |
| Guests who cannot leave without being moved to a warehouse (swap) | Anonymous memory, `shared`/tmpfs |
| "Rooms I could realistically give a new arrival tonight" | `available` |

<details class="callout note hint">
<summary>Quick hint: What is swap?</summary>

Some pages have no file behind them: a program's heap and stack, which the kernel calls **anonymous memory**. They can't be thrown away like cache, because there is no original to read back. Swap is disk space (a partition or a file) where the kernel can park such pages to free RAM, and fetch them back, slowly, when they're touched.

</details>

![The host ps331 drawn as a hotel of 149 rooms, one room for about 0.1 GiB of 14.9 GiB: about 82 rooms hold process and kernel memory, 13 hold tmpfs and shared memory, 2 are a margin the kernel keeps, 44 hold cache that would check out, and 8 are empty.](images/hotel-ps331-overview.svg)

*Each column of `free -h` is a different set of rooms. Only `available` answers "how much could I give a new arrival tonight". Room counts come from the derived figures below, so the small ones are approximate.*

A hotel manager who panics because few rooms are *empty* is reading the wrong board. The one that matters is how many rooms could be freed without a fight.

Keep this hotel in mind. Every column below is one set of its rooms.

* * *

## `total` and `free`: the size of the hotel, and the empty rooms

```
       total     free
Mem:    14Gi    789Mi
```

| Column | Meaning | `/proc/meminfo` field |
|---|---|---|
| `total` | Usable RAM (and swap on the Swap line) | `MemTotal`, `SwapTotal` |
| `free` | Memory not used for anything at all | `MemFree`, `SwapFree` |

`free` is the empty rooms: 789Mi, about 0.77Gi, about 8 rooms out of 149. Low, and perfectly normal. Free memory is a feature, not a symptom: the rest of the hotel is busy being useful.

One flag before the arithmetic starts: the header says 14Gi, but the figures on this page use **14.9Gi** as the real total. Why is in [For the curious](/fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available.md?id=for-the-curious) at the end.

![The ps331 hotel with only the 8 empty rooms lit: free is 789Mi, about 0.77 GiB of 14.9 GiB.](images/hotel-ps331-free.svg)

*Only the 8 empty rooms are lit. Low, and nothing to worry about.*

**So far:** `total` is the size of the hotel, `free` is the empty rooms, and low `free` is normal.

* * *

## `buff/cache` and `shared`: the guests in the wrong room

```
       shared   buff/cache
Mem:    1.3Gi       5.9Gi
```

| Column | Meaning | `/proc/meminfo` field |
|---|---|---|
| `buff/cache` | Buffers plus page cache plus reclaimable slab | `Buffers` + `Cached` + `SReclaimable` |
| `shared` | Memory used mostly by tmpfs | `Shmem` |

`buff/cache` is 5.9Gi, and it is three different things stirred together:

| Part | What it holds | Can it be dropped? |
|---|---|---|
| **Page cache** | Contents of files read or written recently | Clean pages: yes, instantly. Dirty pages (changed in RAM, not yet on disk) must be written out first (watch `Dirty` and `Writeback` in `/proc/meminfo`) |
| **Buffers** | Block-device metadata | Mostly yes |
| **Reclaimable slab** | Kernel caches such as directory entries and inodes (slab is the kernel's allocator for its own small objects) | Yes, but the man page notes not all of it will be, because some items are in use |

<details class="callout note hint">
<summary>Quick hint: What is tmpfs?</summary>

A filesystem that keeps its files in memory instead of on disk: fast, and gone at reboot. `/dev/shm` and `/run` are usually tmpfs (`df -hT` shows each mount's type). Its files are pages with no copy anywhere on disk.

</details>

And then there is the guest in the wrong room: **<span class="echo" tabindex="0" data-echo="tmpfs and shared memory are counted inside Cached, but unlike cache they cannot just be handed back">tmpfs</span> and shared memory are counted inside `Cached`**, the same pool as <span class="echo" tabindex="0" data-echo="copies of file pages the kernel keeps in RAM because disk is far slower; a clean page can leave at once">page cache</span>. The `Shmem` field is the total memory used by shared memory and tmpfs, and it appears in `buff/cache`. Here that is the 1.3Gi in `shared`.

But <span class="echo" tabindex="0" data-echo="tmpfs and shared memory are counted inside Cached, but unlike cache they cannot just be handed back">tmpfs</span> pages are not a cache of anything on disk. If you delete them, the data is gone, and the kernel can only move them to swap. So they are not reclaimable the way ordinary cache is.

![The ps331 hotel with the buff/cache rooms lit: 44 rooms of cache that would check out, 13 rooms of tmpfs and shared memory, and 2 rooms of kernel margin, 5.9 GiB in all.](images/hotel-ps331-buff-cache.svg)

*Blue would check out; purple and grey would not. All three are counted in `buff/cache`.*

**So far:** `buff/cache` is 5.9Gi of mostly droppable cache, but 1.3Gi of it is <span class="echo" tabindex="0" data-echo="tmpfs and shared memory are counted inside Cached, but unlike cache they cannot just be handed back">tmpfs</span> and shared memory that cannot just check out.

* * *

## `available`: the rooms you could give away tonight

```
       buff/cache   available
Mem:        5.9Gi       5.2Gi
```

| Column | Meaning | `/proc/meminfo` field |
|---|---|---|
| `available` | An estimate of how much memory can be allocated to start new applications **without swapping** | `MemAvailable` |

This is the board the hotel manager should read. The kernel's own author of the `MemAvailable` field made the same point: programs that used `MemFree` as the measure of free memory, or simply added `MemFree` and cache, kept getting it wrong.

So he added an estimate calculated from `MemFree`, the reclaimable slab, the size of the file LRU lists (the kernel's lists of file pages, ordered by how recently they were used) and the low watermarks in each zone (free-memory lines the kernel defends; part 1 explains them).

Shared memory is not on those file LRU lists, which is exactly why `available` does not count it. A forum experiment makes it concrete: creating several 1GB files in a <span class="echo" tabindex="0" data-echo="tmpfs and shared memory are counted inside Cached, but unlike cache they cannot just be handed back">tmpfs</span> reduced `MemAvailable` by 1GB each time.

Now compare the two marked columns. Of the 5.9Gi in `buff/cache`, roughly 1.5Gi is not counted as available:

- **1.3Gi** is the `shared` column: tmpfs and shared memory.
- **~0.2Gi** is a kernel safety margin. The estimate leaves the low watermarks untouched and keeps at least some <span class="echo" tabindex="0" data-echo="copies of file pages the kernel keeps in RAM because disk is far slower; a clean page can leave at once">page cache</span> in place, because the system needs some page cache to function well. (How that figure is worked out: [For the curious](/fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available.md?id=for-the-curious).)

![The ps331 hotel with the available rooms lit: the 8 empty rooms plus the 44 rooms of cache that would check out, 5.2 GiB. The tmpfs, shared memory and margin rooms are not lit.](images/hotel-ps331-available.svg)

*The empty rooms plus the blue guests who would leave. Purple and grey stay dark: they cannot be handed over.*

**So far:** `available` (5.2Gi) is the empty rooms plus the cache that can really leave. The 1.5Gi of "cache" that cannot leave is left out.

* * *

## `used`: same word, two meanings

```
        used
Mem:   9.7Gi
```

`used` changed its definition at some point, and `free` never announced it.

| Your `free` | `used` means | Do used + free + buff/cache add up to total? |
|---|---|---|
| Older (man pages from 2016 and 2018) | total − free − buffers − cache | Yes, exactly |
| Newer (man page dated 2023-05) | total − **available** | No, they can go past it |

Does your `used` refuse to match the sum in your head? Check this first: `free -V` shows which procps-ng (the package that ships `free`, `ps` and `vmstat`) you have. The newer man page calls the column **used or unavailable memory, calculated as total − <span class="echo" tabindex="0" data-echo="an estimate of how much memory can start new applications without swapping">available</span>**, and it's derived, not read from one `/proc/meminfo` field.

![The ps331 hotel with the used rooms lit: about 82 rooms of process and kernel memory plus the 15 rooms of tmpfs, shared memory and margin, about 9.7 GiB. The cache that would leave and the empty rooms are dim.](images/hotel-ps331-used.svg)

*Everything that is not <span class="echo" tabindex="0" data-echo="an estimate of how much memory can start new applications without swapping">available</span>: the orange rooms plus the purple and grey ones.*

**So far:** on a newer `free`, `used` is simply everything that is not `available`: 14.9 − 5.2 = 9.7Gi.

* * *

## The puzzle: the columns do not add up

```
         used     free   buff/cache
Mem:    9.7Gi    789Mi        5.9Gi
```

Add the three marked columns, the ones that look like a partition of memory:

```
used + free + buff/cache
  = 9.7 + 0.77 + 5.9
  = 16.4 Gi
total = 14 Gi

(789Mi is about 0.77Gi)
```

More than the whole hotel. That is not a bug, and you already know why. With the older definition the sum equals `total` by construction.

With the newer one, `used` is everything not `available`, and `available` leaves out the guests in the wrong room. So those rooms are counted in `used` **and** in `buff/cache`. The overlap is exactly `free + buff/cache − available`:

```
0.77 + 5.9 − 5.2 = 1.47 Gi
of memory counted twice
```

That is the ~1.5Gi from the last section: the 1.3Gi of shared memory plus the ~0.2Gi margin. Here is the whole machine on one picture (numbers in Gi, derived from the snapshot, so treat the small ones as approximate):

![All of ps331's RAM, about 14.9 GiB, as one bar. From left: 8.2 GiB that is not cache at all (processes and kernel), about 1.5 GiB of cache that cannot be handed back (1.3 GiB tmpfs and shared memory plus a small kernel margin), 4.4 GiB of cache that can be handed back, and 0.77 GiB free. Above the bar, used (9.7 GiB) covers the first two parts and available (5.2 GiB) covers the last two. Below it, buff/cache (5.9 GiB) covers the middle two parts. The 1.5 GiB part sits under both used and buff/cache, so it is counted twice, which is why used plus free plus buff/cache comes to 16.4, more than the 14.9 total.](images/ram-bar-ps331.svg)

*Two brackets on top, one below. The purple-and-grey slice sits under both `used` and `buff/cache`: that is the double count.*

So there are two different questions with two different answers: how much is **not cache** (8.2Gi), and how much is **not <span class="echo" tabindex="0" data-echo="an estimate of how much memory can start new applications without swapping">available</span>** (9.7Gi). The difference between them is the part of "cache" that cannot actually be given back.

* * *

## What is really used

"Used" is the hardest column to name, so break it into what is really in it. In the snapshot (using the 14.9Gi assumption):

```
total − free − buff/cache
  = 14.9 − 0.77 − 5.9
  ≈ 8.2 Gi    memory that is not
              cache at all
+ ≈ 1.5 Gi    cache that cannot be
              given back (shared/
              tmpfs ≈ 1.3 + kernel
              margin)
= ≈ 9.7 Gi    used (as free -h
              reports it now)
```

The 8.2Gi is where the actual consumers live:

| Consumer | `/proc/meminfo` field |
|---|---|
| Process heaps and stacks | `AnonPages` |
| Shared memory and tmpfs | `Shmem` |
| Kernel memory that cannot be reclaimed | `SUnreclaim`, `PageTables`, `KernelStack` |
| File pages processes have mapped | `Mapped` |

You can read them all at once:

```bash
# Print the chosen /proc/meminfo lines in GiB (field 2 is in kB; dividing by
# 1048576 gives GiB).
awk '/^(MemTotal|MemFree|MemAvailable|Buffers|Cached|SReclaimable|SUnreclaim|AnonPages|Shmem|Mapped|PageTables|KernelStack|Dirty|Writeback|SwapTotal|SwapFree|SwapCached):/ \
     { printf "%-14s %8.2f GiB\n", $1, $2/1048576 }' /proc/meminfo
```

If `AnonPages` plus `Shmem` explains most of "used", you have a process problem, and `ps` can name the culprit. If `SUnreclaim` is large, you have a kernel-side problem, and `slabtop` is the next stop.

* * *

## The swap line: a stock, not a flow

```
        total     used     free
Swap:   2.0Gi    1.2Gi    780Mi
```

1.2Gi of the 2.0Gi swap is in use. Does that mean the machine is thrashing?

Not by itself. Swap **used** is a stock, not a flow. The kernel may have pushed pages that no one has touched in a long time out to swap to make room for something more useful, such as cache. Those pages can sit there for days at no cost.

What hurts is swap **traffic**, pages moving in and out right now. Measure the flow:

```bash
vmstat 1 5          # columns si (swapped in) and so (swapped out): sustained non-zero = trouble
cat /proc/pressure/memory    # PSI: 'some' and 'full' stall percentages (needs a kernel with PSI enabled)
```

![Swap used is a stock, not a flow. First, 1.2GiB of the 2.0GiB swap warehouse holds pages nobody has touched, they sit still and vmstat shows si and so at zero. Then pages move between RAM and swap right now, vmstat si and so stay above zero: that flow is what to alert on.](images/swap-stock-flow.svg)

*Parked pages cost nothing. Pages shuttling in and out, right now and for a while, are the warning.*

A swap number that **grows over time** while `available` shrinks is the real warning sign. One snapshot cannot tell you which of those you are looking at, and that is worth remembering for the verdict below.

**So far:** swap used is parked pages. Swap moving (`si`/`so` above zero) is the problem.

* * *

## Try it before you scroll

☕ Here is the whole snapshot one last time:

```
               total        used        free      shared  buff/cache   available
Mem:            14Gi       9.7Gi       789Mi       1.3Gi       5.9Gi       5.2Gi
Swap:          2.0Gi       1.2Gi       780Mi
```

For each of `free`, `available`, `shared`, swap used and `used`: ignore it, worry about it, or look again?

Got your answers? Scroll on.

* * *

## Verdict on ps331

From one snapshot, with the caveats above:

| Number | Reading |
|---|---|
| `free` 789Mi | Meaningless on its own. The kernel is using spare RAM for cache, as designed |
| `available` 5.2Gi | About 35% of total memory can be handed to new work without swapping. That is decent headroom |
| `shared` 1.3Gi | Worth a look. Check `df -h /dev/shm /tmp /run`. This memory is not reclaimable |
| `swap used` 1.2Gi | Unknown without a second look. Run `vmstat 1` and see whether `si`/`so` are zero |
| `used` 9.7Gi | Mostly real: about 8.2Gi of non-cache memory plus ~1.5Gi of stuck cache. The `awk` command above says who |

The engineer's panic was premature. The question to ask is not "why is free so low", but **"is `available` falling over time, and is swap traffic non-zero?"** A `watch -n2 free -h` window is good for exactly that, if you read the `available` and `Swap used` columns instead of `free`.

* * *

## The detective kit

```bash
free -m                                  # exact numbers, no rounding surprises
free -V                                  # which definition of 'used' you have
grep -E 'MemAvailable|Shmem|SwapCached' /proc/meminfo
df -h /dev/shm /run /tmp                 # tmpfs mounts: who is filling Shmem?
ps -eo pid,user,rss,comm --sort=-rss | head     # biggest resident processes
slabtop -o | head -15                    # kernel slab consumers (usually needs root)
vmstat 1 5                               # swap traffic and memory flow
cat /proc/pressure/memory                # are tasks actually stalling for memory?
dmesg -T | grep -i 'out of memory\|oom'  # has the OOM killer already acted?
```

Two traps:

- **`RSS` (resident set size: the RAM a process holds right now) double counts shared pages.** Summing `ps` RSS across processes overstates usage when processes share libraries or memory. Tools that report proportional set size (PSS), such as `smem`, split shared pages fairly.
- **Dropping caches is a demonstration, not a fix.** Writing to `/proc/sys/vm/drop_caches` empties the cache and makes `free` look healthy. It also makes every file read slow again until the cache warms up. Use it to prove a point on a test box, not to "solve" memory on a production one.

* * *

## Which number to alert on

| Signal | Alert on it? |
|---|---|
| `free` low | No. Healthy systems run with little free memory |
| `buff/cache` large | No. It is mostly the kernel being useful |
| `available` low **and falling** | Yes |
| Swap in/out rate sustained above zero (`vmstat` `si`/`so`) | Yes |
| Memory pressure (PSI `some`/`full`) rising | Yes. It measures stalls, not usage |
| OOM-kill messages in the kernel log | Yes, and by then you are late |

<details class="callout tip hint ari">
<summary>Ari's rule: alert on available falling and swap moving, never on free</summary>

Free memory is low on every healthy machine, because the kernel fills spare RAM with cache. What hurts is memory it cannot hand back: `available` falling over time, and pages moving in and out of swap (`vmstat` `si`/`so` above zero).

</details>

A footnote for cluster people: on a Slurm node, jobs live inside cgroups, and in cgroup v2 a job's `memory.current` includes its <span class="echo" tabindex="0" data-echo="copies of file pages the kernel keeps in RAM because disk is far slower; a clean page can leave at once">page cache</span>. That is reclaimable under the job's limit, so a high number is not automatically a job about to be killed.

The [cgroups page](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md) explains what actually gets enforced, and `memory.stat` splits a cgroup's usage into anonymous, file and shared parts the same way this page splits the host's.

* * *

## Cheat sheet

```
free       empty RAM. Low is normal; do not alert on it
buff/cache page cache + buffers + reclaimable slab, PLUS shared/tmpfs that cannot be dropped
available  free + the cache the kernel can really give back (estimate; shmem excluded)
used       newer free: total - available  ->  overlaps buff/cache, so columns can sum > total
shared     tmpfs + shared memory (Shmem): counted in cache, NOT reclaimable
swap used  a stock, not a flow. Look at vmstat si/so and PSI for the flow
really used = AnonPages + Shmem + SUnreclaim + PageTables + KernelStack (+ mapped files in use)
```

Free memory is the number that scares you. <span class="echo" tabindex="0" data-echo="an estimate of how much memory can start new applications without swapping">Available</span> memory is the number that tells you the truth. And neither one tells you who is using the room.

* * *

**Takeaway:** Read `available`, not `free`, and watch whether it falls and whether swap is moving.

Next: [How Linux reclaims memory](/fields/system-administration/linux-memory-pressure/how-linux-reclaims-memory.md), part 1: why the kernel keeps free memory near zero, and when a program really stalls.

* * *

## For the curious

Two side notes on the numbers, kept out of the main path:

- **Why 14.9Gi, not 14Gi.** `used + available = 9.7 + 5.2 = 14.9`, so the real total is close to 14.9Gi, while the header says 14Gi. I believe `free -h` truncates rather than rounds, which would explain it, and the figures on this page use 14.9. Check on your own machine with `free -m`, which has no rounding games.
- **Where the ~0.2Gi margin comes from.** About 1.5Gi of `buff/cache` is not counted as available, and `shared` explains 1.3Gi of it. The remaining ~0.2Gi is, as I read the kernel code, the safety margin around the low watermarks. That ~0.2 figure is my arithmetic, not a measured value.

* * *

## References

- [free(1) man page, 2023 procps-ng (`used` = total − available)](https://mankier.com/1/free)
- [free(1) man page, 2016 procps-ng (`used` = total − free − buffers − cache; column definitions)](https://www.unix.com/man_page/v7/1/free)
- [free(1) man page, 2018 copy (`available` description)](https://man.he.net/man1/free)
- [Linux kernel commit 34e431b0: add MemAvailable to /proc/meminfo](https://coral.googlesource.com/linux-mtk/+/34e431b0ae398fc54ea69ff85ec700722c9da773%5E%21)
- [Rik van Riel's RFC patch: provide estimated available memory](https://lkml.iu.edu/hypermail/linux/kernel/1311.0/03096.html)
- [Unix StackExchange: is cached memory de facto free (tmpfs and MemAvailable experiment)](https://backiee.wasmer.app/https_unix_stackexchange_com/questions/499649/is-cached-memory-de-facto-free)
- [Unix StackExchange: MemAvailable higher than expected (the estimate in practice)](https://wiki.neonvagabond.xyz/content/unix.stackexchange.com_en_all_2024-05/questions/500400/memavailable-higher-than-expected)
- [proc(5) man page: `/proc` as an interface to kernel data structures](https://man7.org/linux/man-pages/man5/proc.5.html)
- [Linux kernel docs: tmpfs, a filesystem that keeps all its files in virtual memory](https://docs.kernel.org/filesystems/tmpfs.html)
- [Detailed explanation of /proc/meminfo fields (Shmem and Cached)](https://git.ipr.univ-rennes.fr/cellinfo/linuxram/src/branch/main/linuxram.md)

<!-- related-block -->
<div class="see-also">

**See also**

- [Empty Memory Fill with Zeros ?!](/programming/operating-system/memory-empty-zero-filling.md) — Why an operating system fills new free memory with values, and why that value is zero.
- [How Linux Reclaims Memory: Cache, Swap and the Two Kinds of Stall](/fields/system-administration/linux-memory-pressure/how-linux-reclaims-memory.md) — Why free memory near zero is normal, which pages the kernel can drop for free and which need swap, how kswapd and direct reclaim differ, and why the second one is where programs stall.
- [Pressure Stall Information: Measuring Time Lost, Not Bytes Left](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md) — How to read /proc/pressure/memory, why the share of time tasks spend stalled is a better alarm than free bytes, and how to get woken by the kernel the moment a threshold is crossed.
- [Slurm cgroups in Practice: What Gets Constrained, and Where the Numbers Lie](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md) — Which cgroup.conf switches actually fence a Slurm job, why every one of them defaults to off, how v1 and v2 differ, and why sacct's memory numbers are samples and not measurements.
- [The Pod Killed With Memory to Spare](/fields/devops/kubernetes/oomkilled-with-memory-to-spare.md) — Why a training pod is OOMKilled on a node with memory free: three killers, per-container limits, working set, /dev/shm, QoS and a spike no dashboard caught.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Pod Killed With Memory to Spare](/fields/devops/kubernetes/oomkilled-with-memory-to-spare.md) — Why a training pod is OOMKilled on a node with memory free: three killers, per-container limits, working set, /dev/shm, QoS and a spike no dashboard caught.
- [The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early](/fields/system-administration/cluster-reliability-journey.md) — A field told as a role, from one sick node eating a queue through health checks, memory pressure and failing GPUs to safe automatic action, and where it branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
