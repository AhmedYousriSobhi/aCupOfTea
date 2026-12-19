
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-cluster-operations/">Slurm Cluster Operations</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches">📍 Find in the palace</a></nav>

# One slurm.conf, Many Nodes: Changing It Without Drift

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 12 min read · Updated 19 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> The rules come from SchedMD's own pages (the `slurm.conf`, `scontrol`, configless and dynamic-nodes docs, version 26.11 at the time of writing). Each one was then run on throwaway Slurm containers, not on a production cluster: Slurm 25.05.9, 25.11.9, 26.05.5 and 26.05.6 for most tests, 26.05.5 alone for a few (each says so). Every result says which. The story and the names are invented. Where the docs were not read in full, the page says so.

---

## The drop-in directory that nobody reads

Dana's team runs nginx, sshd and sudo, and all three have a habit she loves: leave the vendor file alone, drop your changes in a `.d` folder, and the later file wins. So when she needs a different `MaxJobCount` on the test cluster, she creates `/etc/slurm/slurm.conf.d/`, writes one line into it, and runs `scontrol reconfigure`.

Nothing changes. Nothing breaks either, which is worse, because for ten minutes she assumes the new value is live.

None of the docs pages I read mention such a folder, and nothing in the test containers read one either. This page is about what Slurm gives you instead: one file, a way to get it to every node, and a reload that can apply most of it.

What does `Include` do, then?

---

## What Include does, and what it does not

The man page describes it in one sentence: a line that begins with the word `Include`, whitespace and a file name makes that file "included inline with the current configuration file". It is pasting, not layering.

Five things came out of running it, on all four releases unless said otherwise.

**The path can be relative, in a subfolder, absolute, or use `%c`.** `Include extra.conf`, `Include conf.d/extra.conf`, `Include /etc/slurm/extra.conf` and `Include %c.conf` (the cluster name) all loaded and the value inside took effect. A relative path is read from the folder holding `slurm.conf`. The man page's INCLUDE MODIFIERS section lists `%c` and nothing else, and a made-up modifier is not expanded: `Include %h.conf` made `slurmctld` look for a file literally named `%h.conf`, retry for a minute and die. `%c` placed before `ClusterName` is fatal too (`Did not get ClusterName for include path`). A quoted name fails, because the quotes become part of the file name. Includes can nest, and the keyword is not case-sensitive.

**A wildcard is fatal.** `Include conf.d/*.conf` stopped `slurmctld` with `Slurm does not support glob parsing ... will be skipped over`, then `"Include" failed` and `fatal: Unable to process configuration file`. The message even suggests `DebugFlags=GLOB_SILENCE`. Putting that flag on the line before the `Include` changed nothing on 26.05.5. The only glob the docs show is for `Prolog` (`/etc/slurm/prolog.d/*`). Name each file.

**A missing file is retried, then fatal.** `Include nothere.conf` printed `cannot stat file ... retrying in 1sec up to 60sec`, and after the minute `slurmctld` gave up (26.05.5).

**A file that includes itself kills the controller.** In a 256 MB container, `slurmctld` was killed within seconds with no log line at all (26.05.6 only).

**A repeated key takes the last value, and complains.** `MaxJobCount=20000` then `MaxJobCount=30000` gave 30000 and `error: MaxJobCount 1 specified more than once, latest value used`. With one of the two inside an `Include`, the one that comes later in the reading order won, whichever file it sat in. Slurm still starts, so the message is easy to miss. The docs say what happens for some keys, and the repeated-key rule is not one of them:

| What is repeated | What the docs say |
|---|---|
| `NodeName` or `PartitionName` | A name may not be listed twice; "duplicate node name records will be ignored", so the first one stays |
| `NodeName=DEFAULT` | Each new `DEFAULT` line "will replace or add to previous default values" (tested, below) |
| `Prolog`, `Epilog`, `PrologSlurmctld` | Repeating the option on several lines is the way to run several scripts |
| `SlurmctldHost` | The first entry is the primary, the others are standby backups |

`DEFAULT` lines were run too. They pile up: after `NodeName=DEFAULT CPUs=4 RealMemory=1000` and a later `NodeName=DEFAULT CPUs=8`, the next node got 8 CPUs and still 1000 MB. A node line sets its own values (`CPUs=2` won). A `DEFAULT` in front of an `Include` applies inside the included file, and a `DEFAULT` set inside an included file keeps applying to the lines after the `Include` in the main file, so a node written there got the included file's values. `NodeAddr` on a `DEFAULT` line is fatal. `PartitionName=DEFAULT` layers the same way.

So the nearest thing to an override is "put it later", and it works, but it leaves an `error:` line in the log on every start and every reload. If you want fragments, join them yourself and refuse duplicates before Slurm ever sees them.

---

## Build one file from fragments

A small script does the job. Fragments live in `parts/`, numbered so the order is clear, and the build refuses a key that appears twice.

```bash
#!/bin/bash
# stop on the first error, an unset variable, or a failed pipe stage
set -euo pipefail
# the file we build, never the live one
out=slurm.conf.new
# join every fragment in file-name order (10-base, 20-nodes, 30-site)
cat parts/*.conf > "$out"
# drop comments and blank lines, skip the keys that may legally repeat,
# keep the text before "=", and print each key that shows up twice
dups=$(grep -Ev '^\s*(#|$)' "$out" | grep -Ev '^\s*(NodeName|PartitionName|Include|Prolog|Epilog|PrologSlurmctld|SlurmctldHost)=' | cut -d= -f1 | sort | uniq -d)
# any repeated key means two fragments disagree, so stop here
if [ -n "$dups" ]; then echo "duplicate keys: $dups" >&2; exit 1; fi
# otherwise the new file is ready to diff against the running one
echo "ok: $out"
```

On three sample fragments where `SelectType` was set in both the base and the site file, it stopped with `duplicate keys: SelectType` and exit status 1. With the second line deleted it printed `ok: slurm.conf.new`.

It is blunt on purpose: it expects one setting per line, and it knows nothing about Slurm. Its job is to make a disagreement loud. The [config-change smoke test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) is what checks the result.

<details class="callout tip hint ari">
<summary>Ari's rule: one file is the truth, fragments are only how you write it</summary>

The cluster reads a single `slurm.conf`. Whatever you use to write it, a git repo with fragments, a template, or Ansible, build the finished file first and diff that, so you review what Slurm will read, not what you meant.

</details>

The built file still has to reach the nodes.

---

## Three ways to put the file on every node

The docs call it important, for a non-dynamic setup, "that the slurm.conf is synchronized across the cluster". They do not mandate how.

| Way | You do | Catch |
|---|---|---|
| **Shared file** (NFS or similar) | Edit once, run `scontrol reconfigure` | The file now depends on a mount; a node with a stale mount reads a stale file |
| **Push** (Ansible, pdsh, rsync) | Copy to every node, then reconfigure | A node that was down misses the push and returns with the old copy |
| **Configless** | Edit on the controller only | Included files and scripts must sit next to `slurm.conf` (below) |

Configless is switched on with `SlurmctldParameters=enable_configless`, followed by a `slurmctld` restart. Each `slurmd` then asks the controller for its files, either with `--conf-server` (a comma-separated list, highest priority first, which "takes precedence over the DNS record") or through DNS SRV records. The cache `slurmd` keeps is the `conf-cache/` folder you can meet in the [spool-directory page](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md).

Two rules in the configless page bite people who split their config, and both were run on all four releases:

- An included file is shipped **only** if its `Include` reference "has no path separators" and the file sits next to `slurm.conf`. A `conf.d/` subfolder is therefore not shipped. The page adds that other files "will need to be shared a different way or added to the parent config". The same rule holds for `Prolog`, `Epilog`, `TaskProlog` and `TaskEpilog` scripts.

  In the test, `Include extra.conf` reached the node's cache. `Include conf.d/sub.conf` did not, and after the next reconfigure each `slurmd` logged `cannot stat file ... conf-cache/conf.d/sub.conf ... retrying in 1sec up to 60sec`, then `fatal`, and exited. Both nodes showed `down*`. The controller itself was fine with the same file, so the mistake does not show where you edit.
- Nodes learn of a change only "through an scontrol reconfig or a slurmd restart". Since 25.11, `SlurmctldParameters=reconfig_on_restart` makes a `slurmctld` restart send that request to every `slurmd` and `sackd`. In the test, a file edited and the controller restarted left the nodes with the old cached copy; with the flag on, the next restart brought the new one on 25.11.9, 26.05.5 and 26.05.6. On 25.05.9 the flag is accepted without a word and does nothing, which fits the "since 25.11" in the docs. The same page warns to take care with rolling upgrades, since daemons could be upgraded sooner than expected.

Built file, delivered. Now the reload.

---

## What a reload applies, and what it cannot

`scontrol reconfigure` tells "all slurmctld and slurmd daemons to re-read the configuration file" and "without interrupting running jobs". Since 23.11 it starts new processes and passes control to them "when or if they start up successfully", which is my reading of why a bad file does not take the running controller down. The smoke-test page shows the catch: the next restart reads the same bad file.

The docs list a few things it cannot do:

| Change | What the docs say |
|---|---|
| Listening TCP ports, authentication | "will not be able to change" them with reconfigure; TCP settings "will require a daemon restart" |
| `AuthType` | Terminate all daemons and commands first, then restart |
| `SwitchType` | Daemons, commands and running jobs must be restarted or reconfigured |
| Adding nodes or changing their processor count | "require restarting or reconfiguring all slurmctld and slurmd daemons" |

The last row does not say which of the two is enough, so it was run. On all four releases, with two `slurmd` running: adding a third node to the shared file and running `scontrol reconfigure` on the controller was enough for the new `slurmd` to register. Raising a node's `CPUs` from 2 to 4 showed `CPUTot=4` after the same reload, and removing the node from the file made it vanish (`Node n3 has vanished from configuration` in the log). No `slurmd` was restarted for the first two. A `slurmctld` restart afterwards gave the same picture. That is a small rig with `config_overrides` on, so on a cluster with real hardware keep the longer path in mind for the day a `slurmd` complains.

What happens to jobs that are already running was run too, on 26.05.5 (the `CPUs` change on all four). A reload with nothing changed, a new `MaxJobCount` or a new `RealMemory` left them alone. A new `CPUs` value for a node did not: the controller told `slurmd` to terminate the jobs on that node and requeued them, so they sat PENDING with `Restarts=1` and a `BeginTime` reason. Removing a node from the file while a job ran on it dropped that job from the queue (`Invalid req_nodes (n3)`), and a pending job that excluded the remaining nodes went to `BadConstraints`. Jobs on other nodes survived a `slurmctld` restart. Drain the node first if you plan to change its `CPUs`.

Every other setting is covered by "unless otherwise noted" in the man page, so read the entry of the key you are changing before you trust a reload with it.

And `scontrol update`? It is for changes you can afford to lose. The `scontrol` page says that "not all" values can be changed that way, and that a partition which also lives in `slurm.conf` "will be recreated the next time the controller is restarted or reconfigured" even after you delete it.

The test on 26.05.5 matches: `MaxTime=60` and `State=DOWN` on a partition, and `Weight` and a feature on a node, were back to the file's values after `scontrol reconfigure`, and again after a `slurmctld` restart. With `ReconfigFlags=KeepPartInfo` the partition edit survived both. The node edits were not tried with the flag. Copy anything that must last into the file.

---

## Nodes without editing the file

For one case Slurm does have a path that skips the edit: dynamic nodes. A `slurmd` started with `-Z` and `--conf` registers and is "automatically added to the system", as in the docs' example `slurmd -Z --conf "RealMemory=80000 Gres=gpu:2 Feature=f1"`.

They need `MaxNodeCount` set in `slurm.conf` and `SelectType=select/cons_tres`. You can also create one with `scontrol` using `State=CLOUD`, `EXTERNAL` or `FUTURE`, all-or-nothing. Removal is `scontrol delete nodename=<nodelist>`, allowed "only" for dynamic nodes with no running jobs and no reservation. A node named in `slurm.conf` still goes the long way: edit, deliver, reload.

On 26.05.5 with `MaxNodeCount=20`, `scontrol create NodeName=dyn1 CPUs=2 RealMemory=500 State=CLOUD` made a node that was still there after a reconfigure and after a `slurmctld` restart, and `scontrol delete NodeName=dyn1` removed it. `State=UNKNOWN` was refused ("Only State=FUTURE, CLOUD, or EXTERNAL allowed"), and so was deleting a node that is in the file (`Invalid node state specified`). A `State=FUTURE` node was created without an error but did not appear in `scontrol -a show node`; I did not chase why. The `slurmd -Z --conf` route was run on all four releases with a configless node: it registered as `IDLE+DYNAMIC_NORM`, joined a partition declared with `Nodes=ALL`, ran a job, and stayed through a reconfigure and a controller restart. After its `slurmd` was stopped it showed `down*` (on 25.05.9 still `idle*` after 40 seconds), and `scontrol delete` removed it.

---

## A routine that fits all of it

1. Edit the fragments, build `slurm.conf.new`, and let the duplicate check pass.
2. Diff it against the live file and read every line that changed.
3. Look up each changed key in the man page: does it say reload, or restart?
4. Deliver it the way your cluster does (mount, push, or the controller for configless).
5. Run `scontrol reconfigure`, then the checks from the [smoke-test page](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md).
6. If any key needed a restart, follow the order in the [upgrade page](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md): `slurmctld`, then `slurmd`.

Dana's version of step 1 is now a git repo with three fragments and the script above. Her `slurm.conf.d/` folder is still there. It holds a README that says nothing reads it.

---

## Still unchecked

- Which release added `Include`: no source found.
- `scontrol update` and `KeepPartInfo`, the `scontrol create` route and the include-that-includes-itself test were run on one release only (26.05.5, 26.05.5 and 26.05.6).
- A real cluster: the node tests used a small container rig, not hardware.

---

## References

- [Slurm: slurm.conf](https://slurm.schedmd.com/slurm.conf.html) (`Include`, node and partition rules, which keys need a restart)
- [Slurm: scontrol](https://slurm.schedmd.com/scontrol.html) (`reconfigure`, `update`, `delete`)
- [Slurm: Configless](https://slurm.schedmd.com/configless_slurm.html) (`enable_configless`, `--conf-server`, DNS SRV, `reconfig_on_restart`, the included-file rule)
- [Slurm: Dynamic nodes](https://slurm.schedmd.com/dynamic_nodes.html) (`slurmd -Z`, `MaxNodeCount`, `scontrol delete`)

<!-- related-block -->
<div class="see-also">

**See also**

- [Measure Twice, Reconfigure Once: Smoke-Testing a slurm.conf Change](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) — What a bad slurm.conf does (typo, partition naming a missing node) and the dry runs that catch it first: a snapshot diff, sbatch --test-only and a canary partition.
- [SlurmdSpoolDir Is Full: The Drain That Is Not About the Spool Directory](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) — Why slurmd drains node with reason "SlurmdSpoolDir is full", why culprit is filesystem underneath, what slurmd keeps in spool directory, a triage runbook, how to stop jobs from filling the disk.
- [Upgrading Slurm: The Order, the Window, and the Parts That Bite](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md) — Order Slurm daemons must be upgraded in, how far apart two versions can be, what to back up, why slurmdbd needs a hand-started first run, and why a cluster is not upgraded until last old job finishes.

</div>
