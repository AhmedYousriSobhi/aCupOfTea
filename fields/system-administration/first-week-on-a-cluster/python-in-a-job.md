---
id: python-in-a-job
title: "The Job That Only Worked From One Terminal: Python in a Job"
sidebar_label: "3. Python in a job"
order: 3
summary: The same script, submitted from two windows, works once and fails once. How Python finds its packages, what a virtual environment is, and the one line that fixes the job.
level: beginner
type: [concept, guide]
status: stable
domains: [software-engineering, systems-and-hpc]
tags: [programming, slurm, hpc]
relations:
  prerequisites: [first-job-script]
  related: [conda-101, python-classes]
echoes:
  environment: "a folder with its own python and its own packages, separate from every other"
story:
  hook: "the job that worked from one window and failed from the other"
  tell: "Same script, same folder, two minutes apart. She compared the files, and they were identical, because they were the same file."
  terms: [virtual environment, venv, pip, Python]
---
# The Job That Only Worked From One Terminal: Python in a Job

![Two terminal windows submit the same job.sh. The left window, where an environment is active, gets the average. The right one gets ModuleNotFoundError: No module named numpy.](images/fw-python-opening.svg)

Wednesday, 11:20, left window:

```text
$ sbatch job.sh
Submitted batch job 13
$ tail -1 slurm-13.out
average: 3.0
```

11:22, right window. Same folder. Same file.

```text
$ sbatch job.sh
Submitted batch job 14
$ tail -1 slurm-14.out
ModuleNotFoundError: No module named 'numpy'
```

She runs `diff` on the two scripts. It has nothing to say: there is only one script.

> Day 3 of [Amal's first week](/fields/system-administration/first-week-on-a-cluster/README.md). A short one: where Python looks for packages, what an environment is made of, and then we go back for the two windows. Amal is invented; the runs are real.

## Which Python was that?

You've seen this trick before: when something is found in one place and not in another, ask who is looking. Python can tell you itself.

```python
import sys                               # to ask Python where it lives
print("python:", sys.executable)         # which Python is running this?
import numpy as np                       # not part of Python itself
print("average:", np.mean([1, 2, 6]))    # the actual work
```

The first line of each output file, side by side:

```text
# job 13, the one that worked
python: /home/amal/plot/.venv/bin/python3
# job 14, the one that didn't
python: /usr/bin/python3
```

Two different Pythons. `job.sh` says `python3 average.py`, and *which* `python3` that is gets decided by a list of folders, `PATH`, searched from left to right. The two windows had different lists.

So what is that `.venv`?

## A folder with its own Python

On her laptop Amal types `pip install` and thinks no more about it. It's her laptop. Here, the first thing she tried on her new account was the same line, and the cluster wasn't having it:

```text
$ python3 -m pip install numpy
/usr/bin/python3: No module named pip
```

That's a kindness. The system's Python belongs to the system, and to everybody on it. One shared pile of packages means that your upgrade breaks somebody's thesis. So each project gets its own pile, a **virtual environment**:

```bash
# make an environment in the folder .venv
python3 -m venv .venv
# install into that one, and nowhere else
.venv/bin/python3 -m pip install numpy
```

It sounds like a small machine. It's a folder. Look inside, and there's almost nothing:

```text
$ ls -l .venv/bin/python3
.venv/bin/python3 -> /usr/bin/python3
$ cat .venv/pyvenv.cfg
home = /usr/bin
include-system-site-packages = false
version = 3.14.4
```

![python3 looks next to itself. The system python looks in the system's folders and finds no numpy. The python in .venv is only a link to the same program, but it finds pyvenv.cfg beside it, so it looks in .venv's site-packages, where numpy is.](images/fw-sc-venv.svg ':class=scrolly')

1. `/usr/bin/python3` looks for packages in the system's folders. No NumPy there.
2. `.venv/bin/python3` is a link to the very same program. No second Python was installed.
3. But it was started from `.venv`, and one folder up it finds a small file: `pyvenv.cfg`.
4. That file sends it to `.venv`'s own `site-packages`, the folder where `pip` put NumPy.

So the address you start Python from decides which packages it sees. That's the whole idea, and it's the answer to the two windows too.

## Back to the two windows

In the left window Amal had typed this in the morning, and forgotten it:

```bash
source .venv/bin/activate
```

**Activating** is the same edit a module makes: it puts `.venv/bin` at the front of `PATH`, for that one shell. From then on, `python3` means the one in `.venv`.

And `sbatch` is polite. By default it copies your shell's variables into the job, `PATH` included. The left window had the environment on, so the job got it as a gift. The right window hadn't, so it didn't.

The script never asked for an environment. It borrowed one, from whoever happened to be holding it.

☕ One line fixes it for good, and it isn't `activate`. Which part of the output above would you copy into the script?

## Say which Python you mean

Amal's first repair is the obvious one: she copies `source .venv/bin/activate` into the script. It works, and plenty of good scripts do it. But activating is a comfort for people who type. It saves you from writing a long path twenty times a day, and a script only writes it once. So she writes it:

```bash
#!/bin/bash
#SBATCH --time=00:02:00
.venv/bin/python3 average.py      # this Python, not "a" Python
```

No activation, nothing to forget. The Python documentation says it plainly: you don't need to activate an environment, the full path to its Python is enough. This job ran from both windows.

You can also test a script without the queue, by giving it an empty shell:

```bash
# env -i: start with no variables, except the two named here
env -i HOME="$HOME" PATH=/usr/bin:/bin bash job.sh
```

Amal's old `job.sh` failed here at once, with the same `No module named 'numpy'`. The new one passed. That's a two-second check for a mistake that otherwise costs you a turn in the queue. (`sbatch --export=NONE` asks Slurm for the same clean start.)

<details class="callout tip hint ari">
<summary>Ari's rule: if it needs you to have typed something first, it isn't a script yet</summary>

A job may start at 3 AM, sent by a colleague, from a window that has never heard of your morning. Everything it needs goes in the file: the modules, the environment, the folder.

</details>

## The folder is disposable, the list isn't

The next mail from the admins is about her quota. Too many files. Amal has written two short scripts since Monday, so she goes looking, and finds them: `.venv` holds 2,470 files and 79 MB, for one package.

It looks like something precious, so she puts it aside instead of deleting it. That's how she finds out that it can't be moved:

```text
# rename the environment, then use its pip
$ mv .venv old
$ old/bin/pip --version
old/bin/pip: /home/amal/plot/.venv/bin/python3: bad interpreter:
No such file or directory
```

The scripts inside remember their old address. So don't back an environment up, don't commit it to Git, and don't carry it to another machine. Keep the *list* of what was in it, and rebuild the folder whenever you like:

```bash
# write down what is installed, with versions
.venv/bin/python3 -m pip freeze > requirements.txt
# later, or on another machine: build it again from the list
python3 -m venv .venv
.venv/bin/python3 -m pip install -r requirements.txt
```

```text
$ cat requirements.txt
numpy==2.5.5
```

One line in Git instead of 2,470 files on a shared disk. And if you installed with [conda](/fields/libraries-frameworks-containers/101-conda.md), the same rule holds: name the environment's own Python in the script, and keep its list.

| You see | What happened | Do this |
|---|---|---|
| `No module named 'numpy'`, only in the job | the job got another Python | write `.venv/bin/python3` in the script |
| `No module named pip` | the system's Python has none | make a venv, use its own `pip` |
| `bad interpreter` | the environment was moved or renamed | rebuild it from `requirements.txt` |
| `module 'numpy' has no attribute ...` | a file of yours is called `numpy.py` | rename your file |

That last one is worth a smile until it's yours: Python looks in your script's own folder first.

> **If you keep one thing:** a job should name its Python. `python3` means "whoever is first today".

Her job runs from any window now. It's also using one core out of eight, so tomorrow she starts eight threads. [Nothing happens](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md), eight times as busily.

---

Run with Python 3.14.4, NumPy 2.5.5 and Slurm 25.11.2 on Ubuntu 26.04, in a container. Your cluster's Python may bring `pip` along, and some refuse to install outside an environment with `externally-managed-environment`, which is the same kindness in other words. Shebang surprises and Python's search path are in [Python Classes and Modules](/programming/python/python-classes.md).

## References

- [venv](https://docs.python.org/3.14/library/venv.html): what's in the folder, why activating is optional, why it can't be moved.
- [sbatch, `--export`](https://slurm.schedmd.com/sbatch.html): what a job takes from your shell.
- [pip freeze](https://pip.pypa.io/en/stable/cli/pip_freeze/) and [requirements files](https://pip.pypa.io/en/stable/reference/requirements-file-format/).
- [Externally managed environments](https://packaging.python.org/en/latest/specifications/externally-managed-environments/): why the system's Python says no.
