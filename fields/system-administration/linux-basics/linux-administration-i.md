---
id: linux-administration-notes
summary: Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.
type: note
domains: [system-administration]
relations:
  related: [linux-under-the-hood, linux-permissions-basics]
---
# System Administration - Linux Administration

Somebody has to keep the servers alive: install the system, add the users, patch the software, and take the call when something stops at 3 a.m. That somebody is the Linux administrator. These are study notes that follow the Red Hat book chapter by chapter, from the command line and files, through users, services and networking, to packages and virtualization. Each chapter opens with a small scene from a week in the life of Sam, a sysadmin, because commands stick better when they have a reason.

# Table of Contents
- [System Administration - Linux Administration](#system-administration---linux-administration)
- [Table of Contents](#table-of-contents)
- [Why this job exists](#why-this-job-exists)
- [What a system administrator does](#what-a-system-administrator-does)
- [Where Linux came from](#where-linux-came-from)
  - [Unix and Linux, side by side](#unix-and-linux-side-by-side)
- [The layers of a Linux system](#the-layers-of-a-linux-system)
- [From the power button to the login](#from-the-power-button-to-the-login)
- [The book behind these notes](#the-book-behind-these-notes)
- [Chapter 1: Accessing the Command Line](#chapter-1-accessing-the-command-line)
  - [The console, when the desktop is gone](#the-console-when-the-desktop-is-gone)
  - [The desktop, when it works](#the-desktop-when-it-works)
  - [The shell: two commands for when you are lost](#the-shell-two-commands-for-when-you-are-lost)
    - [Try it before you go on](#try-it-before-you-go-on)
    - [Asked in interviews](#asked-in-interviews)
- [Chapter 2: Managing Files From the Command Line](#chapter-2-managing-files-from-the-command-line)
  - [The map: the file system hierarchy](#the-map-the-file-system-hierarchy)
    - [The root](#the-root)
    - [Programs and libraries](#programs-and-libraries)
    - [Boot, hardware and settings](#boot-hardware-and-settings)
    - [People and their data](#people-and-their-data)
    - [The moving parts](#the-moving-parts)
    - [Plugging things in](#plugging-things-in)
  - [Finding a file: `find`](#finding-a-file-find)
  - [Copy, move, remove: `cp`, `mv`, `rm`](#copy-move-remove-cp-mv-rm)
  - [Wildcards: saying "all of those"](#wildcards-saying-all-of-those)
    - [Quick-fire round](#quick-fire-round)
- [Chapter 3: Getting Help in Red Hat Enterprise Linux](#chapter-3-getting-help-in-red-hat-enterprise-linux)
  - [`man`: the manual page](#man-the-manual-page)
  - [`info`: the longer read](#info-the-longer-read)
  - [`/usr/share/doc`: what the package shipped with](#usrsharedoc-what-the-package-shipped-with)
  - [Help from Red Hat itself](#help-from-red-hat-itself)
  - [Where to look first](#where-to-look-first)
    - [Interview round](#interview-round)
- [Chapter 4: Creating, Viewing, and Editing Text Files](#chapter-4-creating-viewing-and-editing-text-files)
  - [Sending output into a file: `\>` and `\>\>`](#sending-output-into-a-file--and-)
  - [Editing in the terminal: `vi` and `nano`](#editing-in-the-terminal-vi-and-nano)
  - [Editing with a window: `gedit` and `mousepad`](#editing-with-a-window-gedit-and-mousepad)
    - [Interview round](#interview-round-1)
- [Chapter 5: Managing Local Linux Users and Groups](#chapter-5-managing-local-linux-users-and-groups)
  - [Users and groups](#users-and-groups)
  - [Becoming root: `su`](#becoming-root-su)
  - [Creating the account](#creating-the-account)
  - [Giving him the group](#giving-him-the-group)
    - [Account questions](#account-questions)
- [Chapter 6: Controlling Access to Files with Linux File System Permissions](#chapter-6-controlling-access-to-files-with-linux-file-system-permissions)
- [Chapter 7: Monitoring and Managing Linux Processes](#chapter-7-monitoring-and-managing-linux-processes)
  - [Find it: `ps` and `pstree`](#find-it-ps-and-pstree)
  - [Juggle your own jobs: `bg`, `fg`, `jobs`](#juggle-your-own-jobs-bg-fg-jobs)
  - [Stop it: `kill` and `pkill`](#stop-it-kill-and-pkill)
    - [The signals you will meet](#the-signals-you-will-meet)
    - [Why `kill -9` is the last resort](#why-kill--9-is-the-last-resort)
    - [When the file system took the hit: `fsck`](#when-the-file-system-took-the-hit-fsck)
  - [Watch it: `top` and `nice`](#watch-it-top-and-nice)
    - [Process questions](#process-questions)
- [Chapter 8: Controlling Services and Daemons](#chapter-8-controlling-services-and-daemons)
  - [What is a daemon?](#what-is-a-daemon)
  - [`systemctl`, the control panel](#systemctl-the-control-panel)
    - [Service questions](#service-questions)
- [Chapter 9: Configuring and Securing OpenSSH Service](#chapter-9-configuring-and-securing-openssh-service)
  - [The pieces](#the-pieces)
  - [Four steps to key-based login](#four-steps-to-key-based-login)
  - [Locking the door further](#locking-the-door-further)
    - [Questions about SSH](#questions-about-ssh)
- [Chapter 10: Analyzing and Storing Logs](#chapter-10-analyzing-and-storing-logs)
  - [Where the diary lives](#where-the-diary-lives)
  - [Reading the journal: `journalctl`](#reading-the-journal-journalctl)
  - [Keeping the diary across reboots](#keeping-the-diary-across-reboots)
  - [Keeping the clock honest](#keeping-the-clock-honest)
  - [Not letting the diary eat the disk: log rotation](#not-letting-the-diary-eat-the-disk-log-rotation)
    - [Questions about logs](#questions-about-logs)
- [Chapter 11: Managing Red Hat Enterprise Linux Networking](#chapter-11-managing-red-hat-enterprise-linux-networking)
  - [The tools](#the-tools)
  - [Four `nmcli` steps](#four-nmcli-steps)
  - [A name for the machine](#a-name-for-the-machine)
    - [Questions about networking](#questions-about-networking)
- [Chapter 12: Archiving and Copying Files Between Systems](#chapter-12-archiving-and-copying-files-between-systems)
  - [Bundling: `tar`](#bundling-tar)
  - [One-time delivery: `scp`](#one-time-delivery-scp)
  - [Keeping in step: `rsync`](#keeping-in-step-rsync)
  - [Which one, when?](#which-one-when)
    - [Questions about archives and copies](#questions-about-archives-and-copies)
- [Chapter 13: Installing and Updating Software Packages](#chapter-13-installing-and-updating-software-packages)
  - [Allowed to update: `subscription-manager`](#allowed-to-update-subscription-manager)
  - [Installing: `rpm` and `yum`](#installing-rpm-and-yum)
    - [Packaging questions](#packaging-questions)
- [Chapter 14: Accessing Linux File Systems](#chapter-14-accessing-linux-file-systems)
  - [Identify: `df` and `lsblk`](#identify-df-and-lsblk)
  - [Mount and unmount: `mount` and `umount`](#mount-and-unmount-mount-and-umount)
    - [Do you have to say which type?](#do-you-have-to-say-which-type)
  - [Links: `ln`](#links-ln)
  - [Locate: `find` and `locate`](#locate-find-and-locate)
    - [File system questions](#file-system-questions)
- [Chapter 15: Using Virtualized Systems](#chapter-15-using-virtualized-systems)
  - [Building the machine: `virt-install`](#building-the-machine-virt-install)
    - [Virtual machine questions](#virtual-machine-questions)
- [Chapter 16: Comprehensive Review](#chapter-16-comprehensive-review)
- [Credits](#credits)

# Why this job exists
Linux runs a large part of the world's computing, from web servers to supercomputers, from cloud computing to Internet of Things devices. Somebody sets those machines up, keeps them secure, fixes them when they break and tunes them when they crawl. That somebody is the Linux administrator.

Businesses and organizations of every size lean on Linux as a stable, cost-effective base for their IT infrastructure, and the field keeps moving: new tools, new security patches, new software to roll out. If you like open-source technology and enjoy learning, the work does not run out.

# What a system administrator does
A system administrator (sysadmin) manages, configures and maintains computer systems and networks, so that IT infrastructure and services run smoothly for the people who depend on them. In practice the day is a mix of fifteen jobs, which fall into five groups:

| Group | The jobs in it |
|---|---|
| **The machines** | Hardware maintenance: upkeep, repair and replacement of servers, desktops, laptops and network devices. Server administration: web, file, database and email servers, set up, configured and tuned. Virtualization: virtual machines for efficient resource allocation, server consolidation and scalability. |
| **The software** | Installation and maintenance of applications and operating systems on servers and workstations. Patch management: security patches, bug fixes and updates, to close vulnerabilities. |
| **The network, the people and the rules** | Network management: LANs, WANs and internet connectivity, with routers, switches and firewalls configured and secured. Security management: protecting systems and data from unauthorized access and cyber threats. User and group management: accounts, permissions and access control. Compliance and documentation: systems that meet industry standards and regulations, and configurations and procedures that are written down. |
| **Keeping it running** | Monitoring and performance tuning: finding bottlenecks and optimizing resources. Capacity planning: analyzing current and future needs so systems can handle growing workloads. Data backup and recovery: strategies that keep data safe and recoverable after failures, corruption or disasters. Disaster recovery planning: plans that are tested, to minimize downtime and data loss in emergencies. |
| **Time and people** | User support: helping end-users with hardware and software problems. Automation and scripting: scripts for routine tasks, so processes are more efficient and less error-prone. |

Whether it is an enterprise, a government agency or a small business, the result of all that is the same: computers and networks that work, less downtime, protected data, and people who can get on with their tasks.

# Where Linux came from
The story of operating systems is short, and Linux sits at the end of one particular line of it:

| When | What happened |
|---|---|
| 1950s - 1960s | The earliest computers had no operating systems. Users talked to the hardware directly, in machine language. Batch processing systems were developed to automate tasks. |
| 1960s - early 1970s | IBM's OS/360 gave a family of operating systems. MIT built the Compatible Time-Sharing System (CTSS), an early interactive OS. |
| Late 1960s - early 1970s | AT&T's Bell Labs created Unix. It was written in C, which made it portable across different hardware platforms. |
| 1970s - 1980s | Personal computers and workstations multiplied, and with them operating systems such as Apple's MacOS, Microsoft's MS-DOS and Microsoft Windows. |
| Late 1980s - early 1990s | Linus Torvalds created Linux, a Unix-like OS built on the principles of Unix. It is open source, and it became a dominant force in servers and embedded systems. |
| 1990s - 2000s | Windows (95, 98, NT, 2000, XP and later) became the dominant OS for personal computers. |
| 2000s - now | iOS and Android became essential on phones and tablets. Virtualization, cloud computing and containers reshaped the landscape. |

## Unix and Linux, side by side

Unix is the original, and Linux is the descendant in spirit. The key difference: "Unix" names the original OS from Bell Labs and its descendants, including commercial Unix versions, while Linux is a Unix-like kernel that is part of a complete operating system, which usually comes from a Linux distribution.

| | Unix | Linux |
|---|---|---|
| Born | the late 1960s, at AT&T's Bell Labs | 1991, by Linus Torvalds |
| Licence | typically commercial, and may have licensing costs | open source, and often free to use |
| Known for | multitasking and multi-user capabilities; it introduced the shell, pipelines and the hierarchical file system | running on a wide range of hardware, which makes it highly portable |
| What you install | a commercial Unix | a **distribution** (distro): the Linux kernel packaged with additional software and tools, such as Ubuntu, Fedora and CentOS |
| Where you find it | the basis for many other operating systems, such as Linux and macOS | servers, embedded systems and supercomputers |
| Community | | more diverse and active, which leads to rapid innovation and adaptation |

# The layers of a Linux system
Linux, like other modern operating systems, is organized in layers, and each one builds on the services of the layer below it:

| Layer | What it is |
|---|---|
| **Hardware** | The lowest layer: the physical components, such as the CPU, memory, storage devices and peripherals. |
| **Kernel** | The core of the operating system. It talks to the hardware and manages the resources (CPU, memory, I/O devices), with process management, memory management and device drivers, and it keeps the system stable and secure. |
| **System libraries** | Functions that applications use to talk to the kernel and perform common tasks. They are an abstraction, which makes it easier to write software that runs on different hardware and distributions. |
| **Shell** | The command-line interface that lets users and scripts talk to the system. It interprets commands and runs programs. Common shells are Bash (Bourne Again Shell), Zsh and Fish. |
| **User-space applications** | All the software that runs on top: system utilities, user interfaces, web browsers, text editors, office suites, development tools. They use the kernel and libraries to reach hardware and services. |
| **User layer** | The top: user-generated data and configuration files, such as home directories, documents, settings and preferences. This is what users create, change and manage directly. |

The kernel is the heart of the system, managing hardware and providing the essential services. The applications and the user layer on top of it are what make Linux useful for so many different jobs.

# From the power button to the login
When a computer is powered on or restarted, a series of steps runs, the boot process. A simplified version:

| Step | What happens |
|---|---|
| 1. **BIOS / UEFI** | The firmware is the first software to run. It does a Power-On Self-Test (POST) of the CPU, memory and storage, and then locates the boot device, typically a hard drive or SSD. |
| 2. **Boot loader** | It loads the operating system. On Linux, the most common is GRUB (Grand Unified Bootloader). It shows a menu if several operating systems are installed, and loads the kernel into memory after you choose. |
| 3. **Kernel initialization** | The kernel, now in memory, initializes the hardware, sets up memory and prepares the system for user-space programs. Kernel parameters can be passed to control its behavior. |
| 4. **Init system** | Traditional Unix systems used an init process (SysV init) to start services. Modern distributions use `systemd`, which manages the system services and runs scripts. |
| 5. **User-space initialization** | The init system starts the services and daemons: network connections, hardware drivers and other system-level tasks. |
| 6. **Login screen** (optional) | If graphical login is configured, a display manager (GDM or LightDM, for example) shows a login screen. After a successful login, a desktop environment starts. |
| 7. **User session** | In a graphical environment, the desktop environment or window manager starts. In a text-based one, you work at a command-line interface (CLI). |
| 8. **User login** | You log in and start using the system, and user-specific services and applications can start. |

The details vary with the distribution and the system's configuration, since some distributions use a different init system and the hardware makes a difference, but the overall sequence is the same on most Linux systems.

# The book behind these notes
Red Hat is a leading provider of open-source software, best known for Red Hat Enterprise Linux (RHEL). These notes follow a Red Hat guide for learning Linux administration with RHEL, chapter by chapter:

| Chapter | What you learn |
|---|---|
| 1. Accessing the Command Line | How to use the local console and the GNOME desktop to reach the command line, plus the basic Bash commands and shortcuts you need to work there. |
| 2. Managing Files From the Command Line | The file system hierarchy, so you know where data and system files are; locating files by name; command-line tools for managing files; path name and shell expansion. |
| 3. Getting Help in Red Hat Enterprise Linux | Reading documentation with commands such as `man` and `pinfo`, and getting help from Red Hat, including SoS reports. |
| 4. Creating, Viewing, and Editing Text Files | Redirecting output to files or programs, editing text files from the command line with tools such as Vim, and graphical editors. |
| 5. Managing Local Linux Users and Groups | Users and groups, how to gain superuser access, and creating users and managing groups with command-line tools. |
| 6. Controlling Access to Files with Linux File System Permissions | Interpreting and managing the permissions of files and directories. |
| 7. Monitoring and Managing Linux Processes | Processes, controlling jobs, killing processes, and monitoring process activity for troubleshooting and performance. |
| 8. Controlling Services and Daemons | Identifying automatically started processes and controlling system services with `systemctl`. |
| 9. Configuring and Securing OpenSSH Service | Remote access with SSH, key-based authentication and customizing the service configuration. |
| 10. Analyzing and Storing Logs | System log architecture, reviewing log files, preserving the systemd journal and keeping accurate system time. |
| 11. Managing Red Hat Enterprise Linux Networking | Networking concepts, validating the configuration, configuring networking with `nmcli` and editing network configuration files. |
| 12. Archiving and Copying Files Between Systems | Compressed `tar` archives and securely copying files between systems. |
| 13. Installing and Updating Software Packages | Attaching systems to subscriptions for software updates, managing RPM packages and using `yum`. |
| 14. Accessing Linux File Systems | Identifying and mounting file systems, making links between files, and locating files on the system. |
| 15. Using Virtualized Systems | Managing local virtualization hosts and installing new virtual machines. |
| 16. Comprehensive Review | A review of everything above, to consolidate and test your knowledge. |

# Chapter 1: Accessing the Command Line
![Section title card with the prompt line accessing_the_command_line](images/linux-administration-i-01.png)

Friday, 17:40. Sam's laptop boots to a black screen and a blinking cursor. The desktop died in an update: no windows, no mouse, nothing to click. What is left is the keyboard and the one door that never closes, the command line.

There are two ways to it, and an admin keeps both in their fingers:

| Where you are | Keys | What you get |
|---|---|---|
| The desktop is broken or absent | `Ctrl+Alt+F3` (or F4, F5...) | a plain text login on a virtual terminal |
| The desktop works (GNOME) | `Ctrl+Alt+T` | a terminal emulator in a window |

## The console, when the desktop is gone

`Ctrl+Alt+F3` switches to the third virtual terminal. You get a text login prompt: type your username and password, and you land at a command prompt where any Linux command works. `Ctrl+Alt+F2` takes you back to the graphical session (some distributions keep the desktop on F1, so try both).

This is the door for recovery and maintenance, because it needs no desktop at all. It also gives full control of the system, so keep the password strong and unique, and log out when you are done, which frees the resources the session holds.

## The desktop, when it works

Open the applications menu and look for the terminal, or press `Ctrl+Alt+T`. A terminal emulator is the command line in a window. You run exactly the same commands as on the console, and you can jump between graphical and command-line work without logging out.

![Empty Ubuntu terminal window showing only the shell prompt](images/linux-administration-i-02.png)

Fonts, colours and shortcuts are all yours to change. Learn the launch shortcut first: you will press it all day.

## The shell: two commands for when you are lost

Whichever door you used, you are now talking to a shell, and on most distributions it is Bash. Two commands answer the only two questions you have when lost: where am I, and what is here?

| Command | What it does | Usage |
|---|---|---|
| `ls` | lists files and directories in the current directory | `ls [options] [directory]` |
| `ls -l` | the same in long format | `ls -l [directory]` |
| `pwd` | prints the current working directory | `pwd` |

`ls` first, the home directory in colour:

![Terminal output of ls listing home directory files and folders in colour](images/linux-administration-i-03.png)

Then `ls -l`, which adds permissions, owners, sizes and dates:

![Terminal output of ls -l showing permissions, owners, sizes and dates for home directory entries](images/linux-administration-i-04.png)

And `pwd`, which says where you are:

![Terminal output of pwd printing the path /home/yousri](images/linux-administration-i-05.png)

Typing `ls -l` a hundred times a day? An alias does it for you: `alias ll='ls -l'` makes `ll` mean `ls -l`. Mastering these basics matters more than it looks, since every later chapter stands on them. And name your files and directories so you can still read them in a month.

### Try it before you go on

Do the whole thing once, both ways: reach the command line from the console and from the GNOME desktop, then run `ls`, `ls -l` and `pwd` in each and get comfortable moving around. Write down the commands and what they printed, and keep your scripts in version control once you have some. Use clear names for variables and files, so the next person (you, in a month) can follow.

Three habits help from day one:

- **Read the line before you press Enter.** The command line is powerful, and it does what you typed.
- **Make mistakes here.** It is the cheapest place to make them, and you can often recover or start over.
- **Keep a cheat sheet.** Many administrators keep a list of common commands and shortcuts. Add books, tutorials and forums for other points of view.

Sam is in, and the prompt is blinking. Now the real question: where is anything? That is the file system, and it is the next chapter.

### Asked in interviews

| Question | Short answer |
|---|---|
| What is the command line, and why does it matter in Linux? | A text-based interface to the operating system. It is how you do system administration, automation and efficient file management. |
| Local console or desktop: what is the difference? | The console is a text interface directly on the system, useful for recovery and maintenance. The desktop is the graphical interface, friendlier day to day. |
| What is Bash, and how does it differ from other shells? | A command-line shell for running commands and scripts, the default in most distributions. Shells differ in syntax and features. |
| How do you move around and manage files? | `cd` to change directory, `ls` to list. `cp`, `mv` and `rm` to manage files. |

# Chapter 2: Managing Files From the Command Line
![Section title card with the prompt line managing_files_from_command_line](images/linux-administration-i-06.png)

Monday, 09:00. The ticket says: "where does this server keep its logs?" There is no search box to ask. There is a map, though, and once you have it you stop guessing: everything on a Linux system hangs off one tree that starts at `/`, and every branch has a job. Logs live in `/var`, settings in `/etc`, your files in `/home`.

This chapter is the map, then three tools to work with it: `find` to locate things, `cp`, `mv` and `rm` to move them around, and wildcards to say "all of those" in one go.

## The map: the file system hierarchy

The Linux file system is one hierarchy, organized logically to be friendly and safe: system-level protection on one side, each user's privacy on the other. Every directory serves one purpose. It starts at the root directory `/`.

![filesystem](https://www.linuxfoundation.org/hs-fs/hubfs/Imported_Blog_Media/standard-unix-filesystem-hierarchy-1.png?width=1817&height=1001&name=standard-unix-filesystem-hierarchy-1.png)

Open a terminal, as you learned in Chapter 1, and look at the top of the tree. It is easier to remember by job than as one long list, so here it is in five groups.

### The root

| Directory | What lives there |
|---|---|
| `/` (root directory) | The root of the file system. Everything on a Linux system, every file and directory, stems from this directory.<br>![Terminal output of ls / listing the top-level root directories](images/linux-administration-i-07.png) |

### Programs and libraries

| Directory | What lives there |
|---|---|
| `/bin` (binary programs) | Essential binaries needed to boot and repair the system: the fundamental commands such as `ls` (list files), `cp` (copy) and `mv` (move).<br>![Terminal output of ls /bin listing executable programs in columns](images/linux-administration-i-08.png) |
| `/sbin` (system binaries) | Essential system administration binaries, required for maintenance and recovery. |
| `/lib` (libraries) | Essential shared libraries, including the C programming library, and the kernel modules used by various programs. They are needed to boot and to run commands on the root file system. Shared libraries end in `.so`; the Windows equivalent is the Dynamic Link Library (`.DLL`).<br>![Terminal output of ls /lib listing library directories and files](images/linux-administration-i-13.png) |
| `/usr` (user binaries and libraries) | User binaries, libraries and data files. It can be shared by several systems over a network, and its contents are usually read-only.<br>![Terminal output of ls /usr listing bin, lib, share, src and other subdirectories](images/linux-administration-i-18.png) |
| `/opt` (optional software) | A home for optional, add-on software packages, often from third parties.<br>![Terminal output of ls /opt listing installed application folders such as docker-desktop and google](images/linux-administration-i-15.png) |

`/usr` has a lot inside, and the rule of thumb is simple: if you cannot find a binary under `/bin` or `/sbin`, look in the `/usr` twin.

| Inside `/usr` | What it holds |
|---|---|
| `/usr/bin` | non-essential binaries for user programs (not under `/bin`? look here) |
| `/usr/sbin` | non-essential binaries for the system administrator (not under `/sbin`? look here) |
| `/usr/lib` | shared libraries used by `/usr/bin` and `/usr/sbin` |
| `/usr/include` | header files for C and C++ development |
| `/usr/local` | programs you install from source (Apache from source goes under `/usr/local/apache2`) |
| `/usr/src` | Linux kernel sources, header files and documentation |
| `/usr/share` | architecture-independent data shared by applications |

### Boot, hardware and settings

| Directory | What lives there |
|---|---|
| `/boot` (boot files) | The boot loader and kernel files needed for system startup.<br>![Terminal output of ls /boot listing kernel, initrd and grub files](images/linux-administration-i-09.png) |
| `/dev` (device files) | Special files that represent the devices connected to the system: hard drives, partitions, peripherals. Disks are block devices in Linux, shown as device files such as `/dev/sda` (with `1`, `2`, `3`... for partitions; NVMe disks look like `/dev/nvme0n1p1`), and USB devices appear under `/dev/bus/usb`. |
| `/etc` (system configuration) | System-wide configuration files and scripts: network settings, authentication, services, hardware, software.<br>![Terminal output of ls /etc listing configuration files and directories](images/linux-administration-i-11.png) |

The `b` at the start of each line below marks a block device, here an NVMe disk and its first partition:

```text
$ ls -l /dev/nvme0n1 /dev/nvme0n1p1
brw-rw---- 1 root disk 259, 0 Dec 18 10:43 /dev/nvme0n1
brw-rw---- 1 root disk 259, 1 Dec 18 10:56 /dev/nvme0n1p1
```

Four files in `/etc` that you will meet again and again:

| File | What it holds |
|---|---|
| `passwd` | user account information |
| `hosts` | a local table that maps host names to IP addresses, without asking DNS |
| `fstab` | file system mount information |
| `sudoers` | who may use `sudo` |

### People and their data

| Directory | What lives there |
|---|---|
| `/home` (home directories) | One subdirectory per user, for personal files and settings.<br>![Terminal output of ls /home showing the single user directory yousri](images/linux-administration-i-12.png) |
| `/root` (the root user's home) | The home directory of the root user, typically used for system administration tasks.<br>![Terminal output of sudo ls /root with a password prompt, listing the snap directory](images/linux-administration-i-16.png) |
| `/srv` (service data) | Data for services the system provides, such as web server content. |

### The moving parts

| Directory | What lives there |
|---|---|
| `/proc` (kernel and process information) | A pseudo-file system with information about running processes and kernel parameters. You use it to inspect and monitor them. |
| `/var` (variable data) | Files that change while the system runs: log files, mail spools, other frequently changing data.<br>![Terminal output of ls /var listing backups, cache, log, spool and other directories](images/linux-administration-i-19.png) |
| `/tmp` (temporary files) | Scratch space for applications and users. Contents are typically volatile and often deleted on reboot. Programs can share temporary data there without cluttering other directories, which helps keep the system stable.<br>![Terminal output of ls /tmp listing temporary files and directories](images/linux-administration-i-17.png) |

`/var` has its own sub-areas: `/var/spool` for data waiting to be processed (print queues, mail queues), `/var/tmp` for temporary files that are typically not preserved across reboots, and `/var/cache` for cached application data. That is where the ticket's answer lives: logs are in `/var`.

### Plugging things in

| Directory | What lives there |
|---|---|
| `/media` (removable media) | Where removable devices such as USB drives and optical discs are typically mounted, in a subdirectory.<br>![Terminal output of ls /media showing the yousri mount directory](images/linux-administration-i-14.png) |
| `/mnt` (mount points) | A directory often used for temporary file systems or network shares. An administrator can mount resources in subdirectories under it. |

Two habits for this map: keep your own projects in clear, well-organized directories, and use Tab completion when you navigate, which saves time and typos.

The map says where things should be. Next: what to do when you cannot remember.

## Finding a file: `find`

`find` looks for files by name, starting from a directory you choose and going through every subdirectory below it.

| Command | What it does |
|---|---|
| `find` | locates files by name (and, as you will see, by other criteria too) |

```bash
# find looks through a folder tree; -name matches the file name
find /path/to/search -name 'filename'
```

Replace `/path/to/search/` with the directory where the search should start, and `filename` with the name you want. A wildcard works too: to find every file with a `.txt` extension, use `"*.txt"`. For example, `find / -name myfile.txt` starts from the root directory `/` and looks for a file called `myfile.txt`. Here is every text file in a user's home directory:

```bash
# every file ending in .txt under /home/user (quotes stop the shell expanding
# *)
find /home/user -name "*.txt"
```

It searches `/home/user` and everything below it for names that end in `.txt`. `find` is a flexible tool: you can refine a search by directory, file type and more, and for more complex patterns you can use regular expressions. One warning from the book: starting from `/` can take a while to finish.

You can find things. Now you can move them, and, with one wrong flag, lose them.

## Copy, move, remove: `cp`, `mv`, `rm`

| Command | What it does |
|---|---|
| `cp` | Copies files or directories from one location to another. The source stays; the destination gets a duplicate. |
| `mv` | Moves or renames files or directories: it changes the location or the name of the source. |
| `rm` | Removes (deletes) files or directories. Deleted files are typically not recoverable. |

In one line each: `cp file1.txt /path/to/destination` copies a file, `mv file1.txt newname.txt` renames one, and `rm file1.txt` deletes one. The full set:

```bash
# Copy a file from the current directory to another directory
cp file.txt /path/to/destination/

# Copy a directory and its contents to another directory (use -r for recursive)
cp -r source_directory/ /path/to/destination/

# Move a file to another directory
mv file.txt /path/to/destination/

# Rename a file (move it to the same directory with a different name)
mv oldname.txt newname.txt

# Move a directory and its contents to another directory
mv source_directory/ /path/to/destination/

# Remove a file
rm file.txt

# Remove a file forcefully without asking for confirmation
rm -f file.txt

# Remove a directory and its contents (use -r for recursive)
rm -r directory/
```

Use `-r` with `cp` to work on a directory and everything in it.

> [!WARNING]
> `rm`, and `rm -r` most of all, deletes permanently: there is no trash can on the command line. Check the path twice before you press Enter, and consider `-i` (interactive), which asks before each deletion.

Typing one file name at a time gets old fast. There is a shortcut.

## Wildcards: saying "all of those"

Before the command runs, the shell expands patterns such as `*.txt` into the matching file names. That is path name expansion, also known as **wildcards** or glob patterns, and it works with `ls`, `cp`, `mv`, `rm` and more. For example, `cp *.txt /path/to/destination` copies every file with a `.txt` extension.

| Wildcard | Matches | Example |
|---|---|---|
| `*` | any sequence of characters | `*.txt` matches every file with a `.txt` extension |
| `?` | any single character | `file?.txt` matches `file1.txt` and `fileA.txt` |
| `[ ]` | a single character from a range or set | `[0-9]` matches any single digit |
| `[! ]` | any single character *not* in the range or set | `[!aeiou]` matches any character that is not a vowel |
| `{ }` | several patterns or options | `{file1,file2}.txt` matches `file1.txt` or `file2.txt` |
| `**` | recursive: directories and their contents | `**/*.txt` matches all `.txt` files in subdirectories |

Five patterns in action, each built on the one before.

List everything in the current directory with `*`, which matches any run of characters:

```bash
# * matches any run of characters: lists every name here
ls *
```

List only the files with one extension, with `*` and the extension:

```bash
# *.txt matches every name that ends in .txt
ls *.txt
```

Match names like `file1.txt` and `file2.txt` with `?`, which stands for one character:

```bash
# ? matches exactly one character: file1.txt, fileA.txt, ...
ls file?.txt
```

Match `fileA.txt` and `fileB.txt` with a character class in square brackets:

```bash
# [A-B] matches one character from the range A to B
ls file[A-B].txt
```

And combine them: every file with a single-digit number just before the `.txt`:

```bash
# any name that ends with a digit before .txt
ls *[0-9].txt
```

One catch: in Bash, `**` only recurses after `shopt -s globstar`. Without it, `**` is just two `*` and only reaches one directory down.

The rule that saves careers: a wildcard is only as careful as you are. **Preview with `ls` before you destroy.** `ls *.txt` shows exactly the files that `rm *.txt` would take, so look first.

Sam's ticket is closed: logs are in `/var`, and the lesson is that the map, plus `find`, plus a careful wildcard, gets you anywhere. But where do you read about a command you have never seen? That is Chapter 3.

### Quick-fire round

| Question | Answer |
|---|---|
| What is the default directory structure of the Linux file system? | A hierarchy that begins with the root directory. Every other directory stems from it. |
| What is an inode? | An index node: the unique identifier for the metadata that describes what we think of as a file, on a given file system. |
| How do you manage disk space? | With a file manager in the GUI, or in the terminal with `du` (disk usage) and `df` (disk free). |
| How is data organized? | Linux uses devices to receive, send and store data. Devices usually map to hardware (disks, USB sticks, keyboards); where none exists, the kernel offers pseudodevices you use as if they were physical. Formatting a partition writes a file system onto it, which organizes the data inside the Linux hierarchy. |
| Root directory versus home directory? | The root directory is the top of everything, and the home directory sits under it. A home directory holds one user's data; every registered user gets their own under `/home`. |
| How do you create and delete files and directories? | In the GUI (right-click, new folder) or the terminal: `mkdir` creates a directory, `touch` creates a file, `rm` deletes. |
| How do you locate files by name? | `find`: for all `.txt` files in `/home/user`, `find /home/user -name "*.txt"`. |
| What is path name expansion? | Wildcards such as `*`, `?`, `[ ]` and `{ }` match file names by pattern. `*.txt` matches every file with a `.txt` extension. |
| What are file permissions for, and how do you change them? | They control who can access and modify files. With `chmod`: `chmod 644 file.txt` gives the owner read and write, everyone else read-only. |

# Chapter 3: Getting Help in Red Hat Enterprise Linux
![Section title card with the prompt line getting_help_in_redhat_enterprise_linux](images/linux-administration-i-20.png)

Wednesday, 02:15. A server in a rack room, no browser, and Sam needs to remember what a flag on `tar` does. Nobody to ask, and no search engine to ask either. But the manual is on the machine, and so is a lot more. A good administrator is not the one who remembers every option; it is the one who knows where the answer is, and reaches it in ten seconds.

Here are the places to look, from the quickest to the most official.

## `man`: the manual page

`man` displays the manual page for a command: usage, options and what it does.

```bash
# man opens the manual page of ls
man ls
```

Move through the page with the arrow keys, and press `q` to exit.

![Manual page for the ls command opened with man ls, showing name, synopsis and options](images/linux-administration-i-21.png)

Manual pages are organized into sections, so a name can exist in more than one. If the first match is not the one you wanted, give the section number: `man 5 passwd` shows the file format description rather than the command.

## `info`: the longer read

`info` is a second documentation system, with more extensive explanations for some commands and concepts.

```bash
# info opens the GNU info manual of a command
info command
```

For example, the `tar` manual:

```bash
# the info manual of tar
info tar
```

![Info page for tar opened with info tar, showing its synopsis and usage forms](images/linux-administration-i-22.png)

Info pages are structured: use the arrow keys, `n` for the next page and `p` for the previous one. When a command has both, `man` gives you the short answer and `info` the deep one, so choose by how much you need.

## `/usr/share/doc`: what the package shipped with

Many packages install more documentation than a manual page: README files, changelogs, usage guides. It all lives under `/usr/share/doc`, mostly as plain text, so you can read it with any viewer.

| Command | What it does here |
|---|---|
| `cd` | changes into the documentation directory |
| `ls` | lists the available documentation packages |
| `less` | shows one documentation file, a screen at a time |

```bash
# cd = change directory
cd /usr/share/doc
# ls = list what is there
ls
# less shows a file one screen at a time (package_name is a placeholder)
less package_name/README
```

A real one, the `README.Debian` of the GCC package, read with `less`:

![README.Debian text for the GCC setup read with less, listing default compiler versions](images/linux-administration-i-23.png)

## Help from Red Hat itself

Red Hat has its own support: the customer support portal, with documentation, knowledge base articles and support tickets. When a problem is too complex to explain in a ticket, there is a command that explains it for you: `sosreport` gathers system information into a compressed tarball you can send to Red Hat support. It is a report on the system, an **SOS report**, and it can be what resolves a complex issue.

```bash
# sosreport collects system information into an archive, for support
sosreport
```

## Where to look first

A short route for any command you meet, from the quickest to the widest:

| Step | Where | How |
|---|---|---|
| 1 | The command itself | `ls --help` (or `-h`) prints a short usage summary |
| 2 | Manual pages | `man ls` |
| 3 | Info pages | `info cp`: often more detailed and structured than man |
| 4 | Online documentation | Many distributions publish command references and guides; search for "Linux command name documentation" |
| 5 | Forums and communities | Stack Exchange, Linux forums, Reddit's Linux subreddits |
| 6 | Books and guides | The in-depth explanation of each command's use |

The `--help` one-liner, since it is the fastest:

```bash
# --help prints a short usage summary of the command itself
ls --help
```

Sam found the flag in the `tar` manual and went back to bed. Reading is half of it. The other half is writing: saving what a command prints, and editing files. That is Chapter 4.

### Interview round

| Question | Answer |
|---|---|
| What does `man` do, and how do you use it? | It shows the manual page of a command: usage, options, functionality. Type `man` and the command, for example `man ls`. |
| `man` versus `info`: when do you use which? | Both are documentation systems. `man` is concise; `info` is more extensive, for in-depth explanations. Choose by the depth you need. |
| How do you reach package-specific documentation? | It is stored in `/usr/share/doc`. Go there, list the packages with `ls`, and read a file with `less`. |
| What does Red Hat offer for support? | A customer support portal with documentation, knowledge base articles and support tickets, plus the SOS report for troubleshooting. |
| What is an SOS report, and how do you make one in RHEL? | A collection of system information for troubleshooting complex issues. The `sosreport` command creates a compressed tarball you can share with Red Hat support. |

# Chapter 4: Creating, Viewing, and Editing Text Files
![Section title card with the prompt line creating_viewing_and_editing_text_files](images/linux-administration-i-24.png)

Thursday, 11:30. Rafael wants to see exactly what the server printed, and Sam is not going to paste forty lines into a chat. So the output goes into a file, and the file goes to Rafael. Text files are how Linux is configured, scripted and administered, so this chapter is about three things: sending output into files, editing them in the terminal, and editing them with a window.

## Sending output into a file: `>` and `>>`

By default a command prints to the screen. Redirection sends that output to a file, or on to another program. Two operators do the file part:

| Operator | What it does |
|---|---|
| `>` | Redirects output to a file, and overwrites the file if it exists. |
| `>>` | Appends output to the end of an existing file. |

```bash
# Redirect the output of a command to a file (overwrite if it exists)
command > output.txt

# Append the output of a command to an existing file
command >> output.txt
```

The difference is one character, and it matters: `>` creates a file or replaces what was in it, while `>>` adds to it without touching what is already there. When in doubt, ask yourself which of the two you would rather get wrong.

## Editing in the terminal: `vi` and `nano`

Linux has text editors that run in the terminal, both popular, and both open (or create) the file you name:

| Command | What it is |
|---|---|
| `vi` (vim) | A powerful, modal editor, with modes for navigating, inserting and running commands. |
| `nano` | A straightforward, user-friendly editor with basic editing capabilities. |

```bash
# vi is a terminal text editor
vi filename.txt

# nano is a simpler terminal text editor
nano filename.txt
```

Nano shows you what to do. Vi does not, so here is the first thing to know: in `vi` you press `i` to enter insert mode and type, and `Esc` to leave it. Vim has three primary modes (Normal, Insert and Visual), and `Esc` takes you back to Normal mode, where you run commands. To save and exit, go to Normal mode and type `:wq`, then press `Enter`.

## Editing with a window: `gedit` and `mousepad`

In a graphical environment, editors such as Gedit and Mousepad do the same job with menus and keyboard shortcuts.

| Command | What it opens |
|---|---|
| `gedit` | the Gedit graphical text editor |
| `mousepad` | the Mousepad graphical text editor |

```bash
# gedit is a graphical text editor
gedit filename.txt
```

Graphical editors are the friendlier choice for long edits. `vi` and `nano` are what you reach for in a terminal session, for a quick change on a server that has no desktop at all.

Rafael got his file, and Sam got a lesson: output goes where you point it, and text is the language of the system. Files are readable by someone, though. Who is that someone? That is Chapter 5: users and groups.

### Interview round

| Question | Answer |
|---|---|
| Why are text files essential for system administration? | They store configuration data, scripts and system information, which allows easy configuration management and automation. |
| Command-line editors (`vi`, `nano`) versus graphical ones (Gedit): when do you use which? | Command-line editors are for terminal sessions and quick edits. Graphical editors have a friendlier interface and are preferred for more extensive editing. |
| How do you create a text file, and open it in `vi`? | Create it with `touch` and edit it with `vi filename.txt`. For an existing file, `vi existing_file.txt`. |
| What are the modes in Vim, and how do you switch? | Normal, Insert and Visual. `Esc` goes from Insert to Normal, and `i` enters Insert. Commands run in Normal mode. |
| Why use Vim, and how do you save and exit? | It is highly configurable, with powerful text manipulation and a strong community. Press `Esc`, type `:wq`, press `Enter`. |

# Chapter 5: Managing Local Linux Users and Groups
![Section title card with the prompt line managing_local_linux_users_and_groups](images/linux-administration-i-25.png)

Monday, 09:00. Bard starts today. By 09:30 he needs an account, a password and a seat in the `developers` group, and the only person who can give him all three is whoever has superuser access. Today that is Sam.

Users and groups are how Linux decides who may do what, so this chapter is system security in its smallest unit: one person, one account, a few groups.

## Users and groups

| Term | What it is |
|---|---|
| User | An individual account that can log in to the system. |
| Group | A collection of users with similar privileges. |

Users are the people (and services) that act; groups let you grant something to many of them at once. Together they control file access, permissions and resource allocation. A group is how you say "all the developers may read this" without listing them one by one every time.

Effective management is what keeps this safe, and it never ends: review user accounts and group memberships regularly, and audit them.

## Becoming root: `su`

The superuser, usually called **root**, has elevated privileges and can do the administrative tasks that regular users cannot. You gain access with `su` (substitute user), or by logging in as root directly.

```bash
# su switches user (root by default); the - gives a full login environment
su -
```

It switches you to root, provided you know the root password. Be careful once you are there: root has unrestricted access to the system, so log in as root sparingly, and leave when the task is done.

## Creating the account

Four commands do the whole job of looking after accounts:

| Command | What it does |
|---|---|
| `useradd` | creates a new user account |
| `usermod` | modifies a user account's properties |
| `userdel` | deletes a user account |
| `passwd` | sets or changes a user's password |

For Bard, two lines:

```bash
# To create new user:
useradd username

# To set a password for the user:
passwd username
```

Set up the account's properties properly: home directory, default shell and group memberships. And audit them now and then, so accounts nobody uses do not pile up.

## Giving him the group

To put an existing user into a group, `usermod` takes the user's name and the group's name. To add `bard` to `developers`:

```bash
# usermod changes a user: -a appends, -G names the extra groups; bard joins
# developers
usermod -a -G developers bard
```

Two options, and the second one matters: `-G` says "change this user's group memberships", and `-a` says "append". With `-a`, Bard joins `developers` and keeps every other group he is in. Leave it out, and the groups you list *replace* his current ones.

Check that it worked:

```bash
# groups lists the groups a user belongs to
groups bard
```

It prints the groups `bard` belongs to.

The other half of the story is making the group itself, if it does not exist yet. That is `groupadd`:

```bash
# groupadd creates a group; -f means no error if it already exists
groupadd -f developers
```

`-f` makes the command succeed quietly when the group is already there. `groupadd` creates groups; it does not put users into them. That is `usermod`'s job, as above.

Bard is in, and he can log in. Now: what exactly may he touch once he does? That is permissions, and it has a series of its own.

### Account questions

| Question | Answer |
|---|---|
| Why do user accounts and groups matter, and why manage them well? | Accounts give individual access; groups manage privileges. Good management is essential for security, access control and resource allocation. |
| User versus group, and how do they work together? | Users are individual accounts, groups are collections of users. Groups grant permissions to many users at once, which simplifies access control. |
| How do you create a user? | With `useradd`: `sudo useradd newuser` creates an account named `newuser`. |
| What is superuser access, how do you get it, and what are the precautions? | The superuser, "root", has elevated privileges. Use `su`, and use it sparingly, because it gives unrestricted access. |
| How do you set or change a password? | With `passwd`. Use strong passwords, change them regularly and protect the password hashes. |

# Chapter 6: Controlling Access to Files with Linux File System Permissions
![Section title card with the prompt line controlling_access_to_files_with_linux_file_system_permissions](images/linux-administration-i-26.png)

Bard is in the `developers` group. Which files can that group read, write or run? Permissions answer that, and the answer grew too big for a chapter of notes. It now has its own series, rewritten with tested examples and the corrections listed there (the umask digits and how deletion is decided):

| Page | What it covers |
|---|---|
| [Part 1: Linux file permissions](/fields/system-administration/linux-basics/permissions/file-permissions.md) | read, write and execute for owner, group and others, symbolic and numeric `chmod`, `chown`, `chgrp` and `umask` |
| [Part 2: SUID, SGID, sticky bits and ACLs](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md) | special bits, a shared team folder with a default ACL, and NFS root squash |
| [Quick guide](/fields/system-administration/linux-basics/permissions/quick-guide.md) | just the steps |

# Chapter 7: Monitoring and Managing Linux Processes
![Section title card with the prompt line monitoring_and_managing_linux_processes](images/linux-administration-i-31.png)

Friday, 16:05. The build server crawls. Something is eating a whole CPU, and Sam has about four jobs of his own running too. To fix it he needs to do four things, in order: find the process, tame the jobs he owns, stop the one that misbehaves, and watch the machine while it recovers.

Processes are how a Linux system does everything, so monitoring and managing them is how you keep it stable, use resources well and keep it responsive for users. This chapter takes those four steps one by one.

## Find it: `ps` and `pstree`

`ps` lists the running processes: each one's process ID (PID), CPU and memory use, and more, and you can customize the output to view specific details. To find the PID of a process that eats too much CPU:

```bash
# ps aux lists all processes (a = all users, u = user format, x = also those
# without a terminal)
# grep keeps only the lines that contain the process name
ps aux | grep <process_name>
```

Read it left to right:

| Piece | What it does |
|---|---|
| `ps` | "process status": lists information about running processes |
| `a` | processes of all users that have a terminal |
| `u` | user-oriented format: who started each process, plus CPU and memory usage |
| `x` | adds the processes that have no terminal, such as background and daemon processes |
| `\|` (pipe) | sends the output of `ps` as input to the next command |
| `grep <process_name>` | keeps only the lines that match the name you give it |

So `ps aux` produces the full list, with PIDs, users, CPU, memory and the command, and the pipe hands it to `grep`, which filters it down to the one you care about. With a process named "myapp":

```bash
# list all processes, keep the lines that mention myapp
ps aux | grep myapp
```

Here is `ps` and `ps aux` on a real machine:

![Terminal output of ps and ps aux listing running processes](images/linux-administration-i-32.png)

And `ps aux` piped through `grep bash`, which leaves only the matching lines, each with its PID, owner and other details:

![Terminal output of ps aux piped through grep bash, showing matching bash processes](images/linux-administration-i-33.png)

For who started what, `pstree` draws the processes as a tree, which makes parents and children easy to see:

![Terminal output of pstree showing the process tree rooted at systemd](images/linux-administration-i-34.png)

`ps` and `pstree` together help you diagnose issues and understand how the processes on your system are connected. Sam has the PID. Before he stops it, a word on the jobs in his own terminal.

## Juggle your own jobs: `bg`, `fg`, `jobs`

A **job** is a command running under your current shell. Three commands move jobs between the foreground, where you interact with them, and the background, where they run without you:

| Command | What it does |
|---|---|
| `bg` | resumes a stopped job in the background, so it continues without interaction |
| `fg` | brings a background job to the foreground, to see its output or give it input |
| `jobs` | lists the jobs of your current shell session, background or stopped, with their job IDs |

Say you ran a command in the foreground by accident and it is hogging your terminal. Press `Ctrl+Z` to stop it, then `bg` to let it carry on in the background:

```bash
# Run a job in the foreground
myjob

# Suspend the job (press Ctrl+Z)
[1]+  Stopped    myjob

# Resume the job in the background using 'bg'
bg
[1]+ myjob &

# The job is now running in the background.
```

Or bring it back to interact with it directly, with `fg`:

```bash
# Run a job in the foreground
myjob

# Suspend the job (press Ctrl+Z)
[1]+  Stopped    myjob

# Resume the job in the foreground using 'fg'
fg

# You can now interact with the job.
```

To start a job in the background right away, end the command with `&`. Then `jobs` lists what is running:

![Terminal output of sleep 60 in the background followed by jobs showing it running](images/linux-administration-i-35.png)

```bash
# Start a job in the background
sleep 60 &

# List the background jobs
jobs
```

`sleep 60` waits for 60 seconds, and `&` keeps it out of your way. The output looks like this:

```bash
[1]+  Running                 sleep 60 &
```

`[1]+` is the job ID (1 here), and the job is running in the background. You can use that number to bring the job to the foreground or send it signals.

Which one when? It depends on whether you need to talk to the job:

| Run it in the foreground when... | Run it in the background when... |
|---|---|
| you need to interact with it directly, watch its output live and give it input | you want to multitask: start several things, like a download, a script and a compile, without waiting for each |
| you want immediate feedback, such as error messages and progress, for debugging | it does not need your constant attention, or it takes a long time (big transfers, backups, updates) |
| you want fine-grained control: pause, resume and stop it with shortcuts | a script should start it without blocking its own execution |

Sam's own jobs are tidy now. Time for the one that is not.

## Stop it: `kill` and `pkill`

`kill` ends a process by sending it a signal. It is a powerful tool for processes that misbehave or stop responding. `pkill` does the same, but it finds processes by name or other attributes instead of by number, which is more convenient for ending several at once.

| Command | What it does |
|---|---|
| `kill` | terminates a process by sending a signal, by PID |
| `pkill` | terminates processes by name or other attributes |

The polite way first. To ask the process with a given PID to end:

```bash
# kill sends a signal (SIGTERM by default) to the process with that id
kill <PID>
```

With a real PID, 1234:

```bash
# send the default signal (SIGTERM) to process 1234
kill 1234
```

By default `kill` sends TERM. A different signal goes after `-s`, by name or by number. To send HUP (hang-up) to process 5678:

```bash
# -s HUP names the signal to send to process 5678
kill -s HUP 5678
```

Or the same signal by its number (HUP is 1):

```bash
# the same signal by number: 1 = HUP
kill -1 5678
```

To end every process with a given name, use `pkill`:

```bash
# pkill finds processes by name instead of id
pkill myprocess
```

And the last resort. If the process does not answer TERM, the KILL signal (number 9) ends it by force:

```bash
# -9 = SIGKILL: the process cannot catch it
kill -9 1234
```

Replace 1234 with the real PID, and remember that stopping processes can affect system stability, so use these with care.

### The signals you will meet

| Signal | What it does |
|---|---|
| `SIGHUP` (1) | the hang-up signal, often used to tell a process to reload its configuration or restart |
| `SIGINT` (2) | the interrupt signal: what you send with `Ctrl+C` |
| `SIGQUIT` (3) | like SIGINT, but it also produces a core dump, which can help with debugging |
| `SIGKILL` (9) | forcefully terminates a process, with no cleanup: a last resort |
| `SIGUSR1` (10), `SIGUSR2` (12) | user-defined signals, for custom actions inside a process |
| `SIGPIPE` (13) | generated when a process writes to a pipe with no readers, which is how broken pipes are detected |
| `SIGALRM` (14) | the alarm signal: sets a timer that triggers an action after a specified time |
| `SIGTERM` (15) | asks a process to terminate gracefully, so it can clean up before exiting |
| `SIGCONT` (18), `SIGSTOP` (19) | `STOP` pauses a process and `CONT` resumes a paused one |

### Why `kill -9` is the last resort

TERM asks. KILL does not. With TERM, the process can clean up, save its state, release its resources and exit properly, which is why it is the preferred way. With KILL it is halted at once, with no chance to finish what it was doing. The advice is: try TERM first, and use `kill -9` only when the process is unresponsive and nothing else works.

The price of the shortcut:

| What can go wrong | Why |
|---|---|
| Data corruption | The process was in the middle of writing or changing data, and it is left inconsistent. |
| Resource leaks | Memory, file handles or network sockets it had allocated may not be released properly, which can affect performance. |
| Incomplete transactions | Operations that need proper cleanup, such as database updates, can be left half done. |

If it already happened, here is what to do about each damage. Not all of it can be fixed, and how bad it is depends on what the process was doing when it died:

| Problem | What to do |
|---|---|
| Corrupted data | Restore it from backups, if you have them. Consistency matters most for critical data. |
| Leaked resources | Close the file handles, release the memory and close the sockets the process allocated. The system sometimes cleans up some of them on its own, but not all. |
| Applications with their own recovery (databases, for example) | Follow the recovery procedure in the application's documentation. |
| Damaged file system | Run a file system check, for example `fsck` on ext4 (next). |
| Stopped service | Once data and resources are sorted, restart the application or service. |
| It happening again | Better process management, monitoring and error handling; regular backups and data validation; better monitoring and logging, to catch issues earlier and avoid needing `kill -9` at all. |

### When the file system took the hit: `fsck`

`fsck` (file system consistency check) examines a file system and repairs inconsistencies. The exact tool depends on the file system type (ext4, xfs, btrfs...); `e2fsck` is the one for ext2, ext3 and ext4.

| Command | What it does |
|---|---|
| `fsck` | checks and repairs file systems for errors and inconsistencies |

> [!WARNING]
> Run `fsck` on an unmounted file system, or during system boot. Checking a mounted one can cause data corruption. For the root file system that means during boot or from a rescue environment, because you cannot unmount the root while you are using it.

The syntax, with `[options]` and `[device]` as placeholders you replace (switches such as `-f` and `-y` each have their own function):

```bash
# fsck checks and repairs a filesystem; [options] and [device] are
# placeholders
sudo fsck [options] [device]
```

A basic check of the root file system, repairing automatically where possible:

```bash
# fsck -y checks / and answers yes to every repair question
sudo fsck -y /
```

And the ext-family tool directly:

```bash
# e2fsck checks an ext2/3/4 filesystem; -f forces a check even if it looks
# clean
sudo e2fsck -f /dev/sdXY
```

- `sudo`: runs with superuser privileges, which file system checks require.
- `e2fsck`: checks and repairs ext2, ext3 and ext4.
- `-f`: forces the check even if the file system appears clean.
- `/dev/sdXY`: replace it with the device and partition you want to check; the first partition on the first SATA drive would be `/dev/sda1`.

It prints its progress, and what it repaired. A simplified example of the output (the placeholders stand for real numbers):

```text
e2fsck 1.45.6 (20-Mar-2020)
/dev/sdXY: clean, XXX/YYY files, ZZZ/TTT blocks
[...]
Pass 1: Checking inodes, blocks, and sizes
Pass 2: Checking directory structure
Pass 3: Checking directory connectivity
Pass 4: Checking reference counts
Pass 5: Checking group summary information
<file system details...>
<additional checks...>
/dev/sdXY: ***** FILE SYSTEM WAS MODIFIED *****
/dev/sdXY: XXX/YYY files (ZZ.Z% non-contiguous), PPP/RRR blocks
[...]
```

The output tells you how many files and blocks were checked and what was fixed. "FILE SYSTEM WAS MODIFIED" means changes were made to correct inconsistencies. You reach for `fsck` when you suspect file system errors, for maintenance, and as part of system recovery.

The process is gone. Did the machine recover?

## Watch it: `top` and `nice`

`top` is a dynamic, interactive tool with real-time information about the system's processes: CPU and memory use, process details and more. It is how you see which processes use too many resources, right now.

```bash
# top shows the running processes live
top
```

![Terminal output of top showing system summary and processes sorted by CPU usage](images/linux-administration-i-36.png)

Without options it opens a live screen, with the summary at the top and the processes below. What to look at, and the keys to use:

| On the screen | What it tells you, and what to press |
|---|---|
| Load averages | at the top: an overview of system activity |
| System information | memory usage, CPU statistics and more, in the header |
| Process list | sorted by CPU usage by default. Arrow keys to move; `k` to send a signal to the selected process (`15` for SIGTERM); `r` to renice it (change its priority); `q` to quit |
| Sorting | `P` sorts by CPU usage, `M` by memory usage |
| Filtering | `o` filters the processes by an attribute such as user or command name |
| Searching | `L` locates a string |
| Colours and settings | processes can be colour-coded by resource usage; `z` toggles colour, `Z` changes the colour mapping, and `W` writes your settings to the configuration file |
| Help | `h` shows the list of keyboard shortcuts |

If a process is not misbehaving, only greedy, you do not need to kill it. Give it a lower priority and let it yield: that is `nice`.

| Command | What it does |
|---|---|
| `nice` | adjusts the scheduling priority of a process: how it competes for CPU |

```bash
# nice -n 10 runs the command with niceness 10 (a lower priority)
nice -n 10 mycommand
```

`-n 10` sets the niceness to 10, and `mycommand` is the command or script to run. The value goes from -20 (highest priority) to 19 (lowest), with 0 the default. A process with a lower priority yields the CPU to higher-priority ones when they compete. Note that raising a process's priority (giving it more CPU time) typically needs superuser privileges, since lowering it is the thing a regular user is more commonly allowed to do.

Why -20 to 19? The range is inherited from Unix, where it has been used for decades, which is why Unix-like systems read the same values the same way:

| Value | Meaning |
|---|---|
| negative (down to -20) | higher priority: -20 is the highest, and -1 beats the default |
| 0 | the default: neither favoured nor penalized |
| positive (up to 19) | lower priority: 19 is the lowest, and it yields CPU time to the rest |

The feel of it is intuitive: a lower number says "this one is important". In practice you meet this range with `nice` and with `renice`, which changes the priority of a process that is already running.

Sam's build server is calm again. The next time something eats the CPU, he knows the four steps: find, tame, stop, watch. Next chapter: the processes that should always be running, and who starts them.

### Process questions

| Question | Answer |
|---|---|
| `ps` versus `top`? | `ps` is static: it lists processes once. `top` is dynamic: it gives real-time information about processes and system performance, is interactive, and updates continuously. |
| `kill` or `pkill`? | `kill` when you know the PID of the process. `pkill` to kill processes by name or other attributes. |
| How do you prioritize a process over others without killing them? | Change its nice value: a higher value gives lower priority, a lower value gives higher priority. For a process that is already running, use `renice`, for example `renice -n -10 -p 123` for PID 123. |

# Chapter 8: Controlling Services and Daemons
![Section title card with the prompt line controlling_services_and_daemons](images/linux-administration-i-37.png)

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

### Service questions

| Question | Answer |
|---|---|
| Why enable or disable a service at boot? | Enabling means the service starts automatically when the system boots, so it is available. Disabling prevents that, which suits services only needed on demand. |
| How do you check the status of a service? | `systemctl status <service>`: the status, the log and other information about the service. |
| Starting versus enabling a service? | Starting runs it immediately. Enabling makes it start automatically during system boot. |
| Can you customize a service's startup options? | Yes, by editing its service unit file, usually found in `/etc/systemd/system/`, to set specific behaviors. |

# Chapter 9: Configuring and Securing OpenSSH Service
![Section title card with the prompt line configuring_and_securing_openssh_service](images/linux-administration-i-38.png)

Tuesday, 22:10. Sam is on a train, and the server he has to fix is in a rack three cities away. Between the two sits the one door every Linux machine leaves open on purpose: SSH. It is also the door strangers try first, so the question is not whether to open it, but how to lock it properly.

OpenSSH is the critical component of remote access and management. This chapter covers four things: reaching a remote command line with SSH, logging in with keys instead of passwords, customizing the SSH service, and restricting who may log in.

## The pieces

| Name | What it is |
|---|---|
| `ssh` | the command that connects to a remote system using SSH |
| `ssh-keygen` | the tool that generates SSH key pairs |
| `sshd` | the OpenSSH server daemon |
| `sshd_config` | the main configuration file of the OpenSSH server (`/etc/ssh/sshd_config`) |
| `authorized_keys` | the file that stores the public keys allowed to log in (`~/.ssh/authorized_keys`) |

## Four steps to key-based login

Key-based authentication is the common security practice. It is more secure than a password: it relies on cryptographic keys, which are hard to guess and resistant to brute-force attacks, and you can protect a key with a passphrase for another layer. You get rid of the passwords altogether. Four steps:

**1. Generate the key pair.** `ssh-keygen` makes a private key (which stays with you) and a public key (which you give away):

```bash
# ssh-keygen creates a key pair; -t is the key type, -b the size in bits
ssh-keygen -t rsa -b 2048
# This command generates an RSA key pair with a key length of 2048 bits.
```

(Ed25519, with `-t ed25519`, is the modern alternative to RSA.)

**2. Copy the public key to the server.** Use `ssh-copy-id`, or copy the contents of the public key file into `~/.ssh/authorized_keys` on the remote server yourself.

**3. Configure SSH.** Edit `/etc/ssh/sshd_config`. You can change the default SSH port, turn off password authentication and enforce other security settings.

**4. Restart the service**, to apply the change: `systemctl restart sshd`. (The service is `sshd` on Red Hat systems and `ssh` on Debian and Ubuntu.)

After these four steps, nobody needs a password to log in, and nobody can guess one.

## Locking the door further

The same `sshd_config` is where you adapt the service to your organization's security policies:

- **Restrict who may log in.** The `AllowUsers` and `AllowGroups` directives name the users or groups that are allowed. Everyone else is refused before anything else happens.
- **Change the default port (22).** It makes your SSH service harder to find for unauthorized users, which minimizes exposure to common attacks. It is a basic measure, not a replacement for keys.
- **Customizing the service** also lets you control access, enforce security settings and improve the service's performance.

Sam's train is nearly at the station, and the door now opens for exactly one person. Next chapter: when something does go wrong in the night, the machine keeps a diary, and it is worth knowing how to read it.

### Questions about SSH

| Question | Answer |
|---|---|
| Why is key-based authentication more secure than passwords? | It relies on cryptographic keys, which are difficult to guess and resistant to brute-force attacks. Keys can also be protected with passphrases. |
| Why customize the SSH service configuration? | To adapt it to your organization's security policies and requirements: control access, enforce security settings, improve performance. |
| How do you restrict SSH logins to certain users or groups? | In `sshd_config`, with the `AllowUsers` or `AllowGroups` directives. |
| Why change the default port? | Port 22 is where everyone looks first. Moving it makes the service harder to find, a basic practice to minimize exposure to common attacks. |

# Chapter 10: Analyzing and Storing Logs
![Section title card with the prompt line analyzing_and_storing_logs](images/linux-administration-i-39.png)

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

To see the log of one service or application, filter by unit with `-u`. For the SSH service:

```bash
# -u shows the log of one unit (the ssh service)
journalctl -u ssh
```

Another filter, `-t`, selects by the syslog identifier: the name a program logs under.

## Keeping the diary across reboots

Depending on the setup, the journal may live in memory only, and then a reboot erases the very evidence Sam needs. A persistent journal stores entries across reboots, so log data is preserved for historical analysis. You set it in the journal's configuration, the `Storage=` setting in `/etc/systemd/journald.conf` (`persistent` stores it on disk, under `/var/log/journal`).

## Keeping the clock honest

Accurate system time is critical for log analysis: a log entry is only as useful as the time it carries. `timedatectl` views and configures the system's time settings, such as the time zone and NTP synchronization.

## Not letting the diary eat the disk: log rotation

**Log rotation** is archiving and managing log files so they do not consume too much disk space. It archives older logs, compresses them and starts a fresh file, which keeps log files from filling the file system and also preserves historical log data. `logrotate` automates it. To configure rotation for specific log files, add your own configuration files in `/etc/logrotate.d/`, which define the rules for rotating and managing those files.

Sam found the 03:00 restart in `journalctl`, with the right time on it. What about the network the server restarted into? That is next.

### Questions about logs

| Question | Answer |
|---|---|
| Why do logs matter for system administration? | They record system events and activities, which is crucial for diagnosing issues, monitoring performance and ensuring security. |
| What is log rotation, and why is it needed? | Archiving and managing log files so they do not use too much disk space: older logs are archived and compressed, the file system does not fill up, and history is preserved. `logrotate` automates it. |
| How do you search the journal for specific entries? | With options such as `-u` (filter by unit) or `-t` (filter by syslog identifier). For example, `journalctl -u ssh` shows the SSH-related logs. |
| How do you configure rotation for specific log files? | With custom configuration files in `/etc/logrotate.d/`. |

# Chapter 11: Managing Red Hat Enterprise Linux Networking
![Section title card with the prompt line managing_redhat_enterprice_linux_networking](images/linux-administration-i-40.png)

Monday, 11:00. A new server is racked, powered on and perfectly healthy, and nobody can reach it. A well-configured network is what lets servers talk to each other, stay connected and reach the internet, so this chapter is about validating a network configuration, configuring it with `nmcli`, and the pieces around it: hostnames and name resolution.

## The tools

| Tool | What it does |
|---|---|
| `nmcli` | the command-line client for NetworkManager, used for network configuration |
| `nm-connection-editor` | the graphical tool for editing network connections |
| `hostnamectl` | views and configures the system's hostname |
| `resolv.conf` | the configuration file for DNS name resolution settings |
| `ifconfig` | the older command for viewing and configuring network interfaces |

NetworkManager is the utility that manages network connections. It simplifies network configuration, with an intuitive way to manage interfaces and connections. (`ifconfig` is the older tool; `ip addr` is the modern way to see addresses.)

## Four `nmcli` steps

**List the connections that exist:**

```bash
# nmcli is the NetworkManager command line; this lists the connections
nmcli connection show
```

**Create a new one.** To add an Ethernet connection on the interface `eth0`:

```bash
# add a new ethernet connection on the interface eth0
nmcli connection add type ethernet ifname eth0
```

This creates a new Ethernet connection for `eth0`. If you do not name it, NetworkManager picks a name itself (for example `ethernet-eth0`), and the next commands, which call it `eth0`, would not find it. Add `con-name eth0` to give it that name:

```bash
# the same, with the connection named eth0 as well
nmcli connection add type ethernet con-name eth0 ifname eth0
```

**Modify its settings.** To set a static IP address, use `nmcli connection modify`:

```bash
# set the IPv4 address (with prefix length) of the connection eth0
nmcli connection modify eth0 ipv4.addresses 192.168.1.10/24
```

The address comes with a prefix length (`/24`, not a subnet mask), and the gateway goes in the same way, in `ipv4.gateway`. For a fully static setup also set `ipv4.method manual`.

**Activate it:**

```bash
# bring the connection eth0 up
nmcli connection up eth0
```

With those four commands, the system is properly connected and able to communicate with other devices.

## A name for the machine

The hostname identifies a system on a network, so setting it is essential for system identification and proper network communication (`hostnamectl` does it). `resolv.conf` is where the DNS settings live: the DNS servers and search domains used to resolve host names. And if you prefer clicking to typing, `nm-connection-editor` configures connections through a graphical interface.

The server is reachable, and it has a name. Now the question every administrator gets next: how do I move files to it?

### Questions about networking

| Question | Answer |
|---|---|
| What is NetworkManager, and why use it in RHEL? | A utility for managing network connections. It simplifies network configuration and manages interfaces and connections in an intuitive way. |
| How do you configure a static IP address with `nmcli`? | With `nmcli connection modify`, as above: the address with its prefix length, and the gateway. |
| Why set the hostname? | It identifies a system on a network, which is essential for system identification and proper network communication. |
| What is `resolv.conf` for? | It holds the DNS name resolution settings: the DNS servers and search domains used for host name resolution. |
| Can you configure connections graphically in RHEL? | Yes, with `nm-connection-editor`. |

# Chapter 12: Archiving and Copying Files Between Systems
![Section title card with the prompt line archiving_and_copying_files_between_systems](images/linux-administration-i-41.png)

Friday, 17:30. The project folder has to be on the backup server before the weekend. Sam needs three tools, and each does a different job: `tar` bundles many files into one, `scp` carries something across securely, and `rsync` keeps two places in step. They are essential for backing up, transferring and managing files efficiently.

## Bundling: `tar`

`tar` creates, extracts and manages archive files. The name stands for "**tape archive**", and it is commonly used on Unix-like systems. An archive stores groups of files and directories efficiently, preserving the structure, so it is easy to store and transfer.

To create an archive of the `files/` directory (`-c` create, `-v` verbose, `-f` the archive file's name):

```bash
# tar: -c create an archive, -v list files as it goes, -f archive file name
tar -cvf archive.tar files/
```

You get an archive named `archive.tar` containing the files from `files/`. The switches you will use, with an example each:

| Switch | What it does | Example |
|---|---|---|
| `-c` | creates a new archive | `tar -cf archive.tar file1.txt file2.txt` |
| `-x` | extracts the contents of an archive | `tar -xf archive.tar` |
| `-t` | lists the contents without extracting | `tar -tf archive.tar` |
| `-f` | names the archive file; give it every time, followed by the name | `tar -cf mydata.tar files...` |
| `-v` | verbose mode: shows what is being archived or extracted, which tracks progress | `tar -cvf archive.tar files...` |
| `-z` | gzip compression: a `.tar.gz` or `.tgz` file | `tar -czf archive.tar.gz files...` |
| `-C` | a different directory as the extraction destination | `tar -xf archive.tar -C /path/to/destination` |
| `-r` | appends files to an existing archive | `tar -rf archive.tar additional_file.txt` |
| `--delete` | removes specific files from an existing archive | `tar --delete -f archive.tar files...` |
| `--exclude` | leaves out files that match a pattern | `tar --exclude='*.log' -cf archive.tar directory` |
| `--preserve-permissions` | when extracting, sets file permissions to those recorded in the archive (this is the default for the superuser) | `tar --preserve-permissions -xf archive.tar` |

Real examples: `tar -czf mydata.tar.gz file1.txt file2.txt` makes a compressed archive, `tar -xf mydata.tar -C /mydata/backup` extracts one into another directory, and `tar --exclude='*.log' -cf mydata.tar mydata_directory` leaves the logs out.

## One-time delivery: `scp`

`scp` stands for "secure copy": it copies files and directories between local and remote hosts, using SSH for the transfer, so the data travels over an encrypted connection and suits sensitive data. Current OpenSSH versions use the SFTP protocol under the hood. The shape is `user@host:path` for the remote side:

```bash
# scp = secure copy over SSH; user@host:path is the remote side
scp localfile.txt user@remote_server:/path/to/destination/
```

Replace `user`, `remote_server` and the destination path as needed. The file is securely copied to the destination on the remote server. It works in both directions, local to remote:

```bash
# copy a local file to the remote host
scp file.txt user@remote-host:/path/to/destination
```

and remote to local:

```bash
# copy a remote file to a local folder
scp user@remote-host:/path/to/file.txt /local/destination
```

It can even copy between two remote hosts: `scp user1@host1:/path/to/file user2@host2:/destination/`. It supports both password and SSH key-based authentication, and it can preserve permissions, timestamps and ownership.

If the SSH port is not the default 22, give it with `-P` (capital P for `scp`):

```bash
# -P gives the SSH port (capital P for scp)
scp -P 2222 file.txt user@remote-host:/path/to/destination
```

| Switch | What it does | Example |
|---|---|---|
| `-P port` | a custom SSH port (the default is 22) | `scp -P 2222 local_file.txt remote_user@remote_host:/path/` |
| `-p` | preserves permissions, timestamps and ownership | `scp -p local_file.txt remote_user@remote_host:/path/` |
| `-r` | copies directories and their contents recursively | `scp -r local_directory remote_user@remote_host:/path/` |
| `-q` | quiet mode: suppresses non-error messages | `scp -q local_file.txt remote_user@remote_host:/path/` |
| `-v` | verbose mode: details of the transfer | `scp -v local_file.txt remote_user@remote_host:/path/` |
| `-C` | compression during the transfer, which reduces the bandwidth used | `scp -C local_file.txt remote_user@remote_host:/path/` |
| `-l limit` | limits the bandwidth, in Kbit/s, so the transfer does not use it all | `scp -l 1000 local_file.txt remote_user@remote_host:/path/` |
| `-F file` | an alternative SSH configuration file | `scp -F /path/to/ssh_config local_file.txt remote_user@remote_host:/path/` |
| `-i file` | the SSH identity (private key) file to authenticate with | `scp -i /path/to/private_key local_file.txt remote_user@remote_host:/path/` |

## Keeping in step: `rsync`

`rsync` copies and synchronizes files and directories between a source and a destination, efficiently. It is particularly useful for remote synchronization, and for keeping the same data on several systems. The general shape:

```bash
# rsync copies files, sending only the differences
rsync [options] source destination
```

What makes it different from `scp`:

| Feature | What it means |
|---|---|
| Incremental transfer | only the differences between source and destination are transferred, which reduces transfer time |
| Remote synchronization | works between local and remote systems, using SSH |
| Partial transfers | an interrupted transfer can resume where it left off (with `--partial`) |
| Bandwidth limitation | you can limit the bandwidth `rsync` uses |
| Filtering | include or exclude specific files or directories |

The switches that matter first:

| Switch | What it does |
|---|---|
| `-a`, `--archive` | archive mode, the common choice for most synchronization tasks: preserves permissions, timestamps and other attributes |
| `-v`, `--verbose` | detailed output, including the names of the files being transferred |
| `-r`, `--recursive` | copies directories and their contents recursively |
| `-z`, `--compress` | compression during the transfer, which can reduce network traffic |
| `-h`, `--human-readable` | file sizes in a human-readable format |
| `-n`, `--dry-run` | a dry run: shows what would be done without changing anything, for previewing |

To synchronize a local directory to a remote server:

```bash
# -a archive mode (keeps permissions, times, links), -v verbose, -z compress
# while sending
rsync -avz /local/directory/ user@remote_server:/remote/directory/
```

And the other way, remote to local:

```bash
# the same, in the other direction: remote to local
rsync -avz user@remote_server:/remote/directory/ /local/directory/
```

Mind the slash at the end of the source:

```bash
# trailing / on source/ means: copy its contents, not the folder itself
rsync -avz source/ user@remote_server:/path/to/destination/
```

The files and directories from `source/` are synchronized with the location on the remote server. It works for two local directories too: just give local paths as the source and the destination.

## Which one, when?

| Reach for... | When |
|---|---|
| `scp` | a one-time secure copy; you are sending a single file or a few files to another system; the task is simple and needs no ongoing synchronization |
| `rsync` | you synchronize directories regularly and want minimal data transfer; the files are many and change over time; you want backups or a mirror where source and destination end up identical |

Both need SSH key or password access to the remote system. `scp` shows a progress indicator as it copies, and `rsync` does with `--progress`. (`scp` is not the only secure way: SFTP is another, and so is `rsync` over SSH.)

The weekend backup is a good `rsync`: one command, and from Saturday on only what changed travels. The files are safe. Next chapter: getting software onto the machine in the first place.

### Questions about archives and copies

| Question | Answer |
|---|---|
| Archiving versus compressing? | Archiving bundles multiple files or directories into one file, preserving their structure and permissions. Compressing reduces the size of a file or archive to save storage space. The two are often combined, as in `tar`. |
| How do you extract a tar archive? | `tar -xvf archive.tar`: `-x` extracts, and the files and directories are unpacked from the archive. |
| Is `scp` the only secure way to copy files between systems? | No. There are also SFTP (SSH File Transfer Protocol) and `rsync` over SSH. The choice depends on your requirements. |
| Can `rsync` synchronize two local directories? | Yes: give local paths as the source and destination. |
| Why compress tar archives? | The archive is smaller, which is more efficient for storage and transfer, and it can save bandwidth and time during transfers. |

# Chapter 13: Installing and Updating Software Packages
![Section title card with the prompt line installing_and_updating_software_packages](images/linux-administration-i-42.png)

Thursday, 10:00. A security patch is announced for a library that every server uses. Sam has to get it onto the machines today, and that depends on two things he may have skipped: whether the system is allowed to receive updates at all, and which tool installs them. Software is the heart of the system, and managing it properly is vital for stability and security.

This chapter has three parts: attaching a system to a subscription, working with RPM packages, and letting Yum do the heavy lifting.

## Allowed to update: `subscription-manager`

Attaching a system to a subscription is what lets it receive software updates, security patches and support from the software provider. On Red Hat, the tool is `subscription-manager`, a command-line tool for attaching systems to subscriptions, and this chapter needs a system running a distribution that uses subscription-based software management.

```bash
# subscription-manager registers and manages Red Hat subscriptions
subscription-manager [options]
```

To register a system with a Red Hat account:

```bash
# register this system with a Red Hat account
subscription-manager register --username=myusername --password=mypassword
```

Replace `myusername` and `mypassword` with your own credentials. `register` registers the system, and `--username` and `--password` provide the credentials. One caution: a password typed in a command line stays in your shell history, and others can see it while the command runs, so prefer to leave `--password` out and let the tool ask for it.

## Installing: `rpm` and `yum`

RPM packages are a common way to distribute software on Linux, and Yum is a package manager that simplifies installing, updating and removing them. Two tools, two levels:

| Tool | What it is |
|---|---|
| `rpm` | the low-level command-line tool for working with individual RPM packages |
| `yum` | the high-level package manager: it handles dependencies and simplifies package installation and updates on Red Hat-based systems |

(On recent Red Hat releases `yum` is the older name for `dnf`, and the commands carry over.)

The shapes:

```bash
rpm [options] package.rpm
yum [options] command
```

To install an RPM package file:

```bash
# rpm -ivh installs a package file: i install, v verbose, h progress hashes
rpm -ivh package.rpm
```

The three switches in `-ivh` do one job each:

| Switch | What it does |
|---|---|
| `rpm -i` | installs the specified package |
| `rpm -v` | verbose mode: more detail about the installation |
| `rpm -h` | shows hash marks (`#`) as the installation progresses, as a visual indication of progress |

To update an installed package with Yum, from the repositories:

```bash
# yum updates an installed package from the repositories
yum update package-name
```

`yum update` updates installed packages, and `package-name` is the package you want to update. That is Sam's patch: a single line, run on each server.

The software is current. Now, where does it all live on disk? Next chapter: file systems.

### Packaging questions

| Question | Answer |
|---|---|
| How do you attach a system to a subscription for updates? | With `subscription-manager`: `subscription-manager register --username=myusername --password=mypassword`, with your own credentials in place of `myusername` and `mypassword`. This is also how you register a system for Red Hat software updates. |
| What is the syntax to install an RPM package? | `rpm -ivh package.rpm`, with the name of your package in place of `package.rpm`. |
| How do you update packages with Yum? | `yum update package-name`, with the package you want to update. |
| What are RPM and Yum, and how do they differ? | RPM is a low-level package manager for individual packages. Yum is a high-level one that handles dependencies and simplifies installation and updates on Red Hat-based systems. |

# Chapter 14: Accessing Linux File Systems
![Section title card with the prompt line accessing_linux_file_systems](images/linux-administration-i-43.png)

Tuesday, 14:00. The monitoring warns that a disk is nearly full, and a new one is waiting in the box. Before Sam touches anything he needs four skills, which are the four sections of this chapter: to **identify** the file systems and devices, to **mount** and unmount them, to **link** files so the same data can be reached from several places, and to **locate** files on the system. Together they enable the organization of data, storage management and efficient retrieval.

| Command | What it does |
|---|---|
| `df` | displays disk space usage |
| `lsblk` | lists block devices |
| `mount` | mounts a file system |
| `umount` | unmounts a file system |
| `ln` | creates links between files |
| `find` | searches for files and directories |

## Identify: `df` and `lsblk`

Identifying file systems and devices is the first step in managing storage, and it is what lets an administrator make informed decisions about disk space allocation and organization.

`df` ("disk free") shows disk space usage: the file system, total, used and available space, and the mount point. It helps you monitor space on mounted file systems and identify them and where they are mounted.

```bash
# df shows free space of the mounted filesystems; -h human-readable sizes
df -h
```

For the file system that holds one directory:

```bash
# the filesystem that holds this directory
df -h /path/to/directory
```

Syntax: `df [options] [file|directory]`. The `-h` switch gives sizes in a human-readable format, such as kilobytes and megabytes.

`lsblk` lists block devices in a tree, with disks, partitions and how they relate, which makes the hierarchy easy to understand. Syntax: `lsblk [options]`.

| Switch | What it does |
|---|---|
| `-a` | shows all devices, including empty ones |
| `-b` | prints sizes in bytes |
| `-d` | does not list the devices that sit under a disk, such as its partitions (no slaves or holders) |
| `-f` | shows information about the file systems: type, label and UUID |

```bash
# lsblk lists block devices; -a also shows empty ones
lsblk -a
```

```bash
# -b prints sizes in bytes
lsblk -b
```

```bash
# -f shows filesystem type, label and UUID
lsblk -f
```

`df -h` shows the file systems, their sizes and where they are mounted. `lsblk` shows the disks and partitions and how they relate. With both, Sam knows where the new disk is.

## Mount and unmount: `mount` and `umount`

Mounting attaches a file system to the directory tree so you can use its files, and unmounting detaches it. Mounting makes the data available, and unmounting removes that access. You use `mount` for partitions, external drives, network shares and other storage, and you need `umount` before physically removing a device or disconnecting a network share. Doing both properly avoids data corruption and keeps the system stable.

| Command | Syntax | Switches |
|---|---|---|
| `mount` | `mount [options] device_name directory` | `-t` the file system type; `-o` mount options |
| `umount` | `umount [options] directory` | `-l` lazy unmount: detach the file system as soon as it is not in use; `-f` force unmount, even if it is in use |

To mount an ext4 file system on `/dev/sdb1` at the directory `/mnt/data`:

```bash
# mount attaches the filesystem on /dev/sdb1 at /mnt/data; -t gives the
# filesystem type
mount -t ext4 /dev/sdb1 /mnt/data
```

To mount an NFS share from a remote server, with options:

```bash
# mount an NFS share from a server; -o gives mount options (rw = read-write)
mount -t nfs -o rw,hard,intr server:/share /mnt/nfs
```

(The `intr` option is kept for backward compatibility; Linux has ignored it since kernel 2.6.25.) To unmount:

```bash
# umount detaches the filesystem mounted at /mnt/data
umount /mnt/data
```

And to force it:

```bash
# -f forces it
umount -f /mnt/data
```

### Do you have to say which type?

Not necessarily. Without `-t`, `mount` guesses the file system type itself, by looking at the device:

```bash
# mount without -t: the type is detected
mount /dev/sdb1 /mnt/data
```

There is no fixed default type. `/etc/fstab` comes in elsewhere: it is the system configuration file that lists disk drives and partitions, their mount points and their file system types, and `mount` reads it when you name only the device or only the directory. If neither works, say the type explicitly with `-t`.

## Links: `ln`

Links let you reach the same data from several places, as a shortcut or a more efficient way to organize files. `ln` creates them, in two kinds:

| | Hard link | Symbolic link (symlink) |
|---|---|---|
| What it is | another directory entry that points to the same inode, which holds the file's data | a special file that points to another file or directory, more like a shortcut in Windows |
| Disk space | doesn't occupy additional disk space | occupies its own disk space |
| Changes | a change made through one hard link shows in all the others | the symlink points at the original, so it follows the file; if the original goes away, the symlink is left pointing at nothing |
| Across file systems | cannot span different file systems | can |
| Command | `ln target link_name` (the default) | `ln -s target link_name` |

Syntax: `ln [options] target link_name`. `-s` makes symbolic links instead of hard links, and `-t` names the directory where the link is created.

```bash
# ln makes a hard link: a second name for the same file
ln /path/to/original-file /path/to/hard-link
```

```bash
# ln -s makes a symbolic link: a small file that points to a path
ln -s /path/to/original-file /path/to/symlink
```

Three real examples. A hard link `backup.txt` for `data.txt`, in the same directory:

```bash
# This creates a hard link in the same directory.
ln data.txt backup.txt
```

A symbolic link `shortcut`, for `document.pdf` in `/home/user/documents`:

```bash
# This creates a symbolic link in a different directory.
ln -s /home/user/documents/document.pdf /path/to/shortcut
```

And a symbolic link created in a chosen directory with `-t`:

```bash
# This creates a symbolic link in the specified target directory.
ln -s -t /path/to/target-directory /path/to/symlink-directory
```

When you make symlinks, give the full path to the target file or directory.

## Locate: `find` and `locate`

Locating files, configuration files or specific data, efficiently, is an essential skill. There are two tools with different strengths: `find` walks the file system and checks each file against your criteria, and `locate` looks up a pre-built database, which makes it faster, but it may not have the most up-to-date results.

| | `find` | `locate` |
|---|---|---|
| Syntax | `find [path] [expression]`: `[path]` is where to start, `[expression]` the criteria | `locate [options] pattern` |
| Strength | powerful and flexible: criteria such as name, type, size and timestamps, and it can run commands on what it finds with `-exec` | fast: it searches a pre-built database; case-insensitive and regular-expression search; statistics about the database |
| Catch | slower; granular control | results may be out of date until the database is rebuilt |

The `find` switches:

| Switch | What it does |
|---|---|
| `-name pattern` | files and directories with a specific name pattern |
| `-type type` | the type of file to search for: `-type f` for files, `-type d` for directories |
| `-size size` | files of a specific size |
| `-exec command {} \;` | executes a command on the found items |
| `-ctime n`, `-mtime n` | files whose status changed (`-ctime`) or data was modified (`-mtime`) `n` days ago; write `-n` (for example `-mtime -7`) for "within the last n days" |
| `-maxdepth levels` | limits the search depth to that number of directory levels |
| `-mindepth levels` | the minimum directory depth for the search |

The `locate` switches:

| Switch | What it does |
|---|---|
| `-i` | case-insensitive search |
| `-r` | treats the pattern as a regular expression |
| `-e` | prints only the entries that still exist |
| `-b` | matches the pattern only against the file name, not the folder path |
| `-l n` | limits the number of results to `n` |
| `-S` | shows statistics about the database |

To find files with a specific name:

```bash
# find searches from this folder; -name matches the file name
find /path/to/search -name "filename"
```

To find the files that contain a text pattern, combine `find` with `grep`:

```bash
# -type f only files; -exec runs grep -l on each one ({} is the file name,
# \; ends the command);
# grep -l prints the names of the files that contain the pattern
find /path/to/search -type f -exec grep -l "pattern" {} \;
```

Some concrete searches. Every file called `file.txt` under the current directory:

```bash
# search from the current folder (.) for files named file.txt
find . -name "file.txt"
```

The files modified in the last 7 days in `/data`, listed with `ls -l`:

```bash
# -type f only files; -mtime -7 modified within the last 7 days; -exec ...
# {} \; runs ls -l on each match
find /data -type f -mtime -7 -exec ls -l {} \;
```

Every file larger than 10 MB under the home directory:

```bash
# ~/ is your home folder; -size +10M means bigger than 10 MiB
find ~/ -type f -size +10M
```

And `locate`. Anything with "document" in its name, fast:

```bash
# locate searches a prebuilt file-name database (fast)
locate pattern
```

```bash
# find paths containing the word document
locate document
```

A case-insensitive search for names that begin with "backup" (the `^` means "starts with", which needs `-r`, the regular expression switch):

```bash
# -i ignore case; -r the pattern is a regular expression; -b match only the
# file name (not the folder path); ^ = starts with
locate -i -r -b "^backup"
```

The database statistics:

```bash
# -S prints statistics about the locate database
locate -S
```

If the database is out of date, rebuild it, which needs root:

```bash
# updatedb rebuilds that database (needs root)
sudo updatedb
```

Reach for `find` when you need specific criteria and want current results, and for `locate` for a quick search by file name.

Sam found the disk, mounted it and linked the old path to the new one. One more thing the data centre does for him: it lets him pretend to have more machines than he does.

### File system questions

| Question | Answer |
|---|---|
| Why identify file systems and devices? | It is essential for managing storage: you learn which file systems are available, which devices are connected and how they are organized, which you need for mounting, unmounting and managing storage. |
| When do you use `mount`? | When you need to make the content of a storage device accessible to your file system: partitions, external drives, network shares and other storage, attached to specific directories. |
| Mounting versus unmounting? | Mounting attaches a storage device's content to a directory in the hierarchy, which makes the data available. Unmounting detaches it, which makes it inaccessible. |
| How do you identify file systems and devices? | With `df` (disk space usage and mounted file systems) and `lsblk` (block devices, including disks and partitions). |
| What are symbolic links? | Files that act as pointers to other files or directories: a convenient way to reference them without duplicating data. They are created with `ln -s`. |

# Chapter 15: Using Virtualized Systems
![Section title card with the prompt line using_virtualized_systems](images/linux-administration-i-44.png)

Wednesday, 16:00. Sam needs a throwaway machine to test tonight's change, and there is no spare hardware. He does not need any. Virtualization lets you run several operating systems on one physical machine, which is why it is used for server consolidation, test environments and development, and why it brings flexibility, resource optimization and efficient infrastructure management.

This chapter is about managing a local virtualization host and installing a new virtual machine, mostly with **KVM** (Kernel-Based Virtual Machine) and its tools.

| Tool | What it does |
|---|---|
| `virsh` | a command-line utility for managing virtual machines using libvirt |
| `virsh list` | lists the running virtual machines |
| `virsh start` | starts a virtual machine |
| `virt-install` | creates virtual machines |
| `virt-viewer` | a graphical tool for accessing virtual machines |

## Building the machine: `virt-install`

`virt-install` is a command-line tool for creating and installing virtual machines: it creates, configures and installs virtualized instances of various operating systems, and it is commonly used in KVM environments. You need the ISO image of the operating system you want to install. Syntax: `virt-install [OPTIONS]`.

| Switch | What it does |
|---|---|
| `--name` | the name of the virtual machine |
| `--memory` | the amount of memory allocated to it |
| `--vcpus` | the number of virtual CPUs |
| `--cdrom` | the ISO image to install the operating system from |
| `--disk` | the virtual disk's storage |
| `--network NETWORK` | the virtual machine's network |

```bash
# virt-install creates a virtual machine: --name its name, --memory in MiB,
# --vcpus CPU count,
# --cdrom the installer image, --disk size=10 a new disk of 10 GB
virt-install --name my-vm \
  --memory 1024 \
  --vcpus 2 \
  --cdrom /path/to/your-os.iso \
  --disk size=10
```

That creates a virtual machine named `my-vm` with 1 GB of memory, 2 virtual CPUs, an OS ISO image to install from and a 10 GB virtual disk.

By the end of the chapter you can create a new virtual machine with `virt-install`, install an operating system of your choice and manage its basic configuration.

Sam's test machine is running, and the week is nearly over. One last chapter is left: the review.

### Virtual machine questions

| Question | Answer |
|---|---|
| What is the main purpose of creating a virtual machine? | To simulate a separate, self-contained computing environment inside a physical host. You can run several operating systems on one physical server, use the hardware efficiently, and make testing, development and system management easier. |
| Can you install any operating system with `virt-install`? | A wide range, yes. If you have the ISO image of the operating system, you can create a virtual machine and install it. |
| How do you manage a virtual machine's resources? | By the options (memory, CPU cores, disk size) you give `virt-install`, and later you can change them with tools such as `virsh`. |
| Can several virtual machines share one physical server? | Yes. How many depends on the server's hardware resources, but platforms like KVM are designed to support multiple virtual machines on one host. |
| How do you reach a virtual machine after you create it? | Through methods such as remote desktop access or SSH, depending on the operating system you installed and how it is configured. |

# Chapter 16: Comprehensive Review
![Section title card with the prompt line comprehensive_review](images/linux-administration-i-45.png)

Friday, 17:55. Sam closes the laptop and looks back over the week: he has logged in two ways, found files, made accounts, stopped a runaway process, locked down SSH, read the logs, patched a server, mounted a disk and started a virtual machine. This last chapter is the review. It has no sections of its own: it is a series of questions and tasks that test your knowledge of system administration, file management, users and groups, permissions, processes, networking and more.

The point is to reinforce what you know and to prepare you for real administration tasks: to assess your understanding, to practise real-world problems, and to consolidate your expertise, so that you can tackle Linux system administration tasks with confidence, troubleshoot common issues and show your proficiency.

Here are the commands from the course on one table:

| Command | What it does | Syntax | Switches |
|---|---|---|---|
| `cd` | changes the current working directory | `cd [directory]` | |
| `pwd` | prints the current working directory (its absolute path) | `pwd` | |
| `ls` | lists files and directories in a directory | `ls [options] [directory]` | `-l` long format, `-a` all files, `-h` human-readable size |
| `find` | searches for files and directories | `find [path] [expression]` | `-name` by name, `-type` by type, `-exec` execute a command |
| `locate` | quickly finds files and directories, using a pre-built index | `locate [options] <file>` | |
| `cp` | copies files and directories | `cp [options] <source> <destination>` | `-r` recursive, `-i` interactive, `-u` update |
| `mv` | moves or renames files and directories | `mv [options] <source> <destination>` | `-i` interactive, `-u` update |
| `rm` | removes files and directories | `rm [options] <file(s)>` | `-r` recursive, `-i` interactive |
| `nano` | a simple text editor, for editing text files in the terminal | `nano [options] [file]` | |
| `vim` | a powerful text editor, for advanced text editing | `vim [options] [file]` | |
| `man` | reads manual pages: documentation and help | `man [command]` | |
| `ps` | lists information about processes | `ps [options]` | `aux` lists all processes, `-ef` lists every process in full format |
| `kill` | terminates processes, with different signals | `kill [options] <process ID>` | `-9` forceful termination, `-15` graceful termination |
| `chmod` | changes file permissions | `chmod [options] <permissions> <file>` | `+x` add execute permission, `-w` remove write permission |
| `chown` | changes file ownership | `chown [options] <user:group> <file>` | |
| `df` | displays disk space usage | `df [options] [filesystem]` | `-h` human-readable size |
| `lsblk` | lists block devices | `lsblk [options] [device]` | |
| `mount` | mounts a file system | `mount [options] <device> <mountpoint>` | |
| `umount` | unmounts a file system | `umount [options] <mountpoint>` | |
| `ln` | creates links (hard or symbolic) between files | `ln [options] <source> <destination>` | `-s` symbolic link, `-T` treat the link name as a normal file |

# Credits
- RedHat Documentation
- [ITProToday](https://www.itprotoday.com/linux/depth-overview-linux-file-system-hierarchy)
