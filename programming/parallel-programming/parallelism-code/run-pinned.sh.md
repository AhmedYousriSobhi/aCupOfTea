# run-pinned.sh

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/parallelism-code/run-pinned.sh)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/parallelism-code/run-pinned.sh)

</div>

```bash
#!/usr/bin/env bash
# run-pinned.sh - run a program pinned to one CPU and report that CPU's clock.
#   ./run-pinned.sh ./ilp            (pins to CPU 2)
#   CPU=5 ./run-pinned.sh ./peak256
# The clock is sampled from cpufreq every 0.1 s: a rough median, not a cycle count.
cpu=${CPU:-2}
f=/sys/devices/system/cpu/cpu$cpu/cpufreq/scaling_cur_freq
taskset -c "$cpu" "$@" &
pid=$!
samples=()
while kill -0 "$pid" 2>/dev/null; do
  [ -r "$f" ] && samples+=("$(cat "$f")")
  sleep 0.1
done
wait "$pid"; rc=$?
if [ ${#samples[@]} -gt 0 ]; then
  printf '%s\n' "${samples[@]}" | sort -n | awk -v c="$cpu" -v rc="$rc" \
    '{a[NR]=$1} END {printf "   [cpu%s clock median %.2f GHz over %d samples, exit %s]\n", c, a[int((NR+1)/2)]/1e6, NR, rc}'
fi
exit "$rc"
```
