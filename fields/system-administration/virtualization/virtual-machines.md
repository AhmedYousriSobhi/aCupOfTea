<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/virtualization/">Virtualization</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/virtualization/virtual-machines">📍 Find in the palace</a></nav>

# The Network That Left With the Test VM: Vagrant and libvirt for Throwaway Tests

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 5 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a></div>


> This one is not a composite. In December 2026, while testing the [permissions series](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md) for this site, a throwaway VM came up, ran its checks, was destroyed, and took a libvirt network with it. The outputs below are from that run (Ubuntu 26.04 host, libvirt 12.0, Vagrant 2.4.9, vagrant-libvirt 0.12.2).

---

## One clean test run, one missing network

The plan was the cheapest kind of safety: before a page says how Linux behaves, prove it on a VM nobody will miss. Up, run a checks script as root, destroy. The VM came up as a 2-CPU, 2 GiB guest:

```text
==> default:  -- Name:              permtest-default
==> default:  -- Cpus:              2
==> default:  -- Memory:            2048M
==> default:  -- Base box:          cloud-image/ubuntu-26.04
```

The checks passed. Then `vagrant destroy -f` printed two calm lines:

```text
==> default: Removing domain...
==> default: Deleting the machine folder
```

Nothing about networks. Yet afterwards `virsh net-info vagrant-libvirt` found no such network. It had existed before the run, persistent and inactive, shared by every other Vagrant lab on the machine. Here is why the run still ended with the host exactly as it started.

---

## The pieces

**KVM** is the kernel's hypervisor, **libvirt** the service that manages VMs and their networks and disks, **Vagrant** the tool that turns a `Vagrantfile` into a running VM, and the **vagrant-libvirt** plugin is the bridge between the last two.

### Install, step by step (Ubuntu)

1. Check that the [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") supports KVM (needs the `cpu-checker` package):

   ```bash
   # You will need cpu-checker package to be installed
   kvm-ok
   ```

   ```text
   INFO: /dev/kvm exists
   KVM acceleration can be used
   ```

2. Add your user to the `libvirt` group, so you can manage VMs without `sudo`:

   ```bash
   # Make sure the group is created
   getent group libvirt

   # In case the group does not exist
   sudo addgroup libvirt

   sudo adduser $USER libvirt
   ```

   Group membership is read at login: log out and back in (or start a new login shell) before it counts. `id -nG` should list `libvirt`.

3. Install the packages:

   ```bash
   sudo apt install -y libvirt-daemon-system libvirt-clients bridge-utils virt-manager libvirt-dev qemu-kvm
   ```

   (`libvirt-dev` is there because the plugin builds against it.)

4. Install Vagrant. One way is HashiCorp's `.deb` from [https://releases.hashicorp.com/vagrant/2.4.6/](https://releases.hashicorp.com/vagrant/2.4.6/):

   ```bash
   wget https://releases.hashicorp.com/vagrant/2.4.6/vagrant_2.4.6-1_amd64.deb
   sudo apt install ./vagrant_2.4.6-1_amd64.deb
   ```

   You may see this:

   ```text
   N: Download is performed unsandboxed as root as file '/path/vagrant_2.4.6-1_amd64.deb' couldn't be accessed by user '_apt'. - pkgAcquire::Run (13: Permission denied)
   ```

   The `N:` makes it a **notice**, not an error: apt's download user `_apt` couldn't read the file in your home folder, so apt read it as root instead, and the install goes on. To silence it, make the file readable and install again:

   ```bash
   sudo chmod a+r ~/Downloads/vagrant_2.4.6-1_amd64.deb
   sudo apt install ./vagrant_2.4.6-1_amd64.deb
   ```

5. Install the plugin:

   ```bash
   vagrant plugin install vagrant-libvirt
   ```

### A Vagrantfile for a throwaway test

This is the one from the run:

```ruby
Vagrant.configure("2") do |config|
  # Which box (base image) to start from.
  config.vm.box = "cloud-image/ubuntu-26.04"
  # Host name inside the VM.
  config.vm.hostname = "perm-test"
  # Turn off the default shared folder.
  config.vm.synced_folder ".", "/vagrant", disabled: true
  # Settings for the libvirt provider: VM name prefix, memory in MB, CPU count.
  config.vm.provider :libvirt do |lv|
    lv.default_prefix = "permtest-"
    lv.memory = 2048
    lv.cpus = 2
  end
end
```

Two choices worth copying: a `default_prefix` that names the VM after the test (`permtest-default`), so it can never be confused with a real lab VM, and **no synced folder**: the checks script goes in over `vagrant ssh -c "sudo bash -s" < checks.sh`, so nothing on the host is shared with the guest.

### Syncing a folder into a VM: rsync is one-way

When you do want files inside the VM, the rsync type is the simple one:

```ruby
# Share this host folder as /vagrant using rsync (a one-way copy), re-synced
# when files change.
config.vm.synced_folder "~/Workspace/vms/shared", "/vagrant", type: "rsync", rsync__auto: true
```

```bash
# Watch the host folder and copy changes into the VM.
vagrant rsync-auto
```

Know its direction. The rsync synced folder copies **from the host to the guest** only ([Vagrant docs: rsync](https://developer.hashicorp.com/vagrant/docs/synced-folders/rsync)). `vagrant rsync-auto` watches the host folder and pushes changes in; files you change inside the VM are not copied back, and the next sync can overwrite them.

![An rsync synced folder copies one way: edits in the host folder are pushed into the VM's /vagrant by vagrant rsync-auto, but a file changed inside the VM is not copied back, and the next sync overwrites it.](images/rsync-one-way.svg)

*Edit on the host, run in the guest. Anything written in the guest stays in the guest, until the next sync replaces it.*

> [!NOTE]
> Earlier notes called this syncing "between host and VMs". With `type: "rsync"` it is host to guest only; two-way sharing needs a different type ([NFS](/references/glossary?id=nfs "Network File System: One computer keeps the files, and many others use them over the network as if the folder were their own. If that one computer stops, everybody waits."), 9p or virtiofs with vagrant-libvirt).

### Why the network went missing

Vagrant-libvirt gives each VM a management network, by default one called `vagrant-libvirt`, and starts it when a VM needs it. On this host that network already existed from earlier labs. Destroying the throwaway VM left the host without it: the destroy log didn't say so, but `virsh net-info vagrant-libvirt` failed afterwards. The other labs would have found out the next time they came up.

---

## How the run put it back

The runner had planned for exactly this (CLAUDE.md §22 warns about it), with four habits:

![The throwaway test loop. Before: record the host's VMs, networks, pools and boxes, and save the vagrant-libvirt network's definition. Then vagrant up, run the checks as root, and vagrant destroy, with the cleanup in a trap so it runs even if a step fails. After: re-define the network from the saved file if it is gone, stop it again if it was inactive, and diff the host state against the before list.](images/throwaway-vm-loop.svg)

*Record, save, test, destroy, restore, compare. The trap makes the second half run no matter what.*

```bash
virsh -c qemu:///system list --all      > host-before.txt    # 1. record the host
virsh -c qemu:///system net-list --all >> host-before.txt
virsh -c qemu:///system net-dumpxml vagrant-libvirt > vagrant-libvirt-net.xml   # 2. save the network

cleanup() {                                                    # 3. always runs
  vagrant destroy -f
  virsh -c qemu:///system net-info vagrant-libvirt >/dev/null 2>&1 \
    || virsh -c qemu:///system net-define vagrant-libvirt-net.xml
}
trap cleanup EXIT
# Boot the VM, then run checks.sh as root inside it (bash -s reads the script
# from stdin).
vagrant up --provider=libvirt && vagrant ssh -c "sudo bash -s" < checks.sh
```

The run's own report:

```text
destroy exit: 0
Network vagrant-libvirt defined from vagrant-libvirt-net.xml
re-defined vagrant-libvirt network
== host state diff (before vs after)
no difference
```

(4.) The diff of VMs, networks, storage pools and boxes before and after was empty. It also printed a `[fog][WARNING] Unrecognized arguments: libvirt_ip_command` line on every Vagrant command, harmless for this run.

---

## Never again...

- **Save the network before you destroy anything:** `virsh net-dumpxml vagrant-libvirt > saved.xml`.
- **Put cleanup in a `trap`,** so a failed check can't leave a VM running or a network missing.
- **Diff the host before and after.** "Destroy succeeded" is not the same as "the host is as I found it".
- **Name test VMs so they can't be mistaken** (`default_prefix`), and never test on a lab VM someone else uses.
- **Remember rsync's direction:** edit on the host.

**Just the steps:** [quick guide](/fields/system-administration/virtualization/quick-guide.md).

---

## 📜 The Scroll (keep this)

```text
kvm-ok                       -> "KVM acceleration can be used"
sudo adduser $USER libvirt   -> then log in again; id -nG lists libvirt
apt: libvirt-daemon-system libvirt-clients bridge-utils virt-manager libvirt-dev qemu-kvm
vagrant plugin install vagrant-libvirt
"N: Download is performed unsandboxed as root" = a notice; chmod a+r the .deb to silence it
rsync synced folder: host -> guest only (vagrant rsync-auto watches the host)
throwaway: record host, net-dumpxml vagrant-libvirt, trap cleanup, destroy, net-define if gone, diff
```

## References

- [Ubuntu - Libvirt Docs](https://documentation.ubuntu.com/server/how-to/virtualisation/libvirt/)
- [vagrant-libvirt documentation](https://vagrant-libvirt.github.io/vagrant-libvirt/)
- [Vagrant: rsync synced folders (one-way, rsync-auto)](https://developer.hashicorp.com/vagrant/docs/synced-folders/rsync)
- [virsh(1): net-dumpxml, net-define, net-info](https://www.libvirt.org/manpages/virsh.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [A Folder That Remembers the Team: SUID, SGID, Sticky Bits and ACLs](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md) — SUID, SGID and the sticky bit, a shared project folder that keeps every new file writable by the team with SGID and a default ACL, and why root on an NFS client may be nobody on the server.
- [Run Checks in a Throwaway Vagrant VM and Leave the Host Clean](/fields/system-administration/virtualization/quick-guide.md) — Quick guide: install KVM, libvirt and Vagrant with the libvirt plugin, then run checks in a VM that is destroyed afterwards, saving and restoring the vagrant-libvirt network.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Run Checks in a Throwaway Vagrant VM and Leave the Host Clean](/fields/system-administration/virtualization/quick-guide.md) — Quick guide: install KVM, libvirt and Vagrant with the libvirt plugin, then run checks in a VM that is destroyed afterwards, saving and restoring the vagrant-libvirt network.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
