
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/devops/">DevOps: Where Code Meets the Machines That Run It</a> / <a href="#/fields/devops/victoriametrics/">VictoriaMetrics, for People Whose Prometheus Keeps Running Out of Room</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/devops/victoriametrics/cheatsheet">📍 Find in the palace</a></nav>

# VictoriaMetrics Cheatsheet: Every Step from the Series

<!-- related-block -->
<div class="reading-time">Intermediate · Reference · 6 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/monitoring">monitoring</a> <a class="chip" href="#/.docs/generated/explore/tags/victoriametrics">victoriametrics</a></div>


> **Part 6 of [VictoriaMetrics](/fields/devops/victoriametrics/README.md)** The series as one list of commands, in the order you'd run them on a new host. Each step links to the page that explains it, shows its output, and shows how it fails.

---

## Before you start

> [!NOTE]
> Every command here appears on one of the series pages, where it was run on a throwaway Ubuntu 24.04.5 sandbox with VictoriaMetrics **v1.156.0**. That sandbox had no running systemd: the unit files were linted but `systemctl start` wasn't run, as each page says. This sheet collects the commands; it wasn't re-run from top to bottom as one script.

Replace `10.0.0.5` (the database) and `10.0.0.6` (a separate monitoring instance) with your addresses.

---

## 1. Download and verify

[Part 2, step 1](/fields/devops/victoriametrics/single-node-in-ten-minutes.md#step-1-download-and-verify).

```bash
# version to install; change it here to upgrade
VM_VERSION=v1.156.0
# download folder of that release on GitHub
REL=https://github.com/VictoriaMetrics/VictoriaMetrics/releases/download/${VM_VERSION}
cd /tmp
# for each of the two bundles: the server and the vm utilities
for t in victoria-metrics vmutils; do
  # download the archive (-f fail on HTTP errors, -s quiet, -S show errors, -L
  # follow redirects, -O keep file name)
  curl -fsSLO ${REL}/${t}-linux-amd64-${VM_VERSION}.tar.gz
  # download the checksum list of the same release
  curl -fsSLO ${REL}/${t}-linux-amd64-${VM_VERSION}_checksums.txt
  # check the archive against its published sha256; stops the check if it differs
  grep "${t}-linux-amd64-${VM_VERSION}.tar.gz" ${t}-linux-amd64-${VM_VERSION}_checksums.txt | sha256sum --check
  # unpack the archive here
  tar -xzf ${t}-linux-amd64-${VM_VERSION}.tar.gz
done
# copy the binaries into the PATH with mode 0755 (owner writes, everyone runs)
install -m 0755 victoria-metrics-prod vmagent-prod vmalert-prod vmalert-tool-prod vmbackup-prod vmrestore-prod /usr/local/bin/
# print the version to confirm the install
victoria-metrics-prod --version
```

Expected: `...tar.gz: OK` for each tarball (a tampered one prints `FAILED` and exits 1), then `victoria-metrics-...-tags-v1.156.0-...`.

---

## 2. User, directories, keys

[Part 2, steps 2 and 4](/fields/devops/victoriametrics/single-node-in-ten-minutes.md#step-2-a-user-and-two-directories).

```bash
# system user for the service: no home folder and no login shell
useradd --system --no-create-home --shell /usr/sbin/nologin victoriametrics
# data folder owned by that user, mode 0750 (no access for others)
install -d -o victoriametrics -g victoriametrics -m 0750 /var/lib/victoriametrics
# config folder, readable by everyone
install -d -m 0755 /etc/victoriametrics
# make one random key per file name: delete.key and snapshot.key
for k in delete snapshot; do
  # 48 hex characters from openssl, saved readable only by the owner and the group
  openssl rand -hex 24 | install -m 0640 -g victoriametrics /dev/stdin /etc/victoriametrics/$k.key
done
# check the owners and permissions of the files
ls -l /etc/victoriametrics/
```

Two keys on purpose: vmbackup logs the snapshot key, so it must not be able to delete anything. Put `/var/lib/victoriametrics` on its own filesystem if you can.

---

## 3. Scrape config

[Part 2, step 3](/fields/devops/victoriametrics/single-node-in-ten-minutes.md#step-3-what-to-scrape).

```bash
# write the scrape config: scrape every 30s the node exporters and
# VictoriaMetrics itself
cat > /etc/victoriametrics/scrape.yml <<'EOF'
global:
  scrape_interval: 30s
scrape_configs:
  - job_name: node
    static_configs:
      - targets: ['10.0.0.11:9100', '10.0.0.12:9100']
  - job_name: victoriametrics
    static_configs:
      - targets: ['10.0.0.5:8428']
EOF
# check the scrape config only (dryRun), then exit; show only errors in the log
victoria-metrics-prod -promscrape.config=/etc/victoriametrics/scrape.yml -promscrape.config.dryRun -loggerLevel=ERROR
# print the exit code of the check (0 means the config is fine)
echo "exit=$?"
```

Expected: no output, `exit=0`. A broken file exits 255 with the line number.

---

## 4. The service

[Part 2, steps 5 and 6](/fields/devops/victoriametrics/single-node-in-ten-minutes.md#step-5-the-systemd-unit).

```bash
# write the systemd unit. Its ExecStart flags: -storageDataPath = where data lives,
# -retentionPeriod = how long samples are kept, -httpListenAddr = address and
# port to serve on,
# -promscrape.config = the scrape config file, -deleteAuthKey / -snapshotAuthKey
# = keys read from
# the files made above, which protect the delete and snapshot endpoints
cat > /etc/systemd/system/victoriametrics.service <<'EOF'
[Unit]
Description=VictoriaMetrics single-node
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=victoriametrics
Group=victoriametrics
StateDirectory=victoriametrics
ExecStart=/usr/local/bin/victoria-metrics-prod \
  -storageDataPath=/var/lib/victoriametrics \
  -retentionPeriod=90d \
  -httpListenAddr=10.0.0.5:8428 \
  -promscrape.config=/etc/victoriametrics/scrape.yml \
  -deleteAuthKey=file:///etc/victoriametrics/delete.key \
  -snapshotAuthKey=file:///etc/victoriametrics/snapshot.key
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
LimitNOFILE=1048576

[Install]
WantedBy=multi-user.target
EOF

# Lint by output: systemd-analyze verify exits 0 even when it finds a bad value
# run the linter and keep its output in a variable
out=$(systemd-analyze verify /etc/systemd/system/victoriametrics.service 2>&1)
# print LINT OK when the output is empty, otherwise print it and fail
[ -z "$out" ] && echo "LINT OK" || { echo "LINT FAIL: $out"; false; }

# make systemd read the new unit file
systemctl daemon-reload
# start the service now and at every boot
systemctl enable --now victoriametrics
# ask the health endpoint; echo prints the exit code of curl
curl -fsS http://10.0.0.5:8428/health; echo " exit=$?"
# list the scrape targets with their health (small Python script, read as is)
curl -s http://10.0.0.5:8428/api/v1/targets | python3 -c '
import json, sys
for t in json.load(sys.stdin)["data"]["activeTargets"]:
    print(t["labels"]["job"], t["health"], t.get("lastError", ""))'
```

Expected: `LINT OK`, `OK exit=0`, then every job `up`. A target can show `down` with an empty `lastError` for up to one scrape interval after start; that means "not tried yet". The newest 30 s of data are hidden from queries by `-search.latencyOffset`, so a query straight after start can come back empty.

---

## 5. Reload safely

[Part 2](/fields/devops/victoriametrics/single-node-in-ten-minutes.md#changing-config-without-a-surprise). A HUP with a broken file keeps the old config and only logs an error. So: check, reload, confirm.

```bash
# check the new config first; reload the service only if the check passed (&&)
victoria-metrics-prod -promscrape.config=/etc/victoriametrics/scrape.yml -promscrape.config.dryRun -loggerLevel=ERROR \
  && systemctl reload victoriametrics
# read the metric that says whether the last config reload worked (1 = yes)
curl -s http://10.0.0.5:8428/metrics | grep '^vm_promscrape_config_last_reload_successful '
```

Expected: `vm_promscrape_config_last_reload_successful 1`. Flags need a restart, not a reload.

---

## 6. vmagent at the edge

[Part 3](/fields/devops/victoriametrics/vmagent-and-the-network-blip.md#run-it). Buffers on disk while the database is unreachable.

```bash
# vmagent flags: -promscrape.config = what to scrape; -remoteWrite.url = where
# to send the samples;
# -remoteWrite.tmpDataPath = folder of the on-disk buffer;
# -remoteWrite.queuePath = that URL queue folder;
# -remoteWrite.maxDiskUsagePerURL = cap of the buffer per URL; -httpListenAddr =
# address of its own web port
vmagent-prod \
  -promscrape.config=/etc/vmagent/scrape.yml \
  -remoteWrite.url=http://10.0.0.5:8428/api/v1/write \
  -remoteWrite.tmpDataPath=/var/lib/vmagent \
  -remoteWrite.queuePath=/var/lib/vmagent/queue-central \
  -remoteWrite.maxDiskUsagePerURL=4GiB \
  -httpListenAddr=10.0.1.2:8429
```

- **Always** set `-remoteWrite.queuePath` (v1.156.0+), one per `-remoteWrite.url`, in the same order. Without it, editing or reordering a URL makes vmagent delete its queue as "dangling" on the next start. Before v1.156.0, use `-remoteWrite.keepDanglingQueues` and drain the queue before touching a URL.
- Each queue path is used by one URL only; vmagent deletes the contents of a directory that isn't a valid queue.
- Size the cap from what you actually send, here for 6 hours:

```text
sum(rate(vmagent_remotewrite_bytes_sent_total[1h])) by (instance, url) * 6h / 1Gi
```

- Check the backlog before any URL change: `vmagent_remotewrite_pending_data_bytes` should be `0`.

---

## 7. Retention and disk

[Part 4](/fields/devops/victoriametrics/retention-disk-and-backups.md#what-retention-really-deletes-and-when).

| Fact | Value |
| --- | --- |
| Default `-retentionPeriod` | `1M` = 31 days. Units `h d w M y`; bare number = months; lowercase `m` is refused |
| Disk peaks at | Retention **plus one month** (monthly partitions are deleted on the 1st) |
| Size the disk | Run one real day, then `disk = day × (retention days + 31) ÷ 0.8` |
| Disk full | Read-only below `-storage.minFreeDiskSpaceBytes` (default 100 MB). `/health` still says `OK`. Watch `vm_storage_is_read_only` |
| Monitor it from | **Another** instance. A read-only database can't store its own metrics |

Lowering retention deletes data with no undo: back up first, change one node, watch `vm_data_size_bytes`, then the rest.

---

## 8. Backups

[Part 4](/fields/devops/victoriametrics/retention-disk-and-backups.md#an-hourly-job-you-can-leave-running). Hourly incremental into `latest/`, daily server-side copy into a dated folder, 14 days kept.

```bash
# backup folder owned by the service user
install -d -o victoriametrics -g victoriametrics -m 0750 /backup/victoriametrics

# write the backup script (hourly incremental backup, plus a daily copy and cleanup)
cat > /usr/local/sbin/vm-backup <<'EOF'
#!/usr/bin/env bash
# Hourly: incremental backup into latest/. Once a day: server-side copy of latest/ into YYYYMMDD/.
# Run as the victoriametrics user. Exits non-zero on any failure.
set -euo pipefail

VM_URL=http://10.0.0.5:8428
DATA=/var/lib/victoriametrics
DST=/backup/victoriametrics
DAILY_HOUR=00
KEEP_DAYS=14

VM_SNAPSHOT_KEY=$(cat /etc/victoriametrics/snapshot.key)
export VM_SNAPSHOT_KEY

/usr/local/bin/vmbackup-prod -loggerLevel=ERROR \
  -storageDataPath="$DATA" \
  -snapshot.createURL="$VM_URL/snapshot/create?authKey=%{VM_SNAPSHOT_KEY}" \
  -dst="fs://$DST/latest"

if [ "$(date +%H)" = "$DAILY_HOUR" ]; then
  /usr/local/bin/vmbackup-prod -loggerLevel=ERROR \
    -origin="fs://$DST/latest" -dst="fs://$DST/$(date +%Y%m%d)"
  cutoff=$(date -d "$KEEP_DAYS days ago" +%Y%m%d)
  for d in "$DST"/[0-9]*; do
    name=$(basename "$d")
    if [[ $name =~ ^[0-9]{8}$ ]] && [ "$name" -lt "$cutoff" ]; then
      rm -rf -- "$d"
    fi
  done
fi
echo "vm-backup: ok"
EOF
# make the script executable
chmod 0755 /usr/local/sbin/vm-backup
# run it once as the victoriametrics user; echo prints its exit code
runuser -u victoriametrics -- /usr/local/sbin/vm-backup; echo "exit=$?"

# write the systemd service that runs the script once
cat > /etc/systemd/system/vm-backup.service <<'EOF'
[Unit]
Description=VictoriaMetrics backup (hourly incremental, daily copy)
After=network-online.target

[Service]
Type=oneshot
User=victoriametrics
Group=victoriametrics
ExecStart=/usr/local/sbin/vm-backup
EOF

# write the timer that starts it every hour at minute 5
cat > /etc/systemd/system/vm-backup.timer <<'EOF'
[Unit]
Description=Run vm-backup every hour

[Timer]
OnCalendar=*-*-* *:05:00
Persistent=true

[Install]
WantedBy=timers.target
EOF

# make systemd read the new unit files
systemctl daemon-reload
# start the timer now and at every boot
systemctl enable --now vm-backup.timer
# show when it ran last and runs next
systemctl list-timers vm-backup.timer
```

Expected: `vm-backup: ok`, `exit=0`, and the next run at five past the hour. `fs://` on a local disk isn't a backup of the machine: point `DST` at another host, or use `s3://` with `-credsFilePath`. Since v1.122.0, `-snapshotsMaxAge` (default `3d`) removes snapshots an interrupted backup left behind; on older versions set it yourself.

---

## 9. Prove the backup

[Part 4](/fields/devops/victoriametrics/retention-disk-and-backups.md#proving-the-backup). Monthly. vmrestore makes the target match the backup exactly, so never point it at a live data directory (it refuses while the lock is held).

```bash
# restore today daily copy into a test folder (vmrestore flags: -src source,
# -storageDataPath target)
vmrestore-prod -src=fs:///backup/victoriametrics/$(date +%Y%m%d) \
  -storageDataPath=/srv/restore-test -loggerLevel=ERROR
# start a second server on the restored data on another port, in the background (&)
victoria-metrics-prod -storageDataPath=/srv/restore-test -httpListenAddr=127.0.0.1:8435 &
# ask it how many series had data in the last 2 hours (-s quiet,
# --data-urlencode encodes the query)
curl -s http://127.0.0.1:8435/api/v1/query \
  --data-urlencode 'query=count(count_over_time({job="node"}[2h]))'
```

Expected: the same count as the same query on the live database.

---

## 10. Alerts with tests

[Part 5](/fields/devops/victoriametrics/metricsql-and-vmalert.md#three-rules-that-watch-the-watchers). Save the rules as `/etc/vmalert/rules.yml`:

```yaml
groups:
  # one group of rules
  - name: vm-self
    # how often the rules are evaluated
    interval: 30s
    rules:
      # alert rule name
      - alert: VMStorageReadOnly
        # expression to evaluate; the alert fires while it returns something
        expr: vm_storage_is_read_only == 1
        # it must stay true for this long before the alert fires
        for: 1m
        # labels attached to the alert
        labels:
          severity: critical
        # text for the notification; {{ ... }} is filled in with the label values
        annotations:
          summary: "VictoriaMetrics at {{ $labels.instance }} is read-only and rejecting writes"
      - alert: VMScrapeConfigReloadFailed
        expr: vm_promscrape_config_last_reload_successful == 0
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Scrape config reload failed on {{ $labels.instance }}; old config still active"
      - alert: VMAgentQueueBacklog
        # 100e6 is 100 million bytes
        expr: sum by (instance) (vmagent_remotewrite_pending_data_bytes) > 100e6
        for: 15m
        labels:
          severity: warning
        annotations:
          summary: "vmagent {{ $labels.instance }} has over 100 MB waiting to be sent"
```

The test file `rules_test.yml` and the mutation script `check-rules.sh` are printed in full in [Tests that can fail](/fields/devops/victoriametrics/metricsql-and-vmalert.md#tests-that-can-fail). Run both:

```bash
# run the rule unit tests; echo prints the exit code
vmalert-tool-prod unittest --files rules_test.yml; echo "exit=$?"
# run the checks script of the repo; echo prints the exit code
./check-rules.sh; echo "exit=$?"
```

Expected: `SUCCESS`, then `PASS  real rules` and one `PASS  mutant caught` per mutant, `exit=0`. Three things that made our own tests lie:

- `rule_files` paths are relative to the **test file**, not your shell.
- Put each "should not fire" check at the moment a broken rule **would** fire.
- vmalert-tool ignores a group's `interval` and uses the file's `evaluation_interval`: set them equal.

---

## 11. Run vmalert

[Part 5](/fields/devops/victoriametrics/metricsql-and-vmalert.md#run-vmalert). On the **monitoring** instance, not the one being watched.

```bash
# only validate the rules file, then exit; echo prints the exit code
vmalert-prod -rule=/etc/vmalert/rules.yml -dryRun; echo "exit=$?"
# vmalert flags: -rule = rules file; -datasource.url = where queries run;
# -remoteWrite.url = where
# alert state is stored; -notifier.url = Alertmanager to send alerts to;
# -httpListenAddr = its web port
vmalert-prod \
  -rule=/etc/vmalert/rules.yml \
  -datasource.url=http://10.0.0.6:8428 \
  -remoteWrite.url=http://10.0.0.6:8428 \
  -notifier.url=http://10.0.0.6:9093 \
  -httpListenAddr=10.0.0.6:8880
# list the alerts vmalert knows about now
curl -s http://10.0.0.6:8880/api/v1/alerts
```

Expected: `exit=0` from the dry run. Firing alerts also appear as `ALERTS{alertstate="firing"}` series in the monitoring instance.

---

## Quick reference

| Task | Command or setting |
| --- | --- |
| Health (process only, not writes) | `curl http://10.0.0.5:8428/health` |
| Is it actually storing? | `vm_storage_is_read_only == 0` |
| Did the last reload work? | `vm_promscrape_config_last_reload_successful == 1` |
| vmagent backlog | `vmagent_remotewrite_pending_data_bytes` |
| Data on disk | `vm_data_size_bytes` |
| Query UI | `http://10.0.0.5:8428/vmui/` |
| Delete series (needs the delete key) | `curl -X POST 'http://10.0.0.5:8428/api/v1/admin/tsdb/delete_series?authKey=...' --data-urlencode 'match[]=...'` |
| Expose to untrusted clients | Only through **vmauth**, never directly |
| `increase()` disagrees with Prometheus | Expected: VictoriaMetrics doesn't extrapolate. See [part 5](/fields/devops/victoriametrics/metricsql-and-vmalert.md#same-data-two-answers) |

**Takeaway:** verify the binary, run it as its own user on an internal address with admin keys, reload by check-reload-confirm, buffer with a pinned vmagent queue, size the disk for retention plus a month, back up hourly and restore monthly, and alert from a second instance with rules whose tests can fail.

**Series index:** [VictoriaMetrics](/fields/devops/victoriametrics/README.md). To scrape Slurm into it, see [Slurm Metrics Without an Exporter](/fields/schedulers/slurm-ai-clusters/metrics-openmetrics.md).

---

## References

- [VictoriaMetrics single-node docs](https://docs.victoriametrics.com/victoriametrics/single-server-victoriametrics/): flags, retention, capacity planning, security.
- [vmagent](https://docs.victoriametrics.com/victoriametrics/vmagent/): remote write, on-disk queue, `-remoteWrite.queuePath`.
- [vmbackup](https://docs.victoriametrics.com/victoriametrics/vmbackup/) and [vmrestore](https://docs.victoriametrics.com/victoriametrics/vmrestore/): snapshots, smart backups, restores.
- [vmalert](https://docs.victoriametrics.com/victoriametrics/vmalert/) and [vmalert-tool](https://docs.victoriametrics.com/victoriametrics/vmalert-tool/): rules and unit tests.
- [VictoriaMetrics releases](https://github.com/VictoriaMetrics/VictoriaMetrics/releases): tarballs and checksums.

<!-- related-block -->
<div class="see-also">

**See also**

- [A Single Node You Can Trust: Installing VictoriaMetrics Properly](/fields/devops/victoriametrics/single-node-in-ten-minutes.md) — Install single-node VictoriaMetrics from a verified tarball, run it under systemd, reload scrape config safely, and close the delete endpoint that is open by default.
- [MetricsQL Surprises and Alerts You Can Test](/fields/devops/victoriametrics/metricsql-and-vmalert.md) — Why increase() gives different answers in Prometheus and VictoriaMetrics on the same data, and alert rules whose tests are proven to fail when the rule is wrong.
- [Retention, Full Disks and Backups: Looking After the Data Once It Lands](/fields/devops/victoriametrics/retention-disk-and-backups.md) — What -retentionPeriod really deletes and when, how to size the disk from a real test run, the read-only mode that /health doesn't report, and an hourly backup job proven by restoring it.
- [vmagent and the Network Blip: Keeping Metrics Through an Outage](/fields/devops/victoriametrics/vmagent-and-the-network-blip.md) — How vmagent buffers metrics on disk while storage is down, the URL edit that silently deletes that buffer, the v1.156.0 flag that prevents it, and how to size the queue.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [MetricsQL Surprises and Alerts You Can Test](/fields/devops/victoriametrics/metricsql-and-vmalert.md) — Why increase() gives different answers in Prometheus and VictoriaMetrics on the same data, and alert rules whose tests are proven to fail when the rule is wrong.

</div>
