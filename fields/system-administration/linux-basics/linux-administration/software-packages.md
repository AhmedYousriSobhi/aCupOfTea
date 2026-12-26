<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/software-packages">📍 Find in the palace</a></nav>

# Chapter 13: Installing and Updating Software Packages

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 3 min read · Updated 22 Dec 2026</div>


Installing software on a Red Hat machine, told through the day a patch cannot wait.

![Section title card with the prompt line installing_and_updating_software_packages](images/linux-administration-i-42.webp ':size=1208x358')

Thursday, 10:00. A security patch is announced for a library that every server uses. Sam has to get it onto the machines today, and that depends on two things he may have skipped: whether the system is allowed to receive updates at all, and which tool installs them. Software is the heart of the system, and managing it properly is vital for stability and security.

This chapter has three parts: attaching a system to a subscription, working with RPM packages, and letting Yum do the heavy lifting.

## Allowed to update: `subscription-manager`

Attaching a system to a subscription is what lets it receive software updates, security patches and support from the software provider. On Red Hat, the tool is `subscription-manager`, a command-line tool for attaching systems to subscriptions, and this chapter needs a system running a distribution that uses subscription-based software management.

```bash
# subscription-manager registers and manages Red Hat subscriptions
subscription-manager [options]
```

To register a system with a Red Hat account:

```bash
# register this system with a Red Hat account
subscription-manager register --username=myusername --password=mypassword
```

Replace `myusername` and `mypassword` with your own credentials. `register` registers the system, and `--username` and `--password` provide the credentials. One caution: a password typed in a command line stays in your shell history, and others can see it while the command runs, so prefer to leave `--password` out and let the tool ask for it.

## Installing: `rpm` and `yum`

RPM packages are a common way to distribute software on Linux, and Yum is a package manager that simplifies installing, updating and removing them. Two tools, two levels:

| Tool | What it is |
|---|---|
| `rpm` | the low-level command-line tool for working with individual RPM packages |
| `yum` | the high-level package manager: it handles dependencies and simplifies package installation and updates on Red Hat-based systems |

(On recent Red Hat releases `yum` is the older name for `dnf`, and the commands carry over.)

The shapes:

```bash
rpm [options] package.rpm
yum [options] command
```

To install an RPM package file:

```bash
# rpm -ivh installs a package file: i install, v verbose, h progress hashes
rpm -ivh package.rpm
```

The three switches in `-ivh` do one job each:

| Switch | What it does |
|---|---|
| `rpm -i` | installs the specified package |
| `rpm -v` | verbose mode: more detail about the installation |
| `rpm -h` | shows hash marks (`#`) as the installation progresses, as a visual indication of progress |

To update an installed package with Yum, from the repositories:

```bash
# yum updates an installed package from the repositories
yum update package-name
```

`yum update` updates installed packages, and `package-name` is the package you want to update. That is Sam's patch: a single line, run on each server.

The software is current. Now, where does it all live on disk? Next chapter: file systems.

## Packaging questions

| Question | Answer |
|---|---|
| How do you attach a system to a subscription for updates? | With `subscription-manager`: `subscription-manager register --username=myusername --password=mypassword`, with your own credentials in place of `myusername` and `mypassword`. This is also how you register a system for Red Hat software updates. |
| What is the syntax to install an RPM package? | `rpm -ivh package.rpm`, with the name of your package in place of `package.rpm`. |
| How do you update packages with Yum? | `yum update package-name`, with the package you want to update. |
| What are RPM and Yum, and how do they differ? | RPM is a low-level package manager for individual packages. Yum is a high-level one that handles dependencies and simplifies installation and updates on Red Hat-based systems. |

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
