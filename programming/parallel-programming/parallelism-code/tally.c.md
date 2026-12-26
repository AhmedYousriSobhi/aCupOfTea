# tally.c

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/parallelism-code/tally.c)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/parallelism-code/tally.c)

</div>

```c
/* tally.c - one counting loop, shared between threads in six ways.
 *
 * The loop asks a question about every number below N and counts the yeses.
 * JOB 1 is light: is i divisible by 3?   24,000,000 numbers,  8,000,000 yes.
 * JOB 2 is heavy: is i a prime number?    2,000,000 numbers,    148,933 yes.
 * HOW picks where the count lives, SCHED how the numbers are handed out:
 *   gcc -O2 -fopenmp -DJOB=1 -DHOW=0 -DSCHED=static tally.c -o tally
 *   OMP_NUM_THREADS=8 OMP_PLACES=cores OMP_PROC_BIND=spread ./tally
 * It prints the count, the seconds, then how long each thread was busy (ms).
 * ./tally 6 does the whole thing 6 times and prints 6 lines.
 */
#include <stdio.h>
#include <stdlib.h>
#include <omp.h>

#ifndef JOB
#define JOB 1                      /* 1 = light, 2 = heavy */
#endif
#ifndef HOW
#define HOW 0                      /* 0 to 5, see the loop below */
#endif
#ifndef SCHED
#define SCHED static               /* static | dynamic,1 | dynamic,1000 | guided */
#endif

#if JOB == 1
#define N 24000000L
/* one division: every number costs the same */
static inline int hit(long i) { return i % 3 == 0; }
#else
#define N 2000000L
/* trial division: a big prime costs far more than a small even number */
static inline int hit(long i) {
  if (i < 2) return 0;
  for (long d = 2; d * d <= i; d++)
    if (i % d == 0) return 0;      /* found a divisor: not a prime */
  return 1;
}
#endif

/* one counter per thread, side by side: 8 of them share a 64-byte cache line */
long near[64] __attribute__((aligned(64)));
/* the same counters, each alone on its own cache line */
struct { long n; char gap[56]; } far[64] __attribute__((aligned(64)));
/* how long each thread worked, in seconds */
double busy[64];

static void tally(void) {
  long count = 0;                  /* the shared answer */
  int nt = 1;                      /* threads we really got */
  for (int k = 0; k < 64; k++) near[k] = far[k].n = 0;   /* a clean start */
  double t0 = omp_get_wtime();     /* start the clock */

#if HOW == 5
  #pragma omp parallel reduction(+:count)   /* a private count each, summed at the end */
#else
  #pragma omp parallel                      /* everybody shares one count */
#endif
  {
    int me = omp_get_thread_num();          /* who am I? */
    double t = omp_get_wtime();             /* my own stopwatch */
    #pragma omp single
    nt = omp_get_num_threads();

    #pragma omp for schedule(SCHED) nowait  /* hand out the numbers */
    for (long i = 0; i < N; i++) {
      if (hit(i)) {
#if HOW == 0 || HOW == 5
        count++;                            /* HOW 0: nobody protects it */
#elif HOW == 1
        #pragma omp critical
        count++;                            /* one thread at a time, by lock */
#elif HOW == 2
        #pragma omp atomic
        count++;                            /* one thread at a time, by the CPU */
#elif HOW == 3
        near[me]++;                         /* my own counter, close to yours */
#elif HOW == 4
        far[me].n++;                        /* my own counter, on its own line */
#endif
      }
    }
    busy[me] = omp_get_wtime() - t;         /* my part is done */
  }

  /* add up the per-thread counters, if this version used them */
  for (int k = 0; k < nt; k++) count += near[k] + far[k].n;
  double secs = omp_get_wtime() - t0;       /* stop the clock */

  printf("%ld %.5f", count, secs);
  for (int k = 0; k < nt; k++) printf(" %.2f", busy[k] * 1e3);
  printf("\n");
}

int main(int argc, char **argv) {
  int times = argc > 1 ? atoi(argv[1]) : 1;   /* how often to repeat */
  while (times-- > 0) tally();
  return 0;
}
```
