<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/logs">📍 Find in the palace</a></nav>

# Chapter 10: Analyzing and Storing Logs

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 3 min read · Updated 23 Dec 2026</div>


A server restarted in the night and left a written record. This page is about finding that record and reading it.

![Section title card with the prompt line analyzing_and_storing_logs](images/linux-administration-i-39.webp ':size=1241x333')

Wednesday, 03:40. The monitoring says the server restarted at 03:00, and nobody pressed anything. Sam does not have to guess: the machine wrote down what happened. Logs are how you diagnose system issues, watch security and show compliance, and knowing how to reach, read and keep them is vital for an administrator.

This chapter has four jobs: understand how logging is built, find the right log, query the journal, and make sure the diary survives a reboot and carries the right time.

## Where the diary lives

| What | What it is |
|---|---|
| Log files, such as `/var/log/messages` and `/var/log/syslog` | files that store log data from system services and applications |
| `rsyslogd` | the system log daemon that manages the traditional system logs |
| `syslog-ng` | an alternative log daemon, with enhanced log management features |
| `journalctl` | queries and displays entries from the systemd journal |
| `logrotate` | rotates, compresses and manages log files |
| `timedatectl` | views and configures the system time and date |

## Reading the journal: `journalctl`

To see the last 50 entries:

```bash
# journalctl reads the systemd log; -n 50 shows the last 50 lines
journalctl -n 50
```

To see the log of one service or application, filter by unit with `-u`. For the [SSH](/references/glossary?id=ssh "Secure Shell: The encrypted protocol for logging in to a remote machine and running commands on it.") service:

```bash
# -u shows the log of one unit (the ssh service)
journalctl -u sshd    # Red Hat, Rocky, Fedora
journalctl -u ssh     # Debian, Ubuntu
```

Another filter, `-t`, selects by the syslog identifier: the name a program logs under.

## Keeping the diary across reboots

Depending on the setup, the journal may live in memory only, and then a reboot erases the very evidence Sam needs. A persistent journal stores entries across reboots, so log data is preserved for historical analysis. You set it in the journal's configuration, the `Storage=` setting in `/etc/systemd/journald.conf` (`persistent` stores it on disk, under `/var/log/journal`).

## Keeping the clock honest

Accurate system time is critical for log analysis: a log entry is only as useful as the time it carries. `timedatectl` views and configures the system's time settings, such as the time zone and NTP synchronization.

## Not letting the diary eat the disk: log rotation

**Log rotation** is archiving and managing log files so they do not consume too much disk space. It archives older logs, compresses them and starts a fresh file, which keeps log files from filling the file system and also preserves historical log data. `logrotate` automates it. To configure rotation for specific log files, add your own configuration files in `/etc/logrotate.d/`, which define the rules for rotating and managing those files.

Sam found the 03:00 restart in `journalctl`, with the right time on it. What about the network the server restarted into? That is next.

## Questions about logs

| Question | Answer |
|---|---|
| Why do logs matter for system administration? | They record system events and activities, which is crucial for diagnosing issues, monitoring performance and ensuring security. |
| What is log rotation, and why is it needed? | Archiving and managing log files so they do not use too much disk space: older logs are archived and compressed, the file system does not fill up, and history is preserved. `logrotate` automates it. |
| How do you search the journal for specific entries? | With options such as `-u` (filter by unit) or `-t` (filter by syslog identifier). For example, `journalctl -u sshd` shows the SSH-related logs (`-u ssh` on Debian and Ubuntu). |
| How do you configure rotation for specific log files? | With custom configuration files in `/etc/logrotate.d/`. |

<!-- related-block -->
<div class="see-also">

**See also**

- [Fourteen Errors, Twenty-Three Missing Runs: Searching 200 Logs](/fields/system-administration/first-week-on-a-cluster/two-hundred-logs.md) — 200 jobs ran overnight, grep finds 14 errors, and 23 results are missing. How to question a pile of logs with grep, sort, uniq and awk, and why the most useful search looks for what isn't there.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
