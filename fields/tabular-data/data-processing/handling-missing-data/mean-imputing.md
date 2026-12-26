
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-processing/">Data Processing</a> / <a href="#/fields/tabular-data/data-processing/handling-missing-data/">Handling Missing Data</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/data-processing/handling-missing-data/mean-imputing">📍 Find in the palace</a></nav>

# One Average for Studios and Villas Is Wrong

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 4 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [The Missing Values That Were Typed as Zeros](/fields/tabular-data/data-processing/handling-missing-data/determine-missing-values.md)

</div>


> **Part of [handling missing data](/fields/tabular-data/data-processing/handling-missing-data/README.md).** Filling a gap with the column mean is the first thing everyone tries. By the end you will know when it works, when it makes the data worse, and the one-line fix of a mean per group. Omar and his listings are invented. The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Omar's price column

Omar has 4000 rental listings of four types and `20%` of the prices are missing. He fills them with the average price, the way every tutorial does. The result is a column that looks complete and is wrong by more than the prices vary: studios get a villa-ish price and villas a studio-ish one. He then fills the same gaps with the average per type.

<details class="callout note hint">
<summary>Quick hint: What does RMSE measure here?</summary>

The typical size of the miss: how far the filled-in prices are from the true ones, in the same units as the price. Smaller is better, and it can only be computed here because the data is invented, so we know the true prices.

</details>

```python
import numpy as np                              # arrays and random numbers

rng = np.random.default_rng(32)                 # seeded: every run matches
kinds = ["Studio", "Apartment", "Villa", "Cabin"]   # the categorical column B
mean_price = {"Studio": 890, "Apartment": 965, "Villa": 1090, "Cabin": 690}
kind = rng.choice(kinds, 4000)                  # each listing has one type
price = np.array([rng.normal(mean_price[k], 60) for k in kind])  # column A
gone = rng.random(4000) < 0.2                   # 20% of prices are missing
known = ~gone                                   # rows we still have


def report(name, filled):                       # score one way of filling
    err = np.sqrt(np.mean((filled[gone] - price[gone]) ** 2))  # RMSE
    print(f"{name:<18} {err:6.1f} {filled.std():7.1f}")  # error, spread


print("fill with           RMSE    std")        # header
print(f"{'(true values)':<18} {'-':>6} {price.std():7.1f}")  # the truth
glob = np.where(gone, price[known].mean(), price)   # one mean for everybody
report("one global mean", glob)                 # method 1: df.A.fillna(mean)
means = {k: price[known & (kind == k)].mean() for k in kinds}  # step 1
group = np.where(gone, [means[k] for k in kind], price)  # step 2: per type
report("mean per type", group)                  # method 2: the dictionary
print({k: round(v) for k, v in means.items()})  # the dictionary itself
```

```text
fill with           RMSE    std
(true values)           -   156.4
one global mean     155.0   139.5
mean per type        57.5   154.4
{'Studio': 891, 'Apartment': 964, 'Villa': 1092, 'Cabin': 693}
```

The global mean is off by `155.0` on average, which is about the spread of the prices themselves (`156.4`): the fill is no better than guessing the middle. The mean per type is off by `57.5`, because a villa is now filled with villa prices. Notice the `std` column too: the global fill shrinks the spread to `139.5`, the per-type one keeps it near the truth (`154.4`). That is the step-by-step code of the original, with the dictionary printed last.

> **Takeaway:** a mean is a fair fill only when the group does not matter. When the value depends on a category, compute the mean per category.

<details class="callout tip hint ari">
<summary>Ari's rule: fill inside the group, not across it</summary>

If another column explains the value, take the average within that group. If you take it across everybody, you have decided the group does not matter.

</details>

## The original guide

It is recommend to read __determineMissingValues__ before starting.

## Methods for Handling Missing Values: __Mean Imputing__
The Idea here is to get the average value of certain column to fill the missing values with it.

```python
# replace each missing value in column A with the mean of A
df['A'] = df.A.fillna(df.A.mean())
```

But In case that, the average value is depending on other certain categorical values, So it is recommended to calculate each mean for each unique categorical value

### Step#1: Calculate the average value per categorical feature

In Omar's run (the script at the top): one global mean gives an error (RMSE) of `155.0`, the mean per type `57.5`.
```python
# Calculate the average value for feature numeical_col 'A' based on each categorical_col unique value 'B'.
fill_value = (
    df.groupby('B')
    .agg({'A':'mean'})
    # In case, it's required to have integer values only
    .round()
    # Convert the dataframe into dictionary with list values
    .T.to_dict('list')
)

display(fill_value)
```

The output should be like:
```python
{'Apartment': [965.0],
 'Cabin': [688.0],
 'Chalet': [1207.0],
 'Clinic': [1159.0],
 'Duplex': [1127.0],
 'Family House': [228.0],
 'Office': [1121.0],
 'Penthouse': [989.0],
 'Retail': [1023.0],
 'Serviced Apartment': [823.0],
 'Studio': [887.0],
 'Townhouse': [1201.0],
 'Twinhouse': [1151.0],
 'Villa': [1093.0]}
```

### Step#2: Impute the missing values based on that dictionary

> [!NOTE]
> The lookup `fill_value.get(x)[0]` fails with a `TypeError` for any row whose category has no known value at all, or whose category is itself missing: `.get` returns `None`, and `None[0]` is an error. The `groupby` also leaves out rows with a missing category. The original code is kept as written.
```python
# fill the gaps in A with the mean of that row's own category
df['A'] = (
    df.A
    # for every row, look up the mean of its category in B (the first item of the list)
    .fillna(
        df.B.apply(lambda x: fill_value.get(x)[0])
        )
)
```

## Never again

- Never fill a column with one mean without checking what explains it. A category column usually does.
- Never trust a per-group mean from a group with two or three known rows; fall back to the global mean for those.
- Never impute before the train-test split using the whole table: the means must come from the training rows only.

**Next:** when the value depends on several columns at once, see [regression imputing](/fields/tabular-data/data-processing/handling-missing-data/regression-imputing.md).

## 📜 The Scroll (keep this)

```text
global mean     fillna(df.A.mean()); fast, shrinks the spread, ignores groups
group mean      groupby(B).A.mean() as a dictionary, then fillna with the lookup
in the script   RMSE 155.0 (global) vs 57.5 (per type); std 139.5 vs 154.4 (truth 156.4)
watch out       categories with no known value; fit the means on training rows only
```

**Takeaway:** the group often explains the value. Average inside it.

<!-- related-block -->
<div class="see-also">

**See also**

- [Predicting the Gaps, and Making the Data Too Tidy](/fields/tabular-data/data-processing/handling-missing-data/regression-imputing.md) — How to fill missing values by predicting them with a regression model built on the other features.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Predicting the Gaps, and Making the Data Too Tidy](/fields/tabular-data/data-processing/handling-missing-data/regression-imputing.md) — How to fill missing values by predicting them with a regression model built on the other features.
- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.
- [The Missing Values That Were Typed as Zeros](/fields/tabular-data/data-processing/handling-missing-data/determine-missing-values.md) — How to find missing data that is hidden as zeros instead of NaN, using the Pima Indians Diabetes dataset, and how to visualize missing values with missingno.

</div>
