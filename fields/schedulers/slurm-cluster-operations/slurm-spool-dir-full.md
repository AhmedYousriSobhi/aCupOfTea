
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-cluster-operations/">Slurm Cluster Operations</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full">📍 Find in the palace</a></nav>

# SlurmdSpoolDir Is Full: The Drain That Is Not About the Spool Directory

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 13 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> The reason string, the recovery steps and the contents of the directory come from site documentation, mailing-list threads, a vendor support article and the `slurmd` man page. Nothing was run on a live cluster for this page, and the invented scenario is just that.

* * *

## The drain with the wrong name

![Terminal panel. A GPU node on day 6 of training. sinfo -R shows the reason SlurmdSpoolDir is full, though nothing in the job failed.](images/sp1-six.svg ':class=story-sketch')

Picture a [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") node that has been training for six days. Nothing in the job fails. Then `sinfo -R` shows a node drained with this reason:

```
SlurmdSpoolDir is full
```

![Terminal panel. du of the spool directory shows a few megabytes. The name blames the wrong suspect.](images/sp1-look.svg ':class=story-sketch')

The reaction is natural: go look at `/var/spool/slurmd`. It holds a few megabytes. Everyone's spool directory holds a few megabytes. The name of the error is a little misleading, and the rest of this page is about why.

The behavior itself is old. A commit from the early days of the project, by Moe Jette, carries a one-line message: "Slurmd will drain a compute node when the SlurmdSpoolDir is full." A vendor guide for GPU clouds describes it as a safety measure: when the filesystem holding the spool directory runs out of space, `slurmd` can no longer write its own state, so it drains the node.

If the directory is innocent, who is guilty?

* * *

## The directory is innocent, the filesystem is not

![Terminal strip. The spool directory holds a few megabytes but the filesystem is full, filled by things like /tmp and /var/log. slurmd was just polite enough to notice.](images/sp-fs.svg)

<details class="callout note hint">
<summary>Quick hint: Directory versus filesystem</summary>

A directory is just a folder. A filesystem is the whole disk area it lives on, and many folders can share one. A full filesystem stops every folder on it, however small each folder is.

</details>

A user on the slurm-users list reported the error on a few nodes of a 242-node run, even though the spool directory had roughly 38 GB of free space and nothing was intentionally written there. Three replies explain the pattern:

**"It is the partition that is full, not the directory itself."** The cause could be log files in `/var/log` just as easily as anything in `/var/spool`, because `/var` or `/var/spool` may sit on a partition shared with other things.

**"This is basically always somebody filling up `/tmp`,"** when `/tmp` resides on the same filesystem as the spool directory. The reply is blunt, and it matches the vendor guide's own example: a node running long training jobs accumulates over a hundred gigabytes of temporary files in `/tmp` over several days and fills its root disk entirely.

**One site's troubleshooting notes** list the symptom from the user's side: no `slurm-*.out` files appear, or jobs fail, when `/tmp`, `/var/tmp` or `/var/spool` fills, and they point out that `/var/spool` and `/var/tmp` typically share the same underlying storage, so filling one affects the other.

So the diagnosis is rarely "something wrote a lot into the spool directory". It is "something wrote a lot onto the same disk, and `slurmd` was the first thing polite enough to notice".

So what does `slurmd` actually keep in there?

* * *

## What slurmd actually keeps in there

![Terminal list of what is in the spool directory: batch scripts, credential state, the configless config cache, and a core file if slurmd crashes. A few megabytes, on local disk.](images/sp-keeps.svg)

The administrator documentation is thin on this, and the person who started the 2023 thread said so. The answers from the list and from site documentation add up to this inventory:

| What | What it is | Where I saw it |
| --- | --- | --- |
| `jobNNNNN/slurm_script` | The batch script of each job on this node. One reply on the list describes finding "job scripts and various cached data" and typically a few megabytes in total. | a permissions-error thread quoting `.../job00136/slurm_script`; the 2023 thread. |
| `cred_state` (and `.old`, `.new`) | Credential state that `slurmd` rewrites; a `cred_state.new` write is the file in the failure message below. | a permissions thread listing the directory; a site troubleshooting page. |
| `hwloc_topo_whole.xml` | A cached topology file. | the same permissions thread. |
| `conf-cache/` | Configuration files fetched by `slurmd` in configless mode, with `/run/slurm/conf` pointing at it. | niflheim site documentation. |
| `<nodename>_<jobid>.<stepid>` | Unix sockets for running steps, described on the [slurmstepd page](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md). | slurm source. |
| A core file, if `slurmd` crashes | The man page says a core file goes to `SlurmdSpoolDir`, or `/var/tmp/` as a last resort, unless `slurmd` runs with `-D`. | `slurmd` man page. |

Batch scripts are bounded: `max_script_size` in `SchedulerParameters` defaults to 4 MB. To fill a disk with scripts you would need an extraordinary number of jobs, which is why the list's first reaction was "can your job scripts contain large amounts of data?" and its second was "is the spool directory on shared storage?".

That second question matters. The Slurm configuration tool says the directory for `slurmd` state **must be unique on each compute server, on local disk**. A spool directory on shared storage is a different problem with a different smell.

Site documentation adds one more rule: the directory is not created by the RPM packages. You create it and set the owner yourself.

The failure itself, when it happens, looks like this in the logs (this exact message was posted by a site that hit it):

```
error: write /var/spool/slurmd/cred_state.new error No space left on device
```

The hard part is the evidence: it tends to vanish.

* * *

## The evidence that leaves the scene

![Terminal strip. Do not rm inside the spool directory itself. Clean the temp files that filled the disk, unless the node is drained and nothing is running. This is a reading of the design: test it first.](images/sp-evidence.svg)

The 2023 thread contains a detail that every admin who has chased a full disk will recognize. When the author finally looked, `df -h` showed about 38 GB free. Large files that existed during the failure had been removed by the time anyone checked. The disk had been full, and then it was not, and the node was still drained.

The evidence can disappear in two common ways.

A job ended and its temporary files were cleaned up (or the user deleted them) after `slurmd` had already drained the node.

A process holds a **deleted file open**. Space is not returned while the file is still open, so `df` shows the disk full while `du` finds nothing to explain it. The vendor guide's answer is `lsof +L1`, which lists open files that have been unlinked.

Either way, look for the explanation in the logs from the time of the event as well as in the current state of the disk. The reason timestamp from `scontrol show node` tells you where to start.

So here is a triage runbook.

* * *

## A triage runbook

![Terminal list of the triage runbook: confirm the reason and time, find the filesystem and how full it is, find the culprit one directory at a time, check for deleted but open files with lsof, and find who is using it from job IDs in the path.](images/sp-triage.svg)

```bash
# 1. Confirm the reason and when it happened
sinfo -R                         # -R = drained/down nodes with their reason
# the node's own record; keep only the Reason and State lines
scontrol show node <node> | grep -iE 'reason|state'

# 2. Which filesystem holds the spool directory, and how full is it?
scontrol show config | grep -i SlurmdSpoolDir   # where the spool dir is
# -h = human sizes (G, M); one line per filesystem holding these paths
df -h /var/spool/slurmd /tmp /var/tmp /var/log
df -i /var/spool/slurmd          # out of inodes also says "No space left on device"

# 3. Find the culprit one directory at a time
#    (du over everything can hang on a disk that is completely full)
# -s = one total per path, -h = human sizes; errors go to /dev/null
du -sh /tmp /var/tmp /var/log /home 2>/dev/null

# 4. Space that du cannot see: deleted files still held open
# lsof lists open files; +L1 = files with link count < 1, i.e. deleted
lsof +L1

# 5. Who is using it? (job IDs often appear in the path)
# -l long format, -t newest first; head = first ten lines
ls -lt /tmp | head
```

Notes on reading the results:

| Finding | What it suggests |
|---|---|
| `/tmp` is huge and on the root filesystem | Jobs writing scratch data to the default temp location |
| `/var/log` is huge | Logs not rotated, or debug logging left on |
| `df` is full, `du` finds little | A deleted-but-open file, so check `lsof +L1` |
| `df -h` fine, `df -i` full | Inode exhaustion from millions of small files |
| A core file in the spool directory | A `slurmd` crash. Check the logs before restarting anything |

> [!WARNING]
> Be careful with `rm` inside `SlurmdSpoolDir` itself. It holds the batch scripts and step sockets of jobs that may still be running, and an older SchedMD ticket describes the directory as part of how job state is restored. Clean up the *temporary files* that filled the disk, not the spool directory's own contents, unless you have drained the node and confirmed nothing is running on it. That advice is my reading of the design, so verify it on a test node.

Once the disk is clean, bring the node back.

* * *

## Bringing the node back

![Terminal strip. Confirm headroom with df, then run scontrol update with State RESUME. If the node drains again within the hour, the cleanup treated a symptom.](images/sp-back.svg)

Once there is real free space, tell Slurm the node may take jobs again:

```bash
df -h /var/spool/slurmd          # confirm the headroom first
# State=RESUME lifts the drain so jobs can land here again
scontrol update NodeName=<node> State=RESUME
# -n = show only this node; it should read idle (or mix)
sinfo -n <node>
```

The drain does not clear itself when the disk recovers, so this step is manual. A good sign afterward is a job that starts and finishes cleanly, which proves `slurmd` can write its state again. If the node drains again within the hour, something is still filling the disk, and the cleanup treated a symptom.

Better still: stop it from happening. Where should temp files live?

* * *

## Prevention: give temp files somewhere else to live

![Terminal strip. Jobs write to /tmp and nothing cleans it. Options: namespace tmpfs for a private temp per job, auto_tmpdir, or a crude cron cleanup. Give temp files somewhere else to live.](images/sp-prev.svg)

The documentation point that explains the whole story is in Niflheim's notes: jobs store temporary files in `/tmp`, `/scratch` and `/dev/shm`, and **no cleanup is done after the job exits**. Add a large, shared, default temp directory and a long-running job, and the full disk becomes a matter of time.

Here are the options, from most to least integrated.

| Option | What it does | Notes |
| --- | --- | --- |
| Namespace/tmpfs plugin | Gives each job private `/tmp`, `/var/tmp` and `/dev/shm` mounts backed by a base path, removed when the job ends. | needs `PrologFlags=Contain` and a `job_container.conf`. Renamed in 25.11 from `job_container/tmpfs` to `namespace/tmpfs`, configured with `NamespaceType=` instead of `JobContainerType=`. |
| `auto_tmpdir` (SPANK plugin) | Creates and cleans a per-job temp directory. | third-party. A new Slurm major version needs a rebuild on a test node. |
| `spank-private-tmp` | Private temp dirs. | does not clean up, so you must add cleanup. |
| Cron cleanup | Removes old files from scratch. | crude, but it works. The site example removes files older than seven days under `/scratch`. |

A configuration sketch from the Niflheim documentation:

```
# slurm.conf
NamespaceType=namespace/tmpfs        # before 25.11: JobContainerType=job_container/tmpfs
PrologFlags=Contain

# job_container.conf
AutoBasePath=true
BasePath=/scratch Dirs=/tmp,/var/tmp,/dev/shm Shared=true
```

The `Shared=true` option, from Slurm 23.02, is the one they flag as important when home directories are automounted, because older versions had trouble with [NFS](/references/glossary?id=nfs "Network File System: One computer keeps the files, and many others use them over the network as if the folder were their own. If that one computer stops, everybody waits.") automounts under the tmpfs plugin. One suggestion of my own, not from the documentation: choose a `BasePath` on a filesystem **other than** the one holding `SlurmdSpoolDir` and the OS logs, so that a runaway job fills its own scratch space rather than the disk `slurmd` depends on.

Other habits pay off too.

**Separate filesystems.** Put `/tmp`, `/scratch` and `/var/log` on different filesystems from the spool directory and the root disk, or at least apply quotas.

**Know your `TmpFS`.** `TmpDisk` for a node is defined as the size of its `TmpFS` filesystem (default `/tmp`), and jobs can request space with `--tmp`. Set `TmpFS=/scratch` if that is where jobs really write.

**Alert early.** A node health check that looks at free space on local filesystems (Niflheim's [NHC](/references/glossary?id=nhc "Node Health Check: A script that runs on a cluster node, tests it, and tells the scheduler to take the node out of service when a check fails.") notes show `DF_FLAGS` set to list only local filesystems) turns a surprise drain into a warning, and it can run on a schedule through `HealthCheckProgram`.

**Rotate logs and keep debug off.** The `slurmd` log is on the same disk, and `SlurmdDebug=debug2` is not a long-term setting.

One more pair of names people mix up: Slurm has two spool directories.

* * *

## Two spool directories, two different jobs

![Terminal strip. SlurmdSpoolDir is on each node local disk and a full one drains that node. StateSaveLocation holds controller state and should be backed up before upgrades. Two directories, two jobs.](images/sp-two.svg)

It is common to mix up the two directories that Slurm needs. They live on different machines and fail in different ways.

| Directory | Lives | Holds | Remember |
| --- | --- | --- | --- |
| `SlurmdSpoolDir` | lives on every compute node, local disk. | per-node job scripts, credential state, config cache, step sockets. | fills up with the node's disk. Full means the node drains. |
| `StateSaveLocation` | lives on the controller (and shared for HA). | the controller's state: jobs, nodes, reservations. | back it up before upgrades, as in the [upgrade page](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md). |

An old SchedMD reply sums up the division in one line: the controller keeps its state in `StateSaveLocation` and the job information in `SlurmdSpoolDir`, so with both directories intact you have what you need to restore state after a restart.

<details class="callout tip hint ari">
<summary>Ari's rule: find who filled the disk</summary>

Do not clear the spool directory. Look one level up for the real culprit, usually `/tmp` or `/var/log`, and give those files a home of their own.

</details>

* * *

## Version notes

The page was written from documentation, and it can now be checked against a run. On a throwaway cluster (Slurm 26.05.5) one compute node was started with a 1 MB tmpfs mounted as its `SlurmdSpoolDir`, and the filesystem was filled with one file. The container's own disk was untouched, which is the page's point: the directory was innocent and the filesystem was full.

What the run showed, matching the page:

- A job sent to that node made `slurmd` log `error: write /var/spool/slurmd/cred_state.new error No space left on device` twice, and the node went to `IDLE+DRAIN` with `Reason=SlurmdSpoolDir is full`, which `sinfo -R` printed cut to `SlurmdSpoolDir is fu`.
- `df -h` showed 100 % on the spool mount and `df -i` showed almost no inodes used, so only the space was gone. `du` over the directory named the culprit file at once.
- After the space was freed, the node stayed `IDLE+DRAIN` with the same reason for the 40 seconds checked. `scontrol update NodeName=<node> State=RESUME` brought it back (it briefly showed `idle*` first), and a new job then ran and completed on it.

What the page does not say:

- **The job that hit the full disk was not lost, it was held.** It went back to `PENDING` with reason `launch failed requeued held` (`Restarts=1`). After `scontrol release` it waited the usual two minutes in `BeginTime`, started on the node again and failed again with `slurmstepd return code -1: Unspecified error`, back in the same held state. The cause of the second failure was not found; a fresh job on the same node ran fine, and so did the job after it was cancelled and resubmitted. After a spool-full drain, look for held jobs (`squeue -t PD -o '%i %r'`) and expect to resubmit them.

Setup notes, for anyone repeating it: a Docker `--tmpfs` is mounted `noexec` unless `exec` is added, which made every job fail with `execve(): .../slurm_script: Permission denied` and looked like the disk problem at first. The deleted-but-open file was run too, but on a 20 MB tmpfs and not on a compute node's `SlurmdSpoolDir`: `df` said 100 %, `du` found nothing, `lsof +L1` named the process, and ending it freed the space at once. The output is in [Before the tea goes cold](/fields/schedulers/before-the-tea-goes-cold.md). Not run: the `job_container` settings, and a core file in the spool directory.

---

## 📜 The Scroll (keep this)

```text
Reason "SlurmdSpoolDir is full" = slurmd cannot write its own state (cred_state.new ... ENOSPC)
Usual cause:   the FILESYSTEM is full, not the directory (often /tmp or /var/log on the same disk)
Check:         df -h, df -i, du per directory, lsof +L1 (deleted-but-open files)
Do not:        rm inside the spool dir while jobs may be running
Recover:       free space, then  scontrol update NodeName=<node> State=RESUME
Prevent:       private per-job temp dirs (namespace/tmpfs), separate filesystems, health checks
```

A node that drains itself over disk space is not being dramatic. It is the one daemon on the box that refuses to run jobs it cannot keep track of.

* * *

## References

- [slurm-users: SlurmdSpoolDir full (December 2023)](https://lists.schedmd.com/pipermail/slurm-users/2023-December/010748.html), with replies [here](https://lists.schedmd.com/pipermail/slurm-users/2023-December/010751.html) and [here](https://lists.schedmd.com/pipermail/slurm-users/2023-December/010754.html)
- [Crusoe: How to recover a Slurm node drained due to full root disk](https://support.crusoecloud.com/hc/en-us/articles/52235931715611-How-To-Recover-a-Slurm-Node-Drained-Due-to-Full-Root-Disk)
- [Slurm source history: "Slurmd will drain a compute node when the SlurmdSpoolDir is full"](https://earth.bsc.es/gitlab/mgimenez/ces_slurm_simulator/-/commit/c233f9dd2232287cda00da3679b961450273129c)
- [Pasteur troubleshooting notes: full /tmp or /var/tmp](https://docs-7e7aab.pages.pasteur.fr/troubleshooting/)
- [slurm-users: SlurmdSpoolDir permissions and directory contents (2022)](https://lists.schedmd.com/pipermail/slurm-users/2022-August/009058.html)
- [Niflheim: Slurm configuration (spool directories, temporary job directories, configless cache)](https://niflheim-system.readthedocs.io/en/latest/Slurm_configuration.html)
- [Slurm: configuration tool (easy version)](https://slurm.schedmd.com/configurator.easy.html)
- [Slurm: slurmd man page (core file location)](https://manpages.opensuse.org/Leap-15.6/slurm-node/slurmd.8.en.html)
- [SchedMD ticket 689: advice for running in production](https://support.schedmd.com/show_bug.cgi?id=689)

<!-- related-block -->
<div class="see-also">

**See also**

- [Before the Tea Goes Cold: One Ticket, Seven Causes](/fields/schedulers/before-the-tea-goes-cold.md) — A small Slurm cluster in your browser. The same ticket hides seven different causes, every command cools your tea, and the debrief shows what you knew before you touched anything.
- [Calling Dibs on Nodes: Reservations, Maintenance Windows and the Job That Fit](/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance.md) — How to block nodes ahead of time with scontrol reservations, what happens to jobs that fit before the window and jobs that do not, and what users see while it is open.
- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
- [One slurm.conf, Many Nodes: Changing It Without Drift](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md) — How a slurm.conf change reaches every node (shared file, push, configless), what scontrol reconfigure can and cannot apply, why there is no conf.d override, and what Include really does.
- [Rebooting a Slurm Cluster Without Losing Your Job (Or Anyone Else's)](/fields/schedulers/slurm-cluster-operations/slurm-reboot-order.md) — The step-by-step order for rebooting a Slurm cluster: drain, lock access, control plane first, then front-end and compute nodes, and reopen in a controlled way.
- [Run Slurm Cluster Operations Without Losing Jobs](/fields/schedulers/slurm-cluster-operations/quick-guide.md) — Copy-paste steps for a drained node, a maintenance reservation, a reboot, an upgrade and SSH access, each with the expected output.
- [slurmstepd: The Small Daemon That Actually Runs Your Job](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md) — slurmstepd (1/step/node) bridges slurmd's fork and task start. Jobs survive slurmd restarts via SlurmdSpoolDir sockets. Covers how to find, count, and read stepds on busy nodes.
- [The Night n1 Went Down: How slurm.conf Reaches slurmd](/fields/schedulers/slurm-cluster-operations/slurm-conf-reaches-slurmd.md) — What makes a slurmd fetch a new slurm.conf, what is pulled and what is pushed, how a file mismatch is detected, and which mismatches really put a node down.
- [The Tale of a Slurm Job Script: Submission Is a Commitment, Not a Promise](/fields/schedulers/slurm-inside-a-job/slurm-job-script-tale.md) — Why editing a script after sbatch changes nothing, where Slurm keeps the frozen copy, what stays live, how to read the script back, and how to keep runs traceable.
- [When a GPU Falls Off the Bus: Health Checks That Drain the Node](/fields/schedulers/slurm-ai-clusters/gpu-health-checks.md) — A tested Slurm HealthCheckProgram that drains a node when a GPU disappears, the bug where it overwrote the admin's drain reason, what slurmd does on restart, and the per-GPU drain coming in 26.11.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Before the Tea Goes Cold: One Ticket, Seven Causes](/fields/schedulers/before-the-tea-goes-cold.md) — A small Slurm cluster in your browser. The same ticket hides seven different causes, every command cools your tea, and the debrief shows what you knew before you touched anything.
- [Calling Dibs on Nodes: Reservations, Maintenance Windows and the Job That Fit](/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance.md) — How to block nodes ahead of time with scontrol reservations, what happens to jobs that fit before the window and jobs that do not, and what users see while it is open.
- [One slurm.conf, Many Nodes: Changing It Without Drift](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md) — How a slurm.conf change reaches every node (shared file, push, configless), what scontrol reconfigure can and cannot apply, why there is no conf.d override, and what Include really does.
- [Run Slurm Cluster Operations Without Losing Jobs](/fields/schedulers/slurm-cluster-operations/quick-guide.md) — Copy-paste steps for a drained node, a maintenance reservation, a reboot, an upgrade and SSH access, each with the expected output.
- [slurmstepd: The Small Daemon That Actually Runs Your Job](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md) — slurmstepd (1/step/node) bridges slurmd's fork and task start. Jobs survive slurmd restarts via SlurmdSpoolDir sockets. Covers how to find, count, and read stepds on busy nodes.
- [The Morning After the Upgrade: Smoke Tests for the Change You Cannot Undo](/fields/schedulers/slurm-smoke-tests/slurm-smoke-after-upgrade.md) — What to check around a Slurm upgrade: a backup proven by restoring it, versions on every node, a before/after snapshot, the control-plane smoke test, and why downgrading is not supported.
- [The Tale of a Slurm Job Script: Submission Is a Commitment, Not a Promise](/fields/schedulers/slurm-inside-a-job/slurm-job-script-tale.md) — Why editing a script after sbatch changes nothing, where Slurm keeps the frozen copy, what stays live, how to read the script back, and how to keep runs traceable.
- [When a GPU Falls Off the Bus: Health Checks That Drain the Node](/fields/schedulers/slurm-ai-clusters/gpu-health-checks.md) — A tested Slurm HealthCheckProgram that drains a node when a GPU disappears, the bug where it overwrote the admin's drain reason, what slurmd does on restart, and the per-GPU drain coming in 26.11.

</div>
