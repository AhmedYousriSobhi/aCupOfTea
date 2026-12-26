---
id: environment-modules
title: "The Compiler That Was Installed All Along: What module load Really Does"
sidebar_label: "1. Environment modules"
order: 1
summary: The admins say the new compiler is installed, the shell says it isn't, and both are right. What a module changes, why the last one loaded wins, and why a program can be found and still not start.
level: beginner
type: [concept, guide]
status: stable
domains: [systems-and-hpc, system-administration]
tags: [hpc, software]
labs: [which-gcc]
relations:
  related: [build-process-cmake, hpc-gentle-introduction, bash-scripting-basics]
echoes:
  module: "a small file that puts a folder at the front of your shell's list; it installs nothing"
context:
  a-second-list-for-libraries: "PATH finds programs · LD_LIBRARY_PATH finds the libraries they need"
  the-viewer-that-changed-the-compiler: "Loaded before lunch: gcc/15.2 and wavelib/1.0"
story:
  hook: "the compiler that was installed, and couldn't be found by the person it was installed for"
  tell: "The admins listed the file. Her shell had never heard of the option, and neither of them was wrong."
  terms: [module, PATH, LD_LIBRARY_PATH, compiler]
---
# The Compiler That Was Installed All Along: What `module load` Really Does

![A terminal. gcc refuses the option -std=c23. One line, module load gcc/15.2, and the same command works.](images/fw-modules-opening.svg)

Monday, 09:10. Amal has a new account on the cluster, one small C program, and a mail from the admins: *GCC 15 is installed.*

Her shell disagrees.

```text
# build wave.c with the 2023 version of the C language
$ gcc -std=c23 wave.c -o wave
gcc: error: unrecognized command-line option '-std=c23'; did you mean '-std=c2x'?
```

She checks the mail. She checks the spelling. Then she asks the one question that was worth asking first: which `gcc` is this?

> Day 1 of [Amal's first week](/fields/system-administration/first-week-on-a-cluster/README.md). Three things to see today: how the shell picks a program, how it picks a library, and what a module does to both. Amal is invented; every command and message was run.

## The first one found wins

You type `gcc`. The shell has no idea what that is. It holds a list of folders called **PATH**, walks it from left to right, and runs the first `gcc` it meets. Then it stops looking.

```text
# which file would run?
$ which gcc
/usr/bin/gcc
# and how old is it?
$ gcc --version | head -1
gcc (Ubuntu 13.4.0-10ubuntu1.1) 13.4.0
```

GCC 13. The option `-std=c23` arrived in GCC 14, so this compiler has honestly never heard of it. The new one is on the disk too, in a folder that isn't on the list.

Why not just replace the old one? Because forty people share this machine, and one of them has a thesis that only builds with the old one. So a cluster keeps them all, side by side, and lets you choose.

The choosing is called a **module**.

## A module is an edit to your shell

Look before you load. `module avail` lists what there is, and `module show` prints what one would do, without doing it:

```text
# what can I load? (D) marks the default version
$ module avail
   gcc/14.3    gcc/15.2 (D)    viewer/1.4    wavelib/1.0

# what would this one change?
$ module show gcc/15.2
family("compiler")
prepend_path("PATH","/shared/apps/gcc/15.2/bin")
```

That second line is the whole trick. *Prepend* means "put it in front". Nothing is installed, nothing is copied. One folder goes to the head of the list:

![The shell walks PATH from left to right. Before: /usr/local/bin has no gcc, /usr/bin has gcc 13.4 and it runs. After module load gcc/15.2 a new folder stands in front, its gcc 15.2 is found first, and the old one is still there but never reached.](images/fw-sc-path.svg ':class=scrolly')

1. You type `gcc`. The shell starts at the left end of the list.
2. No `gcc` in the first folder. There is one in `/usr/bin`: version 13.4. It runs, and the search is over.
3. `module load gcc/15.2` puts one folder in front of all the others.
4. Same word, new search: 15.2 is met first. The old one is still installed, just never reached.

```text
# put GCC 15.2 in front
$ module load gcc/15.2
# ask the same question again
$ which gcc
/shared/apps/gcc/15.2/bin/gcc
```

<details class="callout tip hint ari">
<summary>Ari's rule: ask <code>which</code> before you ask the admins</summary>

"It isn't installed" and "it isn't first on my list" look the same from the keyboard. `which gcc` tells them apart in one second, and `type -a gcc` lists every copy the shell can see, in the order it would pick them.

</details>

So the error is gone. The next one was already waiting.

## A second list, for libraries

Amal's program borrows a function from a library, `wavelib`, which has a module of its own. She loads it, builds, and it runs:

```text
# the library's module, then the build, then the program
$ module load wavelib
$ gcc -std=c23 wave.c -lwave -o wave
$ ./wave
wave(0.5) = 0.4792
```

After lunch she opens a new terminal and runs the same program. She didn't touch it.

```text
$ ./wave
./wave: error while loading shared libraries: libwave.so:
cannot open shared object file: No such file or directory
```

Read it slowly, because it says something useful: the program *was* found. It started, asked for `libwave.so`, and nobody could tell it where that lives.

Starting a program takes two searches. The shell looks for the program in `PATH`. Then the system looks for its libraries, and one of the places it asks is another list, **LD_LIBRARY_PATH**. The module had filled in both sides. A new terminal starts with neither.

`ldd` shows the second search without running anything:

```text
# which libraries does it need, and where are they?
$ ldd ./wave
	libwave.so => not found
	libc.so.6 => /usr/lib/x86_64-linux-gnu/libc.so.6
# load the module, ask again
$ module load wavelib
$ ldd ./wave | grep libwave
	libwave.so => /shared/apps/wavelib/1.0/lib/libwave.so
```

*(Memory addresses cut.)* You don't need to learn these by heart. The message always tells you which search failed:

| The message | What was missing | Where to look |
|---|---|---|
| `command not found` | the program | `PATH`: is its module loaded? |
| `cannot open shared object file` | a library it needs | `ldd`: load the module that has it |
| `unrecognized command-line option` | nothing, you met the wrong version | `which`: who is first? |

And a module can do one more thing to that list, behind your back.

## The viewer that changed the compiler

She loads both modules again, `gcc/15.2` and `wavelib/1.0`, and wants to look at her results. There's a module for that, too:

```text
$ module load viewer

The following have been reloaded with a version change:
  1) gcc/15.2 => gcc/14.3
```

She asked for a viewer and got a different compiler. The viewer was built with GCC 14, so its module loads GCC 14. Only one compiler may be loaded at a time (that was the `family("compiler")` line), so hers had to leave.

Now the part that costs an afternoon. She closes the viewer and unloads it:

```text
$ module unload viewer
$ module list
Currently Loaded Modules:
  1) wavelib/1.0
$ which gcc
/usr/bin/gcc
```

No GCC 15. No GCC 14 either. The viewer took its compiler along when it left, and nobody put hers back. She's on 13.4 again, and nothing said so.

☕ Before you scroll: how would you notice this *before* a build fails?

Two habits, and neither needs memory. Run `module show viewer` first and look for a `load(...)` line. And when something is odd, run `module list` before anything else: it's the shortest answer to "what am I standing on?"

> [!NOTE]
> This is Lmod, one of two programs that provide the `module` command. The other, Environment Modules, can refuse with a conflict error where Lmod swaps. `module --version` tells you which one you have.

## Say it in the job, not in your head

A module lives in one shell. Close the terminal and it's gone. That's why the program broke after lunch, and it's the reason most "but it worked yesterday" tickets exist.

A job script has the same problem with a twist: it may start with your modules or without them, depending on the terminal you sent it from. (That one gets a whole Wednesday.) So don't let it guess:

```bash
#!/bin/bash
module purge                       # start from nothing
module load gcc/15.2 wavelib/1.0   # exactly these, versions included
module list                        # leave a note in the output file
./wave                             # the actual work
```

`module purge` clears whatever you had loaded by hand. The versions keep the script the same on the day the admins change the default. And `module list` costs nothing, until the day you want to know what a run from March was built on.

> **If you keep one thing:** a module installs nothing. It moves a folder to the front of a list, for this shell only.

Amal's program builds, runs, and survives a new terminal. It's also slow, and there's a room full of machines behind this login prompt. Tomorrow she asks for eight cores, and [gets eight of something else](/fields/system-administration/first-week-on-a-cluster/first-job-script.md).

### Try it: which gcc runs?

> **What it shows:** the list your shell walks, and who wins after every load and unload.
> **Start with:** *The viewer trap*, then try to get GCC 15.2 back in one move.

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
