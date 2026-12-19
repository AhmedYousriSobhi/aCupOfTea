<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/networking/">Networking</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/networking/network">📍 Find in the palace</a></nav>

# The Node That Could See Half the Cluster: IP Addresses, Masks, Switches, Routers and VLANs

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 8 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/networking">networking</a> <a class="chip" href="#/.docs/generated/explore/tags/storage">storage</a></div>


> 09:02, a new [GPU](/references/glossary?id=gpu "Graphics Processing Unit") node joins the cluster. 09:15, it accepts its first training job. 09:16, the job dies reading its dataset, and so does every job after it.
>
> The cluster, the hosts and Tariq are invented (a composite of a common provisioning mistake); every address, mask and command behaviour below is real.

---

## A node that passes every check but one

Tariq racked `gpu-117` on a Monday morning. He copied the network config from an older node, set the address to `10.20.0.57`, and watched it register with the Slurm controller. Health check green. Node `idle`. Done before coffee.

Fifteen minutes later the first job on it failed. The dataset lives on the storage server `stor01` at `10.20.1.10`, and from `gpu-117` that server simply was not there:

```text
# Send 2 echo requests (-c 2) to the address.
$ ping -c 2 10.20.1.10
PING 10.20.1.10 (10.20.1.10) 56(84) bytes of data.
From 10.20.0.57 icmp_seq=1 Destination Host Unreachable
From 10.20.0.57 icmp_seq=2 Destination Host Unreachable
```

The node could reach the Slurm controller, the login node and its neighbour `gpu-116`. It could not reach anything the jobs actually needed.

---

## Blaming the cable

The obvious suspect was the storage server. Tariq pinged `stor01` from `gpu-116`, one rack unit up: it answered at once. So the server was fine, and the problem was this node.

Next suspect: the physical link. He moved `gpu-117` to another switch port and tried a new cable. Same output, same polite refusal. The link light was green the whole time, which, he would learn, was the most honest thing in the rack.

Look again at the error. It says `From 10.20.0.57`: the node's **own** address. No router and no storage server sent that message. The node gave up before a single packet left the building.

```text
# Show which route the kernel would use to reach this address.
$ ip route get 10.20.1.10
10.20.1.10 dev eth0 src 10.20.0.57 uid 0
    cache
```

No `via`. The node thinks `stor01` is plugged into the same switch as itself.

---

## Four numbers and a mask

### IP addresses and octets

- Each NIC gets an `IP` address (a NIC can carry more than one). Addresses are either **private** (used inside a site) or **public** (routable on the internet).
- An IPv4 address is 4 `octet`s: [`octet.octet.octet.octet`].
- An octet is 8 bits, so each one holds a value from 0 to 255. It is not a digit: a digit is a single symbol from 0 to 9.
- The private ranges are set by [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918):

| Range | Prefix | First address | Last address |
|---|---|---|---|
| 10.x.x.x | `10.0.0.0/8` | `10.0.0.0` | `10.255.255.255` |
| 172.16-31.x.x | `172.16.0.0/12` | `172.16.0.0` | `172.31.255.255` |
| 192.168.x.x | `192.168.0.0/16` | `192.168.0.0` | `192.168.255.255` |

> [!NOTE]
> An earlier version of this page gave the middle range as `172.16.0.0 : 172.32.0.0`. RFC 1918 ends it at `172.31.255.255`; `172.32.0.0` is public address space.

### The mask decides who is a neighbour

- A **mask** (/8, /16, /24 or /32) says how many leading bits of the address are fixed. Those fixed bits are the network; the rest pick a host inside it.
- `/8` means 8 bits = (255.0.0.0) decimal = (11111111.00000000.00000000.00000000) binary.
- `/16` means 16 bits = (255.255.0.0) decimal = (11111111.11111111.00000000.00000000).
- `/24` fixes three octets (255.255.255.0). `/32` fixes all 4 octets, so the range holds exactly one IP.
- A **subnet** is a range of IP addresses written as network address + mask, for example `192.168.1.0/24`.

Some ranges, octet by octet:

- Each IP `10.x.x.x (/8)` has 1 fixed octet: every address starts with 10, from `10.0.0.0` till `10.255.255.255`.
- Each IP `192.168.x.x (/16)` has 2 fixed octets: every address starts with 192.168, from `192.168.0.0` till `192.168.255.255`.

### How to calculate the network address

The host takes its address and the mask and combines them with a bitwise **AND** (not an addition):

```text
IP: 192.168.1.130
Mask: 255.255.255.0   (/24)

IP:    11000000.10101000.00000001.10000010
Mask:  11111111.11111111.11111111.00000000
-----------------------------------------
AND:   11000000.10101000.00000001.00000000

Result: 192.168.1.0   ← network address
```

AND works by logical necessity, not by convention: a mask bit of `1` keeps the IP bit, a `0` zeroes it out. So every host in the same subnet produces the same network address, and hosts in different subnets do not.

That one rule is how a host decides where to send a packet:

- **Destination in my network** (same result after the AND): deliver it directly on the local link.
- **Destination outside it:** hand it to the default gateway, a router.

---

## Who answers on the wire

### Switch

```mermaid
graph TD
    SW[Switch]

    SW --> D1["NIC eth0"]
    SW --> D2["NIC eth1"]
    SW --> D3["NIC eth2"]
```

Each device connects to a `switch` through a `port`, and can reach its neighbours on the same switch directly: they share the same subnet.

Recall the layers: Physical Layer -> Data Link Layer -> Network Layer -> Transport Layer, and so on. A switch works at the Data Link Layer, which deals in MAC addresses only: each frame carries a source MAC and a destination MAC.

### ARP: from an IP to a MAC

How does a host learn the destination MAC? With **ARP**, the Address Resolution Protocol ([RFC 826](https://www.rfc-editor.org/rfc/rfc826)):

1. The host checks its ARP cache for the target IP. If it is there, it uses the stored MAC.
2. If not, it broadcasts an ARP request: "who has this IP?". The switch floods a broadcast out of every port in the same Layer 2 domain.
3. The host that owns the IP replies with its MAC, and the asker caches the pair.
4. Nobody answers? On Linux the entry goes `INCOMPLETE`, then `FAILED`, and the sender reports `Destination Host Unreachable` from its own address (states listed in [`ip-neighbour(8)`](https://man7.org/linux/man-pages/man8/ip-neighbour.8.html)).

### Router

```mermaid
graph TD
    R[Router]

    R --> SW1[Switch 1]
    R --> SW2[Switch 2]

    SW1 --> D1["NIC eth0"]
    SW1 --> D2["NIC eth1"]

    SW2 --> D3["NIC eth0"]
    SW2 --> D4["NIC eth1"]
```

To reach a device that is not on the same `switch`, a host sends to the `router`, which connects to the other switch. The host still uses ARP, but only to find the router's MAC. `ip route get` shows this as `via <gateway>`.

### VLAN

```mermaid
graph TD
    SW[Switch]

    subgraph VLAN_A
        A1[NIC eth0]
        A2[NIC eth1]
    end

    subgraph VLAN_B
        B1[NIC eth0]
    end

    SW --> A1
    SW --> A2
    SW --> B1
```

A **VLAN** splits one physical switch into separate Layer 2 networks (tagged with IEEE 802.1Q), so devices in different VLANs can't reach each other directly. A broadcast, including an ARP request, stays inside its own VLAN. Traffic between VLANs has to go through a router.

---

## The mask that was right three years ago

Here is the cluster Tariq was actually on:

```mermaid
graph TD
    R["Router 10.20.0.1 / 10.20.1.1"]
    subgraph VLAN_10_compute ["VLAN 10: 10.20.0.0/24"]
        G116["gpu-116 .0.56/24"]
        G117["gpu-117 .0.57/16"]
        CTL["slurmctld .0.5"]
    end
    subgraph VLAN_20_storage ["VLAN 20: 10.20.1.0/24"]
        ST["stor01 .1.10"]
    end
    R --- VLAN_10_compute
    R --- VLAN_20_storage
```

*Compute and storage are separate VLANs joined by a router. Only gpu-117 has the old /16 mask.*

The template he copied came from the days when the cluster was one flat `10.20.0.0/16` network. The storage VLAN was split off later. Run the AND both ways for `stor01`:

| Mask on gpu-117 | Its network | Is `10.20.1.10` inside? | What the node does |
|---|---|---|---|
| `/16` (the copied config) | `10.20.0.0/16`, up to `10.20.255.255` | Yes | ARPs for `10.20.1.10` directly in VLAN 10 |
| `/24` (correct) | `10.20.0.0/24`, up to `10.20.0.255` | No | Sends to the gateway `10.20.0.1` |

With `/16` the node broadcast "who has 10.20.1.10?" into the compute VLAN. `stor01` lives in VLAN 20, so the broadcast never reached it, nobody answered, and ARP failed. The controller, the login node and `gpu-116` share VLAN 10 and the same `/24` network, so they worked, which is exactly why every check passed.

The fix was one character in the prefix, then a fresh neighbour table:

```bash
# Remove the address that has the wrong mask (/16).
ip addr del 10.20.0.57/16 dev eth0
# Add it back with the right mask (/24).
ip addr add 10.20.0.57/24 dev eth0
# Set the default gateway (replace = add it, or overwrite the old one).
ip route replace default via 10.20.0.1
# Clear the cached neighbour (ARP) entries on eth0.
ip neigh flush dev eth0
# Check which route is used now.
ip route get 10.20.1.10
```

```text
10.20.1.10 via 10.20.0.1 dev eth0 src 10.20.0.57 uid 0
    cache
```

`via 10.20.0.1`: the node now asks the router, and the router knows the way to VLAN 20. The `ip` commands change the live address only; the same prefix has to go into the node's persistent network config, or the next reboot brings `/16` back.

> [!WARNING]
> Changing the address or prefix of the interface you are logged in through can cut your own session. Do it from the console (BMC or serial), not over ssh on that interface.

---

## Never again...

- **Template per subnet, not per cluster.** A network config copied from another node carries its mask, gateway and VLAN with it. Generate it from the subnet the node lives in.
- **Check reachability of what jobs need, not of the controller.** A node that reaches `slurmctld` has only proved it can reach its own subnet. Test the storage server and the gateway from every new node before it takes work.
- **Read `ip route get <target>` before blaming hardware.** No `via` for an address in another VLAN means the mask is too wide.
- **`Destination Host Unreachable` from your own address** means ARP failed on the local link; it is not the remote host refusing you.
- **It happens at the top, too.** Meta's published account of its 4 October 2021 outage describes a routine command that disconnected its whole backbone, after which its DNS servers withdrew their BGP route advertisements by design and became unreachable while still running ([Meta engineering, 5 Oct 2021](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/)). Different scale, same lesson: a host you have no route to does not exist.

**Next:** the node can reach storage now; how do you keep it from being the next one to fail silently? [Node Health Check](/fields/system-administration/node-health-check/README.md) runs exactly these checks before a node takes a job.

**Just the steps:** [quick guide](/fields/system-administration/networking/quick-guide.md).

---

## 📜 The Scroll (keep this)

```text
IPv4 = 4 octets, 8 bits each, 0-255.
Private: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 (RFC 1918).
/N = first N bits fixed. /8 255.0.0.0, /16 255.255.0.0, /24 255.255.255.0, /32 one host.
Network address = IP AND mask. Same result = same subnet = talk directly.
Different result = send to the gateway (router).
Switch: same L2 domain, MAC addresses, ARP finds the MAC.
VLAN: separate L2 domains on one switch; broadcasts stay inside.
"From <my own IP> ... Destination Host Unreachable" = ARP failed locally.
ip route get <ip>: no "via" = on-link; "via <gw>" = through the router.
```

## References

- [RFC 1918: Address Allocation for Private Internets](https://www.rfc-editor.org/rfc/rfc1918)
- [RFC 826: An Ethernet Address Resolution Protocol](https://www.rfc-editor.org/rfc/rfc826)
- [RFC 4632: Classless Inter-domain Routing (CIDR)](https://www.rfc-editor.org/rfc/rfc4632)
- [`ip-route(8)`](https://man7.org/linux/man-pages/man8/ip-route.8.html) and [`ip-neighbour(8)`](https://man7.org/linux/man-pages/man8/ip-neighbour.8.html) man pages
- [IEEE 802.1Q: Bridges and Bridged Networks (VLAN tagging)](https://standards.ieee.org/ieee/802.1Q/10323/)
- [More details about the October 4 outage, Meta engineering (5 Oct 2021)](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/)

<!-- related-block -->
<div class="see-also">

**See also**

- [Check a Node's Address, Mask and Route](/fields/system-administration/networking/quick-guide.md) — Quick guide: find out why a node reaches its neighbours but not another subnet, from the network address to ARP and the gateway, and fix a wrong mask.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Check a Node's Address, Mask and Route](/fields/system-administration/networking/quick-guide.md) — Quick guide: find out why a node reaches its neighbours but not another subnet, from the network address to ARP and the gateway, and fix a wrong mask.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
