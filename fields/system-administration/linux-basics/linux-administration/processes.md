<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/processes">📍 Find in the palace</a></nav>

# Chapter 7: Monitoring and Managing Linux Processes

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 12 min read · Updated 23 Dec 2026</div>


Something on the machine is too busy, and Sam has to find out what.

![Section title card with the prompt line monitoring_and_managing_linux_processes](images/linux-administration-i-31.webp ':size=1241x333')

Friday, 16:05. The build server crawls. Something is eating a whole [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU."), and Sam has about four jobs of his own running too. To fix it he needs to do four things, in order: find the process, tame the jobs he owns, stop the one that misbehaves, and watch the machine while it recovers.

Processes are how a Linux system does everything, so monitoring and managing them is how you keep it stable, use resources well and keep it responsive for users. This chapter takes those four steps one by one.

## Find it: `ps` and `pstree`

`ps` lists the running processes: each one's process ID (PID), CPU and memory use, and more, and you can customize the output to view specific details. To find the PID of a process that eats too much CPU:

```bash
# ps aux lists all processes (a = all users, u = user format, x = also those
# without a terminal)
# grep keeps only the lines that contain the process name
ps aux | grep <process_name>
```

Read it left to right:

| Piece | What it does |
|---|---|
| `ps` | "process status": lists information about running processes |
| `a` | processes of all users that have a terminal |
| `u` | user-oriented format: who started each process, plus CPU and memory usage |
| `x` | adds the processes that have no terminal, such as background and daemon processes |
| `\|` (pipe) | sends the output of `ps` as input to the next command |
| `grep <process_name>` | keeps only the lines that match the name you give it |

So `ps aux` produces the full list, with PIDs, users, CPU, memory and the command, and the pipe hands it to `grep`, which filters it down to the one you care about. With a process named "myapp":

```bash
# list all processes, keep the lines that mention myapp
ps aux | grep myapp
```

Here is `ps` and `ps aux` on a real machine:

![Terminal output of ps and ps aux listing running processes](images/linux-administration-i-32.webp ':size=787x189')

And `ps aux` piped through `grep bash`, which leaves only the matching lines, each with its PID, owner and other details:

![Terminal output of ps aux piped through grep bash, showing matching bash processes](images/linux-administration-i-33.webp ':size=1780x114')

For who started what, `pstree` draws the processes as a tree, which makes parents and children easy to see:

![Terminal output of pstree showing the process tree rooted at systemd](images/linux-administration-i-34.webp ':size=818x600')

`ps` and `pstree` together help you diagnose issues and understand how the processes on your system are connected. Sam has the PID. Before he stops it, a word on the jobs in his own terminal.

## Juggle your own jobs: `bg`, `fg`, `jobs`

A **job** is a command running under your current shell. Three commands move jobs between the foreground, where you interact with them, and the background, where they run without you:

| Command | What it does |
|---|---|
| `bg` | resumes a stopped job in the background, so it continues without interaction |
| `fg` | brings a background job to the foreground, to see its output or give it input |
| `jobs` | lists the jobs of your current shell session, background or stopped, with their job IDs |

Say you ran a command in the foreground by accident and it is hogging your terminal. Press `Ctrl+Z` to stop it, then `bg` to let it carry on in the background:

```bash
# Run a job in the foreground
myjob

# Suspend the job (press Ctrl+Z)
[1]+  Stopped    myjob

# Resume the job in the background using 'bg'
bg
[1]+ myjob &

# The job is now running in the background.
```

Or bring it back to interact with it directly, with `fg`:

```bash
# Run a job in the foreground
myjob

# Suspend the job (press Ctrl+Z)
[1]+  Stopped    myjob

# Resume the job in the foreground using 'fg'
fg

# You can now interact with the job.
```

To start a job in the background right away, end the command with `&`. Then `jobs` lists what is running:

![Terminal output of sleep 60 in the background followed by jobs showing it running](images/linux-administration-i-35.webp ':size=559x107')

```bash
# Start a job in the background
sleep 60 &

# List the background jobs
jobs
```

`sleep 60` waits for 60 seconds, and `&` keeps it out of your way. The output looks like this:

```bash
[1]+  Running                 sleep 60 &
```

`[1]+` is the job ID (1 here), and the job is running in the background. You can use that number to bring the job to the foreground or send it signals.

Which one when? It depends on whether you need to talk to the job:

| Run it in the foreground when... | Run it in the background when... |
|---|---|
| you need to interact with it directly, watch its output live and give it input | you want to multitask: start several things, like a download, a script and a compile, without waiting for each |
| you want immediate feedback, such as error messages and progress, for debugging | it does not need your constant attention, or it takes a long time (big transfers, backups, updates) |
| you want fine-grained control: pause, resume and stop it with shortcuts | a script should start it without blocking its own execution |

Sam's own jobs are tidy now. Time for the one that is not.

## Stop it: `kill` and `pkill`

`kill` ends a process by sending it a signal. It is a powerful tool for processes that misbehave or stop responding. `pkill` does the same, but it finds processes by name or other attributes instead of by number, which is more convenient for ending several at once.

| Command | What it does |
|---|---|
| `kill` | terminates a process by sending a signal, by PID |
| `pkill` | terminates processes by name or other attributes |

The polite way first. To ask the process with a given PID to end:

```bash
# kill sends a signal (SIGTERM by default) to the process with that id
kill <PID>
```

With a real PID, 1234:

```bash
# send the default signal (SIGTERM) to process 1234
kill 1234
```

By default `kill` sends TERM. A different signal goes after `-s`, by name or by number. To send HUP (hang-up) to process 5678:

```bash
# -s HUP names the signal to send to process 5678
kill -s HUP 5678
```

Or the same signal by its number (HUP is 1):

```bash
# the same signal by number: 1 = HUP
kill -1 5678
```

To end every process with a given name, use `pkill`:

```bash
# pkill finds processes by name instead of id
pkill myprocess
```

And the last resort. If the process does not answer TERM, the KILL signal (number 9) ends it by force:

```bash
# -9 = SIGKILL: the process cannot catch it
kill -9 1234
```

Replace 1234 with the real PID, and remember that stopping processes can affect system stability, so use these with care.

### The signals you will meet

| Signal | What it does |
|---|---|
| `SIGHUP` (1) | the hang-up signal, often used to tell a process to reload its configuration or restart |
| `SIGINT` (2) | the interrupt signal: what you send with `Ctrl+C` |
| `SIGQUIT` (3) | like SIGINT, but it also produces a core dump, which can help with debugging |
| `SIGKILL` (9) | forcefully terminates a process, with no cleanup: a last resort |
| `SIGUSR1` (10), `SIGUSR2` (12) | user-defined signals, for custom actions inside a process |
| `SIGPIPE` (13) | generated when a process writes to a pipe with no readers, which is how broken pipes are detected |
| `SIGALRM` (14) | the alarm signal: sets a timer that triggers an action after a specified time |
| `SIGTERM` (15) | asks a process to terminate gracefully, so it can clean up before exiting |
| `SIGCONT` (18), `SIGSTOP` (19) | `STOP` pauses a process and `CONT` resumes a paused one |

### Why `kill -9` is the last resort

TERM asks. KILL does not. With TERM, the process can clean up, save its state, release its resources and exit properly, which is why it is the preferred way. With KILL it is halted at once, with no chance to finish what it was doing. The advice is: try TERM first, and use `kill -9` only when the process is unresponsive and nothing else works.

The price of the shortcut:

| What can go wrong | Why |
|---|---|
| Data corruption | The process was in the middle of writing or changing data, and it is left inconsistent. |
| Leftovers on disk | Temporary files, lock files, PID files and shared memory segments stay behind, because removing them was the program's own job. The next start may refuse with "already running". Its memory, open files and sockets are not the problem: the kernel takes those back from any process that ends, however it ends. |
| Incomplete transactions | Operations that need proper cleanup, such as database updates, can be left half done. |

If it already happened, here is what to do about each damage. Not all of it can be fixed, and how bad it is depends on what the process was doing when it died:

| Problem | What to do |
|---|---|
| Corrupted data | Restore it from backups, if you have them. Consistency matters most for critical data. |
| Leftover files | Check that the process is really gone, then remove its stale lock, PID and temporary files. `ipcs -m` lists shared memory segments that nobody is attached to. |
| Applications with their own recovery (databases, for example) | Follow the recovery procedure in the application's documentation. |
| Damaged file system | Run a file system check, for example `fsck` on ext4 (next). |
| Stopped service | Once data and resources are sorted, restart the application or service. |
| It happening again | Better process management, monitoring and error handling; regular backups and data validation; better monitoring and logging, to catch issues earlier and avoid needing `kill -9` at all. |

### When the file system took the hit: `fsck`

`fsck` (file system consistency check) examines a file system and repairs inconsistencies. The exact tool depends on the file system type (ext4, xfs, btrfs...); `e2fsck` is the one for ext2, ext3 and ext4.

| Command | What it does |
|---|---|
| `fsck` | checks and repairs file systems for errors and inconsistencies |

> [!WARNING]
> Run `fsck` on an unmounted file system, or during system boot. Checking a mounted one can cause data corruption. For the root file system that means during boot or from a rescue environment, because you cannot unmount the root while you are using it.

The syntax, with `[options]` and `[device]` as placeholders you replace (switches such as `-f` and `-y` each have their own function):

```bash
# fsck checks and repairs a filesystem; [options] and [device] are
# placeholders
sudo fsck [options] [device]
```

A check of an unmounted data disk, repairing automatically where possible:

```bash
# unmount it first; fsck -y then answers yes to every repair question
sudo umount /dev/sdb1
sudo fsck -y /dev/sdb1
```

You cannot do that to `/`, because you are standing on it. Ask for the check at the next boot instead: add `fsck.mode=force` to the kernel line in the boot menu, and systemd checks the root file system before it is mounted for writing.

And the ext-family tool directly:

```bash
# e2fsck checks an ext2/3/4 filesystem; -f forces a check even if it looks
# clean
sudo e2fsck -f /dev/sdXY
```

- `sudo`: runs with superuser privileges, which file system checks require.
- `e2fsck`: checks and repairs ext2, ext3 and ext4.
- `-f`: forces the check even if the file system appears clean.
- `/dev/sdXY`: replace it with the device and partition you want to check; the first partition on the first SATA drive would be `/dev/sda1`.

It prints its progress, and what it repaired. A simplified example of the output (the placeholders stand for real numbers):

```text
e2fsck 1.45.6 (20-Mar-2020)
/dev/sdXY: clean, XXX/YYY files, ZZZ/TTT blocks
[...]
Pass 1: Checking inodes, blocks, and sizes
Pass 2: Checking directory structure
Pass 3: Checking directory connectivity
Pass 4: Checking reference counts
Pass 5: Checking group summary information
<file system details...>
<additional checks...>
/dev/sdXY: ***** FILE SYSTEM WAS MODIFIED *****
/dev/sdXY: XXX/YYY files (ZZ.Z% non-contiguous), PPP/RRR blocks
[...]
```

The output tells you how many files and blocks were checked and what was fixed. "FILE SYSTEM WAS MODIFIED" means changes were made to correct inconsistencies. You reach for `fsck` when you suspect file system errors, for maintenance, and as part of system recovery.

The process is gone. Did the machine recover?

## Watch it: `top` and `nice`

`top` is a dynamic, interactive tool with real-time information about the system's processes: CPU and memory use, process details and more. It is how you see which processes use too many resources, right now.

```bash
# top shows the running processes live
top
```

![Terminal output of top showing system summary and processes sorted by CPU usage](images/linux-administration-i-36.webp ':size=835x372')

Without options it opens a live screen, with the summary at the top and the processes below. What to look at, and the keys to use:

| On the screen | What it tells you, and what to press |
|---|---|
| Load averages | at the top: an overview of system activity |
| System information | memory usage, CPU statistics and more, in the header |
| Process list | sorted by CPU usage by default. Arrow keys to move; `k` to send a signal to the selected process (`15` for SIGTERM); `r` to renice it (change its priority); `q` to quit |
| Sorting | `P` sorts by CPU usage, `M` by memory usage |
| Filtering | `o` filters the processes by an attribute such as user or command name |
| Searching | `L` locates a string |
| Colours and settings | processes can be colour-coded by resource usage; `z` toggles colour, `Z` changes the colour mapping, and `W` writes your settings to the configuration file |
| Help | `h` shows the list of keyboard shortcuts |

If a process is not misbehaving, only greedy, you do not need to kill it. Give it a lower priority and let it yield: that is `nice`.

| Command | What it does |
|---|---|
| `nice` | adjusts the scheduling priority of a process: how it competes for CPU |

```bash
# nice -n 10 runs the command with niceness 10 (a lower priority)
nice -n 10 mycommand
```

`-n 10` sets the niceness to 10, and `mycommand` is the command or script to run. The value goes from -20 (highest priority) to 19 (lowest), with 0 the default. A process with a lower priority yields the CPU to higher-priority ones when they compete. Note that raising a process's priority (giving it more CPU time) typically needs superuser privileges, since lowering it is the thing a regular user is more commonly allowed to do.

Why -20 to 19? The range is inherited from Unix, where it has been used for decades, which is why Unix-like systems read the same values the same way:

| Value | Meaning |
|---|---|
| negative (down to -20) | higher priority: -20 is the highest, and -1 beats the default |
| 0 | the default: neither favoured nor penalized |
| positive (up to 19) | lower priority: 19 is the lowest, and it yields CPU time to the rest |

The feel of it is intuitive: a lower number says "this one is important". In practice you meet this range with `nice` and with `renice`, which changes the priority of a process that is already running.

Sam's build server is calm again. The next time something eats the CPU, he knows the four steps: find, tame, stop, watch. Next chapter: the processes that should always be running, and who starts them.

## Process questions

| Question | Answer |
|---|---|
| `ps` versus `top`? | `ps` is static: it lists processes once. `top` is dynamic: it gives real-time information about processes and system performance, is interactive, and updates continuously. |
| `kill` or `pkill`? | `kill` when you know the PID of the process. `pkill` to kill processes by name or other attributes. |
| How do you prioritize a process over others without killing them? | Change its nice value: a higher value gives lower priority, a lower value gives higher priority. For a process that is already running, use `renice`, for example `renice -n -10 -p 123` for PID 123. |

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
