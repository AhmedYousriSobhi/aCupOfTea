---
summary: "How to place processes, threads and GPUs on a node: srun vs mpirun, NUMA, CPU binding syntax and GPU mapping, with tuning advice for HPL and NCCL."
id: parallel-execution-and-affinity
title: "Parallel Execution & Affinity: The Layer Cake Nobody Draws Correctly"
sidebar_label: Parallel Execution and Affinity
type: guide
status: stable
domains:
  - systems-and-hpc
  - software-engineering
tags:
  - affinity
  - mpi
  - slurm
relations:
  related:
    - cpu-affinity
---

# Parallel Execution & Affinity: The Layer Cake Nobody Draws Correctly

> Your job is slow, or it crashes, or it leaves half the node idle. Nine times out of ten the hardware is fine: the layers between your `sbatch` line and the cores don't agree with each other. This page walks those layers top to bottom (SLURM, the launcher, MPI and OpenMP, the kernel and the hardware), so you can see where they disagree: process-to-core mapping, NUMA alignment, and how `srun`, OpenMPI and MPICH behave. What to keep: four layers, three formulas, and one habit, which is to print the binding at launch and read it.

---

## 1. The mental model

![A job request passing down through four layers, SLURM, the launcher, the runtime and the kernel with hardware, with red bars flashing at the seams between layers](images/affinity-sc-cake.svg ':class=scrolly')

1. Layer 1, SLURM, maps cgroups, steps and the requested slots across nodes.
2. Layer 2, the launcher (srun or mpirun), spawns the tasks and bootstraps PMI/PMIx.
3. Layer 3, the runtime, allocates memory and spawns threads per OMP_NUM_THREADS.
4. Layer 4, the kernel and hardware, enforces sched_setaffinity() and mbind() and routes PCIe/NVLink.
5. A job that is slow, crashing or half idle is almost always two neighbouring layers that disagree, not one broken layer.

Every "why is my job slow / crashing / underusing the node" question traces back to one of four layers. The problem is almost always a **misalignment between two neighbouring layers**, not one broken layer by itself:

```
┌───────────────────────────────────────────────────────────────────────┐
│ Layer 1 — SLURM (Resource Allocator)                                  │
│ Maps cgroups, steps, and requested slots across nodes                 │
└───────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌───────────────────────────────────────────────────────────────────────┐
│ Layer 2 — Launcher Engine (srun vs. mpirun / mpiexec)                 │
│ Spawns task structures, bootstraps PMI/PMIx, initializes transport    │
└───────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌───────────────────────────────────────────────────────────────────────┐
│ Layer 3 — Application Runtime (MPI Ranks + OpenMP Threads)            │
│ Allocates memory, spawns pthreads per OMP_NUM_THREADS                 │
└───────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌───────────────────────────────────────────────────────────────────────┐
│ Layer 4 — Linux Kernel & Hardware Topology (NUMA / Cores / GPUs)      │
│ Enforces sched_setaffinity(), mbind(), PCIe/NVLink routing            │
└───────────────────────────────────────────────────────────────────────┘
```

### The three formulas that decide everything

$$\text{Total Cores Allocated} = \text{Nodes} \times \text{Tasks per Node} \times \text{CPUs per Task}$$

$$\text{Total MPI Ranks} = \text{Nodes} \times \text{Tasks per Node}$$

$$\text{Active Workers per Node} = \text{Tasks per Node} \times \text{OMP\_NUM\_THREADS}$$

> [!CAUTION]
> **1 SLURM "CPU" ≠ 1 physical core**, if Simultaneous Multithreading (SMT/Hyperthreading) is active. Always explicitly manage SMT — never assume.

---

## 2. Process vs. thread — know your boundaries

- **MPI Rank** = an independent OS process with its own virtual address space, page tables, and file descriptors. Talks to other ranks via shared memory (`/dev/shm`, `vmsplice`) within a node, or network fabrics (InfiniBand/RoCE via UCX/libfabric) across nodes.
- **OpenMP Thread** = a `pthread` living *inside* an MPI rank's address space. All threads in a rank share heap, globals, and file descriptors — but each keeps its own call stack (`OMP_STACKSIZE`).

```
┌─────────────────────────────────────────────────────────────────────┐
│ Physical Dual-Socket Node (e.g., 2× 48-Core CPUs = 96 Cores total)   │
│                                                                       │
│  ┌───────────────────────────┐   ┌───────────────────────────┐      │
│  │ Socket 0 (NUMA 0,1)       │   │ Socket 1 (NUMA 2,3)        │      │
│  │  ┌─────────────────────┐  │   │  ┌─────────────────────┐   │      │
│  │  │ MPI Rank 0 (Process) │  │   │  │ MPI Rank 1 (Process) │  │      │
│  │  │  Private Heap        │  │   │  │  Private Heap        │  │      │
│  │  │  Thread 0 → Core 0    │  │   │  │  Thread 0 → Core 48   │  │      │
│  │  │  Thread 1 → Core 1    │  │   │  │  Thread 1 → Core 49   │  │      │
│  │  │  ...                  │  │   │  │  ...                  │  │      │
│  │  │  Thread 23 → Core 23  │  │   │  │  Thread 23 → Core 71  │  │      │
│  │  └─────────────────────┘  │   │  └─────────────────────┘   │      │
│  └───────────────────────────┘   └───────────────────────────┘      │
│                    Memory Interconnect: UPI / xGMI                   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 3. `srun` vs. `mpirun`: pick a lane

| Feature | `srun` (SLURM-native) | `mpirun` / `mpiexec` (MPI-native) |
|---|---|---|
| **Bootstrapping** | Direct via `slurmstepd` daemons | SSH/rsh, or SLURM's PMI/PMIx plugin |
| **Affinity enforcement** | Direct cgroup / `sched_setaffinity` control | MPI runtime's internal binding engine |
| **Accounting** | Native per-task tracking in `sacct` | Tracked as one monolithic process |
| **Heterogeneous jobs** | Native `hetjob` syntax | Complex command-line workarounds |
| **MPI interoperability** | Needs PMI2/PMIx compiled into MPI | Native to the specific MPI implementation |

**How they talk to MPI under the hood:**

```
srun → PMIx/PMI2 Plugin → libpmix.so → MPI_Init()
```

**OpenMPI patterns:**

```bash
# Recommended: native SLURM orchestration via PMIx
# srun starts one rank per task; --mpi=pmix wires them up through PMIx
srun --mpi=pmix ./mpi_app

# Hybrid: mpirun leveraging a SLURM allocation
# mpirun inside the allocation; ucx = use UCX for messages, ^openib = never use the openib transport
mpirun --mca pml ucx --mca btl ^openib ./mpi_app
```

**MPICH / Intel MPI patterns:**

```bash
# Intel MPI over SLURM's PMI2
# tell Intel MPI which PMI library to use
export I_MPI_PMI_LIBRARY=/usr/lib64/libpmi2.so
# launch with srun using the PMI2 protocol
srun --mpi=pmi2 ./intel_app

# Intel MPI Hydra engine, passed through SLURM's environment
# start via Intel Hydra using Slurm as the launcher, one rank per Slurm task
mpiexec -bootstrap slurm -n $SLURM_NTASKS ./intel_app
```

> [!WARNING]
> **The Dual-Binding Trap.** If you use `mpirun` inside an `sbatch` allocation, do **not** pass aggressive binding flags to both SLURM (`--cpu-bind`) *and* `mpirun` (`--bind-to core`) at once. They can fight over bitmasks — the classic failure mode is every single MPI rank silently getting pinned to CPU core 0.

![Four MPI ranks on eight cores: healthy binding gives each rank cores of its own, the dual-binding trap pins all four ranks to core 0 while the other cores idle](images/affinity-sc-bind.svg ':class=scrolly')

1. Four ranks, eight cores. Who runs where?
2. Healthy binding: each rank is bound to cores of its own.
3. Set both Slurm's --cpu-bind and mpirun's --bind-to core, and the two masks fight.
4. Every rank lands on core 0: one core works, the rest idle. That is why you print the binding at launch and read it.

---

## 4. NUMA architecture, in one picture

Modern chiplet-based CPUs (AMD EPYC Zen 4/5, Intel Xeon Emerald/Granite Rapids) present multiple NUMA nodes per physical socket:

```
┌────────────────────────────────────────────────────────────────────┐
│ NUMA Node 0                                                         │
│  ┌────────────────┐  ┌────────────────┐  ┌───────────────────┐     │
│  │ L3 Cache Dom. 0 │  │ L3 Cache Dom. 1 │  │ Local DDR5        │     │
│  │ [Core 0-5]      │  │ [Core 6-11]     │  │ Memory Controller │     │
│  └────────────────┘  └────────────────┘  └───────────────────┘     │
└────────────────────────────────────────────────────────────────────┘
                                 ▲
                    Inter-NUMA Bus (1.5×–2.5× latency penalty)
                                 ▼
┌────────────────────────────────────────────────────────────────────┐
│ NUMA Node 1                                                         │
│  ┌────────────────┐  ┌────────────────┐  ┌───────────────────┐     │
│  │ L3 Cache Dom. 2 │  │ L3 Cache Dom. 3 │  │ Local DDR5        │     │
│  │ [Core 12-17]    │  │ [Core 18-23]    │  │ Memory Controller │     │
│  └────────────────┘  └────────────────┘  └───────────────────┘     │
└────────────────────────────────────────────────────────────────────┘
```

### The three rules that actually matter

1. **Never let an MPI rank or OpenMP thread pool cross a NUMA boundary** unless memory footprint genuinely forces it. Crossing costs you that 1.5–2.5× latency penalty on every access.
2. **First-touch memory policy** — Linux allocates a physical page on the NUMA domain of whichever CPU thread *writes to it first*. Initialize arrays using the exact same loop structure (same thread-to-index mapping) you'll use for the real computation, or you'll "first-touch" your data onto the wrong domain.
3. **Sub-NUMA Clustering (SNC/NPS4)** — a single physical socket can present as up to 4 separate NUMA nodes to the OS. Tune your MPI rank count to match the actual NUMA domain count, not the socket count.

---

## 5. CPU binding & affinity syntax

### SLURM (`--cpu-bind`)

```bash
# Bind each MPI rank strictly to assigned physical cores
srun --cpu-bind=cores ./app

# Bind ranks to NUMA domains (good for OpenMP apps spanning a NUMA node)
srun --cpu-bind=ldoms ./app

# Bind ranks to whole sockets (one rank per socket)
srun --cpu-bind=sockets ./app

# Print the actual core mask at launch — always do this once per new config
srun --cpu-bind=verbose,cores ./app
```

### OpenMPI (`--map-by` & `--bind-to`)

OpenMPI splits binding into two stages: **Mapping** (assign ranks to hardware units) and **Binding** (enforce it via syscalls).

```bash
# Map ranks sequentially across NUMA nodes, bind each to a physical core
mpirun --map-by numa --bind-to core ./app

# Map 4 ranks per node, 16 processing elements (PE) each, for OpenMP threads
mpirun --map-by ppr:4:node:PE=16 --bind-to core ./app
```

### OpenMP thread pinning — never trust the compiler defaults

```bash
# Standard configuration
# each rank runs 16 OpenMP threads
export OMP_NUM_THREADS=16
export OMP_PROC_BIND=spread    # spread threads across available cores
export OMP_PLACES=cores        # one place per physical core, with all its hardware threads

# Alternative — dense locality (share L3 cache)
export OMP_PROC_BIND=close     # pack threads tightly
```

---

## 6. GPU topology & multi-GPU mapping

On heterogeneous clusters (HGX H100/H200, Grace Hopper), CPU-to-GPU PCIe/NVLink mapping directly determines throughput:

```
┌──────────────────────────────────────────────────────────────────────┐
│ Dual-Socket System GPU Topology                                      │
│                                                                        │
│ [Socket 0/NUMA 0] ⇄ PCIe/C2C ⇄ [GPU 0] ⇄ NVLink ⇄ [GPU 1]             │
│           │                                                           │
│    UPI/xGMI Link (high-latency cross-talk penalty)                    │
│           ▼                                                           │
│ [Socket 1/NUMA 1] ⇄ PCIe/C2C ⇄ [GPU 2] ⇄ NVLink ⇄ [GPU 3]             │
└──────────────────────────────────────────────────────────────────────┘
```

### Rule of thumb

**Bind the MPI rank controlling GPU N to the exact CPU NUMA domain local to GPU N's PCIe root complex.**

```bash
#!/bin/bash
#SBATCH --nodes=2
#SBATCH --ntasks-per-node=4
#SBATCH --cpus-per-task=16
#SBATCH --gres=gpu:4
#SBATCH --gpu-bind=closest     # SLURM auto-maps each task to its nearest GPU

# one OpenMP thread per CPU Slurm gave each task
export OMP_NUM_THREADS=$SLURM_CPUS_PER_TASK
# a thread may move only within its own core
export OMP_PLACES=cores
# spread the threads across the cores
export OMP_PROC_BIND=spread

# pin each task to its own cores
srun --cpu-bind=cores ./gpu_app
```

### When SLURM's auto-mapping isn't enough — explicit wrapper script

For non-standard device indices or driver mappings:

```bash
#!/bin/bash
# select_gpu.sh — custom binding wrapper

# this rank number on the node: from Slurm, else from Open MPI
LOCAL_RANK=${SLURM_LOCALID:-${OMPI_COMM_WORLD_LOCAL_RANK}}

# Map local rank directly to a GPU ID
export CUDA_VISIBLE_DEVICES=${LOCAL_RANK}

# replace this wrapper by the real program, which keeps the GPU choice
exec "$@"
```

```bash
# 4 tasks per node, 16 CPUs each, each started through the wrapper
srun --ntasks-per-node=4 --cpus-per-task=16 ./select_gpu.sh ./gpu_app
```

---

## 7. Benchmarking-grade tuning (HPL, NCCL, etc.)

Latency-sensitive workloads — HPL, quantum chemistry, NCCL tests — need OS noise disabled and hardware state locked down.

### Let vendor wrappers control their own affinity

Vendor-optimized launchers (like NVIDIA's HPL container wrapper) often run their own internal `numactl`/`hwloc` logic. Standard SLURM binding can fight with it:

```bash
# Pass --cpu-bind=none so the container's own affinity script has full control
# --accel-bind=g binds each task to its closest GPU
srun --cpu-bind=none --accel-bind=g ./hpl_wrapper.sh
```

### Hardware optimization checklist

- [ ] **Disable SMT/Hyperthreading** at submission time: `#SBATCH --hint=nomultithread`
- [ ] **Lock CPU & GPU frequencies** — confirm nodes run in High-Performance mode (via IPMI or Slurm node features)
- [ ] **Swap in a faster allocator** for concurrent thread allocation:
  ```bash
  # load the jemalloc memory allocator before the program starts
  export LD_PRELOAD=/usr/lib64/libjemalloc.so.2
  ```

---

## 8. Verify, don't assume

Never trust that a binding flag "worked." Check it every time before a production run.

### Topology inspection tools

```bash
# print the NUMA layout of this node
numactl --hardware          # NUMA domains and processing elements
lstopo --of ascii           # full CPU/PCIe/GPU topology map
nvidia-smi topo -m          # GPU-to-CPU affinity matrix
```

### In-situ placement verification

```bash
# SLURM affinity masks
# print the CPU mask each task got (hostname is just a tiny test program)
srun --cpu-bind=verbose,cores hostname

# OpenMPI affinity masks
# print where each rank is bound
mpirun --report-bindings -np 4 ./app
```

For code-level verification, embed this directly in your application:

```c
// make glibc declare the Linux-only affinity functions
#define _GNU_SOURCE
#include <sched.h>
#include <stdio.h>
#include <unistd.h>
#include <mpi.h>

void print_affinity() {
   int rank;
   // ask MPI for this process rank number
   MPI_Comm_rank(MPI_COMM_WORLD, &rank);
   // the CPU core this thread is running on right now
   int cpu = sched_getcpu();

   // a bit mask: one bit per CPU the process may use
   cpu_set_t mask;
   // clear all bits first
   CPU_ZERO(&mask);
   // fill the mask with the allowed CPUs (0 = this process)
   sched_getaffinity(0, sizeof(cpu_set_t), &mask);

   // print rank, current CPU and how many CPUs are allowed
   printf("MPI Rank %03d | Running on CPU %03d | Mask Core Count: %d\n",
         rank, cpu, CPU_COUNT(&mask));
}
```

---

## 9. Decision matrix & copy-paste templates

### Which topology blueprint do I even need?

```
                     [ Target Application Architecture ]
                                     │
              ┌──────────────────────┴──────────────────────┐
              │                                              │
    [ Shared Memory Only ]                         [ Distributed Memory ]
              │                                              │
      Use OpenMP/pthreads                          Determine GPU usage
       Ranks = 1                                             │
       OMP_NUM_THREADS = all cores          ┌──────────────────┴──────────────────┐
                                             │                                     │
                                       [ Pure CPU ]                     [ GPU Accelerated ]
                                             │                                     │
                                     Check NUMA bounds                   Set Ranks = GPUs
                                             │                            1 Rank per GPU
                                   ┌─────────┴─────────┐        CPUs/Task = Host Cores/GPU
                                   │                   │        Use --gpu-bind=closest
                             [ Flat MPI ]         [ Hybrid ]
                             (1 Rank/Core)        (MPI+OMP)
```

### Template A — Pure OpenMP (single node, high memory)

```bash
#!/bin/bash
#SBATCH --job-name=openmp_single
#SBATCH --nodes=1
#SBATCH --ntasks=1
#SBATCH --cpus-per-task=64
#SBATCH --time=02:00:00

# one OpenMP thread per CPU requested (64)
export OMP_NUM_THREADS=$SLURM_CPUS_PER_TASK
# one place per core
export OMP_PLACES=cores
# spread the threads over the cores
export OMP_PROC_BIND=spread

# pin the task to its cores
srun --cpu-bind=cores ./openmp_dense_app
```

### Template B — Flat MPI (massively parallel scaling)

```bash
#!/bin/bash
#SBATCH --job-name=flat_mpi
#SBATCH --nodes=4
#SBATCH --ntasks-per-node=128
#SBATCH --cpus-per-task=1
#SBATCH --time=04:00:00

# pure MPI: no threads inside a rank
export OMP_NUM_THREADS=1

# one rank per core; --cpu-bind=ranks binds by rank number
srun --mpi=pmix --cpu-bind=ranks ./mpi_pure_app
```

### Template C — Hybrid MPI + OpenMP (NUMA-aligned)

```bash
#!/bin/bash
#SBATCH --job-name=hybrid_mpi_omp
#SBATCH --nodes=2
#SBATCH --ntasks-per-node=4       # 4 ranks per node = 1 per NUMA domain
#SBATCH --cpus-per-task=32        # 32 cores per rank
#SBATCH --time=12:00:00

# one OpenMP thread per CPU of the rank (32)
export OMP_NUM_THREADS=$SLURM_CPUS_PER_TASK
# one place per core
export OMP_PLACES=cores
export OMP_PROC_BIND=close        # keep threads within local NUMA L3 cache

# launch the ranks through PMIx, each bound to its cores
srun --mpi=pmix --cpu-bind=cores ./hybrid_app
```

### Template D — HGX multi-GPU scaled node run

```bash
#!/bin/bash
#SBATCH --job-name=hgx_h100_cluster
#SBATCH --nodes=8
#SBATCH --ntasks-per-node=8       # 8 ranks per node = 8 GPUs per node
#SBATCH --cpus-per-task=12        # balanced CPU allocation per GPU
#SBATCH --gres=gpu:8
#SBATCH --gpu-bind=closest

# one OpenMP thread per CPU of the rank (12)
export OMP_NUM_THREADS=$SLURM_CPUS_PER_TASK
# one place per core
export OMP_PLACES=cores
# spread threads over the cores
export OMP_PROC_BIND=spread

# UCX InfiniBand optimizations
# use only these four InfiniBand ports
export UCX_NET_DEVICES=mlx5_0:1,mlx5_1:1,mlx5_2:1,mlx5_3:1
# make NCCL print what it is doing
export NCCL_DEBUG=INFO

# launch the ranks through PMIx, each bound to its cores
srun --mpi=pmix --cpu-bind=cores ./gpu_distributed_app
```

---

**Bottom line:** every one of these templates is really the same four-layer stack (SLURM → Launcher → Runtime → Hardware) configured to *agree with itself*. Whenever a job underperforms, walk the stack top to bottom before blaming the network or the silicon — the answer is usually a mismatch between two adjacent layers, not a fault in either one alone.