
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-cluster-operations/">Slurm Cluster Operations</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches">📍 Find in the palace</a></nav>

# One slurm.conf, Many Nodes: Changing It Without Drift

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 22 min read · Updated 20 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> The rules come from SchedMD's own pages (the `slurm.conf`, `scontrol`, configless and dynamic-nodes docs, version 26.11 at the time of writing). Each one was then run on throwaway Slurm containers, not on a production cluster: Slurm 25.05.9, 25.11.9, 26.05.5 and 26.05.6 for most tests, 26.05.5 alone for a few (each says so). The story and the names are invented.

---

## The drop-in directory that nobody reads

Dana's team runs nginx, sshd and sudo. All three share a habit she loves: leave the vendor file alone, put your changes in a `.d` folder, and the later file wins.

So when the test cluster needs a different `MaxJobCount`, she creates `/etc/slurm/slurm.conf.d/`, writes one line into it and runs `scontrol reconfigure`.

Nothing changes. Nothing breaks either, which is worse: for ten minutes she assumes the new value is live, and lets out the sigh reserved for config files that ignore you.

None of the docs pages I read mention such a folder, and nothing in the test containers read one. Slurm gives you something else: one file, a way to get it to every node, and a reload that applies most of it.

Dana asks Ari, who has been through this before. They walk the whole route once, from "I need to change `slurm.conf`" to "it is live on every node", and they talk at every stop. Three stops, three choices at each, and the reason for each choice is on the stop.

![A route with three stops that Dana and Ari walk through while they talk: writing the config (one file, Include, or fragments), delivering it (shared file, push, or configless) and applying it (reconfigure, drain first, or restart), ending with every node live](images/slurm-conf-sc-route.svg ':class=scrolly')

1. Dana: "no drop-in folder, so how do I change this?" Ari lays out the three stops.
2. Stop 1, write it: one file, `Include`, or fragments joined by a build.
3. Stop 2, deliver it: a shared file, a push, or configless.
4. Stop 3, apply it: reconfigure, drain first, or restart.
5. Three stops, three choices each, and every node runs the new file.

Jump to: [Include](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md?id=what-include-does-and-what-it-does-not), [fragments](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md?id=build-one-file-from-fragments), [three ways to deliver it](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md?id=three-ways-to-put-the-file-on-every-node), [reload](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md?id=what-a-reload-applies-and-what-it-cannot), [`scontrol update`](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md?id=scontrol-update), [dynamic nodes](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md?id=nodes-without-editing-the-file).

The sections below follow that order. A drop-in folder is not on the list, but one thing looks a lot like it: `Include`. So we start there, briefly: what it does and what it looks like in real files. The rest of its detail waits at the end, so the topic stays the change itself.

---

## What Include does, and what it does not

The man page needs one sentence: a line that starts with `Include` and a file name pastes that file "inline with the current configuration file". It is pasting, not layering: think `cat`, not overlay.

Slurm reads the file once, top to bottom. Watch where the lines land.

![An Include line pastes its file where it stands, the later of two values wins, and a wildcard is fatal](images/slurm-conf-sc-include.svg ':class=scrolly')

1. Slurm reads `slurm.conf` top to bottom, one line at a time.
2. `Include extra.conf` pastes that file right where the line stands.
3. `MaxJobCount` is now set twice. The later value, 30000, wins, and an error line is logged.
4. `Include conf.d/*.conf` is fatal: Slurm has no glob. Name each file.

### Where the pasted lines land

Right where the `Include` line stands. They are not added to the end of the file. The proof is the same two lines in two orders, with `extra.conf` holding `MaxJobCount=30000` both times (26.05.6):

| `slurm.conf` order | `MaxJobCount` the controller used |
|---|---|
| `MaxJobCount=20000`, then `Include extra.conf` | 30000: the included line comes later in the reading order |
| `Include extra.conf`, then `MaxJobCount=20000` | 20000: the line after the `Include` comes later, so it wins |

If the pasted lines went to the end of the file, the first row would also be 20000. Watch the reading order in both files.

![Two slurm.conf files side by side: in order 1 the pasted MaxJobCount=30000 is read last, so 30000 is used; in order 2 the line after the Include is read last, so 20000 is used](images/slurm-conf-sc-land.svg ':class=scrolly')

1. Order 1: the first line sets 20000, the `Include` pastes 30000 after it, and the last line read gives 30000.
2. Order 2: the `Include` pastes 30000 first, and the line after it sets 20000, so 20000 is used.
3. The pasted lines take the place of the `Include` line, so where you put the `Include` decides which value is read last.

Both runs logged the `specified more than once` line, because the key is set twice either way.

### Two errors, only one of them fatal

Steps 3 and 4 both ended in an `error:` line, and they look alike in the log. They are not alike.

| | `MaxJobCount` set twice | `Include conf.d/*.conf` |
|---|---|---|
| The log line | `error: MaxJobCount 1 specified more than once, latest value used` | `error: Slurm does not support glob parsing ...`, then `fatal: Unable to process configuration file` |
| What the controller does | Starts, with the later value | Refuses to start |

A repeated key is Slurm shrugging: it takes the later value, logs a complaint and carries on, so the wrong value can run for weeks. A glob is Slurm refusing to guess. The first is easy to miss and the second is impossible to miss, and the quiet one is the one that bites. Both are shown in a real terminal in [Include in detail](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md?id=include-in-detail).

### The same thing as files

The figure showed Slurm's view of a file being read. Here is the same thing on disk, the way you would actually write it: two files in one folder, and what the controller makes of them.

The controller reads only `slurm.conf`, and `extra.conf` sits beside it.

```text
# the folder the controller reads
/etc/slurm/
# the main file, and the only one named on the command line
├── slurm.conf
# the file that the Include line pastes in
└── extra.conf
```

The two files, as they were on disk:

```ini
# /etc/slurm/slurm.conf
# the cluster name (it is also what %c expands to)
ClusterName=lab
# the first value
MaxJobCount=20000
# paste extra.conf here, as if its lines were typed on this line
Include extra.conf
# nodes and partitions come after, as usual
NodeName=n1 CPUs=2 RealMemory=200 State=UNKNOWN
PartitionName=p Nodes=ALL Default=YES State=UP
```

```ini
# /etc/slurm/extra.conf
# the later value: this is the one the controller keeps
MaxJobCount=30000
```

`scontrol show config` then printed `MaxJobCount = 30000`, and the log carried the `specified more than once` line from the figure.

The path forms, the six ways it breaks, repeated keys and `DEFAULT` lines are in [Include in detail](/fields/schedulers/slurm-cluster-operations/slurm-conf-change-approaches.md?id=include-in-detail), after the delivery and reload parts.

---

## Build one file from fragments

`Include` pastes, and a repeated key only logs an error. If you want to write your config in pieces, the safer move is to join the pieces yourself, before Slurm ever sees them, and stop the build when two pieces disagree.

Here is the whole idea on a small example. Three fragment files sit in a `parts/` folder, and their numbers set the order.

![Three fragment files joined in order; two of them set SelectType and MaxJobCount, the build stops with duplicate keys, and after one of each is deleted it prints ok](images/slurm-conf-sc-fragments.svg ':class=scrolly')

1. `10-base.conf`, `20-nodes.conf` and `30-site.conf` are joined in number order.
2. The base and the site file both set `SelectType` and `MaxJobCount`, with different values.
3. Slurm would take the later value and log an error. The build prints `duplicate keys: MaxJobCount` and `SelectType`, and exits with status 1, so nothing is published.
4. You decide which value is meant and delete the other line. The build prints `ok: slurm.conf.new`.

The result is one file, the one the cluster will read:

```ini
# slurm.conf.new
ClusterName=lab
SlurmctldHost=ctl
SelectType=select/cons_tres
NodeName=n[1-2] CPUs=2 RealMemory=200 State=UNKNOWN
PartitionName=p Nodes=ALL Default=YES State=UP
MaxJobCount=20000
```

### The script

It does four things: joins the fragments in order, drops comments and blank lines, ignores the keys that may legally repeat, and lists any key that is left twice.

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

It is blunt on purpose: it expects one setting per line and knows nothing about Slurm. Its job is to make a disagreement loud. The [config-change smoke test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) checks the result.

<details class="callout tip hint ari">
<summary>Ari's rule: one file is the truth, fragments are only how you write it</summary>

The cluster reads a single `slurm.conf`. Whatever you use to write it (a git repo of fragments, a template, Ansible), build the finished file first and diff that. Review what Slurm will read, not what you meant.

</details>

The built file still has to reach the nodes.

![Recap card: three ways to write slurm.conf, one plain file, Include, or fragments joined by a build script, each with when to use it and what to watch out for](images/slurm-conf-recap-write.svg ':size=420')

---

## Three ways to put the file on every node

The docs call it important, for a non-dynamic setup, "that the slurm.conf is synchronized across the cluster". They do not mandate how. Every cluster picks one of the three and swears the other two are madness.

![Three ways to deliver one slurm.conf: a shared mount where one node reads a stale copy, a push that misses a node that was down, and configless where each slurmd asks the controller](images/slurm-conf-sc-delivery.svg ':class=scrolly')

1. Shared file: every node reads the same file over a mount, so one node with a stale mount reads the old one.
2. Push: you copy the file to every node, and a node that was down misses it.
3. Configless: each `slurmd` asks the controller, which ships the file.

| Way | You do | Catch |
|---|---|---|
| **Shared file** (NFS or similar) | Edit once, run `scontrol reconfigure` | The file now depends on a mount; a node with a stale mount reads a stale file |
| **Push** (Ansible, pdsh, rsync) | Copy to every node, then reconfigure | A node that was down misses the push and returns with the old copy |
| **Configless** | Edit on the controller only | Included files and scripts must sit next to `slurm.conf` |

### How configless works

Switch it on with `SlurmctldParameters=enable_configless`, then restart `slurmctld`. Each `slurmd` asks the controller for its files.

It finds the controller with `--conf-server` (a comma-separated list, highest priority first, which "takes precedence over the DNS record") or through DNS SRV records.

The cache `slurmd` keeps is the `conf-cache/` folder you can meet in the [spool-directory page](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md).

### Two rules that bite

Both were run on all four releases.

**An included file is shipped only if its `Include` has no path separator** and the file sits next to `slurm.conf`. A `conf.d/` subfolder is not shipped. The docs add that other files "will need to be shared a different way or added to the parent config". The same rule holds for `Prolog`, `Epilog`, `TaskProlog` and `TaskEpilog` scripts.

Here is the layout that both cases came from:

```text
# the folder on the controller
/etc/slurm/
# the main file
├── slurm.conf
# next to slurm.conf, with no path separator in the Include line: shipped
├── extra.conf
# in a subfolder: the Include line has a path separator, so it is not shipped
└── conf.d/
    └── sub.conf
```

```ini
# the lines in slurm.conf that name them
# configless is on
SlurmctldParameters=enable_configless
# this one reaches the node
Include extra.conf
# this one does not
Include conf.d/sub.conf
```

![An include beside slurm.conf reaches the node's cache; one in a subfolder does not, and slurmd exits after a minute](images/slurm-conf-sc-configless.svg ':class=scrolly')

1. Each `slurmd` asks the controller for its config files.
2. `slurm.conf` and `extra.conf` travel to the node's `conf-cache/`.
3. `conf.d/sub.conf` has a path separator, so it is not shipped.
4. The node cannot stat `conf-cache/conf.d/sub.conf`, retries for 60 seconds, then exits fatal and shows `down*`.

The controller itself is fine with the same file, so the mistake does not show where you edit.

**Nodes learn of a change only "through an scontrol reconfig or a slurmd restart".** Since 25.11, `SlurmctldParameters=reconfig_on_restart` makes a `slurmctld` restart send that request to every `slurmd` and `sackd`.

| Test | Node's copy after the controller restart |
|---|---|
| File edited, no flag | Old copy |
| File edited, flag on (25.11.9, 26.05.5, 26.05.6) | New copy |
| File edited, flag on (25.05.9) | Old copy: the flag is accepted without a word and does nothing, which fits "since 25.11" |

The same docs page warns to take care with rolling upgrades, since daemons could be upgraded sooner than expected.

What one node does at each of these moments, with the real log lines, and what happens when its file does not match the controller's, is on its own page: [how slurm.conf reaches slurmd](/fields/schedulers/slurm-cluster-operations/slurm-conf-reaches-slurmd.md).

Built file, delivered. Now the reload.

![Recap card: three ways to deliver slurm.conf, a shared file, a push, or configless, each with when to use it and what to watch out for](images/slurm-conf-recap-deliver.svg ':size=420')

---

## What a reload applies, and what it cannot

`scontrol reconfigure` tells "all slurmctld and slurmd daemons to re-read the configuration file" and does it "without interrupting running jobs". Think of `scontrol reconfigure` as the polite knock on the door, and a restart as taking the door off its hinges.

Since 23.11 it starts new processes and passes control to them "when or if they start up successfully". That is my reading of why a bad file does not take the running controller down. The smoke-test page shows the catch: the next restart reads the same bad file. With a glob in the file, the reload never even started, because `scontrol` reads the file first and stops (see "Two kinds of error" in Include in detail).

### What the docs say it cannot do

| Change | What the docs say |
|---|---|
| Listening TCP ports, authentication | "will not be able to change" them with reconfigure; TCP settings "will require a daemon restart" |
| `AuthType` | Terminate all daemons and commands first, then restart |
| `SwitchType` | Daemons, commands and running jobs must be restarted or reconfigured |
| Adding nodes or changing their processor count | "require restarting or reconfiguring all slurmctld and slurmd daemons" |

The last row does not say which of the two is enough, so it was run.

### What the node tests showed

On all four releases, with two `slurmd` running:

| Change in the file | After `scontrol reconfigure` alone |
|---|---|
| Add a third node | The new `slurmd` registered |
| `CPUs` from 2 to 4 | `CPUTot=4` |
| Remove a node | It vanished (`Node n3 has vanished from configuration`) |

No `slurmd` was restarted for the first two. A `slurmctld` restart afterwards gave the same picture.

That is a small rig with `config_overrides` on. On real hardware, keep the longer path in mind for the day a `slurmd` complains.

### What happens to jobs that are already running

Run on 26.05.5; the `CPUs` row on all four releases.

![A CPUs change makes slurmctld tell slurmd to terminate the job, which is requeued as PENDING; a job on a node whose CPUs did not change keeps running](images/slurm-conf-sc-reload.svg ':class=scrolly')

1. Job 1 runs on n1. The file is edited so n1 gets `CPUs=4`, and `scontrol reconfigure` runs.
2. `slurmctld` sends `REQUEST_TERMINATE_JOB` to `slurmd` on n1.
3. `slurmd` signals the batch step (18, then 15) and the job ends.
4. `slurmctld` logs `Requeuing JobId=1`. The job is PENDING with `Restarts=1`, and n1 registers with `CPUs=4`.


| Change, while jobs run | What the jobs did |
|---|---|
| Reload with nothing changed | Kept running |
| New `MaxJobCount` | Kept running |
| New `RealMemory` | Kept running |
| New `CPUs` on a node | Killed and requeued: PENDING, `Restarts=1`, reason `BeginTime` |
| Node removed from the file | The job on it left the queue (`Invalid req_nodes (n3)`) |
| `slurmctld` restart | Jobs on other nodes survived |

The docs say "without interrupting running jobs". The job has a different recollection. For the `CPUs` row, the controller tells `slurmd` to terminate the jobs on that node, then both reconfigure. A pending job that excluded every remaining node went to `BadConstraints`.

So drain a node before you change its `CPUs` or remove it.

### Which path for a change

Every other setting is covered by "unless otherwise noted" in the man page, so read the entry of the key you are changing.

![Decision flow: ports, AuthType or SwitchType mean restart the daemons; a node's CPUs or removing a node mean drain it first then reconfigure; otherwise reconfigure if the man page entry says the key can reload, else restart](images/slurm-conf-which-path.svg ':size=440')

### scontrol update

It is for changes you can afford to lose. The `scontrol` page says "not all" values can be changed that way. A partition that also lives in `slurm.conf` "will be recreated the next time the controller is restarted or reconfigured", even after you delete it.

The test on 26.05.5 matches. `MaxTime=60` and `State=DOWN` on a partition, and `Weight` and a feature on a node, were back to the file's values after `scontrol reconfigure`, and again after a `slurmctld` restart.

With `ReconfigFlags=KeepPartInfo` the partition edit survived both. The node edits were not tried with the flag.

Copy anything that must last into the file.

![Recap card: three ways to apply a slurm.conf change, reconfigure, drain then reconfigure, or restart, each with when to use it and what to watch out for](images/slurm-conf-recap-apply.svg ':size=420')

---

## Nodes without editing the file

For one case Slurm skips the edit: dynamic nodes, the walk-in guests of the cluster, with no reservation and no line in the file. A `slurmd` started with `-Z` and `--conf` registers and is "automatically added to the system", as in the docs' example `slurmd -Z --conf "RealMemory=80000 Gres=gpu:2 Feature=f1"`.

They need `MaxNodeCount` set in `slurm.conf` and `SelectType=select/cons_tres`. You can also create one with `scontrol` using `State=CLOUD`, `EXTERNAL` or `FUTURE`, all-or-nothing.

Removal is `scontrol delete nodename=<nodelist>`, allowed "only" for dynamic nodes with no running jobs and no reservation. A node named in `slurm.conf` still goes the long way: edit, deliver, reload.

### How it looks in practice

The controller needs two lines. The node then starts with its own settings on the command line, and no entry in the file.

```ini
# slurm.conf on the controller
# the nodes may fetch their config from the controller
SlurmctldParameters=enable_configless
# how many dynamic nodes may exist at once
MaxNodeCount=20
```

```bash
# on the new node: -Z registers it as a dynamic node,
# --conf gives its hardware in place of a NodeName line,
# -N is its name, --conf-server is where the controller listens
slurmd -Z --conf "CPUs=2 RealMemory=200 Feature=dynf" -N d1 --conf-server ctl:6817
```

![A new node starts slurmd with -Z and --conf, registers as a dynamic node, joins the partition and runs a job, shows down* when slurmd stops, and is removed by scontrol delete](images/slurm-conf-sc-dynamic.svg ':class=scrolly')

1. A new node starts `slurmd -Z --conf "CPUs=2 RealMemory=200"` and points at the controller.
2. It registers as a dynamic node (`IDLE+DYNAMIC_NORM`) with no line in `slurm.conf`.
3. It joins the partition declared with `Nodes=ALL` and a job runs on it.
4. Stop its `slurmd` and the node shows `down*`.
5. `scontrol delete nodename=d1` removes it. A node that is in `slurm.conf` is refused.

### What the runs showed

On 26.05.5 with `MaxNodeCount=20`, `scontrol create NodeName=dyn1 CPUs=2 RealMemory=500 State=CLOUD`:

| Step | Result |
|---|---|
| Reconfigure, then `slurmctld` restart | The node was still there |
| `scontrol delete NodeName=dyn1` | Removed |
| `State=UNKNOWN` on create | Refused ("Only State=FUTURE, CLOUD, or EXTERNAL allowed") |
| Deleting a node that is in the file | Refused (`Invalid node state specified`) |
| `State=FUTURE` on create | No error, but the node did not appear in `scontrol -a show node`; not chased |

The `slurmd -Z --conf` route, with a configless node, on all four releases:

| Step | Result |
|---|---|
| Registration | `IDLE+DYNAMIC_NORM`, joined a partition declared with `Nodes=ALL` |
| A job on it | Ran and completed |
| Reconfigure, controller restart | Node stayed |
| Its `slurmd` stopped | `down*` (25.05.9 still showed `idle*` after 40 seconds) |
| `scontrol delete` | Removed |

---

## Include in detail

This is the long reference for the first topic. Come back to it when you write your first `Include` line.

### The path

Relative, subfolder, absolute and `%c` (the cluster name) all loaded, on all four releases:

| Line | Result |
|---|---|
| `Include extra.conf` | Read from the folder holding `slurm.conf` |
| `Include conf.d/extra.conf` | Works the same way |
| `Include /etc/slurm/extra.conf` | Works |
| `Include %c.conf` | Becomes the cluster name |

`%c` is the only modifier in the man page's INCLUDE MODIFIERS section. An invented one is not expanded: `Include %h.conf` made `slurmctld` look for a file literally named `%h.conf`, retry for a minute and die.

### What breaks it

| Mistake | What happened |
|---|---|
| `Include conf.d/*.conf` | `Slurm does not support glob parsing`, then `fatal: Unable to process configuration file` |
| `Include nothere.conf` | `cannot stat file ... retrying in 1sec up to 60sec`, then fatal (26.05.5) |
| `%c` before `ClusterName` | `Did not get ClusterName for include path`, fatal |
| `include "q.conf"` | The quotes become part of the file name, so it is a missing file |
| A file that includes itself | `slurmctld` was killed within seconds, no log line (26.05.6, 256 MB container) |

<details class="callout note hint">
<summary>The six mistakes, each in one terminal</summary>

Each one in a single terminal: the line, then what the controller printed (26.05.6; the other releases said the same).

**A wildcard**

```text
# show the Include line and its line number
$ grep -n -i include /etc/slurm/slurm.conf
13:Include conf.d/*.conf
# start the controller in the foreground
$ slurmctld -D
error: Slurm does not support glob parsing. /etc/slurm/conf.d/*.conf from slurm.conf will be skipped over. If this expected, ignore this message and set DebugFlags=GLOB_SILEN...
error: "Include" failed in file /etc/slurm/slurm.conf line 13
fatal: Unable to process configuration file
```

**A missing file**

```text
# the named file is not there
$ grep -n -i include /etc/slurm/slurm.conf
40:Include nothere.conf
# it is retried every second for a minute, then it gives up
$ slurmctld -D
error: s_p_parse_file: cannot stat file /etc/slurm/nothere.conf: No such file or directory, retrying in 1sec up to 60sec
error: "Include" failed in file /etc/slurm/slurm.conf line 40
fatal: Unable to process configuration file
```

**`%c` before `ClusterName`**

```text
# the Include is the first line, so the cluster name is not known yet
$ head -2 /etc/slurm/slurm.conf
Include %c.conf
ClusterName=lab
$ slurmctld -D
error: _parse_for_format: Did not get ClusterName for include path
error: "Include" failed in file /etc/slurm/slurm.conf line 1
fatal: Unable to process configuration file
```

**A modifier that does not exist**

```text
# %h is not in the man page
$ grep -n -i include /etc/slurm/slurm.conf
40:Include %h.conf
# it looks for a file with a literal percent sign in its name
$ slurmctld -D
error: s_p_parse_file: cannot stat file /etc/slurm/%h.conf: No such file or directory, retrying in 1sec up to 60sec
```

**A quoted name**

```text
# the quotes (and the lowercase keyword, which is fine) are in the line
$ grep -n -i include /etc/slurm/slurm.conf
40:include "q.conf"
# the quotes become part of the file name
$ slurmctld -D
error: s_p_parse_file: cannot stat file /etc/slurm/"q.conf": No such file or directory, retrying in 1sec up to 60sec
```

**A file that includes itself**

```text
# slurm.conf includes a.conf
$ grep -n -i include /etc/slurm/slurm.conf
40:Include a.conf
# and a.conf includes itself
$ cat /etc/slurm/a.conf
Include a.conf
# the controller never starts; within seconds it was killed (exit status 137), with no log line at all
$ slurmctld -D
Killed
```

</details>

Slurm looks at a `*` the way a cat looks at a bath. The glob message even suggests `DebugFlags=GLOB_SILENCE`. Put on the line before the `Include`, it changed nothing on 26.05.5. The only glob the docs show is for `Prolog` (`/etc/slurm/prolog.d/*`).

Includes can nest, and the keyword is not case-sensitive.

### A repeated key

`MaxJobCount=20000` then `MaxJobCount=30000` gave 30000, plus `error: MaxJobCount 1 specified more than once, latest value used`. With one of them inside an `Include`, whichever comes later in the reading order won.

Slurm still starts, so the message is easy to miss. The docs cover some repeated keys and not this rule:

| What is repeated | What the docs say |
|---|---|
| `NodeName` or `PartitionName` | A name may not be listed twice; "duplicate node name records will be ignored", so the first one stays |
| `NodeName=DEFAULT` | Each new `DEFAULT` line "will replace or add to previous default values" (tested, below) |
| `Prolog`, `Epilog`, `PrologSlurmctld` | Repeating the option on several lines is the way to run several scripts |
| `SlurmctldHost` | The first entry is the primary, the others are standby backups |

### The DEFAULT lines

`DEFAULT` lines pile up. This is the file that was run:

```ini
# every node below gets 4 CPUs and 1000 MB until a DEFAULT line changes it
NodeName=DEFAULT CPUs=4 RealMemory=1000
# a1 and a2 take both defaults
NodeName=a[1-2]
# this line adds to the defaults: CPUs changes, RealMemory stays 1000
NodeName=DEFAULT CPUs=8
# b1 takes 8 CPUs and 1000 MB
NodeName=b1
# a node line sets its own value, so c1 has 2 CPUs and still 1000 MB
NodeName=c1 CPUs=2
```

![A slurm.conf with two NodeName=DEFAULT lines: the first sets CPUs=4 and RealMemory=1000 for a1 and a2, the second changes CPUs to 8 and keeps RealMemory for b1, and c1 sets its own CPUs=2 but still gets 1000](images/slurm-conf-sc-default.svg ':class=scrolly')

1. The first `DEFAULT` line sets `CPUs=4` and `RealMemory=1000`.
2. `a1` and `a2` take both values.
3. The second `DEFAULT` line only names `CPUs=8`: CPUs changes, and `RealMemory` stays 1000.
4. `b1` takes 8 and 1000. `c1` names its own `CPUs=2`, so only that value is overridden and it still gets 1000 MB.

| Node | CPUs | RealMemory |
|---|---|---|
| `a1`, `a2` | 4 | 1000 |
| `b1` | 8 | 1000 |
| `c1` | 2 | 1000 |

(The test lines also carried `NodeAddr=127.0.0.1` on each node, because `NodeAddr` is not allowed on a `DEFAULT` line.)

Across files:

| Where the `DEFAULT` sits | Effect |
|---|---|
| In front of an `Include` | Applies inside the included file |
| Inside an included file | Keeps applying to the main file's lines after the `Include` |
| With `NodeAddr` on it | Fatal |

`PartitionName=DEFAULT` layers the same way.

### Two kinds of "error:"

Both cases print a line that starts with `error:`, so they look alike in the log. Only one of them is fatal.

| | Same key twice | Wildcard `Include` |
|---|---|---|
| What the log says | `error: ... latest value used` | `error:` lines, then `fatal: Unable to process configuration file` |
| `slurmctld` starts | Yes | No (exit status 1) |
| `scontrol reconfigure` | Works, new value applied (`MaxJobCount` went from 10000 to 20000) | Fails with status 1 |
| `squeue`, `scontrol ping` on that host | Work | Every one dies with the same `fatal:` |
| Next restart | Starts | Fails |

The second column came as a surprise. Follow what happens when a glob is added to a live cluster's file:

![scontrol reads slurm.conf before it sends the reload request; the glob Include is fatal, so the request never reaches the running slurmctld, and squeue, scontrol ping and a restart of slurmctld all fail on the same file](images/slurm-conf-sc-globreload.svg ':class=scrolly')

1. You run `scontrol reconfigure`, which should send a reload request to `slurmctld`.
2. `scontrol` first reads `slurm.conf`, like every Slurm command does.
3. The glob `Include` is fatal, so `scontrol` stops and the request is never sent.
4. The controller keeps running, but `scontrol` and `squeue` fail on this host and a restart of `slurmctld` fails too.

Here is the same run in a terminal. A glob was added to the shared `slurm.conf` while the controller was up (26.05.6):

```text
# reload the controller (the client reads slurm.conf first, and stops there)
$ scontrol reconfigure
scontrol: error: Slurm does not support glob parsing. /etc/slurm/conf.d/*.conf from slurm.conf will be skipped over...
scontrol: error: "Include" failed in file /etc/slurm/slurm.conf line 18
scontrol: fatal: Unable to process configuration file
# the controller process itself is still running
$ pgrep -c slurmctld
1
# but every client command on this host reads the same file
$ squeue
squeue: fatal: Unable to process configuration file
```

So the running controller was not hurt, and nothing reached it either. The damage is that you cannot reload, and the next restart fails. Fix the file, then reload.

So the nearest thing to an override is "put it later". It works, but it leaves an `error:` line in the log on every start and every reload.

If you want fragments, join them yourself and refuse duplicates before Slurm sees them. Call it `make` for people who have been burned.

---

## Where our expectations were wrong

The docs were right every time, but some of these results were not what we guessed before running them. House rule: if a test surprised us, it goes in this table. The table is not short.

| We expected | We found |
|---|---|
| `DebugFlags=GLOB_SILENCE` lets a glob `Include` through | Still fatal on 26.05.5 |
| A bad file on a reload leaves the cluster usable | The controller kept running, but `scontrol` and `squeue` on that host all died on the same file |
| A reload "without interrupting running jobs" leaves jobs alone | A new `CPUs` value for a node killed and requeued its jobs |
| A node removed from the file just disappears | The job running on it left the queue |
| `reconfig_on_restart` works everywhere | Accepted and ignored on 25.05.9 |
| `State=FUTURE` shows the node | It was created without an error but did not show in `scontrol -a show node` |
| Test jobs run when submitted from any folder | They failed in a second: the rig job wrote its output to `/`, where the `slurm` user cannot write. This was our rig, not Slurm |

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

Everything above ran on throwaway containers. These are the gaps, and what would close each.

| Open item | Where it stands | What would settle it |
|---|---|---|
| Which release added `Include` | No source found | The release notes of the older releases |
| `scontrol update`, `KeepPartInfo`, `scontrol create` | Run on 26.05.5 only | The same runs on 25.05.9, 25.11.9 and 26.05.6 |
| The include that includes itself | Run on 26.05.6 only | The other three releases, and a bigger memory limit to see if it ends or is killed |
| A real cluster | Only a small container rig with `config_overrides` on | A staging cluster with real `slurmd` and cgroups |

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
- [The Night n1 Went Down: How slurm.conf Reaches slurmd](/fields/schedulers/slurm-cluster-operations/slurm-conf-reaches-slurmd.md) — What makes a slurmd fetch a new slurm.conf, what is pulled and what is pushed, how a file mismatch is detected, and which mismatches really put a node down.
- [Upgrading Slurm: The Order, the Window, and the Parts That Bite](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md) — Order Slurm daemons must be upgraded in, how far apart two versions can be, what to back up, why slurmdbd needs a hand-started first run, and why a cluster is not upgraded until last old job finishes.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Night n1 Went Down: How slurm.conf Reaches slurmd](/fields/schedulers/slurm-cluster-operations/slurm-conf-reaches-slurmd.md) — What makes a slurmd fetch a new slurm.conf, what is pulled and what is pushed, how a file mismatch is detected, and which mismatches really put a node down.

</div>
