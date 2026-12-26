---
id: threads-or-processes
title: "Eight Threads, Zero Seconds Saved: Python on Eight Cores"
sidebar_label: "4. Threads or processes"
order: 4
summary: Eight Python threads take as long as a plain loop, eight processes are five times faster, and with tiny tasks the pool is over 1,400 times slower. When each one pays off, measured.
level: beginner
type: [concept, guide]
status: stable
domains: [software-engineering, systems-and-hpc]
tags: [programming, hpc]
labs: [pool-or-loop]
relations:
  prerequisites: [python-in-a-job]
  related: [parallelism-in-the-hardware, the-wrong-answer-that-never-changed, dask-101]
echoes:
  lock: "the GIL: a thread must hold it to run Python code, and there is one per Python process"
context:
  the-pool-that-was-slower-than-the-loop: "Python 3.14 · eight cores · best of three runs"
story:
  hook: "the program that used eight threads and saved exactly nothing"
  tell: "No error, no warning, and the answer was right. It just took the same three seconds as before, eight times as busily."
  terms: [thread, process, GIL, pool, chunksize]
---
# Eight Threads, Zero Seconds Saved: Python on Eight Cores

![Three bars growing in a terminal. One loop: 3.0 seconds. Eight threads: 3.0 seconds. Eight processes: 0.6 seconds.](images/fw-threads-opening.svg)

Thursday. Eight cores, eight threads, one Python program.

Before: 3.0 seconds. After: 3.0 seconds.

Amal checks that the threads really started. They did. She checks that the node really gave her eight cores. It did. Everybody is present, and nobody is any faster.

> Day 4 of [Amal's first week](/fields/system-administration/first-week-on-a-cluster/README.md). Two surprises on this page, one after the other: threads that don't help, and then processes that make things much worse. By the end you can tell which one you're about to meet. Amal is invented; the seconds are measured.

## The change that should have worked

On Tuesday the C version of her program went from twelve seconds to two with eight threads. This is the same idea in Python: 48 pieces of work, handed out to a pool of workers.

```python
# one after another, on one core
totals = list(map(chain_steps, pieces))

# the same pieces, handed to eight threads
with ThreadPoolExecutor(8) as pool:
    totals = list(pool.map(chain_steps, pieces))
```

It looks right. It *is* right. The answer is correct and the clock hasn't moved. So who's holding the threads back?

Python is.

## One lock, eight threads

Standard Python has a rule: one thread at a time may run Python code. To make that work there's a single lock in each Python process, the **global interpreter lock**, or **GIL**. A thread that wants to run has to hold it.

It isn't there to annoy you. It keeps Python's own bookkeeping safe without a thousand smaller locks. But it means that eight threads of pure Python take turns, however many cores you gave them:

![Eight rows, one per core, over time. One loop fills the first row for 3.0 seconds. Eight threads run in small turns that never overlap, still 3.0 seconds. Eight processes all run at once and finish at 0.6. Eight threads that only wait overlap completely: 16 waits of 0.1 seconds take 0.2.](images/fw-sc-lanes.svg ':class=scrolly')

1. A plain loop: one core busy for 3.0 seconds, seven with nothing to do.
2. Eight threads. Only the one with the lock runs, then the next one gets a turn. Same 3.0 seconds.
3. Eight **processes**. Each is a whole Python of its own, with its own lock. All run at once: 0.6 seconds.
4. Threads that *wait* let go of the lock. Sixteen waits of 0.1 seconds overlap, and 1.6 seconds become 0.2.

So the fix is one word:

```python
# eight Pythons instead of eight threads
with ProcessPoolExecutor(8) as pool:
    totals = list(pool.map(chain_steps, pieces))
```

| Workers | Loop | Threads | Processes |
|---|---|---|---|
| 1 | 3.0 s | | |
| 2 | | | 1.7 s |
| 4 | | | 0.9 s |
| 8 | | **3.0 s** | **0.6 s** |

Five times faster, not eight. Starting Pythons takes time, and the last pieces never finish together. That's normal, and it's why you measure before you ask Slurm for eight cores.

Step 4 of the figure is the other half of the story. If your program spends its time *waiting* (for downloads, for files, for a database), threads are the right choice: they're cheap to start, and a waiting thread doesn't need the lock.

<details class="callout note hint">
<summary>Quick hint: What about NumPy?</summary>

NumPy does its arithmetic in compiled code, not in Python code, and much of it lets go of the lock while it works. Some operations, such as matrix products, may already use several cores by themselves. So look at how busy the cores are before you add a pool on top.

</details>

Processes it is, then. Amal is so pleased that she uses them everywhere, which is how she finds the second surprise.

## The pool that was slower than the loop

Another small job: 100,000 day numbers, and for each one, which day of the week is it? One tiny sum per item.

```python
def weekday(day):            # 0 to 6
    return day % 7           # a few hundred-millionths of a second

# the same call that worked so well
with ProcessPoolExecutor(8) as pool:
    days = list(pool.map(weekday, range(100_000)))
```

The plain loop takes 0.0034 seconds. The pool with eight processes takes **4.95**.

☕ That's more than 1,400 times slower, with eight times the cores. Where did five seconds go?

Processes don't share memory. To give a worker one number, Python has to pack it, send it to another process, unpack it there, and then do the same with the answer on the way back. For Amal's 48 big pieces nobody notices. For 100,000 tiny ones, almost all of the five seconds is packing.

So send more at once. `chunksize` says how many tasks go in one message, and in this pool the default is **one**:

```python
# 3,125 day numbers per message instead of 1
days = list(pool.map(weekday, range(100_000), chunksize=3125))
```

Down from 4.95 seconds to 0.027. Better by a factor of 180, and still eight times slower than doing nothing clever at all.

The same total work, cut into different sizes, tells the rest. Eight processes, against a plain loop:

| One task takes about | Tasks | Loop | Pool, one by one | Pool, in chunks |
|---|---|---|---|---|
| 0.03 millionths of a second | 100,000 | **0.003 s** | 4.95 s | 0.027 s |
| 0.02 thousandths | 20,000 | 0.46 s | 1.01 s | **0.09 s** |
| half a thousandth | 1,000 | 0.50 s | 0.11 s | **0.09 s** |
| 50 thousandths | 16 | 0.80 s | **0.13 s** | |

Look at the second row. The *same* pool is twice as slow as the loop, or five times faster, and the difference is one argument.

<details class="callout tip hint ari">
<summary>Ari's rule: a task should be worth the trip</summary>

On this laptop, handing over one task cost about 0.05 thousandths of a second. If the work inside is smaller than that, make the task bigger: send a range of numbers instead of a number, or a whole file instead of a line.

</details>

One thing left, and it only bites on a shared machine.

## How many workers? Ask the job, not the machine

On her laptop Amal always starts one worker per core, and lets Python count them: `os.cpu_count()`. On a laptop that's right, because the whole machine is hers. In a job it isn't. She asked Slurm for four CPUs, on a machine with sixteen, and Python counted all of them:

```text
# os.cpu_count(), then os.process_cpu_count()
16 4
```

`cpu_count` counts what the *machine* has. `process_cpu_count` counts what *you may use*. Start sixteen workers on four CPUs, and they stand in line for each other.

```python
import os                                  # to ask about CPUs

if __name__ == "__main__":                 # needed, see below
    workers = os.process_cpu_count()       # the CPUs this job was given
    with ProcessPoolExecutor(workers) as pool:
        totals = list(pool.map(chain_steps, pieces))
```

(`process_cpu_count` arrived in Python 3.13. Before that, `len(os.sched_getaffinity(0))` gives the same answer on Linux.)

And don't drop the `if __name__ == "__main__":` line. On Python 3.14 a new process imports your file to find your function, and without that line it tries to start a pool of its own, and the run dies in a page of errors.

> **If you keep one thing:** work that computes wants processes, work that waits wants threads, and work that's tiny wants to be left alone.

## And without the lock?

At lunch somebody leans over: "Why bother with processes? The GIL is gone." Amal goes back and checks, because it would have saved her a morning.

It isn't gone, it's *optional*. Since Python 3.14 there is an officially supported build without it, the free-threaded one, and it does what Amal wanted this morning:

| `chains.py` | Standard 3.14 | Free-threaded 3.14 |
|---|---|---|
| loop | 3.0 s | 3.0 s |
| 8 threads | 3.0 s | **0.6 s** |

Threads that really run together. It's a separate Python, though, and some packages aren't ready for it, so on a shared cluster you'll meet the standard one for a while. And without that lock, two threads *can* now trip over each other's data: [the wrong answer that never changed](/programming/parallel-programming/the-wrong-answer-that-never-changed.md) shows what that looks like.

By Thursday evening Amal's program is fast, and tidy, and cheap enough to run as often as she likes. So she runs it 200 times overnight. On Friday morning there are 200 log files, and [some of them are too quiet](/fields/system-administration/first-week-on-a-cluster/two-hundred-logs.md).

### Try it: pool or loop?

> **What it shows:** real timings for five kinds of work. Pick threads or processes, how many, and how many tasks per message, and race them against a plain loop.
> **Start with:** *The five-second weekday*, then try to find any pool that beats the loop at it. After that, give the workers *20,000 small sums*.

[Pool or loop? lab](/fields/system-administration/first-week-on-a-cluster/labs/pool-or-loop.html#embed ':ignore')

## Run it yourself

The whole program is in [chains.py](/fields/system-administration/first-week-on-a-cluster/code/chains.py):

```bash
python3 chains.py loop 1          # one after another
python3 chains.py threads 8       # eight threads
python3 chains.py processes 8     # eight processes
```

Run on a laptop (Intel i7-11800H, eight cores) with Python 3.14.4, and conda-forge's 3.14.11 for the free-threaded column. Other programs were running too, so each number is the best of three. Yours will differ; which one wins shouldn't.

## References

- [concurrent.futures](https://docs.python.org/3.14/library/concurrent.futures.html): both pools, and the `chunksize` default of 1.
- [The Python glossary: global interpreter lock](https://docs.python.org/3.14/glossary.html#term-global-interpreter-lock).
- [Python support for free threading](https://docs.python.org/3.14/howto/free-threading-python.html), and [what's new in 3.14](https://docs.python.org/3.14/whatsnew/3.14.html).
- [os.process_cpu_count](https://docs.python.org/3.14/library/os.html#os.process_cpu_count).
