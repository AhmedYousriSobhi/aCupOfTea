<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/permissions/">Linux Permissions</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/permissions/quick-guide">📍 Find in the palace</a></nav>

# Fix a File's Permissions and Set Up a Shared Team Folder

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 5 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/quick">quick</a></div>


> **Quick guide for** [Linux File Permissions](/fields/system-administration/linux-basics/permissions/file-permissions.md) and [SUID, SGID, Sticky Bits and ACLs](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md).
> Part 1 fixes one file a teammate cannot write. Part 2 makes a folder where every new file is born right.

## Before you start

- The team's group exists and everyone is in it: `id -Gn` lists it.
- For part 1 you must own the file. For part 2 you need to own the folder (or be root).
- `setfacl` and `getfacl` are installed, and the filesystem supports POSIX ACLs (not NFSv4 ACLs).

## Part 1: one file

1. Read the sign.

   ```bash
   # ls -l FILE: shows owner, group and the permission string (-rw-r--r-- ...)
   ls -l FILE
   ```

   **Expect:** the group is the team's, and the group triplet has `w`. **If not:** a private group (same name as the owner) or `r--` is the problem.

2. As the owner, give it to the team and let the team write.

   ```bash
   # give the file to the team's group
   chgrp TEAM FILE
   # and let that group write to it
   chmod g+w FILE
   ```

   **Expect:** `ls -l FILE` shows `-rw-rw-r--` and group `TEAM`. **If not:** `Operation not permitted` means you are not the owner.

3. Check your umask for next time.

   ```bash
   # umask prints the mask: the permission bits new files do NOT get
   umask
   ```

   **Expect:** `0002` for team work (new files `664`). `0022` gives `644`, `0077` gives `600`.

## Part 2: the folder

1. Give the folder the team's group, SGID, and no access for others.

   ```bash
   # give the directory to the team's group
   chgrp TEAM DIR
   # 2770: leading 2 = SGID (new files inherit the group), 770 = owner and
   # group full, others none
   chmod 2770 DIR
   ```

   **Expect:** `ls -ld DIR` shows `drwxrws---`. **If not:** no `s` means the SGID bit is missing.

2. Add the default ACL.

   ```bash
   # setfacl -m = modify the ACL. d: = default entry, inherited by new files
   # inside.
   # u:: owner, g:: owning group, g:TEAM: the named group, m:: mask (the cap),
   # o:: others
   setfacl -m d:u::rwx,d:g::rwx,d:g:TEAM:rwx,d:m::rwx,d:o::--- DIR
   # getfacl shows the ACL; -p keeps the full path in the output
   getfacl -p DIR
   ```

   **Expect:** `default:` lines for the owner, the group, `TEAM`, the mask and others.

3. Test with a strict umask.

   ```bash
   # in a subshell, set umask 022, then create a test file and a test
   # directory
   (umask 022; touch DIR/test; mkdir DIR/sub)
   # ls -ld lists the directory itself, not its content
   ls -l DIR/test; ls -ld DIR/sub
   ```

   **Expect:** `-rw-rw----+` and `drwxrws---+`, both in group `TEAM`. **If not:** the umask won, so the default ACL is missing or the filesystem ignores it.

4. Fix what was there before.

   ```bash
   # -R = recursive: change the group of everything inside DIR too
   chgrp -R TEAM DIR
   # g+rwX: group gets read and write; X = execute only on directories (and
   # files already executable)
   chmod -R g+rwX DIR
   ```

   **Expect:** existing files are group-writable; folders get `x`, data files do not.

## Tips and tricks

- Symbolic for one change (`g+w`), numeric for the whole sign (`640`).
- A `+` after the mode means there is an ACL: run `getfacl`.
- Delete permission is on the folder, not the file.
- Keep a list of SUID files: `find /usr/bin -xdev -perm -4000 -type f`.

## Warnings

> [!WARNING]
> Never `chmod -R 777` a shared folder. It hands every file to every account on the machine, and hides the real problem (the group or the folder rules).

- `chmod g-w` on a file with an ACL lowers the mask, not the group entry: check `#effective` in `getfacl`.
- `chmod +s` sets SUID **and** SGID; use `u+s` or `g+s`.
- On [NFS](/references/glossary?id=nfs "Network File System: One computer keeps the files, and many others use them over the network as if the folder were their own. If that one computer stops, everybody waits."), root is usually squashed to `nobody`: fix ownership on the server.
- On a sticky folder such as `/tmp`, even root cannot write into another user's file while `fs.protected_regular` is on.

## If it fails

| What you see | Likely cause | Fix |
|---|---|---|
| `Permission denied` writing a teammate's file | Group is the creator's private group, or no group `w` | Part 1, step 2 (as the owner) |
| `Operation not permitted` on `chmod` | You are not the owner | Ask the owner, or root |
| New files in the folder are `rw-r--r--` | SGID without a default ACL | Part 2, step 2 |
| New files in the wrong group | No SGID on the folder | Part 2, step 1 |
| Root gets `Operation not permitted` on NFS | `root_squash` | Fix on the server |

## Roll back

`setfacl -b DIR` removes the ACL; `chmod g-s DIR` removes SGID. **Don't:** fix a folder by widening "others".

**Why it works:** [part 1](/fields/system-administration/linux-basics/permissions/file-permissions.md) and [part 2](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md).

<!-- related-block -->
<div class="see-also">

**See also**

- [A Folder That Remembers the Team: SUID, SGID, Sticky Bits and ACLs](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md) — SUID, SGID and the sticky bit, a shared project folder that keeps every new file writable by the team with SGID and a default ACL, and why root on an NFS client may be nobody on the server.
- [The Checkpoint Nobody Else Could Overwrite: Linux File Permissions](/fields/system-administration/linux-basics/permissions/file-permissions.md) — Read, write and execute for owner, group and others, symbolic and numeric chmod, chown and chgrp, and what umask really does, told through a shared checkpoint a teammate could not overwrite.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [A Folder That Remembers the Team: SUID, SGID, Sticky Bits and ACLs](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md) — SUID, SGID and the sticky bit, a shared project folder that keeps every new file writable by the team with SGID and a default ACL, and why root on an NFS client may be nobody on the server.
- [Chapter 5: Managing Local Linux Users and Groups](/fields/system-administration/linux-basics/linux-administration/users-and-groups.md) — Become root with su, create an account with useradd and passwd, add it to a group with usermod -aG, and where file permissions continue.
- [The Checkpoint Nobody Else Could Overwrite: Linux File Permissions](/fields/system-administration/linux-basics/permissions/file-permissions.md) — Read, write and execute for owner, group and others, symbolic and numeric chmod, chown and chgrp, and what umask really does, told through a shared checkpoint a teammate could not overwrite.

</div>
