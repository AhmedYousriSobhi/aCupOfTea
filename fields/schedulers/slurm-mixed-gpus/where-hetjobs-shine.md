
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-mixed-gpus/">Mixing GPU Types in Slurm</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-mixed-gpus/where-hetjobs-shine">📍 Find in the palace</a></nav>

# Where Heterogeneous Jobs Shine

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 10 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/nvidia">nvidia</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Why Mixed-GPU Training Disappoints](/fields/schedulers/slurm-mixed-gpus/why-mixed-training-disappoints.md)

</div>


> **Part 3 of the [Mixing GPU Types in Slurm series](/fields/schedulers/slurm-mixed-gpus/README.md), the last one.** [Part 2](/fields/schedulers/slurm-mixed-gpus/why-mixed-training-disappoints.md) showed why one synchronous training run across H100s and A100s is usually a bad deal. This page is the other half: the jobs where different hardware for different parts is exactly the right design. By the end you'll have the rule that separates the two, a setup guide for admins, and an answer that turns "Slurm can't do that" into a strong interview moment.

---

## The restaurant, not the rowing boat

![Terminal panel. A rowing boat is the same job in lockstep. A restaurant is different jobs connected by queues. The dishwasher does not need to cook like the head chef.](images/wh1-boat.svg ':class=story-sketch')

A rowing boat needs identical rowers because everyone does the same job at the same moment. A restaurant is different. It has a head chef, line cooks, a dishwasher and waiters. Nobody expects the dishwasher to be as fast at cooking as the head chef. They do *different jobs*, connected by queues: orders go in, plates come out. If the dishwasher is slower, a stack of plates builds up, but the kitchen keeps cooking.

![Terminal panel. The Slurm documentation example: one node with lots of memory runs the server program and 32 nodes run the client program. Different programs on different hardware, each sized for its role.](images/wh1-server.svg ':class=story-sketch')

That's what heterogeneous jobs were designed for. Look at the example in Slurm's own documentation: one node with lots of memory running a program called `server`, and 32 other nodes running a program called `client`. Different programs, different hardware, each sized for its role.

Nobody in that example is rowing in sync.

So when does mixing make sense? There is one rule.

---

## The rule: mix across roles, not within a role

![Terminal checklist. Do the parts run different programs or roles? Are they linked by queues and not a barrier? Does each suit one kind of hardware? Three yeses make a heterogeneous job. Mix across roles, not within a role.](images/wh-rule.svg)

Part 2's problem was that every [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") did the **same job**, in **lockstep**. Take either of those away and mixing makes sense.

> **Mix hardware across roles, not within a role.**

| Ask | If yes | If no |
| --- | --- | --- |
| Do the GPU types run *different programs* or roles? | mixing can fit. | same role on different speeds: the rowing boat. |
| Are the parts connected by queues or occasional messages, rather than a per-step barrier? | each part runs at its own pace. | everyone waits for the slowest. |
| Does each part have needs that suit one kind of hardware? | put each part where it fits best. | no reason to mix. |

Three yeses is a heterogeneous job. Here are the patterns that pass.

---

## Pattern 1: trainer and rollout workers

![Terminal diagram. Component 0 on H100s is the trainer, heavy on math. Component 1 on A100s runs rollout workers. Samples flow to the trainer and occasional weight updates flow back. Each runs at its own pace.](images/wh-p1.svg)

<details class="callout note hint">
<summary>Quick hint: What is a rollout?</summary>

Running the current model to produce sample answers (or episodes). The trainer then learns from those samples, so rollouts feed training.

</details>

Reinforcement learning on language models often has two roles:

A **trainer** that updates the model's weights: big matrix math, compute-heavy, benefits from the fastest GPUs.

**Rollout workers** that run the current model to generate samples: mostly inference, and as the [LLM inference series](/fields/generative-ai/llm-inference-performance/llm-inference-on-the-roofline.md) explains, text generation is limited by memory bandwidth far more than by compute.

The roles are connected by a queue of samples going one way and occasional weight updates going the other. They don't meet at every step.

That's a natural heterogeneous job: component 0 on H100s for the trainer, component 1 on A100s for the workers. Each runs at its own pace. The A100s do useful work instead of slowing anyone down.

```bash
#!/bin/bash
# group 0: 1 node, 8 H100s, from the h100 partition
#SBATCH --nodes=1 --gres=gpu:h100:8 --partition=h100
# separator: everything below describes the second group of the heterogeneous
# job
#SBATCH hetjob
# group 1: 2 nodes, 8 A100s each, from the a100 partition
#SBATCH --nodes=2 --gres=gpu:a100:8 --partition=a100

# start the trainer on group 0, in the background (&)
srun --het-group=0 ./trainer &
# start the workers on group 1, at the same time
srun --het-group=1 ./rollout_worker &
# block until both finish, so the job doesn't end early
wait
```

Two `srun` calls, two separate worlds, one allocation that starts and ends together. The trainer can find its workers through the per-component variables such as `SLURM_JOB_NODELIST_HET_GROUP_1`.

A second pattern: a server and its clients.

---

## Pattern 2: server and clients

![Terminal strip. A coordinator, parameter store or endpoint with a fleet of workers talking to it. Each part gets its own size, partition, account and QOS, and workers never start before the server.](images/wh-p2.svg)

The documentation's own pattern, generalized: one component is a coordinator, a parameter store, a database or an inference endpoint; the other is a fleet of workers that talk to it. The coordinator might want a big-memory node; the workers want GPUs. Or the coordinator wants one H100 node and the workers are happy on older GPUs.

Slurm gives each its own size, partition, account and [QOS](/references/glossary?id=qos "Quality of Service: Slurm's spelling of QoS: a named set of limits and priorities attached to jobs."), and guarantees they start together, so workers never come up before the thing they connect to.

A third: "either kind, never both".

---

## Pattern 3: "either kind, never both"

![Terminal script. Constraint h100 or a100 in square brackets gives four nodes of the same kind. The job should adapt, for example enabling FP8 only if it landed on H100s.](images/wh-p3.svg)

This is what Dana wanted all along. Sometimes the honest need isn't mixing at all. It's flexibility: "I can run on H100s or A100s; give me whichever is free first." That's **matching OR** from [part 1](/fields/schedulers/slurm-mixed-gpus/four-ways-to-mix-gpus.md#way-2-constraints-and-the-trap-in-the-bar):

```bash
# four nodes
#SBATCH --nodes=4
# four GPUs on each node, of any type
#SBATCH --gres=gpu:4
# brackets: all nodes must be the same type, either H100 or A100
#SBATCH --constraint="[h100|a100]"
```

All four nodes are the same kind, so the rowing boat stays matched. The job just starts sooner. For most researchers who think they want "mixed GPUs," this is the request they actually need.

Make sure the job adapts to whichever kind it gets: for example, enable FP8 only when it lands on H100s.

A fourth: uneven layouts inside one allocation.

---

## Pattern 4: uneven layouts in one allocation

![Terminal strip. A heterogeneous step splits a 10-GPU, 2-node allocation into one node with 4 tasks on 4 GPUs and another with 1 task on 6 GPUs. No co-scheduling, so no queue tax.](images/wh-p4.svg)

When the allocation is uniform but the work inside it isn't, a **heterogeneous step** (Slurm 20.11 and later) lets one `srun` give different nodes different layouts. The docs' example splits a 10-GPU, 2-node allocation into one node with 4 tasks on 4 GPUs and another with 1 task on 6 GPUs. No co-scheduling of separate jobs, so none of the queue tax from part 2.

---

## Try it before you scroll

☕ Four requests from users. Heterogeneous job, matching OR, or "please don't"?

1. "I want to fine-tune on 8 H100s plus the 4 idle A100s to go faster."
2. "My evaluation harness runs a judge model next to my training job, and I want them to start together."
3. "I don't care which GPUs, I just want to start today."
4. "My simulation runs on [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") nodes and streams data to a GPU model."

Answers: (1) please don't: same role in lockstep, the rowing boat; (2) heterogeneous job: different roles, loosely connected; (3) matching OR; (4) heterogeneous job: CPU and GPU components, connected by a stream.

Now the admin's side: setting up a multi-generation cluster.

---

## For admins: setting up a multi-generation cluster

![Terminal config. Nodes gpu-a001 to 016 have Gres gpu a100 8 and Features a100, ampere. Nodes gpu-h001 to 032 have Gres gpu h100 8 and Features h100, hopper. The same short names are used for the type and the feature.](images/wh-admin.svg)

The configuration below uses standard `slurm.conf` and `gres.conf` parameters described in Slurm's [GRES](/references/glossary?id=gres "Generic RESource: Slurm's way of describing things other than CPUs and memory, such as GPUs, that a job can ask for.") documentation and man pages. Adapt names to your site and try it on a test partition first.

### Label GPUs and nodes the same way

Give every node both a **GRES type** (for `--gres`/`--gpus`) and a **feature** (for `--constraint`), using the same short names so users only learn one vocabulary:

```text
# slurm.conf (excerpt)
GresTypes=gpu
NodeName=gpu-a[001-016] Gres=gpu:a100:8 Features=a100,ampere
NodeName=gpu-h[001-032] Gres=gpu:h100:8 Features=h100,hopper
```

With `AutoDetect=nvml` in `gres.conf`, Slurm reads the GPUs from the driver, and the type in `slurm.conf` only needs to be a substring of the detected name. Check what a node reports with `slurmd -C` before choosing names.

### Decide how partitions map to generations

| Approach | Upside | Downside |
| --- | --- | --- |
| One partition per generation | simple; plain OR can't mix across partitions by accident. | users must pick; idle capacity in one isn't visible from the other. |
| One shared GPU partition, features to choose | flexible; matching OR lets jobs take whichever is free. | a bare `|` can mix generations in multi-node jobs. |

If you choose the shared partition, guard it.

### Guard against the accidental mix

<details class="callout note hint">
<summary>Quick hint: What is a job submit plugin?</summary>

A small script that Slurm runs on every job at submission; it can inspect the request, change it or reject it. [A worked one is on the job_submit.lua page.](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md)

</details>

Slurm's docs note the job submit plugin runs **independently for each component** of a heterogeneous job, and it sees every regular job too. That's the place to enforce site policy, for example: flag or reject multi-node GPU jobs whose constraint uses a bare `|` without brackets, with a message pointing users to matching OR.

### Tune the controls heterogeneous jobs care about

| Setting | What it does, per the docs |
|---------|---------------------------|
| `SchedulerParameters=disable_hetjob_steps` | Disables steps that span more than one component cluster-wide (useful if your MPI stack can't handle them) |
| `SchedulerParameters=whole_hetjob` | Makes cancel, hold and release on any component apply to the whole job |
| Per-user running-job limits | Remember every component counts as a job; a low limit can block multi-component jobs |

### Teach users the three lines

Most mixing problems are vocabulary problems. Put this in your user docs:

| You want | Write |
|----------|-------|
| A specific kind | `--gres=gpu:h100:4` |
| Either kind, all the same | `--constraint="[h100\|a100]"` |
| Different hardware for different programs | A heterogeneous job (`#SBATCH hetjob`) |

---

## The decision table

![Terminal decision list. One synchronous training run: one GPU type. Flexible but not mixing: matching constraint in brackets. Different programs: a heterogeneous job. Uniform allocation with uneven work: a heterogeneous step. Arrays and gang scheduling are not for heterogeneous jobs.](images/wh-decide.svg)

| Your situation | Use | Why |
| --- | --- | --- |
| One training run, same role on every GPU | **One GPU type** | synchronous jobs run at the slowest GPU's pace. |
| Flexible about the type, but not mixing | **Matching OR** `[h100|a100]` | faster start, matched hardware. |
| Different programs that start together and talk loosely | **Heterogeneous job** | each part sized for its role. |
| Uniform allocation, uneven work inside | **Heterogeneous step** | no co-scheduling cost. |
| Need job arrays, gang scheduling or migration between federated clusters | **Not a heterogeneous job** | unsupported for heterogeneous jobs. |
| Fixed node split, same per-node request | **Constraint counts** `[h100*2&a100*2]` | lightweight, but you're mixing: be sure the workload tolerates it. |

<details class="callout tip hint ari">
<summary>Ari's rule: mix across roles, never within a role</summary>

Different programs on different hardware is a heterogeneous job. The same program in lockstep on different speeds is the rowing boat: give it one kind of GPU.

</details>

---

## The interview answer

> *"Can Slurm allocate different GPU types, say H100s and A100s, to one job?"*

> "Yes. Since 17.11 it supports heterogeneous jobs: several components, each with its own resources, partition and QOS, scheduled together. You can also get a fixed split with constraint counts, or mix by accident with a plain OR constraint, which is why I'd use matching OR, the bracketed form, when users just want either type.
>
> The real question is whether you should. For one synchronous training run, no: every step waits at the all-reduce for the slowest GPU, so eight H100s plus eight A100s train at A100 pace, and on datasheet numbers the eight H100s alone would be faster. You also lose H100-only features like FP8. Heterogeneous jobs also pay a queue cost: all components must start together, only the backfill scheduler places them, and they don't support job arrays.
>
> Where they shine is different roles on different hardware: a trainer on H100s with rollout or inference workers on A100s, or a server with a fleet of clients. The rule I use is: mix hardware across roles, not within a role."

**Takeaway:** heterogeneous jobs are for restaurants, not rowing boats, so give different roles different hardware, give one synchronous role one kind of GPU, and give flexible users matching OR.

That's the series. You started with "Slurm can't" and "it doesn't really work." You're leaving with "it works, here's exactly when to use it." Back to the [overview](/fields/schedulers/slurm-mixed-gpus/README.md).

---

## References
- [Slurm: Heterogeneous Job Support (examples, heterogeneous steps, system administrator information)](https://slurm.schedmd.com/heterogeneous_jobs.html)
- [Slurm: Generic Resource (GRES) Scheduling (GPU types, AutoDetect, `slurmd -C`)](https://slurm.schedmd.com/gres.html)
- [Slurm `sbatch` man page, `--constraint` operators (mirror of the official man page)](https://manpages.org/sbatch)
- [NVIDIA H100 Tensor Core GPU datasheet](https://www.nvidia.com/en-us/data-center/h100/)
- [NVIDIA A100 Tensor Core GPU datasheet](https://www.nvidia.com/en-us/data-center/a100/)

<!-- related-block -->
<div class="see-also">

**See also**

- [The Receptionist Who Rewrites Your Badge: job_submit.lua](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) — What the Lua job_submit plugin is, where its script lives, what it can read and return, four tested recipes (QOS routing, time limits, requeue, exclusive), and how it fails.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Receptionist Who Rewrites Your Badge: job_submit.lua](/fields/schedulers/slurm-preemption/slurm-job-submit-lua.md) — What the Lua job_submit plugin is, where its script lives, what it can read and return, four tested recipes (QOS routing, time limits, requeue, exclusive), and how it fails.
- [Why Mixed-GPU Training Disappoints](/fields/schedulers/slurm-mixed-gpus/why-mixed-training-disappoints.md) — Why 8 H100s plus 8 A100s train like 16 A100s, which H100 features the A100s switch off, and what co-scheduling a heterogeneous job costs you in the queue.

</div>
