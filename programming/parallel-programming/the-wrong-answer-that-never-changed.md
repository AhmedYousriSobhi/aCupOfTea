
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/parallel-programming/">Parallel Programming</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/parallel-programming/the-wrong-answer-that-never-changed">📍 Find in the palace</a></nav>

# The Wrong Answer That Never Changed: Sharing One Counter Between Threads

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 8 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/openmp">openmp</a></div>
<!-- related-block -->
<div class="lab-line">Interactive lab: <a href="#/programming/parallel-programming/the-wrong-answer-that-never-changed?id=try-it-can-you-make-it-right-then-fast">can you make it right, then fast?</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [The Benchmark That Beat Its Own Peak: ILP, SIMD and Threads, Measured](/programming/parallel-programming/three-kinds-of-parallelism.md)

</div>


```text
$ ./tally
1000000
$ ./tally
1000000
$ ./tally
1000000
```

Farah has eight threads, one very fast loop and a number she trusts, because she did what careful people do: she ran it again. And again. A bug would have wobbled, wouldn't it?

The right answer is 8,000,000. (The program also prints times. We get to those.)

> Farah is invented. The programs, the numbers and the machine code are real, from the same laptop as [Part 2](/programming/parallel-programming/three-kinds-of-parallelism.md): 8 cores, GCC 15.2, Linux 7.0.

## The loop

It walks over 24 million numbers and counts the ones that divide by 3. One line makes it parallel:

```c
long count = 0;
// split the numbers between the threads
#pragma omp parallel for
for (long i = 0; i < 24000000; i++)
  if (i % 3 == 0)
    count++;          // everybody adds to the same count
```

On one thread it takes 13 ms and prints 8,000,000. On eight it takes 1.8 ms, which is 7.3 times faster, and prints 1,000,000. The program did not crash, did not warn, and got faster. It has every sign of success except the answer.

Eight threads, one eighth of the count. That is too neat to be an accident.

## What the compiler did with count++

![Two builds of count++ on several threads. With -O2 each thread reads the shared count once, adds a million in its own register and writes once, so the last write leaves 1,000,000. With -O0 every hit reads and writes the shared count, and the answer is different every time.](images/tk-lost-count.svg)

You have probably heard how this bug works: two threads read the same value, both add one, both write it back, and one of the two additions is lost. That happens by chance, so the answer should change from run to run.

Farah's answer doesn't, because that isn't the program that ran. Here is the loop after `gcc -O2`, trimmed: the arithmetic of `i % 3` and the loop counter are left out.

```text
mov    (%rbx),%rsi        # read the shared count ONCE, into a register
                          # --- the loop starts here ---
lea    0x1(%rsi),%r8      # my count + 1
cmovae %r8,%rsi           # keep it if i divides by 3
jne    1540               # next number
                          # --- the loop ends here ---
mov    %rsi,(%rbx)        # write the shared count ONCE
```

<details class="callout note hint">
<summary>Quick hint: what is a register, again?</summary>

A small slot inside the core. Nobody else can see it, and it is much faster than going to memory. Compilers move values into registers whenever they are allowed to.

</details>

Memory is slow, so the compiler keeps the count in a register and touches the shared one twice: once at the start, once at the end. That is a good idea, and it is legal, because C lets the compiler assume that no other thread is writing `count` at the same time. We broke that promise, not the compiler.

So every thread reads 0, counts its own million in private, and writes "1,000,000" over whatever is there. The last one to finish wins. **The answer never changed because it was never a sum. It was one thread's share.**

The primes say the same. Ask the broken program for the primes below 2,000,000 and eight threads answer 17,325 every time. That is exactly how many primes there are in the last eighth of the numbers.

Now compile the same source with `-O0`, which tells GCC to translate line by line and keep nothing in registers:

```text
# same source, optimiser off; four runs, only the count shown
$ gcc -O0 -fopenmp tally.c -o tally
$ ./tally 4
1493109
1523029
1540692
1555595
```

There is the bug everybody describes. It is the same bug in the same source, and only one of the two builds has the decency to look broken.

<details class="callout tip hint ari">
<summary>Ari's rule: a second run is not a second opinion</summary>

Repeating a parallel program tells you whether it is steady, not whether it is right. Compare it with one thread, on an input small enough to wait for.

</details>

So the count needs protecting. How much does that cost?

## The lock that made eight threads slower than one

The obvious repair is to let one thread at a time touch the count:

```c
if (i % 3 == 0) {
  // one thread at a time, everybody else waits here
  #pragma omp critical
  count++;
}
```

It prints 8,000,000. It also takes 784 ms on eight threads, where the plain loop on **one** thread took 13 ms. Farah has made it right and 59 times slower than not bothering.

Nothing is broken. The line runs eight million times, and each time the threads queue for it. `atomic`, which asks the [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") itself to do the add in one piece, is lighter: 224 ms. Still slower than one thread working alone.

Then she changes one line, the question. Instead of "does it divide by 3" she asks "is it a prime", which takes far longer to answer, and keeps the very same lock:

| Eight threads, `-O2` | Divides by 3 | Is a prime |
|---|---|---|
| one thread, for comparison | 13 ms | 418 ms |
| `critical` | 784 ms | 74 ms |
| `atomic` | 224 ms | 74 ms |
| `reduction` | 2.0 ms | 76 ms |

On the right-hand side the lock costs next to nothing. The threads are busy hunting for divisors and hardly ever meet at the counter. So "locks are slow" is not quite the rule. **A lock costs you every time you reach for it, so count how often you do.**

`reduction(+:count)` is the one that holds up on both sides, and it is not magic: each thread gets a count of its own, and OpenMP adds them up at the end. That is almost what the broken program did. The only thing it was missing was the adding up.

## Neighbours

Farah likes to see how things work, so she builds the reduction herself. One counter per thread, in an array:

```c
long mine[64];                    // one counter for each thread
if (i % 3 == 0)
  mine[me]++;                     // my own, nobody else writes it
```

No two threads touch the same number, so there is nothing to wait for. With the optimiser off, eight threads need 57 ms. One thread alone needs 50 ms. Then she moves the counters 64 bytes apart and changes nothing else: 7.1 ms.

The core does not fetch a number from memory. It fetches the 64 bytes around it, a **cache line**, and before a core may write to a line, every other core has to give up its copy. Eight counters of 8 bytes fit in one line. So eight threads, each minding its own business, spend their time passing one line around.

It is called **false sharing**: the program shares nothing, and the hardware disagrees. With `-O2` the gap shrinks, 3.5 ms against 1.6 ms, but it does not close: this time GCC leaves the counter in memory and writes it on every hit.

## The last thread carries the big numbers

One thing still bothers her about the primes. Eight cores, and 5.5 times faster. Where is the rest?

`static`, the default here, cuts the numbers into eight equal pieces. Equal in length, not in work: a prime near 2,000,000 takes far longer to check than one near 2,000. This is how long each thread spent in the loop:

| Thread 0 | Thread 1 | Thread 2 | Thread 3 | Thread 4 | Thread 5 | Thread 6 | Thread 7 |
|---|---|---|---|---|---|---|---|
| 24 ms | 39 ms | 47 ms | 54 ms | 64 ms | 65 ms | 71 ms | 76 ms |

Thread 0 is done early and waits for thread 7. `schedule(dynamic,1000)` deals the numbers out a thousand at a time instead, and whoever is free takes the next thousand: 76 ms becomes 55 ms.

Dealing them out one by one sounds even fairer. On the primes it still beats `static`, with 68 ms. On the light loop it takes 335 ms instead of 2.0 ms, because asking for the next number costs more than answering the question about it.

## Try it: can you make it right, then fast?

> **What it shows:** the loop from this page with every part open to change: the question, the counting, the schedule, the compiler flag and the threads. All 480 combinations were built and run on the laptop, and pressing Run shows a recording, not an estimate.
> **Start with:** press Run without changing anything, and decide whether you would ship it.

[Right, then fast](/programming/parallel-programming/labs/right-then-fast.html#embed ':ignore')

<details>
<summary>No playground here? Run it yourself</summary>

The program is [`tally.c`](/programming/parallel-programming/parallelism-code/tally.c). `HOW` is 0 for the broken count, 1 critical, 2 atomic, 3 neighbours, 4 neighbours 64 bytes apart, 5 reduction:

```bash
# go to the folder with the programs
cd programming/parallel-programming/parallelism-code
# light question, unprotected count
gcc -O2 -fopenmp -DJOB=1 -DHOW=0 tally.c -o tally
# 8 threads, one per core, three runs
OMP_NUM_THREADS=8 OMP_PLACES=cores OMP_PROC_BIND=spread ./tally 3
```

Each line is the count, the seconds, and how many milliseconds each thread was busy. Your wrong answer may be another one, or even a right one: while trying this out we also met 2,000,000, which is what you get when one thread starts after another has already written. [`record-tally.py`](/programming/parallel-programming/parallelism-code/record-tally.py) builds and records all 480 on your own machine.

</details>

## Back to the million

Farah's number was steady, quick, and an eighth of the truth. What gave it away was not a second run. It was asking one thread, slowly, and noticing that the two answers were a factor of exactly eight apart.

She keeps the one-thread build next to the fast one now. It is 6.8 times slower, and it has never lied to her.

## 📜 The Scroll (keep this)

```text
Same answer twice   = steady, not right. Compare with one thread.
Shared count++      = a data race. The compiler may turn it into "last thread wins".
critical, atomic    = right. Cost = how often you get there, not how long the loop is.
reduction(+:x)      = right, and usually what you wanted.
mine[thread]++      = right, but neighbours share a 64-byte cache line. Space them out.
schedule            = static for equal work, dynamic,<chunk> when some pieces are heavier.
```

## References

- [OpenMP specifications](https://www.openmp.org/specifications/): the `reduction`, `critical`, `atomic` and `schedule` rules, and what counts as a data race.
- [GCC: options that control optimization](https://gcc.gnu.org/onlinedocs/gcc/Optimize-Options.html): what `-O0` and `-O2` turn on.
- [Linux kernel documentation: false sharing](https://docs.kernel.org/kernel-hacking/false-sharing.html): how to find it with `perf c2c`.

<!-- related-block -->
<div class="see-also">

**See also**

- [Cooks and Kitchens: Threads, Ranks and the One Mental Model](/fields/system-administration/openmp-and-open-mpi/threads-and-ranks.md) — Run one tiny program of each kind and watch the difference - OpenMP threads sharing one memory (and a data race), MPI ranks with separate memory (and a reduction) - on a real 4-core machine.
- [Eight Threads, Zero Seconds Saved: Python on Eight Cores](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md) — Eight Python threads take as long as a plain loop, eight processes are five times faster, and with tiny tasks the pool is over 1,400 times slower. When each one pays off, measured.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Eight Threads, Zero Seconds Saved: Python on Eight Cores](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md) — Eight Python threads take as long as a plain loop, eight processes are five times faster, and with tiny tasks the pool is over 1,400 times slower. When each one pays off, measured.

</div>
