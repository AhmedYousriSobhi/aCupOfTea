<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/permissions/">Linux Permissions</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/permissions/special-permissions-and-acls">📍 Find in the palace</a></nav>

# A Folder That Remembers the Team: SUID, SGID, Sticky Bits and ACLs

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 10 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [The Checkpoint Nobody Else Could Overwrite: Linux File Permissions](/fields/system-administration/linux-basics/permissions/file-permissions.md)

</div>


> **Part 2 of the permissions series.** [Part 1](/fields/system-administration/linux-basics/permissions/file-permissions.md) fixed one checkpoint by hand. This page fixes the folder, so the next thousand files are born right, and covers the three special bits every admin meets: SUID, SGID and the sticky bit.
>
> Rafael and the cluster are invented, a composite of a common request. Commands and outputs were run on Ubuntu 26.04 (Linux 7.0), first as an ordinary user and then, for everything that needs root or a second account, in a throwaway [VM](/references/glossary?id=vm "Virtual Machine: A computer emulated in software, running its own operating system on top of a host.") with three users (results at the end). The PwnKit story is public and cited.

---

## "Just make the folder work"

The ticket after part 1's lost weekend was short: *make /proj/vision work for the whole team, permanently.* Rafael, the cluster admin, had three requirements on a sticky note:

1. Every new file in the folder belongs to group `vision`.
2. Every new file is writable by the group, whatever umask its creator has.
3. Nobody outside `vision` can read anything.

He knew one special bit that does the first, set it, and tested with a scratch file. Here is what he got, with a team group and the common umask `022`:

```text
# ls -ld: -d lists the directory itself instead of its content
$ ls -ld /proj/vision
drwxrwsr-x  root vision  /proj/vision
# touch creates an empty file; && runs ls only if touch worked
$ touch /proj/vision/a.pt && ls -l /proj/vision/a.pt
-rw-r--r--  rafael vision  a.pt
```

Group: right. Mode: still `rw-r--r--`. Requirement one met, requirement two not at all. The `s` in that folder's mode is half the answer; the other half isn't a mode bit at all.

---

## The three special bits

Besides read, write and execute, every file has three more bits. They live in the fourth (leftmost) octal digit: SUID 4, SGID 2, sticky 1. `ls -l` shows them by replacing an `x`.

![The three special bits. SUID on a program shows as s in the owner's execute place, as on /usr/bin/passwd, mode 4755: whoever runs it runs with the owner's identity. SGID on a directory shows as s in the group's execute place: new files inherit the directory's group. The sticky bit shows as t in the others' execute place, as on /tmp, mode 1777: anyone may create files, but only the file's owner may delete them.](images/special-bits.svg)

*SUID: run as the program's owner. SGID: run as its group, or, on a folder, inherit its group. Sticky: only the owner may delete in a shared folder.*

### SUID: run as the program's owner

The set-user-ID bit lets a user who runs the file temporarily gain the privileges of its owner for the duration of the program. The classic case is `passwd`, which lets users change their own password in files only root may write:

```text
# shows the permission string of the passwd program (look at the owner x slot)
$ ls -l /usr/bin/passwd
-rwsr-xr-x 1 root root 93640 Feb  2  2026 /usr/bin/passwd
```

The `s` where the owner's `x` would be is SUID; the mode is `4755`. To see it on your own program:

```c
/* myprogram.c: print the effective user ID */
#include <stdio.h>
#include <unistd.h>

int main() {
    uid_t uid = geteuid();
    printf("Effective User ID: %d\n", uid);
    return 0;
}
```

```bash
# Compile the program
# gcc compiles myprogram.c into the program myprogram (-o names the output
# file)
gcc myprogram.c -o myprogram

# Set the SUID bit on the executable
# + sign indicates that you are adding a permission.
chmod +s myprogram

# Check the permissions
ls -l myprogram
```

When any other user runs `myprogram`, it runs with the effective user ID of the program's owner, not of the user who runs it. Two things the bare `chmod +s` hides:

- **With no `u`, `g` or `o`, `+s` sets both SUID and SGID.** Tested: a `755` file became `6755 -rwsr-sr-x`. Use `u+s` when you mean SUID only.
- **Linux ignores SUID on scripts** ([execve(2)](https://man7.org/linux/man-pages/man2/execve.2.html)), and on any filesystem mounted `nosuid` ([mount(8)](https://man7.org/linux/man-pages/man8/mount.8.html)). Many clusters mount home and project filesystems `nosuid` on purpose.

In the test VM, with the program owned by root and run by `bob` (UID 1003), it printed `Effective User ID: 1003` without the bit and `Effective User ID: 0` with it. The same file copied to a `nosuid` mount printed `1003` again, and a SUID shell script printed `1003`: both ignored, as documented.

### Why every SUID-root file is a liability

A SUID-root program is root code that any user can start with any input. One bug in it is a root exploit for everyone. That is not hypothetical: in January 2022 Qualys published **PwnKit** (CVE-2021-4034), a memory-corruption bug in polkit's `pkexec`, a SUID-root program installed by default on every major Linux distribution, present in every version since May 2009. Their stopgap until patches landed was to remove the bit: `chmod 0755 /usr/bin/pkexec` ([Qualys](https://blog.qualys.com/vulnerabilities-threat-research/2022/01/25/pwnkit-local-privilege-escalation-vulnerability-discovered-in-polkits-pkexec-cve-2021-4034)). On this Ubuntu 26.04 machine `pkexec` is still `4755 root`: the fix was a patch, and the bit stayed.

Know your list, so a new entry stands out:

```bash
# find: look under /usr/bin, -xdev stay on this filesystem, -perm -4000 has
# the SUID bit set, -type f only files
find /usr/bin -xdev -perm -4000 -type f      # 13 SUID files on this machine
```

### SGID: the group's version

On a **file**, set-group-ID does for the group what SUID does for the owner: the program runs with the file's group. On a **directory** it does something more useful: files created inside inherit the directory's group instead of the creator's primary group, and new subdirectories inherit the SGID bit too, so the rule follows the tree.

```bash
# Create a directory
mkdir sgid_example

# Set the SGID bit on the directory
# g+s adds the SGID bit for the group (s sits in the group x slot)
chmod g+s sgid_example

# Check the permissions of the directory
# ls -ld lists the directory itself; look for s in the group x slot
ls -ld sgid_example

# Create a file within the directory
touch sgid_example/myfile

# Check the group ownership of the created file
# the group column shows which group owns the new file
ls -l sgid_example/myfile
```

Tested with a team group: the folder showed `drwxrwsr-x`, a new subfolder `drwxr-sr-x` with the `s` inherited, and a new file took the folder's group. This is how collaborative project folders keep shared files in one group.

### Sticky: the shared hallway rule

On a directory, the sticky bit (the **restricted deletion flag** in [chmod(1)](https://man7.org/linux/man-pages/man1/chmod.1.html)) means: anyone with write on the folder may create files, but only a file's owner, the folder's owner or root may delete or rename it. Without it, write on a shared folder would let any user delete anyone's files (that is a hallway job, remember).

```text
# stat prints file details; -c picks the format: %a octal mode, %A mode as
# letters, %n name
$ stat -c '%a %A %n' /tmp
1777 drwxrwxrwt /tmp
```

The `t` in the last place is sticky; `1777` is "everyone may write, nobody may delete someone else's file". In the test VM, `bob` tried to delete `laila`'s file (mode `666`, so the file itself was wide open):

```text
rm: cannot remove '/tmp/laila.txt': Operation not permitted
```

The same `rm` in a `777` folder without the sticky bit deleted it.

Newer kernels harden these folders further. Since Linux 4.19, `fs.protected_regular` stops a program from opening (with `O_CREAT`) a file it doesn't own in a world-writable sticky folder, a classic `/tmp` attack; at `2` it also covers group-writable sticky folders ([kernel docs](https://docs.kernel.org/admin-guide/sysctl/fs.html)). On this machine: `protected_regular=2`, `protected_symlinks=1`, `protected_hardlinks=1`, `protected_fifos=1`. It stops root too: in the test VM, root's `echo root > /tmp/laila.txt` failed with `Permission denied`, and worked once `fs.protected_regular` was set to `0`.

---

## The other half: a default ACL

Back to Rafael's folder. SGID fixed the group. The mode came from each creator's umask, and you cannot make a whole team change their umask and keep it changed.

POSIX **ACLs** (access control lists) add entries beyond owner, group and others, and a directory can carry a **default ACL** that every new file and subfolder inherits. Here is the key fact ([acl(5)](https://man7.org/linux/man-pages/man5/acl.5.html)): when the parent folder has a default ACL, **the umask is not used** for the new file. The default ACL decides.

Tested, folder with SGID and a default ACL, creator's umask `022`:

```bash
# chgrp changes the directory group to "vision"
chgrp vision /proj/vision
# 2770: the 2 sets SGID (new files inherit the group); 770 = owner and group
# all, others nothing
chmod 2770   /proj/vision
# setfacl -m modifies the ACL; d: entries are defaults that new files get.
# u:: owner, g:: owning group, g:vision: the named group, m:: mask (cap), o::
# others
setfacl -m d:u::rwx,d:g::rwx,d:g:vision:rwx,d:m::rwx,d:o::--- /proj/vision
```

```text
drwxrws---+  vision  /proj/vision
drwxrws---+  vision  /proj/vision/sub
-rw-rw----+  vision  /proj/vision/b.pt
```

![Before and after for a shared project folder. With SGID only, a new file joins the team group but is born rw-r--r-- from its creator's umask, so teammates cannot write it. With SGID and a default ACL, the same file is born rw-rw---- in the team group, whatever the creator's umask, and new subfolders inherit both rules.](images/shared-folder-fix.svg)

*SGID decides the group. The default ACL decides the bits, and overrides the umask.*

The `+` at the end of the mode means "this has an ACL; `ls` can't show it all". Read it with `getfacl`:

```text
# getfacl -p prints the ACL; -p keeps the full path
$ getfacl -p /proj/vision/b.pt
group::rwx          #effective:rw-
group:vision:rwx    #effective:rw-
mask::rw-
other::---
```

Two things trip people here:

- **The mask caps the ACL.** The `mask::` entry is the most any group or named entry may effectively get; `#effective` shows the result. A file asks for `0666`, so the mask became `rw-` and nobody gets `x` on a data file. Good.
- **`chmod g-...` on a file with an ACL changes the mask, not the group entry.** Tested: after `chmod g-w`, `getfacl` showed `group:adm:rw-  #effective:r--` and `mask::r--`. The group line still says `rw-`; the mask quietly took it away.

With real teammates in the test VM (`laila` and `bob` in `vision`, `carol` outside), `laila` saved a checkpoint with umask `022` into two folders, then `bob` tried to overwrite it:

| Folder | New file | `bob` overwrites | `carol` reads |
|---|---|---|---|
| SGID only (`2770`) | `-rw-r--r-- laila vision` | `Permission denied` | `Permission denied` |
| SGID + default ACL | `-rw-rw----+ laila vision` | Works | `Permission denied` |

And the mask trap, live: after `laila` ran `chmod g-w` on the ACL file, `bob`'s next write was refused, though `getfacl` still listed `group:vision:rwx`.

Check the filesystem first. `setfacl` writes POSIX ACLs; an NFSv4 mount uses its own ACL model and tools (`nfs4_setfacl`), and some cluster filesystems need ACLs enabled at mount time. Test on the real mount, not your laptop.

---

## When root is nobody

One more surprise waits on clusters. Rafael tried to fix a user's file in their [NFS](/references/glossary?id=nfs "Network File System: One computer keeps the files, and many others use them over the network as if the folder were their own. If that one computer stops, everybody waits.") home, as root, from a login node:

```text
# chmod 640 /home/sami/notes.txt
chmod: changing permissions of '/home/sami/notes.txt': Operation not permitted
```

Root, refused. NFS servers **squash** root by default: requests from UID 0 on a client are mapped to the anonymous user (usually `nobody`) unless the export says `no_root_squash` ([exports(5)](https://man7.org/linux/man-pages/man5/exports.5.html), `root_squash` is the default).

![NFS root squash. On the client, root runs chmod on a file in an NFS-mounted home. The request travels to the NFS server, which maps user ID 0 to the anonymous user nobody, so the server treats the request as coming from nobody and refuses it. Ordinary users keep their own user IDs across the mount.](images/nfs-root-squash.svg)

*Root on the client is a stranger on the server. Fix ownership on the server itself, or as the owning user.*

It is a feature: a compromised client should not own every home directory on the cluster. Do ownership fixes on the server, or as the user.

Tested with a loopback NFSv4.2 export in the VM (`nfs-kernel-server` 2.8.5), a `600` file owned by `bob`:

- `exportfs -v` listed `root_squash` though the export line didn't ask for it.
- Root's `chmod 640` gave exactly the message above; root's `cat` gave `Permission denied`.
- `bob` did both through the same mount without trouble.
- A file root created in a `1777` folder of the export landed on the server owned by `65534:65534`, the anonymous user (`touch` still reported `Permission denied`).
- With `no_root_squash` on the export, root's `chmod` worked.

---

## The folder, finished

Rafael's three requirements, as the commands that met them:

```bash
chgrp vision /proj/vision                                       # 1. the team's group
chmod 2770   /proj/vision                                       # SGID: new files inherit it; no access for others
setfacl -m d:u::rwx,d:g::rwx,d:g:vision:rwx,d:m::rwx,d:o::--- /proj/vision   # 2. born group-writable
getfacl -p /proj/vision                                         # 3. check before anyone relies on it
```

For files that already exist, the default ACL changes nothing; fix them once (`chgrp -R vision`, `chmod -R g+rwX`, where `X` adds execute only to folders and to files that already have it), then let the folder do the work. To undo the setup, `setfacl -b /proj/vision` removes the ACL and `chmod g-s /proj/vision` removes SGID.

---

## What a throwaway VM showed

The cases above that need root or a second account were run in a throwaway VM, destroyed afterwards: Vagrant with libvirt, box `cloud-image/ubuntu-26.04`.

| | |
|---|---|
| System | Ubuntu 26.04.1 LTS, Linux 7.0.0-34 |
| Packages | `acl` 2.3.2, `nfs-kernel-server` 2.8.5 (NFSv4.2 over loopback) |
| Users | `laila` and `bob` in group `vision`, `carol` outside it |
| Checked | SUID (with and without the bit, `nosuid`, a script), sticky `/tmp` (with a control folder), `fs.protected_regular`, SGID versus SGID plus default ACL, the ACL mask, undoing with `setfacl -b` and `chmod g-s`, NFS `root_squash` and `no_root_squash` |

Every result matched the man pages. Two details they don't mention: on Ubuntu 26.04, `chown` and `chgrp` end their refusal with `(os error 1)` while `chmod` doesn't, and on the squashed export `touch` reported `Permission denied` for a file it had in fact created (owned by `65534`). Not tested: other distributions, NFSv4 ACLs, and ACLs on cluster filesystems such as Lustre.

---

## Never again...

- **A shared folder is SGID plus a default ACL.** SGID alone gets the group right and the bits wrong.
- **Read `+` as "run getfacl".** The visible mode is not the whole story when an ACL exists.
- **Audit SUID-root files.** Keep the `find -perm -4000` list, and mount user-writable filesystems `nosuid`.
- **Leave `/tmp` at `1777`** and the `fs.protected_*` sysctls on.
- **Expect root squash on NFS.** Fix ownership on the server.

**Next:** the steps, without the story: [the quick guide](/fields/system-administration/linux-basics/permissions/quick-guide.md).

---

## Check yourself

What are SUID, SGID and the sticky bit for? **SUID runs a program with its owner's identity; SGID runs a program with its group's identity, and on a directory makes new files inherit the directory's group; the sticky bit on a directory lets only a file's owner (or the directory's owner, or root) delete or rename it.**

---

## 📜 The Scroll (keep this)

```text
special digit: SUID 4  SGID 2  sticky 1      chmod 4755 / 2775 / 1777
ls -l: s in owner x = SUID, s in group x = SGID, t in others x = sticky
chmod +s = SUID and SGID; use u+s for SUID only. Scripts and nosuid mounts ignore SUID
find / -xdev -perm -4000 -type f   -> know your SUID list (PwnKit: CVE-2021-4034)
shared folder: chgrp team; chmod 2770; setfacl -m d:g:team:rwx,d:m::rwx,d:o::--- DIR
default ACL replaces the umask for new files; mask caps every ACL entry
chmod g-x on an ACL file changes the MASK       + after the mode = getfacl it
NFS: root on a client is nobody on the server (root_squash, the default)
```

## References

- [chmod(1): special mode bits and the restricted deletion flag](https://man7.org/linux/man-pages/man1/chmod.1.html)
- [execve(2): set-user-ID and set-group-ID programs, ignored on scripts](https://man7.org/linux/man-pages/man2/execve.2.html)
- [mount(8): `nosuid`](https://man7.org/linux/man-pages/man8/mount.8.html)
- [acl(5): default ACLs, the mask entry and the umask](https://man7.org/linux/man-pages/man5/acl.5.html), [setfacl(1)](https://man7.org/linux/man-pages/man1/setfacl.1.html), [getfacl(1)](https://man7.org/linux/man-pages/man1/getfacl.1.html)
- [exports(5): `root_squash` and `no_root_squash`](https://man7.org/linux/man-pages/man5/exports.5.html)
- [Linux kernel docs: /proc/sys/fs, `protected_regular` and friends](https://docs.kernel.org/admin-guide/sysctl/fs.html)
- [Qualys: PwnKit, CVE-2021-4034 in polkit's pkexec (25 Jan 2022)](https://blog.qualys.com/vulnerabilities-threat-research/2022/01/25/pwnkit-local-privilege-escalation-vulnerability-discovered-in-polkits-pkexec-cve-2021-4034)

<!-- related-block -->
<div class="see-also">

**See also**

- [Fix a File's Permissions and Set Up a Shared Team Folder](/fields/system-administration/linux-basics/permissions/quick-guide.md) — Quick guide: read a permission string, fix one file as its owner, then make a shared folder where every new file lands in the team group and stays group-writable.
- [The Network That Left With the Test VM: Vagrant and libvirt for Throwaway Tests](/fields/system-administration/virtualization/virtual-machines.md) — Set up Vagrant with the libvirt provider, sync a folder into a VM, and run checks in a throwaway VM that is destroyed afterwards, without losing a libvirt network on the way.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Bash Reference: Why Bash, Naming, Test Operators and cron Syntax](/fields/system-administration/linux-basics/bash-reference.md) — Bash at a glance: what it is good and bad at, variable naming rules, every file test operator, combining conditions, and cron's five time fields.
- [Chapter 5: Managing Local Linux Users and Groups](/fields/system-administration/linux-basics/linux-administration/users-and-groups.md) — Become root with su, create an account with useradd and passwd, add it to a group with usermod -aG, and where file permissions continue.
- [Fix a File's Permissions and Set Up a Shared Team Folder](/fields/system-administration/linux-basics/permissions/quick-guide.md) — Quick guide: read a permission string, fix one file as its owner, then make a shared folder where every new file lands in the team group and stays group-writable.
- [The Checkpoint Nobody Else Could Overwrite: Linux File Permissions](/fields/system-administration/linux-basics/permissions/file-permissions.md) — Read, write and execute for owner, group and others, symbolic and numeric chmod, chown and chgrp, and what umask really does, told through a shared checkpoint a teammate could not overwrite.
- [The Network That Left With the Test VM: Vagrant and libvirt for Throwaway Tests](/fields/system-administration/virtualization/virtual-machines.md) — Set up Vagrant with the libvirt provider, sync a folder into a VM, and run checks in a throwaway VM that is destroyed afterwards, without losing a libvirt network on the way.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.

</div>
