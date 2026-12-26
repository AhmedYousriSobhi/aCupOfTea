
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-mixed-gpus/">Mixing GPU Types in Slurm</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-mixed-gpus/why-mixed-training-disappoints">📍 Find in the palace</a></nav>

# Why Mixed-GPU Training Disappoints

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 11 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/gpu">gpu</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/nvidia">nvidia</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Four Ways to Ask Slurm for Mixed GPUs](/fields/schedulers/slurm-mixed-gpus/four-ways-to-mix-gpus.md)  ·  **Read next:** [Where Heterogeneous Jobs Shine](/fields/schedulers/slurm-mixed-gpus/where-hetjobs-shine.md)

</div>


> **Part 2 of the [Mixing GPU Types in Slurm series](/fields/schedulers/slurm-mixed-gpus/README.md).** [Part 1](/fields/schedulers/slurm-mixed-gpus/four-ways-to-mix-gpus.md) showed that Slurm can allocate H100s and A100s to one job. This page is about what happens next. By the end you'll be able to explain, with datasheet numbers, why a mixed training run is slower than it looks, and list the scheduling costs heterogeneous jobs carry even when the workload is perfect.

---

## Doing it properly this time

![Terminal panel. Dana does it properly with a heterogeneous job: two nodes of 4 H100s and two nodes of 4 A100s, one training run over 16 GPUs.](images/wy1-proper.svg ':class=story-sketch')

After the accidental mix in part 1, Dana reads the docs. She learns about heterogeneous jobs and does it properly: component 0 is two nodes of 4 H100s, component 1 is two nodes of 4 A100s. One `srun` across both groups, one distributed training run over 16 GPUs.

It schedules. It launches. It trains.

![Terminal panel. The job runs at the speed of 16 A100s. The eight H100s are busy 32 percent of the time and waiting 68 percent. The priciest GPUs in the building.](images/wy1-idle.svg ':class=story-sketch')

And it runs at almost exactly the speed it would have on 16 A100s. Her eight H100s, the most expensive hardware in the building, spend most of every training step doing nothing.

Nothing is broken. Slurm delivered precisely the allocation she asked for. The problem is the shape of the workload, and it has a name.

Why not? The rowing boat rule.

---

## The rowing boat rule

![Terminal strip. Every GPU computes its share of the batch, then all of them swap gradients in an all-reduce, and nobody leaves until everybody arrives. The job runs at the speed of its slowest GPU.](images/wy-boat.svg)

Picture a rowing boat with eight rowers. Four are Olympic athletes. Four are enthusiastic amateurs. The boat moves as one: every stroke starts together, and the next stroke can't start until everyone has finished this one.

How fast does the boat go? The athletes finish each stroke early, then sit with oars raised, waiting. The boat moves at the **amateurs' pace**. The athletes add almost nothing.

<details class="callout note hint">
<summary>Quick hint: What is data-parallel training?</summary>

Every [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") holds a full copy of the model and trains on its own slice of the batch. After each step the GPUs combine what they learned, so they all start the next step from the same weights.

</details>

Standard **data-parallel training** is that boat. Every GPU processes its share of the batch, then all GPUs exchange gradients (an **all-reduce**, on NVIDIA GPUs usually performed by the [NCCL](/references/glossary?id=nccl "NVIDIA Collective Communications Library: The library GPUs use for collective operations such as all-reduce.") library) before anyone can take the next step. That exchange is a meeting point: nobody leaves until everybody arrives.

So the rule is:

> **A synchronous job runs at the speed of its slowest participant.**

Every faster GPU in the job finishes early and waits at the all-reduce. The waiting doesn't show up as an error. It shows up as a GPU that's "allocated" and "busy" on your dashboards while doing no useful work.

How much do the fast GPUs wait? The numbers.

---

## The numbers: how much the fast GPUs wait

![Terminal table of datasheet numbers. Math in BF16: A100 312 TFLOPS, H100 989, about 3.2 times. Memory bandwidth: A100 2.0 TB/s, H100 3.35, about 1.6 times. A math-bound H100 waits 68 percent of the time, a memory-bound one about 40 percent. These are ceilings, not measurements.](images/wy-numbers.svg)

Here's how far apart the two generations are, from NVIDIA's datasheets (80 GB SXM versions):

| | A100 | H100 | H100 ÷ A100 |
|---|---|---|---|
| Dense BF16 Tensor Core | 312 TFLOPS | 989 TFLOPS | ~3.2× |
| HBM bandwidth | 2,039 GB/s | 3.35 TB/s | ~1.6× |
| NVLink per GPU | 600 GB/s | 900 GB/s | 1.5× |
| Memory | 80 GB | 80 GB | 1× |

Take the simplest case: each GPU gets the same share of the batch, and the step is limited by math, as large training steps usually are. An H100 finishes its share in about 1/3.2 of the time an A100 takes. Then it waits.

$$\text{H100 idle fraction} \approx 1 - \frac{312}{989} \approx 68\%$$

Roughly **two-thirds of every H100's time is spent waiting** for the A100s. Throughput is set by 16 GPUs moving at A100 pace: you've built a 16-A100 job that happens to cost H100 hours.

If the step is limited by memory bandwidth instead, the gap is smaller (about 1.6×) and the H100s wait about 40% of the time. Either way, the fast GPUs pay for the slow ones.

> [!NOTE]
> These are ceiling-based ratios from datasheets, not measurements. Real training steps mix math, memory and communication, so the exact waiting share will differ. The direction never does: in a synchronous job, the faster GPUs always wait.

---

## Try it before you scroll

☕ A team has 8 H100s free and 8 A100s free. Option A: one 16-GPU mixed job. Option B: run on the 8 H100s alone. For a compute-bound training run with perfect scaling, which finishes sooner?

Work it out in "A100-equivalents." Option A: 16 GPUs at A100 pace = **16** A100-equivalents. Option B: 8 H100s at about 3.2× each = about **25** A100-equivalents.

**The 8 H100s alone beat all 16 GPUs together**, on these ceiling numbers. Adding the A100s didn't just fail to help; it made the job slower. And it tied up eight A100s that another team could have used for their own job.

That's the counterintuitive heart of this page: **adding slower GPUs to a synchronous job can reduce its speed.**

---

## The features the A100s switch off

![Terminal list of what the A100s switch off. FP8 exists on the H100 and not on the A100. NVLink is 900 against 600 GB/s. Memory is 80 GB each, fine, but a 40 GB card would cap everyone. Software needs one stack tested on both.](images/wy-features.svg)

Speed isn't the only mismatch. The two generations don't support the same things.

<details class="callout note hint">
<summary>Quick hint: What are FP8 and BF16?</summary>

Number formats a GPU does its math in. Fewer bits make the math faster and less precise. BF16 has 16 bits and FP8 has 8, so FP8 is the faster lever.

</details>

**FP8.** The H100 datasheet lists FP8 Tensor Core performance (1,979 TFLOPS dense). The A100 datasheet has no FP8 row at all; its lowest floating-point Tensor Core formats are BF16 and FP16. Training recipes that use FP8 on Hopper can't use it on Ampere. A single run spanning both has to drop to a format both support, giving up the H100's biggest speed lever.

**Interconnect inside the node.** A100 systems use NVLink at 600 GB/s per GPU, H100 systems 900 GB/s. Collective operations that span both kinds of node run at the pace of the slower links, plus whatever network connects the two groups.

**Memory size, if the models differ.** Both GPUs in the table have 80 GB, so that pairing is fine. Mix an 80 GB H100 with a 40 GB A100 and the smaller memory caps the per-GPU batch for everyone, or crashes the ranks that run out first.

**Software paths.** Kernels, libraries and container images are often built and tuned per architecture. A mixed job needs one software stack that runs correctly, and ideally fast, on both. That's more testing for every upgrade, forever.

Could you rebalance the work?

---

## Can you rebalance the work?

![Terminal list of what rebalancing needs: give the H100s about three times the samples, with uneven data loading kept balanced, gradients weighted correctly, and the ratio measured and not guessed. A research project, not a scheduler setting.](images/wy-rebalance.svg)

The obvious fix: give the H100s more of the batch, about 3× as many samples per step, so everyone finishes together.

It's possible. It's also your problem to build and maintain:

- The data loading has to hand out uneven shares and keep them balanced as speeds drift.
- Gradients from uneven shares must be weighted correctly, or the training math changes.
- The right ratio depends on the model, sequence length and precision, so it has to be measured, not guessed.
- Memory limits still apply: a larger share on the H100s must still fit in 80 GB.

Teams that try this usually discover that the engineering time costs more than the A100s were worth to the job. Rebalancing is a research project, not a scheduler setting.

### Try it: How fast does the boat go?

> **What it shows:** pick H100s and A100s, say whether the step is limited by math or memory, and see what a synchronous run is worth in A100-equivalents, with and without rebalancing.
> **Start with:** Experiment 1 (the page's case).

[How fast does the boat go? lab](/fields/schedulers/labs/mixed-boat.html#embed ':ignore')

<details>
<summary>No lab here? The numbers, written out</summary>

**8 H100s plus 8 A100s, math-bound, equal shares:** the whole job is worth 16 A100-equivalents. The 8 H100s alone are worth about 25 (8 × 3.2). Each H100 waits about 68% of the time.

**Same crew, memory-bound:** the gap is about 1.6 times, so the H100s alone are worth about 13 and the whole job, at 16, comes out ahead.

**Same crew, math-bound, perfectly rebalanced:** about 33, a ceiling that someone has to build.

</details>

And co-scheduling has a price: the queue tax.

---

## The queue tax: what co-scheduling costs

![Terminal list of the queue tax. All parts start together or none do. Only the backfill scheduler can start them. Overlapping partitions can starve a part. Every part counts as a job for limits. No job arrays and no gang scheduling.](images/wy-queue.svg)

Even with a perfect workload, heterogeneous jobs pay a price in the queue. Every item below is from Slurm's heterogeneous-jobs documentation.

**All components start together, or none do.** Each component might be able to start at a different time on its own. A heterogeneous job waits until **every** component can start at once. The more components, and the busier each partition, the longer that wait.

<details class="callout note hint">
<summary>Quick hint: What is backfill?</summary>

A second scheduling pass that looks for jobs that can start now without delaying anyone ahead of them. Heterogeneous jobs are left to it.

</details>

**Only the backfill scheduler can start them.** The docs say the more frequently executed main scheduling logic works first-in, first-out and can't schedule all components together, so heterogeneous jobs are left entirely to the backfill scheduler. Their pending reason isn't even set until a backfill pass has looked at them.

**Backfill makes simplifying assumptions.** It typically needs to be able to place each component on a different node to begin the allocation, even if components could actually share a node.

**You can starve yourself.** With overlapping partitions, an early component can grab nodes that a later component needed. The docs give an example: partition `p1` has 10 nodes and `p2` uses 5 of the same nodes. Ask for 5 nodes in each, and the scheduler may hand some `p2` nodes to the first component, leaving a job that can never start.

**Limits count every component.** Each component counts as a "job" for resource limits. The docs' example: a user limited to 2 running jobs submits a 3-component heterogeneous job, which "will have an adverse effect upon scheduling other jobs."

**Some features don't come along.** From the limitations list:

| Not available | Detail |
|---------------|--------|
| Job arrays | Arrays of heterogeneous jobs aren't supported |
| Licenses on later components | License requests only on the first component |
| Gang scheduling | Not supported |
| Moving between federated clusters | The whole job runs on the submitting cluster |
| Magnetic reservations | Won't attract a heterogeneous job unless it names the reservation |
| Cancelling one pending component | Only the whole job can be cancelled while pending |
| Requeue, suspend, resume per component | Leader only, applies to all |

None of this means the feature is broken. It means co-scheduling is a hard problem, and Slurm makes you pay for it in queue time and flexibility.

So is it "not functional"?

---

## So is it "not functional"?

![Terminal scorecard. The claim that Slurm cannot mix GPUs is false. The claim that heterogeneous jobs do not work is false. One training run on mixed GPUs is usually a bad deal. Heterogeneous jobs do cost queue time.](images/wy-score.svg)

Here's the honest scorecard:

| Claim | Verdict |
|-------|---------|
| "Slurm can't allocate H100s and A100s to one job." | **False.** Heterogeneous jobs, constraint counts, and even a stray `\|` all do it |
| "The heterogeneous-jobs feature doesn't work." | **False.** It schedules and launches as documented, with documented limits |
| "One synchronous training run across H100s and A100s is a bad deal." | **True, usually.** It runs at A100 pace and loses H100-only features |
| "Heterogeneous jobs cost extra queue time and flexibility." | **True.** Co-scheduling, backfill only, no arrays, limits per component |

So the precise way to say it: **Slurm's mixed allocation is functional; tightly coupled training on mixed GPUs usually isn't worth it.** The feature works. The rowing boat doesn't.

**Takeaway:** in a synchronous job every GPU waits for the slowest one, so 8 H100s plus 8 A100s train like 16 A100s, often slower than the 8 H100s alone, and co-scheduling adds a queue tax on top.

So if mixing H100s and A100s in one training run is usually a bad idea, why did SchedMD build heterogeneous jobs at all? Because the boat was never the point. [Part 3](/fields/schedulers/slurm-mixed-gpus/where-hetjobs-shine.md) shows the workloads where different hardware for different parts is exactly right.

<details class="callout tip hint ari">
<summary>Ari's rule: a synchronous job counts as N of its slowest GPU</summary>

Before you add GPUs to one training run, ask which one is slowest, then count every GPU as that one. The fast ones will be waiting for it.

</details>

---

## References
- [Slurm: Heterogeneous Job Support (limitations, scheduling, system administrator information)](https://slurm.schedmd.com/heterogeneous_jobs.html)
- [NVIDIA H100 Tensor Core GPU datasheet](https://www.nvidia.com/en-us/data-center/h100/)
- [NVIDIA A100 Tensor Core GPU datasheet](https://www.nvidia.com/en-us/data-center/a100/)

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Four Ways to Ask Slurm for Mixed GPUs](/fields/schedulers/slurm-mixed-gpus/four-ways-to-mix-gpus.md) — Typed GRES, constraint operators, heterogeneous jobs and heterogeneous steps - what each one actually allocates, and the one-character constraint that mixes GPU types by accident.
- [RDMA, InfiniBand and GPUDirect: Taking the CPU Out of the Way](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md) — Why AI clusters use RDMA fabrics (InfiniBand or RoCE), what kernel bypass and zero-copy mean, and how GPUDirect RDMA and GPUDirect Storage move data straight into GPU memory.
- [Where Heterogeneous Jobs Shine](/fields/schedulers/slurm-mixed-gpus/where-hetjobs-shine.md) — The workloads where mixing GPU types in one Slurm job is exactly right, how admins should label and guard a multi-generation cluster, a decision table, and the interview answer.

</div>
