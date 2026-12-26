
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/libraries-frameworks-containers/">Libraries, Frameworks &amp; Containers</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/libraries-frameworks-containers/101-containerd">📍 Find in the palace</a></nav>

# 101 - containerd

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 7 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/containers">containers</a></div>


Start a container and then go looking for it, the old-fashioned way, in the list of processes:

```bash
# a container that does nothing but sleep, under the name tea
docker run -d --rm --name tea busybox sleep 300

# ask Docker for its process number on this machine
P=$(docker inspect -f '{{.State.Pid}}' tea)

# show that process and its parent (ppid = parent's process number)
ps -o pid,ppid,args -p "$P,$(ps -o ppid= -p "$P" | tr -d ' ')"
```

```text
    PID    PPID COMMAND
1668938       1 /usr/bin/containerd-shim-runc-v2 -namespace moby -id 919444fb…
1668960 1668938 sleep 300
```

There's your `sleep`. Its parent is something called `containerd-shim-runc-v2`, and the parent of *that* is process 1, the system itself. Docker, who took the order and will take the credit, isn't in the family at all.

So who runs your containers? On most machines the answer is **containerd**.

## Four workers and one of them is always missing

Starting a container is two very different jobs. One is long and dull: download the image, unpack its layers, keep track of what is running. The other takes a moment and needs the kernel: create the namespaces, set the limits, start the program. Different jobs, different programs.

**containerd** has the long job. It's a service that fetches and stores images, starts containers and watches over them. Its own README says it's meant to be built into a larger system rather than used directly by people, which explains why you can use it for years without being introduced.

**runc** has the short one. It sets up the namespaces and cgroups, starts your program inside, and exits. While my `sleep 300` was running, I counted the `runc` processes on the machine. Zero.

That leaves a gap. If runc is gone, who holds the container's output, and who notices how it ended? That's the **shim**: one small process per container, staying as long as the container does. Remove the container, and its shim disappears too.

**dockerd**, the Docker service, sits on top. It offers what containerd leaves out, such as building images, Docker's networks and the friendly command line.

Follow one order down the line, and watch who stays:

![docker run passes the order to dockerd, which passes it to containerd. containerd starts a shim, the shim calls runc, and runc starts sleep 300 and exits. The shim stays as the parent of sleep, and its own parent is process 1](images/containerd-sc-chain.svg ':class=scrolly')

1. You type `docker run`. The order goes to `dockerd`, and from there to `containerd`.
2. containerd starts a shim, one for this container alone.
3. The shim calls `runc`, which sets up the walls and starts `sleep 300`.
4. `runc` has nothing left to do and exits. That's the missing worker.
5. The shim stays with `sleep`, and its own parent is process 1. That's the family from the top of the page.

<details class="callout note hint">
<summary>Quick hint: What are namespaces and cgroups?</summary>

Two features of the Linux kernel. Namespaces decide what a process can see: which files, which other processes, which network. Cgroups decide how much it can use. A container is an ordinary process with both applied, and [101 - Containers](/fields/libraries-frameworks-containers/101-containers.md) builds one up from there.

</details>

It looks like a lot of staff for one `sleep`. The arrangement pays off the day somebody restarts something.

## Restart the manager, keep the shop open

Look again at the shim's parent: process 1. Not containerd. If containerd stops, the shim isn't its child and doesn't have to go down with it. The service file agrees:

```bash
# how does systemd stop this service?
systemctl show containerd -p KillMode
# KillMode=process   (stop the main process, leave the others alone)
```

So containerd can go away while containers keep running. That's the promise, and it's easy to check. I started a second, private containerd (not the one under my Docker), gave it a container that writes a counter to a file, and killed the manager:

```text
# running, and counting
TASK    PID    STATUS
tea     177    RUNNING          counter: 3

# containerd killed; three seconds later nobody answers ctr
sh -c i=0; while ...            counter: 6

# containerd started again: it finds its container, same process
TASK    PID    STATUS
tea     177    RUNNING          counter: 6
```

The shop stayed open. The new manager walked in, found the shim still at its post, and took over the books.

Docker is less relaxed. By default, stopping the Docker service stops its containers as well. The setting that changes this is called [live restore](https://docs.docker.com/engine/daemon/live-restore/).

There was another reader of that design, with bigger plans than restarts.

## Kubernetes cut out the middleman

Kubernetes needs images pulled and containers started. It never needed Docker's builds, networks or command line. For years it talked to Docker anyway, which talked to containerd, which did the work.

Then it learned to talk to the runtime directly, through an agreed set of calls named **[CRI](/references/glossary?id=cri "Container Runtime Interface: The set of calls Kubernetes uses to ask a runtime for images and containers.")**, the Container Runtime Interface. The old Docker adapter, *dockershim*, was removed in Kubernetes 1.24. The headlines said Kubernetes was dropping Docker, and people worried about their images.

They needn't have. An image is not a Docker thing. It follows a standard called **[OCI](/references/glossary?id=oci "Open Container Initiative: The open standards for container images and for running them, so that an image built with one tool runs in another.")**, and you can open one and look:

```bash
# unpack the list of an image's contents, without running it
docker save busybox | tar -t
# blobs/sha256/13397eb3…    the layers and settings, named by checksum
# index.json                where to start reading
# oci-layout                "this folder follows the OCI standard"
```

Docker builds it, containerd runs it, and neither has to know about the other. Which is lovely, until both live on the same machine.

## "But the image is right there!"

You build an image on a Kubernetes node with Docker. `docker images` shows it. The pod says `ErrImageNeverPull`, or goes off to a registry looking for an image that is sitting on the same disk.

containerd keeps its customers apart, in what it also calls *namespaces* (no relation to the kernel's; naming things is hard). Docker's containers are in `moby`: you can see it in the `ps` output at the top, `-namespace moby`. Kubernetes looks in `k8s.io`, and only there.

So hand the image over:

```bash
# export it from Docker, import it where Kubernetes looks
docker save my-app:1.0 | sudo ctr -n k8s.io images import -

# check that it arrived
sudo ctr -n k8s.io images ls | grep my-app
```

Here is the same image before and after, asked for through `crictl`, the tool that sees what Kubernetes sees:

```text
# before the import: on this disk, but only on Docker's shelf
creating container: failed to resolve image "docker.io/library/my-app:1.0": not found

# after the import
IMAGE                         TAG       IMAGE ID          SIZE
docker.io/library/my-app      1.0       62fb3ecf4ae7b     4.68MB
```

That's fine for a lab. With more than one node, push it to a registry, or you'll be doing this on every machine.

![One containerd with two shelves. Docker's image my-app:1.0 sits on the shelf moby. Kubernetes looks on the shelf k8s.io and finds nothing until the image is saved from one and imported into the other](images/containerd-sc-shelves.svg ':class=scrolly')

1. Docker puts `my-app:1.0` on its own shelf, `moby`.
2. Kubernetes looks at the shelf `k8s.io`, finds nothing, and reports `ErrImageNeverPull`. Same disk, wrong shelf.
3. `docker save` takes a copy, `ctr` puts it on the other shelf, and Kubernetes can find it.

<details class="callout tip hint ari">
<summary>Ari's rule: before "it's missing", ask "missing from where?"</summary>

With `ctr`, no `-n` means the namespace called `default`, which neither Docker nor Kubernetes uses. An empty list there says nothing about the machine. Name the namespace, then believe the answer.

</details>

You've now met `ctr`, and it comes with a warning label.

## Four commands that look alike

| Command | Made for | Talks to | Use it when |
|-|-|-|-|
| `docker` | People | Docker | You build and run containers on your own machine |
| `nerdctl` | People | containerd | You want Docker's commands without Docker |
| `crictl` | Debugging a Kubernetes node | Any CRI runtime | A pod misbehaves and `kubectl` can't tell you why |
| `ctr` | Debugging containerd itself | containerd | You need to see or move something by hand |

`ctr` is installed with containerd, so it's always the one within reach. The containerd documentation calls it a debugging tool only, and that's the right way to treat it. On a Kubernetes node, start with `crictl`:

```bash
# the containers the kubelet knows about, stopped ones too
sudo crictl ps -a
# the output of one of them
sudo crictl logs <container-id>
# the images Kubernetes can use on this node
sudo crictl images
```

If `crictl` answers `unknown service runtime.v1.ImageService`, containerd is running but its Kubernetes side isn't. Docker's own package, `containerd.io`, installs it like that:

```bash
# is the part Kubernetes talks to switched off?
grep disabled_plugins /etc/containerd/config.toml
# disabled_plugins = ["cri"]
```

Docker doesn't need it, so on a Docker machine all is well. On a machine that should become a Kubernetes node, take `"cri"` out of that list and restart containerd.

On a normal installation, `ctr` and `crictl` need root, and for a good reason. Whoever can give orders to containerd can start a container that owns the machine.

## Is it there, and is it well?

```bash
# is the service running?
systemctl is-active containerd
# which version?
containerd --version
# what did it say recently?
journalctl -u containerd --since "10 minutes ago"
```

If containers won't start on a node, that last line is a better first stop than Docker's log or the pod's events. The one who does the work usually knows what went wrong.

And your `sleep`? It has a few seconds left, a shim beside it, and still no idea that Docker exists.

## References

- containerd: [https://github.com/containerd/containerd](https://github.com/containerd/containerd)
- Its namespaces: [https://github.com/containerd/containerd/blob/main/docs/namespaces.md](https://github.com/containerd/containerd/blob/main/docs/namespaces.md)
- The shim and the engine: [https://github.com/containerd/containerd/blob/main/docs/runtime-v2.md](https://github.com/containerd/containerd/blob/main/docs/runtime-v2.md)
- `ctr`, `nerdctl` and `crictl` compared: [https://github.com/containerd/containerd/blob/main/docs/getting-started.md](https://github.com/containerd/containerd/blob/main/docs/getting-started.md)
- Container runtimes in Kubernetes: [https://kubernetes.io/docs/setup/production-environment/container-runtimes/](https://kubernetes.io/docs/setup/production-environment/container-runtimes/)
- The process list, the image listing and the service settings come from Docker 29.9.2 with containerd 2.4.2 on Ubuntu 26.04. The restart, `ctr`, `crictl` 1.38.0 and `nerdctl` 2.4.4 were tried on a private containerd 2.4.2 on the same machine, started as an ordinary user, with a pod created through `crictl`. No Kubernetes was involved, so `ErrImageNeverPull` comes from the documentation.

<!-- related-block -->
<div class="see-also">

**See also**

- [101 - Docker](/fields/libraries-frameworks-containers/101-docker.md) — Docker from the first container to the first repair: containers vs virtual machines, images, daily commands, installing, checking for vulnerabilities, and GPUs.
- [Containers 101](/fields/libraries-frameworks-containers/101-containers.md) — Containers from the ground up: the kernel they share, namespaces (what a process sees), cgroups (what it may use), and one built by hand without Docker.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [101 - Docker](/fields/libraries-frameworks-containers/101-docker.md) — Docker from the first container to the first repair: containers vs virtual machines, images, daily commands, installing, checking for vulnerabilities, and GPUs.
- [Containers 101](/fields/libraries-frameworks-containers/101-containers.md) — Containers from the ground up: the kernel they share, namespaces (what a process sees), cgroups (what it may use), and one built by hand without Docker.
- [Glossary](/references/glossary.md) — Short definitions of the acronyms used across the pages (GPU, MPI, NUMA, RDMA, QoS and more), each with a pointer to the page that explains it properly.

</div>
