
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/before-the-tea-goes-cold">📍 Find in the palace</a></nav>

# Before the Tea Goes Cold: One Ticket, Seven Causes

<!-- related-block -->
<div class="reading-time">Beginner · Problem · 5 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="lab-line">Interactive lab: <a href="#/fields/schedulers/before-the-tea-goes-cold?id=try-it-one-ticket-seven-causes">one ticket, seven causes</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md)

</div>


You have just poured a cup. The first ticket of the day is already there:

![Terminal window. Laila writes: my job is pending since yesterday, is the cluster broken? Under it, job 14 in state PD with its reason covered by a yellow strip saying seven things fit here. A steaming cup of tea stands on the right.](images/tea-ticket.svg)

You have read this sentence before. You will read it again next week, from somebody else, and it will mean something completely different. That is the annoying part of the job: people report what they *see*, and seven different problems look exactly like this from Laila's chair.

So here is a small cluster where you can be wrong for free. You type, it answers, and it remembers what you did to it.

## The tea is the clock

There is no countdown. The cup cools only when you run something: a look costs a minute, a change costs two. Read an answer for a quarter of an hour if you like, the tea does not mind. **Thinking is free. Typing is not.**

Nobody loses because the tea went cold. It only tells you how long you walked around before you knew.

## Try it: one ticket, seven causes

> **What it shows:** the same complaint with a different cause behind it each time. Find the cause, do what it needs (sometimes that is nothing at all), then answer Laila.
> **Start with:** `squeue`, and read it all the way to the right.

[Before the tea goes cold](/fields/schedulers/labs/before-the-tea-goes-cold.html#embed ':ignore')

<details>
<summary>No playground here? One round, written out</summary>

`squeue` says job 14 is `PD` with `ReqNodeNotAvail, May be reserved for other job`. Nothing is reserved. Three of the seven causes still fit.

`sinfo -R` says cn004 is drained, `SlurmdSpoolDir is fu`, cut at 20 characters. Two causes left.

`ssh cn004 du -sh /tmp /var/log /var/spool/slurmd` says 108G, 412M and 3.1M. The folder in the error message is innocent, `/tmp` is not. One cause left, and only now is it time to touch anything. The scratch folder belongs to job 9, and `squeue` no longer knows job 9, so remove it, **then** `scontrol update nodename=cn004 state=resume`.

Do those last two in the other order and the node takes Laila's job, fails to start it, and drains itself again.

</details>

## The part to look at twice

When you close a ticket, the debrief lists your commands with seven small cups next to each one. A full cup is a cause that was still possible at that moment.

Nobody wrote those numbers down in advance. There are seven clusters, one per cause, and your commands are run again on all of them. If two clusters gave you the same answers, you could not have told them apart, whatever your gut was saying.

That shows you something a real cluster never will: whether your fix was a **conclusion or a guess**. Both can work. Only one of them works next week.

<details class="callout tip hint ari">
<summary>Ari's rule: know what the command can tell you before you run it</summary>

Ask which causes would answer differently. If they would all say the same thing, the command is only there to make you feel busy, and it costs a minute of tea.

</details>

## The file that is gone and still here

One of the seven deserves a proof, because it sounds made up: a disk that is 100% full, with nothing on it. We filled a 20 MB filesystem with one file, let a process hold that file open, and deleted it:

```text
# df asks the filesystem how much is used: all of it
$ df -h /tmp/teafs
Filesystem      Size  Used Avail Use% Mounted on
tmpfs            20M   20M     0 100% /tmp/teafs

# du adds up the files it can find: there are none
$ du -sh /tmp/teafs
0	/tmp/teafs

# lsof +L1 lists open files that no longer have a name
$ lsof +L1 /tmp/teafs
COMMAND     PID USER FD   TYPE DEVICE SIZE/OFF NLINK NODE NAME
sleep   1677372 root 3r   REG  0,121 20971520     0    2 /tmp/teafs/ckpt (deleted)
```

A new write failed with `No space left on device`. We ended the process, and `df` went to 0% in the same second. The process was only *reading* the file, so a forgotten `tail -f` is enough.

## The seven, when you are done

Folded, because reading it first is reading the last page of a detective story.

<details>
<summary>What was behind the ticket, and where each one is explained</summary>

| What Slurm said | What it was | The whole story |
| --- | --- | --- |
| `PartitionTimeLimit` | 3 days asked, 2 allowed | [Reading the reason column](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) |
| `DependencyNeverSatisfied` | the job before it had failed | [Reading the reason column](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) |
| `JobHeldUser` | a hold forgotten in the script | [Reading the reason column](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) |
| `Resources` | nothing, it was first in line | [Who goes first](/fields/schedulers/slurm-pending-jobs/who-goes-first.md) |
| `ReqNodeNotAvail`, node drained | old scratch files filled the disk | [SlurmdSpoolDir is full](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) |
| `ReqNodeNotAvail`, node drained | a deleted file, still held open | [SlurmdSpoolDir is full](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) |
| `ReqNodeNotAvail`, node drained | a job that could not be killed | [Kill task failed](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) |

</details>

> [!NOTE]
> The cluster is a script in your browser, not Slurm. Its reasons and reactions follow the pages above; the people, nodes and minutes are invented. The deleted-file run was done on Linux 7.0 with a tmpfs, not on a compute node.

And if the ticket turns out to be the one where nothing is wrong: well done, put the keyboard down. That cup is still warm.

<!-- related-block -->
<div class="see-also">

**See also**

- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
- [SlurmdSpoolDir Is Full: The Drain That Is Not About the Spool Directory](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) — Why slurmd drains node with reason "SlurmdSpoolDir is full", why culprit is filesystem underneath, what slurmd keeps in spool directory, a triage runbook, how to stop jobs from filling the disk.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [SlurmdSpoolDir Is Full: The Drain That Is Not About the Spool Directory](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) — Why slurmd drains node with reason "SlurmdSpoolDir is full", why culprit is filesystem underneath, what slurmd keeps in spool directory, a triage runbook, how to stop jobs from filling the disk.

</div>
