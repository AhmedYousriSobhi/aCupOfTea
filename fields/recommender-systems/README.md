---
id: recommender-systems-first-look
title: "You Might Also Like: How a Shop Guesses Your Next Tea"
sidebar_label: Recommender Systems
sidebar_group: Recommender Systems
summary: Build a tiny recommender in plain Python, from bestsellers to "people who bought this", then test it on 400 made-up customers and see where the simple list wins.
level: beginner
type: concept
status: stable
domains: [recommender-systems, machine-learning]
relations:
  related: [unsupervised-learning, state-of-the-art-face-recognition]
---
# You Might Also Like: How a Shop Guesses Your Next Tea

> A shop has seven customers and a list of what they bought. What should it offer Laila next? By the end you'll have a working recommender in plain Python, and you'll know the two questions that decide whether it's any good.

![Title card reading Recommender Systems](images/recommender-systems-01.png)

Laila buys mint tea and sage tea. She opens the shop's page, and there is room for one suggestion. Here is everything the shop knows:

| Customer | Bought |
| --- | --- |
| Laila | mint, sage |
| Omar | mint, sage, hibiscus |
| Nadia | mint, sage, hibiscus, black |
| Yara | black, earl grey |
| Tarek | black, earl grey, assam |
| Hana | black, assam |
| Sami | black, mint |

Nobody rated anything, and nobody filled in a form about their taste. There's only who bought what. It turns out that's enough to start.

## First try: offer the bestseller

Count the buyers and offer the most popular tea she doesn't have. That's black tea, with five buyers. Easy, and not stupid: popular things are popular for a reason.

But look who buys it. Yara, Tarek and Hana drink black, earl grey and assam. Laila drinks herbs. The bestseller list gives every customer the same answer, because it never looks at the customer.

So let's look at her.

## Second try: people who bought this

Take two teas. If mostly the same people buy both, they belong together, and we don't need to know why. That's the whole idea, and it has a name: **collaborative filtering**, because the customers do the sorting for you.

"Mostly the same people" needs a number. Count the buyers they share. Then divide, or black tea will look close to everything just because it's everywhere:

$$\text{close}(a, b) = \frac{\text{buyers of both}}{\sqrt{\text{buyers of } a \times \text{buyers of } b}}$$

It gives 1 when exactly the same people buy both, and 0 when nobody does. (This is cosine similarity, for the days when somebody asks.)

```python
# tea.py: what should Laila try next?
import math

bought = {                                   # who bought what
    "Laila": {"mint", "sage"},
    "Omar":  {"mint", "sage", "hibiscus"},
    "Nadia": {"mint", "sage", "hibiscus", "black"},
    "Yara":  {"black", "earl grey"},
    "Tarek": {"black", "earl grey", "assam"},
    "Hana":  {"black", "assam"},
    "Sami":  {"black", "mint"},
}
teas = sorted(set().union(*bought.values()))     # every tea, once
buyers = {t: {p for p in bought if t in bought[p]} for t in teas}


def close(a, b):                             # 0 = strangers, 1 = twins
    both = len(buyers[a] & buyers[b])        # people who bought both
    return both / math.sqrt(len(buyers[a]) * len(buyers[b]))


def offer(person):                           # score every tea they lack
    mine = bought[person]                    # what they already have
    scores = {t: sum(close(t, m) for m in mine)    # close to my teas?
              for t in teas if t not in mine}
    return sorted(scores.items(), key=lambda s: -s[1])   # best first


for tea, score in offer("Laila"):            # her list
    print(f"{tea:10} {score:.2f}   {len(buyers[tea])} buyers")
```

```text
hibiscus   1.52   2 buyers
black      0.71   5 buyers
assam      0.00   2 buyers
earl grey  0.00   2 buyers
```

Hibiscus wins, with two buyers against black tea's five. Do the first line by hand once and it stops being magic. Two people bought both hibiscus and mint (Omar and Nadia). Hibiscus has 2 buyers, mint has 4: `2 / √(2 × 4)` is 0.71. With sage it's `2 / √(2 × 3)`, 0.82. Add them: 1.52 after rounding.

It looks right. But "looks right for Laila" is one customer, and I picked her.

## Is it any good? Hide a tea and see

You can't ask the future, but you can pretend. Take each customer, **hide one tea they really bought**, let the recommender offer three, and check whether the hidden one is among them. The share of customers where it is, is called the hit rate.

I made up 400 customers for this: four groups with ten teas each, every group with its own taste, plus three hits that everybody buys. Then I ran it five times with different random customers. This is the range over the five runs:

| Offer three teas | Hidden tea found | Found, when it wasn't a hit | Different teas ever offered |
| --- | --- | --- | --- |
| at random | 6 to 9% | 7 to 10% | 43 of 43 |
| the bestsellers | 33 to 36% | 3 to 6% | 8 or 9 |
| close to yours | 34 to 36% | 38 to 43% | 42 or 43 |

☕ Stop at the first number column for a moment. Judging by that alone, which one would you ship?

It's a tie. The bestseller list needs one line of code and scores the same as the clever one. Many a recommender has been launched without anyone checking that.

The other columns break the tie. When the hidden tea was something only one group drinks, the bestsellers almost never found it, and they only ever showed eight or nine teas out of 43. The rest of the shop might as well not exist.

<details class="callout tip hint ari">
<summary>Ari's rule: first beat the bestseller list</summary>

It costs one line and it's hard to beat on the plain hit rate. If your model doesn't win against it on something you care about, you have a slower bestseller list.

</details>

## The customer who just walked in

Now a new customer opens the page and has bought nothing. The score adds up closeness to *her* teas, and she has none, so every tea gets 0. The same goes for a new tea nobody has bought yet: it's close to nothing, so it's never offered, so nobody buys it.

This is the **cold start** problem, and more of the same code won't fix it. You need something else to go on. For a new customer, start with the bestsellers, the thing we just made fun of. For a new tea, use what you know about the tea itself: it's herbal, it has no caffeine, so put it next to mint. That second approach is **content-based** recommendation.

## Where this grows up

Real shops do exactly this, with more care. Amazon described its version in 2003: compare items instead of customers, and do the heavy comparing in advance, so that the page only looks up a table.

The next step is to stop comparing teas directly and learn a short list of numbers for each customer and each tea, so that the two lists match when the customer would like it. That's **matrix factorization**. It became famous with the Netflix Prize, a million dollars for predicting film ratings 10% better than Netflix did; a team collected it in 2009 with 10.06%. Neural recommenders are built on that same idea of learned lists.

> **Takeaway:** who bought what is enough to recommend something. Before you trust it, hide real purchases, compare against the bestseller list, and look at how much of the shop it ever shows.

One to take with you: the shop starts offering hibiscus to everyone like Laila, and they buy it. Next month's data says hibiscus and mint are closer than ever. Did their taste change, or did the shop do that?

Close by on this site: [grouping things nobody labelled](/fields/tabular-data/concept-in-machine-learning/ml-unsupervised.md), and [deciding whether two faces match](/fields/deep-learning/concepts/state-of-art.md), which uses this same cosine.

<details>
<summary>The test with 400 made-up customers</summary>

```python
# hide.py: hide one tea per customer, then try to find it again
import math, random


def test(seed, people=400):
    r = random.Random(seed)                  # same seed, same customers
    groups = [[f"{g}{i}" for i in range(10)] for g in "ABCD"]   # 4 tastes
    hits = [f"hit{i}" for i in range(3)]     # 3 teas for everybody
    base = {}                                # customer -> teas bought
    for p in range(people):
        own = {t for t in groups[p % 4] if r.random() < 0.4}
        base[p] = own | {t for t in hits if r.random() < 0.6}
    who = [p for p in base if len(base[p]) >= 3]     # enough to hide one
    hidden = {p: r.choice(sorted(base[p])) for p in who}
    seen = {p: base[p] - {hidden.get(p)} for p in base}   # what we train on

    teas = sorted(set().union(*base.values()))
    by = {t: {p for p in seen if t in seen[p]} for t in teas}   # buyers

    def close(a, b):                         # the same score as above
        size = max(1, len(by[a])) * max(1, len(by[b]))
        return len(by[a] & by[b]) / math.sqrt(size)
    near = {(a, b): close(a, b) for a in teas for b in teas}

    names = ("random", "bestsellers", "close to yours")
    found = dict.fromkeys(names, 0)          # hidden tea was offered
    rare = dict.fromkeys(names, 0)           # ...and it was not a hit
    shown = {n: set() for n in names}        # every tea ever offered
    rare_all = sum(hidden[p] not in hits for p in who)
    for p in who:
        left = [t for t in teas if t not in seen[p]]     # can be offered
        picks = (r.sample(left, 3),
                 sorted(left, key=lambda t: -len(by[t]))[:3],
                 sorted(left, key=lambda t: -sum(near[t, o]
                                                 for o in seen[p]))[:3])
        for name, three in zip(names, picks):
            hit = hidden[p] in three
            found[name] += hit
            rare[name] += hit and hidden[p] not in hits
            shown[name] |= set(three)
    return [(n, round(100 * found[n] / len(who)),
             round(100 * rare[n] / rare_all), len(shown[n])) for n in names]


for seed in range(5):                        # five different crowds
    print(seed, test(seed))
```

```text
0 [('random', 8, 10, 43), ('bestsellers', 33, 4, 9), ('close to yours', 34, 38, 43)]
1 [('random', 8, 9, 43), ('bestsellers', 36, 3, 8), ('close to yours', 34, 40, 43)]
2 [('random', 9, 9, 43), ('bestsellers', 35, 4, 8), ('close to yours', 36, 43, 43)]
3 [('random', 6, 7, 43), ('bestsellers', 36, 6, 8), ('close to yours', 36, 41, 43)]
4 [('random', 8, 7, 43), ('bestsellers', 35, 3, 8), ('close to yours', 36, 40, 42)]
```

Each entry is the name, the hit rate in percent, the hit rate for teas that aren't hits, and the number of different teas offered.

</details>

## How this was checked

Both scripts ran with Python 3.14.4 and nothing installed. The customers are invented, and I gave them clear tastes; real ones are messier, so expect the tie, not the exact percentages. Amazon's and Netflix's stories come from the sources below.

## References

- G. Linden, B. Smith, J. York, [Amazon.com Recommendations: Item-to-Item Collaborative Filtering](https://ieeexplore.ieee.org/document/1167344), IEEE Internet Computing, 2003.
- [Netflix Prize](https://en.wikipedia.org/wiki/Netflix_Prize), Wikipedia: the data, the rules and the winners.
