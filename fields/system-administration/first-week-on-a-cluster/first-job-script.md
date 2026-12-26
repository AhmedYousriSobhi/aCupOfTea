---
id: first-job-script
title: "She Asked for Eight Cores and Got Eight Copies: Your First Job Script"
sidebar_label: "2. Your first job script"
order: 2
summary: Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.
level: beginner
type: [concept, guide]
status: stable
domains: [schedulers, systems-and-hpc]
tags: [slurm, hpc]
labs: [copies-or-threads]
relations:
  prerequisites: [environment-modules]
  related: [slurm-intro, slurm-job-script-tale]
echoes:
  task: "one copy of your program, started by srun"
  thread: "a worker inside one copy of the program; threads share the copy's memory and its CPUs"
context:
  too-little-and-too-much: "chains, one CPU: about 12 s · eight threads: about 2 s"
story:
  hook: "the job that used eight cores and finished later than with one"
  tell: "The screen filled with answers, and every one of them was right. That was exactly what was wrong."
  terms: [Slurm, sbatch, srun, task, thread]
---
# She Asked for Eight Cores and Got Eight Copies: Your First Job Script

![Two terminals side by side. With one core the answer arrives after 12 seconds. With eight tasks, the same answer arrives eight times, after 15.](images/fw-job-opening.svg)

Tuesday. One core: twelve seconds. Amal asks for eight cores, and gets fifteen.

She also gets the answer eight times.

```text
copy 1: 1 threads on 1 CPUs, 10434507075 steps, 14.4 s
copy 5: 1 threads on 1 CPUs, 10434507075 steps, 14.6 s
copy 3: 1 threads on 1 CPUs, 10434507075 steps, 14.6 s
copy 2: 1 threads on 1 CPUs, 10434507075 steps, 14.6 s
```

*(And four more, all the same number.)* Eight cores, all busy, all correct. Nobody helped anybody.

> Day 2 of [Amal's first week](/fields/system-administration/first-week-on-a-cluster/README.md). First how a job script talks to Slurm, then the two numbers everyone mixes up, then what happens when you ask for too little. Amal is invented; the jobs, times and messages are real.

## You don't run it, you ask

On your laptop you start a program and it starts. On a cluster you're standing at the front desk, the login node, and the machines that do the work are behind it. Somebody has to decide who gets which machine, and when. That's **Slurm**.

So you write down two things in one file, what you need and what to do with it, and you hand it over:

```bash
#!/bin/bash
#SBATCH --cpus-per-task=1    # what I need: one CPU...
#SBATCH --time=00:05:00      # ...for five minutes at most
./chains                     # what to do with it
```

```text
# hand it over: Slurm answers with a number, not with a result
$ sbatch one.sh
Submitted batch job 27
```

Bash sees the `#SBATCH` lines as comments and skips them. Slurm reads them and skips the rest. One file, two readers. The output lands in `slurm-27.out`, in the folder you submitted from.

`chains` is Amal's program. It takes every number up to 60 million and counts the steps to get down to 1 (halve it if it's even, triple it and add one if it's odd). Pointless, deterministic, and hungry. Ideal for finding out what a core is doing.

Now she wants it faster, and she reaches for the option that sounds right.

## Eight what, exactly?

```bash
#!/bin/bash
#SBATCH --ntasks=8           # eight... tasks
#SBATCH --time=00:05:00
srun ./chains                # srun starts one copy per task
```

To Slurm a **task** is one copy of your program. `--ntasks=8` with `srun` means: start this eight times. That's right for programs whose copies talk to each other and split the work (the [MPI](/programming/parallel-programming/mpi.md) kind). Amal's program has never heard of the other seven. So each copy did all the work, alone, on one core.

Hers splits its work inside one copy, with **threads**. What it needs is one task with more CPUs under it: `--cpus-per-task=8`.

![A node with eight CPUs. With ntasks 1 there is one program on one CPU. With ntasks 8 there are eight programs, one per CPU, and each does all the work. With cpus-per-task 8 there is one program spread over all eight CPUs, and it finishes in 1.8 seconds.](images/fw-sc-tasks.svg ':class=scrolly')

1. One task, one CPU: one copy, 12.2 seconds. The other seven CPUs are free for other people.
2. `--ntasks=8`: eight copies, one CPU each. Each does the whole job again, in about 15 seconds.
3. `--cpus-per-task=8`: one copy with eight threads. The work is shared, and it takes 1.8.
4. Both can be true: two tasks with four CPUs each is two copies, four threads each.

Same eight CPUs on the bill. This is what she measured:

| Asked for | Copies | Threads in each | Time | Work done |
|---|---|---|---|---|
| 1 task, 1 CPU | 1 | 1 | 12.2 s | once |
| **8 tasks**, 1 CPU each | 8 | 1 | 15.5 s | eight times |
| 1 task, **8 CPUs** | 1 | 8 | 1.8 s | once |

<details class="callout tip hint ari">
<summary>Ari's rule: count the answers before you count the seconds</summary>

One program that prints its result eight times ran eight times. You can see it in the output file on the first day, long before anyone looks at a graph of wasted CPU hours.

</details>

<details class="callout note hint">
<summary>Quick hint: How do I know if my program uses threads or copies?</summary>

Look at how it was built or documented. Words like OpenMP, "threads" or `OMP_NUM_THREADS` mean threads, so ask for `--cpus-per-task`. Words like MPI, "ranks" or `mpirun` mean copies, so ask for `--ntasks`. If it mentions neither, assume it uses one CPU, and measure before asking for more.

</details>

One more surprise in that script. Without `srun`, in the same eight-task job, a plain `./chains` starts *once*, and here it spread eight threads over the CPUs it found. It finished in 2.2 seconds. It worked by accident, which is the worst way to work: the script says one thing and does another. Ask for what you mean.

So she knows what to ask for. How much is the next question, and Slurm takes the answer seriously.

## Too little, and too much

Amal has the right options now, and no idea what numbers to put behind them. "Just ask for plenty", says the desk next to hers. She'd rather know what happens when she gets it wrong, so she gets it wrong on purpose, with small jobs, on a quiet afternoon. It's a good hour to spend: the same mistakes cost a night when the job is a real one.

**Too little memory.** 200 MB sounds like a lot for a small script. This one needs 400:

```text
slurm_script: line 4:  1072 Killed        python3 eat.py 400
error: Detected 1 oom_kill event in StepId=9.batch.
Some of the step tasks have been OOM Killed.
```

`Killed`, and no error from the program itself: it never got the chance to write one. OOM is *out of memory*. The second line is Slurm telling you who did it, so read to the end of the file. (With 500 MB the same program finished, and it had used 408.)

**Too little time.** Next, the clock. She gives a job one minute, lets it sleep for five, and watches to see who's serious:

```text
step 1 done
error: *** JOB 12 ON node01 CANCELLED AT 2026-12-26T10:59:06
DUE TO TIME LIMIT ***
```

No warning, no "nearly there". What wasn't saved is gone.

**Too much of anything.** So a little is dangerous. Why not ask for everything, every time? Because if no machine has that much, Slurm says no on the spot:

```text
$ sbatch --mem=64G big.sh
sbatch: error: Memory specification can not be satisfied
```

But ask for more than you *need*, and nobody says a word. You wait longer in the queue, and then you hold machines that somebody else is waiting for. So measure one run, add a margin (a fifth is a decent start), and write that.

And threads? Eight threads on two CPUs took 6.2 seconds, the same as two threads. Threads don't bring CPUs with them. You only get what you asked for.

## The line Slurm ignores

Nobody writes a job script from scratch. You copy the last one that worked and add to it, and that's what Amal does. She adds an `echo`, to see that the job has started. Then she remembers that she wanted eight CPUs, and adds that too, underneath.

Slurm accepts the job. It runs, and it's slow. Spot the problem:

```bash
#!/bin/bash
#SBATCH --time=00:01:00
echo hello
#SBATCH --cpus-per-task=8    # ...
nproc                        # how many CPUs do I have?
```

```text
hello
1
```

One CPU. No error, no warning. Slurm stops reading `#SBATCH` lines at the first real command, and `echo hello` was a real command. From there on, that line is only a comment. Bash skips it as well, so nobody reads it at all.

All `#SBATCH` lines go to the top. Then let the job prove what it got, in its own output:

```bash
#!/bin/bash
#SBATCH --job-name=chains            # a name you'll recognise in the queue
#SBATCH --cpus-per-task=8            # one copy, eight CPUs for its threads
#SBATCH --mem=200M                   # memory for the job, on each node
#SBATCH --time=00:05:00              # hours:minutes:seconds, then it's stopped
#SBATCH --output=%x-%j.out           # chains-23.out: name, then job number

# as many threads as CPUs, without writing the number twice
export OMP_NUM_THREADS=$SLURM_CPUS_PER_TASK
# one line that says where I ran and what I got
echo "job $SLURM_JOB_ID on $SLURMD_NODENAME: $SLURM_CPUS_PER_TASK CPUs"
# one copy of the program
srun ./chains
```

Copy that one. Change the numbers. It's the only script on this page you need to keep, and you don't have to remember it: it's in the [quick guide](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) too.

## The other side of the desk

Amal's script is about a dozen lines long, and she wrote them from her side of the desk. On the other side somebody runs the scheduler, and for that person every one of these lines is a promise to keep. This site has a whole room about that side: [Schedulers](/fields/schedulers/README.md).

You don't need any of it to run a job. But one day a line of yours will do something strange, and then it helps to know which door to knock on:

![A job script with six numbered marks: 1 sbatch hands the script over, 2 cpus-per-task and mem, 3 time, 4 waiting in the queue, 5 srun starts the program, 6 the job has ended.](images/fw-desk.svg)

| | Your side | What happens behind the desk |
|---|---|---|
| 1 | You run `sbatch` | Slurm takes a copy, and editing the file afterwards changes nothing: [the tale of a job script](/fields/schedulers/slurm-inside-a-job/slurm-job-script-tale.md) |
| 2 | You ask for CPUs and memory | The node fences the job in with cgroups: [what each fence stops](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md) |
| 3 | You write `--time` | A short, honest limit can slip into a gap in the queue: [backfill](/fields/schedulers/slurm-backfill-tuning.md) |
| 4 | You wait | The queue gives its reason in brackets: [why is my job still pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) |
| 5 | `srun` starts your program | A small process on the node looks after it: [slurmstepd](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md) |
| 6 | It ends, well or badly | Slurm keeps a record of how: [reading `sacct`](/fields/schedulers/slurm-sacct-job-forensics.md) |

And if you'd like to see the whole room first, start with [the traffic controller nobody thanks](/fields/schedulers/slurm-intro.md).

> **If you keep one thing:** tasks are copies, CPUs are hands. Eight copies of you don't finish one letter faster.

Tomorrow Amal submits a job that works, changes nothing, submits it again, and [it fails](/fields/system-administration/first-week-on-a-cluster/python-in-a-job.md).

### Try it: copies or threads?

> **What it shows:** 13 real jobs. Pick tasks, CPUs and threads, and see how many answers come back and how long they take.
> **Start with:** *Tuesday's mistake*, then fix it with the same eight CPUs.

[Copies or threads? lab](/fields/system-administration/first-week-on-a-cluster/labs/copies-or-threads.html#embed ':ignore')

## Run it yourself

The program is in [chains.c](/fields/system-administration/first-week-on-a-cluster/code/chains.c).

<details>
<summary>Build it, and the memory eater</summary>

```bash
# -fopenmp switches the threads on; -O2 lets the compiler do its job
gcc -O2 -fopenmp chains.c -o chains
```

```python
# eat.py: take some memory, then say how much
import resource                          # asks Linux about this process
import sys                               # for the number on the command line

megabytes = int(sys.argv[1])             # how much to take
block = bytearray(megabytes * 1024 ** 2) # ask for it
for i in range(0, len(block), 4096):     # touch every page, so it's really used
    block[i] = 1
peak = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024
print(f"done, peak {peak} MB")           # the most it ever held
```

</details>

Run with Slurm 25.11.2 on Ubuntu 26.04: one container playing both the login node and the only compute node, on a laptop, with eight CPUs given to Slurm. Your times will differ, and a busy laptop moved mine too: one CPU took 10.9 to 13.0 seconds, eight copies 12.3 to 15.5, eight threads 1.5 to 2.5. The order never changed. Job messages are cut to fit. `srun` takes `--cpus-per-task` over from the script here. Slurm 22.05 and 23.02 did not: on those, write `srun --cpus-per-task=$SLURM_CPUS_PER_TASK` yourself.

## References

- [sbatch](https://slurm.schedmd.com/sbatch.html): every `#SBATCH` option, and where Slurm stops reading them.
- [srun](https://slurm.schedmd.com/srun.html): one copy per task.
- [Slurm 23.11 release notes](https://github.com/SchedMD/slurm/blob/slurm-23.11/RELEASE_NOTES): `srun` reads `SLURM_CPUS_PER_TASK` again, as before 22.05.
- [Slurm quick start](https://slurm.schedmd.com/quickstart.html): jobs, steps, tasks and partitions.
