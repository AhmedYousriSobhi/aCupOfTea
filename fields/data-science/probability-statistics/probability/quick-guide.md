---
id: probability-quick-guide
title: "Pick and Compute the Right Probability Model"
sidebar_label: "Quick guide: probability"
order: 11
summary: A cheat sheet for parts 7 to 11 - the method, the code and the expected output for counting outcomes, flipping a test result, expected value, binomial or Poisson, and the normal curve.
level: beginner
type:
  - guide
  - reference
domains:
  - statistics
tags:
  - statistics
relations:
  related:
    - counting-and-conditioning
    - expectation-binomial-poisson
    - the-bell-curve
    - probability-technical-reference
---

# Pick and Compute the Right Probability Model

> **Quick guide for** [Counting and Conditioning](/fields/data-science/probability-statistics/probability/counting-and-conditioning.md) (parts 7 and 8), [Expectation and the Two Count Recipes](/fields/data-science/probability-statistics/probability/expectation-binomial-poisson.md) (parts 9 and 10) and [The Bell Curve](/fields/data-science/probability-statistics/probability/the-bell-curve.md).
> Python 3, standard library only. Formal statements: [technical reference](/fields/data-science/probability-statistics/probability/technical-reference.md).

## 1. Count outcomes

```python
# itertools lists combinations
import itertools
# all 36 outcomes of two dice, as pairs
grid = list(itertools.product(range(1, 7), repeat=2))
# outcomes where both dice are equal
double = {g for g in grid if g[0] == g[1]}
# outcomes where the dice add to 8
eight  = {g for g in grid if sum(g) == 8}
print(len(double | eight))        # 10  ->  P = 10/36
```

`P(A or B) = P(A) + P(B) - P(A and B)`. "At least one" is `1 - P(none)`: at least one six in two rolls is `1 - 25/36 = 11/36`.

## 2. Flip a test result

```python
from fractions import Fraction as F
# 100,000 tins, 1 in 1000 contaminated; the rest are clean
sick = 100_000 * F(1, 1000); clean = 100_000 - sick
# tp: sick and flagged (99%); fp: clean and flagged (1%)
tp = sick * F(99, 100); fp = clean * F(1, 100)
print(tp, fp, tp / (tp + fp))     # 99 999 11/122  ->  about 9%
```

Count inside the positives. A second independent positive uses 11/122 as the new base rate: `363/400 = 90.75%`.

## 3. Expected value

`E[X] = sum of x * p`, `Var = E[X^2] - E[X]^2`. The lucky tin: `9/2`, variance `149/4`, SD about 6.1. `E[X + Y]` always adds; variances add only for independent pulls.

## 4. Binomial or Poisson

| The question counts | Recipe | Mean, variance |
|---|---|---|
| Yeses in `n` independent tries, same `p` | Binomial | `np`, `np(1-p)` |
| Events in a window, constant rate | Poisson | `λ`, `λ` |

```python
# math.comb(10, 3): ways to choose 3 of 10; then p^3 and (1-p)^7
import math
print(math.comb(10, 3) * 0.3**3 * 0.7**7)   # about 0.2668
```

## 5. Normal curve

```python
# the bell curve tools
from statistics import NormalDist
# a bell with mean 100 and SD 4
bag = NormalDist(100, 4)
# z-score of 106, area left of 106, and the value with 95% of the area below
print(bag.zscore(106), round(bag.cdf(106), 4), round(bag.inv_cdf(0.95), 2))   # 1.5 0.9332 106.58
```

Histogram first. Within 1, 2, 3 SD is 68.27%, 95.45%, 99.73%.

## Symptoms

| What you see | Likely cause | Fix |
|---|---|---|
| "or" answer too big | Shared outcome counted twice | Subtract the overlap |
| 99% for a rare thing | Flipped condition | Count inside the positives |
| Poisson variance far above mean | Two rates averaged | One Poisson per period |
| Bell gives wrong shares | Not one hump | Use percentiles |

> [!WARNING]
> Never add overlapping chances (`10 × 0.3 = 300%` is wrong; use `1 - 0.7^10 = 0.9718`). A repeated test helps only if its mistakes are independent.

## Try it

### Expected value lab

[Expected value lab](/fields/data-science/probability-statistics/labs/expected-value.html#embed ':ignore')

### Bayes lab

[Bayes lab](/fields/data-science/probability-statistics/labs/bayes.html#embed ':ignore')

### Distributions lab

[Distributions lab](/fields/data-science/probability-statistics/labs/distributions.html#embed ':ignore')

**Why it works:** the three story pages above (parts 7 to 11). Next: [Inference](/fields/data-science/probability-statistics/inference/README.md).
