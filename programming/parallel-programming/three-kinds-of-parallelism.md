---
id: three-kinds-of-parallelism
title: "One Core, Then Eight: ILP, SIMD and Threads, Measured"
order: 2
sidebar_label: "2. Measure it"
summary: Where a CPU's FLOPS come from, measured on a real 8-core laptop - instruction-level parallelism, SIMD and threads - with the C code, the machine instructions and the commands to rerun it yourself.
level: intermediate
type: [concept, guide]
domains: [systems-and-hpc, benchmarks-and-performance]
tags: [hpc, openmp, affinity]
relations:
  prerequisites: [parallelism-in-the-hardware]
  related: [cpu-affinity, openmp-mpi-threads-and-ranks, openmp-mpi-hybrid-binding-trap, llm-perf-compute-vs-memory-bound]
---

# One Core, Then Eight: ILP, SIMD and Threads, Measured

> **Part 2 of 2: measure it.** [Part 1](/programming/parallel-programming/where-parallelism-lives.md) drew the chip and showed where each kind of parallelism lives. This page runs a small program for each part of that map, shows it in the machine code, and measures it. Every benchmark page (HPL, STREAM, OSU, NCCL) builds on this one.

Here is the number that started this page. On an Intel i7-11800H laptop, one core adding up doubles in a plain C loop does **1.1 billion additions a second**. The same core, the same chip, running the code below, does **69 billion floating-point operations a second**. That's 60 times more, with nothing added but the right instructions.

And one more number. This chip has AVX-512, the "512-bit" instructions that are supposed to do twice the work of 256-bit ones. On this core they do **exactly the same**: 70.1 GFLOP/s with 256 bits, 69.3 with 512.

Both facts come from the same three ideas: **instruction-level parallelism (ILP)**, **data-level parallelism (DLP, SIMD)** and **thread-level parallelism (TLP)**. We'll measure each one, find it in the machine code, and put the three back together into the formula every HPL page uses.

## The machine and how to run this yourself

All numbers on this page were measured on this machine:

| What | Value |
|---|---|
| CPU | Intel Core i7-11800H (Tiger Lake), 8 cores, 2 hardware threads each = 16 CPUs |
| Caches | L1 data 48 KiB per core, L2 1.25 MiB per core, L3 24 MiB shared |
| Memory | one NUMA node, 15 GB |
| Software | Ubuntu 26.04.1, Linux 7.0.0, GCC 15.2.0 |
| Clock | 2.3 GHz base, up to 4.6 GHz turbo, on AC power |

The code lives next to this page in [`parallelism-code/`](/programming/parallel-programming/parallelism-code/build.sh): [`ilp.c`](/programming/parallel-programming/parallelism-code/ilp.c), [`daxpy.c`](/programming/parallel-programming/parallelism-code/daxpy.c), [`peak.c`](/programming/parallel-programming/parallelism-code/peak.c), [`tlp.c`](/programming/parallel-programming/parallelism-code/tlp.c), plus [`build.sh`](/programming/parallel-programming/parallelism-code/build.sh) and [`run-pinned.sh`](/programming/parallel-programming/parallelism-code/run-pinned.sh). You need Linux on x86-64 and GCC:

```bash
git clone https://github.com/AhmedYousriSobhi/aCupOfTea.git
cd aCupOfTea/programming/parallel-programming/parallelism-code
./build.sh
```

`run-pinned.sh` runs a program on one CPU (CPU 2 unless you set `CPU=`) and samples that CPU's clock while it runs. Pinning matters: a program that hops between cores loses its warm caches and mixes clocks. Every single-core number below came from `./run-pinned.sh ./program`.

<details class="callout note hint">
<summary>Quick hint: what "pinned" means</summary>

Linux may move a running program to any CPU it likes. `taskset -c 2 ./ilp` tells the kernel this program may only run on CPU 2. That's **CPU affinity**: [process-cpu-affinity](/programming/operating-system/process-cpu-affinity.md) has the long version.

</details>

Before you run, look at your own machine with `lscpu`. The lines that matter here are `Model name`, `Core(s) per socket`, `Thread(s) per core`, `L1d cache` and the `Flags` line (look for `fma`, `avx2` and `avx512f`).

## What a core actually runs

![Terminal: objdump -d ilp shows the sum1 loop: addsd (%rax),%xmm0, add, addsd -0x8(%rax),%xmm0, cmp, jne. A red arrow links the two %xmm0 registers: the second add waits 4 cycles for the first. One chain runs at 0.886 ns per addition. A note says both adds write %xmm0 and each reads what the previous one wrote: a dependency chain.](images/tk-chain.svg)

A C loop is not what the CPU runs. The compiler turns it into **instructions**, and you can read them with `objdump -d`. This is the plain sum `for (i...) s += x[i];` from `ilp.c`, compiled with `gcc -O2`:

```text
13a0:  addsd  (%rax),%xmm0        # s = s + x[i]
13a4:  add    $0x10,%rax          # move the pointer on by 16 bytes (2 doubles)
13a8:  addsd  -0x8(%rax),%xmm0    # s = s + x[i+1]
13ad:  cmp    %rdx,%rax           # reached the end?
13b0:  jne    13a0                # if not, go round again
```

`addsd` is "add scalar double": one 64-bit floating-point addition. `%xmm0` is a **register**, a slot inside the core holding `s`. GCC unrolled the loop by two, but both adds write `%xmm0`, and each one reads the `%xmm0` the previous one wrote.

That's a **dependency chain**. The second add cannot start until the first has finished. So the question that decides this loop's speed is: how long does one `addsd` take to finish?

<details class="callout note hint">
<summary>Quick hint: registers and the L1 cache</summary>

Registers are the few dozen named slots the instructions work on directly (`%xmm0` to `%xmm31` here). The L1 data cache is the 48 KiB of fast memory closest to each core. The arrays in `ilp.c` and `daxpy.c` are 32 KiB, so they fit in L1 and memory speed stays out of these first tests.

</details>

## ILP: independent instructions run at the same time

`ilp.c` does the same 4096 additions four ways: with one running sum, then with 2, 4 and 8 sums that are only combined at the end. Each extra sum is one more independent chain. Here are two sums, as `objdump` shows them:

```text
13e0:  addsd  (%rax),%xmm0        # a += x[i]
13e4:  addsd  0x8(%rax),%xmm1     # b += x[i+1]   (a different register: no waiting)
13e9:  add    $0x10,%rax
13ed:  cmp    %rdx,%rax
13f0:  jne    13e0
```

Same instruction, same count of additions. The only difference is that the two adds now write different registers. Run it:

```bash
./run-pinned.sh ./ilp
```

```text
1 chain(s): 0.886 ns per addition
2 chain(s): 0.442 ns per addition
4 chain(s): 0.223 ns per addition
8 chain(s): 0.117 ns per addition
   [cpu2 clock median 4.47 GHz over 14 samples, exit 0]
```

Each doubling of the chains halves the time, up to 8. Now turn nanoseconds into clock cycles, the unit the core thinks in (clock about 4.4 GHz, so one cycle is about 0.23 ns):

| Chains | ns per add | Cycles per add | What it shows |
|---|---|---|---|
| 1 | 0.886 | about 3.9 | each add waits for the last one: the **latency** of `addsd` is 4 cycles |
| 2 | 0.442 | about 1.9 | two adds in flight at once |
| 4 | 0.223 | about 1.0 | four in flight |
| 8 | 0.117 | about 0.5 | two adds **finish every cycle**: the core's **throughput** limit |

![Animated timeline of 16 clock cycles and the two floating-point units of one core. With 1 chain, unit 0 starts an add (s) only every 4th cycle and unit 1 stays empty: 4 adds in 16 cycles, 0.886 ns per add. With 8 chains a to h, both units start an add every cycle: 32 adds in 16 cycles, 0.117 ns per add. Ari's tip: an add takes 4 cycles and 2 units start one each cycle, so 4 x 2 = 8 chains are needed.](images/tk-ilp-cycles.svg)

Two facts fall out of this table. An `addsd` takes **4 cycles** from start to result. And the core has **two** floating-point units that can each start a new one every cycle. Both are measured here; Intel's optimization manual and uops.info publish the same kind of table per core family if you want to compare.

The core found that parallelism by itself: nothing in the code says "run these together". The out-of-order engine in the core looks ahead in the instruction stream, finds instructions whose inputs are ready, and starts them. That is **instruction-level parallelism**. It needs only one thing from you: instructions that don't depend on each other.

How many chains do you need to keep the units busy? Multiply the two facts: **4 cycles latency x 2 units = 8 independent operations in flight**. With fewer, a unit sits idle waiting for a result. That's why 8 chains hit the limit and more would not help.

### Why the compiler didn't do this for you

Compile the plain sum with `-O3` and look again: still one chain of `vaddsd`. The reason is the C rules for floating point: `(a + b) + c` can round differently from `a + (b + c)`, so the compiler may not reorder your additions. Splitting into 8 sums reorders them.

Add `-ffast-math` (which allows reordering) and the loop changes, but not into 8 chains:

```text
vaddpd  (%rax),%ymm0,%ymm0        # 4 partial sums in one 256-bit register
vaddpd  -0x20(%rax),%ymm0,%ymm0   # ...and the next add waits for %ymm0 again
```

Both adds still write `%ymm0`: one chain, now 4 doubles wide. It ran at **0.209 ns per addition**, 4 times the single chain, but slower than the 0.117 of 8 scalar chains. The compiler gave you the next section's idea (wide instructions), not more independent chains.

<details class="callout tip hint ari">
<summary>Ari's rule: read the instructions before you believe a speedup</summary>

A compiler flag, a pragma or a library may or may not change the instructions. `objdump -d` tells you which. Every speedup on this page comes with the instruction that caused it.

</details>

**So far:** one core runs several independent instructions at once (ILP). The limit here is 2 floating-point operations per cycle, reached only when at least 8 are independent.

## DLP: one instruction, several numbers

![Terminal: one pass of the daxpy loop in three builds, drawn as 64-bit cells of the register. Scalar: mulsd plus addsd use 1 of the 2 cells of %xmm, pointer step +8 bytes, 5.1 GFLOP/s. AVX2: vfmadd213pd fills 4 cells of %ymm, step +32 bytes, 22.0 GFLOP/s. AVX-512: vfmadd213pd fills 8 cells of %zmm, step +64 bytes, 40.2 GFLOP/s. A note: read the suffix, sd is scalar double and pd is packed; the pointer step says how many.](images/tk-simd-lanes.svg)

The second idea changes the instruction itself. `%xmm0` is 128 bits wide, but `addsd` uses only the low 64 bits: one double. The same core has 256-bit registers (`%ymm`) and 512-bit ones (`%zmm`). An instruction that works on all the doubles in one wide register is a **SIMD** instruction: single instruction, multiple data.

`daxpy.c` computes `y[i] = a*x[i] + y[i]` over 2048 doubles. Build it three ways (`build.sh` does this) and read the inner loop of each:

**Scalar, `gcc -O2 -fno-tree-vectorize`:**

```text
movsd  (%rax),%xmm0           # load x[i]
add    $0x8,%rax              # next element: +8 bytes = 1 double
add    $0x8,%rdx
mulsd  %xmm1,%xmm0            # a * x[i]
addsd  -0x8(%rdx),%xmm0       # + y[i]
movsd  %xmm0,-0x8(%rdx)       # store y[i]
```

**AVX2, `gcc -O3 -mavx2 -mfma`:**

```text
vmovapd     (%rax),%ymm0           # load x[i..i+3]
vfmadd213pd (%rdx),%ymm1,%ymm0     # a*x + y for 4 doubles, one instruction
add         $0x20,%rax             # next: +32 bytes = 4 doubles
add         $0x20,%rdx
vmovapd     %ymm0,-0x20(%rdx)      # store y[i..i+3]
```

**AVX-512, `gcc -O3 -march=native -mprefer-vector-width=512`:**

```text
vmovapd     (%rax),%zmm0           # load x[i..i+7]
add         $0x40,%rax             # next: +64 bytes = 8 doubles
add         $0x40,%rdx
vfmadd213pd -0x40(%rdx),%zmm1,%zmm0  # a*x + y for 8 doubles
vmovapd     %zmm0,-0x40(%rdx)
```

Read the pointer steps: 8 bytes, 32 bytes, 64 bytes. Each pass of the loop handles 1, 4 or 8 elements. The suffix tells you the same: `sd` is scalar double, `pd` is packed double, and `ymm`/`zmm` say how many are packed.

<details class="callout note hint">
<summary>Quick hint: FMA</summary>

**Fused multiply-add**: `vfmadd` computes `a*b + c` in one instruction, with one rounding at the end. It counts as **2 floating-point operations** (FLOPs). The scalar build has no FMA because plain `gcc` targets the 2003 baseline x86-64 CPU, which doesn't have it; `-mfma` or `-march=native` allows it.

</details>

The times, each pinned to CPU 2:

| Build | Instruction | Doubles per instruction | ns per element | GFLOP/s |
|---|---|---|---|---|
| scalar | `mulsd` + `addsd` | 1 | 0.392 | 5.1 |
| AVX2 | `vfmadd213pd %ymm` | 4 | 0.091 | 22.0 |
| AVX-512 | `vfmadd213pd %zmm` | 8 | 0.050 | 40.2 |

Wider instructions, fewer of them, more work per second. Each pass of the loop costs about the same time whatever its width (two loads, an FMA, a store, the loop counter), so a pass that handles twice the doubles nearly doubles the speed. That's reading the timings, not a hardware spec. That's **data-level parallelism**, and unlike ILP you have to ask for it: the compiler emits wide instructions only when you allow them (`-O3`, `-march`) and when it can prove the loop is safe to do 4 or 8 at a time.

Notice what this loop isn't doing, though. Every FMA here also loads two values and stores one. The next test removes the memory traffic, to see what the floating-point units alone can do.

## The ceiling of one core

![Terminal bar chart of run-pinned.sh ./peak at each vector width on one core: 64 bit 17.7 GFLOP/s (4 FLOPs per cycle), 128 bit 34.9 (8), 256 bit 70.1 (16), 512 bit 69.3 (16), drawn in red. A note: 512 bits equals 256 bits here because this client core joins its two 256-bit FMA units to run one 512-bit FMA.](images/tk-peak-bars.svg)

`peak.c` keeps 16 independent FMA chains in registers: no loads, no stores, more than the 8 independent operations ILP needs. Only the register width changes between builds. Check the instructions first:

```bash
objdump -d peak256 | grep -c 'vfmadd...pd %ymm'    # 16: sixteen 256-bit FMAs per loop pass
```

```bash
for w in 64 128 256 512; do ./run-pinned.sh ./peak$w; done
```

| Width | Doubles per FMA | GFLOP/s | FLOPs per cycle (at about 4.4 GHz) |
|---|---|---|---|
| 64 (scalar `vfmadd...sd`) | 1 | 17.7 | 4 |
| 128 (`%xmm`) | 2 | 34.9 | 8 |
| 256 (`%ymm`) | 4 | 70.1 | 16 |
| 512 (`%zmm`) | 8 | 69.3 | **16** |

Up to 256 bits the rule is clean: double the width, double the work. Scalar gives 4 FLOPs per cycle, which is 2 FMAs per cycle times 2 FLOPs each: the same **two units** the ILP test found.

At 512 bits the doubling stops. The measured fact is that this core does 16 FP64 FLOPs per cycle whether you use 256-bit or 512-bit instructions. Intel's optimization manual gives the reason: on this client core the two 256-bit FMA units are joined to execute one 512-bit FMA. Many Xeon server cores have a second 512-bit FMA unit, and there AVX-512 does double the peak; some Xeon models have only one.

That's why "FMA units per core" is the number to look up for each CPU, never assume. Intel's product pages (ark.intel.com) list "# of AVX-512 FMA Units" for Xeons. Or, now that you have `peak.c`, measure it.

**So far:** one core's peak = FMA units x doubles per FMA x 2 FLOPs x clock. Here: 2 x 4 x 2 = **16 FLOPs per cycle**.

## TLP: more cores, and where the threads land

The third idea is the one most people mean by "parallel": run work on several cores at once. Each core has its own registers, its own FMA units and its own L1 cache. A **thread** is an instruction stream the kernel can put on a core. OpenMP creates the threads and splits the loop for you.

`tlp.c` runs the 256-bit `peak.c` kernel on every thread, then one memory-bound loop over 768 MiB. Each thread prints the CPU it landed on. Run it with one thread per core, spread out:

```bash
for n in 1 2 4 8; do OMP_NUM_THREADS=$n OMP_PLACES=cores OMP_PROC_BIND=spread ./tlp | grep -v '   thread'; done
```

```text
threads  1  compute:    72.2 GFLOP/s   memory triad:   18.0 GB/s
threads  2  compute:   140.2 GFLOP/s   memory triad:   20.9 GB/s
threads  4  compute:   263.1 GFLOP/s   memory triad:   18.8 GB/s
threads  8  compute:   512.8 GFLOP/s   memory triad:   16.1 GB/s
```

Compute scales with the cores: 8 threads give 7.1 times one. Not 8, because the clock drops when all cores are busy. Give `tlp` a longer run (`./tlp 2000000000`, about 4 seconds of compute) and read `/sys/devices/system/cpu/cpu*/cpufreq/scaling_cur_freq` while it runs:

| Threads | Clock of the busy cores (sampled) | Compute GFLOP/s | GFLOP/s ÷ (cores x 16 FLOPs per cycle) |
|---|---|---|---|
| 1 | about 4.3 GHz | 70.3 | 4.4 GHz |
| 8 | 3.8 to 4.0 GHz | 504.2 | 3.9 GHz |

The sampled clock and the clock worked out from the FLOPs agree. Same instructions, lower clock.

<details class="callout note hint">
<summary>Quick hint: cores, hardware threads and CPU numbers</summary>

`lscpu` says 16 CPUs, but this chip has 8 cores. Each core can hold 2 instruction streams at once (simultaneous multithreading, Intel calls it Hyper-Threading). Linux numbers both: here CPU 0 and CPU 8 are the two hardware threads of core 0. `lscpu -e=CPU,CORE` shows the pairs.

</details>

### Two threads on one core don't double anything

![Terminal: lscpu -e=CPU,CORE drawn as 8 cores, each holding two CPU numbers (core 0 has CPU 0 and 8, core 1 has CPU 1 and 9, and so on). With OMP_PLACES=cores and spread, 8 threads light one CPU in each of the 8 cores: 512.8 GFLOP/s. With the list 0, 8, 1, 9 and so on both CPUs of cores 0 to 3 are lit and cores 4 to 7 sit idle: 258.5 GFLOP/s. Ari's tip: the thread count said 8, the cores said 4; print where threads land.](images/tk-placement.svg)

Now the same program, two ways that look like more parallelism:

```bash
OMP_NUM_THREADS=16 OMP_PLACES=threads OMP_PROC_BIND=close ./tlp | grep -v '   thread'
OMP_NUM_THREADS=8 OMP_PLACES="{0},{8},{1},{9},{2},{10},{3},{11}" OMP_PROC_BIND=close ./tlp
```

| Run | Cores in use | Compute GFLOP/s |
|---|---|---|
| 8 threads, one per core | 8 | 512.8 |
| 16 threads, both hardware threads of every core | 8 | 498.1 |
| 8 threads packed as pairs on cores 0 to 3 | 4 | 258.5 |

Sixteen threads gained nothing: one thread already keeps both FMA units busy (16 chains), and the second hardware thread shares those same two units. And 8 threads placed as pairs did exactly the work of 4 threads, because they ran on 4 cores. The program printed where each one landed (sorted here by thread; it prints them in whatever order they arrive):

```text
   thread 0 on cpu 0     core 0
   thread 1 on cpu 8     core 0  <- same core as thread 0
   thread 2 on cpu 1     core 1
   thread 3 on cpu 9     core 1
   thread 4 on cpu 2     core 2
   thread 5 on cpu 10    core 2
   thread 6 on cpu 3     core 3
   thread 7 on cpu 11    core 3
```

The CPU pairs in that `OMP_PLACES` list are this laptop's. Many machines number the two hardware threads of core 0 as CPU 0 and CPU 1 instead. Before you copy the command, run `lscpu -e=CPU,CORE` and build the list from two CPUs that show the same `CORE`.

The thread count said 8. The hardware said 4. This is the whole reason affinity and binding exist, and the reason every launcher (OpenMP, `mpirun`, `srun`) has options for it. [The binding trap](/fields/system-administration/openmp-and-open-mpi/hybrid-and-the-binding-trap.md) shows the same thing with MPI ranks.

### The wall cores can't climb

![Terminal bar chart of tlp at 1, 2, 4 and 8 threads. Compute rises 72.2, 140.2, 263.1, 512.8 GFLOP/s. Memory triad stays flat: 18.0, 20.9, 18.8, 16.1 GB/s. A note: the triad does 2 FLOPs per 24 bytes, so 18 GB/s gives 1.5 GFLOP/s on a chip that does 512.](images/tk-memory-wall.svg)

Look at the memory column again: 18.0 GB/s with one thread, 20.9 with two, then **down** to 16.1 with eight. Cores multiply compute. They don't multiply memory bandwidth: every core shares the same memory controller and the same memory chips.

Put the two numbers side by side. The triad `a[i] = b[i] + 3*c[i]` does 2 FLOPs for every 24 bytes it moves. At 18 GB/s that's 1.5 GFLOP/s, on a chip that just did 512. The cores wait for data more than 99% of the time. Measuring that bandwidth properly is exactly what [STREAM](/fields/benchmarks/stream.md) is for; [compute-bound vs memory-bound](/fields/generative-ai/llm-inference-performance/compute-bound-vs-memory-bound.md) shows the same wall in LLM inference.

## Putting the three together: the peak formula

![Terminal: peak = cores x FMA units x doubles x 2 x clock. 8 cores (tlp.c) x 2 FMA units (ilp.c) x 4 doubles (peak.c) x 2 for multiply plus add = 128 FLOPs per cycle. 128 x 3.9 GHz sampled = 500, and 504 to 513 was measured: a green tick. 128 x 2.3 GHz base = 294, which would make the result 174% of peak: a red cross. Ari's tip: before any efficiency percentage, say which clock is in the formula.](images/tk-formula.svg)

Every number above multiplies into one line:

$$R_{peak} = \text{cores} \times \text{FMA units per core} \times \text{doubles per FMA} \times 2 \times \text{clock}$$

| Factor | Kind of parallelism | This machine | Measured by |
|---|---|---|---|
| cores | TLP | 8 | `tlp.c`: 72 to 513 GFLOP/s |
| FMA units per core | ILP | 2 | `ilp.c`: 2 adds per cycle; `peak64`: 4 FLOPs per cycle |
| doubles per FMA | DLP | 4 (256 bits; 512 bits gives no more here) | `peak.c`: 17.7, 34.9, 70.1, 69.3 |
| 2 | FMA = multiply + add | 2 | the definition of FMA |
| clock | | 3.8 to 4.0 GHz with all 8 cores busy | sampled from `scaling_cur_freq` during `tlp` |

So 8 x 2 x 4 x 2 = **128 FLOPs per cycle** for the whole chip. At about 3.9 GHz that's about 500 GFLOP/s, which is what `tlp.c` got (504 to 513 across runs).

Now use the clock on the box instead: 2.3 GHz base gives 128 x 2.3 = **294 GFLOP/s**. This chip measured 513 against a "peak" of 294: 174% efficiency. That's not a miracle, it's the wrong clock in the formula. The [HPL page](/fields/benchmarks/hpl.md) runs into the same question with a Xeon: which clock is in your denominator? Keep this table; that page is next.

## When your numbers differ

- **No `avx512f` in `lscpu`:** `build.sh` skips the 512-bit builds. Everything else runs.
- **A Xeon with two 512-bit FMA units:** `peak512` should come out about twice `peak256`. That's the difference measured, not assumed.
- **AMD Zen 4:** it runs AVX-512 instructions as two 256-bit halves, so expect `peak512` about equal to `peak256`, like here (not measured on this page).
- **On battery or a busy machine:** clocks drop and wobble. Repeat runs on this laptop stayed within about 3%.
- **Cycles instead of a sampled clock:** `perf stat -e cycles,instructions ./ilp` counts real cycles. Here it was blocked (`kernel.perf_event_paranoid` is 4 on this Ubuntu, so this page uses the sampled clock); with permission to lower it, perf gives the exact cycle counts. Not run for this page.

## What comes next on this path

This page stayed inside one chip and out of memory on purpose. The next steps in the same style, each with code you can run:

1. **Memory:** caches, cache lines, why the triad stops at 18 GB/s, NUMA and first touch.
2. **Placement:** the affinity options of OpenMP, `mpirun` and `srun`, read from the masks they really set.
3. **The GPU:** the same three ideas in a different shape (warps, SIMT, thousands of threads), on the RTX 3050 in this laptop.
4. **The benchmarks:** [HPL](/fields/benchmarks/hpl.md), [STREAM](/fields/benchmarks/stream.md), [OSU](/fields/benchmarks/osu.md) and [NCCL](/fields/benchmarks/nccl.md), each one measuring one factor of what you've seen here.

## Never again...

...trust a FLOPS number without the four factors behind it. Count the cores, look up or measure the FMA units, read the vector width in `objdump`, and say which clock you used.

## 📜 The Scroll (keep this)

| Idea | What it is | Where you see it | Your command |
|---|---|---|---|
| ILP | independent instructions in flight at once | different registers in `objdump`; 4-cycle latency, 2 units | `./run-pinned.sh ./ilp` |
| DLP / SIMD | one instruction, many doubles | `sd` vs `pd`, `xmm`/`ymm`/`zmm`, pointer step 8/32/64 | `objdump -d daxpy_avx2 \| grep vfmadd` |
| TLP | threads on separate cores | `sched_getcpu()` per thread, `lscpu -e=CPU,CORE` | `OMP_PLACES=cores OMP_PROC_BIND=spread ./tlp` |
| Peak | cores x FMA units x doubles x 2 x clock | 8 x 2 x 4 x 2 = 128 FLOPs/cycle here | `./run-pinned.sh ./peak256` |
| The wall | bandwidth doesn't scale with cores | triad flat near 16-21 GB/s | the memory column of `tlp` |

- Fill the units: chains needed = latency x units (4 x 2 = 8 here).
- Two hardware threads on one core share its FMA units.
- Print where threads land. The count you asked for isn't the cores you got.

## References

- Intel, [Intel 64 and IA-32 Architectures Optimization Reference Manual](https://www.intel.com/content/www/us/en/developer/articles/technical/intel64-and-ia32-architectures-optimization.html): execution ports, latencies and FMA units per core family.
- [uops.info](https://uops.info/table.html): measured latency and throughput of each instruction per microarchitecture (`ADDSD`, `VFMADD213PD`).
- GCC manual, [Options That Control Optimization](https://gcc.gnu.org/onlinedocs/gcc/Optimize-Options.html) (`-ffast-math`, `-ffp-contract`, `-fno-tree-vectorize`) and [x86 Options](https://gcc.gnu.org/onlinedocs/gcc/x86-Options.html) (`-march`, `-mprefer-vector-width`).
- OpenMP Architecture Review Board, [OpenMP API specification](https://www.openmp.org/specifications/): `OMP_PLACES` and `OMP_PROC_BIND`.
- J. Hennessy and D. Patterson, *Computer Architecture: A Quantitative Approach*, chapters on ILP and on data-level parallelism: the origin of the ILP / DLP / TLP split.
