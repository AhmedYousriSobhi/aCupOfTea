
<div class="ctx-data" hidden data-section="topologytree-prefer-one-switch" data-text="Lab: cn[001-002] under one leaf, cn[003-004] under another · the network is invented, tests show placement not speed"></div>
<div class="ctx-data" hidden data-section="--switches-wait-for-one-switch" data-text="Lab: cn[001-002] under one leaf, cn[003-004] under another · the network is invented, tests show placement not speed"></div>
<div class="ctx-data" hidden data-section="topologyblock-never-straddle" data-text="Lab: cn[001-002] under one leaf, cn[003-004] under another · the network is invented, tests show placement not speed"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-ai-clusters/">Slurm for AI Clusters</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-ai-clusters/topology-aware-placement">📍 Find in the palace</a></nav>

# Keep the Job on One Switch: Topology-Aware Placement in Slurm

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 9 min read · Updated 19 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/distributed-training">distributed-training</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [Launching Distributed Training on Slurm: srun, torchrun, and the Rank Contract](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md)

</div>


> **Part 1 of [Slurm for AI Clusters](/fields/schedulers/slurm-ai-clusters/README.md)** A multi-node training job is only as fast as the slowest link between its nodes. By the end you'll know where Slurm puts a job when it knows nothing about your network, how to tell it, and the difference between "prefer one switch" and "never leave the block".

---

## The Tuesday slowdown

![Terminal panel. Dana's team runs the same nightly job. One night takes 4 hours, another 5 hours 30. Same code, same data, same GPUs. Nobody finds a pattern.](images/tp1-nights.svg ':class=story-sketch')

Dana's team runs the same 2-node fine-tuning job every night. Most nights it takes four hours. Some nights it takes five and a half, with the same code, the same data and the same [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") model. Nobody can find a pattern, until someone lists the node pairs: the slow nights are the ones where the two nodes sit under different leaf switches, and every gradient all-reduce crosses the spine.

![Terminal panel. The fast nights ran on cn001 and cn002 under one leaf switch. The slow nights ran on cn002 and cn003 under two different leaf switches. Slurm picked them and never knew the switches existed.](images/tp1-pairs.svg ':class=story-sketch')

Slurm picked those nodes. It had no idea the switches existed, because nobody told it.

<details class="callout note hint">
<summary>Quick hint: What is a leaf switch?</summary>

A network switch that nodes plug into directly. A spine switch connects the leaf switches to each other, so traffic between two leaves has to cross it. Two nodes under one leaf talk without crossing.

</details>

> [!NOTE]
> Lab: Slurm **23.11.4**, four [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") nodes `cn001`–`cn004` with 2 CPUs each, plus `gpu001`. The "network" is invented: we declare `cn[001-002]` under one leaf and `cn[003-004]` under another. Containers share one real network, so these tests show **placement**, not speed. Slurm **26.05.6** on `s26a`–`s26c` for `topology.yaml`.

Where does Slurm put a job by default?

---

## Where Slurm puts a job by default

![Terminal strip. With the default topology plugin and cn001 busy, a two-node job lands on cn002 and cn003, the first two free nodes in the list, one under each leaf switch.](images/tp-default.svg)

<details class="callout note hint">
<summary>Quick hint: What is a topology plugin?</summary>

A Slurm plugin that tells the scheduler how the nodes are wired together, so it can place a job on nodes that are close on the network.

</details>

With no topology plugin, the scheduler treats nodes as a flat list. We filled `cn001` with a 2-CPU job, then asked for two nodes:

```bash
# -w cn001: run on that node; -n2: two tasks; --wrap: run this string as the job
sbatch -p cpu -w cn001 -n2 --wrap 'sleep 300'     # make cn001 busy
# now ask for two nodes: where will Slurm put them?
sbatch -p cpu -N2 --wrap 'sleep 30'
# job id, name and the nodes it got
squeue -o '%i %j %N'
```

```text
TopologyPlugin=topology/default  job two -> cn[002-003] RUNNING None
```

`cn002` and `cn003`: the first two free nodes in order. On our invented network, that's one node under each leaf. Exactly the slow nights.

Tell it about the switches with `topology/tree`.

---

## topology/tree: prefer one switch

![Terminal config. topology.conf defines leaf1 with cn001 and cn002, leaf2 with cn003 and cn004, and a spine over the leaves. The same job now lands on cn003 and cn004, both under one leaf. It prefers one switch and does not insist.](images/tp-tree.svg)

**`topology/tree`** reads a switch hierarchy from `topology.conf` and tries to fit each job under the lowest common switch. In `slurm.conf`:

```text
TopologyPlugin=topology/tree
```

And `/etc/slurm/topology.conf`, on the controller and every node:

```text
SwitchName=leaf1 Nodes=cn[001-002]
SwitchName=leaf2 Nodes=cn[003-004]
SwitchName=leaf3 Nodes=gpu001
SwitchName=spine Switches=leaf[1-3]
```

After restarting `slurmctld` and the `slurmd`s, Slurm shows what it understood:

```text
$ scontrol show topology
SwitchName=leaf1 Level=0 LinkSpeed=1 Nodes=cn[001-002]
SwitchName=leaf2 Level=0 LinkSpeed=1 Nodes=cn[003-004]
SwitchName=leaf3 Level=0 LinkSpeed=1 Nodes=gpu001
SwitchName=spine Level=1 LinkSpeed=1 Nodes=cn[001-004],gpu001 Switches=leaf[1-3]
```

Same test, same busy `cn001`:

```text
TopologyPlugin=topology/tree  job two -> cn[003-004] RUNNING None
```

Both nodes under `leaf2`. That's the whole fix for the Tuesday slowdown, as long as one leaf has room.

When no single leaf has room, `tree` still starts the job, spread across leaves. The docs say a job that can't fit under one leaf "will be spread across as many leaf switches as possible". It *prefers* one switch, it doesn't insist.

> [!WARNING]
> Nodes on switches with **no common parent** never share a job (unless `TopologyParam=TopoOptional`). Forget the `spine` line and no job can ever span `leaf1` and `leaf2`. That's sometimes useful, usually a typo. And the docs note that node `Weight` overrides topology-based selection.

Prefer is soft. `--switches` makes it wait.

---

## --switches: wait for one switch

![Terminal strip. With switches equal to 1 at one minute and one node busy under each leaf, the job pends with Resources, then runs on cn002 and cn004, which straddle the leaves, after waiting. It waited, then gave up and straddled.](images/tp-switches.svg)

A user who'd rather wait than straddle can say so:

```bash
# two nodes under one switch; wait at most 1 minute for that, then take what
# is free
sbatch -p cpu -N2 --switches=1@00:01:00 --wrap 'sleep 30'
```

`--switches=count@max-time`: at most one leaf switch, and wait up to one minute for that. We made one node busy under each leaf (`cn001` and `cn003`), so the only free pair, `cn002` and `cn004`, straddled:

```text
+10s PENDING|Resources|
...
+90s PENDING|Resources|
+100s RUNNING|None|cn[002,004]
SubmitTime=2026-11-12T04:41:28 StartTime=2026-11-12T04:43:06 Switches=1@00:01:00
```

It waited, then gave up and took the straddling pair, 98 seconds after submission (69 seconds in an earlier run). The wait is checked on scheduling passes, so it runs over the limit by however long the next pass takes.

Without a time, the wait is capped by the cluster-wide `max_switch_wait` in `SchedulerParameters` (default 300 seconds, per `slurm.conf(5)`).

Or never straddle at all: `topology/block`.

---

## topology/block: never straddle

![Terminal config. Two blocks of two nodes. With one busy node per block, a two-node job waits and two free nodes sit idle for 90 seconds. Perfect placement, paid for in queue time.](images/tp-block.svg)

<details class="callout note hint">
<summary>Quick hint: What is NVLink?</summary>

A fast direct link between GPUs, inside one machine or across a rack. A group of nodes joined this way works as one block.

</details>

**`topology/block`** is the stricter model, built for systems like NVLink racks where a job either fits inside a block of nodes or performs badly. `topology.conf`:

```text
BlockName=nvl1 Nodes=cn[001-002]
BlockName=nvl2 Nodes=cn[003-004]
```

```text
$ scontrol show topology
BlockName=nvl1 BlockIndex=0 Nodes=cn[001-002]
BlockName=nvl2 BlockIndex=1 Nodes=cn[003-004]
```

With `cn001` busy, the 2-node job went to `cn[003-004]`, like `tree`. The difference shows when no block has room. One busy node per block, then a 2-node and a 3-node job:

```text
after 90s:
JOBI   NAME ST     REASON NODELIST
 142    two PD  Resources
 143  three PD   Priority
 140  busy1  R       None cn001
 141  busy3  R       None cn003
after freeing cn003:
JOBI   NAME ST     REASON NODELIST
 143  three PD  Resources
 142    two  R       None cn[003-004]
 140  busy1  R       None cn001
```

Two free nodes sat idle for 90 seconds, and the job waited rather than straddle. When `cn003` freed up, it started inside `nvl2`. That's the trade: perfect placement, paid for in idle nodes and queue time.

Two things bit us while setting it up:

| What we did | What happened |
| --- | --- |
| Added `BlockName=nvl3 Nodes=gpu001`: a block of 1 next to blocks of 2 | `slurmctld` exited: `fatal: Block configuration (nvl3) children count no equal bblock_node_cnt`. Every block at a level must be the same size |
| Left `gpu001` out of every block | `warning: blocks lack access to 1 nodes: gpu001` in the controller log. Jobs in the `gpu` partition still ran on `gpu001` |

The first one takes the controller down, so test a new `topology.conf` on a lab controller before production.

The docs list more limits of `block`: `-w/--nodelist` can conflict with block placement and leave the job unallocated, and node-count ranges (`-N 2-8`) make the scheduler evaluate every value.

`--segment=<size>`, which builds a block job's allocation out of segments of that many nodes, isn't in 23.11 (`sbatch: unrecognized option '--segment=2'`). The 26.11 docs describe it for `block` and add a per-partition default, `DefSegmentSize`.

You can even run two topologies in one cluster.

---

## Two topologies in one cluster (25.05+)

![Terminal strip. topology.yaml defines a tree called fabric, the cluster default, and a block topology called nvl with rack1. Partition all uses the default and partition nvl uses Topology equals nvl. The same nodes get two placement policies, chosen by partition.](images/tp-two.svg)

One cluster often has both: a switch tree for most nodes, and NVLink blocks for a few racks. Before 25.05 you had to pick one plugin. Since 25.05, **`topology.yaml`** defines several topologies and each partition chooses one with `Topology=`. On the 26.05 lab:

```yaml
# /opt/slurm26/etc/topology.yaml
- topology: fabric            # a switch tree, named fabric
  cluster_default: true      # used for the whole cluster unless a job picks another
  tree:
    switches:
      - switch: leaf1        # a leaf switch and the nodes under it
        nodes: s26a,s26b
      - switch: leaf2
        nodes: s26c
      - switch: spine        # the spine joins the two leaves
        children: leaf1,leaf2
- topology: nvl               # a second topology, in blocks
  block:
    block_sizes: [2]         # block size, counted in nodes
    blocks:
      - block: rack1         # one block of two nodes
        nodes: s26a,s26b
```

```text
PartitionName=all Nodes=s26a,s26b,s26c Default=YES State=UP
PartitionName=nvl Nodes=s26a,s26b Topology=nvl State=UP
```

`scontrol show topology` lists the default tree; `scontrol show topology nvl` names the other:

```text
BlockName=rack1 BlockIndex=0 Nodes=s26a,s26b BlockSize=2
```

A `-p nvl -N2` job ran on `s26a,s26b`. Same nodes, two placement policies, chosen by partition. Our 26.05 `slurm.conf` had no `TopologyPlugin` line at all. The file sits next to `slurm.conf`, and the docs say that when `topology.yaml` exists, `topology.conf` is ignored.

### Try it: Where does the job land?

> **What it shows:** pick the topology plugin and which nodes are busy, and see whether a two-node job lands under one <span class="echo" tabindex="0" data-echo="a switch that nodes plug into directly; two nodes under one leaf talk without crossing the spine">leaf switch</span>, straddles two, or waits.
> **Start with:** Experiment 1 (the Tuesday slowdown).

[Where does the job land? lab](/fields/schedulers/labs/topology-placement.html#embed ':ignore')

<details>
<summary>No lab here? The results, written out</summary>

**Default plugin, `cn001` busy:** the job lands on `cn[002-003]`, one node under each leaf.

**`topology/tree`, `cn001` busy:** `cn[003-004]`, both under leaf 2.

**`topology/tree`, one busy node under each leaf, `--switches=1@00:01:00`:** it waits, then takes `cn[002,004]` (98 seconds after submission in the run).

**`topology/block`, one busy node per block:** the job stays pending while two free nodes sit idle.

</details>

So which one should you use?

---

## Which one to use

![Terminal list. A fat tree with a light load: tree. An oversubscribed spine: tree plus switches. NVLink or costly crossing: block. Both, from 25.05: topology.yaml. Generate switch lists from the fabric.](images/tp-which.svg)

- Fat tree, small oversubscription: use `tree`. Users get: best effort, no extra waiting.
- Tree with heavy oversubscription at the spine: use `tree`, and teach `--switches=1@<time>` for big jobs. Users get: a choice: wait, or run slower.
- NVLink domains, or racks where crossing hurts a lot: use `block`. Users get: fast placement or no placement.
- Both (25.05+): use `topology.yaml`, one topology per partition. Users get: the right policy per partition.

Generate the switch list from the fabric rather than by hand. The Slurm docs point at community tools such as `slurmibtopology` for InfiniBand.

Back to Tuesday.

---

## Back to Tuesday

With `topology/tree` and a `topology.conf` that matches the real switches, the nightly job lands under one leaf whenever one leaf has room, which on that cluster is almost every night. For the few nights it doesn't, the team added `--switches=1@01:00:00` to the job: wait up to an hour for one switch, then run anyway. A one-hour wait beats a ninety-minute slowdown.

The slow nights didn't come from the GPUs. Slurm didn't know where the cables went.

**Takeaway:** without a topology plugin Slurm picks nodes in list order; `topology/tree` prefers one switch, `--switches` makes a job wait for one, `topology/block` refuses to straddle at all, and since 25.05 each partition can pick its own.

**Next:** [Part 2, Launching Distributed Training](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md), gets every rank started on the nodes this page picked.

<details class="callout tip hint ari">
<summary>Ari's rule: tell Slurm where the cables go</summary>

Slurm only avoids slow nights it knows about. Describe the real switches in `topology.conf`, then check `scontrol show topology` shows what you meant.

</details>

---

## Version notes

**Rerun on 26.05.5.** On a throwaway cluster of four 8-CPU nodes with a generated switch tree (two leaves: `cn001` and `cn003` under one, `cn002` and `cn004` under the other, so the pairs differ from the page's), the placements matched the page, with every job a whole-node, two-node job:

- With no topology plugin, `cn001` busy: the job went to `cn[002-003]`, the next free nodes in list order. The plugin is named `topology/flat` in 26.05, where the page's 23.11 run printed `topology/default`.
- `topology/tree`, `cn001` busy: `cn[002,004]`, both under one leaf. With one busy node under each leaf the job straddled (`cn[003-004]`) at once, and with `--switches=1@00:01:00` it waited 83 seconds (the page: 98) and then took the same two nodes.
- `topology/block`, `cn001` busy: `cn[002,004]`. With one busy node in each block, the 2-node job stayed `PENDING` for the 131 seconds watched while two nodes sat idle, with the reason `No suitable topology unit found`; `scontrol show topology` printed `BlockName=leaf1 BlockIndex=0 Nodes=cn[001,003],gpu001 BlockSize=2`.
- `--segment=2` is accepted by `sbatch` on 26.05.5 (the page's 23.11 run refused it), and a 2-node block job with it landed in one block.

Not run: `topology.yaml` with two topologies, the fatal block-size mismatch, and the effect of `-w` on block placement.

---

---

## References

- [Slurm: Topology Guide](https://slurm.schedmd.com/topology.html): `tree`, `block`, `BlockSizes`, block limitations, `topology.yaml`, `--segment`, configuration generators.
- [topology.conf(5)](https://slurm.schedmd.com/topology.conf.html) and [topology.yaml(5)](https://slurm.schedmd.com/topology.yaml.html): file formats.
- [sbatch(1): --switches](https://slurm.schedmd.com/sbatch.html#OPT_switches): `count@max-time`.
- [slurm.conf(5): SchedulerParameters](https://slurm.schedmd.com/slurm.conf.html#OPT_SchedulerParameters): `max_switch_wait`; `TopologyParam=TopoOptional`.
- [Slurm 26.11 release notes](https://github.com/SchedMD/slurm/blob/master/RELEASE_NOTES.md): `DefSegmentSize`.

<!-- related-block -->
<div class="see-also">

**See also**

- [Backfill Tuning: The Planner That Can Only See One Day Ahead](/fields/schedulers/slurm-backfill-tuning.md) — Slurm backfill relies on accurate time limits. A 1-day bf_window hides 7-day jobs, causing squeue drift. Use sdiag to tune bf_window, bf_resolution, bf_max_job_test, and bf_max_time.
- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [Launching Distributed Training on Slurm: srun, torchrun, and the Rank Contract](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md) — Why a 2-node training job can run on one node, the environment PyTorch needs from Slurm, launching with srun or torchrun, and the double-launch trap - tested with PyTorch 2.15 on Slurm 23.11.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.

</div>
