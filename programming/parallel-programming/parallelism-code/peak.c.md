# peak.c

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/parallelism-code/peak.c)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/parallelism-code/peak.c)

</div>

```c
/* peak.c - the most FP64 work one core can do.
 *
 * 16 independent FMA chains, all in registers: no memory traffic, no dependency
 * stalls. Only the vector width changes between builds (VW = bytes per vector):
 *   gcc -O2 -march=native -ffp-contract=fast -fno-tree-vectorize -fno-tree-slp-vectorize -DVW=8 peak.c -o peak64
 *   gcc -O2 -march=native -ffp-contract=fast -DVW=16 peak.c -o peak128
 *   gcc -O2 -march=native -ffp-contract=fast -DVW=32 peak.c -o peak256
 *   gcc -O2 -march=native -ffp-contract=fast -DVW=64 peak.c -o peak512
 * -ffp-contract=fast lets GCC fuse acc*m + c into one FMA instruction.
 */
#include <stdio.h>
#include <time.h>

#ifndef VW
#define VW 32
#endif
#if VW == 8
typedef double v;                          /* one double: scalar FMA (vfmadd...sd) */
#define E(a, k) (a)
#else
typedef double v __attribute__((vector_size(VW)));
#define E(a, k) (a)[k]
#endif
#define L (VW / 8)                         /* doubles per vector */
#define CH 16                              /* independent chains */

static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }

int main(void) {
  v acc[CH], m, c;
  for (int k = 0; k < L; k++) { E(m, k) = 0.999999; E(c, k) = 1e-7; }
  for (int j = 0; j < CH; j++) for (int k = 0; k < L; k++) E(acc[j], k) = j + 1;
  long iters = 200000000;
  double t0 = now();
  for (long i = 0; i < iters; i++) {
    #pragma GCC unroll 16
    for (int j = 0; j < CH; j++) acc[j] = acc[j] * m + c;
  }
  double t = now() - t0, s = 0;
  for (int j = 0; j < CH; j++) for (int k = 0; k < L; k++) s += E(acc[j], k);
  printf("vector width %d bits: %.2f GFLOP/s on one core (checksum %.3f)\n", VW * 8, 2.0 * L * CH * iters / t / 1e9, s);
  return 0;
}
```
