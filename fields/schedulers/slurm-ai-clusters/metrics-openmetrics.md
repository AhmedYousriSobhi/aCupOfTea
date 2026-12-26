
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-ai-clusters/">Slurm for AI Clusters</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-ai-clusters/metrics-openmetrics">📍 Find in the palace</a></nav>

# Slurm Metrics Without an Exporter: OpenMetrics into VictoriaMetrics

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 9 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/monitoring">monitoring</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a> <a class="chip" href="#/.docs/generated/explore/tags/victoriametrics">victoriametrics</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [A Single Node You Can Trust: Installing VictoriaMetrics Properly](/fields/devops/victoriametrics/single-node-in-ten-minutes.md), [MetricsQL Surprises and Alerts You Can Test](/fields/devops/victoriametrics/metricsql-and-vmalert.md)

</div>


> **Part 5 of [Slurm for AI Clusters](/fields/schedulers/slurm-ai-clusters/README.md)** Since 25.11, `slurmctld` can serve its own metrics over HTTP. By the end you'll scrape them into VictoriaMetrics, read the two numbers that explained a half-empty cluster, and have a unit-tested alert that survives the metric change in 26.11.

---

## Idle CPUs, pending jobs

![Terminal panel. The dashboard shows a third of the CPUs idle while jobs are pending with reason Resources. sinfo says every node is mixed. The cluster looks half empty, yet jobs wait.](images/mt1-dash.svg ':class=story-sketch')

The cluster dashboard shows a third of the CPUs idle. The queue has jobs pending with reason `Resources`. 

![Terminal panel. A user writes that the cluster is half empty and their one-CPU job cannot start. Users send two screenshots side by side.](images/mt1-users.svg ':class=story-sketch')

Users send screenshots of both side by side: "the cluster is half empty and my 1-CPU job can't start". Dana, the admin, checks `sinfo`: every node is `mix`, nothing is down or drained. The scheduler isn't broken. Something else is full.

> [!NOTE]
> Lab: Slurm **26.05.6** built from source on `s26a`–`s26c` (2 CPUs and `RealMemory=1000` each). VictoriaMetrics **v1.156.0** single-node, and `vmalert-tool` from the same release, as set up in the [VictoriaMetrics series](/fields/devops/victoriametrics/README.md). 23.11 doesn't have these endpoints; for older Slurm you need an external exporter.

How do you turn the metrics on?

---

## Turning it on

![Terminal strip. One line, MetricsType metrics/openmetrics, makes slurmctld serve metrics on its own port: jobs, nodes, partitions, jobs-users-accts and scheduler. No exporter process.](images/mt-on.svg)

<details class="callout note hint">
<summary>Quick hint: What is OpenMetrics?</summary>

A plain-text format for publishing counters and gauges over HTTP, so a monitoring system can fetch them on a timer. Fetching them is called scraping.

</details>

One line in `slurm.conf`, then restart `slurmctld`:

```text
MetricsType=metrics/openmetrics
```

The metrics are served by `slurmctld` itself, on its normal port (default 6817). No exporter process, no extra port:

```text
# fetch the metrics page of slurmctld (-s: no progress bar)
$ curl -s http://s26a:6817/metrics
slurmctld index of metrics endpoints:
  '/metrics/jobs': get job metrics
  '/metrics/nodes': get node metrics
  '/metrics/partitions': get partition metrics
  '/metrics/jobs-users-accts': get user and account jobs metrics
  '/metrics/scheduler': get scheduler metrics
```

A sample from each:

```text
slurm_jobs_pending 1
slurm_node_cpus_idle{node="s26a"} 1
slurm_nodes_drain 0
slurm_partition_jobs{partition="all"} 0
slurm_bf_cycle_cnt 0
```

Then scrape them.

---

## Scraping it

![Terminal strip. One scrape job per endpoint, all pointing at the controller: jobs, nodes and scheduler. Skip jobs-users-accts, whose per-user series are unbounded.](images/mt-scrape.svg)

<details class="callout note hint">
<summary>Quick hint: What is VictoriaMetrics?</summary>

A database for numbers over time. It scrapes the metrics, stores them, and serves them to graphs and alerts.

</details>

`metrics_path` is one per scrape job, so one job per endpoint, all pointing at the controller:

```yaml
# scrape.yml for victoria-metrics -promscrape.config=scrape.yml
scrape_configs:
  - job_name: slurm-jobs            # a label for this group of metrics
    metrics_path: /metrics/jobs     # slurmctld's URL for job metrics
    static_configs:
      - targets: ['s26a:6817']      # host:port of slurmctld to poll
  - job_name: slurm-nodes
    metrics_path: /metrics/nodes    # same server, node metrics
    static_configs:
      - targets: ['s26a:6817']
  - job_name: slurm-scheduler
    metrics_path: /metrics/scheduler
    static_configs:
      - targets: ['s26a:6817']
```

```text
up{job="slurm-jobs"} 1
up{job="slurm-nodes"} 1
up{job="slurm-scheduler"} 1
count({__name__=~"slurm_.*"}) 146
```

146 series for three nodes. We left out `/metrics/jobs-users-accts` on purpose: the Slurm docs warn that per-user and per-account endpoints are "unbounded entities" that can "dramatically increase the amount of data stored". Add it only with a plan for its cardinality. The same docs note that every scrape takes locks inside `slurmctld`, so don't scrape it every second; the default 30 s or slower is fine.

Two numbers explained the idle CPUs.

---

## The two numbers that explained it

![Terminal strip. Each node has one idle CPU but its memory is fully allocated, 1000 of 1000, because by default a one-CPU job gets all of the node's memory. Setting DefMemPerCPU to 400 lets all three jobs run.](images/mt-two.svg)

We reproduced the dashboard: a 2-node job (1 [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") per node) and a 1-CPU job, then one more 1-CPU job. The last one pended with `Resources` while `slurm_node_cpus_idle` said each node had a free CPU. The node metrics, side by side:

```text
slurm_node_cpus_idle{node="s26a"} 1
slurm_node_cpus_idle{node="s26b"} 1
slurm_node_cpus_idle{node="s26c"} 1
slurm_node_memory_alloc_bytes{node="s26a"} 1000
slurm_node_memory_alloc_bytes{node="s26b"} 1000
slurm_node_memory_alloc_bytes{node="s26c"} 1000
slurm_node_memory_bytes{node="s26a"} 1000
```

CPUs free, memory **fully allocated**. Each 1-CPU job had been given all of its node's memory. That's the default: with memory as a consumable resource (`CR_Core_Memory`) and no `DefMemPerCPU`, `DefMemPerGPU` or `DefMemPerNode`, a job that doesn't ask for memory gets the whole node's. `slurm.conf(5)` says `DefMemPerNode`'s default is `0 (unlimited)`, and the lab showed it:

```text
# the running config, keeping only the default-memory settings
$ scontrol show config | grep DefMemPer
DefMemPerNode           = UNLIMITED
```

The fix is a default per CPU:

```text
DefMemPerCPU=400
```

After `scontrol reconfigure`, resubmitting the same three jobs (jobs already running keep their old allocation):

```text
JOBID CPUS MIN_MEMORY STATE NODELIST(REASON)
12 2 400M RUNNING s26a,s26b
13 1 400M RUNNING s26a
14 1 400M RUNNING s26b
slurm_node_cpus_idle{node="s26a"} 0
slurm_node_memory_alloc_bytes{node="s26a"} 800
```

All three running, `s26c` left completely free for a bigger job. Pick the value from your nodes: `RealMemory` divided by CPUs (or by GPUs, for `DefMemPerGPU` on [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") partitions), minus some room for the OS.

A trap hides in the units: `_bytes` that are MiB.

---

## _bytes that are MiB

![Terminal strip. In 26.05 the node memory metrics are named bytes but hold MiB. In 26.11 they are really bytes, a factor of 1,048,576. Write rules as ratios of two metrics, which have no unit and are right on both.](images/mt-mib.svg)

<details class="callout note hint">
<summary>Quick hint: What is a MiB?</summary>

A mebibyte: 1,048,576 bytes. Slurm's `RealMemory` is counted in MiB, which is why a node set to 1000 reports 1000 here.

</details>

Look at that sample again: `slurm_node_memory_bytes 1000`, on a node configured with `RealMemory=1000`, which is in MiB. In 26.05 the node memory metrics carry a `_bytes` name and a MiB value. `slurm_node_memory_free_bytes` read `4911`, the container host's free memory in MiB.

The 26.11 release notes fix it: "Report node memory metrics in bytes in the openmetrics endpoint. They were in MiB." So on the upgrade from 26.05 to 26.11, every node memory series jumps by a factor of 1,048,576.

A dashboard that shows them as "GB" by dividing by 1024 is wrong before the upgrade and wrong in a different way after. An alert like `slurm_node_memory_free_bytes < 1024` (meant as "less than 1 GiB free") fires on every node before 26.11 and never after.

Rule of thumb: **write rules as ratios of two memory metrics.** A ratio has no unit, so it's right on both versions. The alert below does that.

With that known, here is an alert, and the bug its test caught.

---

## An alert, and the bug its test caught

![Terminal strip. The alert SlurmStrandedCPUs fires on idle CPUs on a node whose memory is fully allocated. The and operator returns the left side, so the value was memory until the unit test caught it and the sides were swapped.](images/mt-alert.svg)

The pattern from the story, as a rule: idle CPUs on a node whose memory is fully allocated.

```yaml
# slurm-rules.yml
groups:
  - name: slurm-capacity            # a named set of rules
    rules:
      - alert: SlurmStrandedCPUs    # the alert's name
        # Left side sets $value: idle CPUs on a node whose memory is fully allocated.
        expr: (slurm_node_cpus_idle > 0) and (slurm_node_memory_alloc_bytes >= slurm_node_memory_bytes)
        for: 15m                    # must stay true 15 minutes before it fires
        labels: {severity: warning} # tags used for routing
        annotations:                # text shown in the notification
          summary: "{{ $labels.node }}: {{ $value }} CPUs idle, memory fully allocated"
```

And a unit test for `vmalert-tool`, with one node in the trap and one fixed:

```yaml
# slurm-rules.test.yml
rule_files: [slurm-rules.yml]     # the rules under test
evaluation_interval: 1m           # how often rules are checked
tests:
  - interval: 1m                  # spacing of the fake samples below
    input_series:                 # made-up data, one series per line
      - series: 'slurm_node_memory_bytes{node="s26a"}'
        values: '1000x30'           # 1000, repeated 30 times (30 minutes)
      - series: 'slurm_node_memory_alloc_bytes{node="s26a"}'
        values: '1000x30'           # all memory allocated...
      - series: 'slurm_node_cpus_idle{node="s26a"}'
        values: '1x30'              # ...yet one CPU idle: the alert case
      - series: 'slurm_node_memory_bytes{node="s26b"}'
        values: '1000x30'
      - series: 'slurm_node_memory_alloc_bytes{node="s26b"}'
        values: '800x30'            # s26b: memory not full, so no alert
      - series: 'slurm_node_cpus_idle{node="s26b"}'
        values: '0x30'
    alert_rule_test:                # what we expect to see, and when
      - eval_time: 10m              # after 10 min the 15-min wait isn't over
        groupname: slurm-capacity
        alertname: SlurmStrandedCPUs
        exp_alerts: []              # expect: nothing firing yet
      - eval_time: 20m              # after 20 min it has fired
        groupname: slurm-capacity
        alertname: SlurmStrandedCPUs
        exp_alerts:
          - exp_labels: {node: s26a, severity: warning}
            exp_annotations: {summary: "s26a: 1 CPUs idle, memory fully allocated"}
```

```bash
# run the tests: feeds the fake series to the rules, compares with the expectations
vmalert-tool unittest --files slurm-rules.test.yml
```

```text
Unit Testing:  slurm-rules.test.yml
SUCCESS
```

That's the second version of the rule. The first had the two sides of `and` the other way round, and the test failed:

```text
Annotations:{summary="s26a: 1000 CPUs idle, memory fully allocated"}
```

`and` returns the **left** side's samples, so `$value` was the memory, not the CPU count. Swapping the sides fixed it. To check the test can fail, we changed `for: 15m` to `for: 25m`: `got:[]` at 20 minutes, `FAILED`.

On the live data, the expression returned all three nodes at the minute of the trap, and nothing after the fix.

And a note on who can read all this.

---

## Who can read it

![Terminal list. With nothing set the metrics are open to anyone who can reach port 6817. PrivateData limits them to SlurmUser and root. MetricsAuthUsers limits them to listed users with a JWT. The metrics reveal job patterns and user activity.](images/mt-who.svg)

In our lab, `curl` with no credentials got HTTP 200 from every endpoint. That's the default. From the Slurm metrics guide: "By default, metrics endpoints do not require authentication. They are either accessible to everyone or to no one (with the exceptions of SlurmUser and root), depending on whether PrivateData is set."

| Setting | Effect |
| --- | --- |
| Nothing | Open to anyone who can reach port 6817 |
| `PrivateData` set | Closed except to SlurmUser and root, unless `MetricsParameters=ignore_private_data` |
| `MetricsAuthUsers=<users>` | Only those users (plus SlurmUser and root), with a JWT; overrides the other two |

The guide also points out that the metrics reveal job patterns and user activity. Port 6817 has to be reachable by every node and every client anyway, so a firewall rule doesn't fix it; decide who may read the metrics, and set `MetricsAuthUsers` for the scraper's user if the answer isn't "everyone".

Back to the half-empty cluster.

---

## Version notes

The drills were run again on Slurm 26.05.6, the version of the lab above, on a throwaway cluster of three nodes (8 CPUs and `RealMemory=4096` each) with accounting on. That cluster is scraped by Prometheus, not VictoriaMetrics, one scrape job per endpoint, and `up` was 1 for all of them.

What came out the same: `curl http://<controller>:6817/metrics` printed the same index of five endpoints, and every endpoint answered `200` with no credentials (`PrivateData = none`, no `MetricsAuthUsers`). The trap reproduced: three 1-CPU jobs without `--mem`, one per node, then a fourth. The fourth pended on `Resources` while every node was `mixed` with 7 CPUs idle and `slurm_node_memory_alloc_bytes` equal to `slurm_node_memory_bytes` (4096 and 4096, the node's `RealMemory` in MiB, so `_bytes` held MiB). With a default of 400 MB per CPU, the same jobs got `400M` each and all four ran. The `SlurmStrandedCPUs` expression returned all three nodes while they were stranded, with the idle-CPU count as the value, and nothing after the jobs ended.

The unit test was run with `promtool test rules` 2.53.0, not `vmalert-tool`. The rule and the test file passed once the `groupname` lines were removed: `promtool` refuses that key (`field groupname not found`) and only `vmalert-tool` accepts it. The two failures behave as described above: with the sides of `and` swapped the summary reads `1000 CPUs idle`, and with `for: 25m` the result is `got:[]`.

Two limits. The default was set on the partition at runtime (`scontrol update partitionname=cpu DefMemPerCPU=400`), not in `slurm.conf`, because that cluster's config is generated: `scontrol reconfigure` reset it, and `scontrol show config` still printed `DefMemPerNode = UNLIMITED`. So the cluster-wide setting was not tested. Not run at all: `PrivateData` and `MetricsAuthUsers`, VictoriaMetrics and `vmalert-tool`, Alertmanager, and the 26.11 change from MiB to bytes (26.11 was not available).

**A second run on 26.05.5 closed two of those gaps.**

- **The cluster-wide default.** With `DefMemPerCPU=400` in `slurm.conf` itself (the lines went in through the cluster's extra-lines file, and `scontrol show config` printed `DefMemPerCPU = 400`), four 1-CPU jobs without `--mem` all started, each with `mem=400M` in `TRES`. `slurm_node_memory_alloc_bytes` for the busy node read 1600 against `slurm_node_memory_bytes` 4096, so the stranding is gone with the setting in the file, not only on the partition.
- **`MetricsAuthUsers` alone does nothing useful on 26.05.5.** With `MetricsAuthUsers=laila` set, every endpoint, the index included, answered `401` with no credentials, and also `401` ("Invalid authentication credential") when `laila` presented a valid token from `scontrol token`, in both header forms tried (`X-SLURM-USER-NAME` plus `X-SLURM-USER-TOKEN`, and `Authorization: Bearer`). With `SlurmctldHttpAuthParameters=jwt_key=<the same key file as AuthAltParameters>` added, the result became the one the guide describes: no credentials `401`, `laila` with her token `200` (the `nodes` endpoint returned its `slurm_` lines), `bob` with his own valid token `403`, and root with a root token `200`. So a scraper that authenticates needs both settings, or the key file named for the HTTP listener, and the page's advice to list the scraper's user in `MetricsAuthUsers` is only half of it.

`PrivateData` was not run: the cluster's launcher keeps that key for itself, so neither `PrivateData=jobs` nor `MetricsParameters=ignore_private_data` could be set. Not run at all: VictoriaMetrics and `vmalert-tool`, Alertmanager, and 26.11.

---

## Back to the half-empty cluster

With `slurm_node_cpus_idle` and `slurm_node_memory_alloc_bytes` on the same graph, the answer to the screenshots takes one look: the CPUs were free, the memory wasn't, because every job without `--mem` got a whole node's worth. `DefMemPerCPU` fixed the default, the queue drained, and the `SlurmStrandedCPUs` alert now catches the next time it happens, for example a partition someone adds without a memory default.

The cluster wasn't half empty. It was full of memory nobody was using.

**Takeaway:** Slurm 25.11+ serves its own OpenMetrics from `slurmctld`, open by default; scrape one job per endpoint, look at idle CPUs and allocated memory together, write memory rules as ratios because the units change in 26.11, and unit-test the rules.

**Next:** [Part 6, Lab Build Cheatsheet](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md), has every command used to build the lab behind this series.

<details class="callout tip hint ari">
<summary>Ari's rule: write memory rules as ratios</summary>

Divide one memory metric by another and the unit cancels, so the rule keeps working when a Slurm upgrade changes MiB to bytes.

</details>

---

## References

- [Slurm Metrics Guide](https://slurm.schedmd.com/metrics.html): endpoints, `MetricsType`, `MetricsAuthUsers`, `MetricsParameters`, security and performance notes.
- [slurm.conf(5)](https://slurm.schedmd.com/slurm.conf.html#OPT_DefMemPerCPU): `DefMemPerCPU`, `DefMemPerNode` (default unlimited), `SelectTypeParameters`.
- [Slurm 26.11 release notes](https://github.com/SchedMD/slurm/blob/master/RELEASE_NOTES.md): node memory metrics change from MiB to bytes.
- [VictoriaMetrics: scrape configuration](https://docs.victoriametrics.com/victoriametrics/sd_configs/): `scrape_configs`, `metrics_path`.
- [vmalert-tool](https://docs.victoriametrics.com/victoriametrics/vmalert-tool/): `unittest` file format.
- [MetricsQL and vmalert](/fields/devops/victoriametrics/metricsql-and-vmalert.md): the rule-testing workflow used here.

<!-- related-block -->
<div class="see-also">

**See also**

- [Backfill Tuning: The Planner That Can Only See One Day Ahead](/fields/schedulers/slurm-backfill-tuning.md) — Slurm backfill relies on accurate time limits. A 1-day bf_window hides 7-day jobs, causing squeue drift. Use sdiag to tune bf_window, bf_resolution, bf_max_job_test, and bf_max_time.
- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [When a GPU Falls Off the Bus: Health Checks That Drain the Node](/fields/schedulers/slurm-ai-clusters/gpu-health-checks.md) — A tested Slurm HealthCheckProgram that drains a node when a GPU disappears, the bug where it overwrote the admin's drain reason, what slurmd does on restart, and the per-GPU drain coming in 26.11.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Lab Build Cheatsheet: A Slurm AI Cluster in Containers](/fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet.md) — Every step used to build the Slurm lab behind the pending-jobs and AI-cluster series - node image, Slurm 23.11 with accounting, topology, PyTorch, Enroot and Pyxis, health check, Slurm 26.05, metrics.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.
- [VictoriaMetrics Cheatsheet: Every Step from the Series](/fields/devops/victoriametrics/cheatsheet.md) — The VictoriaMetrics series as direct steps - verified install, service user, scrape config, admin keys, systemd unit, vmagent with a pinned queue, retention, backups, restore test, and tested alerts.
- [When a GPU Falls Off the Bus: Health Checks That Drain the Node](/fields/schedulers/slurm-ai-clusters/gpu-health-checks.md) — A tested Slurm HealthCheckProgram that drains a node when a GPU disappears, the bug where it overwrote the admin's drain reason, what slurmd does on restart, and the per-GPU drain coming in 26.11.

</div>
