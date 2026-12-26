
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-eda/">Data EDA</a> / <a href="#/fields/tabular-data/data-eda/correlation/">Correlation</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/data-eda/correlation/extreme-correlation">📍 Find in the palace</a></nav>

# The Feature That Looked Useless and the One That Looked Redundant

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 7 min read · Updated 15 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Two Columns That Said the Same Thing](/fields/tabular-data/data-eda/correlation/detect-multicollinearity.md)

</div>


> **Part of [data EDA](/fields/tabular-data/data-eda/README.md).** Two rules of thumb: drop a feature that duplicates another, drop a feature that correlates with nothing. By the end you will know when each rule is safe and when it deletes the thing that mattered. Tariq and his house prices are invented (the same Tariq as in the page before). The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Tariq tries to clean his feature list

Tariq has five features and two rules from a blog: drop one of any pair above `0.8`, and drop the ones with no correlation to anything. He tests the two rules on held-out rows. The first rule costs him nothing. The second removes a pair that only works together.

<details class="callout note hint">
<summary>Quick hint: What is an interaction?</summary>

Two features that matter only in combination: `a` alone says nothing about the target, `b` alone says nothing, but their product (`a * b`) predicts it. A correlation between one feature and the target cannot see that.

</details>

```python
import numpy as np                              # arrays and random numbers

rng = np.random.default_rng(35)                 # seeded: every run matches
n = 4000                                        # rows, half train, half test
area = rng.normal(0, 1, n)                      # standardised area
rooms = area + rng.normal(0, 0.15, n)           # a near-copy of area
a = rng.choice([-1.0, 1.0], n)                  # two features that matter
b = rng.choice([-1.0, 1.0], n)                  # only together (a times b)
y = 3 * area + 2 * a * b + rng.normal(0, 0.5, n)   # the target
tr, te = slice(0, n // 2), slice(n // 2, n)     # train rows, test rows


def r2(cols):                                   # test R2 with these columns
    A = np.column_stack([np.ones(n)] + cols)    # design matrix + intercept
    w = np.linalg.lstsq(A[tr], y[tr], rcond=None)[0]   # fit on train rows
    err = y[te] - A[te] @ w                     # errors on the test rows
    return 1 - np.sum(err ** 2) / np.sum((y[te] - y[te].mean()) ** 2)


print("corr(a, y) =", round(float(np.corrcoef(a, y)[0, 1]), 2),
      " corr(b, y) =", round(float(np.corrcoef(b, y)[0, 1]), 2))  # near 0
print(f"all features:         {r2([area, rooms, a, b, a * b]):.2f}")  # + a*b
print(f"drop rooms (high):    {r2([area, a, b, a * b]):.2f}")  # a copy: no loss
print(f"drop a, b, a*b (low): {r2([area, rooms]):.2f}")  # the pair is lost
```

```text
corr(a, y) = 0.01  corr(b, y) = -0.02
all features:         0.98
drop rooms (high):    0.98
drop a, b, a*b (low): 0.68
```

With everything in, the test R² is `0.98`. Dropping `rooms`, the near-copy of `area`, changes nothing (`0.98`): redundancy is safe to remove. The features `a` and `b` show a correlation of about `0` with the target (`0.01` and `-0.02`) and still carry a lot: without them (and without the product) the score falls to `0.68`.

> **Takeaway:** drop a duplicate freely, and drop a low-correlation feature only after you have tested the model without it. Low correlation says no straight-line link, not no link.

<details class="callout tip hint ari">
<summary>Ari's rule: a score decides, a correlation only suggests</summary>

Before you delete a feature, refit without it and compare on held-out rows. The deletion is justified by the score, not by the number in the matrix.

</details>

## Should we remove features with __high__ correlation between each other?

Removing features with high correlation to each other, also known as multicollinearity (a statistical concept where several independent variables in a model are correlated), can be beneficial in certain cases. Here are a few points to consider when deciding whether to remove highly correlated features from the model:

  1- __Improved Model Interpretability__: Highly correlated features can introduce redundancy and make it challenging to interpret the individual impact of each feature on the target variable. Removing correlated features can help in simplifying the model and improving interpretability.

  2- __Enhanced Model Stability__: Multicollinearity can lead to instability in the model's coefficients and predictions. Removing highly correlated features can help in stabilizing the model and reducing the variability in the results.

  3- __Mitigating Overfitting__: Highly correlated features can contribute to overfitting, where the model becomes too complex and performs well on the training data but fails to generalize to new data. Removing correlated features can help prevent overfitting and improve the model's generalization capability.

In Tariq's second script: dropping `rooms`, the near-copy of `area` (correlation `0.95`), leaves the test R² at `0.98`, the same as with everything. The column was redundant.

However, it's important to note that removing features solely based on correlation should be done carefully, considering the specific context and the overall performance of the model. Some considerations include:

- __Domain Knowledge__: Consider the domain expertise and prior knowledge about the features. Features that are known to have a strong relationship with the target variable may be retained even if they are correlated with other features.

- __Impact on Model Performance__: Assess the impact of removing correlated features on the model's performance metrics. Removing a correlated feature may or may not improve the model's performance, and it is essential to evaluate the model's performance with and without the correlated features.

- __Retaining Important Information__: Highly correlated features might still contain unique information that contributes to the target variable prediction. Removing such features may result in loss of valuable information. Therefore, it's crucial to carefully evaluate the trade-off between reducing multicollinearity and retaining important information.

In summary, removing highly correlated features can be beneficial in certain scenarios to improve model interpretability, stability, and mitigate overfitting. However, the decision should be based on careful consideration of domain knowledge, model performance, and the trade-off between reducing multicollinearity and retaining valuable information.

## Should we remove features with __low__ correlation between each other?

Removing features with low correlation to each other, also known as low inter-feature correlation, can be considered in certain cases. Here are a few points to consider when deciding whether to remove features with low correlation from the model:

 1- __Feature Relevance__: Low inter-feature correlation could indicate that a particular feature has minimal influence on the target variable. Removing such features can help simplify the model by focusing on the most informative features.

 2- __Dimensionality Reduction__: Eliminating features with low correlation can reduce the dimensionality of the dataset, making the model more manageable and potentially improving computational efficiency.

 3- __Enhanced Model Interpretability__: By removing features with low correlation, the model becomes more interpretable as it focuses on the most influential features. It becomes easier to understand the relationship between these important features and the target variable.

 4- __Avoiding Noise__: Low correlated features may introduce noise to the model and potentially impact its performance. By removing these features, the model can focus on more reliable and informative predictors.

In Tariq's second script: the features `a` and `b` each have a correlation of about `0` with the target (`0.01` and `-0.02`), and together they drive it (through `a * b`). Dropping them, and the product, drops the test R² from `0.98` to `0.68`.

However, it's essential to consider the following points before removing features with low correlation:

- __Domain Knowledge__: Consider the domain expertise and prior knowledge about the features. Features that are known to be relevant and have theoretical significance in the context of the problem should be retained, even if they have low correlation with other features.

- __Model Performance__: Evaluate the impact of removing low correlated features on the model's performance metrics, such as accuracy, precision, recall, or any other relevant metrics. Removing a feature with low correlation may or may not impact the model's performance significantly.

- __Interaction Effects__: Even though individual features may have low correlation, they might still contribute to interactions with other features, leading to a significant impact on the target variable. In such cases, removing low correlated features might result in the loss of important interactions.

- __Future Predictive Power__: Features with low correlation in the current dataset might have predictive power when combined with other datasets or in future scenarios. It's important to consider the potential utility of these features in future analyses.

In summary, removing features with low correlation can be considered to simplify the model, enhance interpretability, and potentially improve performance. However, it's crucial to balance this decision with domain knowledge, model performance evaluation, consideration of interaction effects, and potential future utility of the features.

## Never again

- Never drop a feature for low correlation with the target and call it feature selection without refitting and comparing.
- Never drop both members of a highly correlated pair: keep the one you can explain or collect more cheaply.
- Never decide from the matrix alone: domain knowledge comes first, as the page says.

**Next:** how to find the pairs in the first place, in [detect multicollinearity](/fields/tabular-data/data-eda/correlation/detect-multicollinearity.md).

## 📜 The Scroll (keep this)

```text
high correlation   a near-copy; drop one of the pair; test R2 unchanged (0.98 vs 0.98)
low correlation    no straight-line link, not no link; interactions hide here
test in script     dropping a, b and a*b: 0.98 -> 0.68
rule               refit without it, compare on held-out rows, then decide
```

**Takeaway:** a duplicate is cheap to remove and a quiet feature can be expensive to remove. Test both.

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Four Columns, Four Verdicts](/fields/tabular-data/data-eda/feature-analysis.md) — What a single feature tells you about your data, from constant and binary columns to uniform and near-uniform distributions, and what to do about each.
- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.
- [Two Columns That Said the Same Thing](/fields/tabular-data/data-eda/correlation/detect-multicollinearity.md) — How to measure correlation between numeric features with a correlation matrix and show it as a heatmap, to spot multicollinearity.

</div>
