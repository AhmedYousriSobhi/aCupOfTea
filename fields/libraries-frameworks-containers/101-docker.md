<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/libraries-frameworks-containers/">Libraries, Frameworks &amp; Containers</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/libraries-frameworks-containers/101-docker">📍 Find in the palace</a></nav>

# 101 - Docker

<!-- related-block -->
<div class="reading-time">Guide · 9 min read · Updated 22 Dec 2026</div>


It works on your machine. It doesn't work on the server, and the server has a different Python, a missing library and a colleague who is sure nothing changed. You can spend the afternoon making the two machines alike, or you can ship the machine along with the program.

Docker does the second one, minus the weight. It packs an application with its libraries and settings into one unit, and that unit runs the same on your laptop, on the test server and in production.

Here is a web server you didn't install:

```bash
# start an nginx web server in the background, site on port 80 of this machine
docker run -d -p 80:80 nginx
```

`docker run` starts a container from the official `nginx` image. `-d` puts it in the background. `-p 80:80` connects port 80 of your machine to port 80 inside the container. Open `http://localhost` and nginx answers.

Three words went by there: container, image, and the unnamed place the image came from. We'll pick them up one at a time.

## Isn't that just a virtual machine?

It's the first thing everybody asks. A virtual machine imitates a whole computer and then boots a whole operating system on it, kernel included. Run five of them and you run five operating systems.

A container boots nothing. It's an ordinary process on your machine, using the kernel that is already running, but with its own view of the world: its own files, its own libraries, its own settings. So you install only the packages the application needs, never a full system.

| | Virtual machine | Container |
|-|-|-|
| Kernel | Its own | The host's, shared |
| Weight | A full operating system each | The application and its packages |
| Start | Boots like a computer | Starts like a program |
| Isolation | At the hardware level | At the process level |

<details class="callout note hint">
<summary>Quick hint: What is the kernel?</summary>

The part of the operating system that talks to the hardware and decides which program runs when. Ubuntu, Alpine and Red Hat are different sets of files around the same Linux kernel, which is why a container can look like one of them while running on another.

</details>

The last row of the table is the price. Containers keep applications out of each other's way, but they all lean on one kernel, so the wall between them is thinner than between virtual machines. [101 - Containers](/fields/libraries-frameworks-containers/101-containers.md) shows how Linux builds that wall.

Five complaints made containers popular, and you have probably voiced a few of them:

| The complaint | What a container does about it |
|-|-|
| "It works on my machine" | Development, test and production run the same package |
| Two applications want different versions of one library | Each carries its own |
| Moving to another server takes a week | Any machine with Docker can run it |
| A virtual machine per service eats the memory | One shared kernel, little overhead |
| Traffic doubled | Start more copies of the same image |

## An image is the recipe, a container is the dish

An **image** is a read-only package: the code, the libraries, the settings. It does nothing by itself. A **container** is what you get when you run it, and you can run the same image as many times as you like, each time with other settings.

| | Image | Container |
|-|-|-|
| What it is | A template | A running (or stopped) copy of it |
| Can it change? | No | Yes, while it lives |
| On disk | Layers, one per change to the files | The image's layers plus one thin writable layer |
| You use it to | Ship the same thing everywhere | Run the application |

That thin writable layer explains the surprise most beginners meet in their first week. Everything the application writes goes there. Remove the container and the layer goes with it, database and all.

Data that should survive has to live outside, in a **volume** (storage Docker manages) or a **bind mount** (a folder of yours, shown inside the container).

![An image made of read-only layers, with a thin writable layer on top that belongs to the container. A database written there disappears with docker rm, while the image and a database kept in a volume stay](images/docker-sc-layers.svg ':class=scrolly')

1. The image: a stack of layers, all read-only.
2. Run it, and the container adds one thin writable layer on top.
3. Your application writes its database. It lands in that thin layer.
4. `docker rm`: the layer goes, and the database with it. The image didn't notice.
5. Put the database in a volume, outside the stack, and it's still there tomorrow.

<details class="callout tip hint ari">
<summary>Ari's rule: treat every container as already deleted</summary>

A container is meant to be thrown away and started again from its image, and a new one starts clean. If losing it would hurt, something inside belongs in a volume or in the image.

</details>

Images come from somewhere, too. A **registry** stores them, so you push an image from one machine and pull it on another. Docker Hub is the public one Docker uses by default. Companies run private registries for the images they'd rather not share, with control over who may upload or download.

And who does all this work? Not the command you type. `docker` is only a client; it passes your request to the Docker server, a service that may be on the same machine or on another one. Remember that when `docker` answers but nothing runs: the client is fine, and the server is the one to look at. (The server delegates too: [101 - containerd](/fields/libraries-frameworks-containers/101-containerd.md) follows the order down to the last worker.)

## A container's life, one command at a time

Start with an image. You can search for one, but the pull is what brings it home:

```bash
# search Docker Hub for images whose name matches "ubuntu"
docker search ubuntu

# download it without running it; no version given means the tag "latest"
docker pull ubuntu

# the same image, a version you chose yourself
docker pull ubuntu:20.04

# list the images on this machine
docker images
```

Now step inside:

```bash
# start ubuntu and attach your terminal to it (-i keep input, -t terminal)
docker run -it ubuntu
```

You're in an Ubuntu shell, and whatever you type runs in the container. Then you type `exit`, and the container is gone from `docker ps`.

That's not a crash. A container lives exactly as long as its main process, and here the main process was the shell you just closed. To leave it running, press `Ctrl-P` then `Ctrl-Q` instead: you walk out and the shell stays.

The same rule explains the other classic. `docker run -d ubuntu` seems to do nothing: the shell starts in the background, finds no one to talk to, and ends. A server such as nginx has a reason to stay.

```bash
# in the background (-d), with a terminal so the shell waits (-it),
# and a name you can remember
docker run -dit --name my_container ubuntu:20.04

# open a second shell inside the running container
docker exec -it my_container /bin/bash
```

Typing `exit` in this one is safe. It's a visitor, not the main process.

The rest of its life is short commands:

```bash
# list running containers
docker ps
# list all of them, the stopped ones too
docker ps -a

# read what the application has printed
docker logs my_container

# freeze it without ending it
docker pause my_container
# carry on from the same spot
docker unpause my_container

# ask it to stop; if it takes too long, Docker kills it
docker stop my_container
# start the stopped container again, its changes still there
docker start my_container
# stop and start in one go
docker restart my_container

# stop it, then remove it: everything written inside goes too
docker stop my_container
docker rm my_container

# remove the image once no container uses it
docker rmi ubuntu:20.04
```

One container you can manage by hand. For an application made of several, Docker Compose describes them all in one file. For many machines there are orchestrators such as Docker Swarm and Kubernetes, which start, stop and multiply containers for you. A big word for another day, and there is a [whole folder](/fields/devops/kubernetes/README.md) waiting when it comes.

All of this assumed Docker was already there.

## Install Docker

**On Ubuntu**, the quick way is the package Ubuntu itself ships:

```bash
# refresh the package list
sudo apt-get update
# install Docker as packaged by Ubuntu
sudo apt-get install docker.io

# start the service now, and at every boot
sudo systemctl start docker
sudo systemctl enable docker
```

Many guides say `docker-ce` instead. That is Docker's own build, and Ubuntu doesn't carry it: `apt` won't find it until you [add Docker's repository](https://docs.docker.com/engine/install/ubuntu/). Other distributions have their own pages in the same place.

**On Windows and macOS**, install Docker Desktop from the official website. It needs virtualization enabled, on Windows in the BIOS settings. The reason is the shared kernel again: Linux containers need a Linux kernel, so Docker Desktop quietly runs a small Linux virtual machine for them.

Then check, on any system:

```bash
# the version of the client
docker --version
# client and server versions, in detail
docker version
# the state of the whole installation
docker info
```

The last two also talk to the server. If `docker --version` works and `docker info` complains, either the service isn't running or your user isn't allowed to talk to it.

## Build your own image

Sooner or later the image you want doesn't exist, because it's your application. A **Dockerfile** is the text file that describes it: which image to start from, what to copy in, how to set it up.

The smallest useful one, from the [nginx image's own page](https://hub.docker.com/_/nginx):

```text
# start from the official nginx image
FROM nginx
# add your web pages to the folder nginx serves
COPY static-html-directory /usr/share/nginx/html
```

```bash
# build an image from the Dockerfile in this folder (.) and name it
docker build -t some-content-nginx .
# run it like any other image
docker run -d -p 8080:80 some-content-nginx
```

The gain is that the setup is written down. Nobody has to remember which packages went in, and the same file gives the same recipe to your colleague and to the build server.

It also means you inherit everything in that `FROM` line, including its security holes.

## What's hiding in your image? Docker Scout

Docker Scout reads an image, lists the packages inside, and compares them with the known vulnerabilities. Install it as a plugin:

```bash
# create the folder Docker looks in for plugins
mkdir -p ~/.docker/cli-plugins

# download the official install script
# (from https://docs.docker.com/scout/install/#installation-script)
curl -fsSL https://raw.githubusercontent.com/docker/scout-cli/main/install.sh -o install-scout.sh

# read it if you like, then run it
bash install-scout.sh

# check that it works
docker scout version
```

If that last command isn't found, check that `~/.docker/cli-plugins/docker-scout` is there and executable.

Scout wants a Docker account, and then answers two different questions:

```bash
# log in to Docker Hub
docker login

# what is wrong with this image?
docker scout cves <image-name>

# which base image would be better?
docker scout recommendations <image-name>
```

### Reading a real report

This is `recommendations` for `nvcr.io/nvidia/ai-workbench/python-basic:1.0.8`. The full output is long, so here are the lines that matter.

```text
✓ Indexed 368 packages
i Base image was auto-detected.
  Base image is  ubuntu:22.04
```

Scout found 368 packages and worked out that somebody built this on Ubuntu 22.04. It guessed the base image from the contents. Building with provenance attestations would let it know for sure; that's optional.

```text
Vulnerabilities │ 0C  0H  5M  14L
Pushed          │ 3 months ago
```

The letters are severities: **C**ritical, **H**igh, **M**edium, **L**ow. So the base image has 19 known problems, none of them serious, and it's three months old. Scout offers two ways out:

| Option | New base | Vulnerabilities | What it costs |
|-|-|-|-|
| Refresh | A newer build of 22.04 | 2M, 12L | A rebuild |
| Change | 24.04 | 2M, 5L | A new Ubuntu release |
| Change | 25.10 | 0 | An interim Ubuntu release, supported for nine months |
| Change | 25.04 | 2M, 4L | Interim as well |

Refresh first. You stay on the same release and five problems disappear, though Scout still warns that any rebuild can break something. Changing the release fixes more and deserves a test of the whole application.

<details>
<summary>The full report</summary>

```bash
# analyse this image and print recommended base-image fixes
docker scout recommendations nvcr.io/nvidia/ai-workbench/python-basic:1.0.8
    ✓ Image stored for indexing
    ✓ Indexed 368 packages

    i Base image was auto-detected. To get more accurate recommendations, build images with max-mode provenance attestations.
      Review docs.docker.com ↗ for more information.
      Alternatively, use  docker scout recommendations --tag <base image tag>  to pass a specific base image tag.

  Target   │  nvcr.io/nvidia/ai-workbench/python-basic:1.0.8   
    digest │  d077a020500e                                     

## Recommended fixes

  Base image is  ubuntu:22.04 

  Name            │  22.04                                                                     
  Digest          │  sha256:da5fdf346e5313bef2a3dd2476c0251d48103213a5e3a0cb3afbb8909f3cf50f   
  Vulnerabilities │    0C     0H     5M    14L                                                 
  Pushed          │ 3 months ago                                                               
  Size            │ 30 MB                                                                      
  Packages        │ 143                                                                        
  Flavor          │ ubuntu                                                                     
  OS              │ 22.04                                                                      

                                                                                             
  │ The base image is also available under the supported tag(s)  jammy . If you want to       
  │ display recommendations specifically for a different tag, please re-run the command using 
  │ the  --tag  flag.                                                                         



Refresh base image
  Rebuild the image using a newer base image version. Updating this may result in breaking changes.


            Tag            │                        Details                        │   Pushed   │       Vulnerabilities        
───────────────────────────┼───────────────────────────────────────────────────────┼────────────┼──────────────────────────────
   22.04                   │ Benefits:                                             │ 1 week ago │    0C     0H     2M    12L   
  Newer image for same tag │ • Newer image for same tag                            │            │                  -3     -2   
  Also known as:           │ • Tag was pushed more recently                        │            │                              
  • jammy                  │ • Image has similar size                              │            │                              
  • jammy-20251001         │ • Image introduces no new vulnerability but removes 5 │            │                              
                           │ • Image contains equal number of packages             │            │                              
                           │ • 22.04 was pulled 1.7M times last month              │            │                              
                           │                                                       │            │                              
                           │ Image details:                                        │            │                              
                           │ • Size: 30 MB                                         │            │                              
                           │ • Flavor: ubuntu                                      │            │                              
                           │ • OS: 22.04                                           │            │                              
                           │                                                       │            │                              
                           │                                                       │            │                              
                           │                                                       │            │                              


Change base image
  The list displays new recommended tags in descending order, where the top results are rated as most suitable.


            Tag           │                        Details                         │   Pushed   │       Vulnerabilities        
──────────────────────────┼────────────────────────────────────────────────────────┼────────────┼──────────────────────────────
   24.04                  │ Benefits:                                              │ 1 week ago │    0C     0H     2M     5L   
  Tag is latest           │ • Image contains 12 fewer packages                     │            │                  -3     -9   
  Also known as:          │ • Tag was pushed more recently                         │            │                              
  • noble                 │ • Image has similar size                               │            │                              
  • latest                │ • Tag is latest                                        │            │                              
  • noble-20251001        │ • Image introduces no new vulnerability but removes 12 │            │                              
                          │ • Major OS version update                              │            │                              
                          │                                                        │            │                              
                          │ Image details:                                         │            │                              
                          │ • Size: 30 MB                                          │            │                              
                          │ • OS: 24.04                                            │            │                              
                          │                                                        │            │                              
                          │                                                        │            │                              
                          │                                                        │            │                              
   25.10                  │ Benefits:                                              │ 6 days ago │    0C     0H     0M     0L   
  Major OS version update │ • Image contains 19 fewer packages                     │            │                  -5    -14   
  Also known as:          │ • Tag was pushed more recently                         │            │                              
  • rolling               │ • Image has similar size                               │            │                              
  • questing              │ • Image introduces no new vulnerability but removes 19 │            │                              
  • questing-20251007     │ • Major OS version update                              │            │                              
                          │                                                        │            │                              
                          │ Image details:                                         │            │                              
                          │ • Size: 34 MB                                          │            │                              
                          │ • OS: 25.10                                            │            │                              
                          │                                                        │            │                              
                          │                                                        │            │                              
                          │                                                        │            │                              
   25.04                  │ Benefits:                                              │ 1 week ago │    0C     0H     2M     4L   
  Major OS version update │ • Image contains 21 fewer packages                     │            │                  -3    -10   
  Also known as:          │ • Tag was pushed more recently                         │            │                              
  • plucky                │ • Image has similar size                               │            │                              
  • plucky-20251001       │ • Image introduces no new vulnerability but removes 13 │            │                              
                          │ • Major OS version update                              │            │                              
                          │                                                        │            │                              
                          │ Image details:                                         │            │                              
                          │ • Size: 30 MB                                          │            │                              
                          │ • OS: 25.04                                            │            │                              
                          │                                                        │            │                              
                          │                                                        │            │                              
                          │                                                        │            │                            
```

</details>

One repair is left, and it's the one machine learning people meet on day one.

## "could not select device driver": the GPU that Docker can't see

You add `--gpus all`, and Docker replies:

```text
docker: Error response from daemon: could not select device driver "" with capabilities: [[gpu]]
```

Read it as "I don't know what a [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") is". Docker itself has no idea how to hand an NVIDIA card to a container; a separate toolkit does that, and Docker found none.

**1. Make sure the machine sees the GPU.** If this fails, the driver is the problem and Docker is innocent:

```bash
# should print a table with your GPU
nvidia-smi
```

**2. Install the toolkit.** It comes from NVIDIA's own repository, so add that first by following the [install guide](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html):

```bash
# refresh the package list, now with NVIDIA's repository in it
sudo apt update
# install the toolkit that hands the GPU to containers
sudo apt install -y nvidia-container-toolkit
```

**3. Introduce the two to each other:**

```bash
# write the NVIDIA runtime into Docker's config
sudo nvidia-ctk runtime configure --runtime=docker
# restart Docker so it reads that config (running containers may stop)
sudo systemctl restart docker
```

**4. Look from the inside:**

```bash
# all GPUs, the host's network, and a shell
docker run --gpus all --network=host -it <image>:<tag> bash

# then, inside the container: the same table as in step 1
nvidia-smi
```

The same table, from inside a box that knows nothing about the machine around it. On a shared cluster, though, you'll rarely be allowed to run Docker at all, and that is where [Singularity](/fields/libraries-frameworks-containers/101-singularity.md) takes over.

<!-- related-block -->
<div class="see-also">

**See also**

- [101 - containerd](/fields/libraries-frameworks-containers/101-containerd.md) — What containerd is and who really runs your containers: dockerd, containerd, the shim and runc, why Kubernetes skips Docker, and images it cannot see.
- [Containers 101](/fields/libraries-frameworks-containers/101-containers.md) — Containers from the ground up: the kernel they share, namespaces (what a process sees), cgroups (what it may use), and one built by hand without Docker.
- [Packages - Conda](/fields/libraries-frameworks-containers/101-conda.md) — Conda basics: creating, listing, removing and sharing environments, plus channels and the .condarc configuration file.
- [Singularity](/fields/libraries-frameworks-containers/101-singularity.md) — Singularity (rootless containers for HPC): installing it, building SIF images, converting from Docker, bind mounts and definition-file variables.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Containers 101](/fields/libraries-frameworks-containers/101-containers.md) — Containers from the ground up: the kernel they share, namespaces (what a process sees), cgroups (what it may use), and one built by hand without Docker.

</div>
