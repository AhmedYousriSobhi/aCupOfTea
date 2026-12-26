# latency.c

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/parallelism-code/latency.c)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/parallelism-code/latency.c)

</div>

```c
/* latency.c - how long one load takes from each level of memory.
 *
 * Pointer chasing: each element holds the index of the next one, in a random
 * cycle, so every load depends on the one before (no ILP, no prefetching).
 * The time per load is the latency of wherever the data lives: L1, L2, L3 or
 * DRAM, depending on the array size. The array sits on 2 MiB huge pages where
 * the kernel allows it, so address translation (TLB misses) stays out of the numbers.
 *   gcc -O2 latency.c -o latency && ./run-pinned.sh ./latency
 */
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <sys/mman.h>

static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }

int main(void) {
  size_t sizes_kib[] = { 16, 256, 1024, 2048, 4096, 8192, 65536, 262144 };
  srand(1);
  for (int s = 0; s < 8; s++) {
    size_t n = sizes_kib[s] * 1024 / sizeof(size_t);
    size_t bytes = (n * sizeof(size_t) + (2u << 20) - 1) & ~(size_t)((2u << 20) - 1);
    size_t *next = aligned_alloc(2u << 20, bytes), *order = malloc(n * sizeof(size_t));
    madvise(next, bytes, MADV_HUGEPAGE);
    for (size_t i = 0; i < n; i++) order[i] = i;
    for (size_t i = n - 1; i > 0; i--) {                 /* random order */
      size_t j = ((size_t)rand() << 16 ^ rand()) % (i + 1), t = order[i]; order[i] = order[j]; order[j] = t;
    }
    for (size_t i = 0; i < n; i++) next[order[i]] = order[(i + 1) % n];   /* one big cycle */
    size_t p = 0, loads = 50000000;
    for (size_t i = 0; i < n; i++) p = next[p];          /* warm up */
    double t0 = now();
    for (size_t i = 0; i < loads; i++) p = next[p];
    double t = now() - t0;
    printf("%8zu KiB: %6.2f ns per load  (%zu)\n", sizes_kib[s], t / loads * 1e9, p & 1);
    free(next); free(order);
  }
  return 0;
}
```
