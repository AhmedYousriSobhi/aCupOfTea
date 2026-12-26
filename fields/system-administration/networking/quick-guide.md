
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/networking/">Networking</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/networking/quick-guide">📍 Find in the palace</a></nav>

# Find Why Two Machines Can't Talk, and Fix It

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 4 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/networking">networking</a> <a class="chip" href="#/.docs/generated/explore/tags/quick">quick</a></div>


> **Quick guide for** [The Node That Could See Half the Cluster](/fields/system-administration/networking/network.md).
> Use it when a machine reaches some hosts but not others. Read the `ping` line, find who sent it, run the fix.

## The concepts

![The cluster with numbered parts: 1 the address of gpu-117, 2 the subnet 10.20.0.0/24, 3 the switch, 4 VLAN 20 on that switch, 5 the shout who has, 6 the router with an address on each side, 7 the way from the node to its gateway](images/net-every-word.svg ':size=560')

| | Word | What it is | Check it with |
|---|---|---|---|
| 1 | **IP address** | which machine | `ip addr` |
| 2 | **Subnet** and mask | which addresses I treat as local | `ip addr` (the `/24`) |
| 3 | **Switch** | carries frames by MAC, inside one VLAN | the switch itself |
| 4 | **VLAN** | who can hear my broadcast | the switch port's config |
| 5 | **ARP** | finds the MAC that owns an IP | `ip neigh` |
| 6 | **Router** | forwards between subnets, by IP | `ip route`, on the router |
| 7 | **Gateway** | the router's address in my subnet | `ip route` (the `default` line) |

Four rules cover the rest:

- **Target in my subnet:** ARP for the target, send to it directly.
- **Target outside:** ARP for the gateway, send to the router.
- **Several routes fit:** the most specific wins. `/32` beats `/24` beats `/16` beats `default`.
- **At each router:** the MACs change, the IPs stay, `ttl` drops by 1.

| Mask | Dotted | Fixed part | Range, for `10.20.0.57` |
|---|---|---|---|
| `/8` | `255.0.0.0` | 1 octet | `10.0.0.0` to `10.255.255.255` |
| `/16` | `255.255.0.0` | 2 octets | `10.20.0.0` to `10.20.255.255` |
| `/24` | `255.255.255.0` | 3 octets | `10.20.0.0` to `10.20.0.255` |
| `/32` | all fixed | 4 octets | `10.20.0.57` only |

## Find the cause

The examples use `10.20.0.57/24` as this machine, `10.20.0.1` as its gateway and `10.20.1.10` as the target.

1. Ping the target, and read the address after `From`: it is the machine that gave up.

   ```bash
   # Send 2 pings to the target.
   ping -c 2 10.20.1.10
   ```

   **Expect:** replies. **If not:** find your line here.

   ![What ping printed, grouped by who speaks. gpu-117 complains: Network is unreachable means no gateway; Host Unreachable from 10.20.0.57 means a mask that is too wide, a wrong gateway, or a port in the wrong VLAN. The router complains: Net Unreachable from 10.20.0.1 means no route; Host Unreachable from 10.20.0.1 means the target is off or the IP is unused. Nobody speaks: the router is not forwarding, the target has no gateway, or its firewall drops the ping. A reply arrives: ttl=63 and ttl=64 are healthy; Redirect Host means the mask is too narrow, or two subnets share one VLAN](images/net-what-did-ping-print.svg ':size=560')

2. Ask the kernel which way it sends the packet.

   ```bash
   # Show the route used for this one address.
   ip route get 10.20.1.10
   ```

   **Expect:** `via 10.20.0.1`, your real gateway. **If not:** no `via` means the mask is too wide (fix A); another address after `via` means a wrong gateway (fix B); `Network is unreachable` means no gateway (fix B).

3. Ping a neighbour in your own subnet.

   ```bash
   # A machine in the same subnet, no router involved.
   ping -c 2 10.20.0.56
   ```

   **Expect:** replies with `ttl=64`. **If not:** with a correct mask, the switch port is in the wrong VLAN (fix C).

4. If `ping` is silent, listen on the target while you ping it.

   ```bash
   # On the target: show the pings that arrive on eth0.
   tcpdump -ni eth0 icmp
   ```

   **Expect:** `echo request` and `echo reply`. **If not:** a request alone means the target's gateway or its firewall (fix E); nothing at all means the router (fix D).

## Fix it

> [!WARNING]
> Changing the address of the interface you are logged in through can cut your own session. Work from the console (BMC or serial).

**A. The mask is wrong**

```bash
# Remove the address that has the wrong mask.
ip addr del 10.20.0.57/16 dev eth0
# Add it back with the right mask.
ip addr add 10.20.0.57/24 dev eth0
# Put the default gateway back.
ip route replace default via 10.20.0.1
# Forget the old neighbour (ARP) entries.
ip neigh flush dev eth0
```

Can't touch the mask today? Send one address through the router:

```bash
# For this one address (/32), use the gateway.
ip route add 10.20.1.10/32 via 10.20.0.1
```

**B. The gateway is missing or wrong**

```bash
# Set it, or overwrite the wrong one.
ip route replace default via 10.20.0.1
```

**C. The switch port is in the wrong VLAN.** Fix it on the switch. Nothing on the node can.

**D. The router**

```bash
# On a Linux router: does it know both subnets?
ip route
# Let it forward packets between them.
sysctl -w net.ipv4.ip_forward=1
```

**E. The target.** Check that it is on, that it has its own gateway (`ip route`), and that its firewall lets the ping in.

**After any fix,** run steps 1 and 2 again. Then put the same change in the machine's saved network config: these commands are live only, and a reboot brings the old values back.

## The same IP on both sides

| What is duplicated | Does `/32 via` the gateway help? | Clean fix |
|---|---|---|
| One IP | yes, if the router knows that subnet on one side only | give one machine another IP |
| The whole subnet | no, the router can't tell the two apart | renumber one side, or NAT on both sides |

## Roll back

```bash
# Undo the /32 route.
ip route del 10.20.1.10/32
```

For fix A, run the same commands with the old prefix, from the console.

**Why it works:** [The Node That Could See Half the Cluster](/fields/system-administration/networking/network.md). Next: [Node Health Check](/fields/system-administration/node-health-check/README.md).

<!-- related-block -->
<div class="see-also">

**See also**

- [The Node That Could See Half the Cluster: IP Addresses, Masks, Switches, Routers and VLANs](/fields/system-administration/networking/network.md) — Short notes on IP addresses and masks, how to work out an address range, and what a switch, a router and a VLAN do, told through a GPU node with one wrong netmask.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Cluster Network Engineer's Journey: From Half the Cluster Is Unreachable to Feeding Every GPU](/fields/system-administration/cluster-network-journey.md) — A field told as a role, from a node that sees half the cluster through addresses, the fabric, shared storage and collective communication to a GPU job that stays fast, and where it branches.
- [The Node That Could See Half the Cluster: IP Addresses, Masks, Switches, Routers and VLANs](/fields/system-administration/networking/network.md) — Short notes on IP addresses and masks, how to work out an address range, and what a switch, a router and a VLAN do, told through a GPU node with one wrong netmask.

</div>
