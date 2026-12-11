
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/networking/">Networking</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/networking/quick-guide">📍 Find in the palace</a></nav>

# Check a Node's Address, Mask and Route

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 4 min read · Updated 2 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/networking">networking</a> <a class="chip" href="#/.docs/generated/explore/tags/quick">quick</a></div>


> **Quick guide for** [The Node That Could See Half the Cluster](/fields/system-administration/networking/network.md).
> Use it when a node reaches some hosts but not others. You will end with the right prefix on the node and traffic to other subnets going through the gateway.

## Before you start

- Console access to the node (BMC or serial), not only ssh over the interface you will change.
- The node's subnet, prefix and gateway from your network plan (for example `10.20.0.0/24`, gateway `10.20.0.1`).
- One target in the subnet that fails (for example the storage server `10.20.1.10`).

## Steps

1. Ping the failing target.

   ```bash
   ping -c 2 10.20.1.10
   ```

   **Expect:** replies. **If not:** a reply `From <the node's own IP> ... Destination Host Unreachable` means ARP failed on the local link; go to step 2.

2. Ask the kernel which way it would send the packet.

   ```bash
   ip route get 10.20.1.10
   ```

   **Expect:** `via <gateway>` for an address in another subnet. **If not:** no `via` means the node thinks the target is on-link: the mask is too wide. Go to step 3.

3. Compare the node's network address with the target's: IP AND mask.

   **Expect:** different results for addresses in different subnets (`10.20.0.0` and `10.20.1.0` with `/24`). **If not:** with `/16`, `10.20.0.57` and `10.20.1.10` both give `10.20.0.0`, so the node ARPs inside its own VLAN and nobody answers.

4. Set the correct prefix and gateway, and clear the neighbour table.

   ```bash
   ip addr del 10.20.0.57/16 dev eth0
   ip addr add 10.20.0.57/24 dev eth0
   ip route replace default via 10.20.0.1
   ip neigh flush dev eth0
   ```

   **Expect:** no errors. **If not:** check the interface name and the address you are deleting with `ip addr`.

5. Check the route again.

   ```bash
   ip route get 10.20.1.10
   ```

   **Expect:** `10.20.1.10 via 10.20.0.1 dev eth0 src 10.20.0.57`. **If not:** the gateway is wrong or the router has no route to the target subnet.

6. Put the same prefix into the node's persistent network config.

   **Expect:** after a reboot, step 5 still shows `via 10.20.0.1`. **If not:** the old `/16` came back from the saved config.

## Tips and tricks

- `Destination Host Unreachable` from your own address is local ARP failure, not the remote host refusing you.
- A node that reaches `slurmctld` has only proved it can reach its own subnet.
- Generate network config per subnet; a copied config brings its mask, gateway and VLAN with it.
- The private ranges are `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`.

## Warnings

> [!WARNING]
> Changing the address or prefix of the interface you are logged in through can cut your own session. Use the console.

- `ip addr` and `ip route` changes are live only; they are lost at reboot unless saved in the node's config.

## If it fails

| What you see | Likely cause | Fix |
|---|---|---|
| `Destination Host Unreachable` from the node's own IP | ARP got no answer on the local link | Check the mask (step 2-3) |
| `ip route get` shows no `via` for another subnet | Mask too wide | Set the correct prefix (step 4) |
| Neighbours work, other subnets fail | Target is in another VLAN; broadcasts stay inside a VLAN | Route through the gateway |
| Fixed, then broken after reboot | Old prefix in the persistent config | Step 6 |

## Roll back

Re-add the previous address and prefix from the console (`ip addr add <old address>/<old prefix> dev eth0`). **Don't:** change the prefix over ssh on the same interface.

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
