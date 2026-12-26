
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/libraries-frameworks-containers/">Libraries, Frameworks &amp; Containers</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/libraries-frameworks-containers/102-pytorch-ddp">📍 Find in the palace</a></nav>

# Two Workers, One Job, Done Twice: What PyTorch DDP Leaves to You

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 7 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/distributed-training">distributed-training</a> <a class="chip" href="#/.docs/generated/explore/tags/pytorch">pytorch</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [PyTorch 101](/fields/libraries-frameworks-containers/101-pytorch.md)

</div>


![Two training processes, rank 0 and rank 1, read rows 0 to 7. The same row lights up in both at the same moment. Below: one process 4.9 seconds an epoch, two processes 6.0 seconds.](images/ddp-same-rows.svg)

Omar's training job took 4.9 seconds an epoch. He added a second process, to halve it. Now it takes 6.0.

Both processes are busy. The loss goes down. PyTorch has no complaints. He has hired a second worker, and somehow they are slower as a team.

Look at the picture again, at which rows light up.

> Omar is invented. The programs and the numbers are real, from one laptop. You don't need a [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") to follow along.

## They really are a team

Before we blame anybody, let's be fair to `DistributedDataParallel`, **DDP** for short. It has one job, and it does it perfectly.

Training goes: guess, see how wrong you were, work out which way to push each weight (that push is the **gradient**), push. With two processes, each has its own full copy of the model. If each copy pushed its own way, you'd soon have two different models and no idea which one to keep.

DDP keeps them the same. Here it is on the smallest model there is: one weight, learning to multiply by 3, with four rows of data.

![Two copies of a one-weight model. They start different and DDP gives both rank 0's weight. Each computes a gradient from its own half of the rows, minus 30.1 and minus 60.1. DDP averages them, so both hold minus 45.1, the same as one process with all four rows.](images/ddp-sc-average.svg ':class=scrolly')

1. The two copies start different. Wrapping them in `DDP()` gives both rank 0's weight, −0.0075.
2. Each works on its own two rows, and wants its own push: −30.1 and −60.1.
3. DDP averages the two. Now both copies hold −45.1 and take the same step.
4. One process with all four rows gets −45.1 as well. Same step, half the work each.

That last one is why this whole idea works. Two halves and an average **are** the full batch. (When the halves are the same size and the loss is a mean, as here.)

So the team is fine. Did you spot the words "its own two rows"? Somebody has to hand those out.

## Nobody handed out the rows

DDP doesn't. It averages gradients, and has no opinion about where they came from.

Here is what each process read from eight rows, in batches of two:

```text
# what Omar had
rank 0   [0, 1] [2, 3] [4, 5] [6, 7]
rank 1   [0, 1] [2, 3] [4, 5] [6, 7]
```

Everything. Both of them. They compute the same gradient, average it with an identical one, and get back exactly what they already had. Then they pay for the meeting.

The missing piece is `DistributedSampler`, which deals the rows out like cards:

```python
split = DistributedSampler(rows)            # deal the rows out by rank
loader = DataLoader(rows, batch_size=2, sampler=split)
```

```text
# with the sampler
rank 0   [4, 7] [2, 1]
rank 1   [0, 3] [5, 6]
```

Four rows each, none read twice. (If they don't divide evenly, it repeats a few so that everybody gets the same number.)

<details class="callout tip hint ari">
<summary>Ari's rule: print the row count before you print the loss</summary>

A falling loss looks the same whether the work is shared or repeated. The number of rows each process reads doesn't. Add processes, and it has to shrink.

</details>

One line, then. What does it buy?

## Back to the stopwatch

16,384 rows, one [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") thread per process, middle value of three epochs:

| Processes | Sampler | Rows each one reads | One epoch |
| --- | --- | --- | --- |
| 1 | yes | 16,384 | 4.9 s |
| 2 | **forgotten** | 16,384 | **6.0 s** |
| 2 | yes | 8,192 | 2.9 s |
| 4 | yes | 4,096 | 2.0 s |

There is Omar's afternoon in row two, and what he was hoping for in row three.

Row four is the honest one. Four processes, and only 2.5 times faster. After every step they all exchange a full set of gradients, and hiring more people doesn't make that meeting shorter. They also share one laptop's memory. I didn't measure how much each of the two costs.

## Two workers, one GPU

The laptop also has a graphics card. One. So what happens if both processes move in?

`nccl`, the backend made for NVIDIA cards, won't have it:

```text
Multiple Ranks are using the same GPU/Partition.
Set NCCL_MULTI_RANK_GPU_ENABLE=1 to enable this configuration.
```

It does tell you how to insist. So I insisted. Same model, same 16,384 rows:

| Processes on the one card | Sampler | One epoch |
| --- | --- | --- |
| 1 | yes | 0.17 s |
| 2 | forgotten | 2.1 s |
| 2 | yes | 1.05 s |

The sampler still halves the time. It halves a bad idea. Even with the rows dealt out properly, two processes on this card are six times slower than one.

The gradients were fine, by the way: −45.1 on both, as on the CPU. DDP kept its promise. There just wasn't a second GPU to give the second worker.

So: one process per GPU. With real neighbours the exchange runs over NVLink or the network, and what it costs there has [its own page](/fields/benchmarks/nccl.md).

## Three smaller surprises, in the order you'll meet them

**The shuffle that never shuffles.** The sampler deals the same cards every epoch unless you tell it a new one has begun. One line at the top of the loop, and it's the line everybody forgets second:

```python
split.set_epoch(epoch)      # new epoch, new deal
```

**The batch that quietly grew.** `batch_size=256` means 256 *per process*. Four processes learn from 1,024 rows at each step and take a quarter as many steps, so the learning rate you tuned for one may not suit four.

**The names that don't match.** DDP wraps your model, and every weight's name gets a `module.` in front. Save `model.module.state_dict()`, and a plain model can load it later. And save it from rank 0 only, or every process will write the same file.

> **If you keep one thing:** DDP makes the copies agree. It never splits the work. That line is yours.

A last one, for the bus: your epoch takes as long on 8 GPUs as it did on 1, and the loss looks lovely. What do you print first?

When one machine isn't enough, [Launching Distributed Training on Slurm](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md) puts a process on every node with the right rank.

## Run it yourself

Save either file and start it with two processes:

```bash
# one machine, two processes, no GPU needed
torchrun --standalone --nproc_per_node=2 grads.py
```

<details>
<summary>grads.py: the one-weight model, and its output</summary>

```python
# grads.py: one weight, two processes, one averaged gradient
import torch, torch.distributed as dist
from torch.nn.parallel import DistributedDataParallel as DDP

dist.init_process_group("gloo")          # gloo works on plain CPUs
rank = dist.get_rank()                   # 0 or 1: which process am I?

X = torch.tensor([[1.], [2.], [3.], [4.]])   # all four inputs
Y = 3 * X                                    # the answers: times 3
x, y = X[rank::2], Y[rank::2]            # my half: every second row

torch.manual_seed(rank)                  # start different on purpose
net = torch.nn.Linear(1, 1, bias=False)  # a model with one weight
before = net.weight.item()               # my own random start
model = DDP(net)                         # wrap it
after = net.weight.item()                # what the wrapping did to it


def grad(module, a, b):                  # the gradient of the mean error
    plain = torch.nn.Linear(1, 1, bias=False)      # a copy without DDP
    plain.load_state_dict(module.state_dict())     # same weight
    ((plain(a) - b) ** 2).mean().backward()        # error, then gradient
    return plain.weight.grad.item()


alone = grad(net, x, y)                  # my half only, no DDP
whole = grad(net, X, Y)                  # all four rows in one process
((model(x) - y) ** 2).mean().backward()  # my half, through DDP

for r in range(2):                       # take turns printing
    if r == rank:
        print(f"rank {rank}")
        print(f"  start weight   {before:+.4f}, after DDP() {after:+.4f}")
        print(f"  my half alone  {alone:.4f}")
        print(f"  through DDP    {net.weight.grad.item():.4f}")
        print(f"  one process    {whole:.4f}", flush=True)
    dist.barrier()                       # wait for the other one
dist.destroy_process_group()             # leave the group
```

```text
rank 0
  start weight   -0.0075, after DDP() -0.0075
  my half alone  -30.0749
  through DDP    -45.1123
  one process    -45.1123
rank 1
  start weight   +0.5153, after DDP() -0.0075
  my half alone  -60.1497
  through DDP    -45.1123
  one process    -45.1123
```

</details>

<details>
<summary>sampler.py: who reads which rows, and its output</summary>

```python
# sampler.py: who reads which rows?
import torch.distributed as dist
from torch.utils.data import DataLoader, DistributedSampler

dist.init_process_group("gloo")          # join the other process
rank = dist.get_rank()                   # which one am I?
rows = list(range(8))                    # the "dataset": rows 0 to 7


def show(name, loader, epoch):           # print what this rank reads
    batches = [b.tolist() for b in loader]         # one pass
    for r in range(2):                             # take turns
        if r == rank:
            print(f"{name} epoch {epoch} rank {rank} {batches}", flush=True)
        dist.barrier()


show("no sampler", DataLoader(rows, batch_size=2), 0)   # Omar's loader

split = DistributedSampler(rows)         # deals the rows out by rank
loader = DataLoader(rows, batch_size=2, sampler=split)
for epoch in range(2):                   # sampler, epoch never told
    show("sampler   ", loader, epoch)
for epoch in range(2):
    split.set_epoch(epoch)               # tell it which epoch this is
    show("set_epoch ", loader, epoch)
dist.destroy_process_group()             # leave the group
```

```text
no sampler epoch 0 rank 0 [[0, 1], [2, 3], [4, 5], [6, 7]]
no sampler epoch 0 rank 1 [[0, 1], [2, 3], [4, 5], [6, 7]]
sampler    epoch 0 rank 0 [[4, 7], [2, 1]]
sampler    epoch 0 rank 1 [[0, 3], [5, 6]]
sampler    epoch 1 rank 0 [[4, 7], [2, 1]]
sampler    epoch 1 rank 1 [[0, 3], [5, 6]]
set_epoch  epoch 0 rank 0 [[4, 7], [2, 1]]
set_epoch  epoch 0 rank 1 [[0, 3], [5, 6]]
set_epoch  epoch 1 rank 0 [[5, 2], [7, 1]]
set_epoch  epoch 1 rank 1 [[4, 6], [3, 0]]
```

The two `sampler` epochs are identical. The two `set_epoch` ones aren't.

</details>

<details>
<summary>The same on a GPU: what to change in grads.py</summary>

```python
dist.init_process_group("nccl")               # the backend for NVIDIA GPUs
gpu = int(os.environ["LOCAL_RANK"])           # torchrun sets it: one GPU each (import os)
X = X.to(gpu)                                 # the rows go to that GPU (before Y = 3 * X)
net = torch.nn.Linear(1, 1, bias=False).to(gpu)      # so does the model
model = DDP(net, device_ids=[gpu])            # and DDP is told which one
```

The `plain` copy inside `grad()` needs `.to(gpu)` too. With one card, use `--nproc_per_node=1`: it prints −30.0749 through DDP, because `X[rank::2]` still takes half the rows and nobody brings the other half. To repeat my crowded experiment, set `gpu = 0` for both processes and `NCCL_MULTI_RANK_GPU_ENABLE=1`.

</details>

The CPU numbers: PyTorch 2.0.1 on an Intel i7-11800H, `gloo` backend. The stopwatch script isn't here: it is a plain training loop around these pieces, with two hidden layers of 2,048 and batches of 256. The laptop was doing other things too, so trust the pattern and not the second digit.

The GPU numbers: PyTorch 2.15.0 with [NCCL](/references/glossary?id=nccl "NVIDIA Collective Communications Library: The library GPUs use for collective operations such as all-reduce.") 2.30.7 on a GeForce RTX 3050 Laptop (4 GB), middle value of epochs 2 to 8, and a second run agreed to about 1%. (One earlier single-process run took 0.24 s, with the laptop busy.) Don't compare them with the CPU table: the PyTorch version differs too. Training on two or more GPUs is the part I haven't run, because I have one.

## References

- [PyTorch notes: Distributed Data Parallel](https://docs.pytorch.org/docs/stable/notes/ddp.html), what happens at construction, in the backward pass and in the optimizer step.
- [DistributedDataParallel](https://docs.pytorch.org/docs/stable/generated/torch.nn.parallel.DistributedDataParallel.html) and [DistributedSampler](https://docs.pytorch.org/docs/stable/data.html#torch.utils.data.distributed.DistributedSampler) in the API docs.
- [Distributed training guide](https://lightning.ai/pages/community/tutorial/distributed-training-guide/) by Lightning AI, an illustrated introduction.
- [What is the Python GIL?](https://realpython.com/python-gil/) by Real Python: why this uses processes and not threads.

<!-- related-block -->
<div class="see-also">

**See also**

- [481 GB/s on a 900 GB/s Link: What NCCL's Numbers Really Measure](/fields/benchmarks/nccl.md) — Why an 8×H200 node that shows 481.88 GB/s on a 900 GB/s NVLink is healthy: what NCCL and all-reduce do, ring vs tree, how all_reduce_perf runs, and how to read time, algbw and busbw.
- [Dask](/fields/libraries-frameworks-containers/101-dask.md) — What Dask is, how it compares with Spark, and how it scales Python data work with parallel and distributed computing, performance stages and scheduling.
- [Launching Distributed Training on Slurm: srun, torchrun, and the Rank Contract](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md) — Why a 2-node training job can run on one node, the environment PyTorch needs from Slurm, launching with srun or torchrun, and the double-launch trap - tested with PyTorch 2.15 on Slurm 23.11.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
