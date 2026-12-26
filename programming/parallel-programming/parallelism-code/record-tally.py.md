# record-tally.py

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/parallelism-code/record-tally.py)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/parallelism-code/record-tally.py)

</div>

```python
#!/usr/bin/env python3
"""record-tally.py - build every version of tally.c, run each one, write what happened.

2 jobs x 6 ways to count x 4 schedules x 2 compiler flags x 5 thread counts = 480 programs.
The whole set is recorded in ROUNDS rounds, each in a new shuffled order. A program runs 6 times
in one process; the first is a warm-up, the other 5 are the recordings. For every program the
round is kept in which the rest of the machine was quietest, whatever the times turned out to be.
The result is a JavaScript file, because the lab page may load scripts but not fetch data:
  ./record-tally.py ../labs/tally-data.js
"""
import itertools, json, os, random, resource, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
SCHEDS = ["static", "dynamic,1", "dynamic,1000", "guided"]   # how the numbers are handed out
OPTS = ["-O0", "-O2"]                                        # compiler flags
THREADS = [1, 2, 4, 8, 16]
ROUNDS = 3
TICK = os.sysconf("SC_CLK_TCK")


def machine():
    """(busy, total) CPU seconds of the whole machine since boot"""
    v = [int(x) / TICK for x in open("/proc/stat").readline().split()[1:9]]
    return sum(v) - v[3] - v[4], sum(v)


def mine():
    """CPU seconds used by the programs this script started"""
    r = resource.getrusage(resource.RUSAGE_CHILDREN)
    return r.ru_utime + r.ru_stime


def record(binary, n):
    """run one program 6 times; return (share of the machine others used, 5 recordings)"""
    env = dict(os.environ, OMP_NUM_THREADS=str(n), OMP_PLACES="cores", OMP_PROC_BIND="spread")
    (b0, t0), m0 = machine(), mine()
    text = subprocess.run([binary, "6"], env=env, capture_output=True, text=True, check=True).stdout
    (b1, t1), m1 = machine(), mine()
    others = max(0.0, (b1 - b0) - (m1 - m0)) / max(t1 - t0, 1e-9)
    rows = [line.split() for line in text.splitlines()][1:]
    return others, [(int(r[0]), float(r[1]), [float(x) for x in r[2:]]) for r in rows]


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else "tally-data.js"
    random.seed(1)
    keys = list(itertools.product((1, 2), range(6), range(4), range(2)))
    best = {}
    with tempfile.TemporaryDirectory() as tmp:
        for j, h, s, o in keys:      # one binary per version
            subprocess.run(["gcc", OPTS[o], "-fopenmp", f"-DJOB={j}", f"-DHOW={h}", f"-DSCHED={SCHEDS[s]}",
                            os.path.join(HERE, "tally.c"), "-o", f"{tmp}/t{j}{h}{s}{o}"], check=True)
        for rnd in range(ROUNDS):
            todo = [(k, n) for k in keys for n in THREADS]
            random.shuffle(todo)
            for (j, h, s, o), n in todo:
                got, key = record(f"{tmp}/t{j}{h}{s}{o}", n), (f"{j}{h}{s}{o}", n)
                if key not in best or got[0] < best[key][0]:
                    best[key] = got
            loads = sorted(v[0] for v in best.values())
            print(f"round {rnd + 1}: others used {loads[len(loads) // 2]:.0%} of the machine (median of the kept runs), {loads[-1]:.0%} at worst", flush=True)
    with open(out, "w") as f:
        f.write("// Written by parallelism-code/record-tally.py: do not edit. Key: job, how, schedule, flag - threads.\n")
        f.write("// r = recordings [count, ms], b = busy ms of each thread in the median recording.\n")
        rows = []
        for (k, n), (_, runs) in sorted(best.items()):
            mid = sorted(runs, key=lambda r: r[1])[len(runs) // 2]
            rows.append(f'"{k}-{n}":' + json.dumps({"r": [[r[0], round(r[1] * 1e3, 2)] for r in runs], "b": mid[2]}, separators=(",", ":")))
        f.write("window.TALLY = {\n" + ",\n".join(rows) + "\n};\n")


main()
```
