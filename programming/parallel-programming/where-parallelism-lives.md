
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/parallel-programming/">Parallel Programming</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/parallel-programming/where-parallelism-lives">📍 Find in the palace</a></nav>

# 450 Times Slower Than Its Own Chip: Where Parallelism Lives

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 15 min read · Updated 9 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/affinity">affinity</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a></div>
<!-- related-block -->
<div class="lab-line">Interactive lab: <a href="#/programming/parallel-programming/where-parallelism-lives?id=try-it-how-many-cycles-does-one-addition-really-cost">how many cycles does one addition really cost?</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [The Benchmark That Beat Its Own Peak: ILP, SIMD and Threads, Measured](/programming/parallel-programming/three-kinds-of-parallelism.md)

</div>


> **Part 1 of 2: the machine itself, no code.** Yara and her loop are invented; every number was measured on the author's laptop, an Intel Core i7-11800H. [Part 2](/programming/parallel-programming/three-kinds-of-parallelism.md) reruns each measurement with the code.

Yara's loop adds 1.1 billion numbers a second. The laptop it runs on has done 513 billion floating-point operations a second, same chip, same afternoon. She has a plan for the gap: eight cores, eight threads, done by lunch. The plan is worth a factor of 8, out of 450.

---

## A loop, a laptop and a factor of 450

Yara needs a column of doubles added up, so she writes the loop everyone writes first: a running total, one number after another. She times it. Then she remembers the peak test that ran on this same laptop earlier, and puts the two side by side:

| Measured on this laptop | Per second |
|---|---|
| Yara's loop: one running total, one core | 1.1 billion additions |
| The peak test: all 8 cores | 513 billion FLOPs |

Her reading is the obvious one. The peak test used 8 cores and her loop used 1, so 8 threads should close the gap.

Run the arithmetic on her own plan. Eight cores can at most multiply 1.1 billion by 8: about 9 billion a second. The peak test is still **57 times** further away. That factor isn't in any extra core. It is inside the one core she already has, and getting it out needs no new thread at all.

So where does one core keep a factor of 57?

---

## One chip, drawn from the inside out

![Blueprint of the i7-11800H. Core 0 is opened: a front end that fetches and decodes, an out-of-order engine with 352 instructions in flight (ILP, coral), two 256-bit FMA units and 32 vector registers of 512 bits (DLP, teal), and private L1 48 KB and L2 1.25 MB caches. Cores 1 to 7 are copies (TLP, purple). Below them all: one L3 cache of 24 MB shared by the 8 cores, one memory controller with 2 channels, and 15 GB of DRAM.](images/hw-chip-map.svg)

The drawing is the i7-11800H, read from the inside out:

- **Core 0** is opened up. Each core is a complete processor: it fetches instructions, decides what to run, computes, and keeps its own small caches.
- **Cores 1 to 7** are identical copies of it.
- **Below every core** sit the parts they all share: one L3 cache, one memory controller, and the DRAM outside the chip.

The colours mark three different kinds of parallelism, each living in a different part. **Coral** is inside one core (ILP), **teal** is inside one unit (DLP), **purple** is whole cores (TLP). Grey is the path to memory. Yara's plan only touches the purple.

<details class="callout note hint">
<summary>Quick hint: what a "unit" is</summary>

An execution unit is the circuit that actually computes, for example adding or multiplying two numbers. Everything else in a core exists to keep the units fed with work and data.

</details>

**One line to keep:** one chip, 8 identical cores, one shared path to memory under all of them.

---

## Four cycles an addition spends waiting

![Blueprint of one core, top to bottom. The front end fetches and decodes in program order. Rename removes false dependencies. The reorder buffer holds 352 instructions in flight and the scheduler sends the ready ones first. Execution ports start several each cycle: FMA 0, FMA 1, 2 loads, 2 stores. Retire makes results visible in program order. A bracket marks the top and bottom as in order and the middle as out of order. A note: your program only sees the two in-order ends; ILP happens in the middle, out of sight.](images/hw-pipeline.svg)

Start from one fact about this core: an addition takes **4 cycles** to give its result, and **2 units** can each start a new one every cycle. Run instructions strictly one after another and those units sit idle most of the time.

Everything in the drawing exists to stop that. Run it, one cycle at a time:

### Try it: how many cycles does one addition really cost?

> **What it shows:** 16 additions moving through one core: fetched in program order, waiting in the reorder buffer until their input exists, 4 cycles on one of 2 units, retired in program order. **Start with:** *The page: one running total*, then *8 chains*.

[One-core lab](/programming/parallel-programming/labs/one-core.html#embed ':ignore')

With one running total, each addition waits for the one before: 4 cycles each, and one unit of two starts work once every 4 cycles. With 8 separate totals, both units start an addition every cycle: 0.5 cycles each. The laptop measured 3.96 and 0.52.

That overlap is **instruction-level parallelism (ILP)**: independent instructions from *one* list running at the same time. The program only ever sees the in-order ends.

<details class="callout note hint">
<summary>Quick hint: why the core renames, and why it retires in order</summary>

A program has few register names (16 for whole numbers, 32 for vectors), so unrelated values keep reusing one name. The core **renames**: every new value gets its own hidden slot, so an instruction waits only for a result it really needs.

After a wrong guess at a branch or a missing page, the program must still look as if it ran line by line. So results are made final, **retired**, in the original order. Up to **352 instructions** are in flight between the two ends.

</details>

**One line to keep:** [ILP](/references/glossary?id=ilp "Instruction-Level Parallelism: Independent instructions of one thread running at the same time inside one core.") is one core running independent instructions at once, in the out-of-order middle.

---

## No instruction says "run these together"

ILP has no instruction of its own, and it can't have one. The **instruction set** (x86-64 here), the contract between the chip and all software, promises **sequential behaviour**: every instruction acts as if it ran after the one before. Programs, compilers and debuggers see only that promise: the in-order ends of the drawing.

How a chip keeps the promise is its **microarchitecture**, free to do anything inside as long as the visible result is identical. The chip may cheat, provided nobody can tell. ILP lives in that freedom: the hardware finds it at run time, and software never sees it.

**VLIW** chips (Intel Itanium, many signal processors) chose the other way: each instruction word holds several operations, picked by the compiler to run together.

<details class="callout note hint">
<summary>Quick hint: instruction set vs microarchitecture</summary>

The instruction set says *what* each instruction does, and is the same on every x86-64 chip. The microarchitecture is *how* one chip family does it: its pipeline, buffers and units. "Willow Cove" is the microarchitecture of this laptop's cores.

</details>

---

## The graph decides, the core obeys

If ILP can't be commanded, the amount of it is decided somewhere else: by the **dependencies** between instructions.

![Three graphs of the same 8 additions, each taking 4 cycles. One chain of 8 linked additions: critical path D = 8, 32 cycles. Four chains of 2: D = 2, 8 cycles. Eight independent additions: D = 1, 4 cycles. The bound below: time is at least the larger of D times 4 cycles and 8 additions divided by 2 units. Ari's tip: shorter chains mean shorter time until D times 4 equals 8 divided by 2; past that the 2 units are the limit.](images/hw-dependency-graph.svg)

Draw the work as a graph. Each operation is a dot, and an arrow joins two dots when one needs the other's result. The drawing shows the same 8 additions three ways. Two numbers describe each graph:

- **D**, the critical path: the longest chain of arrows.
- **W**, the work: 8 additions in all three.

A core with **P** units, where each operation takes **L** cycles to give its result, can never beat either limit:

$$T \ge \max\left(D \times L,\; \frac{W}{P}\right)$$

With L = 4 cycles and P = 2 units, as on this core, one chain of 8 is stuck behind its arrows: 32 cycles, while the second unit watches. Eight independent additions hit the units' limit instead: 4 cycles, where both limits meet. The hardware can only overlap what the graph allows.

Yara's running total is the first graph: one chain, each addition waiting 4 cycles for the last.

<details class="callout tip hint ari">
<summary>Ari's rule: you don't control ILP, you control the graph</summary>

The core picks the order. The program decides how long the chains are. Shorten D until D × L reaches W ÷ P, then stop: the units are full.

</details>

**One line to keep:** the critical path D sets the amount of ILP; no core goes below D × L.

---

## Eight numbers in one register

![Blueprint of a 512-bit register zmm0 as 8 lanes of 64 bits, x0 to x7. Lanes 0 to 3 feed FMA unit 0 and lanes 4 to 7 feed FMA unit 1, each doing 4 times a·b + c at once. A 256-bit FMA uses one unit: 4 doubles, 8 FLOPs per cycle. A 512-bit FMA uses both units: 8 doubles, 16 FLOPs. Two 256-bit FMAs, one per unit: also 8 doubles, 16 FLOPs. A watch note: this core joins its two units for one 512-bit FMA, so peak stays 16 FLOPs per cycle either way.](images/hw-lanes.svg)

The second kind of parallelism changes the instruction itself. A **vector register** is wide: 512 bits here, room for 8 numbers of 64 bits (doubles), each in its own **lane**. Each [FMA](/references/glossary?id=fma "Fused Multiply-Add: One instruction that computes a × b + c with a single rounding; it counts as 2 floating-point operations.") unit is 256 bits wide, so one instruction computes `a·b + c` for 4 lanes at once.

That's **data-level parallelism (DLP)**, also called [SIMD](/references/glossary?id=simd "Single Instruction, Multiple Data: An instruction that applies one operation to every value in a wide register."): single instruction, multiple data. Unlike ILP it *is* part of the contract. A vector instruction is defined to work on 4 or 8 lanes, so the compiler or the programmer chooses it.

The catch is at the bottom of the drawing. A 512-bit FMA runs on both 256-bit units at once: two 256-bit FMAs wearing one name. So it doubles nothing here; two separate 256-bit FMAs do the same 16 operations per cycle. Many Xeon server cores differ: they have a second full 512-bit unit.

<details class="callout note hint">
<summary>Quick hint: FMA and FLOPs</summary>

**Fused multiply-add** computes `a·b + c` as one operation. It counts as **2 floating-point operations (FLOPs)**: one multiply, one add. Peak speed is quoted in FLOPs per second.

</details>

### Try it: how much work does one instruction do?

> **What it shows:** the register as 8 lanes, what each FMA unit does in one cycle, and the FLOPs per cycle, next to what the laptop measured. **Start with:** *The page: 256 bits on the laptop*, then *512 bits on the laptop*.

[Lanes lab](/programming/parallel-programming/labs/lanes.html#embed ':ignore')

**One line to keep:** [DLP](/references/glossary?id=dlp "Data-Level Parallelism: One instruction working on several numbers at once, such as one vfmadd213pd on 4 doubles.") is one instruction across several lanes; on this core, 2 units × 4 lanes × 2 = 16 FLOPs per cycle.

---

## What eight cores share

![Blueprint of two cores. Each holds two hardware threads, thread A and thread B, one out-of-order engine, one pair of FMA units and its own L1 and L2. Six more cores like these: private parts multiply. All of them feed one L3 of 24 MB and one memory controller to DRAM with 51.2 GB/s for all 8 cores: shared parts do not multiply. Ari's tip: thread A and B share one engine and one pair of units; SMT fills gaps, it does not add FMA units.](images/hw-private-shared.svg)

The third kind is the one most people mean by "parallel", and the one in Yara's plan: several cores, each running **its own instruction list**. That's **thread-level parallelism (TLP)**. Every core in the drawing has its own engine, units and L1/L2 caches, so 8 cores really do 8 times the work, *of the private parts*.

Two details decide whether that holds:

- **Two hardware threads per core.** One core can hold two instruction lists at once (simultaneous multithreading, [SMT](/references/glossary?id=smt "Simultaneous Multithreading: One core holding two instruction streams at once, sharing its execution units; Intel calls it Hyper-Threading."); Intel says Hyper-Threading). They share **one** engine and **one** pair of units. When one thread waits, the other fills the gap; when both compute flat out, they split the same units. The operating system counts 16 CPUs on this chip, with 8 cores' worth of FMA units behind them.
- **The shared bottom.** L3, the memory controller and DRAM don't multiply with cores: eight cores ask the same controller for data. Its ceiling on this chip is **51.2 GB/s**: 2 channels × 8 bytes × 3200 million transfers per second, with both channels filled with DDR4-3200.

Unlike ILP, [TLP](/references/glossary?id=tlp "Thread-Level Parallelism: Separate threads running on separate cores at the same time.") needs the programmer: the work has to be split into separate lists, and the operating system decides which core runs each one. That choice of core is **affinity**, and it's why the same 8 threads can land on 8 cores or on 4.

### Try it: what do eight cores buy?

> **What it shows:** threads placed on the 8 cores (two CPUs each), the arithmetic they do, and a memory-bound loop beside it on the same scale. **Start with:** *The page: 8 threads, one per core*, then *8 threads, packed in pairs*.

[Cores lab](/programming/parallel-programming/labs/cores.html#embed ':ignore')

**One line to keep:** TLP multiplies the private parts of a core; nothing below L2 multiplies.

---

## Every load is a trip down the ladder

![Blueprint ladder of memory, measured on this laptop. Registers inside the core need no load. L1, 48 KB per core: 1.1 ns, about 5 cycles. L2, 1.25 MB per core: 3 ns, about 13 cycles. L3, 24 MB shared by 8 cores: 10 ns, about 45 cycles. DRAM, 15 GB off the chip: 110 to 125 ns, about 500 cycles. Below: everything moves in 64-byte cache lines of 8 doubles. A watch note: one DRAM load is about 530 cycles, time for about 8,000 FLOPs on this core, so cores mostly wait.](images/hw-memory-ladder.svg)

Everything so far assumed the numbers were already in registers. They rarely are. Each step away from the core holds more and answers later; one load on this laptop took:

| Level | Size | One load | In core cycles |
|---|---|---|---|
| L1 | 48 KB per core | 1.1 ns | about 5 |
| L2 | 1.25 MB per core | 3 ns | about 13 |
| L3 | 24 MB, shared | 10 ns | about 45 |
| DRAM | 15 GB | 110-125 ns | about 500 |

Two facts follow:

- **Data moves in lines, never alone.** Every level hands over a whole **64-byte cache line**: 8 doubles. Reading one number brings its 7 neighbours along for free. Reading numbers scattered across memory pays a full line for each one.
- **The core is much faster than memory.** In the 500 cycles of one DRAM load, this core could do about 8,000 FLOPs. It does mostly none. Caches, the 352 instructions in flight and many loads at once are largely there to hide that wait.

<details class="callout note hint">
<summary>Quick hint: cache</summary>

A cache is a small, fast copy of recently used memory, kept close to the core. If the data is there (a hit), the load is quick. If not (a miss), the line is fetched from the next level down.

</details>

**One line to keep:** every load is a trip down the ladder, and the bottom rung is about 100 times slower than the top.

---

## 450, taken apart

Back to Yara's two numbers: 1.1 billion additions a second for her loop, 513 billion FLOPs a second for the peak test. Every factor between them now has a place on the map:

| What changes | Part of the chip | Factor |
|---|---|---|
| 8 independent chains instead of one running total | the graph, and the 4-cycle wait | × 4 |
| the second unit gets work too | the 2 FMA units | × 2 |
| a multiply-add counts 2 FLOPs, an add counts 1 | the FMA itself | × 2 |
| 4 doubles per instruction | the lanes | × 4 |
| 8 cores | the cores | × 8 |

That's 4 × 2 × 2 × 4 × 8 = **512 times** more per cycle. Her loop ran on one core at about 4.4 GHz, the 8 busy cores at about 3.9, which shrinks 512 to about 450. Every factor accounted for.

Her plan bought the last row. The other four, a factor of 64, were inside the core she already had. In one line, the chip's peak:

$$\text{peak} = \underbrace{8}_{\text{cores (TLP)}} \times \underbrace{2}_{\text{FMA units (ILP)}} \times \underbrace{4}_{\text{lanes (DLP)}} \times 2 \times \text{clock} = 128 \text{ FLOPs per cycle}$$

The FMA units count under ILP because keeping both busy takes independent instructions. The grey part of the map has no factor, and it's why this is a *peak*: if Yara's column lives in DRAM rather than L1, all 8 cores wait on one shared controller.

Every benchmark measures one piece of this map:

| Map part | Benchmark |
|---|---|
| Cores × units × lanes × clock | [HPL](/fields/benchmarks/hpl.md) |
| The grey bottom: memory bandwidth | [STREAM](/fields/benchmarks/stream.md) |
| Beyond one chip: links between GPUs and nodes | [OSU](/fields/benchmarks/osu.md), [NCCL](/fields/benchmarks/nccl.md) |

---

## Never again...

...add threads to a loop before asking what one core is doing with it. Say which kind of parallelism is missing: inside a core (ILP), inside an instruction (DLP) or across cores (TLP). Each lives in a different part of the chip, and each runs out for a different reason.

**Next:** do those five factors really show up when the code runs? [Part 2](/programming/parallel-programming/three-kinds-of-parallelism.md) runs a small program for each box on the map and measures it on this laptop.

## 📜 The Scroll (keep this)

| Kind | Where on the chip | Who finds it | What limits it |
|---|---|---|---|
| ILP | out-of-order engine, inside one core | the hardware, at run time | the critical path D of the dependency graph |
| DLP | lanes of a vector unit | the compiler or programmer | lane width (4 doubles per unit here) |
| TLP | whole cores | the programmer and the OS | the shared parts below L2 |
| Memory | L1 → L2 → L3 → DRAM | | about 1 ns at the top, 120 ns at the bottom; 64-byte lines |

- T ≥ max(D × L, W ÷ P): shorten chains until the units are full.
- 2 hardware threads share one core's units.
- Peak = cores × units × lanes × 2 × clock; memory decides how close a program gets.

## For the curious

- **How the memory times were measured.** A chain of loads where each address comes from the previous load, in random order, so no two loads overlap and the prefetcher can't guess. The array sat on 2 MB pages to keep address-translation misses out. The program is [`latency.c`](/programming/parallel-programming/parallelism-code/latency.c), pinned to one core at about 4.4 GHz. Repeat runs moved the L3 value between about 10 and 16 ns; DRAM between 108 and 127 ns.
- **The 51.2 GB/s ceiling** is Intel's maximum for this chip (2 channels of DDR4-3200). Reading which modules are actually installed needs root, so it wasn't checked on this laptop.
- **Why three kinds, historically.** Until about 2004, chips turned extra transistors into more ILP: deeper pipelines, wider issue, bigger buffers. Programs got faster unchanged. Then real programs ran out of graph width and power ran out of headroom, and the transistors went into more cores and wider lanes instead. Since then, finding parallelism has been partly the programmer's job.
- **The names.** Flynn's classification (1966) calls one instruction list on one data stream SISD, vector lanes SIMD, and many cores MIMD. Hennessy and Patterson organise their architecture textbook around ILP, DLP and TLP.

## References

- Wikipedia, [Sunny Cove (microarchitecture)](https://en.wikipedia.org/wiki/Sunny_Cove_(microarchitecture)): 352-entry reorder buffer, 10 execution ports; Willow Cove is its successor in this laptop.
- WikiChip, [Willow Cove](https://en.wikichip.org/wiki/intel/willow_cove): the 1.25 MB L2.
- AnandTech, [Examining Intel's Ice Lake processors: Sunny Cove](https://at-web1.www.anandtech.com/show/14514/examining-intels-ice-lake-microarchitecture-and-sunny-cove/3).
- Chips and Cheese, [Sunny Cove: Intel's lost generation](https://old.chipsandcheese.com/2022/06/07/sunny-cove-intels-lost-generation/).
- Intel, [Core i7-11800H specifications](https://www.intel.com/content/www/us/en/products/sku/213803/intel-core-i711800h-processor-24m-cache-up-to-4-60-ghz/specifications.html) and the [Intel 64 and IA-32 Architectures Optimization Reference Manual](https://www.intel.com/content/www/us/en/developer/articles/technical/intel64-and-ia32-architectures-optimization.html).
- J. Hennessy and D. Patterson, *Computer Architecture: A Quantitative Approach*: ILP, DLP and TLP; the dependency limits; Tomasulo's out-of-order algorithm.
- M. Flynn, "Very high-speed computing systems", Proceedings of the IEEE, 1966.

<!-- related-block -->
<div class="see-also">

**See also**

- [Compute-Bound vs Memory-Bandwidth-Bound](/fields/generative-ai/llm-inference-performance/compute-bound-vs-memory-bound.md) — Why a 3x faster GPU can give you 1.6x - arithmetic intensity, the ridge point and the roofline, explained with a pizza kitchen and two lines of arithmetic.
- [CPU Affinity](/programming/operating-system/process-cpu-affinity.md) — What CPU affinity is, why pinning processes to cores helps and the challenges of multitasking, and how to set it.
- [Eight Threads, Zero Seconds Saved: Python on Eight Cores](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md) — Eight Python threads take as long as a plain loop, eight processes are five times faster, and with tiny tasks the pool is over 1,400 times slower. When each one pays off, measured.
- [Operating System - Memory Coalescing](/programming/operating-system/memory-coalescing.md) — What memory coalescing is in GPU computing, told as a story, and why threads fetch whole blocks of data instead of single values.
- [Technologies](/programming/operating-system/computer-architectures-technologies.md) — What an instruction set architecture is, how RISC, CISC and RISC-V differ, and how computing power compares.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Benchmark That Beat Its Own Peak: ILP, SIMD and Threads, Measured](/programming/parallel-programming/three-kinds-of-parallelism.md) — Where a CPU's FLOPS come from, measured on a real 8-core laptop - instruction-level parallelism, SIMD and threads - with the C code, the machine instructions and the commands to rerun it yourself.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.

</div>
