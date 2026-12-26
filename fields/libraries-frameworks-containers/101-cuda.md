
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/libraries-frameworks-containers/">Libraries, Frameworks &amp; Containers</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/libraries-frameworks-containers/101-cuda">📍 Find in the palace</a></nav>

# 101 - Cuda

<!-- related-block -->
<div class="reading-time">Concept · 7 min read · Updated 11 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a></div>


# CUDA
[CUDA](/references/glossary?id=cuda "Compute Unified Device Architecture: NVIDIA's platform and programming model for running general-purpose code on its GPUs.") (Compute Unified Device Architecture) is a parallel computing platform and application programming interface (API) developed by Nvidia. It allows software to leverage certain types of graphics processing units (GPUs) for accelerated general-purpose processing, a concept known as general-purpose computing on GPUs (GPGPU).

In sampler terms, it is a tool developed by Nvidia, to introduce the capabilities of being able to use Graphic cards to do generic computations. This changes the vision of the future GPUs cards to be more general-purpose hardware platforms, for scientific computing and parallel workloads.


# Why the name CUDA?
The name CUDA stands for Compute Unified Device Architecture. It was coined by Nvidia when they introduced their parallel computing platform and API for GPUs. Let’s break down the name:

- Compute:
  - Refers to the ability of GPUs to perform general-purpose computations beyond graphics rendering.
  - Nvidia wanted to emphasize that GPUs could be used for more than just graphics-related tasks.
- Unified:
  - Highlights the idea of a single programming model that unifies both graphics and general-purpose computing.
  - Before CUDA, developers had to use separate APIs for graphics (e.g., OpenGL, Direct3D) and compute (e.g., OpenCL).
  - CUDA unified these into a single framework.
- Device:
  - Refers to the [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") itself.
  - CUDA enables developers to write code that runs directly on the GPU.
- Architecture:
  - Signifies the underlying hardware and software design.
  - CUDA provides an architecture for parallel processing on GPUs.

In summary, CUDA represents Nvidia’s vision of harnessing the immense parallel processing power of GPUs for a wide range of computational tasks, not just graphics. It has become a fundamental tool for scientific simulations, machine learning, and other high-performance computing workloads. 🚀🔥

# What is a Thread (really)
According to a question in [Stackoverflow regarding what is a thread really](https://stackoverflow.com/a/5201906)!!, the auther pwnall illustrate the following:
- Thread is an execution context, where the process is a bunch of resources associated with a computation; so process can have one or many threads.
- As said, the thread is an execution context, which is all the information a [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") needs to execute a stream of instructions.
- The CPU knows each execution needs to be done by its thread, so if the cpu needs to continue work on it, it will continue its thread.
- It's an illusion by the CPU, that it's doing multiple computations at the same time.
- It does that by spending a bit of time on each computation. It can do that because it has an execution context for each computation

Following up the next answer from Ben Voigt, from [stackoverflow](https://stackoverflow.com/a/5201879), who tries to describe what is really a thread:
- A thread is an independent set of values for the processor registers {instruction pointer: program counter that controls what exectures in what order, Stack pointer: points to area of memory for each thread or else they'll interfere with.}
- Threads are the software unit affected by control flow (functions call, loops, goto), because these instructions operate on the instruction pointer, and that belongs to a particular thread.
- The value of instruction pointer, and the instruction stored at that location is sufficient to determine a new value for the instruction pointer.
- The sequence of values that IP tales on, forms a path of execution weaving throught the program code, giving rise to the name 'thread'.

# Memory Coalescing?
Memory coalescing is a technique used in parallel computing, particularly in GPU programming, to improve memory access efficiency.

In GPU architectures, memory access typically occurs in groups called "warps" or "threads", which are small groups of parallel execution units. When these threads access memory, they often do so in a non-contiguous manner, meaning they may request data from different memory locations.

Memory coalescing aims to optimize memory access patterns by organizing memory requests from adjacent threads into larger, contiguous memory transactions. By doing so, memory coalescing reduces the number of memory transactions required to fulfill memory requests, which can significantly improve memory access performance and bandwidth utilization.

For example, suppose multiple threads in a warp need to access consecutive elements of an array. Instead of accessing these elements individually, memory coalescing allows the GPU to fetch them in a single transaction, minimizing the overhead associated with memory accesses.

Please refer to [memory coalescing](/programming/operating-system/memory-coalescing.md) blog to get more info explained.

# Code Journey from CPU to GPU
With the help of ChatGPT 3.5, we try to illustrate an overview of what happen when we want to run code on GPU from CPU. 

A textual representation of the flow, highlighting the key components and their interactions. Let's break it down:

> Host CPU: The process begins with the host Central Processing Unit (CPU), which initiates GPU computation by sending commands and data to the GPU.

> GPU Driver: The GPU driver, running on the host CPU, acts as a communication bridge between the CPU and the GPU. It manages GPU resources, loads and compiles GPU programs, and schedules GPU tasks.

> Application Code: The application code, written by the programmer, contains GPU-accelerated tasks (e.g., CUDA or OpenCL kernels) that need to be executed on the GPU.

> Memory Allocation: The GPU driver allocates memory space in both the host and device memory. It manages data transfers between the host and device memory as needed for GPU computations.

> Kernel Execution: The GPU driver schedules the execution of GPU kernels (e.g., CUDA or OpenCL kernels) on the GPU. Each kernel is executed by multiple threads in parallel on the GPU cores.

> Streaming Multiprocessors (SMs): The GPU contains multiple SMs, each consisting of CUDA cores, registers, shared memory, and other resources. The SMs execute the GPU kernels in parallel, with each SM responsible for executing one or more blocks of threads.

> Thread Execution: Within each SM, threads execute instructions from the GPU kernels. Threads access data from global memory, shared memory, or registers as required by the kernel instructions.

> Memory Hierarchy: The GPU memory hierarchy includes registers, shared memory, L1 cache, L2 cache, and global memory. Data is moved between these memory levels to minimize memory access latency and maximize memory bandwidth.

> Memory Transactions: The memory controller manages memory transactions between the SMs and the memory hierarchy. It coordinates data fetching, caching, and storing operations to optimize memory access performance.

> Data Transfer: Data is transferred between the host and device memory as needed for GPU computations. The GPU driver manages these data transfers using DMA (Direct Memory Access) techniques to minimize CPU involvement and maximize data transfer bandwidth.

> Result Retrieval: After GPU computations are completed, the results are retrieved from the GPU memory to the host memory. The GPU driver manages this process and ensures data integrity and correctness.

> Task Completion: Once all GPU tasks are completed, the GPU driver notifies the host CPU, indicating that GPU resources are available for additional tasks or that the GPU can enter a low-power state to conserve energy.

# A good to read
- [The supercomputing blog](http://supercomputingblog.com/cuda-tutorials/) for Cuda tutorial.

# References
- Nvidia presentation High-Performance Computing with CUDA and TESLA GPUs, [here](https://intranet.birmingham.ac.uk/it/teams/infrastructure/research/bear/documents/public/CUDA-2013-07-31/CUDA-Tutorial.pdf).
- High Performance Computing with CUDA, [here](https://www.nvidia.com/content/PDF/isc-2011/Bradley2.pdf).

<!-- related-block -->
<div class="see-also">

**See also**

- [101 - Nvidia-smi](/fields/libraries-frameworks-containers/101-nvidia-smi.md) — How to read nvidia-smi output to monitor GPU usage, covering what the tool is, where to get it, and the GPU state and processes tables.
- [Operating System - Memory Coalescing](/programming/operating-system/memory-coalescing.md) — What memory coalescing is in GPU computing, told as a story, and why threads fetch whole blocks of data instead of single values.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Glossary](/references/glossary.md) — Short definitions of the acronyms used across the pages (GPU, MPI, NUMA, RDMA, QoS and more), each with a pointer to the page that explains it properly.
- [The Deep Learning Journey: From One Neuron to a Face in a Crowd](/fields/deep-learning/deep-learning-journey.md) — A field told as a role, from a single neuron through convolution and sequence models to state-of-the-art face recognition, and where the work branches into language models and image processing.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
