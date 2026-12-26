<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/bash-scripting">📍 Find in the palace</a></nav>

# It Worked Every Time I Ran It: Bash Scripts, and What Changes Under cron

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 10 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a></div>


> For three weeks a cleanup script on a cluster's login node ran every night at 04:00, did nothing, and told nobody. Then `/scratch` filled up on a Friday afternoon.
>
> Yusuf and the cluster are a composite. Every script and output on this page was run: bash 5.3 on Ubuntu 26.04, and the cron logs in a throwaway Ubuntu 26.04 [VM](/references/glossary?id=vm "Virtual Machine: A computer emulated in software, running its own operating system on top of a host.") with a real crontab, where Yusuf's account is the test user `laila`.

---

## Fine by hand, silent at 04:00

Yusuf's script checked a scratch folder, ran the site's `gpu-report` tool and stamped the time. Run by hand, perfect:

```text
# run the script by its full path (needs the execute bit, see below)
$ /home/laila/cleanup.sh
scratch exists
gpu report: 8 GPUs healthy
done at 21:39
```

He added it to his crontab the way he often ran scripts, with `sh` in front, and went home. Cron's own log said it ran, every night:

```text
CRON[2925]: (laila) CMD (sh /home/laila/cleanup.sh)
CRON[2915]: (CRON) info (No MTA installed, discarding output)
```

"Ran" is all that line promises. The second line is where three weeks of error messages went: cron mails a job's output to its owner, and this machine had no mail system, so the output was **thrown away**. Here is what it would have said:

```text
/home/laila/cleanup.sh: 2: [[: not found
/home/laila/cleanup.sh: 3: gpu-report: not found
done at 21:40
```

Two failures, and an exit status of **0**, because the last command (`echo`) succeeded. To see why, start from what a script is.

---

## What a script is

Working on Unix, you meet files that contain a sequence of commands, executed by the bash program line by line to perform a series of actions. Write them once, run them as often as you like: that is a **bash script**. (Why bash, and where it is not the right tool: see the [reference](/fields/system-administration/linux-basics/bash-reference.md).)

### Names and the shebang

Bash scripts usually end in `.sh`, but they run fine without it. On Unix the extension means nothing to the system; it only tells **you** what the file is. So how does the system know which program should run it?

The **shebang** (hash `#` + bang `!`, also "hashbang"): the first line of the script, `#!` followed by the absolute path of the interpreter.

```bash
#!/bin/bash
```

Find bash's path with `which bash`. One character off and nothing runs:

```text
$ ./typo.sh          # first line: #!/bin/bashc
/bin/bash: ./typo.sh: /bin/bashc: bad interpreter: No such file or directory
```

> [!NOTE]
> Earlier notes printed the shebang as `#!/bin/bashc`, a typo for `#!/bin/bash`.

### Making it executable

A new file is not executable by default:

```text
# ./ means: the script in the current folder
$ ./nox.sh
/bin/bash: line 6: ./nox.sh: Permission denied
```

```bash
# u+x: add (+) execute permission (x) for the owner (u)
chmod u+x my_script.sh
```

| Part | Meaning |
|---|---|
| `chmod` | Changes a file's **permissions** (ownership is `chown`) |
| `u` | For the user who owns the file |
| `x` | Execute permission |
| `u+x` | The owner may now run the script |
| `my_script.sh` | The file |

(Permissions in depth: [the permissions series](/fields/system-administration/linux-basics/permissions/file-permissions.md).)

### Three ways to run it, and why they differ

```bash
# sh runs the file with the system's plain shell
sh my_script.sh
# bash runs it with bash, whatever the first line says
bash my_script.sh
# ./ runs it directly; the #! first line picks the interpreter (needs chmod
# u+x)
./my_script.sh
```

They look the same. They are not:

![Three ways to run a script. ./my_script.sh reads the shebang and starts bash. bash my_script.sh starts bash directly and ignores the shebang. sh my_script.sh starts /bin/sh, which on Ubuntu is dash, a smaller shell without bash features, and also ignores the shebang, so [[ ]] and arrays fail.](images/three-ways-to-run.svg)

*`./` obeys the shebang; `bash` and `sh` pick the interpreter themselves. On Ubuntu `sh` is dash.*

`./my_script.sh` reads the shebang. `bash my_script.sh` runs bash and ignores it. `sh my_script.sh` runs `/bin/sh`, and on Ubuntu `/bin/sh` is **dash** (`readlink -f /bin/sh` prints `/usr/bin/dash`), a small POSIX shell without bash's extras. A script with `[[ ]]` and an array, run three ways:

```text
# ./ obeys the #! first line, so the file runs in bash
$ ./feat.sh
bash test ok
array: b
# sh ignores the #! line and uses its own shell
$ sh feat.sh
feat.sh: 2: [[: not found
feat.sh: 3: Syntax error: "(" unexpected
```

That is the first of Yusuf's two errors.

---

## The basics, each one run

### Comments

A line starting with `#` is a comment, ignored by the interpreter; the shebang is the one exception. Comments are how a script stays readable:

```bash
#!/bin/bash
# the first line (#!) names the program that runs this file

# This line is a comment, and will not be executed
# So try to say something usefull to illustrate the mess you are doing.
```

### Variables

Bash variables hold strings; there are no declared types the way other languages have them (bash can still do integer arithmetic with `$(( ))`, and has arrays).

```bash
#!/bin/bash

# this is a variable to store a string
# a variable: NAME=value, no spaces around the equals sign
firstname=ahmed
# quotes are only needed when the value has spaces or special characters
lastname="yousri"
```

Quotes are optional for a value without spaces, and required with them. No spaces around `=`. Read a variable with `$`:

```bash
#!/bin/bash

# $firstname gives the value stored in the variable
echo $firstname
```

Naming rules (start with a letter or underscore, letters, digits and underscores, case-sensitive) and the usual conventions are in the [reference](/fields/system-administration/linux-basics/bash-reference.md).

### Input: the user, a file, the command line

Read what the user types with `read`:

```bash
#!/bin/bash

# Print a message for the user
echo "What's your name?"

# Read input from user, and store it in varialbe called usernamne
read username

# print user input
echo "Hello, $username! Welcome"
```

Read a file line by line with a `while` loop and a redirect:

```bash
#!/bin/bash

# Reading line by line from user
# read takes one line of input into the variable "line"; the loop repeats
# until none is left
while read line
do
  echo $line
# < input.txt feeds the file into the loop, so read gets its lines
done < input.txt
```

| Part | What it does |
|---|---|
| `while read line` | `read` takes one line from the input into `line`; the loop runs until there are no lines left |
| `do` | Starts the loop body, run once per line read |
| `echo $line` | Prints the line |
| `done` | Ends the loop body |
| `< input.txt` | Feeds `input.txt` into the loop as its input |

Run on a file with a leading indent and a backslash, that loop quietly changes the data. The safe form is `IFS= read -r`:

```text
plain `read line`:      [indentedtline]     [backslash]
`IFS= read -r line`:    [  indented\tline]  [back\slash]
```

`IFS=` keeps leading spaces; `-r` keeps backslashes. Quote `"$line"` when you use it, too.

Arguments come in as `$1`, `$2` and so on, in the order given (`./my_script.sh ahmed` passes `ahmed` as `$1`); `$0` is the script's own name:

```bash
#!/bin/bash

# $1 is the first argument given after the script name
echo "Hello, $1!"
```

```text
$ bash args.sh ahmed
Hello, ahmed!
script: args.sh
```

### Output: the screen and files

```bash
#!/bin/bash

echo "Hello Bash!"                           # print to the terminal
echo "This is bash text." > my_output.txt    # write a file (replaces it)
echo "More bash text" >> my_output.txt       # append to a file
```

Any command's output can be redirected the same way: `ls > my_file.txt`.

### Conditions

```bash
#!/bin/bash

# [[ ]] tests a condition; then starts the block that runs when it is true
if [[ condition ]]; then
  statement
# elif = else if: tried only when the tests above were false
elif [[ condition ]]; then
  statement
# else runs when none of the tests matched
else
  do this by default
# fi (if backwards) closes the if block
fi
```

Combining conditions is where old examples break. This one is missing a space before `]`:

```text
# a typo on purpose: there is no space before the closing ]
$ a=70; b=50; if [ $a -gt 60 -a $b -lt 100]; then echo yes; fi
[: missing `]'
# $? is the exit status of the last command; 0 normally means success
$ echo $?
0
```

An error message, then **exit status 0**, and the script carries on as if the test were false. In bash, write combined tests with `[[ ]]` and `&&` / `||`, which is clearer than `-a` / `-o` inside `[ ]`:

```text
# inside [[ ]], && means both tests must be true
$ if [[ $a -gt 60 && $b -lt 100 ]]; then echo "both true"; fi
both true
```

For many fixed patterns, `case` reads better than a chain of `elif`:

```bash
# case compares the expression with each pattern in turn
case expression in
    # a pattern ends with ), its commands end with ;;
    pattern1)
        # code to execute if expression matches pattern1
        ;;
    pattern2)
        # code to execute if expression matches pattern2
        ;;
    # * matches anything: the default branch
    *)
        # code to execute if none of the above patterns match expression
        ;;
# esac (case backwards) closes the case
esac
```

The test operators (`-d` directory, `-f` regular file, `-x` executable, and the rest) are listed by `help test`; there is no `man if`, because `if` is part of the shell. The full list is in the [reference](/fields/system-administration/linux-basics/bash-reference.md).

### Loops

`while` repeats as long as a condition holds:

```bash
#!/bin/bash

# start the counter at 1
i=1
# -le means less than or equal: repeat while i is at most 10
while [[ $i -le 10 ]]; do
  echo $i
  # (( )) does integer arithmetic: add 1 to i
  (( i += 1 ))
done
```

`for` walks a list, here a range written with braces:

```bash
#!/bin/bash

# {1..5} expands to 1 2 3 4 5; i takes each value in turn
for i in {1..5}
do
  echo $i
done
```

Both were broken in the original notes, and both fail in instructive ways:

```text
while [[ $i -ls 10]]   ->  unexpected token `-ls', conditional binary operator expected   (exit 2)
for i in [1..5]        ->  prints the text  [1..5]  once
```

`-ls` is not an operator (`-lt` less than, `-le` less or equal), and `]]` needs a space before it. `[1..5]` is not a range at all, just a word; brace expansion needs `{1..5}`.

### Functions

Blocks defined once and called many times:

```bash
# define a function; call it later by its name
function function_name {
    # Commands or code block
    # Within the function
}
```

A calculator, run with two numbers:

```bash
#!/bin/bash

function add {
# $(( )) does integer arithmetic; $1 and $2 are the function's own arguments
echo $(($1 + $2))
}

function subtract {
echo $(($1 - $2))
}

function multiply {
echo $(($1 * $2))
}

function divide {
echo $(($1 / $2))
}

# Get input numbers from command-line arguments
num1=$1
num2=$2

# $(add ...) calls the function and pastes what it prints
echo "Addition: $(add $num1 $num2)"
echo "Subtraction: $(subtract $num1 $num2)"
echo "Multiplication: $(multiply $num1 $num2)"
echo "Division: $(divide $num1 $num2)"
```

```text
# run with 7 and 2 (or 7 and 0) as the arguments $1 and $2
$ bash calc.sh 7 2              $ bash calc.sh 7 0
Addition: 9                     Addition: 7
Division: 3                     calc.sh: line 3: 7 / 0: division by 0 (error token is "0")
                                Division:
```

Two lessons: bash arithmetic is integer-only (7 / 2 is 3), and the division by zero printed an error and still **exited 0**.

### Watching a script think: debugging

"If it works, don't touch it" is fine until it doesn't work. Eight tools, from the one you'll use most:

**1. `bash -x script.sh`**, or **`set -x`** at the top of the script: bash prints every command, after expansion, before running it.

```bash
#!/bin/bash

# set -x: print every command, with a + in front, before it runs
set -x
# Your script commands here
```

Run on the calculator:

```text
# -x does the same as set -x without editing the script
$ bash -x calc.sh 7 2
+ num1=7
+ num2=2
++ add 7 2
++ echo 9
+ echo 'Addition: 9'
Addition: 9
```

`+` is a command of the script, `++` one level deeper (inside a `$( )`). That trace is the log of your script.

**2. `echo` checkpoints** print where the script got to:

```bash
#!/bin/bash

echo "Starting script..."
# Your script commands here
echo "Script completed."
```

**3. Redirect output and errors** to files, from inside the script, so nothing is lost when nobody is watching:

```bash
#!/bin/bash

# Redirect standard output to a file
exec > output.log

# Redirect errors to a file
exec 2> error.log

# Your script commands here
```

Tested with an `echo` and a failing `ls`: `output.log` held `to-stdout`, `error.log` held `ls: cannot access '/no/such/dir': No such file or directory`.

**4. `set -e`** exits at the first command that fails. Useful, but know its exceptions. On this page's own bugs:

```text
set -e + division by zero inside $( )  ->  error printed, "after the division" still ran, exit 0
set -e + [ ... 100] inside an if       ->  error printed, "after the bad test" still ran, exit 0
```

A command in an `if` condition is allowed to fail (that is what `if` is for), and a failure inside `$( )` used as an argument to `echo` doesn't fail the `echo`. `set -e` catches neither.

```bash
#!/bin/bash

# set -e: stop the script at the first command that fails (with some
# exceptions)
set -e
# Your script commands here
```

**5. `trap ... ERR`** runs your handler when a command fails:

```bash
#!/bin/bash

# trap runs the quoted commands when the ERR event fires (a command failed)
# exit 1 then leaves the script with status 1
trap 'echo "Error occurred"; exit 1' ERR

# Your script commands here
```

```text
ls: cannot access '/no/such/dir': No such file or directory
Error occurred                         # exit status 1
```

**6. ShellCheck** reads the script without running it and flags common mistakes (`shellcheck script.sh`; not installed on the test machine, so not run here).

**7. Logging**: write what the script did, with times and values, to a file you keep, which is exactly what the cron fix below does.

---

## Scheduling it: what changes under cron

**Cron** runs commands on a schedule: a time-based job scheduler on Unix-like systems. Each user edits their own table:

```bash
crontab -e      # edit your jobs
crontab -l      # list them
```

A line is five time fields and a command (field meanings in the [reference](/fields/system-administration/linux-basics/bash-reference.md)):

```bash
# the five time fields: minute hour day-of-month month day-of-week; then the
# command
0 4 * * * /path/to/your/script.sh      # every day at 04:00
```

> [!NOTE]
> Earlier notes described `0 4 * * *` as "every 0 mins, 4 hours". It means minute 0 of hour 4: once a day at 04:00.

Cron does **not** run your job the way your terminal does. In the test VM, a job that dumped its environment wrote this:

```text
HOME=/home/laila
LOGNAME=laila
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/games:/usr/local/games:/snap/bin
SHELL=/bin/sh
```

![Your login shell versus cron. In your terminal, bash has read your .profile, so PATH includes /opt/tools/bin, and errors appear on screen. Under cron the command line runs with /bin/sh, PATH is the system default without your additions, a percent sign in the command line becomes a newline, and output is mailed, or with no mail system, discarded.](images/cron-vs-login.svg)

*Same user, same script, a different world: no `.profile`, `sh` for the command line, `%` means newline, and nobody sees the output.*

Four differences bit Yusuf, and the VM showed each:

| Your terminal | Under cron | Seen in the VM |
|---|---|---|
| Your `.profile` sets `PATH` | Not read: `/opt/tools/bin` missing | `gpu-report: not found` |
| You run `./script` (the shebang) | The crontab line runs with `SHELL=/bin/sh` | `sh cleanup.sh` → dash → `[[: not found` |
| `%` is just a character | `%` ends the command; the rest becomes input | `CMD (echo "stamp $(date +)` |
| Errors on your screen | Mailed to you, or discarded | `No MTA installed, discarding output` |

### The fixed crontab

```bash
# set the search path used by the jobs below
PATH=/opt/tools/bin:/usr/bin:/bin
# every minute (five stars); >> appends the output to a log; 2>&1 sends errors
# there too
* * * * * /home/laila/cleanup.sh >> /home/laila/cleanup.log 2>&1
# % is special in a crontab, so it is escaped as \%; date +%F prints year-
# month-day
* * * * * echo "stamp $(date +\%F)" >> /home/laila/stamp.log
```

The `PATH` line sets the environment for every job below it; the script runs through its own shebang; `>> log 2>&1` keeps both output and errors; `\%` escapes the percent. The next minute, the journal and the files:

```text
CRON[2959]: (laila) CMD (/home/laila/cleanup.sh >> /home/laila/cleanup.log 2>&1)
# cat prints the file
$ cat cleanup.log
scratch exists
gpu report: 8 GPUs healthy
done at 21:41
# cat prints the file
$ cat stamp.log
stamp 2026-12-02
```

Read cron's own log with `journalctl -u cron` (or `grep CRON /var/log/syslog`). Make sure the script is executable (`chmod +x script.sh`).

### A trap from this page's own test script

The VM runner for this page had to wait for the next minute. Its first version did that with `sleep $((62 - $(date +%S) + 5))`, and at 21:39:09 bash stopped it:

```text
62 - 09: value too great for base (error token is "09")
```

Inside `$(( ))` a number with a leading zero is **octal**, and `09` is not a valid octal number. The fix is `10#$(date +%S)`, which forces base 10. Any other second works (and `01` to `07` are valid octal, so they work by luck); only `08` and `09` fail. That is the kind of bug a bash script keeps until the one minute it matters.

---

## Back to the silent cleanup

Yusuf's job failed three ways at once: `sh` ran it in dash, cron's `PATH` had no `gpu-report`, and the output went nowhere. Each fix is one line: run the script directly so its shebang decides, set `PATH` in the crontab, and send output to a log you actually read.

---

## Never again...

- **Let the shebang choose the shell:** run `./script.sh`, not `sh script.sh`.
- **Set `PATH` in the crontab** (or use full paths); cron does not read your `.profile`.
- **Log every cron job:** `>> file.log 2>&1`, and look at it.
- **Escape `%` in crontab lines** as `\%`.
- **Exit status 0 means only that the last command succeeded.** `set -e` helps but missed both of this page's bugs; add `trap ... ERR`, check `$?` where it matters, and test with `bash -x`.
- **Use absolute paths in cron jobs** and redirect their output to a file inside the script or the crontab line.
- **Prefer `[[ ... && ... ]]`, `IFS= read -r`, `{1..5}` and `10#` for numbers with leading zeros.**

**Next:** the lookup side, with the reasons to use bash, naming rules, every test operator and cron's field syntax: [Bash reference](/fields/system-administration/linux-basics/bash-reference.md).

---

## 📜 The Scroll (keep this)

```text
#!/bin/bash   first line; ./script obeys it, bash/sh script ignore it; sh = dash on Ubuntu
chmod u+x script.sh                 (chmod = permissions, chown = owner)
$1 $2 ... arguments, $0 script name, $? last exit status
while IFS= read -r line; do echo "$line"; done < file
[[ $a -gt 60 && $b -lt 100 ]]        not [ ... -a ... ] ; spaces inside [[ ]] and [ ]
for i in {1..5}                      while [[ $i -le 10 ]]
$(( )) is integer-only; leading zero = octal -> 10#$var
bash -x script.sh                    the trace: + command, ++ nested
cron: m h dom mon dow cmd ; SHELL=/bin/sh ; no .profile ; % = newline (\%) ; output mailed or discarded
crontab: PATH=... line, full paths, >> log 2>&1 ; logs: journalctl -u cron
```

## References

- [GNU Bash manual](https://www.gnu.org/software/bash/manual/bash.html): conditional expressions, brace expansion, arithmetic (leading-zero octal), `set -x`
- [crontab(5): environment, SHELL, PATH, the `%` character](https://man7.org/linux/man-pages/man5/crontab.5.html)
- [dash(1)](https://manpages.ubuntu.com/manpages/noble/man1/dash.1.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [Bash Reference: Why Bash, Naming, Test Operators and cron Syntax](/fields/system-administration/linux-basics/bash-reference.md) — Bash at a glance: what it is good and bad at, variable naming rules, every file test operator, combining conditions, and cron's five time fields.
- [The Compiler That Was Installed All Along: What module load Really Does](/fields/system-administration/first-week-on-a-cluster/environment-modules.md) — The admins say the new compiler is installed, the shell says it isn't, and both are right. What a module changes, why the last one loaded wins, and why a program can be found and still not start.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Bash Reference: Why Bash, Naming, Test Operators and cron Syntax](/fields/system-administration/linux-basics/bash-reference.md) — Bash at a glance: what it is good and bad at, variable naming rules, every file test operator, combining conditions, and cron's five time fields.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
