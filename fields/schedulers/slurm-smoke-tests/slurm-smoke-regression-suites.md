
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/schedulers/">Schedulers</a> / <a href="#/fields/schedulers/slurm-smoke-tests/">Slurm Smoke Tests: Does It Still Work?</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/schedulers/slurm-smoke-tests/slurm-smoke-regression-suites">📍 Find in the palace</a></nav>

# When Smoke Becomes a Fire Drill: SchedMD's Test Suite, ReFrame and the Baseline Rule

<!-- related-block -->
<div class="reading-time">Advanced · Guide · 9 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/slurm">slurm</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [The Cluster That Worked Perfectly and Remembered Nothing: a Two-Minute Slurm Smoke Test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md)

</div>


> **Part 6 of [Slurm Smoke Tests](/fields/schedulers/slurm-smoke-tests/README.md).** The runs below were done on a two-node test cluster (Slurm 23.11.4 from the Ubuntu package, accounting on, a Lua submit script that requires `--time`, both `slurmd` daemons on one Ubuntu 24.04 machine with 2 CPUs). Both tools were run as an ordinary user. Each run is one run, on a deliberately small and unusual machine, so the pass and fail counts describe *this* cluster, not Slurm. The names and the story are invented. **Do not run either suite against a production cluster without reading its documentation first.** SchedMD's own README says its automatic-configuration mode "is not supported for use with local installations".

---

## The night before

![Terminal panel. Priya runs SchedMD test suite and goes to dinner. The summary says 32 failures and 7 errors. She drafts a message to postpone the upgrade, then reads the first failure.](images/sm6-friday.svg ':class=story-sketch')

Priya has an upgrade on Saturday. On Friday evening she remembers that SchedMD ships a test suite, runs it against the cluster, and goes to get dinner. When she comes back the summary says 32 failures and 7 errors.

![Terminal panel. The first failure says Please set time, jobs without one are not accepted. It is her own submit rule from two months ago. A very loud instrument.](images/sm6-rule.svg ':class=story-sketch')

She does what anyone would do. She opens a ticket with her manager, drafts a message asking to postpone the upgrade, and starts reading the first failure. It says `Please set --time, jobs without one are not accepted`. That is not a Slurm problem. That is her own submit rule, from a Wednesday two months ago, refusing a test that did not know it existed.

A test suite is a very loud instrument. It only helps if you know what it sounded like before you changed anything.

<details class="callout note hint">
<summary>Quick hint: What is a regression suite?</summary>

A large set of tests that checks nothing which used to work has stopped working. It answers a different question from a smoke test, and it is run less often.

</details>

Is that a smoke test or a regression suite?

---

## Smoke test or regression suite

| | Smoke test | Regression suite |
|---|---|---|
| **Question** | Is it basically working? | Did anything that used to work stop working? |
| **Size** | 6 to 10 checks | hundreds of tests |
| **Time** | seconds to minutes | minutes to hours |
| **Runs** | after every change | before and after the big ones: an upgrade, a new plugin |
| **Where** | production, as a user | a test cluster, or production only with a lot of care |
| **Failures mean** | something important is down | something *differs*. Often your own policy |
| **Examples** | The [control-plane script](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md) | SchedMD's suite, ReFrame |

---

## SchedMD's own suite

![Terminal strip. The whole Python suite ran twice. With the Lua submit rule off, 54 passed, 9 failed and 5 errored. With it on, 37 passed, 25 failed and 7 errored. The difference is her own rule.](images/sm-suite.svg)

The Slurm source tree has a `testsuite` directory. Its README describes three suites run through one command, `run-tests`: a **unit** suite, an **expect** suite of shell-style tests grouped by area, and a **python** suite run under pytest. The python suite has two modes:

**Local-config mode** is for an existing installation. It aims to avoid changing "your Slurm configuration, accounting database configuration and system environment", and tests that need a different configuration are skipped.

**Auto-config mode** reconfigures Slurm for each test, and is "intended to be used primarily within automated systems" such as containers.

Local-config is the only sensible mode for a real cluster, and the testsuite README notes that several tests say to use a throwaway database. Only the python suite was run here.

### How it was run

The source of the version in use was cloned (the tag for 23.11.4, so the tests match the daemons), given a four-line config, and run as an ordinary user:

```bash
# fetch the Slurm source at the release you run (--depth 1: latest snapshot only)
git clone --depth 1 --branch slurm-23-11-4-1 https://github.com/SchedMD/slurm.git
cd slurm/testsuite
# tell the test suite where Slurm's source, build, install and config live
cat > testsuite.conf <<'EOF'
SlurmSourceDir=/path/to/slurm
SlurmBuildDir=/path/to/slurm
SlurmInstallDir=/usr
SlurmConfigDir=/etc/slurm
EOF
cd python
# run the suite; -q = quiet, one dot per test and a summary at the end
./run-tests-python -q
```

Two things were not in the README's steps. The wrapper starts `pytest-3`, which this machine did not have, so a symlink named `pytest-3` pointing at `pytest` had to be put on the `PATH`. And the tests need the `pexpect` Python package.

The README has you copy `testsuite.conf.sample`, which the build generates. The source was not built here, so the four keys were written by hand. The README also says that if the test user is the `SlurmUser`, you should name an unprivileged user in `SlurmTestUser`. Running as a normal user avoided that.

### A first try

Three tests, chosen at random, ran in 0.11 seconds:

```text
tests/test_101_1.py::test_help SKIPPED (This test requires the test ...)
tests/test_102_2.py::test_usage PASSED
tests/test_103_1.py::test_usage PASSED
======================== 2 passed, 1 skipped in 0.11s =========================
```

### The whole python suite, twice

The python suite has 127 test files. The full run, as an ordinary user, with the site's Lua rule switched off and then on:

| Run | Passed | Failed | Errors | Skipped | Time |
|---|---|---|---|---|---|
| Lua submit script **off** | 54 | 9 | 5 | 361 | 2 min 42 s |
| Lua submit script **on** (requires `--time`) | 37 | 25 | 7 | 360 | 1 min 6 s |

The huge skip count is the local-config mode doing what the README says: most tests need a configuration this cluster does not have, so they are skipped, not failed. The second run's log has 46 lines containing `Please set --time`. The first has none.

The failing tests were saved to a file for each run, sorted, and compared:

```bash
# failed test names from the log, the message after ' - ' cut off, sorted
grep -E '^(FAILED|ERROR) tests/' run.log | sed -E 's/ - .*//' | sort > run.fails
# comm compares two sorted files; -13 leaves the lines only the second has
comm -13 baseline.fails after.fails      # the failures that are new
```

The result: 14 failures in the baseline, 32 with the policy on, **18 present only with the policy on, and none present only in the baseline**. Those 18 included `test_116_22.py::test_chdir`, `test_116_41.py::test_job_name` and `test_122_1.py::test_submit_and_cancel`. Only some of the messages were read, and the one for `test_122_1` quoted `sbatch --wrap "sleep 60"` being refused for lacking a time limit.

The 46 mentions of the rule in the log make it the likely cause of the rest, but each was not checked. The suite did not find 18 broken things. It most probably found one rule, many times.

The 14 that remained with the policy off were not investigated. Their names suggest causes specific to this setup: four `test_version` tests, a failing `sgather --usage`, and tests that need more CPUs than a 2-CPU machine has. That is a guess from the test names, not a finding. It is the point of a baseline: those 14 are noise on this cluster, and they stay noise until something changes.

Another tool, built for your site: ReFrame.

---

## ReFrame

[ReFrame](https://reframe-hpc.readthedocs.io/) is a framework for writing regression tests for [HPC](/references/glossary?id=hpc "High-Performance Computing: Using many machines together, usually through a scheduler such as Slurm, to solve problems one computer cannot.") systems. A test is a Python class that says what to run and what a correct answer looks like; ReFrame generates the job script, submits it to the scheduler, waits, and checks the output. Its documentation says it does not assume a run succeeded: the test carries its own validation.

Installed into a virtualenv with `pip install reframe-hpc` (version 4.11.0 here), it needs two files. A settings file tells it how to reach Slurm:

```python
# ReFrame reads this dictionary to learn about your cluster
site_configuration = {
    'systems': [{
        # a system called 'smoke'; the hostname pattern '.*' matches any host
        'name': 'smoke', 'descr': 'two-node test cluster', 'hostnames': ['.*'],
        'partitions': [{
            # tests run through Slurm: jobs are submitted with sbatch, launched with srun
            'name': 'gpu', 'scheduler': 'slurm', 'launcher': 'srun',
            # 'access' adds -p gpu to every job; at most 4 jobs at once
            'access': ['-p gpu'], 'environs': ['builtin'], 'max_jobs': 4,
        }],
    }],
    # a do-nothing environment: these tests compile no code
    'environments': [{'name': 'builtin', 'cc': 'cc', 'cxx': '', 'ftn': ''}],
    # print messages to the screen
    'logging': [{'handlers': [{'type': 'stream', 'name': 'stdout', 'level': 'info', 'format': '%(message)s'}]}],
}
```

And a test file holds the checks. One passes on purpose and one fails on purpose:

```python
import reframe as rfm
import reframe.utility.sanity as sn
from reframe.core.builtins import sanity_function


# @simple_test registers the class as a test; RunOnly = no compile step, just run
@rfm.simple_test
class OneTaskPerNode(rfm.RunOnlyRegressionTest):
    """A task starts on both nodes and reports its Slurm node name."""
    valid_systems = ['*']          # any system
    valid_prog_environs = ['*']    # any environment
    num_tasks = 2                  # two tasks in total...
    num_tasks_per_node = 1         # ...one per node, so two nodes
    time_limit = '2m'              # the job's wall-clock limit
    executable = 'bash'            # the program the job runs
    executable_opts = ['-c', "'echo node=$SLURMD_NODENAME'"]   # each task prints its node name

    # the sanity function decides pass or fail from the job's output
    @sanity_function
    def two_nodes_answered(self):
        # one task per node, two tasks: two matching lines mean two nodes answered
        return sn.assert_eq(sn.count(sn.extractall(r'node=(\S+)', self.stdout, 1)), 2)


@rfm.simple_test
class ThisOneShouldFail(rfm.RunOnlyRegressionTest):
    """Deliberately wrong expectation, to see what a failure looks like."""
    valid_systems = ['*']
    valid_prog_environs = ['*']
    time_limit = '1m'
    executable = 'echo'
    executable_opts = ['hello']      # the job prints "hello"...

    @sanity_function
    def never(self):
        # ...but we demand "goodbye" in the output, so this must fail
        return sn.assert_found(r'goodbye', self.stdout)
```

```bash
# -C the site configuration, -c the test file, -r run it,
# --prefix where ReFrame keeps its stage and output folders
reframe -C settings.py -c smoke_checks.py -r --prefix /shared/path/rf
```

```text
[ RUN     ] OneTaskPerNode /b83630ca @smoke:gpu+builtin
[ RUN     ] ThisOneShouldFail /5558de74 @smoke:gpu+builtin
[       OK ] (1/2) OneTaskPerNode /b83630ca @smoke:gpu+builtin
[     FAIL ] (2/2) ThisOneShouldFail /5558de74 @smoke:gpu+builtin
...
  * Failing phase: sanity
  * Reason: sanity error: pattern 'goodbye' not found in 'rfm_job.out'
```

Behind the scenes it wrote this job script and submitted it with `sbatch`:

```bash
#!/bin/bash
#SBATCH --job-name="rfm_OneTaskPerNode"
#SBATCH --ntasks=2
#SBATCH --ntasks-per-node=1
#SBATCH --output=rfm_job.out
#SBATCH --error=rfm_job.err
#SBATCH --time=0:2:0
#SBATCH -p gpu
srun bash -c 'echo node=$SLURMD_NODENAME'
```

Note the `--time` line: ReFrame set it from `time_limit`, which is why it worked on a cluster that refuses jobs without one. Note also what `sacct` said about the failing test's job: `COMPLETED`. The job ran perfectly. The *answer* was wrong, and only the framework that knew what the right answer was could tell. A smoke test that only looks at job states would have passed it.

Two practical points come from the ReFrame documentation and were not tested on a second setup. Its stage and output directories must live on storage shared with the compute nodes, so pass `--prefix` pointing there. And its Slurm backend gets job state from `sacct`, so it needs accounting enabled; with accounting off, its `squeue`-based backend is the alternative.

So which tool answers which question?

---

## Which tool for which question

![Terminal strip. Did my change break the basics: the control-plane smoke test. Did something that worked stop: a regression suite, against a baseline. Run it before you change anything.](images/sm-tool.svg)

| Question | Tool |
|---|---|
| "Did my change break the basics?" | The [control-plane smoke test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md), every time |
| "Do my rules still do what I mean?" | The [policy smoke test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-policy.md) |
| "Did the upgrade change behaviour I did not know I relied on?" | SchedMD's suite, on a test cluster, before and after, with a baseline |
| "Does *my site's* software, filesystem and network still work for *my* users?" | ReFrame (or similar) tests written for your own workloads, so they can also check performance |

SchedMD's suite tests Slurm. It knows nothing about your filesystem, your container runtime or your [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") drivers. ReFrame tests what you teach it. Neither replaces the smoke test, and the smoke test replaces neither.

---

## Version notes

The suite was run on 23.11.4 only, with that version's tests. Newer source trees have more tests, and the layout of `testsuite` may change, so read the README of the version you run. The unit and expect suites were not run at all.

One thing worth knowing: the suite found the Lua policy in one run, and the [changelog](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) lists 26.05 as logging a stack trace for runtime errors in a submit script, which makes a policy failure inside a test easier to read.

---

## Back to the night before

Replay Friday with the baseline rule. Last month, on a quiet evening, Priya ran the suite once and saved the list of failures: 14 of them, all things she could explain or at least recognise. She wrote the file into the cluster's runbook with the date and the Slurm version.

On Friday she runs it again, as the first step of the upgrade rehearsal on the test cluster, and compares. `comm -13` prints 18 names, and she reads the first one: `Please set --time`. She switches the time-limit rule off on the test cluster for the run, reruns, and the 18 disappear. The Saturday upgrade goes ahead. After it, she runs the suite one more time and compares with the same file. Nothing is new.

**Takeaway:** a regression suite finds *differences*, not faults, so run it on a test cluster, save the list of failures as a baseline before the change, and compare after (new failures are your findings, old ones are noise), and use ReFrame when the question is whether your own site's workloads still work, because it can check the answer and not only the job state.

**Next:** back to the [series overview](/fields/schedulers/slurm-smoke-tests/README.md), which has a one-page checklist that ties the six together.

<details class="callout tip hint ari">
<summary>Ari's rule: take the baseline first</summary>

Run the suite before you change anything, then again after. The difference between the two runs is the news.

</details>

---

## References

- [SchedMD Slurm testsuite README](https://third-party-mirror.googlesource.com/SchedMD/slurm/+/refs/heads/master/testsuite/README) (`run-tests`, the unit, expect and python suites, `testsuite.conf`)
- [SchedMD Slurm python testsuite README](https://third-party-mirror.googlesource.com/SchedMD/slurm/+/refs/heads/master/testsuite/python/README) (local-config and auto-config modes)
- [ReFrame tutorial](https://reframe-hpc.readthedocs.io/en/stable/tutorial.html) (tests as Python classes, the `slurm` scheduler backend)
- [Slurm: Upgrade Guide](https://slurm.schedmd.com/upgrades.html) ("Test key functionality")

<!-- related-block -->
<div class="see-also">

**See also**

- [Check That Slurm Still Works After a Change](/fields/schedulers/slurm-smoke-tests/quick-guide.md) — Which check to run after a change, an upgrade, a policy edit or a repair, with the command and the output that means pass.
- [Does the Rulebook Still Work? Smoke-Testing QOS, Submit Rules and Preemption](/fields/schedulers/slurm-smoke-tests/slurm-smoke-policy.md) — A two-stage smoke test for QOS, submit rules and preemption: routing and refusals with no resources, then a real eviction and requeue, with a full script and its output.
- [The Changelog Nobody Reads: What Moved Between Slurm 23.11 and 26.05](/fields/schedulers/slurm-cluster-operations/slurm-version-changes.md) — A per-topic tour of what changed in Slurm between 23.11 and 26.05 for preemption, job_submit/lua, reservations, signals, accounting and cgroups, with the security-fix timeline and upgrade paths.
- [The Morning After the Upgrade: Smoke Tests for the Change You Cannot Undo](/fields/schedulers/slurm-smoke-tests/slurm-smoke-after-upgrade.md) — What to check around a Slurm upgrade: a backup proven by restoring it, versions on every node, a before/after snapshot, the control-plane smoke test, and why downgrading is not supported.
- [Upgrading Slurm: The Order, the Window, and the Parts That Bite](/fields/schedulers/slurm-cluster-operations/slurm-upgrade-order.md) — Order Slurm daemons must be upgraded in, how far apart two versions can be, what to back up, why slurmdbd needs a hand-started first run, and why a cluster is not upgraded until last old job finishes.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Back From the Repair Shop: Is This Node Fit to Return to Service?](/fields/schedulers/slurm-smoke-tests/slurm-smoke-node-readiness.md) — Why idle does not mean a node is healthy, what Slurm does when hardware and slurm.conf disagree (and how config_overrides hides it), and a reservation fence for a probe job.
- [Check That Slurm Still Works After a Change](/fields/schedulers/slurm-smoke-tests/quick-guide.md) — Which check to run after a change, an upgrade, a policy edit or a repair, with the command and the output that means pass.
- [The Cluster That Worked Perfectly and Remembered Nothing: a Two-Minute Slurm Smoke Test](/fields/schedulers/slurm-smoke-tests/slurm-smoke-control-plane.md) — A six-check, two-minute Slurm smoke test (MUNGE, controller, nodes, srun, sbatch, sacct) as one script with three outcomes, tested against four injected failures and a busy cluster.
- [The Slurm Admin's Journey: From Why Is My Job Pending to Changing a Live Cluster](/fields/schedulers/slurm-admin-journey.md) — A field told as a role, why a scheduler needs a human, the stages from the queue and its rules through jobs that must die politely to changing a live cluster, and where the work branches.

</div>
