
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-inside-a-job/">Inside a Slurm Job</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-inside-a-job/slurm-gpu-affinity-socket-lie">📍 Find in the palace</a></nav>

# Your GPU Has Core Affinity. Slurm Has Socket Affinity. They Are Not Speaking.

<!-- related-block -->
<div class="reading-time">Advanced · Concept · 11 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> **Part of the [schedulers](/fields/schedulers/slurm-intro.md) directory**, and the missing neighbor of the [mixed-GPU series](/fields/schedulers/slurm-mixed-gpus/README.md): that series is about *which* GPUs a job gets, this page is about *where* they sit. Everything below comes from SchedMD's [GRES](/references/glossary?id=gres "Generic RESource: Slurm's way of describing things other than CPUs and memory, such as GPUs, that a job can ask for.") documentation for Slurm 26.05 and the `gres.conf` man page. None of it was run on a live cluster for this page.

* * *

## The comforting misconception

![Terminal strip. What the admin drew: GPU 0 with cores 0 to 15 and GPU 1 with cores 16 to 31. What Slurm sees: sockets, and it thinks in sockets. The Cores field lives inside that view.](images/ga-promise.svg)

Dana, the admin, writes this in `gres.conf`:

```
# GPU 0 sits next to cores 0-15
Name=gpu File=/dev/nvidia0 Cores=0-15
# GPU 1 sits next to cores 16-31
Name=gpu File=/dev/nvidia1 Cores=16-31
```

![Terminal panel. Two lines of gres.conf: nvidia0 with cores 0 to 15 and nvidia1 with cores 16 to 31. They read like a promise that GPU 0 always gets cores 0 to 15.](images/ga1-promise.svg ':class=story-sketch')

It reads like a promise: GPU 0 gets cores 0 to 15, GPU 1 gets cores 16 to 31, and Slurm will keep jobs on matching pairs. It is a lovely picture of NUMA-aware scheduling.

<details class="callout note hint">
<summary>Quick hint: What is GRES?</summary>

Generic RESource: Slurm's name for anything it hands out besides CPUs and memory, such as GPUs. `gres.conf` describes them.

</details>

![Terminal panel. The GRES guide calls the idea a common misconception: the Cores field is not respected at core level during scheduling, and never has been.](images/ga1-docs.svg ':class=story-sketch')

SchedMD's GRES documentation has a polite name for what happens next. It calls it a **common misconception**.

So what do the docs actually say?

* * *

## What the docs actually say

![Terminal list of gres-flags. With none, the listed cores are preferred. enforce-binding allows only the listed cores. disable-binding allows any core and starts faster. A Cores value that does not match socket boundaries gives an error.](images/ga-socket.svg)

The GRES guide puts it plainly: <details class="callout note hint">
<summary>Quick hint: What is a socket?</summary>

One physical [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") chip on the board, with its own group of cores. A node with two <span class="echo" tabindex="0" data-echo="Slurm tracks GRES affinity per socket, so the Cores field in gres.conf gives no core-level affinity when scheduling">sockets</span> has two such groups. Slurm places GPUs by socket, not by single core.

</details>

Slurm handles GRES affinity on a **socket** basis internally. The `Cores` field in `gres.conf` creates the impression that core-level affinity is respected during scheduling, "which it does not and never has". The `gres.conf` man page says the same thing from the other side: Slurm can track resources at the CPU or thread level, but the scheduling algorithms that co-allocate GRES with CPUs operate at <span class="echo" tabindex="0" data-echo="Slurm tracks GRES affinity per socket, so the Cores field in gres.conf gives no core-level affinity when scheduling">socket</span> level.

The practical trouble shows up with **job steps**. Jobs are placed by <span class="echo" tabindex="0" data-echo="Slurm tracks GRES affinity per socket, so the Cores field in gres.conf gives no core-level affinity when scheduling">socket</span>, steps look at cores, and the two views can disagree. To stop admins from writing affinity that Slurm cannot honor, Slurm now checks that any `Cores` value lines up with socket boundaries, and it complains if it does not:

```
error: _check_core_range_matches_sock: gres/gpu GRES autodetected core affinity 0-7
on node node0 doesn't match socket boundaries. (Socket 0 is cores 0-1)
```

That message turns up on modern CPUs with many cache domains. The GPU driver reports an affinity based on the real hardware topology, Slurm believes the node has two big <span class="echo" tabindex="0" data-echo="Slurm tracks GRES affinity per socket, so the Cores field in gres.conf gives no core-level affinity when scheduling">sockets</span>, and the two descriptions do not nest.

What `--gres-flags` changes, per the man page:

| Flag on the job | Effect |
|---|---|
| *(none)* | The cores listed for a GPU are **preferred**, not required |
| `--gres-flags=enforce-binding` | Only the listed cores may be allocated with that GPU. Better performance, possibly longer queue time |
| `--gres-flags=disable-binding` | Any core may be used. Faster scheduling, possibly worse application performance. Needed if a job wants more CPUs than are bound to a GPU |

So the setting is real, but it operates inside Slurm's socket-shaped view of the node, not on the physical layout you drew on the whiteboard.

So how do you make Slurm's sockets match the hardware?

* * *

## Making Slurm's sockets match the hardware

![Terminal strip. Three commands: slurmd with C to see the hardware as Slurm sees it, again with the l3cache_as_socket parameter, and nvidia-smi topo -m for the driver view. Pick the grouping that lines up with the GPUs, then make it permanent per node.](images/ga-fix.svg)

So what did Dana do about it? The documented fix is to change what Slurm believes a "socket" is, so that it matches the GPU affinity boundaries. Two topology parameters do this: `l3cache_as_socket` and `numa_node_as_socket`. Test first, change second:

```bash
# what does the hardware look like to Slurm right now?
slurmd -C

# what would it look like with a different socket definition?
slurmd -C --parameters=l3cache_as_socket

# which grouping matches the GPUs? compare with the driver's view
nvidia-smi topo -m
```

If one of the options lines the socket count and cores per socket up with the GPU affinity you see in `nvidia-smi topo -m`, make it permanent. Per node is the recommended form when only some nodes need it:

```
# slurm.conf, per node (each L3 cache group is declared as one socket)
NodeName=node0 CPUs=32 Boards=1 SocketsPerBoard=8 CoresPerSocket=2 ThreadsPerCore=2 Parameters=l3cache_as_socket Gres=gpu:a100:2

# or globally
SlurmdParameters=l3cache_as_socket
```

Then let `AutoDetect=nvml` in `gres.conf` pick up the affinity. The socket count may now differ from the number of physical sockets on the board. That is expected and not a bug.

The manual alternative is to turn AutoDetect off for that node and write `Cores=` yourself, still aligned to socket boundaries or it gets rejected:

```
# autodetect off on node0, GPU 0's cores written by hand
NodeName=node0 Autodetect=off Name=gpu Type=a100 File=/dev/nvidia0 Cores=0-15
# same for GPU 1
NodeName=node0 Autodetect=off Name=gpu Type=a100 File=/dev/nvidia1 Cores=16-31
```

> [!WARNING]
> `Cores` in `gres.conf` uses Slurm's **logical** core index, not the physical one. A mismatch between the two is a quiet way to build a topology that validates and is still wrong.

Even then, one GPU has four names.

* * *

## One GPU, four names

![Terminal list of the four names of one GPU: nvidia-smi numbers by PCI bus ID, CUDA may differ unless the order is set, device files go by Linux minor number, and inside a job the GPUs are renumbered from 0. The job sees 0 while the Epilog sees 1.](images/ga-names.svg)

The GRES guide spends a surprising number of lines on numbering, and for good reason. The same physical GPU can be known by four different numbers.

| Where | How it is numbered |
|---|---|
| `nvidia-smi` (NVML) | By PCI bus ID, lowest to highest |
| CUDA | Not necessarily the same, unless `CUDA_DEVICE_ORDER=PCI_BUS_ID` is set |
| `/dev/nvidiaN` | By Linux minor number. The mapping to NVML numbers is, in the docs' words, nondeterministic and system dependent, and can change between boots after hardware or OS changes |
| Inside a job with device cgroups | Renumbered from 0, whatever the physical device was |

That last row has a consequence that trips up site scripts. If a job is allocated `/dev/nvidia1` and devices are constrained by cgroup (see the [cgroups page](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md)), the job sees `CUDA_VISIBLE_DEVICES=0`. The Prolog and Epilog, which run **outside** any cgroup, see `CUDA_VISIBLE_DEVICES=1`. An epilog that cleans up "the GPU the job used" by reading its own environment has to translate between the two.

Two housekeeping rules from the docs: list `File=` entries in increasing numeric order, and do an after-boot check that each device file still belongs to the GPU you think it does. The docs describe the assignment as "fairly stable", which is a phrase worth remembering at 3 a.m.

How does Slurm find the hardware at all? `AutoDetect`.

* * *

## AutoDetect: nvml, nvidia, and what each can see

![Terminal comparison. AutoDetect nvml needs the NVML library and sees MIG and NVLink. AutoDetect nvidia needs no library but does not see MIG or NVLink. A node that finds fewer GPUs than configured is drained.](images/ga-auto.svg)

| Setting | Needs the NVML library | Detects MIG and NVLink |
| --- | --- | --- |
| `AutoDetect=nvml` | yes | yes |
| `AutoDetect=nvidia` (added in 24.11) | no | **No** |

<details class="callout note hint">
<summary>Quick hint: What are MIG and MPS?</summary>

**[MIG](/references/glossary?id=mig "Multi-Instance GPU: An NVIDIA feature that splits one GPU into several isolated slices.")** cuts one GPU into hardware-separated slices that behave like small GPUs. **MPS** lets several processes share one GPU's compute. The sharing section below compares them.

</details>

Other values exist for AMD (`rsmi`), Intel (`oneapi`) and `nrt`. With AutoDetect on, you still need the `Gres=` line in `slurm.conf` so `slurmctld` knows how many to expect. And counts are enforced: a node that finds **fewer** resources than configured is drained, and a node whose detected GPUs are not all covered by the config is drained too.

`Type` matching has a charming quirk. It must equal, or be a substring of, the name the hardware reports with spaces turned into underscores. So `geforce_rtx_2060` can be written as `geforce`, `rtx`, `2060` or the whole thing. Two commands show you what Slurm sees:

```bash
slurmd -C    # detected hardware and Gres line
slurmd -G    # the gres setup as configured, including autodetected devices being ignored
```

If `gres.conf` specifies `Type` and `File` that match a real GPU, any `Cores` or `Links` you added become a **sanity check** against the detected values. A GPU that disagrees with its configuration is omitted from the node with an error. That is useful, because it turns a silent hardware change into a loud one.

And one library will not let go.

* * *

## The library that will not let go

![Terminal strip. slurmstepd opens the GPU management library to account for GPU use. While it is open nobody else can change the GPU, such as clocks or persistence mode, so a Prolog that tunes GPUs can fail.](images/ga-lib.svg)

<details class="callout note hint">
<summary>Quick hint: What is NVML?</summary>

NVIDIA's management library. Tools such as `nvidia-smi` are built on it, and so is Slurm's `AutoDetect=nvml`.

</details>

Here is an interaction that few people see until it bites. With `AutoDetect=nvml` or `rsmi`, `slurmstepd` loads the management library and **holds it open** to account for GPU use in any step that asked for a GPU. `slurmd` does the same if `AcctGatherEnergyType=acct_gather_energy/gpu` is set. The docs state the consequence directly: while a process holds the library open, no other process can configure the GPU.

That matters if your Prolog tries to change GPU settings (persistence mode, clocks and similar). The documented escape hatches:

Do not set `AcctGatherEnergyType=acct_gather_energy/gpu` if a Prolog needs to configure GPUs.

If jobs share GPUs on the node, you may also need `JobAcctGatherParams=DisableGPUAcct`.

The library is also held when a job requests `--gpu-freq`.

On the plus side, with `AccountingStorageTRES=gres/gpu` and `AutoDetect=nvml`, Slurm gathers `gres/gpumem` and `gres/gpuutil` per step, and `sacct` shows them in the `TRESUsageIn*` fields. For once the accounting has a view of GPU *utilization*, not just allocation. <span class="echo" tabindex="0" data-echo="cuts one GPU into hardware-separated slices that behave like small GPUs">MIG</span> devices are the exception, because NVML does not provide utilization metrics for them.

What about sharing one GPU between jobs?

* * *

## Sharing a GPU: MIG, MPS, shards

![Terminal list of three ways to share a GPU. MIG gives hardware slices that are isolated. MPS gives each job a percentage and users are time-sliced. Shards give a share but no fence. The same GPU is allocated as gpu or as mps or shard, never both.](images/ga-share.svg)

Three ways to put more than one job on a GPU. The real question is how much fence you want between the jobs.

**MIG** gives the most. The hardware splits the GPU into isolated instances (up to seven on an A100), and Slurm treats each one as a GPU, with cgroup isolation and task binding. The catch, per the docs: the partitions must already exist, because Slurm does not do dynamic <span class="echo" tabindex="0" data-echo="cuts one GPU into hardware-separated slices that behave like small GPUs">MIG</span> partitioning, and MIG gets no `gpumem`/`gpuutil` accounting.

**<span class="echo" tabindex="0" data-echo="lets several processes share one GPU&#x27;s compute">MPS</span>** shares one GPU between several jobs, each given a percentage. A request must fit on one GPU, and a job cannot ask for both `gpu` and `mps`. Only one user can have an active MPS server on a system, so different users are **time-sliced**, not truly concurrent.

**Shards** are the loosest: a generic way to let several jobs share a GPU. They do **not** fence the processes on it, and they work best with homogeneous workloads.

A few notes save debugging time.

A <span class="echo" tabindex="0" data-echo="cuts one GPU into hardware-separated slices that behave like small GPUs">MIG</span> `Type` must be a substring of the "MIG Profile" string in the `slurmd` log at `debug2` level, for example `nvidia_a100_3g.20gb`.

<span class="echo" tabindex="0" data-echo="lets several processes share one GPU&#x27;s compute">MPS</span> needs a Prolog to start and stop the MPS servers. A sample ships in `etc/prolog.example` in the Slurm distribution.

`Count` for <span class="echo" tabindex="0" data-echo="lets several processes share one GPU&#x27;s compute">MPS</span> is translated to a percentage, so it is normally a multiple of 100.

The same GPU can be allocated as `gpu` or as `mps`/`shard`, never both at once.

<span class="echo" tabindex="0" data-echo="the loosest sharing: let several jobs share a GPU without fencing the processes on it">Shards</span> and <span class="echo" tabindex="0" data-echo="lets several processes share one GPU&#x27;s compute">MPS</span> both require the `select/cons_tres` plugin.

One trap bites everyone once: steps want all your GPUs by default.

* * *

## Steps want all your GPUs by default

![Terminal script. A job asks for four GPUs and starts parallel srun steps, each with its own gres count and exclusive. A step with no gres claims all the GPUs of the job.](images/ga-steps.svg)

A job allocation is one thing and a job step is another. By default a step is given **all** the GRES the job requested, except those implicitly requested by an exclusive job. SchedMD's explanation is that granting less by default would force steps that need no GPU to say so explicitly.

The consequence shows up when you launch parallel steps inside one allocation. The docs' own example is a batch script that starts several `srun` steps in the background, each asking for its own count:

```bash
# the job: four GPUs, four tasks, one node
#SBATCH --gres=gpu:4 -n4 -N1-1
# step 1: two of the four GPUs, in the background
srun --gres=gpu:2 -n2 --exclusive show_device.sh &
# steps 2 and 3: one GPU each, also in the background
srun --gres=gpu:1 -n1 --exclusive show_device.sh &
srun --gres=gpu:1 -n1 --exclusive show_device.sh &
# wait for all three steps to finish
wait
```

Leave the `--gres` off and each step claims everything. Also note the typing rule: a job requested as `gpu:2` cannot start a step requesting `gpu:tesla:2`, and the reverse holds too. Typed and untyped requests must be consistent within a job.

When it all goes wrong, there is a debugging routine.

* * *

## A debugging routine for a bad GPU node

![Terminal list of five checks for a bad GPU node: what Slurm thinks the node is, the hardware affinity and links, a different socket definition, why the node is drained, and which GPU numbers a job actually sees.](images/ga-debug.svg)

```bash
# 1. What does Slurm think the node is?
slurmd -C
slurmd -G

# 2. What does the hardware say about affinity and links?
nvidia-smi topo -m

# 3. Would a different socket definition line them up?
slurmd -C --parameters=l3cache_as_socket     # or numa_node_as_socket

# 4. Why is the node drained?
sinfo -R
scontrol show node <node> | grep -i reason

# 5. Inside a job: which GPU numbers does it actually see?
srun --gres=gpu:1 bash -c 'echo $CUDA_VISIBLE_DEVICES; nvidia-smi -L'
```

Remember step 5 gives numbers from inside the job's own view, which may not match what an epilog or monitoring agent sees.

| Symptom | First suspect |
|---|---|
| `doesn't match socket boundaries` error at start | Autodetected GPU affinity does not nest in Slurm's socket layout |
| Node drained with fewer GRES than configured | A GPU fell off the bus, or `Gres=` in `slurm.conf` says more than the node has |
| Prolog cannot change GPU settings | A process (often `slurmstepd` or `slurmd`) holds the management library open |
| Two parallel `srun` steps fight over the same GPUs | Steps default to all the job's GRES |
| Scripts disagree about which GPU is "1" | Four numbering schemes; check `CUDA_DEVICE_ORDER` and cgroup renumbering |

<details class="callout tip hint ari">
<summary>Ari's rule: check the socket first, then write the cores</summary>

A `Cores=` line only means something once Slurm's idea of a socket matches the hardware. Fix that with `slurmd -C`, then let `AutoDetect` or your `Cores=` follow.

</details>

* * *

## References

- [Slurm: Generic Resource (GRES) Scheduling](https://slurm.schedmd.com/gres.html)
- [Slurm: gres.conf man page](https://slurm.schedmd.com/gres.conf.html)
- [Slurm: Prolog and Epilog Guide](https://slurm.schedmd.com/prolog_epilog.html)
- [NVIDIA: MIG User Guide](https://docs.nvidia.com/datacenter/tesla/mig-user-guide/index.html)
- [NVIDIA: MPS documentation](https://docs.nvidia.com/deploy/mps/index.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
- [Slurm cgroups in Practice: What Gets Constrained, and Where the Numbers Lie](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md) — Which cgroup.conf switches actually fence a Slurm job, why every one of them defaults to off, how v1 and v2 differ, and why sacct's memory numbers are samples and not measurements.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Glossary](/references/glossary.md) — Short definitions of the acronyms used across the pages (GPU, MPI, NUMA, RDMA, QoS and more), each with a pointer to the page that explains it properly.
- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.

</div>
