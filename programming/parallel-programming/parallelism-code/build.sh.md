# build.sh

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/parallelism-code/build.sh)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/parallelism-code/build.sh)

</div>

```bash
#!/usr/bin/env bash
# build.sh - compile every experiment of the parallelism pages.
# Needs gcc with OpenMP (on Ubuntu: sudo apt install build-essential).
set -euo pipefail
cd "$(dirname "$0")"
gcc -O2 -fno-tree-vectorize ilp.c -o ilp
gcc -O2 -fno-tree-vectorize daxpy.c -o daxpy_scalar
gcc -O3 -mavx2 -mfma daxpy.c -o daxpy_avx2
gcc -O2 -march=native -ffp-contract=fast -fno-tree-vectorize -fno-tree-slp-vectorize -DVW=8 peak.c -o peak64
gcc -O2 -march=native -ffp-contract=fast -DVW=16 peak.c -o peak128
gcc -O2 -march=native -ffp-contract=fast -DVW=32 peak.c -o peak256
gcc -O3 -march=native -fopenmp tlp.c -o tlp
gcc -O2 latency.c -o latency
# the unprotected counter; tally.c lists the other versions, record-tally.py builds them all
gcc -O2 -fopenmp tally.c -o tally
# AVX-512 builds only where the CPU has it (lscpu shows avx512f)
if grep -qw avx512f /proc/cpuinfo; then
  gcc -O3 -march=native -mprefer-vector-width=512 daxpy.c -o daxpy_avx512
  gcc -O2 -march=native -ffp-contract=fast -DVW=64 peak.c -o peak512
else
  echo "no avx512f on this CPU: skipping daxpy_avx512 and peak512"
fi
echo "built: $(ls ilp daxpy_* peak[0-9]* tlp latency tally | tr '\n' ' ')"
```
