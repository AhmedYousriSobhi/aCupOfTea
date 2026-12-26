
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-cluster-operations/">Slurm Cluster Operations</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-cluster-operations/slurm-conf-reaches-slurmd">📍 Find in the palace</a></nav>

# The Night n1 Went Down: How slurm.conf Reaches slurmd

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 7 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> The names and the night are invented; the runs are not. Every log line below was captured on throwaway Slurm 26.05.6 containers, one controller and one `slurmd`. The message names (`REQUEST_CONFIG` and friends) come from those logs, since the docs do not list them. The rest comes from SchedMD's configless, `slurm.conf` and `scontrol` pages.

---

## The node nobody touched

At 09:14 `sinfo` shows `n1 down*`. Nobody touched n1. Dana only edited the file on the controller and ran `scontrol reconfigure`, the way the [page on changing slurm.conf](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md) told her to.

She asks Ari. Ari does not guess. Ari starts at the controller and follows the evidence, one command at a time.

```text
# first look: which nodes are in trouble?
$ sinfo
PARTITION AVAIL  TIMELIMIT  NODES  STATE NODELIST
p*           up   infinite      1  down* n1
# why? the reason column
$ sinfo -R
REASON               USER      TIMESTAMP           NODELIST
Not responding       slurm     2026-12-20T11:03:04 n1
# the same node, with its state flags
$ scontrol show node n1 | grep -E "State=|Reason="
   State=DOWN+NOT_RESPONDING ThreadsPerCore=1 TmpDisk=0 Weight=1 Owner=N/A MCS_label=N/A
   Reason=Not responding [slurm@2026-12-20T11:03:04]
# what did the controller log about it?
$ grep n1 /var/log/slurm/slurmctld.log | grep -E "error|DOWN"
[2026-12-20T11:02:33.001] error: Nodes n1 not responding
[2026-12-20T11:02:44.001] error: Nodes n1 not responding
[2026-12-20T11:02:55.000] error: Nodes n1 not responding
[2026-12-20T11:02:58.000] error: Nodes n1 not responding
```

Not one word about a file. The controller is not complaining that n1's config is wrong. It is saying it cannot hear n1 at all, and that is a different problem: "Not responding" means the `slurmd` on the node is gone or deaf.

"So go and look at the node," says Ari.

```text
# no output means no process: slurmd is not running on n1
$ pgrep -a slurmd
# why did it stop? the end of its log
$ tail -n 3 /var/log/slurm/slurmd.log
[2026-12-20T11:02:19.983] Caught SIGHUP. Triggering reconfigure.
[2026-12-20T11:02:19.983] all threads complete
[2026-12-20T11:02:19.986] error: Unable to find node record for n1
```

There it is, 26 seconds before the controller gave up on the node. The reload reached n1 (`Caught SIGHUP`), the `slurmd` re-read its own file, did not find a line for n1 in it, and quit. One more question: is that file the same as the controller's?

```text
# fetch the controller's copy, then compare it with n1's (left is the controller)
$ scp ctl:/etc/slurm/slurm.conf /tmp/ctl.conf
$ diff /tmp/ctl.conf /etc/slurm/slurm.conf
13d12
< NodeName=n1 CPUs=2 RealMemory=200 NodeAddr=n1 State=UNKNOWN
```

One line. n1's copy was older than n1 itself.

```text
# put the controller's file on the node and start slurmd again
$ scp ctl:/etc/slurm/slurm.conf /etc/slurm/slurm.conf
$ systemctl start slurmd
# on the controller, a few seconds later
$ sinfo
PARTITION AVAIL  TIMELIMIT  NODES  STATE NODELIST
p*           up   infinite      1   down n1
```

The star is gone, so the controller hears `slurmd` again. But the node is still `down`.

That is the part that surprises people. With the default `ReturnToService=0`, a node that went DOWN stays DOWN "even if the slurmd daemon registers and resumes communications". Somebody has to say it is fine.

```text
# the node is healthy again; tell the controller so
$ scontrol update nodename=n1 state=resume
$ sinfo
PARTITION AVAIL  TIMELIMIT  NODES  STATE NODELIST
p*           up   infinite      1   idle n1
```

(In the test the node was a container, so "start `slurmd`" was a container start. On a real node it is `systemctl start slurmd`.)

The reload did not break n1. It asked n1 to re-read its own file, and its own file had never heard of n1. How does a `slurmd` get its file, and when does it look again?

---

## Pulled at the start, pushed at the reload

There are two kinds of setup, and the file travels differently in each.

| Setup | At `slurmd` start | At `scontrol reconfigure` |
|---|---|---|
| **A copy on each node** | Reads its own local file | Told to reload, so it re-reads its own local file |
| **Configless** | Pulls the files from the controller | The controller pushes the files along with the reload request |

The second row has a detail the docs do not spell out. At start the node asks (`REQUEST_CONFIG`). At a reload the controller does not wait to be asked: it sends the new files inside the reload message (`REQUEST_RECONFIGURE_WITH_CONFIG`). The node writes them into its cache and reloads.

Watch one node go through it.

![A slurmd pulls its files at start, nothing changes after an edit until a reconfigure, the controller then pushes the files, and the node registers so the files can be compared](images/slurm-conf-sc-journey.svg ':class=scrolly')

1. `slurmd` starts and asks the controller for its files. They land in `conf-cache/`.
2. The file is edited on the controller. Forty-five seconds later the node still has the old value.
3. `scontrol reconfigure`: the controller pushes the files, and the node reloads from its cache.
4. The node registers with the controller again. This is where the two files get compared.

Nothing in this picture ever polls. We will come back to that.

---

## What starts it, and what does not

Short answer to "is it automatic": no. A `slurmd` has the attention span of a cat watching a closed door: nothing, nothing, nothing, until somebody knocks.

| What happens | Does the node get the new file? |
|---|---|
| `slurmd` starts or restarts | Yes (configless: it pulls them) |
| `scontrol reconfigure` | Yes (configless: the controller pushes them) |
| You edit the file on the controller | No. After 45 seconds the node still had `MaxJobCount=10000`, and so did the controller |
| `slurmctld` restarts | No, unless `SlurmctldParameters=reconfig_on_restart` is set (25.11 and later) |
| The DNS record's TTL runs out | Irrelevant. The docs say the TTL "does not affect the validity" of the file |

The docs put it the same way: nodes "will have to be notified of any changes to the configuration file through an scontrol reconfig or a slurmd restart".

The 45-second run, in a terminal:

```text
# after editing MaxJobCount on the controller, and waiting 45 seconds with no reload
$ grep ^MaxJobCount /var/spool/slurmd/conf-cache/slurm.conf
MaxJobCount=10000
$ scontrol show config | grep ^MaxJobCount
MaxJobCount             = 10000
# now the knock
$ scontrol reconfigure
$ grep ^MaxJobCount /var/spool/slurmd/conf-cache/slurm.conf
MaxJobCount=12345
```

So a file edited on the controller and never reloaded is a time bomb with a very long fuse. The node that restarts three weeks later pulls the new file and you meet your own edit, unprepared.

How does the controller notice when the two files disagree?

---

## How a mismatch is detected

When a node registers (at start, and again after every reload), the controller compares its own `slurm.conf` with the one the node reports. If they differ, it logs one line.

```text
# node n1's copy had MaxJobCount=777; the controller's had 10000
error: Node n1 appears to have a different slurm.conf than the slurmctld.  This could cause issues with communication and functionality.  Please review both files and make sure they are the same.  If this is expected ignore, and set DebugFlags=NO_CONF_HASH in your slurm.conf.
```

It is only a line. The node stayed `idle` in both tests below, and `DebugFlags=NO_CONF_HASH` ("do not log when the slurm.conf files differ between Slurm daemons", says the man page) made the line disappear.

| The node's copy differs in | Result |
|---|---|
| `MaxJobCount` only | The line above. The node stays `idle` |
| `CPUs`: 4 on the node, 2 on the controller (hardware has 16) | The same line. The node stays `idle` |

In configless mode the line does not appear, because both sides hold the same file. That is half the point of configless.

So a mismatch is a smoke alarm, not a fire. What does put a node down?

---

## What really puts a node down

Three different things look like "a slurm.conf mismatch" from the outside. Only one is.

| Cause | What you see |
|---|---|
| The node's `slurmd` cannot start or reload on its own file | The process exits. After `SlurmdTimeout` the controller logs `not responding, setting DOWN`. That is the opening scene. With the default `ReturnToService=0` the node then stays `DOWN` after `slurmd` is back, until an admin resumes it |
| The file promises more hardware than the node has | `INVALID_REG`: the node is drained with a reason such as `Low CPUs`. It is not `DOWN` |
| A configless node cannot read an included file | `slurmd` exits after a minute and the node shows `down*` (see the [include rules](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md?id=two-rules-that-bite)) |

`SlurmdTimeout` is the controller's patience: the interval it waits for a `slurmd` to respond "before configuring that node's state to DOWN". It was 30 seconds in the test. In the log the first `not responding` came 26 seconds after the reload and `setting DOWN` at 47, because the controller checks in rounds, so expect the timing to be approximate.

The second row, as it appeared when the file said 64 CPUs and the hardware had 16:

```text
# the controller saw the registration and compared it with the file
error: Setting node n1 state to INVAL with reason:Low socket*core*thread count, Low CPUs
$ scontrol show node n1
State=UNKNOWN+DRAIN+INVALID_REG
Reason=Low socket*core*thread count, Low CPUs
```

<details class="callout tip hint ari">
<summary>Ari's rule: a warning about the file is a free look at tomorrow's outage</summary>

The `different slurm.conf` line is the only early warning you get, and it costs nothing to read. Grep the controller log for it after every reload. If it shows up, fix the copy before the node's next restart.

</details>

---

## Still unchecked

- What the hash covers: the main file only, or its includes, and whether comments and spaces change it.
- Configless on 25.05.9, 25.11.9 and 26.05.5: the journey was run on 26.05.6.
- A backup controller, and `sackd` on a login node, which also fetch their files.
- A real cluster: one controller and one `slurmd` in containers.

---

## References

- [Slurm: Configless](https://slurm.schedmd.com/configless_slurm.html) (start, reconfigure, TTL, `reconfig_on_restart`)
- [Slurm: slurm.conf](https://slurm.schedmd.com/slurm.conf.html) (`DebugFlags=NO_CONF_HASH`, `SlurmdTimeout`, `config_overrides`)
- [One slurm.conf, Many Nodes](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md) (the sibling page on changing the file)

<!-- related-block -->
<div class="see-also">

**See also**

- [One slurm.conf, Many Nodes: Changing It Without Drift](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md) — How a slurm.conf change reaches every node (shared file, push, configless), what scontrol reconfigure can and cannot apply, why there is no conf.d override, and what Include really does.
- [SlurmdSpoolDir Is Full: The Drain That Is Not About the Spool Directory](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) — Why slurmd drains node with reason "SlurmdSpoolDir is full", why culprit is filesystem underneath, what slurmd keeps in spool directory, a triage runbook, how to stop jobs from filling the disk.
- [Upgrading Slurm: The Order, the Window, and the Parts That Bite](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md) — Order Slurm daemons must be upgraded in, how far apart two versions can be, what to back up, why slurmdbd needs a hand-started first run, and why a cluster is not upgraded until last old job finishes.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [One slurm.conf, Many Nodes: Changing It Without Drift](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md) — How a slurm.conf change reaches every node (shared file, push, configless), what scontrol reconfigure can and cannot apply, why there is no conf.d override, and what Include really does.

</div>
