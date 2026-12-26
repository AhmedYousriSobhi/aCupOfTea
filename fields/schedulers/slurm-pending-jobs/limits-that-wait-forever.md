
<div class="ctx-data" hidden data-section="a-job-that-can-never-run" data-text="gpu-normal QOS: 2 GPUs per user · physics account: 3 GPUs in total · users may still use the default normal QOS"></div>
<div class="ctx-data" hidden data-section="the-second-qos" data-text="gpu-normal QOS: 2 GPUs per user · physics account: 3 GPUs in total · users may still use the default normal QOS"></div>
<div class="ctx-data" hidden data-section="closing-it-with-a-partition-qos" data-text="gpu-normal QOS: 2 GPUs per user · physics account: 3 GPUs in total · users may still use the default normal QOS"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-pending-jobs/">Why Is My Job Still Pending?</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-pending-jobs/limits-that-wait-forever">📍 Find in the palace</a></nav>

# Limits That Wait Forever: QOS and Account Limits in Practice

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 9 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md), [Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them](/fields/schedulers/slurm-accounting-multi-tenancy.md)

</div>


> **Part 3 of [Why Is My Job Still Pending?](/fields/schedulers/slurm-pending-jobs/README.md)** [Part 2](/fields/schedulers/slurm-pending-jobs/who-goes-first.md) decided the order of the queue. Limits decide whether a job may start at all, whatever its priority. By the end you'll set a per-user [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") cap that actually holds, reject jobs that could never run, and read how close anyone is to a limit.

---

## The cap that didn't hold

![Terminal panel. The admins put a cap on the GPU QOS with sacctmgr: at most two GPUs per user, and announce it.](images/pj3-cap.svg ':class=story-sketch')

The GPU partition keeps filling up with one group's jobs. Dana and the other admins agree on a rule: at most two GPUs per user at a time. One `sacctmgr` command puts the cap on the GPU <span class="echo" tabindex="0" data-echo="a named bundle of limits and priority that a job can run under">QOS</span>, and the announcement goes out.

![Terminal panel. In week one a new user's 4-GPU job sits pending for six days with QOSMaxGRESPerUser, and the same heavy user as before is somehow running three GPUs. Nobody broke anything.](images/pj3-week.svg ':class=story-sketch')

Two things happen in the next week. A new user submits a 4-GPU job, which shows `QOSMaxGRESPerUser` and sits in the queue for six days before anyone notices it can never start. And the same heavy user from before is somehow running three GPUs. Nobody broke anything. Both are exactly how the limit was written.

<details class="callout note hint">
<summary>Quick hint: QOS, GRES and association</summary>

A **QOS** (quality of service) is a named bundle of limits and priority that a job can run under. **[GRES](/references/glossary?id=gres "Generic RESource: Slurm's way of describing things other than CPUs and memory, such as GPUs, that a job can ask for.")** means generic resources, such as GPUs. An **association** is a user's place inside an account.

</details>

> [!NOTE]
> Lab: Slurm **23.11.4**, slurmdbd, `AccountingStorageEnforce=associations,limits,qos,safe`. One GPU node with four GPUs (fake device files, enough for scheduling). If limits seem to do nothing on your cluster at all, check `AccountingStorageEnforce` first: [Slurm multi-tenancy](/fields/schedulers/slurm-accounting-multi-tenancy.md) covers that trap.

So where can a limit live? Two places.

---

## Two places a limit can live

![Terminal map. Two places a limit can live. An association, which is an account or a user in an account: reason names start with Assoc, and every job charged to it is limited. A QOS: reason names start with QOS, and only jobs running under that QOS are limited.](images/pj3-places.svg)

Two places, and the reason name tells which:

| Where it lives | Set with | Applies to | Reason names |
| --- | --- | --- | --- |
| An **association** (an account, or a user in an account) | `sacctmgr modify account/user ... set ...` | to every job charged to that account or user | start with `Assoc` |
| A **QOS** | `sacctmgr modify qos ... set ...` | only to jobs **running under that QOS** | start with `QOS` |

And each limit is one of two kinds:

<details class="callout note hint">
<summary>Quick hint: What is TRES?</summary>

**TRES** are the "trackable resources" Slurm counts and limits: CPUs, memory, GPUs and so on. `GrpTRES=gres/gpu=3` means three GPUs.

</details>

| Prefix | Example | Meaning |
| --- | --- | --- |
| `Grp...` | `GrpTRES=gres/gpu=3` | a shared total for everyone under it. |
| `Max...` | `MaxTRESPerUser=gres/gpu=2` | per user (or per job), each on their own. |

The <span class="echo" tabindex="0" data-echo="a named bundle of limits and priority that a job can run under">QOS</span> line is the one that bites: a QOS limit only applies to jobs in that QOS.

Here are the limits in the lab.

---

## The lab's limits

![Terminal strip. The lab's limits: a QOS gpu-normal with two GPUs per user, and the physics account limited to three GPUs in total.](images/pj3-lablimits.svg)

```bash
# a QOS where each user may hold at most 2 GPUs at a time
sacctmgr -i add qos gpu-normal MaxTRESPerUser=gres/gpu=2
# let these four users run under it
sacctmgr -i modify user laila,bob,carol,admin set qos+=gpu-normal
# the physics account as a whole may hold 3 GPUs
sacctmgr -i modify account physics set GrpTRES=gres/gpu=3
```

So: each user may hold two GPUs under `gpu-normal`, and the `physics` account (laila, bob, admin) may hold three in total. Every user can also still use the default `normal` <span class="echo" tabindex="0" data-echo="a named bundle of limits and priority that a job can run under">QOS</span>. That's the usual setup, and it's the source of the hole below.

Some limits clear by themselves.

---

## A limit that clears by itself

![Terminal strip. Laila has job 22 running with 2 GPUs and job 23 pending on QOSMaxGRESPerUser. When job 22 ends, job 23 starts: this limit clears by itself.](images/pj3-clears.svg)

Laila runs a 2-GPU job, then asks for one more GPU:

```text
JOBID   USER     NAME        QOS TRES_PER_NOD    STATE                 REASON
   23  laila  a-1more gpu-normal   gres/gpu:1  PENDING      QOSMaxGRESPerUser
   22  laila   a-2gpu gpu-normal   gres/gpu:2  RUNNING                   None
```

That's the cap doing its job. When job 22 ends, job 23 starts. This kind of `QOS...` or `Assoc...` reason clears by itself: the job is fine on its own, it just has to wait for the user's (or account's) other jobs.

Others can never clear.

---

## A job that can never run

![Terminal strip. Carol's 4-GPU job on a 2-GPU cap pends with QOSMaxGRESPerUser and would wait forever. After the DenyOnLimit flag is set on the QOS, the same submission is rejected at once with: Job violates accounting/QOS policy.](images/pj3-never.svg)

Carol asks for four GPUs at once, under a <span class="echo" tabindex="0" data-echo="a named bundle of limits and priority that a job can run under">QOS</span> that allows two per user:

```text
JOBID   USER     NAME        QOS TRES_PER_NOD    STATE                 REASON
   25  carol   c-4gpu gpu-normal   gres/gpu:4  PENDING      QOSMaxGRESPerUser
```

Same reason as laila's job, but a completely different situation: even with the whole cluster empty, this job breaks the limit by itself. It will wait forever, and by default Slurm accepts it and lets it.

The QOS flag **`DenyOnLimit`** makes Slurm reject such jobs at submission instead:

```bash
# reject, at submission, any job that breaks this QOS's limits on its own
sacctmgr -i modify qos gpu-normal set flags=DenyOnLimit
```

Carol's same submission, after:

```text
sbatch: error: QOSMaxGRESPerUser
sbatch: error: Batch job submission failed: Job violates accounting/QOS policy (job submit limit, user's size and/or time limits)
```

Immediate and specific. `DenyOnLimit` judges each job **on its own**: a job that only goes over the limit because of the user's *other* running jobs is still accepted and waits, as laila's did above. The QOS documentation spells this out. So it removes the waiting-forever case without turning every busy moment into an error.

A second QOS makes it more interesting.

---

## The second QOS

![Terminal strip. Bob's job 26 ran under the normal QOS, not gpu-normal, so the per-user cap on gpu-normal did not apply. Only the account limit stopped his next job 24, with AssocGrpGRES.](images/pj3-second.svg)

Now the hole. With laila's two GPUs running, bob submitted a 1-GPU job without asking for any QOS, so it ran under `normal`:

```text
JOBID   USER     NAME        QOS TRES_PER_NOD    STATE                 REASON
   24    bob   b-2gpu gpu-normal   gres/gpu:2  PENDING           AssocGrpGRES
   26    bob  b-noqos     normal   gres/gpu:1  RUNNING                   None
   22  laila   a-2gpu gpu-normal   gres/gpu:2  RUNNING                   None
```

Job 26 **ran**. The per-user cap lives on `gpu-normal`, and job 26 isn't in `gpu-normal`. The only thing that stopped bob from taking even more was the account limit: physics was now at 3 GPUs, so his next job waited on `AssocGrpGRES`. A user in an account without a `GrpTRES` limit could have filled the node through `normal`.

This is the week-one surprise from the story: the heavy user's third GPU came in through a different QOS.

A partition QOS can close the gap.

---

## Closing it with a partition QOS

![Terminal strip. The partition line in slurm.conf now carries QOS=gpu-normal. Bob's 2-GPU job 31 runs under the normal QOS, and his extra 1-GPU job 32 waits on QOSMaxGRESPerUser: the partition QOS counted both jobs and the cap held.](images/pj3-partqos.svg)

A QOS can be attached to a **partition**. Then its limits apply to every job in that partition, whatever QOS the job asked for. In `slurm.conf`:

```text
# QOS=gpu-normal on the partition line: its limits now cover every job here
PartitionName=gpu Nodes=gpu001 MaxTime=2-00:00:00 QOS=gpu-normal State=UP
```

After `scontrol reconfigure` (we redeployed and restarted), `scontrol show partition gpu` showed `QoS=gpu-normal`. Then bob ran a 2-GPU job and tried to sneak one more in under `normal`:

```text
JOBID   USER     NAME      QOS TRES_PER_NOD    STATE                 REASON
   32    bob  b-sneak   normal   gres/gpu:1  PENDING      QOSMaxGRESPerUser
   31    bob      b-2   normal   gres/gpu:2  RUNNING                   None
```

Both jobs are under `normal`, and the cap held anyway: the partition QOS counted them. The docs say the partition QOS overrides the job's QOS. The exception is a job QOS with the `OverPartQOS` flag, which reverses the order. Give that flag only to a QOS you'd let skip the partition's rules.

Rule of thumb: **a limit on a resource belongs on the partition that has the resource.** A QOS that users choose is for priority and special cases, not for the main cap.

<details class="callout tip hint ari">
<summary>Ari's rule: put the cap on the partition</summary>

A QOS only limits the jobs that run under it, so a cap that users can dodge by choosing another QOS is not a cap. Attach it to the partition that has the resource.

</details>

Who is using what, right now?

---

## Who is using what, right now

![Terminal strip. scontrol show assoc_mgr for the gpu-normal QOS. Each value reads limit(in use). Laila has gres/gpu=2(2): a limit of 2 with 2 in use. Bob has gres/gpu=2(0): none in use.](images/pj3-live.svg)

Dana's next ticket is "which limit is holding me?". `sacctmgr` shows limits. To see a limit next to current usage, ask the controller:

```bash
# limits and current use for one QOS
scontrol show assoc_mgr flags=qos qos=gpu-normal
# the same for one account's associations
scontrol show assoc_mgr flags=assoc accounts=physics
```

Trimmed, with laila running two GPUs:

```text
QOS=gpu-normal(3)
    User Limits
      laila(2001)
        MaxTRESPU=cpu=N(1),mem=N(200),...,gres/gpu=2(2)
      bob(2002)
        MaxTRESPU=cpu=N(0),mem=N(0),...,gres/gpu=2(0)
...
    GrpTRES=cpu=N(1),mem=N(200),node=N(1),billing=N(1),gres/gpu=3(2),
```

Each value reads **limit(in use)**: `gres/gpu=2(2)` means a limit of 2 with 2 in use, so laila's next GPU job waits. `N` means no limit. The `GrpTRES` line is the physics account: 2 of its 3 GPUs in use. This is the command to run when a user asks "which limit is holding me?".

Then, how to roll out a new limit.

---

## Rolling out a new limit

![Terminal checklist. Four steps to roll out a new limit: dry run to see who would be over it, announce the limit and the date, enforce it on the partition QOS with DenyOnLimit, and roll back by setting the limit to -1. Running jobs are not killed.](images/pj3-rollout.svg)

A new limit changes what runs tomorrow, so treat it as a change, not a command:

1. **Dry run:** count who would be over it today. `scontrol show assoc_mgr` with the new values in mind, or `squeue -o "%u %b" -t R` for current GPU use per user.
2. **Announce** the limit and the date, with the `whypending` script from [part 1](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) so users can see why they're waiting.
3. **Enforce** on the partition QOS, with `DenyOnLimit`. Running jobs aren't killed when a limit is added; with the `safe` enforcement option, the docs say a running job isn't killed even if limits change under it.
4. **Rollback** is one `sacctmgr modify ... set MaxTRESPerUser=gres/gpu=-1` (`-1` clears a limit), and takes effect for the next scheduling pass.

---

## Version notes

The drills of this page were run again on Slurm 26.05.5, on a throwaway cluster with accounting on and `AccountingStorageEnforce=associations,limits,qos`, one GPU node of eight GPUs, the `gpu-normal` QOS (two GPUs per user) and a `physics` account capped at three GPUs. Everything came out as written: `QOSMaxGRESPerUser` cleared when the other job ended, a 4-GPU job pended on a 2-GPU cap, and with `DenyOnLimit` the same submission failed with `sbatch: error: QOSMaxGRESPerUser` and `Job violates accounting/QOS policy (job submit limit, user's size and/or time limits)`. A job over the cap only because of the user's running jobs was still accepted. Bob's job without a QOS ran under `normal`, and only the account cap stopped his next one (`AssocGrpGRES`). With `qos=gpu-normal` set on the `gpu` partition (`scontrol update partitionname=gpu qos=gpu-normal`, no `slurm.conf` edit), the same sneak-in waited on `QOSMaxGRESPerUser`. `scontrol show assoc_mgr` printed `gres/gpu=2(2)` for laila, `gres/gpu=2(0)` for bob and `gres/gpu=3(2)` for the account.

Two cautions from that run. Check `scontrol show config | grep AccountingStorageEnforce` before you trust a limit: the test cluster started with it at `none`, and it needed `associations,limits,qos` for these limits to be part of the run. (The `none` case was not tried, so what it does to a limit is not measured here.) And give each job `--mem`: a job without it took the memory of a whole node and the next one waited on `Resources`, not on a limit.

---

## Back to the cap

![Terminal strip. With the cap on a partition QOS and DenyOnLimit, a 4-GPU job is rejected at submission with a message naming the limit, so the user resubmits as two 2-GPU jobs or asks for an exception. Nothing waits forever any more.](images/pj3-backcap.svg)

Same rule, written properly this time. The 2-GPU cap goes on a QOS attached to the GPU partition, with `DenyOnLimit`. The new user's 4-GPU job is rejected the moment they submit it, with a message that names the limit, so they resubmit as two 2-GPU jobs or ask for an exception.

The heavy user's third GPU waits on `QOSMaxGRESPerUser` whichever QOS they pick. And when someone asks why they're waiting, `scontrol show assoc_mgr` shows the limit and the usage side by side.

Nothing in the queue can wait forever any more. Every pending job is either first in line, behind someone with a better claim, or waiting for its own user's jobs to finish.

**Takeaway:** a QOS limit only binds jobs in that QOS, so put caps on a partition QOS; add `DenyOnLimit` so jobs that could never run are rejected, and read live usage with `scontrol show assoc_mgr`.

**Series index:** [Why Is My Job Still Pending?](/fields/schedulers/slurm-pending-jobs/README.md). For the scheduler that fits small jobs into gaps around all of this, see [backfill tuning](/fields/schedulers/slurm-backfill-tuning.md).

---

## References

- [Slurm QOS](https://slurm.schedmd.com/qos.html): QOS limits, partition QOS, `OverPartQOS`, `DenyOnLimit`.
- [Slurm: Resource Limits](https://slurm.schedmd.com/resource_limits.html): <span class="echo" tabindex="0" data-echo="a user&#x27;s place inside an account">association</span> limits, `Grp` vs `Max`, `AccountingStorageEnforce` options including `safe`.
- [sacctmgr(1)](https://slurm.schedmd.com/sacctmgr.html): setting and clearing limits (`-1`).
- [scontrol(1): show assoc_mgr](https://slurm.schedmd.com/scontrol.html#OPT_assoc_mgr): live limits and usage.
- [squeue(1): JOB REASON CODES](https://slurm.schedmd.com/squeue.html#SECTION_JOB-REASON-CODES): `QOSMaxGRESPerUser`, `AssocGrpGRES` and the rest.
- [Slurm multi-tenancy](/fields/schedulers/slurm-accounting-multi-tenancy.md): <span class="echo" tabindex="0" data-echo="a user&#x27;s place inside an account">associations</span>, enforcement, and the limit that silently does nothing.

<!-- related-block -->
<div class="see-also">

**See also**

- [Find Out Why a Slurm Job Is Pending](/fields/schedulers/slurm-pending-jobs/quick-guide.md) — Read the reason column, tell waiting from never-starting, see the priority breakdown and roll out a QOS limit safely.
- [The Guest List: Setting Up QOS Preemption Without Starting a War](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) — A step-by-step setup of QOS-based requeue preemption (slurm.conf, sacctmgr, who may use what), a drill that proves it works, and the quiet ways it goes wrong.
- [Who Goes First: Slurm's Priority Number, Taken Apart](/fields/schedulers/slurm-pending-jobs/who-goes-first.md) — How Slurm's multifactor priority is computed from age, fairshare and QOS weights, why every weight defaults to zero, how Fair Tree turns usage into a rank, and reading sprio and sshare.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Find Out Why a Slurm Job Is Pending](/fields/schedulers/slurm-pending-jobs/quick-guide.md) — Read the reason column, tell waiting from never-starting, see the priority breakdown and roll out a QOS limit safely.
- [Glossary](/references/glossary.md) — Short definitions of the acronyms used across the pages (GPU, MPI, NUMA, RDMA, QoS and more), each with a pointer to the page that explains it properly.
- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) — What Slurm's common pending reasons mean, which ones fix themselves and which never will, what users can fix without an admin, and a small triage script tested against each reason.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [Who Goes First: Slurm's Priority Number, Taken Apart](/fields/schedulers/slurm-pending-jobs/who-goes-first.md) — How Slurm's multifactor priority is computed from age, fairshare and QOS weights, why every weight defaults to zero, how Fair Tree turns usage into a rank, and reading sprio and sshare.

</div>
