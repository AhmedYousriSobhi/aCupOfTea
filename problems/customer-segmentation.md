
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/problems/">Problems</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=problems/customer-segmentation">📍 Find in the palace</a></nav>

# Customer Segmentation

<!-- related-block -->
<div class="reading-time">Problem · 10 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/clustering">clustering</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [How Many Kinds of Customers? Nobody Knows, Not Even the Data](/fields/tabular-data/concept-in-machine-learning/ml-unsupervised.md)

</div>


A small café has one free afternoon and one message to send. "Come back, we miss you"? To the man who's there every morning, that's a strange thing to read. "Your tenth coffee is free"? The family that comes on Sundays for cake will need until summer.

One message for everybody fits nobody. Writing a different one for each customer takes forever. **Customer segmentation** is the middle road: split the customers into a few groups that behave alike, and treat each group as if you knew it.

The café and its customers are invented. The grouping further down is real: it was run, and it went wrong the first time.

## Start with the decision, not with the data

Before any algorithm: what will you *do* differently for each group? If the answer is "nothing", you don't need groups. If there is an answer, it tells you what to split by.

| Split by | Looks at | Good when you decide |
|-|-|-|
| **Demographics** | Age, gender, income, education | Who the product is for, and at what price |
| **Psychographics** | Lifestyle, attitudes, values, interests | What to say, and in which tone |
| **Behaviour** | What they buy, how often, how loyal they are, what they do online | What to offer next |
| **Geography** | Country, city, neighbourhood | Where to open, what to stock |

Our café has a decision: which of three offers to send to whom. That's about habits, so behaviour it is. Luckily, habits are what the till remembers.

## Twelve regulars

| Customer | Visits a month | Euros a year |
|-|-|-|
| Adam | 21 | 780 |
| Basma | 19 | 690 |
| Carl | 22 | 640 |
| Dina | 18 | 730 |
| Emil | 4 | 760 |
| Farah | 3 | 650 |
| Gina | 5 | 700 |
| Hani | 4 | 800 |
| Iris | 1 | 60 |
| Jonas | 2 | 95 |
| Karim | 1 | 40 |
| Lena | 2 | 110 |

With twelve people you can see it yourself. Four come nearly every working day for a coffee. Four come once a week and order for the whole table. Four drop in now and then.

With twelve thousand you can't, so let's find out whether a computer sees the same thing.

## Let K-means have a go

**K-means** is the classic way to do it. You tell it how many groups you want. It puts that many centres among the customers, sends everybody to the nearest centre, moves each centre to the middle of its group, and repeats until nobody changes place.

Nobody tells it what the right groups are; that's what makes it [unsupervised learning](/fields/tabular-data/concept-in-machine-learning/ml-unsupervised.md). We ask for three:

```text
Adam, Dina, Emil, Hani
Basma, Carl, Farah, Gina
Iris, Jonas, Karim, Lena
```

The occasional visitors are right. The other two groups are nonsense: Adam comes 21 times a month and Emil four times, and they landed in the same group.

The algorithm did exactly what it was told. So what did we tell it?

## Euros shout, visits whisper

"Nearest" means distance, and distance is just numbers. It has no idea what they measure:

| Compared with Adam | Difference in visits | Difference in euros | Distance |
|-|-|-|-|
| Basma, who lives like him | 2 | 90 | 90.02 |
| Emil, who doesn't | 17 | 20 | 26.25 |

Euros run into the hundreds and visits stop at 22, so the euros decide everything. Measure the money in cents and the visits disappear completely.

The cure is to give both columns the same ruler. For each value, ask how far it is from the average, counted in standard deviations (the usual distance from that average). That's called **standardising**, and it takes one line:

```python
scaled_value = (value - mean(column)) / pstdev(column)
```

Same customers, same algorithm, same three groups to find:

```text
Adam, Basma, Carl, Dina
Emil, Farah, Gina, Hani
Iris, Jonas, Karim, Lena
```

![Two charts of the same twelve customers, visits a month against euros a year. On the left, with the numbers as they are, the two groups at the top each mix frequent and rare visitors. On the right, after rescaling, the frequent visitors form one group, the weekly ones another, and the occasional ones a third](images/segmentation-two-rulers.svg)

There they are. The points haven't moved, only the ruler has.

<details class="callout tip hint ari">
<summary>Ari's rule: whatever has the biggest numbers wins, unless you rescale</summary>

Any method that works with distances listens to the column with the widest range. Rescale before you group. If one column *should* count more, decide that yourself, and don't let the unit decide it for you.

</details>

<details>
<summary>The whole script, in plain Python</summary>

```python
from itertools import combinations
from math import dist
from statistics import mean, pstdev

# name: (visits a month, euros a year)
people = {
    "Adam": (21, 780), "Basma": (19, 690), "Carl":  (22, 640), "Dina": (18, 730),
    "Emil": (4, 760),  "Farah": (3, 650),  "Gina":  (5, 700),  "Hani": (4, 800),
    "Iris": (1, 60),   "Jonas": (2, 95),   "Karim": (1, 40),   "Lena": (2, 110),
}

def kmeans(customers, k):
    best = None
    # the start matters, so try every set of k customers as first centres
    for centres in combinations(customers.values(), k):
        while True:
            # everybody goes to the nearest centre
            groups = [[] for _ in range(k)]
            for name, point in customers.items():
                nearest = min(range(k), key=lambda c: dist(point, centres[c]))
                groups[nearest].append(name)
            # every centre moves to the middle of its group
            # (a centre nobody chose stays where it is)
            moved = tuple(
                tuple(map(mean, zip(*(customers[n] for n in g)))) if g else c
                for g, c in zip(groups, centres))
            if moved == centres:        # nothing moved: done
                break
            centres = moved
        # squared distances to the own centre, added up: smaller is tighter
        spread = sum(dist(customers[n], c) ** 2
                     for g, c in zip(groups, centres) for n in g)
        if best is None or spread < best[0]:
            best = spread, sorted(groups)
    return best

def rescale(customers):
    columns = list(zip(*customers.values()))
    return {name: tuple((v - mean(c)) / pstdev(c) for v, c in zip(point, columns))
            for name, point in customers.items()}

for title, data in ("as they are", people), ("rescaled", rescale(people)):
    print(title)
    for group in kmeans(data, 3)[1]:
        print("  ", ", ".join(group))

# how much spread is left with 1 to 5 groups?
for k in range(1, 6):
    print(k, "groups:", f"{kmeans(rescale(people), k)[0]:.2f}")

# leave out one customer at a time: do the others stay together?
everyone, same = kmeans(rescale(people), 3)[1], 0
for absent in people:
    rest = {n: p for n, p in people.items() if n != absent}
    expected = sorted([n for n in g if n != absent] for g in everyone)
    same += kmeans(rescale(rest), 3)[1] == expected
print("same groups in", same, "of", len(people), "runs")
```

```text
as they are
   Adam, Dina, Emil, Hani
   Basma, Carl, Farah, Gina
   Iris, Jonas, Karim, Lena
rescaled
   Adam, Basma, Carl, Dina
   Emil, Farah, Gina, Hani
   Iris, Jonas, Karim, Lena
1 groups: 24.00
2 groups: 7.98
3 groups: 0.47
4 groups: 0.33
5 groups: 0.21
same groups in 12 of 12 runs
```

</details>

We told it "three", though, because we'd already peeked. What if you haven't?

## How many groups?

Try several numbers and measure how far people are from their own centre, all added up. More groups always bring that down. The question is when it stops being worth it:

| Groups | Spread that's left |
|-|-|
| 1 | 24.00 |
| 2 | 7.98 |
| 3 | 0.47 |
| 4 | 0.33 |
| 5 | 0.21 |

From two to three is a big step, and after that you're only slicing friends apart. That bend is called the *elbow*, and there's [a script that draws it](/fields/tabular-data/data-modeling/clustering/cluster_elbow_method.py). Real data rarely bends this politely, so also ask the other judge: how many different offers can the café really handle?

K-means isn't the only tool in the drawer:

| Method | Reach for it when |
|-|-|
| **K-means** | You have numbers, and a rough idea of how many groups |
| **Hierarchical clustering** | You'd like a family tree of groups, and to choose afterwards where to cut it |
| **Decision tree** | You already know an outcome (left or stayed) and want readable rules that lead to it |
| **Regression** | You want to predict a number, such as next year's spending, and split people by that |

An algorithm always returns groups, even when there aren't any. Which raises an uncomfortable question about ours.

## Are the groups real?

Four checks, from cheap to expensive:

| Check | The question | In our café |
|-|-|-|
| **Stability** | Hide some customers and group again. Same groups? | We left out each customer in turn, 12 runs: the others never changed group |
| **Size** | Is each group big enough to say something about it? | Four people is an anecdote. Fine for a web page, not for a budget |
| **Fairness of the sample** | Do the data look like *all* your customers? | Only people with a loyalty card would leave out the tourists |
| **Meaning** | Can you describe a group in one sentence? | "Weekly, orders for the table" |

The first one protects you from **overfitting**: groups so well tailored to today's list that tomorrow's customer fits nowhere. It's the same idea as cross-validation, and it's cheap, so do it every time.

The last check is the one people skip. "Cluster 2" isn't a segment until somebody can say who's in it ([five ways to find out](/fields/tabular-data/data-evaluation/clustering/README.md)). And the final judge is the real world: do people in a group really behave alike, next month too?

All of this assumes the numbers were right in the first place.

## Before and after the algorithm

The grouping took a second. In a real project, the work is around it:

| When | What to do | Why |
|-|-|-|
| Before | Bring the sources together: profiles, purchases, website visits, surveys | Each one knows a different side of the customer |
| Before | Clean up: wrong and old records, missing values, outliers | One wedding order for 3000 euros drags a whole centre with it |
| Before | Ask what you may use: laws such as GDPR and CCPA, consent, protection of the data | It's their life, not your column |
| After | Give each group its own message, product, price or service | This is what you did it for |
| After | Measure it: conversion rate, customers who stay, revenue growth | Otherwise it's a nice chart |
| After | Ask the customers themselves, in every group | The till knows what they bought, and not why |
| Always | Keep marketing, sales and the data people at one table | One knows the customers, one talks to them, one has the numbers |
| Always | Group again from time to time | Adam changes jobs, and your morning regular becomes a Sunday one |

For twelve customers a notebook will do. A company would add an analytics platform, a machine learning library and its CRM, the system that keeps the customer records.

Done well, you get what the whole thing promises: messages that fit, more of them answered, less money spent on the wrong people, and customers who stay. Done once and framed on the wall, it's out of date by next year.

## Fifteen projects to steal

If you'd like to try it on something bigger than a café, pick a row. The first twelve split customers in some way. The last three are close relatives: they predict or describe, and their results make good columns to split by.

| Idea | What you look at | What you could build |
|-|-|-|
| Demographics | Age, gender, income | Customer personas for targeted marketing |
| Psychographics | Interests, values, lifestyle | A survey that feeds personal content and offers |
| Behaviour | Purchases and engagement | Product recommendations |
| Geography | Location or region | Local promotions and local stock |
| RFM | *Recency, frequency, monetary*: how lately, how often, how much | A loyalty programme for the best customers |
| Lifetime value (CLV) | What a customer brings in over the whole relationship | A plan to keep the most valuable groups |
| Purchase channel | Where they buy: shop, website, app | Marketing for each channel |
| Many channels at once | All the places where they meet you | One strategy across all of them |
| Seasons | What changes at holidays and through the year | Seasonal campaigns |
| Competitors | Your groups next to theirs | A list of gaps, and groups nobody serves |
| Product launch | Who tries new things first | A launch aimed at those early adopters |
| Automatic groups | Machine learning finds the split | A model that you keep refining |
| Churn | Who is about to leave | A prediction, and a campaign to keep them |
| Market basket | What's bought together | Bundles and cross-selling |
| Sentiment | Reviews and feedback | A list of worries to fix in the product |

Our twelve customers, by the way, already used two thirds of RFM: frequency and money. The missing third is recency. Suppose Carl hasn't been in since October. Which group is he in now, and which message does he get?

For the real thing, on real data, continue with the [customer segmentation project](/projects/customer-segmentation/).

## References

- [Unsupervised learning](/fields/tabular-data/concept-in-machine-learning/ml-unsupervised.md) and [clustering](/fields/tabular-data/data-modeling/clustering/README.md) on this site
- [K-means](https://scikit-learn.org/stable/modules/clustering.html#k-means) and [standardisation](https://scikit-learn.org/stable/modules/preprocessing.html#standardization-or-mean-removal-and-variance-scaling) in the scikit-learn user guide
- The script was run on Python 3.14, with nothing installed. The customers are made up, and made up to be tidy: real ones aren't.
