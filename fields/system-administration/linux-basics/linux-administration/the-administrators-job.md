<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/the-administrators-job">📍 Find in the palace</a></nav>

# The Linux Administrator's Job, and the System Behind It

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 8 min read · Updated 22 Dec 2026</div>


Before the first command, the wide view: who looks after a Linux machine, what that machine is made of, and what happens between the power button and the login prompt.

## Why this job exists
Linux runs a large part of the world's computing, from web servers to supercomputers, from cloud computing to Internet of Things devices. Somebody sets those machines up, keeps them secure, fixes them when they break and tunes them when they crawl. That somebody is the Linux administrator.

Businesses and organizations of every size lean on Linux as a stable, cost-effective base for their IT infrastructure, and the field keeps moving: new tools, new security patches, new software to roll out. If you like open-source technology and enjoy learning, the work does not run out.

## What a system administrator does
A system administrator (sysadmin) manages, configures and maintains computer systems and networks, so that IT infrastructure and services run smoothly for the people who depend on them. In practice the day is a mix of fifteen jobs, which fall into five groups:

| Group | The jobs in it |
|---|---|
| **The machines** | Hardware maintenance: upkeep, repair and replacement of servers, desktops, laptops and network devices. Server administration: web, file, database and email servers, set up, configured and tuned. Virtualization: virtual machines for efficient resource allocation, server consolidation and scalability. |
| **The software** | Installation and maintenance of applications and operating systems on servers and workstations. Patch management: security patches, bug fixes and updates, to close vulnerabilities. |
| **The network, the people and the rules** | Network management: LANs, WANs and internet connectivity, with routers, switches and firewalls configured and secured. Security management: protecting systems and data from unauthorized access and cyber threats. User and group management: accounts, permissions and access control. Compliance and documentation: systems that meet industry standards and regulations, and configurations and procedures that are written down. |
| **Keeping it running** | Monitoring and performance tuning: finding bottlenecks and optimizing resources. Capacity planning: analyzing current and future needs so systems can handle growing workloads. Data backup and recovery: strategies that keep data safe and recoverable after failures, corruption or disasters. Disaster recovery planning: plans that are tested, to minimize downtime and data loss in emergencies. |
| **Time and people** | User support: helping end-users with hardware and software problems. Automation and scripting: scripts for routine tasks, so processes are more efficient and less error-prone. |

Whether it is an enterprise, a government agency or a small business, the result of all that is the same: computers and networks that work, less downtime, protected data, and people who can get on with their tasks.

## Where Linux came from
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

### Unix and Linux, side by side

Unix is the original, and Linux is the descendant in spirit. The key difference: "Unix" names the original OS from Bell Labs and its descendants, including commercial Unix versions, while Linux is a Unix-like kernel that is part of a complete operating system, which usually comes from a Linux distribution.

| | Unix | Linux |
|---|---|---|
| Born | the late 1960s, at AT&T's Bell Labs | 1991, by Linus Torvalds |
| Licence | typically commercial, and may have licensing costs | open source, and often free to use |
| Known for | multitasking and multi-user capabilities; it introduced the shell, pipelines and the hierarchical file system | running on a wide range of hardware, which makes it highly portable |
| What you install | a commercial Unix | a **distribution** (distro): the Linux kernel packaged with additional software and tools, such as Ubuntu, Fedora and CentOS |
| Where you find it | the basis for many other operating systems, such as Linux and macOS | servers, embedded systems and supercomputers |
| Community | | more diverse and active, which leads to rapid innovation and adaptation |

## The layers of a Linux system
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

## From the power button to the login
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

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
