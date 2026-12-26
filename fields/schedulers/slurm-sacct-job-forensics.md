
<div class="ctx-data" hidden data-section="four-jobs-four-verdicts" data-text="Four suspects: a person, the clock, the code, the cluster · the verdict is the main line, the evidence the step line"></div>
<div class="ctx-data" hidden data-section="dying-of-old-age" data-text="Four suspects: a person, the clock, the code, the cluster · the verdict is the main line, the evidence the step line"></div>
<div class="ctx-data" hidden data-section="the-job-that-was-evicted" data-text="Four suspects: a person, the clock, the code, the cluster · the verdict is the main line, the evidence the step line"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-sacct-job-forensics">📍 Find in the palace</a></nav>

# Autopsy of a Job: Reading sacct Like a Coroner

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 14 min read · Updated 19 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> Every output below is real, from a test cluster with jobs created to die in each way (setup in [For the curious](/fields/schedulers/slurm-sacct-job-forensics.md?id=for-the-curious)). Job numbers and users are invented.

![Terminal map of the page. The command sacct reads the record, and State and ExitCode name one of four suspects, drawn as four rack slots: a person (CANCELLED by a user), the clock (TIMEOUT), the code (FAILED, with 0:9 or 3:0), the cluster (PREEMPTED).](images/case-map.svg)

*The whole page in one picture: a missing job, one command, and four suspects.*

---

## The job that vanished

![Terminal panel. Dana reads the student's mail, my job disappeared, then runs squeue. Only the header line comes back: no jobs.](images/vanished-email.svg ':class=story-sketch')

A student writes to the admin: "my job disappeared". It is not in `squeue`. The output file is half written. There is no error message anywhere. The student is not sure it ever finished, never mind how it ended.

![Terminal panel. Ari runs sacct on a job id and the job is on record. Ari's comment: every job's life and death is kept.](images/vanished-record.svg ':class=story-sketch')

Dana, the admin, could grep logs on three machines. Or run one command, because Slurm keeps a record of every job's life and death, and the coroner's tool for reading it is `sacct`. It answers four questions: did the job finish, was it killed, who did it, and was it even the job's fault?

<details class="callout note hint">
<summary>Quick hint: Where does <code>sacct</code> read from?</summary>

From Slurm's accounting database, which the `slurmdbd` daemon fills in as jobs start and end. `squeue` only knows jobs Slurm still holds in memory; the database remembers all of them. On a cluster without `slurmdbd`, `sacct` has nothing to read.

</details>

Dana has been here before, so she keeps a small test cluster where she lets jobs die in every way she can think of, just to learn what each death looks like in the record. The student's job could be any of them.

---

## Four suspects

![Terminal strip. The command ls suspects/ lists four directories: person, clock, code and cluster. A comment says one of these four ended the job.](images/hdr-suspects.svg)

Every missing job comes down to four suspects, and Dana's whole investigation is telling them apart in the record.

**A person** cancelled it. **The clock** ran out: the job hit its time limit. **The code** failed, or something killed the script. **The cluster** pushed it out of the way.

The record shows each one differently. So she starts where every coroner starts: finding the body.

---

## First, find the body

![Terminal strip. sacct on job 44 prints two lines: 44 COMPLETED, marked as the verdict, and 44.batch COMPLETED, marked as the evidence.](images/hdr-body.svg)

Dana opens with her control case: a job made on purpose to end well (job 44 ran `sleep 2`):

`-j` picks the job and `-o` picks the columns:

```bash
# -j 44     = only job 44
# -o ...    = which columns to print
sacct -j 44 -o JobID,State,ExitCode
```

```text
JobID             State ExitCode
------------ ---------- --------
44            COMPLETED      0:0
44.batch      COMPLETED      0:0
```

Two lines for one job. The first is the job's main line: **the verdict**. The second is a step line: **the evidence**.

<details class="callout note hint">
<summary>Quick hint: What is a job step?</summary>

Slurm splits a job into steps. `.batch` is your script itself, and `.0`, `.1` are each `srun` command the script runs. Every step gets its own line in the record.

</details>

Too much to read? Add `-X` and only the main line is left:

```bash
# -X = one row for the job itself, hide its steps (.batch, .0, ...)
sacct -X -j 44 -o JobID,State,ExitCode
```

```text
JobID             State ExitCode
------------ ---------- --------
44            COMPLETED      0:0
```

(Plain `sacct` prints a much wider table: it is in [For the curious](/fields/schedulers/slurm-sacct-job-forensics.md?id=for-the-curious).)

One trap before moving on. By default `sacct` looks at jobs from today. For an older job, give a start date with `-S 2026-11-01`. Without it, an older job simply does not appear, which is a good way to convince yourself a job never existed.

Dana can read a happy <span class="echo" tabindex="0" data-echo="the job&#x27;s main line in sacct; the step line under it is the evidence">verdict</span> now. But her other test jobs ended badly, and `ExitCode` shows two numbers where she expected one. What is the second one for?

---

## Reading the verdict

![Terminal sketch. The ExitCode column is two numbers: the exit code, what the script returned, and the signal, what stopped it. The pair 0:9 has exit code 0 and signal 9. Below: 3:0 means the script itself failed, 0:9 means SIGKILL stopped it outright, 0:15 means SIGTERM asked it to stop.](images/exit-code-signal.svg)

Two columns decide the case. `State` says how the job ended. `ExitCode` is two numbers joined by a colon: **exit code : signal**.

<details class="callout note hint">
<summary>Quick hint: What is a signal?</summary>

When a process is stopped from outside, the system sends it a signal, a small numbered message. Signal 15 (`SIGTERM`) means "please stop", and the process may clean up first. Signal 9 (`SIGKILL`) means "stop now" and cannot be ignored. `sacct` records both what the script returned and the signal that ended it.

</details>

The first number is what the script returned. The second is the signal that stopped it, if any.

Here are four of Dana's test jobs, each created to die in a different way. The `-P` option prints plain pipe-separated lines with nothing truncated, which is what you want for pasting:

```bash
# -j takes a comma list; Elapsed = wall-clock time the job ran
# -P = parsable output, fields separated by | (easy to paste or script)
sacct -X -j 44,45,46,47 -o JobID,State,ExitCode,Elapsed -P
```

```text
JobID|State|ExitCode|Elapsed
44|COMPLETED|0:0|00:00:02
45|FAILED|3:0|00:00:00
46|FAILED|0:9|00:00:00
47|CANCELLED by 30033|0:0|00:00:11
```

Four lines, four endings. Dana covers the <span class="echo" tabindex="0" data-echo="the job&#x27;s main line in sacct; the step line under it is the evidence">verdicts</span> and tries to name each cause before she checks.

---

## Four jobs, four verdicts

![Terminal strip. sacct on jobs 44, 45, 46 and 47 prints a State column that still reads question marks: the cause of each death is not known yet.](images/hdr-four-tests.svg)

☕ Do what Dana does: look at the four lines above and guess which job was ended by a person, and which one is the script's own bug. Got your answers? Here is what each test did:

| Job | What the test did | The record | The suspect |
| --- | --- | --- | --- |
| 44 | `sleep 2` | `COMPLETED 0:0` | None: the ordinary, happy ending |
| 45 | `exit 3` | `FAILED 3:0` | The code. The script itself returned 3 |
| 46 | `kill -9 $$` | `FAILED 0:9` | Exit code 0 and **signal 9**: something killed it with `SIGKILL`. The out-of-memory killer and an admin's `kill -9` look the same here |
| 47 | `scancel` by a user | `CANCELLED by 30033` | A person: `30033` is their user ID. Not the job's fault |

The signal half is the coroner's best friend: `0:9` is `SIGKILL` and `0:15` is `SIGTERM`.

Job 47 shows why the step lines are evidence. Its two lines tell different parts of the story:

```text
47|CANCELLED by 30033|0:0     <- the job line
47.batch|CANCELLED|0:15       <- its .batch step
```

The step says `0:15` because `scancel` sends `SIGTERM` first. The job line says `0:0` because nothing failed.

<details class="callout tip hint ari">
<summary>Ari's rule: read both halves of ExitCode, then State</summary>

The first number is what your script returned and the second is what stopped it. A `0:9` says something killed the job, but only `State` (`FAILED`, `TIMEOUT`, `CANCELLED`) tells you which kind of ending it was.

</details>

### Try it: Who ended the job?

> **What it shows:** pick a job, guess the cause (a person, the clock, the code or the cluster), then read the real `sacct` lines; a small decoder turns any `exit:signal` pair into words, and job 23 and job 55 from the next two sections are in it.
> **Start with:** Experiment 1 (job 47), and switch the step lines on and off.

[Who ended the job? lab](/fields/schedulers/labs/sacct-verdicts.html#embed ':ignore')

<details>
<summary>No lab here? One round, written out</summary>

**Job 47**, the test ran `scancel` on a sleeping job. Guess: a person. The record:

```text
47|CANCELLED by 30033|0:0
47.batch|CANCELLED|0:15
```

Right: `CANCELLED by 30033` is a person. The job line says `0:0` because nothing failed; the `.batch` step says `0:15` because `scancel` sends `SIGTERM` first.

</details>

---

## Dying of old age

![Terminal strip. sacct shows TIMEOUT with a time limit of 00:02:00 and an elapsed time of 00:02:26. A bar runs to the limit line, then 26 seconds more in red.](images/hdr-timeout.svg)

Dana's next case also ends in `0:9`, the same signal as job 46, and yet nobody killed it by hand. A job that runs into its time limit is killed by Slurm, and the record says so:

```text
JobID|State|Timelimit|Elapsed|ExitCode
23|TIMEOUT|00:02:00|00:02:26|0:9
```

`TIMEOUT` is unambiguous. `Elapsed` runs 26 seconds past the `Timelimit` because Slurm does not kill on the exact second. The job also ignored `SIGTERM` on purpose in this test, which is why the signal in `ExitCode` is `9`. Same `0:9` as job 46, a different `State`.

The signal says how it died; `State` says why.

A person, and the clock. Dana's last test job is the strangest: it was pushed aside by somebody more important.

---

## The job that was evicted

![Terminal sketch. sacct with the D option lists job 55 twice: run 1 PREEMPTED and run 2 RUNNING, with job 56 COMPLETED between them. A comment says a plain sacct shows only the latest run of 55 and the D option shows both.](images/job-two-lives.svg)

<details class="callout note hint">
<summary>Quick hint: What are QOS preemption and requeue?</summary>

A [QOS](/references/glossary?id=qos "Quality of Service: Slurm's spelling of QoS: a named set of limits and priorities attached to jobs.") (quality of service) is a priority class a job runs under. When a high-priority job needs the resources, Slurm can push a lower-priority one out: that is preemption. A victim that may be **requeued** goes back to the queue and starts again from the beginning.

</details>

Under [QOS preemption](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md), the <span class="echo" tabindex="0" data-echo="the job&#x27;s main line in sacct; the step line under it is the evidence">verdict</span> is `PREEMPTED`. What happens next depends on whether the job could be <span class="echo" tabindex="0" data-echo="sent back to the queue to start again from the beginning of its script">requeued</span>, and `sacct` shows both endings.

A victim that could **not** be <span class="echo" tabindex="0" data-echo="sent back to the queue to start again from the beginning of its script">requeued</span> is simply gone:

```text
JobID|QOS|State
35|low|PREEMPTED
36|high_physics|COMPLETED
```

A victim that was <span class="echo" tabindex="0" data-echo="sent back to the queue to start again from the beginning of its script">requeued</span> has two lives. A plain `sacct` shows only the latest one. Add **`-D`** (`--duplicates`) to see every run:

```bash
# -D = also show earlier runs of a job that was requeued
# QOS%12 = print the QOS column 12 characters wide so it is not cut off
sacct -X -D -j 55,56 -o JobID,QOS%12,State%12 -P
```

```text
JobID|QOS|State
55|low|PREEMPTED
56|high_physics|COMPLETED
55|low|RUNNING
```

Job 55 appears twice: first run `PREEMPTED`, second run `RUNNING`. Without `-D`, a <span class="echo" tabindex="0" data-echo="sent back to the queue to start again from the beginning of its script">requeued</span> job shows only its latest run.

While the job is still alive, `scontrol show job 55 | grep Restarts` gives the count (`Restarts=1`).

Now picture a second email in Dana's inbox: "my job restarted from the beginning and I lost a day". It is answered by `-D`: yes, it was evicted at that time by that QOS. That is a question for the [preemption page](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md), not for the filesystem.

Four kinds of ending, and one admin who will not remember them all next month. Dana puts them on a sticky note.

---

## Four questions for the coroner

![Terminal note. Dana's sticky note as a checklist: 1 a person, 2 the clock, 3 the code, 4 the cluster.](images/hdr-sticky.svg)

Back to the four suspects from the start. Her sticky note says: when a job is missing, ask in this order.

| Ask | Look for | Then |
| --- | --- | --- |
| 1. Was it a person? | `CANCELLED by <uid>` | Not a bug, maybe a misunderstanding |
| 2. Was it the clock? | `TIMEOUT`, with `Elapsed` at the `Timelimit` | Ask for more time or save checkpoints |
| 3. Was it the code? | `FAILED` with a non-zero exit code, or a signal in the second number | Read the script's own output |
| 4. Was it the cluster? | `PREEMPTED`, and other states you will meet such as `NODE_FAIL` and `OUT_OF_MEMORY`, which this page did not reproduce | Not the job's fault: the admin should look at the node or the QOS |

---

## Back to the vanished job

![Terminal strip. The student's mail, my job disappeared, is answered by sacct: TIMEOUT, with Elapsed equal to Timelimit. A comment says nothing disappeared; the job was ended on time.](images/hdr-callback.svg)

Now the student's email, the one that started it all. Dana runs `sacct -X -D -j <id> -o JobID,State,ExitCode,Elapsed,Timelimit,NodeList -P`, and reads one line: `TIMEOUT`, `Elapsed` equal to the `Timelimit`, on the third node of the rack. Nothing disappeared. The job was allowed twelve hours, used twelve hours, and was ended on time.

The reply takes one minute: "your job hit its time limit; it needed longer, or it needed to save progress". No logs on three machines, no theory about the filesystem. The record had been in the database all along.

---

## The shelf: columns and neighbors

![Terminal strip. The command ls tools/ lists four tools next to sacct: scontrol for job details, sstat for live usage, sreport for totals and seff for efficiency.](images/hdr-shelf.svg)

One warning if you use `MaxRSS`: it is the peak memory of the steps, and it is **empty unless the cluster gathers it**. (The setting is `JobAcctGatherType`, a road sign for now.) The [cgroups page](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md) explains why those numbers are samples.

<details>
<summary>Before Dana closes the drawer: more columns and neighbouring tools</summary>

`sacct --helpformat` lists the columns. A few earn their place:

| You want to know | Columns |
| --- | --- |
| How long it waited and how long it ran | `Submit`, `Eligible`, `Start`, `End`, `Elapsed` |
| Whether it died of old age, and how close it came | `Timelimit` with `Elapsed` |
| Under which policy and charge it ran | `QOS`, `Partition`, `Account` |
| Where it ran (matters when a node turns out to be sick) | `NodeList` |
| Why a job that was not running was waiting, and which reservation it used | `Reason`, `Reservation` |
| What was typed | `SubmitLine`, `WorkDir`, `Comment` |
| What was asked against what was given | `ReqTRES`, `AllocTRES` |
| Memory | `MaxRSS`, see the warning above |

`sacct` has neighbors, each for a different moment.

| Tool | For |
| --- | --- |
| `scontrol show job <id>` | A job that is queued, running, or finished only moments ago. Slurm forgets finished jobs from memory after a while; after that, only `sacct` remembers |
| `sstat -j <id>` | A **running** job's live usage. Needs a usage-gathering plugin |
| `sreport` | Totals per account or user over time. A summary, not one job |
| `seff <id>` | A one-line efficiency summary. A contributed script, not part of every install: it was not on the test cluster |

</details>

---

**Takeaway:** read `State` and both halves of `ExitCode`, add `-D` for requeued jobs, and ask: a person, the clock, the code, or the cluster.

**Next:** the opposite problem, a job that has not started yet, is covered by [Why Is My Job Still Pending?](/fields/schedulers/slurm-pending-jobs/README.md).

---

## For the curious

Side notes, kept out of the main path:

- **What plain `sacct` prints.** The default table is wide (it shows the job name, partition, account and CPUs too), which is why the page narrows it with `-o`. Run as `sacct -j 44,45,46,47`:

  ```text
  JobID           JobName  Partition    Account  AllocCPUS      State ExitCode
  ------------ ---------- ---------- ---------- ---------- ---------- --------
  44                 wrap        gpu    physics          1  COMPLETED      0:0
  44.batch          batch               physics          1  COMPLETED      0:0
  45                 wrap        gpu    physics          1     FAILED      3:0
  45.batch          batch               physics          1     FAILED      3:0
  46                 wrap        gpu    physics          1     FAILED      0:9
  46.batch          batch               physics          1  CANCELLED      0:9
  47                 wrap        gpu    physics          1 CANCELLED+      0:0
  47.batch          batch               physics          1  CANCELLED     0:15
  ```

- **The test setup.** A two-node test cluster (Slurm 23.11.4, accounting on, both `slurmd` daemons on one Ubuntu 24.04 machine), with jobs created to die in each way.
- **`CANCELLED+`.** In the narrow default table the state is cut to `CANCELLED+`. The `+` means "there is more": widen it with `-o State%20`, or use `-P`, and the "by 30033" appears.
- **Why `Elapsed` passes the limit.** Slurm checks limits on a periodic tick and then waits `KillWait` for the job to exit after `SIGTERM`. The [signals cheat sheet](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md#everything-arrives-late-and-sometimes-early) has the timings.
- **Requeued runs without `-D`.** A requeued job showed only its latest run in the test (checked on a similar job, where the plain line read `CANCELLED` and `-D` revealed the earlier `PREEMPTED`).
- **No `Restart` column.** The test cluster refused it. Use `-D` and `scontrol show job`.
- **Versions.** Outputs are from 23.11.4. Later versions add the job's output, error and input paths to accounting (24.05), `ReqReservation` and step `TimeLimit` columns (25.05), and in 26.05 `sluid` and step `submit_line` in `--json` and `--yaml`, with a 26.05.4 fix for corrupted earlier requeue records.
- **The next version may rename who cancelled.** The notes for the development 26.11 say the name, not the UID, of whoever cancelled a job is recorded, so the `CANCELLED by 30033` form above may change. [Version changes 23.11 to 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md#accounting-sacct-and-sacctmgr) has the list.

---

## Version notes

**Rerun on 26.05.5.** On a throwaway cluster (accounting on, 2 [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") and 3 [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") nodes), jobs were created to end each way and read back with the page's commands. These matched: `COMPLETED 0:0`, `FAILED 3:0` for `exit 3`, `FAILED 0:9` for `kill -9 $$`, and a `scancel` by a user as `CANCELLED by 1001` with job `0:0` and the `.batch` step `CANCELLED 0:15` (the numeric user ID is still what is printed). `MaxRSS` was filled in for the step (3308K), so the cluster gathers it. A victim that was requeued showed `PENDING` in plain `sacct -X` and two lives with `-D` (`PREEMPTED`, then `PENDING`), and one that could not be requeued ended `PREEMPTED`.

What differed:

- **The `TIMEOUT` row is less alarming than the page's.** A two-minute job that ignored `SIGTERM` showed `TIMEOUT`, `ExitCode 0:0` and `Elapsed 00:02:08` on the job line, against the page's `0:9` and `00:02:26`. The `.batch` step line carries the rest: `CANCELLED`, `0:9`, `Elapsed 00:02:37`. The job line stops its clock when Slurm first signals the job, the step line runs on through `KillWait` (30 seconds here) until the `SIGKILL`. To see how long a job really held its node, read the step.
- **Two causes the page left unreproduced were run.** A job on a node whose container was stopped ended `NODE_FAIL` with `ExitCode 1:0` after about 30 seconds, the node showed `Not responding`, and a job that could be requeued had a second `PENDING` line (`-D`). A job that allocated 600 MB against `--mem=100M` ended `FAILED 137:0` after 1 second, not `OUT_OF_MEMORY`: on this cluster the kill came from the node container's own memory limit, not from Slurm's cgroup plugin, so it says nothing about how `OUT_OF_MEMORY` appears on a real node.

Not run: `OUT_OF_MEMORY` through the Slurm cgroup plugin, `BOOT_FAIL`, and the 26.11 change to who is recorded as having cancelled.

---

---

## References

- [Slurm: sacct](https://slurm.schedmd.com/sacct.html) (job states, `--duplicates`, format fields)
- [Slurm: sstat](https://slurm.schedmd.com/sstat.html)
- [Slurm: sreport](https://slurm.schedmd.com/sreport.html)
- [Slurm: scontrol](https://slurm.schedmd.com/scontrol.html) (`show job`)
- [signal(7) man page](https://man7.org/linux/man-pages/man7/signal.7.html) (`SIGTERM` is 15, `SIGKILL` is 9 and cannot be caught or ignored)

<!-- related-block -->
<div class="see-also">

**See also**

- [Dying Politely: Preemption, Requeue and the Signals Your Training Job Ignores](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) — How Slurm preemption modes differ, what GraceTime and --signal send and to whom, why a bash trap never fires while the trainer runs, and a requeue-safe checkpoint wrapper that cannot loop.
- [Fourteen Errors, Twenty-Three Missing Runs: Searching 200 Logs](/fields/system-administration/first-week-on-a-cluster/two-hundred-logs.md) — 200 jobs ran overnight, grep finds 14 errors, and 23 results are missing. How to question a pile of logs with grep, sort, uniq and awk, and why the most useful search looks for what isn't there.
- [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) — What Slurm's common pending reasons mean, which ones fix themselves and which never will, what users can fix without an admin, and a small triage script tested against each reason.
- [Slurm cgroups in Practice: What Gets Constrained, and Where the Numbers Lie](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md) — Which cgroup.conf switches actually fence a Slurm job, why every one of them defaults to off, how v1 and v2 differ, and why sacct's memory numbers are samples and not measurements.
- [Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them](/fields/schedulers/slurm-accounting-multi-tenancy.md) — How slurmctld, slurmd, slurmdbd and sacctmgr split the work of multi-tenant accounting, why limits you set can silently do nothing, and how associations, TRES limits, QOS and fairshare fit together.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- [The Cluster That Worked Perfectly and Remembered Nothing: a Two-Minute Slurm Smoke Test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md) — A six-check, two-minute Slurm smoke test (MUNGE, controller, nodes, srun, sbatch, sacct) as one script with three outcomes, tested against four injected failures and a busy cluster.
- [The Guest List: Setting Up QOS Preemption Without Starting a War](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) — A step-by-step setup of QOS-based requeue preemption (slurm.conf, sacctmgr, who may use what), a drill that proves it works, and the quiet ways it goes wrong.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Calling Dibs on Nodes: Reservations, Maintenance Windows and the Job That Fit](/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance.md) — How to block nodes ahead of time with scontrol reservations, what happens to jobs that fit before the window and jobs that do not, and what users see while it is open.
- [Find Out Why a Slurm Job Is Pending](/fields/schedulers/slurm-pending-jobs/quick-guide.md) — Read the reason column, tell waiting from never-starting, see the priority breakdown and roll out a QOS limit safely.
- [Fourteen Errors, Twenty-Three Missing Runs: Searching 200 Logs](/fields/system-administration/first-week-on-a-cluster/two-hundred-logs.md) — 200 jobs ran overnight, grep finds 14 errors, and 23 results are missing. How to question a pile of logs with grep, sort, uniq and awk, and why the most useful search looks for what isn't there.
- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) — Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.
- [Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them](/fields/schedulers/slurm-accounting-multi-tenancy.md) — How slurmctld, slurmd, slurmdbd and sacctmgr split the work of multi-tenant accounting, why limits you set can silently do nothing, and how associations, TRES limits, QOS and fairshare fit together.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- and 1 more

</div>
