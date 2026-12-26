<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/benchmarks/">Benchmarks</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/benchmarks/hpl">📍 Find in the palace</a></nav>

# HPL: The Benchmark That Built the TOP500 (and Why Your GFLOPS Number Lies a Little)

<!-- related-block -->
<div class="reading-time">14 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [The Benchmark That Beat Its Own Peak: ILP, SIMD and Threads, Measured](/programming/parallel-programming/three-kinds-of-parallelism.md)  ·  **Read next:** [Why Does Intel's HPL Binary Beat Netlib by 60% — Then Suddenly Not?](/fields/benchmarks/hpl-cpu-comparison.md)

</div>


> HPL is the benchmark everyone's heard of and almost nobody fully understands. This page goes from "what is DGEMM" to "why is my node only getting 80% of theoretical peak", the way I think about it when a job finishes and the number on screen isn't the one I expected. The one thing to keep: the number you get (Rmax) is always smaller than the number on paper (Rpeak), and the rest of the page explains the gap.

**Where this page goes:** Part 1 is the software side of the gap (<span class="echo" tabindex="0" data-echo="double-precision general matrix multiply; it eats 95 to 99 percent of HPL&#x27;s runtime">DGEMM</span>, the grid, rank placement). Part 2 is the silicon side (what <span class="echo" tabindex="0" data-echo="theoretical peak performance: what the silicon could do on paper, a product you compute">Rpeak</span> is, and the clock trap). Part 3 is what changes when the work moves to a [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.").

---

## Part 1: What HPL Actually Measures

**HPL (High-Performance Linpack)** is a program that solves one big dense system of linear equations and reports how many floating-point operations per second it managed. That is all it does. The same workload has produced the TOP500 list for three decades, which is why one number from it can be compared across every machine on the list.

It prints two numbers you'll always see:

| Metric | Meaning |
|---|---|
| **Rpeak** | Theoretical peak performance: what the silicon *could* do on paper |
| **Rmax**  | What HPL actually measured: what the silicon *did* do |

Everything below is an exercise in explaining the gap between those two numbers. Part 1 is the software side of the gap, Part 2 is the silicon side, and Part 3 is what changes when the work moves to a GPU.

### The core kernel: DGEMM

`DGEMM` = **D**ouble-precision **GE**neral **M**atrix **M**ultiply:

$$C = \alpha \cdot A \cdot B + \beta \cdot C$$

This one operation eats **95–99% of HPL's total runtime**. Everything else, [MPI](/references/glossary?id=mpi "Message Passing Interface: The standard way for processes, on one machine or many, to exchange messages; Open MPI is a common implementation."), orchestration, I/O, is rounding error by comparison. So when HPL is slow, the question is almost always "is <span class="echo" tabindex="0" data-echo="double-precision general matrix multiply; it eats 95 to 99 percent of HPL&#x27;s runtime">DGEMM</span> slow?".

Plain words first. <span class="echo" tabindex="0" data-echo="double-precision general matrix multiply; it eats 95 to 99 percent of HPL&#x27;s runtime">DGEMM</span> multiplies two big grids of numbers and adds the result into a third. A big grid is a lot of arithmetic, and how fast a [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") does it depends on how well the code uses the machine.

When people say "MKL <span class="echo" tabindex="0" data-echo="double-precision general matrix multiply; it eats 95 to 99 percent of HPL&#x27;s runtime">DGEMM</span>", they mean Intel's hand-optimized implementation from oneAPI MKL. It makes the multiplication fast with four tricks. Here they are one at a time. Keep reading: the picture stays in view and changes with each step. You'll meet all four again on this page:

**1 of 4 · Multithreaded matrix multiplication.**

![Four cores fill one result grid at once, while one core fills the same grid in turn](images/hpl-sc-threads.svg ':class=scrolly')

1. Cut the result grid into four parts.
2. Four cores each take one part and start together. That's the left grid, all four quarters filling at once.
3. Now hand the same job to one core. The right grid fills quarter by quarter, and when the left side says done it has only just finished its first.
4. Same work, same four parts. Only who does them changed.

**2 of 4 · Cache blocking.**

![Without blocking every multiply makes a long trip from memory; with cache blocking one trip brings a tile into the cache and many short trips reuse it](images/hpl-sc-cache.svg ':class=scrolly')

1. Memory is slow, and the CPU's cache is small and fast.
2. Top row: every multiply sends a dot the whole way from memory to the core, and each long trip is a wait.
3. Bottom row: one small tile makes the trip into the cache, once.
4. After that the core takes from the cache, and the short green trips repeat until the tile is used up. Same multiplications, far fewer long trips.

**3 of 4 · [SIMD](/references/glossary?id=simd "Single Instruction, Multiple Data: An instruction that applies one operation to every value in a wide register.") vectorization (AVX2/AVX-512, depending on CPU).**

![Adding two rows of eight numbers: a plain loop lights the results up one per step over eight steps, the AVX-512 vector instruction lights all eight in one step](images/hpl-sc-simd.svg ':class=scrolly')

1. Two rows of eight numbers, A and B, to add.
2. The plain loop adds one pair, then the next. The counter climbs to 8 steps before the last result lights up.
3. The vector instruction takes all eight pairs in one go, so the whole row is lit in 1 step.
4. A register holds eight numbers on AVX-512 and four on AVX2. That 8 comes back in Part 2.

**4 of 4 · Partial NUMA-aware memory access.**

![A core in socket 0 asks for data: the dot to its own socket's memory lands at once, the dot to the other socket's memory is still crossing the link](images/hpl-sc-numa.svg ':class=scrolly')

1. A core on socket 0 asks for data.
2. If the data sits in its own socket's memory, the green dot lands almost at once.
3. If it sits in the other socket's memory, the red dot has to cross the link between sockets. It is still travelling when the green one has long arrived.
4. NUMA-aware code keeps a thread's data on its own side. MKL does that only partly.

Now put DGEMM next to the MPI layer around it, and you get the mental model that actually matters:

```text
HPL performance  ≈  MPI decomposition efficiency  ×  MKL DGEMM efficiency
```

MPI slices and distributes the matrix. MKL does the heavy lifting inside each rank. Get either one wrong and your GFLOPS number suffers, which is why the grid shape and rank placement (the next two sections) matter so much.

**So far:** DGEMM is almost the whole runtime, MKL makes it fast with four tricks, and MPI's job is to hand each rank a good slice.

### P × Q: the grid shape that decides your fate

![Eight ranks as a 4 by 2 grid whose first column handshakes one rank after another, then as a 2 by 4 grid with a short handshake and a broadcast along the wide row, with a timeline showing the 2 by 4 step finishing first](images/hpl-sc-pq.svg ':class=scrolly')

1. Eight ranks, laid out as a grid of P rows by Q columns. This one is 4×2.
2. A factorization step: the four ranks in a column have to handshake, one after another. That is the red bar.
3. The same eight ranks as 2×4: only two share a column, so the handshake is short.
4. The wide row gives the look-ahead pipeline room to hide the broadcast behind the update. The 2×4 step finishes first.

HPL arranges your MPI processes (or GPUs) into a 2D grid: **P rows × Q columns**. The matrix is chopped into `NB`-sized blocks and dealt out block by block, round-robin, across that grid (block-cyclic). Two phases alternate, and P versus Q governs which bottleneck you hit:

| Phase | Governed by | What happens | Sensitivity |
|---|---|---|---|
| **Column ops** (factorization) | `P` | LU factorization on a vertical matrix slice: needs synchronous communication among *all* ranks in that column | High latency sensitivity: small, frequent messages |
| **Row ops** (broadcast + update) | `Q` | The factorized column is broadcast horizontally; other ranks update their portion via GEMM | Bandwidth/compute bound, largely hidden by look-ahead pipelining |

Read the table once for what to do about it:

> [!TIP]
> **Rule of thumb: keep P ≤ Q, and keep P as small as practically possible.**
>
> - `P=4, Q=2`: too many ranks stall waiting on column-factorization handshakes, so GPUs/CPUs idle and GFLOPS drop.
> - `P=2, Q=4`: minimal column-sync overhead, and the wider row dimension gives the look-ahead pipeline more parallel breadth to hide broadcast time behind computation.
>
> For an 8-GPU run, `P=2, Q=4` isn't just *a* valid choice, it's close to mathematically optimal.

Next question: once the grid is right, where do the ranks sit on the node?

### MPI rank placement: the mistake almost everyone makes

Most HPL guides say "1 MPI rank per [NUMA](/references/glossary?id=numa "Non-Uniform Memory Access: A design where memory is attached to particular CPU sockets, so reaching near memory is faster than reaching far memory.") domain". That advice **silently assumes `OMP_NUM_THREADS > 1`**. Get the flags wrong and you can burn a node down to single-digit core utilization without a single error message.

<details>
<summary><b>❌ The trap: 4 ranks that look correct but use ~4% of your cores</b></summary>

```bash
#SBATCH --cpus-per-task=23         # each task is given 23 cores
#SBATCH --ntasks=4                 # four MPI ranks in total
export OMP_NUM_THREADS=1           # but each rank runs only ONE thread

mpirun --report-bindings \
  -np 4 \
  --bind-to core \
  --map-by ppr:1:numa \
  ./xhpl
```

This allocates 23 cores × 4 tasks = 92 cores to the job. With `OMP_NUM_THREADS=1` and each rank pinned to a single core, **only 4 out of 92 allocated cores ever do work.** That's about 4% utilization, and it silently produces a low GFLOPS number with zero errors.
</details>

<details>
<summary><b>✅ The fix: let each rank actually spread across its NUMA domain</b></summary>

```bash
mpirun \
  -np 4 \
  --map-by ppr:1:numa:PE=23 \
  --bind-to core \
  ./xhpl
```

`PE=23` tells OpenMPI each rank owns **23 Processing Elements**, so all 92 cores are claimed by the 4 ranks.
</details>

### Debugging checklist

Run these *before* you trust a GFLOPS number:

```bash
# 1. Is the job even alive? (thread-level view: pid, thread id, core, name)
ps -eLo pid,tid,psr,comm | grep xhpl

# 2. What binding did MPI actually apply?
mpirun --report-bindings -np 4 --bind-to core --map-by ppr:1:numa hostname

# 3. Is Slurm doing what you think it's doing? (mask of each task, verbose)
srun -n 4 --cpu-bind=verbose bash -c 'echo Rank=$SLURM_PROCID; taskset -cp $$'
```

Expected shape of the output of step 3 (masks will differ per node and topology):

```text
cpu-bind=MASK - gpu209-06, task  0  0 [3585787]: mask 0x1fffff9 set
cpu-bind=MASK - gpu209-06, task  1  1 [3585788]: mask 0x33ffffe000000 set
...
pid 3585787's current affinity list: 0,3-24
pid 3585788's current affinity list: 25-45,48,49
```

<details>
<summary>📄 Real example: full <code>ps -eLo</code> thread dump from Case #1 (heavily truncated)</summary>

```text
3521137 3521137   0 xhpl      ← main rank thread, core 0
3521137 3521163  95 xhpl      ← worker thread pinned to core 95
3521137 3521164  94 xhpl      ← worker thread pinned to core 94
...
(dozens more lines, one per OS thread, each pinned to a distinct core)
...
3521140 3521540   0 xhpl      ← last thread of last rank
```

The pattern to look for: each rank should spread its worker threads across a *distinct, non-overlapping* block of cores. If you see multiple ranks' threads piling onto the same core numbers, your binding is broken.
</details>

**One more question worth asking every time:** *which BLAS is actually linked into this binary?* Some vendor HPL builds spawn internally-threaded MKL DGEMM kernels even when `OMP_NUM_THREADS=1`, silently using far more cores than your environment variables suggest.

```bash
# list the math libraries this binary is linked against
ldd ./xhpl | egrep "mkl|openblas|blis"
```

**So far:** the software side of the gap is the grid shape (`P ≤ Q`, small `P`) and where the ranks and threads actually land. Now the silicon side: what is <span class="echo" tabindex="0" data-echo="theoretical peak performance: what the silicon could do on paper, a product you compute">Rpeak</span>, exactly?

---

## Part 2: Calculating Theoretical Peak (HPL-CPU)

*You are here: Part 2 of 3. Part 1 covered the software side of the gap; this part works out <span class="echo" tabindex="0" data-echo="theoretical peak performance: what the silicon could do on paper, a product you compute">Rpeak</span>. Next, Part 3 moves the work to a GPU.*

![Rpeak built up as a product: 96 cores times 32 FLOPs per cycle per core times 2.301 GHz equals 7.07 TFLOPS, then the 32 split into 8 FP64 values times 2 FLOPs per FMA times 2 FMA units](images/hpl-sc-rpeak.svg ':class=scrolly')

1. Start with the cores: 96 on this node.
2. Each core can do 32 FLOPs per cycle.
3. At the base clock that is 2.301 billion cycles every second.
4. Multiply them: 7.07 TFLOPS. That is <span class="echo" tabindex="0" data-echo="theoretical peak performance: what the silicon could do on paper, a product you compute">Rpeak</span>.
5. Where does the 32 come from? 8 FP64 values per vector, times 2 FLOPs per [FMA](/references/glossary?id=fma "Fused Multiply-Add: One instruction that computes a × b + c with a single rounding; it counts as 2 floating-point operations.") (multiply plus add), times 2 FMA units per core.

Rpeak isn't a number you read off a box, it's a product you compute. The worked example here is an **Intel Xeon Platinum 8568Y+ (Emerald Rapids)**: 2 sockets × 48 cores = 96 total cores, 4 NUMA nodes, AVX-512 capable. Intel rates it at a **2.3 GHz base** and a **4.0 GHz max turbo** ([Intel's spec page](https://www.intel.com/content/www/us/en/products/sku/237248/intel-xeon-platinum-8568y-processor-300m-cache-2-3-ghz/specifications.html)). The OS may report **2.301 GHz** as the top frequency: that is the base clock plus 1 MHz, the firmware's marker for "turbo allowed", not the real maximum. The math below uses it, so it is a peak **at the base clock**.

| NUMA Node | CPUs |
|---|---|
| 0 | 0–23 |
| 1 | 24–47 |
| 2 | 48–71 |
| 3 | 72–95 |

### The building blocks: SIMD, AVX-512, FMA

**SIMD** (Single Instruction, Multiple Data) means one instruction operates on many numbers at once instead of one:

```text
Without SIMD:   a1 + b1
With SIMD:      [a1 a2 a3 a4 a5 a6 a7 a8] + [b1 b2 b3 b4 b5 b6 b7 b8]   ← one instruction
```

**AVX-512** means a 512-bit register. Since FP64 = 64 bits:

$$\frac{512}{64} = 8 \text{ double-precision values per register}$$

**<span class="echo" tabindex="0" data-echo="fused multiply-add: one multiply plus one add in a single instruction, 2 FLOPs">FMA</span> (Fused Multiply-Add)** collapses `c = a*b; d = c+e` into a single instruction, `d = a*b + e`. That's **1 multiply + 1 add = 2 FLOPs**, done in one shot.

### Doing the math

**Step 1: FLOPs per <span class="echo" tabindex="0" data-echo="fused multiply-add: one multiply plus one add in a single instruction, 2 FLOPs">FMA</span> instruction.**

$$8 \text{ FP64 values} \times 2 \text{ FLOPs (mul+add)} = 16 \text{ FLOPs per FMA}$$

**Step 2: why multiply by 2 again.** The 8568Y+ core has **2 independent AVX-512 <span class="echo" tabindex="0" data-echo="fused multiply-add: one multiply plus one add in a single instruction, 2 FLOPs">FMA</span> execution units** (this comes from Intel's Emerald Rapids microarchitecture docs, not from `lscpu`):

$$16 \text{ (unit 1)} + 16 \text{ (unit 2)} = 32 \text{ FLOPs/cycle/core}$$

**Step 3: the theoretical peak formula.**

$$R_{peak} = (\text{Cores}) \times (\text{Frequency}) \times (\text{FLOPs/cycle/core})$$

Plug in the numbers:

```text
96 cores × 32 FLOPs/cycle          = 3,072 FLOPs/cycle
3,072 × 2.301 × 10⁹ cycles/sec     = 7.068672 × 10¹² FLOPs/sec
                                    = 7.07 TFLOPS  (Rpeak, full 96-core node)
```

**Step 4: adjust for what Slurm actually gave you.** If the job only saw 94 cores (2 reserved elsewhere, for example for the Weka filesystem):

$$94 \times 32 \times 2.301\ \text{GHz} = 6.92\ \text{TFLOPS}$$

**Step 5: compare with what you measured.** Say HPL reported `5,590.64 GFLOPS = 5.59 TFLOPS`:

$$\text{Efficiency vs. 96-core peak} = \frac{5.59}{7.07} = 79.1\%$$

$$\text{Efficiency vs. 94-core allocated peak} = \frac{5.59}{6.92} = 80.8\%$$

That gap (about 20%) isn't a red flag by itself, it's expected. Real systems lose ground to memory stalls, instruction scheduling overhead, AVX frequency throttling, OS jitter, and MPI/OpenMP overhead. `Rmax < Rpeak` is the rule, not the exception.

One assumption hides in that sum, and it moves the answer a lot. Which one?

### The AVX frequency trap

![The measured 5.59 TFLOPS judged against Rpeak at three clocks: 2.301 GHz gives 79.1%, 1.9 GHz gives 95.8% and 3.0 GHz gives 60.6%](images/hpl-sc-sweep.svg ':class=scrolly')

1. HPL measured 5.59 TFLOPS.
2. Against Rpeak at the base clock, 2.301 GHz, that is 7.07 TFLOPS, so 79.1%.
3. If heavy AVX-512 work pulled the clock down to about 1.9 GHz, Rpeak is 5.84 TFLOPS and the same run is 95.8%.
4. If turbo held the cores near 3.0 GHz, Rpeak is 9.22 TFLOPS and the same run is 60.6%.

The formula assumed the CPU runs at its **base clock (2.301 GHz as reported)** for the whole run. It doesn't have to. Heavy AVX-512 work under thermal and power limits can pull the clock below base, and with turbo enabled the cores can also run above it (up to 4.0 GHz on one core; Intel's spec page doesn't give the all-core AVX-512 clock). The same 5.59 TFLOPS then means very different things:

The same sweep as a table:

| Sustained AVX Frequency | Theoretical Peak | Efficiency of 5.59 TFLOPS |
|---:|---:|---:|
| 3.00 GHz | 9.22 TFLOPS | 60.6% |
| 2.80 GHz | 8.60 TFLOPS | 65.0% |
| 2.60 GHz | 7.99 TFLOPS | 70.0% |
| 2.30 GHz | 7.07 TFLOPS | 79.1% |
| 2.20 GHz | 6.76 TFLOPS | 82.7% |
| 2.10 GHz | 6.45 TFLOPS | 86.7% |
| 2.00 GHz | 6.14 TFLOPS | 91.0% |
| 1.90 GHz | 5.84 TFLOPS | 95.8% |

> [!IMPORTANT]
> This is why "efficiency" numbers can be misleading in either direction. If this CPU sustained about 1.9–2.0 GHz under AVX-512 load, that same 5.59 TFLOPS result reflects **91–96% efficiency**; if turbo held it near 3.0 GHz, it reflects about **61%**. Nobody can tell which from the spec sheet. Measure the clock **during** the run instead of guessing it, for example `sudo turbostat --quiet --show Busy%,Bzy_MHz --interval 5` on the node while `xhpl` runs (`Bzy_MHz` is the average clock while busy), and put that clock in the denominator. [Part 2 of the parallelism foundations](/programming/parallel-programming/three-kinds-of-parallelism.md?id=the-clock-in-the-denominator) shows the same mistake on a laptop, where the base clock gave 174% of "peak".

### Everything on one screen

| Item | Value |
|---|---|
| CPU | Intel Xeon Platinum 8568Y+ |
| Total Cores | 96 |
| SIMD Width | 512-bit |
| FP64 per vector | 8 |
| FLOPs per FMA | 16 |
| FMA units/core | 2 |
| FLOPs/cycle/core | 32 |
| Frequency used | 2.301 GHz (base clock, as reported) |
| Rpeak (96 cores) | 7.07 TFLOPS |
| Rpeak (94 cores) | 6.92 TFLOPS |
| Measured HPL | 5.59 TFLOPS |
| Efficiency (96c) | 79.1% |
| Efficiency (94c) | 80.8% |

**Key takeaways:**
1. Peak depends on core count × <span class="echo" tabindex="0" data-echo="single instruction, multiple data: one instruction operates on many numbers at once">SIMD</span> width × <span class="echo" tabindex="0" data-echo="fused multiply-add: one multiply plus one add in a single instruction, 2 FLOPs">FMA</span> units × sustained frequency, nothing else.
2. AVX-512 processes 8 FP64 values per instruction.
3. FMA doubles throughput by fusing multiply + add.
4. This CPU's ceiling: 32 FP64 FLOPs/cycle/core.
5. 5.59 TFLOPS on this node is 79% of the peak at the base clock. Whether that is mediocre or great depends on the clock the run actually had, so measure it.

---

## Part 3: HPL-GPU, a Completely Different Animal

*You are here: Part 3 of 3, the last. Parts 1 and 2 were about CPUs; here the GPU does the multiplying.*

Everything above was CPU-bound HPL. **HPL-GPU flips the script.** The GPU now does more than 95% of the DGEMM trailing-matrix-update FLOPs, and the CPU's job shrinks to three supporting roles:

1. **Panel factorization.** The LU decomposition of the *current* panel runs on the host CPU (threaded BLAS) while the GPU chews on the *previous* panel's trailing update. NVIDIA's `hpl.sh` pipelines this via look-ahead, so it's overlapped, not serial.
2. **Data staging.** Packing and unpacking buffers before handing them to the GPU across PCIe/NVLink.
3. **MPI communication.** Broadcasting panels between ranks.

![CPU and GPU lanes over time: with enough cores the CPU factors the next panel while the GPU updates with the last one and never waits; with too few cores the CPU is slow and the GPU sits idle between updates](images/hpl-sc-look.svg ':class=scrolly')

1. Two lanes, CPU and GPU. Time runs left to right.
2. Enough cores: the CPU factors the next panel inside the time the GPU takes to update with the last one. The GPU never waits.
3. Too few cores: the CPU is the slow one, and the GPU finishes and sits idle.
4. A waiting GPU shows up as low GPU utilization, not as a clean slowdown.

Because of that overlap, HPL-GPU is **far less core-hungry** than CPU-only HPL. Core count matters, but as a threshold, not a straight line:

```text
Too few cores    →  panel factorization can't keep pace with GPU trailing update
                 →  GPU stalls waiting on the CPU  →  shows up as low GPU utilization,
                     not a clean linear slowdown

Enough cores     →  factorization comfortably finishes inside the look-ahead window
                 →  GPU stays fed  →  adding *more* cores past this point gives
                     diminishing-to-zero returns, because the GPU is now the bound resource
```

Where exactly that "enough" sits isn't fixed. It depends on problem size (`N`) and block size (`NB`): a bigger `N` per rank means a bigger panel to factor at each step, which needs more host threads to hide the work under the same GPU compute window.

**The practical implication:** don't throw more CPU cores at an HPL-GPU job expecting linear gains the way you would with HPL-CPU. Find the threshold where the GPU stops stalling, and stop there. Anything beyond is wasted allocation you could give to another job.

<!-- related-block -->
<div class="see-also">

**See also**

- [The HPC Benchmarking Landscape: A Field Guide](/fields/benchmarks/benchmarking-guide.md) — A map of the HPC benchmarks (OSU, STREAM, HPL, NCCL, affinity), the ones not yet covered, a node validation walkthrough and a diagnostic flowchart.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [450 Times Slower Than Its Own Chip: Where Parallelism Lives](/programming/parallel-programming/where-parallelism-lives.md) — The theory before the code - a real 8-core CPU drawn part by part, showing where ILP, SIMD and threads happen and why every core waits on memory.
- [Kitchens With Cooks: Hybrid MPI+OpenMP and the Binding Trap](/fields/system-administration/openmp-and-open-mpi/hybrid-and-the-binding-trap.md) — Why big jobs use MPI across nodes and OpenMP inside them, and the default - Open MPI pinning each rank to one core - that makes your threads queue on a single CPU. Tested, with the fix.
- [The Benchmark That Beat Its Own Peak: ILP, SIMD and Threads, Measured](/programming/parallel-programming/three-kinds-of-parallelism.md) — Where a CPU's FLOPS come from, measured on a real 8-core laptop - instruction-level parallelism, SIMD and threads - with the C code, the machine instructions and the commands to rerun it yourself.
- [The HPC Benchmarking Landscape: A Field Guide](/fields/benchmarks/benchmarking-guide.md) — A map of the HPC benchmarks (OSU, STREAM, HPL, NCCL, affinity), the ones not yet covered, a node validation walkthrough and a diagnostic flowchart.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
