
<div class="ctx-data" hidden data-section="way-1-srun-starts-every-rank" data-text="Lab: Slurm 23.11.4 · four CPU nodes cn001 to cn004, 2 CPUs each · Gloo backend, no GPUs"></div>
<div class="ctx-data" hidden data-section="way-2-srun-starts-torchrun-torchrun-starts-the-ranks" data-text="Lab: Slurm 23.11.4 · four CPU nodes cn001 to cn004, 2 CPUs each · Gloo backend, no GPUs"></div>
<div class="ctx-data" hidden data-section="three-ways-it-breaks" data-text="Lab: Slurm 23.11.4 · four CPU nodes cn001 to cn004, 2 CPUs each · Gloo backend, no GPUs"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-ai-clusters/">Slurm for AI Clusters</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-ai-clusters/launching-distributed-training">📍 Find in the palace</a></nav>

# Launching Distributed Training on Slurm: srun, torchrun, and the Rank Contract

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 7 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/distributed-training">distributed-training</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/pytorch">pytorch</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Keep the Job on One Switch: Topology-Aware Placement in Slurm](/fields/schedulers/slurm-ai-clusters/topology-aware-placement.md)  ·  **Read next:** [Containers on Slurm with Pyxis and Enroot](/fields/schedulers/slurm-ai-clusters/containers-with-pyxis.md)

</div>


> **Part 2 of [Slurm for AI Clusters](/fields/schedulers/slurm-ai-clusters/README.md)** [Part 1](/fields/schedulers/slurm-ai-clusters/topology-aware-placement.md) got the job good nodes. This page gets a process started on each of them with the right <span class="echo" tabindex="0" data-echo="each training process&#x27;s number, from 0 up">rank</span>. By the end you'll have two working launch scripts, and you'll recognise the three ways they usually break.

---

## Sixteen GPUs, eight busy

![Terminal panel. Dana asks for two nodes with 8 GPUs each. The first node's GPUs are busy and the second node's GPUs sit at 0 percent for the whole run. Two nodes paid for, one used.](images/ld1-monitor.svg ':class=story-sketch')

Dana, a researcher, moves a training script from one 8-GPU node to two. The job asks for `-N 2 --gpus-per-node=8`, Slurm allocates both nodes, the job runs, and it's exactly as fast as before. Monitoring shows the second node's GPUs at 0% for the whole run. Nobody gets an error. The job finishes, and they paid for two nodes and used one.

![Terminal panel. The batch script asks for two nodes with 8 GPUs each and then runs python train.py. There is no error, just no second node. The job finishes fine.](images/ld1-script.svg ':class=story-sketch')

The batch script was:

```bash
# two nodes, eight GPUs on each
#SBATCH -N 2 --gpus-per-node=8
python train.py
```

> [!NOTE]
> Lab: Slurm **23.11.4**, [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") nodes `cn001`–`cn004` (2 CPUs each), PyTorch **2.15.0** from PyPI in a venv at `/opt/torchenv` on every node, the **Gloo** backend on CPUs. No GPUs: the launch mechanics are what's tested here, and they don't depend on the device. Every output below is from the lab.

Why? Because the batch script runs on one node only.

---

## The batch script runs on one node

![Terminal strip. A two-node job runs hostname once, on cn001, and srun hostname once per task, on cn001 and cn002. The batch script runs only on the first node.](images/ld-first.svg)

A Slurm allocation is a set of nodes. The batch script itself is a single shell process, and it runs on the **first** node of the allocation. To run anything on the other nodes, you start a **job step** with `srun`. Two nodes, one test:

```bash
# 2 nodes (-N2); the batch shell prints its host, srun then runs hostname once
# per task
sbatch -p cpu -N2 --wrap 'hostname; srun hostname'
```

```text
cn001
cn001
cn002
```

`hostname` alone ran once, on `cn001`. `srun hostname` ran once per task, on both nodes. The researcher's `python train.py` is the first line: one process, one node, sixteen GPUs allocated.

So every multi-node training job needs `srun` somewhere. The only question is what `srun` starts.

So what does PyTorch need from Slurm?

---

## What PyTorch needs from Slurm

![Terminal list of the rank contract. RANK comes from SLURM_PROCID, WORLD_SIZE from SLURM_NTASKS, LOCAL_RANK from SLURM_LOCALID and picks the GPU. MASTER_ADDR you choose, usually the first node. Slurm sets three of the four.](images/ld-env.svg)

<details class="callout note hint">
<summary>Quick hint: What are rank and world size?</summary>

Each training process gets a number called its **rank**, from 0 up. The **world size** is how many processes there are in all. Local <span class="echo" tabindex="0" data-echo="each training process&#x27;s number, from 0 up">rank</span> is the number on one node, and it picks the [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.").

</details>

`torch.distributed.init_process_group()` with the default `env://` method reads four environment variables. Slurm sets its own versions of them for each task:

| PyTorch reads | What it is | Slurm sets |
| --- | --- | --- |
| `RANK` | this process's global number, 0..N-1. | `SLURM_PROCID`. |
| `WORLD_SIZE` | total number of processes. | `SLURM_NTASKS`. |
| `LOCAL_RANK` | number on this node, picks the GPU. | `SLURM_LOCALID`. |
| `MASTER_ADDR`, `MASTER_PORT` | where rank 0 listens. | Nothing. You choose: usually the first node, `scontrol show hostnames "$SLURM_JOB_NODELIST" | head -n 1`. |

The test program: every <span class="echo" tabindex="0" data-echo="each training process&#x27;s number, from 0 up">rank</span> adds its rank + 1, so with 4 ranks every rank must print `sum=10`.

```python
# allreduce.py - every rank adds its number; all ranks should print the same sum.
import os, socket, torch, torch.distributed as dist
dist.init_process_group("gloo")   # reads RANK, WORLD_SIZE, MASTER_ADDR, MASTER_PORT
# who am I (rank), and how many processes are there (world)?
rank, world = dist.get_rank(), dist.get_world_size()
# each process holds one number: its rank plus one (1, 2, 3, ...)
t = torch.tensor([float(rank + 1)])
# add the numbers of all processes; every process receives the same sum
dist.all_reduce(t)
# report rank, host, local rank on this node, and the sum
print(f"rank {rank}/{world} on {socket.gethostname()} local_rank={os.environ.get('LOCAL_RANK')} sum={t.item():.0f}", flush=True)
# leave the group cleanly
dist.destroy_process_group()
```

There are two ways to give it that. Way 1: `srun` starts every <span class="echo" tabindex="0" data-echo="each training process&#x27;s number, from 0 up">rank</span>.

---

## Way 1: srun starts every rank

![Terminal strip. Way 1: one Slurm task per rank. srun runs a wrapper that sets RANK from SLURM_PROCID. All four ranks print sum 10. scancel and sacct see every rank.](images/ld-way1.svg)

One Slurm task per process. Slurm starts them all; a one-line wrapper renames Slurm's variables to PyTorch's:

```bash
#!/bin/bash
# job name; 2 nodes, 2 tasks each, 5-minute limit
#SBATCH -J ddp-srun -p cpu -N 2 --ntasks-per-node=2 -t 00:05:00
export MASTER_ADDR=$(scontrol show hostnames "$SLURM_JOB_NODELIST" | head -n 1)
# the port the ranks meet on
export MASTER_PORT=29500
# every task: map Slurm's numbering onto the names PyTorch reads (rank, total,
# rank on this node)
srun bash -c 'RANK=$SLURM_PROCID WORLD_SIZE=$SLURM_NTASKS LOCAL_RANK=$SLURM_LOCALID \
  exec /opt/torchenv/bin/python -W ignore /usr/local/share/allreduce.py'
```

```text
rank 0/4 on cn001 local_rank=0 sum=10
rank 1/4 on cn001 local_rank=1 sum=10
rank 2/4 on cn002 local_rank=0 sum=10
rank 3/4 on cn002 local_rank=1 sum=10
```

The single quotes matter: the variables must expand inside each task, not once in the batch script. On GPUs, `--ntasks-per-node` equals the GPUs per node, and each rank uses GPU `LOCAL_RANK`.

The output also had a few lines like this, which are harmless in a container without IPv6:

```text
[c10d] The client socket cannot be initialized to connect to [cn001]:29500 (errno: 97 - Address family not supported by protocol).
```

**Good for:** Slurm accounts for every rank as a task, `scancel` and time limits hit every process directly, and `sacct` shows one step with N tasks.

Way 2 puts `torchrun` in the middle.

---

## Way 2: srun starts torchrun, torchrun starts the ranks

![Terminal strip. Way 2: one Slurm task per node. srun runs torchrun with two nodes and two processes per node, and all four ranks print sum 10. Use ntasks-per-node equal to 1, not 2. torchrun starts the ranks and sets RANK.](images/ld-way2.svg)

<details class="callout note hint">
<summary>Quick hint: What is torchrun?</summary>

PyTorch's launcher. It starts the worker processes on a node and sets `RANK`, `LOCAL_RANK` and `WORLD_SIZE` for each of them.

</details>

One Slurm task **per node**. Each runs `torchrun`, which starts the per-node processes itself and sets `RANK`, `LOCAL_RANK` and `WORLD_SIZE` for them:

```bash
#!/bin/bash
# job name; 2 nodes, 1 task each, 2 CPUs per task, 5-minute limit
#SBATCH -J ddp-torchrun -p cpu -N 2 --ntasks-per-node=1 --cpus-per-task=2 -t 00:05:00
head=$(scontrol show hostnames "$SLURM_JOB_NODELIST" | head -n 1)
# one torchrun per node
srun /opt/torchenv/bin/torchrun \
  --nnodes="$SLURM_NNODES" --nproc-per-node=2 \
  --rdzv-backend=c10d --rdzv-endpoint="$head:29500" --rdzv-id="$SLURM_JOB_ID" \
  /usr/local/share/allreduce.py
```

```text
rank 0/4 on cn001 local_rank=0 sum=10
rank 1/4 on cn001 local_rank=1 sum=10
rank 3/4 on cn002 local_rank=1 sum=10
rank 2/4 on cn002 local_rank=0 sum=10
```

Same answer, 6 seconds of wall time. `torchrun` also printed a warning that it set `OMP_NUM_THREADS=1` for each process; set it yourself if your data loading needs more threads. Note `--cpus-per-task=2`: the one Slurm task must own all the CPUs (and on GPU nodes, all the GPUs) its child processes will use.

**Good for:** scripts already written for `torchrun`, and `torchrun`'s elastic features (restarting workers on failure, `--max-restarts`).

| | Way 1 | Way 2 |
| --- | --- | --- |
| Slurm tasks | one per process. | one per node. |
| Who sets `RANK` | your wrapper, from `SLURM_PROCID`. | `torchrun`. |
| `--ntasks-per-node` | = processes per node. | **1**. |
| Rendezvous | `MASTER_ADDR:MASTER_PORT`. | `--rdzv-endpoint` (c10d). |

Either way can break, and the breaks look alike.

---

## Three ways it breaks

![Terminal list of three ways it breaks. No srun at all runs once with no error. srun python without RANK gives a ValueError and the job fails. torchrun twice per node starts four agents and the job fails. Count the processes: nodes times tasks times processes equals the world size.](images/ld-break.svg)

| Mistake | What we saw |
| --- | --- |
| No `srun` at all | Runs once, on the first node (the story above). No error |
| `srun python` without setting `RANK` | `ValueError: Error initializing torch.distributed using env:// rendezvous: environment variable RANK expected, but not set`, every task exits 1, job `FAILED` |
| `torchrun` with `--ntasks-per-node=2` (copied from Way 1) | Four `torchrun` agents for a 2-node rendezvous. Two formed the group and the 4 ranks printed `sum=10`; the other two crashed with `RendezvousConnectionError: The connection to the C10d store has failed`. Job state `FAILED` |

The third one is the nasty one: the training ran, then the job reported failure, with a long traceback that never says "you started torchrun twice per node". In our run the two winning agents happened to be on different nodes. If both had been on the same node, all four ranks would have run there, on that node's GPUs only.

Rule of thumb: **count the processes.** `nodes × ntasks-per-node × nproc-per-node` must equal the <span class="echo" tabindex="0" data-echo="how many training processes there are in all">world size</span> you meant.

Real GPUs change a few things.

---

## On real GPUs

![Terminal list of changes for real GPUs: the nccl backend instead of gloo, GPUs per node, NCCL_DEBUG equal to INFO to see which interface it chose, and NCCL_SOCKET_IFNAME to force one. From the docs, not tested without GPUs.](images/ld-gpu.svg)

<details class="callout note hint">
<summary>Quick hint: What are Gloo and NCCL?</summary>

The libraries the training processes use to talk to each other. Gloo works on CPUs, which is what the lab used. [NCCL](/references/glossary?id=nccl "NVIDIA Collective Communications Library: The library GPUs use for collective operations such as all-reduce.") is NVIDIA's, for GPUs.

</details>

The same two scripts, with these changes. These are from the PyTorch and Slurm docs, not tested in this lab:

Backend `nccl` instead of `gloo`, and `torch.cuda.set_device(int(os.environ["LOCAL_RANK"]))` before creating the process group.

Ask for GPUs per node: `--gpus-per-node=8`. With Way 1, `--ntasks-per-node=8`; with Way 2, `--ntasks-per-node=1` and `--nproc-per-node=8`.

NCCL picks a network interface on its own and can pick the wrong one on multi-homed nodes. `NCCL_DEBUG=INFO` prints which interface and transport it chose; `NCCL_SOCKET_IFNAME` forces one.

If you use containers, [part 3](/fields/schedulers/slurm-ai-clusters/containers-with-pyxis.md) shows an Enroot hook that sets `RANK`, `WORLD_SIZE`, `MASTER_ADDR` and friends for you, tested in the lab.

---

## Back to the eight idle GPUs

![Terminal script. The fixed job: two nodes, one task per node, 8 GPUs per node, and srun torchrun with 2 nodes and 8 processes per node. The log says world size 16 and both nodes are busy. The fix was one srun.](images/ld-back.svg)

The researcher's script becomes Way 2, because `train.py` was already written for `torchrun`:

```bash
# 2 nodes, one task each, 8 GPUs and 64 CPU cores per task
#SBATCH -N 2 --ntasks-per-node=1 --gpus-per-node=8 --cpus-per-task=64
head=$(scontrol show hostnames "$SLURM_JOB_NODELIST" | head -n 1)
# one torchrun per node, each starting 8 workers (one per GPU)
srun torchrun --nnodes=2 --nproc-per-node=8 \
  --rdzv-backend=c10d --rdzv-endpoint="$head:29500" --rdzv-id="$SLURM_JOB_ID" train.py
```

The first log line now says `world_size=16`, both nodes' GPUs show load, and the epoch time drops. The fix was one `srun`, because the batch script only ever ran on the first node.

**Takeaway:** the batch script runs on the first node only; start ranks with `srun`, either one task per rank with `RANK=$SLURM_PROCID`, or one task per node running `torchrun`, and make sure nodes × tasks × processes equals the <span class="echo" tabindex="0" data-echo="how many training processes there are in all">world size</span>.

**Next:** [Part 3, Containers with Pyxis and Enroot](/fields/schedulers/slurm-ai-clusters/containers-with-pyxis.md), runs the same ranks inside a container.

<details class="callout tip hint ari">
<summary>Ari's rule: count the processes</summary>

Nodes times tasks per node times processes per task must equal the <span class="echo" tabindex="0" data-echo="how many training processes there are in all">world size</span> you meant. If you cannot say all three numbers, the job is not ready to launch.

</details>

---

## References

- [sbatch(1)](https://slurm.schedmd.com/sbatch.html): the batch script runs on the first allocated node; `SLURM_*` output environment variables.
- [srun(1)](https://slurm.schedmd.com/srun.html): `SLURM_PROCID`, `SLURM_LOCALID`, `SLURM_NTASKS`.
- [PyTorch: torchrun (Elastic Launch)](https://docs.pytorch.org/docs/stable/elastic/run.html): `--nnodes`, `--nproc-per-node`, c10d rendezvous, the environment it sets.
- [PyTorch: torch.distributed](https://docs.pytorch.org/docs/stable/distributed.html): `init_process_group`, `env://` initialization, backends.
- [NCCL environment variables](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/env.html): `NCCL_DEBUG`, `NCCL_SOCKET_IFNAME`.
- [The job script tale](/fields/schedulers/slurm-inside-a-job/slurm-job-script-tale.md): what Slurm does with the batch script.

<!-- related-block -->
<div class="see-also">

**See also**

- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.
- [The Tale of a Slurm Job Script: Submission Is a Commitment, Not a Promise](/fields/schedulers/slurm-inside-a-job/slurm-job-script-tale.md) — Why editing a script after sbatch changes nothing, where Slurm keeps the frozen copy, what stays live, how to read the script back, and how to keep runs traceable.
- [Two Workers, One Job, Done Twice: What PyTorch DDP Leaves to You](/fields/libraries-frameworks-containers/102-pytorch-ddp.md) — Omar adds a second training process and gets a slower epoch: 6.0 seconds instead of 4.9. What DistributedDataParallel does, what it never said it would do, and the one line he forgot.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Containers on Slurm with Pyxis and Enroot](/fields/schedulers/slurm-ai-clusters/containers-with-pyxis.md) — Running Slurm job steps in containers with Pyxis and Enroot - the node that silently ran outside the container, read-only images, mounts, node-local paths, named containers, and the PyTorch env hook.
- [Keep the Job on One Switch: Topology-Aware Placement in Slurm](/fields/schedulers/slurm-ai-clusters/topology-aware-placement.md) — How Slurm places multi-node jobs with and without a topology plugin - topology/tree, --switches, topology/block that refuses to straddle, the 25.05 topology.yaml, and a fatal block config.
- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- and 2 more

</div>
