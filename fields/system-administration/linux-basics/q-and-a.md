<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/q-and-a">📍 Find in the palace</a></nav>

# System Administration - Questions & Answers

<!-- related-block -->
<div class="reading-time">52 min read · Updated 17 Dec 2026</div>


Practice questions of the kind that turn up in Linux admin interviews and exams. Each one has the short answer first, then a look under the hood: the real command, the real output, and often the system call or the bytes behind it.

Everything marked as output was run on **Ubuntu 26.04.1** (kernel 7.0). Commands that need root, such as `useradd`, `rpm` and `tcpdump`, ran in a throwaway Ubuntu 26.04 [VM](/references/glossary?id=vm "Virtual Machine: A computer emulated in software, running its own operating system on top of a host.") that was destroyed afterwards. Where the original answer turned out to be wrong, the correction sits in a `[!NOTE]` box next to it; the original answer is left in place.

## What is the location for subdirectories for local programs and executables for user and administrative commands?

Choose from [/mnt, /user, /opt, /tmp]

Answer: The correct answer is **/opt**.

The **/opt** directory is a standard location for installing locally compiled applications in Linux. It is typically used for software that is not packaged or distributed by the system's package manager. This allows users to install and manage these applications independently of the system's package management system.

The other options are not correct:
- /mnt is used for mounting removable media, such as USB drives and CD-ROMs.
- /usr is a standard location for system-wide applications and data.
- /tmp is a temporary directory that is used for storing temporary files.

### Under the hood: what the shell does with these directories

A directory is only "where programs live" if the shell looks there. The shell searches the directories in `$PATH`, left to right, and runs the first match. On this machine the system part of that list reads:

```text
/usr/local/sbin
/usr/local/bin
/usr/sbin
/usr/bin
/sbin
/bin
```

`/opt` is not in it. Whatever you install under `/opt` stays invisible by bare name until you add it (point 4 below).

```text
# ls -l is the long listing; -d shows the folders themselves, not what is
# inside
$ ls -ld /opt /usr/local /mnt /tmp
drwxr-xr-x   2 root root 4096 Sep 11  2024 /mnt
drwxr-xr-x   8 root root 4096 Sep 21 07:19 /opt
drwxrwxrwt 311 root root 6280 Dec 11 10:25 /tmp
drwxr-xr-x  13 root root 4096 Nov 30  2025 /usr/local
```

`/mnt`, `/opt` and `/usr/local` are root-owned and `drwxr-xr-x`. `/tmp` is different: `drwxrwxrwt` means everyone can write, and the trailing `t` (the sticky bit) stops users deleting each other's files.

> [!NOTE]
> The wording of the question describes `/usr/local`, not `/opt`: the Filesystem Hierarchy Standard puts locally installed commands in `/usr/local/bin` and `/usr/local/sbin`, which are already on `$PATH` above. `/opt` is for self-contained add-on packages, each in its own `/opt/<package>` directory. The expected answer is `/opt` only because `/usr/local` is not among the four choices (`/user` is not a real path; the original treated it as `/usr`).

### Examples of how to use the /opt directory

1- To install a locally compiled program called my_program in the **/opt** directory, you would use the following command:
```bash
# sudo runs the command as root (needed to write under /opt); cp copies the
# file
sudo cp my_program /opt/
```

2- To create a subdirectory for a specific program in the **/opt** directory, you would use the following command:
```bash
# mkdir creates the folder (as root here)
sudo mkdir /opt/my_program
```

3- To execute a program that is installed in the /opt directory, you would need to specify the full path to the executable file. For example, to execute the my_program program, you would use the following command:
```bash
/opt/my_program
```

4- You can also add the /opt/ directory to the system's PATH environment variable. This will allow you to execute programs that are installed in the /opt directory from anywhere on the system.

> [!NOTE]
> The original command in example 2 was written `sudo mkdir **/opt**/my_program`, with stray Markdown asterisks inside the code. Typed as it was, the shell treats `**/opt**/my_program` as a path that does not exist:
> ```text
> $ mkdir **/opt**/my_program
> mkdir: No such file or directory
> ```

## Which term refers to the operating system that is being virtualized?

Choose from [Guest OS, Hypervisor, Host OS, VMM]

Answer: The correct answer is **Guest OS**.

A **Guest OS** is an operating system that is running on a virtual machine. A Virtual Machine is a software program that creates a simulated computer environment. This allows multiple operating systems to run on the same physical computer.

### What are Hypervisor, Host OS and VMM?

- A Hypervisor is a software layer that sits between the physical hardware and the guest OS. It is responsible for allocating and managing the physical resources to the guest OSs.
- A Host OS is the operating system that is installed on the physical hardware. It is responsible for managing the physical hardware and providing services to the guest OSs.
- A VMM (Virtual Machine Monitor) is another term for a hypervisor.

### Relationship diagram

Here is a diagram that shows the relationship between the different components of a virtualized environment:

```text
Physical Hardware
|
Hypervisor
|
Guest OS 1
|
Guest OS 2
```

> [!NOTE]
> The diagram stacks the guests as if Guest 2 ran on Guest 1. Both guests run directly on the hypervisor, side by side. And when the hypervisor is KVM, the "Host OS" and the hypervisor are the same Linux kernel: KVM is a kernel module, so Linux is both.

### Under the hood: how a guest can tell it is a guest

A guest does not need to be told. The [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") says so. Hypervisors set a bit in the result of the `CPUID` instruction, and Linux shows it as the `hypervisor` flag. This is the guest (the throwaway VM):

```text
# prints the virtualization type the system runs under, or none
$ systemd-detect-virt
kvm
# lscpu lists CPU details; grep -i ignores case, -E allows | to mean "or"
$ lscpu | grep -iE 'hypervisor|virtualization'
Virtualization:                          VT-x
Hypervisor vendor:                       KVM
Virtualization type:                     full
# -o prints only the match, -m1 stops after the first one, -w matches a whole
# word
$ grep -o -m1 -w hypervisor /proc/cpuinfo
hypervisor
# dmesg prints the kernel messages; grep keeps the matching line
$ dmesg | grep 'Hypervisor detected'
[    0.000000] Hypervisor detected: KVM
```

The last line comes from the first moment of boot: the kernel asks the CPU before it sets up anything else. On the physical machine the same commands answer differently, and show what the hypervisor itself needs:

```text
# prints the virtualization type, or none
$ systemd-detect-virt
none
$ grep -c -w -E 'vmx|svm' /proc/cpuinfo      # one per CPU thread; vmx = Intel VT-x, svm = AMD-V
32
# /dev/kvm is the device file of the kernel's KVM; ls -l shows type and
# permissions
$ ls -l /dev/kvm
crw-rw----+ 1 root kvm 10, 232 Dec 11 08:34 /dev/kvm
```

`vmx` is the hardware feature that lets a guest run directly on the CPU. `/dev/kvm` is the character device through which programs such as QEMU ask the kernel to create a guest.

## What is the command to set the execute permissions to all the files and subdirectories within the directory /home/user1/direct?

The command to set the execute permissions to all the files and subdirectories within the directory /home/user1/direct is:
```bash
# -R: the folder and everything under it; o+x: add execute for others (not
# owner, not group)
chmod -R o+x /home/user1/direct
```

- The chmod command is used to change the file permissions of a file or directory.
- The -R option tells chmod to recursively change the permissions of all the files and subdirectories within the specified directory.
- The o+x option tells chmod to add the execute permission to the "others" group.

To run this command, you would need to have sudo privileges. You can do this by typing sudo before the command. For example:
```bash
# the same, run as root with sudo
sudo chmod -R o+x /home/user1/direct
```

Once you have run this command, all the files and subdirectories within the /home/user1/direct directory will have the execute permission set for the "others" group. This means that anyone will be able to execute these files and directories, even if they do not own them.

Be careful when using this command, as it can give too much power to users who do not need it. It is generally best to only grant the execute permission to files and directories that need to be executed.

### Under the hood: one system call per file

A small tree with the files at `640` and the directories at `750`:

```text
# stat -c picks the output format: %A permission letters, %a octal, %n name
$ stat -c '%A %a %n' d d/f d/sub d/sub/g
drwxr-x--- 750 d
-rw-r----- 640 d/f
drwxr-x--- 750 d/sub
-rw-r----- 640 d/sub/g
```

Now run the command under `strace`, which prints every call the program makes to the kernel:

```text
# strace prints system calls; -f follows child processes, -e trace= keeps only
# the listed calls
$ strace -f -e trace=chmod,fchmodat,fchmodat2 chmod -R o+x d
chmod("d", 0751)                        = 0
fchmodat2(3, "f", 0641, AT_SYMLINK_NOFOLLOW) = 0
fchmodat2(3, "sub", 0751, AT_SYMLINK_NOFOLLOW) = 0
fchmodat2(4, "g", 0641, AT_SYMLINK_NOFOLLOW) = 0
+++ exited with 0 +++
# the same stat command again, to see the result
$ stat -c '%A %a %n' d d/f d/sub d/sub/g
drwxr-x--x 751 d
-rw-r----x 641 d/f
drwxr-x--x 751 d/sub
-rw-r----x 641 d/sub/g
```

Two things are visible here that the explanation above cannot show:

- **The kernel has no "recursive chmod".** `chmod -R` is a loop in the `chmod` program: it walks the tree and asks the kernel to change one file per call. A million files means a million calls.
- **The last digit went from 0 to 1.** Permissions are three octal digits, owner, group, others, and `x` is the value 1 in each. `o+x` touched only the last digit and left `75` and `64` alone.

> [!NOTE]
> The question asks for execute on *all* files, but `o+x` gives it to "others" only, and to every file, including plain data files such as `f` and `g` above. The owner and group parts stay as they were. If the aim is "make directories enterable, leave data files alone", the capital `X` does that: `chmod -R o+X dir` adds execute to directories (and to files that already have an execute bit somewhere) and skips the rest.
>
> `sudo` is also not required for your own files: the run above was by the owner. It is needed only when the files belong to someone else, as `/home/user1/...` does for any user except `user1`.

## Which of the following is a valid IPv4 address?

Choose from:
1. FE80::2E0:81FF:FE9C:EA58
2. 192.168.1.1
3. 2001:0bd8:85a3:0000:0000:8a2e:0370:7334
4. 127.0.01

The only valid IPv4 address in the list is **192.168.1.1.**

IPv4 addresses are made up of four numbers, each of which is between 0 and 255. The numbers are separated by periods.

The other addresses in the list are not valid IPv4 addresses:
- FE80::2E0:81FF:FE9C:EA58 is an IPv6 address.
- 2001:0bd8:85a3:0000:0000:8a2e:0370:7334 is another IPv6 address.
- 127.0.01 is an invalid IPv4 address because the fourth number is not between 0 and 255.

### Under the hood: three parsers, three answers

Ask the C library and Python's strict parser about the same four strings. `inet_pton` is the strict C parser; `inet_aton` is the old forgiving one that `ping` and `ssh` have always used:

```text
192.168.1.1          ipaddress=ok inet_pton=ok inet_aton->192.168.1.1
127.0.01             ipaddress=no inet_pton=no inet_aton->127.0.0.1
FE80::2E0:81FF:FE9C:EA58                  all no
2001:0bd8:85a3:0000:0000:8a2e:0370:7334   all no
```

(The last two rows are trimmed to the verdict: every IPv4 parser says no.) The surprise is the second row. `inet_aton` accepts `127.0.01` and turns it into `127.0.0.1`, and the system agrees:

```text
# ping -c1 sends one echo request and stops
$ ping -c1 127.0.01
PING 127.0.01 (127.0.0.1) 56(84) bytes of data.
64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.037 ms
```

The old rule is that a short address like `a.b.c` makes the last number fill all the remaining bits: in `127.0.01`, the `01` is a 16-bit field, so it becomes `0.1`. And a leading `0` means octal.

> [!NOTE]
> The reason the original gives, "the fourth number is not between 0 and 255", is wrong: there is no fourth number. `127.0.01` has three parts. It is rejected as a standard dotted-quad address because of its shape and the leading zero, and some tools still read it as `127.0.0.1`. Treat it as "invalid, and dangerous to accept": parsers that disagree about an address are a classic way to bypass an allow-list.

### Comparison between IPv4 & IPv6

| Feature | IPv4 | IPv6 |
|--|--|--|
| Address space | 4.3 billion addresses | 340 undecillion addresses |
| Header size | 20 bytes | 40 bytes |
| Fragmentation | Yes | No |
| NAT (Network Address Translation) | Yes | No |
| Security | Built-in security features are limited | Built-in security features are more robust |
| Deployment status | Widely deployed | Still being deployed |

Here are some additional key differences between IPv4 and IPv6:
- IPv4 addresses are 32-bit, while IPv6 addresses are 128-bit. This means that IPv6 has a much larger address space than IPv4, which is important for supporting the growing number of devices connected to the Internet.
- IPv4 headers are 20 bytes long, while IPv6 headers are 40 bytes long. This is because IPv6 includes additional fields, such as a flow label and an extension header field.
- IPv4 supports fragmentation, while IPv6 does not. **Fragmentation** is the process of breaking down large packets into smaller packets so that they can be transmitted over networks with smaller packet sizes. IPv6 does not require fragmentation because it uses a larger packet size.
- IPv4 uses NAT to translate private IP addresses to public IP addresses. NAT is necessary because there are not enough public IPv4 addresses for all of the devices connected to the Internet. IPv6 does not require NAT because it has a much larger address space.
- IPv4 has built-in security features such as IP checksums and IP security (IPsec). However, these security features are limited. IPv6 has more robust built-in security features, such as IPsec and the use of stateless address autoconfiguration (SLAAC).
- IPv4 is widely deployed, while IPv6 is still being deployed. However, IPv6 is becoming increasingly important as the number of devices connected to the Internet continues to grow.

### Under the hood: the two headers, byte by byte

A ping to itself over the loopback interface, captured with `tcpdump -XX` (which dumps the bytes of the whole frame). First IPv4. The 14 bytes before the IP header are the Ethernet header; its last two bytes, `0800`, say "IPv4 follows":

```text
0x0000:  0000 0000 0000 0000 0000 0000 0800 4500
0x0010:  001c cae6 4000 4001 71f8 7f00 0001 7f00
0x0020:  0001 0800 fc86 fb77 0001
```

Start reading at `45`:

| Bytes | Meaning |
|--|--|
| `4` `5` | version 4; header length 5 words of 4 bytes = **20 bytes** |
| `00` | type of service |
| `001c` | total length: 28 bytes (20 of header + 8 of ICMP) |
| `cae6` | identification (used to put fragments back together) |
| `4000` | flags: `4` = "Don't Fragment"; fragment offset 0 |
| `40` | time to live: 64 |
| `01` | protocol: ICMP |
| `71f8` | header **checksum** |
| `7f000001` `7f000001` | source and destination: 127.0.0.1 |

The same ping over IPv6 (the Ethernet type is now `86dd`):

```text
0x0000:  0000 0000 0000 0000 0000 0000 86dd 6006
0x0010:  4fd6 0008 3a40 0000 0000 0000 0000 0000
0x0020:  0000 0000 0001 0000 0000 0000 0000 0000
0x0030:  0000 0000 0001 8000 8441 fb78 0001
```

| Bytes | Meaning |
|--|--|
| `6` | version 6 |
| `00` `64fd6` | traffic class, then a 20-bit **flow label** |
| `0008` | payload length: 8 |
| `3a` | next header: 58 = ICMPv6 |
| `40` | hop limit: 64 (the old TTL) |
| 16 bytes, 16 bytes | source `::1`, destination `::1` |

Total: 8 bytes of fixed fields plus two 16-byte addresses = **40 bytes**. The picture also shows something the table cannot: IPv6 has **no header checksum**. IPv4 has one (`71f8`) that every router must recompute because the TTL changes; IPv6 dropped it. The two 16-byte addresses are also why the header doubled while carrying fewer fields.

> [!NOTE]
> Three of the claims above are looser than the table suggests:
> - **Fragmentation.** The reason is not "a larger packet size". In IPv6 the *routers* no longer fragment; the sending host finds the smallest packet size on the path (path MTU discovery) and, if it must, fragments itself with an extension header. Every IPv6 link must carry at least 1280-byte packets.
> - **IPsec.** IPv6 originally required IPsec support; that requirement was relaxed to "should" (RFC 6434, later RFC 8504). IPsec works with IPv4 too, so it is not a difference in what is possible.
> - **NAT.** IPv6 does not *need* NAT for address shortage; address translation for IPv6 does exist, but I did not test it. The header sizes and the address-space numbers (2^32 and 2^128) are correct.

## When the real interval timer expires, which signal is generated?

When the real interval timer expires in Linux, the **SIGALRM** signal is generated. This signal is sent to the process that created the timer.

The real interval timer is a timer that counts down in real time, also known as wall clock time. When the timer expires, the **SIGALRM** signal is generated and the timer is reset to the specified interval.

The **SIGALRM** signal can be used to implement a variety of features, such as alarms, timeouts, and periodic tasks.

### C Code Example for Real Interval Timer Alarm

Here is an example of how to use the real interval timer to set an alarm:
```c
#include <signal.h>

// runs when the SIGALRM signal arrives
void alarm_handler(int signum) {
  // Do something when the alarm expires
}

int main() {
  // Set the real interval timer to expire in 5 seconds
  // timer: first SIGALRM after 5 seconds, then every 5 seconds
  setitimer(ITIMER_REAL, &(struct itimerval){ { 5, 0 }, { 5, 0 } }, NULL);

  // Install a signal handler for the SIGALRM signal
  // when SIGALRM arrives, call alarm_handler
  signal(SIGALRM, alarm_handler);

  // Do something while the alarm is running

  // Wait for the alarm to expire
  // sleep until any signal arrives
  pause();

  return 0;
}
```
When the alarm expires, the alarm_handler() function will be called.

> [!NOTE]
> This example does not compile as written: it lacks `#include <sys/time.h>` and `#include <unistd.h>` for `setitimer()` and `pause()`. It also starts the timer *before* the handler is installed, so a very short timer could fire while `SIGALRM` still has its default action, which is to kill the process.

### Under the hood: the same idea, compiled and traced

Here is a version that compiles. It installs the handler first, arms a 1-second repeating timer, and sleeps in `pause()` until three alarms have arrived:

```c
#include <signal.h>
#include <stdio.h>
#include <sys/time.h>
#include <unistd.h>
// counter the handler increments; sig_atomic_t is safe to update inside a
// handler
static volatile sig_atomic_t n;
// the handler: add 1 each time the signal arrives
static void on_alarm(int s){ (void)s; n++; }
int main(void){
  // sigaction installs the handler for SIGALRM
  struct sigaction sa={0}; sa.sa_handler=on_alarm; sigaction(SIGALRM,&sa,NULL);
  struct itimerval it={{1,0},{1,0}};           /* interval, first expiry */
  // start the timer
  setitimer(ITIMER_REAL,&it,NULL);
  // sleep until a signal arrives; repeat until three have been counted
  while(n<3) pause();
  // print the count
  printf("got SIGALRM %d times\n",(int)n);
  return 0; }
```

Under `strace -tt`, with the clock on the left:

```text
10:26:06.783391 rt_sigaction(SIGALRM, {sa_handler=0x5b3043d271c9, ...}, NULL, 8) = 0
10:26:06.783447 setitimer(ITIMER_REAL, {it_interval={tv_sec=1, tv_usec=0}, it_value={tv_sec=1, tv_usec=0}}, NULL) = 0
10:26:06.783484 pause()                 = ? ERESTARTNOHAND (To be restarted if no handler)
10:26:07.783914 --- SIGALRM {si_signo=SIGALRM, si_code=SI_KERNEL} ---
10:26:07.784134 rt_sigreturn({mask=[]}) = -1 EINTR (Interrupted system call)
10:26:07.791373 pause()                 = ? ERESTARTNOHAND (To be restarted if no handler)
10:26:08.783758 --- SIGALRM {si_signo=SIGALRM, si_code=SI_KERNEL} ---
```

Read it top to bottom:

1. `rt_sigaction` registers the handler. `signal()` and `sigaction()` both end in this one system call.
2. `setitimer` hands the timer to the **kernel**. The program does nothing more; there is no thread counting.
3. `pause()` puts the process to sleep. It is not using the CPU.
4. A second later, the kernel's timer fires and **the kernel** sends the signal (`si_code=SI_KERNEL`, not a process). `pause()` is interrupted, the handler runs, and `rt_sigreturn` returns from it.
5. The next alarm arrives at `07.78`, `08.78`: exactly one second apart, because `it_interval` re-armed the timer. That is the "reset to the specified interval" of the explanation.

How does the kernel know which signals a process handles? It keeps a bit mask per process, visible in `/proc`:

```text
# SigCgt is the bitmask of signals the process catches (has a handler for);
# <pid> is the process id
$ grep -E '^SigCgt' /proc/<pid>/status
SigCgt: 0000000000002000
```

`0x2000` is bit 13 set (counting from 0), which is signal number **14**: `SIGALRM`.

### Other Available Signals

| Signal | Name | Description | Number | When to use |
|--|--|--|--|--|
| SIGHUP | Hangup | Sent to a process when its controlling terminal is hung up. | 1 | To terminate a process gracefully when its controlling terminal is hung up. |
| SIGINT | Interrupt | Sent to a process when the user presses Ctrl+C. | 2 | To terminate a process immediately when the user presses Ctrl+C. |
| SIGTERM | Terminate | Sent to a process to terminate it gracefully. | 15 | To terminate a process gracefully, giving it a chance to clean up before exiting. |
| SIGKILL | Kill | Sent to a process to terminate it immediately. | 9 | To terminate a process immediately, even if it is not responding to signals. |
| SIGSTOP | Stop | Sent to a process to stop it. | 19 | To stop a process temporarily, so that it can be continued later. |
| SIGCONT | Continue | Sent to a stopped process to continue it. | 18 | To continue a process that has been stopped by a SIGSTOP signal. |
| SIGPIPE | Broken pipe | Sent to a process when it writes to a pipe without a process connected to the other end. | 13 | To notify a process that it has written to a pipe that has no readers. |
| SIGPOLL | Poll | Sent to a process when an event occurs on an explicitly watched file descriptor. | 29 | To notify a process that an event has occurred on a file descriptor that it has marked for polling. |
| SIGCHLD | Child | Sent to a process when one of its child processes terminates. | 17 | To notify a process that one of its child processes has terminated. |
| SIGUSR1 and SIGUSR2 | User | User-defined signals that can be used for any purpose. | 10 and 12 | To implement custom functionality in a process. |

> [!NOTE]
> The numbers in this table come from `kill -l` and Python's `signal` module on x86-64 Linux. The original table listed SIGSTOP as **17**, which is SIGCHLD's number; SIGSTOP is **19**. `SIGPOLL` is the old name for `SIGIO`: both are 29 (Python printed `SIGIO 29` twice). Signal numbers also differ between architectures, so scripts should use names: `kill -STOP`, not `kill -19`.

### Execute a signal: [kill, signal()]

There are two ways to execute each signal in Linux:
- Using the kill command.
- Using the signal() function.

**Using the kill command**

The kill command is used to send signals to processes. To send a signal to a process, use the following syntax:
```bash
# send the signal with that number to the process with that id
kill -<signal number> <pid>
```
Where:
- -signal number is the number of the signal to send.
- <pid> is the process ID of the process to send the signal to.

For example, to send the SIGINT signal to the process with the PID 1234, you would use the following command:
```bash
# 2 = SIGINT (the signal Ctrl-C sends), sent to process 1234
kill -2 1234
```

You can also use the killall command to send a signal to all processes that match a given name. For example, to send the SIGKILL signal to all processes named my_process, you would use the following command:
```bash
# killall works by process name; -9 = SIGKILL (cannot be caught)
killall -9 my_process
```

Stop, continue and kill a real process, and read what the kernel says about it:

```text
# & runs sleep in the background; $! is the id of that last background job
$ sleep 100 & P=$!
# STOP freezes the process; its State line in /proc/<pid>/status shows it
$ kill -STOP $P; grep '^State' /proc/$P/status
State:	T (stopped)
# CONT lets it run again
$ kill -CONT $P; grep '^State' /proc/$P/status
State:	S (sleeping)
# KILL ends it; wait collects it; $? is the exit status (128 + signal number
# after a signal)
$ kill -KILL $P; wait $P; echo $?
137
```

`137` is `128 + 9`: the shell reports "killed by signal 9" as 128 plus the signal number. `kill` is not a way to "kill" anything in particular; it is a way to **send** any signal, and the kernel does the rest. `SIGSTOP` and `SIGKILL` are the two a program cannot catch or ignore, which is why they always work.

**Using the signal() function**

The signal() function is used to install a signal handler for a specific signal. When a signal is received, the signal handler will be called.

To install a signal handler for a specific signal, use the following syntax:
```c
# signal() tells the kernel which function to call when that signal arrives
signal(<signal number>, <signal handler>)
```
Where:
- <signal number> is the number of the signal to install a signal handler for.
- <signal handler> is a function that will be called when the signal is received.

For example, to install a signal handler for the SIGINT signal, you would use the following code:
```c
#include <signal.h>

// handler: called when SIGINT (Ctrl-C) arrives
void sigint_handler(int signal) {
  // Do something when the SIGINT signal is received.
}

int main() {
  // register sigint_handler for SIGINT
  signal(SIGINT, sigint_handler);

  // ...

  return 0;
}
```

When the SIGINT signal is received, the sigint_handler() function will be called.

## Which command is used to view the current IP address configuration for all network interfaces on a Linux system?

Choose from [netstat, ifconfig, route, ipconfig]

The command to view the current IP address configuration for all network interfaces on a Linux system is **ifconfig**.

The **ifconfig** command is a network administration tool that displays information about network interfaces and is used to configure them. It can be used to display the IP address, subnet mask, broadcast address, and MAC address for each network interface.

To view the IP address configuration for all network interfaces, simply run the following command:
```bash
# ifconfig prints the network interfaces and their addresses (older tool; ip
# replaces it)
ifconfig
```

This will output a list of all network interfaces on the system, along with their current configuration.

Here is an example of the output of the ifconfig command (illustrative output from the original page, not captured from a machine):
```text
eth0      Link encap:Ethernet  HWaddr 00:00:00:00:00:00
          inet addr:192.168.1.100  Bcast:192.168.1.255  Mask:255.255.255.0
          inet6 addr: fe80::200:ff:fe00:0/64 Scope:Link
          UP BROADCAST RUNNING MULTICAST  MTU:1500  Metric:1
          RX packets:10000 errors:0 dropped:0 overruns:0 frame:0
          TX packets:10000 errors:0 dropped:0 overruns:0 carrier:0
          collisions:0 txqueuelen:1000
          RX bytes:1000000 (976.6 KiB)  TX bytes:1000000 (976.6 KiB)

lo        Link encap:Local Loopback
          inet addr:127.0.0.1  Mask:255.0.0.0
          inet6 addr: ::1/128 Scope:Host
          UP LOOPBACK RUNNING  MTU:65536  Metric:1
          RX packets:0 errors:0 dropped:0 overruns:0 frame:0
          TX packets:0 errors:0 dropped:0 overruns:0 carrier:0
          collisions:0 txqueuelen:1000
          RX bytes:0 (0.0 B)  TX bytes:0 (0.0 B)
```

This output shows that the system has two network interfaces: eth0 and lo. The eth0 interface is an Ethernet interface, and the lo interface is a loopback interface.

The IP address for the eth0 interface is 192.168.1.100, and the subnet mask is 255.255.255.0. This means that the system is on the 192.168.1.0 subnet.

> [!NOTE]
> `ifconfig` comes from the old `net-tools` package, which is **not installed** on Ubuntu 26.04: `command -v ifconfig` finds nothing. Its replacement is `ip` from `iproute2`, which is installed. The `Link encap:` style of output above is also from that old era.

### Under the hood: ip talks to the kernel over netlink

```text
# ip is the modern network tool; -4 IPv4 only, -o one line per address, "addr
# show lo" = addresses of lo
$ ip -4 -o addr show lo
1: lo    inet 127.0.0.1/8 scope host lo\       valid_lft forever preferred_lft forever
# -br prints a brief table
$ ip -br -4 addr
lo               UNKNOWN        127.0.0.1/8
...
```

`-br` is the brief one-line-per-interface form. Where does `ip` get this from? `strace` shows it does not read a file; it opens a **netlink** socket to the kernel and asks:

```text
socket(AF_NETLINK, SOCK_RAW|SOCK_CLOEXEC, NETLINK_ROUTE) = 3
sendmsg(3, {... nlmsg_type=RTM_GETLINK, ... IFLA_IFNAME, "lo"} ...) = 40
sendto(3, [[{nlmsg_len=24, nlmsg_type=RTM_GETADDR, nlmsg_flags=NLM_F_REQUEST|NLM_F_DUMP, ...
```

`RTM_GETLINK` means "tell me about this link" and `RTM_GETADDR` "dump all addresses". The numbers you see are the kernel's own state, not a configuration file.

### How to get the network address from the IP address & subnet mask?

To know where the system is on a subnet, you can use the subnet mask. The subnet mask is a 32-bit number that is used to divide an IP address into two parts: the **network address** and the **host address**.

**The network address** is the portion of the IP address that identifies the subnet. The **host address** is the portion of the IP address that identifies the individual device on the subnet.

To calculate the network address, you can use the following formula:

$$Network\ address = IP\_address \& subnet\_mask$$

Where:
- IP address is the IP address of the system.
- Subnet mask is the subnet mask of the subnet.

For example, if the IP address of the system is 192.168.1.100 and the subnet mask is 255.255.255.0, then the network address is calculated as follows:
```bash
Network address = 192.168.1.100 & 255.255.255.0 = 192.168.1.0
```

Therefore, the system is on the 192.168.1.0 subnet.

The `&` is a plain bitwise AND on the 32 bits, which is what a router does for every packet. Here it is as bits:

```text
192.168.1.100   11000000 10101000 00000001 01100100
255.255.255.0   11111111 11111111 11111111 00000000
                -----------------------------------
AND             11000000 10101000 00000001 00000000  = 192.168.1.0
```

Wherever the mask has a 1, the address bit is kept; wherever the mask has a 0, the bit is cleared. The same thing in the shell, one octet at a time:

```text
# $(( )) does integer math; & is bitwise AND between each address byte and the
# mask byte
$ echo "$((192&255)).$((168&255)).$((1&255)).$((100&0))"
192.168.1.0
```

The original also suggested `ifconfig eth0` to read the address and mask of one interface; that is `ip -4 addr show dev eth0` today, and the `inet` line carries both: `192.168.1.100/24`, where `/24` is the mask written as the count of 1 bits (`255.255.255.0` is 24 ones).

## In Linux everything is stored as a [executables, file, directory, none of the above]

The correct answer is **file**.

In Linux, everything is stored as a **file**. This includes programs, directories, and even hardware devices. This makes it easy to manage and access all data on the system using a consistent set of tools and commands.

Here are some examples of **files** in Linux:
- Programs: /bin/ls, /usr/bin/firefox, etc.
- Directories: /home, /usr/share, etc.
- Hardware devices: /dev/tty0, /dev/sda, etc.

Files in Linux are identified by their path, which is a string that represents the location of the file on the system.

For example, the path to the ls command is /bin/ls. This means that the ls command is located in the /bin directory.

Files in Linux can also have different permissions, which control who can read, write, and execute the file. For example, the ls command is executable by everyone, so anyone can run it.

The concept of everything being a file is one of the core principles of Linux, and it makes the operating system very powerful and flexible.

### Under the hood: what "file" means to the kernel

The `ls -l` first character tells you what kind of file it really is:

```text
# ls -l: the first letter shows the type, c = character device, b = block
# device
$ ls -l /dev/null /dev/tty /dev/nvme0n1
crw-rw-rw- 1 root root   1, 3 Dec 10 22:35 /dev/null
crw-rw-rw- 1 root tty    5, 0 Dec 10 22:35 /dev/tty
brw-rw---- 1 root disk 259, 0 Dec 10 22:35 /dev/nvme0n1
# stat -c: %F = file type, %n = file name
$ stat -c '%F: %n' /bin/ls /home /dev/null /dev/log /proc/loadavg /dev/nvme0n1
symbolic link: /bin/ls
directory: /home
character special file: /dev/null
symbolic link: /dev/log
regular empty file: /proc/loadavg
block special file: /dev/nvme0n1
```

`c` is a character device, `b` a block device, `d` a directory, `l` a symbolic link. The two numbers on a device (`1, 3`) are the **major and minor number**: the major picks the driver in the kernel, the minor a unit of it. A device file is not storage; it is a handle to a driver.

The most surprising line is the file that is "empty":

```text
# %s = size in bytes
$ stat -c '%s bytes' /proc/loadavg
0 bytes
# cat prints the file
$ cat /proc/loadavg
0.15 0.11 0.18 4/1574 100193
# strace -e trace=openat,read: show only the open and read calls that cat
# makes
$ strace -e trace=openat,read cat /proc/loadavg
openat(AT_FDCWD, "/proc/loadavg", O_RDONLY|O_CLOEXEC) = 3
0.15 0.11 0.18 1/1577 100198
```

`stat` says size 0, `cat` prints a line, and running it again gives different numbers. The kernel writes the answer *at the moment you read*; nothing is stored. `cat` does not know the difference: `openat`, `read`, the same two calls as for a text file. That is the real content of "everything is a file": one small set of calls (`open`, `read`, `write`, `close`) works on disk files, devices and kernel state alike.

> [!NOTE]
> "Stored as a file" is the quiz's phrase; more exactly, much of what you reach by a path name is not stored at all (`/proc`, `/dev`, `/sys`). And not everything has a path: an unnamed pipe or a socket is reached by a *file descriptor* without any name in a directory. On this system `/bin/ls` is itself a symbolic link, to `/usr/bin/ls`, and that `ls` is a Rust reimplementation (`ls --version` prints `ls (uutils coreutils) 0.10.0`), not the GNU one.

## Which file contains the configuration for the rsyslogd daemon?

The configuration file for the rsyslogd daemon is **/etc/rsyslog.conf**. This file contains the rules that rsyslogd uses to filter and log messages.

### What is rsyslogd?

**Rsyslogd** is a powerful logging tool that can be used to collect and log messages from a variety of sources, including system logs, application logs, and custom logs. Rsyslogd can also be used to forward logs to remote servers, such as a central log server.

The rsyslog.conf file is a text file that is divided into sections. Each section contains a set of rules for filtering and logging messages. The most important section is the global section, which contains global settings for rsyslogd.

Here is an example of a simple rsyslog.conf file:
```text
global {
  defaultModuleOutputRate = 100
}

*.*                  -/var/log/syslog
```

This file tells rsyslogd to log all messages to the /var/log/syslog file. The *.* rule matches all messages, and the -/var/log/syslog action tells rsyslogd to write the messages to the /var/log/syslog file.

You can customize the rsyslog.conf file to meet your specific needs. For example, you can create different rules to filter and log messages from different sources, or you can configure rsyslogd to forward logs to remote servers.

For more information on the rsyslog.conf file, please see the rsyslog documentation: https://www.rsyslog.com/doc/v8-stable/configuration/index.html

### Under the hood: test the example, then follow a message

`rsyslogd -N1` checks a configuration without starting the daemon. The example above, dropped into `/etc/rsyslog.d/` on the VM (rsyslog 8.2512):

```text
# -N1 only checks the configuration for errors; it does not start anything
$ rsyslogd -N1
rsyslogd: error during parsing file /etc/rsyslog.d/90-page.conf, on or before line 1: syntax error on token '{'
rsyslogd: could not interpret master config file '/etc/rsyslog.conf'.
```

The `global { ... }` block is not valid rsyslog syntax, so rsyslog refuses to start with it. A single rule, the part that matters, is valid:

```text
# print the rule file
$ cat /etc/rsyslog.d/90-page.conf
*.*  -/var/log/qa-demo.log
$ rsyslogd -N1
rsyslogd: End of config validation run. Bye.
# restart rsyslog to load the rule; logger -t qa sends a test message tagged
# qa
$ systemctl restart rsyslog; logger -t qa "to the rule"
# print the log file the rule writes to
$ cat /var/log/qa-demo.log
2026-12-11T07:30:34.246408+00:00 qa-lab qa: to the rule
```

(The file also holds the daemon's own start-up messages, which `*.*` catches too; only the last line is ours.) In a rule, `*.*` is `facility.priority`: all facilities, all priorities. The leading `-` on the file name tells rsyslog not to flush to disk after every line, which is faster and risks the last few lines in a crash.

How does the message get from `logger` to the file? Not through a file:

```text
# /dev/log is the socket programs write syslog messages to; ls -l shows where
# the link points
$ ls -l /dev/log
lrwxrwxrwx 1 root root 28 Dec 11 07:27 /dev/log -> /run/systemd/journal/dev-log
```

`/dev/log` is a Unix socket owned by **systemd-journald**. Programs write to it, journald stores the message, and passes a copy to rsyslog; at start-up rsyslog reports `imuxsock: Acquired UNIX socket '/run/systemd/journal/syslog' (fd 3) from systemd`. The real work on Ubuntu is in the rules that ship in `/etc/rsyslog.d/50-default.conf`:

```text
auth,authpriv.*			/var/log/auth.log
*.*;auth,authpriv.none		-/var/log/syslog
kern.*				-/var/log/kern.log
mail.*				-/var/log/mail.log
```

> [!NOTE]
> `/etc/rsyslog.conf` is the *main* file, but on Ubuntu it mostly loads modules and includes `/etc/rsyslog.d/*.conf`, where the rules are. The example's `global { }` block is not current rsyslog syntax (the modern form is `global(...)`), and the example's behaviour of logging everything to `/var/log/syslog` is already what the default rules do, with the `auth` messages sent to `auth.log` instead.

## What is the role of the Free Software Foundation?

Choose from:
1. to promote the use of free software.
2. to provide legal protection for Linux developers.
3. to develop the Linux kernel.
4. to promote the use of proprietary software.

The correct answer is **1- to promote the use of free software**.

### Free Software Foundation (FSF)

The Free Software Foundation (FSF) is a non-profit organization that promotes the use of free software and defends the rights of software users. The FSF's mission is to "preserve, protect, and promote the freedom to use, study, distribute, and modify computer software."

The other options are not correct:
- 2- to provide legal protection for Linux developers - The FSF does provide legal support to free software developers, but this is not its primary role.
- 3- to develop the Linux kernel - The Linux kernel is developed by a community of volunteers, and the FSF is not directly involved in its development.
- 4- to promote the use of proprietary software - The FSF is opposed to the use of proprietary software, which it believes restricts the freedom of software users.

The FSF plays an important role in the free software community by advocating for the use of free software, developing and distributing free software, and providing educational resources about free software. The FSF also works to protect the rights of software users by defending against software patents and digital restrictions management (DRM).

The FSF works to promote free software through a variety of initiatives, including:
- Developing and distributing free software, such as the GNU operating system.
- Providing educational resources about free software.
- Advocating for policies that support free software.
- Defending the rights of software users.

The FSF is a leading voice in the fight against software patents and digital restrictions management (DRM). The FSF also works to promote the use of free software in government and education.

Here are some of the FSF's most notable contributions to the free software movement:
- The GNU General Public License (GPL), which is the most widely used free software license.
- The GNU Compiler Collection (GCC), which is the most widely used compiler suite in the world.
- The GNU Emacs text editor.
- The GNU Debugger (GDB).
- The GNU Bash shell.

### Under the hood: the FSF's name is in the tools you run

This one is about people and licences, not commands, but the work shows up on your own machine. Two tools from the list above, on Ubuntu 26.04:

```text
# head -2 keeps only the first two lines
$ gcc --version | head -2
gcc (Ubuntu 15.2.0-16ubuntu1) 15.2.0
Copyright (C) 2025 Free Software Foundation, Inc.
# sed -n '1p;3p' prints only lines 1 and 3
$ bash --version | sed -n '1p;3p'
GNU bash, version 5.3.9(1)-release (x86_64-pc-linux-gnu)
License GPLv3+: GNU GPL version 3 or later <http://gnu.org/licenses/gpl.html>
```

The copyright line names the FSF, and the licence line is the GPL: the licence is what lets anyone study, change and share the program. The kernel is a separate project (also under the GPL, version 2), which is why the FSF is "not directly involved" in it. Not everything on the system is GNU any more: the `ls` and `env` here report `uutils coreutils 0.10.0`, a Rust rewrite under a different licence.

## To create a user account ram, the mailbox of ram should lie in the directory /var/temp. What line will you add in the file /etc/login.defs?

To create a user account ram with a mailbox in the directory /var/temp, you would add the following line to the /etc/login.defs file:
```text
MAIL_DIR /var/temp
```

This will tell the user creation utilities to create the mailbox for the user ram in the directory /var/temp.

Here is an example of the /etc/login.defs file with the line added:
```text
MAIL_DIR /var/temp

# ... other configuration options ...
```

Once you have made this change, you can create the user account ram using the following command:
```bash
# useradd creates a new user account
sudo useradd ram
```

This will create the user account ram with a mailbox in the directory /var/temp.

Note: Be careful when changing the /etc/login.defs file, as it contains important configuration options for the user creation utilities. If you are not sure what you are doing, it is best to consult with a Linux system administrator.

### Under the hood: the line is right, but it creates nothing by itself

On the VM, with `/var/temp` created and the line set (the stock value is `MAIL_DIR /var/mail`):

```text
# grep -n '^MAIL_DIR' /etc/login.defs
27:MAIL_DIR /var/temp
# useradd ram
# ls -l /var/temp /var/mail
/var/mail:
total 0

/var/temp:
total 0
```

Both directories are empty: the account was created, and no mailbox appeared anywhere. `man login.defs` explains why. `MAIL_DIR` says *where* a mailbox lives, and the parameter that says *whether* to create one lives in a different file: `CREATE_MAIL_SPOOL` in `/etc/default/useradd`, where Ubuntu ships it commented out (`# CREATE_MAIL_SPOOL=no`). Put it in `login.defs` and `useradd` refuses it: `configuration error - unknown item 'CREATE_MAIL_SPOOL'`. Set it in the right file and try again:

```text
# echo 'CREATE_MAIL_SPOOL=yes' >> /etc/default/useradd
# useradd ram
# ls -l /var/temp
-rw-rw---- 1 ram mail 0 Dec 11 07:29 ram
```

The mailbox is a file owned by `ram`, group `mail`, in the directory the line named.

That also answers who reads `login.defs`. It is not only the `login` program: `useradd`, `passwd` and the other shadow-utils tools read it when they run, which is why a bad item makes `useradd` complain immediately. The file is read at the moment of the action, so the change applies to accounts created after it, not to existing ones.

> [!NOTE]
> `/var/temp` is not a standard directory: the real one is `/var/tmp`. I created `/var/temp` for the test because the question names it. A mailbox placed in a temporary directory is also a poor idea for real mail.

### What is /etc/login.defs?

The /etc/login.defs file is a configuration file that defines the default settings for the login process on Linux systems. It contains a number of settings, such as the maximum number of failed login attempts, the minimum password length, and the password expiration policy.

The /etc/login.defs file is used by the login program, which is the program that is responsible for authenticating users and logging them into the system. When a user attempts to log in, the login program reads the /etc/login.defs file to determine the login settings.

Here is a list of some of the important settings in the /etc/login.defs file:

| Setting | Description |
|--|--|
| PASS_MAX_DAYS | This setting specifies the maximum number of days that a password can be used before it expires. |
| PASS_MIN_DAYS | This setting specifies the minimum number of days that a user must wait before changing their password. |
| PASS_MIN_LEN | This setting specifies the minimum password length. |
| PASS_WARN_AGE | This setting specifies the number of days before a password expires that the user will be warned. |
| FAILLOG_ENAB | This setting specifies whether or not to enable login failure logging. |
| CREATE_HOME | This setting specifies whether or not to create a home directory for a new user. |
| MAIL_DIR | This setting specifies the directory where user mailboxes are stored. |
| TMOUT | This setting specifies the maximum amount of time that a user is allowed to be inactive before they are automatically logged out. |

The /etc/login.defs file is a very important file for controlling the login process on Linux systems. By editing the /etc/login.defs file, you can customize the login settings to meet your specific needs.

For example, if you want to make the system more secure, you can increase the minimum password length and reduce the maximum number of failed login attempts. Conversely, if you want to make the system more convenient for users, you can increase the number of days that a password can be used before it expires and reduce the number of days before a user is warned about an expiring password.

What the file really says on Ubuntu 26.04:

```text
# -n adds line numbers, -E allows | as "or"; \s* allows leading spaces; shows
# the login defaults
$ grep -nE '^\s*(MAIL_DIR|PASS_MAX_DAYS|PASS_MIN_DAYS|PASS_WARN_AGE|LOGIN_RETRIES)' /etc/login.defs
27:MAIL_DIR        /var/mail
97:PASS_MAX_DAYS	99999
98:PASS_MIN_DAYS	0
99:PASS_WARN_AGE	7
133:LOGIN_RETRIES		5
```

`PASS_MAX_DAYS 99999` is "never expires" in practice (about 273 years). `LOGIN_RETRIES 5` is the number of password attempts per login.

> [!NOTE]
> Of the eight settings in the table, `man login.defs` on 26.04 documents `MAIL_DIR` and `CREATE_HOME` (I did not check the others) and has **no entry** for `PASS_MIN_LEN`, `FAILLOG_ENAB` or `TMOUT` (the manual page has no match for any of the three). From general knowledge, not tested here: minimum password length and failed-login lockout are handled today by PAM modules (`pam_pwquality`, `pam_faillock`), and `TMOUT` is a shell variable, set in a profile script. The line "the number of failed login attempts" the explanation mentions is `LOGIN_RETRIES`, which is not in the table.

## The switch for displaying hashes during rpm installation is? [-i, -h, -x, -v]

The switch for displaying hashes during RPM installation is **-h**.

The -h switch tells RPM to display a hash mark (#) for each file that is unpacked during the installation process. This can be useful for verifying that the files are being installed correctly and that they are not corrupted.

To use the -h switch, simply run the following command:
```bash
# rpm = Red Hat package tool: -i install, -h print progress hashes, -v more
# detail
rpm -ihv <package_name>
```

This will install the specified package (<package_name>) and display a hash mark for each file that is unpacked.

Here is an example of the output of the rpm -ihv command with the -h switch:
```text
# Installing package vim-8.2.4027-1.el9.x86_64
####################################
```
This output shows that the vim package is being installed and that all of the files have been successfully unpacked.

### Under the hood: the real output

A small RPM was built on the VM (RPM 6.0.1, 20 files in `/opt/hello-qa`) and installed three ways:

```text
# which short options rpm knows for i, h and v
$ rpm --help | grep -E '^ +-(i|h|v)\b'
  -h, --hash                         print hash marks as package installs
  -i, --install                      install package(s)
  -v, --verbose                      provide more detailed output
# an option rpm does not know gives an error
$ rpm -x
rpm: -x: unknown option
# -i installs; --nodeps skips the dependency check
$ rpm -i --nodeps hello-qa-1.0-1.noarch.rpm      # silent: no output, exit 0
$ rpm -ihv --nodeps hello-qa-1.0-1.noarch.rpm
Updating / installing...
   1:hello-qa-1.0-1       ( 16%)#     ...        ( 39%)########     ...        ( 100%)######## [100%]
```

(The line is a progress bar redrawn in place; the final state is the full row of `#` ending in `[100%]`.) So `-i` installs and prints nothing, `-v` adds the package name, `-h` adds the progress bar. The original grew `-h` from "a hash per file", but the bar is **proportional to the bytes unpacked**, not one mark per file.

> [!NOTE]
> The example output in the original (`# Installing package vim-...`) is not what rpm prints; the real output is the one above. `-x` is not an `rpm` option at all (`unknown option`). Also, `rpm -i` takes a package **file** (`hello-qa-1.0-1.noarch.rpm`), not just a name; `<package_name>` works only if the file is in the current directory under that name.

### Explaining the usage of switches [-i, -h, -x, -v]

The following are the usages of the switches -i, -h, -x, and -v:

| Switch | Usage |
|-|-|
| **-i** | The -i switch is used to enable interactive mode. When interactive mode is enabled, the program will prompt the user for input before continuing. This is useful for programs that require the user to make decisions during execution. |
| -h | The -h switch is used to display help for the program. This is useful for learning more about the program and its options. |
| -x | The -x switch is used to enable debug mode. When debug mode is enabled, the program will print additional information about its execution. This can be useful for troubleshooting problems with the program. |
| -v | The -v switch is used to enable verbose mode. When verbose mode is enabled, the program will print additional information about its execution. This can be useful for learning more about what the program is doing. |

For example, the following command will start the nano text editor in interactive mode:

```bash
nano -i my_file.txt
# This will allow the user to edit the file my_file.txt and then save it when they are finished.

nano -h
#This will display a list of all of the options that are available for the nano text editor.

nano -x my_file.txt
# This will print additional information to the console about the program's execution, such as the functions that are being called and the variables that are being used.

nano -v my_file.txt
# This will print additional information to the console about the program's execution, such as the key presses that are being detected and the files that are being read and written.
```

Ask the program itself. `nano 8.7.1` says:

```text
# keep only the help lines of these four options
$ nano --help | grep -E '^ *-(i|h|v|x)[ ,]'
 -h             --help                  Show this help text and exit
 -i             --autoindent            Automatically indent new lines
 -v             --view                  View mode (read-only)
 -x             --nohelp                Don't show the two help lines
```

> [!NOTE]
> The table describes what the letters *tend* to mean across tools, but there is no rule: each program defines its own. For `nano`, `-i` is **auto-indent** (not interactive mode), `-v` is **view mode** (read-only, not verbose), `-x` hides the help lines (not debug), and only `-h` is "help". For `rpm`, `-i` is install, `-h` hash marks, `-v` verbose, and `-x` does not exist. Never guess a switch: `--help` or `man` first. (`bash -x script.sh` does print each command as it runs, which is perhaps where the "debug" reading comes from.)

## Single Unix Specification (SUS) version 2 provides enhanced support for?

Choose from:
1. 8 bit unix
2. 16 bit unix
3. 32 bit unix
4. 64 bit unix

The Single UNIX Specification (SUS) Version 2 provides enhanced support for 64-bit UNIX. This means that SUSv2-compliant operating systems must support 64-bit data types and addresses. This is in contrast to SUSv1, which only required support for 32-bit data types and addresses.

### Importance of enhanced support

The enhanced support for 64-bit UNIX in SUSv2 is important because it allows applications to take advantage of the larger address space and processing power of modern 64-bit processors. This can lead to significant performance improvements for certain applications, such as scientific computing applications and large database applications.

In addition to enhanced support for 64-bit UNIX, SUSv2 also includes a number of other improvements, such as:
- Support for new programming languages, such as C++ and Python
- Support for new system calls and libraries
- Improved support for internationalization and localization
- Enhanced security features

SUSv2 is the standard for UNIX operating systems, and it is used by a wide variety of vendors, including IBM, Oracle, and Red Hat. This means that SUSv2-compliant operating systems are compatible with a wide range of applications and hardware devices.

> [!NOTE]
> Per the Open Group's own material on the specification ([What's new in Version 2](https://unix.net/version2/whatsnew), [UNIX 98 overview](https://unix.net/version2/unix98.html)): SUSv2 was published in **February 1997** and is the basis of the **UNIX 98** brand. Its 64-bit content is **large file support** (file offsets that are not limited to 32 bits, new `fseeko()`/`ftello()` functions, requirements on 27 commands) and the **LP64** C data model. It also added POSIX threads and optional realtime extensions. I found no support in those sources for the claims about C++ and Python, which are not UNIX interfaces, nor for the list of vendors; treat those lines as unverified.

### Under the hood: what "64-bit" means to a program

Two numbers are involved, and they are different things: how big a *pointer* is (the address space) and how big a *file offset* is (`off_t`). On this x86-64 machine:

```text
# getconf prints a system setting; LONG_BIT = bits in a C long (the word size)
$ getconf LONG_BIT
64
$ ./sz            # prints sizeof() for long, a pointer and off_t
sizeof(long)=8 sizeof(void*)=8 sizeof(off_t)=8
```

LP64 is the model where `long` and pointers are 64 bits (and `int` stays 32). `off_t` is 8 bytes, so a file position is a 64-bit number and a file can be larger than 2 GiB. On a 32-bit system, the *large file support* of SUSv2 is what made the same 64-bit `off_t` available to programs. The 32-bit side was **not run**: the machine has no 32-bit C library installed.

## Which command is used to create a new partition on a Linux system?

The command used to create a new partition on a Linux system is fdisk.

Fdisk is a text-based program that allows you to manage disk partitions. It can be used to create, delete, and modify partitions.

### How to create a new partition using fdisk

To create a new partition using fdisk, follow these steps:

1- Open fdisk by typing the following command:
```bash
# fdisk is the partition table editor; this opens it on the disk /dev/sda
fdisk /dev/sda
```

Replace /dev/sda with the device name of the disk that you want to partition.

2- Once fdisk is open, type the following command to create a new partition:
```text
# typed inside fdisk: n = new partition
n
```

3- Fdisk will prompt you to select the type of partition that you want to create. There are two main types of partitions: primary partitions and logical partitions. Primary partitions are directly accessible to the operating system. Logical partitions are created within extended partitions and are not directly accessible to the operating system.

For most cases, you will want to create a primary partition. To create a primary partition, type the following command:
```text
# typed inside fdisk: p = primary partition
p
```

4- Fdisk will prompt you to enter the partition number. Primary partitions can be numbered 1 to 4. Logical partitions can be numbered 5 and up.

Enter the partition number that you want to use and press Enter.

5- Fdisk will prompt you to enter the starting sector for the partition. Press Enter to use the default value.

6- Fdisk will prompt you to enter the ending sector for the partition. Enter the last sector of the partition and press Enter.

7- Fdisk will create the new partition.

8- To write the changes to the disk, type the following command:
```text
# typed inside fdisk: w = write the table to the disk and quit
w
```

9- Fdisk will quit.

Once you have created the new partition, you can format it with a filesystem and mount it.

### fdisk code example

Here is an example of how to use fdisk to create a new partition:
```text
fdisk /dev/sda

n
p
1
Enter partition size + cylinders or sectors (M or cyl): 1024M
First sector (2048-20638884): 2048
Last sector, + sectors or +size{K,M,G,T,P} (2048-20638884): 20638884

w
```
This will create a new primary partition on the disk /dev/sda that is 1024MB in size.

### Under the hood: do it on a file, read the bytes

You do not need a spare disk, or root, to try this: `fdisk` works on any file. A 64 MiB file stands in for a disk:

```bash
# truncate -s 64M makes a file of 64 MiB to play the part of a disk
truncate -s 64M disk.img
# printf feeds fdisk its keys: o = new empty DOS table, n = new partition, p =
# primary,
# 1 = number, empty line = default first sector, +16M = size, w = write
printf 'o\nn\np\n1\n\n+16M\nw\n' | fdisk disk.img
```

The input is the keystrokes of the steps above: `o` new empty DOS table, `n` new, `p` primary, `1` number, empty line = default first sector, `+16M` size, `w` write. The prompts as fdisk printed them:

```text
Command (m for help): Created a new DOS (MBR) disklabel with disk identifier 0x...
Partition type
   p   primary (0 primary, 0 extended, 4 free)
   e   extended (container for logical partitions)
Select (default p): Partition number (1-4, default 1): First sector (2048-131071, default 2048): Last sector, +/-sectors or +/-size{K,M,G,T,P} (2048-131071, default 131071):
Created a new partition 1 of type 'Linux' and of size 16 MiB.
```

Note `First sector (2048-131071)`: the first free sector is 2048, not 0, so the first 1 MiB is kept free for the table and boot code. A partition is "just" a start sector and a length. Where are they stored? In the first 512 bytes of the disk, the **MBR**. After the write, look at those bytes (the partition table starts at byte 446):

```text
# xxd hex-dumps; -s 446 skips the first 446 bytes, -l 66 shows 66 bytes (table
# and signature)
$ xxd -s 446 -l 66 disk.img
000001be: 0020 2100 832a 2802 0008 0000 0080 0000  . !..*(.........
000001ce: 002a 2902 8328 2008 0088 0000 0078 0100  .*)..( ......x..
...
000001fe: 55aa                                     U.
```

The first row is partition entry 1, 16 bytes (here from a run with two partitions; the second row is entry 2). Decoded by a short Python script:

```text
signature bytes 510-511: 55aa
entry 1: boot=0x00 type=0x83 first_lba=2048 sectors=32768  -> 16 MiB at byte 1048576
```

`83` at byte 4 of the entry is the type "Linux"; `0008 0000` is `0x00000800` = 2048 in little-endian (the first sector); `0080 0000` is `0x8000` = 32768 sectors, 32768 × 512 bytes = 16 MiB. The last two bytes, `55 aa`, mark the sector as a valid MBR. The table has room for four entries of 16 bytes, which is why the original says primary partitions are numbered 1 to 4: it is the size of the space.

> [!NOTE]
> The prompts in the original example (`Enter partition size + cylinders or sectors`) and the sector range (`2048-20638884`) are from an older fdisk and do not match each other (a 20638884-sector disk is about 9.8 GiB, not 1024 MB). The current prompt asks for `Last sector, +/-sectors or +/-size{K,M,G,T,P}`, so `+1024M` is the size form. Also, a logical partition lives inside an *extended* partition, which itself is a primary entry: that is how more than four fit. Logical partitions are "not directly accessible" only in the sense that they are reached through the extended partition's table. And a modern disk (for example the VM's, below) uses **GPT** instead of the MBR layout shown here; `fdisk` handles both.

## Which command is used to print a file?

The command to print a file in Linux is **lp**.

The lp command sends a file to the print queue. The print queue is a list of files that are waiting to be printed. Once a file is in the print queue, it will be printed when it reaches the front of the queue.

To use the lp command, simply type lp followed by the path to the file that you want to print. For example, to print the file myfile.txt, you would type the following command:
```bash
# lp sends a file to the printer
lp myfile.txt
```

You can also use the lp command to print multiple files at once. For example, to print the files myfile1.txt and myfile2.txt, you would type the following command:
```bash
# several files in one go
lp myfile1.txt myfile2.txt
```

The lp command has a number of options that can be used to control how the file is printed. For example, you can use the -n option to specify the number of copies to print, and the -d option to specify the printer to print the file on.

For more information on the lp command, please see the man page:
```bash
# man opens the manual page of lp
man lp
```

### Under the hood: lp does not print anything

`lp` is a client. It hands the file to the CUPS scheduler, a daemon, and the daemon owns the queue. On a machine with the CUPS scheduler running but no printer set up:

```text
# lpstat -r: is the print scheduler running?
$ lpstat -r
scheduler is running
# lp without -d uses the default printer
$ lp myfile.txt
lp: Error - No default destination.
# -n 2 = two copies, -d = the printer name to use
$ lp -n 2 -d nosuch myfile.txt
lp: Error - The printer or class does not exist.
```

Both options from the explanation work as written (`-n` copies, `-d` destination); the second error comes from the daemon, not from `lp`. Here is the conversation, as `strace` shows it:

```text
connect(3, {sa_family=AF_UNIX, sun_path="/run/cups/cups.sock"}, 22) = 0
```

`/run/cups/cups.sock` is a local Unix socket, and the protocol over it is IPP (the Internet Printing Protocol, the same as for a network printer). So "the print queue" is a data structure inside `cupsd`, not a directory you list.

## Which of the following commands is used to change the working directory? [cd, chdir, cdir, changedir]

The correct answer is **cd**.

The cd command is used to change the current working directory. The current working directory is the directory that the shell is currently in. When you run a command, the shell will execute it in the current working directory.

To use the cd command, simply type cd followed by the path to the new working directory. For example, to change the current working directory to the /home directory, you would type the following command:
```bash
# cd = change directory
cd /home
```

You can also use the cd command to change the current working directory to a subdirectory. For example, to change the current working directory to the Documents subdirectory of the /home directory, you would type the following command:
```bash
# cd = change directory
cd /home/Documents
```

### Under the hood: why cd cannot be a separate program

The working directory belongs to the **process**, and a child process cannot change its parent's. So `cd` has to run inside the shell itself. `strace` on a shell running `cd`:

```text
# strace -f -e trace=chdir,getcwd: show only those calls; bash -c runs the
# quoted text as a command
$ strace -f -e trace=chdir,getcwd bash -c 'cd /tmp && pwd'
chdir("/tmp")                           = 0
/tmp
+++ exited with 0 +++
```

The `chdir` system call is made by the `bash` process, with no child involved. (`chdir` is the name of the *system call*, and not a shell command, which is why it is not the right answer.) And `type` shows what the shell knows `cd` to be:

```text
# type tells what kind of command a name is
$ type cd
cd is a shell builtin
```

## Which of the following is not a BASH shell built-in command? [echo, rm, ls, cd]

The correct answer is **rm**.

rm is a utility command, not a Bash shell built-in command. Utility commands are external programs that are separate from the Bash shell. Built-in commands, on the other hand, are implemented within the Bash shell itself.

The other options are all Bash shell built-in commands:
- echo - Prints the specified arguments to standard output.
- ls - Lists the contents of the current directory or the specified directory.
- cd - Changes the current working directory.

Here is an example of how to use each of these commands:
```bash
# Echo the message "Hello, world!" to standard output.
echo "Hello, world!"

# List the contents of the current directory.
ls

# Change the current working directory to the `/home` directory.
cd /home
```

### Under the hood: ask the shell, not the quiz

```text
# type shows for each name whether it is a builtin or a program file
$ type cd echo rm ls pwd
cd is a shell builtin
echo is a shell builtin
rm is /usr/bin/rm
ls is /usr/bin/ls
pwd is a shell builtin
# -a shows every match, not only the first
$ type -a echo
echo is a shell builtin
echo is /usr/bin/echo
echo is /bin/echo
# compgen -b lists the shell builtins; wc -l counts the lines
$ compgen -b | wc -l
61
```

`type` reports how bash would run the word: a builtin, or a file on `$PATH`. Bash 5.3.9 has 61 builtins.

> [!NOTE]
> `ls` is **not** a builtin: bash finds it as `/usr/bin/ls`, exactly as it finds `rm`. So two of the four options are not builtins, and `rm` is the answer the quiz wanted; the original claim that "ls ... [is] a Bash shell built-in command" is wrong. `echo` is the interesting one: it is a builtin *and* a separate program (`/usr/bin/echo`), and the builtin is used first. On Ubuntu 26.04 that program is the Rust `uutils` one, not GNU's.

## What is the maximum length of a Linux filename?

The maximum length of a Linux filename is 255 bytes. This limit is imposed by the **VFS (Virtual File System)** layer of the Linux kernel.

However, it is important to note that some applications and file systems may have their own limits on filename length. For example, the NTFS file system used in Windows has a maximum filename length of 255 characters.

It is therefore generally best to avoid using filenames that are longer than 255 characters, even if the Linux kernel supports them. This will help to ensure that your files are compatible with all applications and file systems.

### Under the hood: bytes, not characters

```text
# getconf prints a limit: NAME_MAX = longest file name, PATH_MAX = longest
# path
$ getconf NAME_MAX /; getconf PATH_MAX /
255
4096
# touch creates the file
$ touch <255 letters a>          # works
$ touch <256 letters a>
touch: setting times of 'aaa…': File name too long
$ touch <127 x é>                # é is 2 bytes in UTF-8: 254 bytes, works
$ touch <128 x é>                # 256 bytes
touch: setting times of 'é…': File name too long
```

The limit is **255 bytes**, and in UTF-8 a character can take several. `strace` shows the kernel's error code is `ENAMETOOLONG`. `PATH_MAX` (4096) is the limit for a whole path, a separate limit from the 255 for one name.

### Tips for choosing filenames

Here are some tips for choosing filenames:
- Use descriptive filenames that are easy to remember.
- Avoid using spaces in filenames.
- Use underscores and hyphens to separate words in filenames.
- Avoid using special characters in filenames, such as !, @, and #.
- Keep filenames short and to the point.

### What is the Virtual File System (VFS)?

A virtual file system (VFS) is an abstraction layer that sits on top of physical file systems and provides a uniform interface to user applications. This means that user applications do not need to know about the specific physical file system that is being used to store their data. Instead, they can simply interact with the VFS, which will take care of translating their requests into the appropriate calls to the physical file system.

The VFS provides a number of advantages, including:
- Transparency: User applications do not need to know about the specific physical file system that is being used to store their data. This makes it easier to port applications to different platforms.
- Flexibility: The VFS can be used to support a variety of different physical file systems, including local file systems, network file systems, and remote file systems. This makes it easier to integrate different types of storage devices into a single system.
- Performance: The VFS can improve the performance of file system operations by caching frequently accessed data and by optimizing file system operations.

The VFS is a critical component of modern operating systems. It provides a layer of abstraction that allows user applications to interact with the file system in a uniform way, regardless of the underlying physical file system.

Here are some examples of VFS implementations:
- Linux VFS
- Unix System V File System (UFS)
- NTFS
- FAT
- XFS
- ZFS

VFS are used in a wide variety of applications, including operating systems, database management systems, and file sharing applications.

### Under the hood: one interface, many file systems, each with its own limit

The kernel keeps a list of the file system types it can use. `nodev` marks the ones with no disk behind them:

```text
# head -6 shows the first six lines; the file lists the filesystem types the
# kernel knows
$ head -6 /proc/filesystems
nodev	sysfs
nodev	tmpfs
nodev	proc
nodev	cgroup
nodev	cgroup2
nodev	devtmpfs
# df -T shows disk space with a Type column for the filesystem
$ df -T / /proc /dev/shm
Filesystem     Type    1K-blocks      Used Available Use% Mounted on
/dev/nvme0n1p2 ext4    490617784 378519036  87103268  82% /
proc           proc            0         0         0    - /proc
tmpfs          tmpfs     7784748         8   7784740   1% /dev/shm
```

The root is ext4, `/proc` is `proc`, `/dev/shm` is memory (`tmpfs`): three different file systems, opened with the same `openat` (as in the `cat /proc/loadavg` trace earlier). That is the VFS at work. Each file system also reports its own name limit:

```text
# stat -f asks about the filesystem, not the file: %T its type, %l its maximum
# name length
$ stat -f -c '%T name_max=%l' /mnt/v /       # /mnt/v is a vfat image, / is ext4
msdos name_max=1530
ext2/ext3 name_max=255
```

(`stat -f` prints the file system's magic number, not a clean name: ext4 shares one with ext2/ext3, and vfat shows as `msdos`.) The same test from the filename section, in a vfat image on the VM, shows the difference. 128 × `é` is 256 bytes, which ext4 refuses, and vfat accepts:

```text
vfat: 128 x é (=256 bytes) ok
touch: setting times of 'é…': File name too long          # the same name on ext4
```

> [!NOTE]
> The 255 limit is not a property of the whole VFS: ext4 enforces 255 *bytes*, vfat keeps names as up to 255 *UTF-16 characters* (so the kernel reports a larger byte limit), and the Windows NTFS limit is also 255 UTF-16 characters, not bytes. The list of "VFS implementations" in the original mixes the layer with real file systems: UFS, NTFS, FAT, XFS and ZFS are **file systems that plug into** the VFS; the VFS itself is the one Linux layer.

## What is LLIO?

Choose from:
1. stands for linux loader.
2. all of these.
3. is the linux boot loader.
4. is a tool used to boot the kernel on x86 hardware.

Option 4 is the correct answer.

LLIO stands for Linux Loader. It is a lightweight and efficient boot loader that is designed to be fast and reliable. LLIO is commonly used in embedded systems, such as routers and NAS devices, but it can also be used on personal computers.

LLIO is a stage 1 boot loader, which means that it is responsible for loading the stage 2 boot loader, which is typically the Linux kernel. LLIO is able to load the Linux kernel from a variety of devices, including hard drives, solid state drives, and USB drives.

LLIO is configured using the /etc/lilo.conf file. This file specifies the location of the Linux kernel and other boot loader options. LLIO is invoked by the BIOS or UEFI firmware when the system boots.

LLIO is a tool used to boot the kernel on x86 hardware. It is a lightweight boot loader that is designed to be fast and efficient. LLIO is also very versatile and can be used to boot a variety of operating systems, including Linux, Windows, and FreeBSD.

LLIO is a popular choice for use in embedded systems, such as routers and NAS devices. It is also used in some personal computers, such as the System76 Lemur Pro.

Here are some of the advantages of using LLIO:
- Fast and efficient boot times
- Versatile and can boot a variety of operating systems
- Lightweight and easy to use
- Open source and freely distributable

> [!NOTE]
> There is no "LLIO". The name in the question is a misspelling of **LILO**, the *Li*nux *Lo*ader, and everything the original says (`/etc/lilo.conf`, "stage 1 boot loader", the x86 PC) describes LILO. Since the answers include "all of these", the quiz's choice of option 4 is the one this page keeps, but note that options 1, 3 and 4 are all true of LILO, so "all of these" would be the more exact answer. Also: **UEFI is not supported** by LILO (it boots from the BIOS and the MBR), so "invoked by the BIOS or UEFI firmware" is wrong; the stage-2 loader is not "the Linux kernel" (stage 1 loads a second stage, which loads the kernel); and LILO's development ended in **December 2015** ([Wikipedia: LILO](https://en.wikipedia.org/wiki/LILO_(bootloader))), so the claims about embedded routers, NAS devices and the System76 Lemur Pro, and about it being used today on new systems, are unverified and likely out of date. Today's default is GRUB.

### Under the hood: a boot loader is 446 bytes in sector 0

What does a boot loader look like physically? Read sector 0 of the VM's disk (`/dev/vda`), the first 512 bytes the firmware loads:

```text
# dd copies raw bytes: if= is the input, one 512-byte block here; xxd hex-
# dumps it; sed prints chosen lines
$ dd if=/dev/vda bs=512 count=1 | xxd | sed -n '1p;28,32p'
00000000: eb63 9000 0000 0000 0000 0000 0000 0000  .c..............
000001b0: cd10 ac3c 0075 f4c3 0000 0000 0000 0000  ...<.u..........
000001c0: 0200 eeff ffff 0100 0000 ffff 3f01 0000  ............?...
000001d0: 0000 0000 0000 0000 0000 0000 0000 0000  ................
000001f0: 0000 0000 0000 0000 0000 0000 0000 55aa  ..............U.
# first 446 bytes (the boot code); strings keeps readable text; tail -2 the
# last two lines
$ dd if=/dev/vda bs=446 count=1 | strings | tail -2
GRUB
Geom
```

The layout is the one from the fdisk section: bytes 0-445 are **boot code** (machine code; it starts with a jump, `eb 63`, and the loader's own error messages are in there, hence the strings `GRUB` and `Geom`), bytes 446-509 are the partition table, and 510-511 are `55 aa`. Here the first table entry has type `ee`: the disk is **GPT**, and the MBR holds a "protective" entry that covers the disk so that old tools do not see free space. Whatever the loader is (LILO or GRUB), its first stage has to fit in 446 bytes, which is why it only finds and loads a bigger second stage.

## Which is the earliest and most widely used shell that came with the Unix system? [C shell, Bourne shell, Korn shell, Smith shell]

The earliest and most widely used shell that came with the Unix system is the **Bourne shell**. It was developed by Stephen R. Bourne in the early 1970s and was the default shell on most Unix systems until the 1990s.

The Bourne shell is a powerful and flexible shell that supports a wide range of features, including:
- Variables
- Functions
- Control flow statements
- I/O redirection
- Job control
- Shell scripts

The Bourne shell is still widely used today, and it is the basis for many other shells, such as the Korn shell and the Bash shell.

The other options are incorrect:
- C shell: The C shell was developed in the early 1980s and was inspired by the C programming language. It is a more powerful and flexible shell than the Bourne shell, but it is also more complex.
- Korn shell: The Korn shell was developed in the mid-1980s and is based on the Bourne shell. It adds a number of features to the Bourne shell, such as support for job control and shell scripts.
- Smith shell: The Smith shell is a relatively new shell that was developed in the early 2000s. It is a lightweight and efficient shell that is designed for use on embedded systems.

> [!NOTE]
> The history, from [Wikipedia: Thompson shell](https://en.wikipedia.org/wiki/Thompson_shell) and [Wikipedia: Bourne shell](https://en.wikipedia.org/wiki/Bourne_shell): the first Unix shell was Ken Thompson's, from the first version of Unix in **1971**, a plain command interpreter that was not meant for scripting. The Bourne shell was a rewrite by Stephen Bourne, shipped as the default shell of **Version 7 Unix** (usually dated **1979**), so "the early 1970s" in the original is wrong. "Earliest" in the question therefore fits the Thompson shell better, and "earliest *and* most widely used" is why the quiz picks the Bourne shell among the four. There is **no "Smith shell"** that I could find, and the original's description of it (and the other shells' dates and feature claims, which I did not check) is unverified. Note also that job control is not a Bourne-shell feature: it came with later shells.

### Under the hood: what runs when you type `sh` today

The Bourne shell's name lives on as a file name. On this system:

```text
# readlink -f follows the link to the real file
$ readlink -f /bin/sh
/usr/bin/dash
# list the valid login shells without the comment lines (-v = invert the
# match)
$ grep -v '^#' /etc/shells
/bin/sh
/bin/bash
/usr/bin/bash
/bin/rbash
/usr/bin/rbash
/usr/bin/sh
/bin/dash
/usr/bin/dash
/usr/bin/tmux
/usr/bin/screen
```

`/bin/sh` is a link to `dash`, a small POSIX shell, and not Bourne's code; `bash` (the *Bourne-again* shell) is the login shell. `/etc/shells` is the list of programs the system accepts as a valid login shell (`chsh` checks it). The same words, "sh", "Bourne", mean a *language* more than a program now: the POSIX shell language, with the Bourne shell as its ancestor.

# Credits
- [Intellipaat: Interview Questions](https://intellipaat.com/blog/interview-question/linux-interview-questions/#1)

<!-- related-block -->
<div class="see-also">

**See also**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.
- [The Checkpoint Nobody Else Could Overwrite: Linux File Permissions](/fields/system-administration/linux-basics/permissions/file-permissions.md) — Read, write and execute for owner, group and others, symbolic and numeric chmod, chown and chgrp, and what umask really does, told through a shared checkpoint a teammate could not overwrite.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
