
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-preemption/">Dying Politely: Preemption, Requeue and Signals</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-preemption/slurm-job-submit-lua">📍 Find in the palace</a></nav>

# The Receptionist Who Rewrites Your Badge: job_submit.lua

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 14 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>


> Everything here was run on a two-node test cluster (Slurm 23.11.4, accounting on, both `slurmd` daemons on one Ubuntu 24.04 machine), including the failures. Names and stories are invented. Field names and return codes can differ between Slurm versions, so print what your version gives you (the probe in [What the script can see](#what-the-script-can-see)) before you build on it.

---

## The seven-day job nobody meant

![Terminal panel. Monday morning: forty pending jobs, each with a time limit of 7-00:00:00.](images/pe3-monday.svg ':class=story-sketch')

On Monday morning Dana, the admin, opens the queue and finds forty pending jobs, each one claiming a time limit of seven days. Nobody asked for seven days. The partition's `MaxTime` is seven days, and a job that does not say `--time` quietly inherits it.

<details class="callout note hint">
<summary>Quick hint: What is backfill?</summary>

A pass of the scheduler that fits short jobs into gaps without delaying the jobs already planned. It plans from time limits, so a week-long limit leaves no gaps.

</details>

![Terminal panel. Nobody typed a time limit. The partition MaxTime is seven days, so each job inherited it. A week-long job gives backfill no gaps.](images/pe3-boulders.svg ':class=story-sketch')

To the scheduler, every one of those jobs is a boulder. The [backfill page](/fields/schedulers/slurm-backfill-tuning.md) explains the consequence: backfill plans from time limits, so a queue full of week-long boulders leaves no gaps for the short jobs that could have run in minutes. The admin could send an email that says "please always set `--time`". Nobody reads that email. What the cluster needs is a doorman who checks the badge on the way in.

<details class="callout note hint">
<summary>Quick hint: What are slurmctld and Lua?</summary>

`slurmctld` is Slurm's controller daemon: it holds the queue and decides what runs where. **Lua** is a small scripting language that Slurm can run inside that daemon.

</details>

Slurm has one. It is called the job submit plugin, and the version most people end up using is written in <span class="echo" tabindex="0" data-echo="a small scripting language that Slurm can run inside its controller daemon">Lua</span>.

So what is this plugin?

---

## What the plugin is

![Terminal strip. A submission flows from sbatch to slurmctld to job_submit.lua. The script may edit fields and return SUCCESS so the job enters the queue, or return an error so the user sees a message. It runs inside slurmctld on every submit and relabels jobs; it does not decide who gets a seat.](images/pe3-plugin.svg)

The `job_submit/lua` plugin runs a script of yours **inside `slurmctld`, every time a job is submitted or modified**. The script receives the job as a table, `job_desc`, and may change it, accept it, or refuse it, all before the scheduler has seen the job.

```mermaid
flowchart LR
    A["sbatch / srun / scontrol update"] --> B["slurmctld"]
    B --> C{"job_submit.lua"}
    C -->|"edit fields,<br/>return SUCCESS"| D["Job enters the queue"]
    C -->|"return an error<br/>+ message"| E["User sees the error,<br/>no job is created"]
```

Two functions make a script. Slurm calls them by name:

| Function | Called | Typical use |
| --- | --- | --- |
| `slurm_job_submit(job_desc, part_list, submit_uid)` | when a job is submitted | defaults, routing, rejecting |
| `slurm_job_modify(job_desc, job_rec, part_list, modify_uid)` | when a job is changed with `scontrol update` | applying the same rules, so nobody bypasses them |

This is the receptionist from the title. She sees every visitor, can write a different name on the badge, and can turn people away at the door. She does not decide who gets a seat (that is the scheduler), and she knows nothing about [preemption](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md). She only decides what the badge says.

Turning it on.

---

## Turning it on

![Terminal strip. Turning the plugin on in order: put job_submit.lua next to slurm.conf, add JobSubmitPlugins equals lua, then scontrol reconfigure. With the plugin on and the file missing, slurmctld refuses to start. The order matters.](images/pe3-on.svg)

Two things, in this order:

1. **Put `job_submit.lua` in the same directory as the `slurm.conf` the controller runs with.** That is `/etc/slurm` on many sites and somewhere else on others. On the test cluster the controller was started with `SLURM_CONF=/opt/.../slurm.conf` and the script sat next to that file, with no copy in `/etc/slurm`. It loaded.
2. **Then add `JobSubmitPlugins=lua` to `slurm.conf`** and run `scontrol reconfigure`.

> [!WARNING]
> The order matters. With `JobSubmitPlugins=lua` set and the file missing, `slurmctld` refuses to start: the log says it is unable to stat `.../job_submit.lua`, and users see "Unable to contact slurm controller". Put the file there first, and check it with `luac -p job_submit.lua` if you have `luac`.

Confirm it loaded:

```bash
# is the job_submit plugin enabled in the running config?
scontrol show config | grep JobSubmitPlugins
# last three controller log lines about job_submit
grep job_submit /var/log/slurm/slurmctld.log | tail -3
```

```text
JobSubmitPlugins        = lua
[2026-11-12T11:31:23.435] lua: job_submit.lua loaded
```

What can the script see?

---

## What the script can see

![Terminal strip. The job_desc table holds what the user asked for; a field the user did not set is nil or a not-set number. Probe with slurm.log_info to see what your version gives you.](images/pe3-see.svg)

The `job_desc` table holds what the user asked for. A field the user did not set is `nil`, or a "not set" number. To see what your version gives you, put a probe in the script and submit a few jobs:

```lua
-- Slurm calls this once for every job submission
function slurm_job_submit(job_desc, part_list, submit_uid)
    -- write one line to slurmctld.log showing what the job asked for
    -- (tostring turns a missing value, nil, into the text "nil")
    slurm.log_info("PROBE account=%s default_account=%s qos=%s time_limit=%s shared=%s",
        tostring(job_desc.account), tostring(job_desc.default_account),
        tostring(job_desc.qos), tostring(job_desc.time_limit), tostring(job_desc.shared))
    -- SUCCESS = let the job in, unchanged
    return slurm.SUCCESS
end
-- Slurm calls this when someone edits a queued job (scontrol update)
function slurm_job_modify(job_desc, job_rec, part_list, modify_uid)
    return slurm.SUCCESS
end
```

What the log showed for a plain `sbatch --hold` by a user whose default account is `physics`:

| Field | Value seen | What it means |
|---|---|---|
| `job_desc.account` | `nil` | The user did not pass `-A`. **Not** "the user has no account" |
| `job_desc.default_account` | `physics` | The user's default account. `nil` for a user with no account at all |
| `job_desc.qos` | `nil` | No `--qos` typed |
| `job_desc.time_limit` | `4294967294` (`slurm.NO_VAL`) | No `--time` typed |
| `job_desc.shared` | `65534` | Unset. `0` for `--exclusive`, `1` for `--oversubscribe`, `2` for `--exclusive=user` |

So "which account will this be charged to" is two lookups, `account` first and `default_account` as the fallback. Forgetting the fallback makes the script reject every user who relies on a default account.

And what can it say back?

---

## What the script can say back

![Terminal strip. The return value decides the job's fate: slurm.SUCCESS accepts with edits, slurm.ERROR refuses with Unspecified error, and slurm.ESLURM errors refuse with the standard message. log_info goes to slurmctld.log for the admin; log_user goes to the user's terminal.](images/pe3-say.svg)

The return value decides the fate of the job:

| Return | Effect |
|---|---|
| `slurm.SUCCESS` | Accept (with whatever edits the script made) |
| `slurm.ERROR` | Refuse with the generic "Unspecified error" |
| `slurm.ESLURM_INVALID_TIME_LIMIT`, `slurm.ESLURM_INVALID_QOS`, `slurm.ESLURM_INVALID_ACCOUNT`, `slurm.ESLURM_ACCESS_DENIED`, ... | Refuse with the standard Slurm message for that error |

And two logging calls, which go to different places:

| Call | Goes to |
|---|---|
| `slurm.log_info(fmt, ...)` | `slurmctld.log`, with a `lua:` prefix. For the admin |
| `slurm.log_user(text)` | The user's terminal, as `sbatch: error: <text>`. For the human at the door |

Together, a refusal that explains itself looks like this:

```text
$ sbatch --wrap='sleep 1'
sbatch: error: Please set --time, jobs without one are not accepted
sbatch: error: Batch job submission failed: Requested time limit is invalid (missing or exceeds some limit)
```

The first line is `log_user`; the second is the standard text for the error code the script returned. Without `log_user` the user would get only the second line and write to you.

Four recipes follow. Recipe 1: default the [QOS](/references/glossary?id=qos "Quality of Service: Slurm's spelling of QoS: a named set of limits and priorities attached to jobs.").

---

## Recipe 1: default the QOS and route "high"

![Terminal strip. Recipe 1: a job with no QOS becomes low; a job that types high becomes high_ followed by its account, so each account has its own QOS behind one simple word.](images/pe3-r1.svg)

The most common job for the receptionist, and the reason this page exists next to the [QOS preemption setup](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md). A job with no QOS goes to `low`. A job that asks for plain `high` is renamed to the account's own tier, `high_<account>`.

```lua
-- no QOS given (nil or empty string): put the job in the "low" tier
if job_desc.qos == nil or job_desc.qos == "" then
    job_desc.qos = "low"
-- user typed --qos=high: rewrite it to high_<account> (.. joins strings)
elseif job_desc.qos == "high" then
    job_desc.qos = "high_" .. acct      -- acct from account, else default_account
end
```

Users type one simple word. Behind it, every account has its own QOS, which means its own limits. I know of no plain-configuration way to map one typed name to a different QOS per account, which is why this is a script's job.

> [!NOTE]
> If you only need the *default*, no script is required: `sacctmgr modify user laila set DefaultQOS=low` made a job with no `--qos` come out as `low` in the test. <span class="echo" tabindex="0" data-echo="a small scripting language that Slurm can run inside its controller daemon">Lua</span> is for **rewriting** what the user typed.

Recipe 2: demand a time limit.

---

## Recipe 2: demand a time limit

![Terminal strip. Recipe 2: when no time limit is set, the script refuses with the message Please set --time, jobs without one are not accepted. A gentler option is a DefaultTime on the partition.](images/pe3-r2.svg)

The cure for the opening story. A missing `--time` shows up as `slurm.NO_VAL`:

```lua
-- NO_VAL is Slurm's "the user did not set this"
if job_desc.time_limit == slurm.NO_VAL then
    -- log_user shows this text to the person who typed sbatch
    slurm.log_user("Please set --time, jobs without one are not accepted")
    -- returning an error refuses the job: nothing is queued
    return slurm.ESLURM_INVALID_TIME_LIMIT
end
```

The error text is the one shown earlier. If you would rather not be strict, the alternative is a `DefaultTime` on the partition, which is gentler but is also a guess about what each user meant.

Recipe 3: make the victims requeueable.

---

## Recipe 3: make the victims requeueable

![Terminal strip. Recipe 3: without the rule job 37 in low ends PREEMPTED with no second run. With the rule it is PREEMPTED and then PENDING, requeued. The rule sets requeue to 1 for low; it changes nothing if JobRequeue is already 1.](images/pe3-r3.svg)

A job evicted under `PreemptMode=REQUEUE` is only requeued if it is requeueable. With `JobRequeue=0` on the cluster and no `--requeue` from the user, the test victim ended as `PREEMPTED` and was gone from the queue. When the script set `job_desc.requeue = 1`, `scontrol show job` showed `Requeue=1` and the same eviction ended with a second run waiting in the queue:

```lua
-- jobs in the low tier get --requeue switched on for them
if job_desc.qos == "low" then
    job_desc.requeue = 1
end
```

```text
without it:   37|low|PREEMPTED                 (and no second run)
with it:      37|low|PREEMPTED
              37|low|PENDING                   (requeued)
```

If your cluster has `JobRequeue=1` (a common default), this recipe changes nothing and you can leave it out.

Recipe 4: defuse user-exclusive jobs.

---

## Recipe 4: defuse user-exclusive jobs

![Terminal strip. Recipe 4: a held exclusive-by-user job showed OverSubscribe=USER with a do-nothing script and OverSubscribe=NO with the rule. The rule changes what the user asked for, so the message to the user should say so.](images/pe3-r4.svg)

The [preemption page](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md#preemption-fine-print) notes that `--exclusive=user` and `--exclusive=mcs` stop a job from preempting or being preempted by other users' jobs, and suggests a submit plugin to disable them where you rely on preemption. In `job_desc.shared`, `--exclusive=user` is `2` and plain `--exclusive` is `0`:

```lua
-- shared == 2 means the user typed --exclusive=user
if job_desc.shared == 2 then
    -- 0 = plain --exclusive (whole node)
    job_desc.shared = 0
    -- tell the user what we changed
    slurm.log_user("--exclusive=user changed to --exclusive")
end
```

Checking with `scontrol show job`: a held `--exclusive=user` job showed `OverSubscribe=USER` with a do-nothing script and `OverSubscribe=NO` with this rule.

> [!CAUTION]
> This silently changes what a user asked for. It is the right call only if your cluster depends on cross-user preemption, and the `log_user` line should say so, or you will receive a very confused email.

---

## The whole script

All four rules together, as run on the test cluster. Every branch was checked against a real controller: no `--time` is refused, no QOS becomes `low`, `--qos=high` becomes `high_physics` (also through the default account), `--exclusive=user` becomes `--exclusive`, a user with no account asking for `high` gets the message, `scontrol update QOS=high` is routed the same way, and any other QOS passes through.

```lua
-- job_submit.lua: lives next to slurm.conf and runs inside slurmctld

local EXCLUSIVE_USER = 2    -- value of job_desc.shared for --exclusive=user

-- "high" becomes "high_<account>"; false means we cannot tell the account
-- (a local helper: only this file can call it)
local function route_high(job_desc, acct)
    -- no account to build the name from
    if acct == nil or acct == "" then
        return false            -- no account known: report failure
    end
    -- build the new QOS name by joining the two strings
    job_desc.qos = "high_" .. acct
    return true                 -- QOS rewritten
end

-- main entry point: Slurm calls it for each new job
function slurm_job_submit(job_desc, part_list, submit_uid)
    -- 1. Every job must say how long it needs (see the backfill page)
    if job_desc.time_limit == slurm.NO_VAL then
        slurm.log_user("Please set --time, jobs without one are not accepted")
        return slurm.ESLURM_INVALID_TIME_LIMIT
    end

    -- 2. Which account will this job be charged to?
    local acct = job_desc.account              -- --account, if typed
    if acct == nil or acct == "" then
        acct = job_desc.default_account        -- else the user's default
    end

    -- 3. No QOS typed: the preemptible tier, and make it requeueable
    if job_desc.qos == nil or job_desc.qos == "" then
        job_desc.qos = "low"
        job_desc.requeue = 1
    -- user typed --qos=high: translate it to the per-account tier
    elseif job_desc.qos == "high" then
        -- route_high returns false when no account is known
        if not route_high(job_desc, acct) then
            slurm.log_user("--qos=high needs an account; add --account=<name>")
            return slurm.ESLURM_INVALID_ACCOUNT
        end
        -- leave a trace in slurmctld.log: who, which account, what changed
        slurm.log_info("job_submit.lua: uid=%u account=%s qos high -> %s",
                       submit_uid, acct, job_desc.qos)
    end

    -- 4. --exclusive=user blocks preemption; plain --exclusive does not
    -- (shared == 2 means --exclusive=user, see the constant at the top)
    if job_desc.shared == EXCLUSIVE_USER then
        -- 0 = plain --exclusive
        job_desc.shared = 0
        slurm.log_user("--exclusive=user changed to --exclusive (user-exclusive blocks preemption here)")
    end

    -- nothing refused the job: let it in
    return slurm.SUCCESS
end

-- Slurm calls this when a queued job is edited with scontrol update
function slurm_job_modify(job_desc, job_rec, part_list, modify_uid)
    -- the new account if the edit changes it, else the job's current one
    local acct = job_desc.account or job_rec.account
    -- same rewrite when the edit sets the QOS to high
    if job_desc.qos == "high" then
        if not route_high(job_desc, acct) then
            slurm.log_user("--qos=high needs an account")
            return slurm.ESLURM_INVALID_ACCOUNT
        end
    end
    -- allow the change
    return slurm.SUCCESS
end

-- runs once, when slurmctld loads the script: proof it was read
slurm.log_info("job_submit.lua loaded")
```

Now break it on purpose.

---

## Breaking it on purpose

![Terminal list of how the plugin fails. Editing while slurmctld runs is picked up with no reconfigure. A syntax error while running logs using previous script. A restart with a broken script is fatal and the controller is down. Reconfigure with a broken script gives Unspecified error. The plugin on with no file will not start. A running controller forgives, a starting one does not.](images/pe3-break.svg)

A script runs inside the controller, so a mistake in it is a mistake in the most important daemon you have. These are the failures the test cluster produced:

| What you do | What happens |
|---|---|
| Edit the script while `slurmctld` runs | The next submission picks it up and logs `job_submit.lua loaded` again. No reconfigure needed |
| Save a script with a **syntax error**, controller running | The log says `error: job_submit/lua: ... using previous script`. The controller keeps running on the last good version |
| **Restart** `slurmctld` with a broken script | `fatal: failed to initialize job_submit plugin`. The controller does not start, users see "Unable to contact slurm controller" |
| `scontrol reconfigure` with a broken script | `slurm_reconfigure error: Unspecified error` and the same `fatal` line in the log. In the test the controller stayed up and kept accepting jobs, but I did not check which script it was running |
| `JobSubmitPlugins=lua` and **no file** | `slurmctld` refuses to start (see [Turning it on](#turning-it-on)) |

The pattern is that a running controller forgives a bad edit, and a starting controller does not. That gives the rules:

Edit in place, never restart the controller to "apply" a change.

Run `luac -p` before saving, and keep the previous version next to it.

Test with a throwaway account and a held job (`sbatch --hold`) before you announce anything.

One small footnote: an edit saved in the same second as the previous load was not picked up on my first try. A pause of a couple of seconds fixed it, which matters only if you test by script.

<details class="callout tip hint ari">
<summary>Ari's rule: edit the file in place, never restart to apply</summary>

A running controller forgives a broken edit; a starting one does not. Keep the previous version next to the file, check with `luac -p`, and let the next submission pick the change up.

</details>

And a few things the script is not.

---

## Things the script is not

**It is not free.** It runs on every submission, in the controller. Keep it short, with no file reads, no network calls and no waiting.

**It does not see jobs already in the queue.** Existing jobs keep what they had until someone modifies them, and then `slurm_job_modify` applies.

**It is not one call per job for heterogeneous jobs.** Slurm's documentation notes that it runs separately for each component; see [where hetjobs shine](/fields/schedulers/slurm-mixed-gpus/where-hetjobs-shine.md).

**It does not do preemption.** It labels jobs. The [QOS setup](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) decides what the labels mean.

---

## Version notes

The script on this page was tested on Slurm 23.11.4. Later versions add: `curr_dependency` (24.05.2); `assoc_qos` and `slurm.get_qos_priority()` (24.11); a crash fix when reading `assoc_qos` for an association that does not exist (25.05.3); and, in 26.05, a stack trace in the log on runtime errors plus `core_spec` and `thread_spec` in `job_desc`. 26.05 also replaces `ExclusiveUser` and `ExclusiveTopo` in partition definitions with `Exclusive=[NO|NODE|USER|TOPO]`, which is worth knowing for Recipe 4. None of these were tested here. [Version changes 23.11 to 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md#job_submitlua) has the details.

**Rerun on 26.05.5.** The script on this page ran unchanged, as one file, on a throwaway two-node cluster with accounting (QOS `low` and `high_physics`, `JobRequeue=0`), and the failure table was reproduced on a separate controller with no accounting. What matched:

- No `--time` is refused with the page's two lines. `--test-only` is refused the same way.
- No QOS becomes `low` and the job shows `Requeue=1` while a job under `normal` shows `Requeue=0`. `--qos=high` becomes `high_physics`, with `-A physics` and through the default account. `--qos=normal` passes through. `scontrol update jobid=N qos=high` is routed too.
- A user with no account asking for `--qos=high` gets `--qos=high needs an account; add --account=<name>`, then the standard "Invalid account" line.
- `--exclusive=user` prints the page's message and plain `--exclusive` is left alone.
- Editing the file while `slurmctld` runs is picked up by the next submission with no reconfigure. A syntax error saved while it runs gives `error: job_submit/lua: ... syntax error near 'is', using previous script`, and the old rules keep applying. A restart with a broken script gives `fatal: failed to initialize job_submit plugin`. The plugin on with the file missing gives `Unable to stat .../job_submit.lua: No such file or directory`, then the same `fatal`. In both cases `sbatch` says "Unable to contact slurm controller".
- The footnote about two edits in one second holds: a second edit made within the same second as the first load was never picked up, even by a submission a second later.

What differed:

- **`scontrol reconfigure` with a broken script killed the controller.** It printed nothing and exited 0, and `slurmctld` then logged `fatal: failed to initialize job_submit plugin` and went down, so `sbatch` failed with "Unable to contact slurm controller" (repeated from a clean start, same result). The page's 23.11.4 run got `Unspecified error` and a controller that stayed up. So on 26.05.5 the rule "a running controller forgives a bad edit" holds for an edit picked up at submit time, not for a reconfigure.
- **`scontrol show job` shows exclusivity on a new field.** A held `--exclusive=user` job shows `OverSubscribe=NO Exclusive=USER` with a script that does nothing, and `Exclusive=NODE` with Recipe 4's rule. The page's check (`OverSubscribe=USER`, then `NO`) needs `Exclusive` instead of `OverSubscribe`.
- **Numbers print with a decimal in the log.** The probe shows `time_limit=5.0` and `shared=65534.0`; the values are the same.

The newer `job_desc` fields in the table above, as seen with a probe: `assoc_qos` holds the association's QOS list (`high_physics,low,normal`), `slurm.get_qos_priority("high_physics")` returned 1000, `core_spec` and `thread_spec` showed `1.0` for `-S 1` and `--thread-spec=1` (the options themselves were ignored with `AllowSpecResourcesUsage = No`), and `dependency` was set on submit and on `scontrol update`. `curr_dependency` stayed `nil` in `job_desc` on modify, even for a job that had a dependency, so it may live elsewhere. A runtime error in the script gave the user `file:line: attempt to index a nil value` and "<span class="echo" tabindex="0" data-echo="a small scripting language that Slurm can run inside its controller daemon">Lua</span> function execution failed due to runtime error", and the log held one `error:` line with the same text and no longer trace. Not run: the 25.05.3 `assoc_qos` crash fix.

---

## Back to the seven-day job

![Terminal strip. Replayed Monday: a job without a time limit is refused at once with a message, the researcher adds a time limit of 4 hours and the job is accepted as a four-hour job.](images/pe3-back.svg)

Replay Monday. A researcher submits without `--time`. In under a second she gets a line in her terminal: *Please set --time, jobs without one are not accepted*. She adds `--time=4:00:00`, submits again, and the job lands in the queue as a four-hour job, small enough for backfill to slot into a gap.

By the following Monday there are no boulders. Nobody was shamed in an email. The doorman just checks the badge, and the badge now says how long you intend to stay.

**Takeaway:** the <span class="echo" tabindex="0" data-echo="a small scripting language that Slurm can run inside its controller daemon">Lua</span> submit script is a receptionist inside `slurmctld`: it can read, rewrite or refuse every job at the door, a running controller forgives a broken edit but a restarting one does not, so put the file in place first and check its syntax before you save.

**Next:** [Who Gets Told What](/fields/schedulers/slurm-preemption/slurm-signals-cheatsheet.md) covers every signal Slurm sends to a job, and who actually receives it.

---

## References

- [Slurm: Job Submit Plugins](https://slurm.schedmd.com/job_submit_plugins.html)
- [Slurm: slurm.conf](https://slurm.schedmd.com/slurm.conf.html) (`JobSubmitPlugins`, `JobRequeue`, `DefaultTime`)
- [Slurm: Quality of Service (QOS)](https://slurm.schedmd.com/qos.html)

<!-- related-block -->
<div class="see-also">

**See also**

- [Backfill Tuning: The Planner That Can Only See One Day Ahead](/fields/schedulers/slurm-backfill-tuning.md) — Slurm backfill relies on accurate time limits. A 1-day bf_window hides 7-day jobs, causing squeue drift. Use sdiag to tune bf_window, bf_resolution, bf_max_job_test, and bf_max_time.
- [Calling Dibs on Nodes: Reservations, Maintenance Windows and the Job That Fit](/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance.md) — How to block nodes ahead of time with scontrol reservations, what happens to jobs that fit before the window and jobs that do not, and what users see while it is open.
- [Does the Rulebook Still Work? Smoke-Testing QOS, Submit Rules and Preemption](/fields/schedulers/slurm-smoke-tests/slurm-smoke-policy.md) — A two-stage smoke test for QOS, submit rules and preemption: routing and refusals with no resources, then a real eviction and requeue, with a full script and its output.
- [Dying Politely: Preemption, Requeue and the Signals Your Training Job Ignores](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) — How Slurm preemption modes differ, what GraceTime and --signal send and to whom, why a bash trap never fires while the trainer runs, and a requeue-safe checkpoint wrapper that cannot loop.
- [Measure Twice, Reconfigure Once: Smoke-Testing a slurm.conf Change](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) — What a bad slurm.conf does (typo, partition naming a missing node) and the dry runs that catch it first: a snapshot diff, sbatch --test-only and a canary partition.
- [Set Up QOS Preemption and Make Jobs Survive It](/fields/schedulers/slurm-preemption/quick-guide.md) — Steps to switch on QOS preemption, prove it with a drill, add a submit rule, and make a training job catch its warning and requeue.
- [Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them](/fields/schedulers/slurm-accounting-multi-tenancy.md) — How slurmctld, slurmd, slurmdbd and sacctmgr split the work of multi-tenant accounting, why limits you set can silently do nothing, and how associations, TRES limits, QOS and fairshare fit together.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- [The Cluster That Worked Perfectly and Remembered Nothing: a Two-Minute Slurm Smoke Test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md) — A six-check, two-minute Slurm smoke test (MUNGE, controller, nodes, srun, sbatch, sacct) as one script with three outcomes, tested against four injected failures and a busy cluster.
- [The Guest List: Setting Up QOS Preemption Without Starting a War](/fields/schedulers/slurm-preemption/slurm-qos-preemption-setup.md) — A step-by-step setup of QOS-based requeue preemption (slurm.conf, sacctmgr, who may use what), a drill that proves it works, and the quiet ways it goes wrong.
- [Where Heterogeneous Jobs Shine](/fields/schedulers/slurm-mixed-gpus/where-hetjobs-shine.md) — The workloads where mixing GPU types in one Slurm job is exactly right, how admins should label and guard a multi-generation cluster, a decision table, and the interview answer.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Calling Dibs on Nodes: Reservations, Maintenance Windows and the Job That Fit](/fields/schedulers/slurm-cluster-operations/slurm-reservations-and-maintenance.md) — How to block nodes ahead of time with scontrol reservations, what happens to jobs that fit before the window and jobs that do not, and what users see while it is open.
- [Does the Rulebook Still Work? Smoke-Testing QOS, Submit Rules and Preemption](/fields/schedulers/slurm-smoke-tests/slurm-smoke-policy.md) — A two-stage smoke test for QOS, submit rules and preemption: routing and refusals with no resources, then a real eviction and requeue, with a full script and its output.
- [Dying Politely: Preemption, Requeue and the Signals Your Training Job Ignores](/fields/schedulers/slurm-preemption/slurm-preemption-requeue-signals.md) — How Slurm preemption modes differ, what GraceTime and --signal send and to whom, why a bash trap never fires while the trainer runs, and a requeue-safe checkpoint wrapper that cannot loop.
- [Measure Twice, Reconfigure Once: Smoke-Testing a slurm.conf Change](/fields/schedulers/slurm-smoke-tests/slurm-smoke-config-change.md) — What a bad slurm.conf does (typo, partition naming a missing node) and the dry runs that catch it first: a snapshot diff, sbatch --test-only and a canary partition.
- [Schedulers: The Traffic Controller Nobody Thanks Until It Breaks](/fields/schedulers/slurm-intro.md) — What a cluster scheduler does, how it differs from the OS scheduler, the scheduler landscape, the concepts they share, and the Slurm architecture at a glance.
- [Set Up QOS Preemption and Make Jobs Survive It](/fields/schedulers/slurm-preemption/quick-guide.md) — Steps to switch on QOS preemption, prove it with a drill, add a submit rule, and make a training job catch its warning and requeue.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- [The Cluster That Worked Perfectly and Remembered Nothing: a Two-Minute Slurm Smoke Test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md) — A six-check, two-minute Slurm smoke test (MUNGE, controller, nodes, srun, sbatch, sacct) as one script with three outcomes, tested against four injected failures and a busy cluster.
- and 3 more

</div>
