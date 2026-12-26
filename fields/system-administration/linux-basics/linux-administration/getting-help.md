<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/getting-help">📍 Find in the palace</a></nav>

# Chapter 3: Getting Help in Red Hat Enterprise Linux

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 4 min read · Updated 23 Dec 2026</div>


Nobody remembers every flag. Sam, our sysadmin, is about to need one at the worst hour, with no internet to ask.

![Section title card with the prompt line getting_help_in_redhat_enterprise_linux](images/linux-administration-i-20.webp ':size=1241x333')

Wednesday, 02:15. A server in a rack room, no browser, and Sam needs to remember what a flag on `tar` does. Nobody to ask, and no search engine to ask either. But the manual is on the machine, and so is a lot more. A good administrator is not the one who remembers every option; it is the one who knows where the answer is, and reaches it in ten seconds.

Here are the places to look, from the quickest to the most official.

## `man`: the manual page

`man` displays the manual page for a command: usage, options and what it does.

```bash
# man opens the manual page of ls
man ls
```

Move through the page with the arrow keys, and press `q` to exit.

![Manual page for the ls command opened with man ls, showing name, synopsis and options](images/linux-administration-i-21.webp ':size=1655x1005')

Manual pages are organized into sections, so a name can exist in more than one. If the first match is not the one you wanted, give the section number: `man 5 passwd` shows the file format description rather than the command.

## `info`: the longer read

`info` is a second documentation system, with more extensive explanations for some commands and concepts.

```bash
# info opens the GNU info manual of a command
info command
```

For example, the `tar` manual:

```bash
# the info manual of tar
info tar
```

![Info page for tar opened with info tar, showing its synopsis and usage forms](images/linux-administration-i-22.webp ':size=741x1000')

Info pages are structured: use the arrow keys, `n` for the next page and `p` for the previous one. When a command has both, `man` gives you the short answer and `info` the deep one, so choose by how much you need.

## `/usr/share/doc`: what the package shipped with

Many packages install more documentation than a manual page: README files, changelogs, usage guides. It all lives under `/usr/share/doc`, mostly as plain text, so you can read it with any viewer.

| Command | What it does here |
|---|---|
| `cd` | changes into the documentation directory |
| `ls` | lists the available documentation packages |
| `less` | shows one documentation file, a screen at a time |

```bash
# cd = change directory
cd /usr/share/doc
# ls = list what is there
ls
# less shows a file one screen at a time (package_name is a placeholder)
less package_name/README
```

A real one, the `README.Debian` of the GCC package, read with `less`:

![README.Debian text for the GCC setup read with less, listing default compiler versions](images/linux-administration-i-23.webp ':size=657x1006')

## Help from Red Hat itself

Red Hat has its own support: the customer support portal, with documentation, knowledge base articles and support tickets. When a problem is too complex to explain in a ticket, there is a command that explains it for you: `sos report` gathers system information into a compressed tarball you can send to Red Hat support. It is a report on the system, an **SOS report**, and it can be what resolves a complex issue.

```bash
# sos report collects system information into an archive, for support (needs root)
sudo sos report
```

(Older systems and older articles write it as one word, `sosreport`. On Rocky Linux 9 that name still runs, and tells you it is deprecated.)

## Where to look first

A short route for any command you meet, from the quickest to the widest:

| Step | Where | How |
|---|---|---|
| 1 | The command itself | `ls --help` prints a short usage summary. (Many tools also take `-h`, but not `ls`: there it means human-readable sizes) |
| 2 | Manual pages | `man ls` |
| 3 | Info pages | `info cp`: often more detailed and structured than man |
| 4 | Online documentation | Many distributions publish command references and guides; search for "Linux command name documentation" |
| 5 | Forums and communities | Stack Exchange, Linux forums, Reddit's Linux subreddits |
| 6 | Books and guides | The in-depth explanation of each command's use |

The `--help` one-liner, since it is the fastest:

```bash
# --help prints a short usage summary of the command itself
ls --help
```

Sam found the flag in the `tar` manual and went back to bed. Reading is half of it. The other half is writing: saving what a command prints, and editing files. That is Chapter 4.

## Interview round

| Question | Answer |
|---|---|
| What does `man` do, and how do you use it? | It shows the manual page of a command: usage, options, functionality. Type `man` and the command, for example `man ls`. |
| `man` versus `info`: when do you use which? | Both are documentation systems. `man` is concise; `info` is more extensive, for in-depth explanations. Choose by the depth you need. |
| How do you reach package-specific documentation? | It is stored in `/usr/share/doc`. Go there, list the packages with `ls`, and read a file with `less`. |
| What does Red Hat offer for support? | A customer support portal with documentation, knowledge base articles and support tickets, plus the SOS report for troubleshooting. |
| What is an SOS report, and how do you make one in RHEL? | A collection of system information for troubleshooting complex issues. The `sos report` command creates a compressed tarball you can share with Red Hat support. |

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
