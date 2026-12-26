<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/security-journey">📍 Find in the palace</a></nav>

# The Security Journey: From Who Can Open This File to Who Can Open This Cluster

<!-- related-block -->
<div class="reading-time">Beginner · Journey · 5 min read · Updated 11 Dec 2026</div>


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
- [Whose File Is This?](/fields/system-administration/directory-services/join-linux-to-ad.md): joining Linux and [HPC](/references/glossary?id=hpc "High-Performance Computing: Using many machines together, usually through a scheduler such as Slurm, to solve problems one computer cannot.") nodes to a domain and keeping UIDs the same.
- A first server to try it on: [The Directory Nobody Could Reach](/fields/system-administration/directory-services/ldap.md).

## Stage 3: the secret that must not leak

*Where do the passwords and keys live?* Not in the repo, and then one day in the repo. The skill is both storing secrets so they are safe and rotating one when it escapes: [The Munge Key in Git](/fields/devops/ansible/secrets-and-vault.md).

## Stage 4: the key to the whole cluster

*What does this credential really allow?* A kubeconfig is a house key, and certificates cannot be revoked the way a password can. The answer is a smaller key for each person, with the narrowest rule that works.

- [Your kubeconfig Is a House Key](/fields/devops/kubernetes/your-kubeconfig-is-a-house-key.md).
- [RBAC: The Error Message Writes the Rule for You](/fields/devops/kubernetes/rbac-and-the-limited-viewer.md).
- Keeping workloads apart: [Isolating GPU Workloads](/fields/devops/kubernetes/isolating-gpu-workloads.md).

## Stage 5: the fence round a job

*Can a user escape their own limits?* On a shared cluster, a user who can [SSH](/references/glossary?id=ssh "Secure Shell: The encrypted protocol for logging in to a remote machine and running commands on it.") into a node can step outside what the scheduler gave them. Closing that door is a security job that looks like scheduling: [pam_slurm_adopt](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md) admits only users with a job on the node and puts their session inside it. Rules about who may run how much have the same shape: [Slurm Multi-Tenancy](/fields/schedulers/slurm-accounting-multi-tenancy.md) shows why a limit you set can silently do nothing.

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

<!-- related-block -->
<div class="see-also">

**See also**

- [A Folder That Remembers the Team: SUID, SGID, Sticky Bits and ACLs](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md) — SUID, SGID and the sticky bit, a shared project folder that keeps every new file writable by the team with SGID and a default ACL, and why root on an NFS client may be nobody on the server.
- [Four Protocols in a Trench Coat: What Active Directory Is, and How Kerberos Really Logs You In](/fields/system-administration/directory-services/active-directory.md) — Why LDAP and Active Directory look the way they do, how AD works inside (LDAP, Kerberos, DNS, replication, FSMO), and the PAM and NSS primer every Linux admin needs, with real Kerberos traces.
- [RBAC: The Error Message Writes the Rule for You](/fields/devops/kubernetes/rbac-and-the-limited-viewer.md) — Read a Forbidden error as the rule you need, build a read-only user in two commands, and see RBAC's guardrails and why the binding is the off switch for a certificate.
- [The Checkpoint Nobody Else Could Overwrite: Linux File Permissions](/fields/system-administration/linux-basics/permissions/file-permissions.md) — Read, write and execute for owner, group and others, symbolic and numeric chmod, chown and chgrp, and what umask really does, told through a shared checkpoint a teammate could not overwrite.
- [The Munge Key in Git: Secrets, Vault and Rotation](/fields/devops/ansible/secrets-and-vault.md) — Keep secrets in an Ansible repo with vault, rotate a leaked munge key on every host at once, what 2.22's secret masking hides and misses, no_log, and a commit guard.
- [The SSH Backdoor Every Slurm Cluster Has (Until You Close It)](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md) — Why users can SSH into a node and escape their job's limits, and how pam_slurm_adopt closes the backdoor by admitting only users with a job there and adopting the session into its cgroup.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.
- [Your kubeconfig Is a House Key](/fields/devops/kubernetes/your-kubeconfig-is-a-house-key.md) — What a kubeconfig holds, how kubectl picks one, why a leaked certificate can't be revoked, and how to issue each person a short-lived key instead of sharing yours.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.

</div>
