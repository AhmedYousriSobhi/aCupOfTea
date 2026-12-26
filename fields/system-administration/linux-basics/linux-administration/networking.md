<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/networking">📍 Find in the palace</a></nav>

# Chapter 11: Managing Red Hat Enterprise Linux Networking

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 3 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/networking">networking</a></div>


A healthy server nobody can reach is no use to anyone, so Sam gives it an address.

![Section title card with the prompt line managing_redhat_enterprice_linux_networking](images/linux-administration-i-40.webp ':size=1241x333')

Monday, 11:00. A new server is racked, powered on and perfectly healthy, and nobody can reach it. A well-configured network is what lets servers talk to each other, stay connected and reach the internet, so this chapter is about validating a network configuration, configuring it with `nmcli`, and the pieces around it: hostnames and name resolution.

## The tools

| Tool | What it does |
|---|---|
| `nmcli` | the command-line client for NetworkManager, used for network configuration |
| `nm-connection-editor` | the graphical tool for editing network connections |
| `hostnamectl` | views and configures the system's hostname |
| `resolv.conf` | the configuration file for DNS name resolution settings |
| `ifconfig` | the older command for viewing and configuring network interfaces |

NetworkManager is the utility that manages network connections. It simplifies network configuration, with an intuitive way to manage interfaces and connections. (`ifconfig` is the older tool; `ip addr` is the modern way to see addresses.)

## Four `nmcli` steps

**List the connections that exist:**

```bash
# nmcli is the NetworkManager command line; this lists the connections
nmcli connection show
```

**Create a new one.** To add an Ethernet connection on the interface `eth0`:

```bash
# add a new ethernet connection on the interface eth0
nmcli connection add type ethernet ifname eth0
```

This creates a new Ethernet connection for `eth0`. If you do not name it, NetworkManager picks a name itself (for example `ethernet-eth0`), and the next commands, which call it `eth0`, would not find it. Add `con-name eth0` to give it that name:

```bash
# the same, with the connection named eth0 as well
nmcli connection add type ethernet con-name eth0 ifname eth0
```

**Modify its settings.** To set a static IP address, use `nmcli connection modify`:

```bash
# set the IPv4 address (with prefix length) of the connection eth0
nmcli connection modify eth0 ipv4.addresses 192.168.1.10/24
```

The address comes with a prefix length (`/24`, not a subnet mask), and the gateway goes in the same way, in `ipv4.gateway`. For a fully static setup also set `ipv4.method manual`.

**Activate it:**

```bash
# bring the connection eth0 up
nmcli connection up eth0
```

With those four commands, the system is properly connected and able to communicate with other devices.

## A name for the machine

The hostname identifies a system on a network, so setting it is essential for system identification and proper network communication (`hostnamectl` does it). `resolv.conf` is where the DNS settings live: the DNS servers and search domains used to resolve host names. And if you prefer clicking to typing, `nm-connection-editor` configures connections through a graphical interface.

The server is reachable, and it has a name. Now the question every administrator gets next: how do I move files to it?

## Questions about networking

| Question | Answer |
|---|---|
| What is NetworkManager, and why use it in RHEL? | A utility for managing network connections. It simplifies network configuration and manages interfaces and connections in an intuitive way. |
| How do you configure a static IP address with `nmcli`? | With `nmcli connection modify`, as above: the address with its prefix length, and the gateway. |
| Why set the hostname? | It identifies a system on a network, which is essential for system identification and proper network communication. |
| What is `resolv.conf` for? | It holds the DNS name resolution settings: the DNS servers and search domains used for host name resolution. |
| Can you configure connections graphically in RHEL? | Yes, with `nm-connection-editor`. |

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
