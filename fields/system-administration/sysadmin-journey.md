---
id: sysadmin-journey
title: "The Sysadmin Journey: How You End Up Keeping the GPUs Busy"
sidebar_label: "The sysadmin journey"
order: 1
summary: A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.
level: beginner
type: journey
status: stable
domains: [system-administration, systems-and-hpc]
relations:
  related: [linux-permissions-basics, linux-memory-free-vs-available, networking-ip-masks-vlans, slurm-intro, nhc-why-node-health-check, hpl]
---
# The Sysadmin Journey: How You End Up Keeping the GPUs Busy

> One field, told from the inside. Ari is a composite, not a real person: the order of the stages is the usual one, and every page this story points to is real. Read it once from above, then follow whichever door pulls at you.

---

## 3 AM

The training run died at 3 AM. Nobody asks whether it was the model first. They ask the person who can look at the machine.

That is the whole reason the job exists. A computer on its own is simple. Computers that are shared are not: a kernel decides who gets memory, a network decides who can talk, a filesystem decides who can read, a scheduler decides who goes first, and a person decides who is allowed to do any of it. Things break in the gaps between those layers, and somebody has to know every layer well enough to find the gap.

That somebody is a systems administrator. Ari became one by accident, which is the usual way.

---

## Stage 1: someone has to own the box

Ari started as a developer, the one who "knew a bit of Linux". Then a teammate could not read a file, and the first real question of the job arrived: *who is allowed to do what?* The answer is nine characters long, `rw-r-----`, and it takes a week to really understand. It is the same idea as everything that follows, only small: a rule, who it applies to, and who checks it.

- The first surprise was permissions: [The Checkpoint Nobody Else Could Overwrite](/fields/system-administration/linux-basics/permissions/file-permissions.md).
- The second was a script that worked by hand and failed from cron: [It Worked Every Time I Ran It](/fields/system-administration/linux-basics/bash-scripting.md).
- The third was a server that looked full and was fine: [The Server That Looked Full](/fields/system-administration/linux-memory-pressure/linux-memory-free-vs-available.md), and later the day it really was not fine: [The OOM Killer](/fields/system-administration/linux-memory-pressure/the-oom-killer.md).

Ari's habit from this stage is the one that matters most: do not trust the explanation, run the command. `free`, `ls -l`, `strace`. [Under the Hood](/fields/system-administration/linux-basics/under-the-hood.md) shows the habit one level lower, and [Questions & Answers](/fields/system-administration/linux-basics/q-and-a.md) is where to practise it.

## Stage 2: the machine is not alone

A node could reach half the cluster and not the other half. Nothing was broken except an assumption about a mask. After that Ari stopped treating the network as plumbing and started treating it as a map: [The Node That Could See Half the Cluster](/fields/system-administration/networking/network.md).

Then people arrived, and with them a new question: *who is this user, on every machine at once?* That led to directories and logins: [The Directory Nobody Could Reach](/fields/system-administration/directory-services/ldap.md) and [Whose File Is This?](/fields/system-administration/directory-services/join-linux-to-ad.md). Identity turned out to be the quiet backbone of everything else.

## Stage 3: many machines, one queue

Once there were a hundred nodes and a hundred users, nobody could run jobs by hand. A scheduler decides, and a scheduler's decisions need explaining to angry people: [Schedulers: The Traffic Controller Nobody Thanks](/fields/schedulers/slurm-intro.md) and [Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md).

A scheduler also hands jobs to broken nodes unless something stops it. Ari's answer was a bouncer at the door: [Why Your Cluster Needs a Bouncer](/fields/system-administration/node-health-check/getting-started/why-node-health-check.md). It is the first place the work stops being reactive.

## Stage 4: a fleet, not a pet

Fixing one node by hand is craft. Fixing two hundred the same way is a risk. So Ari learned to change things in a way that is safe to repeat: [The Playbook That Restarted slurmd Every Night](/fields/devops/ansible/idempotence-and-handlers.md), and to know when the numbers go wrong before the users do: [The Prometheus That Ate the Head Node](/fields/devops/victoriametrics/why-victoriametrics.md). Some of the work moved onto Kubernetes, with a different vocabulary and the same instincts: [Kubernetes in Five Nouns](/fields/devops/kubernetes/kubernetes-in-five-nouns.md).

## Stage 5: the expensive layer

GPUs changed what a mistake costs. A failing card in the middle of a three-day run is not a ticket, it is money. This is where the job turned into engineering, with a question that can be measured: *is this hardware doing what it promised?*

- Measure it: [HPL](/fields/benchmarks/hpl.md), [STREAM](/fields/benchmarks/stream.md), [NCCL](/fields/benchmarks/nccl.md).
- Feed it: [Parallel Filesystems](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md) and [RDMA and GPUDirect](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md).
- Predict its failure: [How GPU Memory Fails, and Why You Can See It Coming](/fields/system-administration/gpu-failure-prediction/what-fails-and-what-warns.md).

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Reading evidence before theory | the first answer from a user is rarely the cause |
| Layers and where they leak | every outage is a boundary: kernel and network, scheduler and cgroup, identity and file |
| Changing things safely | an operation that works on one node is a different thing on two hundred |
| Explaining to non-experts | the person with the dead job is not asking for a kernel lecture |

## From above: where this field branches

Nobody stays inside one field. Each door below leads out of system administration, and each one is a reason to learn something else.

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| Security | identity, who can reach which node, keys in the wrong place | [pam_slurm_adopt](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md), [Your kubeconfig Is a House Key](/fields/devops/kubernetes/your-kubeconfig-is-a-house-key.md) |
| Automation and DevOps | the second time you do something by hand | [Rolling Maintenance](/fields/devops/ansible/rolling-maintenance.md), [Kubernetes at HPC Scale](/fields/devops/kubernetes/kubernetes-at-hpc-scale.md) |
| Performance engineering | the number that is lower than it should be | [Parallel Execution and Affinity](/fields/benchmarks/parallel-execution-affinity-master-guide.md) |
| The machine learning side | the people your cluster serves, and what their jobs need | [Launching Distributed Training on Slurm](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md), [PyTorch DDP](/fields/libraries-frameworks-containers/102-pytorch-ddp.md) |
| The business side | what an HPC team is for, and what it is asked | [HPC Systems](/business/hpc-industry/101-hpc.md), [Core AI Infrastructure Concepts](/business/hpc-industry/ai-infrastructure-core-concepts.md) |
| Virtualization | testing a change without risking the real machine | [Vagrant and libvirt for Throwaway VMs](/fields/system-administration/virtualization/virtual-machines.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one, and which other worlds they reach, and lets you look at a neighbour without leaving. When you want the whole picture at once, open the Map.
