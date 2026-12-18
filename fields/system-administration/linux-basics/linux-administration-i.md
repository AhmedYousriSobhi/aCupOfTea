---
id: linux-administration-notes
summary: Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.
type: note
domains: [system-administration]
relations:
  related: [linux-under-the-hood, linux-permissions-basics]
---
# System Administration - Linux Administration

Linux administration is the art and science of efficiently managing Linux-based computer systems. At its core, Linux administration involves overseeing and maintaining the health, security, and performance of Linux servers and workstations. It encompasses a wide range of tasks, from the installation and configuration of the Linux operating system to the management of users, software, and network services.

# Table of Contents
- [System Administration - Linux Administration](#system-administration---linux-administration)
- [Table of Contents](#table-of-contents)
- [Indtrocution](#indtrocution)
- [What is System Administration?](#what-is-system-administration)
- [History of Operating Systems](#history-of-operating-systems)
  - [Unix \& Linux](#unix--linux)
- [Linux System Layers](#linux-system-layers)
- [Linux System Startup process](#linux-system-startup-process)
- [What is RedHat?](#what-is-redhat)
- [RedHat Book Chapters](#redhat-book-chapters)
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
  - [Chapter Info](#chapter-info)
  - [Section 1: Attaching Systems to Subscriptions for Software Updates](#section-1-attaching-systems-to-subscriptions-for-software-updates)
    - [Info](#info)
    - [Command: subscription-manager](#command-subscription-manager)
      - [Syntax](#syntax)
      - [Example Usage](#example-usage)
      - [Key Features](#key-features)
  - [Section 2: RPM Software Packages and Yum](#section-2-rpm-software-packages-and-yum)
    - [Info](#info-1)
    - [Command: rpm, yum](#command-rpm-yum)
      - [Syntax](#syntax-1)
      - [Example Usage](#example-usage-1)
      - [Key Features](#key-features-1)
  - [Frequently Asked Questions (FAQ)](#frequently-asked-questions-faq)
- [Chapter 14: Accessing Linux File Systems](#chapter-14-accessing-linux-file-systems)
  - [Info](#info-2)
  - [Commands Used: \[ds, lsblk, mount, unmount, ln, find\]](#commands-used-ds-lsblk-mount-unmount-ln-find)
  - [Additional Notes](#additional-notes)
  - [Section 1: Identifying File Systems and Devices](#section-1-identifying-file-systems-and-devices)
    - [Commands Used: df, lsblk](#commands-used-df-lsblk)
    - [Example Usage](#example-usage-2)
    - [Illustration the Usage](#illustration-the-usage)
    - [Section Note](#section-note)
  - [Section 2: Mounting and Unmounting File Systems](#section-2-mounting-and-unmounting-file-systems)
    - [Commands Used: mount, unmount](#commands-used-mount-unmount)
    - [Example Usage](#example-usage-3)
    - [Illustration of Usage](#illustration-of-usage)
    - [What is the Default File system Type in Mount Command?](#what-is-the-default-file-system-type-in-mount-command)
    - [Section Note](#section-note-1)
  - [Section 3: Making Links Between Files](#section-3-making-links-between-files)
    - [Commands Used: ln](#commands-used-ln)
    - [Code Example](#code-example)
    - [Example Usage](#example-usage-4)
    - [Illustration](#illustration)
    - [Key Notes](#key-notes)
    - [Section Note](#section-note-2)
  - [Section 4: Locating Files on the System](#section-4-locating-files-on-the-system)
    - [Info](#info-3)
    - [Commands Used: find. locate](#commands-used-find-locate)
    - [Illustration](#illustration-1)
    - [Key Notes](#key-notes-1)
    - [Section Note](#section-note-3)
  - [Frequently Asked Questions (FAQ)](#frequently-asked-questions-faq-1)
- [Chapter 15: Using Virtualized Systems](#chapter-15-using-virtualized-systems)
  - [Info](#info-4)
  - [Section: Installing a New Virtual Machine](#section-installing-a-new-virtual-machine)
    - [Commands: virt-install](#commands-virt-install)
    - [Example Usage](#example-usage-5)
  - [Frequently Asked Questions (FAQ)](#frequently-asked-questions-faq-2)
- [Chapter 16: Comprehensive Review](#chapter-16-comprehensive-review)
  - [Info](#info-5)
  - [Commands Summerize](#commands-summerize)
- [Credits](#credits)

# Indtrocution
Linux, an open-source operating system known for its robustness and flexibility, powers a substantial portion of the world's computing infrastructure, from web servers to supercomputers. As a Linux administrator, your responsibilities include setting up and maintaining servers, ensuring data security, resolving system issues, and optimizing performance to meet the demands of modern computing.

This discipline offers a rich and diverse landscape of knowledge and skills, ranging from mastering command-line tools and scripting to configuring network services and handling software deployment and updates. Linux administration is essential for businesses and organizations of all sizes, as it provides a stable and cost-effective foundation for their IT infrastructure.

As the guardians of the Linux ecosystem, administrators play a pivotal role in ensuring the reliable and efficient operation of Linux systems. They troubleshoot problems, automate routine tasks, and keep the Linux environment up to date with the latest security patches and software upgrades.

With the ever-expanding use of Linux in various domains, from cloud computing to Internet of Things (IoT) devices, Linux administration continues to be a critical and dynamic field. It offers a rewarding and challenging career path for those with a passion for open-source technology and a dedication to maintaining the digital engines that power the modern world. Whether you're a seasoned professional or just beginning your journey into Linux administration, this field promises continuous learning and opportunities to contribute to the ever-evolving landscape of open-source computing.

# What is System Administration?
System administration, often referred to as sysadmin or system administration, is a critical discipline in the field of information technology (IT). It involves the management, configuration, maintenance, and overall operation of computer systems and networks. System administrators, or sysadmins, are responsible for ensuring that IT infrastructure and services are running smoothly and efficiently to meet the needs of organizations and users.

The core tasks and responsibilities of a system administrator may include:

|Task/Responsibilities|Description|
|--|--|
Hardware Maintenance| Sysadmins are responsible for the upkeep, repair, and replacement of hardware components such as servers, desktops, laptops, and network devices. This includes routine maintenance, hardware upgrades, and troubleshooting hardware issues.
|Software Installation and Maintenance| Installing, configuring, updating, and maintaining software applications and operating systems on servers and workstations. This involves keeping software up-to-date with patches and security updates.
|Network Management| Managing local area networks (LANs), wide area networks (WANs), and internet connectivity. Sysadmins are responsible for configuring routers, switches, firewalls, and ensuring network security.
|Security Management| Implementing security measures to protect systems and data from unauthorized access and cyber threats. This includes managing user accounts, setting up access controls, and monitoring for security breaches.
|Data Backup and Recovery| Developing and implementing data backup strategies to ensure data is safe and recoverable in case of system failures, data corruption, or disasters.
|User Support| Providing technical support to end-users, helping them with hardware and software issues, troubleshooting problems, and resolving technical challenges.
|Server Administration| Managing and maintaining servers, including web servers, file servers, database servers, and email servers. This includes server setup, configuration, and optimization for performance.
|Virtualization| Utilizing virtualization technologies to create virtual machines (VMs) for efficient resource allocation, server consolidation, and scalability.
|Monitoring and Performance Tuning| Monitoring system performance, identifying bottlenecks, and optimizing system resources to ensure efficiency and reliability.
|Automation and Scripting| Creating and maintaining scripts to automate routine administrative tasks, making processes more efficient and less error-prone.
|User and Group Management| Managing user accounts, permissions, and access control for various systems and services.
|Compliance and Documentation| Ensuring that systems and processes adhere to industry standards and regulatory requirements. Maintaining comprehensive documentation of system configurations and procedures.
|Disaster Recovery Planning| Developing and testing disaster recovery plans to minimize downtime and data loss in case of emergencies.
|Capacity Planning| Analyzing current and future needs to allocate resources effectively, ensuring that systems can handle increasing workloads.
|Patch Management| Keeping systems and software up-to-date with security patches, bug fixes, and updates to mitigate vulnerabilities.

Sysadmins play a vital role in maintaining the reliability, security, and functionality of IT environments, whether in an enterprise setting, government agency, or small business. Their work ensures that computers and networks operate smoothly, reducing downtime, protecting data, and enabling users to perform their tasks effectively.

# History of Operating Systems

|Year|Release|
|-|-|
1950s - 1960s| The earliest computers had no operating systems. Users interacted directly with the hardware using machine language. Batch processing systems were developed to automate tasks.
1960s - Early 1970s| IBM's OS/360 was a significant development during this period, providing a family of operating systems. Meanwhile, MIT developed the Compatible Time-Sharing System (CTSS), an early interactive OS.
Late 1960s - Early 1970s| AT&T's Bell Labs created Unix, a groundbreaking operating system. Unix was written in C, making it portable across different hardware platforms.
1970s - 1980s| The rise of personal computers and workstations led to various operating systems, including Apple's MacOS, Microsoft's MS-DOS, and Microsoft Windows.
Late 1980s - Early 1990s| Linux, a Unix-like OS, was created by Linus Torvalds, based on the principles of Unix. It's open-source and has since become a dominant force in the world of servers and embedded systems.
1990s - 2000s| The Windows operating system, with Windows 95, 98, NT, 2000, XP, and later versions, became the dominant OS for personal computers.
2000s - Present| Mobile operating systems like iOS and Android became essential for smartphones and tablets. Virtualization technologies, cloud computing, and containerization have reshaped the landscape.

## Unix & Linux

|Aspect|Information|
|-|-|
Unix|Unix is an operating system developed in the late 1960s at AT&T's Bell Labs.</br>Unix is known for its multitasking and multi-user capabilities.</br>It introduced many fundamental concepts in computing, like the shell, pipelines, and the hierarchical file system.</br>Unix became the basis for many other operating systems, such as Linux and macOS.
|Linux|Linux is a Unix-like operating system created by Linus Torvalds in 1991.</br>It is open-source and can run on a wide range of hardware, making it highly portable.</br>Linux distributions, or distros, package the Linux kernel with additional software and tools to create complete operating systems. Examples include Ubuntu, Fedora, and CentOS.</br>Linux is widely used in servers, embedded systems, and supercomputers.
|Key Differences|Unix refers to the original operating system developed at AT&T's Bell Labs and its various descendants, including commercial Unix versions.</br>Linux is a Unix-like kernel that is part of a complete operating system, usually provided by a Linux distribution.</br>Unix systems are typically commercial and may have licensing costs, while Linux is open-source and often free to use.</br>Linux has a more diverse and active development community, leading to rapid innovation and adaptation.

# Linux System Layers

Linux, like other modern operating systems, is organized into several layers, each serving a specific role in the system's operation. These layers are typically organized as follows:

|Layer|Description|
|-|-|
Hardware Layer|This is the lowest layer and consists of the physical hardware components of the computer, such as the CPU, memory, storage devices, and peripherals.
Kernel Layer|The kernel is the core of the Linux operating system. It directly interacts with the hardware and manages system resources, including CPU, memory, and I/O devices.</br>It provides essential services like process management, memory management, and device drivers.</br>The kernel is responsible for maintaining system stability and security.
System Libraries Layer|Above the kernel, system libraries provide a collection of functions and libraries that applications can use to interact with the kernel and perform common tasks.</br>These libraries offer a level of abstraction for developers, making it easier to write software that can run on different hardware and Linux distributions.
Shell Layer|The shell is a command-line interface that allows users and scripts to interact with the operating system.</br>It interprets commands and acts as a user interface to access system resources and execute programs.</br>Common shells include Bash (Bourne Again Shell), Zsh, and Fish.
User Space Applications Layer|This layer includes all the software applications that run on top of the lower layers. These applications serve various purposes, from system utilities to user interfaces.</br>Common user space applications include web browsers, text editors, office suites, and development tools.</br>User space applications may interact with the kernel and system libraries to access hardware and system services.
User Layer|This is the topmost layer and includes user-generated data and configuration files.</br>It encompasses user home directories, documents, settings, and preferences.</br>Users directly interact with this layer to create, modify, and manage their data.

These layers are interconnected, with each layer building on the capabilities and services provided by the layers below it. The kernel is the heart of the system, managing hardware resources and providing essential services, while user space applications and the user layer make Linux a versatile and powerful platform for a wide range of tasks and use cases.

# Linux System Startup process 
The startup process of a Linux system, also known as the boot process, is a series of steps that occur when the computer is powered on or restarted. Here's a simplified version of what happens during the boot process:

process|details|
|-|-|
BIOS/UEFI Initialization|When you power on your computer, the Basic Input/Output System (BIOS) or Unified Extensible Firmware Interface (UEFI) firmware is the first software that runs.</br>The firmware conducts a Power-On Self-Test (POST) to check hardware components like the CPU, memory, and storage devices.</br>It then locates the boot device, typically a hard drive or SSD.
Boot Loader|The boot loader is responsible for loading the operating system. The most commonly used boot loader on Linux systems is GRUB (Grand Unified Bootloader).</br>The boot loader displays a menu (if multiple operating systems are installed) and allows you to choose which OS to load.</br>After selection, the boot loader loads the Linux kernel into memory.
Kernel Initialization|The Linux kernel is loaded into memory. It's the core of the operating system.</br>The kernel initializes hardware, sets up memory, and prepares the system for user-space programs.</br>Kernel parameters can be passed to control its behavior.
Init System (Systemd)|In traditional Unix systems, the init process (e.g., SysV init) was responsible for starting system services.</br>Modern Linux distributions use systemd as the init system. It's responsible for managing system services and running scripts.
User Space Initialization|The init system (or systemd) starts the user space services and daemons.</br>This includes setting up network connections, initializing hardware drivers, and other system-level tasks.
|Login Screen (Optional)|If the Linux system is configured for graphical login, the display manager (e.g., GDM, LightDM) starts and presents a login screen to the user.</br>The user enters their credentials, and upon successful login, a desktop environment is launched.
User Session (Desktop Environment)|In a graphical environment, the user's desktop environment or window manager starts, providing the user with a graphical interface.</br>In a text-based environment, the user interacts with a command-line interface (CLI).
User Login|The user logs in and can start using the system.</br>At this point, user-specific services and applications can be initiated.

The specific details of the boot process can vary depending on the Linux distribution and the system's configuration. Some distributions use different init systems, and variations in the boot process may occur based on the hardware and software installed. However, the overall sequence remains consistent across most Linux systems.

# What is RedHat?
Red Hat is a leading provider of open-source software solutions, particularly known for its Red Hat Enterprise Linux (RHEL) operating system. The book you mentioned appears to be a guide or training material for learning Linux administration using Red Hat Enterprise Linux. 

# RedHat Book Chapters
Let's break down how you might approach learning the content of the first four chapters in detail:

|Chapter|Content|
|--|--|
|Chapter 1: Accessing the Command Line|This chapter is a fundamental starting point for Linux administration. It introduces you to accessing the command line, which is essential for managing Linux systems.</br>You'll learn how to use the local console and the GNOME desktop environment to interact with the command line.</br>Understanding basic Bash shell commands and keyboard shortcuts is crucial for working in a command-line environment.
|Chapter 2: Managing Files From the Command Line|This chapter covers the Linux file system hierarchy, which is critical for understanding where data and system files are located.</br>You'll learn how to locate files by name and use command-line tools for managing and manipulating files.</br>Path name expansion and shell expansion are explored, which help you efficiently work with files and directories.
|Chapter 3: Getting Help in Red Hat Enterprise Linux|Learning how to access and read documentation is crucial. You'll explore commands like man and pinfo for accessing manual pages and other documentation.</br>You'll also discover how to get help from Red Hat, which includes creating and viewing system reports (SoS reports).
|Chapter 4: Creating, Viewing, and Editing Text Files|Text file management is a fundamental skill. This chapter explores how to redirect output to files or programs, edit text files from the command line, and use graphical editors.</br>You'll work with tools like Vim for text editing.
|Chapter 5: Managing Local Linux Users and Groups|Managing user accounts and groups is a key responsibility of a Linux administrator. This chapter covers user and group concepts, how to gain superuser access, and creating users and managing groups using command-line tools.
|Chapter 6: Controlling Access to Files with Linux File System Permissions|Understanding file system permissions is crucial for securing your Linux system. You'll learn how to interpret and manage file and directory permissions.
|Chapter 7: Monitoring and Managing Linux Processes|Process management is a core task of a Linux administrator. This chapter delves into processes, controlling jobs, and killing processes.</br>Monitoring process activity is essential for troubleshooting and performance optimization.
|Chapter 8: Controlling Services and Daemons|Managing system services and daemons is a critical responsibility. You'll explore how to identify automatically started processes and control system services using tools like systemctl.
|Chapter 9: Configuring and Securing OpenSSH Service|This chapter covers configuring and securing the SSH service for remote access.</br>SSH key-based authentication and customizing SSH service configuration are essential for securing remote access.
|Chapter 10: Analyzing and Storing Logs|Understanding system logs is vital for monitoring and troubleshooting. You'll learn about system log architecture, reviewing log files, and preserving the systemd journal.</br>Maintaining accurate system time is also addressed.
|Chapter 11: Managing Red Hat Enterprise Linux Networking|Networking is a fundamental part of Linux administration. This chapter introduces networking concepts, validating network configurations, configuring networking with nmcli, and editing network configuration files.
|Chapter 12: Archiving and Copying Files Between Systems|Archiving and file transfer are practical skills. You'll learn about managing compressed tar archives and securely copying files between systems.
|Chapter 13: Installing and Updating Software Packages|Software management is a crucial aspect of Linux administration. This chapter covers attaching systems to subscriptions for software updates, managing RPM packages, and using yum for software installation and updates.
|Chapter 14: Accessing Linux File Systems|Understanding file systems and devices is important. This chapter explores how to identify and mount file systems, make links between files, and locate files on the system.
|Chapter 15: Using Virtualized Systems|Virtualization is a technology widely used in server environments. This chapter introduces managing local virtualization hosts and installing new virtual machines.
|Chapter 16: Comprehensive Review|A comprehensive review chapter helps you consolidate and test your knowledge of the topics covered in the preceding chapters.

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

## Chapter Info

|Info|Details|
|-|-|
Abstract Introduction|Chapter 13 dives into the critical task of managing software packages on a Linux system. Efficiently installing, updating, and maintaining software is essential for a well-functioning system. In this chapter, you'll learn how to attach systems to subscriptions, work with RPM software packages, and use Yum for software management.
Chapter Motivation|Software is the heart of a computer system, and its proper management is vital for system administrators and users. Knowing how to attach systems to subscriptions for software updates, work with RPM packages, and use package managers like Yum is crucial for maintaining system stability and security.

## Section 1: Attaching Systems to Subscriptions for Software Updates
### Info

|Info|Details|
|-|-|
Motivation| Attaching systems to subscriptions allows you to receive software updates, security patches, and support from software providers.
Objective| By the end of this section, you will know how to attach your system to software subscriptions.
Workspace| You'll need a system running a Linux distribution that uses subscription-based software management.
Illustration| We'll illustrate the process of attaching a system to a Red Hat subscription, including the commands to use.

### Command: subscription-manager

|Command| Description|
|-|-|
|subscription-manager| is a command-line tool for attaching systems to subscriptions.        
        
#### Syntax

```bash
# subscription-manager registers and manages Red Hat subscriptions
subscription-manager [options]
```

#### Example Usage
- Attach a system to a Red Hat subscription:

  ```bash
  # register this system with a Red Hat account
  subscription-manager register --username=myusername --password=mypassword
  ```

#### Key Features

|Feature|Details|
|-|-|
register| Register a system.
--username and --password| Provide authentication credentials.

## Section 2: RPM Software Packages and Yum
### Info

|Info|Details|
|-|-|
Motivation| RPM packages are a common way to distribute software on Linux. Yum is a package manager that simplifies package installation, update, and removal.
Objective| After completing this section, you will understand RPM packages and how to manage software using Yum.
Workspace| Ensure you have a Linux system with Yum installed.
Illustration| We'll explore how to work with RPM packages, install software, and use Yum for software management.

### Command: rpm, yum

|Command| Description| 
rpm| is a command-line tool for working with RPM packages. 
yum| is a package manager for software installation and management.

#### Syntax
```bash
rpm [options] package.rpm, yum [options] command.
```
#### Example Usage
- Install an RPM package:
  ```bash
  # rpm -ivh installs a package file: i install, v verbose, h progress hashes
  rpm -ivh package.rpm
  ```

- Update software with Yum:
  ```bash
  # yum updates an installed package from the repositories
  yum update package-name
  ```

#### Key Features

|Feature|Details|
|-|-|
|rpm -i| This switch indicates that you want to install the specified package.
|rpm -v| This switch enables verbose mode, providing more detailed information about the installation process.
|rpm -h| This switch displays hash marks (#) as the package installation progresses, giving you a visual indication of the installation progress.
|yum update| Update installed packages.

## Frequently Asked Questions (FAQ)
Q: How do I attach a Linux system to a subscription for software updates using subscription-manager?
- Answer: You can attach a system to a subscription using a command like: 
  ```bash
  subscription-manager register --username=myusername --password=mypassword, 
  ```

- where myusername and mypassword should be replaced with your credentials.

Q: What is the basic syntax for installing an RPM package using rpm?
- Answer: To install an RPM package, you can use the rpm -ivh package.rpm command, replacing package.rpm with the name of the RPM package you want to install.

Q: How can I update software packages using Yum?
- Answer: To update software packages with Yum, use the yum update package-name command, where package-name is the name of the package you want to update.

Q: How do I register my system for Red Hat software updates?
- A: You can use the subscription-manager command to register your system. Replace myuser and mypassword with your Red Hat account credentials.
  
Q: What is RPM and Yum, and how do they differ in package management?
- A: RPM is a low-level package manager for individual packages, while Yum is a high-level package manager that handles dependencies and simplifies package installation and updates on Red Hat-based systems.

# Chapter 14: Accessing Linux File Systems
![Section title card with the prompt line accessing_linux_file_systems](images/linux-administration-i-43.png)

## Info

|Info|Detials|
|-|-|
|Abstract Introduction|Chapter 14 focuses on accessing and interacting with Linux file systems. Understanding how to identify, mount, unmount, make links, and locate files on the system is crucial for effective system administration.
Motivation|Accessing and managing file systems is a fundamental aspect of Linux system administration. It enables the organization of data, storage management, and efficient data retrieval.
|Objective|By the end of this chapter, you should be able to identify different file systems and devices, mount and unmount file systems, create links between files, and locate files on the Linux system.
|Workspace|This chapter covers the following sections and topics:</br>- Identifying File Systems and Devices</br>- Mounting and Unmounting File Systems</br>- Making Links Between Files</br>- Locating Files on the System
|Illustration|In this chapter, you'll learn how to interact with file systems and devices, perform various file operations, and efficiently locate files on your Linux system.

## Commands Used: [ds, lsblk, mount, unmount, ln, find]
Here are the key commands used in this chapter:

|Command|Detials|
|-|-|
|df| Display disk space usage.
|lsblk| List block devices.
|mount| Mount a file system.
|umount| Unmount a file system.
|ln| Create links between files.
|find| Search for files and directories.

## Additional Notes
- Properly identifying and managing file systems is essential for storage management.
- Creating symbolic and hard links allows for efficient data organization and access.
- The find command is a powerful tool for locating files on the system based on various criteria.

## Section 1: Identifying File Systems and Devices

|Info|Details|
|-|-|
|Motivation|Identifying file systems and devices is crucial for understanding the storage infrastructure of a Linux system. This knowledge is fundamental for effective system administration.
|Objective|In this section, you will learn how to identify different file systems and block devices used on your Linux system.

### Commands Used: df, lsblk

|Command|Description|Syntax|Key Feature|Switchs|
|-|-|-|-|-|
df| Stands for "disk free" and is used to display information about disk space usage on your system. It provides details about the file system, total space, used space, available space, and mount points.|df [options] [file\|directory]|- Helps you monitor disk space usage on mounted file systems.</br>- Useful for identifying file systems and their mount points.|-h: Human-readable format. Display sizes in a more understandable format, such as kilobytes, megabytes, etc.
lsblk| Used to list information about block devices in a tree-like structure. It provides details about disks, partitions, and their relationships.|lsblk [options]|- Lists block devices in a structured format, making it easy to understand the hierarchy.</br>- Useful for identifying disks and partitions on your system.|    -a: Show all devices.</br>-b: Display sizes in bytes.</br>-d: List all entries, including empty ones.</br>-f: Display full device names.

### Example Usage 
**df command**: 
- Display disk space usage for all mounted file systems in human-readable format:
  ```bash
  # df shows free space of the mounted filesystems; -h human-readable sizes
  df -h
  ```
- Display disk space usage for a specific directory:
  ```bash
  # the filesystem that holds this directory
  df -h /path/to/directory
  ```

**lsblk command**:

- List all block devices, including empty ones:
  ```css
  # lsblk lists block devices; -a also shows empty ones
  lsblk -a
  ```

- Display sizes in bytes for all block devices:
  ```css
  # -b prints sizes in bytes
  lsblk -b
  ```

- Show full device names for all block devices:
  ```
  # -f shows filesystem type, label and UUID
  lsblk -f
  ```

### Illustration the Usage
Let's illustrate the use of these commands:

- Running df -h will display information about disk space usage, showing the file systems, their sizes, and mount points.
- Using lsblk will list the block devices, providing information about disks, partitions, and their relationships.

### Section Note
Properly identifying file systems and block devices is the first step in managing storage efficiently. This knowledge helps administrators make informed decisions about disk space allocation and organization.

## Section 2: Mounting and Unmounting File Systems

|Info|Details|
|-|-|
|Motivation|Mounting and unmounting file systems are essential tasks for a Linux system administrator. Understanding how to attach and detach file systems ensures efficient data management and accessibility.
|Objective|In this section, you will learn how to mount and unmount file systems in Linux.

### Commands Used: mount, unmount

|Command|Description|Syntax|Key Feature|Swithes|
|-|-|-|-|-|
mount| used to attach (mount) a file system to the system's directory tree. It allows you to access and interact with the files and directories within that file system.|mount [options] device_name directory|- Enables access to data stored on a device or partition.</br>- Important for incorporating external drives, network shares, and additional storage.|-t: Specify the file system type.</br>-o: Mount options.
umount| used to detach (unmount) a previously mounted file system from the system's directory tree. This operation is necessary before physically removing a storage device or unmounting network shares.|umount [options] directory|- Safely unmounts file systems, ensuring data integrity.</br>- Necessary before disconnecting removable media or network shares.|-l: Lazy unmount. Detach the file system as soon as it is not in use.</br>-f: Force unmount. Detach the file system forcibly, even if it's in use.

### Example Usage 
For mount command:

- Mount an ext4 file system on /dev/sdb1 to the directory /mnt/data:
  ```bash
  # mount attaches the filesystem on /dev/sdb1 at /mnt/data; -t gives the
  # filesystem type
  mount -t ext4 /dev/sdb1 /mnt/data
  ```

- Mount an NFS share from a remote server with specific options:
  ```bash
  # mount an NFS share from a server; -o gives mount options (rw = read-write)
  mount -t nfs -o rw,hard,intr server:/share /mnt/nfs
  ```

For umount command:
- Unmount a file system:
  ```bash
  # umount detaches the filesystem mounted at /mnt/data
  umount /mnt/data
  ```

- Forcefully unmount a file system:
  ```bash
  # -f forces it
  umount -f /mnt/data
  ```

### Illustration of Usage
Let's illustrate how to use these commands:
- To mount a file system from a device, use the mount command with the appropriate device name and target directory.
- To unmount a file system, use the umount command followed by the directory where the file system is mounted.

### What is the Default File system Type in Mount Command?
In this Example: mounts the file system on /dev/sdb1 to the directory /mnt/data.
  ```bash
  # mount without -t: the type is detected
  mount /dev/sdb1 /mnt/data
  ```

The mount command does not have a default file system type. When you use the mount command without specifying the file system type with the -t switch, it typically relies on the /etc/fstab file to determine the correct file system type based on the device or file you are trying to mount.

The /etc/fstab file is a system configuration file that contains information about disk drives and partitions and their associated file system types. It's used by the mount command to determine the appropriate file system type when mounting devices.

For example, if you have an entry in /etc/fstab that specifies that a particular device is formatted as ext4, when you use mount to mount that device, it will automatically recognize the file system type as ext4.

So, in summary, the default file system type for the mount command is determined based on the information provided in the /etc/fstab file. If no matching entry is found in /etc/fstab, you will need to explicitly specify the file system type using the -t switch when using the mount command.

### Section Note
Properly mounting and unmounting file systems is crucial to avoid data corruption and maintain system stability.

## Section 3: Making Links Between Files

|Info|Details|
|-|-|
Motivation|Creating links between files in Linux allows you to reference and access the same data from multiple locations. This can be useful for creating shortcuts or managing files efficiently.
Objective|In this section, you will learn how to create hard and symbolic links between files and directories.

### Commands Used: ln

|Command|Description|Syntax|Key Feature|Switches|
|-|-|-|-|-|
ln|used to create links between files and directories. There are two main types of links in Linux:</br>- **Hard Links**: Hard links are essentially multiple directory entries that point to the same inode, which contains the file's data. Changes made to one hard link affect all other hard links to the same inode.</br>- **Symbolic Links (Symlinks)**: Symbolic links, also known as symlinks, are special files that point to another file or directory. They are more like shortcuts in Windows. Changes made to the original file do not affect symlinks.|ln [options] target link_name</br></br>SoflLink: ln -s target link_name|- Hard links don't occupy additional disk space.</br>- Changes made to one hard link are reflected in all hard links.</br>- Symlinks occupy their own disk space.</br>- Changes to the original file do not affect symlinks.|-s: Create symbolic links (symlinks) instead of hard links.</br>-t: Specify the target directory where the link should be created.

### Code Example

- Hard Link:
  ```bash
  # ln makes a hard link: a second name for the same file
  ln /path/to/original-file /path/to/hard-link
  ```

- Soft Link:
  ```bash
  # ln -s makes a symbolic link: a small file that points to a path
  ln -s /path/to/original-file /path/to/symlink
  ```

### Example Usage
1. Create a hard link named "backup.txt" for an existing file named "data.txt" in the same directory:
  ```bash
  # This creates a hard link in the same directory.
  ln data.txt backup.txt
  ```

2. Create a symbolic link named "shortcut" for an existing file named "document.pdf" in a specific directory, /home/user/documents:
  ```bash
  # This creates a symbolic link in a different directory.
  ln -s /home/user/documents/document.pdf /path/to/shortcut
  ```

3. Create a symbolic link for a directory, specifying the target directory using the -t switch:
  ```bash
  # This creates a symbolic link in the specified target directory.
  ln -s -t /path/to/target-directory /path/to/symlink-directory
  ```

### Illustration
Let's illustrate the creation of hard and symbolic links:
- To create a hard link, use the ln command with the target file and the desired link name.
- To create a symbolic link, use the ln -s command with the target file or directory and the symlink name.

### Key Notes
- Hard links are created by default when you use the ln command without the -s switch. To create symbolic links, use the -s switch.
- When creating symlinks, make sure to provide the full path to the target file or directory.
- Hard links cannot span different file systems, while symlinks can.

### Section Note
Creating links allows you to access and manage files more efficiently, and it's an important concept for Linux administrators.

## Section 4: Locating Files on the System
### Info

|Info|Details|
|-|-|
Motivation|Locating files on the Linux system is an essential skill for system administrators. Whether you're searching for configuration files or specific data, understanding how to locate files efficiently is crucial.
Objective|In this section, you will learn how to search for files and directories using commands like find and locate.

### Commands Used: find. locate

|Command|Description|Syntax|Key Feature|Switches|
|-|-|-|-|-
|find| The find command is a powerful tool for searching and locating files and directories on the file system.</br>It searches for files and directories based on various criteria like names, types, sizes, and more.|find [path] [expression]</br></br>[path] is the directory to start the search from, and [expression] specifies the search criteria.| - Powerful and flexible file search and location capabilities.</br>- Supports various search criteria like name, type, size, and timestamps.</br>- Allows executing commands on the found items using -exec.| -name pattern: Search for files and directories with a specific name pattern.</br>-type type: Specify the type of files to search for (e.g., -type f for files, -type d for directories).</br>-size size: Search for files of a specific size.</br>-exec command {} \;: Execute a command on the found items.</br>-ctime n: Search for files created within the last n days.</br>-mtime n: Search for files modified within the last n days.</br>-maxdepth levels: Limit the search depth to a specified number of directory levels.</br>-mindepth levels: Specify the minimum directory depth for the search.
|locate| The locate command is used for quickly searching for files on the system using a pre-built database.</br>It is faster than find but may not have the most up-to-date results.|locate [options] pattern</br></br>[options] are various search options, and pattern is the search pattern.| - Fast file search using a pre-built database.</br>- Case-insensitive and regular expression search support.</br>- Can limit the number of results with -l.</br>- Shows statistics about the database using -S.| -i: Perform a case-insensitive search.</br>-r: Treat the search pattern as a regular expression.</br>-e: Treat the search pattern as an exact match.</br>-b: Match the pattern only at the beginning of the filename.</br>-l n: Limit the number of results to n.</br>-S: Show statistics about the database.

### Illustration
Let's illustrate the usage of the find and locate commands:

- To find all files and directories with a specific name, you can use the find command:

  ```bash
  # find searches from this folder; -name matches the file name
  find /path/to/search -name "filename"
  ```

- To search for files containing a particular text pattern, you can use the grep command with find:

  ```bash
  # -type f only files; -exec runs grep -l on each one ({} is the file name,
  # \; ends the command);
  # grep -l prints the names of the files that contain the pattern
  find /path/to/search -type f -exec grep -l "pattern" {} \;
  ```

- To use the locate command to quickly find files with a given pattern:

  ```bash
  # locate searches a prebuilt file-name database (fast)
  locate pattern
  ```

- Update the locate database if it's not up-to-date:
  ```bash
  # updatedb rebuilds that database (needs root)
  sudo updatedb
  ```

**find Comand**:

- Search for all files and directories with the name "file.txt" under the current directory:

  ```bash
  # search from the current folder (.) for files named file.txt
  find . -name "file.txt"
  ```

- Find all files modified in the last 7 days in the /data directory and execute the ls -l command on them:
  ```bash
  # -type f only files; -mtime -7 modified within the last 7 days; -exec ...
  # {} \; runs ls -l on each match
  find /data -type f -mtime -7 -exec ls -l {} \;
  ```

- Search for all files larger than 10MB under the home directory:
  ```bash
  # ~/ is your home folder; -size +10M means bigger than 10 MiB
  find ~/ -type f -size +10M
  ```

**locate Command:**
- Search for all files and directories containing "document" in their name:

  ```bash
  # find paths containing the word document
  locate document
  ```

- Perform a case-insensitive search for files containing "backup" at the beginning of their names:
  ```bash
  # -i ignore case; -b match only the file name (not the folder path); ^ =
  # starts with
  locate -i -b "^backup"
  ```

- Show statistics about the database:
  ```bash
  # -S prints statistics about the locate database
  locate -S
  ```

### Key Notes
- The find command provides more advanced and flexible search capabilities compared to locate.
- Use find when you need to search for files with specific criteria.
- Use locate for quick searches based on filenames.
- The find command offers more granular control over file searches, while locate is faster but may not have the most up-to-date results.
  
find Comand:
- Powerful and flexible file search and location capabilities.
- Supports various search criteria like name, type, size, and timestamps.
- Allows executing commands on the found items using -exec.

locate Command:
- Use -r with locate for regular expression search.
- Use -i for case-insensitive searches with locate.
  
### Section Note
Mastering these commands is essential for efficiently locating files and directories on a Linux system.

## Frequently Asked Questions (FAQ)
Q1: What is the purpose of identifying file systems and devices?
- Answer: Identifying file systems and devices is essential for managing storage in Linux. It helps you understand which file systems are available, what devices are connected, and how they are organized. This knowledge is crucial for tasks such as mounting, unmounting, and managing storage effectively.

Q2: When should I use the mount command?
- Answer: You should use the mount command when you need to make the content of a storage device accessible to your file system. It's typically used to mount partitions, external drives, network shares, and other storage devices to specific directories in your file system.

Q3: What's the difference between mounting and unmounting a file system?
- Answer: Mounting is the process of making the content of a storage device accessible by attaching it to a directory in the file system hierarchy. Unmounting, on the other hand, is the process of detaching the mounted file system, making it inaccessible. Mounting makes data available, while unmounting removes that accessibility.

Q4: How can I identify the file systems and devices on my Linux system?
- Answer: You can identify file systems and devices using commands like df and lsblk. The df command provides information about disk space usage and mounted file systems. The lsblk command displays information about block devices, including disks and partitions.

Q5: What are symbolic links (symlinks)?
- Answer: Symbolic links, often referred to as symlinks, are files that act as pointers or references to other files or directories. They provide a convenient way to reference files and directories without duplicating data. Symlinks are created using the ln command with the -s switch.

# Chapter 15: Using Virtualized Systems
![Section title card with the prompt line using_virtualized_systems](images/linux-administration-i-44.png)
## Info

|Info|Details|
|-|-|
|Abstract Introduction|Chapter 15 explores the world of virtualization on Linux. Virtualization allows you to run multiple operating systems on a single physical machine. It's widely used for server consolidation, testing environments, and development. This chapter delves into managing and creating virtual machines using tools like **KVM (Kernel-Based Virtual Machine)**.
|Motivation|Understanding virtualization is crucial in modern IT environments. It offers flexibility, resource optimization, and efficient management of infrastructure. Whether you're an administrator or developer, virtualization skills are valuable.
|Objective|In this chapter, you'll learn how to manage a local virtualization host, install a new virtual machine, and grasp the fundamental concepts of virtualization in Linux.
|Workspace|We'll explore various commands and tools related to virtualization, primarily focusing on KVM. You'll work with virtual machines, understand their configuration, and get hands-on experience in managing these virtualized systems.
|Illustration|Throughout this chapter, you'll gain practical knowledge of virtualization concepts and tools. By the end, you'll be capable of running and managing virtual machines on your Linux system.
|Commands|virsh: A command-line utility for managing virtual machines using libvirt.</br>virt-install: A tool for creating virtual machines.</br>virsh list: Lists running virtual machines.</br>virsh start: Starts a virtual machine.</br>virt-viewer: A graphical tool for accessing virtual machines.
|Key Features|Creating and managing virtual machines.</br>Understanding KVM and libvirt.</br>Practical experience in virtualization.

## Section: Installing a New Virtual Machine

|Info|Detials|
|-|-|
Motivation|In this section, you'll learn how to install a new virtual machine. Whether you're setting up a testing environment, running a different Linux distribution, or creating a dedicated development environment, understanding the process is essential.
|Objective|By the end of this section, you'll be able to create a new virtual machine using the virt-install command, install an operating system of your choice, and manage its basic configuration.
|Workspace|We'll work with the virt-install command to create a new virtual machine. You'll need an ISO image of the operating system you want to install. We'll go through the command's syntax, explore options, and provide code examples.
|Illustration|You'll understand how to use the virt-install command to create a virtual machine and install an operating system. The provided code examples will guide you through the process.

### Commands: virt-install

|Command|Description|Syntax|Key Features|Switches|
|-|-|-|-|-|
virt-install|Command-line tool for creating and installing virtual machines. It provides a convenient way to create, configure, and install virtualized instances of various operating systems. It's commonly used in KVM (Kernel-Based Virtual Machine) environments.|virt-install [OPTIONS]|- Creating a new virtual machine.</br>- Installing an operating system.</br>-Customizing virtual machine settings.|--name: Specifies the name of the virtual machine.</br>--memory: Sets the amount of memory allocated to the virtual machine.</br>--vcpus: Specifies the number of virtual CPUs.</br>--cdrom: Points to the ISO image for the operating system installation.</br>--disk: Defines the virtual disk's storage.</br>--network NETWORK: Configures the virtual machine's network.

### Example Usage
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

In the example above, we create a virtual machine named "my-vm" with 1GB of memory, 2 virtual CPUs, an OS ISO image for installation, and a 10GB virtual disk.

## Frequently Asked Questions (FAQ)
Q1: What is the primary purpose of creating a virtual machine?
- Answer: The primary purpose of creating a virtual machine is to simulate a separate, self-contained computing environment within a physical host. This allows you to run multiple operating systems on a single physical server, making efficient use of hardware resources, facilitating testing and development, and enhancing system management.

Q2: Can I install any operating system on a virtual machine using virt-install?
- Answer: Yes, you can install a wide range of operating systems using virt-install. As long as you have the ISO image of the desired operating system, you can use virt-install to create a virtual machine and install it.

Q3: How can I manage the resources of a virtual machine created with virt-install?
- Answer: You can manage the resources of a virtual machine by specifying options such as memory, CPU cores, and disk size when using virt-install. Additionally, you can later modify these settings using tools like virsh to adapt to the virtual machine's requirements.

Q4: Is it possible to install multiple virtual machines on the same physical server?
- Answer: Yes, you can create and run multiple virtual machines on a single physical server. The number of virtual machines you can run depends on the server's hardware resources, but virtualization platforms like KVM are designed to support multiple virtual machines on a single host.

Q5: How can I access the virtual machine after it's created?
- Answer: Once a virtual machine is created, you can access it through various methods, including remote desktop access or SSH. The specific method depends on the operating system you installed and its configuration.

# Chapter 16: Comprehensive Review
![Section title card with the prompt line comprehensive_review](images/linux-administration-i-45.png)

## Info

|Info|Details|
|-|-|
Abstract Introduction|In this chapter, you will engage in a comprehensive review of the concepts, commands, and techniques you've learned throughout the course. It's an opportunity to test your knowledge and skills in system administration, file management, user and group management, permissions, process management, networking, and much more.
|Motivation|The motivation behind this chapter is to reinforce your understanding of the material and prepare you for real-world Linux system administration tasks. It's a chance to validate your knowledge and ensure you're well-equipped to manage Linux systems effectively.
Objective|By the end of this chapter, you should be able to confidently tackle Linux system administration tasks, troubleshoot common issues, and demonstrate your proficiency in working with Linux systems.
Sections|This chapter doesn't have specific sections, but it's structured as a series of questions and tasks that test your knowledge across various topics.
Key Features|Self-assessment: You can assess your understanding of the material.</br>Practical exercises: You can practice solving real-world Linux system administration challenges.</br>Solidifying knowledge: It's an opportunity to reinforce your expertise in Linux administration.

## Commands Summerize

Command|	Description|	Syntax|	Switches|	Key Features|
|-|-|-|-|-|
|cd|	Change the current working directory.|	cd [directory]|	N/A|	Navigating between directories.
|pwd|	Print the current working directory.|	pwd|	N/A|	Display the absolute path of the current directory.
|ls	|List files and directories in a directory.|	ls [options] [directory]|	-l (long format)</br>-a (all files)</br> -h (human-readable size)|	Display file and directory information.
|find|	Search for files and directories.|	find [path] [expression]|	-name (search by name)</br> -type (search by type)</br> -exec (execute a command)|Searching for files and directories.
|cp|	Copy files and directories.|	cp [options] <source> <destination>|	-r (recursive)</br> -i (interactive)</br> -u (update)|	Copying files and directories.|
|mv|	Move or rename files and directories.|	mv [options] <source> <destination>|-i (interactive)</br> -u (update)|	Moving and renaming files and directories.
|rm|	Remove files and directories.|	rm [options] <file(s)>|	-r (recursive)</br> -i (interactive)|	Deleting files and directories.
|nano|	A simple text editor.|	nano [options] [file]|	N/A|	Editing text files in the terminal.
|vim|	A powerful text editor.|	vim [options] [file]|	N/A|	Advanced text editing with Vim.
|man|	Read manual pages.|	man [command]|	N/A|	Accessing documentation and help.
|ps|	List information about processes.|	ps [options]|	aux (list all processes)</br> -ef (extended format)|	Viewing information about running processes.
|kill|	Terminate processes.|	kill [options] <process ID>|	-9 (forceful termination)</br> -15 (graceful termination)|	Terminating processes with different signals.
|chmod|	Change file permissions.|	chmod [options] <permissions> <file>|	+x (add execute permission)</br> -w (remove write permission)|	Modifying file permissions.
|chown|	Change file ownership.|	chown [options] \<user:group> <file>|	N/A|	Changing the owner of a file.|
|df|	Display disk space usage.|	df [options] [filesystem]|	-h (human-readable size)|	Checking disk space usage.
|lsblk|	List block devices.|	lsblk [options] [device]|	N/A|	Listing information about block devices.
|mount|	Mount a file system.|	mount [options] <device> <mountpoint>|	N/A|	Mounting file systems.
|umount|	Unmount a file system.|	umount [options] <mountpoint>|	N/A|	Unmounting file systems.
|ln|	Create links (hard or symbolic) between files.|	ln [options] <source> <destination>|	-s (symbolic link)</br> -T (treat link as file)|	Creating hard and symbolic links.
|find|	Search for files and directories.|	find [path] [expression]|	-name (search by name)</br> -type (search by type)</br> -exec (execute a command)|	Searching for files and directories.
|locate|	Quickly find files and directories.|	locate [options] <file>|	N/A|	Searching for files using a pre-built index.

# Credits
- RedHat Documentation
- [ITProToday](https://www.itprotoday.com/linux/depth-overview-linux-file-system-hierarchy)
