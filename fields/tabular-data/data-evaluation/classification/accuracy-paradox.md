
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-evaluation/">Data Evaluation</a> / <a href="#/fields/tabular-data/data-evaluation/classification/">Classification</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/data-evaluation/classification/accuracy-paradox">📍 Find in the palace</a></nav>

# The Fraud Model With the Best Score Was the One That Did Nothing

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 6 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/model-evaluation">model-evaluation</a></div>


> **Part of [classification evaluation](/fields/tabular-data/data-evaluation/classification/README.md).** Accuracy can reward a model for doing nothing. By the end you will know what the accuracy paradox is, how to recognise it from the class balance alone, and what to read instead. Ines and her fraud team are invented. The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Ines ranks three fraud models

Ines has 10000 test transactions and `100` of them are fraud, the 1:100 imbalance of the text below. She ranks three models by accuracy and picks the winner. The winner never flags a single fraud.

<details class="callout note hint">
<summary>Quick hint: What are TP and FP?</summary>

True positives: frauds the model flagged. False positives: normal transactions it flagged by mistake. Recall is TP divided by all the frauds (100 here).

</details>

```python
import numpy as np                              # arrays

n, minority = 10000, 100                        # 1:100 imbalance
labels = np.zeros(n, int)                       # 9900 normal examples (class 0)
labels[:minority] = 1                           # 100 abnormal ones (class 1)


def score(name, tp, fp):                        # print one model's numbers
    fn, tn = minority - tp, (n - minority) - fp  # the other two cells
    acc = (tp + tn) / n                         # share of correct answers
    rec = tp / minority                         # share of abnormal found
    print(f"{name:<24} {acc:8.3f} {rec:7.2f} {tp:4d} {fp:5d}")  # one row


print(f"{'model':<24} {'accuracy':>8} {'recall':>7} {'TP':>4} {'FP':>5}")
score("always class 0", 0, 0)                   # the lazy model
score("careful detector", 80, 495)  # finds 80 of 100, 5% false alarms
score("loose detector", 95, 1980)  # finds 95 of 100, 20% false alarms
```

```text
model                    accuracy  recall   TP    FP
always class 0              0.990    0.00    0     0
careful detector            0.949    0.80   80   495
loose detector              0.801    0.95   95  1980
```

By accuracy: `always class 0` (`0.990`), then `careful detector` (`0.949`), then `loose detector` (`0.801`). By recall, the order is reversed: `0.00`, `0.80`, `0.95`. The best model by accuracy catches no fraud at all; the best detector pays for its recall with false alarms, and the false alarms are what pull accuracy down, because they are counted among `9900` normal transactions.

> **Takeaway:** the accuracy paradox is not a bug in the number. Accuracy counts the many normal cases, and a model that ignores the rare case wins on them. Ask for recall and precision on the rare class.

<details class="callout tip hint ari">
<summary>Ari's rule: compare with the do-nothing model first</summary>

Before reading any accuracy, compute the accuracy of always predicting the majority class. If your model does not beat it clearly, the score tells you nothing.

</details>

## Accuracy, the metric everybody starts with
In a Classification machine learning problem, one of the common most-used evaluation metric is __Accuracy__.

```
Accuracy = Number of correct predictions / Total number of predictions
```

The reason for its wide use is because it is easy to calculate, easy to interpret, and is a single number to summarize the model’s capability.

## Accuracy Fails for Imbalanced Classification

As such, it is natural to use it on imbalanced classification problems, where the distribution of examples in the training dataset across the classes is not equal.

This is the most common mistake made by beginners to imbalanced classification.

When the class distribution is slightly skewed, accuracy can still be a useful metric. When the skew in the class distributions are severe, accuracy can become an unreliable measure of model performance.

The reason for this unreliability is centered around the average machine learning practitioner and the intuitions for classification accuracy.

Typically, classification predictive modeling is practiced with small datasets where the class distribution is equal or very close to equal. Therefore, most practitioners develop an intuition that large accuracy score (or conversely small error rate scores) are good, and values above 90 percent are great.

Achieving 90 percent classification accuracy, or even 99 percent classification accuracy, may be trivial on an imbalanced classification problem.

This means that intuitions for classification accuracy developed on balanced class distributions will be applied and will be wrong, misleading the practitioner into thinking that a model has good or even excellent performance when it, in fact, does not.

## Accuracy Paradox
Consider the case of an imbalanced dataset with a 1:100 class imbalance.

In this problem, each example of the minority class (class 1) will have a corresponding 100 examples for the majority class (class 0).

In problems of this type, the majority class represents “normal” and the minority class represents “abnormal,” such as a fault, a diagnosis, or a fraud. Good performance on the minority class will be preferred over good performance on both classes.

"""
Considering a user preference bias towards the minority (positive) class examples, accuracy is not suitable because the impact of the least represented, but more important examples, is reduced when compared to that of the majority class."""
- A Survey of Predictive Modelling under Imbalanced Distributions, 2015.

On this problem, a model that predicts the majority class (class 0) for all examples in the test set will have a classification accuracy of 99 percent, mirroring the distribution of major and minor examples expected in the test set on average.

In Ines's table (the script at the top): the model that says "normal" every time has accuracy `0.990` and recall `0.00`, and it is the best by accuracy.

Many machine learning models are designed around the assumption of balanced class distribution, and often learn simple rules (explicit or otherwise) like always predict the majority class, causing them to achieve an accuracy of 99 percent, although in practice performing no better than an unskilled majority class classifier.

A beginner will see the performance of a sophisticated model achieving 99 percent on an imbalanced dataset of this type and believe their work is done, when in fact, they have been misled.

This situation is so common that it has a name, referred to as the “__accuracy paradox__”.

"""in the framework of imbalanced data-sets, accuracy is no longer a proper measure, since it does not distinguish between the numbers of correctly classified examples of different classes. Hence, it may lead to erroneous conclusions """
- A Review on Ensembles for the Class Imbalance Problem: Bagging-, Boosting-, and Hybrid-Based Approaches, 2011.

Strictly speaking, accuracy does report a correct result; it is only the practitioner’s intuition of high accuracy scores that is the point of failure. Instead of correcting faulty intuitions, it is common to use alternative metrics to summarize model performance for imbalanced classification problems.

## Credits
- [Machine Learning Mastery](https://machinelearningmastery.com/failure-of-accuracy-for-imbalanced-class-distributions/).

## Never again

- Never report accuracy alone when one class is 1% or 5% of the data. Report the majority-class baseline next to it.
- Never celebrate 99%. On a 1:100 problem it is what silence scores.
- Never pick the winner by accuracy and then discover in production that it flags nothing.

**Next:** the full set of metrics and what to do about rare classes is on the [supervised classification page](/fields/tabular-data/concept-in-machine-learning/ml-supervised-classification.md).

## 📜 The Scroll (keep this)

```text
accuracy       (TP+TN)/all; with 1:100 classes, "always normal" scores 0.990
recall         TP/(TP+FN); what a fraud team actually needs
the paradox    the model with the best accuracy (0.990) had recall 0.00
baseline       compute the accuracy of "always the majority class" first
```

**Takeaway:** accuracy does not lie; it answers a question you did not ask.

<!-- related-block -->
<div class="see-also">

**See also**

- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.
- [The Model That Scored Zero Error and Failed in Production](/fields/tabular-data/data-evaluation/model-behavior/bias-variance-trade-off.md) — What bias and variance are, how they trade off, and the difference between a model that is consistent but inaccurate and one that is inconsistent but accurate.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.
- [The Model That Scored Zero Error and Failed in Production](/fields/tabular-data/data-evaluation/model-behavior/bias-variance-trade-off.md) — What bias and variance are, how they trade off, and the difference between a model that is consistent but inaccurate and one that is inconsistent but accurate.
- [Who Says Yes to the Bank? (Two Classifiers)](/problems/interview-assessment-problems/question-machine-learning-classifier/README.md) — An interview ML problem on bank customers: a logistic regression and a random forest that predict who opens a term deposit, why 93% accuracy can mean nothing, and which column gives the answer away.

</div>
