
<div class="ctx-data" hidden data-section="limits-grp-versus-max" data-text="Three labs share the cluster · vision is promised 16 GPUs · limits are stored in slurmdbd, enforced by slurmctld"></div>
<div class="ctx-data" hidden data-section="qos-and-fairshare-the-other-two-dials" data-text="Three labs share the cluster · vision is promised 16 GPUs · limits only bite with AccountingStorageEnforce=limits"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-accounting-multi-tenancy">📍 Find in the palace</a></nav>

# Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 11 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [The Guest List: Setting Up QOS Preemption Without Starting a War](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md), [Limits That Wait Forever: QOS and Account Limits in Practice](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md)

</div>


> The [intro](/fields/schedulers/slurm-intro.md#the-slurm-architecture-at-a-glance) sketched Slurm's three daemons. This page zooms in on the part that makes a shared cluster fair: accounts, limits and usage history. By the end you'll know which daemon stores the rules, which one enforces them, what `sacctmgr` actually is, and the one missing line in `slurm.conf` that makes every limit you set do nothing.

---

## The limit that wasn't

A university buys a [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") cluster. Three labs share it. The vision lab is promised at most 16 GPUs at a time.

Dana, the admin, opens a terminal and runs:

```bash
sacctmgr modify account vision set GrpTRES=gres/gpu=16
```

![Terminal panel. Dana runs sacctmgr to set GrpTRES gres gpu equals 16 on the vision account. It says the account was modified. She closes the ticket.](images/ac1-modify.svg ':class=story-sketch')

`sacctmgr` says the change was made. Dana closes the ticket.

![Terminal panel. squeue shows the vision lab running on 40 GPUs while sacctmgr show assoc displays a limit of 16. The rule is stored but nobody enforces it.](images/ac1-forty.svg ':class=story-sketch')

Two weeks later, the NLP lab's PI sends an angry email with a screenshot: the vision lab is running on 40 GPUs. The limit is right there in the database. `sacctmgr show assoc` displays it proudly. And Slurm is ignoring it completely.

Nothing is broken. Slurm's resource-limits docs say that to enforce scheduling policy you set `AccountingStorageEnforce` in `slurm.conf`, and its `limits` option is the one that enforces <span class="echo" tabindex="0" data-echo="the home of every rule: cluster, account, user and, optionally, partition">association</span> limits. Leave it unset, the default, and the limits sit in the database doing nothing. Dana stored the rule. Nobody told the enforcer to read it.

That gap, between where rules are **stored** and where they're **enforced**, is the whole story of this page.

So who does what? Four programs, four jobs.

---

## Four programs, four jobs

![Terminal list. slurmdbd is the filing cabinet that stores the rules. slurmctld is the bouncer that enforces them. slurmd is the node agent that runs the jobs. sacctmgr is the pen that writes rules. Writing a rule does not make anyone check it.](images/ac-four.svg)

<details class="callout note hint">
<summary>Quick hint: What is a daemon?</summary>

A program that runs in the background and waits for work. The `d` in `slurmctld`, `slurmd` and `slurmdbd` stands for daemon.

</details>

| Piece | What it is | Runs on | Its job |
|---|---|---|---|
| `slurmctld` | daemon (the controller) | head node, plus an optional backup | Holds the live state of nodes, partitions and jobs; makes every scheduling decision; **enforces** limits when enforcement is turned on |
| `slurmd` | daemon (the node agent) | every compute node | Launches job steps, contains them with cgroups, reports back |
| `slurmdbd` | daemon (the database front end) | a database host, often the head node or a dedicated server | **Stores** accounts, users, limits, QOS definitions and job history in MySQL/MariaDB; serves them to controllers and commands |
| `sacctmgr` | command-line client | anywhere with Slurm clients installed | Edits the accounting database **through** `slurmdbd` |

<details class="callout note hint">
<summary>Quick hint: What is MUNGE?</summary>

A small service that signs every message between Slurm's programs, so one program can trust that another is who it says it is.

</details>

Plus the quiet fifth member: **MUNGE**, the authentication service. Slurm's resource-limits docs note that `slurmdbd` authenticates its traffic through a Slurm authentication plugin such as MUNGE, so a controller or command can't just claim to be someone else.

A useful way to picture it: `slurmdbd` is the **filing cabinet**, `slurmctld` is the **bouncer at the door**, and `sacctmgr` is the **pen** you write rules with. Writing a rule into the cabinet doesn't make the bouncer check it.

How the rules travel, per SchedMD's own architecture slides: `slurmdbd` sits between users and the database so nobody needs direct database access, and it **pushes updates out to `slurmctld`** on each cluster. The controller keeps its own working copy, which is why scheduling doesn't stop for a database round trip on every job.

```mermaid
flowchart LR
    S["sacctmgr<br/>(client)"] -->|"MUNGE-authenticated RPC"| D["slurmdbd<br/>(stores rules + history)"]
    D <--> DB[("MySQL / MariaDB")]
    D -->|"pushes association,<br/>limit, QOS updates"| C["slurmctld<br/>(caches + enforces)"]
    C -->|"job records,<br/>usage"| D
    C --> N1["slurmd"]
    C --> N2["slurmd"]
```

Which is why one common summary needs correcting.

---

## Correcting a common summary

![Terminal strip. The claim that slurmdbd stores the rules is true. The claim that limits are managed entirely by it is wrong where it matters. slurmdbd remembers, slurmctld decides, and only if AccountingStorageEnforce says so.](images/ac-verdict.svg)

You'll often see multi-tenancy summarized like this: *"accounting, resource limits and historical data are managed entirely by slurmdbd, while sacctmgr is merely a client."* Half right:

| Claim | Verdict |
|-------|---------|
| "`sacctmgr` is a command-line client of `slurmdbd`." | **Correct.** It reads and writes accounting data through the daemon. |
| "`slurmdbd` stores accounts, limits and history." | **Correct.** It's the system of record, backed by a database. |
| "Limits are managed **entirely** by `slurmdbd`." | **Wrong where it matters.** `slurmdbd` stores them; `slurmctld` enforces them, and only if `AccountingStorageEnforce` says so. |
| "Without `slurmdbd`, no accounting." | **Mostly true** for multi-tenant setups: Slurm's docs strongly recommend `slurmdbd` as the front end to the database for security and performance. |

The precise version: **`slurmdbd` remembers, `slurmctld` decides.**

Next: <span class="echo" tabindex="0" data-echo="the home of every rule: cluster, account, user and, optionally, partition">associations</span>, the unit of fairness.

---

## Associations: the unit of fairness

![Terminal tree of associations. Cluster gpucluster, account research with 96 GPUs, under it vision with 16 GPUs holding laila and bob, who has MaxJobs 4, and nlp with 48 GPUs.](images/ac-assoc.svg)

Every rule hangs off an **association**. The resource-limits docs define it as a 4-tuple: **cluster, account, user and (optionally) partition**. Accounting and scheduling policy are both configured per <span class="echo" tabindex="0" data-echo="the home of every rule: cluster, account, user and, optionally, partition">association</span>.

Accounts nest, which is how organizations map onto the cluster:

```text
cluster: gpucluster
└── account: research              (GrpTRES=gres/gpu=96)
    ├── account: vision            (GrpTRES=gres/gpu=16)
    │   ├── user: laila
    │   └── user: bob              (MaxJobs=4)
    └── account: nlp               (GrpTRES=gres/gpu=48)
        └── user: carol
```

A user can belong to several accounts and choose one per job with `--account`. Each (cluster, account, user) combination is a separate <span class="echo" tabindex="0" data-echo="the home of every rule: cluster, account, user and, optionally, partition">association</span> with its own limits and its own usage history.

A typical setup, using `sacctmgr`:

```bash
# top-level account that holds every research group
sacctmgr add account research Description="All research groups"
# child account under it; its limits can differ from its siblings
sacctmgr add account vision parent=research Description="Vision lab"
# put the user laila into the vision account (her jobs now bill to it)
sacctmgr add user laila account=vision
# cap the whole account at 16 GPUs at once, all its jobs added together
sacctmgr modify account vision set GrpTRES=gres/gpu=16
```

These are standard `sacctmgr` operations from SchedMD's documentation; they weren't run on a live cluster for this page.

Limits come in two kinds: `Grp` and `Max`.

---

## Limits: Grp versus Max

![Terminal comparison. Grp limits are a budget for the whole group: all the vision jobs together cannot hold more than 16 GPUs. Max limits are a size cap per job or per user. A lab quota written as a Max limit lets the lab run as many 16-GPU jobs as it likes.](images/ac-grp.svg)

Slurm tracks resources as **TRES** (trackable resources): CPUs, memory, nodes, GPUs as `gres/gpu`, and more. Limits come in two families, and mixing them up is the most common policy bug:

**`Grp*`**: a ceiling on the **whole association and everything under it**, added up across all its running jobs. Example: `GrpTRES=gres/gpu=16` on `vision`: the lab's jobs together can't hold more than 16 GPUs. Use it for: lab or team quotas.

**`Max*`**: a ceiling on **each single job** (or each user, depending on the limit). Example: `MaxTRESPerJob=gres/gpu=8`: no single job above 8 GPUs. Use it for: stopping one job from swallowing the cluster.

Grp limits are budgets for a group. Max limits are size caps for individuals. A lab quota written as a Max limit lets the lab run as many 16-GPU jobs as it likes.

---

## Try it before you scroll

☕ The `vision` account has `GrpTRES=gres/gpu=16`. Laila submits two 8-GPU jobs; both run. Bob submits a 4-GPU job. `AccountingStorageEnforce=limits` is set. What happens to Bob's job?

It **pends**. The account's running jobs already hold 16 GPUs, its group ceiling. Bob's job waits until one of Laila's finishes, even if half the cluster is idle. That's the point of a group limit, and also its cost: quotas can leave GPUs idle. That trade-off is why many sites pair hard limits with <span class="echo" tabindex="0" data-echo="priority adjusted by recent usage: heavy users are not blocked, they wait behind lighter ones">fairshare</span>, below.

Limits are one dial. [QOS](/references/glossary?id=qos "Quality of Service: Slurm's spelling of QoS: a named set of limits and priorities attached to jobs.") and <span class="echo" tabindex="0" data-echo="priority adjusted by recent usage: heavy users are not blocked, they wait behind lighter ones">fairshare</span> are the other two.

---

## QOS and fairshare: the other two dials

![Terminal list of three dials. Limits answer how much you may hold, and they block. QOS answers which policy the job runs under, and can block through its own limits. Fairshare answers who goes next, and only reorders. Use fairshare for fairness and Grp limits only for promises you have made.](images/ac-qos.svg)

Limits say **how much**. Two more mechanisms say **who goes first**.

**QOS (Quality of Service)** is a named policy a job runs under: priority boost, preemption rules, its own limits. A site might have `normal`, `high` for deadline work, and `scavenger` for preemptible jobs that soak up idle GPUs. With `qos` in `AccountingStorageEnforce`, every job must use a valid QOS, given explicitly or by default.

**Fairshare** adjusts priority by recent usage. An association that has consumed more than its share recently drops in priority; one that's been quiet rises. It's how a cluster stays fair *without* hard caps: heavy users aren't blocked, they just wait behind lighter ones. It needs usage history, which is exactly what the accounting database keeps.

| Dial | The question it answers | Blocks jobs? |
| --- | --- | --- |
| Grp/Max limits | "How much may you hold?" | Yes, hard. |
| QOS | "Under which policy does this job run?" | Can, through its own limits. |
| Fairshare | "Who goes next?" | No, it reorders. |

<details class="callout note hint">
<summary>Quick hint: What is preemption?</summary>

Letting an urgent job evict a running, lower-priority one. The victim is cancelled, suspended or put back in the queue.

</details>

A preemption rule is just a field on a QOS. The preemptor lists the QOS it may evict, and the victim says how it is evicted:

```bash
# -i = apply now, no "are you sure?" prompt
# jobs in QOS "high" may preempt jobs in QOS "scavenger"
sacctmgr -i modify qos high set Preempt=scavenger
# a preempted scavenger job goes back in the queue instead of dying
sacctmgr -i modify qos scavenger set PreemptMode=requeue
```

It only takes effect once `PreemptType=preempt/qos` is set in `slurm.conf`. [The Guest List](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) walks through the whole setup with a drill, and [Autopsy of a Job](/fields/schedulers/slurm-sacct-job-forensics.md) shows how to read the result in `sacct`.

The opinionated default for a shared GPU cluster: **<span class="echo" tabindex="0" data-echo="priority adjusted by recent usage: heavy users are not blocked, they wait behind lighter ones">fairshare</span> for everyday fairness, Grp limits only for promises you've actually made** (like "the vision lab gets 16 GPUs"), and a preemptible QOS so idle GPUs don't stay idle.

How to turn it on safely.

---

## Turning it on safely

![Terminal list of AccountingStorageEnforce options: associations requires that the user and account exist, limits enforces the limits, qos requires a valid QOS, and safe only starts jobs that can finish within their limits. Load the users first, then switch it on.](images/ac-enforce.svg)

`AccountingStorageEnforce` takes a comma-separated list. From the `slurm.conf` man page and resource-limits docs:

| Option | Effect |
|--------|--------|
| `associations` | Jobs only run if the user and account exist in the database |
| `limits` | Enforces association limits; implies `associations` |
| `qos` | Jobs must use a valid QOS; implies `associations` |
| `safe` | Only starts jobs that can finish within their limits; implies `limits` and `associations` |
| `wckeys` | Requires a valid workload characterization key |

> [!WARNING]
> Turning on `associations` blocks every user who isn't in the accounting database. On an existing cluster, load every user and account with `sacctmgr` **first**, then enable enforcement. The `slurm.conf` man page also notes that changing `AccountingStorageEnforce` needs a `slurmctld` restart, not just `scontrol reconfigure`; check the man page for your version.

A safe rollout:

1. **Populate.** Create accounts and users with `sacctmgr`. Check with `sacctmgr show assoc format=account,user,grptres`.
2. **Enable `associations`** in a maintenance window. Watch for jobs rejected for invalid accounts; fix the gaps.
3. **Add `limits`** (and `qos` if you use it). Verify a test account actually pends at its limit.
4. **Keep the rollback ready:** remove the option and restart `slurmctld`.

And what happens when `slurmdbd` goes down.

---

## When slurmdbd goes down

![Terminal strip. When slurmdbd is down, slurmctld caches and keeps scheduling. What is lost is changes, such as sacctmgr edits and new users, and the newest jobs in reports. Important but not critical-path, so monitor it.](images/ac-down.svg)

The filing cabinet being locked shouldn't stop the bouncer. SchedMD's slides on the database daemon say `slurmctld` **caches data if `slurmdbd` isn't responding**, so the cluster keeps scheduling with the limits it already knows, and job records wait until the database comes back.

What you lose while it's down: **changes**. `sacctmgr` edits can't land, new users can't be added, and reports from `sacct` or `sreport` won't show the newest jobs. Treat `slurmdbd` as important but not critical-path, and monitor it so "a few minutes down" doesn't quietly become "a week of cached records."

**Takeaway:** `slurmdbd` remembers, `slurmctld` decides, and `sacctmgr` is just the pen, so a limit only exists once `AccountingStorageEnforce` tells the controller to read it.

For what happens when tenants ask for *different* hardware in one job, see [mixing GPU types in Slurm](/fields/schedulers/slurm-mixed-gpus/README.md).

<details class="callout tip hint ari">
<summary>Ari's rule: slurmdbd remembers, slurmctld decides</summary>

A limit you stored is only a note until `AccountingStorageEnforce` tells the controller to read it. After setting any limit, submit a test job and watch it pend.

</details>

---

## Version notes

The page's commands were not run on a live cluster when it was written. They were run on a throwaway cluster (Slurm 26.05.5, accounting on, 2 [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") nodes and 3 GPU nodes of 8 GPUs):

- **The opening story reproduces.** With the default `AccountingStorageEnforce = none`, `GrpTRES=gres/gpu=16` on `vision` (under `research`) was stored and shown by `sacctmgr show assoc`, and laila ran three 8-GPU jobs at once, 24 GPUs, with no pending reason.
- **`limits` makes it real.** With `AccountingStorageEnforce=associations,limits`, laila's two 8-GPU jobs ran and bob's 4-GPU job waited with `AssocGrpGRES` while a whole node sat idle, which is the "Try it before you scroll" answer.
- **Grp against Max.** `MaxTRESPerJob=gres/gpu=4` on the account left an 8-GPU job waiting with `AssocMaxGRESPerJob`, while five 4-GPU jobs from the same user ran together (20 GPUs): a per-job limit does not cap the lab.
- **`associations` blocks unknown users.** After `sacctmgr remove user bob`, his jobs were refused at submit with `Invalid account or account/partition combination specified`.
- **`safe`.** With `AccountingStorageEnforce=safe,associations,limits` and `GrpTRESMins=cpu=10`, a 1-CPU 5-minute job ran and a 1-CPU 60-minute job waited with `AssocGrpCPUMinutesLimit`. (`scontrol show config` prints the list as `associations,limits,safe`.)
- **When `slurmdbd` goes down.** With the container stopped, a limit that was already known was still enforced (bob's job waited with `AssocGrpGRES`), jobs could be submitted and a CPU job ran to completion, and `sacctmgr` and `sacct` failed with `failed to open persistent connection to host:slurmdbd:6819`. After `slurmdbd` came back, `sacct` listed the jobs from the outage, including the completed one.

Not run: that a change to `AccountingStorageEnforce` needs a restart rather than `scontrol reconfigure` (the throwaway cluster's launcher restarts the controller itself), and the preemption lines (those are covered on the [QOS setup page](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md#version-notes)).

---

## References
- [Slurm: Accounting and Resource Limits](https://slurm.schedmd.com/accounting.html)
- [Slurm: Resource Limits (associations, enforcement options)](https://slurm.schedmd.com/resource_limits.html)
- [Slurm `slurm.conf` man page, `AccountingStorageEnforce`](https://www.mankier.com/5/slurm.conf)
- [SchedMD, "Slurm Database Daemon" (Slurm User Group 2012 slides)](https://Slurm.schedmd.com/slurm_ug_2012/SUG_Oct2012_DBD.pdf)

<!-- related-block -->
<div class="see-also">

**See also**

- [Autopsy of a Job: Reading sacct Like a Coroner](/fields/schedulers/slurm-sacct-job-forensics.md) — How to find out what happened to a job that has gone, with sacct states, exit codes (exit:signal), requeued runs, useful fields, and the neighbors scontrol, sstat and sreport.
- [Backfill Tuning: The Planner That Can Only See One Day Ahead](/fields/schedulers/slurm-backfill-tuning.md) — Slurm backfill relies on accurate time limits. A 1-day bf_window hides 7-day jobs, causing squeue drift. Use sdiag to tune bf_window, bf_resolution, bf_max_job_test, and bf_max_time.
- [Dying Politely: Preemption, Requeue and the Signals Your Training Job Ignores](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) — How Slurm preemption modes differ, what GraceTime and --signal send and to whom, why a bash trap never fires while the trainer runs, and a requeue-safe checkpoint wrapper that cannot loop.
- [Isolating GPU Workloads: Taints, Labels and the Device Plugin](/fields/devops/kubernetes/isolating-gpu-workloads.md) — How the NVIDIA device plugin exposes GPUs to pods, why taints alone don't dedicate GPU nodes, and why distributed training needs all-or-nothing scheduling.
- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
- [Mixing GPU Types in Slurm - Overview](/fields/schedulers/slurm-mixed-gpus/README.md) — Slurm can allocate H100s and A100s in one job - four different ways. A three-part series on what each actually gives you, why mixed training disappoints, and where it shines.
- [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) — What Slurm's common pending reasons mean, which ones fix themselves and which never will, what users can fix without an admin, and a small triage script tested against each reason.
- [Slurm cgroups in Practice: What Gets Constrained, and Where the Numbers Lie](/fields/schedulers/slurm-inside-a-job/slurm-cgroups-in-practice.md) — Which cgroup.conf switches actually fence a Slurm job, why every one of them defaults to off, how v1 and v2 differ, and why sacct's memory numbers are samples and not measurements.
- [The Receptionist Who Rewrites Your Badge: job_submit.lua](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) — What the Lua job_submit plugin is, where its script lives, what it can read and return, four tested recipes (QOS routing, time limits, requeue, exclusive), and how it fails.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [Upgrading Slurm: The Order, the Window, and the Parts That Bite](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md) — Order Slurm daemons must be upgraded in, how far apart two versions can be, what to back up, why slurmdbd needs a hand-started first run, and why a cluster is not upgraded until last old job finishes.
- [Who Goes First: Slurm's Priority Number, Taken Apart](/fields/schedulers/slurm-pending-jobs/who-goes-first.md) — How Slurm's multifactor priority is computed from age, fairshare and QOS weights, why every weight defaults to zero, how Fair Tree turns usage into a rank, and reading sprio and sshare.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Core AI Infrastructure Concepts: A Map](/business/hpc-industry/ai-infrastructure-core-concepts.md) — Six concepts every AI-infrastructure engineer gets asked about, each fact-checked with a 30-second answer and a pointer to where to go deeper.
- [Isolating GPU Workloads: Taints, Labels and the Device Plugin](/fields/devops/kubernetes/isolating-gpu-workloads.md) — How the NVIDIA device plugin exposes GPUs to pods, why taints alone don't dedicate GPU nodes, and why distributed training needs all-or-nothing scheduling.
- [Limits That Wait Forever: QOS and Account Limits in Practice](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md) — How Slurm QOS and account GPU limits behave on a real queue - the job that never runs, the second QOS that slips past a cap, partition QOS, DenyOnLimit, and live usage via assoc_mgr.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [The Guest List: Setting Up QOS Preemption Without Starting a War](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) — A step-by-step setup of QOS-based requeue preemption (slurm.conf, sacctmgr, who may use what), a drill that proves it works, and the quiet ways it goes wrong.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [Upgrading Slurm: The Order, the Window, and the Parts That Bite](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md) — Order Slurm daemons must be upgraded in, how far apart two versions can be, what to back up, why slurmdbd needs a hand-started first run, and why a cluster is not upgraded until last old job finishes.

</div>
