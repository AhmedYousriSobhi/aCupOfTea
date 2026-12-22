---
id: linux-command-review
title: "Chapter 16: Comprehensive Review"
sidebar_label: "16. Command review"
order: 16
summary: "One table of the everyday Linux commands from the series, with what each one does, its syntax and its most used switches."
level: beginner
type: reference
domains: [system-administration]
relations:
  prerequisites: [linux-files-directories, linux-processes]
---
# Chapter 16: Comprehensive Review

The end of the week, and the page to keep open while you work.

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
