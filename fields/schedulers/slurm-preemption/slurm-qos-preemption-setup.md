
<div class="ctx-data" hidden data-section="step-3-let-people-use-the-tiers" data-text="Tiers: low (requeue, GraceTime 2 min) is evicted · high_bio and high_physics may evict low · Slurm 23.11.4"></div>
<div class="ctx-data" hidden data-section="step-4-prove-it-with-a-drill" data-text="Tiers: low (requeue, GraceTime 2 min) is evicted · high_bio and high_physics may evict low · Slurm 23.11.4"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-preemption/">Dying Politely: Preemption, Requeue and Signals</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-preemption/slurm-qos-preemption-setup">📍 Find in the palace</a></nav>

# The Guest List: Setting Up QOS Preemption Without Starting a War

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 11 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them](/fields/schedulers/slurm-accounting-multi-tenancy.md)

</div>


> The [preemption page](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) explains what preemption *is*. This page is the other half: the commands that switch it on. Everything here was run on a two-node test cluster (Slurm 23.11.4, accounting on, both `slurmd` daemons on one Ubuntu 24.04 machine) and then adapted to read well. The names are invented. Your site's defaults, and your Slurm version, may differ, so run the drill in step 4 before you trust it.

---

## The Thursday before the deadline

![Terminal panel. Priya has a paper due Monday and submits a job for 8 GPUs. It is PD with reason Resources: every GPU is busy.](images/pe2-thursday.svg ':class=story-sketch')

It is Thursday evening. The bio lab has a paper due Monday, and Priya needs eight GPUs for a final run. All the GPUs are busy. Most of them are held by a hyperparameter sweep that a student in another time zone started three days ago, and that, honestly, could stop and restart tomorrow without anyone noticing.

![Terminal panel. A hyperparameter sweep has been running for three days under the low QOS. Dana's comment: the sweep should step aside politely and rejoin the line, which has to be set up beforehand.](images/pe2-sweep.svg ':class=story-sketch')

Dana, the admin, has three options. Message the student and wait for a reply that arrives Saturday. Cancel the sweep and lose the student's trust forever. Or have set things up beforehand, so the scheduler can ask the sweep to step aside, politely, and put it back in line afterwards.

The third option takes four small steps. None of them is hard, but each has one sentence of fine print, and the fine print is the whole page.

---

## Three dials, one cluster

![Terminal map of three dials that must agree. slurm.conf says use QOS rules and requeue victims. The accounting database says low exists and high_bio may evict low. The associations say users of account bio may submit to high_bio.](images/pe2-dials.svg)

<details class="callout note hint">
<summary>Quick hint: What is a QOS?</summary>

A **QOS** (quality of service) is a named bundle of limits and priority that a job can run under. Here the <span class="echo" tabindex="0" data-echo="a named bundle of limits and priority that a job can run under; here the names are the tiers">QOS</span> names are the tiers: `low` jobs may be evicted, `high_bio` jobs may evict them.

</details>

Preemption by <span class="echo" tabindex="0" data-echo="a named bundle of limits and priority that a job can run under; here the names are the tiers">QOS</span> is not one setting. It is three settings living in three places, and they have to agree:

| The setting | Lives in | It says |
| --- | --- | --- |
| Preemption on, and how | `slurm.conf` | "Use QOS rules; victims are requeued" |
| The tiers themselves | The accounting database (`sacctmgr`) | "`low` exists; `high_bio` may evict `low`" |
| Who may use which tier | Associations (`sacctmgr`) | "Users in account `bio` may submit to `high_bio`" |

A fourth, optional piece decides which tier a job *lands in* when the user doesn't say. That is either a default <span class="echo" tabindex="0" data-echo="a named bundle of limits and priority that a job can run under; here the names are the tiers">QOS</span> on the association or the [Lua submit script](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md). Neither is preemption itself: they only put a label on the job.

---

## Step 1: switch preemption on

![Terminal strip. Step 1 sets PreemptType preempt/qos, PreemptMode REQUEUE and AccountingStorageEnforce with associations and qos. A change of PreemptType needs a restart of slurmctld; reconfigure is not enough.](images/pe2-step1.svg)

Preemption is **off by default** (`PreemptMode=OFF`). In `slurm.conf`:

```text
# in slurm.conf: compare job QOS levels to decide who may preempt whom
PreemptType=preempt/qos
# a preempted job goes back in the queue
PreemptMode=REQUEUE
# enforce accounting limits and QOS rules
AccountingStorageEnforce=associations,qos
```

`PreemptType` picks the rulebook. It takes **one** value, so <span class="echo" tabindex="0" data-echo="a named bundle of limits and priority that a job can run under; here the names are the tiers">QOS</span> rules and partition-priority rules are alternatives, not layers. `PreemptMode` is the cluster-wide fate of a victim, and each QOS can override it.

Check what the controller actually loaded:

```bash
# the settings that decide how preemption behaves (grep -E: regex, ^ = line
# start)
scontrol show config | grep -E '^Preempt|^AccountingStorageEnforce|^JobRequeue|^KillWait'
```

```text
PreemptType             = preempt/qos
PreemptMode             = REQUEUE
KillWait                = 30 sec
```

> [!WARNING]
> Changing `PreemptType` needs a restart of `slurmctld`; `scontrol reconfigure` is not enough. A restart does not touch running jobs, but submissions fail for a few seconds while the daemon is down, so pick a quiet moment.

`AccountingStorageEnforce` needs `qos` in it, or Slurm does not hold users to the QOS they are allowed. That is the same switch described in [the accounting page](/fields/schedulers/slurm-accounting-multi-tenancy.md#turning-it-on-safely).

Step 2: the two tiers.

---

## Step 2: define the two tiers

![Terminal strip. sacctmgr show qos: the low tier has PreemptMode requeue and a GraceTime of two minutes. high_physics and high_bio each list Preempt equal to low. Preempt goes on the preemptor; PreemptMode, GraceTime and PreemptExemptTime go on the victim.](images/pe2-step2.svg)

One <span class="echo" tabindex="0" data-echo="the tier that gets evicted; PreemptMode, GraceTime and PreemptExemptTime go on it">victim</span> tier, and one high tier per account that is allowed to evict:

```bash
# the tier that gets evicted
sacctmgr -i add qos low Priority=10
# requeue on preemption, 120 s grace, protected for the first 30 minutes
sacctmgr -i modify qos low set PreemptMode=requeue GraceTime=120 PreemptExemptTime=00:30:00

# one high tier per account, each allowed to evict "low"
for acct in physics bio; do
    # create high_physics, then high_bio, with a high priority
    sacctmgr -i add qos "high_${acct}" Priority=1000
    # allow it to preempt jobs in low
    sacctmgr -i modify qos "high_${acct}" set Preempt=low
done

# check the result as a table (%14 = column width)
sacctmgr show qos format=Name%14,Priority,Preempt%14,PreemptMode,GraceTime,PreemptExemptTime
```

```text
          Name   Priority        Preempt PreemptMode  GraceTime   PreemptExemptTime
-------------- ---------- -------------- ----------- ---------- -------------------
        normal          0                    cluster   00:00:00
           low         10                    requeue   00:02:00            00:30:00
  high_physics       1000            low     cluster   00:00:00
      high_bio       1000            low     cluster   00:00:00
```

`cluster` in the `PreemptMode` column means "use the cluster-wide mode from `slurm.conf`". Only `low` overrides it.

The settings sit on opposite sides, and mixing them up is the commonest mistake:

| Setting | Goes on | Which QOS | Meaning |
| --- | --- | --- | --- |
| `Preempt=low` | the **preemptor** | `high_bio` | "I may evict these QOSs" |
| `PreemptMode`, `GraceTime`, `PreemptExemptTime` | the **victim** | `low` | "this is what happens to me, and when" |

`Priority` helps order the queue, but under `preempt/qos` it is the `Preempt=` list that decides who may evict whom. A high-`Priority` QOS with no `Preempt=` evicts nobody.

`PreemptExemptTime` is a minimum runtime before a job may be evicted. It is a good idea in production (nobody wants a job evicted a minute after it starts) and a trap in a drill, where it makes nothing happen for half an hour. Set it to `00:00:00` while testing.

<details class="callout tip hint ari">
<summary>Ari's rule: Preempt= on the preemptor, GraceTime on the victim</summary>

Mixing up the two sides is the commonest mistake. `Preempt=low` goes on `high_bio`; `PreemptMode`, `GraceTime` and `PreemptExemptTime` go on `low`.

</details>

Step 3: who may use them.

---

## Step 3: let people use the tiers

![Terminal strip. Step 3 adds the tiers low and high_bio to the account with plus-equals. A job with no QOS gets the association's DefaultQOS, low. A job typing high can be rewritten to high_bio by the Lua submit script.](images/pe2-step3.svg)

A QOS nobody may submit to is a very tidy decoration. Add both tiers to each account, with `+=` so existing QOSs are kept:

```bash
# let each account use low and its own high QOS (+= adds to the allowed list)
for acct in physics bio; do
    sacctmgr -i modify account name="$acct" set qos+=low,"high_${acct}"
done
# which QOS each account/user pair may use
sacctmgr show assoc format=Account%12,User%12,DefaultQOS,QOS%30
```

Now the question from the beginning: which tier does a job get when the user types nothing? Two answers, and both work:

| Way | How | Good for |
| --- | --- | --- |
| Default QOS on the association | `sacctmgr modify user laila set DefaultQOS=low` | plain defaults, nothing to maintain |
| Submit script | [`job_submit.lua`](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) | rewriting what the user typed, e.g. `--qos=high` into `high_<account>` |

In the test cluster, a job submitted with no `--qos` by a user whose `DefaultQOS` was `low` came out as `low`, with the submit script doing nothing. If "everyone types `--qos=high_bio` themselves" is acceptable, you can stop here and skip Lua entirely.

There is a different route: partition priority.

---

## Partition priority instead?

![Terminal map. preempt/qos fits when policy follows groups, projects or users and you want several tiers in one partition. preempt/partition_prio fits when the cluster is already split into queues such as high and low over the same nodes. PreemptType takes one value.](images/pe2-partprio.svg)

The same idea works with `PreemptType=preempt/partition_prio`: a job in a partition with a higher `PriorityTier` may evict jobs in a lower-tier partition that share its nodes. Choose by how your cluster is already organized:

| Choose | When |
|---|---|
| `preempt/qos` | Policy follows groups, projects or users; you want several tiers in one partition |
| `preempt/partition_prio` | The cluster is already split into queues such as `high` and `low`, over the same nodes |

You cannot mix them. Pick one, and remember that changing it is a controller restart.

Now prove it works, with a drill.

---

## Step 4: prove it with a drill

![Terminal strip. The drill result. sacct with the D option lists job 55 in the low QOS twice, first PREEMPTED, then RUNNING again, with job 56 in high_physics COMPLETED between them. scontrol shows Requeue=1 Restarts=1, the proof of a requeue rather than a cancel.](images/pe2-drill.svg)

Before Dana trusts any of it, she tests it. Do this on a quiet node, as a normal user in a real account. Give `low` drill-sized settings first, `PreemptExemptTime=00:00:00` and a short `GraceTime`, and put the real values back afterwards:

```bash
# shrink the grace to 30 s and drop the protected period, to make the drill
# fast
sacctmgr -i modify qos low set GraceTime=30 PreemptExemptTime=00:00:00
```

Then two jobs on one node, `--exclusive` so they cannot share it:

```bash
# 1. the victim: low QOS, requeueable, appends to its log
# --parsable prints just the job ID; -w node1 pins to that node;
# --exclusive takes the whole node; --wrap runs a one-line command
L=$(sbatch --parsable -A physics --qos=low -w node1 --exclusive --requeue \
      --open-mode=append -o low.out --wrap='sleep 600')

# 2. wait until it is RUNNING, then land the preemptor on the same node
H=$(sbatch --parsable -A physics --qos=high_physics -w node1 --exclusive --wrap='sleep 5')

# 3. once the high job is COMPLETED (about a minute or two): what happened?
# -X = one line per job; -D = include requeued runs; -P = pipe-separated
sacct -X -D -j $L,$H -o JobID,QOS%12,State%12 -P
# how many times the victim was requeued and restarted
scontrol show job $L | grep -oE 'Requeue=[0-9]+ Restarts=[0-9]+'
```

```text
JobID|QOS|State
55|low|PREEMPTED
56|high_physics|COMPLETED
55|low|RUNNING
Requeue=1 Restarts=1
```

Read the output like a detective. Job `55` appears twice because `-D` shows every run of a requeued job: first run `PREEMPTED`, second run `RUNNING` again. `Restarts=1` is the proof of a requeue, as opposed to a cancel. And the preemptor ran, which is the point.

After the high job finishes, the <span class="echo" tabindex="0" data-echo="the tier that gets evicted; PreemptMode, GraceTime and PreemptExemptTime go on it">victim</span> starts again on its own. A script that does not look for its own checkpoint will start from the top, which is why the [preemption page](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) spends so long on resuming.

> [!NOTE]
> The drill's <span class="echo" tabindex="0" data-echo="the tier that gets evicted; PreemptMode, GraceTime and PreemptExemptTime go on it">victim</span> used `sleep`, which dies on the first `SIGTERM`, so the <span class="echo" tabindex="0" data-echo="the tier that may evict others; the Preempt setting goes on it">preemptor</span> started as soon as the victim was told. A real training job that ignores `SIGTERM` gets `KillWait` (30 seconds here) on top of the grace time before `SIGKILL`. The [signals cheat sheet](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md) has the measured timings.

Then the ways it goes quietly wrong.

---

## Five ways this goes quietly wrong

![Terminal list of five ways QOS preemption goes quietly wrong, symptom then cause: the victim is gone with no second run, because it was not requeueable; nothing is evicted, because Preempt is missing; nothing for half an hour, because of PreemptExemptTime; Invalid qos specification, because the QOS is not in the association; a high job waits behind a low one, because of exclusive by user.](images/pe2-wrong.svg)

| Symptom | Cause | Check |
| --- | --- | --- |
| The victim is **gone**, not requeued. `sacct` shows `PREEMPTED` and no second run | it was not requeueable: `JobRequeue=0` and no `--requeue` | `scontrol show job <id>` shows `Requeue=0`. Set `JobRequeue=1`, or make the [submit script](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md#recipe-3-make-the-victims-requeueable) set it |
| Nothing is ever evicted | `Preempt=` is missing on the high QOS, or on the wrong side | `sacctmgr show qos format=Name,Preempt` |
| Nothing is evicted for the first half hour | `PreemptExemptTime` is longer than the job has run | the exempt time on the victim QOS |
| `Invalid qos specification` on submit | the user's association does not include that QOS | `sacctmgr show assoc user=<name> format=Account,QOS%30` |
| A high job still waits behind a low one | the low job asked for `--exclusive=user` or `--exclusive=mcs`, which block cross-user preemption | plain `--exclusive` was fine in the test; see the [preemption page](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md#preemption-fine-print) |

Two more are worth a sentence each. Jobs that were already running or pending before you switched this on keep their old QOS and are not preemptible until they finish, and that is a feature. And `PreemptMode=SUSPEND` keeps a suspended job's GPUs allocated, so for [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") clusters requeue is the mode that actually frees anything.

And how to roll it out, and back.

---

## Rolling it out, and back

The safe order is the order of the steps, because each one is invisible until the next:

1. Create the QOSs and grant them to accounts (steps 2 and 3). Nothing changes yet.
2. Set the `slurm.conf` lines (step 1). If `PreemptType` changed, restart `slurmctld` in a quiet moment.
3. Run the drill (step 4) on one node.
4. Only then tell users the `low` tier exists.

To roll back, set **both** `PreemptType=preempt/none` and `PreemptMode=OFF`, and restart `slurmctld`. Together is the point: in the test, `preempt/none` with `PreemptMode=REQUEUE` was refused with "PreemptType and PreemptMode values incompatible", and the controller would not start. With both set, it started and a high-QOS job simply waited (`Resources`) instead of evicting anything. The QOSs can stay in the database. Unused QOSs cost nothing.

Versions changed a few things.

---

## Version notes

The drill output on this page came from Slurm 23.11.4. Since then: 24.05 treats a job that was signalled during `GraceTime` as preempted for `CANCEL` and `REQUEUE`; 25.05 adds a `PRIORITY` option and removes a deleted QOS from other QOSes' preempt lists; 26.05 applies `PreemptExemptTime` to `suspend,gang` under `preempt/partition_prio`. Rerun the drill after any upgrade. [Version changes 23.11 to 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md#preemption) has the list.

The drill was run again on Slurm 26.05.5, on a throwaway two-node cluster with accounting on, with the commands of steps 1 to 4 and the `qos` and `sacctmgr` output unchanged. It still ends with `PREEMPTED`, the high job `COMPLETED`, and `Requeue=1 Restarts=1`; `Invalid qos specification` and "nothing is evicted without `Preempt=`" (the high job waited `Resources` for 75 s, longer than the grace) also held. What differed:

- **The <span class="echo" tabindex="0" data-echo="the tier that gets evicted; PreemptMode, GraceTime and PreemptExemptTime go on it">victim</span> does not run again at once.** After the requeue it sat `PENDING` with reason `BeginTime` for about 2 minutes (eligible 2 minutes 1 second after the eviction, started 29 seconds after that). A `sacct -D` taken right after the high job ends shows `PENDING`, not the second `RUNNING`; look again after a couple of minutes.
- **Grace timing, observed only.** With `GraceTime=30`, the evicted job ended 32 seconds after the <span class="echo" tabindex="0" data-echo="the tier that may evict others; the Preempt setting goes on it">preemptor</span> was submitted in one run (`--wrap='sleep 600'`) and 54 seconds after in another (`--wrap='exec sleep 600'`). The preemptor never started before the grace had run out. The gap is the controller's tick: the end of the grace is noticed 41 to 55 seconds after submission, and the moment varies from run to run (see the [signals cheat sheet](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md)), so treat these as two observations of that spread.
- **The `grep` in step 1 prints more.** It now also matches `PreemptParameters` and a cluster-wide `PreemptExemptTime`.

---

## Back to the Thursday

![Terminal strip. Priya submits with qos high, which becomes high_bio. The sweep is told and requeued. The student finds one extra log line and a job still running. Nobody sent a message and nobody cancelled anything.](images/pe2-back.svg)

Replay the evening with this page applied. Priya submits with `--qos=high`, which becomes `high_bio` on the way in. The scheduler looks at the nodes, finds the sweep running under `low`, sends it a polite signal and, once the grace time is up, puts it back in the queue. The sweep's own script, which saves a checkpoint every hour, picks up where it left off the moment a node is free.

The student wakes up in the morning to a log with one extra line and a job that is still running. Nobody sent a message. Nobody cancelled anything. Priya's run finished on Friday afternoon.

**Takeaway:** preemption by QOS is three settings that must agree (`slurm.conf`, the QOS rules, and who may use them), `Preempt=` goes on the <span class="echo" tabindex="0" data-echo="the tier that may evict others; the Preempt setting goes on it">preemptor</span> and `GraceTime` on the victim, and only a drill with `Restarts=1` proves it works.

**Next:** [The Receptionist Who Rewrites Your Badge](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) shows how a submit script routes jobs into these tiers automatically.

---

## References

- [Slurm: Preemption](https://slurm.schedmd.com/preempt.html)
- [Slurm: Quality of Service (QOS)](https://slurm.schedmd.com/qos.html)
- [Slurm: sacctmgr](https://slurm.schedmd.com/sacctmgr.html)
- [Slurm: slurm.conf](https://slurm.schedmd.com/slurm.conf.html) (`PreemptType`, `PreemptMode`, `JobRequeue`, `KillWait`)

<!-- related-block -->
<div class="see-also">

**See also**

- [Autopsy of a Job: Reading sacct Like a Coroner](/fields/schedulers/slurm-sacct-job-forensics.md) — How to find out what happened to a job that has gone, with sacct states, exit codes (exit:signal), requeued runs, useful fields, and the neighbors scontrol, sstat and sreport.
- [Does the Rulebook Still Work? Smoke-Testing QOS, Submit Rules and Preemption](/fields/schedulers/slurm-smoke-tests/slurm-smoke-policy.md) — A two-stage smoke test for QOS, submit rules and preemption: routing and refusals with no resources, then a real eviction and requeue, with a full script and its output.
- [Dying Politely: Preemption, Requeue and the Signals Your Training Job Ignores](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) — How Slurm preemption modes differ, what GraceTime and --signal send and to whom, why a bash trap never fires while the trainer runs, and a requeue-safe checkpoint wrapper that cannot loop.
- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [Limits That Wait Forever: QOS and Account Limits in Practice](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md) — How Slurm QOS and account GPU limits behave on a real queue - the job that never runs, the second QOS that slips past a cap, partition QOS, DenyOnLimit, and live usage via assoc_mgr.
- [Set Up QOS Preemption and Make Jobs Survive It](/fields/schedulers/slurm-preemption/quick-guide.md) — Steps to switch on QOS preemption, prove it with a drill, add a submit rule, and make a training job catch its warning and requeue.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- [The Receptionist Who Rewrites Your Badge: job_submit.lua](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) — What the Lua job_submit plugin is, where its script lives, what it can read and return, four tested recipes (QOS routing, time limits, requeue, exclusive), and how it fails.
- [Who Gets Told What: Every Signal Slurm Sends, and Who Actually Hears It](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md) — Which signals Slurm sends at preemption, GraceTime, --signal, time limits and scancel, whether the batch shell or the srun steps receive them, and how late they really arrive.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Autopsy of a Job: Reading sacct Like a Coroner](/fields/schedulers/slurm-sacct-job-forensics.md) — How to find out what happened to a job that has gone, with sacct states, exit codes (exit:signal), requeued runs, useful fields, and the neighbors scontrol, sstat and sreport.
- [Does the Rulebook Still Work? Smoke-Testing QOS, Submit Rules and Preemption](/fields/schedulers/slurm-smoke-tests/slurm-smoke-policy.md) — A two-stage smoke test for QOS, submit rules and preemption: routing and refusals with no resources, then a real eviction and requeue, with a full script and its output.
- [Dying Politely: Preemption, Requeue and the Signals Your Training Job Ignores](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) — How Slurm preemption modes differ, what GraceTime and --signal send and to whom, why a bash trap never fires while the trainer runs, and a requeue-safe checkpoint wrapper that cannot loop.
- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [Set Up QOS Preemption and Make Jobs Survive It](/fields/schedulers/slurm-preemption/quick-guide.md) — Steps to switch on QOS preemption, prove it with a drill, add a submit rule, and make a training job catch its warning and requeue.
- [Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them](/fields/schedulers/slurm-accounting-multi-tenancy.md) — How slurmctld, slurmd, slurmdbd and sacctmgr split the work of multi-tenant accounting, why limits you set can silently do nothing, and how associations, TRES limits, QOS and fairshare fit together.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- and 2 more

</div>
