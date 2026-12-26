
# First Week on a Cluster


> You have an account, a prompt and a deadline. Nobody has told you why `gcc` is the wrong one, why your job ran eight times, or where the output went. This is that week, from the user's side of the login prompt.

Amal has one, too. On Friday at ten she shows her group two hundred results, and on Monday morning she can't get a single one. She has some code from Idris, who left in the summer. She has Rafi, who runs the machines and answers mails faster than you'd like. She has Noura at the next desk, who has made all of these mistakes already and remembers them fondly.

Every day something breaks that looked finished. Every day she learns to ask one better question. By Friday the questions are worth more than the answers, and that's what the five pages are about.

## The plan

![Five days, five questions. Monday, which one runs, about modules. Tuesday, copies or threads, about the job script. Wednesday, whose Python, about environments. Thursday, who waits for whom, about threads and processes. Friday, who said nothing, about 200 logs. Each takes nine to eleven minutes.](images/fw-week.svg)

About fifty minutes for all five, and nobody expects you to do them in one sitting. One a day is how Amal did it. The site keeps your place: the bar at the top of each page shows which day you're on, and "Continue" in the menu brings you back to the line where you stopped.

You don't need to learn anything by heart on the way. Whatever a page leans on is shown again where it's used, and when the week is over the [quick guide](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) holds all of it on one page. That's the one to bookmark.

**Already past Monday?** Each day stands on its own. If a job of yours prints everything eight times, start on Tuesday. If it only works from one window, that's Wednesday.

## Contents

| File | Description |
|------|-------------|
| [environment-modules](/fields/system-administration/first-week-on-a-cluster/environment-modules.md) | Monday: the compiler that was installed all along, and what `module load` really changes |
| [first-job-script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) | Tuesday: eight tasks or eight CPUs, what happens when you ask for too little, and the line Slurm ignores |
| [python-in-a-job](/fields/system-administration/first-week-on-a-cluster/python-in-a-job.md) | Wednesday: the job that only worked from one terminal, and what a virtual environment is made of |
| [threads-or-processes](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md) | Thursday: eight threads that saved nothing, and a pool slower than a loop, both measured |
| [two-hundred-logs](/fields/system-administration/first-week-on-a-cluster/two-hundred-logs.md) | Friday: 14 errors, 23 missing runs, and how to search for what isn't there |
| [quick-guide](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) | No story: the whole week as commands, tables and one job script to copy |

## Interactive labs

| Lab | What you can do |
|---|---|
| [Which gcc runs?](/fields/system-administration/first-week-on-a-cluster/environment-modules.md?id=try-it-which-gcc-runs) | Load and unload modules, watch the list your shell walks, and get out of the viewer trap |
| [Copies or threads?](/fields/system-administration/first-week-on-a-cluster/first-job-script.md?id=try-it-copies-or-threads) | Change the request of 13 real Slurm jobs and count the answers |
| [Pool or loop?](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md?id=try-it-pool-or-loop) | Race threads and processes against a plain loop, with recorded times |
| [Find the nine](/fields/system-administration/first-week-on-a-cluster/two-hundred-logs.md?id=try-it-find-the-nine) | Build a pipe one command at a time over 200 logs |

## How the pages were tested

Everything ran on one laptop, in one Ubuntu 26.04 container that played login node and compute node at once: Slurm 25.11.2 with eight CPUs, Lmod 8.7.60, GCC 13.4 to 15.2 and Python 3.14.4. The programs, scripts and logs are in [the code folder](/fields/system-administration/first-week-on-a-cluster/code/make-logs.py). The people are invented, and so is their cluster. What broke is real.

## Where to go next

| You want to | Read |
|---|---|
| know who decides when your job starts | [Slurm intro](/fields/schedulers/slurm-intro.md) and [Why is my job pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) |
| know how a finished job really ended | [Job forensics with sacct](/fields/schedulers/slurm-sacct-job-forensics.md) |
| see what a core does with all those threads | [Where parallelism lives](/programming/parallel-programming/where-parallelism-lives.md) |
| use more than one machine | [Your first MPI exchange](/programming/parallel-programming/mpi.md) |
| take the software with you | [Singularity](/fields/libraries-frameworks-containers/101-singularity.md) |

<!-- related-block -->
<div class="see-also">

**See also**

- [Chapter 1: Accessing the Command Line](/fields/system-administration/linux-basics/linux-administration/command-line.md) — Reach the command line from a text console or a desktop terminal, and get your bearings with ls and pwd.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [Sixteen Workers, Four Times Faster](/business/hpc-industry/102-hpc.md) — A gentler HPC introduction from a Coursera course: filesystems, supercomputer architecture, modules, Slurm jobs, memory models, parallelism and high throughput computing.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Eight Threads, Zero Seconds Saved: Python on Eight Cores](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md) — Eight Python threads take as long as a plain loop, eight processes are five times faster, and with tiny tasks the pool is over 1,400 times slower. When each one pays off, measured.
- [Fourteen Errors, Twenty-Three Missing Runs: Searching 200 Logs](/fields/system-administration/first-week-on-a-cluster/two-hundred-logs.md) — 200 jobs ran overnight, grep finds 14 errors, and 23 results are missing. How to question a pile of logs with grep, sort, uniq and awk, and why the most useful search looks for what isn't there.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) — Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.
- [The Compiler That Was Installed All Along: What module load Really Does](/fields/system-administration/first-week-on-a-cluster/environment-modules.md) — The admins say the new compiler is installed, the shell says it isn't, and both are right. What a module changes, why the last one loaded wins, and why a program can be found and still not start.
- [The Job That Only Worked From One Terminal: Python in a Job](/fields/system-administration/first-week-on-a-cluster/python-in-a-job.md) — The same script, submitted from two windows, works once and fails once. How Python finds its packages, what a virtual environment is, and the one line that fixes the job.
- [Your First Week on a Cluster, on One Page](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) — Quick guide: the module commands, one job script to copy, Python in a job, threads or processes, and the pipes that question a pile of logs. Commands and fixes only.

</div>
