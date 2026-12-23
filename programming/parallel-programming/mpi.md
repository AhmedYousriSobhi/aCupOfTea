---
id: mpi-first-exchange
title: "It Worked with 4,000 Bytes: Your First MPI Exchange, and Why It Hangs"
sidebar_label: MPI
summary: Two MPI processes swap a buffer, and it works until the buffer reaches 4,096 bytes. What MPI_Send really promises, how to see the hang, how to find it early and the call that fixes it.
type: [concept, guide]
status: stable
level: beginner
domains: [systems-and-hpc, software-engineering]
tags: [mpi, hpc, programming]
relations:
  related: [openmp-mpi-threads-and-ranks, openmp-and-open-mpi-overview, parallel-programmer-journey]
---
# It Worked with 4,000 Bytes: Your First MPI Exchange, and Why It Hangs

> Two processes swap a piece of memory. With 4,000 bytes it finishes at once. With 4,096 it never finishes, and nobody prints an error. By the end you'll know why, how to catch it on day one, and which call to use instead.

Yara splits a simulation in two. Each half runs in its own process, and after every step the two halves trade the row of numbers where they touch. She tests on a small grid: perfect. She submits the real grid, goes for tea, comes back, and the job has printed nothing. Both processes are running. Both are close to 100% CPU. It looks like hard work.

It isn't work. Each one is waiting for the other to go first.

## Two processes, no shared memory

Processes can't read each other's memory. If one has a number the other needs, somebody has to send it and somebody has to receive it. MPI (Message Passing Interface) is the standard set of calls for that, and each process in the group has a number, its **rank**, counted from 0.

Here is Yara's swap, cut down to the part that matters. Both ranks run this same file:

```c
// swap.c: two ranks trade a buffer of N bytes
#include <mpi.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char **argv) {
    MPI_Init(&argc, &argv);                  // join the group
    int rank;
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);    // which one am I, 0 or 1?
    int n = atoi(argv[1]);                   // message size in bytes
    int other = 1 - rank;                    // the rank I trade with
    char *mine = malloc(n);                  // what I give
    char *theirs = malloc(n);                // where I put what I get
    memset(mine, 'A' + rank, n);             // rank 0 holds A, rank 1 holds B

    // give mine first...
    MPI_Send(mine, n, MPI_CHAR, other, 0, MPI_COMM_WORLD);
    // ...then take theirs
    MPI_Recv(theirs, n, MPI_CHAR, other, 0, MPI_COMM_WORLD,
             MPI_STATUS_IGNORE);

    printf("rank %d got %d bytes of %c\n", rank, n, theirs[0]);
    MPI_Finalize();                          // leave the group
    return 0;
}
```

Build it and run it as two processes. `timeout 5` stops it after five seconds, so a hang can't eat your afternoon:

```bash
# mpicc is the C compiler plus the MPI paths
mpicc -O2 -Wall swap.c -o swap
# two ranks, 4000 bytes each way
timeout 5 mpirun -np 2 ./swap 4000
# the same program, 96 bytes more
timeout 5 mpirun -np 2 ./swap 4096
# 124 is how timeout says "I had to stop it"
echo "exit $?"
```

```text
rank 0 got 4000 bytes of B
rank 1 got 4000 bytes of A
exit 124
```

No warning from the compiler, no error from MPI. So what happened between 4,000 and 4,096?

## What MPI_Send actually promises

Read the program as rank 0: send, then receive. Now as rank 1: send, then receive. Both send first, and nobody is receiving yet.

`MPI_Send` promises one thing: when it returns, you may reuse your buffer. It does not promise that anyone has received the message. MPI has two ways to keep that promise, and it picks one for you.

A short message is copied into MPI's own memory. Your buffer is free, so `MPI_Send` returns at once, and the receive comes later. This is called the **eager** way. A long message would need a long copy, so MPI waits until the other side has posted its receive, and `MPI_Send` stays inside until then. That is the **rendezvous** way.

```mermaid
sequenceDiagram
    participant A as rank 0
    participant B as rank 1
    Note over A,B: short message: both sends return
    A->>B: copy, kept until B asks
    B->>A: copy, kept until A asks
    Note over A,B: long message: both sends wait
    A--xB: ready to receive?
    B--xA: ready to receive?
    Note over A,B: nobody reaches MPI_Recv
```

Open MPI will tell you where it changes its mind:

```bash
# print the largest message each transport sends the eager way
ompi_info --all | grep -E 'btl_(sm|tcp)_eager_limit'
```

```text
MCA btl sm:  "btl_sm_eager_limit"  (current value: "4096", ...)
MCA btl tcp: "btl_tcp_eager_limit" (current value: "65536", ...)
```

*(Two lines of the output, shortened.)* `sm` is shared memory, used between processes on one machine. Its limit is 4,096 bytes. My guess for why exactly 4,096 already hangs: MPI's own small header has to fit under that limit too.

Now look at the second line. The limit for TCP is sixteen times higher.

## The same bug moves when the network changes

Force the two ranks to talk over TCP and the same program behaves differently:

| Bytes each way | Shared memory | TCP |
| --- | --- | --- |
| 4,000 | works | works |
| 5,000 | hangs | works |
| 60,000 | hangs | works |
| 70,000 | hangs | hangs |

So a program can pass on one setup and freeze on another, with not one line changed. The bug was there all along; the transport only decides when you meet it.

The MPI standard prints this very program and labels it erroneous. It can only finish if MPI happens to have room to copy at least one of the messages, and nobody promised that room. Which leads to a fair question: can you find the bug while your messages are still tiny?

## Ask for the strict version

`MPI_Ssend` takes the same arguments as `MPI_Send`. The extra `s` is for synchronous: it never returns before the matching receive has started, whatever the size. Swap it in and send **8 bytes**:

```text
$ timeout 5 mpirun -np 2 ./swap 8     # built with MPI_Ssend
$ echo "exit $?"
exit 124
```

It hangs at once, on your laptop, with a message the size of one number. That is the best news of the page.

<details class="callout tip hint ari">
<summary>Ari's rule: test with MPI_Ssend, ship with MPI_Send</summary>

The standard says the same: in a portable program you can replace every send with a synchronous one and it still runs. If yours does, it isn't leaning on MPI's hidden copy. Then the size of the message and the network under it can't freeze it this way.

</details>

And if the job is already hanging in front of you, ask it where it stands. `gdb -p PID -batch -ex bt` prints the calls a process is inside. Both of ours said the same thing:

```text
# rank 0                      # rank 1
mca_pml_ob1_send ()           mca_pml_ob1_send ()
PMPI_Send ()                  PMPI_Send ()
main ()                       main ()
```

Two processes inside `Send`, none inside `Recv`. They were at 93% CPU because Open MPI keeps checking for news instead of sleeping, so a busy CPU proves nothing here.

## The fix is one call

Trading is so common that MPI has a call for it. You hand over both halves together, and MPI takes care of the order:

```c
// send mine and receive theirs in one step: no "who goes first"
MPI_Sendrecv(mine,   n, MPI_CHAR, other, 0,
             theirs, n, MPI_CHAR, other, 0,
             MPI_COMM_WORLD, MPI_STATUS_IGNORE);
```

With that in place of the two calls, 100,000 bytes went through, and so did 50 million.

There are two other ways out, and you'll see both in real code. One rank can receive first while the other sends first, which is fine for two ranks and gets fiddly with many. Or you use `MPI_Isend` and `MPI_Irecv`, which return immediately, and call `MPI_Waitall` when you need the data; that lets you compute while the message travels. That version also passed with 50 million bytes. Start with `MPI_Sendrecv`.

## Back to Yara

Her small grid had short rows, so MPI copied them and both sends returned. Her real grid crossed the limit. She changed two lines into one, and the only thing the job ever needed was for somebody to listen.

> **Takeaway:** `MPI_Send` returning means "you can reuse your buffer", never "it arrived". If two ranks trade, use `MPI_Sendrecv`.

☕ One for the road: four ranks sit in a ring, and each sends to the one on its right before receiving from its left. Small messages work. What does the large grid do?

Next, put many ranks on real machines: [Cooks and Kitchens](/fields/system-administration/openmp-and-open-mpi/threads-and-ranks.md) shows ranks beside threads, and [OpenMP and MPI Under Slurm](/fields/system-administration/openmp-and-open-mpi/mpi-and-openmp-under-slurm.md) shows who starts them.

## How this was checked

Everything above ran in an Ubuntu 26.04.1 container on one laptop, with Open MPI 5.0.10 and gcc 15.2.0. The TCP column was measured on that same machine with `--mca pml ob1 --mca btl tcp,self`, not between two machines. Your limits depend on your MPI library and your network, so read them, don't copy them.

## References

- [MPI 5.0, Semantics of Point-to-Point Communication](https://www.mpi-forum.org/docs/mpi-5.0/mpi50-report/node70.htm): the exchange examples, the erroneous one, and the synchronous-send advice.
- [Open MPI 5.0 manual: MPI_Send](https://docs.open-mpi.org/en/v5.0.x/man-openmpi/man3/MPI_Send.3.html) and [MPI_Ssend](https://docs.open-mpi.org/en/v5.0.x/man-openmpi/man3/MPI_Ssend.3.html).

More places to learn MPI:

- [Introduction to MPI](https://carleton.ca/rcs/rcdc/introduction-to-mpi/), Carleton University Research Computing Services.
- [Intro to MPI](https://rantahar.github.io/introduction-to-mpi/), by rantahar.
- [MPI distributed computing made easy](https://www.geeksforgeeks.org/mpi-distributed-computing-made-easy/), GeeksforGeeks.
- [COS-436 Parallel and distributed computing](https://www.youtube.com/playlist?list=PLG3vBTUJlY2HdwYsdFCdXQraInoc3j9DU), a YouTube playlist.
