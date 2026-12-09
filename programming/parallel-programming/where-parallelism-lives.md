---
id: parallelism-in-the-hardware
title: "Inside One Chip: Where Parallelism Lives"
order: 1
sidebar_label: "1. Where parallelism lives"
summary: The theory before the code - a real 8-core CPU drawn part by part, showing where ILP, SIMD and threads happen and why every core waits on memory.
level: intermediate
type: concept
domains: [systems-and-hpc, benchmarks-and-performance]
tags: [hpc, affinity]
relations:
  related: [three-kinds-of-parallelism, cpu-affinity, llm-perf-compute-vs-memory-bound]
---

# Inside One Chip: Where Parallelism Lives

> **Part 1 of 2: the machine itself.** No code on this page. By the end you'll be able to point at the part of a real CPU where each kind of parallelism happens, and say why all of them end up waiting on memory. [Part 2](/programming/parallel-programming/three-kinds-of-parallelism.md) then measures every box you see here.

"Parallel" sounds like one idea. Inside a CPU it is three different things, done by three different parts of the chip, at three different scales: inside one core, inside one instruction, and across cores.

People mix them up because they all speed things up. They are easy to tell apart once you can see *where* each one lives. So this page draws one real chip, the Intel Core i7-11800H in the laptop used for the measurements, and walks through it.

## The whole chip on one map

![Blueprint of the i7-11800H. Core 0 is opened: a front end that fetches and decodes, an out-of-order engine with 352 instructions in flight (ILP, coral), two 256-bit FMA units and 32 vector registers of 512 bits (DLP, teal), and private L1 48 KB and L2 1.25 MB caches. Cores 1 to 7 are copies (TLP, purple). Below them all: one L3 cache of 24 MB shared by the 8 cores, one memory controller with 2 channels, and 15 GB of DRAM.](images/hw-chip-map.svg)

Read it from the inside out:

- **Core 0** is opened up. Each core is a complete processor: it fetches instructions, decides what to run, computes and keeps its own small caches.
- **Cores 1 to 7** are identical copies of it.
- **Below every core** sit the parts they all share: one L3 cache, one memory controller, and the DRAM outside the chip.

The three colours are the three kinds of parallelism. **Coral** is inside one core (ILP), **teal** is inside one unit (DLP), and **purple** is whole cores (TLP). The rest of the page zooms into each colour, then into the grey parts at the bottom.

<details class="callout note hint">
<summary>Quick hint: what a "unit" is</summary>

An execution unit is the circuit that actually computes, for example adding or multiplying two numbers. Everything else in a core exists to keep the units fed with work and data.

</details>

**So far:** one chip, 8 identical cores, and one shared path to memory under all of them.

## One core: an instruction's journey

![Blueprint of one core, top to bottom. The front end fetches and decodes in program order. Rename removes false dependencies. The reorder buffer holds 352 instructions in flight and the scheduler sends the ready ones first. Execution ports start several each cycle: FMA 0, FMA 1, 2 loads, 2 stores. Retire makes results visible in program order. A bracket marks the top and bottom as in order and the middle as out of order. A note: your program only sees the two in-order ends; ILP happens in the middle, out of sight.](images/hw-pipeline.svg)

A program arrives as a long list of instructions in a fixed order. Follow one of them through the core, top to bottom:

1. **Front end.** Instructions are fetched and decoded **in program order**, several per cycle.
2. **Rename.** Two instructions may use the same register name for unrelated values. The core gives each value its own hidden storage, so that *false* conflict disappears. What remains are the **true** dependencies: an instruction that needs another's result.
3. **Reorder buffer and scheduler.** Up to **352** instructions are in flight here. The scheduler sends each one to a unit as soon as its inputs are ready, **whatever its place in the list**.
4. **Execution ports.** Several instructions start every cycle: two FMA units, two loads, two stores, and more for integer work.
5. **Retire.** Results are made visible **in program order** again, as if everything had run one by one.

The middle of the core works out of order, the two ends in order. That middle is **instruction-level parallelism (ILP)**: independent instructions from *one* list running at the same time.

**So far:** ILP is the core running independent instructions of one list at once, in the out-of-order middle.

## Why nobody writes ILP down

Here's the part that surprises people. There is no instruction that says "run these two together". And there can't be, because of a contract.

The **instruction set** (x86-64 here) is a contract between the chip and all software. It promises **sequential behaviour**: every instruction acts as if it ran after the one before it. Your program, the compiler and the debugger only ever see that promise: the two in-order ends of the drawing above.

How a chip keeps the promise is its **microarchitecture**, and it is free to do anything inside, as long as the visible result is identical. ILP lives entirely in that freedom. So the hardware finds it, at run time, and software never sees it happen.

It doesn't have to be this way. **VLIW** chips (Intel Itanium, many signal processors) put ILP into the contract: each instruction word holds several operations that run together, chosen by the compiler. x86 and ARM chose the other way.

<details class="callout note hint">
<summary>Quick hint: instruction set vs microarchitecture</summary>

The instruction set says *what* each instruction does, and is the same on every x86-64 chip. The microarchitecture is *how* one chip family does it: its pipeline, buffers and units. "Willow Cove" is the microarchitecture of this laptop's cores.

</details>

## The graph the core sees

If you can't command ILP, what decides how much of it there is? The **dependencies** between instructions.

![Three graphs of the same 8 additions, each taking 4 cycles. One chain of 8 linked additions: critical path D = 8, 32 cycles. Four chains of 2: D = 2, 8 cycles. Eight independent additions: D = 1, 4 cycles. The bound below: time is at least the larger of D times 4 cycles and 8 additions divided by 2 units. Ari's tip: shorter chains mean shorter time until D times 4 equals 8 divided by 2; past that the 2 units are the limit.](images/hw-dependency-graph.svg)

Draw the work as a graph. Each operation is a dot, and an arrow joins two dots when one needs the other's result. The drawing shows the same 8 additions three ways. Two numbers describe each graph:

- **D**, the critical path: the longest chain of arrows.
- **W**, the work: 8 additions in all three.

A core with **P** units, where each operation takes **L** cycles to give its result, can never beat either limit:

$$T \ge \max\left(D \times L,\; \frac{W}{P}\right)$$

With L = 4 cycles and P = 2 units, as on this core: one chain is stuck behind its arrows (32 cycles). Eight independent additions hit the units' limit (4 cycles), where both limits meet. That's what "the hardware finds ILP" really means: it can only overlap what the graph allows.

<details class="callout tip hint ari">
<summary>Ari's rule: you don't control ILP, you control the graph</summary>

The core picks the order. You decide how long the chains are. Shorten D until D × L reaches W ÷ P, then stop: the units are full.

</details>

**So far:** the amount of ILP is set by the critical path D; the hardware can't go below D × L.

## One instruction, many numbers: lanes

![Blueprint of a 512-bit register zmm0 as 8 lanes of 64 bits, x0 to x7. Lanes 0 to 3 feed FMA unit 0 and lanes 4 to 7 feed FMA unit 1, each doing 4 times a·b + c at once. A 256-bit FMA uses one unit: 4 doubles, 8 FLOPs per cycle. A 512-bit FMA uses both units: 8 doubles, 16 FLOPs. Two 256-bit FMAs, one per unit: also 8 doubles, 16 FLOPs. A watch note: this core joins its two units for one 512-bit FMA, so peak stays 16 FLOPs per cycle either way.](images/hw-lanes.svg)

The second kind of parallelism changes the instruction itself. A **vector register** is wide: 512 bits here, room for 8 numbers of 64 bits (doubles), each in its own **lane**. An FMA unit is 256 bits wide, so one instruction computes `a·b + c` for 4 lanes at once.

This is **data-level parallelism (DLP)**, also called SIMD: single instruction, multiple data. Unlike ILP it *is* part of the contract. A vector instruction is defined to work on 4 or 8 lanes, so the compiler or the programmer chooses it.

Note the catch at the bottom of the drawing. A 512-bit FMA doesn't double anything on this core: it uses both 256-bit units together. Two 256-bit FMAs, one per unit, do the same 16 operations per cycle. Other chips differ: many Xeon server cores have a second full 512-bit unit.

<details class="callout note hint">
<summary>Quick hint: FMA and FLOPs</summary>

**Fused multiply-add** computes `a·b + c` as one operation. It counts as **2 floating-point operations (FLOPs)**: one multiply, one add. Peak speed is quoted in FLOPs per second.

</details>

**So far:** DLP is one instruction across several lanes; on this core, 2 units × 4 lanes × 2 = 16 FLOPs per cycle.

## Many cores, and what they share

![Blueprint of two cores. Each holds two hardware threads, thread A and thread B, one out-of-order engine, one pair of FMA units and its own L1 and L2. Six more cores like these: private parts multiply. All of them feed one L3 of 24 MB and one memory controller to DRAM with 51.2 GB/s for all 8 cores: shared parts do not multiply. Ari's tip: thread A and B share one engine and one pair of units; SMT fills gaps, it does not add FMA units.](images/hw-private-shared.svg)

The third kind is the one most people mean by "parallel": several cores, each running **its own instruction list**. That's **thread-level parallelism (TLP)**. Every core in the drawing has its own engine, units and L1/L2 caches, so 8 cores really do 8 times the work, *of the private parts*.

Two details decide whether that holds:

- **Two hardware threads per core.** One core can hold two instruction lists at once (simultaneous multithreading, SMT; Intel says Hyper-Threading). They share **one** engine and **one** pair of units. When one thread waits, the other fills the gap. When both compute flat out, they split the same units. So "16 CPUs" on this chip is 8 cores' worth of FMA units.
- **The shared bottom.** L3, the memory controller and DRAM do not multiply with cores. Eight cores ask the same controller for data. Its ceiling on this chip is 51.2 GB/s: 2 channels × 8 bytes × 3200 million transfers per second, with both channels filled with DDR4-3200.

Unlike ILP, TLP needs the programmer: the work has to be split into separate lists, and the operating system decides which core runs each one. That choice of core is **affinity**, and it's why the same 8 threads can land on 8 cores or on 4.

**So far:** TLP multiplies the private parts of a core; it doesn't multiply anything below L2.

## Memory: distance is time

![Blueprint ladder of memory, measured on this laptop. Registers inside the core need no load. L1, 48 KB per core: 1.1 ns, about 5 cycles. L2, 1.25 MB per core: 3 ns, about 13 cycles. L3, 24 MB shared by 8 cores: 10 ns, about 45 cycles. DRAM, 15 GB off the chip: 110 to 125 ns, about 500 cycles. Below: everything moves in 64-byte cache lines of 8 doubles. A watch note: one DRAM load is about 530 cycles, time for about 8,000 FLOPs on this core, so cores mostly wait.](images/hw-memory-ladder.svg)

Everything so far assumed the numbers were already in registers. They rarely are. Each step away from the core holds more, and takes longer to answer. These are the times one load took on this laptop, from each level:

| Level | Size | One load | In core cycles |
|---|---|---|---|
| L1 | 48 KB per core | 1.1 ns | about 5 |
| L2 | 1.25 MB per core | 3 ns | about 13 |
| L3 | 24 MB, shared | 10 ns | about 45 |
| DRAM | 15 GB | 110-125 ns | about 500 |

Two facts follow:

- **Data moves in lines, never alone.** Every level hands over a whole **64-byte cache line**: 8 doubles. Reading one number brings its 7 neighbours for free. Reading numbers scattered across memory pays a full line for each one.
- **The core is much faster than memory.** In the 500 cycles of one DRAM load, this core could do about 8,000 FLOPs. Caches, the 352 slots in flight and many loads at once are largely there to hide that wait.

<details class="callout note hint">
<summary>Quick hint: cache</summary>

A cache is a small, fast copy of recently used memory, kept close to the core. If the data is there (a hit), the load is quick. If not (a miss), the line is fetched from the next level down.

</details>

**So far:** every load is a trip down the ladder, and the bottom rung is about 100 times slower than the top.

## Back to the map: one formula

Now every coloured box on the first map has a number, and they multiply into the chip's peak:

$$\text{peak} = \underbrace{8}_{\text{cores (TLP)}} \times \underbrace{2}_{\text{FMA units (ILP)}} \times \underbrace{4}_{\text{lanes (DLP)}} \times 2 \times \text{clock} = 128 \text{ FLOPs per cycle}$$

The FMA units count under ILP because keeping both busy takes independent instructions: that's the graph from earlier. The grey part of the map has no factor in this formula. It's the reason the formula is a *peak*: any work that waits on memory runs at the speed of the ladder, not of the cores.

Every benchmark measures one piece of this map:

| Map part | Benchmark |
|---|---|
| Cores × units × lanes × clock | [HPL](/fields/benchmarks/hpl.md) |
| The grey bottom: memory bandwidth | [STREAM](/fields/benchmarks/stream.md) |
| Beyond one chip: links between GPUs and nodes | [OSU](/fields/benchmarks/osu.md), [NCCL](/fields/benchmarks/nccl.md) |

## Never again...

...say "parallel" without saying which kind. Inside a core (ILP), inside an instruction (DLP), or across cores (TLP): each lives in a different part of the chip, and each runs out for a different reason.

## 📜 The Scroll (keep this)

| Kind | Where on the chip | Who finds it | What limits it |
|---|---|---|---|
| ILP | out-of-order engine, inside one core | the hardware, at run time | the critical path D of the dependency graph |
| DLP | lanes of a vector unit | the compiler or programmer | lane width (4 doubles per unit here) |
| TLP | whole cores | the programmer and the OS | the shared parts below L2 |
| Memory | L1 → L2 → L3 → DRAM | | about 1 ns at the top, 120 ns at the bottom; 64-byte lines |

- T ≥ max(D × L, W ÷ P): shorten chains until the units are full.
- 2 hardware threads share one core's units.
- Peak = cores × units × lanes × 2 × clock; memory decides how close you get.

**Next:** [Part 2](/programming/parallel-programming/three-kinds-of-parallelism.md) runs a small program for each box on the map and measures it on this laptop.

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
