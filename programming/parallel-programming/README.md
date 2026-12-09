# Parallel Programming - Overview

> Techniques for concurrent and parallel execution in Python and other languages. By the end you'll know which flavor of "doing many things at once" to reach for.

One worker is slow. Ten workers could be faster, if they can split the job and talk to each other. That's parallel programming. The ways to do it range from threads and processes on one machine to many machines passing messages, and GPUs.

---

## The route

| Page | The question it answers |
|---|---|
| [three-kinds-of-parallelism](/programming/parallel-programming/three-kinds-of-parallelism.md) | Where do a CPU's FLOPS come from: ILP, SIMD or threads? Measured, with code to rerun |
| [mpi](/programming/parallel-programming/mpi.md) | How do separate processes, even on separate machines, send each other messages? |

---

## Who this is for

Anyone whose job is too big or too slow for a single process.

---

## Contents

| File | Description |
|------|-------------|
| [three-kinds-of-parallelism](/programming/parallel-programming/three-kinds-of-parallelism.md) | ILP, SIMD and threads measured on one 8-core CPU, with the peak-FLOPS formula |
| [mpi](/programming/parallel-programming/mpi.md) | Message Passing Interface for distributed computing |

| Directory | Description |
|-----------|-------------|
| [parallelism-code](/programming/parallel-programming/parallelism-code/build.sh) | The C programs and scripts behind three-kinds-of-parallelism |

So far this folder holds the CPU foundations page and the MPI references. Memory, placement and GPU parallelism are not written yet.
