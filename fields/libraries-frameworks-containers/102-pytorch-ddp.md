---
id: pytorch-ddp
title: "Two Workers, Same Speed: What PyTorch DDP Does, and What It Leaves to You"
sidebar_label: 102 - PyTorch DDP
summary: DistributedDataParallel averages gradients between processes and nothing more. See it happen on a laptop with no GPU, and the missing sampler that makes two workers do the same job twice.
type: [concept, guide]
status: stable
level: intermediate
domains:
  - deep-learning
  - systems-and-hpc
tags:
  - pytorch
  - distributed-training
relations:
  prerequisites:
    - pytorch-101
  related:
    - slurm-distributed-training
---

# Two Workers, Same Speed: What PyTorch DDP Does, and What It Leaves to You

> Omar adds a second process to his training job, and an epoch gets slower. Both processes are busy, the loss goes down, nothing complains. By the end you'll have watched DDP do its one job, and you'll know the job it never said it would do. No GPU needed.

One pass over the data took Omar 4.9 seconds with one process. He wrapped the model in `DistributedDataParallel`, started two processes, and waited for something near 2.5. He got 6.0.

Before we fix it, let's see what DDP does when it's working.

## Everyone gets the same average

Training is a loop: guess, measure the error, work out which way to push each weight (the gradient), push. To share that between two processes, each one keeps **its own full copy of the model** and works on **its own part of the batch**. The two gradients are then averaged, and both copies take the same push.

That averaging is DDP's job. Let's catch it in the act, with a model of one weight that has to learn "multiply by 3", and four rows of data split between two processes:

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

`torchrun` starts the processes and tells each one its rank:

```bash
# one machine, two processes
torchrun --standalone --nproc_per_node=2 grads.py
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

Two things happened. The weights started different, and wrapping the model gave both processes rank 0's weight, so the copies begin equal. Then each half on its own wanted a different push (−30.1 and −60.1), and DDP left both processes holding the average, −45.1.

The last line is the one to enjoy: −45.1 is also what **one process with all four rows** computes. Two halves plus an average is the same step as the whole batch. (That holds when the parts are equal in size and the loss is a mean, as here.)

So the maths is right. Then why was Omar slower?

## Who told them to split the data?

Look at `x, y = X[rank::2]` again. *I* split the rows. DDP never touched them.

Omar hadn't split anything. Here is what each process reads from eight rows, in batches of two:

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

Without a sampler, both processes read all eight rows, in the same order. They compute the same gradient, average it with itself, and get what they already had. Two workers, one job, done twice.

With `DistributedSampler`, each reads four rows and no row is read twice. (If the rows don't divide evenly, it repeats a few so that everybody gets the same number.) That is the line Omar was missing.

There is a second trap in the same output. The two `sampler` epochs are identical: same rows, same order, same process, for as long as you train. Shuffling needs to know the epoch, and only you can tell it, with `set_epoch`. The last four lines show the difference.

<details class="callout tip hint ari">
<summary>Ari's rule: print the row count before you print the loss</summary>

A falling loss looks the same whether the work is shared or repeated. The number of rows each process reads per epoch doesn't: it has to shrink when you add processes.

</details>

Does it pay, though? Time to put the stopwatch back.

## The stopwatch

The same small network (two hidden layers of 2,048), 16,384 rows, one CPU thread per process, batches of 256 per process. Middle value of three epochs:

| Processes | Sampler | Rows read by rank 0 | One epoch |
| --- | --- | --- | --- |
| 1 | yes | 16,384 | 4.9 s |
| 2 | **no** | 16,384 | 6.0 s |
| 2 | yes | 8,192 | 2.9 s |
| 4 | yes | 4,096 | 2.0 s |

Row two is Omar's afternoon: all the rows, twice, plus the cost of averaging. Row three is what he wanted. And row four says something honest: four processes gave 2.5 times the speed, not 4. Every step ends with everybody exchanging a full set of gradients, and adding processes doesn't make that exchange any smaller. They also share one laptop's memory. I didn't measure how much each one costs.

On GPUs you would use the `nccl` backend instead of `gloo`, and the exchange runs over NVLink or the network. [NCCL](/fields/benchmarks/nccl.md) is where that cost gets measured.

## Three things that bite next

**The batch grew.** `batch_size=256` is per process. With four processes each step learns from 1,024 rows, and there are a quarter as many steps. The learning rate you tuned for one process may not suit that.

**The saved names changed.** The wrapped model puts `module.` before every name: `module.weight` instead of `weight`. Save `model.module.state_dict()`, and a plain model can load it later.

**Everyone runs your whole script.** Every `print` and every `torch.save` happens once per process. Guard them with `if rank == 0:`.

> **Takeaway:** DDP keeps the copies equal by averaging gradients. Splitting the data is your line to write: `DistributedSampler`, plus `set_epoch` every epoch.

☕ Before you go: you train on 8 GPUs and one epoch takes as long as it did on 1. Which number do you print first?

When one machine isn't enough, [Launching Distributed Training on Slurm](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md) gets a process started on each node with the right rank.

## How this was checked

All outputs are from one laptop (Intel i7-11800H, no GPU used) with PyTorch 2.0.1 on CPU and the `gloo` backend. I started the scripts with `python -m torch.distributed.run`, which is what `torchrun` calls. The times come from a machine doing other things too, so trust the pattern and not the second digit. The stopwatch script isn't on the page: it is a plain training loop around the pieces above. The GPU sentence is from the documentation, not from a run.

## References

- [PyTorch notes: Distributed Data Parallel](https://docs.pytorch.org/docs/stable/notes/ddp.html), what happens at construction, in the backward pass and in the optimizer step.
- [DistributedDataParallel](https://docs.pytorch.org/docs/stable/generated/torch.nn.parallel.DistributedDataParallel.html) and [DistributedSampler](https://docs.pytorch.org/docs/stable/data.html#torch.utils.data.distributed.DistributedSampler) in the API docs.
- [Distributed training guide](https://lightning.ai/pages/community/tutorial/distributed-training-guide/) by Lightning AI, an illustrated introduction.
- [What is the Python GIL?](https://realpython.com/python-gil/) by Real Python: why this uses processes and not threads.
