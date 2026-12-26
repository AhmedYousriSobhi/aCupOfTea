
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-smoke-tests/">Slurm Smoke Tests: Does It Still Work?</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane">📍 Find in the palace</a></nav>

# The Cluster That Worked Perfectly and Remembered Nothing: a Two-Minute Slurm Smoke Test

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 10 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [Measure Twice, Reconfigure Once: Smoke-Testing a slurm.conf Change](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md), [The Morning After the Upgrade: Smoke Tests for the Change You Cannot Undo](/fields/schedulers/slurm-smoke-tests/slurm-smoke-after-upgrade.md)

</div>


> **Part 1 of [Slurm Smoke Tests](/fields/schedulers/slurm-smoke-tests/README.md).** Every command, script and output here was run on a two-node test cluster (Slurm 23.11.4, accounting on, both `slurmd` daemons on one Ubuntu 24.04 machine), including the failures, which were injected on purpose. The node names, users and the story are invented. SchedMD does not define a "smoke test", so the checks below are a synthesis of what its [admin](https://slurm.schedmd.com/quickstart_admin.html), [troubleshooting](https://slurm.schedmd.com/troubleshoot.html) and [upgrade](https://slurm.schedmd.com/upgrades.html) guides tell you to verify, in one script.

---

## The cluster that remembered nothing

![Terminal panel. Friday at five to five Tarek restarts slurmctld, sinfo shows every node idle, and he goes home. The table looked tidy.](images/sm1-friday.svg ':class=story-sketch')

On Friday at five to five, Tarek restarts the Slurm controller after a small change. He runs `sinfo`, sees a tidy table with every node `idle`, and goes home.

![Terminal panel. On Monday the weekend usage report is empty. Researchers say jobs ran fine. Nothing was recorded for three days because the accounting daemon never came back.](images/sm1-monday.svg ':class=story-sketch')

On Monday the finance office asks why the weekend's usage report is empty. Researchers say their jobs ran fine. They did: for three days the cluster ran every job it was given and recorded none of them, because the accounting daemon had not come back with the controller. Nothing was broken in the way anybody was looking. `sinfo` was right. `squeue` was right. The only thing wrong was the part that nobody checks until someone needs the numbers.

A smoke test is the habit that would have caught it in two minutes on Friday. It is a short list of things that must all work for the cluster to be useful, run every time something changes. Its name comes from electronics: plug the board in, and if smoke comes out, stop.

<details class="callout note hint">
<summary>Quick hint: What is the accounting daemon?</summary>

`slurmdbd` writes every finished job into a database. Usage reports and `sacct` read from it. It can be down while jobs keep running fine.

</details>

So what is a smoke test, exactly?

---

## What a smoke test is, and is not

![Terminal list of six layers and their checks: authentication with munge, controller with scontrol ping, nodes with sinfo states, launching with srun on all nodes, the batch path with sbatch and a wait, and accounting with sacct for that job.](images/sm-six.svg)

A smoke test answers one question: **is it basically working?** It does not measure performance, it does not test every option, and it does not replace a regression suite (that is [part 6](/fields/schedulers/slurm-smoke-tests/slurm-smoke-regression-suites.md)). It earns its place by being cheap enough to run every time and by covering every layer a job passes through.

| Layer | Proves that | The check |
| --- | --- | --- |
| Authentication | this host can make and read a MUNGE credential | `munge -n | unmunge`. |
| Controller | `slurmctld` answers | `scontrol ping`. |
| Nodes | no node is down, drained or silent | `sinfo` states. |
| Launching | a task really starts on every node | `srun` across all nodes. |
| Batch path | a script is accepted, scheduled, run, and writes output | `sbatch` and a wait. |
| Accounting | the database recorded what ran | `sacct` for that job. |

Each layer can fail while the one above it looks fine. Tarek's morning is the last row failing alone.

Here is a script that checks all six layers.

---

## The script

![Terminal strip. The smoke script runs six checks as an ordinary user. It prints ALL PASS, or FAIL with the check and why, or WAIT or INCONCLUSIVE when the cluster is busy. A busy cluster is not a broken one.](images/sm-script.svg)

It runs as an ordinary user, not as root, because that is how real jobs arrive: through the same submit rules and the same associations. It uses the commands the Slurm guides mention, `scontrol ping` and `srun` across nodes, plus `sbatch` and `sacct`, which the upgrade guide names as the way to validate "communication with nodes and a job's ability to successfully start and finish".

The script is [`slurm-smoke.sh`](/fields/schedulers/slurm-smoke-tests/smoke-scripts/slurm-smoke.sh), a plain file you can read on this site, [open on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/slurm-smoke-tests/smoke-scripts/slurm-smoke.sh) or fetch with its [raw link](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/slurm-smoke-tests/smoke-scripts/slurm-smoke.sh).

On the healthy test cluster it finished in one second:

```text
PASS  munge    credential encoded and decoded
PASS  ping     Slurmctld(primary) at vm is UP
PASS  nodes    2 node(s), none down or drained
PASS  srun     2 of 2 nodes answered
PASS  sbatch   job 85 ran and wrote its output
PASS  sacct    job 85 recorded as COMPLETED
ALL PASS
```

A few choices in the script matter.

**`$SLURMD_NODENAME`, not `hostname`.** It is the name Slurm uses for the node. On the test cluster both nodes live on one machine, so `hostname` printed the same name twice and the check failed on a healthy cluster. It is also immune to fully qualified names that differ from the node name.

**`--immediate`.** A smoke test must not sit in the queue behind real work. With `--immediate`, `srun` gives up with a clear message instead of waiting.

**Cleanup.** The script cancels its own jobs on exit. The first version used `sbatch --wait` under `timeout`, and a timed-out run left a job pending in the queue.

---

## Break it on purpose

![Terminal strip. Killing slurmd on node2 is caught by srun. Stopping slurmdbd is caught by sacct. Stopping slurmctld fails three checks. Draining node2 is caught by the nodes check. Each failure has its own detector.](images/sm-break.svg)

A check you have never seen fail is a check you do not know works. Four failures were injected, one at a time, on the test cluster. The script ran as an ordinary user with a 15-second limit per step.

| Injected failure | The script printed | Caught by |
| --- | --- | --- |
| `slurmd` on `node2` killed | `FAIL srun rc=233: srun: error: Task launch for StepId=92.0 failed on node node2: Communication connection failure`. | `srun` only. The `nodes` check **passed**, because the controller had not noticed yet |
| `slurmdbd` stopped | `PASS sbatch job 101 ran and wrote its output`, then `FAIL sacct job 101 in the database: 'nothing'`. | `sacct` only. Jobs kept running; `srun` alone worked too |
| `slurmctld` stopped | `FAIL ping Slurmctld(primary) at vm is DOWN`, `FAIL nodes sinfo: slurm_load_partitions: Unable to contact slurm controller (connect failure)`, `FAIL sbatch submit refused: ...`. | Three checks at once |
| `node2` drained | `FAIL nodes node2 drained;`. | `nodes`. The batch job still passed, because it needed only one node |

Two lessons come straight from the table. A dead `slurmd` is invisible to `sinfo` until the controller's own timeout notices it (`SlurmdTimeout`), so launching a task on every node is the only check that finds it quickly. And a stopped `slurmdbd` is Tarek's Friday: everything works except the record. Only the last row of the script sees it.

And what about a failure that is not one: a cluster that is just busy?

---

## When the cluster is just busy

The first version of the script treated every pending job as a failure, and a smoke test that cries wolf gets switched off. With both nodes occupied by a large job, the final script reports:

```text
PASS  munge    credential encoded and decoded
PASS  ping     Slurmctld(primary) at vm is UP
PASS  nodes    2 node(s), none down or drained
WAIT  srun     cluster is busy: Unable to allocate resources: Requested nodes are busy
WAIT  sbatch   job 91 still pending after 15s (Resources)
INCONCLUSIVE (cluster busy, nothing failed)
```

That is exit status 2, a third outcome next to pass and fail, and it means "I could not tell". It deserves its own colour on a dashboard. Two cautions from the tests:

**A dead node can look busy.** After a killed `slurmd`, the batch job sat pending with the reason `Resources`, the same text a full cluster shows. The `FAIL` from `srun` outranked it, but a `WAIT` on its own is not proof of health.

**A drained node reads as busy to `srun`.** In the drained run, `srun` reported "Requested nodes are busy", while the `nodes` check printed the real cause. Read the whole report, not one line.

Run on a quiet partition, or give the smoke test its own lane (a canary partition, which [part 2](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) builds), and `WAIT` becomes rare.

Healthy clusters can fail a smoke test too.

---

## Things that make a healthy cluster fail

![Terminal strip. Reasons a healthy cluster fails the test: no time limit, so give the job a limit. Exit code 0:53, an unwritable directory. Running just after a restart, so wait a few seconds. An empty sacct, slurmdbd down or no accounting.](images/sm-false.svg)

Real causes of false failures, all seen during these tests, come in four kinds.

`sbatch: error: Please set --time, jobs without one are not accepted`: A [submit script](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) requires a time limit, and the test job had none. Fix: give the test job `-t`. The script's `SMOKE_TIME` does this.

Job `FAILED` with `ExitCode 0:53`, log says `Slurmd could not connect IO`: The submission directory was not writable by the user, so the output file could not be created. Fix: run from a writable directory, or give `-o` a path that is writable. The script uses a temporary directory.

A `WAIT` or odd result right after a restart: Probably nodes still settling after the daemons came back: a run two seconds after a restart reported `Requested nodes are busy`, and a run six seconds after did not. The cause was not isolated. Fix: wait several seconds after a restart before the check.

`sacct` empty for a job that finished: The database daemon is down, or accounting is not enabled on this cluster. Fix: that is exactly what check 6 is for. On a cluster without accounting, leave it out.

So where should the script run?

---

## Where to run it

**After every change:** a restart, a reconfigure, an upgrade, a node coming back. [Part 2](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) and [part 3](/fields/schedulers/slurm-smoke-tests/slurm-smoke-after-upgrade.md) cover the two big cases.

**On a schedule:** every few minutes from a login node, as a canary, with the result sent to your monitoring. The script's exit status is the signal. Watch the cost: each run submits a real job, so a one-minute check on a large cluster is a job per minute.

**Not as root.** Root bypasses the rules a user meets, which is where many failures live.

---

## Version notes

The script was run again on Slurm 25.11.9 and 26.05.5, on a throwaway two-node cluster with accounting on, from a login node that is a different machine from the compute nodes. Both versions gave `ALL PASS`, with one condition the test cluster above could not show: **the `sbatch` check reads the job's output file from the login node**, and the script writes it under `mktemp -d` (in `/tmp` by default). On a cluster where `/tmp` is not shared with the compute nodes, that check fails with `job N left the queue but wrote no output`, although the cluster is fine. Point it at a directory every node can see, for example `TMPDIR=/scratch/$USER ./slurm-smoke.sh`.

Everything above ran on Slurm 23.11.4. `sacctmgr ping` appeared in 24.11 and queries the status of `slurmdbd` directly, so on newer clusters it makes a cheaper accounting check than a full job. Whether it replaces the `sacct` round trip is a judgment: it proves the daemon answers, while the `sacct` check proves a job was recorded. The [version-changes page](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) lists what else moved.

---

## Back to the cluster that remembered nothing

Replay Friday at five to five. Tarek restarts the controller and runs the script. Munge, ping and the nodes pass. The `srun` and `sbatch` lines pass. Then the last line:

```text
FAIL  sacct    job 101 in the database: 'nothing'
```

It takes two minutes, and he has not left his desk. He starts `slurmdbd`, reruns the script, reads `ALL PASS`, and goes home. On Monday the report has three days of usage in it, not zero.

Nothing about this required cleverness. It required one more command than `sinfo`, run by someone who knew that "the table looks fine" and "the cluster works" are different statements.

**Takeaway:** a smoke test checks every layer a job passes through (MUNGE, controller, nodes, launching, batch, accounting), runs as an ordinary user after every change, and has three outcomes (pass, fail, inconclusive-because-busy), because each layer can fail while the one above it looks fine.

**Next:** [Measure Twice, Reconfigure Once](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) is what to do before you change `slurm.conf`, so the smoke test above has nothing to find.

<details class="callout tip hint ari">
<summary>Ari's rule: run it as a user</summary>

A smoke test is only as good as who runs it. Run it as an ordinary user, so it meets the same rules your users do.

</details>

---

## References

- [Slurm: Quick Start Administrator Guide](https://slurm.schedmd.com/quickstart_admin.html) (`-D -v`, `srun -N1 /bin/hostname`, `scontrol ping`)
- [Slurm: Troubleshooting Guide](https://slurm.schedmd.com/troubleshoot.html) (`scontrol ping`, `scontrol show node`, `scontrol show slurmd`)
- [Slurm: Upgrade Guide](https://slurm.schedmd.com/upgrades.html) (step 8, "Test key functionality")
- [Slurm: srun](https://slurm.schedmd.com/srun.html) (`--immediate`)
- [Slurm: sacct](https://slurm.schedmd.com/sacct.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [Autopsy of a Job: Reading sacct Like a Coroner](/fields/schedulers/slurm-sacct-job-forensics.md) — How to find out what happened to a job that has gone, with sacct states, exit codes (exit:signal), requeued runs, useful fields, and the neighbors scontrol, sstat and sreport.
- [Check That Slurm Still Works After a Change](/fields/schedulers/slurm-smoke-tests/quick-guide.md) — Which check to run after a change, an upgrade, a policy edit or a repair, with the command and the output that means pass.
- [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) — What Slurm's common pending reasons mean, which ones fix themselves and which never will, what users can fix without an admin, and a small triage script tested against each reason.
- [The Receptionist Who Rewrites Your Badge: job_submit.lua](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) — What the Lua job_submit plugin is, where its script lives, what it can read and return, four tested recipes (QOS routing, time limits, requeue, exclusive), and how it fails.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Check That Slurm Still Works After a Change](/fields/schedulers/slurm-smoke-tests/quick-guide.md) — Which check to run after a change, an upgrade, a policy edit or a repair, with the command and the output that means pass.
- [Does the Rulebook Still Work? Smoke-Testing QOS, Submit Rules and Preemption](/fields/schedulers/slurm-smoke-tests/slurm-smoke-policy.md) — A two-stage smoke test for QOS, submit rules and preemption: routing and refusals with no resources, then a real eviction and requeue, with a full script and its output.
- [Measure Twice, Reconfigure Once: Smoke-Testing a slurm.conf Change](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) — What a bad slurm.conf does (typo, partition naming a missing node) and the dry runs that catch it first: a snapshot diff, sbatch --test-only and a canary partition.
- [The Morning After the Upgrade: Smoke Tests for the Change You Cannot Undo](/fields/schedulers/slurm-smoke-tests/slurm-smoke-after-upgrade.md) — What to check around a Slurm upgrade: a backup proven by restoring it, versions on every node, a before/after snapshot, the control-plane smoke test, and why downgrading is not supported.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [When Smoke Becomes a Fire Drill: SchedMD's Test Suite, ReFrame and the Baseline Rule](/fields/schedulers/slurm-smoke-tests/slurm-smoke-regression-suites.md) — What SchedMD's test suite and ReFrame do, how both were run against a live test cluster, and why results only mean something against a baseline taken before the change.

</div>
