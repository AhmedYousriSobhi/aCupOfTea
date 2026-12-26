# chains.py

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/system-administration/first-week-on-a-cluster/code/chains.py)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/system-administration/first-week-on-a-cluster/code/chains.py)

</div>

```python
import sys, time                                  # options, and a clock
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor


def chain_steps(piece):                           # one piece of the work
    first, last = piece                           # where it begins and ends
    steps = 0                                     # the total for this piece
    for n in range(first, last):                  # every number in the piece
        while n != 1:                             # until its chain reaches 1
            n = 3 * n + 1 if n % 2 else n // 2    # odd: 3n+1, even: half
            steps += 1                            # one more step
    return steps                                  # hand the total back


if __name__ == "__main__":                        # processes need this line
    how, workers = sys.argv[1], int(sys.argv[2])  # for example: threads 8
    pieces = [(i * 10_000 + 1, i * 10_000 + 10_001) for i in range(48)]
    start = time.perf_counter()                   # start the clock
    if how == "loop":                             # one piece after another
        totals = list(map(chain_steps, pieces))
    else:                                         # a pool of workers
        Pool = ThreadPoolExecutor if how == "threads" else ProcessPoolExecutor
        with Pool(workers) as pool:               # starts them, stops them
            totals = list(pool.map(chain_steps, pieces))
    print(f"{how} {workers}: {sum(totals)} steps, "
          f"{time.perf_counter() - start:.1f} s")
```
