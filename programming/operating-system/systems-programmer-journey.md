---
id: systems-programmer-journey
title: "The Systems Programmer's Journey: From np.zeros to the Machine Underneath"
sidebar_label: "The systems programmer journey"
summary: A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.
level: beginner
type: journey
status: stable
domains: [software-engineering, systems-and-hpc]
relations:
  related: [memory-bugs-and-tools, cpu-affinity, linux-memory-free-vs-available, linux-mem-psi, containers-101, cuda-101, parallel-programmer-journey, sysadmin-journey]
---
# The Systems Programmer's Journey: From np.zeros to the Machine Underneath

> One field, told from the inside. Ari is a composite, not a real person, and this is the seat of the one who asks what the operating system is doing under the code. The order of the stages is the usual one, and every page this points to is real. Read it once from above, then follow whichever door pulls at you.

---

## One line of Python

You write `x = np.zeros(1000)` and move on. Underneath, the operating system finds memory, makes sure nobody can read what the last program left there, and decides which CPU core runs your process. (That is the opening of the [Operating System overview](/programming/operating-system/README.md).)

You do not need to build an OS to benefit. Knowing the basics tells you why code is slow and where to look. This journey is the order in which those layers show up.

---

## Stage 1: the machine's own language

*What is the CPU actually running?* An instruction set, and the differences between RISC, CISC and RISC-V: [Technologies](/programming/operating-system/computer-architectures-technologies.md).

## Stage 2: memory, and why it starts as zeros

*Where does a program's memory come from?* The operating system hands it out, and fresh memory is filled with zeros: [Empty Memory Fill with Zeros?!](/programming/operating-system/memory-empty-zero-filling.md). When a program misuses its memory, the symptoms are segfaults, leaks, overflows and use after free: [Three of Four Exited Zero](/programming/operating-system/memory-bugs.md) shows what each does when run and which tools catch which.

Ari's first habit: **run the tool, not only the compiler.** Three of the four bugs on that page exit with status zero.

## Stage 3: which core runs it

*Why is it slow on a fast machine?* Pinning processes to cores can help, and the page covers the challenges of multitasking: [CPU Affinity](/programming/operating-system/process-cpu-affinity.md). For whole jobs, [Parallel Execution and Affinity](/fields/benchmarks/parallel-execution-affinity-master-guide.md) goes further.

## Stage 4: memory on a GPU

*Why does the order threads read memory matter?* Threads fetch whole blocks of data, not single values: [Memory Coalescing](/programming/operating-system/memory-coalescing.md), and [CUDA 101](/fields/libraries-frameworks-containers/101-cuda.md) shows the path of code from CPU to GPU.

## Stage 5: when memory runs short

*What does the system do when RAM runs out?* Free memory near zero is normal ([The Server That Looked Full](/fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available.md)), and the better alarm is the time tasks lose: [Pressure Stall Information](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md).

## Stage 6: the box around the program

*What is a container, below the name?* [Containers 101](/fields/libraries-frameworks-containers/101-containers.md) starts from boot, kernel and user space, then namespaces and cgroups.

The second habit: **ask what the kernel is doing for you.** Most "mysterious" slowness has an answer in one of these layers.

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Seeing the layer under the code | the slow part is rarely the line you are looking at |
| Using tools over trust | a program that exits zero can still be wrong |
| Memory as a shared resource | one program's habit is another's pressure |
| Placement | where a process runs changes how fast it is |

## From above: where this field branches

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| Parallel programming | more cores, more care | [The Parallel Programmer's Journey](/programming/parallel-programming/parallel-programmer-journey.md) |
| Systems administration | the same layers, from the operator's seat | [The Sysadmin Journey](/fields/system-administration/sysadmin-journey.md) |
| Reliability | what happens when memory really runs out | [The Reliability Engineer's Journey](/fields/system-administration/cluster-reliability-journey.md) |
| Performance | measuring what the hardware can do | [The Performance Engineer's Journey](/fields/benchmarks/performance-engineering-journey.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one and which other worlds they reach, and lets you look at a neighbour without leaving.
