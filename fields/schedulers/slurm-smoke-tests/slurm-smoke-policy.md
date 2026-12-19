
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-smoke-tests/">Slurm Smoke Tests: Does It Still Work?</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-smoke-tests/slurm-smoke-policy">📍 Find in the palace</a></nav>

# Does the Rulebook Still Work? Smoke-Testing QOS, Submit Rules and Preemption

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 9 min read · Updated 19 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [The Cluster That Worked Perfectly and Remembered Nothing: a Two-Minute Slurm Smoke Test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md)

</div>


> **Part 4 of [Slurm Smoke Tests](/fields/schedulers/slurm-smoke-tests/README.md).** The script and every output below were run on a two-node test cluster (Slurm 23.11.4, accounting on, QOS preemption with requeue, a `job_submit.lua` that routes and refuses jobs, both `slurmd` daemons on one Ubuntu 24.04 machine). The accounts, users and the story are invented. The policy under test is the one built in [The Guest List](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) and [The Receptionist Who Rewrites Your Badge](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md). Read the [control-plane smoke test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md) first.

---

## The monitor that was refused

![Terminal panel. Omar adds a submit rule that every job must have a time limit. Backfill likes honest limits and nodes stop filling with week-long jobs. A good rule.](images/sm4-rule.svg ':class=story-sketch')

On Wednesday, Omar adds a rule to the submit script: every job must say how long it will run. It is a good rule. The backfill scheduler works better with honest time limits, and the nodes stop filling with week-long jobs nobody meant.

![Terminal panel. The is-it-up page has been green since Wednesday, but the cron test job has been refused since Wednesday with Please set time. The error went into a mail spool nobody reads.](images/sm4-green.svg ':class=story-sketch')

For two days nothing seems different. Then a researcher asks why the cluster's "is it up?" page has shown green since Wednesday morning. The page is fed by a cron job that submits a one-minute test job every five minutes. Since Wednesday, every one of those submissions has been refused with "Please set --time". The cron script printed the error into a mail spool nobody reads, and the last good result stayed on the page.

The monitor was the first casualty of the new rule, and nothing noticed, because the monitor was the thing that was supposed to notice. A smoke test for policy has two jobs: check that the rules do what they should, and be a user who is subject to them.

<details class="callout note hint">
<summary>Quick hint: What is a QOS?</summary>

Quality of service: a named tier, like `low` or `high`, that sets a job's priority and what it may preempt. Users pick one with `--qos`.

</details>

Why does policy need its own test?

---

## Why policy needs its own test

QOS tiers, account limits, a Lua submit script and preemption settings are all rules, and rules change quietly. Someone edits a QOS on Tuesday. A Lua file is replaced on Wednesday. An upgrade changes a default. None of that touches the control plane, so [the six-check smoke test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md) stays green while the policy is wrong.

The test has two stages. The first uses no resources at all: held jobs and a dry run. The second stages a real eviction, because "the rule says high beats low" and "a high job really evicted a low one and the low one came back" are different statements.

Here is the script.

---

## The script

![Terminal strip. Stage 1 checks routing and refusals and uses no resources. Stage 2 is a real preemption drill where a low job runs and a high job arrives. The monitor must be a user under the rules.](images/sm-stages.svg)

It runs as an ordinary user who belongs to the test account and may use the low QOS and the high QOS for that account. It picks an idle node on its own, cancels everything it submitted on exit, and exits non-zero on any failure.

The script is [`slurm-policy-smoke.sh`](/fields/schedulers/slurm-smoke-tests/smoke-scripts/slurm-policy-smoke.sh), a plain file you can read on this site, [open on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/slurm-smoke-tests/smoke-scripts/slurm-policy-smoke.sh) or fetch with its [raw link](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/slurm-smoke-tests/smoke-scripts/slurm-policy-smoke.sh).

Its result on the test cluster:

```text
== Stage 1: routing and rules (no resources used)
  PASS  no --qos becomes low
  PASS  --qos=high becomes high_physics
  PASS  a job without --time is refused
== Stage 2: a high job evicts a low job on node node1
  PASS  low job 114 running (qos low)
  PASS  high job 115 got the node (qos high_physics)
  PASS  low job was requeued (Restarts=1)
  PASS  low job restarted once the high job finished
  log:
    START restart=0 08:09:43
    slurmstepd-node1: error: *** JOB 114 ON node1 CANCELLED AT 2026-11-13T08:10:37 DUE TO PREEMPTION ***
    START restart=1 08:13:08
== 7 passed, 0 failed
```

The whole run took three minutes and twenty-six seconds, nearly all of it in stage 2. The log tells the story in three lines: the low job started, was cancelled "due to preemption" about 50 seconds after the high job arrived (`GraceTime` was 30 seconds, plus the controller's own tick), and started again with `restart=1`. The same job had been put back in the queue.

And what does each check prove?

---

## What each check proves

![Terminal list of policy checks: no qos lands in low, qos high becomes high_account, no time limit is refused, the high job gets the node, and the low job is requeued then restarted.](images/sm-checks.svg)

| Check | If it fails, then |
|---|---|
| `no --qos becomes low` | The submit script is not loaded, is broken, or the default routing changed. Users are now landing in the wrong tier |
| `--qos=high becomes high_<account>` | Routing for the preemptor broke. High jobs will be refused, or will run without preempting anything |
| `a job without --time is refused` | The time-limit rule is off. (The test passes when the job is *refused*) |
| `high job got the node` | The preemptor never started: `PreemptType`, `PreemptMode` or the QOS `Preempt=` list is wrong |
| `low job was requeued` | The victim was cancelled, not requeued: the QOS victim mode, `JobRequeue` or `--requeue` is wrong |
| `low job restarted` | The requeued job never came back: it is stuck pending, or held |

Two more things the script cannot see. It does not look at the *signals* the victim received, because that depends on whether the job is a batch shell or an `srun` step, and the timings are the subject of the [signals cheat sheet](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md). And it does not test that a real job's checkpoint is valid: it can prove a job was evicted and restarted, not that it resumed correctly. That needs a drill with your own workload.

The drill also showed a few things.

---

## Things the drill showed

**The victim restarted late.** The preempted job was put back in the queue at once, but it did not start again until 08:13:08, about two and a half minutes after it was cancelled, long after the high job's 15 seconds were done. The cause was not investigated, and the script's `WAIT` of 150 seconds was only just enough. If you test with a tight limit, a correct policy can look like a failure.

**A test job without `--time` is refused.** That is Omar's story, and it happened on the test cluster: the first version of the [part 1 script](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md) failed with `Please set --time, jobs without one are not accepted` until it was given `-t`. An earlier version of this drill, read against the same rule, would be refused the same way (it was not rerun). The version above passes `-t` everywhere.

**Where the eviction lands.** The script pins both jobs to one idle node with `--exclusive`, so the high job should only evict the low job the script itself started a moment earlier. It would still be better to run it on a canary partition (see [part 2](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md#rung-3-a-canary-lane)), where a real user's low job can never be the victim.

**A user with no account was not tested here.** The routing check should also be run by hand for a user with no default account: asking for `--qos=high` should produce a clear refusal.

When should you run it?

---

## When to run it

![Terminal strip. Run stage 1 after any policy change and stage 2 after a preemption change. One line per rule you care about.](images/sm-when.svg)

Run stage 1 whenever anything near the rules changes: a QOS edit, a new Lua file, a reconfigure, an upgrade. It costs nothing. Run stage 2 after any change to `PreemptType`, `PreemptMode`, QOS preemption lists or the submit script's routing, and after an upgrade. It evicts a real job, so do not put stage 2 on a schedule against production nodes.

---

## Version notes

Run on 23.11.4. For the preemption settings this page exercises, the changelogs read for the [version changes page](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md#preemption) record: 24.05 treats a job signalled during `GraceTime` as preempted under `CANCEL` and `REQUEUE`; 25.05 adds a `PRIORITY` preemption option; 26.05 applies `PreemptExemptTime` to `suspend,gang` under `preempt/partition_prio`. None of those were tried. Run the drill after an upgrade before trusting any of them.

**Rerun on 26.05.5.** `slurm-policy-smoke.sh` ran unchanged as an ordinary user on a throwaway two-node cluster with accounting, QOS preemption with requeue, `JobRequeue=0` and the page's `job_submit.lua`, with `TMPDIR` on a path the nodes share (the same caveat as the [control-plane page](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md)). Result: `7 passed, 0 failed`, in about two and a half minutes. The log showed the page's three lines: `START restart=0`, `CANCELLED ... DUE TO PREEMPTION`, `START restart=1`. Two details differ from the table above:

- The victim restarted about two minutes after the cancel (12:47:40 to 12:49:44), in the page's "late restart" range. `squeue` showed the requeued job as `PENDING` with reason `BeginTime` in between, which is the hold Slurm puts on a requeued job, so a `WAIT` below about 130 seconds can fail a correct policy.
- The eviction came 2 seconds after the high job arrived, because that test QOS had no `GraceTime`.

The by-hand check the page left undone, a user with no account asking for `--qos=high`, was run: the submit script refused it with `--qos=high needs an account; add --account=<name>`, and so did a plain job (`Invalid account or account/partition combination`).

A policy broken on purpose turned stage 1 red as the page says it should: with a submit script that does nothing, all three checks failed (`no --qos gave 'normal'`, `--qos=high gave ''`, and the job without `--time` was accepted and given a start time). Stage 2 was not run in that state.

---

## Back to the monitor that was refused

Replay Wednesday with the drill. Omar edits the submit script, and before he leaves he runs stage 1:

```text
  PASS  no --qos becomes low
  PASS  --qos=high becomes high_physics
  PASS  a job without --time is refused
```

The third line passes, which is what he wanted. Then the cron monitor, which is itself a user, runs the [control-plane test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md) and the script prints `FAIL sbatch submit refused: Please set --time`, in red, on the status page. Omar changes the monitor to pass `-t 2` and the page goes green within five minutes. The researcher never asks why the page has been green since Wednesday.

**Takeaway:** policy is code that changes quietly, so test it as a user in two stages (routing and refusals with no resources, then a real eviction and requeue), make your own monitoring subject to the same rules, and run the drill after any change to QOS, preemption settings, the submit script or the version.

**Next:** [Back From the Repair Shop](/fields/schedulers/slurm-smoke-tests/slurm-smoke-node-readiness.md) moves from the rules to the hardware: how to tell that a node is really fit to go back into service.

<details class="callout tip hint ari">
<summary>Ari's rule: make the monitor a user</summary>

Let the test submit as an ordinary user under the real rules, and send its failures somewhere a person reads.

</details>

---

## References

- [Slurm: Preemption](https://slurm.schedmd.com/preempt.html)
- [Slurm: Quality of Service (QOS)](https://slurm.schedmd.com/qos.html)
- [Slurm: job_submit plugin](https://slurm.schedmd.com/job_submit_plugins.html)
- [Slurm: sbatch](https://slurm.schedmd.com/sbatch.html) (`--test-only`, `--requeue`, `--hold`)

<!-- related-block -->
<div class="see-also">

**See also**

- [Check That Slurm Still Works After a Change](/fields/schedulers/slurm-smoke-tests/quick-guide.md) — Which check to run after a change, an upgrade, a policy edit or a repair, with the command and the output that means pass.
- [Dying Politely: Preemption, Requeue and the Signals Your Training Job Ignores](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) — How Slurm preemption modes differ, what GraceTime and --signal send and to whom, why a bash trap never fires while the trainer runs, and a requeue-safe checkpoint wrapper that cannot loop.
- [Measure Twice, Reconfigure Once: Smoke-Testing a slurm.conf Change](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) — What a bad slurm.conf does (typo, partition naming a missing node) and the dry runs that catch it first: a snapshot diff, sbatch --test-only and a canary partition.
- [The Guest List: Setting Up QOS Preemption Without Starting a War](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) — A step-by-step setup of QOS-based requeue preemption (slurm.conf, sacctmgr, who may use what), a drill that proves it works, and the quiet ways it goes wrong.
- [The Receptionist Who Rewrites Your Badge: job_submit.lua](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) — What the Lua job_submit plugin is, where its script lives, what it can read and return, four tested recipes (QOS routing, time limits, requeue, exclusive), and how it fails.
- [When Smoke Becomes a Fire Drill: SchedMD's Test Suite, ReFrame and the Baseline Rule](/fields/schedulers/slurm-smoke-tests/slurm-smoke-regression-suites.md) — What SchedMD's test suite and ReFrame do, how both were run against a live test cluster, and why results only mean something against a baseline taken before the change.
- [Who Gets Told What: Every Signal Slurm Sends, and Who Actually Hears It](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md) — Which signals Slurm sends at preemption, GraceTime, --signal, time limits and scancel, whether the batch shell or the srun steps receive them, and how late they really arrive.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Check That Slurm Still Works After a Change](/fields/schedulers/slurm-smoke-tests/quick-guide.md) — Which check to run after a change, an upgrade, a policy edit or a repair, with the command and the output that means pass.
- [The Morning After the Upgrade: Smoke Tests for the Change You Cannot Undo](/fields/schedulers/slurm-smoke-tests/slurm-smoke-after-upgrade.md) — What to check around a Slurm upgrade: a backup proven by restoring it, versions on every node, a before/after snapshot, the control-plane smoke test, and why downgrading is not supported.
- [When Smoke Becomes a Fire Drill: SchedMD's Test Suite, ReFrame and the Baseline Rule](/fields/schedulers/slurm-smoke-tests/slurm-smoke-regression-suites.md) — What SchedMD's test suite and ReFrame do, how both were run against a live test cluster, and why results only mean something against a baseline taken before the change.

</div>
