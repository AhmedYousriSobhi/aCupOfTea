
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-preemption/">Dying Politely: Preemption, Requeue and Signals</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-preemption/slurm-signals-cheatsheet">📍 Find in the palace</a></nav>

# Who Gets Told What: Every Signal Slurm Sends, and Who Actually Hears It

<!-- related-block -->
<div class="reading-time">Intermediate · Reference · 10 min read · Updated 19 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> The timings below were measured on a two-node test cluster (Slurm 23.11.4, `KillWait=30`, accounting on, both `slurmd` daemons on one Ubuntu 24.04 machine), with a probe script that logged every signal it received and ignored `SIGTERM` on purpose, so the kill deadline could be seen. Each number is one run, so read them as a shape and not as a specification. Another Slurm version may behave differently, and the [preemption page](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) quotes the newer 26.05 guide. Run the probe in [Measure it yourself](#measure-it-yourself) on your own cluster.

---

## The message that went to the wrong address

![Terminal panel. Ana's batch script traps SIGTERM, runs the trainer in the background and waits. The admin set a two-minute GraceTime. The log says nothing.](images/pe4-ana.svg ':class=story-sketch')

Ana has done everything the [preemption page](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) asked. Her batch script traps `SIGTERM`, runs the trainer in the background, and waits. Her admin has set a two-minute `GraceTime` on the cluster. On Saturday night her job is preempted, and she reads the log on Sunday expecting a calm "caught signal, checkpoint saved".

![Terminal panel. The log is silent until the last second, when everything dies at once, and the checkpoint is a day old. Ari's comment: the signal went to the wrong address, it was not lost.](images/pe4-address.svg ':class=story-sketch')

The log says nothing at all until the very last second, when everything dies at once. The checkpoint is a day old.

The signal was sent. It simply went to a different address. A Slurm job has two kinds of listeners, and the early warning was addressed to the one Ana was not.

<details class="callout note hint">
<summary>Quick hint: What is a signal?</summary>

When a process is stopped from outside, the system sends it a signal, a small numbered message. `SIGTERM` means "please stop" and the process may clean up first; `SIGKILL` cannot be caught and ends it at once; `SIGCONT` resumes a paused process.

</details>

Who is listening? There are two kinds of listeners.

---

## Two kinds of listeners

![Terminal strip. A command in the batch script that is not behind srun is a child of the batch shell, not a step. A command started with srun is a job step. A job has two listeners: the batch shell, which runs the script, and the srun steps.](images/pe4-listeners.svg)

**The batch shell**: the `bash` process running your `sbatch` script. Example: the wrapper with the `trap`

**The steps**: anything launched with `srun` inside the job. Example: `srun python train.py`

The difference is easy to miss, because a command in your script that is *not* behind `srun` is not a step at all. It is a child of the batch shell:

```bash
python train.py          # child of the batch shell: not a step
srun python train.py     # a job step: a different listener
```

Almost every signal in this page is addressed to one listener or the other. That is the whole mystery.

<details class="callout tip hint ari">
<summary>Ari's rule: ask which listener the handler is written for</summary>

The batch shell and an `srun` step are different listeners, and almost every signal goes to only one of them. A handler on the wrong one never fires.

</details>

So who sends what, and to whom?

---

## Who sends what, and to whom

![Terminal table of who hears what. Preemption with GraceTime above 0: the batch shell no, the steps yes. End of grace, time limit or scancel: both yes. Signal with B: heard by the shell only. Signal without B: steps only. scancel with signal USR1: steps only. With the batch option: shell only.](images/pe4-who.svg)

| Event | Signal | Batch shell | srun steps |
| --- | --- | --- | --- |
| Preemption begins, `GraceTime` > 0 | `SIGCONT` + `SIGTERM` | **No** (measured) | Yes, about 1 s later |
| Preemption begins, `GraceTime` = 0 | `SIGCONT` + `SIGTERM` | Yes | Yes |
| End of grace, time limit, or `scancel` of the job | `SIGCONT` + `SIGTERM`, then after `KillWait`, `SIGKILL` | Yes | Yes |
| `--signal=B:USR1@N` near the time limit | `USR1` | Yes | No |
| `--signal=USR1@N` (no `B:`) near the time limit | `USR1` | No | Yes |
| Preemption begins with `PreemptParameters=send_user_signal` and a `--signal` | The `--signal` signal, at once | Yes if `B:` | Yes if no `B:` |
| `scancel -s USR1 <job>` | `USR1` | No | Yes |
| `scancel -s USR1 --batch <job>` | `USR1` | Yes | No |

Measured on the test cluster: the preemption rows, the kill sequence, `--signal=B:` (both near the time limit and with `send_user_signal`) and the two `scancel` rows. Not measured: the `--signal` row without `B:` and the step half of the `send_user_signal` row, which follow the `sbatch` documentation, where a signal without `B:` goes to the job steps rather than the batch script.

`scancel --full` is described in its man page as signalling the batch script and its children. In one test, a `SIGCONT` sent with it was reported only by the batch shell, so test it before relying on it.

On a timeline it is easier to see.

---

## The timelines

![Terminal timeline measured on the test cluster, GraceTime 30 with the trainer under srun. At 0.9 seconds the srun step gets SIGTERM and SIGCONT, the early warning. At 54.9 seconds the batch shell gets SIGCONT and SIGTERM and the step gets SIGTERM twice more. At 87.5 seconds the preemptor starts, after the ignored SIGTERM and KillWait of 30 seconds.](images/pe4-timeline.svg)

Each timeline starts when the preempting job is submitted (`t = 0`). The victim's probe logged the signals, and ignored `SIGTERM`, so it had to be killed.

**GraceTime = 0.** There is no grace period, but a job that ignores `SIGTERM` still gets `KillWait` before `SIGKILL`:

```text
t =  0.6 s   batch shell:  SIGCONT, SIGTERM
t =  0.6 s   srun step:    SIGTERM (twice), SIGCONT
t = 33.7 s   preemptor starts (the victim had to be killed: ignored SIGTERM + KillWait 30 s)
```

**GraceTime = 30, trainer under `srun`.** The step is warned at the start, everybody is told at the end:

```text
t =  0.9 s   srun step:    SIGTERM, SIGCONT            <- the early warning
t = 54.9 s   batch shell:  SIGCONT, SIGTERM            <- end of grace, noticed late
t = 54.9 s   srun step:    SIGTERM (twice more), SIGCONT
t = 87.5 s   preemptor starts (ignored SIGTERM + KillWait)
```

**GraceTime = 30, trainer in the batch shell only.** No early warning exists for it:

```text
t =  0      (nothing)
t = 41.3 s   batch shell:  SIGCONT, SIGTERM            <- the only message
t = 71.2 s   preemptor starts
```

**GraceTime = 60 with `--signal=B:USR1@300`, without and with `PreemptParameters=send_user_signal`:**

```text
without:  t =  0      (nothing)
          t = 64.0 s   batch shell: SIGCONT, SIGTERM
with:     t =  1.0 s   batch shell: USR1, SIGCONT     <- prompt warning
          t = 83.0 s   batch shell: SIGCONT, SIGTERM
```

Without `send_user_signal`, the `USR1` never fired at preemption, even though the grace period (60 s) was shorter than the 300 s lead time asked for. The idea that `--signal` might fire at preemption anyway, because preemption moves the job's end time closer, did not hold in this version.

And nothing arrives exactly on time.

---

## Everything arrives late (and sometimes early)

![Terminal table of measured timings. A 30 second grace was noticed at 41 and 55 seconds. A 60 second grace at 64 and 83 seconds. USR1 at 90 on a 120 second job arrived at 68 seconds, 52 seconds before the end. The 120 second limit sent TERM at 146 seconds and sacct showed TIMEOUT with Elapsed 2:26. Slurm works on a tick, not a stopwatch.](images/pe4-late.svg)

Slurm checks time limits and grace windows on a periodic tick in the controller, not on a stopwatch:

| What | Asked for | Observed |
| --- | --- | --- |
| End of a 30 s grace window | 30 s | noticed at 41 s and at 55 s (two runs); at about 33 s in an earlier run |
| End of a 60 s grace window | 60 s | noticed at 64 s and at 83 s (two runs) |
| `--signal=B:USR1@90` on a 120 s job | 90 s before the end | arrived at 68 s: **52 s** before the end |
| The 120 s time limit itself | 120 s | `TERM` at 146 s; `sacct` showed `TIMEOUT` and `Elapsed 00:02:26` |
| `SIGKILL` after `SIGTERM` | `KillWait` = 30 s | the preemptor started 30 s after the second `SIGTERM` |

Two lessons. The lead time in `--signal` is a target, not a promise: the `sbatch` documentation says the signal can come up to 60 seconds early, and in this test it came about 38 seconds late. And the grace window is `GraceTime` plus a few to 25 extra seconds on this cluster, so size your checkpoint with room on both sides.

A job that exits quickly on the first `SIGTERM` makes all of this moot: the preemptor starts as soon as the victim is gone.

So which design should you choose?

---

## Which design to choose

![Terminal strip. If the trainer runs under srun, it gets an early SIGTERM at once: set a flag, save and exit. If it runs in the background of the batch script, GraceTime sends it nothing: set send_user_signal, use signal B:USR1@N and trap USR1. Always trap TERM too, set a flag in the handler and save in the training loop.](images/pe4-design.svg)

| Design | Early warning | What to do |
| --- | --- | --- |
| `srun python train.py` (a step) | `SIGTERM` + `SIGCONT` about 1 s after preemption begins, if `GraceTime` > 0. | Let the trainer handle `SIGTERM`: set a flag, checkpoint at a safe boundary, exit |
| `python train.py &` in the batch script | None from `GraceTime`. | Set `PreemptParameters=send_user_signal` and `#SBATCH --signal=B:USR1@N`, and trap `USR1` in the script. Otherwise you hear only at the end of the window |
| Anywhere | Always the final `SIGTERM`. | Trap `TERM` too. It arrives more than once for steps, so make the handler idempotent |

Whichever you pick, do not write the checkpoint inside the signal handler. Set a flag, return, and let the training loop save at a step boundary.

Do not trust the page: measure it yourself.

---

## Measure it yourself

Because versions differ, thirty minutes with a probe beats a week of guessing. A job script that logs every signal with a timestamp:

```bash
#!/bin/bash
# probe.sh: logs the signals it receives, then carries on
# for each signal we care about...
for s in TERM CONT USR1 USR2; do
    # ...print its name and the time (seconds.nanoseconds) when it arrives
    trap "echo \"BATCH_GOT_$s \$(date +%s.%N)\"" $s
done
# mark when the script started
echo "BATCH_START $(date +%s.%N)"
# stay alive, waking each second, so there is something to signal
while true; do sleep 1; done
```

Submit it as the victim (`--exclusive`, requeueable, on a node you can spare), land a preemptor on the same node, and subtract the preemptor's submit time from each logged time. For the step case, put the same traps in a second script and start it with `srun script.sh &` followed by `wait`. Repeat with `GraceTime` at 0 and at 30, with and without `--signal` and `send_user_signal`. The same probe tells you what your version does.

---

## Version notes

Every timing above is from 23.11.4. The changelogs add: a default `UnkillableStepTimeout` of 60 s (24.05); `SIGKILL` through the `cgroup.kill` interface (25.05); and in 26.05 "KillWait will be honored when the task does not end with the TERM signal", `srun --ignore-signals`, and no delay in cancelling a job while `slurmstepd` is launching a task. The `KillWait` line concerns exactly the case measured here, so rerun the probe first.

**Rerun on 26.05.5.** On a throwaway two-node cluster, one run per row, the probe gave:

| Case | 23.11.4 (above) | 26.05.5 |
| --- | --- | --- |
| `GraceTime` 0, trainer under `srun` | signals at 0.6 s, preemptor at 33.7 s | signals at 1.1 s, preemptor at 32.9 s |
| `GraceTime` 30, trainer under `srun` | step warned at 0.9 s, batch shell at 54.9 s, preemptor at 87.5 s | step warned at 0.9 s, batch shell at 49.9 s, preemptor at 81.4 s |
| `GraceTime` 30, trainer in the batch shell only | shell warned at 41.3 s, preemptor at 71.2 s | shell warned at 41.3 s, preemptor at 71.3 s |
| `--signal=B:USR1@90` on a 120 s job | `USR1` at 68 s | `USR1` at 29.0 s, 1 s early (two runs) |
| `--signal=USR1@90`, without `B:` | not measured | `USR1` reached the steps only, at 27.7 s; the batch shell got nothing; `TERM` reached both at 147.7 s |
| `scancel -s USR1`, and with `--batch` | steps only; shell only | the same |
| `scancel` of a job that ignores `SIGTERM` | `SIGKILL` after `KillWait` | `SIGKILL` 29.8 s to 31.8 s after `SIGTERM` (four measurements): `KillWait` held |

So the grace and `scancel` rows hold on 26.05.5, and only the `--signal` lead time changed: it came on time instead of late. One more thing to know when reading `sacct`: for a cancelled job `Elapsed` stops at the `scancel`, so the 30 s of `KillWait` is not counted. The two `send_user_signal` rows were not rerun. [Version changes 23.11 to 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md#signals-and-killing-jobs) has the list.

---

## Back to Ana's Saturday night

![Terminal strip. With the trainer under srun and signal B:USR1@120, the next preemption logs a caught signal, a checkpoint two minutes old and a requeue. The message had been addressed to a step, not lost.](images/pe4-back.svg)

With this page in hand, Ana changes one line: the wrapper starts the trainer with `srun`, so the trainer is a step and receives the early `SIGTERM` itself. Her admin also sets `PreemptParameters=send_user_signal`, and she adds `--signal=B:USR1@120`, so the batch shell is warned too. Both handlers do the same thing: set a flag, checkpoint at the next step boundary, exit.

Next Saturday the job is preempted again. This time the log has a calm line about a caught signal, a checkpoint that is two minutes old, and a requeue. The message had not been lost on the way to her; it had just been addressed to a step.

**Takeaway:** a job has two listeners, the batch shell and the `srun` steps; the early `GraceTime` warning goes to the steps, the `--signal=B:` warning goes to the shell (and only at preemption with `send_user_signal`), and every timing is a tick, so budget for lateness.

**Next:** back to [Dying Politely](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) for the checkpoint-and-requeue wrapper that these signals feed.

---

## 📜 The Scroll (keep this)

```text
Two listeners:    batch shell (your script)   vs   steps (things behind srun)
Early SIGTERM:    GraceTime > 0 -> to srun STEPS at once, NOT to the batch shell (23.11.4)
End of grace:     SIGCONT+SIGTERM to everyone; then KillWait -> SIGKILL
Batch shell warn: --signal=B:USR1@N  +  PreemptParameters=send_user_signal (else only at the end)
Timing:           ticks, not stopwatches; grace +3..+25 s, --signal can be late (52 s, not 90 s)
scancel -s SIG:   steps by default; --batch for the shell
Handler rules:    set a flag, never save inside the handler, make it idempotent
Don't guess:      run probe.sh with your GraceTime and your version
```

Signals are letters with an address on them. Half of the debugging is checking whether the address was the shell or the step.

---

## References

- [Slurm: Preemption](https://slurm.schedmd.com/preempt.html) (`GraceTime`, signals at preemption)
- [Slurm: sbatch](https://slurm.schedmd.com/sbatch.html) (`--signal`, `B:`)
- [Slurm: scancel](https://slurm.schedmd.com/scancel.html) (`--signal`, `--batch`, `--full`)
- [Slurm: slurm.conf](https://slurm.schedmd.com/slurm.conf.html) (`KillWait`, `PreemptParameters`)

<!-- related-block -->
<div class="see-also">

**See also**

- [Does the Rulebook Still Work? Smoke-Testing QOS, Submit Rules and Preemption](/fields/schedulers/slurm-smoke-tests/slurm-smoke-policy.md) — A two-stage smoke test for QOS, submit rules and preemption: routing and refusals with no resources, then a real eviction and requeue, with a full script and its output.
- [Dying Politely: Preemption, Requeue and the Signals Your Training Job Ignores](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) — How Slurm preemption modes differ, what GraceTime and --signal send and to whom, why a bash trap never fires while the trainer runs, and a requeue-safe checkpoint wrapper that cannot loop.
- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
- [Set Up QOS Preemption and Make Jobs Survive It](/fields/schedulers/slurm-preemption/quick-guide.md) — Steps to switch on QOS preemption, prove it with a drill, add a submit rule, and make a training job catch its warning and requeue.
- [slurmstepd: The Small Daemon That Actually Runs Your Job](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md) — slurmstepd (1/step/node) bridges slurmd's fork and task start. Jobs survive slurmd restarts via SlurmdSpoolDir sockets. Covers how to find, count, and read stepds on busy nodes.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- [The Guest List: Setting Up QOS Preemption Without Starting a War](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) — A step-by-step setup of QOS-based requeue preemption (slurm.conf, sacctmgr, who may use what), a drill that proves it works, and the quiet ways it goes wrong.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Autopsy of a Job: Reading sacct Like a Coroner](/fields/schedulers/slurm-sacct-job-forensics.md) — How to find out what happened to a job that has gone, with sacct states, exit codes (exit:signal), requeued runs, useful fields, and the neighbors scontrol, sstat and sreport.
- [Does the Rulebook Still Work? Smoke-Testing QOS, Submit Rules and Preemption](/fields/schedulers/slurm-smoke-tests/slurm-smoke-policy.md) — A two-stage smoke test for QOS, submit rules and preemption: routing and refusals with no resources, then a real eviction and requeue, with a full script and its output.
- [Dying Politely: Preemption, Requeue and the Signals Your Training Job Ignores](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) — How Slurm preemption modes differ, what GraceTime and --signal send and to whom, why a bash trap never fires while the trainer runs, and a requeue-safe checkpoint wrapper that cannot loop.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [Set Up QOS Preemption and Make Jobs Survive It](/fields/schedulers/slurm-preemption/quick-guide.md) — Steps to switch on QOS preemption, prove it with a drill, add a submit rule, and make a training job catch its warning and requeue.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- [The Guest List: Setting Up QOS Preemption Without Starting a War](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) — A step-by-step setup of QOS-based requeue preemption (slurm.conf, sacctmgr, who may use what), a drill that proves it works, and the quiet ways it goes wrong.
- [The Receptionist Who Rewrites Your Badge: job_submit.lua](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) — What the Lua job_submit plugin is, where its script lives, what it can read and return, four tested recipes (QOS routing, time limits, requeue, exclusive), and how it fails.

</div>
