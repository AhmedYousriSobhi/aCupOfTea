
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-ai-clusters/">Slurm for AI Clusters</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-ai-clusters/lab-build-cheatsheet">📍 Find in the palace</a></nav>

# Lab Build Cheatsheet: A Slurm AI Cluster in Containers

<!-- related-block -->
<div class="reading-time">Intermediate · Reference · 8 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/containers">containers</a> <a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> **Part 6 of [Slurm for AI Clusters](/fields/schedulers/slurm-ai-clusters/README.md)**, and the lab behind [Why Is My Job Still Pending?](/fields/schedulers/slurm-pending-jobs/README.md) too. Direct steps, in order, to build the same cluster on one Linux machine: one controller, four [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") nodes, one node with four fake GPUs, and a second small cluster on Slurm 26.05.

> [!NOTE]
> Every command here was run while building the lab for these pages, on an Ubuntu 24.04 host. They're collected from several sessions into one order; the whole sequence was **not** re-run from an empty machine in one go. Lab-only shortcuts (privileged containers, a password in a config file, world-writable directories) are marked. Don't copy them into production.

---

## What you get

| Host | IP | Role |
| --- | --- | --- |
| `head01` | 10.10.0.10 | slurmctld, slurmdbd, MariaDB, login node |
| `cn001`–`cn004` | 10.10.0.11–14 | CPU nodes, partition `cpu`, 2 CPUs each |
| `gpu001` | 10.10.0.21 | partition `gpu`, four fake GPUs (`/dev/nvidia0`–`3`) |
| `s26a`–`s26c` | 10.10.0.31–33 | Slurm 26.05.6 from source; `s26a` also runs slurmctld |

Versions: Slurm 23.11.4 (Ubuntu packages) and 26.05.6, MariaDB 10.11, PyTorch 2.15.0, Enroot v4.2.1 tag, Pyxis v0.24.0, VictoriaMetrics v1.156.0.

---

## 0. The host

You need Docker, `debootstrap`, about 20 GB of free disk (PyTorch alone is 5.3 GB), and cgroup access for systemd in containers. Our host was cgroup v1 (hybrid); the nodes' `cgroup.conf` uses `CgroupPlugin=autodetect`.

```bash
# docker runs the nodes; debootstrap builds a bare Ubuntu filesystem
apt-get install -y docker.io debootstrap
# a private network so the nodes get fixed addresses
docker network create --subnet 10.10.0.0/24 cluster
```

---

## 1. The node image

One Ubuntu 24.04 root filesystem with everything any node needs, imported as a Docker image that boots systemd:

```bash
# download a minimal Ubuntu 24.04 (noble) into /srv/rootfs
debootstrap noble /srv/rootfs http://archive.ubuntu.com/ubuntu
# give the new system the host's /proc and /dev so tools work inside it
mount --bind /proc /srv/rootfs/proc; mount --bind /dev /srv/rootfs/dev
# chroot: run the following as if /srv/rootfs were the whole disk
chroot /srv/rootfs bash -c '
  # package sources: add "universe" and the updates repository
  echo "deb http://archive.ubuntu.com/ubuntu noble main universe
deb http://archive.ubuntu.com/ubuntu noble-updates main universe" > /etc/apt/sources.list
  apt-get update
  # install without questions; the list is systemd + ssh, Slurm, munge, mariadb, tools
  DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    systemd systemd-sysv dbus openssh-server sudo iproute2 python3 python3-venv python3-pip \
    munge slurm-wlm slurmdbd mariadb-server libpam-slurm-adopt libpam-systemd \
    libslurm-dev build-essential curl jq ca-certificates \
    squashfs-tools squashfuse fuse-overlayfs parallel pigz zstd bsdextrautils busybox-static
  # an admin user with passwordless sudo (fine in a throwaway lab)
  useradd -m -s /bin/bash -u 1000 admin
  echo "admin ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/admin
  # start ssh and munge at boot
  systemctl enable ssh munge'
# create admin's .ssh folder, readable only by its owner (-m 700)
install -d -m 700 /srv/rootfs/home/admin/.ssh
cp ~/.ssh/id_ed25519.pub /srv/rootfs/home/admin/.ssh/authorized_keys     # Ansible logs in as admin
# hand the folder to admin
chroot /srv/rootfs chown -R admin:admin /home/admin/.ssh
# unmount before packing the filesystem
umount /srv/rootfs/dev /srv/rootfs/proc

# pack the folder into a Docker image whose first process is systemd (/sbin/init)
tar -C /srv/rootfs -c . | docker import -c 'CMD ["/sbin/init"]' -c 'ENV container=docker' - acot/node:noble-systemd
```

`bsdextrautils` is in the list because Enroot needs `column` for named containers; leaving it out cost us a failed test ([part 3](/fields/schedulers/slurm-ai-clusters/containers-with-pyxis.md#installing-and-the-dependencies-nobody-lists)).

---

## 2. Start the containers

`~/alab/lab.sh`, which starts, stops or rebuilds the six main nodes:

```bash
#!/bin/bash
# lab.sh up | down | reinstall <node>   -- fake cluster: head01, cn001-cn004, gpu001
# IP: a name -> address table (a bash associative array)
declare -A IP=([head01]=10.10.0.10 [cn001]=10.10.0.11 [cn002]=10.10.0.12 [cn003]=10.10.0.13 [cn004]=10.10.0.14 [gpu001]=10.10.0.21)
# start <name>: run one node container; --privileged and the cgroup mounts let systemd run inside
start(){ docker run -d --restart unless-stopped --privileged --ulimit nofile=1024:20000 --name $1 --hostname $1 --network cluster --ip ${IP[$1]} \
  --cgroupns=host -v /sys/fs/cgroup:/sys/fs/cgroup:rw --tmpfs /run --tmpfs /run/lock acot/node:noble-systemd >/dev/null; }
case $1 in      # first argument picks the action
  # up: start every node, wait 8 s, print each one's systemd state
  up) for n in "${!IP[@]}"; do start $n; done; sleep 8
      for n in "${!IP[@]}"; do printf "%s %s\n" $n "$(docker exec $n systemctl is-system-running)"; done | sort ;;
  # down: delete all node containers
  down) docker rm -f "${!IP[@]}" >/dev/null 2>&1 ;;
  # reinstall: throw one node away and start a fresh one (new host keys)
  reinstall) docker rm -f $2 >/dev/null; start $2; sleep 8; echo "$2 reinstalled (new host keys)" ;;
esac
```

```bash
# start all six nodes
~/alab/lab.sh up
```

`--privileged` is a lab shortcut: systemd, cgroups and `mknod` for the fake GPUs need it.

---

## 3. Munge, names and users

```bash
# One munge key for every node (and later the 26.05 nodes)
# 1024 random bytes become the shared secret (every node must hold the same)
dd if=/dev/urandom bs=1 count=1024 of=/tmp/munge.key 2>/dev/null
for n in head01 cn001 cn002 cn003 cn004 gpu001; do
  # copy the key into the node
  docker cp /tmp/munge.key $n:/etc/munge/munge.key
  # munge insists the key is owned by munge and readable only by it
  docker exec $n bash -c 'chown munge:munge /etc/munge/munge.key; chmod 400 /etc/munge/munge.key; systemctl restart munge'
done

# The host resolves the nodes by name (Ansible connects over SSH)
cat >> /etc/hosts <<'EOF'
10.10.0.10 head01
10.10.0.11 cn001
10.10.0.12 cn002
10.10.0.13 cn003
10.10.0.14 cn004
10.10.0.21 gpu001
EOF

# Test users, same UIDs on every node
for n in head01 cn001 cn002 cn003 cn004 gpu001; do
  # same names and same UIDs everywhere, as on a real cluster
  docker exec $n bash -c 'useradd -m -u 2001 laila; useradd -m -u 2002 bob; useradd -m -u 2003 carol'
done
```

We distributed the key with the `munge` role from the [Ansible series](/fields/devops/ansible/README.md); `docker cp` does the same in a lab.

---

## 4. Slurm 23.11 with accounting

The configuration is an Ansible project, `~/slurmlab`, with the inventory groups `head` (head01) and `nodes` (cn001–cn004, gpu001):

```text
~/slurmlab/
├── ansible.cfg          # inventory, remote_user = admin
├── site.yml
└── templates/
    ├── slurm.conf.j2
    ├── slurmdbd.conf.j2
    ├── cgroup.conf.j2
    └── gres.conf.j2
```

`templates/slurm.conf.j2`:

```text
# name of this cluster
ClusterName=lab
# the machine that runs the controller (slurmctld)
SlurmctldHost=head01
# the Linux user the Slurm daemons run as
SlurmUser=slurm
# daemons prove who they are with munge
AuthType=auth/munge
# no default MPI launch mode
MpiDefault=none
# track a job's processes with cgroups
ProctrackType=proctrack/cgroup
# confine each task with cgroups
TaskPlugin=task/cgroup
# create an extra step at job start that holds processes started outside srun
PrologFlags=contain
# measure job resource use through cgroups
JobAcctGatherType=jobacct_gather/cgroup
# schedule individual cores, memory and GPUs
SelectType=select/cons_tres
# cores and memory are the things that get allocated
SelectTypeParameters=CR_Core_Memory
# a node that went down comes back to service when it registers again
ReturnToService=2
# where the controller saves its state
StateSaveLocation=/var/lib/slurm/slurmctld
# working folder of the node daemon
SlurmdSpoolDir=/var/lib/slurm/slurmd
# log files of the two daemons
SlurmctldLogFile=/var/log/slurm/slurmctld.log
SlurmdLogFile=/var/log/slurm/slurmd.log
# GPUs are a generic resource
GresTypes=gpu
# save accounting data through slurmdbd, which runs on head01
AccountingStorageType=accounting_storage/slurmdbd
AccountingStorageHost=head01
# enforce account, limit and QOS rules
AccountingStorageEnforce=associations,limits,qos,safe
# also count GPUs in the accounting
AccountingStorageTRES=gres/gpu
# do not keep a separate job completion log
JobCompType=jobcomp/none
# fill gaps with small jobs (backfill), re-checking every 10 seconds
SchedulerType=sched/backfill
SchedulerParameters=bf_interval=10
# job priority = weighted sum of factors (the weights below)
PriorityType=priority/multifactor
PriorityWeightAge={{ prio_age | default(1000) }}
PriorityWeightFairshare={{ prio_fairshare | default(10000) }}
PriorityWeightJobSize={{ prio_jobsize | default(0) }}
PriorityWeightPartition={{ prio_partition | default(0) }}
PriorityWeightQOS={{ prio_qos | default(5000) }}
PriorityMaxAge={{ prio_maxage | default("1-0") }}
# past usage counts half as much after 7 days
PriorityDecayHalfLife=7-0
# Ansible fills in any extra lines passed with -e extra_slurm_conf
{{ extra_slurm_conf | default('') }}

# four CPU nodes, two cores each
NodeName=cn[001-004] CPUs=2 RealMemory=3000 State=UNKNOWN
# one GPU node with four H100 GPUs
NodeName=gpu001 CPUs=2 RealMemory=3000 Gres=gpu:h100:4 State=UNKNOWN
# two queues: cpu (the default) and gpu
PartitionName=cpu Nodes=cn[001-004] Default=YES MaxTime=2-00:00:00 State=UP
PartitionName=gpu Nodes=gpu001 MaxTime=2-00:00:00 QOS=gpu-normal State=UP
```

The `QOS=gpu-normal` on the `gpu` partition comes from [part 3 of the pending series](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md#closing-it-with-a-partition-qos). The [QOS](/references/glossary?id=qos "Quality of Service: Slurm's spelling of QoS: a named set of limits and priorities attached to jobs.") doesn't exist yet on the first run: leave `QOS=gpu-normal` out until step 5 has created it, then add it back and run the playbook again. Note there's no `DefMemPerCPU`: this lab shows the default that [part 5](/fields/schedulers/slurm-ai-clusters/metrics-openmetrics.md#the-two-numbers-that-explained-it) fixes.

`templates/slurmdbd.conf.j2` (installed mode 0600, owner slurm):

```text
# slurmdbd.conf: the accounting daemon
AuthType=auth/munge
# host the daemon runs on
DbdHost=head01
SlurmUser=slurm
# store data in MariaDB (MySQL protocol) on the same machine
StorageType=accounting_storage/mysql
StorageHost=localhost
StorageUser=slurm
# a throwaway lab password
StoragePass=labonly
# name of the database
StorageLoc=slurm_acct_db
LogFile=/var/log/slurm/slurmdbd.log
PidFile=/run/slurmdbd/slurmdbd.pid
```

`templates/cgroup.conf.j2` and `templates/gres.conf.j2`:

```text
# cgroup.conf: let Slurm pick the cgroup version
CgroupPlugin=autodetect
# a job can only use the cores it was given
ConstrainCores=yes
# a job cannot go over its memory request
ConstrainRAMSpace=yes
# a job only sees the GPUs it was given
ConstrainDevices=yes
```

```text
# gres.conf: four H100 GPUs on gpu001, at these device files
NodeName=gpu001 Name=gpu Type=h100 File=/dev/nvidia[0-3]
```

`site.yml` does, in order: start MariaDB and create the `slurm_acct_db` database and `slurm` user; install `slurmdbd.conf` and start `slurmdbd`, waiting for port 6819; on every host, create the fake [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") device files on `gpu001` (`mknod -m 666 /dev/nvidia$i c 195 $i` for 0–3), create `/var/lib/slurm` and `/var/log/slurm`, template the three config files, install `topology.conf` only when the `topology_conf` variable is set (and remove it otherwise), restart what changed, then start `slurmctld` on the head and `slurmd` on the nodes.

```bash
cd ~/slurmlab
# run the playbook with this folder's ansible.cfg; -e adds extra slurm.conf lines
# (RebootProgram for reboot tests, PriorityCalcPeriod=1 so priorities update every minute)
ANSIBLE_CONFIG=$PWD/ansible.cfg ansible-playbook site.yml \
  -e '{"extra_slurm_conf": "RebootProgram=/usr/sbin/reboot\nPriorityCalcPeriod=1"}'
# ask the head node: do the nodes show up?
docker exec head01 sinfo
```

Expected: partitions `cpu*` (4 nodes) and `gpu` (1 node), all `idle`.

---

## 5. Accounts, QOS and limits

On `head01`:

```bash
# two accounts; users belong to one each (-i: no confirmation prompt)
sacctmgr -i add account physics,chem
sacctmgr -i add user laila,bob,admin account=physics
sacctmgr -i add user carol account=chem
# gpu-normal: at most 2 GPUs per user; DenyOnLimit refuses a bigger job at submit
sacctmgr -i add qos gpu-normal MaxTRESPerUser=gres/gpu=2
sacctmgr -i modify qos gpu-normal set flags=DenyOnLimit
# urgent: a high priority number
sacctmgr -i add qos urgent Priority=100
# who may use which QOS (+= adds to the list)
sacctmgr -i modify user laila,bob,carol,admin set qos+=gpu-normal
sacctmgr -i modify user carol set qos+=urgent
# the whole physics account: at most 3 GPUs together
sacctmgr -i modify account physics set GrpTRES=gres/gpu=3
# check: -n no header, -P pipe-separated
sacctmgr -n -P show assoc format=account,user,qos,grptres
```

```text
root||normal|
root|root|normal|
chem||normal|
chem|carol|gpu-normal,normal,urgent|
physics||normal|gres/gpu=3|
physics|admin|gpu-normal,normal|
physics|laila|gpu-normal,normal|
physics|bob|gpu-normal,normal|
```

The pending series' `whypending` script goes to `/usr/local/bin/whypending` on `head01`; it's printed in full in [part 1](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md#a-triage-script-and-the-bug-we-found-in-it).

---

## 5b. Preemption drill (optional)

Want to see an urgent job evict a running one on this lab? This reuses the `urgent` QOS from step 5 as the preemptor and adds a requeueable `scavenger` victim. The same sequence was run, with `low` and `high_physics` as the names, on a separate two-node test cluster (Slurm 23.11.4) and is explained step by step in [The Guest List](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md). It was **not** re-run on this container lab, so treat the names below as an adaptation.

Add to the `slurm.conf` template (through `extra_slurm_conf`), then restart `slurmctld`, because `PreemptType` is not picked up by a plain reconfigure:

```text
# preemption decided by QOS; preempted jobs go back in the queue
PreemptType=preempt/qos
PreemptMode=REQUEUE
```

Then, on `head01`:

```bash
# scavenger: the tier that gets evicted; requeue, with 60 s of grace
sacctmgr -i add qos scavenger
sacctmgr -i modify qos scavenger set PreemptMode=requeue GraceTime=60
# urgent jobs may evict scavenger jobs
sacctmgr -i modify qos urgent set Preempt=scavenger
# everyone may use the scavenger tier
sacctmgr -i modify user laila,bob,carol,admin set qos+=scavenger
```

The drill: fill the `cpu` partition with `scavenger` jobs submitted with `--requeue`, then submit one `urgent` job from `carol`. The scavenger job should show `PREEMPTED` and then run again; `sacct -X -D` shows both lives (see [Autopsy of a Job](/fields/schedulers/slurm-sacct-job-forensics.md)). If nothing happens, check that the victim has `--requeue` and that the `urgent` job really asked for the same nodes.

---

## 6. Topology variants

Two variable files for `site.yml`. Tree (`/tmp/tree.yml`):

```yaml
topology_conf: |                    # the contents of topology.conf
  SwitchName=leaf1 Nodes=cn[001-002]   # a leaf switch and the nodes under it
  SwitchName=leaf2 Nodes=cn[003-004]
  SwitchName=leaf3 Nodes=gpu001
  SwitchName=spine Switches=leaf[1-3]  # the spine joins the three leaves
extra_slurm_conf: |                 # extra lines for slurm.conf
  RebootProgram=/usr/sbin/reboot
  PriorityCalcPeriod=1
  TopologyPlugin=topology/tree      # tell Slurm to use the switch tree
```

Block (`/tmp/block.yml`): every block the same size, and `gpu001` left out (a 1-node block next to 2-node blocks is fatal to `slurmctld`):

```yaml
topology_conf: |
  BlockName=nvl1 Nodes=cn[001-002]     # nodes sharing one NVLink block
  BlockName=nvl2 Nodes=cn[003-004]
extra_slurm_conf: |
  RebootProgram=/usr/sbin/reboot
  PriorityCalcPeriod=1
  TopologyPlugin=topology/block     # use block topology instead of a tree
```

```bash
# -e @file loads the extra variables from a YAML file
ANSIBLE_CONFIG=$PWD/ansible.cfg ansible-playbook site.yml -e @/tmp/tree.yml
# print the topology Slurm now knows
docker exec head01 scontrol show topology
```

Run `site.yml` without `-e @...` to go back to no topology. `extra_slurm_conf` replaces the whole block, so repeat any line you still want, such as the health check from step 9.

---

## 7. PyTorch

On the host, into the image's root filesystem (the shell there needs the proxy and CA settings if your network has them):

```bash
mount --bind /proc /srv/rootfs/proc; mount --bind /dev /srv/rootfs/dev
# a private Python environment, then PyTorch pinned to one version
chroot /srv/rootfs bash -c 'python3 -m venv /opt/torchenv && /opt/torchenv/bin/pip install --no-cache-dir torch==2.15.0'
# smoke check: print the version and whether the gloo backend is available
chroot /srv/rootfs /opt/torchenv/bin/python -c "import torch, torch.distributed as d; print(torch.__version__, d.is_gloo_available())"
umount /srv/rootfs/dev /srv/rootfs/proc
```

```text
2.15.0+cu132 True
```

The PyPI wheel pulls about 3 GB of NVIDIA libraries even for CPU use; `import torch` fails without them (`libcudart.so.13: cannot open shared object file`), so don't install with `--no-deps`. We added the venv to already-running containers; starting fresh, do this before the `docker import` in step 1, so `/opt/torchenv` is in the image.

Then put the test program from [part 2](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md#what-pytorch-needs-from-slurm) on the CPU nodes:

```bash
# put the test script on every compute node
for n in cn001 cn002 cn003 cn004; do docker cp allreduce.py $n:/usr/local/share/allreduce.py; done
```

---

## 8. Containers: Enroot and Pyxis

Build in the image root (which has `libslurm-dev` 23.11.4 for Pyxis), then copy the results to the nodes that should have them. Enroot's musl submodule points at `git.musl-libc.org`; if your network can't reach it, point it at a mirror of the same commit.

```bash
# a build folder inside the node filesystem
mkdir -p /srv/rootfs/srv/build/ct && cd /srv/rootfs/srv/build/ct
# fetch pinned versions of enroot and pyxis (--depth 1: latest snapshot only)
git clone --depth 1 -b v4.2.1 --recurse-submodules https://github.com/NVIDIA/enroot
git clone --depth 1 -b v0.24.0 https://github.com/NVIDIA/pyxis
mount --bind /proc /srv/rootfs/proc; mount --bind /dev /srv/rootfs/dev
chroot /srv/rootfs bash -c '
  # build and stage enroot (-j4: four compile jobs at once), then pyxis
  cd /srv/build/ct/enroot && make prefix=/usr/local sysconfdir=/etc -j4 &&
    make install prefix=/usr/local sysconfdir=/etc DESTDIR=/srv/stage
  cd /srv/build/ct/pyxis && make -j4'
umount /srv/rootfs/dev /srv/rootfs/proc
```

Pass the same `sysconfdir` to the build **and** the install. We built without it, and Enroot looked for its hooks in `/usr/local/etc/enroot` instead of `/etc/enroot` ([part 3](/fields/schedulers/slurm-ai-clusters/containers-with-pyxis.md#installing-and-the-dependencies-nobody-lists)); the lab fixed it with `ln -s /etc/enroot /usr/local/etc/enroot` on each node. The build line above is the corrected form, not re-run.

On `head01`, `cn001` and `cn002` (leave `cn003` without, to reproduce part 3's story):

```bash
R=/srv/rootfs/srv      # shorthand for the build area
for n in head01 cn001 cn002; do
  # copy the staged enroot install onto the node
  docker cp $R/stage/. $n:/
  docker exec $n mkdir -p /usr/local/lib/slurm
  # the Pyxis plugin Slurm will load
  docker cp $R/build/ct/pyxis/spank_pyxis.so $n:/usr/local/lib/slurm/spank_pyxis.so
  docker exec $n bash -c '
    # tell Slurm to load the plugin; "required" = jobs fail if it is missing
    echo "required /usr/local/lib/slurm/spank_pyxis.so container_scope=job" > /etc/slurm/plugstack.conf
    # per-user enroot folders (the $(id -u) is filled in at run time)
    cat > /etc/enroot/enroot.conf.d/10-paths.conf <<"EOF"
ENROOT_RUNTIME_PATH /run/enroot/user-$(id -u)
ENROOT_CACHE_PATH   /var/lib/enroot/cache/user-$(id -u)
ENROOT_DATA_PATH    /var/lib/enroot/data/user-$(id -u)
EOF
    mkdir -p /run/enroot /var/lib/enroot/cache /var/lib/enroot/data
    chmod 1777 /run/enroot /var/lib/enroot/cache /var/lib/enroot/data      # lab shortcut
    echo "d /run/enroot 1777 root root -" > /etc/tmpfiles.d/enroot.conf
    cp /usr/local/share/enroot/hooks.d/50-slurm-pytorch.sh /etc/enroot/hooks.d/
    # restart slurmd so it loads the plugin, then print the enroot version
    systemctl restart slurmd 2>/dev/null; enroot version'
done
docker exec head01 bash -c 'srun --help | grep -c container'    # > 0: Pyxis is loaded
```

The test images, a busybox root with an `os-release`, one with `PYTORCH_VERSION` set for the hook:

```bash
chroot /srv/rootfs bash -c '
  # a tiny root filesystem with the usual folders; /tmp writable by all
  mkdir -p /srv/img/{bin,etc,tmp,proc,sys,dev,home,run,root,data} && chmod 1777 /srv/img/tmp
  # busybox is one program that acts as many commands
  cp /bin/busybox /srv/img/bin/
  # each name below becomes a link to it (sh, ls, cat, ...)
  for c in sh ls cat hostname id grep env echo nproc df; do ln -sf busybox /srv/img/bin/$c; done
  echo "PRETTY_NAME=\"acot lab image 1.0\"" > /srv/img/etc/os-release
  # pack it into a squashfs image file
  mksquashfs /srv/img /srv/labimg.sqsh -noappend -quiet
  # a second image with a PyTorch version marker, packed the same way
  cp -a /srv/img /srv/img2 && echo "PYTORCH_VERSION=2.15.0" > /srv/img2/etc/environment
  mksquashfs /srv/img2 /srv/ptimg.sqsh -noappend -quiet'
# copy both image files onto the nodes that need them
for n in head01 cn001 cn002 cn003; do
  docker cp /srv/rootfs/srv/labimg.sqsh $n:/srv/labimg.sqsh
  docker cp /srv/rootfs/srv/ptimg.sqsh $n:/srv/ptimg.sqsh
done
# test as a normal user (laila): a job in the container prints its OS name
docker exec head01 su laila -c 'cd /tmp; srun -p cpu -N2 --container-image=/srv/labimg.sqsh grep PRETTY /etc/os-release'
```

Expected: `PRETTY_NAME="acot lab image 1.0"` twice.

---

## 9. GPU health check

The script is in [part 4](/fields/schedulers/slurm-ai-clusters/gpu-health-checks.md#a-gpu-health-check). Copy it to every node, then add it to `slurm.conf`:

```bash
# install the health script on every GPU-capable node
for n in cn001 cn002 cn003 cn004 gpu001; do docker cp gpu-health $n:/usr/local/sbin/gpu-health; done
# re-run the playbook with a HealthCheckProgram that runs every 30 s
ANSIBLE_CONFIG=$PWD/ansible.cfg ansible-playbook site.yml -e '{"extra_slurm_conf":
  "RebootProgram=/usr/sbin/reboot\nPriorityCalcPeriod=1\nHealthCheckProgram=/usr/local/sbin/gpu-health\nHealthCheckInterval=30"}'
```

Test: `docker exec gpu001 rm /dev/nvidia2`, wait 30 s, `sinfo -R`. Put it back with `docker exec gpu001 mknod -m 666 /dev/nvidia2 c 195 2` and `scontrol update nodename=gpu001 state=resume`.

---

## 10. Slurm 26.05 from source

A separate build root, so the main image keeps its Ubuntu Slurm packages:

```bash
# a second bare Ubuntu, used only to compile Slurm 26.05
debootstrap noble /srv/build http://archive.ubuntu.com/ubuntu
# add "universe" to /srv/build/etc/apt/sources.list as in step 1, then:
# compiler plus the development libraries Slurm links against
chroot /srv/build bash -c 'apt-get update && apt-get install -y build-essential libmunge-dev libjson-c-dev \
  libhttp-parser-dev libyaml-dev libjwt-dev libpam0g-dev libmariadb-dev libdbus-1-dev liblz4-dev libreadline-dev libssl-dev'
# fetch that release of the Slurm source
git clone --depth 1 -b slurm-26-05-6-1 https://github.com/SchedMD/slurm /srv/build/usr/src/slurm-26.05.6
# configure (where to install, which features), compile, install
chroot /srv/build bash -c 'cd /usr/src/slurm-26.05.6 &&
  ./configure --prefix=/opt/slurm26 --sysconfdir=/opt/slurm26/etc --with-munge --with-json --with-http-parser --with-yaml &&
  make -j2 && make install && echo BUILD-OK'
```

`--with-http-parser` and `--with-yaml` matter: the OpenMetrics endpoints and `topology.yaml` need them. The runtime libraries (`libhttp-parser2.9`, `libjwt2`) were already in the node image.

Image and containers:

```bash
# move the finished build into the node image
cp -a /srv/build/opt/slurm26 /srv/rootfs/opt/
# pack it as a new image
tar -C /srv/rootfs -c . | docker import -c 'CMD ["/sbin/init"]' -c 'ENV container=docker' - acot/node:noble-s26
# three nodes s26a, s26b, s26c with addresses .31 .32 .33 (split each "name:last-octet" pair)
for i in a:31 b:32 c:33; do n=s26${i%%:*}; ip=10.10.0.${i##*:}
  docker run -d --restart unless-stopped --privileged --ulimit nofile=1024:20000 --name $n --hostname $n \
    --network cluster --ip $ip --cgroupns=host -v /sys/fs/cgroup:/sys/fs/cgroup:rw --tmpfs /run --tmpfs /run/lock acot/node:noble-s26
done
```

Copy `/tmp/munge.key` in and restart munge as in step 3, then on each: `mkdir -p /var/lib/slurm26 /var/log/slurm26 && chown slurm:slurm /var/lib/slurm26 /var/log/slurm26`. `/opt/slurm26/etc/slurm.conf` on all three:

```text
ClusterName=lab26
SlurmctldHost=s26a
SlurmUser=slurm
AuthType=auth/munge
MpiDefault=none
ProctrackType=proctrack/linuxproc
TaskPlugin=task/none
SelectType=select/cons_tres
ReturnToService=2
StateSaveLocation=/var/lib/slurm26/ctld
SlurmdSpoolDir=/var/lib/slurm26/d
SlurmctldLogFile=/var/log/slurm26/slurmctld.log
SlurmdLogFile=/var/log/slurm26/slurmd.log
SlurmctldPidFile=/run/slurmctld26.pid
SlurmdPidFile=/run/slurmd26.pid
MetricsType=metrics/openmetrics
NodeName=s26a,s26b,s26c CPUs=2 RealMemory=1000 State=UNKNOWN
PartitionName=all Nodes=s26a,s26b,s26c Default=YES MaxTime=1-00:00:00 State=UP
PartitionName=nvl Nodes=s26a,s26b Topology=nvl MaxTime=1-00:00:00 State=UP
```

(Add `DefMemPerCPU=400` after reproducing the part 5 story.) Node names are listed one by one: `s26[a-c]` isn't a valid range, Slurm ranges are numeric. `/opt/slurm26/etc/topology.yaml` is in [part 1](/fields/schedulers/slurm-ai-clusters/topology-aware-placement.md#two-topologies-in-one-cluster-2505).

Start the daemons once munge is running. Use `docker exec -d`; a background `&` inside `docker exec bash -c` died with the exec session:

```bash
# -d: start in the background; s26a is the controller
docker exec -d s26a /opt/slurm26/sbin/slurmctld -f /opt/slurm26/etc/slurm.conf
# every node also runs slurmd
for n in s26a s26b s26c; do docker exec -d $n /opt/slurm26/sbin/slurmd -f /opt/slurm26/etc/slurm.conf; done
# point the client at the new config and list the nodes
docker exec s26a bash -c 'SLURM_CONF=/opt/slurm26/etc/slurm.conf /opt/slurm26/bin/sinfo'
# the controller's metrics page (-s: no progress bar)
curl -s http://10.10.0.31:6817/metrics
```

Expected: partitions `all*` and `nvl`, and the index of five metrics endpoints.

---

## 11. Metrics into VictoriaMetrics

VictoriaMetrics single-node as in [its series](/fields/devops/victoriametrics/single-node-in-ten-minutes.md), with the scrape file from [part 5](/fields/schedulers/slurm-ai-clusters/metrics-openmetrics.md#scraping-it):

```bash
# start a metrics database: where it keeps data, where it listens, what to scrape
victoria-metrics-prod -storageDataPath=/root/vmlab/t12/data -httpListenAddr=127.0.0.1:8428 \
  -promscrape.config=/root/vmlab/t12/scrape.yml
# ask it which Slurm targets are up (a value of 1 means yes)
curl -s 'http://127.0.0.1:8428/api/v1/query' --data-urlencode 'query=up{job=~"slurm.*"}'
# run the alert-rule tests
vmalert-tool-prod unittest --files slurm-rules.test.yml
```

Expected: three `up` series with value `1`, and `SUCCESS`.

---

## When the lab breaks

| Symptom | Cause | Fix |
| --- | --- | --- |
| `docker` commands hang or the daemon is gone | `dockerd` was started from a shell that ended | `setsid -f dockerd > /tmp/dockerd.log 2>&1 < /dev/null` |
| After a Docker restart, `gpu001` is `down*` | `/dev/nvidia*` don't survive a container restart | Re-run `site.yml` (step 4) |
| Ansible: `UNREACHABLE` | `/etc/hosts` lost the node names | Re-add the lines from step 3 |
| Ansible: `Attempting to decrypt but no vault secrets found` | The inventory has vault-encrypted vars | `vault_password_file` in `ansible.cfg` |
| 26.05 daemons: `auth/munge` fatal | Started before munge | `systemctl restart munge`, then start them again |
| `slurmctld` exits after a topology change | Unequal block sizes | See step 6 |
| `scontrol reboot` leaves nodes in `reboot^` | Containers report the host's boot time | Lab artifact; `scontrol update nodename=... state=resume` ([reboot order](/fields/schedulers/slurm-cluster-operations/slurm-reboot-order.md)) |
| `scancel -u laila -u bob` cancels only bob's jobs | Only the last `-u` counts | Loop: `for u in laila bob; do scancel -u $u; done` |

Teardown: `~/alab/lab.sh down`, then `docker rm -f s26a s26b s26c`.

**Takeaway:** the whole lab is one Ubuntu root filesystem imported as a systemd image, six plus three privileged containers on one Docker network, and an Ansible playbook for Slurm; everything after that is a few files copied onto the nodes.

**Series index:** [Slurm for AI Clusters](/fields/schedulers/slurm-ai-clusters/README.md). For what this lab was used to show about the queue, see [Why Is My Job Still Pending?](/fields/schedulers/slurm-pending-jobs/README.md).

---

## References

- [Slurm: Quick Start Administrator Guide](https://slurm.schedmd.com/quickstart_admin.html): building from source, `configure` options, daemons.
- [Slurm: Accounting](https://slurm.schedmd.com/accounting.html): slurmdbd and MariaDB setup.
- [MUNGE installation guide](https://github.com/dun/munge/wiki/Installation-Guide): one key on every node.
- [Enroot: installation](https://github.com/NVIDIA/enroot/blob/master/doc/installation.md) and [Pyxis](https://github.com/NVIDIA/pyxis): building from source.
- [debootstrap(8)](https://manpages.ubuntu.com/manpages/noble/man8/debootstrap.8.html) and [docker import](https://docs.docker.com/reference/cli/docker/image/import/): building the node image.
- [PyTorch on PyPI](https://pypi.org/project/torch/): the wheel and its NVIDIA dependencies.

<!-- related-block -->
<div class="see-also">

**See also**

- [Containers on Slurm with Pyxis and Enroot](/fields/schedulers/slurm-ai-clusters/containers-with-pyxis.md) — Running Slurm job steps in containers with Pyxis and Enroot - the node that silently ran outside the container, read-only images, mounts, node-local paths, named containers, and the PyTorch env hook.
- [Keep the Job on One Switch: Topology-Aware Placement in Slurm](/fields/schedulers/slurm-ai-clusters/topology-aware-placement.md) — How Slurm places multi-node jobs with and without a topology plugin - topology/tree, --switches, topology/block that refuses to straddle, the 25.05 topology.yaml, and a fatal block config.
- [Launching Distributed Training on Slurm: srun, torchrun, and the Rank Contract](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md) — Why a 2-node training job can run on one node, the environment PyTorch needs from Slurm, launching with srun or torchrun, and the double-launch trap - tested with PyTorch 2.15 on Slurm 23.11.
- [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) — What Slurm's common pending reasons mean, which ones fix themselves and which never will, what users can fix without an admin, and a small triage script tested against each reason.
- [Slurm Metrics Without an Exporter: OpenMetrics into VictoriaMetrics](/fields/schedulers/slurm-ai-clusters/metrics-openmetrics.md) — Slurm 25.11+ serves OpenMetrics from slurmctld - scraping it into VictoriaMetrics, idle CPUs fixed by DefMemPerCPU, MiB in _bytes metrics until 26.11, open access, and a tested alert.
- [The Guest List: Setting Up QOS Preemption Without Starting a War](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) — A step-by-step setup of QOS-based requeue preemption (slurm.conf, sacctmgr, who may use what), a drill that proves it works, and the quiet ways it goes wrong.
- [When a GPU Falls Off the Bus: Health Checks That Drain the Node](/fields/schedulers/slurm-ai-clusters/gpu-health-checks.md) — A tested Slurm HealthCheckProgram that drains a node when a GPU disappears, the bug where it overwrote the admin's drain reason, what slurmd does on restart, and the per-GPU drain coming in 26.11.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Ansible Cheatsheet: Every Step from the Series](/fields/devops/ansible/cheatsheet.md) — The Ansible series as direct steps - pinned install, ansible.cfg, inventory and host keys, ad-hoc commands, idempotent playbooks with handlers, a role, rolling maintenance, vault.
- [Containers on Slurm with Pyxis and Enroot](/fields/schedulers/slurm-ai-clusters/containers-with-pyxis.md) — Running Slurm job steps in containers with Pyxis and Enroot - the node that silently ran outside the container, read-only images, mounts, node-local paths, named containers, and the PyTorch env hook.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [Slurm Metrics Without an Exporter: OpenMetrics into VictoriaMetrics](/fields/schedulers/slurm-ai-clusters/metrics-openmetrics.md) — Slurm 25.11+ serves OpenMetrics from slurmctld - scraping it into VictoriaMetrics, idle CPUs fixed by DefMemPerCPU, MiB in _bytes metrics until 26.11, open access, and a tested alert.

</div>
