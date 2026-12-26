# System Administration - Overview

> System administration, DevOps and infrastructure for AI/ML environments: the unglamorous work that keeps the GPUs busy and the jobs alive.

The training run died at 3 AM. Was it the node, the network, the memory or the filesystem? The pages here are the ones to read before that happens. The folders marked "Series" are multi-part walkthroughs; the "Topic" folders group shorter pages on one subject.

## Contents

| File | Description |
|------|-------------|
| [sysadmin-journey](/fields/system-administration/sysadmin-journey.md) | The field told as a role: why it exists, how you reach it, what you learn in what order and where it branches |
| [security-journey](/fields/system-administration/security-journey.md) | The field told as a role: from "who can read this file" to who can open the cluster, and where it branches |
| [cluster-reliability-journey](/fields/system-administration/cluster-reliability-journey.md) | The field told as a role: from one sick node to catching failures early, and where it branches |
| [cluster-network-journey](/fields/system-administration/cluster-network-journey.md) | The field told as a role: from a node that sees half the cluster to feeding every GPU, and where it branches |

| Directory | Description |
|-----------|-------------|
| [ai-storage-and-fabric](/fields/system-administration/ai-storage-and-fabric/README.md) | Series: parallel filesystems, RDMA and GPUDirect, NFS, Lustre, DDN and other storage systems for GPU clusters |
| [directory-services](/fields/system-administration/directory-services/README.md) | Topic: LDAP and Active Directory, and joining Linux nodes to them |
| [first-week-on-a-cluster](/fields/system-administration/first-week-on-a-cluster/README.md) | Series: a new user's five days - modules, a first job script, Python in a job, threads or processes, and searching 200 logs |
| [gpu-failure-prediction](/fields/system-administration/gpu-failure-prediction/README.md) | Series: predicting GPU node failures and draining before jobs die |
| [linux-basics](/fields/system-administration/linux-basics/README.md) | Topic: Linux administration, Bash scripting, Q&A and Linux internals |
| [linux-memory-pressure](/fields/system-administration/linux-memory-pressure/README.md) | Series: reclaim, PSI, the OOM killer, cgroup levers and memory locking for a rescuer program |
| [networking](/fields/system-administration/networking/README.md) | Topic: IP addresses, masks, switches, routers and VLANs |
| [node-health-check](/fields/system-administration/node-health-check/README.md) | Series: LBNL Node Health Check (NHC) from install to auto-remediation |
| [openmp-and-open-mpi](/fields/system-administration/openmp-and-open-mpi/README.md) | Series: what OpenMP, MPI and Open MPI are, where they came from, how to spot them and how to combine them |
| [virtualization](/fields/system-administration/virtualization/README.md) | Topic: KVM, libvirt and Vagrant virtual machines |

Essential knowledge for managing ML infrastructure and deployment environments.
