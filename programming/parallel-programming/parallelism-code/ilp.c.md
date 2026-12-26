# ilp.c

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/parallelism-code/ilp.c)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/parallelism-code/ilp.c)

</div>

```c
/* ilp.c - instruction-level parallelism.
 *
 * The same 4096 additions, done with 1, 2, 4 or 8 independent running sums.
 * One sum is one dependency chain: each add waits for the previous result.
 * More sums give the core independent adds it can run at the same time.
 * The 4096 doubles (32 KiB) stay in the L1 data cache, so memory is not the limit.
 *
 * Build without vectorizing, so this measures ILP alone:
 *   gcc -O2 -fno-tree-vectorize ilp.c -o ilp
 */
#include <stdio.h>
#include <time.h>

#define N 4096
#define REPS 200000

static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }

double x[N];

__attribute__((noinline)) double sum1(void) { double s = 0; for (int i = 0; i < N; i++) s += x[i]; return s; }
__attribute__((noinline)) double sum2(void) { double a = 0, b = 0; for (int i = 0; i < N; i += 2) { a += x[i]; b += x[i+1]; } return a + b; }
__attribute__((noinline)) double sum4(void) { double a = 0, b = 0, c = 0, d = 0;
  for (int i = 0; i < N; i += 4) { a += x[i]; b += x[i+1]; c += x[i+2]; d += x[i+3]; } return a + b + c + d; }
__attribute__((noinline)) double sum8(void) { double a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0;
  for (int i = 0; i < N; i += 8) { a += x[i]; b += x[i+1]; c += x[i+2]; d += x[i+3];
                                   e += x[i+4]; f += x[i+5]; g += x[i+6]; h += x[i+7]; }
  return a + b + c + d + e + f + g + h; }

int main(void) {
  for (int i = 0; i < N; i++) x[i] = 1.0 / (i + 1);
  double (*fn[])(void) = { sum1, sum2, sum4, sum8 };
  int chains[] = { 1, 2, 4, 8 };
  volatile double sink;
  for (int f = 0; f < 4; f++) {
    sink = fn[f]();                       /* warm up: page in, caches loaded */
    double t0 = now();
    for (int r = 0; r < REPS; r++) sink = fn[f]();
    double t = now() - t0;
    printf("%d chain(s): %.3f ns per addition\n", chains[f], t / ((double)N * REPS) * 1e9);
  }
  return 0;
}
```
