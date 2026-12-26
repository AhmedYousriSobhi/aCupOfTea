
<div class="ctx-data" hidden data-section="why-your-trap-never-fires" data-text="Tested on Slurm 23.11.4, two nodes · GraceTime=30: srun steps got SIGTERM in about 1 s, the batch shell heard nothing"></div>
<div class="ctx-data" hidden data-section="a-requeue-safe-wrapper" data-text="Tested on Slurm 23.11.4, two nodes · GraceTime=30: srun steps got SIGTERM in about 1 s, the batch shell heard nothing"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-preemption/">Dying Politely: Preemption, Requeue and Signals</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals">📍 Find in the palace</a></nav>

# Dying Politely: Preemption, Requeue and the Signals Your Training Job Ignores

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 18 min read · Updated 24 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="keep-note"><div><span class="keep-label">Hold onto</span> requeue means start the script again, so your script has to find its own last checkpoint.</div><div><span class="keep-label">Fine to forget</span> the exact timings of each signal; they are for looking up when a trap misbehaves.</div></div>


> Preemption behavior comes from SchedMD's Preemption guide for Slurm 26.05. Signal details come from site documentation and the `sbatch` options as described there. Where a paragraph says **Tested**, the behavior was measured on a two-node test cluster running Slurm 23.11.4, so it can differ from the 26.05 guide and from your version. The wrapper script is still a sketch and was not run as a whole, so test it with a short job before trusting a week-long run to it. The [signals cheat sheet](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md) holds the measured timelines.

* * *

## The week-long run that wasn't

![Terminal panel. A researcher's training job submitted on Friday to a low-priority partition is RUNNING after two days. A comment says it saves a checkpoint every 6 hours.](images/pe1-friday.svg ':class=story-sketch')

A researcher submits a training job to a low-priority partition on Friday. It runs happily until Sunday, when someone from a better-funded group submits a job that needs those nodes. Slurm <span class="echo" tabindex="0" data-echo="Slurm puts the job back in the queue; when it runs again, its script starts from the top">requeues</span> the researcher's job. The training script, which saves a <span class="echo" tabindex="0" data-echo="a saved copy of a job&#x27;s progress, so a restart can continue from it instead of from zero">checkpoint</span> every six hours, restarts from the beginning of the script. The latest checkpoint is five hours old, and the script never looks for it.

![Terminal panel. On Sunday another group needs the nodes. sacct with the D option shows the job PREEMPTED and then RUNNING again, restarted from the beginning of the script.](images/pe1-sunday.svg ':class=story-sketch')

Nobody did anything wrong in the dramatic sense. Everybody just assumed that "<span class="echo" tabindex="0" data-echo="Slurm puts the job back in the queue; when it runs again, its script starts from the top">requeue</span>" meant "resume". It means "start the script again". What happens next is up to your script.

<details class="callout note hint">
<summary>Quick hint: What is a checkpoint, and what is requeue?</summary>

A **checkpoint** is a saved copy of a job's progress, so a restart can continue from it instead of from zero. **Requeue** means Slurm puts the job back in the queue; when it runs again, its script starts from the top.

</details>

So how does Slurm actually evict a job?

* * *

## Four ways to be evicted

![Terminal map of the four PreemptMode values. CANCEL: cancelled, simple and final. REQUEUE: back in line, needs the requeue option. SUSPEND: paused, the GPUs stay held, always needs GANG. OFF: nothing, the default.](images/pe1-modes.svg)

`PreemptMode` decides what happens to a job that gets pushed off its resources. The Preemption guide lists the modes:

| Mode | What happens to the victim | Fine print |
|---|---|---|
| `CANCEL` | Cancelled | Simple and final |
| `REQUEUE` | Requeued, or cancelled if it cannot be | The job needs `--requeue`, or the cluster-wide `JobRequeue=1`. Without either, it is **cancelled** |
| `SUSPEND` | Paused in memory, resumed later by the gang scheduler | Always needs the `GANG` option. Memory stays occupied |
| `OFF` | Nothing, preemption is disabled | The default |

`PreemptType` decides *who* may preempt whom: `preempt/partition_prio` compares partition `PriorityTier` values, and `preempt/qos` uses rules stored in the accounting database. `PreemptMode` can then be set per partition or per [QOS](/references/glossary?id=qos "Quality of Service: Slurm's spelling of QoS: a named set of limits and priorities attached to jobs."), so one cluster can <span class="echo" tabindex="0" data-echo="Slurm puts the job back in the queue; when it runs again, its script starts from the top">requeue</span> one queue and suspend another.

**Tested:** a victim with `JobRequeue=0` and no `--requeue` ended as `PREEMPTED` and vanished from the queue; the same eviction with the job requeueable left a second run waiting. Two more details from the same tests: `PreemptType=preempt/none` is the off switch, but it must be paired with `PreemptMode=OFF`, because `preempt/none` with `PreemptMode=REQUEUE` is refused and the controller will not start.

And `PreemptMode` accepted a `WITHIN` modifier (shown as `WITHIN,REQUEUE`), though what it does was not tested. The commands to set all of this up are in [the QOS preemption setup page](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md).

> [!WARNING]
> Suspend and GPUs make an awkward couple. The [GRES](/references/glossary?id=gres "Generic RESource: Slurm's way of describing things other than CPUs and memory, such as GPUs, that a job can ask for.") guide says that when a job is suspended, its generic resources **do not become available to other jobs**. A suspended job keeps its GPUs allocated, so suspending is a poor way to free GPUs for a preemptor. <span class="echo" tabindex="0" data-echo="Slurm puts the job back in the queue; when it runs again, its script starts from the top">Requeue</span> or cancel is the way to actually release them.

The politest of the four is `GraceTime`. What exactly does it promise?

* * *

## GraceTime: the polite notice (and its twist)

So did Slurm warn the job before pulling the plug? There are two different notices, and the first is `GraceTime`.

<details class="callout note hint">
<summary>Quick hint: What is a signal?</summary>

When a process is stopped from outside, the system sends it a signal, a small numbered message. `SIGTERM` means "please stop" and the process may clean up first; `SIGKILL` cannot be caught and ends it at once; `SIGCONT` resumes a paused process.

</details>

`GraceTime` (per partition or QOS) gives a victim some time to react. Four facts, per the guide.

The default is **0**, meaning no delay.

When a job is selected for preemption, its end time becomes now plus `GraceTime`, or stays as it was if that is already sooner. A job whose time limit would expire first gets only what is left of it.

The job is **immediately** sent `SIGCONT` and `SIGTERM`.

When the new end time arrives, it gets the sequence again: `SIGCONT`, `SIGTERM`, then `SIGKILL`.

Read that again: the job receives `SIGTERM` **twice**. Once when preemption starts, and once when the grace period ends. A handler that <span class="echo" tabindex="0" data-echo="a saved copy of a job&#x27;s progress, so a restart can continue from it instead of from zero">checkpoints</span> and then exits will be fine. A handler that does something irreversible on every `SIGTERM` will do it twice, so make yours idempotent.

![A timeline with two lanes, the srun steps and the batch shell. The preemptor arrives at zero and GraceTime opens a 30 second window. About one second later only the srun steps get SIGCONT and SIGTERM. The end of the window is noticed late, about 55 seconds in the test, and then both lanes are signalled, the srun steps for the second time. SIGKILL follows after KillWait.](images/pe-sc-grace.svg ':class=scrolly')

1. A preemptor arrives. With `GraceTime=30`, the victim's end time becomes now plus 30 seconds.
2. About a second later the `srun` steps get `SIGCONT` and `SIGTERM`. The batch shell hears nothing yet.
3. Slurm notices the end of the window late (about 55 seconds in our test). Now everyone is signalled, and the `srun` steps hear `SIGTERM` for the second time.
4. A job that ignores `SIGTERM` gets `KillWait` (30 seconds there) and then `SIGKILL`. Only after that does the preemptor start.

> [!WARNING]
> **Tested: "the job" here means the job's `srun` steps.** With `GraceTime=30`, a step started with `srun` got `SIGTERM` and `SIGCONT` about a second after the preemptor was submitted. The **batch shell** heard nothing at that moment, and was told only when the grace period ended. A command in your script that is not behind `srun` is a child of the batch shell, so it misses the early warning too. Section [A requeue-safe wrapper](#a-requeue-safe-wrapper) runs the trainer exactly that way, so read its note before relying on `SIGTERM`.

<details class="callout note hint">
<summary>Quick hint: What is KillWait?</summary>

The pause Slurm leaves between `SIGTERM` and `SIGKILL` when it ends a job: 30 seconds on the test cluster. A job that ignores `SIGTERM` gets that long to finish.

</details>

A few more things are worth knowing.

**The end of the window is noticed late.** On the test cluster a 30-second grace period was noticed at about 33, 41 and 55 seconds, and a 60-second one at 64 and 83. A job that ignores `SIGTERM` then gets `KillWait` (30 seconds there) before `SIGKILL`, and only after that does the preemptor start. Budget the <span class="echo" tabindex="0" data-echo="a saved copy of a job&#x27;s progress, so a restart can continue from it instead of from zero">checkpoint</span> accordingly. The budget is one division: checkpoint size over the *write* speed of your storage. A big one doesn't fit in 30 seconds on any normal system (15 TB at 62 GB/s takes 4 minutes), and [Tiers and sizing](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md#the-way-back-a-checkpoint-is-not-a-small-file-with-a-big-name) has the table.

**A job that exits early still counts as preempted.** If the job leaves before `GraceTime` runs out, Slurm handles it according to `PreemptMode`, regardless of *why* it exited. It cannot tell a clean <span class="echo" tabindex="0" data-echo="a saved copy of a job&#x27;s progress, so a restart can continue from it instead of from zero">checkpoint</span> exit from an unrelated crash that happened to land in the window.

**`GraceTime` is not used with `SUSPEND`.** There is a separate `suspend_grace_time` for that.

`GraceTime` is one notice. `--signal` is the other.

* * *

## --signal: the other notice

![Terminal strip. The sbatch option signal equals B:USR1@300 broken down: B means the batch shell only, USR1 is the signal, and @300 means 300 seconds before the limit. The signal can arrive up to 60 seconds early, so treat the lead time as a minimum.](images/pe1-signal.svg)

`GraceTime` is set by the admin and only matters when a job is preempted. `--signal` is set by the user and fires when the job is within N seconds of its **end time**. Because preemption moves the end time to "now plus `GraceTime`", you might expect it to fire at preemption too, if `GraceTime` is shorter than the lead time you asked for. One university guide describes it that way.

**Tested: it does not, unless the admin asks for it.** With `GraceTime=60` and `--signal=B:USR1@300`, the batch shell received no `USR1` at preemption and heard only the final `SIGTERM`. With `PreemptParameters=send_user_signal` set in `slurm.conf`, the same job received `USR1` about a second after the preemptor was submitted. That parameter is what turns `--signal` into a real preemption warning, and it is an admin setting. Format:

```bash
# send SIGUSR1 to the batch shell (B:) 300 seconds before the time limit
#SBATCH --signal=B:USR1@300
```

| Part | Meaning |
|---|---|
| `B:` | Send only to the batch shell (the script itself). Without it, the signal goes to the job steps instead, not to the batch script |
| `USR1` | The signal. A user-defined one is a good choice, because `srun` passes it through |
| `@300` | Send it 300 seconds before the limit. With no number, the default is 60 |

The important footnote: because of how Slurm handles events, the signal can arrive **up to 60 seconds earlier** than requested. Treat the lead time as a minimum, not an appointment.

**Tested:** on a 2-minute job, `--signal=B:USR1@90` arrived at 68 seconds, 52 seconds before the end instead of 90, and the time limit itself was enforced about 26 seconds late. The controller works on a periodic tick, so the lead time is approximate in both directions, and the safe plan is a checkpoint that fits the smaller window.

How this fits with the other clock, `KillWait`: on a cancel or a time limit, the sequence is `SIGTERM`, then a `KillWait` pause (30 seconds on the sites I read), then `SIGKILL`. If your checkpoint takes longer than that, `--signal` is how you buy more time. Site documentation puts it well: a checkpoint plus final sync has to fit inside whichever window you actually have.

### Try it: Who hears the warning?

> **What it shows:** set `--requeue`, `JobRequeue`, `GraceTime` and `send_user_signal`, and see whether the evicted job comes back and which listener, the batch shell or an `srun` step, gets the early warning.
> **Start with:** Experiment 1 (the same eviction with two fates).

[Who hears the warning? lab](/fields/schedulers/labs/preempt-fate.html#embed ':ignore')

<details>
<summary>No lab here? Two settings, written out</summary>

**`GraceTime` 30 s, `send_user_signal` off:** the `srun` step gets `SIGTERM` and `SIGCONT` about a second after the preemptor arrives; the batch shell hears nothing until the window ends, about 55 to 64 seconds in the tests.

**Same, with `send_user_signal` on:** the batch shell also gets its `--signal=B:USR1@300` signal, `USR1`, about a second after preemption starts.

**No `--requeue` and `JobRequeue=0`:** the victim is cancelled; `sacct` shows `PREEMPTED` and no second run.

</details>

Both notices arrive as signals. So why does your trap never fire?

* * *

## Why your trap never fires

![Terminal strip. With python train.py in the foreground, the bash trap waits until it ends, perhaps 11 hours. With python train.py in the background followed by wait, the trap can run at once.](images/pe1-trap.svg)

Suppose the researcher adds a trap. Here is the bug that eats weekends. The script says:

```bash
# ask Slurm for the early warning signal
#SBATCH --signal=B:USR1@300
# when USR1 arrives, run these commands (but only once the foreground command ends)
trap 'echo caught it; ./save_checkpoint.sh' USR1
python train.py        # runs for 11 hours
```

and the trap does not run until `train.py` finishes. That is how bash works: a trap handler runs after the current foreground command completes. If the foreground command is the thing that runs for hours, the signal sits waiting while `SIGKILL` approaches.

The cure is to run the long command in the background and `wait` for it. `wait` is interruptible by trapped signals, so the handler can run at once. This is also the structure that university cluster guides use in their checkpoint wrappers.

The trainer must cooperate too. A signal handler in Python should set a flag, not write a 20 GB checkpoint from inside the handler. The training loop checks the flag at a safe step boundary, saves, and exits.

Here is a wrapper that does survive.

* * *

## A requeue-safe wrapper

![Terminal strip. The key lines of the requeue-safe wrapper: the requeue option, without which a REQUEUE preemption becomes a cancel; open-mode append, without which the log is erased; the trainer started in the background with resume-latest, then wait; and a cap on restarts with SLURM_RESTART_COUNT.](images/pe1-wrapper.svg)

A sketch that combines everything above. It asks the trainer to checkpoint on `USR1`, waits for it, then requeues the job itself.

```bash
#!/bin/bash
#SBATCH --job-name=trainer
#SBATCH --gres=gpu:1
#SBATCH --time=12:00:00
#SBATCH --requeue                 # allow requeue after preemption or failure
#SBATCH --open-mode=append        # default is truncate: requeue would erase old logs
#SBATCH --signal=B:USR1@300       # warn the batch shell ~5+ min before the limit

# give up after this many requeues
MAX_RESTARTS=10
# will hold the process ID of the trainer
child=""

# runs when the batch shell receives USR1
on_usr1() {
    # log with a timestamp, then forward the signal to the trainer
    echo "[$(date)] USR1: asking trainer to checkpoint and exit"
    kill -USR1 "$child" 2>/dev/null
    wait "$child"                  # let it finish writing
    # SLURM_RESTART_COUNT counts earlier requeues (0 if unset)
    if [ "${SLURM_RESTART_COUNT:-0}" -lt "$MAX_RESTARTS" ]; then
        echo "[$(date)] requeueing (restart #${SLURM_RESTART_COUNT:-0})"
        # put this same job back in the queue
        scontrol requeue "$SLURM_JOB_ID"
    else
        echo "[$(date)] restart limit reached, not requeueing"
    fi
    # leave the script cleanly
    exit 0
}
# connect the USR1 signal to the function above
trap on_usr1 USR1

# the trainer itself must resume from the newest checkpoint if one exists
python train.py --resume-latest &
# $! is the PID of the last background command
child=$!
# block here until the trainer ends
wait "$child"
# finish with the trainer exit code
exit $?
```

What each piece is for:

| Piece | Why |
|---|---|
| `--requeue` | Without it, a `REQUEUE` preemption becomes a cancel |
| `--open-mode=append` | Slurm's default is `truncate`, so a requeued run erases the log of the earlier run |
| `&` plus `wait` | Lets the trap run immediately |
| `SLURM_RESTART_COUNT` | Slurm sets it whenever a job restarts, and it is unset on the first run. Use it to cap restarts and to tell a fresh start from a resume |
| `--resume-latest` | The part that makes a requeue a resume. Slurm will not do this for you |

> [!NOTE]
> The wrapper handles `USR1`. A preemption with `GraceTime` delivers `SIGTERM` to the job instead, and you may want a second trap for it that calls the same function. Remember the double `SIGTERM` described earlier.

> [!WARNING]
> **Tested: this wrapper does not receive the early `SIGTERM`.** It starts the trainer with `python train.py &`, which is a child of the batch shell and not a step, and the early `GraceTime` signal went only to `srun` steps. Two ways to close the gap: start the trainer with `srun python train.py &` so it hears the early `SIGTERM` itself, or have the admin set `PreemptParameters=send_user_signal` so the `USR1` from `--signal` reaches the batch shell at preemption. In both cases the final `SIGTERM` at the end of the grace period still arrives, so keep the trap for it. The [signals cheat sheet](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md#which-design-to-choose) lays out the choice.

A script that requeues itself can also loop forever.

* * *

## Requeue without the infinite loop

![Terminal strip. A job that crashes in ten seconds and requeues itself loops forever. Two guards: cap restarts with SLURM_RESTART_COUNT, and require a minimum runtime before a requeue is allowed.](images/pe1-loop.svg)

Self-requeueing scripts have an old failure mode: a job that crashes in ten seconds requeues itself, crashes again, and keeps going until an administrator notices. Site documentation recommends two guards, which the wrapper above only partly implements:

**Cap the restarts** with `SLURM_RESTART_COUNT`, as shown.

**Require a minimum runtime** before a requeue is allowed. If the job has been alive for less than, say, a minute, it died of something that a restart will not fix, so do not requeue.

`SLURM_JOB_START_TIME` is available for the second check. Also note that a requeued job goes back to pending and may show a short begin-time hold before it starts again; one site's guide describes that as Slurm avoiding thrash.

That is the job's side of the contract. The administrators have fine print of their own.

* * *

## Preemption fine print

![Terminal list of preemption fine print. Backfill reserves whole nodes. PreemptExemptTime sets a minimum runtime. Exclusive by user blocks preemption. Heterogeneous jobs are preempted only if all parts are eligible and suspend beats requeue beats cancel. Licenses are not freed by suspend. Plugin changes need a full restart.](images/pe1-fine.svg)

For the administrators, a handful of details from the guide that are easy to miss:

**Backfill reserves whole nodes.** If a job preempts during a backfill pass, the whole nodes of the preempted jobs are reserved for the preemptor, even when it asked for less. One preemptor can therefore evict more than it needed to.

**`PreemptExemptTime`** sets a minimum runtime before a job may be preempted, honored for `REQUEUE` and `CANCEL`.

**Exclusivity blocks preemption.** `--exclusive=user` and `--exclusive=mcs` stop a job from preempting or being preempted by other users' jobs. The guide suggests using a job-submit plugin to disable those options if you rely on preemption. **Tested:** a [Lua submit script](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md#recipe-4-defuse-user-exclusive-jobs) can do exactly that, by turning `--exclusive=user` (`job_desc.shared == 2`) into plain `--exclusive`. Plain `--exclusive` did not block preemption in the tests.

**Heterogeneous jobs** are preempted only if all components are eligible, and one component's mode (`SUSPEND` beats `REQUEUE` beats `CANCEL`) sets the mode for all.

**Licenses are not freed by suspend.** Reclaiming them needs `REQUEUE` or `CANCEL` plus `PreemptParameters=reclaim_licenses`.

**Plugin changes need a restart.** Changing `PriorityTier` or `OverSubscribe` only needs `scontrol reconfig`; changing preemption plugin settings needs a full restart of the daemons.

And to switch it all on?

* * *

## Setting it up

![Terminal strip. The slurm.conf lines that switch on QOS preemption with requeue: PreemptType preempt/qos, PreemptMode REQUEUE, AccountingStorageEnforce with associations and qos, and the optional PreemptParameters send_user_signal that makes the signal option fire at preemption. Preemption is off by default.](images/pe1-setup.svg)

Everything above assumes preemption is switched on, and it is off by default. The short version for QOS-based requeue (the full walkthrough, with a drill that proves it works, is on [its own page](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md)):

```text
# slurm.conf
# decide who preempts whom by comparing job QOS levels
PreemptType=preempt/qos
# default action on a preempted job: put it back in the queue
PreemptMode=REQUEUE
# make Slurm enforce limits and QOS rules from the accounting database
AccountingStorageEnforce=associations,qos
PreemptParameters=send_user_signal      # optional: makes --signal fire at preemption
```

```bash
# -i = do not ask for confirmation
# create a QOS called low
sacctmgr -i add qos low
# jobs in low can be requeued when preempted, get 120 s of grace,
# and cannot be preempted during their first 30 minutes
sacctmgr -i modify qos low set PreemptMode=requeue GraceTime=120 PreemptExemptTime=00:30:00
# create high_bio, then let its jobs preempt jobs in low
sacctmgr -i add qos high_bio
sacctmgr -i modify qos high_bio set Preempt=low
```

`Preempt=` goes on the preemptor and `PreemptMode`, `GraceTime` and `PreemptExemptTime` go on the victim. Changing `PreemptType` needs a `slurmctld` restart. If you want jobs to land in `low` or `high_<account>` without users typing the full name, a [Lua submit script](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) does the routing.

Some of this changed between versions.

* * *

## Version notes

The signal measurements on this page were taken on 23.11.4. Between 23.11 and 26.05 the changelogs record these preemption changes:

| Release | What changed |
| --- | --- |
| 24.05 | A job signalled during `GraceTime` is assumed to have been preempted, for `PreemptMode=CANCEL` and `REQUEUE` |
| 25.05 | A new `PRIORITY` preemption option, and deleting a QOS removes it from other QOSes' preempt lists |
| 26.05 | `PreemptExemptTime` also applies to `suspend,gang` under `preempt/partition_prio` |

No changelog entry mentions the `GraceTime` signal targets or `send_user_signal`, so rerun the probe on your version. The full list is on [Version changes 23.11 to 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md#preemption).

**Rerun on 26.05.5.** On a throwaway two-node cluster (QOS preemption, `KillWait=30`), one run per row, the page's tests gave the same results, and the one claim this page left untested is now measured:

| Page statement | Result on 26.05.5 |
| --- | --- |
| A victim without `--requeue` and with `JobRequeue=0` ends `PREEMPTED` and is gone | Same, for `--no-requeue` on a job and for `JobRequeue=0` on the cluster. A job with `--requeue` waits in `PENDING` (`BeginTime`) with `Restarts` 1 in both cases |
| `preempt/none` with `PreemptMode=REQUEUE` is refused | Same: `slurmctld` stops at `fatal: Unable to process configuration file`. With `PreemptMode=OFF` it starts, and a `high_bio` job waited on `Resources` behind a running `low` job for 70 s |
| The batch shell hears nothing early (`GraceTime=30`, trainer a child of the batch shell) | Same: `SIGTERM` reached the batch shell and the trainer together at 37.9 s |
| A trainer started with `srun` hears `SIGTERM` after about 1 s | `SIGTERM` at 0.8 s |
| A clean exit inside the grace period counts as preempted | The trainer saved and exited with 0 at 0.8 s. The job showed `Restarts` 1 and `PENDING`, not `COMPLETED`, and the preemptor started at 1.1 s instead of after the grace period. The second run had `SLURM_RESTART_COUNT=1` and resumed from the checkpoint (the first run had it unset) |
| `send_user_signal` gives the batch shell `USR1` at preemption | `USR1` at 1.0 s with the trainer as a child, 0.7 s with `srun`. The wrapper on this page ran as written (with a small shell script as the trainer): it forwarded `USR1`, the trainer saved, `scontrol requeue` inside the handler worked, and the job resumed from the checkpoint |

Two more things from the same runs. A `PreemptExemptTime` of 1 minute on the victim's QOS held the preemptor back until the victim was 72.8 s old. A requeued victim waited about 130 to 150 s in `BeginTime` before it ran again, longer than a short hold. Not run: `WITHIN`, heterogeneous jobs, `reclaim_licenses`, and the two loop guards.

<details class="callout tip hint ari">
<summary>Ari's rule: requeue means start again, so teach the script to resume</summary>

Slurm puts the job back in line, but only your script can find its newest checkpoint. Without that, a requeue throws away the run.

</details>

* * *

## Back to the week-long run

![Terminal strip. The replayed Friday job logs a USR1 warning, writes a checkpoint within a minute, requeues itself and resumes from the newest checkpoint. Requeue still meant start the script again, but now the script knew where it stopped.](images/pe1-back.svg)

Replay the Friday submission with this page open. The researcher's job runs under a preemptible QOS, and the admin has switched on `send_user_signal`. Her wrapper starts the trainer with `srun`, so it hears `SIGTERM` itself, and `--signal=B:USR1@300` warns the batch shell as well. Both handlers do the same small thing: set a flag, save at the next step boundary, exit.

On Sunday the better-funded group's job arrives. A second later the trainer is told to wrap up, and within a minute it has written a checkpoint and left.

Slurm, seeing the job exit inside the grace period, treats it as preempted and puts it back in the queue (the changelog says that rule was added in 24.05 for `CANCEL` and `REQUEUE`, and a clean exit inside the window was not tested on 23.11). When a node frees up, the script runs again, finds the checkpoint, and carries on. The latest checkpoint is a minute old, not five hours.

Nobody was dramatic. "Requeue" still meant "start the script again", but this time the script knew where it had stopped.

**Takeaway:** requeue means "start the script again", so the job must catch its warning (steps hear `GraceTime`'s `SIGTERM`, the batch shell hears `--signal=B:` only with `send_user_signal`), save at a safe boundary, and find its own checkpoint on restart.

**Next:** [The Guest List](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) shows how to switch preemption on and prove it works with a drill.

* * *

## 📜 The Scroll (keep this)

```text
Preempt, then:    CANCEL (dead) | REQUEUE (needs --requeue) | SUSPEND (GPUs stay held)
GraceTime:        SIGCONT+SIGTERM now, SIGCONT+SIGTERM+SIGKILL at the new end time
                  -> two SIGTERMs; make the handler idempotent
                  -> tested (23.11.4): the early signal reaches srun STEPS, not the batch shell
                  -> tested: the end of the window is noticed 3 to 25 s late, then KillWait
--signal=B:USR1@N:  to the batch shell only, N seconds before the limit, up to 60 s early
                  -> at preemption only with PreemptParameters=send_user_signal (tested)
bash trap:        runs only after the foreground command ends -> background it and `wait`
Requeue =         start the script again, not resume. Your script must find the checkpoint
Logs:             --open-mode=append, or the second run erases the first
Loops:            cap with SLURM_RESTART_COUNT, require a minimum runtime
```

Preemption is not a failure of the cluster. It is a contract, and the job's side of it is a script that can be killed at any moment and still make progress.

* * *

## References

- [Slurm: Preemption](https://slurm.schedmd.com/preempt.html)
- [Slurm: Generic Resource (GRES) Scheduling](https://slurm.schedmd.com/gres.html) (suspended jobs keep their GRES)
- [Slurm: sbatch](https://slurm.schedmd.com/sbatch.html) (`--signal`, `--requeue`, `--open-mode`)
- [CoreWeave SUNK: handling Slurm signals](https://docs.coreweave.com/products/sunk/run_workloads/handle-slurm-signals.md)
- [CoreWeave SUNK: checkpoint and restart](https://docs.coreweave.com/products/sunk/run_workloads/checkpoint-and-restart.md)
- [LRZ: handling jobs running into TIMEOUT](https://doku.lrz.de/spaces/UniARZHPCKB/pages/392035505/Handling+Jobs+running+into+TIMEOUT)
- [University of Chicago DSI: batch jobs and the checkpoint contract](https://cluster-policy.ds.uchicago.edu/using-the-cluster/batch-jobs/)

<!-- related-block -->
<div class="see-also">

**See also**

- [Autopsy of a Job: Reading sacct Like a Coroner](/fields/schedulers/slurm-sacct-job-forensics.md) — How to find out what happened to a job that has gone, with sacct states, exit codes (exit:signal), requeued runs, useful fields, and the neighbors scontrol, sstat and sreport.
- [Backfill Tuning: The Planner That Can Only See One Day Ahead](/fields/schedulers/slurm-backfill-tuning.md) — Slurm backfill relies on accurate time limits. A 1-day bf_window hides 7-day jobs, causing squeue drift. Use sdiag to tune bf_window, bf_resolution, bf_max_job_test, and bf_max_time.
- [Does the Rulebook Still Work? Smoke-Testing QOS, Submit Rules and Preemption](/fields/schedulers/slurm-smoke-tests/slurm-smoke-policy.md) — A two-stage smoke test for QOS, submit rules and preemption: routing and refusals with no resources, then a real eviction and requeue, with a full script and its output.
- [Draining a GPU Node With a Three-Day Run on It](/fields/devops/kubernetes/draining-a-gpu-node.md) — Why kubectl drain means the opposite of Slurm's drain, how the SIGTERM-to-SIGKILL clock works, five ways a long training run dies anyway, and a runbook that keeps the checkpoint.
- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
- [Set Up QOS Preemption and Make Jobs Survive It](/fields/schedulers/slurm-preemption/quick-guide.md) — Steps to switch on QOS preemption, prove it with a drill, add a submit rule, and make a training job catch its warning and requeue.
- [Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them](/fields/schedulers/slurm-accounting-multi-tenancy.md) — How slurmctld, slurmd, slurmdbd and sacctmgr split the work of multi-tenant accounting, why limits you set can silently do nothing, and how associations, TRES limits, QOS and fairshare fit together.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- [The Guest List: Setting Up QOS Preemption Without Starting a War](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) — A step-by-step setup of QOS-based requeue preemption (slurm.conf, sacctmgr, who may use what), a drill that proves it works, and the quiet ways it goes wrong.
- [The Receptionist Who Rewrites Your Badge: job_submit.lua](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) — What the Lua job_submit plugin is, where its script lives, what it can read and return, four tested recipes (QOS routing, time limits, requeue, exclusive), and how it fails.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [Upgrading Slurm: The Order, the Window, and the Parts That Bite](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md) — Order Slurm daemons must be upgraded in, how far apart two versions can be, what to back up, why slurmdbd needs a hand-started first run, and why a cluster is not upgraded until last old job finishes.
- [Who Gets Told What: Every Signal Slurm Sends, and Who Actually Hears It](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md) — Which signals Slurm sends at preemption, GraceTime, --signal, time limits and scancel, whether the batch shell or the srun steps receive them, and how late they really arrive.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Autopsy of a Job: Reading sacct Like a Coroner](/fields/schedulers/slurm-sacct-job-forensics.md) — How to find out what happened to a job that has gone, with sacct states, exit codes (exit:signal), requeued runs, useful fields, and the neighbors scontrol, sstat and sreport.
- [Backfill Tuning: The Planner That Can Only See One Day Ahead](/fields/schedulers/slurm-backfill-tuning.md) — Slurm backfill relies on accurate time limits. A 1-day bf_window hides 7-day jobs, causing squeue drift. Use sdiag to tune bf_window, bf_resolution, bf_max_job_test, and bf_max_time.
- [Draining a GPU Node With a Three-Day Run on It](/fields/devops/kubernetes/draining-a-gpu-node.md) — Why kubectl drain means the opposite of Slurm's drain, how the SIGTERM-to-SIGKILL clock works, five ways a long training run dies anyway, and a runbook that keeps the checkpoint.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [Set Up QOS Preemption and Make Jobs Survive It](/fields/schedulers/slurm-preemption/quick-guide.md) — Steps to switch on QOS preemption, prove it with a drill, add a submit rule, and make a training job catch its warning and requeue.
- [The Guest List: Setting Up QOS Preemption Without Starting a War](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) — A step-by-step setup of QOS-based requeue preemption (slurm.conf, sacctmgr, who may use what), a drill that proves it works, and the quiet ways it goes wrong.
- [The Receptionist Who Rewrites Your Badge: job_submit.lua](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) — What the Lua job_submit plugin is, where its script lives, what it can read and return, four tested recipes (QOS routing, time limits, requeue, exclusive), and how it fails.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- and 2 more

</div>
