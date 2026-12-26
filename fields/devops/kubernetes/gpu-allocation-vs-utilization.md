
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/devops/">DevOps: Where Code Meets the Machines That Run It</a> / <a href="#/fields/devops/kubernetes/">Kubernetes, for People Who Have Other Things to Do</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/devops/kubernetes/gpu-allocation-vs-utilization">📍 Find in the palace</a></nav>

# Booked Is Not Busy: GPU Allocation vs Utilization

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 7 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/dev">dev</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/kubernetes">kubernetes</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Build a Two-Node Kubernetes Lab on Your Laptop (and Survive the DNS Pothole)](/fields/devops/kubernetes/build-a-two-node-k3s-lab.md), [Kubernetes in Five Nouns, Explained Like You Just Inherited the Cluster](/fields/devops/kubernetes/kubernetes-in-five-nouns.md)  ·  **Read next:** [Isolating GPU Workloads: Taints, Labels and the Device Plugin](/fields/devops/kubernetes/isolating-gpu-workloads.md)

</div>


Picture a restaurant with four tables. Four parties have reservations. Three of them haven't shown up, and one has ordered a glass of water and is now reading a book. The dashboard at the door says **100% booked**. The kitchen says **it's the quietest night of the year**. Both are telling the truth, and if you only look at one of them you'll make the wrong decision.

That's the difference between GPU **allocation** and GPU **utilization**, and mixing them up is one of the most expensive misunderstandings on a shared cluster.

---

## The one-sentence version

**Allocation is how many GPUs the scheduler has promised to pods; utilization is how hard the hardware is actually working, and Kubernetes natively tracks only the first.**

---

## Allocation: what the scheduler has promised

A pod that wants GPUs asks for them under `limits`, as the [fake GPU page](/fields/devops/kubernetes/fake-gpus-in-kubernetes.md) covered. The scheduler counts those requests against what each node advertises as allocatable. By default, a GPU is handed out whole, so a pod that asks for four GPUs holds four GPUs from the moment it's placed until it finishes, whether or not it ever touches them.

That makes allocation the right answer to the question every user asks first:

> "Why won't my job start?"

Because somebody else is *holding* the GPUs, whether or not they're using them. A pod that requests four GPUs and then sleeps blocks four GPUs from everyone else.

You can see allocation without installing anything:

```bash
kubectl describe node <gpu-node>        # "Allocated resources" table at the bottom
# list pods with custom columns: namespace, pod, node and the GPU limit (the dot
# in the resource name is escaped)
kubectl get pods -A -o custom-columns=NS:.metadata.namespace,POD:.metadata.name,NODE:.spec.nodeName,GPU:.spec.containers[*].resources.limits.nvidia\.com/gpu
```

The second command lists every pod with the GPU count it asked for and the node it landed on. Add those up per node and compare with the node's allocatable figure, and you have the allocation picture.

---

## Utilization: what the hardware is doing

Utilization asks a different question:

> "Is anyone actually using the GPUs they're holding?"

Kubernetes has no idea. Its scheduler deals in whole-number counters; it never looks at what the silicon is doing. The answer comes from the device itself: utilization, memory use, power, temperature and error counters. On a single machine that's `nvidia-smi`. Across a cluster, the usual stack is NVIDIA's **[DCGM](/references/glossary?id=dcgm "Data Center GPU Manager: NVIDIA's tooling to monitor and diagnose GPUs in a data centre.") Exporter** (per-GPU hardware metrics, run as a DaemonSet on the GPU nodes), **kube-state-metrics** (the state of Kubernetes objects), **Prometheus** to store the numbers, and **Grafana** to draw them. NVIDIA publishes guidance on assembling exactly that for GPU usage visibility across clusters.

This is why the two views are complementary instead of redundant:

| | Allocation | Utilization |
| --- | --- | --- |
| Question | "Who is holding the GPUs?" | "Who is actually using them?" |
| Source | The scheduler and the Kubernetes API | The hardware, via DCGM and friends |
| Needs extra tooling? | No, plain `kubectl` | Yes, an exporter plus a metrics stack |
| Good for | Debugging a pending job, capacity planning | Finding waste, justifying hardware, spotting a slow GPU |
| Blind spot | A held GPU may be idle | A GPU can look idle to a metric but still be reserved |

---

## Four situations, and which view answers them

| What's happening | Allocation says | Utilization says | Reading |
| --- | --- | --- | --- |
| Job won't start, cluster looks "full" | 8/8 allocated | Maybe 10% busy | Hoarding. Someone holds GPUs they aren't using |
| Job won't start, but GPUs are free in total | 6/8 allocated | Low | Fragmentation. Free GPUs are spread across nodes, none with enough for a 4-GPU job |
| Everything's allocated and busy | 8/8 allocated | ~95% | Healthy, and a good reason to buy more |
| Training is slow, nothing looks wrong | Allocated as expected | One GPU behind its peers | Utilization (or an active test) is the only view that can see it |

The last row is the story from the [Cluster Readiness Engine page](/fields/devops/kubernetes/nvidia-cluster-readiness-engine.md): a quietly slow GPU doesn't show up in allocation, and passive telemetry may not flag it either. The point of putting all three views side by side is that each one catches what the others miss.

---

## Why GPUs make this worse than CPUs

Two reasons.

**GPUs are coarse.** [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") capacity is divided into small, fungible slices (millicores). A GPU, by default, is allocated as a whole unit. That's why fragmentation is a real thing: two nodes with two free GPUs each can't run a four-GPU job that needs them together on one node. Sharing a GPU is possible, through hardware partitioning (MIG) or time-slicing set up in NVIDIA's software, but it's an explicit configuration with trade-offs, not a free default.

**Distributed jobs need everyone at once.** A 512-GPU training job isn't useful with 400 GPUs. Without gang scheduling, a half-placed job can hold GPUs while it waits for the rest, which is the single biggest waste on shared clusters: lots of allocation, zero useful work. The [Cluster Readiness Engine page](/fields/devops/kubernetes/nvidia-cluster-readiness-engine.md) covers gang scheduling and why it exists.

---

## For Slurm people

You already know both views, under different names. `squeue` and `scontrol show node` tell you what's allocated; `nvidia-smi` and your accounting data tell you what was used. A job that requested 8 GPUs and used 1 is a familiar sight. The Kubernetes version differs in one habit: because pods are meant to be disposable and the scheduler never looks at hardware activity, nothing in the default setup nudges anyone to release an idle allocation. Reclaiming them is a policy choice (quotas, queues, timeouts), not something Kubernetes does for you.

---

## What to do with this

- **Debugging a pending job:** look at allocation first. It's free and answers "who's holding them?" in one command.
- **Judging efficiency:** look at utilization over time, in Grafana, not a one-time snapshot.
- **Never present one as the other.** "The cluster is 100% utilized" and "the cluster is 100% allocated" are different sentences, and a team that conflates them will either buy hardware it doesn't need or leave real waste untouched.
- **Label your dashboards.** Say "allocated" or "utilized" on the chart itself. It prevents the argument before it starts.

---

## The one-paragraph takeaway

Allocation is the reservation book; utilization is the kitchen. Kubernetes keeps the reservation book, so `kubectl` can tell you who is holding which GPUs and why your job is `Pending`. It does not watch the kitchen, so finding idle or underperforming GPUs needs DCGM-style telemetry and a metrics stack. Use allocation to unblock people today, utilization to fix waste over time, and an active test when neither explains why the job is slow.

---

## References

- [Schedule GPUs](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/): GPUs are specified under `limits`, and the request/limit rules
- NVIDIA Technical Blog, [Get Real-Time Visibility into GPU Usage Across Kubernetes Clusters](https://developer.nvidia.com/blog/get-real-time-visibility-into-gpu-usage-across-kubernetes-clusters/): the DCGM Exporter, kube-state-metrics, Prometheus and Grafana stack. I listed this link as a related article from NVIDIA's cluster-readiness post and have not read its full text for this page, so check it for current setup details.
- NVIDIA Technical Blog, [Validate GPU Cluster Readiness Before AI Workloads Land](https://developer.nvidia.com/blog/validate-gpu-cluster-readiness-before-ai-workloads-land/): active vs passive validation and gang scheduling

The restaurant analogy, the four-situations table and the Slurm comparison are the author's own framing, not official terminology. The statements about [MIG](/references/glossary?id=mig "Multi-Instance GPU: An NVIDIA feature that splits one GPU into several isolated slices.") and time-slicing summarize NVIDIA's documentation, not the Kubernetes pages above.

<!-- related-block -->
<div class="see-also">

**See also**

- [Containers 101](/fields/libraries-frameworks-containers/101-containers.md) — Containers from the ground up: the kernel they share, namespaces (what a process sees), cgroups (what it may use), and one built by hand without Docker.
- [The Kubernetes Journey: From Inheriting a Cluster to Running an 8-GPU Job](/fields/devops/kubernetes/kubernetes-journey.md) — A field told as a role, why Kubernetes lands on you before you chose it, the stages from the five nouns through reading sick pods, access and GPUs to a job's whole life, and where the work branches.
- [The Prometheus That Ate the Head Node: Why VictoriaMetrics](/fields/devops/victoriametrics/why-victoriametrics.md) — What VictoriaMetrics is and isn't, its components in one table, when single-node is enough and when a cluster earns its complexity, and which features are free.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Core AI Infrastructure Concepts: A Map](/business/hpc-industry/ai-infrastructure-core-concepts.md) — Six concepts every AI-infrastructure engineer gets asked about, each fact-checked with a 30-second answer and a pointer to where to go deeper.
- [Fake GPUs in Kubernetes: Learn GPU Scheduling Without Owning a GPU](/fields/devops/kubernetes/fake-gpus-in-kubernetes.md) — Patch a node with a fake nvidia.com/gpu counter to learn GPU scheduling without owning a GPU.
- [Kubernetes for HPC People - Overview](/fields/devops/kubernetes/README.md) — A fifteen-page Kubernetes series for HPC people, from core concepts and a two-node lab to GPU scheduling and a job's journey, with a list of planned pages.
- [The DevOps Journey: From Doing It by Hand to Changing a Fleet Safely](/fields/devops/devops-journey.md) — A field told as a role, why DevOps starts the second time you do something by hand, the stages from one command on many machines to safe changes, and where it branches.
- [The Kubernetes Journey: From Inheriting a Cluster to Running an 8-GPU Job](/fields/devops/kubernetes/kubernetes-journey.md) — A field told as a role, why Kubernetes lands on you before you chose it, the stages from the five nouns through reading sick pods, access and GPUs to a job's whole life, and where the work branches.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.

</div>
