---
id: security-journey
title: "The Security Journey: From Who Can Open This File to Who Can Open This Cluster"
sidebar_label: "The security journey"
summary: A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.
level: beginner
type: journey
status: stable
domains: [security, system-administration]
relations:
  related: [linux-permissions-basics, linux-permissions-special-acl, active-directory-inside, ansible-vault, your-kubeconfig-is-a-house-key, rbac-and-the-limited-viewer, slurm-pam-adopt-ssh-access, sysadmin-journey]
---
# The Security Journey: From Who Can Open This File to Who Can Open This Cluster

> One field, told from the inside. Ari is a composite, not a real person, and this is the seat where every earlier job turns out to have had a security question hiding in it. The order of the stages is the usual one, and every page this points to is real. Read it once from above, then follow whichever door pulls at you.

---

## "Who else can read this?"

Nobody hires Ari to do security. Ari is asked, in passing, whether a shared folder is safe, and the honest answer is "I do not know who can read it". Finding out takes one command and about a minute, and it is the whole field in miniature: security is mostly the habit of asking who can do what, and then checking instead of assuming.

The rest is the same question asked at bigger and bigger scales: a file, a user, a key, a node, a cluster.

---

## Stage 1: the file, and who may touch it

*Who can read, write or run this?* Every Linux file answers that for owner, group and others. The first skill is reading the answer and knowing what `umask` quietly decides about every new file.

- [The Checkpoint Nobody Else Could Overwrite](/fields/system-administration/linux-basics/permissions/file-permissions.md): permission strings, chmod, chown and umask.
- When one team shares a folder: [A Folder That Remembers the Team](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md), with SUID, SGID, the sticky bit and ACLs.

Ari's first habit comes from here: **read the real permissions, do not trust the name of the folder.**

## Stage 2: the person, not just the file

*Who is this user, on every machine?* Once there are many nodes, "the same person" must mean the same account and the same numeric ID everywhere, or a file changes owner when it crosses a mount. That is what a directory service is for.

- [Four Protocols in a Trench Coat](/fields/system-administration/directory-services/active-directory.md): how LDAP and Active Directory work inside.
- [Whose File Is This?](/fields/system-administration/directory-services/join-linux-to-ad.md): joining Linux and HPC nodes to a domain and keeping UIDs the same.
- A first server to try it on: [The Directory Nobody Could Reach](/fields/system-administration/directory-services/ldap.md).

## Stage 3: the secret that must not leak

*Where do the passwords and keys live?* Not in the repo, and then one day in the repo. The skill is both storing secrets so they are safe and rotating one when it escapes: [The Munge Key in Git](/fields/devops/ansible/secrets-and-vault.md).

## Stage 4: the key to the whole cluster

*What does this credential really allow?* A kubeconfig is a house key, and certificates cannot be revoked the way a password can. The answer is a smaller key for each person, with the narrowest rule that works.

- [Your kubeconfig Is a House Key](/fields/devops/kubernetes/your-kubeconfig-is-a-house-key.md).
- [RBAC: The Error Message Writes the Rule for You](/fields/devops/kubernetes/rbac-and-the-limited-viewer.md).
- Keeping workloads apart: [Isolating GPU Workloads](/fields/devops/kubernetes/isolating-gpu-workloads.md).

## Stage 5: the fence round a job

*Can a user escape their own limits?* On a shared cluster, a user who can SSH into a node can step outside what the scheduler gave them. Closing that door is a security job that looks like scheduling: [pam_slurm_adopt](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md) admits only users with a job on the node and puts their session inside it. Rules about who may run how much have the same shape: [Slurm Multi-Tenancy](/fields/schedulers/slurm-accounting-multi-tenancy.md) shows why a limit you set can silently do nothing.

The second habit lives here: **test that the fence holds, not that it exists.** A rule you never tried to break is a hope.

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Asking who can do what | every incident has a "who could?" at its centre |
| Smallest key that works | a broad credential is a long list of future mistakes |
| Checking instead of assuming | a limit that silently does nothing looks exactly like one that works |
| Planning for the leak | secrets will escape, so rotating must be a routine, not an emergency |

## From above: where this field branches

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| Systems administration | the machine all these rules sit on | [The Sysadmin Journey](/fields/system-administration/sysadmin-journey.md) |
| DevOps | secrets and access in automation | [The DevOps Journey](/fields/devops/devops-journey.md) |
| Kubernetes | access, tokens and who may do what in a cluster | [The Kubernetes Journey](/fields/devops/kubernetes/kubernetes-journey.md) |
| Schedulers | policy as limits and fences | [The Slurm Admin's Journey](/fields/schedulers/slurm-admin-journey.md) |
| Everyday habits | the permission questions people ask first | [Linux Basics Q&A](/fields/system-administration/linux-basics/q-and-a.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one and which other worlds they reach, and lets you look at a neighbour without leaving.
