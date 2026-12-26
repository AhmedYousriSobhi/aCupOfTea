<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/benchmarks/">Benchmarks</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/benchmarks/osu">📍 Find in the palace</a></nav>

# OSU Benchmarks, Explained Like You're Debugging Them at 2 AM

<!-- related-block -->
<div class="reading-time">Guide · 6 min read · Updated 16 Dec 2026</div>


Sooner or later a ticket lands that says "network seems slow, can you run OSU?" and the person walks away. This page is what to know before you open a terminal: what OSU measures, which three programs to run, and what order to check things in when the numbers look bad.

What to keep: OSU measures [MPI](/references/glossary?id=mpi "Message Passing Interface: The standard way for processes, on one machine or many, to exchange messages; Open MPI is a common implementation.") over the network, one layer at a time, and one formula explains almost every curve it draws. Everything else is detail.

**Where this page goes:** what OSU is, the three programs, the formula behind every curve, which reference to compare against, how it differs from [NCCL](/references/glossary?id=nccl "NVIDIA Collective Communications Library: The library GPUs use for collective operations such as all-reduce.") and BabelStream, then build, run and a checklist for bad numbers.

---

## What it is

**OSU Micro-Benchmarks measure how well MPI talks over your network. Nothing more, nothing less.**

Not your [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes."). Not your [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU."). Not your storage. Rank 0 sends a message to Rank 1. How long does it take, and how much data flows per second?

## What it does for you

It answers one question you can't answer from the application: *is my slow app slow because of my code or because of my network?* The programs do nothing but send messages back and forth, so if they're slow, the code isn't the reason. It doesn't fix anything. It tells you which layer the problem lives in, the way a stethoscope does.

## How we got here

OSU is **Ohio State University**, specifically its Network-Based Computing Lab, the group behind MVAPICH. People needed that one question answered, so the lab built tiny, boring, single-purpose test programs. Over the years the suite grew to cover MPI collectives, OpenSHMEM, UPC++ and, eventually, GPU buffers via [CUDA](/references/glossary?id=cuda "Compute Unified Device Architecture: NVIDIA's platform and programming model for running general-purpose code on its GPUs.").

---

## The three programs you will actually run

| Program | The question it asks |
|---|---|
| `osu_latency` | How long does one message take to make a round trip? |
| `osu_bw` | How much data can I push through in one direction? |
| `osu_bibw` | What happens when both sides send at the same time? |

Everything else (`osu_allreduce`, `osu_alltoall`, `osu_bcast`, and so on) is a variation on "how fast can a group of ranks coordinate". That matters once you run real distributed training or CFD jobs.

---

## The two formulas

![A straight line of time against message size starting at the fixed cost alpha, with a marker moving along it and a bar showing the time split from almost all alpha for tiny messages to mostly size over bandwidth for huge ones](images/osu-sc-curve.svg ':class=scrolly')

1. One message takes a fixed cost α, plus its size divided by the bandwidth: T(S) = α + S/B.
2. A tiny message: α is almost all of the time. It is latency-bound, however fast the NIC is.
3. In between, a mix of both.
4. A huge message: S/B dominates, so you finally see your real, sustained bandwidth.

**Latency:** send a message, get a reply, divide by two.

```text
one_way_latency = round_trip_time / 2
```

**Bandwidth:** how much data, divided by how long it took.

```text
bandwidth = (message_size × window_size) / elapsed_time
```

And the one equation worth keeping in sight:

```text
T(S) = α + S/B
```

`α` is the fixed overhead per message (the latency). `S/B` is the message size divided by the bandwidth. The same formula, read at the two ends of the size axis, explains almost every OSU curve:

- **Tiny messages:** `α` dominates, so the curve is flat and latency-bound, however fast your NIC is.
- **Huge messages:** `S/B` dominates, so you finally see your real, sustained bandwidth.

That's why a 1-byte message and a 4 MB message tell two different stories about the same network.

---

## Compared to what? There are three kinds of "reference"

This is the part people get wrong constantly: **there is no universal "correct" OSU number.** A 400 Gb/s link doesn't mean you should expect 50 GB/s out of `osu_bw`. Pick which reference you compare against, before you start:

1. **Theoretical hardware limit.** Divide your link speed by 8 to get GB/s, then treat it as a ceiling, not a target.
2. **Known-good baseline.** "This node used to get 48 GB/s, now it gets 45" is a regression, full stop, regardless of theory.
3. **Application requirement.** If your app needs Allreduce under 20 µs and you get 18 µs, you're fine. Nobody cares that it's "only" 90% of theoretical.

Pick one up front, or you'll chase ghosts.

---

## InfiniBand or RoCE: OSU doesn't care

**[RoCE](/references/glossary?id=roce "RDMA over Converged Ethernet: RDMA, where the network card moves data without the CPU, running on Ethernet instead of InfiniBand.")** is [RDMA](/references/glossary?id=rdma "Remote Direct Memory Access: One machine's network card reads or writes another machine's memory by itself, so neither CPU has to copy the data.") over Converged Ethernet. It gives you InfiniBand-style low-latency, kernel-bypass communication (RDMA) over regular Ethernet instead of a dedicated IB fabric. Modern deployments almost always mean **RoCEv2**, which wraps the RDMA traffic in UDP/IP so it can be routed like normal network traffic.

For benchmarking, the point is this: OSU talks to MPI, and MPI picks the transport underneath (UCX, libfabric, whatever). OSU reports what came out the other end.

---

## OSU is not NCCL and not BabelStream

OSU can touch GPU memory, and that confuses people. Same hardware, four different software paths:

| Tool | What it tests | Path |
|---|---|---|
| **BabelStream** | The GPU's own memory bandwidth | GPU compute cores ↔ HBM (never leaves the GPU) |
| **NCCL tests** | NVIDIA's own GPU-to-GPU comms | GPU ↔ NVLink/PCIe/NIC via NCCL |
| **OSU (CPU buffers)** | Your MPI stack over the network | CPU ↔ MPI ↔ NIC ↔ network |
| **OSU (CUDA buffers)** | Your MPI stack's *GPU-aware* comm path | GPU ↔ MPI (GPU-aware) ↔ NIC ↔ network |

Running all four isn't redundant. Each one isolates a different layer, and the layer that fails tells you where to dig:

- BabelStream ✅, NCCL ✅, OSU (CPU) ❌: your GPUs and NCCL are fine, your **MPI setup is broken**.
- BabelStream ✅, OSU (CPU) ✅, NCCL ❌ and OSU (GPU) ❌: the issue is likely **GPU↔NIC topology or GPUDirect RDMA**, not basic networking.

---

## Building it

```bash
module load gcc openmpi                  # the compiler and the MPI to build with
wget <osu-tarball>                       # fetch the source archive
tar xf osu-micro-benchmarks-<version>.tar.gz   # unpack it
cd osu-micro-benchmarks-<version>        # go into the source folder

./configure CC=mpicc CXX=mpicxx --prefix=$HOME/opt/omb   # use the MPI wrappers
make -j && make install                  # build in parallel, then install
export PATH=$HOME/opt/omb/bin:$PATH      # so the programs are found
```

For a GPU (H200-relevant) build, add the CUDA flags:

```bash
./configure CC=mpicc CXX=mpicxx \
  --enable-cuda \
  --with-cuda-include=/usr/local/cuda/include \
  --with-cuda-libpath=/usr/local/cuda/lib64
make -j && make install                  # same build, now with CUDA support
```

**Golden rule:** build OSU against the exact MPI you intend to run in production. A benchmark built against the wrong MPI measures nothing useful.

---

## Running it

```bash
# Basic CPU latency between two ranks, on two different nodes
mpirun -np 2 --host node01,node02 ./osu_latency

# Bandwidth between the same two ranks
mpirun -np 2 --host node01,node02 ./osu_bw

# A collective: Allreduce across 8 ranks
mpirun -np 8 ./osu_allreduce

# GPU-to-GPU (device buffers): needs a CUDA-enabled build and GPU-aware MPI
mpirun -np 2 ./osu_latency D D
```

Watch out: if both ranks land on the same node, you are benchmarking shared memory, not the network. Pin ranks to separate nodes when you test the fabric.

---

## When numbers look bad: a sane order

Don't jump to "the network is broken". Work down the list:

```text
1. Is this actually inter-node?
2. Right MPI, right version?
3. Right transport (UCX/OFI/TCP)?
4. Right NIC selected?
5. Rank placement sane?
6. CPU / NUMA affinity correct?
7. PCIe topology reasonable?
8. Link state / congestion?

If a GPU is involved, also check:
9. GPU-aware MPI actually enabled?
10. GPUDirect RDMA working?
11. GPU ↔ NIC topology favorable? (nvidia-smi topo -m)
```

Nine times out of ten it's #2 through #6, not the fabric.

---

## Takeaway

OSU is a stethoscope, not a scoreboard. It doesn't tell you whether your network is "fast". It tells you how one precisely configured communication path performs, one layer at a time.

So run them separately, not as interchangeable "GPU benchmarks":
- CPU-buffer OSU validates MPI over the network.
- GPU-buffer OSU validates MPI's GPU-aware path.
- BabelStream validates raw [HBM](/references/glossary?id=hbm "High Bandwidth Memory: Stacked memory placed right next to a GPU, giving far more bandwidth than ordinary server memory.") bandwidth.
- NCCL tests validate NVIDIA's own GPU comm stack.

Keep them apart, and when something's slow you'll know which layer to blame instead of guessing.

<!-- related-block -->
<div class="see-also">

**See also**

- [481 GB/s on a 900 GB/s Link: What NCCL's Numbers Really Measure](/fields/benchmarks/nccl.md) — Why an 8×H200 node that shows 481.88 GB/s on a 900 GB/s NVLink is healthy: what NCCL and all-reduce do, ring vs tree, how all_reduce_perf runs, and how to read time, algbw and busbw.
- [STREAM & BabelStream: Measuring the Thing Everyone Forgets to Measure](/fields/benchmarks/stream.md) — Why memory bandwidth deserves a benchmark first, and how to choose and run STREAM, BabelStream or STREAM-GPU, including array sizing on an H200.
- [The HPC Benchmarking Landscape: A Field Guide](/fields/benchmarks/benchmarking-guide.md) — A map of the HPC benchmarks (OSU, STREAM, HPL, NCCL, affinity), the ones not yet covered, a node validation walkthrough and a diagnostic flowchart.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [450 Times Slower Than Its Own Chip: Where Parallelism Lives](/programming/parallel-programming/where-parallelism-lives.md) — The theory before the code - a real 8-core CPU drawn part by part, showing where ILP, SIMD and threads happen and why every core waits on memory.
- [481 GB/s on a 900 GB/s Link: What NCCL's Numbers Really Measure](/fields/benchmarks/nccl.md) — Why an 8×H200 node that shows 481.88 GB/s on a 900 GB/s NVLink is healthy: what NCCL and all-reduce do, ring vs tree, how all_reduce_perf runs, and how to read time, algbw and busbw.
- [RDMA, InfiniBand and GPUDirect: Taking the CPU Out of the Way](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) — Why AI clusters use RDMA fabrics (InfiniBand or RoCE), what kernel bypass and zero-copy mean, and how GPUDirect RDMA and GPUDirect Storage move data straight into GPU memory.
- [The Benchmark That Beat Its Own Peak: ILP, SIMD and Threads, Measured](/programming/parallel-programming/three-kinds-of-parallelism.md) — Where a CPU's FLOPS come from, measured on a real 8-core laptop - instruction-level parallelism, SIMD and threads - with the C code, the machine instructions and the commands to rerun it yourself.
- [The Cluster That Passed Every Test Except the One That Mattered](/fields/devops/kubernetes/nvidia-cluster-readiness-engine.md) — Even when traditional monitoring tools show all GPUs and networks operating normally, subtle bottlenecks—like a single slow GPU or a degraded network link—can silently drag down the performance of an
- [The HPC Benchmarking Landscape: A Field Guide](/fields/benchmarks/benchmarking-guide.md) — A map of the HPC benchmarks (OSU, STREAM, HPL, NCCL, affinity), the ones not yet covered, a node validation walkthrough and a diagnostic flowchart.

</div>
