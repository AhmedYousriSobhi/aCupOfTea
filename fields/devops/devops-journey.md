<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/devops/">DevOps: Where Code Meets the Machines That Run It</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/devops/devops-journey">📍 Find in the palace</a></nav>

# The DevOps Journey: From Doing It by Hand to Changing a Fleet Safely

<!-- related-block -->
<div class="reading-time">Beginner · Journey · 5 min read · Updated 11 Dec 2026</div>


> One field, told from the inside. Ari is a composite, not a real person, and this is Ari's second seat after [the sysadmin one](/fields/system-administration/sysadmin-journey.md). The order of the stages is the usual one, and every page this points to is real. Read it once from above, then follow whichever door pulls at you.

---

## The second time

The first time you fix something by hand, that is craft. The second time, a small voice asks whether there will be a third.

That voice is the whole reason DevOps exists. One machine you can look after with your hands. Forty you cannot, not because the commands are harder, but because you will make a different typo on each one. DevOps is the habit of writing the fix down as something a machine can repeat, and then making that repeat safe.

Ari heard the voice on a Tuesday, halfway down a list of nodes.

---

## Stage 1: say it once, run it everywhere

*How do I run one command on all of them?* The answer is an inventory (a list of machines, with groups) and a tool that talks to each. Ari's first tool was Ansible, and the first surprise was not the commands, it was the setup: which Python, which [SSH](/references/glossary?id=ssh "Secure Shell: The encrypted protocol for logging in to a remote machine and running commands on it.") keys, which host keys. Everything starts by being exact about what runs where.

- Install it so it stays installed: [The Laptop That Ran Ansible 2.16](/fields/devops/ansible/getting-started.md).
- Name the machines and send them one command: [Four Nodes Said "Too Many Open Files"](/fields/devops/ansible/inventory-and-ad-hoc.md). It also covers the node that was down, which every fleet has.

## Stage 2: say it so it can run twice

*What happens if I run it again?* A good playbook says `changed` only when it changed something. A bad one restarts a service every night "just in case". This is the idea the whole field rests on, and it takes a while to feel: describe the state you want, not the steps you took.

- Why running twice must be safe: [The Playbook That Restarted slurmd Every Night](/fields/devops/ansible/idempotence-and-handlers.md).
- Make one playbook fit many machines: [The GPU Node That Thought It Had 1000 MB](/fields/devops/ansible/roles-and-variables.md).

Ari's habit from this stage is the one that matters most: **look at the change before it happens.** `--check --diff`, one canary, a fresh login to see the result. Nothing touches the fleet that has not touched one machine first.

## Stage 3: say it to machines that are busy

*Can I do this while people are working?* A compute node is never idle for long, and "just reboot it" can end somebody's week. So the change learns manners: drain first, wait for the jobs, do one node, stop at the first failure, check the node really came back.

- [The Reboot That Killed a Week of Jobs](/fields/devops/ansible/rolling-maintenance.md) is the full routine, with the rollback.

## Stage 4: say it without leaking it

*Where do the passwords live?* Not in the repo, and then, one day, in the repo. Rotating a leaked key on every host at once is a DevOps skill nobody asks for until they need it: [The Munge Key in Git](/fields/devops/ansible/secrets-and-vault.md).

## Stage 5: watch what you changed

*How would I know it broke?* Before users tell you. Ari's first monitoring ate the head node, which is its own lesson: [The Prometheus That Ate the Head Node](/fields/devops/victoriametrics/why-victoriametrics.md). From there, the same two questions keep coming back: what does the number really mean ([MetricsQL Surprises and Alerts You Can Test](/fields/devops/victoriametrics/metricsql-and-vmalert.md)), and what happens to the data when the network blips ([vmagent and the Network Blip](/fields/devops/victoriametrics/vmagent-and-the-network-blip.md)).

## Stage 6: the other control plane

Then Kubernetes arrived, with its own words and the same instincts. Start with the vocabulary ([Kubernetes in Five Nouns](/fields/devops/kubernetes/kubernetes-in-five-nouns.md)), learn to read a sick pod ([Broken Pods: A Rogues' Gallery](/fields/devops/kubernetes/broken-pods-rogues-gallery.md)), and build a small one you can afford to break ([Build a Two-Node Kubernetes Lab](/fields/devops/kubernetes/build-a-two-node-k3s-lab.md)).

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Describing a state, not a list of steps | the second run must not break what the first one built |
| Changing one thing, then checking it | a mistake applied to forty machines is forty mistakes |
| Knowing what you may touch right now | a busy node is somebody's work |
| Reading a number's real meaning | a graph that looks fine can be answering the wrong question |

## From above: where this field branches

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| Systems administration | what the machines actually do under your playbooks | [The Sysadmin Journey](/fields/system-administration/sysadmin-journey.md) |
| Security | secrets, keys and who may do what | [Your kubeconfig Is a House Key](/fields/devops/kubernetes/your-kubeconfig-is-a-house-key.md), [RBAC](/fields/devops/kubernetes/rbac-and-the-limited-viewer.md) |
| Schedulers | drain means two different things in two systems | [Draining a GPU Node With a Three-Day Run on It](/fields/devops/kubernetes/draining-a-gpu-node.md) |
| GPUs and performance | booked is not the same as busy | [Booked Is Not Busy](/fields/devops/kubernetes/gpu-allocation-vs-utilization.md) |
| Scale | what changes when the work looks like a job array | [Kubernetes at HPC Scale](/fields/devops/kubernetes/kubernetes-at-hpc-scale.md) |
| Learning safely | testing a change without risking the real thing | [k3s vs kubeadm](/fields/devops/kubernetes/k3s-vs-kubeadm.md), [Fake GPUs in Kubernetes](/fields/devops/kubernetes/fake-gpus-in-kubernetes.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one and which other worlds they reach, and lets you look at a neighbour without leaving.

<!-- related-block -->
<div class="see-also">

**See also**

- [Kubernetes in Five Nouns, Explained Like You Just Inherited the Cluster](/fields/devops/kubernetes/kubernetes-in-five-nouns.md) — The five Kubernetes nouns (node, pod, namespace, event, API server) explained through HPC analogies, for someone who just inherited a cluster.
- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.
- [The Kubernetes Journey: From Inheriting a Cluster to Running an 8-GPU Job](/fields/devops/kubernetes/kubernetes-journey.md) — A field told as a role, why Kubernetes lands on you before you chose it, the stages from the five nouns through reading sick pods, access and GPUs to a job's whole life, and where the work branches.
- [The Munge Key in Git: Secrets, Vault and Rotation](/fields/devops/ansible/secrets-and-vault.md) — Keep secrets in an Ansible repo with vault, rotate a leaked munge key on every host at once, what 2.22's secret masking hides and misses, no_log, and a commit guard.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- [The Playbook That Restarted slurmd Every Night: Idempotence and Handlers](/fields/devops/ansible/idempotence-and-handlers.md) — Why a playbook should report changed only when it changed something, templates instead of shell, handlers that restart only when needed, --check --diff, and the handler that never ran.
- [The Prometheus That Ate the Head Node: Why VictoriaMetrics](/fields/devops/victoriametrics/why-victoriametrics.md) — What VictoriaMetrics is and isn't, its components in one table, when single-node is enough and when a cluster earns its complexity, and which features are free.
- [The Reboot That Killed a Week of Jobs: Rolling Maintenance with Slurm](/fields/devops/ansible/rolling-maintenance.md) — Change busy compute nodes safely - drain through Slurm, wait for jobs, one canary first, stop on the first failure, check the node really came back, a dry run that is really dry, and rollback.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.
- [The Kubernetes Journey: From Inheriting a Cluster to Running an 8-GPU Job](/fields/devops/kubernetes/kubernetes-journey.md) — A field told as a role, why Kubernetes lands on you before you chose it, the stages from the five nouns through reading sick pods, access and GPUs to a job's whole life, and where the work branches.
- [The Performance Engineer's Journey: Is It Fast, and Compared to What?](/fields/benchmarks/performance-engineering-journey.md) — A field told as a role, why performance work starts with a number you can compute, the stages from peak FLOPS to memory, placement, communication and the roofline, and where it branches.
- [The Reliability Engineer's Journey: From One Sick Node to Catching Failures Early](/fields/system-administration/cluster-reliability-journey.md) — A field told as a role, from one sick node eating a queue through health checks, memory pressure and failing GPUs to safe automatic action, and where it branches.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.

</div>
