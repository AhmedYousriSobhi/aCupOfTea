
<div class="ctx-data" hidden data-section="frozen-in-time-only-the-script-and-its-environment" data-text="Dana&#x27;s job 1 is running, job 2 is pending · both hold the copy taken at submit · job.sh runs python train.py"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-inside-a-job/">Inside a Slurm Job</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-inside-a-job/slurm-job-script-tale">📍 Find in the palace</a></nav>

# The Tale of a Slurm Job Script: Submission Is a Commitment, Not a Promise

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 17 min read · Updated 19 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="keep-note"><div><span class="keep-label">Fine to forget</span> the hash directory layout and every ticket number; they are there so you can check the claims</div></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md)

</div>


> The story below is the original tale. Each section after it checks one of its claims against the Slurm man pages, SchedMD support tickets and the slurm-users list, and adds what the story leaves out. The commands were not run on a live cluster for this page, so try them on a short test job first. The sources date from 2019 to 2023, and the accounting flags near the end need Slurm 21.08 or newer.

* * *

## The tale

![Terminal panel. Dana submits job.sh and gets batch job 2. At 18:02 she fixes the bug in job.sh. A comment says job 2 is still pending, so she thinks the fix will be picked up.](images/js1-edit.svg ':class=story-sketch')

Dana fixed the bug in `job.sh` at 18:02. Job 2 was still pending, so she assumed it would pick up the fix.

![Terminal panel. At 03:00 job 2 starts and runs the old script. The night is lost to the bug Dana already fixed, because the fix was never in the copy Slurm kept.](images/js1-night.svg ':class=story-sketch')

At 03:00 it started, ran the old script, and burned the night on the bug she'd already fixed. Here's why.

When Dana runs `sbatch job.sh`, Slurm doesn't keep a live link to your file. Instead, at the moment of submission, it reads the script, copies its contents into the job record (spooled internally, typically under `StateSaveLocation`), and hands it a JobID. From that instant on, the job is frozen in time — it carries its own private copy of the script.

<details class="callout note hint">
<summary>Quick hint: What is a job record?</summary>

For every job, the controller keeps a small file of facts: who sent it, what it asked for, its state and, as you will see, the script itself. It stays until the job has finished, plus a little longer.

</details>

Here is what that means for Dana's two jobs.

**Job 1 is running** on the snapshot taken when she submitted it. Editing `job.sh` now does nothing to it. It's already off living its own life.

**Job 2 is pending**, and the same story applies. It hasn't started, but Slurm took its <span class="echo" tabindex="0" data-echo="the copy of your script that Slurm takes the moment you run sbatch, not when the job starts">snapshot</span> at submission, not at start. It sits in the queue holding the old script, waiting for resources, not waiting to "check" the file again.

So when does an edit matter? Only for the next `sbatch job.sh` Dana runs. Any submission after the edit takes a new <span class="echo" tabindex="0" data-echo="the copy of your script that Slurm takes the moment you run sbatch, not when the job starts">snapshot</span>. That's it.

![Your file job.sh on the left and the copies Slurm keeps on the right. At 18:00 sbatch copies the script, with the buggy line, into job 2's copy. At 18:02 the file gets the fixed line and the copy stays buggy. At 03:00 job 2 runs the buggy copy. Only a later sbatch makes job 3's copy with the fixed line.](images/js-sc-copy.svg ':class=scrolly')

1. At 18:00, `sbatch job.sh` reads the script and copies it into the <span class="echo" tabindex="0" data-echo="the controller&#x27;s small file of facts about a job: who sent it, what it asked for, its state and the script">job record</span>. From then on job 2 carries a private copy.
2. At 18:02 Dana fixes the bug in `job.sh`. The file changes. The copy does not.
3. At 03:00 job 2 starts and runs the copy it has held since 18:00, bug included.
4. Only the next `sbatch job.sh` takes a new copy, and so picks up the fix.

If you keep one thing from this page, keep this: the copy is taken when you press Enter on `sbatch`, not when the job starts.

> [!NOTE]
> The core of the tale checks out. The sections below make the picture more exact in four places: where the copy lives, what "frozen" covers, which options exist besides cancelling, and what the versioning advice can and cannot do.

First question, then: where does Slurm actually keep that copy?

* * *

## Where the snapshot actually lives

![Terminal map. sbatch sends the script over the network to slurmctld, which keeps the script and the environment in StateSaveLocation. At dispatch slurmd keeps its own copy under SlurmdSpoolDir. The controller never reads your home directory.](images/js-where.svg)

So where exactly does that copy sit? "Typically under `StateSaveLocation`" is right, and it can be made precise.

<details class="callout note hint">
<summary>Quick hint: What are StateSaveLocation and SlurmdSpoolDir?</summary>

`StateSaveLocation` is the folder where the controller (`slurmctld`) writes down what it knows, so it can remember its jobs after a restart. `SlurmdSpoolDir` is the same idea on each compute node, for `slurmd`.

</details>

Three sources agree. First, the layout.

**The layout.** A SchedMD commit message describes a `hash.#` subdirectory, picked by the last digit of the job ID, so file systems with limited files per directory can cope with many jobs. A support ticket shows the full path, `<StateSaveLocation>/hash.6/job.25596/script`, and a log from another ticket shows the same pattern with `hash.4/job.33767454/script`.

**There are two files, not one.** Tools that archive jobs read both `script` and `environment` from that job directory. The ticket about a controller that would not start mentions the script file and the environment file both being empty.

**The controller does the keeping, not your file system.** A slurm-users reply explains the flow: `sbatch` submits the script over the network to `slurmctld`, which stores it in `StateSaveLocation` and sends it to `slurmd` at dispatch time. The node then stores it under its own `SlurmdSpoolDir`. So the controller host never needs to see your home directory.

```
sbatch ──(network)──> slurmctld ──> <StateSaveLocation>/hash.N/job.<id>/{script,environment}
                          │
                          └─(at dispatch)──> slurmd ──> <SlurmdSpoolDir>/job<id>/slurm_script
```

Two consequences are worth knowing.

**A damaged state directory can be fatal for a job.** In a SchedMD ticket, a zero-length `script` file made `slurmctld` log that it could not find the batch script and stop with "Check file system serving StateSaveLocation as that directory may be missing or corrupted". That is why the [upgrade page](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md) backs this directory up before anything else.

**Arrays share one copy.** (An array job is one `sbatch --array` submission that makes many similar jobs.) A SchedMD talk on cluster field notes points out that array jobs cost far less than many individual jobs, because only one job script and <span class="echo" tabindex="0" data-echo="your shell&#x27;s variables at submit time, loaded modules included, copied into the job">environment</span> file is kept for the whole array.

On the node side, the [spool directory page](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) explains why a full disk there drains the node: `slurmd` cannot write the script it is about to run.

The copy is kept, then. But what exactly is in it?

* * *

## Frozen in time? Only the script and its environment

![Terminal list. Frozen at sbatch: the script text, the #SBATCH options, the environment including loaded modules, and the working directory. Live at run time: train.py, helper scripts, configs and data.](images/js-frozen.svg)

Does the freeze cover everything the script touches? No. "Frozen in time" is accurate for the script text. It is too strong for everything the script touches. Slurm freezes a small set of things and leaves the rest of your world alive.

<details class="callout note hint">
<summary>Quick hint: What is an environment variable?</summary>

A named setting that a program reads from the shell around it, like `HOME` or `PATH`. Loading a module works by changing some of them, which is why loaded modules travel with the job.

</details>

Here is what Slurm copies at submit, and what it leaves on disk:

| What | At submit | Where it lives or why |
|---|---|---|
| The script text | frozen | The `script` file above |
| Your `#SBATCH` options | frozen | Resolved into the job record |
| Your environment variables | frozen | The `environment` file. This includes loaded modules, because they live in variables |
| Your working directory | frozen | The job starts where you ran `sbatch`, unless `--chdir` says otherwise |
| `train.py`, helper scripts, configs, data | **not frozen** | Read at run time, from whatever is on disk then |

The `sbatch` man page is explicit about the last row: other than the batch script itself, Slurm does no movement of user files. A cluster guide from VSC spells out the <span class="echo" tabindex="0" data-echo="your shell&#x27;s variables at submit time, loaded modules included, copied into the job">environment</span> row: by default `sbatch` copies the environment it sees, so every module loaded when you submitted is loaded in the job.

Now go back to Dana's two jobs, and suppose `job.sh` contains `python train.py`. Dana edits things after submitting. What does each job see?

| Dana changed | Job 1 (running) | Job 2 (pending) |
|---|---|---|
| `job.sh` | unchanged | unchanged |
| `train.py`, before the job reaches it | sees the new code | sees the new code |
| her shell's loaded modules | unchanged | unchanged |

That is the trap behind "the old script with the new code". A pending job that holds the old `--lr 1.0` and runs a freshly fixed `train.py` is a combination nobody tested.

Even a running job can pick up a change, if the script later runs `source config.sh` or the Python process imports a module it has not loaded yet.

<details class="callout tip hint ari">
<summary>Ari's rule: the job freezes the letter, not the world it points to</summary>

Edit your code as much as you like: jobs read it when they run. To change the script itself, cancel and resubmit; waiting never makes the copy update.

</details>

One more thing about that frozen text: how does `sbatch` read it in the first place?

* * *

## How sbatch reads the script

![Terminal script. The directive block stops at the first command: a #SBATCH line below module load is ignored. Directives are literal text, so a variable such as HOME is not expanded. Precedence: command line beats SBATCH environment variables, which beat the file.](images/js-read.svg)

Three rules from the man page explain most surprises at submission time.

**Directives stop at the first command.** After the first non-comment, non-whitespace line, `sbatch` processes no more `#SBATCH` lines. A directive below a command is ignored as an ordinary comment.

**Directives are literal text.** They are read by Slurm, not the shell, so `#SBATCH --output=$HOME/out.txt` does not expand `$HOME`. Filename patterns such as `%j` are Slurm's own and do work.

**Precedence.** The man page says `SBATCH_*` <span class="echo" tabindex="0" data-echo="your shell&#x27;s variables at submit time, loaded modules included, copied into the job">environment</span> variables override options in the script, and command-line options override those variables. A leftover `SBATCH_PARTITION` in a `.bashrc` can quietly outvote the script.

```bash
#!/bin/bash
#SBATCH --job-name=train      # read
module load python/3.11       # first command: directive block ends here
#SBATCH --time=12:00:00       # IGNORED
```

If a job came out with the wrong limit or partition, check `scontrol show job <id>` first, then `env | grep ^SBATCH_`.

Reading the rules is one thing. Can you read the frozen copy itself?

* * *

## Peeking at the frozen copy

![Terminal strip. scontrol write batch_script writes the frozen copy to held.sh, and diff shows the fixed line in job.sh against the buggy line Slurm froze. Only the owner or an admin can read it, while the job record exists.](images/js-peek.svg)

You can ask Slurm for the exact script it holds:

```bash
scontrol write batch_script <jobid>            # writes slurm-<jobid>.sh
scontrol write batch_script <jobid> held.sh    # or a name you choose
scontrol write batch_script <jobid> -          # to stdout
diff job.sh held.sh                            # what did Slurm freeze?
```

From a SchedMD ticket: the file defaults to `slurm-<job_id>.sh`, `-` writes to stdout, and only an admin, an operator or the job's owner can retrieve it.

**It works on pending and running jobs, not on finished ones.** The command reads the <span class="echo" tabindex="0" data-echo="the controller&#x27;s small file of facts about a job: who sent it, what it asked for, its state and the script">job record</span> the controller keeps in memory, so it needs a job the controller still holds. A finished job's record is purged `MinJobAge` seconds after it ends (the `slurm.conf` man page gives a default of 300 seconds). After that, `scontrol` has nothing to read. (`MinJobAge` is a road sign for now: it is how long a finished job's record stays around.)

The man page does not list which job states work. The evidence is a slurm-users report: someone ran `scontrol write batch_script` on a job that `sacct` showed as COMPLETED and got `job script retrieval failed: Invalid job id specified`. If the script matters after the job is gone, the way back is `sacct -B -j <jobid>`, and only if the site stored scripts in the accounting database. The afterlife section below covers that.

Admins have a second route, the same ticket notes: copy `<StateSaveLocation>/hash.N/job.<id>/script` directly.

Looking is free. Changing is the hard part, so what can you change?

* * *

## Changing your mind without starting over

![Terminal list. scontrol update can change time, partition and QOS while pending. hold and release pause a job without losing it. The script text and the captured environment cannot be changed: cancel and resubmit.](images/js-change.svg)

So is cancelling always the answer? Cancel and resubmit is the only way to change the **script**. For some other changes it is not the only option, and it costs you your place in the queue (the job's age restarts, which is my inference from how the age factor works rather than a documented statement).

A word on two terms in the table: [QOS](/references/glossary?id=qos "Quality of Service: Slurm's spelling of QoS: a named set of limits and priorities attached to jobs.") (a named bundle of limits and priority) and dependency (run only after another job) are road signs here. You don't need them yet.

| You want to change | While pending? | How |
|---|---|---|
| Time limit, partition, QOS, account, dependency, name | Often | `scontrol update JobId=<id> ...`. The `sbatch` man page notes, for instance, that the account can be changed after submission. Which fields a regular user may change is site policy |
| Pause a job without losing it | Yes | `scontrol hold <id>`, then `scontrol release <id>` |
| The script text | **No** | Cancel, edit, resubmit |
| The captured environment | **No** | Resubmit from the right environment |

Two related cases are worth a look.

**Requeue.** A requeued job returns to pending and runs again. Since the controller holds the script, I would expect the original text to run even if you have edited the file since, but I found no source that says so. Test it with a short job. The [preemption page](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) covers writing scripts that survive requeue.

**Dependent jobs.** If `job2` was submitted with `--dependency=afterok:<job1>`, it carries its own <span class="echo" tabindex="0" data-echo="the copy of your script that Slurm takes the moment you run sbatch, not when the job starts">snapshot</span> taken when *it* was submitted. Fixing `job.sh` and resubmitting job 1 does not update job 2.

So what would Dana do differently next time?

* * *

## Best practice

![Terminal strip. The cleanest way to change a queued job: scancel it and sbatch again. Version the scripts by number or commit hash. Never edit in place while debugging.](images/js-best.svg)

Dana's takeaway is three rules, for when you want to change a job that is running or queued.

**Cancel and resubmit.** `scancel` it, then `sbatch job.sh` again. It is the cleanest option.

**Version your scripts.** Use `job_v1.sh` and `job_v2.sh`, or better a commit hash or a date, so `squeue` output and your script history point at what actually ran.

**Don't edit in place while jobs are pending and you are debugging.** You will convince yourself the fix should apply, and lose time wondering why it doesn't.

Slurm treats submission as a commitment, not a promise to check back later.

A rule is easy to say. Proving it later, from the logs, takes a little more.

* * *

## Making runs traceable

![Terminal strip. A commit hash goes into the job name and the comment with sbatch, because squeue shows the job name and not the script file.](images/js-trace.svg)

The versioning advice is right, with one catch: `squeue` shows the job **name**, not the script file. A file called `job_v2.sh` does not show up anywhere unless you carry the version into something Slurm records.

| Where | Shows the version? |
|---|---|
| `squeue`, `sacct` job name | Yes, if you pass it: `sbatch --job-name=train-a1b2c3d job.sh` |
| `--comment` | Yes, but `sacct` only keeps it if `AccountingStoreFlags` includes `job_comment` (the configuration tool lists `job_comment` among the flags) |
| `scontrol show job` → `Command=` | Only the **path** of the script, not its content. After an edit, it points at a file that no longer matches what ran, which is the complaint in a 2021 slurm-users thread |

A pattern that pins both the script and the code to a commit:

```bash
# short hash of the code as it is right now
REV=$(git rev-parse --short HEAD)
# carry it into the job name (squeue) and the comment (sacct)
sbatch --job-name="train-$REV" --comment="commit $REV" job.sh
```

And a self-documenting habit, adapted from the same slurm-users thread, which describes capturing the original script with each run. Put this at the top of the script body so every run keeps its own record (the filenames are my own):

```bash
# one folder per job, named by its ID
OUT=runs/$SLURM_JOB_ID
mkdir -p "$OUT"
# save the exact script Slurm froze for this job
scontrol write batch_script "$SLURM_JOB_ID" "$OUT/script.sh"
# save the environment (check for secrets before sharing)
env | sort > "$OUT/env.txt"
# save the commit of the code that ran
git rev-parse HEAD > "$OUT/commit.txt" 2>/dev/null
# save the loaded modules
module list > "$OUT/modules.txt" 2>&1
```

Everything so far happens while the job is alive. What about the script after the job is gone?

* * *

## The afterlife of a script

![Terminal strip. By default the script is gone once the job record is purged. From Slurm 21.08, AccountingStoreFlags with job_script keeps it, and sacct with batch-script prints it. Think about secrets before enabling job_env.](images/js-after.svg)

After the job ends and the controller purges its record, can you still get the script back?

**By default, no.** A 2021 slurm-users reply says the accounting database stores neither the job's `Command` nor the script.

**Since 21.08, optionally yes.** The release notes add `AccountingStoreFlags=job_script` to store the batch script and `job_env` to store the <span class="echo" tabindex="0" data-echo="your shell&#x27;s variables at submit time, loaded modules included, copied into the job">environment</span> variables.

With the flags on:

```bash
sacct -j <jobid> --batch-script      # print the script of a finished job (or -B)
sacct -j <jobid> --env-vars          # print its environment (needs job_env; -j is required)
```

The man page says `-B` prints `NONE` when the job had no script. SchedMD's SC21 slides show the idea with a wrapped `sleep` job whose generated `#!/bin/sh` script comes back through `sacct --batch-script`.

Two cautions that are my own, not from the docs.

> [!WARNING]
> Don't switch on `job_env` cluster-wide first. Scripts and environments can hold secrets, and storing them makes the accounting database bigger.
>
> <details>
> <summary>Why it matters, a safer order, and how to undo it</summary>
>
> **Why it matters.** Anyone who can read the accounting database may be able to read what you store there, so think about who that is before enabling `job_env`. A bigger database also makes dumps and schema conversions slower.
>
> **A safer order:**
> 1. Enable `job_script` alone.
> 2. Check the database size after a week of normal load.
> 3. Then decide on `job_env`.
>
> **How to undo it.** Remove the flag from `AccountingStoreFlags` and reconfigure. Rows already stored probably stay in the database (my inference, untested).
>
> </details>

That is the whole tale. The Scroll below puts it on one card.

* * *

## Version notes

The page was written from manuals, tickets and mailing lists and said so. Its claims were then run on a throwaway cluster (Slurm 26.05.5, accounting on), as an ordinary user unless noted. Everything below matched what the page says unless it is listed under "What the page leaves out".

**The <span class="echo" tabindex="0" data-echo="the copy of your script that Slurm takes the moment you run sbatch, not when the job starts">snapshot</span>.**

- A job submitted held and a job already running both ran `script says ONE` and the old `TAGVAR=old` after the file was edited to say TWO and the variable was changed in the shell. `scontrol write batch_script` printed the frozen ONE copy afterwards, to stdout (`-`), to the default `slurm-<id>.sh` and to a named file, for a pending job and a running one.
- The controller keeps it where the page says: `<StateSaveLocation>/hash.<last digit of the id>/job.<id>/` holding `script` and `environment`. An array of three tasks had one such directory, not three.
- A job that was `scontrol requeue`d ran the original text again (`rq says ONE restart=1`) after the file had been edited. The page said it expected this but had no source.
- A user other than the owner got `job script retrieval failed: Invalid user id`; root could read it.
- After `MinJobAge` (300 seconds here) the same command gave `job script retrieval failed: Invalid job id specified`, while a job that had ended later was still readable. `sacct` still listed the job.

**Reading the script.**

- A `#SBATCH --time=1` below the first command was ignored: the job kept the 5 minutes from the line above it.
- `#SBATCH --output=$HOME/out-%j.txt` produced the literal path `.../$HOME/out-13.txt` with the job id filled in, so `%j` works and `$HOME` does not.
- `SBATCH_PARTITION=cpu` in the environment beat `#SBATCH -p gpu` in the script, and `-p gpu` on the command line beat the variable.
- `Command=` in `scontrol show job` showed only the path of the script.

**Changing a pending job.** As the owner, `scontrol update` accepted `TimeLimit` (lowered and then raised), `Partition`, `JobName`, `Account`, `Dependency`, `QOS` and `Comment`, with no error. The page's "site policy" caveat stands; this cluster has no limits that stop a user from raising a time limit.

**The afterlife.** With the default `AccountingStoreFlags` empty, `sacct` showed an empty `Comment` for a job submitted with `--comment`, and `-B` printed nothing. With `AccountingStoreFlags=job_script,job_env,job_comment`:

- `Comment` came back (`git abc1234`).
- `sacct -j <id> --batch-script`, run as root, printed the script of a `--wrap` job (including the `# This script was created by sbatch --wrap.` line), and printed `NONE` for a job started with plain `srun`, as the man page says.
- `--env-vars` printed the stored environment, 36 lines for that job, including `TAGVAR=stored`.
- After the flags were removed again and the controller restarted, the stored script of the earlier job was still returned: the rows do stay, which the page had marked as an untested inference.

**What the page leaves out.**

- On this cluster the same `sacct -B` run as an ordinary user printed nothing and no error, while `slurmdbd` logged `couldn't get information for this user (null)(1001)`: its host could not resolve the user name. If your users get an empty answer, check that the `slurmdbd` host knows them.
- The page's tip about `job_comment` was right: without it `--comment` never reaches `sacct`.

Not run: `job_env` on a database that is already large, and what a user sees through `sacct -B` when the hosts resolve users correctly.

* * *

## 📜 The Scroll (keep this)

```text
sbatch freezes   script text + options + environment (two files in StateSaveLocation) + cwd
sbatch ignores   code, configs, data: read live at run time, by running AND pending jobs
read it back     scontrol write batch_script <id> [file|-]    (owner or admin; pending and running jobs, not finished ones)
change it        scontrol update (some fields) | hold/release | script change = cancel + resubmit
precedence       command line > SBATCH_* env vars > #SBATCH lines (which stop at the first command)
trace it         --job-name / --comment (job_comment flag) with a commit hash; Command= is only a path
afterwards       AccountingStoreFlags=job_script,job_env (21.08+) then sacct -B / --env-vars -j <id>
```

**Takeaway:** Submission freezes the letter and its envelope (script, options, environment). Everything the letter points to is still out in the world.

**Next:** [slurmstepd: The Small Daemon That Actually Runs Your Job](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md)

* * *

## References

- [Slurm: sbatch man page](https://man.archlinux.org/man/sbatch.1.en.txt) (directive parsing, exit after transfer, no movement of user files, account changes)
- [Slurm: sbatch man page, Ubuntu copy (MinJobAge and dependencies)](https://manpages.ubuntu.com/manpages/noble/man1/sbatch.1.html)
- [VSC documentation: submission of job scripts (environment copied by default)](https://docs.vscentrum.be/compute/jobs/job_submission.html)
- [SchedMD ticket 7609: storing job scripts in the database (`scontrol write batch_script`, StateSaveLocation path)](https://support.schedmd.com/show_bug.cgi?id=7609)
- [SchedMD ticket 7757: slurmctld will not start (zero-length script and environment files)](https://support.schedmd.com/show_bug.cgi?id=7757)
- [SchedMD commit: "Add subdirectory for job script/env files" (hash.# layout)](https://earth.bsc.es/gitlab/mgimenez/ces_slurm_simulator/-/commit/d4156ab5572dcab8b805ed37c26b8bde784a2ad9)
- [slurm-users: sbatch submits scripts to slurmctld, which stores them in StateSaveLocation (2022)](https://lists.schedmd.com/pipermail/slurm-users/2022-February/008417.html)
- [SchedMD SLUG 2023: Field Notes 7 (array jobs store one script and environment)](https://Slurm.schedmd.com/SLUG23/Field-Notes-7.pdf)
- [slurm-users: Get original script of a job (2021)](https://groups.google.com/g/slurm-users/c/lmg6_5Lq9UY)
- [Slurm 21.08 release notes (job_script and job_env flags)](https://github.com/SchedMD/slurm/blob/slurm-21-08-8-2/RELEASE_NOTES)
- [Slurm: sacct man page (`--batch-script`, `--env-vars`)](https://manpages.ubuntu.com/manpages/kinetic/man1/sacct.1.html)
- [Slurm: configuration tool (AccountingStoreFlags options)](https://slurm.schedmd.com/configurator.html)
- [Slurm: slurm.conf man page (MinJobAge, default 300 seconds)](https://manpages.ubuntu.com/manpages/noble/man5/slurm.conf.5.html)
- [slurm-users: Recover Batch Script Error (scontrol on a completed job: Invalid job id specified)](https://lists.schedmd.com/mailman3/hyperkitty/list/slurm-users@lists.schedmd.com/thread/KBRHGWVY54ZVXM4MNU6J44AJGIOQUTKC/)
- [SchedMD SC21 BoF slides: storing batch scripts in SlurmDBD](https://Slurm.schedmd.com/SC21/BoF.pdf)

<!-- related-block -->
<div class="see-also">

**See also**

- [Backfill Tuning: The Planner That Can Only See One Day Ahead](/fields/schedulers/slurm-backfill-tuning.md) — Slurm backfill relies on accurate time limits. A 1-day bf_window hides 7-day jobs, causing squeue drift. Use sdiag to tune bf_window, bf_resolution, bf_max_job_test, and bf_max_time.
- [Launching Distributed Training on Slurm: srun, torchrun, and the Rank Contract](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md) — Why a 2-node training job can run on one node, the environment PyTorch needs from Slurm, launching with srun or torchrun, and the double-launch trap - tested with PyTorch 2.15 on Slurm 23.11.
- [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) — Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.
- [SlurmdSpoolDir Is Full: The Drain That Is Not About the Spool Directory](/fields/schedulers/slurm-cluster-operations/slurm-spool-dir-full.md) — Why slurmd drains node with reason "SlurmdSpoolDir is full", why culprit is filesystem underneath, what slurmd keeps in spool directory, a triage runbook, how to stop jobs from filling the disk.
- [slurmstepd: The Small Daemon That Actually Runs Your Job](/fields/schedulers/slurm-inside-a-job/slurm-slurmstepd.md) — slurmstepd (1/step/node) bridges slurmd's fork and task start. Jobs survive slurmd restarts via SlurmdSpoolDir sockets. Covers how to find, count, and read stepds on busy nodes.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Launching Distributed Training on Slurm: srun, torchrun, and the Rank Contract](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md) — Why a 2-node training job can run on one node, the environment PyTorch needs from Slurm, launching with srun or torchrun, and the double-launch trap - tested with PyTorch 2.15 on Slurm 23.11.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [She Asked for Eight Cores and Got Eight Copies: Your First Job Script](/fields/system-administration/first-week-on-a-cluster/first-job-script.md) — Eight tasks and eight CPUs sound the same to a person and not at all to Slurm. What each line of a job script asks for, what happens when you ask for too little, and the line Slurm ignores in silence.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.

</div>
