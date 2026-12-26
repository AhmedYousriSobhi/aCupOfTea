<div class="ctx-data" hidden data-section="just-ask-for-plenty" data-text="chains, one CPU: about 12 s · eight threads: about 2 s"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/first-week-on-a-cluster/">First Week on a Cluster</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/first-week-on-a-cluster/first-job-script">📍 Find in the palace</a></nav>

# She Asked for Eight Cores and Got Eight Copies: Your First Job Script

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 11 min read · Updated 26 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="lab-line">Interactive lab: <a href="#/fields/system-administration/first-week-on-a-cluster/first-job-script?id=try-it-copies-or-threads">copies or threads?</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [The Compiler That Was Installed All Along: What module load Really Does](/fields/system-administration/first-week-on-a-cluster/environment-modules.md)  ·  **Read next:** [The Job That Only Worked From One Terminal: Python in a Job](/fields/system-administration/first-week-on-a-cluster/python-in-a-job.md)

</div>


![Two terminals side by side. With one core the answer arrives after 12 seconds. With eight tasks, the same answer arrives eight times, after 15.](images/fw-job-opening.svg)

One core: twelve seconds. Eight cores: fifteen.

Amal looks at the two numbers for a while. She's new here, but she's fairly sure they're the wrong way round.

It matters, too. One run of Idris's code takes about seven minutes, and she needs two hundred of them by Friday at ten. One after another, that's a whole day and night. With eight cores it was going to be an evening. That was the plan, until the screen filled up with this:

```text
copy 1: 1 threads on 1 CPUs, 10434507075 steps, 14.4 s
copy 5: 1 threads on 1 CPUs, 10434507075 steps, 14.6 s
copy 3: 1 threads on 1 CPUs, 10434507075 steps, 14.6 s
copy 2: 1 threads on 1 CPUs, 10434507075 steps, 14.6 s
```

And four more like it. Eight cores, all busy, all correct, all with the same number. Nobody had helped anybody.

> Day 2 of [Amal's first week](/fields/system-administration/first-week-on-a-cluster/README.md). By the end you'll know what she asked for by mistake, how to ask for what she meant, and which line of a job script nobody reads at all. The people are invented. The jobs, times and messages are real.

## The first thing Rafi ever asks you not to do

It started an hour earlier, with a different mistake. Amal did what you do on a laptop: she typed the program's name and pressed Enter. It ran. A few minutes later there was a mail from Rafi, friendly, with no greeting: *not on the login node please :)*

The login node is the machine everybody lands on. Forty people type, edit and compile there at the same time. The machines that do the real work stand behind it, and somebody has to decide who gets which one, and when, and keep it fair while everyone is in a hurry.

That somebody is a program called **Slurm**. You don't run things on a cluster. You *ask*, in writing, and Slurm finds the place and the moment.

The writing is one small file. It says what you need, and then what to do with it:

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

The odd thing about this file is that it has two readers. Bash sees the `#SBATCH` lines as comments and skips them. Slurm reads those lines, and skips the rest. It's harmless now, and it bites before the day is over.

A number came back, and no result. That unsettles everyone the first time. The job runs somewhere else, maybe later, and what it prints lands in a file, `slurm-27.out`, in the folder you sent it from.

`chains`, by the way, isn't Idris's code. Rafi tells newcomers never to learn Slurm on the job they actually need. So she uses a toy: take every number up to 60 million, halve it if it's even, triple it and add one if it's odd, and count the steps down to 1. It's pointless and always gives the same answer, so anything strange is the cluster's doing.

It ran. Twelve seconds. Now for the eight cores.

## Eight what, exactly?

The manual has a long list of options, and one of them seems to have been waiting for her. She has a <span class="echo" tabindex="0" data-echo="one copy of your program, started by srun">task</span>. She'd like eight cores on it. `--ntasks=8`:

```bash
#!/bin/bash
#SBATCH --ntasks=8           # eight... tasks
#SBATCH --time=00:05:00
srun ./chains                # srun starts one copy per task
```

You've seen what came out. To a person the sentence is perfectly clear. To Slurm it's just as clear, and it means something else.

In Slurm's language a **task** is one *copy of your program*. Eight <span class="echo" tabindex="0" data-echo="one copy of your program, started by srun">tasks</span> and an `srun` is an order to start the thing eight times. Some programs want exactly that: their copies talk to each other and split the work. (That's the [MPI](/programming/parallel-programming/mpi.md) kind.)

Amal's toy has never heard of the other seven. So each copy sat down on its own core and did the whole job from the beginning, very diligently.

What she has is the other kind: *one* copy that splits its work inside itself, with **threads**. It needs one <span class="echo" tabindex="0" data-echo="one copy of your program, started by srun">task</span> and more CPUs under it, and that option has a longer, less inviting name: `--cpus-per-task=8`.

![A node with eight CPUs. With ntasks 1 there is one program on one CPU. With ntasks 8 there are eight programs, one per CPU, and each does all the work. With cpus-per-task 8 there is one program spread over all eight CPUs, and it finishes in 1.8 seconds.](images/fw-sc-tasks.svg ':class=scrolly')

1. One <span class="echo" tabindex="0" data-echo="one copy of your program, started by srun">task</span>, one [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU."): one copy, 12.2 seconds. The other seven CPUs are free for other people.
2. `--ntasks=8`: eight copies, one CPU each. Each does the whole job again, in about 15 seconds.
3. `--cpus-per-task=8`: one copy with eight <span class="echo" tabindex="0" data-echo="a worker inside one copy of the program; threads share the copy&#x27;s memory and its CPUs">threads</span>. The work is shared, and it takes 1.8.
4. Both can be true: two tasks with four CPUs each is two copies, four <span class="echo" tabindex="0" data-echo="a worker inside one copy of the program; threads share the copy&#x27;s memory and its CPUs">threads</span> each.

From twelve seconds to under two. Both of her eight-core jobs took the same eight CPUs away from everybody else. Only one of them got something for it.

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

Look at how it was built or documented. Words like OpenMP, "<span class="echo" tabindex="0" data-echo="a worker inside one copy of the program; threads share the copy&#x27;s memory and its CPUs">threads</span>" or `OMP_NUM_THREADS` mean threads, so ask for `--cpus-per-task`. Words like [MPI](/references/glossary?id=mpi "Message Passing Interface: The standard way for processes, on one machine or many, to exchange messages; Open MPI is a common implementation."), "ranks" or `mpirun` mean copies, so ask for `--ntasks`. If it mentions neither, assume it uses one CPU, and measure before asking for more.

</details>

Out of pure suspicion she runs the wrong script once more, without the word `srun`. This time a plain `./chains` starts *once*, spreads eight <span class="echo" tabindex="0" data-echo="a worker inside one copy of the program; threads share the copy&#x27;s memory and its CPUs">threads</span> over the CPUs it finds, and is done in 2.2 seconds. So the wrong script can be fast, and that's worse than slow: the day somebody tidies it up and puts the `srun` back, it breaks. Ask for what you mean.

She knows *what* to ask for. That leaves the question everyone skips: how much?

## "Just ask for plenty"

That's the advice from the next desk. Noura has been here for two years and has never once been killed for asking too much. It's also how a cluster ends up full of reserved machines with nobody home.

Amal would rather know where the edges are. If one of her two hundred runs hits one on Thursday night, nobody will be awake to notice. So she goes looking for trouble on purpose, in daylight, with jobs that cost nothing.

**Too little memory.** 200 MB sounds like a lot for a small script. This one needs 400:

```text
slurm_script: line 4:  1072 Killed        python3 eat.py 400
error: Detected 1 oom_kill event in StepId=9.batch.
Some of the step tasks have been OOM Killed.
```

One word, `Killed`, and not a syllable from the program itself. [OOM](/references/glossary?id=oom "Out Of Memory: The moment a machine or container has no memory left; Linux then kills a process, the OOM killer.") is *out of memory*, and it's Slurm's line, at the very end of the file, that tells you who did it. So read to the end. (She gave it 500 MB, and it finished. It had used 408.)

**Too little time.** She gives a job one minute, lets it sleep for five, and watches to see who's serious:

```text
step 1 done
error: *** JOB 12 ON node01 CANCELLED AT 2026-12-26T10:59:06
DUE TO TIME LIMIT ***
```

Slurm is serious. No warning, no "nearly there". Whatever the program hadn't saved is gone.

**Too much.** So a little is dangerous, and Noura may have a point. Why not ask for everything, every time?

```text
$ sbatch --mem=64G big.sh
sbatch: error: Memory specification can not be satisfied
```

If no machine has that much, the answer is no, on the spot. That's the kind case. Ask for more than you *need*, and nobody says a word. You just wait longer, and then hold machines that somebody else is waiting for. 

(Plenty of threads, at least? Eight threads on two CPUs took 6.2 seconds, the same as two. They don't bring CPUs with them.)

So her rule for Thursday is neither "little" nor "plenty". Run one, see what it used, add a fifth, and write that down.

## The line nobody reads

It's nearly five. She has written six small scripts today, and she does with the seventh what everyone does: she copies the last one that worked and adds to it. An `echo` first, to see that the job has started. Then she remembers the eight CPUs, and adds those too, underneath.

Slurm takes the job without a word. It runs. It's slow again, as slow as this morning. Look closely, it's all in here:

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

One CPU. She asked for eight, it's right there in the file, and nobody refused.

Nobody read it. Slurm goes through the file from the top and stops reading `#SBATCH` lines at the first real command, and `echo hello` was a real command. From there on it's Bash's file. And to Bash, that line has always been a comment.

No error, no warning. On one run you'd notice. On two hundred, overnight, you'd find out on Friday morning.

So all the `#SBATCH` lines go to the top. And from now on, her jobs have to *prove* what they got, in their own output:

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

This is the script that survives Tuesday. Copy it, change the numbers, and forget how it goes: it's in the [quick guide](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) as well.

## The other side of the desk

On the way out she stops at Rafi's door, mostly to apologise for the login node. He has her script up on his screen, because a machine was busy at three o'clock and her name was on it.

It's the same dozen lines, and he sees something else in every one. Where she wrote "eight CPUs", he sees a fence that has to hold. Where she wrote "five minutes", he sees a gap in tonight's queue that a short job might just fit into. For her it's a request. For him it's a list of promises to keep.

This site has a whole room about his side: [Schedulers](/fields/schedulers/README.md). You don't need it to run a job. But one day a line of yours will do something strange, and then it's good to know which door to knock on:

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

Three days left, and she can hand work to the cluster and get back what she asked for. Tomorrow should be easy: one small Python script, already written, already working. She submits it, and it runs. She submits it again, without changing a letter, and [it fails](/fields/system-administration/first-week-on-a-cluster/python-in-a-job.md).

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

<!-- related-block -->
<div class="see-also">

**See also**

- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [The Tale of a Slurm Job Script: Submission Is a Commitment, Not a Promise](/fields/schedulers/slurm-inside-a-job/slurm-job-script-tale.md) — Why editing a script after sbatch changes nothing, where Slurm keeps the frozen copy, what stays live, how to read the script back, and how to keep runs traceable.
- [Your First Week on a Cluster, on One Page](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) — Quick guide: the module commands, one job script to copy, Python in a job, threads or processes, and the pipes that question a pile of logs. Commands and fixes only.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [The Compiler That Was Installed All Along: What module load Really Does](/fields/system-administration/first-week-on-a-cluster/environment-modules.md) — The admins say the new compiler is installed, the shell says it isn't, and both are right. What a module changes, why the last one loaded wins, and why a program can be found and still not start.
- [Your First Week on a Cluster, on One Page](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) — Quick guide: the module commands, one job script to copy, Python in a job, threads or processes, and the pipes that question a pile of logs. Commands and fixes only.

</div>
