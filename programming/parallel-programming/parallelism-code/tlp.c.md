# tlp.c

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/parallelism-code/tlp.c)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/parallelism-code/tlp.c)

</div>

```c
/* tlp.c - thread-level parallelism with OpenMP.
 *
 * Every thread runs the 256-bit version of peak.c (compute), then all threads
 * share one memory-bound loop: a[i] = b[i] + 3*c[i] over 3 arrays of 32 Mi
 * doubles (768 MiB, far bigger than any cache). Each thread prints the CPU it
 * landed on, so you can see the placement you asked for.
 *   gcc -O3 -march=native -fopenmp tlp.c -o tlp
 *   OMP_NUM_THREADS=4 OMP_PLACES=cores OMP_PROC_BIND=spread ./tlp
 * An optional argument sets the compute iterations (default 100000000, about
 * 0.2 s); a bigger one, e.g. ./tlp 2000000000, gives time to watch the clocks.
 */
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <omp.h>
#include <sched.h>

typedef double v __attribute__((vector_size(32)));
#define CH 16
#define N (32L * 1024 * 1024)

int main(int argc, char **argv) {
  int nt = omp_get_max_threads();
  long iters = argc > 1 ? atol(argv[1]) : 100000000;

  #pragma omp parallel
  {
    #pragma omp critical
    printf("   thread %d on cpu %d\n", omp_get_thread_num(), sched_getcpu());
  }

  double t0 = omp_get_wtime(), sink = 0;
  #pragma omp parallel reduction(+:sink)
  {
    v acc[CH], m, c;
    for (int k = 0; k < 4; k++) { m[k] = 0.999999; c[k] = 1e-7; }
    for (int j = 0; j < CH; j++) for (int k = 0; k < 4; k++) acc[j][k] = j + 1;
    for (long i = 0; i < iters; i++) {
      #pragma GCC unroll 16
      for (int j = 0; j < CH; j++) acc[j] = acc[j] * m + c;
    }
    for (int j = 0; j < CH; j++) for (int k = 0; k < 4; k++) sink += acc[j][k];
  }
  double t = omp_get_wtime() - t0;
  printf("threads %2d  compute: %7.1f GFLOP/s", nt, 2.0 * 4 * CH * iters * nt / t / 1e9);

  double *a = malloc(N * 8), *b = malloc(N * 8), *c = malloc(N * 8);
  #pragma omp parallel for
  for (long i = 0; i < N; i++) { a[i] = 0; b[i] = 1; c[i] = 2; }   /* first touch by the threads that will use it */
  double best = 1e9;
  for (int r = 0; r < 10; r++) {
    t0 = omp_get_wtime();
    #pragma omp parallel for
    for (long i = 0; i < N; i++) a[i] = b[i] + 3.0 * c[i];
    t = omp_get_wtime() - t0;
    if (t < best) best = t;
  }
  /* 3 arrays x 8 bytes per element, counted the way STREAM counts its Triad */
  printf("   memory triad: %6.1f GB/s   (sink %.1f %.1f)\n", 3.0 * 8 * N / best / 1e9, sink, a[7]);
  return 0;
}
```
