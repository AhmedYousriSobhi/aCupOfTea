
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/libraries-frameworks-containers/">Libraries, Frameworks &amp; Containers</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/libraries-frameworks-containers/101-containers">📍 Find in the palace</a></nav>

# 101 - Containers

<!-- related-block -->
<div class="reading-time">Concept · 9 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/containers">containers</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [Kubernetes in Five Nouns, Explained Like You Just Inherited the Cluster](/fields/devops/kubernetes/kubernetes-in-five-nouns.md), [Singularity](/fields/libraries-frameworks-containers/101-singularity.md)

</div>


You mean Docker?!! NOO!! Docker made containers easy, and famous, but the idea was sitting in the Linux kernel years before. By the end of this page you'll have built one yourself, as an ordinary user, and Docker won't be running it.

Start with a small experiment. Ask your machine for its kernel version, then ask a container:

```bash
# the kernel of this machine (Ubuntu 26.04)
uname -r
# 7.0.0-48-generic

# the kernel of a busybox container on it
docker run --rm busybox uname -r
# 7.0.0-48-generic
```

Same version, to the last digit. And if you look for a kernel inside the container, there's none: it doesn't even have a `/boot` folder. Whatever a container is, it isn't a small computer.

## The one program that isn't like the others

When a machine starts, the firmware checks the hardware and hands over to the bootloader, and the bootloader loads one special program: the **kernel**. It talks to the hardware, decides which process runs next, and hands out memory, disk and network. It stays in charge until the power goes.

Everything else is a guest: your shell, your browser, your training script. They live in **user space**, and the kernel lives in **kernel space**, a part of memory they can't touch. When a program wants to open a file or send a packet, it can't do it alone. It has to ask, with a **system call**.

| | Kernel space | User space |
|-|-|-|
| Who lives there | The kernel | Every other program |
| Reaches the hardware | Directly | Only by asking the kernel |
| If it goes wrong | The machine goes with it | One process dies |

<details>
<summary>The whole start-up, step by step</summary>

1. **Power on.** The [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") starts the firmware (BIOS or UEFI), which tests the hardware: the Power-On Self-Test.
2. **Hardware.** The firmware sets up memory, disks, keyboard and the rest.
3. **Boot device.** It picks the disk or USB stick to start from, following its settings.
4. **Bootloader.** It runs the bootloader found there, which loads the kernel into memory.
5. **Kernel.** The kernel sets up its drivers, file systems and network.
6. **User space.** It starts the first process, which starts the system services.
7. **Login.** You get a prompt or a desktop, and the guests move in.

</details>

Keep that picture: one kernel, many guests, and every wish goes through the kernel. There are two ways to give a guest the feeling of being alone.

## Fake the machine, or fake the view

![Two stacks side by side. On the left a virtual machine: your program, libraries, a guest kernel, a hypervisor. On the right a container: your program, libraries, and directly below them the host kernel, which other processes share.](images/vm-vs-container.svg)

**Fake the machine.** A **hypervisor** is a program that imitates hardware: a disk, a network card, a CPU. A second kernel boots on that imitation and never learns the truth. That's a **virtual machine**. When the hypervisor runs straight on the hardware, with no operating system under it, it's called *bare metal*.

**Fake the view.** Leave the one real kernel where it is, and let it answer some processes differently. Ask "who else is running?" and it lists only your own family. Ask "what's my host name?" and it gives you a private one. That's a **container**.

So a virtual machine pays for a second kernel, and a container pays almost nothing. The price is elsewhere, and we'll get to it.

First, how does a kernel lie so convincingly?

## Namespaces: what a process can see

Say you and a friend both have a sister named Sue. As long as you talk at home, "Sue" is enough. The family is the *namespace*: the same name, two families, no confusion. ([Not my example](https://stackoverflow.com/a/991103), but I haven't found a better one.)

The Linux kernel does that with its own resources. Here is a container with one job, seen from both sides:

```bash
# start it, with a host name of its own
docker run -d --rm --name teacup --hostname teacup busybox sleep 600

# from the inside: who is running?
docker exec teacup ps
```

```text
PID   USER     TIME  COMMAND
    1 root      0:00 sleep 600
    7 root      0:00 ps
```

Two processes, and `sleep` is number 1, the king of a very small country. On the machine outside there were 638 processes at that moment, and the same `sleep` was number 1729654.

![One process, sleep 600, seen from two sides: process number 1 inside the container, where there are two processes, and number 1729654 on the machine, where there are 638](images/containers-two-numbers.svg)

Neither side is wrong. It's one process with two numbers, because it sits in its own **PID namespace**. There's a namespace for each kind of thing a process can see:

| Namespace | What becomes private |
|-|-|
| `pid` | The list of processes |
| `mnt` | The mounted file systems, and so the files |
| `net` | Network cards, addresses and ports |
| `uts` | The host name |
| `ipc` | Shared memory and message queues between processes |
| `cgroup` | The view of the limits (the next section) |
| `time` | The clocks that count since boot |
| `user` | User numbers: who counts as root |

You can check who shares what. Two processes with the same number are in the same namespace:

```bash
# the host name namespace: the container's, then mine
docker exec teacup readlink /proc/1/ns/uts    # uts:[4026533970]
readlink /proc/self/ns/uts                    # uts:[4026531838]

# the user namespace: the container's, then mine
docker exec teacup readlink /proc/1/ns/user   # user:[4026531837]
readlink /proc/self/ns/user                   # user:[4026531837]
```

The first pair differs, as promised. The second pair is the same, and that deserves a pause.

<details class="callout tip hint ari">
<summary>Ari's rule: root in a container is root, until you've checked</summary>

By default Docker gives a container new namespaces of nearly every kind, except `user`. So user 0 inside is user 0 outside, held back only by the other walls. Run your program as an ordinary user whenever you can, or look into Docker's rootless mode and user namespace remapping.

</details>

So a process can be made to see very little. It can still eat everything.

## Cgroups: what a process can use

A namespace hides the other guests; it doesn't stop one of them from emptying the fridge. That's the job of **cgroups**, short for *control groups*: put some processes in a group, and give the group a budget.

The two get mixed up all the time, so in one line each: **namespaces limit what you see, cgroups limit what you use.** They're separate features of the kernel, and a container uses both.

Docker's options for memory and CPU are cgroup settings. You can read them from inside:

```bash
# 64 MB of memory, half a CPU, at most 20 processes
docker run --rm --memory 64m --cpus 0.5 --pids-limit 20 busybox \
  sh -c 'cd /sys/fs/cgroup; cat memory.max cpu.max pids.max'
# 67108864        bytes, which is 64 MB
# 50000 100000    50 ms of CPU time in every 100 ms
# 20              processes
```

And the budget is real. Give a container 32 MB and a program that never stops collecting:

```bash
# tail keeps the "last line" of an endless file in memory
docker run --rm --memory 32m --memory-swap 32m busybox tail /dev/zero
# show how it ended
echo $?
# 137
```

137 is 128 + 9, and 9 is the signal nobody survives. The kernel killed it, and the rest of the machine never noticed. The full story, with gentler tools than killing, is in [cgroup v2 memory control](/fields/system-administration/linux-memory-pressure/cgroup-v2-memory-control.md).

One feature for the eyes, one for the appetite. That's enough to build with.

## Build one yourself

A container needs files, a private view and a budget. We'll borrow the files from an image, because typing them would take a while:

```bash
# a folder that will become the container's whole world
mkdir -p teabox/proc

# copy the files of the busybox image into it (4.3 MB)
docker run --rm busybox tar -c bin etc home lib lib64 tmp usr var \
  | tar -x -C teabox
```

Docker's part ends here. `unshare` is an ordinary Linux command that starts a program in new namespaces:

```bash
# --user --map-root-user  I'm root in there, and only in there
# --pid --fork            its own list of processes
# --uts --mount           its own host name and file systems
# --root, --mount-proc    teabox becomes /, with a fresh /proc
unshare --user --map-root-user --pid --fork --uts --mount \
  --root="$PWD/teabox" --mount-proc=/proc /bin/sh
```

You're in. Look around:

```bash
# rename the machine, or so it thinks
hostname teabox
hostname
# teabox

# who is running?
ps
# PID   USER     TIME  COMMAND
#     1 root      0:00 /bin/sh
#     4 root      0:00 ps

# and the kernel?
uname -r
# 7.0.0-48-generic
```

Process number 1, root, a host name of its own and files of its own. No `sudo`, no Docker service, no download manager. Type `exit` and ask for the host name again: your machine kept its real one.

If it answers `Operation not permitted`, your distribution doesn't let ordinary users create user namespaces. Some do that on purpose, for safety.

The budget is missing. On a system with systemd you can add that by hand as well:

```bash
# run a program in a group of its own, with 32 MB and no swap
systemd-run --user --scope -p MemoryMax=32M -p MemorySwapMax=0 \
  python3 -c 'x = bytearray(100_000_000); print("fits")'
# Killed
```

Without the limit the same line prints `fits`. With it, the exit code is 137, the same ending Docker gave us.

That's the whole trick, and it stacks up like this:

![A shell on the one kernel, wrapped in three layers: its own files from the teabox folder, a private view made of namespaces with process number 1 and host name teabox, and a cgroup budget of at most 32 MB. The kernel below, 7.0.0-48-generic, is the machine's own](images/containers-sc-build.svg ':class=scrolly')

1. An ordinary process on the kernel that is already running. No wall around it yet.
2. `--root` gives it files of its own: the `teabox` folder becomes `/`.
3. Namespaces give it a private view: it's process 1, on a machine called `teabox`.
4. A cgroup gives it a budget: 32 MB, and not a byte more.
5. Underneath, nothing changed. Ask for the kernel and it's still the machine's own.

So if it's that simple, what did everybody get so excited about?

## From a kernel feature to a whole industry

| When | What | What it added |
|-|-|-|
| 2008, Linux 2.6.24 | Cgroups join the kernel | Budgets for groups of processes |
| 2008 | LXC, Linux Containers | Namespaces and cgroups in one tool |
| 2013 | Docker | Images: pack it once, run it anywhere |
| 2014 | Kubernetes | Many containers on many machines |

LXC already gave you a light virtual environment without a second kernel, and early Docker was built directly on top of it. Docker's own idea was the part we cheated on: where the files come from.

An **image** holds the files and programs of an operating system, without its kernel. That's why an "Ubuntu container" runs happily on Red Hat: Ubuntu's files, Red Hat's kernel. The combination works because programs talk to the kernel through system calls, and Linux keeps those stable.

You now know every step of `docker run`:

1. If the image isn't on the machine, download it, together with the layers it's built on.
2. Create the namespaces and the cgroup.
3. Make the image's files the container's `/`.
4. Start the main process. The container is alive.
5. When that process ends, so does the container.

The commands are in [101 - Docker](/fields/libraries-frameworks-containers/101-docker.md), and who carries out each step is in [101 - containerd](/fields/libraries-frameworks-containers/101-containerd.md).

That leaves the price we put off.

## One kernel, shared by everybody

Every container on a machine talks to the same kernel. A mistake in that kernel is a hole in every wall at once: a program that exploits it can get out of its container, onto the machine, and from there into all the others. For your own code that's a fair deal. For code from strangers, it may not be.

One answer is to put something in between. [gVisor](https://github.com/google/gvisor), from Google, is a kernel written as an ordinary program. It answers the container's system calls itself and passes only a limited set on to the real one:

![gVisor's layers: the application makes system calls to gVisor, an independent kernel, which makes limited system calls to the host kernel, which talks to the hardware](images/gvisor-layers.webp ':size=371x254')

The other answer is older: give the stranger a virtual machine, with a kernel of its own to break. Containers didn't replace virtual machines. Rent a machine in a cloud, and your containers are usually running inside one.

## References

- The manual pages: `man 7 namespaces`, `man 7 cgroups`, `man unshare`
- [User space](https://www.linfo.org/user_space.html) and [kernel space](https://www.linfo.org/kernel_space.html), from [The Linux Information Project](https://www.linfo.org/index.html)
- [Demystifying Containers 101](https://www.freecodecamp.org/news/demystifying-containers-101-a-deep-dive-into-container-technology-for-beginners-d7b60d8511c1/), freeCodeCamp, on virtual machines and containers
- [Architecting Containers Part 1: Why Understanding User Space vs. Kernel Space Matters](https://www.redhat.com/en/blog/architecting-containers-part-1-why-understanding-user-space-vs-kernel-space-matters), Scott McCarty, Red Hat, 2015
- [Deep dive into Linux namespaces](https://www.linkedin.com/pulse/deep-dive-linux-namespaces-understanding-container-isolation-patil-1f/)
- What a namespace is in programming: [jwl](https://stackoverflow.com/a/991103) and [mikej](https://stackoverflow.com/a/991060) on Stack Overflow
- [IBM's video on containerization](https://www.youtube.com/watch?v=0qotVMX-J5s)
- Everything on this page was run on Ubuntu 26.04 (Linux 7.0) with Docker 29.9.2 and util-linux 2.41.3, except gVisor.

<!-- related-block -->
<div class="see-also">

**See also**

- [101 - containerd](/fields/libraries-frameworks-containers/101-containerd.md) — What containerd is and who really runs your containers: dockerd, containerd, the shim and runc, why Kubernetes skips Docker, and images it cannot see.
- [101 - Docker](/fields/libraries-frameworks-containers/101-docker.md) — Docker from the first container to the first repair: containers vs virtual machines, images, daily commands, installing, checking for vulnerabilities, and GPUs.
- [Booked Is Not Busy: GPU Allocation vs Utilization](/fields/devops/kubernetes/gpu-allocation-vs-utilization.md) — The scheduler knows who has booked the GPUs, not whether they’re busy, so use kubectl for the first question and DCGM-style telemetry for the second.
- [Broken Pods: A Rogues' Gallery (and the One Command That Catches Them All)](/fields/devops/kubernetes/broken-pods-rogues-gallery.md) — How to recognise CrashLoop, OOMKilled, ImagePull and Pending pods by reading status, events and previous logs.
- [Build a Two-Node Kubernetes Lab on Your Laptop (and Survive the DNS Pothole)](/fields/devops/kubernetes/build-a-two-node-k3s-lab.md) — Build a two-VM Kubernetes lab on your laptop with Vagrant, libvirt and k3s, and dodge the DNS and network potholes.
- [Fake GPUs in Kubernetes: Learn GPU Scheduling Without Owning a GPU](/fields/devops/kubernetes/fake-gpus-in-kubernetes.md) — Patch a node with a fake nvidia.com/gpu counter to learn GPU scheduling without owning a GPU.
- [The Cluster That Passed Every Test Except the One That Mattered](/fields/devops/kubernetes/nvidia-cluster-readiness-engine.md) — Even when traditional monitoring tools show all GPUs and networks operating normally, subtle bottlenecks—like a single slow GPU or a degraded network link—can silently drag down the performance of an
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [101 - containerd](/fields/libraries-frameworks-containers/101-containerd.md) — What containerd is and who really runs your containers: dockerd, containerd, the shim and runc, why Kubernetes skips Docker, and images it cannot see.
- [101 - Docker](/fields/libraries-frameworks-containers/101-docker.md) — Docker from the first container to the first repair: containers vs virtual machines, images, daily commands, installing, checking for vulnerabilities, and GPUs.
- [The Kubernetes Journey: From Inheriting a Cluster to Running an 8-GPU Job](/fields/devops/kubernetes/kubernetes-journey.md) — A field told as a role, why Kubernetes lands on you before you chose it, the stages from the five nouns through reading sick pods, access and GPUs to a job's whole life, and where the work branches.
- [The Systems Programmer's Journey: From np.zeros to the Machine Underneath](/programming/operating-system/systems-programmer-journey.md) — A field told as a role, from one line of Python through memory, zeroed pages, bugs, core pinning and GPU access patterns to memory pressure and containers, and where the work branches.

</div>
