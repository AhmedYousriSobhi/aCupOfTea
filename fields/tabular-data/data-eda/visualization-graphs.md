
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-eda/">Data EDA</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/data-eda/visualization-graphs">📍 Find in the palace</a></nav>

# What a Box Plot Told Hugo Before He Read a Single Number

<!-- related-block -->
<div class="reading-time">Beginner · Reference · 5 min read · Updated 15 Dec 2026</div>


> **Part of [data EDA](/fields/tabular-data/data-eda/README.md).** A box plot and an error bar each squeeze a column into a few marks. By the end you will know what each mark is made of, and that an error bar answers a different question than the box. Hugo and his shop baskets are invented. The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Hugo's basket values

Hugo plots the basket value of 302 orders. The box sits low, one arm is twice as long as the other, and a few dots float far above. Before any statistics he already knows: the data is skewed, there are outliers, and the mean will lie. He then draws error bars for two groups and learns what they do and do not say.

<details class="callout note hint">
<summary>Quick hint: Where do the whiskers end?</summary>

At the furthest point that is still within 1.5 times the IQR beyond the box. Points past that are drawn as dots. That is the common rule; some tools use other rules.

</details>

```python
import numpy as np                              # arrays and random numbers

rng = np.random.default_rng(36)                 # seeded: every run matches
spend = np.concatenate([rng.lognormal(5.0, 0.6, 300),   # a skewed column,
                        [2400.0, 3100.0]])      # plus two huge baskets
q1, med, q3 = np.percentile(spend, [25, 50, 75])   # the box: quartiles
iqr = q3 - q1                                   # the box length: spread
lo_fence, hi_fence = q1 - 1.5 * iqr, q3 + 1.5 * iqr   # whisker limits
inside = spend[(spend >= lo_fence) & (spend <= hi_fence)]   # points in range
print(f"Q1 {q1:.0f}  median {med:.0f}  Q3 {q3:.0f}  IQR {iqr:.0f}")   # box
print(f"whiskers {inside.min():.0f} to {inside.max():.0f}")   # whisker ends
print("above the top whisker:", int((spend > hi_fence).sum()),   # outliers
      " below the bottom whisker:", int((spend < lo_fence).sum()))
print(f"upper arm {q3 - med:.0f} vs lower arm {med - q1:.0f}")   # skew clue

for name, g in [("small group", rng.normal(100, 30, 25)),   # 25 rows
                ("big group", rng.normal(100, 30, 2500))]:  # 2500 rows
    se = g.std(ddof=1) / np.sqrt(len(g))        # standard error of the mean
    print(f"{name:<12} mean {g.mean():6.1f}  95% bar +/- {1.96 * se:4.1f}")
```

```text
Q1 103  median 146  Q3 236  IQR 133
whiskers 35 to 401
above the top whisker: 7  below the bottom whisker: 0
upper arm 90 vs lower arm 43
small group  mean  102.3  95% bar +/- 10.3
big group    mean   99.7  95% bar +/-  1.2
```

Each printed line is a mark on the plot: `Q1 103`, `median 146` and `Q3 236` are the box; `35 to 401` are the whiskers; `7` dots lie above. The upper arm (`90`) is twice the lower (`43`), the skew you can see at a glance. The last two lines are the error bars: both groups average about `100`, but the group of 25 gets a bar of `±10.3` and the group of 2500 gets `±1.2`.

> **Takeaway:** the box shows where the data is. The error bar shows how well we know its average. Read them as two different questions.

<details class="callout tip hint ari">
<summary>Ari's rule: say what the bar is made of</summary>

An error bar can be a standard deviation, a standard error or a 95% interval. Write which one in the caption, or nobody can read it.

</details>

## Insights in Box Plot
Boxplots are a valuable tool for visualizing and interpreting the distribution of data. They provide several insights about a dataset:

|Insight|Description|
|--|--|
| Central Tendency| You can quickly identify the median (or second quartile, Q2) of the data, which represents the middle value when the data is sorted. It's the point where half of the data lies above and half below. |
| Spread or Variability| The interquartile range (IQR), represented by the length of the box, shows the spread of the middle 50% of the data. A larger IQR indicates greater variability within that range. |
| Skewness| Boxplots can reveal the skewness of the data distribution. If one whisker is longer than the other, it suggests that the data is positively or negatively skewed, depending on which whisker is longer. |
| Outliers| Individual points plotted beyond the whiskers are potential outliers. They can be identified visually and may require further investigation as they may indicate data anomalies or errors. |
| Comparison| Boxplots are excellent for comparing distributions between different groups or categories within a dataset. You can identify differences in central tendency, spread, or the presence of outliers between groups. |
| Symmetry| In symmetric boxplots, the median line is roughly centered within the box, indicating a symmetric distribution. In asymmetric (skewed) boxplots, the median may not be centered, suggesting an asymmetric distribution. |
| Data Dispersion| The length of the whiskers gives you an idea of how dispersed the data is. Longer whiskers indicate a larger range of data values. |
| Identifying Potential Data Issues| Unusual patterns in boxplots, such as extremely long whiskers or many outliers, can signal potential data quality issues or the need for further investigation. |

In Hugo's run (the script at the top): the box runs from `103` (Q1) to `236` (Q3) with the median at `146`, so the IQR is `133`; the upper arm of the box is `90` against `43` below, and `7` points sit above the top whisker.

Overall, boxplots are valuable for gaining a quick understanding of the distribution of data, especially when dealing with multiple groups or categories. They provide a visual summary of key statistics and help you identify patterns and potential data anomalies.

## Error Bars in Bar Plot
![Grouped bar chart of spending per product category by education level, wines highest](images/visualization-graphs-01.webp ':size=967x639')

Error Bars [Vertical black lines] are graphical representation of the variability of data an used on graphs to indicate the error or uncertainty in a reported measurements. So they are set to 95% of error.
In Hugo's run: the same average of about `100` has a 95% bar of `±10.3` with 25 rows and `±1.2` with 2500 rows. The bar measures how sure we are of the average, not how spread the data is.


## Never again

- Never read a box plot without checking the scale and how many points are behind each box.
- Never call a dot an error: it is a point worth a look, not a point to delete.
- Never put error bars on a plot without saying what they are (standard deviation, standard error or 95% interval).

**Next:** how to describe a column in numbers, in [spread and position](/fields/data-science/probability-statistics/describing-data/spread-and-position.md).

## 📜 The Scroll (keep this)

```text
box          Q1 to Q3; the line inside is the median; length = IQR
whiskers     last points within 1.5 x IQR; dots beyond are outliers
skew         uneven arms, median off-centre
error bar    mean +/- 1.96 x (std / sqrt(n)): shrinks with more rows (10.3 -> 1.2)
```

**Takeaway:** a box shows the data; a bar shows how sure we are of its average.

<!-- related-block -->
<div class="see-also">

**See also**

- [Spread and Position: Variance, n − 1, Percentiles, Z-Scores and the Box Plot](/fields/data-science/probability-statistics/describing-data/spread-and-position.md) — Mean, median and mode are three attitudes to how a long walk hurts; spread is the walking left over. A value then has a position only in its crowd: rank (percentile) or distance (z-score).
- [Summarise a Data Set: Which Number, Which Picture](/fields/data-science/probability-statistics/describing-data/quick-guide.md) — A cheat sheet for parts 1 to 6 - choose a sampling method, classify the data, pick the picture, pick the middle and the spread, and place one value in its crowd.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.

</div>
