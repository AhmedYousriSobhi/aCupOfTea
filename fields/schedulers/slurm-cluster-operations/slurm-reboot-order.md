<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-cluster-operations/">Slurm Cluster Operations</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-cluster-operations/slurm-reboot-order">📍 Find in the palace</a></nav>

# Rebooting a Slurm Cluster Without Losing Your Job (Or Anyone Else's)

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 10 min read · Updated 19 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> Sourced and expanded from a [classic r/HPC thread](https://www.reddit.com/r/HPC/comments/ipij91/slurm_reboot_order/) that every cluster admin eventually rediscovers the hard way. The full-outage sequence is for when the control plane needs rebooting too; if only compute nodes do, [Slurm can do it for you](#when-only-the-compute-nodes-need-a-reboot) without an outage.

---

## The question every new admin eventually asks

> *"What's the actual order for restarting the nodes? At what point do I drain the compute nodes? Should `slurmdbd`, `slurmd`, and `slurmctld` stay auto-enabled across a reboot? Do I just `shutdown -r now` a node, or stop the daemons first with `scontrol shutdown`? And where does a maintenance reservation fit into all of this?"*

![Terminal panel. A new admin asks what order to restart things in, whether to drain first or stop daemons first, and where the reservation goes. Everyone asks exactly once.](images/rb1-ask.svg ':class=story-sketch')

This is a rite of passage — everyone runs into it the first time they need to patch a Slurm cluster without a) losing queued jobs, b) corrupting the accounting database, or c) getting paged at 2 AM because a node came back up in a weird state and started eating jobs it shouldn't have. Below is the order that actually works, assuming **you are not upgrading Slurm itself** — just patching/rebooting the underlying OS.

So what has to be ready before the first command?

---

## Before you touch anything: five things to have ready

![Terminal checklist of five things: estimate the work and the time, a tiny test job, a hidden root-only partition, a node health check, and root and console access everywhere.](images/rb-ready.svg)

Skipping this section is how a 2-hour maintenance window turns into a 14-hour incident.

<details class="callout note hint">
<summary>Quick hint: What does draining a node mean?</summary>

The node accepts no new jobs, and the jobs already running finish normally. Once it is empty it is safe to reboot.

</details>

- [ ] **Estimate the work and the time it'll take.** Vague estimates turn into angry Slack threads from users mid-maintenance.
- [ ] **Prepare a small test job.** A tiny `xhpl` instance is perfect — cheap to run, and immediately tells you if compute nodes are actually healthy post-reboot.
- [ ] **Create a hidden Slurm partition reserved for you (root only).** You want somewhere to test job submission *before* opening the floodgates back to real users.
- [ ] **Have a node-health-check mechanism ready** — [NHC (Node Health Check)](https://github.com/mej/nhc) or equivalent, so bad nodes get flagged automatically instead of silently eating jobs.
- [ ] **Confirm you have root credentials and OOB/BMC/IPMI console access to every server.** Losing thousands of core-hours because a node hung at GRUB and you couldn't remember how to reach its console is a genuinely common, genuinely avoidable failure mode.

> [!TIP]
> If you have a test/lab system, dry-run the entire upgrade path there before day D. There is no substitute for having already seen the failure once.

Ready? Here is the full sequence.

---

## The full reboot sequence

![Terminal list of six phases: schedule with a MAINT reservation, lock access, control plane, front-end nodes, compute nodes, and reopen with a test job.](images/rb-seq.svg)

### Phase 0 — Scheduling

1. **Estimate when currently running jobs will finish**, and schedule your maintenance start time safely after that. Pick your weekday carefully:
   > [!WARNING]
   > **Avoid Thursdays and Fridays.** Users can't submit new jobs during the blackout, the system sits under-utilized over the weekend, and if something breaks Friday night, nobody's around to help you fix it.
2. **Create a reservation with the `MAINT` flag**, starting at your chosen time — with a safe overlap buffer built in, because maintenance windows always run long.
3. **Wait for day D, time T.** If you have a test/lab system, use the waiting period to dry-run the upgrade path there.

### Phase 1 — Locking down access

4. **Place `/etc/nologin` on the front-end/login nodes** to block non-root users from doing anything unexpected while you work. *(Make sure your own root login still works before you do this.)*
5. **Confirm `State=DOWN` is set on partitions in `slurm.conf`** — this is your safety net against a badly-restarted `slurmd`/node grabbing and executing jobs before you're ready.

### Phase 2 — Control plane first

6. **Stop and disable `slurmctld`, then `slurmdbd`** — controller before database daemon, in that order.
7. **Take a consistent backup of the Slurm SQL database.** This is your one clean window to do it — everything is quiesced, nothing is writing to it mid-backup. Future-you will be extremely grateful you didn't skip this step.
8. **Stop and disable MariaDB/MySQL.**
9. **Reboot the Slurm and DB servers** and perform whatever underlying OS maintenance you actually came here to do.
10. **Bring services back up in order: DB → `slurmdbd` → `slurmctld`.** Check the logs carefully — confirm services started cleanly *and* that partitions are genuinely showing `DOWN` (not silently back up and accepting work).

### Phase 3 — Front-end nodes

11. **Reboot the front-end/login servers now** that the control plane is confirmed healthy. Re-apply `/etc/nologin` here too — it gets wiped during the boot process, so it won't persist automatically.
12. **Verify InfiniBand, filesystem mounts, and Slurm client connectivity** on the front-ends. Kernel version changes are a classic way to break third-party kernel modules (IB drivers especially) — don't assume "it booted" means "it works." Once confirmed healthy, remove `/etc/nologin` and let users back onto the front-ends. Partitions are still `DOWN`, so they can queue jobs — nothing will actually execute yet.

### Phase 4 — Compute nodes

13. **Reboot the compute nodes.** If they're already empty (which they should be, per your Phase 0 scheduling), there's no real need to fuss with drain state first.
14. **Clear the "unexpectedly rebooted" flag** by setting node state to `idle`, and let your node health check mechanism ([NHC](/references/glossary?id=nhc "Node Health Check: A script that runs on a cluster node, tests it, and tells the scheduler to take the node out of service when a check fails.") or equivalent) do its job of flagging anything unhealthy.

### Phase 5 — Controlled reopening

15. **Flip your hidden root-only partition to `UP`** and submit your test job (that small `xhpl` instance from your prep checklist) there first.
16. **If the test job runs clean — open the real partitions.** `State=UP`, and you're done.

Sixteen steps are a lot. Here they are as one picture.

---

## The order, visualized

![Terminal strip. Phase 2: stop slurmctld then slurmdbd, back up the SQL database, then stop the database and reboot, and start the database, slurmdbd and slurmctld. The backup comes before MariaDB stops.](images/rb-viz.svg)

```
 Phase 0: Schedule           Phase 1: Lock down          Phase 2: Control plane
 ┌───────────────────┐      ┌─────────────────────┐     ┌──────────────────────┐
 │ Estimate end time  │      │ /etc/nologin on      │     │ Stop slurmctld        │
 │ of running jobs    │─────►│ front-ends            │────►│ Stop slurmdbd         │
 │ Create MAINT        │      │ Set State=DOWN on     │     │ Backup SQL DB ★       │
 │ reservation         │      │ partitions            │     │ Stop MariaDB/MySQL    │
 └───────────────────┘      └─────────────────────┘     │ Reboot Slurm/DB hosts │
                                                          │ Start: DB→slurmdbd→   │
                                                          │        slurmctld      │
                                                          └──────────────────────┘
                                                                     │
          ┌──────────────────────────────────────────────────────────┘
          ▼
 Phase 3: Front-ends              Phase 4: Compute nodes         Phase 5: Reopen
 ┌────────────────────────┐      ┌───────────────────────┐     ┌───────────────────┐
 │ Reboot front-ends        │      │ Reboot compute nodes   │     │ Hidden partition→UP │
 │ Re-apply /etc/nologin     │─────►│ Set state=idle          │────►│ Run test job         │
 │ Verify IB / FS / Slurm    │      │ Let NHC flag bad nodes  │     │ If clean: partitions │
 │ Remove /etc/nologin        │      │                         │     │ → UP. Done.           │
 └────────────────────────┘      └───────────────────────┘     └───────────────────┘
```

★ = the one irreversible step in the whole sequence — get your DB backup *before* touching MariaDB/MySQL, not after.

Why this order and not another?

---

## Why this order and not another

![Terminal strip. Database, then slurmdbd, then slurmctld, then front-end nodes, then compute nodes. Each needs the one before it. The thing others talk to goes first.](images/rb-why.svg)

The sequence isn't arbitrary — it follows a simple dependency chain:

```
Database  →  slurmdbd  →  slurmctld  →  front-ends  →  compute nodes
(source of  (needs DB   (needs        (need a        (need a
 truth)      to start)   slurmdbd)     controller      controller
                                        to talk to)     accepting
                                                         work — but
                                                         kept DOWN
                                                         until you
                                                         say so)
```

Bring anything up out of order — say, compute nodes before the controller is confirmed healthy — and you risk exactly the failure mode this whole checklist exists to prevent: a node rejoining the pool in a bad state and silently swallowing jobs before you've verified anything.

And if only the compute nodes need a reboot, there is a shorter way.

---

## When only the compute nodes need a reboot

![Terminal strip. For a compute-only reboot, scontrol reboot ASAP nextstate=RESUME with a reason and the node list drains, reboots and returns each node.](images/rb-compute.svg)

Most reboots aren't whole-cluster events. A kernel or driver update on the compute nodes doesn't need the controller, the database or the login nodes to go anywhere. For that, Slurm has a rolling reboot built in:

```bash
# ASAP         = stop new jobs on these nodes, reboot each as it empties
# nextstate=   = state to return to after the reboot (RESUME = back in service)
# reason=      = note that shows up in sinfo -R, so others know why
# cn[001-400]  = the 400 nodes, written as a Slurm node range
scontrol reboot ASAP nextstate=RESUME reason="kernel CHG-2001" cn[001-400]
```

| Part | What it does |
| --- | --- |
| `reboot` | Runs `RebootProgram` from `slurm.conf` on each node when it's idle. Nothing happens without `RebootProgram` set. |
| `ASAP` | Drains each node right away, so no new jobs land there; running jobs finish normally first. |
| `nextstate=RESUME` | Clears the drain and the reason once the node has rebooted and slurmd registered again. `nextstate=DOWN` leaves it down for you to check. With `ASAP` and no `nextstate`, newer man pages (26.11) say it defaults to `UNDRAIN`; the 23.11 page doesn't say, so set it explicitly. |
| `reason=` | What `sinfo -R` shows while it's out. Put the ticket there. |

We ran it on two lab nodes (Slurm 23.11.4, `RebootProgram=/usr/sbin/reboot`): cn001 was idle, cn002 had a 40-second job.

```text
NODELIST STATE    REASON
cn001    reboot^  kernel CHG-2001 : reboot issued
cn002    draining@ kernel CHG-2001
```

cn001 went straight to reboot (`^` = reboot issued). cn002 drained (`@` = reboot pending) and waited; its job finished `COMPLETED 0:0`, and only then did the node reboot. No job was killed, and nobody ran a loop.

The last step didn't complete in our lab, and the reason is worth knowing. Both containers did reboot, but stayed in `reboot^` until we resumed them by hand. The controller only accepts a reboot once the node reports a **boot time later than the reboot request** (`waiting_for_node_boot()` in `node_mgr.c`), and containers report their host's boot time, so it never moves.

On real hardware the boot time changes and the node returns on its own. The same check is what catches a node that *didn't* reboot: after `ResumeTimeout` it's marked `DOWN` instead of quietly resuming.

Which one to use depends on what you are rebooting.

| You need | Use |
| --- | --- |
| Compute nodes only (kernel, driver, firmware) | `scontrol reboot ASAP nextstate=RESUME`, maybe a few racks at a time. |
| You need a canary and a health check before resume | a rolling playbook, like [Rolling maintenance](/fields/devops/ansible/rolling-maintenance.md) in the Ansible series. |
| Controller, database or login nodes too | the full sequence on this page. |

`nextstate=RESUME` puts the node back as soon as slurmd registers, but not blindly: the man page says slurmd runs `HealthCheckProgram` once after the reboot, *before* it registers. If that's [NHC](/fields/system-administration/node-health-check/README.md), a node that comes back without its mounts or GPUs is drained instead of resumed.

---

## Version notes

**Rerun on 26.05.5.** On a throwaway cluster with two idle compute nodes and `RebootProgram` set, the page's command `scontrol reboot ASAP nextstate=RESUME reason='kernel CHG-2001' cn[001-002]` was run with cn001 idle and cn002 running a 40-second job. The states followed the page: cn001 went to `reboot^` ("reboot issued") within about 12 seconds, cn002 showed `draining@` until its job finished (`COMPLETED 0:0`) and then went to `reboot^`, and no job was killed.

The last step differs from the lab run above: both nodes came back to `idle` with the reason cleared on their own, cn001 about 6 seconds after `reboot^` and cn002 about 12 seconds after. This cluster's "reboot" is a power cycle that restarts `slurmd` (the containers themselves kept running), so it says nothing about a real kernel boot, but it shows the controller completing the sequence when the node registers again.

Two details about `nextstate`: `scontrol reboot ASAP` with no `nextstate` also ended with the node `idle` and the reason cleared on 26.05.5, and `nextstate=bogus` is refused with `Invalid state: bogus. Valid states: DOWN, RESUME`, so `UNDRAIN` is not accepted here. Not run: the `ResumeTimeout` path for a node that does not reboot, and the health check before registration.

---

## The honest caveat

This exact sequence scales down cleanly to a handful of nodes and a weekend maintenance window. On genuinely large systems, expect the process to stretch, and expect pressure from whoever's paying the bills — **every hour of downtime on a large cluster can cost thousands of euros**, and that pressure is real regardless of how careful you're being.

Two things help more than anything else at that scale: a longer prep list than you think you need, and enough colleagues in the loop that the to-do list isn't resting on one person's memory at 3 AM.

**Takeaway:** for a whole-cluster outage, go database → slurmdbd → slurmctld → front-ends → compute with partitions held `DOWN`; for compute-only reboots, let `scontrol reboot ASAP nextstate=RESUME` drain and return each node for you.

<details class="callout tip hint ari">
<summary>Ari's rule: test before you open</summary>

Keep the hidden partition closed until a tiny test job has run on a rebooted node. Users find a bad node much faster than you do.

</details>

---

## References

- [scontrol(1): reboot](https://slurm.schedmd.com/scontrol.html#OPT_reboot): `ASAP`, `nextstate`, `reason`.
- [slurm.conf(5): RebootProgram](https://slurm.schedmd.com/slurm.conf.html#OPT_RebootProgram), [ResumeTimeout](https://slurm.schedmd.com/slurm.conf.html#OPT_ResumeTimeout), [ReturnToService](https://slurm.schedmd.com/slurm.conf.html#OPT_ReturnToService).
- [sinfo(1): node state codes](https://slurm.schedmd.com/sinfo.html#SECTION_NODE-STATE-CODES): `@` reboot pending, `^` reboot issued.
- [Slurm reservations](https://slurm.schedmd.com/reservations.html): the `MAINT` flag.
- [Slurm source, `node_mgr.c`](https://github.com/SchedMD/slurm/blob/slurm-23-11-4-1/src/slurmctld/node_mgr.c): `waiting_for_node_boot()`, the boot-time check.
- [r/HPC: Slurm reboot order](https://www.reddit.com/r/HPC/comments/ipij91/slurm_reboot_order/): the thread this page grew from.

<!-- related-block -->
<div class="see-also">

**See also**

- [Back From the Repair Shop: Is This Node Fit to Return to Service?](/fields/schedulers/slurm-smoke-tests/slurm-smoke-node-readiness.md) — Why idle does not mean a node is healthy, what Slurm does when hardware and slurm.conf disagree (and how config_overrides hides it), and a reservation fence for a probe job.
- [Calling Dibs on Nodes: Reservations, Maintenance Windows and the Job That Fit](/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance.md) — How to block nodes ahead of time with scontrol reservations, what happens to jobs that fit before the window and jobs that do not, and what users see while it is open.
- [Draining a GPU Node With a Three-Day Run on It](/fields/devops/kubernetes/draining-a-gpu-node.md) — Why kubectl drain means the opposite of Slurm's drain, how the SIGTERM-to-SIGKILL clock works, five ways a long training run dies anyway, and a runbook that keeps the checkpoint.
- [Measure Twice, Reconfigure Once: Smoke-Testing a slurm.conf Change](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) — What a bad slurm.conf does (typo, partition naming a missing node) and the dry runs that catch it first: a snapshot diff, sbatch --test-only and a canary partition.
- [Run Slurm Cluster Operations Without Losing Jobs](/fields/schedulers/slurm-cluster-operations/quick-guide.md) — Copy-paste steps for a drained node, a maintenance reservation, a reboot, an upgrade and SSH access, each with the expected output.
- [SlurmdSpoolDir Is Full: The Drain That Is Not About the Spool Directory](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) — Why slurmd drains node with reason "SlurmdSpoolDir is full", why culprit is filesystem underneath, what slurmd keeps in spool directory, a triage runbook, how to stop jobs from filling the disk.
- [The Morning After the Upgrade: Smoke Tests for the Change You Cannot Undo](/fields/schedulers/slurm-smoke-tests/slurm-smoke-after-upgrade.md) — What to check around a Slurm upgrade: a backup proven by restoring it, versions on every node, a before/after snapshot, the control-plane smoke test, and why downgrading is not supported.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [The SSH Backdoor Every Slurm Cluster Has (Until You Close It)](/fields/schedulers/slurm-cluster-operations/slurm-pam-adopt-ssh-access.md) — Why users can SSH into a node and escape their job's limits, and how pam_slurm_adopt closes the backdoor by admitting only users with a job there and adopting the session into its cgroup.
- [Upgrading Slurm: The Order, the Window, and the Parts That Bite](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md) — Order Slurm daemons must be upgraded in, how far apart two versions can be, what to back up, why slurmdbd needs a hand-started first run, and why a cluster is not upgraded until last old job finishes.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Calling Dibs on Nodes: Reservations, Maintenance Windows and the Job That Fit](/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance.md) — How to block nodes ahead of time with scontrol reservations, what happens to jobs that fit before the window and jobs that do not, and what users see while it is open.
- [Draining a GPU Node With a Three-Day Run on It](/fields/devops/kubernetes/draining-a-gpu-node.md) — Why kubectl drain means the opposite of Slurm's drain, how the SIGTERM-to-SIGKILL clock works, five ways a long training run dies anyway, and a runbook that keeps the checkpoint.
- [Kill Task Failed: A Murder Mystery With No Body (and One Drained Node)](/fields/schedulers/slurm-cluster-operations/slurm-kill-task-failed.md) — Slurm job death (SIGTERM, KillWait, SIGKILL) fails on uninterruptible sleep, draining nodes. Raising timeouts rarely helps. Debug these with UnkillableStepProgram.
- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [Run Slurm Cluster Operations Without Losing Jobs](/fields/schedulers/slurm-cluster-operations/quick-guide.md) — Copy-paste steps for a drained node, a maintenance reservation, a reboot, an upgrade and SSH access, each with the expected output.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [Upgrading Slurm: The Order, the Window, and the Parts That Bite](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md) — Order Slurm daemons must be upgraded in, how far apart two versions can be, what to back up, why slurmdbd needs a hand-started first run, and why a cluster is not upgraded until last old job finishes.

</div>
