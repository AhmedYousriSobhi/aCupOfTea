<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/devops/">DevOps: Where Code Meets the Machines That Run It</a> / <a href="#/fields/devops/kubernetes/">Kubernetes, for People Who Have Other Things to Do</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/devops/kubernetes/kubernetes-journey">📍 Find in the palace</a></nav>

# The Kubernetes Journey: From Inheriting a Cluster to Running an 8-GPU Job

<!-- related-block -->
<div class="reading-time">Beginner · Journey · 5 min read · Updated 11 Dec 2026</div>


> One field, told from the inside. Ari is a composite, not a real person, and this is the seat after [the DevOps one](/fields/devops/devops-journey.md). The order of the stages is the usual one, and every page this points to is real. Read it once from above, then follow whichever door pulls at you.

---

## A cluster on a Monday

Nobody chooses Kubernetes the way they choose a text editor. It arrives. A team stands up a cluster, someone leaves, and on a Monday it is yours: a hundred things running, a dashboard you did not build, and a word list that sounds like a foreign language.

That is the real starting line, and the first page of this repo's series is written for exactly it: [Kubernetes in Five Nouns](/fields/devops/kubernetes/kubernetes-in-five-nouns.md), for someone who just inherited a cluster. Ari's first job was not to learn Kubernetes. It was to stop being afraid of it.

---

## Stage 1: learn five nouns, not five hundred

*What are the things I am looking at?* Node, pod, namespace, event and the API server. Five words are enough to read most of what a cluster says to you. Everything else hangs off them, and the page maps each one to an [HPC](/references/glossary?id=hpc "High-Performance Computing: Using many machines together, usually through a scheduler such as Slurm, to solve problems one computer cannot.") idea you may already own.

## Stage 2: a cluster you can afford to break

*Where can I try this without hurting anyone?* On your own machine. Ari built a small one and broke it on purpose, which is the only way the vocabulary becomes habit.

- The lab: [Build a Two-Node Kubernetes Lab on Your Laptop](/fields/devops/kubernetes/build-a-two-node-k3s-lab.md).
- Which installer: [k3s vs kubeadm](/fields/devops/kubernetes/k3s-vs-kubeadm.md), the same Kubernetes delivered two ways.
- No GPUs, still learn [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") scheduling: [Fake GPUs in Kubernetes](/fields/devops/kubernetes/fake-gpus-in-kubernetes.md).

## Stage 3: read what a sick pod is telling you

*Why is it not running?* A pod always says. The status, the events and the previous logs hold the answer; the skill is knowing which to read first. Ari's habit from this stage is the one that carries over to everything else: **ask the cluster in order, before guessing.** The cheat sheet is the short form: [kubectl Troubleshooting Cheat Sheet](/fields/devops/kubernetes/cheatsheet.md), five questions, in order.

- The gallery of failures: [Broken Pods: A Rogues' Gallery](/fields/devops/kubernetes/broken-pods-rogues-gallery.md).
- The one that fooled everyone: [The Pod Killed With Memory to Spare](/fields/devops/kubernetes/oomkilled-with-memory-to-spare.md).

## Stage 4: who may do what

*Who has the keys?* A kubeconfig is more than a convenience, and a shared one is a shared house key. Ari learned to give each person a smaller key: [Your kubeconfig Is a House Key](/fields/devops/kubernetes/your-kubeconfig-is-a-house-key.md) and [RBAC: The Error Message Writes the Rule for You](/fields/devops/kubernetes/rbac-and-the-limited-viewer.md).

## Stage 5: the GPUs

*Booked or busy?* Once the work is GPU work, the questions change. The scheduler knows who has booked a GPU, not whether it is busy, and that gap is where money leaks: [Booked Is Not Busy](/fields/devops/kubernetes/gpu-allocation-vs-utilization.md). Keeping workloads apart is its own craft: [Isolating GPU Workloads](/fields/devops/kubernetes/isolating-gpu-workloads.md). And before anything trusts the cluster, prove it is ready: [The Cluster That Passed Every Test Except the One That Mattered](/fields/devops/kubernetes/nvidia-cluster-readiness-engine.md).

## Stage 6: the whole life of a job

*What happens between my command and the first number?* A job goes from `kubectl apply` through the API server, the scheduler, the device plugin and the runtime before the GPUs start talking: [The Job Execution Journey](/fields/devops/kubernetes/job-execution-journey.md).

At the other end of its life, a job must be moved off a node without losing days of work ([Draining a GPU Node With a Three-Day Run on It](/fields/devops/kubernetes/draining-a-gpu-node.md)), and at scale the cluster itself feels the pressure ([Kubernetes at HPC Scale](/fields/devops/kubernetes/kubernetes-at-hpc-scale.md), [Polite API Server Monitoring](/fields/devops/kubernetes/polite-api-server-monitoring.md)).

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Reading status before guessing | the cluster already wrote down what went wrong |
| Thinking in desired state | you ask for an end result and something keeps working toward it |
| Naming who may do what | access is a design choice, not a setting |
| Telling booked from busy | what the scheduler knows and what is really happening differ |

## From above: where this field branches

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| Schedulers | "drain" means the opposite in Slurm | [Draining a GPU Node With a Three-Day Run on It](/fields/devops/kubernetes/draining-a-gpu-node.md) |
| Linux internals | the OOM kill is a cgroup story | [cgroup v2 Memory Control](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md) |
| Containers underneath | what a pod really is | [Containers 101](/fields/libraries-frameworks-containers/101-containers.md) |
| Parallel programs | MPI without a login node | [OpenMP and MPI on Kubernetes](/fields/system-administration/openmp-and-open-mpi/mpi-and-openmp-on-kubernetes.md) |
| The wider DevOps craft | changing things safely | [The DevOps Journey](/fields/devops/devops-journey.md) |
| The machine under the cluster | what the nodes actually do | [The Sysadmin Journey](/fields/system-administration/sysadmin-journey.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one and which other worlds they reach, and lets you look at a neighbour without leaving. For the series in order, start at the [Kubernetes README](/fields/devops/kubernetes/README.md).

<!-- related-block -->
<div class="see-also">

**See also**

- [Booked Is Not Busy: GPU Allocation vs Utilization](/fields/devops/kubernetes/gpu-allocation-vs-utilization.md) — The scheduler knows who has booked the GPUs, not whether they’re busy, so use kubectl for the first question and DCGM-style telemetry for the second.
- [Broken Pods: A Rogues' Gallery (and the One Command That Catches Them All)](/fields/devops/kubernetes/broken-pods-rogues-gallery.md) — How to recognise CrashLoop, OOMKilled, ImagePull and Pending pods by reading status, events and previous logs.
- [kubectl Troubleshooting Cheat Sheet: Five Questions, in Order](/fields/devops/kubernetes/cheatsheet.md) — A kubectl cheat sheet for a pod or Job that won't work: where is it, what does it say, what did the cluster say, why did it die, and how to look inside. Commands from the Kubernetes reference.
- [Kubernetes in Five Nouns, Explained Like You Just Inherited the Cluster](/fields/devops/kubernetes/kubernetes-in-five-nouns.md) — The five Kubernetes nouns (node, pod, namespace, event, API server) explained through HPC analogies, for someone who just inherited a cluster.
- [RBAC: The Error Message Writes the Rule for You](/fields/devops/kubernetes/rbac-and-the-limited-viewer.md) — Read a Forbidden error as the rule you need, build a read-only user in two commands, and see RBAC's guardrails and why the binding is the off switch for a certificate.
- [The DevOps Journey: From Doing It by Hand to Changing a Fleet Safely](/fields/devops/devops-journey.md) — A field told as a role, why DevOps starts the second time you do something by hand, the stages from one command on many machines to safe changes, and where it branches.
- [The Job Execution Journey: From `kubectl apply` to the First All-Reduce](/fields/devops/kubernetes/job-execution-journey.md) — From kubectl apply to the first NCCL all-reduce of an 8-GPU job, via the API server, Kueue, operators, scheduler, device plugin, runtime and Multus.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Kubernetes for HPC People - Overview](/fields/devops/kubernetes/README.md) — A fifteen-page Kubernetes series for HPC people, from core concepts and a two-node lab to GPU scheduling and a job's journey, with a list of planned pages.
- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.

</div>
