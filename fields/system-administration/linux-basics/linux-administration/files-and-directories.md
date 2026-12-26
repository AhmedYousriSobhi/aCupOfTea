<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/files-and-directories">📍 Find in the palace</a></nav>

# Chapter 2: Managing Files From the Command Line

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 10 min read · Updated 23 Dec 2026</div>


You have a prompt. This page is about where things are on a Linux machine, and how to move them without losing them.

![Section title card with the prompt line managing_files_from_command_line](images/linux-administration-i-06.webp ':size=1223x353')

Monday, 09:00. The ticket says: "where does this server keep its logs?" There is no search box to ask. There is a map, though, and once you have it you stop guessing: everything on a Linux system hangs off one tree that starts at `/`, and every branch has a job. Logs live in `/var`, settings in `/etc`, your files in `/home`.

This chapter is the map, then three tools to work with it: `find` to locate things, `cp`, `mv` and `rm` to move them around, and wildcards to say "all of those" in one go.

## The map: the file system hierarchy

The Linux file system is one hierarchy, organized logically to be friendly and safe: system-level protection on one side, each user's privacy on the other. Every directory serves one purpose. It starts at the root directory `/`.

![filesystem](https://www.linuxfoundation.org/hs-fs/hubfs/Imported_Blog_Media/standard-unix-filesystem-hierarchy-1.png?width=1817&height=1001&name=standard-unix-filesystem-hierarchy-1.png)

Open a terminal, as you learned in Chapter 1, and look at the top of the tree. It is easier to remember by job than as one long list, so here it is in five groups.

### The root

| Directory | What lives there |
|---|---|
| `/` (root directory) | The root of the file system. Everything on a Linux system, every file and directory, stems from this directory.<br>![Terminal output of ls / listing the top-level root directories](images/linux-administration-i-07.webp ':size=1504x73') |

### Programs and libraries

| Directory | What lives there |
|---|---|
| `/bin` (binary programs) | Essential binaries needed to boot and repair the system: the fundamental commands such as `ls` (list files), `cp` (copy) and `mv` (move).<br>![Terminal output of ls /bin listing executable programs in columns](images/linux-administration-i-08.webp ':size=1765x104') |
| `/sbin` (system binaries) | Essential system administration binaries, required for maintenance and recovery. |
| `/lib` (libraries) | Essential shared libraries, including the C programming library, and the kernel modules used by various programs. They are needed to boot and to run commands on the root file system. Shared libraries end in `.so`; the Windows equivalent is the Dynamic Link Library (`.DLL`).<br>![Terminal output of ls /lib listing library directories and files](images/linux-administration-i-13.webp ':size=1854x114') |
| `/usr` (user binaries and libraries) | User binaries, libraries and data files. It can be shared by several systems over a network, and its contents are usually read-only.<br>![Terminal output of ls /usr listing bin, lib, share, src and other subdirectories](images/linux-administration-i-18.webp ':size=782x75') |
| `/opt` (optional software) | A home for optional, add-on software packages, often from third parties.<br>![Terminal output of ls /opt listing installed application folders such as docker-desktop and google](images/linux-administration-i-15.webp ':size=600x85') |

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
| `/boot` (boot files) | The boot loader and kernel files needed for system startup.<br>![Terminal output of ls /boot listing kernel, initrd and grub files](images/linux-administration-i-09.webp ':size=1765x114') |
| `/dev` (device files) | Special files that represent the devices connected to the system: hard drives, partitions, peripherals. Disks are block devices in Linux, shown as device files such as `/dev/sda` (with `1`, `2`, `3`... for partitions; NVMe disks look like `/dev/nvme0n1p1`), and USB devices appear under `/dev/bus/usb`. |
| `/etc` (system configuration) | System-wide configuration files and scripts: network settings, authentication, services, hardware, software.<br>![Terminal output of ls /etc listing configuration files and directories](images/linux-administration-i-11.webp ':size=1765x114') |

The `b` at the start of each line below marks a block device, here an [NVMe](/references/glossary?id=nvme "Non-Volatile Memory Express: The fast way to connect an SSD to a computer. 'Local NVMe' means the fast SSDs inside the machine itself.") disk and its first partition:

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
| `/home` (home directories) | One subdirectory per user, for personal files and settings.<br>![Terminal output of ls /home showing the single user directory yousri](images/linux-administration-i-12.webp ':size=733x82') |
| `/root` (the root user's home) | The home directory of the root user, typically used for system administration tasks.<br>![Terminal output of sudo ls /root with a password prompt, listing the snap directory](images/linux-administration-i-16.webp ':size=600x85') |
| `/srv` (service data) | Data for services the system provides, such as web server content. |

### The moving parts

| Directory | What lives there |
|---|---|
| `/proc` (kernel and process information) | A pseudo-file system with information about running processes and kernel parameters. You use it to inspect and monitor them. |
| `/var` (variable data) | Files that change while the system runs: log files, mail spools, other frequently changing data.<br>![Terminal output of ls /var listing backups, cache, log, spool and other directories](images/linux-administration-i-19.webp ':size=1217x76') |
| `/tmp` (temporary files) | Scratch space for applications and users. Contents are typically volatile and often deleted on reboot. Programs can share temporary data there without cluttering other directories, which helps keep the system stable.<br>![Terminal output of ls /tmp listing temporary files and directories](images/linux-administration-i-17.webp ':size=600x85') |

`/var` has its own sub-areas: `/var/spool` for data waiting to be processed (print queues, mail queues), `/var/tmp` for temporary files that should survive a reboot (systemd's default is to clean out what nobody touched for 30 days, against 10 days in `/tmp`), and `/var/cache` for cached application data. That is where the ticket's answer lives: logs are in `/var`.

### Plugging things in

| Directory | What lives there |
|---|---|
| `/media` (removable media) | Where removable devices such as USB drives and optical discs are typically mounted, in a subdirectory.<br>![Terminal output of ls /media showing the yousri mount directory](images/linux-administration-i-14.webp ':size=600x85') |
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

## Quick-fire round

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

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
