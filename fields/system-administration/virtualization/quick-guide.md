---
id: vagrant-libvirt-quick
title: "Run Checks in a Throwaway Vagrant VM and Leave the Host Clean"
sidebar_label: "Quick guide: throwaway VMs"
summary: "Quick guide: install KVM, libvirt and Vagrant with the libvirt plugin, then run checks in a VM that is destroyed afterwards, saving and restoring the vagrant-libvirt network."
level: beginner
type: [guide, reference]
domains: [system-administration, devops]
tags: [hpc, quick]
relations:
  related: [vagrant-libvirt-throwaway-vms]
---
# Run Checks in a Throwaway Vagrant VM and Leave the Host Clean

> **Quick guide for** [The Network That Left With the Test VM](/fields/system-administration/virtualization/virtual-machines.md).
> You will end with a VM that comes up, runs a script as root, is destroyed, and leaves the host as it was.

## Before you start

- An Ubuntu host with `sudo`, and a cached box (`vagrant box list`).
- A new, empty folder for the test.
- A `checks.sh` that prints real output.

## Steps

1. Check KVM and your group.

   ```bash
   kvm-ok
   id -nG
   ```

   **Expect:** `KVM acceleration can be used`, and `libvirt` in your groups. **If not:** `sudo adduser $USER libvirt`, then log in again.

2. Install the stack once.

   ```bash
   sudo apt install -y libvirt-daemon-system libvirt-clients bridge-utils virt-manager libvirt-dev qemu-kvm
   vagrant plugin install vagrant-libvirt
   ```

   **Expect:** `vagrant plugin list` shows `vagrant-libvirt`.

3. Write a Vagrantfile with no synced folder and a clear prefix.

   ```ruby
   config.vm.synced_folder ".", "/vagrant", disabled: true
   config.vm.provider :libvirt do |lv|
     lv.default_prefix = "permtest-"
   end
   ```

4. Record the host and save the network.

   ```bash
   virsh -c qemu:///system list --all > host-before.txt
   virsh -c qemu:///system net-list --all >> host-before.txt
   virsh -c qemu:///system net-dumpxml vagrant-libvirt > vagrant-libvirt-net.xml
   ```

   **Expect:** the XML file is not empty.

5. Run with the cleanup in a `trap`.

   ```bash
   cleanup() {
     vagrant destroy -f
     virsh -c qemu:///system net-info vagrant-libvirt >/dev/null 2>&1 \
       || virsh -c qemu:///system net-define vagrant-libvirt-net.xml
   }
   trap cleanup EXIT
   vagrant up --provider=libvirt && vagrant ssh -c "sudo bash -s" < checks.sh
   ```

   **Expect:** your checks' output, then `Removing domain...`. **If not:** read `vagrant up` output before rerunning.

6. Compare the host.

   ```bash
   virsh -c qemu:///system list --all > host-after.txt
   virsh -c qemu:///system net-list --all >> host-after.txt
   diff host-before.txt host-after.txt
   ```

   **Expect:** no difference. **If not:** a network missing means step 5's restore did not run.

## Tips and tricks

- The `N: Download is performed unsandboxed as root` line when installing a `.deb` is a notice: `chmod a+r` the file to silence it.
- rsync synced folders go host to guest only; `vagrant rsync-auto` watches the host.
- `[fog][WARNING] Unrecognized arguments: libvirt_ip_command` was harmless in the tested run.

## Warnings

> [!WARNING]
> `vagrant destroy` removed a pre-existing, shared `vagrant-libvirt` network on the tested host without saying so. Save it before every run.

- If the network was inactive before, stop it again afterwards (`virsh net-destroy vagrant-libvirt` stops it, it does not delete it).

## If it fails

| What you see | Likely cause | Fix |
|---|---|---|
| `net-info` fails after the run | Destroy removed the network | `virsh net-define vagrant-libvirt-net.xml` |
| Permission errors from libvirt | Not in group `libvirt` yet | Log in again after `adduser` |
| Files changed in the VM vanish | rsync is one-way | Edit on the host |

## Roll back

`vagrant destroy -f` in the test folder, then delete the folder. **Don't:** run tests on a lab VM someone else uses.

**Why it works:** [The Network That Left With the Test VM](/fields/system-administration/virtualization/virtual-machines.md).
