
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/references/">References</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=references/glossary">📍 Find in the palace</a></nav>

# Glossary

<!-- related-block -->
<div class="reading-time">Reference · 6 min read · Updated 26 Dec 2026</div>


The acronyms that come up again and again in these pages, in one sentence each. On the site, the first use of each term on a page links here, and hovering it shows its meaning. Where a page explains the term properly, the entry points to it.

## CPU

**Central Processing Unit.** The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.

## CRI

**Container Runtime Interface.** The set of calls Kubernetes uses to ask a runtime for images and containers. See [containerd](/fields/libraries-frameworks-containers/101-containerd.md).

## CUDA

**Compute Unified Device Architecture.** NVIDIA's platform and programming model for running general-purpose code on its GPUs. Read more: [CUDA 101](/fields/libraries-frameworks-containers/101-cuda.md).

## DCGM

**Data Center GPU Manager.** NVIDIA's tooling to monitor and diagnose GPUs in a data centre. Read more: [Custom checks for NHC](/fields/system-administration/node-health-check/checks-and-remediation/custom-checks.md).

## DLP

**Data-Level Parallelism.** One instruction working on several numbers at once (SIMD), such as one `vfmadd213pd` on 4 doubles. See [three kinds of parallelism](/programming/parallel-programming/three-kinds-of-parallelism.md).

## ECC

**Error-Correcting Code** memory. Memory that detects and corrects flipped bits; GPUs report corrected and uncorrected error counts, which health checks watch. Read more: [GPU failure prediction runbook](/fields/system-administration/gpu-failure-prediction/runbook.md).

## FMA

**Fused Multiply-Add.** One instruction that computes `a × b + c` with a single rounding; it counts as 2 floating-point operations. See [three kinds of parallelism](/programming/parallel-programming/three-kinds-of-parallelism.md).

## GIL

**Global Interpreter Lock.** The lock that lets only one thread at a time run Python code inside one Python process. See [threads or processes](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md).

## GPU

**Graphics Processing Unit.** A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.

## GRES

**Generic RESource.** Slurm's way of describing things other than CPUs and memory, such as GPUs, that a job can ask for. Read more: [Four ways to mix GPUs](/fields/schedulers/slurm-mixed-gpus/four-ways-to-mix-gpus.md).

## HBM

**High Bandwidth Memory.** Stacked memory placed right next to a GPU, giving far more bandwidth than ordinary server memory. Read more: [Compute-bound vs memory-bound](/fields/generative-ai/llm-inference-performance/compute-bound-vs-memory-bound.md).

## HPC

**High-Performance Computing.** Using many machines together, usually through a scheduler such as Slurm, to solve problems one computer cannot. Read more: [HPC 101](/business/hpc-industry/101-hpc.md).

## ILP

**Instruction-Level Parallelism.** Independent instructions of one thread running at the same time inside one core. See [three kinds of parallelism](/programming/parallel-programming/three-kinds-of-parallelism.md).

## MDS

**Metadata Server.** In Lustre, the server you ask "where is this file, and may I read it?". It answers, and never carries the file's bytes itself. Read more: [Parallel filesystems](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md#lustre-in-one-picture-the-librarian-and-the-shelves).

## MDT

**Metadata Target.** In Lustre, the disk that holds file names, permissions and the map of where each file's bytes are. The MDS is the server in front of it. Read more: [Parallel filesystems](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md#lustre-in-one-picture-the-librarian-and-the-shelves).

## MGS

**Management Server.** In Lustre, the address book: a machine asks it which servers exist when it mounts the file system. Read more: [Parallel filesystems](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md#lustre-in-one-picture-the-librarian-and-the-shelves).

## MIG

**Multi-Instance GPU.** An NVIDIA feature that splits one GPU into several isolated slices. Read more: [The socket lie in GPU affinity](/fields/schedulers/slurm-inside-a-job/slurm-gpu-affinity-socket-lie.md).

## MPI

**Message Passing Interface.** The standard way for processes (ranks), on one machine or many, to exchange messages; Open MPI is a common implementation. Read more: [OpenMP and Open MPI](/fields/system-administration/openmp-and-open-mpi/README.md).

## NCCL

**NVIDIA Collective Communications Library**, said "nickel". The library GPUs use for collective operations such as all-reduce. Read more: [NCCL](/fields/benchmarks/nccl.md).

## NFS

**Network File System.** One computer keeps the files, and many others use them over the network as if the folder were their own. If that one computer stops, everybody waits. Read more: [NFS](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md).

## NHC

**Node Health Check.** A script that runs on a cluster node, tests it, and tells the scheduler to take the node out of service when a check fails. Read more: [Node Health Check](/fields/system-administration/node-health-check/README.md).

## NUMA

**Non-Uniform Memory Access.** A design where memory is attached to particular CPU sockets, so reaching near memory is faster than reaching far memory. Read more: [Parallel execution and affinity](/fields/benchmarks/parallel-execution-affinity-master-guide.md).

## NVMe

**Non-Volatile Memory Express.** The fast way to connect an SSD to a computer. "Local NVMe" means the fast SSDs inside the machine itself. Read more: [Tiers and sizing](/fields/system-administration/ai-storage-and-fabric/storage-tiers-and-sizing.md).

## OCI

**Open Container Initiative.** The open standards for container images and for running them, so that an image built with one tool runs in another. See [containerd](/fields/libraries-frameworks-containers/101-containerd.md).

## OOM

**Out Of Memory.** The moment a machine or container has no memory left; Linux then kills a process, the OOM killer. Read more: [The OOM killer](/fields/system-administration/linux-memory-pressure/the-oom-killer.md).

## OSS

**Object Storage Server.** In Lustre, a server that hands out the contents of files from the disks behind it, which are called OSTs. Read more: [Parallel filesystems](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md#lustre-in-one-picture-the-librarian-and-the-shelves).

## OST

**Object Storage Target.** In Lustre, a disk that holds pieces of files, the bytes themselves. A big system has hundreds, and one large file can be spread over many. Read more: [Parallel filesystems](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md#lustre-in-one-picture-the-librarian-and-the-shelves).

## QOS

**Quality of Service.** Slurm's spelling of QoS: a named set of limits and priorities attached to jobs. Read more: [Limits that wait forever](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md).

## QoS

**Quality of Service.** In Slurm, a named set of limits and priorities attached to jobs ([Limits that wait forever](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md)). In Kubernetes, a pod's class (Guaranteed, Burstable or BestEffort), which decides who is killed first when memory runs out ([OOMKilled with memory to spare](/fields/devops/kubernetes/oomkilled-with-memory-to-spare.md)).

## RDMA

**Remote Direct Memory Access.** One machine's network card reads or writes another machine's memory by itself, so neither CPU has to copy the data. Read more: [RDMA, InfiniBand and GPUDirect](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md).

## RoCE

**RDMA over Converged Ethernet.** RDMA, where the network card moves data without the CPU, running on Ethernet instead of InfiniBand. Read more: [RDMA, InfiniBand and GPUDirect](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md#infiniband-or-roce).

## SIMD

**Single Instruction, Multiple Data.** An instruction that applies one operation to every value in a wide register (SSE, AVX2, AVX-512 on x86). See [three kinds of parallelism](/programming/parallel-programming/three-kinds-of-parallelism.md).

## SMT

**Simultaneous Multithreading.** One core holding two (or more) instruction streams at once, sharing its execution units; Intel calls it Hyper-Threading. See [three kinds of parallelism](/programming/parallel-programming/three-kinds-of-parallelism.md).

## SSH

**Secure Shell.** The encrypted protocol for logging in to a remote machine and running commands on it.

## TLP

**Thread-Level Parallelism.** Separate threads running on separate cores at the same time. See [three kinds of parallelism](/programming/parallel-programming/three-kinds-of-parallelism.md).

## VM

**Virtual Machine.** A computer emulated in software, running its own operating system on top of a host.
