
<div class="ctx-data" hidden data-section="fairshare-why-laila-got-02" data-text="Weights: fairshare 10000, QOS 5000, age 1000 · physics: laila, bob, admin · chem: carol · laila used ~1 min of CPU"></div>
<div class="ctx-data" hidden data-section="age-the-slow-climb" data-text="Weights: fairshare 10000, QOS 5000, age 1000 · physics: laila, bob, admin · chem: carol"></div>
<div class="ctx-data" hidden data-section="qos-the-express-lane" data-text="Weights: fairshare 10000, QOS 5000, age 1000 · physics: laila, bob, admin · chem: carol"></div>
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-pending-jobs/">Why Is My Job Still Pending?</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-pending-jobs/who-goes-first">📍 Find in the palace</a></nav>

# Who Goes First: Slurm's Priority Number, Taken Apart

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 10 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md)

</div>


> **Part 2 of [Why Is My Job Still Pending?](/fields/schedulers/slurm-pending-jobs/README.md)** [Part 1](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) showed that `Priority` means "not first in line". This page opens up the number that decides the line, so you can explain any order to a user and set the weights on purpose.

---

## "She submitted after me"

![Terminal panel. Submission order: laila at 09:00, bob at 09:01, carol at 09:05. Start order: carol first, then bob; laila is still pending at lunch.](images/pj2-order.svg ':class=story-sketch')

Laila submits a job at 09:00. Bob submits at 09:01, carol at 09:05. Carol's job starts first, then bob's. Laila's is still waiting at lunch. She sends the obvious email: "Slurm is supposed to be first come, first served. She submitted after me."

![Terminal panel. Laila mails: first come, first served, she submitted after me. Dana's comment: it is not FIFO, the numbers say why.](images/pj2-mail.svg ':class=story-sketch')

It isn't, and on a shared cluster you don't want it to be. Laila had been running jobs all week; carol hadn't run anything. A queue that ignored that would let whoever submits most often take the whole machine. Dana, the admin who gets the email, opens the numbers to see exactly how Slurm decided. This page follows her, with the numbers from our lab.

> [!NOTE]
> Lab: Slurm **23.11.4** with slurmdbd. Two accounts, `physics` (users laila, bob, admin) and `chem` (user carol). Laila had used about a minute of [CPU](/references/glossary?id=cpu "Central Processing Unit: The main processor of a computer: it runs the operating system and your programs, and hands heavy maths to a GPU.") time before the test; nobody else had used anything. Weights: <span class="echo" tabindex="0" data-echo="a score that favours users and accounts who used less of the cluster than their agreed share">fairshare</span> 10000, [QOS](/references/glossary?id=qos "Quality of Service: Slurm's spelling of QoS: a named set of limits and priorities attached to jobs.") 5000, age 1000. `PriorityCalcPeriod=1` (minutes) so priorities updated quickly; the default is 5.

<details class="callout note hint">
<summary>Quick hint: Fairshare and QOS</summary>

**Fairshare** is a score that favours users and accounts who have used less of the cluster than their agreed share. A **QOS** (quality of service) is a named bundle of limits and priority that a job can run under.

</details>

---

## The formula

![Terminal strip. Priority is the sum of weight times factor. Each factor runs from 0 to 1. In the lab the weights are fairshare 10000, QOS 5000 and age 1000, drawn as bars. The weights are the policy.](images/pj2-formula.svg)

With `PriorityType=priority/multifactor`, each pending job's priority is a weighted sum. From the docs:

```text
Job_priority = site_factor
             + PriorityWeightAge       * age_factor
             + PriorityWeightAssoc     * assoc_factor
             + PriorityWeightFairshare * fairshare_factor
             + PriorityWeightJobSize   * job_size_factor
             + PriorityWeightPartition * partition_factor
             + PriorityWeightQOS       * QOS_factor
             + SUM(TRES weights * TRES factors)
             - nice_factor
```

Every **factor** is a number between 0.0 and 1.0. Every **weight** is an integer you choose in `slurm.conf`. So the weights decide what matters, and how much:

| Factor | 1.0 means | Weight in our lab |
| --- | --- | --- |
| Age | The job has waited `PriorityMaxAge` or longer | 1000 |
| Fairshare | This user is the most under-served | 10000 |
| QOS | The job's QOS has the highest QOS priority | 5000 |
| Job size, partition, association, TRES | Various | 0 (off) |

Rule of thumb: **the weights are the policy.** A factor with weight 0 doesn't exist.

---

## The default that does nothing

![Terminal strip. With every PriorityWeight left at its default of 0, sprio shows priority 1 for jobs 39, 40, 42 and 43. All tied, so the queue is plain first come, first served.](images/pj2-zero.svg)

`priority/multifactor` is the default `PriorityType`. And every `PriorityWeight*` setting defaults to **0**. Put those together, and a cluster nobody tuned computes this for every job:

We set all weights to 0 on the lab and looked:

```text
 JOBID   USER  PRIORITY    AGE FAIRSHARE    QOS
    39  laila         1      0         0      0
    40  laila         1      0         0      0
    41  laila         1      0         0      0
    42  carol         1      0         0      0
    43  carol         1      0         0      0
```

Every job has priority 1. Ties go by submission order, so this is plain first come, first served: laila's job 39 was first in line (`Resources`). Carol's job 43 was submitted with an "urgent" <span class="echo" tabindex="0" data-echo="a named bundle of limits and priority that a job can run under">QOS</span> that should put it first; with a QOS weight of 0, it was last of the five.

So if your users say the queue is FIFO, check `scontrol show config | grep PriorityWeight` before anything else. <span class="echo" tabindex="0" data-echo="a score that favours users and accounts who used less of the cluster than their agreed share">Fairshare</span> limits you set in `sacctmgr` do nothing for the order unless `PriorityWeightFairshare` is above 0.

<details class="callout tip hint ari">
<summary>Ari's rule: read the weights before you explain any order</summary>

A factor with weight 0 does not exist, and every weight starts at 0. Run `scontrol show config | grep PriorityWeight` first; it settles half of the "why was she first" emails.

</details>

---

## Reading sprio

**`sprio`** shows each pending job's priority split into its factors, already multiplied by their weights. With the lab's weights:

```bash
# one row per pending job: ID, user, total priority, then the age,
# fairshare and QOS parts (each already multiplied by its weight)
sprio -o "%.6i %.6u %.9Y %.6A %.9F %.6Q"
```

```text
 JOBID   USER  PRIORITY    AGE FAIRSHARE    QOS
    41  laila      2000      0      2000      0
    42  carol     10000      0     10000      0
    43  carol     15000      0     10000   5000
```

Read across: carol's job 42 has <span class="echo" tabindex="0" data-echo="a score that favours users and accounts who used less of the cluster than their agreed share">fairshare</span> 1.0 × 10000. Job 43 has the same fairshare plus the <span class="echo" tabindex="0" data-echo="a named bundle of limits and priority that a job can run under">QOS</span> bonus. Laila's job gets 0.2 × 10000 = 2000. That's the whole answer to her email: carol's jobs outrank hers by 8000 and 13000 before anyone has waited a minute.

![Three horizontal bars of priority. Job 41 of laila is 2000, all fairshare. Job 42 of carol is 10000, all fairshare. Job 43 of carol is 10000 of fairshare plus 5000 from the urgent QOS, 15000 in total.](images/pj-sc-prio.svg ':class=scrolly')

1. Each pending job's priority is a sum, and `sprio` shows every part already multiplied by its weight.
2. <span class="echo" tabindex="0" data-echo="a score that favours users and accounts who used less of the cluster than their agreed share">Fairshare</span> has weight 10000. Carol's jobs have a factor of 1.0, so 10000. Laila's has 0.2, so 2000.
3. Job 43 was submitted under the `urgent` <span class="echo" tabindex="0" data-echo="a named bundle of limits and priority that a job can run under">QOS</span>, which adds 5000 on top of its fairshare.
4. The totals are 2000, 10000 and 15000. Carol outranks laila by 8000 and 13000 before anyone has waited a minute.

`sprio -j <id> -l` adds every column, including the ones at weight 0.

---

## Fairshare: why laila got 0.2

![Terminal strip. sshare output: carol in chem, who used nothing, has fairshare 1.0. Admin and bob in physics have 0.6. Laila, who used 59, has 0.2. Under Fair Tree each user gets their rank among five users, in fifths.](images/pj2-fair.svg)

Laila's fairshare is the biggest gap, so Dana starts there.

**Fairshare** compares how much each user and account has *used* with how much they're *entitled to* (their shares in `sacctmgr`), and favours the under-served. Since 19.05 Slurm uses the **Fair Tree** algorithm by default. It ranks every user, and gives each a fairshare factor of their rank divided by the number of user associations.

<details class="callout note hint">
<summary>Quick hint: What is Fair Tree?</summary>

Slurm's way of turning usage into a rank for every user: it compares accounts first, then the users inside each account.

</details>

`sshare` shows the inputs:

```bash
# every account and user, with their shares, usage and fairshare score
sshare -a -o account,user,rawshares,rawusage,effectvusage,fairshare
```

```text
Account                    User  RawShares    RawUsage  EffectvUsage  FairShare
-------------------- ---------- ---------- ----------- ------------- ----------
root                                                59      1.000000
 root                      root          1           0      0.000000   1.000000
 chem                                    1           0      0.000000
  chem                    carol          1           0      0.000000   1.000000
 physics                                 1          59      1.000000
  physics                 admin          1           0      0.000000   0.600000
  physics                 laila          1          59      1.000000   0.200000
  physics                   bob          1           0      0.000000   0.600000
```

There are five user associations, so ranks become fifths:

| Step | Result |
| --- | --- |
| `chem` and `physics` have equal shares. `chem` used nothing, `physics` used everything | `chem` ranks above `physics`. Carol gets the top rank: **1.0** |
| Inside `physics`, admin and bob used nothing; laila used all of it | admin and bob tie at rank 3 of 5: **0.6**. Laila is last: **0.2** |

Two things follow. Bob's fairshare is pulled down by his *account's* usage, not his own: he'd used nothing, yet ranks below carol, because his account-mates used the cluster. And to see why one user outranks another, the docs' advice is to find their first common ancestor account in `sshare`, and compare there.

<details class="callout note hint">
<summary>Quick hint: What is a half-life?</summary>

Every `PriorityDecayHalfLife` (7 days by default) old usage counts half as much as before. After two half-lives it counts a quarter.

</details>

Usage doesn't count forever. It decays with a half-life of `PriorityDecayHalfLife`, 7 days by default, so last week's heavy user is this week's normal one.

---

## Age: the slow climb

![Terminal strip. After five of ten minutes of PriorityMaxAge, sprio shows an age part of 485 for job 39 and 480 for job 42: about half of the age weight of 1000. A bar is half full.](images/pj2-age.svg)

Laila's next question is whether waiting longer would help her.

**Age** rises linearly from 0 to 1.0 over `PriorityMaxAge` (default 7 days), so a job that has waited long enough eventually beats newer work. We set `PriorityMaxAge` to 10 minutes to see it move, and waited five:

```text
 JOBID   USER  PRIORITY    AGE FAIRSHARE    QOS
    39  laila      2485    485      2000      0
    42  carol     10480    480     10000      0
    43  carol     15480    480     10000   5000
```

Half of 10 minutes, about half of the 1000 weight. With the defaults, a job gains its full age weight only after a week of waiting.

The trade-off is in the ratio. Here the age weight (1000) is a tenth of fairshare (10000): even a week-old job from a heavy user would never pass a fresh job from an idle one. That might be what you want. If not, raise the age weight until a long wait can win.

---

## QOS: the express lane

![Terminal strip. A QOS named urgent is created with priority 100 and carol submits with it. Her job gets fairshare 10000 plus 5000 from the QOS: 15000 in total. The QOS is the express lane.](images/pj2-qos.svg)

Then Laila asks how carol's job got an extra 5000.

The **<span class="echo" tabindex="0" data-echo="a named bundle of limits and priority that a job can run under">QOS</span> factor** is the job's QOS priority divided by the highest QOS priority on the cluster. We created one QOS with a priority:

```bash
# create a QOS called urgent with priority 100 (-i: no confirmation prompt)
sacctmgr -i add qos urgent Priority=100
# let carol use it
sacctmgr -i modify user carol set qos+=urgent
# a job asks for it with -q
sbatch -q urgent ...
```

`urgent` is the only QOS with a priority, so its factor is 1.0, and carol's job got the full 5000 on top (job 43 above). A QOS with `Priority=50` would get half.

This is the right tool for "deadline this week" requests: a QOS that only some users may use, often with a limit on how many jobs can use it at once ([part 3](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md)), instead of an admin raising one job's priority by hand.

---

## Choosing weights

![Terminal strip. scontrol show config piped to grep for PriorityWeight lists the weights: age 1000, fairshare 10000, QOS 5000, job size 0. A comment says to run this first when users say the queue is FIFO.](images/pj2-choose.svg)

Dana's last job is to turn this into a policy that does not need an email to explain. There's no correct set, but there is a sensible way to choose. The size of each weight is what matters relative to the others:

| If you want | Then |
| --- | --- |
| Fair use between groups to dominate | Fairshare weight largest, by a clear margin |
| No job to wait forever | Age weight big enough that a full `PriorityMaxAge` beats a fairshare gap |
| Urgent work to jump the line | QOS weight above any realistic fairshare difference, and the QOS restricted |
| Big jobs not to starve behind small ones | Some job size weight, or a reservation |

Weights are integers, so use large ones (like 10000) to leave room for fine distinctions. After any change, run `sprio -l` on a busy queue and check the order looks like your policy. Then tell your users what the policy is. "Fairshare first, then age" in the user guide prevents half of the emails like laila's.

---

## Version notes

The priority drills were run again on Slurm 26.05.5, on a throwaway cluster with weights of fairshare 10000, QOS 1000 and age 100 (not the lab weights above), two users and three accounts (`physics` with earlier usage, `chem` with none, and a default one). The shape holds: `sprio` showed laila's job at 5000 (fairshare 0.5 of 10000), bob's job in the idle `chem` account at 10000, and bob's job under an `urgent` QOS of priority 100 at 10000 plus 1000, the full QOS weight. The top job got `Resources` and the other two `Priority`. `sshare` showed one more thing the page does not say: **fairshare belongs to the association, not to the person**. The same user had 0.5 in one account and 0.167 in another, and bob had 1.0 in `chem`, 0.667 in `physics` and 0.333 in `sim`, so the account a job is charged to (`-A`) changes its priority.

Just after the cluster started, every job showed priority 1 until the first priority calculation had run (the period is `PriorityCalcPeriod`, 5 minutes by default), so read `sprio` on a cluster that has been up a few minutes. Not run: the age part (`PriorityMaxAge` is 7 days, so age stays 0 for minutes of waiting), all weights at 0, and a five-user fair tree.

---

## Back to the complaint

![Terminal strip. Dana's reply to Laila with numbers: her priority is 2000 and carol's 10000, physics used the share and chem did not, and her usage halves every 7 days. Laila can check it herself with sprio and sshare.](images/pj2-reply.svg)

Dana's reply to Laila's email is two lines with numbers in it: "Your job's priority is 2000 and carol's is 10000. This week you've used most of physics' share and chem hasn't used any, so the scheduler is putting chem first. Your usage halves every 7 days."

That's the queue working as designed, explained in a way she can check herself with `sprio` and `sshare`. If the design itself is wrong (say, laila has a deadline), that's a policy decision, made with a QOS, not by a quiet `scontrol update` on one job.

And if a cluster's users are right that it's FIFO, the fix is a few lines in `slurm.conf`, because every weight started at zero.

**Takeaway:** priority is a weighted sum of factors, every weight defaults to 0, and `sprio` plus `sshare` explain any order; under Fair Tree, a user's fairshare is their rank among all users.

**Next:** [Part 3, Limits That Wait Forever](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md), covers the jobs that wait no matter what their priority is.

---

## References

- [Multifactor Priority Plugin](https://slurm.schedmd.com/priority_multifactor.html): the formula, each factor, `sprio`.
- [Fair Tree Fairshare Algorithm](https://slurm.schedmd.com/fair_tree.html): ranking, the `rank / user_assoc_count` factor, ties, and the common-ancestor rule.
- [slurm.conf(5)](https://slurm.schedmd.com/slurm.conf.html#OPT_PriorityType): `PriorityType` (default multifactor), `PriorityWeight*` (default 0), `PriorityMaxAge` and `PriorityDecayHalfLife` (default 7 days), `PriorityCalcPeriod` (default 5 minutes).
- [sprio(1)](https://slurm.schedmd.com/sprio.html) and [sshare(1)](https://slurm.schedmd.com/sshare.html): reading priorities and fairshare.
- [Slurm QOS](https://slurm.schedmd.com/qos.html): QOS priority and the QOS factor.

<!-- related-block -->
<div class="see-also">

**See also**

- [Find Out Why a Slurm Job Is Pending](/fields/schedulers/slurm-pending-jobs/quick-guide.md) — Read the reason column, tell waiting from never-starting, see the priority breakdown and roll out a QOS limit safely.
- [Limits That Wait Forever: QOS and Account Limits in Practice](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md) — How Slurm QOS and account GPU limits behave on a real queue - the job that never runs, the second QOS that slips past a cap, partition QOS, DenyOnLimit, and live usage via assoc_mgr.
- [Slurm Multi-Tenancy: Who Stores the Rules, Who Enforces Them](/fields/schedulers/slurm-accounting-multi-tenancy.md) — How slurmctld, slurmd, slurmdbd and sacctmgr split the work of multi-tenant accounting, why limits you set can silently do nothing, and how associations, TRES limits, QOS and fairshare fit together.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Before the Tea Goes Cold: One Ticket, Seven Causes](/fields/schedulers/before-the-tea-goes-cold.md) — A small Slurm cluster in your browser. The same ticket hides seven different causes, every command cools your tea, and the debrief shows what you knew before you touched anything.
- [Find Out Why a Slurm Job Is Pending](/fields/schedulers/slurm-pending-jobs/quick-guide.md) — Read the reason column, tell waiting from never-starting, see the priority breakdown and roll out a QOS limit safely.
- [Limits That Wait Forever: QOS and Account Limits in Practice](/fields/schedulers/slurm-pending-jobs/limits-that-wait-forever.md) — How Slurm QOS and account GPU limits behave on a real queue - the job that never runs, the second QOS that slips past a cap, partition QOS, DenyOnLimit, and live usage via assoc_mgr.
- [Reading the Reason Column: Why Is My Slurm Job Pending?](/fields/schedulers/slurm-pending-jobs/why-is-my-job-pending.md) — What Slurm's common pending reasons mean, which ones fix themselves and which never will, what users can fix without an admin, and a small triage script tested against each reason.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.

</div>
