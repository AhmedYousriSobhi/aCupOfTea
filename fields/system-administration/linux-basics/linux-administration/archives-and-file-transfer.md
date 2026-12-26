<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/archives-and-file-transfer">📍 Find in the palace</a></nav>

# Chapter 12: Archiving and Copying Files Between Systems

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 7 min read · Updated 23 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/storage">storage</a></div>


Copying a folder to another machine sounds like one job. It turns out to be three.

![Section title card with the prompt line archiving_and_copying_files_between_systems](images/linux-administration-i-41.webp ':size=1208x358')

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

`scp` stands for "secure copy": it copies files and directories between local and remote hosts, using [SSH](/references/glossary?id=ssh "Secure Shell: The encrypted protocol for logging in to a remote machine and running commands on it.") for the transfer, so the data travels over an encrypted connection and suits sensitive data. Current OpenSSH versions use the SFTP protocol under the hood. The shape is `user@host:path` for the remote side:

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

It can even copy between two remote hosts: `scp user1@host1:/path/to/file user2@host2:/destination/`. It supports both password and SSH key-based authentication, and it can preserve permissions and timestamps. Not the owner: the copy belongs to the user you logged in as.

If the SSH port is not the default 22, give it with `-P` (capital P for `scp`):

```bash
# -P gives the SSH port (capital P for scp)
scp -P 2222 file.txt user@remote-host:/path/to/destination
```

| Switch | What it does | Example |
|---|---|---|
| `-P port` | a custom SSH port (the default is 22) | `scp -P 2222 local_file.txt remote_user@remote_host:/path/` |
| `-p` | preserves permissions and timestamps, not the owner | `scp -p local_file.txt remote_user@remote_host:/path/` |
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

## Questions about archives and copies

| Question | Answer |
|---|---|
| Archiving versus compressing? | Archiving bundles multiple files or directories into one file, preserving their structure and permissions. Compressing reduces the size of a file or archive to save storage space. The two are often combined, as in `tar`. |
| How do you extract a tar archive? | `tar -xvf archive.tar`: `-x` extracts, and the files and directories are unpacked from the archive. |
| Is `scp` the only secure way to copy files between systems? | No. There are also SFTP (SSH File Transfer Protocol) and `rsync` over SSH. The choice depends on your requirements. |
| Can `rsync` synchronize two local directories? | Yes: give local paths as the source and destination. |
| Why compress tar archives? | The archive is smaller, which is more efficient for storage and transfer, and it can save bandwidth and time during transfers. |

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
