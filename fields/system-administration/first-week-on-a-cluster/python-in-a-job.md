<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/first-week-on-a-cluster/">First Week on a Cluster</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/first-week-on-a-cluster/python-in-a-job">📍 Find in the palace</a></nav>

# The Job That Only Worked From One Terminal: Python in a Job

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 9 min read · Updated 26 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/programming">programming</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md)  ·  **Read next:** [Eight Threads, Zero Seconds Saved: Python on Eight Cores](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md)

</div>


![Two terminal windows submit the same job.sh. The left window, where an environment is active, gets the average. The right one gets ModuleNotFoundError: No module named numpy.](images/fw-python-opening.svg)

Two hundred runs will give Amal two hundred numbers, and nobody on Friday wants to look at two hundred numbers. Idris had a small Python script for that. It reads the numbers and prints the average. A few lines, it has worked for years, and she only has to put it in a job.

Wednesday, 11:20, left window:

```text
$ sbatch job.sh
Submitted batch job 13
$ tail -1 slurm-13.out
average: 3.0
```

Done, and it isn't even lunchtime. At 11:22 Noura wants to see it, so Amal does it again, in the window that happens to be open on the right:

```text
$ sbatch job.sh
Submitted batch job 14
$ tail -1 slurm-14.out
ModuleNotFoundError: No module named 'numpy'
```

Same folder. Same file. Two minutes apart. She does what you'd do, she compares the two scripts with `diff`, and it has nothing to say. Of course it hasn't. There's only one script.

> Day 3 of [Amal's first week](/fields/system-administration/first-week-on-a-cluster/README.md). A shorter one, with one mystery in it: what's different about the right-hand window? On the way there you'll see what a Python environment is made of, and it's less than you think. The people are invented; the runs are real.

## Ask the one who was there

When two runs of the same thing disagree, the temptation is to run it a third time. Amal does, from the left window. It works. From the right. It fails. So it isn't luck, it's the window, and no amount of staring at `job.sh` will show it.

On Monday she lost an hour because she asked "is it installed?" when the question was "which one do I get?". It can't be that again. But it costs nothing to check, because Python will tell you about itself if you let it. Her copy of the script, cut down here to three numbers, has a line at the top for exactly this:

```python
import sys                               # to ask Python where it lives
print("python:", sys.executable)         # which Python is running this?
import numpy as np                       # not part of Python itself
print("average:", np.mean([1, 2, 6]))    # the actual work
```

Now she reads the *first* line of each output file, instead of the last:

```text
# job 13, the one that worked
python: /home/amal/plot/.venv/bin/python3
# job 14, the one that didn't
python: /usr/bin/python3
```

It's that again.

Two jobs, two different Pythons. The script says `python3 average.py`, and which `python3` that is gets settled by `PATH`, the list of folders the shell walks from left to right. The two windows had different lists. One of them leads to a Python that has NumPy, and the other to one that has never heard of it.

That explains the error. It doesn't explain what `.venv` is, or how it got onto one list and not onto the other. She has a vague memory of making it, on Monday, in a hurry.

## A folder that pretends to be a Python

It was one of the first things she did on her new account. She typed the line she types on her laptop, and the cluster wasn't having it:

```text
$ python3 -m pip install numpy
/usr/bin/python3: No module named pip
```

It looks like a broken Python. It's a careful one. The system's Python belongs to the system, and forty people lean on it. If everyone could add packages to it, your Tuesday upgrade would break somebody's thesis on Wednesday, and neither of you would ever find out why.

So the packages don't go there. Each project gets a pile of its own, called a **virtual <span class="echo" tabindex="0" data-echo="a folder with its own python and its own packages, separate from every other">environment</span>**:

```bash
# make an environment in the folder .venv
python3 -m venv .venv
# install into that one, and nowhere else
.venv/bin/python3 -m pip install numpy
```

She'd copied those two lines from somewhere, they worked, and she'd moved on. The name had left her with a picture of something large, a little machine inside the machine. Today she looks inside for the first time:

```text
$ ls -l .venv/bin/python3
.venv/bin/python3 -> /usr/bin/python3
$ cat .venv/pyvenv.cfg
home = /usr/bin
include-system-site-packages = false
version = 3.14.4
```

There's no second Python in there. It's a *link* to the same old one, and a text file with a few lines. That's all the magic there is, and it's worth seeing how so little can do the job:

![python3 looks next to itself. The system python looks in the system's folders and finds no numpy. The python in .venv is only a link to the same program, but it finds pyvenv.cfg beside it, so it looks in .venv's site-packages, where numpy is.](images/fw-sc-venv.svg ':class=scrolly')

1. `/usr/bin/python3` looks for packages in the system's folders. No NumPy there.
2. `.venv/bin/python3` is a link to the very same program. No second Python was installed.
3. But it was started from `.venv`, and one folder up it finds a small file: `pyvenv.cfg`.
4. That file sends it to `.venv`'s own `site-packages`, the folder where `pip` put NumPy.

The same program, reached by two addresses, and the address decides which packages it sees. So the question about the two windows gets very small: how did the left one end up using the other address?

## What the left window was holding

She scrolls up in the left window. Past job 13, past the coffee, up to nine in the morning. And there it is, typed by somebody who has been thinking about something else ever since:

```bash
source .venv/bin/activate
```

**Activating** an <span class="echo" tabindex="0" data-echo="a folder with its own python and its own packages, separate from every other">environment</span> is Monday's trick under another name. It puts `.venv/bin` at the front of `PATH`, for that one shell. From then on, in that window, `python3` means the one in `.venv`.

But the job doesn't run in that window. It doesn't even run on that machine. So why would it care?

Because `sbatch` is polite. When you submit a job, it packs up your shell's variables and takes them along, `PATH` included, in case you need them. The left window had the <span class="echo" tabindex="0" data-echo="a folder with its own python and its own packages, separate from every other">environment</span> switched on, so job 13 got it as a present. The right window hadn't, so job 14 didn't, and nobody mentioned it either time.

The script never asked for an <span class="echo" tabindex="0" data-echo="a folder with its own python and its own packages, separate from every other">environment</span>. It had been borrowing one all morning, from whoever was holding it. And if she'd started Thursday's runs from the left window, everything would have worked, and she'd have found out in March.

☕ One line fixes it for good, and it isn't `activate`. Which part of the output above would you copy into the script?

## Say which Python you mean

Amal's first repair is the obvious one: she copies `source .venv/bin/activate` into the script. It works, and plenty of good scripts do it. Then she looks at it again. Activating is a comfort for people who type. It saves you from writing a long path twenty times a day. A script only writes it once.

So why not write it?

```bash
#!/bin/bash
#SBATCH --time=00:02:00
.venv/bin/python3 average.py      # this Python, not "a" Python
```

One address instead of a hope. The Python documentation says the same thing plainly: you don't need to activate an environment, the full path to its Python is enough. She submits it from the left window, then from the right. Two averages.

Still, that's two windows, and the world is full of windows. What she'd like is a way to ask "does this script stand on its own?" without waiting in a queue for the answer. There is one. You give the script a shell with nothing in it:

```bash
# env -i: start with no variables, except the two named here
env -i HOME="$HOME" PATH=/usr/bin:/bin bash job.sh
```

The old `job.sh` falls over at once, `No module named 'numpy'`, in two seconds, at her own desk. The new one doesn't notice. From today every script of hers has to pass this before it's allowed near Slurm. (`sbatch --export=NONE` asks Slurm for the same clean start.)

<details class="callout tip hint ari">
<summary>Ari's rule: if it needs you to have typed something first, it isn't a script yet</summary>

A job may start at 3 AM, sent by a colleague, from a window that has never heard of your morning. Everything it needs goes in the file: the modules, the environment, the folder.

</details>

That could have been the end of Wednesday. Then the mail came.

## 2,470 files for one average

It's automatic, and it isn't friendly: her home folder has too many files in it. Amal has written about eight files since Monday, so she goes looking for the others, and finds them all in one place. `.venv`. 2,470 files, 79 MB, to compute an average.

It looks like something precious. You don't throw away 79 MB that you don't understand, so she does the careful thing, and puts it aside under another name:

```text
# rename the environment, then use its pip
$ mv .venv old
$ old/bin/pip --version
old/bin/pip: /home/amal/plot/.venv/bin/python3: bad interpreter:
No such file or directory
```

And breaks it. The scripts inside have their own address written into them, the old one, and nobody told them they'd moved. An environment can't be renamed, or copied to a colleague, or carried to another cluster. It only works where it was born.

That sounds like a weakness until you turn it round. The folder isn't the precious part. What's precious is *knowing what was in it*, and that's one short list:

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

One line in Git, instead of 2,470 files on a shared disk. Lose the folder, and you're a minute away from a new one. (If you use [conda](/fields/libraries-frameworks-containers/101-conda.md), the same rule holds: name the environment's own Python in the script, and keep its list.)

By the evening she has met most of the family. For the day you meet them:

| You see | What happened | Do this |
|---|---|---|
| `No module named 'numpy'`, only in the job | the job got another Python | write `.venv/bin/python3` in the script |
| `No module named pip` | the system's Python has none | make a venv, use its own `pip` |
| `bad interpreter` | the environment was moved or renamed | rebuild it from `requirements.txt` |
| `module 'numpy' has no attribute ...` | a file of yours is called `numpy.py` | rename your file |

The last one is Noura's. She once called a test file `numpy.py`, and Python looks in your script's own folder first. She lost an afternoon to it, two years ago, and still tells the story well.

> **If you keep one thing:** a job should name its Python. `python3` means "whoever is first today".

So the average works from any window, at any hour, with or without Amal. She's in a good mood, and the good mood gives her an idea. If C went from twelve seconds to two with eight threads, Python can do that too, can't it? Tomorrow she starts eight threads. [Nothing happens](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md), eight times as busily.

---

Run with Python 3.14.4, NumPy 2.5.5 and Slurm 25.11.2 on Ubuntu 26.04, in a container. Your cluster's Python may bring `pip` along, and some refuse to install outside an environment with `externally-managed-environment`, which is the same kindness in other words. Shebang surprises and Python's search path are in [Python Classes and Modules](/programming/python/python-classes.md).

## References

- [venv](https://docs.python.org/3.14/library/venv.html): what's in the folder, why activating is optional, why it can't be moved.
- [sbatch, `--export`](https://slurm.schedmd.com/sbatch.html): what a job takes from your shell.
- [pip freeze](https://pip.pypa.io/en/stable/cli/pip_freeze/) and [requirements files](https://pip.pypa.io/en/stable/reference/requirements-file-format/).
- [Externally managed environments](https://packaging.python.org/en/latest/specifications/externally-managed-environments/): why the system's Python says no.

<!-- related-block -->
<div class="see-also">

**See also**

- [Packages - Conda](/fields/libraries-frameworks-containers/101-conda.md) — Conda basics: creating, listing, removing and sharing environments, plus channels and the .condarc configuration file.
- [Python Classes and Modules](/programming/python/python-classes.md) — Imports and the file you should not call random.py, then classes: shared and own attributes, properties, inheritance and two parents at once.
- [Your First Week on a Cluster, on One Page](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) — Quick guide: the module commands, one job script to copy, Python in a job, threads or processes, and the pipes that question a pile of logs. Commands and fixes only.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) — Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.
- [Your First Week on a Cluster, on One Page](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) — Quick guide: the module commands, one job script to copy, Python in a job, threads or processes, and the pipes that question a pile of logs. Commands and fixes only.

</div>
