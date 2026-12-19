
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-cluster-operations/">Slurm Cluster Operations</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance">📍 Find in the palace</a></nav>

# Calling Dibs on Nodes: Reservations, Maintenance Windows and the Job That Fit

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 10 min read · Updated 19 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> Every command and output here was run on a two-node test cluster (Slurm 23.11.4, accounting on, both `slurmd` daemons on one Ubuntu 24.04 machine). The names, dates and the story are invented. Reservation flags have many options, so this page covers the maintenance and "hold it for me" cases and points to the man page for the rest.

---

## Firmware Saturday

The vendor has released a firmware update for the compute nodes, and Dana, the admin, has booked Saturday at six in the morning for it. On Wednesday, Dana has a problem: the nodes are full of jobs that were never told about Saturday, and some of them have a time limit of three days.

![Terminal panel. On Wednesday the nodes are full of three-day jobs and the firmware window is Saturday at 06:00. Nobody told the jobs. A calendar is not a scheduler.](images/rs1-wed.svg ':class=story-sketch')

There are the usual three answers. Drain the nodes now, and the cluster sits half empty for days, which makes everyone who wanted those nodes loudly unhappy. Send an email, which will be read by exactly the people who did not need it. Or kill whatever is running at five fifty-nine on Saturday and take the angry messages on Monday.

![Terminal panel. Draining now leaves the cluster half empty, an email is read by the wrong people, and killing at 05:59 means an angry Monday. There is a fourth answer.](images/rs1-answers.svg ':class=story-sketch')

There is a fourth answer, and it makes the cluster tidy itself. Tell the scheduler on Wednesday that the nodes are *already taken* from Saturday six o'clock. From that moment the scheduler plans around the window, and only starts jobs that will be finished before it opens.

So how do you clear a node? Three ways.

---

## Three ways to clear a node

![Terminal strip. Draining leaves nodes idle from the last job to the window. Reserving lets jobs that fit still run. Reboot ASAP drains, reboots and returns nodes. Only a reservation uses the idle time.](images/rs-three.svg)

| Way | What happens | The catch |
| --- | --- | --- |
| Drain the nodes (`scontrol update State=DRAIN`) | No new jobs, now. Running ones finish. | the nodes sit idle from the moment the last job ends, however long before the maintenance that is. |
| Reserve the nodes ahead of time | Jobs that fit before the window start as normal. Longer ones wait. | needs honest time limits. Jobs without `--time` never fit. |
| Reboot on demand (`scontrol reboot ASAP`) | Drains, reboots and returns each node for you. | fine for a reboot; the [reboot order page](/fields/schedulers/slurm-cluster-operations/slurm-reboot-order.md) covers when it is not enough. |

<details class="callout note hint">
<summary>Quick hint: What is a reservation?</summary>

A promise the scheduler keeps: these nodes are taken during this window. Nobody else starts a job there, and jobs that would still be running when the window opens wait.

</details>

A reservation is the only one of the three that uses the idle time before the window. The scheduler knows when the window opens, so it keeps filling the nodes with jobs that will end in time. This is the same trick [backfill](/fields/schedulers/slurm-backfill-tuning.md) plays with a reserved start for a big job: the short jobs slip into the gap.

Here is how to create the reservation.

---

## Creating the reservation

![Terminal strip. A reservation with StartTime now plus 10 minutes, Duration 60 minutes, Nodes node2 and the flag MAINT. A duration of 60 comes back as 01:00:00.](images/rs-create.svg)

On the test cluster, a one-hour maintenance window on `node2` that opens in ten minutes:

```bash
# StartTime=now+10minutes  = the window opens in ten minutes
# Duration=60              = and lasts 60 minutes
# Nodes=node2              = only this node is held
# Flags=MAINT              = mark it as maintenance, not ordinary work
# Flags=IGNORE_JOBS        = create it even though jobs are running there
# Users=root               = only root may run jobs inside it
scontrol create reservation ReservationName=maint \
    StartTime=now+10minutes Duration=60 Nodes=node2 \
    Flags=MAINT,IGNORE_JOBS Users=root
```

```text
Reservation created: maint
```

| Field | Meaning |
|---|---|
| `StartTime` | When the window opens. A timestamp, or `now+10minutes` |
| `Duration` | Length of the window in **minutes** (`60` came back as `01:00:00`) |
| `Nodes` | Which nodes. `NodeCnt=` or `PartitionName=` are alternatives |
| `Users`, `Accounts` | Who may use the reserved nodes during the window. A maintenance window usually lists only root, or the admins |
| `Flags=MAINT` | Marks it as maintenance. It shows up in `scontrol show reservation` and in the node's state while the window is open |
| `Flags=IGNORE_JOBS` | Create the reservation even though jobs are running on the nodes right now. It does not kill them |

Look at what you made:

```bash
# full details of one reservation: nodes, start, end, flags, users
scontrol show reservation maint
# -T = list all reservations in a short table
sinfo -T
```

```text
ReservationName=maint StartTime=2026-11-12T23:03:01 EndTime=2026-11-13T00:03:01 Duration=01:00:00
 Nodes=node2 NodeCnt=1 CoreCnt=4 Features=(null) PartitionName=(null) Flags=MAINT,IGNORE_JOBS,SPEC_NODES
 TRES=cpu=4
 Users=root Groups=(null) Accounts=(null) Licenses=(null) State=INACTIVE BurstBuffer=(null) Watts=n/a

RESV_NAME     STATE           START_TIME             END_TIME     DURATION  NODELIST
maint      INACTIVE  2026-11-12T23:03:01  2026-11-13T00:03:01     01:00:00  node2
```

`State=INACTIVE` means the window has not opened yet. The reservation is a promise, and the scheduler already plans around it.

Then, the job that fits and the job that does not.

---

## The job that fits, and the job that does not

![Terminal strip. The window opens in 10 minutes. Job 39 with a 5 minute limit runs. Job 40 with a 30 minute limit waits. The scheduler just did the arithmetic.](images/rs-fit.svg)

Two jobs asked for `node2` while the window was ten minutes away. One wanted five minutes; the other wanted thirty:

```text
JobID  Time limit  State    Reason
39       5:00     RUNNING  None
40      30:00     PENDING  ReqNodeNotAvail, May be reserved for other job
```

The five-minute job started at once, because it would be finished long before the window opens. The thirty-minute job waits, because it would still be running when the window opened. Neither was refused. The scheduler just did the arithmetic.

That arithmetic uses the **time limit**, not how long the job really takes. A job with no `--time` inherits the partition's `MaxTime`, which is usually days, and it can never fit a window. This is the reason the [Lua submit script](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md#recipe-2-demand-a-time-limit) insists on `--time`, and why the [backfill page](/fields/schedulers/slurm-backfill-tuning.md) keeps asking whether the limits are honest.

> [!NOTE]
> The reason text does not say "maintenance". The pending reason in the test was `ReqNodeNotAvail, May be reserved for other job`, both before the window opened and while it was open. It is the same generic message you see for any reservation. When a user asks why their job waits, look at the reservation, not the reason: `sinfo -T` and `scontrol show reservation` give the real answer. The [pending reasons page](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) covers the codes.

What happens when the window opens?

---

## When the window opens

![Terminal strip. When the window opens the reservation is active. A running job keeps running. A new job waits with ReqNodeNotAvail. It guards the window from new work only.](images/rs-open.svg)

At the start time the reservation becomes `ACTIVE`, and the node's own state shows it:

```bash
# -N = one line per node; -o picks columns: %N node name, %T state
sinfo -N -o "%N %T"
# print only the State=... part (-o: matched text only, -E: regex)
scontrol show node node2 | grep -oE 'State=[A-Z+]+'
```

```text
node2 maint
State=IDLE+MAINTENANCE+RESERVED
```

If jobs were still running on the node when the window opened, the state reads `MIXED+MAINTENANCE+RESERVED` instead. The test confirmed that **a running job is not killed when the window opens**. It kept running on `node2` and the reservation simply blocked every *new* job. A new one-minute job submitted during the window waited with the same `ReqNodeNotAvail` reason.

That detail matters for planning. The reservation protects the window from *new* work. It does nothing about work that overlaps the start, so the quality of your maintenance window depends on the time limits of the jobs that were already running when you booked it. Check them (`squeue -w node2 -o "%i %u %L"`) and decide, for each, whether it will end in time or needs a conversation.

When the work is done, release the nodes. Either let the reservation expire at its end time, or delete it early:

```bash
# remove the reservation; the node is schedulable again
scontrol delete ReservationName=maint
# check the node states once more
sinfo -N -o "%N %T"
```

```text
node1 idle
node2 idle
```

The nodes went back to `idle` straight away. The order for a real maintenance (reserve, wait, reboot, resume, delete) fits with the [reboot order page](/fields/schedulers/slurm-cluster-operations/slurm-reboot-order.md).

Reservations are not only for maintenance.

---

## Reservations for people, not just for maintenance

![Terminal strip. The same command holds nodes for a person, for a demo, a class or a deadline run. The user must be listed in Users and name the reservation in the job.](images/rs-people.svg)

The same command holds nodes for a person, which is useful for a demo, a class, or a deadline run. On the test cluster, a reservation for one user on `node1`, starting now:

```bash
# a 10-minute reservation on node1 that starts right now, for user tester
scontrol create reservation ReservationName=demo StartTime=now \
    Duration=10 Nodes=node1 Users=tester
```

The user then asks for it explicitly:

```bash
# run job.sh inside the reservation (-w = ask for that node by name)
sbatch --reservation=demo -w node1 job.sh
```

Both jobs below were submitted by the reservation's user, and the difference was just `--reservation`:

```text
JobID  State    Reason
41     PENDING  ReqNodeNotAvail, May be reserved for other job     (no --reservation)
42     RUNNING  None                                                (--reservation=demo)
```

The node was held for the demo even against its own user, until the job said which reservation it was using. Other users are kept off it too, since that is what the `Users` list is for (a second user was not tested).

And what goes wrong.

---

## Things that go wrong

![Terminal strip. A job with no time limit inherits MaxTime and never fits. A job without the reservation name never starts. The reason text never says maintenance. sinfo -T tells the truth.](images/rs-wrong.svg)

| Symptom | Cause | Check |
| --- | --- | --- |
| The window opens and the node is still full | Jobs that were already running overlap it. IGNORE_JOBS lets you create the reservation, not kill them. | `squeue -w <node> -o "%i %u %L"` before the window. |
| Nothing ever starts on the reserved nodes, even for the right user | The job did not name the reservation. | `--reservation=<name>`, and the user must be in `Users` or `Accounts`. |
| The short jobs do not slip in before the window | They have no `--time`, so they inherit the partition `MaxTime`. | A required `--time`, from the [submit script](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md). |
| A user cannot tell why their job waits | The reason text does not mention the reservation. | `sinfo -T`. |
| The reservation is gone after a controller problem | Reservations are saved in the controller's state directory. | Back up `StateSaveLocation`, as the [spool directory page](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) notes. |

---

## Version notes

Tested on 23.11.4. Later versions add the `USER_DELETE` flag (24.05), `FORCE_START` for recurring reservations and a `ReqReservation` field in `sacct` (25.05), `AllowQOS` and `AllowPartition` access controls (25.11), and in 26.05 "Do not allocate maintenance nodes to new reservations". [Version changes 23.11 to 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md#reservations) has the list.

**Rerun on 26.05.5.** On a throwaway two-node cluster with accounting, the page's drills gave the same results. The 60-minute window created with `Flags=MAINT,IGNORE_JOBS` showed `State=INACTIVE` and the flags `MAINT,IGNORE_JOBS,SPEC_NODES`. A 5-minute job on the reserved node ran and a 30-minute one waited with `ReqNodeNotAvail, May be reserved for other job`. When the window opened, an idle node showed `State=IDLE+MAINTENANCE+RESERVED` and `maint` in `sinfo -N`, a node with a running job showed `MIXED+MAINTENANCE+RESERVED`, the running job was not killed, and a new one-minute job waited with the same reason. Deleting the reservation put the nodes back at once. The demo reservation held the node against its own user until the job named it, and the second user the page did not test was refused: `sbatch --reservation=demo` from a user outside `Users` gave `Access denied to requested reservation`, and the same user's job without the option waited with `ReqNodeNotAvail`.

What differed, or was new:

- A node with a running job in an active maintenance window shows `mixed$` in `sinfo -N` (the `$` marks maintenance); an idle one shows `maint`.
- `scontrol show reservation` prints `AllowedPartitions=` and `QOS=` lines and `MaxStartDelay=` in place of `Watts=n/a`.
- The newer features worked as the version table says: a user can delete their own reservation only if it carries `USER_DELETE` (without it, `Invalid user id`), `QOS=normal` and `AllowedPartitions=cpu` were accepted and shown, `sacct --helpformat` lists `ReqReservation`, and with a `MAINT` reservation active on one node, a new `NodeCnt=1` reservation was given the other node. Not run: `FORCE_START` on a recurring reservation, and a job rejected by `AllowedPartitions`.

---

## Back to Firmware Saturday

Replay Wednesday with the reservation. The admin creates `maint` for Saturday at six, then looks at what is running on the nodes and finds two jobs with limits that run into the weekend. Two short emails go to two people instead of an announcement to everyone.

From Wednesday to Saturday the scheduler does the rest. Short jobs keep arriving and keep running, because they fit before the window. Long jobs wait in the queue instead of arriving at six o'clock on Saturday morning and being killed. At five fifty-nine the nodes are nearly empty, with no drain and no idle days beforehand.

**Takeaway:** a reservation tells the scheduler about the window in advance, so jobs that fit run first and jobs that do not wait, it blocks only new work, so check the running jobs' time limits before it opens, and when a user asks why their job waits, look at `sinfo -T`, not at the reason text.

**Next:** [Autopsy of a Job](/fields/schedulers/slurm-sacct-job-forensics.md) shows how to read what happened to a job after it has gone.

<details class="callout tip hint ari">
<summary>Ari's rule: count the time limits</summary>

A window is only as clean as the time limits of the jobs already running. Look at `squeue -w <node> -o "%i %u %L"` on Wednesday, not on Saturday.

</details>

---

## References

- [Slurm: Advanced Resource Reservation Guide](https://slurm.schedmd.com/reservations.html)
- [Slurm: scontrol](https://slurm.schedmd.com/scontrol.html) (`create reservation`, `update`, `delete`, `reboot`)
- [Slurm: sinfo](https://slurm.schedmd.com/sinfo.html) (`-T`)

<!-- related-block -->
<div class="see-also">

**See also**

- [Back From the Repair Shop: Is This Node Fit to Return to Service?](/fields/schedulers/slurm-smoke-tests/slurm-smoke-node-readiness.md) — Why idle does not mean a node is healthy, what Slurm does when hardware and slurm.conf disagree (and how config_overrides hides it), and a reservation fence for a probe job.
- [Backfill Tuning: The Planner That Can Only See One Day Ahead](/fields/schedulers/slurm-backfill-tuning.md) — Slurm backfill relies on accurate time limits. A 1-day bf_window hides 7-day jobs, causing squeue drift. Use sdiag to tune bf_window, bf_resolution, bf_max_job_test, and bf_max_time.
- [Measure Twice, Reconfigure Once: Smoke-Testing a slurm.conf Change](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) — What a bad slurm.conf does (typo, partition naming a missing node) and the dry runs that catch it first: a snapshot diff, sbatch --test-only and a canary partition.
- [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) — What Slurm's common pending reasons mean, which ones fix themselves and which never will, what users can fix without an admin, and a small triage script tested against each reason.
- [Rebooting a Slurm Cluster Without Losing Your Job (Or Anyone Else's)](/fields/schedulers/slurm-cluster-operations/slurm-reboot-order.md) — The step-by-step order for rebooting a Slurm cluster: drain, lock access, control plane first, then front-end and compute nodes, and reopen in a controlled way.
- [Run Slurm Cluster Operations Without Losing Jobs](/fields/schedulers/slurm-cluster-operations/quick-guide.md) — Copy-paste steps for a drained node, a maintenance reservation, a reboot, an upgrade and SSH access, each with the expected output.
- [SlurmdSpoolDir Is Full: The Drain That Is Not About the Spool Directory](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) — Why slurmd drains node with reason "SlurmdSpoolDir is full", why culprit is filesystem underneath, what slurmd keeps in spool directory, a triage runbook, how to stop jobs from filling the disk.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- [The Receptionist Who Rewrites Your Badge: job_submit.lua](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) — What the Lua job_submit plugin is, where its script lives, what it can read and return, four tested recipes (QOS routing, time limits, requeue, exclusive), and how it fails.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Back From the Repair Shop: Is This Node Fit to Return to Service?](/fields/schedulers/slurm-smoke-tests/slurm-smoke-node-readiness.md) — Why idle does not mean a node is healthy, what Slurm does when hardware and slurm.conf disagree (and how config_overrides hides it), and a reservation fence for a probe job.
- [Run Slurm Cluster Operations Without Losing Jobs](/fields/schedulers/slurm-cluster-operations/quick-guide.md) — Copy-paste steps for a drained node, a maintenance reservation, a reboot, an upgrade and SSH access, each with the expected output.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.

</div>
