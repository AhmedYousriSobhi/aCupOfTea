<div class="ctx-data" hidden data-section="the-favour-that-took-five-seconds" data-text="Python 3.14 · eight cores · best of three runs"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/first-week-on-a-cluster/">First Week on a Cluster</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/first-week-on-a-cluster/threads-or-processes">📍 Find in the palace</a></nav>

# Eight Threads, Zero Seconds Saved: Python on Eight Cores

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 11 min read · Updated 26 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/programming">programming</a></div>
<!-- related-block -->
<div class="lab-line">Interactive lab: <a href="#/fields/system-administration/first-week-on-a-cluster/threads-or-processes?id=try-it-pool-or-loop">pool or loop?</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [The Job That Only Worked From One Terminal: Python in a Job](/fields/system-administration/first-week-on-a-cluster/python-in-a-job.md)  ·  **Read next:** [Fourteen Errors, Twenty-Three Missing Runs: Searching 200 Logs](/fields/system-administration/first-week-on-a-cluster/two-hundred-logs.md)

</div>


![Three bars growing in a terminal. One loop: 3.0 seconds. Eight threads: 3.0 seconds. Eight processes: 0.6 seconds.](images/fw-threads-opening.svg)

Thursday, the last day before the meeting. Tonight the two hundred runs have to start, and before that Amal wants one more thing: Python on all eight cores. In C it was a single option on Tuesday, and twelve seconds became two.

She knows how it's done, she's read a page about it over breakfast. Eight threads. She starts the clock.

Before: 3.0 seconds. After: 3.0 seconds.

She checks that the threads really started. They did. She checks that the node really gave her eight cores. It did. Everybody has turned up for work, and nothing is getting done any sooner.

"Python's just slow", says Noura, without looking up.

It isn't that. A slow thing done by eight should still be faster than a slow thing done by one.

> Day 4 of [Amal's first week](/fields/system-administration/first-week-on-a-cluster/README.md). Two surprises today, pulling in opposite directions: first the helpers that don't help, and then the helpers that make it 1,400 times worse. By the end you can tell which one you're about to meet. The people are invented; the seconds are measured.

## The change that should have worked

She's careful about it, because of Tuesday. She doesn't try it on anything she needs. She takes Tuesday's toy, the one that counts steps until a number reaches 1, and writes it again in Python. She knows that one inside out, so if something odd happens it won't be the toy.

The work is cut into 48 pieces. Either one loop does them all, or a **pool** of workers shares them out:

```python
# one after another, on one core
totals = list(map(chain_steps, pieces))

# the same pieces, handed to eight threads
with ThreadPoolExecutor(8) as pool:
    totals = list(pool.map(chain_steps, pieces))
```

Look for the bug, if you like. There isn't one. The pieces go out, the totals come back, and they're correct. On Tuesday this very idea gave her six seconds out of every seven.

So the threads are fine, the cores are fine and the code is fine. Somebody else must be holding them up, and there's only one party left in the room.

It's Python.

## One lock, eight threads

Python has an old house rule: only one thread at a time may run Python code. It's enforced with a single lock in every Python process, the **global interpreter <span class="echo" tabindex="0" data-echo="the GIL: a thread must hold it to run Python code, and there is one per Python process">lock</span>**, or **[GIL](/references/glossary?id=gil "Global Interpreter Lock: The lock that lets only one thread at a time run Python code inside one Python process.")**. A thread that wants to do something has to hold it. The others wait for their turn.

It sounds like sabotage, and it was a bargain. Python keeps private notes about every object in your program, and two threads scribbling on the same note would ruin them. The alternative, many small <span class="echo" tabindex="0" data-echo="the GIL: a thread must hold it to run Python code, and there is one per Python process">locks</span>, was tried long ago, and it made ordinary single-threaded programs at least 30% slower. When most computers had one core, that was a bad deal.

Amal has eight cores, and she's paying for it now:

![Eight rows, one per core, over time. One loop fills the first row for 3.0 seconds. Eight threads run in small turns that never overlap, still 3.0 seconds. Eight processes all run at once and finish at 0.6. Eight threads that only wait overlap completely: 16 waits of 0.1 seconds take 0.2.](images/fw-sc-lanes.svg ':class=scrolly')

1. A plain loop: one core busy for 3.0 seconds, seven with nothing to do.
2. Eight threads. Only the one with the <span class="echo" tabindex="0" data-echo="the GIL: a thread must hold it to run Python code, and there is one per Python process">lock</span> runs, then the next one gets a turn. Same 3.0 seconds.
3. Eight **processes**. Each is a whole Python of its own, with its own <span class="echo" tabindex="0" data-echo="the GIL: a thread must hold it to run Python code, and there is one per Python process">lock</span>. All run at once: 0.6 seconds.
4. Threads that *wait* let go of the lock. Sixteen waits of 0.1 seconds overlap, and 1.6 seconds become 0.2.

Step 3 is the way out. If one Python lets one thread run, start eight Pythons. In the code it's a single word:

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

Five times faster. She'd hoped for eight, and nobody ever gets the eight. Starting Pythons takes time, and the last pieces never finish together. That's why you measure *before* you ask Slurm for eight cores, not after.

And step 4 is there so you don't leave with the wrong lesson. Threads aren't useless in Python. If your program spends its time waiting, for downloads, for files, for a database, they're the right choice: cheap to start, and a waiting thread doesn't need the lock.

<details class="callout note hint">
<summary>Quick hint: What about NumPy?</summary>

NumPy does its arithmetic in compiled code, not in Python code, and much of it lets go of the lock while it works. Some operations, such as matrix products, may already use several cores by themselves. So look at how busy the cores are before you add a pool on top.

</details>

"It's not slow", she tells Noura. "It was queueing." And then she does what everybody does with a new hammer.

## The favour that took five seconds

Noura has a small job, if Amal is in the mood. A hundred thousand day numbers, and for each one she needs the day of the week. One tiny sum per item. Amal has a pool that makes things five times faster, and a hundred thousand items to feed it. It's almost unfair.

```python
def weekday(day):            # 0 to 6
    return day % 7           # a few hundred-millionths of a second

# the same call that worked so well
with ProcessPoolExecutor(8) as pool:
    days = list(pool.map(weekday, range(100_000)))
```

It takes long enough for both of them to notice. 4.95 seconds.

"Is that good?", asks Noura. Amal runs it as a plain loop, to have something to compare it with. The loop takes 0.0034.

☕ That's more than 1,400 times slower, with eight times the cores. Where did five seconds go?

Not into the sums. A plain loop does all of those before you can blink. They went into the *trips*.

Processes don't share memory, that's the price of having a Python each. To give a worker one number, Python has to pack it, send it to another process, unpack it there, and then do the same with the answer on the way back. This morning there were 48 big pieces, and nobody noticed 48 trips. Now there are a hundred thousand of them, each one carrying a sum that's over before the packing has begun.

The pool could carry more on every trip. It has an option for that, `chunksize`, how many tasks go in one message. The default in this pool, which hardly anyone looks up, is **one**:

```python
# 3,125 day numbers per message instead of 1
days = list(pool.map(weekday, range(100_000), chunksize=3125))
```

From 4.95 seconds down to 0.027. A hundred and eighty times better, and still eight times slower than the loop.

Amal can't leave it alone. Somewhere between "five times faster" and "1,400 times slower" there has to be a line, and tonight she needs to know which side she's on. So she cuts similar amounts of work into different sizes and lets the same eight processes loose on them:

| One task takes about | Tasks | Loop | Pool, one by one | Pool, in chunks |
|---|---|---|---|---|
| 0.03 millionths of a second | 100,000 | **0.003 s** | 4.95 s | 0.027 s |
| 0.02 thousandths | 20,000 | 0.46 s | 1.01 s | **0.09 s** |
| half a thousandth | 1,000 | 0.50 s | 0.11 s | **0.09 s** |
| 50 thousandths | 16 | 0.80 s | **0.13 s** | |

The second row is the one to look at. It's the *same* pool, on the same work. Used one way it's twice as slow as doing nothing clever. Used the other way it's five times faster. The whole difference is one argument that most people don't know is there.

<details class="callout tip hint ari">
<summary>Ari's rule: a task should be worth the trip</summary>

On this laptop, handing over one task cost about 0.05 thousandths of a second. If the work inside is smaller than that, make the task bigger: send a range of numbers instead of a number, or a whole file instead of a line.

</details>

## Sixteen workers on four chairs

By four o'clock it's all in a job script, and this time she tests it on the cluster before trusting it. It's good that she does. There's a line in there from her laptop, one she has used for years without a second thought. It starts one worker per core, and lets Python count the cores.

On a laptop that's right, because the whole machine is hers. Here she has asked Slurm for four CPUs, on a machine with sixteen. She prints what Python makes of that:

```text
# os.cpu_count(), then os.process_cpu_count()
16 4
```

Two questions, two answers. `os.cpu_count()` counts what the *machine* has. `os.process_cpu_count()` counts what *you may use*. The old line would have started sixteen workers on four CPUs, and they'd have spent the night waiting for each other.

Nothing would have crashed. It would only have been slow, and she'd have blamed the cluster. So she fixes the line, and leaves a reason next to it:

```python
import os                                  # to ask about CPUs

if __name__ == "__main__":                 # needed, see below
    workers = os.process_cpu_count()       # the CPUs this job was given
    with ProcessPoolExecutor(workers) as pool:
        totals = list(pool.map(chain_steps, pieces))
```

(`process_cpu_count` arrived in Python 3.13. Before that, `len(os.sched_getaffinity(0))` gives the same answer on Linux.)

The odd-looking `if __name__ == "__main__":` line stays, however tidy you're feeling. On Python 3.14 a new process imports your file to find your function in it. Without that line it finds the pool as well, tries to start one of its own, and the run dies in a page of errors.

> **If you keep one thing:** work that computes wants processes, work that waits wants threads, and work that's tiny wants to be left alone.

## "But the GIL is gone"

It comes from the coffee machine, from somebody passing by with a cup. "Why bother with processes? They got rid of the GIL."

If that's true she has wasted a morning, so she goes back to her desk and looks it up. It's half true, the most annoying kind. The lock isn't gone, it's *optional*. Since Python 3.14 there is an officially supported build without it, the free-threaded one. She tries her toy on it, the very code that saved her nothing this morning:

| `chains.py` | Standard 3.14 | Free-threaded 3.14 |
|---|---|---|
| loop | 3.0 s | 3.0 s |
| 8 threads | 3.0 s | **0.6 s** |

There they are. Eight threads, all working at once, no pools of Pythons, no packing. So the coffee machine had a point.

It's a separate Python, though. Rafi would have to install it, some packages aren't ready for it, and the thing the lock was protecting is now her problem: two threads really can trip over each other's data. [The wrong answer that never changed](/programming/parallel-programming/the-wrong-answer-that-never-changed.md) shows what that looks like, and it isn't something to meet for the first time the night before a presentation. She writes "free-threaded!!" on a yellow note, and goes back to her eight processes.

## Two hundred, and home

Twenty to seven. She goes through the script one last time, and every line has a day of the week on it. The modules, by name and version, that's Monday. The `#SBATCH` lines, all at the top, that's Tuesday. The Python with its full address, Wednesday. The number of workers, today.

She runs it once in an empty shell. It passes. She sends off two hundred of them, one for each setting, watches the first few start, and does something she hasn't done all week. She goes home on time, and doesn't think about it.

On Friday morning there are two hundred log files. [Some of them are too quiet](/fields/system-administration/first-week-on-a-cluster/two-hundred-logs.md).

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
- [The Python 3.11 FAQ on removing the lock](https://docs.python.org/3.11/faq/library.html#can-t-we-get-rid-of-the-global-interpreter-lock): the early attempts, and the 30%.
- [os.process_cpu_count](https://docs.python.org/3.14/library/os.html#os.process_cpu_count).

<!-- related-block -->
<div class="see-also">

**See also**

- [450 Times Slower Than Its Own Chip: Where Parallelism Lives](/programming/parallel-programming/where-parallelism-lives.md) — The theory before the code - a real 8-core CPU drawn part by part, showing where ILP, SIMD and threads happen and why every core waits on memory.
- [Dask](/fields/libraries-frameworks-containers/101-dask.md) — What Dask is, how it compares with Spark, and how it scales Python data work with parallel and distributed computing, performance stages and scheduling.
- [The Wrong Answer That Never Changed: Sharing One Counter Between Threads](/programming/parallel-programming/the-wrong-answer-that-never-changed.md) — Eight threads count to the same wrong number every time. Why the compiler makes a race look trustworthy, what a lock really costs, and a playground of 480 recorded programs.
- [Your First Week on a Cluster, on One Page](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) — Quick guide: the module commands, one job script to copy, Python in a job, threads or processes, and the pipes that question a pile of logs. Commands and fixes only.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Glossary](/references/glossary.md) — Short definitions of the acronyms used across the pages (GPU, MPI, NUMA, RDMA, QoS and more), each with a pointer to the page that explains it properly.
- [The Job That Only Worked From One Terminal: Python in a Job](/fields/system-administration/first-week-on-a-cluster/python-in-a-job.md) — The same script, submitted from two windows, works once and fails once. How Python finds its packages, what a virtual environment is, and the one line that fixes the job.
- [Your First Week on a Cluster, on One Page](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) — Quick guide: the module commands, one job script to copy, Python in a job, threads or processes, and the pipes that question a pile of logs. Commands and fixes only.

</div>
