---
id: slurm-kill-task-failed
title: "Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)"
order: 6
sidebar_label: Kill task failed
summary: Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
level: intermediate
type: concept
domains:
  - systems-and-hpc
tags:
  - slurm
  - hpc
relations:
  related:
    - slurm-cgroups-in-practice
    - slurm-accounting-multi-tenancy
story:
  hook: "the job that was killed, forgotten, and might still be running"
  tell: "The queue moved on and the controller saw nothing wrong. Only the node knew, and at three in the morning it stopped taking work."
  terms: [SIGKILL, KillWait, UnkillableStepProgram]
---

# Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)

> Option names and the kill sequence come from the Slurm documentation and from support tickets and mailing-list threads where SchedMD staff and site admins describe the behavior. Nothing here was run on a live cluster for this page. Scenarios are invented for illustration.

* * *

## The call comes in at 3 a.m.

![Terminal panel. sinfo -R shows gpu-node-17 drained with the reason Kill task failed. The job is gone and the queue moved on.](images/kt1-sinfo.svg ':class=story-sketch')

You run `sinfo -R` and find a node that has been quietly drained overnight:

```
REASON               USER      TIMESTAMP           NODELIST
Kill task failed     root      2026-11-04T03:12:09 gpu-node-17
```

![Terminal panel. The job is gone and the queue is moving, but one process may still be alive on the node, deaf and dangerous.](images/kt1-body.svg ':class=story-sketch')

The job is gone. The queue moved on. `slurmctld` has nothing to say, because from its point of view nothing went wrong in the controller. The node has simply declared that it can no longer be trusted, and Slurm took it at its word.

Where did the job go? That is the mystery. The honest answer is that it may not have gone anywhere. One of its processes might still be on that node, alive, deaf and dangerous.

So how is a job supposed to die?

* * *

## How a job is supposed to die

![Terminal strip. A cancel, time limit or preemption sends SIGTERM, please wrap up, then waits KillWait. Then SIGKILL, no really, then waits UnkillableStepTimeout. A survivor drains the node. Two timers, two questions.](images/kt-die.svg)

Cancelling a job, hitting a time limit, or being preempted all end in the same sequence. SchedMD staff describe it in a support ticket, and the pieces line up like this:

```mermaid
flowchart LR
    A["Cancel, time limit<br/>or preemption"] --> B["SIGCONT + SIGTERM<br/>'please wrap up'"]
    B --> C{"Wait KillWait<br/>(30 s on the sites I read)"}
    C --> D["SIGKILL<br/>'no, really'"]
    D --> E{"Wait UnkillableStepTimeout"}
    E -->|processes gone| F["Job ends, node carries on"]
    E -->|something survived| G["Step terminated:<br/>node set to DRAIN<br/>'Kill task failed'"]
```

<details class="callout note hint">
<summary>Quick hint: What are SIGTERM and SIGKILL?</summary>

Two signals a program can receive. SIGTERM asks it to stop and lets it clean up. SIGKILL cannot be caught or ignored: the kernel just ends the process.

</details>

Two timers answer two different questions.

| Timer | The question it answers | Seen in practice |
| --- | --- | --- |
| `KillWait` | How long do we wait between the polite request and `SIGKILL`? | 30 seconds on the clusters in the threads I read. |
| `UnkillableStepTimeout` | After `SIGKILL`, how long before we decide a process is unkillable? | 60 seconds in older threads; one site on 25.05 shows 300. |

Defaults have moved between versions and many sites change them, so ask your own cluster:

```bash
# dump the running config, keep the two timeout settings
# (-E regex, -i ignore case)
scontrol show config | grep -Ei 'killwait|unkillable'
```

The `slurmstepd` log line you are looking for says the step was terminated "due to job not ending with signals". That is the node reporting, in a slightly Victorian tone, that it sent the signals and nothing happened.

Two suspects. The first is the process that cannot hear you.

* * *

## Suspect 1: the process that cannot hear you

![Terminal strip. A process in state D is waiting on the kernel. SIGKILL can be postponed but not ignored. The usual accomplice is a laggy filesystem, and dmesg may say blocked for more than 362 seconds. The job is rarely at fault.](images/kt-s1.svg)

`SIGKILL` cannot be caught, blocked or ignored. It can, however, be *postponed*. A process in uninterruptible sleep (state `D` in `ps`) is waiting for the kernel to finish something, usually I/O, and the kernel will not deliver a fatal signal until that wait ends.

The usual accomplice is a network or parallel filesystem having a bad night. Admins in the mailing-list threads blame laggy storage again and again, and one thread adds a useful detail: the I/O may complete *after* Slurm drained the node, leaving a perfectly clean machine wearing a drain flag.

One support ticket even includes the kernel's own confession in the node log, a line saying a task had been blocked for more than 362 seconds. That kind of message in `dmesg` or the journal is your best evidence that the suspect was stuck in a system call.

A few things follow from that.

**It is rarely the job's fault.** A user cancelling a healthy job on a sick filesystem is enough.

**Mass cancels amplify it.** One thread describes a workflow tool that stops a run by cancelling many jobs at once, and nodes drain in batches, presumably because they all hit the same stalled mount at the same moment.

**Not every case is storage.** One admin in the threads reports the same drain on a site with no Lustre at all. Treat "storage" as the leading suspect, not the only one.

**On Lustre, the suspect may not be in state `D`.** When I took a storage disk away from a small Lustre 2.17, the `cat` waiting for it sat in state `I`, and the load average stayed calm. A filter that keeps only `D`, like the ones further down this page, would have shown an empty list. That is one test on one version, so on a Lustre site look for both states: the [storage quick guide](/fields/system-administration/ai-storage-and-fabric/quick-guide.md#part-1-something-hangs) has the command, and [Lustre Under the Hood](/fields/system-administration/ai-storage-and-fabric/lustre-under-the-hood.md#it-hangs-more-quietly-than-nfs) has the whole scene.

> [!NOTE]
> Slurm's own reasoning, as one list reply puts it, is a heuristic: if a process could not be killed, something is wrong with the node, so keep new jobs away until a human looks.

The second suspect has a temper.

* * *

## Suspect 2: the epilog with a temper

![Terminal strip. An epilog that exits 0 lets the node carry on. A non-zero exit drains the node. The reason Kill task failed means a step survived SIGKILL. Two causes, one drained-node look.](images/kt-s2.svg)

There is a second way to get a drained node after a job ends, and it looks similar from the outside. Slurm's Prolog and Epilog guide says that if the **Epilog exits with a non-zero code, the node is set to DRAIN**. A site epilog that checks for leftover GPU processes, full scratch space or stale mounts will drain a node the moment its check fails, which is its job.

So when you see a drained node after a job, check which story it is.

| You see | It means |
| --- | --- |
| Reason says "Kill task failed" | A step process survived `SIGKILL` for `UnkillableStepTimeout` seconds. |
| `slurmd` log shows the epilog finishing with an error | Your epilog returned non-zero. |
| `dmesg` shows hung-task warnings | The kernel was already unhappy before Slurm noticed. |

The epilog also runs **outside** the job's cgroup, which matters if your check looks at device numbers. [The cgroups page](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md) and the [GPU affinity page](/fields/schedulers/slurm-inside-a-job/slurm-gpu-affinity-socket-lie.md) explain how the same GPU can have different numbers inside and outside.

The obvious fix is a longer timeout. It mostly delays the problem.

* * *

## Why raising the timeout is mostly a delay

![Terminal strip. If storage is down for 10 minutes, a 3 minute timeout drains the node at 3 and a 9 minute timeout drains it at 9. A longer timeout is a later verdict.](images/kt-time.svg)

The obvious fix is to raise `UnkillableStepTimeout`. SchedMD's own troubleshooting guide suggests it for nodes stuck in COMPLETING, so it is a legitimate tool. But admins report the limits of it:

One admin who tried it says it mostly prolonged the time before the failure.

A site with the timeout at 180 seconds still reports drains several times a day.

Another thread has a user cancelling a job at 120 seconds and still getting a drained node.

The reasoning is simple. If the storage is down for ten minutes, a three-minute timeout drains the node and a nine-minute timeout does too, just later. A longer timeout helps only when the stall is shorter than the new value.

Also, the drained node does not undrain itself. A list reply is explicit that even when the job finally terminates, the node is **not** resumed. Somebody has to do that.

So what do you do instead? Build a detective kit.

* * *

## The detective kit

![Terminal strip. UnkillableStepProgram points at a script that records D-state processes, dmesg lines and mounts, and changes nothing. Capture the scene while it is warm.](images/kt-kit.svg)

`UnkillableStepProgram` runs a script of your choosing when a step is unkillable. Admins in the threads recommend it as a debugging tool, and it is the best thing you can do for your future self, because it captures the scene while the body is still warm.

A sketch of what such a script might gather. This is a suggestion, not a Slurm-provided script, so test it before relying on it:

```bash
#!/bin/bash
# UnkillableStepProgram sketch: record evidence, change nothing.
# one evidence file per run: host name + Unix time in the file name
OUT=/var/log/slurm/unkillable.$(hostname).$(date +%s)
{                                  # everything inside goes to $OUT
  # the job's SLURM_* environment variables, sorted
  echo "== job info =="; env | grep -E '^SLURM_' | sort
  # every process; awk keeps rows whose 4th column (STAT) starts with D
  # (D = uninterruptible sleep, usually stuck waiting on I/O)
  echo "== processes in D state =="
  ps -eo pid,ppid,user,stat,wchan:32,etime,cmd | awk '$4 ~ /^D/'
  # kernel log with readable timestamps; the last 20 hung-task warnings
  echo "== kernel hung-task messages =="
  dmesg -T | grep -i 'blocked for more than' | tail -20
  # network and cluster filesystems are the usual suspects
  echo "== mounts that might be unhappy =="
  mount | grep -E 'nfs|lustre|beegfs|gpfs'
} > "$OUT" 2>&1                    # stdout and stderr both land in the file
```

Set it in `slurm.conf`:

```
UnkillableStepProgram=/etc/slurm/unkillable.sh
```

Two more habits from the threads: check core-file locations around the timestamp in the reason, and keep a cron job that emails you the `Reason` of every newly drained node, so the 3 a.m. discovery becomes a 9 a.m. one.

Last, getting the node back.

* * *

## Releasing the node

![Terminal strip. Check that no process is left in D state, then run scontrol update NodeName=gpu-node-17 State=RESUME. A drained node never undrains itself.](images/kt-release.svg)

First make sure the culprit is really gone. If it is, return the node to service:

```bash
# is anything still in D state?
# (same filter as above: the 3rd column here is STAT)
ps -eo pid,user,stat,wchan:32,cmd | awk '$3 ~ /^D/'

# the node looks clean; put it back
# (State=RESUME lifts the DRAIN so jobs can land on it again)
scontrol update NodeName=gpu-node-17 State=RESUME
```

If processes are still stuck, resuming just feeds the next job to the same problem. At that point the options are fixing the filesystem path, rebooting the node (see the [reboot order page](/fields/schedulers/slurm-cluster-operations/slurm-reboot-order.md)), or both.

<details class="callout tip hint ari">
<summary>Ari's rule: collect the evidence first</summary>

Before you resume a drained node or raise a timeout, set `UnkillableStepProgram` to record what was stuck. The next drain then tells you who the victim was.

</details>

* * *

## 📜 The Scroll (keep this)

```text
cancel -> SIGTERM -> [KillWait] -> SIGKILL -> [UnkillableStepTimeout] -> DRAIN
                                      ^
            a process in D state cannot receive it until the kernel lets go

Longer timeouts delay the verdict. They do not fix the storage.
UnkillableStepProgram is how you find out who the victim was.
A drained node stays drained until a human says otherwise.
```

The culprit is nearly always not the job, not Slurm, but a kernel call waiting on something that is not answering.

* * *

## References

- [SchedMD ticket 14265: job not ending with signals (KillWait and UnkillableStepTimeout)](https://support.schedmd.com/show_bug.cgi?id=14265)
- [SchedMD ticket 11103: unkillable step and the hung-task kernel message](https://support.schedmd.com/show_bug.cgi?id=11103)
- [SchedMD ticket 22425: how to update UnkillableStepTimeout](https://support.schedmd.com/show_bug.cgi?id=22425)
- [slurm-users: nodes going into drain because of "Kill task failed" (2020)](https://lists.schedmd.com/pipermail/slurm-users/2020-July/005820.html)
- [slurm-users: Kill task failed, UnkillableStepTimeout=120 (2020)](https://lists.schedmd.com/pipermail/slurm-users/2020-November/006433.html)
- [slurm-users: the I/O may complete after the drain (2025)](https://lists.schedmd.com/mailman3/hyperkitty/list/slurm-users@lists.schedmd.com/message/34FZZN2LUJL26TMZR5PJDB3LWFICP56G/)
- [Slurm: Prolog and Epilog Guide](https://slurm.schedmd.com/prolog_epilog.html) (epilog failure drains the node, as quoted in the 2020 thread)