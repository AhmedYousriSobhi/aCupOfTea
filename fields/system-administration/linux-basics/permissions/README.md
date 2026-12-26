# Linux Permissions - Overview


> Who may read, change, run and delete a file, and how to make a shared folder that gets it right for a whole team.

Two parts and a quick guide. Part 1 explains the ten characters `ls -l` prints and the umask; part 2 adds the special bits, ACLs and the surprises shared clusters bring (NFS root squash, `nosuid`).

## Contents

| File | Description |
|------|-------------|
| [file-permissions](/fields/system-administration/linux-basics/permissions/file-permissions.md) | Part 1: rwx, owner/group/others, symbolic and numeric chmod, chown, chgrp, umask |
| [special-permissions-and-acls](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md) | Part 2: SUID, SGID, sticky, default ACLs for a shared folder, NFS root squash |
| [quick-guide](/fields/system-administration/linux-basics/permissions/quick-guide.md) | Just the steps: fix one file, set up a shared team folder |

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
