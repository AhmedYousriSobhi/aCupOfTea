---
id: two-hundred-logs
title: "Fourteen Errors, Twenty-Three Missing Runs: Searching 200 Logs"
sidebar_label: "5. Two hundred logs"
order: 5
summary: 200 jobs ran overnight, grep finds 14 errors, and 23 results are missing. How to question a pile of logs with grep, sort, uniq and awk, and why the most useful search looks for what isn't there.
level: beginner
type: [concept, guide]
status: stable
domains: [system-administration, systems-and-hpc]
tags: [hpc, programming]
labs: [log-hunt]
relations:
  prerequisites: [threads-or-processes]
  related: [linux-logs, slurm-sacct-job-forensics, bash-reference]
echoes:
  pipe: "the | sign: what the command on the left prints becomes what the one on the right reads"
context:
  the-search-for-what-isnt-there: "200 runs · 14 with ERROR · 177 finished · 200 - 177 = 23"
  ask-the-silent-ones-where-they-were: "9 silent runs, no error and no finish"
story:
  hook: "the nine jobs that failed without saying a word"
  tell: "The search came back with fourteen errors, and everybody was happy to have a number. Then someone counted the results."
  terms: [log, grep, pipe, awk]
---
# Fourteen Errors, Twenty-Three Missing Runs: Searching 200 Logs

![A grid of 200 small squares, one per run. 177 are green, 14 are red and 9 are grey with a question mark.](images/fw-logs-opening.svg)

Friday, 08:50. Overnight, Amal's program ran 200 times, once for each setting she wanted to try. 200 jobs, 200 log files.

She searches for errors. Fourteen. Not bad for a first try.

Then she counts the results. Twenty-three are missing.

> Day 5 of [Amal's first week](/fields/system-administration/first-week-on-a-cluster/README.md), and the last one. We ask the pile three questions: who complained, what about, and who said nothing. The logs are made up by [a small script](/fields/system-administration/first-week-on-a-cluster/code/make-logs.py), so you can have the same 200; the commands and their answers are real.

## One log is a story, 200 are a crowd

Here's one that went well:

```text
$ cat logs/run-001.log
run 001 on node07
reading input.dat
step 1 of 5, residual 1e-01
step 2 of 5, residual 1e-02
warning: 0 errors in halo check
...
step 5 of 5, residual 1e-05
finished in 439 s
```

You can read one of these. Nobody reads 200, and nobody has to: you ask the crowd a question, and `grep` brings the lines that answer it. So, who has an error?

```text
# -i: ignore upper and lower case; wc -l counts the lines
$ grep -i error logs/*.log | wc -l
296
```

Two hundred and ninety-six errors. In 200 runs, most of which worked. Something's off, so look at the lines before you believe the number:

```text
$ grep -i error logs/*.log | head -2
logs/run-001.log:warning: 0 errors in halo check
logs/run-001.log:warning: 0 errors in halo check
```

*Zero* errors. That's good news, written in a way that a search can't tell from bad news. The real ones look different: they shout.

```text
# -l prints the file name, once, instead of every line
$ grep -l ERROR logs/*.log | wc -l
14
```

Fourteen runs. There's the number from this morning. Before we worry about the others, what are these fourteen complaining about?

## Fourteen errors, three problems

```text
# -h leaves the file names out
$ grep -h ERROR logs/*.log
ERROR: No space left on device
ERROR: No space left on device
ERROR: cell 3235 has negative volume
ERROR: cell 5231 has negative volume
...
```

You could read fourteen lines. With 1,400 you couldn't, so let's build the thing that counts them for you, one small command at a time. A **pipe** (`|`) hands the output of one command to the next:

![Error lines flow through four small commands. grep keeps the ERROR lines; sed turns every number into N, so lines about different cells become the same line; sort puts equal lines next to each other; uniq -c counts each group: 8 negative volume, 4 no space, 2 nan.](images/fw-sc-pipe.svg ':class=scrolly')

1. `grep -h ERROR` keeps the lines that shout: fourteen of them, in file order.
2. `sed` replaces every number with an `N`. Eight different cells become the same complaint.
3. `sort` puts equal lines next to each other.
4. `uniq -c` counts each group. Fourteen errors are three problems.

```text
# keep, blur the numbers, group, count, biggest first
$ grep -h ERROR logs/*.log | sed 's/[0-9][0-9]*/N/g' |
    sort | uniq -c | sort -rn
      8 ERROR: cell N has negative volume
      4 ERROR: No space left on device
      2 ERROR: residual is nan
```

Three things to fix instead of fourteen things to read. The first belongs to Amal's settings, the second to a full disk, and the third to a bug.

**The step people drop is `sort`.** `uniq` only compares a line with the one right before it. Without the `sort`, "No space left on device" came back three times, with a 2, a 1 and a 1, and no hint that anything was wrong.

<details class="callout tip hint ari">
<summary>Ari's rule: build a pipe one command at a time, and look each time</summary>

Run the first command. Look. Add one `|`, run again, look again. A long pipe that prints a wrong number looks exactly like one that prints a right one, and the mistake is always in the step you didn't look at.

</details>

Fourteen runs explained. Twenty-three are missing.

## The search for what isn't there

Fourteen runs shouted. How many finished?

```text
# the last line of a good run
$ grep -l 'finished in' logs/*.log | wc -l
177
```

200 minus 177 is 23, and only 14 of those left a message. Nine runs neither finished nor complained.

☕ They have no error line, so searching for errors will never find them. What do you search for?

You search for the good news, and ask who *doesn't* have it. That's a capital `-L`: list the files with **no** match.

```text
# -E allows "this|that"; -L: files that have neither
$ grep -LE 'finished in|ERROR' logs/*.log
logs/run-057.log
logs/run-084.log
logs/run-120.log
...
$ tail -n 2 logs/run-057.log
reading input.dat
step 1 of 5, residual 1e-01
```

Step 1, and then nothing. Something stopped this run from outside, so fast that it never wrote a word. A program that's killed can't log its own death, and a machine that dies takes the last lines with it.

This is the search worth keeping. An error message is something a program does when things go *a bit* wrong. When things go very wrong, it goes quiet.

> **If you keep one thing:** don't count the errors. Count the finishes, and chase the difference.

Nine silent runs. Do they have anything in common?

## Ask the silent ones where they were

The first line of every log names the machine. `awk` can pick one word out of a line: `$4` is the fourth.

```text
# silent files -> first line of each -> 4th word -> count
$ grep -LE 'finished in|ERROR' logs/*.log |
    xargs head -qn1 | awk '{print $4}' | sort | uniq -c
      6 node03
      3 node07
```

Eight machines took part, and all nine silences come from two of them. That's no longer Amal's problem to debug. It's a short, polite mail to the admins, with two names in it, and it'll be the best ticket they get today.

(`xargs` turns a list of names into arguments, so `head` opens those files. If a log's name may contain spaces, use `grep -Z` with `xargs -0`.)

The same `awk` can add up. How long do these runs take, so the next job asks for the right time?

```text
# $3 is the seconds; NR is how many lines went by
$ grep -h 'finished in' logs/*.log |
    awk '{ sum += $3; if ($3 > max) max = $3 }
         END { print NR, sum/NR, max }'
177 406.559 560
```

177 finished runs, 407 seconds on average, and the slowest took 560. Now `--time` has a number behind it: not the average, the slowest plus a margin.

Slurm keeps its own version of the story, and for a job that went quiet it's the one to believe: [`sacct`](/fields/schedulers/slurm-sacct-job-forensics.md) says how each job ended, even when the log doesn't.

## Friday, 09:20

Half an hour, no file opened by hand. Eight runs need another setting, four need disk space, two need a bug fix, and nine need nothing but a healthy machine.

On Monday Amal couldn't find a compiler. By Friday she's telling the admins which nodes are sick. In between she learned to ask four questions: *which one runs? copies or threads? whose Python? who is waiting for whom?* And today's: *who said nothing?*

Next week's question is what happens when 200 runs aren't enough, and [one of them needs more than one machine](/programming/parallel-programming/mpi.md).

### Try it: find the nine

> **What it shows:** the same 200 logs. Add one command at a time and see what each step passes to the next.
> **Start with:** *Who complained?*, then take the `sort` out and watch the counts lie.

[Log hunt lab](/fields/system-administration/first-week-on-a-cluster/labs/log-hunt.html#embed ':ignore')

---

Run on Ubuntu 26.04 with GNU grep 3.12, GNU awk 5.3.2 and the uutils `sort` and `uniq` that come with it. The script uses a fixed seed, so your 200 logs give the same numbers. On some systems `grep` is another program in disguise (`grep --version` tells you); the options on this page are common, but not every one is in every `grep`.

## References

- [GNU grep manual](https://www.gnu.org/software/grep/manual/grep.html): `-l`, `-L`, `-h` and `-E`.
- [uniq in GNU coreutils](https://www.gnu.org/software/coreutils/manual/html_node/uniq-invocation.html): why the lines must be next to each other.
- [GNU awk manual](https://www.gnu.org/software/gawk/manual/gawk.html): fields, `NR` and `END`.
