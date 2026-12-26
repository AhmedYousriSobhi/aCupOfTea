---
id: first-week-on-a-cluster-quick
title: "Your First Week on a Cluster, on One Page"
sidebar_label: "Quick guide: first week"
order: 6
summary: "Quick guide: the module commands, one job script to copy, Python in a job, threads or processes, and the pipes that question a pile of logs. Commands and fixes only."
level: beginner
type: [guide, reference]
domains: [systems-and-hpc, system-administration]
tags: [hpc, slurm, quick]
relations:
  related: [environment-modules, first-job-script, python-in-a-job, threads-or-processes, two-hundred-logs]
---

# Your First Week on a Cluster, on One Page

> **Quick guide for** [First Week on a Cluster](/fields/system-administration/first-week-on-a-cluster/README.md).
> For the moment you're at the prompt and need the line, not the story. Take what you need.

| You're stuck on | Go to |
|---|---|
| wrong version, missing library | [1. Modules](/fields/system-administration/first-week-on-a-cluster/quick-guide.md?id=_1-modules) |
| what to ask Slurm for | [2. The job script](/fields/system-administration/first-week-on-a-cluster/quick-guide.md?id=_2-the-job-script) |
| Python can't find a package | [3. Python in a job](/fields/system-administration/first-week-on-a-cluster/quick-guide.md?id=_3-python-in-a-job) |
| eight cores, no speed | [4. Threads or processes](/fields/system-administration/first-week-on-a-cluster/quick-guide.md?id=_4-threads-or-processes) |
| too many logs to read | [5. Logs](/fields/system-administration/first-week-on-a-cluster/quick-guide.md?id=_5-logs) |

## 1. Modules

```bash
which gcc                          # which file would run?
module avail                       # what can I load?
module show gcc/15.2               # what would it change? (changes nothing)
module load gcc/15.2 wavelib/1.0   # switch on, versions included
module list                        # what is on now?
module purge                       # switch everything off
```

| You see | Do this |
|---|---|
| `command not found` | load the program's module |
| `cannot open shared object file` | `ldd ./program`, then load the module that has the library |
| `unrecognized command-line option` | `which gcc`: an older version is first |
| `reloaded with a version change` | a module swapped your compiler: `module list`, then load yours again |

A module lasts as long as the shell. Put the `module` lines in the job script.

## 2. The job script

```bash
#!/bin/bash
#SBATCH --job-name=chains            # a name you'll recognise
#SBATCH --cpus-per-task=8            # one copy, eight CPUs for its threads
#SBATCH --mem=200M                   # memory for the job, on each node
#SBATCH --time=00:05:00              # hours:minutes:seconds
#SBATCH --output=%x-%j.out           # name, then job number

module purge                         # start from nothing
module load gcc/15.2 wavelib/1.0     # exactly these
export OMP_NUM_THREADS=$SLURM_CPUS_PER_TASK   # threads = CPUs
echo "job $SLURM_JOB_ID on $SLURMD_NODENAME: $SLURM_CPUS_PER_TASK CPUs"
srun ./chains                        # one copy per task
```

| Your program | Ask for |
|---|---|
| uses threads (OpenMP) | `--cpus-per-task=8` |
| starts copies that talk (MPI) | `--ntasks=8` |
| neither | one CPU, until you've measured |

| You see | Do this |
|---|---|
| the same answer eight times | use `--cpus-per-task`, not `--ntasks` |
| `Killed` and `oom_kill` | ask for more `--mem` |
| `CANCELLED ... DUE TO TIME LIMIT` | ask for more `--time` |
| `Memory specification can not be satisfied` | no machine has that much: ask for less |
| an option has no effect | move the `#SBATCH` line above the first command |

## 3. Python in a job

```bash
python3 -m venv .venv                              # make it, once
.venv/bin/python3 -m pip install numpy             # install into it
.venv/bin/python3 -m pip freeze > requirements.txt # keep the list
```

In the script, name the Python. No `activate`:

```bash
.venv/bin/python3 average.py
```

Test it with an empty shell before you queue it:

```bash
env -i HOME="$HOME" PATH=/usr/bin:/bin bash job.sh
```

| You see | Do this |
|---|---|
| `No module named 'numpy'`, only in the job | write `.venv/bin/python3` in the script |
| `No module named pip` | make a venv and use its `pip` |
| `bad interpreter` | the environment was moved: rebuild it from `requirements.txt` |
| `module 'numpy' has no attribute` | rename your own `numpy.py` |

## 4. Threads or processes

| The work | Use |
|---|---|
| computes, in Python | `ProcessPoolExecutor` |
| waits (files, downloads) | `ThreadPoolExecutor` |
| many small tasks | processes, with `chunksize` |
| tiny tasks | a plain loop |

```python
import os                                        # to ask about CPUs
from concurrent.futures import ProcessPoolExecutor

if __name__ == "__main__":                       # needed for processes
    workers = os.process_cpu_count()             # what the job was given
    with ProcessPoolExecutor(workers) as pool:
        totals = list(pool.map(chain_steps, pieces))
```

Handing over one task cost about 0.05 thousandths of a second here. A task should be worth more than that.

## 5. Logs

```bash
# how many finished? compare it with how many you started
grep -l 'finished in' logs/*.log | wc -l
# who said nothing: no error and no finish
grep -LE 'finished in|ERROR' logs/*.log
# which errors, most common first
grep -h ERROR logs/*.log | sed 's/[0-9][0-9]*/N/g' | sort | uniq -c | sort -rn
# which machines did the silent ones run on?
grep -LE 'finished in|ERROR' logs/*.log | xargs head -qn1 |
    awk '{print $4}' | sort | uniq -c
```

| Letter | `grep` prints |
|---|---|
| `-l` | names of files that match |
| `-L` | names of files that don't |
| `-h` | lines, without the file names |
| `-i` | matches in upper or lower case |

> [!WARNING]
> `uniq` without `sort` gives wrong counts and no error.

**Why it works:** the story behind each part is one page: [modules](/fields/system-administration/first-week-on-a-cluster/environment-modules.md), [job script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md), [Python](/fields/system-administration/first-week-on-a-cluster/python-in-a-job.md), [threads or processes](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md), [logs](/fields/system-administration/first-week-on-a-cluster/two-hundred-logs.md).
