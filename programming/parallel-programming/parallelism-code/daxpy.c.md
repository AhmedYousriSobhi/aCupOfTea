# daxpy.c

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/parallelism-code/daxpy.c)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/parallelism-code/daxpy.c)

</div>

```c
/* daxpy.c - data-level parallelism (SIMD).
 *
 * y[i] = a*x[i] + y[i] over 2048 doubles. x and y together are 32 KiB, so
 * both stay in the L1 data cache. Build it three ways and compare:
 *   gcc -O2 -fno-tree-vectorize daxpy.c -o daxpy_scalar           one double per instruction
 *   gcc -O3 -mavx2 -mfma daxpy.c -o daxpy_avx2                    4 doubles (256-bit ymm)
 *   gcc -O3 -march=native -mprefer-vector-width=512 daxpy.c -o daxpy_avx512   8 doubles (512-bit zmm)
 * Then look at the instructions: objdump -d daxpy_avx2 | grep vfmadd
 */
#include <stdio.h>
#include <time.h>

#define N 2048
#define REPS 400000

static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }

double x[N] __attribute__((aligned(64))), y[N] __attribute__((aligned(64)));

__attribute__((noinline)) void daxpy(double a) { for (int i = 0; i < N; i++) y[i] = a * x[i] + y[i]; }

int main(void) {
  for (int i = 0; i < N; i++) { x[i] = 1.0; y[i] = 0.0; }
  daxpy(1e-9);
  double t0 = now();
  for (int r = 0; r < REPS; r++) daxpy(1e-9);
  double t = now() - t0;
  printf("%.3f ns per element, %.2f GFLOP/s (2 FLOPs per element)\n",
         t / ((double)N * REPS) * 1e9, 2.0 * N * REPS / t / 1e9);
  return 0;
}
```
