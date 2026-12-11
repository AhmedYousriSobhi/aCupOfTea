---
id: data-scientist-journey
title: "The Data Scientist's Journey: Could Plain Luck Have Done This?"
sidebar_label: "The data science journey"
order: 1
summary: A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
level: beginner
type: journey
status: stable
domains: [statistics, machine-learning]
relations:
  related: [the-courtroom-for-numbers, two-things-moving-together, accuracy-paradox, bias-variance-trade-off, deep-learning-basics, sequence-models, sysadmin-journey, performance-engineering-journey]
---
# The Data Scientist's Journey: Could Plain Luck Have Done This?

> One field, told from the inside. Ari is a composite, not a real person, and this is a very different seat from [the sysadmin's](/fields/system-administration/sysadmin-journey.md): here the machine is only the place the questions run. The order of the stages is the usual one, and every page this points to is real. Read it once from above, then follow whichever door pulls at you.

---

## A very good score

Ari's first model scored 99% accuracy. It was proud for about an hour, until someone asked how many of the rare cases it had found. It had found none: when almost every answer is "no", a model that always says "no" scores very well.

That is the field in one scene. A number is not an answer; it is a claim that has to survive a doubting question. Data science is the habit of asking the doubting question, and learning enough statistics to ask the right one.

---

## Stage 1: what did you actually collect?

*Who did I ask, and what kind of thing did I record?* Before any model, a sample speaks for a crowd only if it was chosen fairly, and the kind of column decides which arithmetic is allowed. [Samples, Data Types and Tables](/fields/data-science/probability-statistics/describing-data/samples-data-types-and-tables.md) is the first page of the series for a reason.

## Stage 2: what does it look like?

*Where is the middle, and how spread out is it?* Describe the data in numbers and pictures before you trust anything built on it: [Pictures and the Middle](/fields/data-science/probability-statistics/describing-data/pictures-and-the-middle.md) and [Spread and Position](/fields/data-science/probability-statistics/describing-data/spread-and-position.md).

## Stage 3: could luck do this?

*Is that difference real?* This is the stage that makes the field a science. Probability is counting, conditioning shrinks the crowd, and a hypothesis test asks one question: could plain luck produce a difference this big?

- Counting: [Counting and Conditioning](/fields/data-science/probability-statistics/probability/counting-and-conditioning.md).
- Testing: [The Courtroom for Numbers](/fields/data-science/probability-statistics/inference/the-courtroom-for-numbers.md), including how testing twenty things fools you.
- Two things moving together: [Two Things Moving Together](/fields/data-science/probability-statistics/inference/two-things-moving-together.md). Its rule is Ari's habit for the whole field: **graph first, always.**

## Stage 4: the table is never clean

*What do I do with the holes, and with a hundred columns?* Real tables have missing values and too many features. [Regression Imputing](/fields/tabular-data/data-processing/handling-missing-data/regression-imputing.md) fills holes by predicting them, and [Principal Component Analysis](/fields/tabular-data/data-feature-engineering/pca.md) squeezes many columns into a few.

## Stage 5: score it honestly

*Is the model good, or does it only look good?* That brings Ari back to the first scene: [Accuracy Paradox](/fields/tabular-data/data-evaluation/classification/accuracy-paradox.md) explains why high accuracy can mislead, and [Bias and Variance Trade-Off](/fields/tabular-data/data-evaluation/model-behavior/bias-variance-trade-off.md) explains the two ways a model can be wrong. When there are no labels at all, [Unsupervised Learning](/fields/tabular-data/concept-in-machine-learning/ml-unsupervised.md) is the next room, and [Time Series Analysis](/fields/tabular-data/concept-in-time-series/timeseriesfield.md) is the one for data that arrives in order.

---

## What the job quietly teaches you

| You get fluent in | Because |
|---|---|
| Doubting a number before using it | a score alone cannot tell a good model from a lazy one |
| Looking before computing | the same summary can hide very different data |
| Asking what luck could do | most patterns in small samples are not patterns |
| Saying how sure you are | an answer without its uncertainty is half an answer |

## From above: where this field branches

| If you are pulled toward | What pulls you | Start with |
|---|---|---|
| Deep learning | tables are not the only kind of data | [Deep Learning Basics](/fields/deep-learning/concepts/basics.md), [Sequence Models](/fields/deep-learning/concepts/sequence-models.md) |
| The machines your models run on | training is a job on a cluster | [The Sysadmin Journey](/fields/system-administration/sysadmin-journey.md) |
| Performance | why a bigger GPU did not make it faster | [The Performance Engineer's Journey](/fields/benchmarks/performance-engineering-journey.md) |
| Running models in practice | getting a distributed job to start | [Launching Distributed Training on Slurm](/fields/schedulers/slurm-ai-clusters/launching-distributed-training.md) |
| The whole series in one picture | seeing every idea at once | [The Map of Leaf & Kettle](/fields/data-science/probability-statistics/the-map-of-leaf-and-kettle.md) |

## How to use this page

Read it top to bottom once, like a tour. After that it is a map: the **Realm around this page** panel under it shows which pages connect to this one and which other worlds they reach, and lets you look at a neighbour without leaving.
