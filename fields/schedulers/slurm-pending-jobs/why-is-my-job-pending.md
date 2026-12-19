---
id: slurm-pending-reasons
title: "Reading the Reason Column: Why Is My Slurm Job Pending?"
sidebar_label: "1. Reading the reason column"
order: 1
summary: What Slurm's common pending reasons mean, which ones fix themselves and which never will, what users can fix without an admin, and a small triage script tested against each reason.
level: beginner
type: [concept, guide]
domains: [systems-and-hpc, schedulers]
tags: [slurm, hpc]
labs: [pending-fate]
relations:
  related: [slurm-backfill-tuning, slurm-accounting-multi-tenancy]
echoes:
  partition: "a named group of nodes with its own rules, such as a maximum time limit; every job is submitted to one"
  reason: "Slurm's best single explanation of why a pending job is not running right now"
context:
  the-common-reasons-produced-on-purpose: "Lab: Slurm 23.11.4 · four CPU nodes in partition cpu, 2 CPUs each, 2-day MaxTime · one node in partition gpu"
  rejected-before-it-ever-queues: "Lab: Slurm 23.11.4 · four CPU nodes in partition cpu, 2 CPUs each, 2-day MaxTime · one node in partition gpu"
---

# Reading the Reason Column: Why Is My Slurm Job Pending?

> **Part 1 of [Why Is My Job Still Pending?](/fields/schedulers/slurm-pending-jobs/README.md)** By the end you'll read any pending job's reason in one look, know whether it will ever start, and have a script that tells users what to try before they open a ticket.

---

## Two days in the queue

![Terminal panel. A student, after two days, writes: the scheduler is broken. Their squeue shows the job still PD, pending.](images/pj1-ticket.svg ':class=story-sketch')

A PhD student submits a training job on Monday morning and checks on Wednesday. Still `PD`. They've watched other people's jobs start and finish around theirs. They open a ticket: "the scheduler is broken, my job isn't starting".

![Terminal panel. Dana, the admin, runs squeue with the reason format and reads PartitionTimeLimit. Her comment: the student asked for 3 days and the partition allows 2.](images/pj1-dana.svg ':class=story-sketch')

Dana, the admin, runs one command and sees `PartitionTimeLimit`. The student asked for three days on a partition whose limit is two. The job was never going to start, and Slurm said so from the first second, in a column nobody read.

<details class="callout note hint">
<summary>Quick hint: What is a partition?</summary>

A **partition** is a named group of nodes with its own rules, such as a maximum time limit. Every job is submitted to one, like picking a queue.

</details>

Most pending jobs are fine; they're just waiting. A few will wait forever. The reason column tells you which, if you know how to read it.

> [!NOTE]
> Lab: Slurm **23.11.4** with slurmdbd, four CPU nodes in partition `cpu` (2 CPUs each, 2-day `MaxTime`) and one node in partition `gpu`. Every reason below was produced on purpose and copied from the terminal. Reason names come from `squeue(1)`, section JOB REASON CODES.

Where does the reason live?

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

![Terminal strip. Three pending jobs in the cpu partition. Job 21 of carol, priority 10000, says Resources: it is first in line. Job 13 of bob and job 12 of alice say Priority: they are not first.](images/pj1-resources.svg)

Dana's next ticket asks why everyone says `Priority` and only one job says `Resources`. We filled the `cpu` partition, then submitted more jobs. This is the most misread line on any cluster:

```text
JOBID   USER        NAME PRIORITY                   REASON
   21  carol   carol-job    10000                Resources
   13    bob     bob-job     6000                 Priority
   12  alice  wants-2cpu     2000                 Priority
```

| Reason | Means |
| --- | --- |
| `Resources` | This job is **first in line** for the partition. It's waiting for nodes to free up |
| `Priority` | One or more jobs with higher priority are ahead of it in the same partition |

Only the top job in a partition shows `Resources`. Everyone behind it shows `Priority`, even when they'd fit the moment something frees up. So `Priority` doesn't mean "your priority is low"; it means "you're not first". (Alice submitted before bob and carol, and still sits behind both. That's fairshare, and it's [part 2](/fields/schedulers/slurm-pending-jobs/who-goes-first.md).)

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

A **QOS** (quality of service) is a named bundle of limits and priority that a job can run under. An **association** is a user's place inside an account; limits can sit on it. **GRES** means generic resources, such as GPUs, which Slurm counts like CPUs and memory.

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
An account or user limit. See it: sacctmgr show assoc where user=alice format=account,user,grptres,maxtres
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

The drills were run again on Slurm 26.05.5, on a throwaway cluster with four CPU nodes, one GPU node and accounting on, as alice and bob. The reasons `Resources`, `Priority`, `Dependency`, `DependencyNeverSatisfied`, `BeginTime`, `JobHeldUser` (priority 0), `PartitionTimeLimit` and `ReqNodeNotAvail` all appeared as described. The three rejections at `sbatch` use the same words, lowering a limit and releasing a hold exit 0 and move the job to `Priority`, and raising a limit is still refused with `Access/permission denied`. The `whypending` script ran as written, and an unknown job ID still prints `Invalid job id specified` with exit 1.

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
