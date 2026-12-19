# slurm-snapshot.sh

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/slurm-smoke-tests/smoke-scripts/slurm-snapshot.sh)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/slurm-smoke-tests/smoke-scripts/slurm-snapshot.sh)

</div>

```bash
#!/usr/bin/env bash
# slurm-snapshot.sh DIR - save what a Slurm change could alter, as plain text, so diff can compare.
#   ./slurm-snapshot.sh /tmp/before ; (make the change) ; ./slurm-snapshot.sh /tmp/after ; diff -ru /tmp/before /tmp/after
# stop with an error if a variable is used before it is set
set -u
# d = the folder from the first argument (:? prints the usage and stops if missing); create it
d=${1:?usage: slurm-snapshot.sh DIR}; mkdir -p "$d"
# configuration the controller is actually running (minus the lines that change every second)
scontrol show config | grep -v -E '^Configuration data as of|^BOOT_TIME|^SLURM_CONF'  > "$d/config.txt"
# every partition, with its limits and defaults
scontrol show partition   > "$d/partitions.txt"
# one line per node (-o); sed deletes fields that change all the time (load, free memory, times);
# sort makes the order stable, so diff only shows real changes
scontrol show node -o | sed -E 's/ (CPULoad|FreeMem|AllocMem|LastBusyTime|BootTime|SlurmdStartTime|ResumeAfterTime|CfgTRES|AllocTRES|AllocCPUs)=[^ ]*//g' | sort > "$d/nodes.txt"
# all reservations (2>&1 keeps the "none" message in the file too)
scontrol show reservation > "$d/reservations.txt" 2>&1
# QOS table: -n no header, -P pipe-separated
sacctmgr -nP show qos  format=Name,Priority,Preempt,PreemptMode,GraceTime,Flags > "$d/qos.txt" 2>&1
# which accounts and users exist, with their limits; sorted for diff
sacctmgr -nP show assoc format=Account,User,Partition,QOS,DefaultQOS,GrpTRES,MaxJobs | sort > "$d/associations.txt" 2>&1
# how many jobs are running (R) or pending (PD): -h no header, %T = state, uniq -c counts
squeue -h -t R,PD -o '%T' | sort | uniq -c > "$d/queue-counts.txt"
# tell the user what was written
echo "snapshot saved in $d: $(ls "$d" | tr '\n' ' ')"
```
