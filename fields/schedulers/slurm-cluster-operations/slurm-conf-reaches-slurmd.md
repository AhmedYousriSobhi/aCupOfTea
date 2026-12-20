---
id: slurm-conf-reaches-slurmd
title: "The Night n1 Went Down: How slurm.conf Reaches slurmd"
summary: "What makes a slurmd fetch a new slurm.conf, what is pulled and what is pushed, how a file mismatch is detected, and which mismatches really put a node down."
level: intermediate
type: guide
domains: [systems-and-hpc]
tags: [slurm, hpc]
relations:
  related: [slurm-conf-change-approaches, slurm-upgrade-order, slurm-spool-dir-full]
---

# The Night n1 Went Down: How slurm.conf Reaches slurmd

> The names and the night are invented; the runs are not. Every log line below was captured on throwaway Slurm 26.05.6 containers, one controller and one `slurmd`. The message names (`REQUEST_CONFIG` and friends) come from those logs, since the docs do not list them. The rest comes from SchedMD's configless, `slurm.conf` and `scontrol` pages.

---

## The node nobody touched

At 09:14 `sinfo` shows `n1 down*`. The reason column says `Not responding`, which is the sound of a shrug.

Nobody touched n1. Dana only edited the file on the controller and ran `scontrol reconfigure`, the way the [page on changing slurm.conf](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md) told her to.

She asks Ari. Ari asks which copy of `slurm.conf` n1 was reading.

"Which copy?" says Dana. "There is one `slurm.conf`."

There is one on the controller. n1 had its own, written before n1 was added to the cluster. Here is that night, rebuilt:

```text
# n1's own copy has no NodeName line for n1; the controller's does. Reload from the controller:
$ scontrol reconfigure
# what the slurmd on n1 printed
Caught SIGHUP. Triggering reconfigure.
error: Unable to find node record for n1
# the process exited with status 1; what the controller printed 26 and 47 seconds later
error: Nodes n1 not responding
error: Nodes n1 not responding, setting DOWN
# a minute after the reload
$ sinfo -N
n1             1        p* down*
```

The reload did not break n1. It asked n1 to re-read its own file, and its own file had never heard of n1.

So how does a `slurmd` get its file, and when does it look again?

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
| The node's `slurmd` cannot start or reload on its own file | The process exits. After `SlurmdTimeout` the controller logs `not responding, setting DOWN`. That is the opening scene |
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

## A quick look when it happens to you

Start at the controller, then go to the node. These are the commands the tests used, in the order that tells you most.

```bash
# which nodes are down or drained, and why
sinfo -R
# the exact state and reason of one node
scontrol show node n1 | grep -E 'State=|Reason='
# the early warning: did the controller see two different files?
grep 'different slurm.conf' /var/log/slurm/slurmctld.log
# on the node: did slurmd fail while re-reading its file?
grep -E 'fatal|error' /var/log/slurm/slurmd.log
# on a configless node: what file does it actually hold?
ls -l /run/slurm/conf/
```

The log paths are the ones in the man page's examples; use your own `SlurmctldLogFile` and `SlurmdLogFile`.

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
