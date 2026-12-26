<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/permissions/">Linux Permissions</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/permissions/file-permissions">📍 Find in the palace</a></nav>

# The Checkpoint Nobody Else Could Overwrite: Linux File Permissions

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 10 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [A Folder That Remembers the Team: SUID, SGID, Sticky Bits and ACLs](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md)

</div>


> Friday 23:40, Lena's training job writes its checkpoint into the team's shared project folder. Saturday 08:05, her teammate's resume job dies on its first write. Monday 09:00, two days of [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") time are gone, and nobody touched a single setting.
>
> Lena, Sami, the cluster and the paths are invented: a composite of a mistake every shared cluster sees. Every command, mode and message below is real; the outputs were run on Ubuntu 26.04 (Linux 7.0) as an ordinary user, and anything not run is marked.

---

## A file the owner can write and the team cannot

The team shares one folder, `/proj/vision/ckpt`, on the cluster's shared filesystem. Lena's job saved `epoch-41.pt` there and finished. Sami's job was meant to load it, train one more epoch and save over it.

It loaded fine. Then it tried to save:

```text
PermissionError: [Errno 13] Permission denied: '/proj/vision/ckpt/epoch-41.pt'
```

```text
# ls -l = long listing: type and permissions, links, owner, group, size, date,
# name
$ ls -l /proj/vision/ckpt/epoch-41.pt
-rw-r--r-- 1 lena lena 1.9G Nov 13 23:40 epoch-41.pt
```

The job had requeued itself four times before anyone looked. Each retry waited in the queue for its GPUs, read 1.9 GB, and died on the same line.

---

## The obvious fix that wasn't allowed

Sami did what most of us have done at least once in a panic:

```text
# chmod 777 would give read, write and execute to everybody (octal digits:
# owner, group, others)
$ chmod 777 /proj/vision/ckpt/epoch-41.pt
chmod: changing permissions of '/proj/vision/ckpt/epoch-41.pt': Operation not permitted
```

Two lessons in one refusal. `777` is the wrong instinct (it hands the file to every account on the cluster). And Sami couldn't even do the wrong thing, because only a file's **owner** (or root) may change its permissions.

So who decides, and what exactly did that `ls -l` line say? Everything follows from ten characters.

---

## Ten characters on the door

Think of every file as a room with a sign on its door. The sign says who may do what, for three kinds of visitor.

![The permission string -rw-r--r-- decoded: the first character is the file type, then three triplets of read, write and execute for the owner, the group and others; each triplet also reads as a number from the bits 4, 2 and 1, so rw- r-- r-- is 644.](images/permission-door-sign.svg)

*Type, then owner, group, others. Each triplet is three bits: read 4, write 2, execute 1.*

### Who: owner, group, others

Permissions are assigned to three categories:

| Assigned to | Details |
|---|---|
| Owner (`u`) | These permissions apply to the user who owns the file or directory. It starts as the user who created it, and root can change it. |
| Group (`g`) | These permissions apply to the group associated with the file or directory. Files and directories can belong to a specific group, and all members of that group have these permissions. |
| Others (`o`) | These permissions apply to all users who are not the owner or in the group. |

The kernel checks them in that order and stops at the first match. If you are the owner, only the owner triplet counts, even when the group triplet would give you more.

### What: read, write, execute

| Permission | On a file | On a directory |
|---|---|---|
| Read (`r`) | View the contents of the file | List the names of the files and subdirectories inside |
| Write (`w`) | Modify the contents of the file | Create, delete and rename entries inside |
| Execute (`x`) | Run the file as a program or script | Enter the directory and access its contents. Without it, you can't reach files or subdirectories inside |

> [!NOTE]
> Earlier notes said write on a **file** lets you delete it. It doesn't: deleting a file changes the directory, so it needs write (and execute) on the **directory**. Tested: a `444` file in a writable folder deleted fine, and a `777` file in a `555` folder gave `rm: cannot remove 'box/ro2': Permission denied`.

### Directories are hallways

This is the part that surprises people, so here it is on its own. A directory is a hallway full of doors, and its three bits mean different things than a file's.

![A directory as a hallway. With r but no x you can read the list of names on the doors but cannot open any of them. With x but no r you cannot list the names, but you can open a door whose name you already know. With w and x you can add and remove doors, which is how a file is deleted, whatever the file's own permissions say.](images/directory-hallway.svg)

*`r` reads the list of names, `x` lets you walk in, `w` adds and removes doors. Deleting a file is a hallway job.*

Tested on a folder I owned, changing only my own bits:

| Folder mode | `ls folder` | `cat folder/room/a` |
|---|---|---|
| `r--` (400) | Lists `room` | `Permission denied` |
| `--x` (100) | `ls: cannot open directory 'hall': Permission denied` | Works, because I knew the name |

---

## Two ways to write the sign

### Symbolic notation

Symbolic notation is the human-readable form: who (`u`, `g`, `o`, or `a` for all), an operator (`+` add, `-` remove, `=` set exactly), and which bits (`r`, `w`, `x`).

| Notation | Description |
|---|---|
| `u` | stands for the user/owner |
| `g` | stands for the group |
| `o` | stands for others |

`rw-r--r--` means the owner can read and write, the group can only read, and others can only read:

```bash
# Create a sample file
# touch creates an empty file if it does not exist
touch sample_file

# Set permissions using symbolic notation
# u=owner, g=group, o=others; "=" sets exactly these bits: r read, w write, -
# none
chmod u=rw-,g=r--,o=r-- sample_file

# Check the permissions
# -l shows the permission string in the first column
ls -l sample_file
```

![Terminal session creating a directory and file, with ls -l before and after chmod changes permissions](images/linux-administration-i-27.webp ':size=920x268')

`ls -l` shows the symbolic form, `-rw-r--r--`. The same notation adjusts one bit at a time:

- `chmod u+w sample_file` adds write permission for the owner.
- `chmod g-x sample_file` removes execute permission for the group.
- `chmod o+rwx sample_file` grants read, write and execute to others (rarely a good idea).

![Terminal output of chmod o+w on a file, with ls -l showing rw-rw-rw- permissions](images/linux-administration-i-28.webp ':size=757x109')

### Numeric notation

Each bit has a value: read (4), write (2), execute (1). Add them per triplet. `rw-` is 4 + 2 = 6 and `r--` is 4, so `rw-r--r--` is `644`:

```bash
# Create a sample file
# touch creates an empty file if it does not exist
touch sample_file

# Set permissions using numeric notation
# numeric form: 6 = rw-, 4 = r--, so 644 = owner rw-, group r--, others r--
chmod 644 sample_file

# Check the permissions
# -l shows the permission string in the first column
ls -l sample_file
```

![Terminal output of chmod 700 on a file, with ls -l showing rwx------ permissions](images/linux-administration-i-29.webp ':size=757x109')

Why 4, 2 and 1? They are the three bits of one octal digit, each a power of two: 2^0 = 1, 2^1 = 2, 2^2 = 4 (and 2^3 = 8 is already the next digit). Execute is the least significant bit (1), write the next (2, binary `10`), read the highest (4, binary `100`). So `111` is read, write and execute (4 + 2 + 1 = 7), and `101` is read and execute (4 + 1 = 5) without write. That is why every permission digit is 0 to 7.

My rule of thumb: symbolic when you change one thing (`g+w`), numeric when you set the whole sign (`640`).

---

## Who may change the sign

| Command | Description | Who may run it |
|---|---|---|
| `chmod` | Change file permissions | The file's owner, or root |
| `chown` | Change file ownership | Root only ([chown(2)](https://man7.org/linux/man-pages/man2/chown.2.html): it needs `CAP_CHOWN`) |
| `chgrp` | Change group ownership | The owner, to a group they belong to; root to any group |

For example, to give read and write to the owner: `chmod u+rw filename`. That is why Sami's `chmod` failed and Lena's would have worked: she owns the file, and she is in the `vision` group.

Checked with three users in a throwaway Ubuntu 26.04 [VM](/references/glossary?id=vm "Virtual Machine: A computer emulated in software, running its own operating system on top of a host.") (details in [part 2](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md)): another user's `chmod` gave `Operation not permitted`; the owner's `chown` to someone else was refused; the owner's `chgrp` to a group she was in worked, and to one she wasn't was refused. On that release `chown` and `chgrp` end the message with `(os error 1)`.

Two habits: use whichever notation fits the change, and think twice before changing ownership. A `chown` to the wrong user, or a `chgrp` to a group with hundreds of members, is a permission change too.

---

## The stencil every new file goes through

So why was `epoch-41.pt` born `rw-r--r--`? Nobody chose that. The **umask** did.

When a program creates a file it asks for a starting mode, usually `0666` for files and `0777` for directories (files don't ask for execute). The kernel then turns off every bit that is set in the umask. It is a mask, not a subtraction: the result is `mode & ~umask` ([umask(2)](https://man7.org/linux/man-pages/man2/umask.2.html)).

![The umask as a stencil. A new file asks for 666 and a new directory for 777; the umask 022 turns off write for group and others, giving 644 and 755. The four digits of a umask such as 0002 are the special bits, owner, group and others, and the kernel ignores the special-bits digit.](images/umask-stencil.svg)

*The program asks, the umask removes. `0666` with umask `022` becomes `644`.*

```bash
# umask prints the mask: permission bits that new files and directories do NOT
# get
umask
```

![Terminal output of umask printing the value 0002](images/linux-administration-i-30.webp ':size=547x72')

The four digits of `0002`, left to right:

| Digit | Meaning in `0002` |
|---|---|
| First (`0`) | The special bits (setuid, setgid, sticky). The kernel uses only `mask & 0777`, so this digit never removes anything |
| Second (`0`) | Owner: nothing removed |
| Third (`0`) | Group: nothing removed |
| Fourth (`2`) | Others: write removed |

Each permission digit names the bits to remove:

| Value | Removed |
|---|---|
| 0 | Nothing |
| 1 | Execute |
| 2 | Write |
| 3 | Write and execute (2 + 1) |
| 4 | Read |
| 5 | Read and execute (4 + 1) |
| 6 | Read and write (4 + 2) |
| 7 | Everything |

Tested on Ubuntu 26.04 with `touch` and `mkdir`:

| umask | New file | New directory |
|---|---|---|
| `0002` | `664 -rw-rw-r--` | `775 drwxrwxr-x` |
| `0022` | `644 -rw-r--r--` | `755 drwxr-xr-x` |
| `0077` | `600 -rw-------` | `700 drwx------` |

> [!NOTE]
> Earlier notes read the umask digits in the opposite order and said the value is "subtracted" from 7. Both are corrected above: the first digit is the special bits, and the bits are masked off, so `0002` removes write from **others only**.

Use the umask to restrict defaults, and set it for what the folder is for: `077` for private work, `002` for a team folder where everyone shares a group.

---

## Back to the checkpoint

Now read Lena's line again: `-rw-r--r-- 1 lena lena`.

- **Owner `lena`, `rw-`.** Only Lena could write it.
- **Group `lena`, `r--`.** Not `vision`. On most distributions every user has a private group of the same name, and a new file takes its creator's primary group. Sami isn't in group `lena` (`id -Gn` lists the groups you are in).
- **`rw-r--r--` itself.** That is `0666` through Lena's umask `022`.

Two independent reasons, and either one alone would have stopped Sami. The fix Lena ran on Monday, as the owner:

```bash
# chgrp changes the group of the file to "vision"
chgrp vision /proj/vision/ckpt/epoch-41.pt
# g+w adds write permission for the group (g = group, + = add, w = write)
chmod g+w    /proj/vision/ckpt/epoch-41.pt
# ls -l shows the result: owner, group and permission string
ls -l        /proj/vision/ckpt/epoch-41.pt
```

```text
-rw-rw-r-- 1 lena vision 1.9G Nov 13 23:40 epoch-41.pt
```

That repairs one file. Next Friday's checkpoint would be born exactly the same way. The real fix belongs to the folder, not the file, and that is part 2.

---

## Never again...

- **Read the group, not just the bits.** `rw-rw-r--` is useless to a team if the group is the creator's private one.
- **Never reach for `777`.** If you think you need it, the group or the folder is wrong.
- **Owner-only commands are a clue.** `Operation not permitted` on `chmod` means you aren't the owner; ask the owner, don't escalate.
- **Set the umask on purpose.** `002` for shared group work, `077` for private data, and know which one your batch jobs inherit.
- **Test a shared folder with a second account** before a real job depends on it.
- **Least privilege, reviewed.** Grant only the access a user or group needs, and review permissions on shared data regularly: access that was right for last year's team is often wrong for this year's.

**Next:** how do you make every new file in a folder land in the team's group, writable by the team, without asking anyone to remember? [Part 2: special bits and shared folders](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md).

**Just the steps:** [quick guide](/fields/system-administration/linux-basics/permissions/quick-guide.md).

---

## Check yourself

1. What are the three basic permissions on files and directories? **Read (r), write (w) and execute (x).**
2. How do owner, group and others differ? **The owner is one user (the creator, unless root changed it), the group is a set of users who share the group's permissions, and others is everyone else.**
3. What is the umask? **A mask of bits the kernel turns off from the mode a program asks for when it creates a file or directory. It is masked, not subtracted.**
4. How do you change permissions with `chmod`? **Symbolically (`chmod u+r file`) or numerically (`chmod 644 file`).**
5. The owner should read, write and execute; group and others only read. Which command? **`chmod 744 filename`: owner 4 + 2 + 1 = 7, group and others 4.**

---

## 📜 The Scroll (keep this)

```text
ls -l: type | owner rwx | group rwx | others rwx      first match wins: owner, then group, then others
r 4  w 2  x 1        rw- = 6   r-x = 5   rwx = 7       644 = rw-r--r--   755 = rwxr-xr-x
dir r = list names   dir x = enter/open by name   dir w (+x) = create, delete, rename entries
delete a file = write on the DIRECTORY, not the file
chmod: owner or root   chown: root only   chgrp: owner, to a group they are in
new file = 0666 & ~umask   new dir = 0777 & ~umask   (umask digits: special, owner, group, others)
umask 002 team, 022 default, 077 private
```

## References

- [chmod(1)](https://man7.org/linux/man-pages/man1/chmod.1.html), [chown(1)](https://man7.org/linux/man-pages/man1/chown.1.html), [chgrp(1)](https://man7.org/linux/man-pages/man1/chgrp.1.html), [ls(1)](https://man7.org/linux/man-pages/man1/ls.1.html)
- [chown(2): who may change owner and group](https://man7.org/linux/man-pages/man2/chown.2.html)
- [umask(2): `mask & 0777` and the `0666 & ~022 = 0644` example](https://man7.org/linux/man-pages/man2/umask.2.html)
- [path_resolution(7): search (execute) permission on directories](https://man7.org/linux/man-pages/man7/path_resolution.7.html)
- [inode(7): file type and mode bits](https://man7.org/linux/man-pages/man7/inode.7.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [Chapter 5: Managing Local Linux Users and Groups](/fields/system-administration/linux-basics/linux-administration/users-and-groups.md) — Become root with su, create an account with useradd and passwd, add it to a group with usermod -aG, and where file permissions continue.
- [Fix a File's Permissions and Set Up a Shared Team Folder](/fields/system-administration/linux-basics/permissions/quick-guide.md) — Quick guide: read a permission string, fix one file as its owner, then make a shared folder where every new file lands in the team group and stays group-writable.
- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.
- [System Administration - Questions & Answers](/fields/system-administration/linux-basics/q-and-a.md) — Linux admin practice questions, each answered with an explanation, covering paths, permissions, IPv4, signals, logging, user accounts and rpm switches.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [A Folder That Remembers the Team: SUID, SGID, Sticky Bits and ACLs](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md) — SUID, SGID and the sticky bit, a shared project folder that keeps every new file writable by the team with SGID and a default ACL, and why root on an NFS client may be nobody on the server.
- [Chapter 5: Managing Local Linux Users and Groups](/fields/system-administration/linux-basics/linux-administration/users-and-groups.md) — Become root with su, create an account with useradd and passwd, add it to a group with usermod -aG, and where file permissions continue.
- [Fix a File's Permissions and Set Up a Shared Team Folder](/fields/system-administration/linux-basics/permissions/quick-guide.md) — Quick guide: read a permission string, fix one file as its owner, then make a shared folder where every new file lands in the team group and stays group-writable.
- [It Worked Every Time I Ran It: Bash Scripts, and What Changes Under cron](/fields/system-administration/linux-basics/bash-scripting.md) — Bash scripting from the first script to cron, covering the shebang, running a script, variables, input and output, conditions, loops and functions, with every example run and every trap shown.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
