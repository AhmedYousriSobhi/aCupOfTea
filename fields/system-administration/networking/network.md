<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/networking/">Networking</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/networking/network">📍 Find in the palace</a></nav>

# The Node That Could See Half the Cluster: IP Addresses, Masks, Switches, Routers and VLANs

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 16 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/networking">networking</a> <a class="chip" href="#/.docs/generated/explore/tags/storage">storage</a></div>


> 09:02, a new [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") node joins the cluster. 09:15, it accepts its first training job. 09:16, the job dies reading its dataset, and so does every job after it.
>
> The cluster, the hosts and Tariq are invented (a composite of a common provisioning mistake); every address, mask and command behaviour below is real.

---

## A node that passes every check but one

A cluster is many machines wired together. Some of them compute: here, the GPU nodes. Some of them only keep files: the storage servers. A job runs on the first kind and reads its data from the second, so a GPU node that can't reach the storage is an expensive heater.

Tariq racked `gpu-117` on a Monday morning. He copied the network config from an older node, set the address to `10.20.0.57`, and watched it register with the Slurm controller, the machine that hands out the jobs. Health check green. Node `idle`. Done before coffee.

Fifteen minutes later the first job on it failed. The dataset lives on the storage server `stor01` at `10.20.1.10`, and from `gpu-117` that server simply was not there:

```text
# Send 2 echo requests (-c 2) to the address.
$ ping -c 2 10.20.1.10
PING 10.20.1.10 (10.20.1.10) 56(84) bytes of data.
From 10.20.0.57 icmp_seq=1 Destination Host Unreachable
From 10.20.0.57 icmp_seq=2 Destination Host Unreachable
```

Now the strange part. `gpu-116`, one slot up in the same rack and on the same switch, reads from `stor01` all day:

![Two GPU nodes in the group of computing machines and one storage server in another group, joined by a router. The path from gpu-116 goes through the router and reaches stor01. The path from gpu-117 stops right after it leaves the node](images/net-half-a-cluster.svg ':size=560')

So here is the question for the rest of this page: **two nodes, same rack, same switch, same storage. Why does one get there and the other not?**

Answering it takes a handful of words you have probably heard many times: IP, mask, subnet, switch, VLAN, router, gateway. We meet them one at a time, each when the story needs it. At the end you can take any two machines and say how a packet travels between them, or where it dies.

One more clue before we start. `gpu-117` was not cut off: it could reach the Slurm controller, the login node and its neighbour `gpu-116`. It could not reach anything the jobs actually needed.

---

## Blaming the cable

The storage server answers `gpu-116` at once, so the server is fine and the problem is this node. That leaves the obvious suspect: the physical link. Tariq moved `gpu-117` to another switch port and tried a new cable. Same output, same polite refusal. The link light was green the whole time, which, he would learn, was the most honest thing in the rack.

Look again at the error. It says `From 10.20.0.57`: the node's **own** address. No router and no storage server sent that message. The node gave up on its own, before the ping itself ever left.

```text
# Show which route the kernel would use to reach this address.
$ ip route get 10.20.1.10
10.20.1.10 dev eth0 src 10.20.0.57 uid 0
    cache
```

A trip through a router would say `via` and the router's address. There is no `via` here, so the node thinks `stor01` is a direct neighbour that needs no router at all. Who told it that?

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

Each device connects to a `switch` through a `port`, and can reach its neighbours on the same switch directly: they share the same subnet.

Recall the layers: Physical Layer -> Data Link Layer -> Network Layer -> Transport Layer, and so on. A switch works at the Data Link Layer, which deals in MAC addresses only: each frame carries a source MAC and a destination MAC.

### ARP: from an IP to a MAC

How does a host learn the destination MAC? With **ARP**, the Address Resolution Protocol ([RFC 826](https://www.rfc-editor.org/rfc/rfc826)):

1. The host checks its ARP cache for the target IP. If it is there, it uses the stored MAC.
2. If not, it broadcasts an ARP request: "who has this IP?". The switch floods a broadcast out of every port in the same Layer 2 domain.
3. The host that owns the IP replies with its MAC, and the asker caches the pair.
4. Nobody answers? On Linux the entry goes `INCOMPLETE`, then `FAILED`, and the sender reports `Destination Host Unreachable` from its own address (states listed in [`ip-neighbour(8)`](https://man7.org/linux/man-pages/man8/ip-neighbour.8.html)).

![gpu-117 shouts who has 10.20.0.56, the switch repeats the shout out of every port, gpu-116 answers with its MAC and slurmctld stays quiet because the address is not its own](images/net-arp-shout.svg ':size=560')

Point 4 is the error Tariq was looking at. His node shouted, and nobody answered.

### Router

To reach a device in another subnet, a host sends to the `router`, which has a leg in both. The host still uses ARP, but only to find the router's MAC. `ip route get` shows this as `via <gateway>`. **Gateway** is not another box: it is the router's address on your side, the door you leave by.

![A message from gpu-117 to stor01 in two hops. On the first hop the next-stop MAC is the router, on the second it is stor01. The IP addresses inside stay the same, and the ttl drops from 64 to 63](images/net-sc-two-hops.svg ':class=scrolly')

1. A healthy `gpu-117` wants `10.20.1.10`. Its own subnet is `10.20.0.0/24`, so the target is outside.
2. It shouts for the **router** instead of the storage: "who has `10.20.0.1`?" The router answers with its MAC.
3. The message leaves with two addresses on it. The MAC says "router", the next stop. The IP says `10.20.1.10`, the final one.
4. The router puts it in a new envelope, addressed to `stor01`'s MAC. The IPs inside have not changed. The `ttl`, a counter that drops at every router, went from 64 to 63.

You can watch that happen. These are the same ping, captured on the two machines (I shortened the lines and wrote names in place of the MAC addresses):

```text
# On gpu-117: the MAC goes to the router, the IP goes to the storage.
gpu-117 > router   10.20.0.57 > 10.20.1.10: ICMP echo request
# On stor01: another pair of MACs, the same pair of IPs.
router  > stor01   10.20.0.57 > 10.20.1.10: ICMP echo request
```

### VLAN

A **VLAN** splits one physical switch into separate Layer 2 networks (tagged with IEEE 802.1Q), so devices in different VLANs can't reach each other directly. A broadcast, including an ARP request, stays inside its own VLAN. Traffic between VLANs has to go through a router.

![One switch cut in two: the ports of VLAN 10 with gpu-116 and gpu-117, the ports of VLAN 20 with stor01. A shout from gpu-117 reaches gpu-116 and stops at the line, and only the router has a leg on each side](images/net-one-switch-two-vlans.svg ':size=560')

VLAN and subnet are easy to mix up, because we usually give each VLAN its own subnet. They answer two different questions:

| | It decides | Who enforces it |
|---|---|---|
| **VLAN** | who can hear my shout | the switch |
| **Subnet** | who I *believe* is close enough to shout for | the node itself, from its mask |

When the two agree, everything works. When they disagree, you get Tariq's Monday.

---

## The mask that was right three years ago

Here is the cluster Tariq was actually on:

Compute sits in VLAN 10 with the subnet `10.20.0.0/24`. Storage sits in VLAN 20 with `10.20.1.0/24`. The router joins them, as `10.20.0.1` on one side and `10.20.1.1` on the other. Every node in VLAN 10 has a `/24` mask, except one: `gpu-117` has `/16`.

The template he copied came from the days when the cluster was one flat `10.20.0.0/16` network. The storage VLAN was split off later. Run the AND both ways for `stor01`:

| Mask on gpu-117 | Its network | Is `10.20.1.10` inside? | What the node does |
|---|---|---|---|
| `/16` (the copied config) | `10.20.0.0/16`, up to `10.20.255.255` | Yes | ARPs for `10.20.1.10` directly in VLAN 10 |
| `/24` (correct) | `10.20.0.0/24`, up to `10.20.0.255` | No | Sends to the gateway `10.20.0.1` |

![The same node with two masks. With /16 its range covers 10.20.0.x up to 10.20.255.x, stor01 included, so it shouts for stor01 in VLAN 10 where nobody has that address. With /24 the range covers only 10.20.0.x, so it hands the packet to the router](images/net-one-node-two-beliefs.svg ':size=560')

With `/16` the node broadcast "who has 10.20.1.10?" into the compute VLAN. `stor01` lives in VLAN 20, so the broadcast never reached it, nobody answered, and ARP failed. The controller, the login node and `gpu-116` share VLAN 10 and the same `/24` network, so they worked, which is exactly why every check passed.

The fix was one number in the prefix, `/16` to `/24`, then a fresh neighbour table:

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

## Every word, in its place

That is the whole story, so let's put all of it on one picture. This is Tariq's cluster after the fix, with a number on each word:

![The cluster with numbered parts: 1 the address of gpu-117, 2 the subnet 10.20.0.0/24, 3 the switch, 4 VLAN 20 on that switch, 5 the shout who has, 6 the router with an address on each side, 7 the way from the node to its gateway](images/net-every-word.svg ':size=600')

| | Word | What it means | In the picture |
|---|---|---|---|
| 1 | **IP address** | which machine | `10.20.0.57` is `gpu-117` |
| 2 | **Subnet** | a group of addresses; the **mask** says how big it is | `/24` holds `10.20.0.0` to `10.20.0.255` |
| 3 | **Switch** | carries messages between machines in the same VLAN, by MAC | one box, both groups plugged into it |
| 4 | **VLAN** | a wall inside the switch; shouts don't cross it | VLAN 10 and VLAN 20 |
| 5 | **ARP** | the shout that turns an IP into a MAC | "who has...?" |
| 6 | **Router** | joins subnets, and forwards by IP | one leg in each VLAN |
| 7 | **Gateway** | the router's address on your side | `10.20.0.1` for `gpu-117` |

And a **network** is all of it together: groups of machines that talk directly, and routers that join the groups.

### Six questions a packet has to pass

Routing is a short list of questions. The machines ask the first five, in this order; the sixth is yours to ask. A packet that fails at one of them leaves a different trace, so the error message tells you which question to look at.

![Six questions in order: is the target in my subnet, do I have a route, does anyone answer my ARP, can the router deliver it, can the target find the way back, and is that IP used only once. Each has the message you see when the answer is no](images/net-sc-six-questions.svg ':class=scrolly')

1. **Is the target in my subnet?** The mask answers. Yes: I look for its MAC. No: I look for my gateway's MAC.
2. **Do I have a route to it?** No gateway means no way out, and the node says so at once: `Network is unreachable`.
3. **Does anyone answer my ARP?** Silence here is `Destination Host Unreachable`, sent by my own address.
4. **Can the router deliver it?** It needs a route, and a target that answers its shout. If not, the complaint comes from the *router's* address.
5. **Can the target find the way back?** The ping arrives, the answer can't get home, and you see nothing at all.
6. **Is that IP used only once?** If two machines have it, you may get a perfect reply from the wrong one.

If you keep one habit from this list, keep this one: **read the address after `From`. It is the machine that gave up.** My own address means the trouble is on my side of the router; the router's address means the packet got that far.

### What did ping print?

You rarely start from the cause. You start from what `ping` printed. So let's walk the packet along the road, one step further each time, and see what it prints when it dies there:

![Seven cases along the road from gpu-117 through the switch and the router to the target, each with the line ping prints, its causes and the fixes: Network is unreachable, Host Unreachable from my own address, Net Unreachable from the router, Host Unreachable from the router, silence, Redirect Host, and a healthy reply](images/net-sc-ping-cases.svg ':class=scrolly')

1. **`Network is unreachable`.** The packet never leaves. The node has no gateway, so give it one.
2. **`Host Unreachable`, from my own address.** Run `ip route get 10.20.1.10`. No `via`: the mask is too wide. A `via` with the wrong address: wrong gateway. If even `gpu-116` doesn't answer, the port is in the wrong VLAN.
3. **`Net Unreachable`, from the router.** The packet got that far, and the router has no route to that network. Add one there.
4. **`Host Unreachable`, from the router.** The router shouted in VLAN 20 and nobody answered. The target is off, or nobody has that IP.
5. **Silence.** Run `tcpdump -ni eth0 icmp` on the target. The ping shows up: check the target's gateway and its firewall. It doesn't: check forwarding on the router (`net.ipv4.ip_forward=1` on a Linux one).
6. **`Redirect Host`.** It works, with a detour: the router says the target was next to you. The mask is too narrow, or two subnets share one VLAN, which is fine.
7. **A reply.** `ttl=63` means one router on the way, `ttl=64` means none. Both are healthy.

Want all of them on one card, for the day you need it? It is in the [quick guide](/fields/system-administration/networking/quick-guide.md).

I built this cluster out of Linux network namespaces (small isolated networks inside one machine), with one VLAN-aware switch and one router, and broke it in each of these ways. The lines are what `ping` printed on Ubuntu 26.04 (Linux 7.0).

### What if I want to force the gateway?

Say the mask is still wrong and you can't touch it today. You don't tell `ping` about the gateway. You tell the routing table, and `ping` follows it:

```bash
# For this one address (/32), go through the router.
ip route add 10.20.1.10/32 via 10.20.0.1
```

The node now has two routes that fit `10.20.1.10`: the wide `/16` and the exact `/32`. **The most specific one wins**, so the ping goes through the router and arrives. It is a patch for one address. The next storage server needs another one, which is why Tariq fixed the mask.

### And if the same IP exists on both sides?

Suppose someone gives a machine in VLAN 10 the address `10.20.1.10`, the same as `stor01`. With the wide mask, `gpu-117` gets a reply, and it comes from the wrong machine. With the `/32` route above, the packet reaches the real `stor01`. So forcing the gateway works, because the router knows only one place for `10.20.1.x`: VLAN 20.

It stops working when the **whole subnet** exists twice, `10.20.0.0/24` in both VLANs. The packet carries only the final IP. "Use the gateway" is written nowhere in it; it only chose the first MAC. The router finds two equal routes, takes one, and in my test it sent the packet straight back to VLAN 10.

| Way out | What it does |
|---|---|
| **Renumber one side** | every address is unique again; the clean fix |
| **Translate (NAT) on both sides** | each side sees the other under addresses that are free, for example `10.99.0.56` for the far `10.20.0.56` |

Translation needs a routing table of its own for each side, and it has to rewrite both the sender and the target. That setup is called *twice NAT* ([RFC 2663, section 4.3](https://www.rfc-editor.org/rfc/rfc2663#section-4.3)). I ran it with one router per side and it works. It is also something you will be explaining to people for years, so plan the addresses first.

If the two sides never need to talk, they can share the same addresses in peace. The wall between them is doing its job.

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
"Network is unreachable" = I have no route. "Net Unreachable" from the router = it has none.
The address after "From" = the machine that gave up.
Silence = look at the other end: its way back, or its firewall.
VLAN = who hears my shout. Subnet = who I believe is near.
Most specific route wins: /32 beats /24 beats /16 beats default.
ip route get <ip>: no "via" = on-link; "via <gw>" = through the router.
```

## References

- [RFC 1918: Address Allocation for Private Internets](https://www.rfc-editor.org/rfc/rfc1918)
- [RFC 826: An Ethernet Address Resolution Protocol](https://www.rfc-editor.org/rfc/rfc826)
- [RFC 4632: Classless Inter-domain Routing (CIDR)](https://www.rfc-editor.org/rfc/rfc4632)
- [RFC 2663: NAT Terminology and Considerations](https://www.rfc-editor.org/rfc/rfc2663) (twice NAT, for networks with the same addresses)
- [`ip-route(8)`](https://man7.org/linux/man-pages/man8/ip-route.8.html) and [`ip-neighbour(8)`](https://man7.org/linux/man-pages/man8/ip-neighbour.8.html) man pages
- [IEEE 802.1Q: Bridges and Bridged Networks (VLAN tagging)](https://standards.ieee.org/ieee/802.1Q/10323/)
- [More details about the October 4 outage, Meta engineering (5 Oct 2021)](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/)

<!-- related-block -->
<div class="see-also">

**See also**

- [Find Why Two Machines Can't Talk, and Fix It](/fields/system-administration/networking/quick-guide.md) — Quick guide: the network words in one table, what each ping error means and who sent it, and the command that fixes a wrong mask, gateway, VLAN port or router.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Find Why Two Machines Can't Talk, and Fix It](/fields/system-administration/networking/quick-guide.md) — Quick guide: the network words in one table, what each ping error means and who sent it, and the command that fixes a wrong mask, gateway, VLAN port or router.
- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
