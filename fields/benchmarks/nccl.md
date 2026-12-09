---
summary: What NCCL is, its collectives, ring and tree topologies, key environment variables and common failures, and how an all-reduce benchmark runs and is read.
id: nccl-collective-communication
title: NCCL
type: concept
status: stable
domains:
  - systems-and-hpc
  - deep-learning
tags:
  - gpu
  - distributed-training
relations:
  related:
    - pytorch-ddp
---

# Benchmarks - NCCL

This document summarizes key concepts, interpretations, and practical guidance derived from NCCL AllReduce benchmarking on an 8×H200 NVLink system.

---
## Motivation
For a High-Performance Computing (HPC) Performance Engineer, mastering NCCL (NVIDIA Collective Communications Library) is one of the most critical skills for scaling Deep Learning (LLMs, Mixture of Experts) and distributed AI workloads. When handling massive models across clusters of H100/H200 or Blackwell GPUs, performance bottlenecks almost always shift from pure compute (TFLOPS) to communication fabric.

---
## 1. What is NCCL? 
NCCL (pronounced "Nickel") is a stand-alone library of standard collective communication primitives topology-aware and highly optimized for NVIDIA GPUs.

In traditional scientific HPC, workloads rely on MPI (Message Passing Interface) running on the host CPU. A plain MPI build moves host buffers, so GPU data first has to be copied to host memory (RAM); a CUDA-aware MPI can take GPU buffers directly (the OSU page tests that path), but it is a general-purpose library, not one built around GPU collectives. NCCL is essentially "MPI for GPUs," written to bypass the CPU entirely wherever possible. It automatically detects the system's hardware topology and utilizes the fastest available path:

- Inside a Node: Direct GPU-to-GPU memory copies over high-speed physical NVLink lines and NVSwitches.
- Across Nodes: Cross-chassis communication using GPUDirect RDMA (Remote Direct Memory Access) over InfiniBand (or RoCE) network fabrics, pushing data straight from one GPU's memory pool into another node's GPU memory without stepping into the host system.

Following Github repositories: [NVIDIA/nccl.git](https://github.com/NVIDIA/nccl.git) and [NVIDIA/nccl-tests.git](https://github.com/NVIDIA/nccl-tests.git)

---

## 2. The Core Primitives (The "Collectives")

To know how the data moves during these collective operations, as different deep learning training phases rely on different primitives.

|Primitive|Description|Use Case|
|-|-|-|
AllReduce| Every GPU contributes an array of data, the data is combined (usually via summation), and the exact final global result is distributed back to all GPUs.|Deep Learning Use Case: Standard Data Parallelism (DDP). All GPUs compute independent gradients during the backward pass and must average them before the next optimization step.
AllGather| Every GPU starts with a small piece of data and sends it to all other GPUs, resulting in every GPU holding a combined, ordered array of everyone's pieces.|Deep Learning Use Case: Fully Sharded Data Parallelism (FSDP) or DeepSpeed ZeRO-3. When a specific layer is computed, weights sharded across GPUs are gathered in real-time.
ReduceScatter| The reverse of AllGather. Every GPU starts with a large array, the arrays are summed/reduced, and the resulting block is scattered so each GPU gets an equal slice of the final reduced array|Deep Learning Use Case: FSDP/ZeRO backward passes, where gradients are averaged and immediately partitioned across devices to minimize memory footprints.
All-to-All (AllToAll)| A personalized matrix transpose where every GPU sends unique, separate blocks of data to every other individual GPU.|Deep Learning Use Case: Mixture of Experts (MoE) models. Tokens must be dynamically routed to different specialized GPU "Experts" spread across the cluster fabric.

---
## 3. NCCL Execution Topologies: Rings Vs Tree

NCCL does not just blindly broadcast messages; it structures communication using logical graphs depending on message size and hardware scale:

||Ring Topology|Tree Topology
|-|-|-|
How it works|NCCL builds a logical, unidirectional ring traversing all GPUs.</br> Each device only sends data to its downstream neighbor and receives data from its upstream neighbor|NCCL constructs a logical double-binary tree structure across the nodes.
When it's used|Large messages.</br> Rings excel at maximizing total bandwidth capacity because they saturate all physical links simultaneously.</br> However, they suffer from high latency because a message must traverse N−1 hops around the ring.|Small messages.</br> Trees significantly minimize latency because the total hop count scales logarithmically (log2​N) rather than linearly.</br> It allows synchronization parameters and small gradient chunks to resolve rapidly.

---

## 4. Advanced Hardware Interconnect Protocols
To push your validation tests into optimal territory, you must understand the underlying acceleration features built into the hardware fabric:

|Protocols|Description|
|-|-|
|GPUDirect RDMA (GDR)|Without GDR, an inter-node message follows a costly path: GPU 0 VRAM → PCIe Switch → CPU RAM → InfiniBand NIC → Wire.</br> With GPUDirect RDMA enabled, the network card directly reads from the GPU’s high-bandwidth memory over the local PCIe switch line, cutting latency drastically and freeing CPU cycles.
Sharp (Scalable Hierarchical Aggregation and Reduction Protocol)|Traditionally, when performing an AllReduce, the GPUs themselves must use their streaming multiprocessors (SMs) to calculate the arithmetic math reductions (like summing up gradients).</br>InfiniBand SHARP: Collects and sums data packet-by-packet inside the ASICs of the physical InfiniBand switches as the data flies across the network wires.</br>NVLink SHARP (NVLS): On Hopper/Blackwell nodes, math reduction engines are built directly into the physical NVSwitches inside the chassis. The GPUs drop their arrays into the switch, the NVSwitch processes the addition in flight, and it returns the result. This completely unburdens the GPU compute cores and saves massive interconnect bandwidth.

---

## 5. Essential Telemetry Environment Variables for Engineering

As a performance engineer, you should never run NCCL blindly. You must interrogate its behavior by exporting environment variables before launching your training scripts or [nccl-tests](https://github.com/NVIDIA/nccl-tests.git):

|Env Variable|Purpose|
|-|-|
`export NCCL_DEBUG=INFO`|The absolute most important flag.</br> It forces NCCL to output detailed runtime initialization logs to stdout.</br> It will explicitly tell you whether it is using NVLink, PCIe, or InfiniBand, how many rings/trees it built, and what network interfaces it bound to.
`export NCCL_DEBUG_SUBSYS=INIT,COLL,ENV,NET`|Narrows down verbose tracing into initialization, collective algorithms selected, environmental changes, and networking interface negotiation.
`export NCCL_NET_GDR_LEVEL=SYS`|Sets how far apart the GPU and the NIC may be for NCCL to still use GPUDirect RDMA. `SYS` uses it even across the link between CPU sockets (QPI/UPI); `PIX` only when GPU and NIC share a PCIe switch. The other values are `LOC` (never), `PXB` (through several PCIe switches) and `PHB` (same NUMA node, through the CPU).</br> The old numbers still work (LOC 0, PIX 1, PXB 2, PHB 3, SYS 4; anything above 4 counts as SYS, so the old `5` means SYS), but NVIDIA discourages them because path types have changed between versions: `3` means PHB, not PIX. Use the names ([NCCL environment variables](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/env.html), NCCL 2.32).
`export NCCL_IB_DISABLE=0 and export NCCL_IB_HCA=mlx5_0,mlx5_1...`|Ensures InfiniBand is explicitly forced on and binds the specific host channel adapter (HCA) network interfaces that correspond perfectly to your local NUMA/GPU affinity profiles.

---

## 6. Common Structural Failures an HPC Engineer Must Triage

When running performance validation benchmarks like all_reduce_perf, deviations from target reference baselines indicate distinct environmental bottlenecks:

**| Symptom: High inter-node latency or low multi-node bandwidth**:</br>
Check: Run lsmod | grep nvidia_peermem, and look for `GDR` / `DMA-BUF` in the `NCCL_DEBUG=INFO` log.</br> 
GPUDirect RDMA needs one of two paths. The classic one is the `nvidia-peermem` kernel module: if it isn't loaded, NCCL falls back to copying buffers through host CPU memory. The newer one is DMA-BUF, which needs a recent Linux kernel (5.12 or later) and NVIDIA's open-source GPU kernel driver; NCCL detects it and turns it on by itself (`NCCL_DMABUF_ENABLE`, default 1, since NCCL 2.13), and then `nvidia-peermem` is not needed ([NCCL GPU troubleshooting](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/troubleshooting/gpu_troubleshooting.html)). So a missing `nvidia_peermem` is only a problem when DMA-BUF is not available.

**| Symptom: CUDA will not start at all on an NVSwitch node (HGX/DGX), with error 802 `system not yet initialized`**:</br>
Check: The NVIDIA Fabric Manager system service (nvidia-fabricmanager) is likely down, misconfigured, or has a mismatched version relative to the base kernel driver (`systemctl status nvidia-fabricmanager`; its version must match the driver's).</br> 
Without Fabric Manager the NVSwitch fabric is not set up, and on these systems CUDA refuses to initialize instead of running slower: `nvidia-smi` still lists the GPUs, but every CUDA program, nccl-tests included, fails with error 802 ([NVIDIA NIM troubleshooting](https://docs.nvidia.com/nim/large-language-models/latest/troubleshooting/cuda-driver.html)). Fabric Manager only applies to NVSwitch (SXM) systems, not to PCIe GPUs.</br>
The service being `active` is not enough: `nvidia-smi --query-gpu=fabric.state,fabric.status --format=csv` must show the fabric as completed. A node with Fabric Manager up and the fabric stuck at `In Progress` hangs the same way, as the [node health check case study](/fields/system-administration/node-health-check/architecture-and-case-study/case-study-build-me-an-nhc.md) found on a DGX.

**| Symptom: Erratic performance scaling across large node jobs**:</br>
Check: CPU core affinity masking. If your MPI/Slurm launcher spawns the NCCL rank processes without strict NUMA bindings matching the physical GPU placement layout, cross-socket context switching will bottleneck memory access paths.</br> 
Ensure workers are bound precisely to the CPU cores local to their respective GPU socket.

---
## 7. What would be different between: `mpirun -np 8 all_readuce - g 1` Vs. `mpirun -np 8 all_readuce - g 8`

When launching the NCCL benchmark via mpirun, the difference between these two commands lies entirely in how many independent OS processes (MPI ranks) are created versus how many GPUs each individual process is told to manage. In short, the first command (-g 1) sets up a standard, production-like distributed environment, while the second command (-g 8) asks for 64 GPUs on an 8-GPU node and stops at start-up.</br>
Here is the exact architectural breakdown of what happens under the hood for an 8-GPU node:</br>

**1- `mpirun -np 8 ./all_reduce_perf -g 1` (The Correct, Standard Production Layout)**
- What it means: MPI spawns 8 separate OS processes (ranks). Each individual process is explicitly instructed to control exactly 1 GPU (-g 1).
- Under the Hood: * MPI launches Rank 0 through Rank 7.
    - Each rank binds to its local CPU core, initialises a single CUDA context, and takes ownership of exactly one physical GPU (e.g., Rank 0 handles cuda:0, Rank 1 handles cuda:1, etc.).
    - When the collective starts, NCCL initialises a communication ring/tree across these 8 separate processes.
- Performance & Validation Use Case: This is the industry-standard way to benchmark NCCL. It perfectly mimics how real distributed deep learning frameworks (like PyTorch DDP, Megatron-LM, or DeepSpeed) execute workloads. Each GPU operates independently with its own dedicated host process memory space, utilizing the full bandwidth of your NVLink mesh fabric.

**2- `mpirun -np 8 ./all_reduce_perf -g 8` (The Incorrect Layout: it fails at start-up)**
- What it means: MPI spawns 8 separate OS processes (ranks). However, each of those 8 processes is instructed to target and run an internal 8-GPU test (-g 8).
- Under the Hood: * MPI launches Rank 0 through Rank 7.
    - nccl-tests does not share GPUs between ranks. Each process takes the next block of device numbers: GPU = local rank × threads × GPUs per thread + i (`src/common.cu` in [nccl-tests](https://github.com/NVIDIA/nccl-tests)).
    - Rank 0 (local rank 0) takes GPUs 0-7, which exist.
    - Rank 1 (local rank 1) asks for GPUs 8-15, which don't exist on an 8-GPU node. So do ranks 2-7.
- Result & Behavior:
    - Start-up failure: rank 1 stops at its first `cudaSetDevice(8)` with a line like `Test CUDA failure common.cu:<line> 'invalid device ordinal'`, and the job ends before any collective runs. It never gets far enough to run out of memory or fight over the GPUs.
    - If it could start, the communicator would have 64 ranks (8 processes × 8 GPUs), so the test would describe a 64-GPU system, not this node.
    - Memory is not the risk here either: when `-e` is larger than fits, nccl-tests shrinks the largest size and prints `Reducing maxBytes to ... due to memory limitation` instead of crashing.

**| Summary Rule of Thumb**</br>
When writing automation scripts or executing validations on a modern HGX/DGX baseboard, remember this mathematical invariant for nccl-tests:
Total Physical GPUs Utilized=MPI Ranks (-np)×GPUs per Rank (-g)

On each node, ranks on that node × `-g` (× `-t` threads, default 1) must not exceed the GPUs it has.

- To test an 8-GPU node using the standard multi-process design:
    ```bash
    mpirun -np 8 ./all_reduce_perf -g 1
    ```
- Alternatively, if you ever want to run a single-process multi-GPU test (where one single master OS process spawns multiple internal threads to control all devices without relying heavily on MPI orchestration):
    ```Bash
    mpirun -np 1 ./all_reduce_perf -g 8
    ```
---

## 8. Structural workflow of how a distributed GPU benchmark initializes, executes, and outputs results

To make it perfect from an HPC systems perspective, we can refine the technical definitions of steps 5 and 6. Here is your sequence polished with the precise engineering terminology that happens at each layer:

|Index|Layer|What Happens|
|-|-|-|
1|Orchestration Layer (`SRUN` / `MPI`)|The cluster workload manager (Slurm via srun) or process manager (mpirun) allocates the compute infrastructure, handles environment variables, and launches the requested number of parallel OS processes across the node(s).
2|Process Mapping Layer (Rank / GPU Identification)|The execution launcher assigns a unique global identifier (the Global Rank) and a local node identifier (the Local Rank) to every independent process.
3|Binding & Context Initialization (GPU0:Rank0, GPU1:Rank1...)|Each process queries its assigned local environment variables (like CUDA_VISIBLE_DEVICES) to bind its execution context to exactly one specific physical GPU. At this exact step, Rank 0 takes ownership of GPU 0, Rank 1 takes ownership of GPU 1, and so on.
4|Fabric Discovery Layer (NCCL Interconnect Detection)|The NCCL runtime initializes. If you exported NCCL_DEBUG=INFO, this is where the logs stream out. NCCL queries the hardware layout (nvidia-smi topo logic) to map out available hardware paths. It checks if it can use NVLink/NVSwitches directly, if it has to fall back to PCIe Switches, or if it must cross nodes via InfiniBand/RoCE (GPUDirect RDMA).
5|Collective Ring/Tree Formulation (Operation Pattern: All-Reduce)|Refinement: Instead of just selecting the operation pattern, NCCL uses its topology map to actively build the optimal logical data transport graph. * What happens: For large messages in an All-Reduce, it strings the ranks into a logical peer-to-peer Ring topology. For small messages, it sets up a logical binary Tree network to optimize latency.
6|Mathematical Reduction Execution (Data Ingestion & Aggregation)|Refinement: Instead of "broadcasting the result," the All-Reduce operation relies on two distinct internal phases: Reduce-Scatter followed by an All-Gather.</br>What happens: 1. Phase 1 (Reduce-Scatter): Slices of data travel around the ring/tree, combining mathematically (e.g., adding gradients) until each GPU holds a fully reduced fragment of the global total.</br>2. Phase 2 (All-Gather): Those final reduced fragments are circulated back around so that every single GPU gathers the complete, identical global result pool. (If NVLink SHARP/NVLS is active on your H200 node, this entire phase is offloaded directly to the hardware math blocks inside the NVSwitches instead of using a ring).
7|Telemetry & Metric Output (NCCL Results Extraction)|The benchmark completes its assigned iterations, cross-checks data integrity (#wrong = 0), calculates the execution timestamps, applies the collective's scaling multiplier, and prints out the final analytical grid tracking Message Size, Execution Time (us), Algorithm Bandwidth, and Bus Bandwidth.

---

## 9. 

Let's break down your questions about simultaneity, synchronization, and memory boundaries step-by-step.
1. Do all spawned processes start and run simultaneously?

Yes. When you execute mpirun -np 8, the MPI daemon (orterun or prterun) forks 8 separate, distinct Linux OS processes at the exact same moment. The Linux kernel operating system schedules these 8 processes onto 8 distinct, physical CPU cores. They do not run "rank-by-rank" or wait for each other to finish; they are all active in memory and running in parallel.
2. How do the GPUs communicate at the exact same time without crashing into each other?

Because each MPI rank has been allocated its own separate physical GPU via -g 1, there is zero hardware contention for execution resources.

    Rank 0 talks to GPU 0.

    Rank 1 talks to GPU 1.

    ... and so on.

When it is time to communicate, the ranks don't blindly throw data into a single shared bucket. They utilize NVIDIA Peer-to-Peer (P2P) DMA (Direct Memory Access) over the NVLink crossbar switch fabric.

Because your nvidia-smi topo -m matrix showed a perfect grid of NV18, your H200 system has a dedicated, non-blocking, all-to-all dedicated highway. When Rank 0's process tells GPU 0 to send a block of memory to GPU 1, it writes directly into GPU 1's High-Bandwidth Memory (HBM3e) pool via a dedicated hardware Copy Engine. Because there are 18 physical NVLink lines per GPU, GPU 0 can talk to GPU 1 at the exact same time that GPU 2 is talking to GPU 3. There are no traffic jams because the physical lanes are completely independent.
3. Will there be any interference if the memory doesn't fit 8×block_size?

This is where the distinction between Process Isolation and Total Aggregate Allocation becomes vital.

When you run -g 1, the block size you specify in the command line (e.g., -b 1M -e 16G) is the allocation per individual GPU, not a shared pool.

    If you set -e 16G, each rank allocates its buffers at that largest size on its own GPU: a send buffer and a receive buffer (16 GiB each), plus a third 16 GiB buffer for the correctness check, which is on by default (`-c 1`). That is about 48 GiB on GPU 0, 48 GiB on GPU 1, and so on (32 GiB with `-c 0`).

    The total memory consumed across the entire server node is 8×48 GiB = 384 GiB.

Since a single NVIDIA H200 GPU features 141 GB of HBM3e memory, a 48 GiB allocation fits inside each individual GPU's local memory bounds. There is no interference because each GPU has its own independent pool. And if the buffers did not fit, nccl-tests would lower the largest size itself (`Reducing maxBytes ... due to memory limitation`).
Where it would interfere:

If you had run the incorrect setup from earlier (mpirun -np 8 ./all_reduce_perf -g 8), memory would never come into it: Rank 1 asks for GPU 8, which doesn't exist on an 8-GPU node, and stops with `invalid device ordinal` before allocating anything (see section 7).
4. How do they stay synchronized if they aren't running "Rank-by-Rank"?

If all 8 processes are running simultaneously, what happens if Rank 0 finishes its local CPU math a few microseconds faster than Rank 7? Doesn't that break communication?

NCCL handles this through Asynchronous Hardware Queues (CUDA Streams) and blocking collective barriers:

    The CPU Non-Blocking Launch: The CPU processes (Ranks 0-7) don't actually move the data themselves. The CPU simply submits a "recipe" (a kernel launch command) into the GPU's internal hardware work queue (CUDA Stream) and immediately moves on.

    GPU-Side Synchronization: The physical GPUs wait for each other at the hardware level. When a collective operation like AllReduce begins, NCCL coordinates a handshake. GPU 1 will not pull data from GPU 0's memory until GPU 0 raises an internal hardware signal flag saying, "My data buffer is ready for you to read."

**| Summery Visual Pipeline**:</br>
```
[Launcher] -> srun / mpirun -np 8 ./all_reduce_perf -g 1
                 │
                 ├──► Launches Process 0 (Rank 0) ──► Controls GPU 0 (3 × 16 GiB)     ──┐
                 ├──► Launches Process 1 (Rank 1) ──► Controls GPU 1 (3 × 16 GiB)     ──┼──► Simultanous
                 │                                                                      │    Execution
                 └──► Launches Process 7 (Rank 7) ──► Controls GPU 7 (3 × 16 GiB)     ──┘
                                                                │
                                                 [NVLink Interconnect Layer]
                                       Data flows simultaneously across parallel NV18 links
                                          coordinated by hardware readiness flags.
```
---

## 10. What happens in NCCL teast using mpirun -np 8 with -g 1?

`mpirun -np 8 all_reduce_perf -g 1`

1. Each rank controls a GPU: Yes. Rank 0 binds to GPU 0, Rank 1 to GPU 1, up to Rank 7 on GPU 7. They function as isolated workers.
2. Each GPU allocates the block size set in the test: Yes, and more than once. If you pass -e 16G, every single one of the 8 GPUs allocates its own send and receive buffers of 16 GiB each, plus a 16 GiB buffer for the correctness check when `-c` is on (the default), inside its own HBM3e memory pool.
3. Each rank starts the NCCL test to do the work with other GPUs: Yes. The ranks work together to initialize the collective communication network (like establishing the NVLink mesh layout).
4. So 8 NCCL tests start simultaneously: Correction on terminology. * It is more precise to say that 8 parallel workers launch a single, unified, distributed NCCL test session simultaneously. * They aren't running 8 isolated tests; they are running 8 tightly synchronized parts of one single global collective operation. They handshake at the hardware level to form a single communication topology (like a Ring or an NVLS Switch layout).
5. The final result just collects the metric of the GPU communication (not average, nor per GPU): Yes, exactly. ### How to read that final result line:
6. When the test finishes a specific message size step, it prints a single line of output. Because all 8 GPUs are working together synchronously over a balanced fabric, they all finish the transfer at essentially the exact same microsecond. The program takes that execution time, looks at the message size, and prints the shared performance of the entire fabric:
   1. Time (us): The time of one operation, averaged over the timed iterations (`-n`) and then averaged across all ranks (the default `-a 1`; `-a 0` reports rank 0, `-a 2` the minimum, `-a 3` the maximum). On a healthy node the ranks finish almost identically, so the choice barely matters; when it does, `-a 3` shows the slowest worker.
   2. algbw (Algorithm Bandwidth): The raw size of the user data buffer divided by that execution time.
   3. busbw (Bus Bandwidth): The true hardware velocity calculated by multiplying the algbw by the collective’s scaling factor (e.g., 1.75× for an 8-GPU All-Reduce).

It is not the 8 GPUs' speeds added together, nor is it a breakdown of individual GPU speeds. It is a single, unified snapshot of how fast your entire 8-GPU interconnected cluster fabric moved that block of data from start to finish, computed from the rank-averaged time.

---

## 2. NCCL AllReduce Basics

**| What the test does**:</br>
`all_reduce_perf` benchmarks collective communication across GPUs.

Each GPU:
- allocates a buffer of size **S**
- participates in AllReduce operation
- repeats the operation multiple times

**| Key rule (very important)**:</br>
NCCL message size is **per GPU (per rank)**, not total system size.

So:</br>

| Setting | Meaning |
|----------|--------|
| `-b 1G -g 8` | 1 GiB per GPU × 8 GPUs = 8 GiB total |
| `-b 8G -g 8` | 8 GiB per GPU × 8 GPUs = 64 GiB total |


## 2. In-place vs Out-of-place

**| Out-of-place**
- input buffer ≠ output buffer
- safer, slightly more memory usage

**| In-place**
- input buffer == output buffer
- saves memory
- may slightly change kernel behavior

Example:</br>
```
Out-of-place: sendbuf → recvbuf
In-place: buf → buf (overwritten)
```

## 3. Important NCCL Metrics

| Metric | Meaning |
|--------|--------|
| time (us) | latency per operation |
| algbw | algorithm bandwidth |
| busbw | effective fabric bandwidth |

**| Recommendation**:</br>
- Use **BusBW** for system comparison.

## 4. BusBW vs NVLink (critical concept)

- NVLink 4.0 is hardware peak bandwidth (~900 GB/s per GPU bidirectional)
- NCCL BusBW is **derived collective performance**, not raw link speed.

Typical HGX H100/H200 8-GPU result: ~450–500 GB/s BusBW

## 5. Example for benchmark result interpretation

**| Observed peak**:</br>

| Metric | Value |
|--------|------:|
| Peak BusBW | 481.88 GB/s |
| Avg BusBW | 335.26 GB/s |
| GPUs | 8 × H200 |
| NCCL version | 2.18.5 |

**| Behavior**

- Performance saturates at ~1–2 GiB
- Stable plateau from 1G → 16G
- No errors (`#wrong = 0`)

## 6. Message size sweep behavior

Command: `-b 1M -e 16G -f 2`</br>
Generate: `1M → 2M → 4M → ... → 16G`</br>

## 7. Critical Flag Definitions:

|Option|Definition|
|-|-|
-b 1M| Starting message payload size (Minimum Bytes).
-e 16G| Ceiling message payload size (Maximum Bytes).
-f 2| Step factor multiplier used to advance through sizes.
-g 8| GPUs per thread, so per process with the default `-t 1`. The total is processes × threads × `-g`.
-w 5| Number of initial unmeasured warmup iterations per size (default 1).
-i 50| Step in bytes between sizes (`--stepbytes`), used only when no `-f` factor is given; with `-f 2` it has no effect. It is **not** the iteration count: that is `-n` (default 20).

Example: `-n 100` Means</br>
- 100 repetitions per message size
- improves statistical stability
- does NOT increase data size

**| Total operations formula:**</br>
total_calls = message_sizes × iterations × 2</br>
Each size is timed twice, out-of-place and then in-place (the two column groups in the output); warmup (`-w`) and check (`-c`) runs come on top.

## 11. Performance interpretation (H200 NVLink)

**| Observed plateau**:

| Size | BusBW |
|------|------:|
| 1G | ~466 GB/s |
| 2G | ~472 GB/s |
| 4G | ~477 GB/s |
| 8G | ~479 GB/s |
| 16G | ~482 GB/s |

**| Insight**:
- system saturates quickly
- large sizes mainly validate stability, not peak speed