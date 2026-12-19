# node-fit.sh

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/slurm-smoke-tests/smoke-scripts/node-fit.sh)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/slurm-smoke-tests/smoke-scripts/node-fit.sh)

</div>

```bash
#!/usr/bin/env bash
# node-fit.sh NODENAME - run ON the node: does the hardware match what Slurm was told?
#   ./node-fit.sh node17
# Exit status: 0 = matches, 1 = a mismatch, 2 = could not read something.
# stop with an error if a variable is used before it is set
set -u
# the node name comes from the first argument (the usage message if missing)
node=${1:?usage: node-fit.sh NODENAME}
# what the hardware really is: slurmd -C prints it in slurm.conf format; keep line 1
hw=$(slurmd -C 2>/dev/null | head -1) || exit 2
# what the controller was told about this node (-o: one line)
conf=$(scontrol show node "$node" -o 2>/dev/null) || { echo "controller does not know node $node"; exit 2; }
# if either answer is empty we cannot judge: exit 2
[ -n "$hw" ] && [ -n "$conf" ] || exit 2

# get TEXT KEY: pull KEY=number out of TEXT (first match, number only)
get() { grep -o "$2=[0-9]*" <<<"$1" | head -1 | cut -d= -f2; }
# CPU count: real vs configured
hw_cpu=$(get "$hw" CPUs);        conf_cpu=$(get "$conf" CPUTot)
# memory in MB: real vs configured
hw_mem=$(get "$hw" RealMemory);  conf_mem=$(get "$conf" RealMemory)
# the node's current state word (IDLE, MIXED, DRAIN...)
state=$(grep -o ' State=[A-Z+*~#]*' <<<"$conf" | head -1 | cut -d= -f2)
# exit status; becomes 1 if any check fails
rc=0
# check 1: CPUs must match exactly
if [ "$hw_cpu" = "$conf_cpu" ]; then echo "PASS  cpus    hardware $hw_cpu, configured $conf_cpu"
else echo "FAIL  cpus    hardware $hw_cpu, configured $conf_cpu"; rc=1; fi
# check 2: configured memory may be below the real amount, never above
if [ "$conf_mem" -le "$hw_mem" ]; then echo "PASS  memory  hardware ${hw_mem} MB, configured ${conf_mem} MB"
else echo "FAIL  memory  hardware ${hw_mem} MB, configured ${conf_mem} MB (configured is more than the node has)"; rc=1; fi
# check 3: the node must be in a usable state
case "$state" in IDLE|MIXED|ALLOCATED) echo "PASS  state   $state";; *) echo "FAIL  state   $state"; rc=1;; esac
# 0 = all good, 1 = mismatch
exit $rc
```
