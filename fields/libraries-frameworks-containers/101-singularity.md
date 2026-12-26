
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/libraries-frameworks-containers/">Libraries, Frameworks &amp; Containers</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/libraries-frameworks-containers/101-singularity">📍 Find in the palace</a></nav>

# 101 - Singularity

<!-- related-block -->
<div class="reading-time">Guide · 10 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/containers">containers</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Containers 101](/fields/libraries-frameworks-containers/101-containers.md)

</div>


# 1- Intro
Singularity is a rootless container solution, which means that we can bring up a container as user on a system, and the container process retains that user identity and cannot be used to gain additional privileges on the system.

Singularity uses image format called *Singularity Image Format* "SIF". This format is unique for only Singularity.

Singularity contains the ecosystem to integrate with other containers format like Docker.

Shared Working directory!
> It's also interesting to note that the current working directory within this container is the same as the current working directory outside the container on my host; This is possible because singularity mounts several directories from your host environment like /home into the container file by default; This gives the illusion of simply swapping the user space of your linux distribution while keeping all of your user data intact; this allows your containerized applications to read and write data within user owned locations just like they are being run natively on the host

A great 5-mins intro tutorial illustrated by CtrlQ channel on youtube, found [here](https://www.youtube.com/watch?v=UbxCwcreJqU&embeds_referring_euri=https%3A%2F%2Fapptainer.org%2F&source_ve_path=Mjg2NjY&feature=emb_logo).

# 2- Installation
Follow the steps in the INSTALL markdown file on [Singularity's Github](https://github.com/sylabs/singularity/blob/main/INSTALL.md).

when executing the ./mconfig to make the configuration file, some packages were not installed, so this error arise;
```bash
fuse / fuse3 (libfuse / libfuse3) headers are required to build squashfuse.
```

To solve this we need to install both libraries;
```bash
# install the FUSE development headers (needed to build squashfuse), RHEL-family
sudo yum install fuse-devel fuse3-devel
```
    - Note this also works with 'dnf'

# 3- Simple test - Docker alpine
To test, you can run a simple container of docker image for linux alpine
```bash
# open a shell inside an Alpine Linux container pulled from Docker Hub
singularity shell docker://alpine

# will be inside the shell of linux alpine
# to check os
# print the OS description file of the container
cat /etc/os-release
# The output should be linux alpine.
```
What is Alpine Linux?
> Alpine Linux is a security-focused, lightweight Linux distribution designed for power users who prioritize security, simplicity, and efficiency.

Why used with containers?
> Alpine's primary feature is its small size, which enables it to start quickly and run in environments very low in memory and storage, such as containers or embedded devices.
 
# 4- Build sif for Adder App
The script is provided in separate file, go check it.

To create a go module, follow along with this tutorial from [go.dev docs](https://go.dev/doc/tutorial/create-module).

To start your module, first use go mod init command:
```bash
# start a Go module named "adder" (creates go.mod)
go mod init adder
# go: creating new go.mod: module adder
```
According to the docs:
> The go mod init command creates a go.mod file to track your code's dependencies. So far, the file includes only the name of your module and the Go version your code supports. But as you add dependencies, the go.mod file will list the versions your code depends on. This keeps builds reproducible and gives you direct control over which module versions to use. 

To test adder.go locally:
```bash
# run the Go program directly with two arguments, 5 and 10
go run adder.go 5 10
# output: Result: 15
```

To build the app:
```bash
# build an image (.sif) from the definition file; --fakeroot: no sudo needed
singularity build --fakeroot adder.sif adder.def
```

--fakeroot: 
> This allows us to build our container as a normal user without any elevated privileges. If you wanted to omit this flag you would need to use sudo before running singularity in order to have elevated privileges on your system.

> Doing this allows you to pretend to be the root user inside of your container without actually granting singularity elevated privileges on host system.

![adder.sig](images/singularity-adder-sig.webp ':size=1280x484')
*Building Sif container for app adder*

To run the app:
```bash
# run the container's default action, passing 5 and 10 to the program
singularity run adder.sif 5 10
```

# 5- More Deeper Singularity Tech
Now we have our first impression of using Singularity, let's go deeper and understand more.
## 5.1- Two Ways to Build a Container

||Sandbox|Image|
|-|-|-|
|Details|"Which is really just a directory"!! Singularity support create a directory with the entire OS and some Singularity metadata in your current working directory.| "Immutable Images"!! we can build an image where the container encapsulates everything that cannot be modified, so our developing environment becomes eternal.
Benefits|During testing and debugging you may want an image format that is writable, you can also use *shell*, *exec* & *run* commands|This ensures reproducible and verifiable images.
|Code|singularity build --fakeroot --sandbox adder_sandbox/ adder.def|singularity build --fakeroot adder.sif adder.def

![sandbox image format](images/singularity-sandbox-format.webp ':size=786x262')
*Sandbox format is a directory with 21 files included*

Check Singularity docs for [Sandbox Directories](https://docs.sylabs.io/guides/3.5/user-guide/quick_start.html#sandbox-directories) sections.

## 5.2- Converting Images from One Format to Another
Using the *build* command, you can build a container from an existing container.

```bash
# Convert from a sandbox format to sif image immutable format.
singularity build new-sif sandbox
```

Note:
> Be careful of breaking the reproducibility if you have altered your sandbox outside of the context of definition file, so you are advised to exercise care.

## 5.3- Notice: Size Difference between [SIF, Sandbox] Formats
In the listing below, the sandbox shows 4096 bytes and the SIF file 108 MB. It looks as if the SIF format is much larger. It isn't: for a directory, `ls -l` prints the size of the directory entry, not of the files inside.

![size](images/singularity-image-size.webp ':size=1143x316')
*Converting from sandbox to sif format, and check the size*

To compare the two honestly, ask `du`, which adds up the contents:
```bash
# -s = one total per argument, -h = readable units
du -sh adder.sif adder_sandbox
```

A small Alpine image, built both ways with SingularityCE 4.6.0, gives:

|Format|Size|
|-|-|
|SIF|3.7 MB|
|Sandbox|8.8 MB|

The SIF is the smaller one, because it holds the filesystem compressed in a single file, next to its metadata (labels, environment variables, the definition file). The sandbox keeps the same files uncompressed in a normal directory, which is why you can edit them.

## 5.4- Immutable Images Modification?
To modify the content of an image:
1. it should first be in the *sandbox* format.
2. Add the option *--writable* to allow to modify the container, and the changes will actually be saved into the container and will persist across uses.
3. In case of root privileges required to install some apps, you will have to enter the container with *sudo* command from the start.
```bash
# open a shell where the sandbox folder can be modified (--writable)
singularity shell --writable <sandbox>

# same, as root; needed when the sandbox files belong to root
sudo singularity shell --writable <sandbox>
```
## 5.5- Inspect Definition File of a Container
To inspect the definition file that was used to build the image [both sif & sandbox] formats;
```bash
# print the definition file the image was built from
singularity inspect --deffile adder.sif
```

![inspect def file](images/singularity-inspect-def-file.webp ':size=1280x476')
*Inspect definition file of a Singularity image*

## 5.6- Running Container from Docker File
You can directly [build a container from a DockerFile](https://docs.sylabs.io/guides/latest/user-guide/build_a_container.html#building-from-dockerfiles), with Singularity starting version 4.1, using the [OCI Runtime Support](https://docs.sylabs.io/guides/latest/user-guide/oci_runtime.html#oci-runtime).
```bash
# build an image from a Dockerfile; --oci uses OCI mode
singularity build --oci adder.oci.sif ./Dockerfile
```
Notes:
- *--oci* Mode, does not mount a user's $HOME (similar to *--compat* in native mode); when tested it, there are no any mounted directories, so I have to do it manually using *--bind* .
    ```bash
    # run "ls" inside the container, in OCI mode
    singularity exec --oci adder.oci.sif ls
    # no output
    ```
- To solve this, instead of using --bind, we could simply use *--no-compat* option according to the [docs](https://docs.sylabs.io/guides/latest/user-guide/oci_runtime.html#running-existing-non-oci-singularity-containers).
    ```bash
    # same, with --no-compat to turn off compat behaviour
    singularity exec --oci --no-compat adder.oci.sif ls
    # output a directory contents
    ```

Older version, there are three options so far I know about:
1. Convert DockerFile to Definition file either manually, third-party tool, or even ChatGPT. Then build your container image normally.
2. Build a Docker image, then upload to the Docker server, then build the Singularity image from Docker image.
3. Build from Dockerfiles as regular (non-OCI-SIF) build

## 5.7- singularity.conf file
This file is used to edit all the configuration of singularity, could be found in **`/etc/singularity/singularity.conf`** when installed from a package. A build from source first creates it as `builddir/singularity.conf` inside the source folder.

You can edit the mount directories when a singularity container is running (mainly the system administrator task).

For more info in the [docs: The Singularity Config File](https://singularity-admindoc.readthedocs.io/en/latest/the_singularity_config_file.html#the-singularity-config-file) 

Also it could edit the config from the command line using the [*singularity config* command](https://docs.sylabs.io/guides/latest/user-guide/cli/singularity_config.html).

## 5.8- System Bind
For [Bind Paths and Mounts](https://docs.sylabs.io/guides/latest/user-guide/bind_paths_and_mounts.html#bind-paths-and-mounts), we can control to un/mount a directory to the container using *--no-mount*/*--bind*, regarding the configuration defined in *singularity.conf* file.

Example to unmount /home directory from the container:
```bash
# open a shell without mounting your home directory into the container
singularity shell --no-home adder.sif

# Equivalent to
singularity shell --no-mount home adder.sif
```
![unmount home](images/singularity-unmount-home.webp ':size=829x603')
*Unmount $HOME directory from Image*

```bash
# We only need to check if it's work, so we need to execute a simple command in the container, not running it all.

# General format: singularity exec --bind <target_dirs_to_mount, separated_by_comma>:<target mount point> <Container.sif> Command to execute
# run ls /mnt with ~/source mounted at /mnt (--bind source:target)
singularity exec --bind ~/source:/mnt adder.sif ls /mnt

# same command without the bind: /mnt is whatever is inside the image
singularity exec adder.sif ls /mnt
```
![bind option](images/singularity-bind-option.webp ':size=980x117')
*Bind directory into /mnt directory*

### --mount
Starting from v3.9, they added [flag --mount](https://docs.sylabs.io/guides/latest/user-guide/bind_paths_and_mounts.html#mount-examples) with the following format:
```bash
--mount type=bind,src=<source>,dst=<destination>[,<option>]...
```
This could be useful in case of a path containing ":", which is not possible with --bind
```bash
# Mount a path containing ':' (not possible with --bind)
$ singularity run \
    --mount type=bind,src=/my:path,dst=/mnt \
    mycontainer.sif

# Mount a path containing a ','
$ singularity run \
    --mount type=bind,"src=/comma,dir",dst=/mnt \
    mycontainer.sif
```

### SINGULARITY_BIND
In case you have lots of directories we need to bind into our container, it's better and more advanced to use the Singularity variable "*SINGULARITY_BIND*", and set its value to all directories you want to bind.
```bash
# Outside the container
# SINGULARITY_BIND: bind mounts (source:target, comma separated) for every run
export SINGULARITY_BIND="${WORKDIR}/run:/run,${WORKDIR}/file:/file"
```
- Yes you could use and host environment variables, as you are executing this command in the local host not container.

According to the [documentation](https://docs.sylabs.io/guides/latest/user-guide/build_env.html#environment-variables):
> If a flag is represented by both a CLI option and an environment variable, and both are set, the CLI option will take precedence. This is true for all environment variables with the exception of SINGULARITY_BIND and SINGULARITY_BINDPATH, which are combined with the --bind option / argument pair, if both are present.

## 5.9- Variable in .def File
According to ["Templating: How to Pass Values into Definition file"](https://docs.sylabs.io/guides/latest/user-guide/definition_files.html#templating-how-to-pass-values-into-definition-files) docs, Variables could be supported in def file using the {{ placeholder }}, and define the variables in *%arguments* section in def file.

Let's take an example of def file:
```def
Bootstrap: docker
From: rockylinux:9.3

%startscript
        export PATH={{ arg4 }}:$PATH

%runscript
        echo "here is arg1:" {{ arg1 }}
        echo "here is arg2:" {{ arg2 }}
        echo "here is arg3:" {{ arg3 }}
        echo "here is my local host PATH:" {{ arg4 }}
        echo "here is path inside container:" {{ $PATH }}

%arguments
        arg1="ARGUMENT_1st"
        arg2="ARGUMETN_2nd"
        arg3=$AHMED
        arg4=$PATH
```

Let's build this image:
```bash
# build the image from the definition file, again without needing root
singularity build --fakeroot rocky9.3.sif rocky9.3.def
```

Running this container results in:
```bash
here is arg1: ARGUMENT_1st
here is arg2: ARGUMETN_2nd
here is arg3: he_is_ME
here is my local host PATH: /usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
here is path inside container: {{ /usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin }}
```

### Setting Default Variables' Values
Using the 
### Assign build-time Variables' Values
Singularity gives you the capability to assign a new value to overwrite the default value defined in .def file during the build process of the container image.

This can be achieved by the option *--build-arg* :
```bash
# build and pass a value for the argument arg4 defined in the definition file
singularity build --fakeroot --build-arg arg4=<SOME_VALUE> rocky9.3.sif rocky9.3.def
```

You can set any value you want even if it's a environment variable of the local host (e.g. $PATH, etc...). 

![--build-arg](images/singularity-build-arg.webp ':size=1280x138')

# 6- Tips, Notes & Troubleshooting

|Tip, Note, Troubleshoot|Details|
|-|-|
Troubleshoot| If you receive warnings from the Perl language about the locale being incorrect, you can usually fix them with export LC_ALL=C
Note| Starting with v3.4.0, the encrypted containers became a feature, and the decryption occurs at runtime completely within kernel space, so there is no intermediate, decrypted version of the container on disk. Check [Encrypted Containers](https://docs.sylabs.io/guides/latest/user-guide/encryption.html#encryption).
Tip| It is recommended by sylabs (Singularity creators), and Dockers to not build containers using the root user, in this [blog](https://medium.com/sylabs/a-note-on-cve-2019-14271-running-untrusted-containers-as-root-is-still-a-bad-idea-245d227d4e02) talking about the Common Vulnerabilities and Exposures [CVE-2019-5736](https://nvd.nist.gov/vuln/detail/CVE-2019-5736), and how this motivate to build Singularity.</br> This vulnerability is categorized as a "container escape" vulnerability, meaning an attacker who exploits it could potentially escape from a container and gain root access to the host system by overwriting the host runc binary, so consequently obtain host root access.
Tip|From the [docs](https://docs.sylabs.io/guides/latest/user-guide/bind_paths_and_mounts.html#using-bind-or-mount-with-the-writable-flag), binding paths to non-existent points within the container can result in unexpected behavior when used in conjunction with the --writable flag, and is therefore disallowed. If you need to specify bind paths in combination with the --writable flag, please ensure that the appropriate bind points exist within the container. If they do not already exist, it will be necessary to modify the container and create them.
Tip| You can export $SINGULARITY_BIND as env variable with all directories you want to mount inside your container.
Tip| Not highly recommended to build a OCI-SIF container from Dockerfile using --oci, It may break any runscripts or conda environments in the container!. That's because the Singularity is not fully optimized for [OCI](/references/glossary?id=oci "Open Container Initiative: The open standards for container images and for running them, so that an image built with one tool runs in another.") standard container format yet. "They basically don't speak the same language!!".
Tip|Try to add more info/description for def file, to be documented, using sections {%labels, %help}, so you can easily use commands {inspect, run-help} to get that documentation. "A good container tells the user how to interact with it"</br>![Terminal output of singularity run-help and inspect showing a container's labels and metadata](images/singularity-run-help-inspect.webp ':size=958x331')

# 7- Apptainer
update: The new version of singularity is called [apptainer](https://apptainer.org/) one can install that easily on rockylinux.

# References
- Official Docs, located [here](https://docs.sylabs.io/guides/latest/user-guide/index.html).
- Apptainer (formerly Singularity), located [here](https://apptainer.org/).
- Tutorial of Singularity by hackmd, located [here](https://hackmd.io/@yihu3230/By1ipSiWF).
- Singularity Tutorial github, located [here](https://singularity-tutorial.github.io/03-building/).
- Useful create a systemd file for container in local machine, located [here](https://ciq.com/blog/managing-containerized-services-with-apptainer-and-systemd/).

<!-- related-block -->
<div class="see-also">

**See also**

- [101 - Docker](/fields/libraries-frameworks-containers/101-docker.md) — Docker from the first container to the first repair: containers vs virtual machines, images, daily commands, installing, checking for vulnerabilities, and GPUs.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [101 - Docker](/fields/libraries-frameworks-containers/101-docker.md) — Docker from the first container to the first repair: containers vs virtual machines, images, daily commands, installing, checking for vulnerabilities, and GPUs.

</div>
