<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a></nav>

# One Empty Slot: How a Shop Guesses Your Next Tea

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 6 min read · Updated 23 Dec 2026</div>


![A shop page for Laila, who bought mint and sage. Under the words you might also like there is one empty slot, and two teas take turns in it: black tea with five buyers and hibiscus with two.](images/rec-empty-slot.svg)

Laila buys mint and sage. The shop's page has room for one more tea, and about a second of her attention.

Black tea is the bestseller: five of the shop's seven customers drink it. Hibiscus has two. Any sensible shopkeeper puts the black tea there.

The sensible shopkeeper is about to lose a sale.

> The shop and its customers are invented. The code runs, and every score below came out of it.

## Everything the shop knows

It never asked anybody what they like. It only kept the receipts:

| Customer | Bought |
| --- | --- |
| **Laila** | mint, sage |
| Omar | mint, sage, hibiscus |
| Nadia | mint, sage, hibiscus, black |
| Yara | black, earl grey |
| Tarek | black, earl grey, assam |
| Hana | black, assam |
| Sami | black, mint |

Look at who drinks the black tea. Mostly people who never touch mint. "Everybody buys it" is true, and it says nothing about Laila.

Now look at Omar and Nadia. They bought exactly what she bought, and then one more thing.

You just did it. That is **collaborative filtering**: let the other customers do the recommending. The only thing left is to teach it to a machine that can't look.

## Teaching it to count

Two teas are close when the same people buy both. So count the people they share. Then divide by how popular the two are, or black tea will look close to everything, only because it's everywhere:

$$\text{close}(a, b) = \frac{\text{buyers of both}}{\sqrt{\text{buyers of } a \times \text{buyers of } b}}$$

Zero means strangers, one means twins. (It's called cosine similarity, for the days when somebody asks.)

![A grid of seven customers and four teas, with a dot for each purchase. Hibiscus shares two buyers with mint and two with sage, and scores 1.52 for Laila. Black tea shares two with mint and one with sage, and scores 0.71.](images/rec-sc-dots.svg ':class=scrolly')

1. Laila's two teas. Four people buy mint, three buy sage.
2. Hibiscus has two buyers, and both of them also buy mint: `2 / √(2 × 4)` is 0.71.
3. Black has five buyers, but shares only two with mint: `2 / √(5 × 4)` is 0.45.
4. Do the same with sage and add up. Hibiscus 1.52, black 0.71. It isn't even close.

The tea with two buyers beats the tea with five. Put hibiscus in the slot.

It looks right. But it looks right for Laila, and I picked Laila. Would you bet the shop on it?

## Hide one and see

You can't ask the future. You can do something sneakier: take a real customer, **hide one tea they did buy**, and see whether the recommender can guess it with three tries.

I made up 400 customers in four groups, each group with ten teas of its own, plus three hits that everybody buys. Then I let three shopkeepers play, five times with a new crowd each time:

| Offers three teas | Found the hidden one |
| --- | --- |
| At random | 6 to 9% |
| The bestsellers | 33 to 36% |
| Close to yours | 34 to 36% |

Oh.

All that counting and square roots, and it ties with a list anybody can write in one line. If you had stopped reading before this section, you'd have shipped it and told everyone it works.

☕ Before you scroll: the two score the same. Are they really doing the same thing? What would you measure to find out?

## The same score for different reasons

Ask two more questions of the same five runs. How often did it find the hidden tea when that tea *wasn't* a hit? And how much of the shop did it ever show to anybody?

| | Found, when not a hit | Different teas ever shown |
| --- | --- | --- |
| The bestsellers | 3 to 6% | 8 or 9 of 43 |
| Close to yours | **38 to 43%** | **42 or 43 of 43** |

There it is. The bestseller list wins its points by guessing hits, which people would have found anyway. For everything else it's worse than closing your eyes and pointing (random got 7 to 10%). And more than thirty teas sit on the shelf and are never shown to a soul.

<details class="callout tip hint ari">
<summary>Ari's rule: first beat the bestseller list</summary>

It costs one line, and on the plain score it's hard to beat. If your model can't win against it on something you care about, you've built a slower bestseller list.

</details>

## Then somebody new walks in

A new customer opens the page. She has bought nothing. The score adds up how close each tea is to *her* teas, and she has none, so everything gets zero.

A new tea has it worse: nobody has bought it, so it's close to nothing, so it's never shown, so nobody buys it.

This is the **cold start**, and more counting won't warm it up. For the new customer, show the bestsellers. Yes, the list we just made fun of. For the new tea, look at the tea itself: it's herbal, no caffeine, so it goes next to mint. Recommending by what a thing *is*, and not by who bought it, is called **content-based**.

## The same trick with a bigger shop

Amazon described its version in 2003, and you already know it: compare items instead of customers, and do the slow comparing in advance, so the page only has to look things up.

The next step stops counting shared buyers. It learns a short list of numbers for every customer and every item, so that the two lists match when the person would like the thing. That's **matrix factorization**. It got famous through the Netflix Prize: a million dollars for predicting film ratings 10% better than Netflix could. A team collected in 2009, with 10.06%.

> **If you keep one thing:** receipts are enough to make a good guess. A good score isn't enough to trust it. Ask what it found, and what it never shows.

And one to argue about over tea: the shop now suggests hibiscus to everybody like Laila, and they buy it. Next month, mint and hibiscus look closer than ever. Did their taste change, or did the shop change it?

Nearby: [grouping customers nobody labelled](/fields/tabular-data/concept-in-machine-learning/ml-unsupervised.md), and [deciding whether two faces match](/fields/deep-learning/concepts/state-of-art.md) with this same cosine.

## Run it yourself

Both need Python and nothing else.

<details>
<summary>tea.py: what should Laila try next?</summary>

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

</details>

<details>
<summary>hide.py: the test with 400 made-up customers</summary>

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

Each entry is the name, the percentage found, the percentage found when it wasn't a hit, and how many different teas were ever offered.

</details>

Run with Python 3.14.4. I gave the made-up customers clear tastes, and real ones are messier, so expect the pattern and not the exact percentages.

## References

- G. Linden, B. Smith, J. York, [Amazon.com Recommendations: Item-to-Item Collaborative Filtering](https://ieeexplore.ieee.org/document/1167344), IEEE Internet Computing, 2003.
- [Netflix Prize](https://en.wikipedia.org/wiki/Netflix_Prize), Wikipedia: the data, the rules and the winners.

<!-- related-block -->
<div class="see-also">

**See also**

- [How Many Kinds of Customers? Nobody Knows, Not Even the Data](/fields/tabular-data/concept-in-machine-learning/ml-unsupervised.md) — Unsupervised learning notes on clustering (K-means, picking an algorithm and the number of clusters) and dimensionality reduction such as PCA, plus the curse of dimensionality.
- [Mira at the Bank Counter: Is This the Face on the ID?](/fields/deep-learning/concepts/state-of-art.md) — What state of the art means, shown through face detection and recognition: history, current models, the RetinaFace architecture and face embeddings.

</div>
