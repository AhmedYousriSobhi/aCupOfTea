---
id: job-counter-pyspark
title: "Counting Jobs, a Few Machines at a Time (PySpark)"
type: [problem, guide]
domains: [software-engineering]
sidebar_group: "Job Counter (PySpark)"
summary: "An interview PySpark problem: count how often each job appears in a CSV and return a sorted dictionary. Why one machine's five lines become Spark, and where the ties hide."
---
# Counting Jobs, a Few Machines at a Time (PySpark)

How many baristas are in this file?

```text
name,job
Candice Turner,Banker
Keith Flores,Designer
...
```

There are 299 people in it, so you could count them with a pencil. The interviewer doesn't want the number, though. They want to see whether you can count in a way that would still work if the file were too big for your laptop.

## The question

You're given the path to a CSV file, `jobs.csv`, with people's names and job titles: Dancer, Nurse, Pilot and so on. It has two columns, `name` and `job`, and both are strings. The task shows it like this:

| name | job |
|--|--|
| Tony Sullivan | Office Manager |
| Mary Henry | Film Editor |
| ... | ... |
| Tiffany Young | Dancer |

(Those three are only there to show the shape. None of them is in the file that sits next to this page.)

Implement a method `group_sort(input_path)`, using PySpark:

| Part | What the task asks |
|-|-|
| Argument | `input_path`, the path to the CSV file |
| Returns | A dictionary: the job is the key, the number of times it appears is the value |
| Order | By count, smallest first. Jobs with the same count go from A to Z |

Two verbs, then: group and sort. Let's do it without Spark first, so we know what the right answer looks like.

## On one machine it's five lines

```python
import csv
from collections import Counter

def group_sort(input_path):
    with open(input_path, newline="") as f:
        # DictReader reads the first line as column names
        counts = Counter(row["job"] for row in csv.DictReader(f))
    # sort by the count first, then by the job's name
    return dict(sorted(counts.items(), key=lambda kv: (kv[1], kv[0])))

# print one job per line
for job, count in group_sort("jobs.csv").items():
    print(count, job)
```

```text
15 Pilot
24 Teacher
28 Barista
29 Designer
31 Banker
31 Office manager
33 Software engineer
34 Dancer
34 Nurse
40 Film editor
```

Twenty-eight baristas. A city with good priorities.

Look at the two ties: 31 and 31, 34 and 34. That's what the second half of the order is for. The key `(kv[1], kv[0])` is a pair, and Python compares pairs from the left: the count decides, and the name is only asked when the counts are equal.

It works, and it reads the file from top to bottom, on one machine, in one go. What if the file doesn't fit there?

## Count in pieces, then add

Give the file to three friends. Each one takes a pile of pages and keeps a tally of their own. At the end you don't need the pages any more, only three short lists, and you add them up.

It's worth checking that this gives the same answer:

```python
import csv
from collections import Counter

with open("jobs.csv", newline="") as f:
    jobs = [row["job"] for row in csv.DictReader(f)]

# three friends: each takes every third line and counts alone
tallies = [Counter(jobs[i::3]) for i in range(3)]
for t in tallies:
    print(t["Barista"], "baristas, from", sum(t.values()), "people")

# add the three tallies and compare with counting in one go
total = tallies[0] + tallies[1] + tallies[2]
print(total["Barista"], total == Counter(jobs))
```

```text
7 baristas, from 100 people
10 baristas, from 100 people
11 baristas, from 99 people
28 True
```

Counting survives being cut into pieces, and that's why it's everybody's first exercise in this field. Spark is, at heart, a very organised way to have friends: it cuts the data into **partitions**, lets many workers count their own, and then brings the numbers for the same job together. Moving them between workers is called a **shuffle**.

You only say *what* you want. Dividing the work is Spark's problem.

## The same thing in PySpark

```python
from pyspark.sql import SparkSession

# connect to Spark, or start one on this machine
spark = SparkSession.builder.appName("JobCounter").getOrCreate()

def group_sort(input_path):
    # header=True: the first line holds the column names
    df = spark.read.csv(input_path, header=True)
    counts = (
        df.groupBy("job")            # all rows with the same job together
          .count()                   # one row per job, new column "count"
          .orderBy("count", "job")   # smallest count first, then A to Z
    )
    # collect() brings the few remaining rows back to our own program
    return {row["job"]: row["count"] for row in counts.collect()}

print(group_sort("jobs.csv"))
```

> [!NOTE]
> This block was **not run** for this page: the machine it was written on has no PySpark. It's written against the PySpark documentation. The two blocks before it were run, and the first one gives you the answer to compare with.

Line for line it's the same program as before: group, count, sort by count and then name, turn it into a dictionary. Three details are worth saying out loud in the interview.

| Line | Why it's like that |
|-|-|
| `orderBy(...)` | `groupBy` promises groups, not an order. If you want one, ask for it, and ask after the count |
| `row["count"]` | A row already has a method called `count`, so `row.count` gives you the method and not your number |
| `collect()` | It pulls everything into one program's memory. Fine for ten jobs, a very bad idea for the original file |

<details class="callout tip hint ari">
<summary>Ari's rule: collect the answer, never the data</summary>

Before `collect()`, ask how many rows are left. After a `groupBy` it's one per group, whatever the size of the file. Without one, it's the whole file, moving into the one place that was too small for it to begin with.

</details>

Now for the part where a correct-looking solution loses points.

## Three ways to be almost right

**You return a list.** `sorted()` gives a list of pairs, whatever you feed it. The [notebook next to this page](/problems/interview-assessment-problems/question-job-counter-using-pyspark/solution.ipynb) stops there: right pairs, right order, but the task said dictionary. Wrap it in `dict(...)`. Since Python 3.7 a dictionary keeps the order you put things in, so nothing is lost.

(The notebook's last cell also calls `group_sort()` without a path, so what it shows is an error, not a result.)

**Your test can't see the order.** Dictionaries compare by content only:

```python
wrong = {"Nurse": 34, "Pilot": 15}      # biggest first: not what was asked
right = {"Pilot": 15, "Nurse": 34}

print(wrong == right)                   # same content, so Python is happy
print(list(wrong) == list(right))       # a list of the keys does see order
```

```text
True
False
```

**A to Z has small print.** Python sorts text by character code, and every capital comes before every small letter:

```python
print(sorted(["dancer", "Nurse", "Pilot"]))
```

```text
['Nurse', 'Pilot', 'dancer']
```

In our file every job starts with a capital, so it doesn't show. In a file typed by humans, `Dancer`, `dancer` and `Dancer` with a space at the end are three different professions. Ask whether you may clean the names before counting.

## So when is Spark worth it?

Not for 299 lines. I would expect Spark to spend longer waking up than counting them, and that's a perfectly good thing to say in an interview: *"For this file I'd use plain Python. I'd reach for Spark when the data no longer fits on one machine."*

One more for the road. Counting splits into pieces and adds up again. Does the *average* salary per job? Give your three friends a pile each, let each one hand you an average, and see what goes wrong when the piles aren't the same size.

## References

- [CSV files](https://spark.apache.org/docs/latest/sql-data-sources-csv.html) in the Spark documentation: `header`, and `inferSchema`, which costs an extra pass over the data and isn't needed for two text columns
- [groupBy](https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.groupBy.html), [orderBy](https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.orderBy.html) and [collect](https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.collect.html) in the PySpark reference
- [Shuffle operations](https://spark.apache.org/docs/latest/rdd-programming-guide.html#shuffle-operations) in the Spark documentation
- The plain Python blocks were run on Python 3.14.
