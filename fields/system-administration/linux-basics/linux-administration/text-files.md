<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/text-files">📍 Find in the palace</a></nav>

# Chapter 4: Creating, Viewing, and Editing Text Files

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 4 min read · Updated 22 Dec 2026</div>


A small favour for a colleague: Rafael needs what is on Sam's screen.

![Section title card with the prompt line creating_viewing_and_editing_text_files](images/linux-administration-i-24.webp ':size=1241x333')

Thursday, 11:30. Rafael wants to see exactly what the server printed, and Sam is not going to paste forty lines into a chat. So the output goes into a file, and the file goes to Rafael. Text files are how Linux is configured, scripted and administered, so this chapter is about three things: sending output into files, editing them in the terminal, and editing them with a window.

## Sending output into a file: `>` and `>>`

By default a command prints to the screen. Redirection sends that output to a file, or on to another program. Two operators do the file part:

| Operator | What it does |
|---|---|
| `>` | Redirects output to a file, and overwrites the file if it exists. |
| `>>` | Appends output to the end of an existing file. |

```bash
# Redirect the output of a command to a file (overwrite if it exists)
command > output.txt

# Append the output of a command to an existing file
command >> output.txt
```

The difference is one character, and it matters: `>` creates a file or replaces what was in it, while `>>` adds to it without touching what is already there. When in doubt, ask yourself which of the two you would rather get wrong.

## Editing in the terminal: `vi` and `nano`

Linux has text editors that run in the terminal, both popular, and both open (or create) the file you name:

| Command | What it is |
|---|---|
| `vi` (vim) | A powerful, modal editor, with modes for navigating, inserting and running commands. |
| `nano` | A straightforward, user-friendly editor with basic editing capabilities. |

```bash
# vi is a terminal text editor
vi filename.txt

# nano is a simpler terminal text editor
nano filename.txt
```

Nano shows you what to do. Vi does not, so here is the first thing to know: in `vi` you press `i` to enter insert mode and type, and `Esc` to leave it. Vim has three primary modes (Normal, Insert and Visual), and `Esc` takes you back to Normal mode, where you run commands. To save and exit, go to Normal mode and type `:wq`, then press `Enter`.

## Editing with a window: `gedit` and `mousepad`

In a graphical environment, editors such as Gedit and Mousepad do the same job with menus and keyboard shortcuts.

| Command | What it opens |
|---|---|
| `gedit` | the Gedit graphical text editor |
| `mousepad` | the Mousepad graphical text editor |

```bash
# gedit is a graphical text editor
gedit filename.txt
```

Graphical editors are the friendlier choice for long edits. `vi` and `nano` are what you reach for in a terminal session, for a quick change on a server that has no desktop at all.

Rafael got his file, and Sam got a lesson: output goes where you point it, and text is the language of the system. Files are readable by someone, though. Who is that someone? That is Chapter 5: users and groups.

## Interview round

| Question | Answer |
|---|---|
| Why are text files essential for system administration? | They store configuration data, scripts and system information, which allows easy configuration management and automation. |
| Command-line editors (`vi`, `nano`) versus graphical ones (Gedit): when do you use which? | Command-line editors are for terminal sessions and quick edits. Graphical editors have a friendlier interface and are preferred for more extensive editing. |
| How do you create a text file, and open it in `vi`? | Create it with `touch` and edit it with `vi filename.txt`. For an existing file, `vi existing_file.txt`. |
| What are the modes in Vim, and how do you switch? | Normal, Insert and Visual. `Esc` goes from Insert to Normal, and `i` enters Insert. Commands run in Normal mode. |
| Why use Vim, and how do you save and exit? | It is highly configurable, with powerful text manipulation and a strong community. Press `Esc`, type `:wq`, press `Enter`. |

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
