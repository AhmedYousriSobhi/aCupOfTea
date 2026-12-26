<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/file-systems">📍 Find in the palace</a></nav>

# Chapter 14: Accessing Linux File Systems

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 9 min read · Updated 24 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/storage">storage</a></div>


Chapter 2 walked the directory tree. This page looks at the disks underneath it, and at a faster way to find a file.

![Section title card with the prompt line accessing_linux_file_systems](images/linux-administration-i-43.webp ':size=1208x358')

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
| `umount` | `umount [options] directory` | `-l` lazy unmount: take it out of the directory tree now, clean up when the last program lets go; `-f` force unmount, for an NFS server that no longer answers |

To mount an ext4 file system on `/dev/sdb1` at the directory `/mnt/data`:

```bash
# mount attaches the filesystem on /dev/sdb1 at /mnt/data; -t gives the
# filesystem type
mount -t ext4 /dev/sdb1 /mnt/data
```

To mount an [NFS](/references/glossary?id=nfs "Network File System: One computer keeps the files, and many others use them over the network as if the folder were their own. If that one computer stops, everybody waits.") share from a remote server, with options:

```bash
# mount an NFS share from a server; -o gives mount options (rw = read-write)
mount -t nfs -o rw,hard,intr server:/share /mnt/nfs
```

(The `intr` option is kept for backward compatibility; Linux has ignored it since kernel 2.6.25.) The `hard` in that line matters more than it looks: if the server goes silent, every program that touches `/mnt/nfs` waits for it, forever if need be. [Why it hangs instead of failing](/fields/system-administration/ai-storage-and-fabric/nfs-for-ai-clusters.md#why-it-hangs-instead-of-failing) shows both choices on a real server.

To unmount:

```bash
# umount detaches the filesystem mounted at /mnt/data
umount /mnt/data
```

If a program still uses it, `umount` refuses with `target is busy`. The honest fix is to find that program and let it finish:

```bash
# fuser -vm lists the processes that use the filesystem mounted there
sudo fuser -vm /mnt/data
```

`umount -f` does not help here, although the name promises it: on a busy local disk it says `target is busy` too. It is made for an NFS server that stopped answering:

```bash
# -f gives up on an NFS server that does not answer
sudo umount -f /mnt/nfs
```

`umount -l` always seems to work, and that is the trap. The directory is empty at once, but a program with an open file keeps reading and writing to the disk behind it. So an empty directory after `-l` does not mean the disk is safe to pull out.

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
| `-S` | shows statistics about the database (`mlocate`, as on Red Hat 9; see below) |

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

On Ubuntu the command behind `locate` is `plocate`, a newer and faster one, which has no `-S`: it answers `invalid option -- 'S'`.

If the database is out of date, rebuild it, which needs root:

```bash
# updatedb rebuilds that database (needs root)
sudo updatedb
```

Reach for `find` when you need specific criteria and want current results, and for `locate` for a quick search by file name.

Sam found the disk, mounted it and linked the old path to the new one. One more thing the data centre does for him: it lets him pretend to have more machines than he does.

## File system questions

| Question | Answer |
|---|---|
| Why identify file systems and devices? | It is essential for managing storage: you learn which file systems are available, which devices are connected and how they are organized, which you need for mounting, unmounting and managing storage. |
| When do you use `mount`? | When you need to make the content of a storage device accessible to your file system: partitions, external drives, network shares and other storage, attached to specific directories. |
| Mounting versus unmounting? | Mounting attaches a storage device's content to a directory in the hierarchy, which makes the data available. Unmounting detaches it, which makes it inaccessible. |
| How do you identify file systems and devices? | With `df` (disk space usage and mounted file systems) and `lsblk` (block devices, including disks and partitions). |
| What are symbolic links? | Files that act as pointers to other files or directories: a convenient way to reference them without duplicating data. They are created with `ln -s`. |

<!-- related-block -->
<div class="see-also">

**See also**

- [Under the Hood: What scp Really Runs, What a Directory Holds, and What Makes a System Unix-like](/fields/system-administration/linux-basics/under-the-hood.md) — Deeper answers to three questions, why scp is secure and what it runs on the other side, what it means that a directory is a logical container, and what makes a system Unix-like.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
