<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/under-the-hood">📍 Find in the palace</a></nav>

# Under the Hood: What scp Really Runs, What a Directory Holds, and What Makes a System Unix-like

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 9 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/storage">storage</a></div>


> Three questions that come up while you work, each worth five minutes of digging: why `scp` is safe, what a directory actually is, and what "Unix-like" means. One story frames the first; the scenario is a composite. The `scp` logs are real: captured from both sides (`scp -v` and a debug `sshd -d`) in a throwaway Ubuntu 26.04 [VM](/references/glossary?id=vm "Virtual Machine: A computer emulated in software, running its own operating system on top of a host.") with OpenSSH 10.2.

---

## The copy that broke after an upgrade

For years a nightly job on a cluster's login node copied results to an old storage appliance with one line: `scp results.tar backup01:/archive/`. The login node was upgraded on a Tuesday. On Wednesday morning the archive had a gap, and the job log said the connection had closed.

Nothing on the appliance had changed. The `scp` on the login node had: since **OpenSSH 9.0, `scp` uses the SFTP protocol by default**, and that appliance had never offered SFTP. To see why one flag fixes it, it helps to know what `scp` actually does.

---

## Question 1: why is scp secure?

The `cp` in `scp` is the Unix copy command. Unlike `cp`, which copies files locally, `scp` copies across the network, and the "secure" part comes from **[SSH](/references/glossary?id=ssh "Secure Shell: The encrypted protocol for logging in to a remote machine and running commands on it.")**, which handles both:

1. **Authentication**: verifying who you are, and which server you reached.
2. **Encryption**: protecting the data in transit.

So it's essentially: `cp + SSH = scp (a "secure" networked copy)`. `scp` doesn't reinvent network security; it delegates all of it to SSH.

### SSH is the transport

When you run:

```bash
# scp = secure copy: send file.txt over SSH to the folder /tmp on the host
# "remote" as the user "user" (the form is user@host:path)
scp file.txt user@remote:/tmp
```

1. It starts an SSH session to `remote`, exactly as `ssh` would.
2. The two sides run a **key exchange**, a Diffie-Hellman variant such as `curve25519-sha256` or the post-quantum hybrid `mlkem768x25519-sha256` (`ssh -Q kex` lists what your client supports), to agree on a shared secret.
3. The server proves its identity with its **host key**, and you prove yours with your key or password. RSA, ECDSA and Ed25519 are the key types used for these signatures.
4. From then on the session is **encrypted** (commonly AES or ChaCha20) and integrity-checked.

At that point you have a secure channel, the same one an interactive `ssh` login gets. Everything `scp` sends travels inside it.

### Watch the handshake

Add `-v` and `scp` shows you every step. These are the lines that matter from a real upload (`scp -v local.txt laila@127.0.0.1:/tmp/`), in order:

```text
Executing: program /usr/bin/ssh host 127.0.0.1, user laila, command sftp      # scp starts ssh for you
debug1: Connecting to 127.0.0.1 [127.0.0.1] port 2222.
debug1: Remote protocol version 2.0, remote software version OpenSSH_10.2p1 Ubuntu-2ubuntu3.8
debug1: kex: algorithm: mlkem768x25519-sha256                                 # the shared secret
debug1: kex: host key algorithm: ssh-ed25519                                  # how the server proves itself
debug1: kex: client->server cipher: chacha20-poly1305@openssh.com MAC: <implicit> compression: none
debug1: Server host key: ssh-ed25519 SHA256:06UlInlLVwvyzOjnTWS+SwKSgkhX33gSUOf8Ki1+HTw
debug1: SSH2_MSG_NEWKEYS received                                             # encryption is on from here
debug1: Offering public key: /home/laila/.ssh/id_ed25519 ED25519 SHA256:bCz9...
debug1: Server accepts key: /home/laila/.ssh/id_ed25519 ED25519 SHA256:bCz9...
Authenticated to 127.0.0.1 ([127.0.0.1]:2222) using "publickey".
```

The first line is the whole architecture in one sentence: `scp` **runs `ssh`** and hands it a command. Then the key exchange picks a hybrid post-quantum algorithm, the server signs with its Ed25519 host key, the session switches to ChaCha20-Poly1305, and only then does Laila's key prove who she is. The server's side of the same moment:

```text
Connection from 127.0.0.1 port 47108 on 127.0.0.1 port 2222 rdomain ""
debug1: kex: algorithm: mlkem768x25519-sha256 [preauth]
Accepted publickey for laila from 127.0.0.1 port 47108 ssh2: ED25519 SHA256:bCz9...
```

> [!NOTE]
> Earlier notes said the key exchange "uses RSA, ECDSA or Ed25519". Those are signature keys for authentication; the shared secret comes from the (EC)DH or hybrid key exchange.

### What runs on the other side: two protocols

Who opens the connection? **You do.** The machine where you type `scp` always initiates the SSH connection, whatever the direction of the copy. The remote side only accepts the session and runs what the session asks for. What it asks for depends on the protocol:

![scp, step by step. You always open the SSH connection. With the legacy protocol (scp -O), an upload asks the remote side to run scp -t, the target that receives, and a download asks it to run scp -f, the source that sends; control lines such as C0644 12345 filename travel before the file bytes. Since OpenSSH 9.0 the default is different: scp asks for the SFTP subsystem, served by sftp-server, and a server without SFTP refuses.](images/scp-two-protocols.svg)

*You always dial. What answers is `scp -t`, `scp -f`, or, by default since OpenSSH 9.0, the SFTP server.*

**The legacy SCP protocol** (`scp -O` today). After SSH connects, the local `scp` asks the remote SSH daemon to run `scp` in send or receive mode:

| | Upload: `scp local.txt user@remote:/tmp/` | Download: `scp user@remote:/tmp/file.txt .` |
|---|---|---|
| Connection opened by | local | local (still you) |
| Remote runs | `scp -t /tmp/` (`-t`: "I'm the target", receive) | `scp -f /tmp/file.txt` (`-f`: "I'm the source", send) |
| Local does | send | receive |

Then the actual transfer is a **simple, custom protocol** inside the SSH pipe:

1. The sender announces each file with a control line, like `C0644 12345 filename\n`: create a file with mode 0644 and size 12345 bytes.
2. The receiver replies with an acknowledgement (`\0`) or an error code.
3. The file data is streamed directly afterwards, byte for byte.
4. When complete, both sides send a final null byte (`\0`) to mark success.

So the SSH connection acts as a secure pipe for these structured commands and raw bytes.

Here it is happening. An upload with `-O`, client side, after the handshake above:

```text
Executing: program /usr/bin/ssh host 127.0.0.1, user laila, command scp -v -t /tmp/
debug1: Sending command: scp -v -t /tmp/          # "run scp in target mode over there"
Sending file modes: C0644 6 local.txt              # the control line: mode 0644, 6 bytes, the name
Sink: C0644 6 local.txt                            # the remote scp -t received it
debug1: Exit status 0
```

and the server, which simply runs the command it was asked to:

```text
debug1: server_input_channel_req: channel 0 request exec reply 1
Starting session: command for laila from 127.0.0.1 port 47118 id 0
```

A download with `-O` is the mirror image: `Sending command: scp -v -f /tmp/file.txt`, and the `C0644 7 file.txt` line now comes from the remote side.

> [!NOTE]
> Earlier notes wrote the control line with a lowercase `c0644`. The protocol's file line starts with a capital `C`.

**The SFTP protocol** (the default since OpenSSH 9.0). Instead of starting a remote `scp`, the client asks the server for its `sftp` **subsystem** (served by `sftp-server`) and speaks the SFTP protocol: open, read, write and close requests rather than a byte stream. The command line you type is the same ([scp(1)](https://man.openbsd.org/scp), HISTORY: "Since OpenSSH 9.0, scp has used the SFTP protocol for transfers by default").

The same upload without `-O`. The client asks for a subsystem, not a command:

```text
Executing: program /usr/bin/ssh host 127.0.0.1, user laila, command sftp
debug1: Sending subsystem: sftp
Transferred: sent 3932, received 4624 bytes, in 0.1 seconds
debug1: Exit status 0
```

and the server starts its SFTP server for it:

```text
debug1: server_input_channel_req: channel 0 request subsystem reply 1
debug1: subsystem: exec() /usr/lib/openssh/sftp-server
Starting session: subsystem 'sftp' for laila from 127.0.0.1 port 47108 id 0
```

`request exec` versus `request subsystem`: that one line in the server log tells you which protocol a copy used.

### Back to the gap in the archive

The appliance's SSH server had no SFTP subsystem, so the new default had nothing to talk to. The man page names the escape hatch: `-O` uses the legacy SCP protocol, which "may be necessary for servers that do not implement SFTP", and for some filename wildcard patterns and `~` paths on older SFTP servers.

Reproduced in the VM with a second `sshd` whose configuration had no `Subsystem sftp` line. The client:

```text
debug1: Sending subsystem: sftp
subsystem request failed on channel 0
scp: Connection closed                 # exit status 255: all the nightly job ever logged
```

The server says exactly why:

```text
subsystem request for sftp by user laila failed, subsystem not found
```

The same copy with `-O` went through (`Sending command: scp -v -t /tmp/`, `Exit status 0`).

```bash
scp -O results.tar backup01:/archive/      # the one-line fix
```

The better fix is on the server: enable its SFTP subsystem (`Subsystem sftp /usr/lib/openssh/sftp-server` in `sshd_config` on Ubuntu), then drop the `-O`. And the habit worth keeping: when a copy fails, read **both** logs, `scp -v` on your side and the server's `sshd` log on the other.

---

## Question 2: a directory is a logical container

What a catch phrase! It is from Chapter 3 of the [HPC](/references/glossary?id=hpc "High-Performance Computing: Using many machines together, usually through a scheduler such as Slurm, to solve problems one computer cannot.") book *High Performance Computing: Modern Systems and Practices*.

### What the phrase says

1. A directory isn't a physical box; it does not "contain" files on disk the way a folder contains papers.
2. It's **logical**: a data structure that organises references, essentially **metadata** pointing to where files are actually stored.
3. It's independent of the physical layout. The same directory tree can map to files spread across many disks or nodes, as in Lustre, BeeGFS or GPFS.

![A directory is a table of names. Each name points to an inode number, the inode holds the file's metadata and points to its data blocks, and those blocks can live anywhere: on one disk, or, on a parallel filesystem like Lustre, the names sit on a metadata server while the data is striped across many object storage targets.](images/directory-logical-container.svg)

*The directory holds names and inode numbers. The bytes live wherever the filesystem put them.*

### What's true, and what's easy to misread

The definition is accurate in that a directory holds references to file **inodes** (or equivalent structures), not the file data itself. It's incomplete if "logical" is read too loosely:

- Directories are implemented physically on disk, usually as tables or trees of entries mapping file names to inode numbers.
- So they're not purely abstract: a logical abstraction backed by a physical data structure.

You could reframe it as:

```text
A directory is a logical mapping from human-readable names to file metadata (inodes), physically implemented through data structures managed by the filesystem's metadata service.
```

On a cluster this is not trivia. On Lustre the names live on the **metadata server** (MDS) and the bytes on the object storage servers, so listing the names in a huge directory is work for the [MDS](/references/glossary?id=mds "Metadata Server: In Lustre, the server you ask 'where is this file, and may I read it?'. It answers, and never carries the file's bytes itself.") even when no file data is read ([Parallel filesystems for AI](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md)).

---

## Question 3: what is a Unix-like system?

A Unix-like system is any operating system that behaves like the original UNIX, follows its design philosophy and often implements its standards, without necessarily being derived from the original UNIX source code.

### Where it comes from

- UNIX was developed in the late 1960s at Bell Labs by Ken Thompson, Dennis Ritchie and others.
- Over time it became both a **technical model** (its architecture, tools and philosophy) and a **cultural one** (simplicity, modularity, text-based tools).

> When newer systems adopted its design ideas, but not its code, they became known as "Unix-like."

Linux is the example you are using right now: written from scratch, Unix-like by design.

### The traits they share

- **Everything is a file**: devices, sockets and text all reached through file-like interfaces, in one directory hierarchy.
- **Multiuser, multitasking**: designed from the start for many users and concurrent processes.
- **A command-line shell**: interaction through text commands (bash, zsh, tcsh).
- **Small, composable utilities**: tools that "do one thing well", combined with pipes (`|`) and redirection.
- **POSIX**: the Portable Operating System Interface standard, which defines Unix-like APIs and behaviour.

That last one is why the `scp`, `cp` and pipes in this page behave the same on Linux, the BSDs and macOS.

---

**Takeaway:** `scp` is SSH plus a copy protocol, and since OpenSSH 9.0 that protocol is SFTP (`-O` brings back the old one); a directory is a table of names pointing at inodes, wherever the bytes live; and Unix-like means the design and the standards, not the code.

## 📜 The Scroll (keep this)

```text
scp = cp + SSH. You always open the connection, whatever the direction.
Key exchange: (EC)DH / hybrid (ssh -Q kex). RSA/ECDSA/Ed25519 = signatures for authentication.
Legacy (scp -O): remote runs scp -t (receive) or scp -f (send); lines like C0644 SIZE NAME, \0 acks.
Default since OpenSSH 9.0: SFTP subsystem. Server without SFTP -> use scp -O, or enable sftp on it.
Debug both ends: scp -v here; sshd log there. "request exec" = legacy, "request subsystem" = SFTP.
"subsystem request failed on channel 0" + "scp: Connection closed" = no SFTP on the server.
Directory = names -> inode numbers. Inode -> data blocks. On Lustre: names on the MDS, data on OSTs.
Unix-like = UNIX's design and POSIX, not its code.
```

## References

- [scp(1): `-O` and HISTORY (SFTP by default since OpenSSH 9.0)](https://man.openbsd.org/scp)
- [OpenSSH 9.0 release notes](https://www.openssh.com/txt/release-9.0)
- [ssh(1)](https://man.openbsd.org/ssh) and [sshd_config(5): `Subsystem sftp`](https://man.openbsd.org/sshd_config)
- [inode(7)](https://man7.org/linux/man-pages/man7/inode.7.html) and [path_resolution(7)](https://man7.org/linux/man-pages/man7/path_resolution.7.html)
- *High Performance Computing: Modern Systems and Practices*, Chapter 3

<!-- related-block -->
<div class="see-also">

**See also**

- [Chapter 12: Archiving and Copying Files Between Systems](/fields/system-administration/linux-basics/linux-administration/archives-and-file-transfer.md) — Bundle files with tar, copy them once with scp, keep two places in step with rsync, and how to choose between them.
- [Chapter 14: Accessing Linux File Systems](/fields/system-administration/linux-basics/linux-administration/file-systems.md) — See disks with df and lsblk, mount and unmount them, make hard and symbolic links with ln, and search with find and locate.
- [Parallel Filesystems: Why 10,000 GPUs Can Starve on a Full Disk](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md) — How Lustre-style parallel filesystems split metadata from data, why millions of small files starve GPUs, how striping works, and why checkpoints - not datasets - set your storage peak.
- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
