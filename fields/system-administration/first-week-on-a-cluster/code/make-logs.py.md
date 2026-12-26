# make-logs.py

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/system-administration/first-week-on-a-cluster/code/make-logs.py)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/system-administration/first-week-on-a-cluster/code/make-logs.py)

</div>

```python
"""Write 200 made-up job logs, the same ones every time."""
import pathlib, random

rng = random.Random(11)                       # fixed seed: same logs every run
out = pathlib.Path("logs"); out.mkdir(exist_ok=True)
# how each run ends: 177 finish, 14 write an error, 9 just stop
fates = ["ok"] * 177 + ["mesh"] * 8 + ["disk"] * 4 + ["nan"] * 2 + ["silent"] * 9
rng.shuffle(fates)                            # spread them over the 200 runs
for run, fate in enumerate(fates, start=1):
    node = f"node{rng.randint(1, 8):02d}"     # where the run landed
    if fate == "silent":                      # the silent ones share two nodes
        node = rng.choice(["node03", "node03", "node03", "node07"])
    lines = [f"run {run:03d} on {node}", "reading input.dat"]
    last = 5 if fate == "ok" else rng.randint(1, 4)      # how far it got
    for step in range(1, last + 1):           # one line per step
        lines.append(f"step {step} of 5, residual {10 ** -step:.0e}")
        if rng.random() < 0.3:                # noise that looks like trouble
            lines.append("warning: 0 errors in halo check")
    if fate == "ok":
        lines.append(f"finished in {rng.gauss(410, 45):.0f} s")
    if fate == "mesh":
        lines.append(f"ERROR: cell {rng.randint(1000, 9999)} has negative volume")
    if fate == "disk":
        lines.append("ERROR: No space left on device")
    if fate == "nan":
        lines.append("ERROR: residual is nan")
    (out / f"run-{run:03d}.log").write_text("\n".join(lines) + "\n")
```
