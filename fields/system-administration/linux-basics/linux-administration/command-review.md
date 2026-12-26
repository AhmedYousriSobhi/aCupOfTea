<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/command-review">📍 Find in the palace</a></nav>

# Chapter 16: Comprehensive Review

<!-- related-block -->
<div class="reading-time">Beginner · Reference · 3 min read · Updated 22 Dec 2026</div>


The end of the week, and the page to keep open while you work.

![Section title card with the prompt line comprehensive_review](images/linux-administration-i-45.webp ':size=1208x358')

Friday, 17:55. Sam closes the laptop and looks back over the week: he has logged in two ways, found files, made accounts, stopped a runaway process, locked down [SSH](/references/glossary?id=ssh "Secure Shell: The encrypted protocol for logging in to a remote machine and running commands on it."), read the logs, patched a server, mounted a disk and started a virtual machine. This last chapter is the review. It has no sections of its own: it is a series of questions and tasks that test your knowledge of system administration, file management, users and groups, permissions, processes, networking and more.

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

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
