
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-pending-jobs/">Why Is My Job Still Pending?</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-pending-jobs/quick-guide">📍 Find in the palace</a></nav>

# Find Out Why a Slurm Job Is Pending

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 5 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/quick">quick</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> **Quick guide for** the [Why is my job still pending series](/fields/schedulers/slurm-pending-jobs/README.md).
> Use it when a user asks why a job has not started. You end knowing whether to wait, fix the job, or change a limit.

## Before you start

- A job ID, and `squeue`, `sprio`, `sshare` and `sacctmgr` on your path.
- Admin rights for `sacctmgr`. A user can lower a time limit or release their own hold, but cannot raise a limit.

---

## Steps

1. Read the reason.

   ```bash
   # my pending jobs (-u user, -t PD state); columns: id, name, priority,
   # reason
   squeue -u $USER -t PD -o "%.8i %.12j %.8Q %.24r"
   # just the Reason= word from the job record (-o: matched text only)
   scontrol show job <jobid> | grep -o 'Reason=[^ ]*'
   # Slurm's estimated start time for this job
   squeue --start -j <jobid>
   ```

   **Expect:** a reason such as `Resources` or `Priority`.
   **If not:** the job is not pending, so check its state.

2. Decide: wait or act. Use the table below.
   **Expect:** `Resources` means first in line, `Priority` means someone is ahead.
   **If not:** look up the reason in `squeue(1)`, section JOB REASON CODES.

3. If it is `Priority`, see why.

   ```bash
   # each pending job's priority split into parts: total, age, fairshare, QOS
   sprio -o "%.6i %.6u %.9Y %.6A %.9F %.6Q"
   # fairshare table (-a: all users; -o: shares, usage, resulting score)
   sshare -a -o account,user,rawshares,rawusage,effectvusage,fairshare
   ```

   **Expect:** priority split into age, fairshare and [QOS](/references/glossary?id=qos "Quality of Service: Slurm's spelling of QoS: a named set of limits and priorities attached to jobs.") columns.
   **If not:** every weight defaults to 0, so a column of zeros means the factor is off.

4. If it is a limit (`QOS...` or `Assoc...`), read the live numbers.

   ```bash
   # what slurmctld has cached about this QOS
   scontrol show assoc_mgr flags=qos qos=gpu-normal
   # the same for the physics account's associations
   scontrol show assoc_mgr flags=assoc accounts=physics
   ```

   **Expect:** current use against the limit, such as `gres/gpu=2(2)`.
   **If not:** the limit is on the account, not the QOS.

---

## Wait or act

| Reason | Starts by itself? | Fix |
|---|---|---|
| `Resources`, `Priority` | Yes | Wait. `squeue --start` gives an estimate |
| `Dependency` | Yes, when the other job succeeds | Wait |
| `DependencyNeverSatisfied` | **Never** | `scancel` it and resubmit |
| `JobHeldUser` | **Never** | `scontrol release <id>` |
| `PartitionTimeLimit` | **Never** | Lower the time limit: `scontrol update jobid=<id> timelimit=<shorter>` |
| `BeginTime` | At that time | Nothing, or `scontrol update jobid=<id> starttime=now` |
| `ReqNodeNotAvail, Unavail` | When the node returns | Drop `-w`, or `sinfo -R` |
| `QOSMaxGRESPerUser`, `AssocGrpGRES` | When other jobs end | Wait, or ask for less |

---

## Add a limit without surprises

1. Dry run: count who would be over it today with `squeue -o "%u %b" -t R`.
2. Announce the limit and the date.
3. Put the cap on a partition QOS and add `DenyOnLimit`.

   ```bash
   # new QOS where no user may hold more than 2 GPUs at once (-i: no prompt)
   sacctmgr -i add qos gpu-normal MaxTRESPerUser=gres/gpu=2
   # reject a job that breaks the limit at submit, instead of leaving it
   # pending
   sacctmgr -i modify qos gpu-normal set flags=DenyOnLimit
   ```

   **Expect:** a job that could never run is refused with `Job violates accounting/QOS policy`.
   **If not:** the cap is on a QOS the job does not use.

**Don't:** put a cap on a QOS only. It binds only jobs running under that QOS.
**Roll back:** `sacctmgr modify ... set MaxTRESPerUser=gres/gpu=-1` clears the limit for the next scheduling pass.

---

## Make an urgent lane

```bash
# new QOS with a high priority number
sacctmgr -i add qos urgent Priority=100
# let carol use it (+= adds to her allowed QOS list)
sacctmgr -i modify user carol set qos+=urgent
# submit with that QOS
sbatch -q urgent ...
```

**Expect:** the job's `QOS` column in `sprio` is non-zero.
**If not:** the QOS weight is 0.

## Tips and tricks

- Ask for the estimate first: `squeue --start -j <jobid>`.
- Every priority weight defaults to 0, so turn on only the factors you want, with fairshare largest by a clear margin if groups must share fairly.
- Users can lower their own time limit and release their own hold.
- A small triage script (`whypending JOBID`) can print the reason, the number of jobs ahead and what to try.
- `-1` clears a limit.

## Warnings

> [!WARNING]
> A limit on a QOS binds only jobs running under that QOS. A second QOS bypasses your cap, so put caps on a partition QOS.

- `DependencyNeverSatisfied`, `JobHeldUser` and `PartitionTimeLimit` never start by themselves.
- Running jobs are not killed when you add a limit.

## If it fails

| What you see | Likely cause | Fix |
|---|---|---|
| `Memory specification can not be satisfied` at submit | Asked for more than the nodes have | Lower `--mem` |
| `Invalid account or account/partition combination specified` | User is not in that account | Use their own account |
| `Job dependency problem` | The dependency job does not exist | Fix the `--dependency` ID |
| `Access/permission denied for job 12` | A user tried to raise a time limit | Only an admin can |

**Why it works:** [reading the reason column](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md), [who goes first](/fields/schedulers/slurm-pending-jobs/who-goes-first.md), [limits that wait forever](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md). Next: [read what happened to a finished job](/fields/schedulers/slurm-sacct-job-forensics.md).

<!-- related-block -->
<div class="see-also">

**See also**

- [Limits That Wait Forever: QOS and Account Limits in Practice](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md) — How Slurm QOS and account GPU limits behave on a real queue - the job that never runs, the second QOS that slips past a cap, partition QOS, DenyOnLimit, and live usage via assoc_mgr.
- [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) — What Slurm's common pending reasons mean, which ones fix themselves and which never will, what users can fix without an admin, and a small triage script tested against each reason.
- [Who Goes First: Slurm's Priority Number, Taken Apart](/fields/schedulers/slurm-pending-jobs/who-goes-first.md) — How Slurm's multifactor priority is computed from age, fairshare and QOS weights, why every weight defaults to zero, how Fair Tree turns usage into a rank, and reading sprio and sshare.

</div>
