
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/benchmarks/">Benchmarks</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/benchmarks/nccl">📍 Find in the palace</a></nav>

# 481 GB/s on a 900 GB/s Link: What NCCL's Numbers Really Measure

<!-- related-block -->
<div class="reading-time">Concept · 16 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/distributed-training">distributed-training</a> <a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [Eight GPUs in nvidia-smi, Zero in CUDA: NCCL Failures by Their Symptoms](/fields/benchmarks/nccl-failure-symptoms.md)

</div>


> Selin, her node and her ticket are invented. Every command, flag, output line and number comes from a real NCCL all-reduce benchmark on an 8×H200 NVLink system (NCCL 2.18.5); nccl-tests behaviour was checked against its source ([NVIDIA/nccl-tests](https://github.com/NVIDIA/nccl-tests), `src/common.cu`). When NCCL itself fails, see the companion page, [NCCL failures by their symptoms](/fields/benchmarks/nccl-failure-symptoms.md).

---

## Half of what was promised

**481.88.** That's the best number Selin's acceptance test squeezed out of eight brand-new H200s, and the spec sheet taped next to her monitor says NVLink does **900 GB/s**. By lunch there's a ticket titled *"NVLink running at 53%, vendor call Thursday"*. The GPUs, meanwhile, are doing exactly what they were built to do. They're taking it well.

![Terminal panel. all_reduce_perf ends its sweep at 16 GiB with busbw 481.88 and zero wrong values; the average bus bandwidth is 335.26. A sticky note beside it reads: spec sheet, NVLink 900 GB/s, so 53 percent?](images/nc-ticket.svg)

*The run is clean: zero wrong values, a steady plateau. Only the comparison is new.*

Here is the end of her run, the part everyone reads:

```text
#        size   ...    busbw  #wrong
  17179869184   ...   481.88       0
# Out of bounds values : 0 OK
# Avg bus bandwidth    : 335.26
```

The sweep went from 1 MiB to 16 GiB. From 1 GiB up, `busbw` sat on a flat shelf: about 466, 472, 477, 479 and finally 482 GB/s. Nothing crashed, nothing was wrong, and nothing moved past the 480s however big the message got.

So the node either has a sick fabric or Selin is holding two different "bandwidths" side by side. The ticket assumes the first. To know which, you have to see what NCCL moves, how, and what the test divides by what.

---

## What eight GPUs are doing when they "all-reduce"

### Why training needs this at all

In data-parallel training (PyTorch DDP is the usual one), each [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") computes gradients on its own slice of the batch. Before the next optimizer step, every GPU needs the **sum** (then the average) of all eight sets of gradients. Nobody can move on until everyone has the same numbers.

That exchange is a **collective**: one operation that all the GPUs take part in at once. When models span clusters of H100, H200 or Blackwell GPUs (LLMs, Mixture of Experts), the slow part of a step stops being the math (TFLOPS) and becomes this exchange over the communication fabric. That's why an [HPC](/references/glossary?id=hpc "High-Performance Computing: Using many machines together, usually through a scheduler such as Slurm, to solve problems one computer cannot.") performance engineer measures it before anything else.

<details class="callout note hint">
<summary>Quick hint: what is a collective, and what is a rank?</summary>

A **<span class="echo" tabindex="0" data-echo="a communication step that every participant joins, like everyone adds up their arrays and everyone gets the total">collective</span>** is a communication step that every participant joins, like "everyone add up your arrays and everyone get the total". A **rank** is one participant: usually one process, numbered 0, 1, 2 and so on. In GPU jobs, one <span class="echo" tabindex="0" data-echo="one participant, usually one process numbered 0, 1, 2 and so on; in GPU jobs one rank usually drives one GPU">rank</span> usually drives one GPU.

</details>

### NCCL, the library that does the exchange

NCCL (pronounced "Nickel", NVIDIA <span class="echo" tabindex="0" data-echo="a communication step that every participant joins, like everyone adds up their arrays and everyone gets the total">Collective</span> Communications Library) is a stand-alone library of these collective operations, built for NVIDIA GPUs and aware of how they are wired. Its code is at [NVIDIA/nccl](https://github.com/NVIDIA/nccl.git); the benchmark Selin ran comes from [NVIDIA/nccl-tests](https://github.com/NVIDIA/nccl-tests.git).

Scientific HPC traditionally does this with [MPI](/references/glossary?id=mpi "Message Passing Interface: The standard way for processes, on one machine or many, to exchange messages; Open MPI is a common implementation.") (Message Passing Interface), running on the host [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU."). A plain MPI build moves host buffers, so GPU data first has to be copied to host memory (RAM); a CUDA-aware MPI can take GPU buffers directly (the [OSU page](/fields/benchmarks/osu.md) tests that path), but it is a general-purpose library, not one built around GPU <span class="echo" tabindex="0" data-echo="a communication step that every participant joins, like everyone adds up their arrays and everyone gets the total">collectives</span>.

NCCL is essentially "MPI for GPUs", written to keep the CPU out of the data path wherever it can. It detects the hardware topology and takes the fastest path it finds:

- **Inside a node:** direct GPU-to-GPU copies over NVLink and NVSwitches.
- **Across nodes:** GPUDirect [RDMA](/references/glossary?id=rdma "Remote Direct Memory Access: One machine's network card reads or writes another machine's memory by itself, so neither CPU has to copy the data.") over InfiniBand (or [RoCE](/references/glossary?id=roce "RDMA over Converged Ethernet: RDMA, where the network card moves data without the CPU, running on Ethernet instead of InfiniBand.")), from one GPU's memory straight into another node's GPU memory, without passing through either host.

<details class="callout note hint">
<summary>Quick hint: NVLink, NVSwitch and HBM</summary>

**NVLink** is NVIDIA's direct GPU-to-GPU connection, much faster than PCIe. On an 8-GPU HGX/DGX board, every GPU's NVLinks go into **NVSwitch** chips, so any GPU can reach any other at full speed. **[HBM](/references/glossary?id=hbm "High Bandwidth Memory: Stacked memory placed right next to a GPU, giving far more bandwidth than ordinary server memory.")** (HBM3e on the H200) is the GPU's own memory, stacked next to the chip.

</details>

### The four collectives that matter in training

| Collective | What happens | Where training uses it |
|---|---|---|
| **AllReduce** | Every GPU contributes an array; the arrays are combined (usually summed) and the exact global result goes back to every GPU. | Data parallelism (DDP): average the gradients after the backward pass, before the optimizer step. |
| **AllGather** | Every GPU starts with a small piece and sends it to all others; every GPU ends with all the pieces, in order. | Fully Sharded Data Parallel (FSDP) or DeepSpeed ZeRO-3: a layer's weights, sharded across GPUs, are gathered just before it runs. |
| **ReduceScatter** | The reverse of AllGather: every GPU starts with a large array, the arrays are reduced, and each GPU gets an equal slice of the result. | FSDP/ZeRO backward passes: gradients are averaged and immediately split across devices to save memory. |
| **AllToAll** | A personalized matrix transpose: every GPU sends a different block to every other GPU. | Mixture of Experts (MoE): tokens are routed to the GPUs holding their "expert". |

Selin's test is the first row. Keep its shape in mind: everyone sends, everyone receives, everyone ends identical.

**Holds so far:** all-reduce = every GPU's array summed, and the sum handed back to every GPU.

---

## Two ways to pass the numbers around

### Ring: everybody talks to one neighbour

For large messages NCCL builds a logical, one-way **ring** through all the GPUs. Each GPU only sends to its downstream neighbour and only receives from its upstream one. All links carry traffic at the same time, which is why rings get the most bandwidth out of the fabric.

The price is latency: a piece of data needs N−1 hops to get around the ring, and N grows with the job.

An all-reduce on a ring runs in two phases:

1. **Reduce-scatter.** Each GPU's array is cut into N chunks. Chunks travel around the ring, being added at each stop, until every GPU holds one chunk of the fully summed result.
2. **All-gather.** Those finished chunks travel around once more, so every GPU ends with the complete, identical result.

![Terminal sketch. Eight GPUs in a ring, each sending to its neighbour. Phase 1 reduce-scatter: each GPU ends with one summed chunk. Phase 2 all-gather: the chunks go round again. A note: each GPU sends 2 times (8 minus 1) over 8 of its buffer, that is 1.75 times the buffer.](images/nc-ring.svg)

*Each GPU sends 1.75 times its own buffer in an 8-GPU all-reduce: that number comes back when the test computes busbw.*

Count what one GPU sends: in each phase it passes on N−1 chunks of size S/N, so over both phases it sends 2·(N−1)/N·S. For N = 8, that is **1.75 times** its buffer. Hold on to that factor.

### Tree: fewer hops for small messages

For small messages NCCL builds a **double binary tree** across the nodes. The number of hops then grows like log2 N instead of N, so small synchronization messages and small gradient chunks finish quickly.

### When the switch does the sum

So far the GPUs' own streaming multiprocessors (SMs) do the additions. Two hardware features move that work into the network:

- **InfiniBand SHARP** (Scalable Hierarchical Aggregation and Reduction Protocol): the InfiniBand switches add up the data packet by packet, inside their chips, as it flies through.
- **NVLink SHARP (NVLS):** on Hopper and Blackwell nodes the NVSwitches inside the chassis have their own reduction engines. The GPUs drop their arrays into the switch, the switch does the addition in flight and returns the result. That frees the GPU cores and saves interconnect bandwidth. With NVLS active on an H200 node, the reduction work goes to the switches instead of a ring.

**Holds so far:** a ring makes each of 8 GPUs send 1.75× its buffer; NVLS can let the switch do the sum instead.

---

## One run, from `mpirun` to the result line

### The launch

Selin starts one process per GPU:

```bash
mpirun -np 8 ./all_reduce_perf -b 1M -e 16G -f 2 -g 1
```

`-np 8` gives eight <span class="echo" tabindex="0" data-echo="one participant, usually one process numbered 0, 1, 2 and so on; in GPU jobs one rank usually drives one GPU">ranks</span>, and `-g 1` gives each rank one GPU: rank 0 drives GPU 0, rank 1 drives GPU 1, and so on. This is how PyTorch DDP, Megatron-LM and DeepSpeed run too, so it is the standard way to benchmark NCCL. Get `-np` and `-g` wrong and the job doesn't run at all (the [failures page](/fields/benchmarks/nccl-failure-symptoms.md?id=a-copy-paste-that-asks-for-64-gpus) has that case).

What happens between that line and the first result row:

| Step | Layer | What happens |
|---|---|---|
| 1 | Orchestration (`srun` / `mpirun`) | The workload manager (Slurm via `srun`) or the process manager (`mpirun`) allocates the resources, passes the environment and starts the parallel OS processes. |
| 2 | Process mapping | Each process gets a global rank and a local rank (its number on this node). |
| 3 | Binding and CUDA context | Each process picks its one GPU (from its local rank, or from variables such as `CUDA_VISIBLE_DEVICES`) and creates its CUDA context there: GPU0:Rank0, GPU1:Rank1, and so on. |
| 4 | Fabric discovery | NCCL starts and maps the hardware paths, the same picture `nvidia-smi topo -m` shows: NVLink and NVSwitch, PCIe switches, or InfiniBand/RoCE with GPUDirect RDMA. With `NCCL_DEBUG=INFO` exported, this is where its log lines appear. |
| 5 | Ring or tree | NCCL builds its transport graph from that map: rings for large all-reduce messages, trees for small ones. |
| 6 | The reduction | Reduce-scatter, then all-gather (or the NVSwitch reduction engines when NVLS is active). |
| 7 | Results | The test runs its iterations, checks the data (`#wrong` = 0), takes the timings, applies the collective's factor and prints a row: size, time (us), algbw, busbw. |

### Eight processes, one operation

All eight processes start together: the MPI launcher (`orterun` or `prterun`) forks them, Linux schedules them on separate CPU cores, and they run in parallel, not <span class="echo" tabindex="0" data-echo="one participant, usually one process numbered 0, 1, 2 and so on; in GPU jobs one rank usually drives one GPU">rank</span> by rank. They are not eight tests: they are eight parts of one <span class="echo" tabindex="0" data-echo="a communication step that every participant joins, like everyone adds up their arrays and everyone gets the total">collective</span>, which only finishes when all of them have done their share.

They don't trip over each other because each owns its own GPU. When GPU 0 sends a block to GPU 1, a copy engine writes it straight into GPU 1's HBM3e over NVLink (peer-to-peer DMA). On Selin's node `nvidia-smi topo -m` shows `NV18` between every pair: 18 NVLinks per GPU, through the NVSwitches, so GPU 0 can talk to GPU 1 while GPU 2 talks to GPU 3 on separate lanes.

<details class="callout note hint">
<summary>Quick hint: what does NV18 mean?</summary>

In `nvidia-smi topo -m`, an entry like `NV18` between two GPUs means they are connected through 18 NVLinks. A `SYS` or `PHB` entry would mean traffic has to cross PCIe and the CPU instead.

</details>

And if <span class="echo" tabindex="0" data-echo="one participant, usually one process numbered 0, 1, 2 and so on; in GPU jobs one rank usually drives one GPU">rank</span> 0 finishes its CPU work a few microseconds before rank 7? Nothing breaks, because the CPUs don't move the data. Each CPU process only queues a kernel launch on its GPU's work queue (a [CUDA](/references/glossary?id=cuda "Compute Unified Device Architecture: NVIDIA's platform and programming model for running general-purpose code on its GPUs.") stream) and moves on. The GPUs then wait for each other in hardware: GPU 1 doesn't read from GPU 0's memory until GPU 0 raises a flag saying its buffer is ready.

```text
[Launcher] -> srun / mpirun -np 8 ./all_reduce_perf -g 1
                 │
                 ├──► Launches Process 0 (Rank 0) ──► Controls GPU 0 (3 × 16 GiB)     ──┐
                 ├──► Launches Process 1 (Rank 1) ──► Controls GPU 1 (3 × 16 GiB)     ──┼──► Simultaneous
                 │                                                                      │    execution
                 └──► Launches Process 7 (Rank 7) ──► Controls GPU 7 (3 × 16 GiB)     ──┘
                                                                │
                                                 [NVLink Interconnect Layer]
                                       Data flows simultaneously across parallel NV18 links
                                          coordinated by hardware readiness flags.
```

### What each GPU holds

The size you give is **per GPU (per rank)**, not for the whole system: each GPU allocates and all-reduces a buffer of size S, many times over.

| Setting | Meaning |
|---|---|
| `-b 1G -g 8` | 1 GiB per GPU × 8 GPUs = 8 GiB total |
| `-b 8G -g 8` | 8 GiB per GPU × 8 GPUs = 64 GiB total |

And each GPU holds more than one buffer. With `-e 16G`, every rank allocates a send buffer and a receive buffer of 16 GiB each, plus a third 16 GiB buffer for the correctness check, which is on by default (`-c 1`). That is about 48 GiB per GPU (32 GiB with `-c 0`) and 8×48 GiB = 384 GiB across the node.

An H200 has 141 GB of HBM3e, so that fits, and every GPU has its own pool, so the ranks can't interfere. If the buffers didn't fit, nccl-tests would shrink the largest size itself and print `Reducing maxBytes to ... due to memory limitation`. There is no out-of-memory crash to fear here.

**Holds so far:** sizes are per GPU; each GPU holds send, receive and check buffers; eight processes run one collective together.

---

## Reading one result line

### Out-of-place and in-place

Each size is timed twice, which is why every output row has two groups of columns:

- **Out-of-place:** input buffer ≠ output buffer (`sendbuf → recvbuf`). Safer, uses slightly more memory.
- **In-place:** input buffer == output buffer (`buf → buf`, overwritten). Saves memory, and may slightly change the kernel's behaviour.

### Three numbers per group

| Column | What it is |
|---|---|
| `time` (us) | The time of one operation, averaged over the timed iterations (`-n`) and then averaged across all ranks (the default `-a 1`; `-a 0` reports rank 0, `-a 2` the minimum, `-a 3` the maximum). On a healthy node the ranks finish almost together, so the choice barely matters; `-a 3` shows the slowest worker. |
| `algbw` | Algorithm bandwidth: the size of the user's buffer divided by that time. |
| `busbw` | Bus bandwidth: algbw multiplied by the collective's factor. For all-reduce the factor is 2·(n−1)/n, **1.75 for 8 GPUs**: exactly what each GPU sends in a ring. |

So `busbw` answers "how fast did each GPU's links carry traffic?", whatever the number of GPUs. That makes it the number to compare between systems. It is one snapshot of the whole 8-GPU fabric moving that block, computed from the rank-averaged time: not eight GPU speeds added up, and not a per-GPU breakdown.

### The sweep and its flags

`-b 1M -e 16G -f 2` makes nccl-tests double the size each step: `1M → 2M → 4M → ... → 16G`.

| Option | What it does |
|---|---|
| `-b 1M` | Smallest message size (minimum bytes). |
| `-e 16G` | Largest message size (maximum bytes), per GPU. |
| `-f 2` | Multiply the size by this factor at each step. |
| `-g 8` | GPUs per thread, so per process with the default `-t 1`. The total is processes × threads × `-g`. |
| `-w 5` | Warmup iterations per size, not timed (default 1). |
| `-i 50` | Step in bytes between sizes (`--stepbytes`), used only when no `-f` factor is given; with `-f 2` it has no effect. It is **not** the iteration count: that is `-n` (default 20). |
| `-n 100` | 100 timed repetitions per size: steadier numbers, the same data size. |

Every size runs `-n` times, out-of-place and then in-place, so the timed calls are:

```text
total_calls = message_sizes × iterations × 2
```

Warmup (`-w`) and check (`-c`) runs come on top.

<details class="callout tip hint ari">
<summary>Ari's rule: compare busbw with busbw, never with the link's headline number</summary>

`busbw` is already scaled to "what each GPU's links carried". Put it next to another `busbw`, or next to the typical range for that system, not next to a spec-sheet total.

</details>

**Holds so far:** busbw = algbw × 1.75 on 8 GPUs, the traffic per GPU; the sweep doubles sizes and times each twice.

---

## The 900 that was never a fair fight

NVLink 4.0, on the H100 and H200, is rated at about **900 GB/s per GPU, bidirectional**: 18 links, with traffic counted in both directions at once. That's the hardware peak, the number on the spec sheet.

`busbw` is something else: a figure derived from a collective's timing, counting the traffic one way. Measured against the one-way capacity, about 450 GB/s, Selin's 481.88 isn't 53% of anything. A typical HGX H100/H200 8-GPU node gives **about 450–500 GB/s busbw**, and hers lands inside that range.

![Terminal bar chart. busbw for sizes 1G to 16G: 466, 472, 477, 479, 482 GB/s, flat. A dashed line marks the typical HGX range 450 to 500 GB/s, and the bars reach into it. A line below: NVLink 900 GB/s counts both directions, one way is about 450. Ari's tip: compare busbw with the typical range, not with 900.](images/nc-plateau.svg)

*The plateau sits inside the typical range from 1 GiB on; 900 counts both directions and was never the target.*

Her full result:

| Metric | Value |
|---|---:|
| Peak BusBW | 481.88 GB/s |
| Avg BusBW | 335.26 GB/s |
| GPUs | 8 × H200 |
| NCCL version | 2.18.5 |

| Size | BusBW |
|---|---:|
| 1G | ~466 GB/s |
| 2G | ~472 GB/s |
| 4G | ~477 GB/s |
| 8G | ~479 GB/s |
| 16G | ~482 GB/s |

Three things say "healthy":

- **It saturates early.** By about 1–2 GiB the fabric is full; the larger sizes mainly confirm it stays steady, they don't find more speed.
- **It's stable** from 1G to 16G, with `#wrong = 0` throughout.
- **The average is lower on purpose.** 335.26 averages every size, including the small ones where latency, not bandwidth, sets the time. Compare peaks with peaks.

And 481.88 is above even the one-way 450, so busbw isn't a link-utilisation percentage at all. One likely reason, not verified here: with NVLS the <span class="echo" tabindex="0" data-echo="chips that every GPU&#x27;s NVLinks go into, so any GPU can reach any other at full speed">NVSwitch</span> does the sum, so the GPUs move less data than a ring would, while busbw still applies the ring's 1.75.

---

## Thursday's call, cancelled

Selin closes the ticket with one line: *"busbw 481.88 GB/s on 8×H200 is inside the 450–500 GB/s typical range; 900 GB/s is the bidirectional NVLink total, not a busbw target."* The vendor call becomes a calendar gap. The GPUs keep taking it well.

The node didn't change between the ticket and its closing. Only the yardstick did: `busbw` against `busbw`, one direction against one direction.

---

## Never again...

- **Compare like with like.** `busbw` with another system's `busbw` or with the typical 450–500 GB/s for an HGX H100/H200 8-GPU node; never with the 900 GB/s bidirectional NVLink figure.
- **Read the peak and the plateau, not the average.** The average includes small sizes where latency dominates.
- **Launch one rank per GPU:** `mpirun -np 8 ./all_reduce_perf -g 1`. For a single-process test, one process drives all eight GPUs: `mpirun -np 1 ./all_reduce_perf -g 8`.
- **Check `#wrong`** before trusting any bandwidth: a fast wrong answer is still wrong.
- **Iterations are `-n`, not `-i`.**

**Next:** and when the numbers don't come at all, or come in far too low? [NCCL failures by their symptoms](/fields/benchmarks/nccl-failure-symptoms.md).

---

## 📜 The Scroll (keep this)

```text
all-reduce        every GPU's array summed, result on every GPU (DDP gradients)
ring              large messages, all links busy, N-1 hops; reduce-scatter then all-gather
tree              small messages, log2 N hops (double binary tree across nodes)
NVLS / SHARP      the switch does the sum (NVSwitch in the node, InfiniBand switches across)
launch            mpirun -np 8 ./all_reduce_perf -b 1M -e 16G -f 2 -g 1
sizes             per GPU; -e 16G = ~48 GiB per GPU (send + recv + check), 32 with -c 0
time              per-op mean, averaged across ranks (-a 1); -a 3 = slowest rank
algbw             size / time
busbw             algbw x 2(n-1)/n = x 1.75 on 8 GPUs; compare this one
H200 8-GPU        ~450-500 GB/s busbw is normal; 900 GB/s is NVLink both directions
flags             -n iterations (20), -w warmup (1), -i step bytes, -g GPUs per thread
calls             sizes x iterations x 2 (out-of-place, in-place)
```

---

## References

- [NVIDIA/nccl](https://github.com/NVIDIA/nccl.git): the NCCL library.
- [NVIDIA/nccl-tests](https://github.com/NVIDIA/nccl-tests.git): `all_reduce_perf`, its flags (README) and its timing, buffers and GPU selection (`src/common.cu`, `src/all_reduce.cu`).
- [NCCL failures by their symptoms](/fields/benchmarks/nccl-failure-symptoms.md): the companion page.

<!-- related-block -->
<div class="see-also">

**See also**

- [Core AI Infrastructure Concepts: A Map](/business/hpc-industry/ai-infrastructure-core-concepts.md) — Six concepts every AI-infrastructure engineer gets asked about, each fact-checked with a 30-second answer and a pointer to where to go deeper.
- [OSU Benchmarks, Explained Like You're Debugging Them at 2 AM](/fields/benchmarks/osu.md) — What the OSU Micro-Benchmarks measure, the three that matter, how to build and run them, and a sane order for diagnosing slow network numbers.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- [Two Workers, One Job, Done Twice: What PyTorch DDP Leaves to You](/fields/libraries-frameworks-containers/102-pytorch-ddp.md) — Omar adds a second training process and gets a slower epoch: 6.0 seconds instead of 4.9. What DistributedDataParallel does, what it never said it would do, and the one line he forgot.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [450 Times Slower Than Its Own Chip: Where Parallelism Lives](/programming/parallel-programming/where-parallelism-lives.md) — The theory before the code - a real 8-core CPU drawn part by part, showing where ILP, SIMD and threads happen and why every core waits on memory.
- [Eight GPUs in nvidia-smi, Zero in CUDA: NCCL Failures by Their Symptoms](/fields/benchmarks/nccl-failure-symptoms.md) — NCCL failures by what you see: error 802 from a missing NVSwitch fabric, a launch asking for 64 GPUs, slow traffic between nodes without GPUDirect RDMA, and the NCCL_DEBUG log.
- [Glossary](/references/glossary.md) — Short definitions of the acronyms used across the pages (GPU, MPI, NUMA, RDMA, QoS and more), each with a pointer to the page that explains it properly.
- [RDMA, InfiniBand and GPUDirect: Taking the CPU Out of the Way](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) — Why AI clusters use RDMA fabrics (InfiniBand or RoCE), what kernel bypass and zero-copy mean, and how GPUDirect RDMA and GPUDirect Storage move data straight into GPU memory.
- [The Benchmark That Beat Its Own Peak: ILP, SIMD and Threads, Measured](/programming/parallel-programming/three-kinds-of-parallelism.md) — Where a CPU's FLOPS come from, measured on a real 8-core laptop - instruction-level parallelism, SIMD and threads - with the C code, the machine instructions and the commands to rerun it yourself.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The HPC Benchmarking Landscape: A Field Guide](/fields/benchmarks/benchmarking-guide.md) — A map of the HPC benchmarks (OSU, STREAM, HPL, NCCL, affinity), the ones not yet covered, a node validation walkthrough and a diagnostic flowchart.
- [The Job Execution Journey: From `kubectl apply` to the First All-Reduce](/fields/devops/kubernetes/job-execution-journey.md) — From kubectl apply to the first NCCL all-reduce of an 8-GPU job, via the API server, Kueue, operators, scheduler, device plugin, runtime and Multus.
- and 3 more

</div>
