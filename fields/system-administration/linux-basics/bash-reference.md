<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/bash-reference">📍 Find in the palace</a></nav>

# Bash Reference: Why Bash, Naming, Test Operators and cron Syntax

<!-- related-block -->
<div class="reading-time">Beginner · Reference · 4 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a></div>


> The lookup companion of [It Worked Every Time I Ran It](/fields/system-administration/linux-basics/bash-scripting.md), which runs every example and shows the traps.

## Why bash

| Advantage | Description |
|---|---|
| Automation | Automate repetitive tasks such as file manipulation, system maintenance and backups; saves time and reduces human error |
| Accessibility | The default shell on most Linux distributions and available on macOS, so nothing to install |
| Customization | Conditions, loops and functions let you build specific workflows |
| Integration | Combines other command-line tools into one script |
| System administration | Automates configuration, user management, log analysis and other admin tasks |
| Portability | Often portable across Unix-like systems, but mind differences between Bash versions and other shells (on Ubuntu, `sh` is dash) |
| Rapid development | Simple syntax, quick for small solutions and prototypes |
| Learning curve | Lower than most programming languages; a good first step into scripting |
| Debugging tools | Tracing (`bash -x`), error messages, and a debugger in some setups |
| Community support | A large community with plenty of resources, forums and tutorials |

It is not always the right tool: for complex projects, heavy data manipulation or advanced data structures, a full programming language serves better.

## Variable naming

Rules:

- Start with a letter or an underscore.
- Contain letters, numbers and underscores.
- Case-sensitive.
- No spaces or special characters.

Conventions:

- Avoid reserved keywords such as `if`, `then`, `else`, `fi`.
- Avoid the names of system or Bash variables, like `PATH`, `HOME`, `PWD`.
- Use descriptive names that reflect the purpose.
- Uppercase for environment variables and constants.
- Lowercase or CamelCase for local variables.
- Underscores for multi-word names.

## Combining conditions

| Inside | AND | OR | Example |
|---|---|---|---|
| `[[ ]]` (bash) | `&&` | `\|\|` | `[[ $a -gt 60 && $b -lt 100 ]]` |
| `[ ]` (POSIX `test`) | `-a` | `-o` | `[ $a -gt 60 -a $b -lt 100 ]` |

In bash prefer `[[ ]]`. Inside `[ ]`, the `-a` and `-o` forms are marked obsolescent by POSIX, and every bracket needs a space on both sides (`100]` is an error).

## File test operators

`help test` lists them (there is no `man if`: `if` is part of the shell). With `f1` and `f2` as file names:

```text
 -a    file exists (same as -e; deprecated, avoid it)
 -b    file is a block device                 [ -b "/dev/sda2" ]
 -c    file is a character device
 -d    file is a directory
 -e    file exists
 -f    file is a regular file (not a directory or device file)
 -G    group-id of file same as yours
 -g    set-group-id (sgid) flag set on file or directory
          If a directory has the sgid flag set, then a file created within that directory belongs to the group
          that owns the directory, not necessarily to the group of the user who created the file.
 -h    file is a symbolic link
 -k    sticky bit set
 -L    file is a symbolic link
 -N    file modified since it was last read
 -O    you are owner of file
 -p    file is a pipe                         [ -p /dev/fd/0 ]
 -r    file has read permission (for the user running the test)
 -S    file is a socket
 -s    file is not zero size
 -t    file (descriptor) is associated with a terminal device
 -u    set-user-id (suid) flag set on file
 -w    file has write permission (for the user running the test)
 -x    file has execute permission (for the user running the test)

 -nt   file f1 is newer than f2               f1 -nt f2
 -ot   file f1 is older than f2               f1 -ot f2
 -ef   files f1 and f2 are hard links to the same file   f1 -ef f2

 !     "not": reverses the sense of the tests above (true if the condition is absent)
```

(SGID and sticky bits in depth: [special permissions](/fields/system-administration/linux-basics/permissions/special-permissions-and-acls.md).)

## cron syntax

Five time fields, then the command:

```plaintext
* * * * * command_to_execute
- - - - -
| | | | |
| | | | +----- Day of the week (0 - 7) (Sunday is 0 or 7)
| | | +------- Month (1 - 12)
| | +--------- Day of the month (1 - 31)
| +----------- Hour (0 - 23)
+------------- Minute (0 - 59)
```

To schedule a script:

1. `crontab -e` opens your crontab in the default editor.
2. Add a line, for example `0 4 * * * /path/to/your/script.sh` (every day at 04:00).
3. Save and exit.
4. `crontab -l` lists what is scheduled.
5. Make sure the script is executable (`chmod +x script.sh`), set `PATH` at the top of the crontab, send output to a log (`>> file.log 2>&1`), and escape `%` as `\%`.

Cron might not use the same environment variables as your interactive shell, so give files absolute paths, and redirect output to a file (in the crontab line or inside the script) to capture what happened.

## Tips and tricks

**Brace expansion** generates a list of words: a comma-separated list inside braces.

```bash
# brace expansion: the shell turns this into three files before touch runs:
# file.txt file.doc file.pdf (touch creates each empty file)
touch file.{txt,doc,pdf}

# same idea: creates the three directories one, two and three under /var/tmp
mkdir /var/tmp/{one,two,three}
```

(`echo file.{txt,doc,pdf}` prints `file.txt file.doc file.pdf`.) Ranges work too: `{1..5}`.

**Braces around a variable name** avoid ambiguity and read better:

```bash
# a variable is set with NAME=value, with no spaces around the equals sign
output_dir=/path/to/directory

# ${...} reads the variable back; the double quotes keep the text in one piece
echo "The output file is: ${output_dir}"
```

**Command substitution** stores a command's output in a variable:

```bash
# $(...) runs the command inside and pastes its output here
# date +%Y-%m-%d_%H:%M:%S prints year-month-day_hour:minute:second
current_time=$(date +%Y-%m-%d_%H:%M:%S)
echo "The current time is: $current_time"
```

**Aliases** are shortcuts for commands or sequences:

```bash
# alias makes ll a shortcut for ls -la (long listing, hidden files included)
alias ll="ls -la"
```

**`watch`** runs a command periodically and shows the output live, handy for watching resources or processes:

```bash
# display the output of ps aux command every second.
watch -n 1 ps aux
```

**History expansion** reuses commands from your history (interactive shells):

```bash
# return the last command
!!

# return the command two commands ago
!-2
```

## Further reading

- [freeCodeCamp: Bash Scripting Tutorial, Linux Shell Script and Command Line for Beginners](https://www.freecodecamp.org/news/bash-scripting-tutorial-linux-shell-script-and-command-line-for-beginners/)
- [FOSS Linux: 10 must-know Bash shell scripting tips and tricks for beginners](https://www.fosslinux.com/105140/10-must-know-bash-shell-scripting-tips-and-tricks-for-beginners.htm)
- [tecadmin: 10 Bash Tricks Every Developer Should Know](https://tecadmin.net/bash-tricks-every-developer-should-know/)
- [ChatGPT (OpenAI)](https://chat.openai.com), listed as a source in the original notes
- [GNU Bash manual](https://www.gnu.org/software/bash/manual/bash.html)

**Why it works:** [It Worked Every Time I Ran It](/fields/system-administration/linux-basics/bash-scripting.md).

<!-- related-block -->
<div class="see-also">

**See also**

- [Fourteen Errors, Twenty-Three Missing Runs: Searching 200 Logs](/fields/system-administration/first-week-on-a-cluster/two-hundred-logs.md) — 200 jobs ran overnight, grep finds 14 errors, and 23 results are missing. How to question a pile of logs with grep, sort, uniq and awk, and why the most useful search looks for what isn't there.
- [It Worked Every Time I Ran It: Bash Scripts, and What Changes Under cron](/fields/system-administration/linux-basics/bash-scripting.md) — Bash scripting from the first script to cron, covering the shebang, running a script, variables, input and output, conditions, loops and functions, with every example run and every trap shown.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [It Worked Every Time I Ran It: Bash Scripts, and What Changes Under cron](/fields/system-administration/linux-basics/bash-scripting.md) — Bash scripting from the first script to cron, covering the shebang, running a script, variables, input and output, conditions, loops and functions, with every example run and every trap shown.

</div>
