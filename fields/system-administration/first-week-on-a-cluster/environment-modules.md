<div class="ctx-data" hidden data-section="it-ran-before-lunch" data-text="PATH finds programs · LD_LIBRARY_PATH finds the libraries they need"></div>
<div class="ctx-data" hidden data-section="how-a-picture-viewer-stole-a-compiler" data-text="Loaded before lunch: gcc/15.2 and wavelib/1.0"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/first-week-on-a-cluster/">First Week on a Cluster</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/first-week-on-a-cluster/environment-modules">📍 Find in the palace</a></nav>

# The Compiler That Was Installed All Along: What module load Really Does

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 10 min read · Updated 26 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/software">software</a></div>
<!-- related-block -->
<div class="lab-line">Interactive lab: <a href="#/fields/system-administration/first-week-on-a-cluster/environment-modules?id=try-it-which-gcc-runs">which gcc runs?</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md)

</div>


![A terminal. gcc refuses the option -std=c23. One line, module load gcc/15.2, and the same command works.](images/fw-modules-opening.svg)

Amal has a week. On Friday at ten she shows her group what happens to a wave when you change its settings, two hundred settings in all. Her laptop could do it, if it did nothing else for a whole day and she got everything right the first time. So on Monday morning she gets an account on the cluster, a folder of code from Idris, who left in the summer, and a one-line mail from Rafi, who runs the machines: *GCC 15 is installed, you're good to go.*

She isn't.

```text
# build wave.c with the 2023 version of the C language
$ gcc -std=c23 wave.c -o wave
gcc: error: unrecognized command-line option '-std=c23'; did you mean '-std=c2x'?
```

She reads the mail again. She checks the spelling of an option that's eight characters long. Then she writes the mail everybody writes on their first day: *Hi Rafi, I think GCC 15 is missing.*

Rafi's answer takes a minute. It's a listing of the file. GCC 15, installed on Thursday, right where he said.

So the compiler is there, and it can't be found. They're both telling the truth, and that's the thing to understand today.

> Day 1 of [Amal's first week](/fields/system-administration/first-week-on-a-cluster/README.md). By the end you'll know why a program you can see won't run, why one that ran before lunch won't start after it, and how a picture viewer can steal a compiler. The people are invented. Every command and message is real.

## Two people, one machine, two different answers

It feels as if a computer knows what's installed on it. It doesn't, and nobody ever told it. When you type `gcc`, your shell has never heard the word. All it has is a list of folders to look in, called **PATH**. It starts at the left end, opens one folder after another, and runs the first thing named `gcc` that it meets. Then it stops looking, very pleased with itself.

So "is GCC 15 installed?" was the wrong question. Rafi answered it, correctly, and it didn't help. The useful one is smaller: *which `gcc` do I get?*

```text
# which file would run, if I typed gcc now?
$ which gcc
/usr/bin/gcc
# and how old is that one?
$ gcc --version | head -1
gcc (Ubuntu 13.4.0-10ubuntu1.1) 13.4.0
```

Version 13. The option she wants arrived in 14. This compiler isn't broken and it isn't being difficult. It's being asked about something that happened after its time.

And GCC 15? Sitting in a folder of its own, on nobody's list.

You might ask why Rafi doesn't simply put the new one where the old one is. He did that once, on another machine, in his first year. By the afternoon he'd met a person whose thesis only builds with the old one, and who had eleven days left. Forty people share this cluster, and between them they need every version at the same time. So all of them stay, side by side, and each person says which one is theirs today.

There's a word for saying it.

## The command that installs nothing

`module load`. It's on the first page of every cluster's welcome guide, and most people type it for years without knowing what it does, because it works. Amal has just been burned by something that was supposed to work, so she looks before she loads. Two commands let you do that, and neither changes anything:

```text
# what is there to load? (D) marks the default version
$ module avail
   gcc/14.3    gcc/15.2 (D)    viewer/1.4    wavelib/1.0

# and what would this one do to me?
$ module show gcc/15.2
family("compiler")
prepend_path("PATH","/shared/apps/gcc/15.2/bin")
```

She expected something bigger. An installer, a download, at least a progress bar. It's one line that matters, and it says: take this folder and *prepend* it to `PATH`, which is a long word for "put it in front".

That's a **module**. A small file with an edit to your list. The compiler was already there, and after loading it's exactly as much there as before. What changed is who gets asked first:

![The shell walks PATH from left to right. Before: /usr/local/bin has no gcc, /usr/bin has gcc 13.4 and it runs. After module load gcc/15.2 a new folder stands in front, its gcc 15.2 is found first, and the old one is still there but never reached.](images/fw-sc-path.svg ':class=scrolly')

1. You type `gcc`. The shell starts at the left end of the list.
2. No `gcc` in the first folder. There is one in `/usr/bin`: version 13.4. It runs, and the search is over.
3. `module load gcc/15.2` puts one folder in front of all the others.
4. Same word, new search: 15.2 is met first. The old one is still installed, just never reached.

```text
# put GCC 15.2 in front
$ module load gcc/15.2
# the same question as this morning
$ which gcc
/shared/apps/gcc/15.2/bin/gcc
```

Same machine, same word, another answer. She deletes the second mail to Rafi, the one she hadn't sent yet.

<details class="callout tip hint ari">
<summary>Ari's rule: ask <code>which</code> before you ask the admins</summary>

"It isn't installed" and "it isn't first on my list" look the same from the keyboard. `which gcc` tells them apart in one second, and `type -a gcc` lists every copy the shell can see, in the order it would pick them.

</details>

It builds now. By noon she has a program that runs, and she goes to lunch thinking that Monday is done.

## It ran before lunch

Here's what she left behind. Idris's code borrows one function from a library called `wavelib`. That has a <span class="echo" tabindex="0" data-echo="a small file that puts a folder at the front of your shell&#x27;s list; it installs nothing">module</span> too, so she loaded it, built the program, and saw the first number of her week:

```text
# the library's module, then the build, then the program
$ module load wavelib
$ gcc -std=c23 wave.c -lwave -o wave
$ ./wave
wave(0.5) = 0.4792
```

After lunch she opens a fresh terminal to show it to the person at the next desk. Same program. Nobody has touched it.

```text
$ ./wave
./wave: error while loading shared libraries: libwave.so:
cannot open shared object file: No such file or directory
```

There's a special silence for programs that worked an hour ago.

The tempting move is to build it again, and it's worth resisting, because the message is more helpful than it looks. It doesn't say that `wave` is missing. `wave` was found, and it started. Then it asked for `libwave.so`, the file with the borrowed function in it, and nobody could tell it where that lives.

So starting a program takes *two* searches. First your shell looks for the program, in `PATH`. Then the system looks for the libraries the program needs, and one of the places it checks is a second list, with a much worse name: **LD_LIBRARY_PATH**. Loading `wavelib` had quietly filled in that one as well. The old terminal still has it. The new one has never heard of Monday morning.

You can watch the second search without running anything. `ldd` asks a program what it needs, and where each piece would come from:

```text
# in the new terminal: what does it need, and is it there?
$ ldd ./wave
	libwave.so => not found
	libc.so.6 => /usr/lib/x86_64-linux-gnu/libc.so.6
# load the library's module, and ask again
$ module load wavelib
$ ldd ./wave | grep libwave
	libwave.so => /shared/apps/wavelib/1.0/lib/libwave.so
```

*(Memory addresses cut.)* Two confusing messages in one day, and neither is confusing any more: each one says which search went wrong. There's a third in the family that she'll meet sooner or later. No need to learn the table, it'll be here:

| The message | What was missing | Where to look |
|---|---|---|
| `command not found` | the program | `PATH`: is its module loaded? |
| `cannot open shared object file` | a library it needs | `ldd`: load the module that has it |
| `unrecognized command-line option` | nothing, you met the wrong version | `which`: who is first? |

The neighbour is impressed, or polite. "Can I see what the wave looks like?"

## How a picture viewer stole a compiler

Of course. There's a viewer, and it has a <span class="echo" tabindex="0" data-echo="a small file that puts a folder at the front of your shell&#x27;s list; it installs nothing">module</span> like everything else here. Amal has `gcc/15.2` and `wavelib/1.0` loaded, she knows how this works now, and she types it without looking:

```text
$ module load viewer

The following have been reloaded with a version change:
  1) gcc/15.2 => gcc/14.3
```

Most people read that line the way you read the terms of a coffee-shop Wi-Fi. The picture opens, the neighbour nods, everybody is happy.

But look at what it says. She asked for a viewer, and her *compiler* changed. The viewer was built with GCC 14, so its <span class="echo" tabindex="0" data-echo="a small file that puts a folder at the front of your shell&#x27;s list; it installs nothing">module</span> brings GCC 14 along. And only one compiler can be loaded at a time: that was the other line in the file this morning, `family("compiler")`, the one it was easy to skip. Two can't sit in the same chair. Hers got up.

Fine, she thinks, I'll close it when I'm done. So she does:

```text
$ module unload viewer
$ module list
Currently Loaded Modules:
  1) wavelib/1.0
$ which gcc
/usr/bin/gcc
```

Read that last line again. It isn't 15. It isn't 14 either. The viewer took its own compiler home, and nobody gave hers back. She's on version 13, exactly where she stood at ten past nine, and this time the screen didn't say a word.

If she builds now, she gets this morning's error, in the afternoon, after it was fixed. That's how a person starts to suspect the cluster of having moods.

☕ Before you scroll: what could she have typed *before* loading the viewer to see this coming?

The same thing she typed this morning, with another name in it: `module show viewer`. It would have shown a `load("gcc/14.3")` line, in plain sight. And for afterwards there's `module list`, the shortest answer to "what am I standing on?". Whenever a cluster seems to have moods, ask that first. It's nearly always you, an hour ago.

> [!NOTE]
> This is Lmod, one of two programs that provide the `module` command. The other, Environment <span class="echo" tabindex="0" data-echo="a small file that puts a folder at the front of your shell&#x27;s list; it installs nothing">Modules</span>, can refuse with a conflict error where Lmod swaps. `module --version` tells you which one you have.

## The mail she doesn't have to write

It's five o'clock, and she adds up the day. Three surprises, and one cause. Every time, something she'd loaded was only true in one window, for a while. `module load` changes *this shell*. Close it, and it was never there.

On a Monday that's a small annoyance. But on Thursday night she wants to start two hundred runs and go home. Those runs won't have a person next to them who remembers what to load. If the answer lives in her head, it goes home with her.

So she writes it down, in the one place that will be there at night, the script itself:

```bash
#!/bin/bash
module purge                       # start from nothing
module load gcc/15.2 wavelib/1.0   # exactly these, versions included
module list                        # leave a note in the output file
./wave                             # the actual work
```

Each line is there because of something that happened today. `purge` throws out whatever a viewer may have left behind. The version numbers are for the morning when Rafi makes GCC 16 the default and doesn't think to tell her. And `module list` looks useless, until March, when somebody asks which compiler made the picture on slide 12.

> **If you keep one thing:** a module installs nothing. It moves a folder to the front of a list, for this shell only.

She sends Rafi a mail after all. *It was there. Sorry. Thanks!* He gets about one of those a week, and he keeps them.

There's one thing left on her list. The program is slow, and she has read that this cluster has a great many cores. Tomorrow she asks for eight of them. She'll [get eight of something](/fields/system-administration/first-week-on-a-cluster/first-job-script.md), too.

### Try it: which gcc runs?

> **What it shows:** the list your shell walks, and who wins after every load and unload.
> **Start with:** *The viewer trap*. Amal is on 13.4 and doesn't know it. Get her back to 15.2 in one move.

[Which gcc runs? lab](/fields/system-administration/first-week-on-a-cluster/labs/which-gcc.html#embed ':ignore')

## Run it yourself

<details>
<summary>The program and the module files behind this page</summary>

```c
// wave.c: needs C23 (constexpr) and one function from wavelib
#include <stdio.h>
#include <wavelib.h>

int main(void) {
    constexpr double x = 0.5;                  // constexpr: new in C23
    printf("wave(%.1f) = %.4f\n", x, wave(x)); // wave() lives in libwave.so
}
```

```lua
-- gcc/15.2.lua: the whole compiler module
family("compiler")                                 -- one compiler at a time
prepend_path("PATH", "/shared/apps/gcc/15.2/bin")  -- in front of the list
```

```lua
-- wavelib/1.0.lua: three lists for three moments
prepend_path("LD_LIBRARY_PATH", "/shared/apps/wavelib/1.0/lib")  -- running
prepend_path("LIBRARY_PATH", "/shared/apps/wavelib/1.0/lib")     -- linking
prepend_path("CPATH", "/shared/apps/wavelib/1.0/include")        -- compiling
```

```lua
-- viewer/1.4.lua: the line that swapped the compiler
load("gcc/14.3")                                   -- brings its own GCC
prepend_path("PATH", "/shared/apps/viewer/1.4/bin")
```

</details>

Run on Ubuntu 26.04 in a container, with Lmod 8.7.60 and the real GCC 13.4, 14.3 and 15.2. GCC 13 was made the system compiler for this page, `wavelib` is a one-line library, and the viewer is a stand-in that only prints its name. Environment Modules was not run here; its behaviour is from its manual.

## References

- [Lmod user guide](https://lmod.readthedocs.io/en/latest/010_user.html): `avail`, `spider`, `purge`, `save` and `restore`.
- [Lmod: the family directive](https://lmod.readthedocs.io/en/latest/050_lua_modulefiles.html): one compiler at a time.
- [Environment Modules: module(1)](https://modules.readthedocs.io/en/latest/module.html): the other `module` command, and its conflicts.
- [GCC 14 changes](https://gcc.gnu.org/gcc-14/changes.html): the release that added `-std=c23`.
- [ld.so(8)](https://man7.org/linux/man-pages/man8/ld.so.8.html): where the system looks for libraries, in order.

<!-- related-block -->
<div class="see-also">

**See also**

- [It Worked Every Time I Ran It: Bash Scripts, and What Changes Under cron](/fields/system-administration/linux-basics/bash-scripting.md) — Bash scripting from the first script to cron, covering the shebang, running a script, variables, input and output, conditions, loops and functions, with every example run and every trap shown.
- [Sixteen Workers, Four Times Faster](/business/hpc-industry/102-hpc.md) — A gentler HPC introduction from a Coursera course: filesystems, supercomputer architecture, modules, Slurm jobs, memory models, parallelism and high throughput computing.
- [The Library That Was Right There: Configuring a Build, and Why find_package Fails](/programming/software-skills-and-tools/build-process.md) — Why and how to configure the build of a Linux package, how CMake works in phases, why find_package fails and how to read its search log, and how to clean a build safely.
- [Your First Week on a Cluster, on One Page](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) — Quick guide: the module commands, one job script to copy, Python in a job, threads or processes, and the pipes that question a pile of logs. Commands and fixes only.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Sixteen Workers, Four Times Faster](/business/hpc-industry/102-hpc.md) — A gentler HPC introduction from a Coursera course: filesystems, supercomputer architecture, modules, Slurm jobs, memory models, parallelism and high throughput computing.
- [Your First Week on a Cluster, on One Page](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) — Quick guide: the module commands, one job script to copy, Python in a job, threads or processes, and the pipes that question a pile of logs. Commands and fixes only.

</div>
