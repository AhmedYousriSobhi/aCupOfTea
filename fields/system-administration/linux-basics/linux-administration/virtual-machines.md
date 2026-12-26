<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/virtual-machines">📍 Find in the palace</a></nav>

# Chapter 15: Using Virtualized Systems

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 3 min read · Updated 23 Dec 2026</div>


When you need a second computer and do not have one, you can make one out of the first.

![Section title card with the prompt line using_virtualized_systems](images/linux-administration-i-44.webp ':size=1208x358')

Wednesday, 16:00. Sam needs a throwaway machine to test tonight's change, and there is no spare hardware. He does not need any. Virtualization lets you run several operating systems on one physical machine, which is why it is used for server consolidation, test environments and development, and why it brings flexibility, resource optimization and efficient infrastructure management.

This chapter is about managing a local virtualization host and installing a new virtual machine, mostly with **KVM** (Kernel-Based Virtual Machine) and its tools.

| Tool | What it does |
|---|---|
| `virsh` | a command-line utility for managing virtual machines using libvirt |
| `virsh list` | lists the running virtual machines |
| `virsh start` | starts a virtual machine |
| `virt-install` | creates virtual machines |
| `virt-viewer` | a graphical tool for accessing virtual machines |

## Building the machine: `virt-install`

`virt-install` is a command-line tool for creating and installing virtual machines: it creates, configures and installs virtualized instances of various operating systems, and it is commonly used in KVM environments. You need the ISO image of the operating system you want to install. Syntax: `virt-install [OPTIONS]`.

| Switch | What it does |
|---|---|
| `--name` | the name of the virtual machine |
| `--memory` | the amount of memory allocated to it |
| `--vcpus` | the number of virtual CPUs |
| `--cdrom` | the ISO image to install the operating system from |
| `--disk` | the virtual disk's storage |
| `--network NETWORK` | the virtual machine's network |

```bash
# virt-install creates a virtual machine: --name its name, --memory in MiB,
# --vcpus CPU count,
# --cdrom the installer image, --disk size=10 a new disk of 10 GB
virt-install --name my-vm \
  --memory 1024 \
  --vcpus 2 \
  --cdrom /path/to/your-os.iso \
  --disk size=10
```

`virt-install` looks at the ISO to find out which system it is. If it cannot tell, it stops, since 2022, and asks for `--osinfo`. Then name the system yourself, for example `--osinfo rocky9`; `virt-install --osinfo list` prints the names it knows.

That creates a virtual machine named `my-vm` with 1 GB of memory, 2 virtual CPUs, an OS ISO image to install from and a 10 GB virtual disk.

By the end of the chapter you can create a new virtual machine with `virt-install`, install an operating system of your choice and manage its basic configuration.

Sam's test machine is running, and the week is nearly over. One last chapter is left: the review.

## Virtual machine questions

| Question | Answer |
|---|---|
| What is the main purpose of creating a virtual machine? | To simulate a separate, self-contained computing environment inside a physical host. You can run several operating systems on one physical server, use the hardware efficiently, and make testing, development and system management easier. |
| Can you install any operating system with `virt-install`? | A wide range, yes. If you have the ISO image of the operating system, you can create a virtual machine and install it. |
| How do you manage a virtual machine's resources? | By the options (memory, CPU cores, disk size) you give `virt-install`, and later you can change them with tools such as `virsh`. |
| Can several virtual machines share one physical server? | Yes. How many depends on the server's hardware resources, but platforms like KVM are designed to support multiple virtual machines on one host. |
| How do you reach a virtual machine after you create it? | Through methods such as remote desktop access or SSH, depending on the operating system you installed and how it is configured. |

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
