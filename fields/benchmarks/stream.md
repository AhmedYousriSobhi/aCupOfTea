<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/benchmarks/">Benchmarks</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/benchmarks/stream">📍 Find in the palace</a></nav>

# STREAM & BabelStream: Measuring the Thing Everyone Forgets to Measure

<!-- related-block -->
<div class="reading-time">6 min read · Updated 16 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [The Benchmark That Beat Its Own Peak: ILP, SIMD and Threads, Measured](/programming/parallel-programming/three-kinds-of-parallelism.md)

</div>


> **What you get here:** the one benchmark that tells you how fast a node can *feed* its processors, which of the three STREAM tools to pick, and the sum that sizes the test on an H200. Keep one idea: pick the tool by what you need to compare, then size the arrays so you measure memory and not cache.

**Where this page goes:** what STREAM measures, then three tools (1 classic [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU."), 2 BabelStream for GPUs, 3 NVIDIA's vendor binary), with one sum for sizing the arrays on an H200 and a cheat sheet at the end.

---

## What it is

A processor does arithmetic on numbers. The numbers live in memory. So before a single multiplication happens, the bytes have to travel from memory to the core, and that trip has a speed limit.

STREAM measures that limit. It does almost no math on purpose. It copies, scales and adds big arrays and counts how many bytes per second moved. The answer to one question:

> **"How many bytes per second can I actually move between memory and compute, before I even start doing math on them?"**

## What it does for you

You run it first, before the glamorous benchmarks. HPL tells you how fast the node computes. OSU and [NCCL](/references/glossary?id=nccl "NVIDIA Collective Communications Library: The library GPUs use for collective operations such as all-reduce.") tell you how fast nodes talk. STREAM tells you how fast the node eats. Picture a pipe: STREAM measures its width before you turn on the faucet (HPL) or open both ends at once (OSU, NCCL).

Why first? Because the symptom looks the same from the outside. A [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") with monster TFLOPS and a starved memory pipe sits idle waiting for bytes, and your HPL number comes out low. Without a STREAM result you can't say whether that low number is a compute problem or a memory problem. With one, you can.

## How we got here

Compute got the glory, so compute got the benchmark (HPL). Communication got the debugging attention, so it got OSU and NCCL. Memory bandwidth quietly decides how fast everything else runs, and almost nobody measured it first. STREAM is the small, unglamorous tool that fills that gap.

---

## Three tools, one decision

There isn't just one STREAM anymore, there are three, and the wrong one for your hardware wastes a benchmarking cycle. Here is the table you'll use to pick:

| | [jeffhammond/STREAM](https://github.com/jeffhammond/STREAM) | `stream-gpu-test` | [BabelStream](https://github.com/UoB-HPC/BabelStream) |
|---|---|---|---|
| 🎯 **Target** | CPUs (multi-core) | NVIDIA GPUs (+ Grace CPU) | Cross-platform GPUs & CPUs |
| 📦 **Source** | Open (C / Fortran) | Closed, precompiled vendor binary | Open (C++, multi-backend) |
| 🧠 **Memory model** | Static/global, compile-time sized | Native CUDA device memory | Dynamic heap, runtime sized |
| ✅ **Best for** | Baseline x86/ARM CPU validation | Strict vendor-grade NVIDIA node validation (H100/H200) | Cross-vendor comparisons: NVIDIA vs AMD MI300X, CUDA vs SYCL |

**Rule of thumb:**
- Validating a shiny new H200 node against NVIDIA's own numbers: `stream-gpu-test`.
- Comparing your GPU choice across vendors or backends: BabelStream.
- Just want a CPU sanity check: the original STREAM.

Now one tool at a time.

---

## 1. Classic STREAM (CPU)

*Tool 1 of 3. Next: BabelStream, where one setting matters most.*

This is the original. Four dead-simple kernels run over large, statically sized arrays: `Copy`, `Scale`, `Add`, `Triad`. Each is timed and turned into GB/s. No GPUs, no fancy allocators, just how fast one CPU socket moves data.

Every other memory-bandwidth tool gets compared against it. It's also the right first move on a new CPU node before you touch HPL, because a memory-starved node caps your HPL efficiency no matter how good your BLAS library is.

Where does the number go next? To the GPU, where one setting decides whether you measured memory or cache.

---

## 2. BabelStream (the GPU workhorse)

*Tool 2 of 3. Next: the vendor binary.*

BabelStream hangs on one setting: **`arraysize`**. Get it wrong and your "memory benchmark" is secretly measuring cache instead of [HBM](/references/glossary?id=hbm "High Bandwidth Memory: Stacked memory placed right next to a GPU, giving far more bandwidth than ordinary server memory.") (the GPU's own memory).

> [!IMPORTANT]
> `arraysize` does **not** feed into the theoretical bandwidth formula. It only makes sure of three things:
> 1. The arrays actually fit in GPU memory.
> 2. The dataset is big enough to blow past cache effects and timing noise.
> 3. The kernel runs *long enough* to give a clean, stable measurement.

### Walking through the sum

Say you set this:

```text
arraysize = 2048 * 1024 * 1024   # elements per array
# N = 2,147,483,648 elements
```

For double precision, one element is `sizeof(double) = 8 bytes`, so one array weighs:

$$\text{Each array} = N \times 8 = 17{,}179{,}869{,}184 \text{ bytes} \approx 16\ \text{GB}$$

BabelStream allocates **three** vectors, `a[N]`, `b[N]`, `c[N]`, so the total is:

$$\text{Total memory} = 3 \times N \times 8 = 3 \times 16 = 48\ \text{GB per GPU}$$

That's the whole mechanism: elements times 8 bytes, times 3 arrays. Keep that, you'll reuse it right below.

### Choosing arraysize on an H200

![Three arrays growing inside the 140.4 GB of an H200: too small and you measure cache, past the cache you measure HBM, and past 80% there is no headroom](images/stream-sc-array.svg ':class=scrolly')

1. The H200 has 140.4 GB usable, and BabelStream puts three arrays in it: a, b and c.
2. Too small, and the arrays fit in cache: you'd measure the cache, not HBM.
3. Past the cache you measure HBM. N = 2³¹ gives 48 GB, and the rounded-down power of two gives about 96 GB.
4. 80%, which is 112.32 GB, is the ceiling. Beyond it nothing is left for the runtime, the [CUDA](/references/glossary?id=cuda "Compute Unified Device Architecture: NVIDIA's platform and programming model for running general-purpose code on its GPUs.") context and the driver.

Common wisdom: aim at **50-80% of usable GPU memory** and no more. The rest is headroom for the runtime, the CUDA context and the driver.

An H200 has 140.4 GB usable. Aim at 80% and you get:

$$140.4 \times 0.80 = 112.32\ \text{GB available for the three arrays}$$

Divide that by the three arrays and 8 bytes per element and you get the element count:

$$N = \frac{112.32 \times 2^{30}}{3 \times 8} \approx 5.025 \times 10^9 \text{ elements}$$

So a reasonable H200 test lands near this:

```text
arraysize ≈ 5,000,000,000
```

**Power-of-two cleanup.** Since N ≈ 5.025 × 10⁹ ≈ 4792.32 × 1024², round it down to a power of two (2³²):

```text
4096 * 1024 * 1024 = 4,294,967,296 elements  # the rounded-down N
# about 96 GB of array storage per GPU
```

> [!TIP]
> Pushing toward the full 5×10⁹ elements is fine if you want maximum memory occupancy. But once you're comfortably past the cache hierarchy, extra size mostly burns runtime without moving the measured bandwidth.

---

## 3. STREAM-GPU (the vendor-strict version)

*Tool 3 of 3, the last. Then the cheat sheet.*

This one is NVIDIA's own `stream-gpu-test` script, shipped inside `nvcr.io/nvidia/hpc-benchmarks_26.02.sif`. BabelStream is something you tune yourself. This is the closed, pre-tuned binary NVIDIA uses for its own acceptance testing.

Use it when you need numbers that compare directly with vendor-published specs. Don't use it when you want flexibility.

---

## Keep this

```text
Need a CPU baseline?             → jeffhammond/STREAM
Need cross-vendor GPU numbers?   → BabelStream (tune arraysize to ~80% mem)
Need NVIDIA-official H100/H200
numbers to match a spec sheet?   → stream-gpu-test (vendor binary)
```

**One-line sizing formula for BabelStream:**

$$N = \frac{(\text{usable GPU memory}) \times \text{target\%} \times 2^{30}}{3 \times \text{bytes per element}}$$

**Takeaway:** run STREAM before your compute-bound benchmarks (HPL), so you know going in whether a low GFLOPS number is a compute problem or a memory-starved GPU problem.

<!-- related-block -->
<div class="see-also">

**See also**

- [OSU Benchmarks, Explained Like You're Debugging Them at 2 AM](/fields/benchmarks/osu.md) — What the OSU Micro-Benchmarks measure, the three that matter, how to build and run them, and a sane order for diagnosing slow network numbers.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [450 Times Slower Than Its Own Chip: Where Parallelism Lives](/programming/parallel-programming/where-parallelism-lives.md) — The theory before the code - a real 8-core CPU drawn part by part, showing where ILP, SIMD and threads happen and why every core waits on memory.
- [The Benchmark That Beat Its Own Peak: ILP, SIMD and Threads, Measured](/programming/parallel-programming/three-kinds-of-parallelism.md) — Where a CPU's FLOPS come from, measured on a real 8-core laptop - instruction-level parallelism, SIMD and threads - with the C code, the machine instructions and the commands to rerun it yourself.
- [The HPC Benchmarking Landscape: A Field Guide](/fields/benchmarks/benchmarking-guide.md) — A map of the HPC benchmarks (OSU, STREAM, HPL, NCCL, affinity), the ones not yet covered, a node validation walkthrough and a diagnostic flowchart.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
