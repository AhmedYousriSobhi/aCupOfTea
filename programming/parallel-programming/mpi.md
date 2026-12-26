<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/parallel-programming/">Parallel Programming</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/parallel-programming/mpi">📍 Find in the palace</a></nav>

# The 96 Bytes That Froze Two Processes: Your First MPI Exchange

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 5 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/mpi">mpi</a> <a class="chip" href="#/.docs/generated/explore/tags/programming">programming</a></div>


![A terminal. The first run swaps 4000 bytes and prints two lines. The second run, with 4096 bytes, prints nothing: only the cursor blinks, while both processes sit at 100 percent CPU.](images/mpi-frozen-terminal.svg)

Same program, same laptop. Yara asked for 96 bytes more, and it never came back.

No error. No warning. Both processes at 100% [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU."), so she did the reasonable thing: she let them work and went to make tea. When she came back they were still busy. They would be busy now if she hadn't killed them.

They weren't working. They were being polite.

> Yara is invented. The program, the freeze and every number are real, from one laptop.

## Two lines that look fine

Yara has split a simulation between two processes, and after every step the halves trade the numbers along the edge where they touch. Processes can't see each other's memory, so somebody has to send and somebody has to receive. **MPI** is the standard set of calls for that. Each process gets a number, its **rank**: here, 0 and 1.

Both ranks run these same two lines:

```c
MPI_Send(mine, ...);      // give the other one my numbers
MPI_Recv(theirs, ...);    // then take theirs
```

Give, then take. You'd do the same with a colleague and two folders. Read it once more, though, as both people at the same time.

☕ Rank 0 is sending. Rank 1 is sending. Who is receiving?

## So why did it ever work?

Nobody was receiving at 4,000 bytes either. MPI was covering for her:

![Two ranks and MPI between them. A small message is copied into MPI's own memory, so both sends return and both ranks go on to receive. A message that is too big is not copied: each send waits for the other rank to receive, and neither ever gets there.](images/mpi-sc-pocket.svg ':class=scrolly')

1. Small messages: MPI copies each one into its own memory, its pocket. The sender is free to go.
2. Both ranks move on to `MPI_Recv` and pick up what is waiting. Everybody is happy.
3. Now a big one. MPI won't copy it, so `MPI_Send` waits until the other rank asks for it.
4. The other rank is also in `MPI_Send`, also waiting to be asked. After you. No, after you.

That is a **deadlock**, and nothing about it is an error. `MPI_Send` only promises that when it returns, you may reuse your memory. It never said the message arrived, and it never said how long it might take.

So somewhere there is a size where MPI stops being nice. You can ask for it:

```bash
# the largest message each kind of connection will copy for you
ompi_info --all | grep -E 'btl_(sm|tcp)_eager_limit'
```

```text
btl_sm_eager_limit    4096     # shared memory: ranks on one machine
btl_tcp_eager_limit   65536    # TCP
```

*(Trimmed to the names and values.)* There are Yara's 4,096 bytes. And there is a second number, sixteen times bigger. That one is worse news.

## The bug that follows the network

She made the same two ranks talk over TCP instead, and changed nothing else:

| Bytes | Shared memory | TCP |
| --- | --- | --- |
| 4,000 | fine | fine |
| 5,000 | **frozen** | fine |
| 60,000 | **frozen** | fine |
| 70,000 | **frozen** | **frozen** |

One program, one input, and whether it lives depends on how the two ranks are connected. Test it on the lucky setup and it passes. Then somebody moves the job.

The people who wrote the MPI standard know this program well. They print it, both sends first, under a line in capitals: THIS EXAMPLE IS ERRONEOUS. It isn't unlucky at 4,096 bytes. It was wrong at 4,000, and got away with it.

Which means you shouldn't be hunting for the size. You should be taking the luck away.

## Make it fail at 8 bytes

`MPI_Ssend` is `MPI_Send` with the kindness removed. One more `s`, for synchronous: it never copies and runs, it waits for the receiver every single time. Yara swapped it in and sent **8 bytes**:

```text
$ timeout 5 mpirun -np 2 ./swap 8
$ echo "exit $?"
exit 124          # timeout had to kill it
```

Frozen, with a message the size of one number, on a laptop, in the first minute. No big grid, no cluster, no tea.

<details class="callout tip hint ari">
<summary>Ari's rule: test with MPI_Ssend, ship with MPI_Send</summary>

The standard gives the same advice: in a correct program you can replace every send with a synchronous one and it still finishes. If yours does, it isn't living on MPI's kindness.

</details>

And if something is already frozen in front of you, don't guess. `gdb -p PID -batch -ex bt` asks a process where it is:

```text
# rank 0            # rank 1
PMPI_Send ()        PMPI_Send ()
main ()             main ()
```

Two in `Send`, none in `Recv`. Case closed. (The 100% CPU was Open MPI asking "anything yet?" over and over instead of sleeping. Busy is not the same as working.)

## Stop taking turns

The fix isn't a cleverer order. It's one call that does both halves, and lets MPI worry about who goes first:

```c
// give mine and take theirs, together
MPI_Sendrecv(mine,   n, MPI_CHAR, other, 0,
             theirs, n, MPI_CHAR, other, 0,
             MPI_COMM_WORLD, MPI_STATUS_IGNORE);
```

100,000 bytes: fine. 50 million: fine.

In real codes you'll also meet `MPI_Isend` and `MPI_Irecv`. They return at once, you do some useful work, and `MPI_Waitall` collects the messages later. That passed with 50 million bytes too. Start with `MPI_Sendrecv`, and move to those when waiting is what hurts.

> **If you keep one thing:** when `MPI_Send` returns, you know your memory is free. You don't know that anybody got the message.

One for the walk back to your desk: four ranks stand in a circle, and each sends to the right before receiving from the left. It passes every test you have. What do you change first, the code or the test?

From here, [Cooks and Kitchens](/fields/system-administration/openmp-and-open-mpi/threads-and-ranks.md) puts ranks next to threads, and [Who Starts the Ranks?](/fields/system-administration/openmp-and-open-mpi/mpi-and-openmp-under-slurm.md) runs them on a cluster.

## Freeze it yourself

<details>
<summary>The whole program and the commands</summary>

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

```bash
# mpicc is the C compiler plus the MPI paths
mpicc -O2 -Wall swap.c -o swap
# two ranks, 4000 bytes each way: prints two lines
timeout 5 mpirun -np 2 ./swap 4000
# 96 bytes more: timeout stops it after five seconds
timeout 5 mpirun -np 2 ./swap 4096
# 124 is how timeout says "I had to kill it"
echo "exit $?"
# the same over TCP, still on one machine
timeout 5 mpirun --mca pml ob1 --mca btl tcp,self -np 2 ./swap 5000
```

</details>

Run on an Ubuntu 26.04.1 container with Open MPI 5.0.10 and gcc 15.2.0. TCP was tested between two ranks on the same machine, not between two machines. Your limits depend on your MPI library and your network, so look yours up. Why exactly 4,096 already freezes, and not 4,097, is my guess: MPI's own small header has to fit under the limit too.

## References

- [MPI 5.0, Semantics of Point-to-Point Communication](https://www.mpi-forum.org/docs/mpi-5.0/mpi50-report/node70.htm): the exchange examples, the erroneous one, and the synchronous-send advice.
- [Open MPI 5.0 manual: MPI_Send](https://docs.open-mpi.org/en/v5.0.x/man-openmpi/man3/MPI_Send.3.html) and [MPI_Ssend](https://docs.open-mpi.org/en/v5.0.x/man-openmpi/man3/MPI_Ssend.3.html).

More places to learn MPI:

- [Introduction to MPI](https://carleton.ca/rcs/rcdc/introduction-to-mpi/), Carleton University Research Computing Services.
- [Intro to MPI](https://rantahar.github.io/introduction-to-mpi/), by rantahar.
- [MPI distributed computing made easy](https://www.geeksforgeeks.org/mpi-distributed-computing-made-easy/), GeeksforGeeks.
- [COS-436 Parallel and distributed computing](https://www.youtube.com/playlist?list=PLG3vBTUJlY2HdwYsdFCdXQraInoc3j9DU), a YouTube playlist.

<!-- related-block -->
<div class="see-also">

**See also**

- [Cooks and Kitchens: Threads, Ranks and the One Mental Model](/fields/system-administration/openmp-and-open-mpi/threads-and-ranks.md) — Run one tiny program of each kind and watch the difference - OpenMP threads sharing one memory (and a data race), MPI ranks with separate memory (and a reduction) - on a real 4-core machine.
- [OpenMP and Open MPI - Overview](/fields/system-administration/openmp-and-open-mpi/README.md) — An eight-part series that untangles OpenMP, MPI and Open MPI - what each is, where they came from, how to read their code, how to combine them and how Slurm and Kubernetes run them.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Fourteen Errors, Twenty-Three Missing Runs: Searching 200 Logs](/fields/system-administration/first-week-on-a-cluster/two-hundred-logs.md) — 200 jobs ran overnight, grep finds 14 errors, and 23 results are missing. How to question a pile of logs with grep, sort, uniq and awk, and why the most useful search looks for what isn't there.
- [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) — Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.
- [The Parallel Programmer's Journey: From One Slow Loop to Thousands of GPUs](/programming/parallel-programming/parallel-programmer-journey.md) — A field told as a role, from one loop that is too slow through chip speed, threads, ranks, launchers and GPUs, and where the work branches.

</div>
