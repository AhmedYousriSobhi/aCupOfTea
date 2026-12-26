<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/command-line">📍 Find in the palace</a></nav>

# Chapter 1: Accessing the Command Line

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 5 min read · Updated 23 Dec 2026</div>


Meet Sam, the sysadmin whose week carries this series. It starts with the worst kind of Friday, and with the first thing every other chapter needs: a prompt.

![Section title card with the prompt line accessing_the_command_line](images/linux-administration-i-01.webp ':size=1223x353')

Friday, 17:40. Sam's laptop boots to a black screen and a blinking cursor. The desktop died in an update: no windows, no mouse, nothing to click. What is left is the keyboard and the one door that never closes, the command line.

There are two ways to it, and an admin keeps both in their fingers:

| Where you are | Keys | What you get |
|---|---|---|
| The desktop is broken or absent | `Ctrl+Alt+F3` (or F4, F5...) | a plain text login on a virtual terminal |
| The desktop works | `Ctrl+Alt+T` on Ubuntu, the applications menu elsewhere | a terminal emulator in a window |

## The console, when the desktop is gone

`Ctrl+Alt+F3` switches to the third virtual terminal. You get a text login prompt: type your username and password, and you land at a command prompt where any Linux command works. `Ctrl+Alt+F2` takes you back to the graphical session (some distributions keep the desktop on F1, so try both).

This is the door for recovery and maintenance, because it needs no desktop at all. It also gives full control of the system, so keep the password strong and unique, and log out when you are done, which frees the resources the session holds.

## The desktop, when it works

Open the applications menu and look for the terminal, or press `Ctrl+Alt+T` on Ubuntu. (Red Hat's GNOME has no such shortcut; you can add one in Settings, under Keyboard.) A terminal emulator is the command line in a window. You run exactly the same commands as on the console, and you can jump between graphical and command-line work without logging out.

![Empty Ubuntu terminal window showing only the shell prompt](images/linux-administration-i-02.webp ':size=738x479')

Fonts, colours and shortcuts are all yours to change. Learn the launch shortcut first: you will press it all day.

## The shell: two commands for when you are lost

Whichever door you used, you are now talking to a shell, and on most distributions it is Bash. Two commands answer the only two questions you have when lost: where am I, and what is here?

| Command | What it does | Usage |
|---|---|---|
| `ls` | lists files and directories in the current directory | `ls [options] [directory]` |
| `ls -l` | the same in long format | `ls -l [directory]` |
| `pwd` | prints the current working directory | `pwd` |

`ls` first, the home directory in colour:

![Terminal output of ls listing home directory files and folders in colour](images/linux-administration-i-03.webp ':size=858x523')

Then `ls -l`, which adds permissions, owners, sizes and dates:

![Terminal output of ls -l showing permissions, owners, sizes and dates for home directory entries](images/linux-administration-i-04.webp ':size=858x538')

And `pwd`, which says where you are:

![Terminal output of pwd printing the path /home/yousri](images/linux-administration-i-05.webp ':size=735x476')

Typing `ls -l` a hundred times a day? An alias does it for you: `alias ll='ls -l'` makes `ll` mean `ls -l`. Mastering these basics matters more than it looks, since every later chapter stands on them. And name your files and directories so you can still read them in a month.

### Try it before you go on

Do the whole thing once, both ways: reach the command line from the console and from the GNOME desktop, then run `ls`, `ls -l` and `pwd` in each and get comfortable moving around. Write down the commands and what they printed, and keep your scripts in version control once you have some. Use clear names for variables and files, so the next person (you, in a month) can follow.

Three habits help from day one:

- **Read the line before you press Enter.** The command line is powerful, and it does what you typed.
- **Make mistakes here.** It is the cheapest place to make them, and you can often recover or start over.
- **Keep a cheat sheet.** Many administrators keep a list of common commands and shortcuts. Add books, tutorials and forums for other points of view.

Sam is in, and the prompt is blinking. Now the real question: where is anything? That is the file system, and it is the next chapter.

## Asked in interviews

| Question | Short answer |
|---|---|
| What is the command line, and why does it matter in Linux? | A text-based interface to the operating system. It is how you do system administration, automation and efficient file management. |
| Local console or desktop: what is the difference? | The console is a text interface directly on the system, useful for recovery and maintenance. The desktop is the graphical interface, friendlier day to day. |
| What is Bash, and how does it differ from other shells? | A command-line shell for running commands and scripts, the default in most distributions. Shells differ in syntax and features. |
| How do you move around and manage files? | `cd` to change directory, `ls` to list. `cp`, `mv` and `rm` to manage files. |

<!-- related-block -->
<div class="see-also">

**See also**

- [First Week on a Cluster](/fields/system-administration/first-week-on-a-cluster/README.md) — Five short pages for someone who just got a cluster account. Find the right compiler, write a job script, make Python work in a job, use eight cores properly, and question 200 logs at once.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
