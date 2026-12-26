<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/benchmarks/">Benchmarks</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/benchmarks/performance-engineering-journey">📍 Find in the palace</a></nav>

# The Performance Engineer's Journey: Is It Fast, and Compared to What?

<!-- related-block -->
<div class="reading-time">Beginner · Journey · 4 min read · Updated 11 Dec 2026</div>


> One field, told from the inside. Ari is a composite, not a real person, wearing a third hat after [the sysadmin](/fields/system-administration/sysadmin-journey.md) and [the DevOps](/fields/devops/devops-journey.md) ones. The order of the stages is the usual one, and every page this points to is real. Read it once from above, then follow whichever door pulls at you.

---

## A faster GPU, and a slower surprise

A new [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") arrives, three times faster on the datasheet. The job runs 1.6 times faster. Somebody asks where the rest went, and somebody has to answer with more than a shrug. (The page [Compute-Bound vs Memory-Bandwidth-Bound](/fields/generative-ai/llm-inference-performance/compute-bound-vs-memory-bound.md) starts from exactly this gap.)

That question is the field. "Fast" means nothing alone. It means fast compared to a ceiling you can work out, and the work is finding which ceiling you hit.

---

## Stage 1: how fast could it possibly go?

*What is the best this machine can do?* You can write it as arithmetic: cores, clock, operations per cycle. Then you run something that tries to reach it, and see how far short it falls and why. The classic is HPL, the benchmark behind the TOP500: [HPL: The Benchmark That Built the TOP500](/fields/benchmarks/hpl.md) covers what it measures, how to calculate the theoretical peak, and why real GFLOPS fall short.

Ari's habit from this stage is the one the field runs on: **never read a number without its ceiling.** 400 GFLOPS means nothing until you know whether the peak is 450 or 4,000.

## Stage 2: what is the memory doing?

*Is it waiting for data?* Often the arithmetic is idle because the memory cannot feed it. That is why memory bandwidth deserves a benchmark early: [STREAM & BabelStream](/fields/benchmarks/stream.md) covers how to choose and run them, including array sizing on a big GPU.

## Stage 3: where do the processes sit?

*Did I put the work where the memory is?* A job can be correct and slow only because its processes landed on the wrong side of the machine. Placement is part of performance: [Parallel Execution and Affinity](/fields/benchmarks/parallel-execution-affinity-master-guide.md) covers [NUMA](/references/glossary?id=numa "Non-Uniform Memory Access: A design where memory is attached to particular CPU sockets, so reaching near memory is faster than reaching far memory."), binding syntax and GPU mapping.

## Stage 4: the GPUs have to talk

*Why is a healthy node slower than its datasheet?* Because the number on the datasheet is not the number a collective operation can reach. [481 GB/s on a 900 GB/s Link](/fields/benchmarks/nccl.md) explains why such a node is still healthy, and how to read time, algbw and busbw. And when it really is broken, [Eight GPUs in nvidia-smi, Zero in CUDA](/fields/benchmarks/nccl-failure-symptoms.md) sorts the failures by what you see.

## Stage 5: one picture for everything

Eventually the questions collapse into one drawing, the roofline: is this work limited by arithmetic or by memory? Once you have it, you can judge a proposal on a whiteboard.

- The idea: [Compute-Bound vs Memory-Bandwidth-Bound](/fields/generative-ai/llm-inference-performance/compute-bound-vs-memory-bound.md).
- Applied to a language model: [LLM Inference on the Roofline](/fields/generative-ai/llm-inference-performance/llm-inference-on-the-roofline.md) and [Sizing a 70B Model with a Pencil](/fields/generative-ai/llm-inference-performance/sizing-a-70b-model.md).
- Judging the fixes: [Optimizations, Mapped to the Roofline](/fields/generative-ai/llm-inference-performance/optimizations-on-the-roofline.md).

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Computing the ceiling first | a measurement without a limit to compare it to is just a number |
| Asking what is waiting | the slow part is rarely the part that looks busy |
| Treating placement as part of the program | the same code on the wrong cores is a different program |
| Trusting a benchmark only after you know what it measures | a good result on the wrong test proves nothing |

## From above: where this field branches

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| Systems administration | the machine is slow because something is wrong, not because of the code | [The Sysadmin Journey](/fields/system-administration/sysadmin-journey.md) |
| Schedulers | the scheduler decides where the job lands | [Keep the Job on One Switch](/fields/schedulers/slurm-ai-clusters/topology-aware-placement.md) |
| The machine learning side | the people whose jobs you measure | [Launching Distributed Training on Slurm](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md) |
| Storage and fabric | the GPUs are waiting for data or for each other | [RDMA, InfiniBand and GPUDirect](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) |
| DevOps | booked is not busy | [Booked Is Not Busy](/fields/devops/kubernetes/gpu-allocation-vs-utilization.md) |
| The business side | what an HPC team is for, and who it serves | [HPC Systems](/business/hpc-industry/101-hpc.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one and which other worlds they reach, and lets you look at a neighbour without leaving.

<!-- related-block -->
<div class="see-also">

**See also**

- [481 GB/s on a 900 GB/s Link: What NCCL's Numbers Really Measure](/fields/benchmarks/nccl.md) — Why an 8×H200 node that shows 481.88 GB/s on a 900 GB/s NVLink is healthy: what NCCL and all-reduce do, ring vs tree, how all_reduce_perf runs, and how to read time, algbw and busbw.
- [Compute-Bound vs Memory-Bandwidth-Bound](/fields/generative-ai/llm-inference-performance/compute-bound-vs-memory-bound.md) — Why a 3x faster GPU can give you 1.6x - arithmetic intensity, the ridge point and the roofline, explained with a pizza kitchen and two lines of arithmetic.
- [HPL: The Benchmark That Built the TOP500 (and Why Your GFLOPS Number Lies a Little)](/fields/benchmarks/hpl.md) — A deep dive into HPL: what it measures, how to calculate theoretical peak, why GFLOPS fall short of it, and how HPL-GPU differs.
- [Parallel Execution & Affinity: The Layer Cake Nobody Draws Correctly](/fields/benchmarks/parallel-execution-affinity-master-guide.md) — How to place processes, threads and GPUs on a node: srun vs mpirun, NUMA, CPU binding syntax and GPU mapping, with tuning advice for HPL and NCCL.
- [STREAM & BabelStream: Measuring the Thing Everyone Forgets to Measure](/fields/benchmarks/stream.md) — Why memory bandwidth deserves a benchmark first, and how to choose and run STREAM, BabelStream or STREAM-GPU, including array sizing on an H200.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The DevOps Journey: From Doing It by Hand to Changing a Fleet Safely](/fields/devops/devops-journey.md) — A field told as a role, why DevOps starts the second time you do something by hand, the stages from one command on many machines to safe changes, and where it branches.
- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
