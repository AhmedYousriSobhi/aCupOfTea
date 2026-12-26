
<div class="ctx-data" hidden data-section="the-common-reasons-produced-on-purpose" data-text="Lab: Slurm 23.11.4 · four CPU nodes in partition cpu, 2 CPUs each, 2-day MaxTime · one node in partition gpu"></div>
<div class="ctx-data" hidden data-section="rejected-before-it-ever-queues" data-text="Lab: Slurm 23.11.4 · four CPU nodes in partition cpu, 2 CPUs each, 2-day MaxTime · one node in partition gpu"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-pending-jobs/">Why Is My Job Still Pending?</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-pending-jobs/why-is-my-job-pending">📍 Find in the palace</a></nav>

# Reading the Reason Column: Why Is My Slurm Job Pending?

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 10 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="lab-line">Interactive lab: <a href="#/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending?id=try-it-will-this-job-ever-start">Will this job ever start?</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [Who Goes First: Slurm's Priority Number, Taken Apart](/fields/schedulers/slurm-pending-jobs/who-goes-first.md), [Limits That Wait Forever: QOS and Account Limits in Practice](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md)

</div>


> **Part 1 of [Why Is My Job Still Pending?](/fields/schedulers/slurm-pending-jobs/README.md)** By the end you'll read any pending job's <span class="echo" tabindex="0" data-echo="Slurm&#x27;s best single explanation of why a pending job is not running right now">reason</span> in one look, know whether it will ever start, and have a script that tells users what to try before they open a ticket.

---

## Two days in the queue

![Terminal panel. A student, after two days, writes: the scheduler is broken. Their squeue shows the job still PD, pending.](images/pj1-ticket.svg ':class=story-sketch')

A PhD student submits a training job on Monday morning and checks on Wednesday. Still `PD`. They've watched other people's jobs start and finish around theirs. They open a ticket: "the scheduler is broken, my job isn't starting".

![Terminal panel. Dana, the admin, runs squeue with the reason format and reads PartitionTimeLimit. Her comment: the student asked for 3 days and the partition allows 2.](images/pj1-dana.svg ':class=story-sketch')

Dana, the admin, runs one command and sees `PartitionTimeLimit`. The student asked for three days on a <span class="echo" tabindex="0" data-echo="a named group of nodes with its own rules, such as a maximum time limit; every job is submitted to one">partition</span> whose limit is two. The job was never going to start, and Slurm said so from the first second, in a column nobody read.

<details class="callout note hint">
<summary>Quick hint: What is a partition?</summary>

A **partition** is a named group of nodes with its own rules, such as a maximum time limit. Every job is submitted to one, like picking a queue.

</details>

Most pending jobs are fine; they're just waiting. A few will wait forever. The <span class="echo" tabindex="0" data-echo="Slurm&#x27;s best single explanation of why a pending job is not running right now">reason</span> column tells you which, if you know how to read it.

> [!NOTE]
> Lab: Slurm **23.11.4** with slurmdbd, four [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") nodes in <span class="echo" tabindex="0" data-echo="a named group of nodes with its own rules, such as a maximum time limit; every job is submitted to one">partition</span> `cpu` (2 CPUs each, 2-day `MaxTime`) and one node in partition `gpu`. Every <span class="echo" tabindex="0" data-echo="Slurm&#x27;s best single explanation of why a pending job is not running right now">reason</span> below was produced on purpose and copied from the terminal. Reason names come from `squeue(1)`, section JOB REASON CODES.

Where does the <span class="echo" tabindex="0" data-echo="Slurm&#x27;s best single explanation of why a pending job is not running right now">reason</span> live?

---

## Where the reason lives

![Terminal strip. Three ways to see a pending job's reason: squeue with the reason column, scontrol show job piped through grep for Reason, and squeue with the start option for the estimated start.](images/pj1-where.svg)

Slurm records one **reason** for every pending job: its best single explanation of why that job isn't running *right now*. Three ways to see it:

```bash
squeue -u $USER -t PD -o "%.8i %.12j %.8Q %.24r"     # id, name, priority, reason
# the full job record, cut down to the Reason=... part
scontrol show job <jobid> | grep -o 'Reason=[^ ]*'
squeue --start -j <jobid>                              # estimated start, if Slurm has one
```

The default `squeue` output puts the reason in the last column, in brackets, as `NODELIST(REASON)`. Easy to miss when you're looking for a node list.

Is every pending job waiting for resources? Only one says `Resources`.

---

## Only one job says Resources

![Terminal strip. Three pending jobs in the cpu partition. Job 21 of carol, priority 10000, says Resources: it is first in line. Job 13 of bob and job 12 of laila say Priority: they are not first.](images/pj1-resources.svg)

Dana's next ticket asks why everyone says `Priority` and only one job says `Resources`. We filled the `cpu` <span class="echo" tabindex="0" data-echo="a named group of nodes with its own rules, such as a maximum time limit; every job is submitted to one">partition</span>, then submitted more jobs. This is the most misread line on any cluster:

```text
JOBID   USER        NAME PRIORITY                   REASON
   21  carol   carol-job    10000                Resources
   13    bob     bob-job     6000                 Priority
   12  laila  wants-2cpu     2000                 Priority
```

| Reason | Means |
| --- | --- |
| `Resources` | This job is **first in line** for the partition. It's waiting for nodes to free up |
| `Priority` | One or more jobs with higher priority are ahead of it in the same partition |

Only the top job in a <span class="echo" tabindex="0" data-echo="a named group of nodes with its own rules, such as a maximum time limit; every job is submitted to one">partition</span> shows `Resources`. Everyone behind it shows `Priority`, even when they'd fit the moment something frees up. So `Priority` doesn't mean "your priority is low"; it means "you're not first". (Laila submitted before bob and carol, and still sits behind both. That's fairshare, and it's [part 2](/fields/schedulers/slurm-pending-jobs/who-goes-first.md).)

Smaller jobs behind the queue can still start early, through the backfill scheduler, if they fit in a gap without delaying the top job. See [backfill tuning](/fields/schedulers/slurm-backfill-tuning.md).

Now the common reasons, produced on purpose.

---

## The common reasons, produced on purpose

![Terminal map of the common pending reasons by fate. Starts by itself: Resources, Priority, Dependency, BeginTime. Never, without a fix: DependencyNeverSatisfied, JobHeldUser, PartitionTimeLimit. Depends on others: ReqNodeNotAvail, QOSMaxGRESPerUser, AssocGrpGRES.](images/pj1-fates.svg)

Every reason below was produced on purpose. They fall into three groups by what happens next, so read the group first and the reason second:

### These start by themselves

| Reason | What it means and what to do |
| --- | --- |
| `Resources` | the partition is full. Wait; `squeue --start` gives an estimate. |
| `Priority` | behind other jobs. Wait; [Part 2](/fields/schedulers/slurm-pending-jobs/who-goes-first.md) explains the order. |
| `Dependency` | `--dependency=afterok:12`, and job 12 is still pending. It starts when 12 succeeds. Wait. |
| `BeginTime` | `--begin=now+2hours`. It starts at that time. Do nothing, or `scontrol update jobid=<id> starttime=now`. |

### These never start without a fix

| Reason | What it means and what to do |
| --- | --- |
| `DependencyNeverSatisfied` | `afterok` on a job that exited 3. Fix: `scancel` it and resubmit. |
| `JobHeldUser` | `sbatch -H`. Fix: `scontrol release <id>`. |
| `PartitionTimeLimit` | `-t 3-00:00:00` on a 2-day partition. Fix: lower the time limit. |

### These depend on something else

<details class="callout note hint">
<summary>Quick hint: QOS, association and GRES</summary>

A **[QOS](/references/glossary?id=qos "Quality of Service: Slurm's spelling of QoS: a named set of limits and priorities attached to jobs.")** (quality of service) is a named bundle of limits and priority that a job can run under. An **association** is a user's place inside an account; limits can sit on it. **[GRES](/references/glossary?id=gres "Generic RESource: Slurm's way of describing things other than CPUs and memory, such as GPUs, that a job can ask for.")** means generic resources, such as GPUs, which Slurm counts like CPUs and memory.

</details>

| Reason | What it means and what to do |
| --- | --- |
| `ReqNodeNotAvail, Unavail` | `-w cn004` while cn004 was drained. It starts only when the node returns. Fix: drop the `-w`, or ask why it's drained: `sinfo -R`. |
| `QOSMaxGRESPerUser` | more GPUs than the QOS allows per user. It depends; see [part 3](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md). Fix: wait for your other jobs, or ask less. |
| `AssocGrpGRES` | the account's GPU limit was reached. It starts when the account's other jobs end. Fix: wait, or talk to your group. |

The three in the *never* group are the ones that generate tickets. Nothing about the cluster will change their fate. `PartitionTimeLimit` is the sneakiest: by default Slurm accepts the job and lets it wait. (`EnforcePartLimits` in `slurm.conf` makes it reject such jobs at submission instead.)

`JobHeldUser` showed priority `0` in our lab. A held job isn't considered at all.

### Try it: Will this job ever start?

> **What it shows:** pick a job by what the user did, guess whether it starts by itself, never starts alone or depends on something else, then read the real reason; a dial shows what happens when you ask for more time than the partition allows.
> **Start with:** Experiment 1 (the 3-day job on a 2-day partition).

[Will this job ever start? lab](/fields/schedulers/labs/pending-fate.html#embed ':ignore')

<details>
<summary>No lab here? One round, written out</summary>

**The 3-day job.** The user asked for `-t 3-00:00:00` on a partition whose limit is 2 days. Guess: never starts alone. The record reads `PD PartitionTimeLimit`. Slurm accepted the job and lets it wait; the fix is to lower the time limit.

**The `-H` job.** The user submitted with `sbatch -H`. Guess: never starts alone. The reason is `JobHeldUser`; only `scontrol release <id>` gives it a turn.

**The full partition.** Guess: starts by itself. The reason is `Resources` if it is first in line, `Priority` if not.

</details>

<details class="callout tip hint ari">
<summary>Ari's rule: read the reason before you wait</summary>

Check the reason first. If it is one of the three that never clear (`DependencyNeverSatisfied`, `JobHeldUser`, `PartitionTimeLimit`), waiting longer will not help.

</details>

Some jobs are rejected before they ever queue.

---

## Rejected before it ever queues

![Terminal strip. Two submissions that sbatch refuses at once. A request of 64G memory on 3 GB nodes: Memory specification can not be satisfied. An account the user is not in: Invalid account or account/partition combination specified.](images/pj1-rejected.svg)

The easiest tickets are the ones Dana never gets. Some mistakes never get as far as a reason. `sbatch` refuses them and prints why. From the same lab:

| What we asked | What `sbatch` said |
| --- | --- |
| `--mem=64G` on nodes with 3 GB configured | `Memory specification can not be satisfied` / `Requested node configuration is not available` |
| `-A chem` by a user who isn't in that account | `Invalid account or account/partition combination specified` |
| `--dependency=afternotok:999999` (no such job) | `Job dependency problem` |

These are the good failures: immediate, specific, and impossible to miss.

And some problems users can fix themselves.

---

## What users can fix themselves

![Terminal strip. A user lowering a pending job from 3 days to 1 day is allowed. Raising a job to 3 days is refused with: Access/permission denied for job 12. Smaller or later is fine; bigger needs an admin.](images/pj1-fixit.svg)

Several fixes don't need an admin. A user can update their own pending job, as long as the change makes it *smaller* or *later*:

```bash
scontrol update jobid=14 timelimit=1-00:00:00   # 3 days -> 1 day: allowed
scontrol release 18                              # their own hold: allowed
```

Both ran as the job's owner in the lab, exit 0, and both jobs moved to `Priority`. Asking for *more* is refused:

```text
# try to raise the limit of job 12 to 3 days as a normal user
$ scontrol update jobid=12 timelimit=3-00:00:00
Access/permission denied for job 12
```

Only an operator or admin can raise a limit. That's on purpose: otherwise a user could submit a short job to get backfilled, then extend it.

For admins: a triage script, and the bug we found in it.

---

## A triage script, and the bug we found in it

![Terminal strip. The whypending script run on job 56 prints the partition, the priority and the reason PartitionTimeLimit, then says what to try: the time limit is above the partition maximum, lower it with scontrol update.](images/pj1-script.svg)

Most of the tickets above have the same answer, so put the answer next to the question. This script takes a job ID, reads the reason, and prints what to try. Save it as `/usr/local/bin/whypending` on login nodes:

```bash
#!/usr/bin/env bash
# whypending JOBID - explain why a pending Slurm job is waiting, and what to try.
# stop on any error, any unset variable and any failed pipe stage
set -euo pipefail
# the one argument is the job ID; print usage if it is missing
job=${1:?usage: whypending JOBID}
# ask squeue for: state | partition | priority | reason
line=$(squeue -h -j "$job" -o "%T|%P|%Q|%r") || exit 1
# split that line into four variables
IFS='|' read -r state part prio reason <<<"$line"
# nothing to explain if the job is not pending any more
if [ "$state" != "PENDING" ]; then echo "job $job is $state, not pending"; exit 0; fi
# Ahead = higher priority, or equal priority and submitted earlier (lower job ID).
ahead=$(squeue -h -t PD -p "$part" -o "%Q %i" | awk -v p="$prio" -v j="$job" '$1 > p || ($1 == p && $2 < j)' | wc -l)
# say where the job is and why it waits
echo "job $job: pending in partition $part, priority $prio, reason: $reason"
# then one line of advice per reason (squeue(1) lists them all)
case "$reason" in
  Resources)                echo "First in line for $part. Waiting for nodes to free up. Estimate: squeue --start -j $job" ;;
  Priority)                 echo "$ahead pending job(s) in $part are ahead of it. Breakdown: sprio -j $job" ;;
  Dependency)               echo "Waiting for another job to finish: scontrol show job $job | grep -o 'Dependency=[^ ]*'" ;;
  DependencyNeverSatisfied) echo "The job it depends on ended the wrong way. This job will never start: scancel $job" ;;
  ReqNodeNotAvail*)         echo "A node it needs is down, drained or reserved. Check: sinfo -R" ;;
  PartitionTimeLimit)       echo "Time limit is above the partition's MaxTime. Lower it: scontrol update jobid=$job timelimit=<shorter>" ;;
  BeginTime)                echo "Asked not to start before a set time: scontrol show job $job | grep -o 'StartTime=[^ ]*'" ;;
  JobHeld*)                 echo "Held. Release it: scontrol release $job" ;;
  QOS*)                     echo "A QOS limit. See it: sacctmgr show qos format=name,maxtrespu,grptres,maxwall" ;;
  Assoc*)                   echo "An account or user limit. See it: sacctmgr show assoc where user=$(squeue -h -j "$job" -o %u) format=account,user,grptres,maxtres" ;;
  *)                        echo "Look this reason up in squeue(1), section JOB REASON CODES." ;;
esac
```

We ran it against every reason above. A few of the answers:

```text
job 55: pending in partition cpu, priority 2000, reason: DependencyNeverSatisfied
The job it depends on ended the wrong way. This job will never start: scancel 55

job 56: pending in partition cpu, priority 2000, reason: PartitionTimeLimit
Time limit is above the partition's MaxTime. Lower it: scontrol update jobid=56 timelimit=<shorter>

job 59: pending in partition gpu, priority 2000, reason: AssocGrpGRES
An account or user limit. See it: sacctmgr show assoc where user=laila format=account,user,grptres,maxtres
```

An unknown job ID prints Slurm's own `Invalid job id specified` and exits 1.

The bug: the first version counted only jobs with **higher** priority as "ahead". Two jobs from the same user had the same priority (2000), and the second one was told:

```text
0 pending job(s) in cpu have higher priority. Breakdown: sprio -j 60
```

True, and useless: it was second in line. Slurm breaks priority ties by submission order, so the count now includes equal-priority jobs with a lower job ID. Retested: the first job said `First in line`, the second `1 pending job(s) in cpu are ahead of it`.

> [!TIP]
> The script uses only `squeue`, so any user can run it on their own jobs. It doesn't need accounting access.

---

## Version notes

The drills were run again on Slurm 26.05.5, on a throwaway cluster with four CPU nodes, one [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") node and accounting on, as laila and bob. The reasons `Resources`, `Priority`, `Dependency`, `DependencyNeverSatisfied`, `BeginTime`, `JobHeldUser` (priority 0), `PartitionTimeLimit` and `ReqNodeNotAvail` all appeared as described. The three rejections at `sbatch` use the same words, lowering a limit and releasing a hold exit 0 and move the job to `Priority`, and raising a limit is still refused with `Access/permission denied`. The `whypending` script ran as written, and an unknown job ID still prints `Invalid job id specified` with exit 1.

One difference. A job pinned with `-w cn004` to a **drained** node showed `ReqNodeNotAvail, May be reserved for other job`, in a busy queue and on an empty one, where the table above says `ReqNodeNotAvail, Unavail`. A node marked `down` was not tried successfully (the state stayed `drain`), so the cause of the wording is not known.

A test-cluster tip: give every drill job `--mem=1G`. Without `--mem`, one job there took all the memory of its node, and the next job waited on `Resources` although CPUs and GPUs were free.

---

## Back to the two days

![Terminal strip. The student runs whypending, lowers the time limit with scontrol update, and the job now reads PD Priority: it only waits in line.](images/pj1-back.svg)

Run Monday again with this page on the wiki. The student submits, sees `PD`, runs `whypending`, and reads: "Time limit is above the partition's MaxTime. Lower it." One `scontrol update` later, the job is `Priority`, then `Resources`, and it's running before lunch. No ticket, two days saved.

And when the reason *is* `Priority`, the script says how many jobs are ahead and points at `sprio`. That's the right question for part 2: not "is the scheduler broken" but "why are those jobs ahead of mine".

**Takeaway:** `Resources` means first in line and `Priority` means not first; check for the three reasons that never clear (`DependencyNeverSatisfied`, held jobs, `PartitionTimeLimit`) before waiting any longer.

**Next:** [Part 2, Who Goes First](/fields/schedulers/slurm-pending-jobs/who-goes-first.md), opens up the priority number.

---

## References

- [squeue(1)](https://slurm.schedmd.com/squeue.html): output format codes (`%r`, `%Q`), `--start`, and the JOB REASON CODES section.
- [Slurm: Resource Limits](https://slurm.schedmd.com/resource_limits.html): the limit-related reasons and how they're enforced.
- [scontrol(1)](https://slurm.schedmd.com/scontrol.html): `update jobid=... timelimit=`, `release`, and what users may change.
- [sbatch(1)](https://slurm.schedmd.com/sbatch.html): `--dependency`, `--begin`, `-H`, `-w`.
- [slurm.conf(5): EnforcePartLimits](https://slurm.schedmd.com/slurm.conf.html#OPT_EnforcePartLimits): rejecting jobs that exceed partition limits at submission.
- [Backfill tuning](/fields/schedulers/slurm-backfill-tuning.md): how jobs behind the queue can still start early.

<!-- related-block -->
<div class="see-also">

**See also**

- [Autopsy of a Job: Reading sacct Like a Coroner](/fields/schedulers/slurm-sacct-job-forensics.md) — How to find out what happened to a job that has gone, with sacct states, exit codes (exit:signal), requeued runs, useful fields, and the neighbors scontrol, sstat and sreport.
- [Backfill Tuning: The Planner That Can Only See One Day Ahead](/fields/schedulers/slurm-backfill-tuning.md) — Slurm backfill relies on accurate time limits. A 1-day bf_window hides 7-day jobs, causing squeue drift. Use sdiag to tune bf_window, bf_resolution, bf_max_job_test, and bf_max_time.
- [Calling Dibs on Nodes: Reservations, Maintenance Windows and the Job That Fit](/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance.md) — How to block nodes ahead of time with scontrol reservations, what happens to jobs that fit before the window and jobs that do not, and what users see while it is open.
- [Find Out Why a Slurm Job Is Pending](/fields/schedulers/slurm-pending-jobs/quick-guide.md) — Read the reason column, tell waiting from never-starting, see the priority breakdown and roll out a QOS limit safely.
- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them](/fields/schedulers/slurm-accounting-multi-tenancy.md) — How slurmctld, slurmd, slurmdbd and sacctmgr split the work of multi-tenant accounting, why limits you set can silently do nothing, and how associations, TRES limits, QOS and fairshare fit together.
- [The Cluster That Worked Perfectly and Remembered Nothing: a Two-Minute Slurm Smoke Test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md) — A six-check, two-minute Slurm smoke test (MUNGE, controller, nodes, srun, sbatch, sacct) as one script with three outcomes, tested against four injected failures and a busy cluster.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Before the Tea Goes Cold: One Ticket, Seven Causes](/fields/schedulers/before-the-tea-goes-cold.md) — A small Slurm cluster in your browser. The same ticket hides seven different causes, every command cools your tea, and the debrief shows what you knew before you touched anything.
- [Calling Dibs on Nodes: Reservations, Maintenance Windows and the Job That Fit](/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance.md) — How to block nodes ahead of time with scontrol reservations, what happens to jobs that fit before the window and jobs that do not, and what users see while it is open.
- [Find Out Why a Slurm Job Is Pending](/fields/schedulers/slurm-pending-jobs/quick-guide.md) — Read the reason column, tell waiting from never-starting, see the priority breakdown and roll out a QOS limit safely.
- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [Limits That Wait Forever: QOS and Account Limits in Practice](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md) — How Slurm QOS and account GPU limits behave on a real queue - the job that never runs, the second QOS that slips past a cap, partition QOS, DenyOnLimit, and live usage via assoc_mgr.
- [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) — Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.
- and 1 more

</div>
