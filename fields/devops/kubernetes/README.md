
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/devops/">DevOps: Where Code Meets the Machines That Run It</a></nav>

# Kubernetes, for People Who Have Other Things to Do

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 3 min read · Updated 23 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/kubernetes">kubernetes</a></div>

 
A short series on Kubernetes, written by someone who runs [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") clusters for a living and needed a landlord-with-opinions explanation before the YAML made sense. Start at page 1 and work down. Each page stands on its own, and later pages link back to earlier ones when they lean on them.
 
---
 
## Pages

Want the whole picture first? Read [The Kubernetes Journey](/fields/devops/kubernetes/kubernetes-journey.md), a short tour of the field with every stage pointing at the pages below.
 
| # | Page | What it covers | Time |
| --- | --- | --- | --- |
| 1 | [Kubernetes in Five Nouns](/fields/devops/kubernetes/kubernetes-in-five-nouns.md) | Node, Pod, Namespace, Event and API server, with an HPC translation table | 5 min |
| 2 | [Build a Two-Node k3s Lab](/fields/devops/kubernetes/build-a-two-node-k3s-lab.md) | Vagrant, libvirt and k3s on a laptop, plus the DNS and network potholes | 10 min |
| 3 | [Fake GPUs in Kubernetes](/fields/devops/kubernetes/fake-gpus-in-kubernetes.md) | Extended resources: learn GPU scheduling without owning a GPU | 5 min |
| 4 | [Broken Pods, the Rogues' Gallery](/fields/devops/kubernetes/broken-pods-rogues-gallery.md) | CrashLoop, OOMKilled, ImagePull and Pending pods, and how to read each one | 7 min |
| 5 | [GPU Allocation vs Utilization](/fields/devops/kubernetes/gpu-allocation-vs-utilization.md) | Booked is not busy: what the scheduler knows and what it doesn't | 6 min |
| 6 | [NVIDIA Cluster Readiness Engine](/fields/devops/kubernetes/nvidia-cluster-readiness-engine.md) | Proving a GPU cluster is ready by running real workloads on it | 8 min |
| 7 | [Isolating GPU Workloads](/fields/devops/kubernetes/isolating-gpu-workloads.md) | Device plugins, taints vs labels, the toleration trap, and gang scheduling | 9 min |
| 8 | [The Job Execution Journey](/fields/devops/kubernetes/job-execution-journey.md) | From `kubectl apply` to the first NCCL all-reduce: six stops, in the right order | 12 min |
| 9 | [Draining a GPU Node With a Three-Day Run on It](/fields/devops/kubernetes/draining-a-gpu-node.md) | Cordon vs drain, the SIGTERM-to-SIGKILL clock, PodDisruptionBudgets and a runbook that keeps the checkpoint | 10 min |
| 10 | [The Pod Killed With Memory to Spare](/fields/devops/kubernetes/oomkilled-with-memory-to-spare.md) | OOMKilled on a node with free RAM: cgroup limits, working set, /dev/shm, QoS and spikes dashboards miss | 11 min |
| 11 | [k3s vs kubeadm: Furnished Flat or Empty Unit?](/fields/devops/kubernetes/k3s-vs-kubeadm.md) | What each installs, how upgrades and HA differ, and which to pick for a lab or a GPU cluster | 9 min |
| 12 | [Your kubeconfig Is a House Key](/fields/devops/kubernetes/your-kubeconfig-is-a-house-key.md) | What a kubeconfig holds, how kubectl picks one, why certificates cannot be revoked, and short-lived keys | 7 min |
| 13 | [RBAC: The Error Message Writes the Rule for You](/fields/devops/kubernetes/rbac-and-the-limited-viewer.md) | Reading a Forbidden error as a rule, a read-only user in two commands, RBAC guardrails, and revoking at the binding | 8 min |
| 14 | [Polite API Server Monitoring: Leave Your Number](/fields/devops/kubernetes/polite-api-server-monitoring.md) | Polling vs watching measured on a lab, what a list costs, the shared priority lane, and five habits | 10 min |
| 15 | [Kubernetes at HPC Scale: The Front Desk Meets a 100,000-Task Array](/fields/devops/kubernetes/kubernetes-at-hpc-scale.md) | The published limits, where pressure lands first, and a job array as one Indexed Job | 10 min |
 
## Also on the shelf

- [kubectl troubleshooting cheat sheet](/fields/devops/kubernetes/cheatsheet.md): five questions, in order, for a pod or Job that won't work

<!-- related-block -->
<div class="see-also">

**See also**

- [AWS Services for HPC Systems](/programming/software-skills-and-tools/aws/README.md) — The AWS services that support HPC systems, with Kubernetes and AWS ParallelCluster in more detail and interview questions for an HPC engineer role.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [101 - Docker](/fields/libraries-frameworks-containers/101-docker.md) — Docker from the first container to the first repair: containers vs virtual machines, images, daily commands, installing, checking for vulnerabilities, and GPUs.
- [Draining a GPU Node With a Three-Day Run on It](/fields/devops/kubernetes/draining-a-gpu-node.md) — Why kubectl drain means the opposite of Slurm's drain, how the SIGTERM-to-SIGKILL clock works, five ways a long training run dies anyway, and a runbook that keeps the checkpoint.
- [Isolating GPU Workloads: Taints, Labels and the Device Plugin](/fields/devops/kubernetes/isolating-gpu-workloads.md) — How the NVIDIA device plugin exposes GPUs to pods, why taints alone don't dedicate GPU nodes, and why distributed training needs all-or-nothing scheduling.
- [kubectl Troubleshooting Cheat Sheet: Five Questions, in Order](/fields/devops/kubernetes/cheatsheet.md) — A kubectl cheat sheet for a pod or Job that won't work: where is it, what does it say, what did the cluster say, why did it die, and how to look inside. Commands from the Kubernetes reference.
- [The Job Execution Journey: From `kubectl apply` to the First All-Reduce](/fields/devops/kubernetes/job-execution-journey.md) — From kubectl apply to the first NCCL all-reduce of an 8-GPU job, via the API server, Kueue, operators, scheduler, device plugin, runtime and Multus.
- [The Kubernetes Journey: From Inheriting a Cluster to Running an 8-GPU Job](/fields/devops/kubernetes/kubernetes-journey.md) — A field told as a role, why Kubernetes lands on you before you chose it, the stages from the five nouns through reading sick pods, access and GPUs to a job's whole life, and where the work branches.
- [The Pod Killed With Memory to Spare](/fields/devops/kubernetes/oomkilled-with-memory-to-spare.md) — Why a training pod is OOMKilled on a node with memory free: three killers, per-container limits, working set, /dev/shm, QoS and a spike no dashboard caught.

</div>
