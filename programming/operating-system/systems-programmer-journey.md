<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/operating-system/">Operating System</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/operating-system/systems-programmer-journey">📍 Find in the palace</a></nav>

# The Systems Programmer's Journey: From np.zeros to the Machine Underneath

<!-- related-block -->
<div class="reading-time">Beginner · Journey · 4 min read · Updated 11 Dec 2026</div>


> One field, told from the inside. Ari is a composite, not a real person, and this is the seat of the one who asks what the operating system is doing under the code. The order of the stages is the usual one, and every page this points to is real. Read it once from above, then follow whichever door pulls at you.

---

## One line of Python

You write `x = np.zeros(1000)` and move on. Underneath, the operating system finds memory, makes sure nobody can read what the last program left there, and decides which [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") core runs your process. (That is the opening of the [Operating System overview](/programming/operating-system/README.md).)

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

*Why does the order threads read memory matter?* Threads fetch whole blocks of data, not single values: [Memory Coalescing](/programming/operating-system/memory-coalescing.md), and [CUDA 101](/fields/libraries-frameworks-containers/101-cuda.md) shows the path of code from CPU to [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.").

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

<!-- related-block -->
<div class="see-also">

**See also**

- [Containers 101](/fields/libraries-frameworks-containers/101-containers.md) — Containers from the ground up: the kernel they share, namespaces (what a process sees), cgroups (what it may use), and one built by hand without Docker.
- [CPU Affinity](/programming/operating-system/process-cpu-affinity.md) — What CPU affinity is, why pinning processes to cores helps and the challenges of multitasking, and how to set it.
- [CUDA 101](/fields/libraries-frameworks-containers/101-cuda.md) — What CUDA is and why it is named that, what a thread really is, memory coalescing, and the path of code from CPU to GPU.
- [Pressure Stall Information: Measuring Time Lost, Not Bytes Left](/fields/system-administration/linux-memory-pressure/memory-pressure-psi.md) — How to read /proc/pressure/memory, why the share of time tasks spend stalled is a better alarm than free bytes, and how to get woken by the kernel the moment a threshold is crossed.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.
- [The Server That Looked Full: Free vs Available Memory, Cache, and What Is Really Used](/fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available.md) — One real free -h snapshot explained - why free is the wrong number, what buff/cache and shared hold, why the columns sum above total, and how to find what is really used.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.
- [Three of Four Exited Zero: Memory Bugs in C and the Tools That Catch Them](/programming/operating-system/memory-bugs.md) — Segfaults, leaks, buffer overflows and use after free in C, what each does when run, and which of GCC, Clang, ASan and Valgrind catches it, with real output.

</div>
