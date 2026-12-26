<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration-i">📍 Find in the palace</a></nav>

# System Administration - Linux Administration

<!-- related-block -->
<div class="reading-time">4 min read · Updated 22 Dec 2026</div>


Somebody has to keep the servers alive: install the system, add the users, patch the software, and take the call when something stops at 3 a.m. That somebody is the Linux administrator. These are study notes that follow the Red Hat book chapter by chapter, from the command line and files, through users, services and networking, to packages and virtualization. Each chapter opens with a small scene from a week in the life of Sam, a sysadmin, because commands stick better when they have a reason.

These notes were once a single long page. Each chapter now has a page of its own, and the table below leads to it; for the wide view first, start with [the administrator's job](/fields/system-administration/linux-basics/linux-administration/the-administrators-job.md) (8 min).

## The book behind these notes
Red Hat is a leading provider of open-source software, best known for Red Hat Enterprise Linux (RHEL). These notes follow a Red Hat guide for learning Linux administration with RHEL, chapter by chapter:

| Chapter | What you learn | Reading time |
|---|---|---|
| [1. Accessing the Command Line](/fields/system-administration/linux-basics/linux-administration/command-line.md) | How to use the local console and the GNOME desktop to reach the command line, plus the basic Bash commands and shortcuts you need to work there. | 4 min |
| [2. Managing Files From the Command Line](/fields/system-administration/linux-basics/linux-administration/files-and-directories.md) | The file system hierarchy, so you know where data and system files are; locating files by name; command-line tools for managing files; path name and shell expansion. | 10 min |
| [3. Getting Help in Red Hat Enterprise Linux](/fields/system-administration/linux-basics/linux-administration/getting-help.md) | Reading documentation with commands such as `man` and `pinfo`, and getting help from Red Hat, including SoS reports. | 4 min |
| [4. Creating, Viewing, and Editing Text Files](/fields/system-administration/linux-basics/linux-administration/text-files.md) | Redirecting output to files or programs, editing text files from the command line with tools such as Vim, and graphical editors. | 4 min |
| [5. Managing Local Linux Users and Groups](/fields/system-administration/linux-basics/linux-administration/users-and-groups.md) | Users and groups, how to gain superuser access, and creating users and managing groups with command-line tools. | 5 min |
| [6. Controlling Access to Files with Linux File System Permissions](/fields/system-administration/linux-basics/permissions/README.md) | Interpreting and managing the permissions of files and directories. | 20 min (2 parts) |
| [7. Monitoring and Managing Linux Processes](/fields/system-administration/linux-basics/linux-administration/processes.md) | Processes, controlling jobs, killing processes, and monitoring process activity for troubleshooting and performance. | 12 min |
| [8. Controlling Services and Daemons](/fields/system-administration/linux-basics/linux-administration/services.md) | Identifying automatically started processes and controlling system services with `systemctl`. | 4 min |
| [9. Configuring and Securing OpenSSH Service](/fields/system-administration/linux-basics/linux-administration/ssh.md) | Remote access with SSH, key-based authentication and customizing the service configuration. | 4 min |
| [10. Analyzing and Storing Logs](/fields/system-administration/linux-basics/linux-administration/logs.md) | System log architecture, reviewing log files, preserving the systemd journal and keeping accurate system time. | 3 min |
| [11. Managing Red Hat Enterprise Linux Networking](/fields/system-administration/linux-basics/linux-administration/networking.md) | Networking concepts, validating the configuration, configuring networking with `nmcli` and editing network configuration files. | 3 min |
| [12. Archiving and Copying Files Between Systems](/fields/system-administration/linux-basics/linux-administration/archives-and-file-transfer.md) | Compressed `tar` archives and securely copying files between systems. | 7 min |
| [13. Installing and Updating Software Packages](/fields/system-administration/linux-basics/linux-administration/software-packages.md) | Attaching systems to subscriptions for software updates, managing RPM packages and using `yum`. | 3 min |
| [14. Accessing Linux File Systems](/fields/system-administration/linux-basics/linux-administration/file-systems.md) | Identifying and mounting file systems, making links between files, and locating files on the system. | 8 min |
| [15. Using Virtualized Systems](/fields/system-administration/linux-basics/linux-administration/virtual-machines.md) | Managing local virtualization hosts and installing new virtual machines. | 3 min |
| [16. Comprehensive Review](/fields/system-administration/linux-basics/linux-administration/command-review.md) | A review of everything above, to consolidate and test your knowledge. | 3 min |

## Credits
- RedHat Documentation
- [ITProToday](https://www.itprotoday.com/linux/depth-overview-linux-file-system-hierarchy)

<!-- related-block -->
<div class="see-also">

**See also**

- [System Administration - Questions & Answers](/fields/system-administration/linux-basics/q-and-a.md) — Linux admin practice questions, each answered with an explanation, covering paths, permissions, IPv4, signals, logging, user accounts and rpm switches.
- [The Checkpoint Nobody Else Could Overwrite: Linux File Permissions](/fields/system-administration/linux-basics/permissions/file-permissions.md) — Read, write and execute for owner, group and others, symbolic and numeric chmod, chown and chgrp, and what umask really does, told through a shared checkpoint a teammate could not overwrite.
- [Tips - Linux daily Tricks](/tips/linux-daily-tricks.md) — Everyday Linux tricks to look up in a hurry: empty a file in vi, find a file, check the system, scroll in tmux, reinstall the NVIDIA driver, trace package dependencies.
- [Under the Hood: What scp Really Runs, What a Directory Holds, and What Makes a System Unix-like](/fields/system-administration/linux-basics/under-the-hood.md) — Deeper answers to three questions, why scp is secure and what it runs on the other side, what it means that a directory is a logical container, and what makes a system Unix-like.

</div>
