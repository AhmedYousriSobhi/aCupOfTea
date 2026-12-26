<div class="ctx-data" hidden data-section="the-search-for-what-isnt-there" data-text="200 runs · 14 with ERROR · 177 finished · 200 - 177 = 23"></div>
<div class="ctx-data" hidden data-section="where-were-you-last-night" data-text="9 silent runs, no error and no finish"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/first-week-on-a-cluster/">First Week on a Cluster</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/first-week-on-a-cluster/two-hundred-logs">📍 Find in the palace</a></nav>

# Fourteen Errors, Twenty-Three Missing Runs: Searching 200 Logs

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 9 min read · Updated 26 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/programming">programming</a></div>
<!-- related-block -->
<div class="lab-line">Interactive lab: <a href="#/fields/system-administration/first-week-on-a-cluster/two-hundred-logs?id=try-it-find-the-nine">find the nine</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Eight Threads, Zero Seconds Saved: Python on Eight Cores](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md)

</div>


![A grid of 200 small squares, one per run. 177 are green, 14 are red and 9 are grey with a question mark.](images/fw-logs-opening.svg)

Friday, 08:50. The meeting is at ten. Two hundred jobs ran overnight, and the queue is empty, which is a lovely thing to see before coffee.

Amal knows better than to trust it. She searches the logs for errors, and finds fourteen. Fourteen out of two hundred, on a first try, in a first week. She could live with that. She could put it on a slide.

Then she counts the results. Not two hundred minus fourteen. Twenty-three are missing.

> Day 5 of [Amal's first week](/fields/system-administration/first-week-on-a-cluster/README.md), and the last one. Seventy minutes, two hundred logs, and three questions: who complained, what about, and who said nothing. The people are invented, and the logs are made by [a small script](/fields/system-administration/first-week-on-a-cluster/code/make-logs.py), so you can have the same 200. The commands and their answers are real.

## The number that was much too big

"Fourteen" wasn't her first answer. It's worth going back five minutes, because the first one nearly ruined her morning.

She started sensibly, by opening one log to see what a good run looks like:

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

That's a pleasant little story, and there are a hundred and ninety-nine more of them. Nobody reads those before ten. What you do with a crowd is ask it a question, and let `grep` bring you the lines that answer. The obvious question first, who has an error?

```text
# -i: ignore upper and lower case; wc -l counts the lines
$ grep -i error logs/*.log | wc -l
296
```

Two hundred and ninety-six. In two hundred runs. For a few seconds she's composing a different kind of slide.

Then Tuesday's habit kicks in: look at the thing itself before you believe the number about it.

```text
$ grep -i error logs/*.log | head -2
logs/run-001.log:warning: 0 errors in halo check
logs/run-001.log:warning: 0 errors in halo check
```

*Zero* errors. It's good news. Idris's program says, several times per run, that nothing is wrong, and it uses the word "errors" to say it. The search did exactly what she'd typed, and what she'd typed was the wrong question. The real complaints look different. They shout:

```text
# -l prints the file name, once, instead of every line
$ grep -l ERROR logs/*.log | wc -l
14
```

That's the fourteen. From two hundred and ninety-six to fourteen, by asking for the word in capitals. It's 08:55, and the pulse is coming down.

## Fourteen errors that were three

Now, what are they complaining about? She lets them speak:

```text
# -h leaves the file names out
$ grep -h ERROR logs/*.log
ERROR: No space left on device
ERROR: No space left on device
ERROR: cell 3235 has negative volume
ERROR: cell 5231 has negative volume
...
```

Fourteen lines. She could read them, she has an hour. But she also has a feeling that this won't be the last time in her life that she sits in front of a pile of logs, and the next pile may have fourteen thousand. So instead of reading she builds something that reads for her.

It isn't one clever command. It's four dull ones, each doing a single small thing, with a **pipe** (`|`) in between that hands the result to the next:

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

And with that the morning looks manageable. Fourteen runs didn't go wrong in fourteen ways. Eight had settings that make no physical sense, and those are Amal's own fault. Four ran out of disk, which is a mail. Two hit a real bug, and Idris will be so pleased to hear from her.

Noura leans over at this point. She has used this trick for two years and never got it to come out right: she always sees the same error several times, with different counts. Amal looks at her version. There's no `sort` in it.

That's the step everybody drops, because it seems to be there for tidiness. It isn't. `uniq` has a very short memory, and compares a line only with the one right before it. Leave the `sort` out and "No space left on device" shows up three times, with a 2, a 1 and a 1, and nothing on the screen suggests that anything is wrong.

<details class="callout tip hint ari">
<summary>Ari's rule: build a pipe one command at a time, and look each time</summary>

Run the first command. Look. Add one `|`, run again, look again. A long <span class="echo" tabindex="0" data-echo="the | sign: what the command on the left prints becomes what the one on the right reads">pipe</span> that prints a wrong number looks exactly like one that prints a right one, and the mistake is always in the step you didn't look at.

</details>

Three problems, all with names. It's five past nine. That explains fourteen runs.

It doesn't explain twenty-three.

## The search for what isn't there

She counts the finishes, to be sure. Every good run ends with the same words:

```text
# the last line of a good run
$ grep -l 'finished in' logs/*.log | wc -l
177
```

Two hundred minus 177 is 23. Fourteen of those left a message. So there are nine runs that didn't finish, and didn't complain.

If she'd stopped at "fourteen errors", she'd have stood in front of her group with nine holes in her results, and not known it. The first person to notice would have been the one with the most uncomfortable question.

☕ They have no error line, so no search for errors will ever find them. What do you search for?

This is the point where it helps to turn the question round. Don't look for the bad news. Look for the *good* news, and ask who hasn't got any. `grep` can do that, with a capital `-L`: list the files where nothing matches.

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

Nine files. She opens the first. Step 1, and then nothing. Not an error, not a goodbye. It simply stops in the middle of the story.

It's an eerie thing to look at, and it makes sense once you think about who writes a log. The program does. An error message is something a program writes when things go *a bit* wrong, and it still has a moment to say so. When something stops it from outside, or the whole machine goes down, there is no moment. Nobody logs their own sudden death. The worst failures are the quiet ones.

> **If you keep one thing:** don't count the errors. Count the finishes, and chase the difference.

Quarter past nine, nine silent runs, and no clue in any of them. Unless the clue isn't *in* them.

## Where were you last night?

If the witnesses won't talk, ask where they were standing. The first line of every log names the machine it ran on. She already has the nine files. So: take the first line of each, pull out the fourth word with `awk`, and count. She builds it one <span class="echo" tabindex="0" data-echo="the | sign: what the command on the left prints becomes what the one on the right reads">pipe</span> at a time, looking each time:

```text
# silent files -> first line of each -> 4th word -> count
$ grep -LE 'finished in|ERROR' logs/*.log |
    xargs head -qn1 | awk '{print $4}' | sort | uniq -c
      6 node03
      3 node07
```

Eight machines worked last night. All nine silences come from two of them.

That isn't her code, and it isn't her settings. It isn't a problem she could have solved by staring at her program until ten, which is what she'd have done on Monday. She writes to Rafi: *node03 and node07 look sick, nine jobs stopped there without a word, list attached.* He calls it, later, the best ticket of the month. Two names, a time, and no "the cluster is broken".

(`xargs` turns a list of names into arguments, so `head` opens those files. If a log's name may contain spaces, use `grep -Z` with `xargs -0`.)

There's one more thing the logs can tell her, and she needs it right now. Nine runs are missing through no fault of their own. Is there time to run them again before ten? `awk` can add up as well as pick:

```text
# $3 is the seconds; NR is how many lines went by
$ grep -h 'finished in' logs/*.log |
    awk '{ sum += $3; if ($3 > max) max = $3 }
         END { print NR, sum/NR, max }'
177 406.559 560
```

177 finished runs, 407 seconds on average, and the slowest took 560. Under ten minutes, even if she's unlucky. It's twenty past nine.

She sends the nine off again, with `--exclude=node03,node07` so that they can't land in the same place, and a `--time` that finally has a reason behind it: the slowest run, plus a margin.

## Ten o'clock

186 results, one picture, and a slide she hadn't planned. It says *14 runs failed, here is why*, with three lines under it. Eight settings that can't exist in nature, four full disks, one bug that hit twice. Somebody asks the uncomfortable question anyway, "so the other 186 are fine?", and she can say yes, and how she knows.

Nobody asks about the nine. She tells Rafi's part of it herself.

On Monday she couldn't find a compiler that was right in front of her. There wasn't a clever trick between then and now. She only got quicker at asking one kind of question. *Which one runs? Copies, or threads? Whose Python? Who is waiting for whom?* And today, *who said nothing?* None of them is about knowing the answer. They're about not trusting the first one.

Slurm, by the way, had been keeping its own version of the night all along. For a job that went quiet it's the one to believe: [`sacct`](/fields/schedulers/slurm-sacct-job-forensics.md) says how each job ended, even when the log doesn't.

And next week? Her group liked the picture. They'd like it again, please, with the waves a hundred times finer. That won't fit on one machine any more, and [that's another story](/programming/parallel-programming/mpi.md).

### Try it: find the nine

> **What it shows:** the same 200 logs. Add one command at a time and see what each step passes to the next.
> **Start with:** *Who complained?*, then take the `sort` out and watch the counts lie.

[Log hunt lab](/fields/system-administration/first-week-on-a-cluster/labs/log-hunt.html#embed ':ignore')

---

Run on Ubuntu 26.04 with GNU grep 3.12, GNU awk 5.3.2 and the uutils `sort` and `uniq` that come with it. The script uses a fixed seed, so your 200 logs give the same numbers. On some systems `grep` is another program in disguise (`grep --version` tells you); the options on this page are common, but not every one is in every `grep`.

## References

- [GNU grep manual](https://www.gnu.org/software/grep/manual/grep.html): `-l`, `-L`, `-h` and `-E`.
- [uniq in GNU coreutils](https://www.gnu.org/software/coreutils/manual/html_node/uniq-invocation.html): why the lines must be next to each other.
- [sbatch, `--exclude`](https://slurm.schedmd.com/sbatch.html): keep a job away from certain nodes.
- [GNU awk manual](https://www.gnu.org/software/gawk/manual/gawk.html): fields, `NR` and `END`.

<!-- related-block -->
<div class="see-also">

**See also**

- [Autopsy of a Job: Reading sacct Like a Coroner](/fields/schedulers/slurm-sacct-job-forensics.md) — How to find out what happened to a job that has gone, with sacct states, exit codes (exit:signal), requeued runs, useful fields, and the neighbors scontrol, sstat and sreport.
- [Bash Reference: Why Bash, Naming, Test Operators and cron Syntax](/fields/system-administration/linux-basics/bash-reference.md) — Bash at a glance: what it is good and bad at, variable naming rules, every file test operator, combining conditions, and cron's five time fields.
- [Chapter 10: Analyzing and Storing Logs](/fields/system-administration/linux-basics/linux-administration/logs.md) — Where Linux logs live, reading the systemd journal with journalctl, keeping it across reboots, correct time with timedatectl, and logrotate.
- [Your First Week on a Cluster, on One Page](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) — Quick guide: the module commands, one job script to copy, Python in a job, threads or processes, and the pipes that question a pile of logs. Commands and fixes only.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Eight Threads, Zero Seconds Saved: Python on Eight Cores](/fields/system-administration/first-week-on-a-cluster/threads-or-processes.md) — Eight Python threads take as long as a plain loop, eight processes are five times faster, and with tiny tasks the pool is over 1,400 times slower. When each one pays off, measured.
- [Your First Week on a Cluster, on One Page](/fields/system-administration/first-week-on-a-cluster/quick-guide.md) — Quick guide: the module commands, one job script to copy, Python in a job, threads or processes, and the pipes that question a pile of logs. Commands and fixes only.

</div>
