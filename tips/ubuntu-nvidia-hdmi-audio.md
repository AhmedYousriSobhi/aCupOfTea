<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tips/">Tips</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=tips/ubuntu-nvidia-hdmi-audio">📍 Find in the palace</a></nav>

# HDMI Audio Gone on an NVIDIA Workstation: One udev Rule

<!-- related-block -->
<div class="reading-time">Guide · 2 min read · Updated 11 Dec 2026</div>


> A tip, and a real file. The rule below is in `/lib/udev/rules.d/71-nvidia.rules` on an Ubuntu 26.04 workstation with the 580 driver, shipped by the package `nvidia-kernel-common-580`. The audio fix itself was not re-tested for this page.

The monitor shows the desktop, the sound settings list the HDMI output, and nothing plays. On machines with an NVIDIA card, a common cause is the card's own audio function going to sleep.

## The rule that puts it to sleep

The NVIDIA driver package ships udev rules that turn on runtime power management for parts of the [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes."). One of them matches the card's **audio function** (PCI vendor `0x10de` is NVIDIA, class `0x040300` is an HD Audio device) and sets its power control to `auto`, so the kernel may suspend it when idle:

```text
ACTION=="add", SUBSYSTEM=="pci", ATTR{vendor}=="0x10de", ATTR{class}=="0x040300", TEST=="power/control", ATTR{power/control}="auto"
```

If the HDMI audio never comes back from that sleep, the sound disappears. The fix in the original note was to comment out that line.

## Switch it off without editing the packaged file

Editing `/lib/udev/rules.d/71-nvidia.rules` works until the next driver update replaces the file. udev reads a same-named file in `/etc/udev/rules.d/` **instead of** the one under `/lib` or `/usr/lib` ([udev(7)](https://man7.org/linux/man-pages/man7/udev.7.html)), so make your own copy and comment the line there:

```bash
sudo cp /lib/udev/rules.d/71-nvidia.rules /etc/udev/rules.d/71-nvidia.rules
sudo vi /etc/udev/rules.d/71-nvidia.rules        # comment the line above with a leading #
sudo udevadm control --reload
sudo reboot                                      # the rule acts when the device is added at boot
```

Check what is in force after the reboot: `cat /sys/bus/pci/devices/*/power/control` lists `on` or `auto` per device.

> [!NOTE]
> The original note had the rule with curly quotes (“add”). udev needs straight quotes (`"add"`); a line pasted with curly ones would not match anything. And your copy in `/etc` now hides any fix NVIDIA ships in that file later: compare the two after driver upgrades.

## References

- [udev(7): rules files, and /etc overriding the same name in /usr/lib](https://man7.org/linux/man-pages/man7/udev.7.html)
- [udevadm(8): `control --reload`](https://man7.org/linux/man-pages/man8/udevadm.8.html)
- [Linux kernel docs: runtime power management, `power/control`](https://docs.kernel.org/power/runtime_pm.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [101 - Nvidia-smi](/fields/libraries-frameworks-containers/101-nvidia-smi.md) — How to read nvidia-smi output to monitor GPU usage, covering what the tool is, where to get it, and the GPU state and processes tables.

</div>
