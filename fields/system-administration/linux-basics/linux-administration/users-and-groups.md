---
id: linux-users-groups
title: "Chapter 5: Managing Local Linux Users and Groups"
sidebar_label: "5-6. Users and groups"
order: 6
summary: "Become root with su, create an account with useradd and passwd, add it to a group with usermod -aG, and where file permissions continue."
level: beginner
type: [concept, guide]
domains: [system-administration, security]
relations:
  prerequisites: [linux-command-line]
  related: [linux-permissions-basics]
---
# Chapter 5: Managing Local Linux Users and Groups

A new colleague needs a way in. Chapter 6, on what he may touch once he is in, grew into its own series, and the end of this page points to it.

![Section title card with the prompt line managing_local_linux_users_and_groups](images/linux-administration-i-25.png)

Monday, 09:00. Bard starts today. By 09:30 he needs an account, a password and a seat in the `developers` group, and the only person who can give him all three is whoever has superuser access. Today that is Sam.

Users and groups are how Linux decides who may do what, so this chapter is system security in its smallest unit: one person, one account, a few groups.

## Users and groups

| Term | What it is |
|---|---|
| User | An individual account that can log in to the system. |
| Group | A collection of users with similar privileges. |

Users are the people (and services) that act; groups let you grant something to many of them at once. Together they control file access, permissions and resource allocation. A group is how you say "all the developers may read this" without listing them one by one every time.

Effective management is what keeps this safe, and it never ends: review user accounts and group memberships regularly, and audit them.

## Becoming root: `su`

The superuser, usually called **root**, has elevated privileges and can do the administrative tasks that regular users cannot. You gain access with `su` (substitute user), or by logging in as root directly.

```bash
# su switches user (root by default); the - gives a full login environment
su -
```

It switches you to root, provided you know the root password. Be careful once you are there: root has unrestricted access to the system, so log in as root sparingly, and leave when the task is done.

## Creating the account

Four commands do the whole job of looking after accounts:

| Command | What it does |
|---|---|
| `useradd` | creates a new user account |
| `usermod` | modifies a user account's properties |
| `userdel` | deletes a user account |
| `passwd` | sets or changes a user's password |

For Bard, two lines:

```bash
# To create new user:
useradd username

# To set a password for the user:
passwd username
```

Set up the account's properties properly: home directory, default shell and group memberships. And audit them now and then, so accounts nobody uses do not pile up.

## Giving him the group

To put an existing user into a group, `usermod` takes the user's name and the group's name. To add `bard` to `developers`:

```bash
# usermod changes a user: -a appends, -G names the extra groups; bard joins
# developers
usermod -a -G developers bard
```

Two options, and the second one matters: `-G` says "change this user's group memberships", and `-a` says "append". With `-a`, Bard joins `developers` and keeps every other group he is in. Leave it out, and the groups you list *replace* his current ones.

Check that it worked:

```bash
# groups lists the groups a user belongs to
groups bard
```

It prints the groups `bard` belongs to.

The other half of the story is making the group itself, if it does not exist yet. That is `groupadd`:

```bash
# groupadd creates a group; -f means no error if it already exists
groupadd -f developers
```

`-f` makes the command succeed quietly when the group is already there. `groupadd` creates groups; it does not put users into them. That is `usermod`'s job, as above.

Bard is in, and he can log in. Now: what exactly may he touch once he does? That is permissions, and it has a series of its own.

## Account questions

| Question | Answer |
|---|---|
| Why do user accounts and groups matter, and why manage them well? | Accounts give individual access; groups manage privileges. Good management is essential for security, access control and resource allocation. |
| User versus group, and how do they work together? | Users are individual accounts, groups are collections of users. Groups grant permissions to many users at once, which simplifies access control. |
| How do you create a user? | With `useradd`: `sudo useradd newuser` creates an account named `newuser`. |
| What is superuser access, how do you get it, and what are the precautions? | The superuser, "root", has elevated privileges. Use `su`, and use it sparingly, because it gives unrestricted access. |
| How do you set or change a password? | With `passwd`. Use strong passwords, change them regularly and protect the password hashes. |

## Chapter 6: Controlling Access to Files with Linux File System Permissions
![Section title card with the prompt line controlling_access_to_files_with_linux_file_system_permissions](images/linux-administration-i-26.png)

Bard is in the `developers` group. Which files can that group read, write or run? Permissions answer that, and the answer grew too big for a chapter of notes. It now has its own series, rewritten with tested examples and the corrections listed there (the umask digits and how deletion is decided):

| Page | What it covers |
|---|---|
| [Part 1: Linux file permissions](/fields/system-administration/linux-basics/permissions/file-permissions.md) | read, write and execute for owner, group and others, symbolic and numeric `chmod`, `chown`, `chgrp` and `umask` |
| [Part 2: SUID, SGID, sticky bits and ACLs](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md) | special bits, a shared team folder with a default ACL, and NFS root squash |
| [Quick guide](/fields/system-administration/linux-basics/permissions/quick-guide.md) | just the steps |
