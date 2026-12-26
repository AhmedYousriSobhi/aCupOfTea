
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/benchmarks/">Benchmarks</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/benchmarks/nccl-failure-symptoms">📍 Find in the palace</a></nav>

# Eight GPUs in nvidia-smi, Zero in CUDA: NCCL Failures by Their Symptoms

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 10 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/distributed-training">distributed-training</a> <a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [481 GB/s on a 900 GB/s Link: What NCCL's Numbers Really Measure](/fields/benchmarks/nccl.md)

</div>


> Joon, the node `hgx07` and the evening are invented. The error messages, commands, environment variables and their meanings come from NVIDIA's NCCL documentation (2.32), the nccl-tests source and the troubleshooting notes linked in the References. Nothing on this page was re-run for it. How a healthy run looks and how to read its numbers is on [the NCCL measurement page](/fields/benchmarks/nccl.md).

---

## Three timestamps

- **21:40** The driver update on `hgx07`, an 8-GPU HGX node, finishes. Joon reboots it and goes for tea.
- **21:52** `nvidia-smi` lists all eight GPUs, healthy, cool, idle.
- **21:55** The first training job on the node dies in two seconds. So does the second. So does an NCCL test.

```text
# 8 MPI processes, 1 GPU each; message sizes from 1 MB to 16 GB, doubling (-f 2)
$ mpirun -np 8 ./all_reduce_perf -b 1M -e 16G -f 2 -g 1
hgx07: Test CUDA failure common.cu:<line> 'system not yet initialized'
```

![Terminal panel. nvidia-smi -L lists GPU 0 to GPU 7, all NVIDIA H200. Then all_reduce_perf stops at once with Test CUDA failure: system not yet initialized. A sticky note: eight GPUs listed, zero usable.](images/nf-802.svg)

*The driver sees eight GPUs. CUDA, the layer every job uses, sees a system that isn't ready.*

A user posts in the [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") channel: *"all my jobs on hgx07 die before step 1, nothing in my code changed"*. Nothing in the user's code did change. Something under it did.

---

## The obvious move, twice

The update touched the driver, so Joon reinstalls the driver: same version, clean install, another reboot. `nvidia-smi` again lists eight GPUs. The test again prints `system not yet initialized`.

That is a useful failure. A broken driver would not list eight healthy GPUs twice, so the driver is probably fine. What CUDA is waiting for is something the driver needs on this kind of board, and the reinstall didn't touch it.

---

## The fabric that has to exist before CUDA does

### Why an 8-GPU board needs a manager

On an HGX or DGX board, the eight GPUs don't connect to each other directly. Each GPU's NVLinks run into NVSwitch chips, and the switches connect everything to everything. Before any GPU can use that, the switches have to be set up: which ports go where, which GPUs form the fabric. A service does that at boot: **NVIDIA Fabric Manager** (`nvidia-fabricmanager`).

Until the fabric is formed, CUDA refuses to initialize instead of running slowly. `nvidia-smi` still lists the GPUs (it talks to the driver, not through the fabric), but every CUDA program, nccl-tests included, fails with **error 802**, `system not yet initialized` ([NVIDIA NIM troubleshooting](https://docs.nvidia.com/nim/large-language-models/latest/troubleshooting/cuda-driver.html)). Nothing runs slowly: nothing runs at all.

Fabric Manager only applies to NVSwitch (SXM) systems, not to PCIe GPUs.

<details class="callout note hint">
<summary>Quick hint: SXM, HGX and DGX</summary>

**SXM** GPUs are the board-mounted kind (not PCIe cards) whose NVLinks go through NVSwitch chips. **HGX** is NVIDIA's 8-GPU SXM board that server makers build on; **DGX** is NVIDIA's own server built around it.

</details>

### Why it fails after a driver update

The usual cause is that the NVIDIA Fabric Manager system service (nvidia-fabricmanager) is down, misconfigured, or has a mismatched version relative to the base kernel driver: its version must match the driver's. Update the driver alone, and the old Fabric Manager refuses to work with it.

```bash
# check the NVSwitch fabric service and the fabric state of every GPU
systemctl status nvidia-fabricmanager        # running? errors about the driver version?
nvidia-smi --query-gpu=fabric.state,fabric.status --format=csv
```

The service being `active` is not enough. The second command must show the fabric as completed. A node with Fabric Manager up and the fabric stuck at `In Progress` hangs the same way, as the [node health check case study](/fields/system-administration/node-health-check/architecture-and-case-study/case-study-build-me-an-nhc.md) found on a DGX.

<details class="callout tip hint ari">
<summary>Ari's rule: the driver and Fabric Manager are one upgrade, not two</summary>

On an NVSwitch node, update `nvidia-fabricmanager` to the driver's exact version in the same change, then check `fabric.state` before giving the node back.

</details>

**Holds so far:** error 802 with all GPUs listed = the NVSwitch fabric isn't formed; check Fabric Manager's version and `fabric.state`.

---

## A copy-paste that asks for 64 GPUs

A different failure with a similar feel: the test dies at start-up, but with another message.

```text
# 8 processes AND 8 GPUs per process: asks for 64 GPUs in total
$ mpirun -np 8 ./all_reduce_perf -g 8
hgx07: Test CUDA failure common.cu:<line> 'invalid device ordinal'
```

The line looks reasonable: eight GPUs, `-g 8`. But nccl-tests doesn't share GPUs between ranks. Each process takes the next block of device numbers ([nccl-tests](https://github.com/NVIDIA/nccl-tests), `src/common.cu`):

```text
GPU = local rank × threads × GPUs per thread + i
```

![Terminal sketch. Eight ranks with -g 8 each. Rank 0 takes GPUs 0 to 7, which exist, drawn green. Rank 1 asks for GPUs 8 to 15, drawn red with a cross: they don't exist on an 8-GPU node. Ranks 2 to 7 ask for GPUs 16 to 63. A note: 8 processes times 8 GPUs is 64 GPUs.](images/nf-g8.svg)

*Eight processes × eight GPUs each = 64 GPUs on a board that has 8.*

So rank 0 (local rank 0) takes GPUs 0-7, which exist. Rank 1 (local rank 1) asks for GPUs 8-15, which don't exist on an 8-GPU node, and so do ranks 2-7. Rank 1 stops at its first `cudaSetDevice(8)`, and the job ends before any collective runs. It never gets far enough to run out of memory or fight over the GPUs.

If it could start, the communicator would have 64 ranks (8 processes × 8 GPUs), so the test would describe a 64-GPU system, not this node. And memory is not the risk either: when `-e` is larger than fits, nccl-tests shrinks the largest size and prints `Reducing maxBytes to ... due to memory limitation` instead of crashing.

The rule that keeps it right:

```text
Total Physical GPUs Utilized = MPI Ranks (-np) × GPUs per Rank (-g)
```

On each node, ranks on that node × `-g` (× `-t` threads, default 1) must not exceed the GPUs it has. The two correct ways to test one 8-GPU node:

```bash
# test the 8 GPUs of one node in two valid ways
mpirun -np 8 ./all_reduce_perf -g 1    # eight processes, one GPU each: how training runs
mpirun -np 1 ./all_reduce_perf -g 8    # one process drives all eight GPUs
```

**Holds so far:** `invalid device ordinal` at start-up = the launch asked for more GPUs than the node has; ranks × `-g` must equal the GPUs.

---

## Fast inside the node, slow between nodes

Once single-node runs are healthy, the next surprise is often multi-node: inter-node latency high, bandwidth low, while every node alone looks fine.

### The path a message should take

<details class="callout note hint">
<summary>Quick hint: GPUDirect RDMA</summary>

**[RDMA](/references/glossary?id=rdma "Remote Direct Memory Access: One machine's network card reads or writes another machine's memory by itself, so neither CPU has to copy the data.")** (remote direct memory access) lets a network card read or write another machine's memory without that machine's [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") doing the copy. **GPUDirect RDMA** (GDR) extends that to GPU memory: the network card reads the GPU's memory directly.

</details>

Without GPUDirect RDMA, a message to another node takes the long way: GPU 0 VRAM → PCIe Switch → CPU RAM → InfiniBand NIC → Wire. With it, the network card reads straight from the GPU's high-bandwidth memory over the local PCIe switch, which cuts latency and frees CPU cycles.

![Terminal sketch of two paths from GPU to wire. The long one, drawn amber: GPU 0 memory, PCIe switch, CPU RAM, InfiniBand NIC, wire. The short one, drawn green: GPU 0 memory, PCIe switch, NIC, wire. A note: GPUDirect RDMA needs nvidia-peermem or DMA-BUF.](images/nf-gdr.svg)

*If GPUDirect RDMA is off, NCCL still works: it just copies every message through host memory.*

### Two ways to turn it on

GPUDirect RDMA needs one of two paths ([NCCL GPU troubleshooting](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/troubleshooting/gpu_troubleshooting.html)):

- **The `nvidia-peermem` kernel module.** It ships with the driver but must be loaded at each boot. If it isn't loaded, NCCL falls back to copying buffers through host CPU memory.
- **DMA-BUF.** It needs a recent Linux kernel (5.12 or later) and NVIDIA's open-source GPU kernel driver. NCCL detects it and turns it on by itself (`NCCL_DMABUF_ENABLE`, default 1, since NCCL 2.13), and then `nvidia-peermem` is not needed.

So a missing `nvidia_peermem` is only a problem when DMA-BUF is not available. Check both: `lsmod | grep nvidia_peermem`, and look for `GDR` / `DMA-BUF` in the `NCCL_DEBUG=INFO` log.

### How far apart GPU and NIC may be

`NCCL_NET_GDR_LEVEL` sets how far apart the GPU and the NIC may be for NCCL to still use GPUDirect RDMA ([NCCL environment variables](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/env.html), NCCL 2.32):

| Value | Use GPUDirect RDMA when... |
|---|---|
| `LOC` | never |
| `PIX` | GPU and NIC share a PCIe switch |
| `PXB` | they connect through several PCIe switches |
| `PHB` | they're on the same NUMA node, through the CPU |
| `SYS` | always, even across the link between CPU sockets (QPI/UPI) |

```bash
export NCCL_NET_GDR_LEVEL=SYS
```

The old numbers still work (LOC 0, PIX 1, PXB 2, PHB 3, SYS 4; anything above 4 counts as SYS, so the old `5` means SYS), but NVIDIA discourages them because path types have changed between versions: `3` means PHB, not PIX. Use the names.

To make sure InfiniBand is used and that each GPU's traffic goes through its nearest network card, name the cards:

```bash
export NCCL_IB_DISABLE=0
export NCCL_IB_HCA=mlx5_0,mlx5_1...
```

`NCCL_IB_DISABLE=0` keeps InfiniBand on; `NCCL_IB_HCA` lists the host channel adapters to use, chosen to match the node's [NUMA](/references/glossary?id=numa "Non-Uniform Memory Access: A design where memory is attached to particular CPU sockets, so reaching near memory is faster than reaching far memory.") and GPU layout.

**Holds so far:** slow between nodes but fine inside one = check GPUDirect RDMA (peermem or DMA-BUF) and how far GPU and NIC are allowed to be.

---

## Fast one run, slow the next

Scaling across many nodes that is erratic, good on one run and poor on the next, often comes from CPU core affinity masking. If the [MPI](/references/glossary?id=mpi "Message Passing Interface: The standard way for processes, on one machine or many, to exchange messages; Open MPI is a common implementation.") or Slurm launcher starts the NCCL rank processes without strict NUMA bindings matching where the GPUs sit, a rank can land on the CPU socket far from its GPU, and context switches across sockets bottleneck its memory access paths.

The fix is to bind each worker precisely to the CPU cores local to its GPU's socket. The [affinity guide](/fields/benchmarks/parallel-execution-affinity-master-guide.md) has the launcher flags.

---

## Make NCCL say what it chose

Every case above is easier with NCCL's own log. Don't run NCCL blind: export these before launching a training script or [nccl-tests](https://github.com/NVIDIA/nccl-tests.git).

```bash
export NCCL_DEBUG=INFO
export NCCL_DEBUG_SUBSYS=INIT,COLL,ENV,NET
```

`NCCL_DEBUG=INFO` is the most important flag: NCCL prints its start-up decisions to stdout. It says whether it uses NVLink, PCIe or InfiniBand, how many rings and trees it built, and which network interfaces it bound to. `NCCL_DEBUG_SUBSYS=INIT,COLL,ENV,NET` narrows the tracing to start-up, the collective algorithms chosen, environment settings and network interface negotiation.

If the log says "PCIe" on a node that should use NVLink, or names the wrong network card, the bandwidth numbers will follow it.

---

## 22:31, back in service

Joon looks at the one thing the driver reinstall never touched: `systemctl status nvidia-fabricmanager` shows the service failed at boot, complaining about the driver version. The update had moved the driver and left Fabric Manager behind.

Joon installs the Fabric Manager package that matches the new driver, restarts the service, and checks:

```bash
systemctl status nvidia-fabricmanager
nvidia-smi --query-gpu=fabric.state,fabric.status --format=csv
```

The service is `active`, the fabric is complete on all eight GPUs, and the NCCL test runs its full sweep. The user's job starts its first step at 22:31. Two reboots earlier, the driver had been fine all along; it was simply waiting for its other half.

---

## Never again...

- **Upgrade the driver and `nvidia-fabricmanager` together**, to the same version, on every NVSwitch node.
- **Check `fabric.state`, not just the service:** `nvidia-smi --query-gpu=fabric.state,fabric.status --format=csv`, in the node health check, before a node goes back into service.
- **Size launches from the rule:** ranks per node × `-g` (× `-t`) = GPUs per node.
- **Confirm GPUDirect RDMA on multi-node runs:** `nvidia_peermem` loaded or DMA-BUF in the `NCCL_DEBUG=INFO` log; set `NCCL_NET_GDR_LEVEL` by name.
- **Bind ranks next to their GPUs**, and keep `NCCL_DEBUG=INFO` in every validation run.

**Next:** binding every rank to the cores next to its GPU is a whole layer of its own: [Parallel Execution and Affinity](/fields/benchmarks/parallel-execution-affinity-master-guide.md).

---

## 📜 The Scroll (keep this)

```text
error 802 "system not yet initialized", GPUs listed   -> NVSwitch fabric not formed
   systemctl status nvidia-fabricmanager               (same version as the driver)
   nvidia-smi --query-gpu=fabric.state,fabric.status --format=csv   (not "In Progress")
'invalid device ordinal' at start-up                  -> ranks x -g > GPUs on the node
   mpirun -np 8 ./all_reduce_perf -g 1    or    mpirun -np 1 ./all_reduce_perf -g 8
slow between nodes, fine inside                       -> GPUDirect RDMA off
   lsmod | grep nvidia_peermem   or DMA-BUF (kernel 5.12+, open driver, NCCL 2.13+)
   NCCL_NET_GDR_LEVEL = LOC | PIX | PXB | PHB | SYS   (names; 3 = PHB)
   NCCL_IB_DISABLE=0  NCCL_IB_HCA=mlx5_0,mlx5_1...
erratic scaling                                       -> ranks bound far from their GPU
always                                                -> NCCL_DEBUG=INFO
                                                         NCCL_DEBUG_SUBSYS=INIT,COLL,ENV,NET
```

---

## References

- [NVIDIA NIM troubleshooting: CUDA driver initialization failures](https://docs.nvidia.com/nim/large-language-models/latest/troubleshooting/cuda-driver.html): error 802 and Fabric Manager.
- [NCCL environment variables](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/env.html) (NCCL 2.32): `NCCL_NET_GDR_LEVEL`, `NCCL_DMABUF_ENABLE`, `NCCL_DEBUG`.
- [NCCL GPU troubleshooting](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/troubleshooting/gpu_troubleshooting.html): `nvidia-peermem` and DMA-BUF.
- [NVIDIA/nccl-tests](https://github.com/NVIDIA/nccl-tests): GPU selection per rank and the `maxBytes` limit (`src/common.cu`).
- [Node health check case study](/fields/system-administration/node-health-check/architecture-and-case-study/case-study-build-me-an-nhc.md): a DGX with Fabric Manager up and the fabric stuck.

<!-- related-block -->
<div class="see-also">

**See also**

- [Parallel Execution & Affinity: The Layer Cake Nobody Draws Correctly](/fields/benchmarks/parallel-execution-affinity-master-guide.md) — How to place processes, threads and GPUs on a node: srun vs mpirun, NUMA, CPU binding syntax and GPU mapping, with tuning advice for HPL and NCCL.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [481 GB/s on a 900 GB/s Link: What NCCL's Numbers Really Measure](/fields/benchmarks/nccl.md) — Why an 8×H200 node that shows 481.88 GB/s on a 900 GB/s NVLink is healthy: what NCCL and all-reduce do, ring vs tree, how all_reduce_perf runs, and how to read time, algbw and busbw.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The HPC Benchmarking Landscape: A Field Guide](/fields/benchmarks/benchmarking-guide.md) — A map of the HPC benchmarks (OSU, STREAM, HPL, NCCL, affinity), the ones not yet covered, a node validation walkthrough and a diagnostic flowchart.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.

</div>
