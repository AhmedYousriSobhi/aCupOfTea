<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/operating-system/">Operating System</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/operating-system/memory-bugs">📍 Find in the palace</a></nav>

# Three of Four Exited Zero: Memory Bugs in C and the Tools That Catch Them

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 7 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/programming">programming</a></div>


> Four classic memory bugs, compiled and run for this page. One crashed. Three printed something, returned 0, and would have passed any test that only checks the exit code.
>
> The programs are the page's own examples; every output below was run, with GCC 15.2 and AddressSanitizer on Ubuntu 26.04, and Clang 21.1 and Valgrind 3.26 in a throwaway Ubuntu 26.04 [VM](/references/glossary?id=vm "Virtual Machine: A computer emulated in software, running its own operating system on top of a host."). The node agent in the story is a composite.

---

## The agent that died every nine days

A small C agent ran on every [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") node of a cluster, reading sensors and serving them to the monitoring system. It passed its tests. In production, every nine days or so, the kernel's [OOM](/references/glossary?id=oom "Out Of Memory: The moment a machine or container has no memory left; Linux then kills a process, the OOM killer.") killer removed it, the dashboards went blank for that node, and the agent restarted clean.

Nobody had seen it crash. That was the clue: the bug wasn't one that crashes. To see which kind it was, here are all four, run as written.

---

## A program is a hotel guest

The [memory series](/fields/system-administration/linux-memory-pressure/README.md) pictured RAM as a hotel. A C program is a guest with its own rooms: it asks the desk for rooms (`malloc`), gives them back (`free`), and is trusted to stay inside the rooms it was given. Each memory bug is one way of breaking that trust.

![Four memory bugs as a hotel guest misbehaving. A segfault is walking into a room that doesn't exist or is locked: security escorts the guest out, SIGSEGV. A leak is never checking out of rooms no longer used: the guest's bill grows until the hotel throws it out. A buffer overflow is putting furniture into the neighbour's room. A use after free is using the key after checking out, into a room that may now be someone else's.](images/memory-bugs-hotel.svg)

*Only the first one makes a noise. The other three are quiet until something else breaks.*

| Bug | Hotel version | What the plain build did |
|---|---|---|
| Segmentation fault | Walking into a room that doesn't exist | `Segmentation fault (core dumped)`, exit 139 |
| Memory leak | Never checking out of rooms you no longer use | Nothing, exit 0 |
| Buffer overflow | Putting furniture in the neighbour's room | Printed `Buffer[5]: 15`, exit 0 |
| Use after free | Using your key after checking out | Printed `-274608844`, exit 0 |

---

## The four bugs

The common memory issues in Linux applications:

1. Segmentation faults (segfaults).
2. Memory leaks.
3. Buffer overflow.
4. Use after free (dangling pointer dereference).

### Segmentation fault

A segfault happens when a program tries to access:

- a virtual memory segment that doesn't exist;
- an existing segment in a way its attributes don't allow, such as **executing** data in a non-executable segment or **writing** to a read-only one.

The kernel then delivers the **`SIGSEGV`** signal to the process, which usually terminates it.

```c
// a pointer that points at nothing (address 0)
int *example_ptr = NULL;

*example_ptr = 5; // Trying to store 5 in invalid memory location.
```

```text
Segmentation fault (core dumped)          # exit status 139 = 128 + 11 (SIGSEGV)
```

The loud one. Annoying, but honest: you know something is wrong, and where.

### Memory leak

A leak is memory a program no longer needs and never releases. Leaks consume memory gradually, degrading performance, and in a long-running process end in a crash or an OOM kill. Common causes:

- not deallocating dynamically allocated memory;
- losing the last reference to a block (the pointer is overwritten or goes out of scope);
- failing to release other resources properly.

```c
// declares malloc and free
#include <stdlib.h>
// the program starts here
int main(void) {
    // Allocate memory for an integer array
    // ask the heap for room for 5 ints; arr holds its address
    int *arr = (int *)malloc(5 * sizeof(int));
    // Initialize the array
    // count i from 0 to 4
    for (int i = 0; i < 5; i++) {
        // store i in slot i
        arr[i] = i;
    }
    // No explicit free() call to deallocate the memory.
    // end the program with exit status 0
    return 0;
}
```

Run as is: no output, exit 0. In this tiny program the kernel takes the memory back at exit, so nothing is lost. The same pattern inside a loop of a program that never exits, a daemon, a node agent, a training loop, grows without limit. That is the slow kind of failure that ends in the [OOM killer](/fields/system-administration/linux-memory-pressure/the-oom-killer.md).

### Buffer overflow

A buffer overflow writes more data into a buffer than it can hold, so the excess spills into adjacent memory. The two common kinds are **stack-based** and **heap-based**, depending on where the buffer lives. It can corrupt memory, crash the program, or give an attacker control, which makes it a serious security risk.

```c
// declares printf
#include <stdio.h>
// the program starts here
int main(void) {
    // Create an integer array with a size of 5 elements
    // an array of 5 ints on the stack: valid slots are 0 to 4
    int buffer[5];
    // Writing to the 6th location of buffer will result in a buffer overflow.
    buffer[5] = 15;
    // Print the content of buffer[5]
    // print the value, using %d for each integer
    printf("Buffer[%d]: %d\n", 5, buffer[5]);
    return 0;
}
```

```text
Buffer[5]: 15
```

It "worked". It wrote 4 bytes past the array into whatever the compiler put next to it, read them back, and exited 0. In C this is **undefined behaviour**: the program is allowed to do anything, including appear correct today.

> [!NOTE]
> The original example called `print(...)` without a semicolon, so it didn't compile. It is `printf(...);` above.

### Use after free

Using memory after `free` (a **dangling pointer**): the block may already belong to someone else.

```c
// declares printf
#include <stdio.h>
// declares malloc and free
#include <stdlib.h>
// the program starts here
int main(void) {
    // ask the heap for room for one int
    int *p = malloc(sizeof(int));
    // store 42 there
    *p = 42;
    // give the block back to the heap
    free(p);
    printf("%d\n", *p);   // use after free: p still points at the freed block
    return 0;
}
```

```text
-274608844
```

Not 42, not a crash: the freed bytes had already been reused, most likely by the allocator for its own bookkeeping. In a bigger program the "someone else" is another object, and the bug shows up far away from its cause.

---

## Who catches what

Two families of tools:

- **Static analysis** reads the source code without running it. It is cheap, fits in CI, and finds bugs on paths your tests never take, but it can only see what it can prove from the code.
- **Dynamic analysis** watches the program while it runs. It sees real addresses, so it is precise, but only for the paths you actually run.

Static analysis is especially useful in system-level programming (C/C++ under Linux), where memory management is manual and error-prone. The original note named one tool, the **Clang Static Analyzer**: built into the Clang/LLVM suite, it analyses C, C++ and Objective-C without running the code, which makes it useful early in development and in CI/CD pipelines. Here are four tools, each run on all four programs:

![Four tools against four bugs. GCC -fanalyzer flags the null dereference, the stack overflow and the use after free, and only a possible-NULL warning for the leak. Clang's analyzer flags the null dereference and the use after free and misses the overflow and the leak. Valgrind catches the segfault, the leak and the use after free but reports zero errors for the stack overflow. AddressSanitizer catches all four.](images/memory-tools-matrix.svg)

*No static tool caught everything. AddressSanitizer did, on these four programs.*

| Tool | How to run | Segfault | Leak | Stack overflow | Use after free |
|---|---|---|---|---|---|
| GCC analyzer | `gcc -fanalyzer -c file.c` | caught | only a possible-NULL warning | caught | caught |
| Clang analyzer | `clang --analyze file.c` or `scan-build` | caught | missed | missed | caught |
| Valgrind | `valgrind --leak-check=full ./prog` | caught | caught | **missed** | caught |
| AddressSanitizer | `gcc -g -fsanitize=address ...` | caught | caught | caught | caught |

What they actually said, one line each:

```text
segv.c:4:18: warning: dereference of NULL 'example_ptr' [CWE-476] [-Wanalyzer-null-dereference]   # gcc -fanalyzer
overflow.c:6:15: warning: stack-based buffer overflow [CWE-121] [-Wanalyzer-out-of-bounds]           # gcc -fanalyzer
uaf.c:7:20: warning: Use of memory after it is freed [unix.Malloc]                                     # clang --analyze
==5121==    definitely lost: 20 bytes in 1 blocks                                                      # valgrind, leak
==5137== Invalid read of size 4 ... Address 0x4a92040 is 0 bytes inside a block of size 4 free'd      # valgrind, uaf
==5129== ERROR SUMMARY: 0 errors from 0 contexts                                                       # valgrind, overflow: missed
ERROR: AddressSanitizer: stack-buffer-overflow ... WRITE of size 4                                     # ASan, overflow
ERROR: AddressSanitizer: heap-use-after-free ... READ of size 4                                        # ASan, uaf
SUMMARY: AddressSanitizer: 20 byte(s) leaked in 1 allocation(s).                                       # ASan, leak
```

Why did Valgrind miss the overflow? It tracks heap blocks it handed out, not the layout of each stack frame, so a write one slot past a local array lands in memory that is still "valid" to it. ASan works at compile time: the compiler puts guard zones around every array, so the same write hits a poisoned byte. Rule of thumb: **ASan in your test builds, a static analyzer in CI, Valgrind when you can't recompile.**

---

## Back to the agent

A leak fits every clue: no crash, no error, memory that only goes up, and an OOM kill on a schedule set by how fast it leaked. One run of the agent's test suite built with `-fsanitize=address` would have ended with a line like the one above, `SUMMARY: AddressSanitizer: ... byte(s) leaked in ... allocation(s)`, and a stack trace pointing at the `malloc` that was never freed. (The agent is a composite; the ASan output shape is from the real run on this page.)

---

## Never again...

- **Exit code 0 proves nothing about memory.** Three of these four bugs returned 0.
- **Build tests with `-fsanitize=address`** (and `-g -fno-omit-frame-pointer` for readable traces). It is the one tool here that caught all four.
- **Add a static analyzer to CI** (`gcc -fanalyzer` or `scan-build`): it finds bugs on paths tests never run.
- **Watch long-running processes for growth.** A leak is a slope, not an event: track RSS over days.
- **Don't trust a single tool.** Valgrind missed the stack overflow; Clang's analyzer missed two of four.

**Next:** how the kernel treats a process that keeps growing: [The OOM killer](/fields/system-administration/linux-memory-pressure/the-oom-killer.md).

---

## 📜 The Scroll (keep this)

```text
segfault       SIGSEGV, exit 139 (128+11): bad address, or wrong access (write RO, exec data)
leak           silent, exit 0; matters in long-running processes; ends in OOM kills
overflow       silent, exit 0; undefined behaviour; stack- or heap-based; security risk
use after free silent, exit 0; reads someone else's bytes
gcc -fanalyzer -c f.c          static, free with GCC
clang --analyze f.c / scan-build make   static
valgrind --leak-check=full ./p dynamic, no rebuild; misses stack overflows
gcc -g -fsanitize=address -fno-omit-frame-pointer   dynamic; caught all four here
```

## References

- [GCC: `-fanalyzer` static analysis options](https://gcc.gnu.org/onlinedocs/gcc/Static-Analyzer-Options.html)
- [Clang Static Analyzer](https://clang-analyzer.llvm.org/) and [scan-build](https://clang.llvm.org/docs/analyzer/user-docs/CommandLineUsage.html)
- [AddressSanitizer](https://github.com/google/sanitizers/wiki/AddressSanitizer)
- [Valgrind Memcheck manual](https://valgrind.org/docs/manual/mc-manual.html)
- [signal(7): SIGSEGV](https://man7.org/linux/man-pages/man7/signal.7.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [Empty Memory Fill with Zeros ?!](/programming/operating-system/memory-empty-zero-filling.md) — Why an operating system fills new free memory with values, and why that value is zero.
- [The OOM Killer: Who Gets Thrown Overboard, and Why So Late](/fields/system-administration/linux-memory-pressure/the-oom-killer.md) — How the kernel decides when it is out of memory and whom to kill, how oom_score_adj shields or sacrifices a process, and why userspace killers like systemd-oomd act earlier than the kernel.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
