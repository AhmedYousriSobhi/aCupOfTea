# Parallel Programming - Overview

> Techniques for concurrent and parallel execution in Python and other languages. By the end you'll know which flavor of "doing many things at once" to reach for.

One worker is slow. Ten workers could be faster, if they can split the job and talk to each other. That's parallel programming. The ways to do it range from threads and processes on one machine to many machines passing messages, and GPUs.

---

## The route

| Page | The question it answers |
|---|---|
| [parallel-programmer-journey](/programming/parallel-programming/parallel-programmer-journey.md) | The field told as a role: from one slow loop to thousands of GPUs, and where it branches |
| [where-parallelism-lives](/programming/parallel-programming/where-parallelism-lives.md) | Where on a real chip do ILP, SIMD and threads happen, and why does every core wait on memory? |
| [three-kinds-of-parallelism](/programming/parallel-programming/three-kinds-of-parallelism.md) | How do you measure each of them on your own machine? |
| [mpi](/programming/parallel-programming/mpi.md) | How do separate processes, even on separate machines, send each other messages? |

---

## Who this is for

Anyone whose job is too big or too slow for a single process.

---

## Contents

| File | Description |
|------|-------------|
| [where-parallelism-lives](/programming/parallel-programming/where-parallelism-lives.md) | Part 1, theory: one 8-core CPU drawn part by part, no code |
| [three-kinds-of-parallelism](/programming/parallel-programming/three-kinds-of-parallelism.md) | Part 2, practice: ILP, SIMD and threads measured, with the peak-FLOPS formula |
| [mpi](/programming/parallel-programming/mpi.md) | Message Passing Interface for distributed computing |

| Directory | Description |
|-----------|-------------|
| [parallelism-code](/programming/parallel-programming/parallelism-code/build.sh) | The C programs and scripts behind both parts |
| [labs](/programming/parallel-programming/where-parallelism-lives.md?id=try-it-how-many-cycles-does-one-addition-really-cost) | Interactive labs inside Part 1: one core cycle by cycle, vector lanes, and threads on 8 cores |

So far this folder holds the CPU foundations page and the MPI references. Memory, placement and GPU parallelism are not written yet.
