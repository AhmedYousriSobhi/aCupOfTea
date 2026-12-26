
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-eda/">Data EDA</a> / <a href="#/fields/tabular-data/data-eda/correlation/">Correlation</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/data-eda/correlation/detect-multicollinearity">📍 Find in the palace</a></nav>

# Two Columns That Said the Same Thing

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 5 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [The Feature That Looked Useless and the One That Looked Redundant](/fields/tabular-data/data-eda/correlation/extreme-correlation.md)

</div>


> **Part of [data EDA](/fields/tabular-data/data-eda/README.md).** Two features that carry the same information can break a linear model without a single error message. By the end you will know how to find them with a correlation matrix, and what they do to a model if you leave them in. Tariq and his house prices are invented. The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Tariq's two nearly identical columns

Tariq models house prices from the area, the number of rooms and the age. Every time he refits on a slightly different sample, the coefficient of `rooms` jumps around, once even negative, while the model's predictions stay fine. The reason is that rooms are almost a function of the area: a model cannot tell which of the two deserves the credit.

<details class="callout note hint">
<summary>Quick hint: What is multicollinearity?</summary>

Two or more input features that move together so closely that one can be predicted from the others. The model still predicts well, but the share of credit between the features becomes unstable.

</details>

```python
import numpy as np                              # arrays and random numbers

rng = np.random.default_rng(34)                 # seeded: every run matches
n = 300                                         # rows
area = rng.normal(100, 20, n)                   # house area in square metres
rooms = area / 25 + rng.normal(0, 0.25, n)      # rooms: almost the same info
age = rng.normal(30, 10, n)                     # an unrelated feature
price = 3 * area + 2 * rooms * 10 - age + rng.normal(0, 30, n)   # the target
names = ["area", "rooms", "age", "price"]       # column names
X = np.column_stack([area, rooms, age, price])  # one table
corr = np.corrcoef(X, rowvar=False)             # step 1: correlation matrix

pairs = [(names[i], names[j], corr[i, j])       # step 3: one row per pair,
         for i in range(4) for j in range(i + 1, 4)]  # upper triangle only
pairs.sort(key=lambda p: -abs(p[2]))            # sort by absolute value
print("feature1 feature2 correlation")          # header
for a, b, c in pairs:                           # print every pair
    flag = "  <- above 0.8" if abs(c) > 0.8 else ""   # step 5: threshold
    print(f"{a:<8} {b:<8} {c:11.2f}{flag}")     # the row and the flag

coef = []                                       # coefficients per resample
for _ in range(200):                            # 200 bootstrap resamples
    i = rng.integers(0, n, n)                   # rows drawn with replacement
    A = np.column_stack([np.ones(n), area[i], rooms[i], age[i]])  # + intercept
    coef.append(np.linalg.lstsq(A, price[i], rcond=None)[0])   # least squares
coef = np.array(coef)                           # shape (200, 4)
print("coefficient spread over 200 resamples (std):")   # stability
for k, name in enumerate(["intercept", "area", "rooms", "age"]):
    print(f"  {name:<9} {coef[:, k].std():6.2f}")   # rooms and area swing
```

```text
feature1 feature2 correlation
area     rooms           0.95  <- above 0.8
area     price           0.91  <- above 0.8
rooms    price           0.89  <- above 0.8
age      price          -0.11
area     age            -0.03
rooms    age            -0.02
coefficient spread over 200 resamples (std):
  intercept  14.11
  area        0.31
  rooms       7.49
  age         0.19
```

The first table is the five steps of the page below, in miniature: correlations, sorted by size, and the ones above `0.8` flagged. `area` and `rooms` (`0.95`) are the pair to worry about. The second part is why: over 200 resamples of the same data, the coefficient of `area` moves by `0.31` (standard deviation) and the one of `rooms` by `7.49`, against `0.19` for the unrelated `age`. The collinear pair splits the credit differently each time.

> **Takeaway:** a high correlation between two features is a warning about the coefficients, not about the predictions. Find the pairs first, then decide whether to drop, combine or keep.

<details class="callout tip hint ari">
<summary>Ari's rule: look at the pairs, not at the whole heatmap</summary>

A heatmap of 40 features is a wall. Sort the pairs by absolute correlation and read the top of that list.

</details>

## How to detect correlation between features?
1. Correlation is measured between numeric features only.
   - Starting with calculating the correlation metric between numeric features
     ```python
     # correlation of every numeric column with every other one (a square table)
     corr_matrix = df.select_dtypes('number').corr()
     ```

2. Secondly, visualizing the metric using heatmap
    ```python
    # create an empty 10 x 8 inch plot and keep its axes
    _, ax = plt.subplots(figsize =(10,8)) 
    # draw the table as coloured cells, thin lines between them
    sns.heatmap(corr_matrix,ax = ax, linewidths = 0.1)
    # add the title
    plt.title('Features Correlation')
    # save the picture to a file
    plt.savefig('../report/plots/correlation.jpg')
    # show it on screen
    plt.show()
    ```
    ![Correlation_metric](https://vitalflux.com/wp-content/uploads/2020/09/Screenshot-2020-09-29-at-11.19.40-AM.png)

   - Heatmap is not very easily to be visualized, So for better interpreting, we will jump to third step.

In Tariq's run (the script at the top): `area` and `rooms` correlate at `0.95`, and each correlates with `price` at `0.91` and `0.89`; `age` is the quiet one (`-0.11` with `price`, about `0` with the others).

3. Thirdly, Calculating the correlation between each feature and all the other features.
    ```python
    # Simplify by emptying all the data below the diagonal
    # np.tril_indices_from will return the indecies diagonal and below (lower triangle)
    tril_index = np.tril_indices_from(corr_matrix)

    # Make the unused values NaNs
    for coord in zip(*tril_index):
        corr_matrix.iloc[coord[0], coord[1]] = np.NaN

    # Stack the data and convert to a dataframe
    corr_values = (corr_matrix
                  .stack()
                  .to_frame()
                  .reset_index()
                  .rename(columns={'level_0':'feature1',
                                    'level_1':'feature2',
                                    0:'correlation'}))

    # Get the absolute values for sorting
    corr_values['abs_correlation'] = corr_values.correlation.abs()
    ```

   - This will output a dataframe, containing each feature and its correlation coefficient with other features.

      |feature1|feature2|correlation|abs_correlation|
      |--|--|--|--|
      |f1|f2|-0.52|0.52|
      |f1|f3|0.89|0.89|
      |f2|f3|-0.023|0.023|

4. Fourthly, Ploting a histplot to get an overview of the features correlation.
    ```python
    # histogram of the absolute correlations in 50 bars
    ax = corr_values.abs_correlation.hist(bins=50, figsize=(12, 8))
    # label the two axes
    ax.set(xlabel='Absolute Correlation', ylabel='Frequency')
    ```

In Tariq's run, step 5 prints three pairs above `0.8`: `area`-`rooms`, `area`-`price` and `rooms`-`price`. Only the first is a problem between two features; the other two are features that predict the target, which is what you want.

5. Lastly, Check which of the featueres has a correlation above certain threshold like 0.8
    ```python
    # pairs sorted from the highest correlation, keeping only those above 0.8 in absolute value
    corr_values.sort_values('correlation', ascending=False).query('abs_correlation>0.8')
    ```

> [!NOTE]
> The code in step 3 writes `np.NaN`. NumPy 2.0 removed that spelling: on NumPy 2.5.5 it raises `AttributeError`, and only `np.nan` works. The original code is kept as written.

## Never again

- Never read multicollinearity off the predictions: they stay good. Read it from the coefficients and the correlation pairs.
- Never drop a feature just because it correlates with the target above 0.8: that is the feature you wanted.
- Never run the correlation on the whole table and call it done: it covers numeric columns only, and categorical ones need another check.

**Next:** whether to drop the pair, in [extreme correlation](/fields/tabular-data/data-eda/correlation/extreme-correlation.md).

## 📜 The Scroll (keep this)

```text
step 1   corr_matrix = df.select_dtypes("number").corr()
step 2   heatmap (hard to read past 15 features)
step 3   keep the upper triangle, stack into pairs, sort by absolute value
step 4   histogram of the absolute values (an overview)
step 5   query abs_correlation > 0.8 (a threshold, not a law)
in the script   area-rooms 0.95; coefficient std: rooms 7.49 vs age 0.19
```

**Takeaway:** find the pairs first. A correlated pair makes coefficients unstable, not predictions bad.

<!-- related-block -->
<div class="see-also">

**See also**

- [Two Things Moving Together: Correlation and the Line](/fields/data-science/probability-statistics/inference/two-things-moving-together.md) — Correlation is the average product of paired z-scores, a number about straight-line togetherness only. The regression line is least squared walking applied to a line. Graph first, always.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Feature That Looked Useless and the One That Looked Redundant](/fields/tabular-data/data-eda/correlation/extreme-correlation.md) — Whether to remove features that are highly or lowly correlated with each other, with the benefits, the cautions and the factors to weigh before dropping any.
- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.

</div>
