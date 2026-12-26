<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/parallel-programming/">Parallel Programming</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/parallel-programming/parallel-programmer-journey">📍 Find in the palace</a></nav>

# The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs

<!-- related-block -->
<div class="reading-time">Beginner · Journey · 4 min read · Updated 23 Dec 2026</div>


> One field, told from the inside. Ari is a composite, not a real person, and this is the seat of the one who writes the code the cluster runs. The order of the stages is the usual one, and every page this points to is real. Read it once from above, then follow whichever door pulls at you.

---

## One loop, three days

The simulation takes three days. Someone says "just run it on more cores", and Ari finds out the hard way that this sentence hides four different questions: more of what, on which machine, started by whom, and talking over what.

Parallel programming is the craft of answering those, in that order. Most of the surprises, like a job that gets slower with more workers, come from skipping one.

---

## Stage 1: where the speed lives

*What can a single chip actually do at once?* Before any new code, look at the chip. Speed hides in three places: instructions overlapping inside a core, one instruction working on many numbers (SIMD), and many cores. And all of them wait on memory.

- Drawn part by part: [Where Parallelism Lives](/programming/parallel-programming/where-parallelism-lives.md).
- Measured on a real laptop: [The Benchmark That Beat Its Own Peak](/programming/parallel-programming/three-kinds-of-parallelism.md).

Ari's first habit: **measure before you parallelize.** Know what one core can do, then ask whether more cores are even the missing piece.

## Stage 2: the names, then the model

*Which of these tools is which?* OpenMP and Open [MPI](/references/glossary?id=mpi "Message Passing Interface: The standard way for processes, on one machine or many, to exchange messages; Open MPI is a common implementation.") differ by one space and share almost nothing, and the 1990s story of how two tribes each solved one problem explains why both exist.

- [Not Twins, Not Even Cousins](/fields/system-administration/openmp-and-open-mpi/the-name-mixup.md).
- [Two Tribes, One Problem](/fields/system-administration/openmp-and-open-mpi/where-they-came-from.md).
- The one mental model: [Cooks and Kitchens: Threads, Ranks](/fields/system-administration/openmp-and-open-mpi/threads-and-ranks.md), where you run a tiny program of each kind and watch the difference, including a data race.
- Your first MPI exchange, and why it hangs when the message grows: [MPI](/programming/parallel-programming/mpi.md).

## Stage 3: reading what you inherit

*Is this code OpenMP, MPI, or both?* You will meet someone else's program long before you write your own. [Know It on Sight](/fields/system-administration/openmp-and-open-mpi/spotting-openmp-and-mpi-code.md) is the 30-second field guide: include lines, pragmas, function prefixes, compile flags and job scripts.

## Stage 4: both at once, and the trap

*Why did adding threads make it slower?* Big jobs use MPI across nodes and OpenMP inside them, and the default pinning can quietly put every thread on one core. [Kitchens With Cooks](/fields/system-administration/openmp-and-open-mpi/hybrid-and-the-binding-trap.md) shows the trap; the placement guide behind it is [Parallel Execution and Affinity](/fields/benchmarks/parallel-execution-affinity-master-guide.md).

## Stage 5: who starts the ranks?

*How does my program actually get launched on a cluster?* Through a scheduler that decides where ranks land and how they find each other: [Who Starts the Ranks?](/fields/system-administration/openmp-and-open-mpi/mpi-and-openmp-under-slurm.md) for Slurm, and [No Login Node, No Hostfile](/fields/system-administration/openmp-and-open-mpi/mpi-and-openmp-on-kubernetes.md) for Kubernetes.

## Stage 6: the GPU

*What changes when the workers are thousands of small threads?* A different machine with a different habit, and the same measure-first rule.

- [CUDA 101](/fields/libraries-frameworks-containers/101-cuda.md): what a thread really is, memory coalescing, and the path from [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") to [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.").
- [PyTorch 101](/fields/libraries-frameworks-containers/101-pytorch.md) and [PyTorch DDP](/fields/libraries-frameworks-containers/102-pytorch-ddp.md): what the averaging does, and the data split it leaves to you.
- Launching it for real: [Launching Distributed Training on Slurm](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md).

And when the standards move, [Two Tickets About the Future](/fields/system-administration/openmp-and-open-mpi/where-they-are-going.md) says what to rewrite and what never expires.

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Measuring a baseline | speedup only means something against a number you took first |
| Threads versus ranks | shared memory and separate memory break in different ways |
| Placement | the same code on the wrong cores is a different program |
| Asking who launches | a correct program can still start wrong |

## From above: where this field branches

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| Performance engineering | why the ceiling is where it is | [The Performance Engineer's Journey](/fields/benchmarks/performance-engineering-journey.md) |
| Schedulers | the program meets the queue | [The Slurm Admin's Journey](/fields/schedulers/slurm-admin-journey.md) |
| Kubernetes | MPI without a login node | [The Kubernetes Journey](/fields/devops/kubernetes/kubernetes-journey.md) |
| Machine learning | the jobs that want all those GPUs | [The LLM Engineer's Journey](/fields/generative-ai/llm-engineer-journey.md) |
| The machines themselves | what the nodes are doing under your ranks | [The Sysadmin Journey](/fields/system-administration/sysadmin-journey.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one and which other worlds they reach, and lets you look at a neighbour without leaving.

<!-- related-block -->
<div class="see-also">

**See also**

- [450 Times Slower Than Its Own Chip: Where Parallelism Lives](/programming/parallel-programming/where-parallelism-lives.md) — The theory before the code - a real 8-core CPU drawn part by part, showing where ILP, SIMD and threads happen and why every core waits on memory.
- [Cooks and Kitchens: Threads, Ranks and the One Mental Model](/fields/system-administration/openmp-and-open-mpi/threads-and-ranks.md) — Run one tiny program of each kind and watch the difference - OpenMP threads sharing one memory (and a data race), MPI ranks with separate memory (and a reduction) - on a real 4-core machine.
- [CUDA 101](/fields/libraries-frameworks-containers/101-cuda.md) — What CUDA is and why it is named that, what a thread really is, memory coalescing, and the path of code from CPU to GPU.
- [Kitchens With Cooks: Hybrid MPI+OpenMP and the Binding Trap](/fields/system-administration/openmp-and-open-mpi/hybrid-and-the-binding-trap.md) — Why big jobs use MPI across nodes and OpenMP inside them, and the default - Open MPI pinning each rank to one core - that makes your threads queue on a single CPU. Tested, with the fix.
- [Launching Distributed Training on Slurm: srun, torchrun, and the Rank Contract](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md) — Why a 2-node training job can run on one node, the environment PyTorch needs from Slurm, launching with srun or torchrun, and the double-launch trap - tested with PyTorch 2.15 on Slurm 23.11.
- [The 96 Bytes That Froze Two Processes: Your First MPI Exchange](/programming/parallel-programming/mpi.md) — Two MPI processes swap 4,000 bytes in a blink. With 4,096 they freeze forever, busy and silent. What MPI_Send really promises, a test that catches the bug at 8 bytes, and the one-call fix.
- [The Benchmark That Beat Its Own Peak: ILP, SIMD and Threads, Measured](/programming/parallel-programming/three-kinds-of-parallelism.md) — Where a CPU's FLOPS come from, measured on a real 8-core laptop - instruction-level parallelism, SIMD and threads - with the C code, the machine instructions and the commands to rerun it yourself.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.
- [The Wrong Answer That Never Changed: Sharing One Counter Between Threads](/programming/parallel-programming/the-wrong-answer-that-never-changed.md) — Eight threads count to the same wrong number every time. Why the compiler makes a race look trustworthy, what a lock really costs, and a playground of 480 recorded programs.
- [Who Starts the Ranks? OpenMP and MPI Under Slurm](/fields/system-administration/openmp-and-open-mpi/mpi-and-openmp-under-slurm.md) — How Slurm launches MPI ranks and OpenMP threads - srun direct launch, mpirun inside an allocation, PMIx as the address book, and how ntasks and cpus-per-task decide the binding trap from part 5.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.
- [The Image Processing Journey: From a Scan That Opened Black to Seeing at Many Scales](/fields/digital-image-processing/image-processing-journey.md) — A field told as a role, from an image that opened black through brightness, filters, edges, geometry and noise to the Fourier view and wavelets, and where the work branches.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
