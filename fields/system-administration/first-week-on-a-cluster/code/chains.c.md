# chains.c

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/system-administration/first-week-on-a-cluster/code/chains.c)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/system-administration/first-week-on-a-cluster/code/chains.c)

</div>

```c
// chains.c: add up the Collatz chains of every number up to n, with threads
#define _GNU_SOURCE
#include <omp.h>                               // threads
#include <sched.h>                             // which CPUs may I use?
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    long n = 60000000, steps = 0;              // how far, and the total
    double start = omp_get_wtime();            // start the clock
    #pragma omp parallel for schedule(dynamic, 10000) reduction(+:steps)
    for (long i = 1; i <= n; i++)              // every number up to n
        for (long x = i; x != 1; steps++)      // until its chain reaches 1
            x = x % 2 ? 3 * x + 1 : x / 2;     // odd: 3x+1, even: half
    cpu_set_t mine;                            // the CPUs I was given
    sched_getaffinity(0, sizeof mine, &mine);
    char *task = getenv("SLURM_PROCID");       // which copy of me is this?
    printf("copy %s: %d threads on %d CPUs, %ld steps, %.1f s\n",
           task ? task : "-", omp_get_max_threads(), CPU_COUNT(&mine),
           steps, omp_get_wtime() - start);
}
```
