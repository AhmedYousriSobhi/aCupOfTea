---
id: slurm-conf-change-approaches
title: "One slurm.conf, Many Nodes: Changing It Without Drift"
sidebar_label: Changing slurm.conf
summary: "How a slurm.conf change reaches every node (shared file, push, configless), what scontrol reconfigure can and cannot apply, why there is no conf.d override, and what Include really does."
level: intermediate
type: guide
domains: [systems-and-hpc]
tags: [slurm, hpc]
relations:
  related: [slurm-smoke-config-change, slurm-upgrade-order, slurm-spool-dir-full]
---

# One slurm.conf, Many Nodes: Changing It Without Drift

> Everything here comes from SchedMD's own pages (the `slurm.conf`, `scontrol`, configless and dynamic-nodes docs, version 26.11 at the time of writing) and has **not been run on a live cluster**. The one script is plain bash and was run on sample files only. The story and the names are invented. Where the docs were not read in full, the page says so.

---

## The drop-in directory that nobody reads

Dana's team runs nginx, sshd and sudo, and all three have a habit she loves: leave the vendor file alone, drop your changes in a `.d` folder, and the later file wins. So when she needs a different `MaxJobCount` on the test cluster, she creates `/etc/slurm/slurm.conf.d/`, writes one line into it, and runs `scontrol reconfigure`.

Nothing changes. Nothing breaks either, which is worse, because for ten minutes she assumes the new value is live.

None of the docs pages I read mention such a folder, and that is the whole answer. This page is about what Slurm gives you instead: one file, a way to get it to every node, and a reload that can apply most of it.

What does `Include` do, then?

---

## What Include does, and what it does not

The man page describes it in one sentence: a line that begins with the word `Include`, whitespace and a file name makes that file "included inline with the current configuration file". It is pasting, not layering.

Three things are worth knowing.

**It takes modifiers in the path.** The page's example is `include /home/slurm/etc/%c_config`, where `%c` becomes the cluster name. A path that is not absolute is read relative to the directory holding `slurm.conf`. Both details came from a summary of the page, and the "INCLUDE MODIFIERS" section itself was not read in full, so check it for your version.

**There is no wildcard for it, as far as the pages read show.** The only glob in the text is for `Prolog`, which says a glob pattern "may also be used" and gives `/etc/slurm/prolog.d/*`. So `Include slurm.conf.d/*.conf` is not a thing to rely on. Name each file.

**A repeated key has no general rule.** No page I read says which value wins when an ordinary setting appears twice. What the docs do say is per key:

| What is repeated | What the docs say |
|---|---|
| `NodeName` or `PartitionName` | A name may not be listed twice; "duplicate node name records will be ignored", so the first one stays |
| `NodeName=DEFAULT` | Each new `DEFAULT` line "will replace or add to previous default values" |
| `Prolog`, `Epilog`, `PrologSlurmctld` | Repeating the option on several lines is the way to run several scripts |
| `SlurmctldHost` | The first entry is the primary, the others are standby backups |

So an override-by-later-file design would be an accident waiting for a version bump. If you want fragments, join them yourself and refuse duplicates before Slurm ever sees them.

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

Two rules in the configless page bite people who split their config:

- An included file is shipped **only** if its `Include` reference "has no path separators" and the file sits next to `slurm.conf`. A `conf.d/` subfolder is therefore not shipped. The page adds that other files "will need to be shared a different way or added to the parent config". The same rule holds for `Prolog`, `Epilog`, `TaskProlog` and `TaskEpilog` scripts.
- Nodes learn of a change only "through an scontrol reconfig or a slurmd restart". Since 25.11, `SlurmctldParameters=reconfig_on_restart` makes a `slurmctld` restart send that request to every `slurmd` and `sackd`. The same page warns to take care with rolling upgrades, since daemons could be upgraded sooner than expected.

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

The last row does not say which of the two is enough. I did not find a page that settles it, so plan the longer path and treat anything shorter as a bonus to test.

Every other setting is covered by "unless otherwise noted" in the man page, so read the entry of the key you are changing before you trust a reload with it.

And `scontrol update`? It is for changes you can afford to lose. The `scontrol` page says that "not all" values can be changed that way, and that a partition which also lives in `slurm.conf` "will be recreated the next time the controller is restarted or reconfigured" even after you delete it. Copy anything that must last into the file.

---

## Nodes without editing the file

For one case Slurm does have a path that skips the edit: dynamic nodes. A `slurmd` started with `-Z` and `--conf` registers and is "automatically added to the system", as in the docs' example `slurmd -Z --conf "RealMemory=80000 Gres=gpu:2 Feature=f1"`.

They need `MaxNodeCount` set in `slurm.conf` and `SelectType=select/cons_tres`. You can also create one with `scontrol` using `State=CLOUD`, `EXTERNAL` or `FUTURE`, all-or-nothing. Removal is `scontrol delete nodename=<nodelist>`, allowed "only" for dynamic nodes with no running jobs and no reservation. A node named in `slurm.conf` still goes the long way: edit, deliver, reload.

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

- The "INCLUDE MODIFIERS" section of the man page was not read in full: whether `Include` takes any glob, and its exact path rules.
- Which release added `Include`.
- Whether adding nodes needs a restart or a reconfigure alone, on your version.
- Whether partition changes made with `scontrol update` survive a reconfigure: the page was read only in part and two summaries disagreed. `ReconfigFlags=KeepPartInfo` appears to exist for this.

Each of these is a good job for a throwaway VM before the page is trusted.

---

## References

- [Slurm: slurm.conf](https://slurm.schedmd.com/slurm.conf.html) (`Include`, node and partition rules, which keys need a restart)
- [Slurm: scontrol](https://slurm.schedmd.com/scontrol.html) (`reconfigure`, `update`, `delete`)
- [Slurm: Configless](https://slurm.schedmd.com/configless_slurm.html) (`enable_configless`, `--conf-server`, DNS SRV, `reconfig_on_restart`, the included-file rule)
- [Slurm: Dynamic nodes](https://slurm.schedmd.com/dynamic_nodes.html) (`slurmd -Z`, `MaxNodeCount`, `scontrol delete`)
