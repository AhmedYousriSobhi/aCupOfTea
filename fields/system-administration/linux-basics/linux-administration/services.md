<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/services">📍 Find in the palace</a></nav>

# Chapter 8: Controlling Services and Daemons

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 4 min read · Updated 22 Dec 2026</div>


Some processes should never be missing. This page is about those, and about who starts them when nobody is awake.

![Section title card with the prompt line controlling_services_and_daemons](images/linux-administration-i-37.webp ':size=1241x333')

Saturday, 02:00. The web server is down, and Sam starts it by hand. It works. At 03:00 the server reboots after an update, and the web server is down again. Sam started the service, but he never *enabled* it, and those are two different things.

This chapter is about the background processes that keep a machine useful, and about `systemctl`, the command that starts, stops and enables them.

## What is a daemon?

A **daemon** (pronounced "dee-mun") is a background process, or service, that runs without direct interaction with a user. It typically runs continuously and waits for specific events or conditions to trigger its action. Daemons handle system services, background jobs and network services, and they are essential for the proper functioning and automation of many services and tasks. They run in the background, have no user interface, and their names typically end in "d" (`httpd`, `sshd`).

| Daemon | What it does |
|---|---|
| HTTP daemon (`httpd`) | serves web pages and handles HTTP requests, like Apache or Nginx |
| SSH daemon (`sshd`) | manages Secure Shell connections and allows secure remote access |
| Print spooler | handles the print jobs sent to printers |
| Cron daemon (`cron`) | runs scheduled tasks at specified times |
| `systemd` | the system and service manager: it controls the boot process and manages system services |

In this chapter you learn to identify the processes the system starts automatically, to control system services with `systemctl`, to enable and disable them, to manage service units, and to investigate a service's status. You may need to start, stop, restart, enable or disable services to meet the system's requirements, which makes it a fundamental part of Linux administration.

## `systemctl`, the control panel

`systemctl` controls and manages system services. The commands you need, with `<service>` standing for the service's name:

| Command | What it does |
|---|---|
| `systemctl start <service>` | starts a service now |
| `systemctl stop <service>` | stops a service now |
| `systemctl restart <service>` | restarts a service |
| `systemctl enable <service>` | makes a service start at boot |
| `systemctl disable <service>` | stops it from starting at boot |
| `systemctl status <service>` | shows its status, log lines and other details |

Take the `httpd` service, the Apache HTTP server, as the example:

```bash
# start the service now
systemctl start httpd

# stop the service now
systemctl stop httpd

# stop it and start it again
systemctl restart httpd

# make it start at boot
systemctl enable httpd

# do not start it at boot
systemctl disable httpd
```

Those five commands make `httpd` start, stop or restart as needed, and configure it to run automatically at boot, or not.

That is Sam's mistake, in one line each. **Starting** a service means it runs immediately. **Enabling** it means it starts automatically during boot, so it is there after a reboot. Disabling is the opposite, which suits services that are only needed on demand. The fix for the 03:00 outage is `systemctl enable httpd`, on top of the `start`. `systemctl status httpd` shows how it is doing.

One more door: service startup options live in the service's **unit file**, usually found in `/etc/systemd/system/`, and you can edit it to set specific behaviors for a service.

## Service questions

| Question | Answer |
|---|---|
| Why enable or disable a service at boot? | Enabling means the service starts automatically when the system boots, so it is available. Disabling prevents that, which suits services only needed on demand. |
| How do you check the status of a service? | `systemctl status <service>`: the status, the log and other information about the service. |
| Starting versus enabling a service? | Starting runs it immediately. Enabling makes it start automatically during system boot. |
| Can you customize a service's startup options? | Yes, by editing its service unit file, usually found in `/etc/systemd/system/`, to set specific behaviors. |

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
