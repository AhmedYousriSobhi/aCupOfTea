
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-eda/">Data EDA</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/data-eda/feature-analysis">📍 Find in the palace</a></nav>

# Four Columns, Four Verdicts

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 11 min read · Updated 15 Dec 2026</div>


> **Part of [exploratory data analysis](/fields/tabular-data/data-eda/README.md).** Before you build a model, look at each column on its own: how many different values it takes, how they are spread, and whether it moves with the thing you predict. By the end you'll know what to do with a constant column, a yes/no column, an evenly spread column and an almost-evenly spread one. Reema and her customer table are invented. The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Reema's first look

Reema has a table of 2000 customers and wants to predict who will leave (`churn`, 1 means the customer left). Before touching a model, she profiles four columns: `region` (a code), `has_card` (0 or 1), `weekday` (the day of the week they signed up, 0 to 6) and `digit` (a random-looking digit, 0 to 9).

<details class="callout note hint">
<summary>Quick hint: What is information gain?</summary>

How much a column reduces your uncertainty about the target. If knowing the column's value tells you nothing, the gain is zero. The unit here is bits, and bigger means more useful.

</details>

For each column the script prints how many different values it takes, its variance, and its information gain about `churn`:

```python
import numpy as np                    # arrays and counting

rng = np.random.default_rng(21)       # seeded: every run matches
n = 2000                              # 2000 customers
has_card = rng.integers(0, 2, n)      # binary: 0 or 1, half and half
weekday = rng.integers(0, 7, n)       # signup day, 0..6, evenly spread
digit = rng.integers(0, 10, n)        # a random-looking digit, 0..9
region = np.ones(n, dtype=int)        # the same value on every row
p = 0.45 - 0.30 * has_card + 0.03 * (weekday >= 5)  # card matters most
churn = (rng.random(n) < p).astype(int)  # target: 1 = customer left


def entropy(y):                       # uncertainty of the target, bits
    q = np.bincount(y, minlength=2) / len(y)  # share of 0s and 1s
    q = q[q > 0]                      # skip empty classes (log of 0)
    return -np.sum(q * np.log2(q))    # Shannon entropy


def info_gain(col, y):                # uncertainty removed by col
    left = entropy(y)                 # uncertainty before looking
    for v in np.unique(col):          # split rows by each value
        part = y[col == v]            # target of rows with value v
        left -= len(part) / len(y) * entropy(part)  # weighted uncertainty after
    return left                       # what the column told us


print("column     values  variance  info gain (bits)")  # header
for name, col in [("region", region), ("has_card", has_card),
                  ("weekday", weekday), ("digit", digit)]:  # one row each
    print(f"{name:<9}  {len(np.unique(col)):6}  {col.var():8.2f}  "
          f"{info_gain(col, churn):16.4f}")  # profile of this column
print("churn rate overall:", round(churn.mean(), 3))  # base rate
```

```text
column     values  variance  info gain (bits)
region          1      0.00            0.0000
has_card        2      0.25            0.0774
weekday         7      4.03            0.0017
digit          10      8.36            0.0035
churn rate overall: 0.296
```

Read it by rows. `region` takes one value and tells her nothing: `0.0000`. `has_card` takes two and has the largest gain by far: `0.0774`. `weekday` and `digit` are both spread evenly across their range, and both gains are tiny, `0.0017` and `0.0035`.

Look at those last two closely. The digit is pure noise, and the weekday really does move churn a little (weekend signups leave slightly more often). Yet the noise column scores higher. On 2000 rows, a tiny real effect and no effect at all look the same.

> **Takeaway:** a column's profile (how many values, how spread out, how much it tells you about the target) sorts it quickly. The four sections below are the four profiles Reema met.

<details class="callout tip hint ari">
<summary>Ari's rule: a tiny score is not proof of a useless column</summary>

On a sample, even a column of pure noise gets a small positive score, and a weak real signal can score lower than the noise. Treat near-zero gains as "can't tell yet", and check with more rows, a plot against the target, or a domain expert.

</details>

## The column that never changed

In Reema's table: `region`, one value, variance `0.00`, information gain `0.0000`.

If a column in your dataset contains only a single value throughout, it can provide some insights, although they may be limited. Here's how you can describe the insights from such a column:

|Insight|Description|
|--|--|
| Constant Value| The column represents a constant or uniform value for all data points in the dataset. |
| Lack of Variability| Since the column has no variability, it doesn't contribute to any differentiation among data points. In other words, this column doesn't provide any distinguishing information within the dataset. |
|Data Quality Check| It's essential to verify the accuracy and reliability of the data source. A constant column could be an indication of data quality issues, such as missing or incorrect data. |
|Irrelevance| In most cases, a column with a single constant value is not useful for analysis or modeling, as it doesn't contain any meaningful information about the underlying data distribution or relationships. |
|Data Cleansing| Depending on the context and the specific column, you may consider removing it from your dataset during the data cleansing or preprocessing phase if it doesn't add value to your analysis. |
|Metadata| Sometimes, a constant column may hold metadata or a default value that has a specific meaning in the context of the dataset. Be sure to consult the dataset documentation or data source to understand its purpose. |

In summary, a column with a single constant value may not provide substantial insights for analysis and modeling and is often considered irrelevant. It's essential to assess the context and potential data quality issues when encountering such columns in your dataset.

## Two values, and one of them matters

In Reema's table: `has_card`, two values, variance `0.25`, information gain `0.0774`, the best column of the four.

When a dataset contains binary features with values of 0 and 1, it typically indicates that these features represent binary or categorical variables. Here are some insights and considerations for such binary features:

|Insight|Description|
|--|--|
| Binary Representation| These features represent two distinct states or categories, often denoted as 0 and 1. Each value has a specific meaning or interpretation within the context of the dataset. |
| Categorical Variables| Binary features are a form of categorical variables, where 0 and 1 represent two different categories or states of an attribute. For example, 0 could represent "No" and 1 could represent "Yes" for a yes/no question. |
| Boolean Logic| Binary features can often be interpreted using boolean logic. For instance, if a binary feature is "Has Credit Card" with values 0 and 1, you can interpret it as "Does Not Have Credit Card" (0) and "Has Credit Card" (1). |
| Predictive Power| Binary features can be useful in predictive modeling. For example, in a binary classification problem (e.g., spam detection), binary features might indicate the presence or absence of certain keywords in an email, which can be predictive of whether the email is spam or not. |
| Feature Importance| Binary features can have a significant impact on model outcomes. You can assess their importance using techniques like feature importance scores from decision trees or logistic regression coefficients. |
| Encoding| In machine learning, binary features may need to be one-hot encoded or converted to numerical values (0 and 1) to be used effectively in models that require numerical input. |
| Imbalanced Classes| If one of the binary classes is heavily imbalanced (i.e., one class has a significantly larger number of instances than the other), it can affect model performance. Techniques like resampling or using appropriate evaluation metrics may be necessary. |
| Exploratory Data Analysis| Visualizing binary features can help understand their distribution and their relationship with the target variable. For example, you might create bar plots to visualize the distribution of 0s and 1s in different categories. |
| Correlations| You can explore correlations between binary features and the target variable or between binary features themselves to uncover patterns or relationships. |
| Domain Knowledge| It's important to consider domain knowledge when interpreting binary features. The meaning of 0 and 1 can vary depending on the context of the data. |

In summary, binary features in a dataset represent categorical variables with two distinct categories. They can be valuable for predictive modeling and data analysis, and their interpretation depends on the specific context and problem you are working on.

## Every value equally likely

In Reema's table: `digit`, ten values, variance `8.36`, information gain `0.0035`, and `weekday` is spread the same way.

When a feature exhibits a uniform distribution, it means that its values are evenly spread across its entire range, and there is no significant skew or concentration of data points in any specific region. Here are some analysis insights and considerations for a feature with a uniform distribution:

|Insight|Description|
|--|--|
| Lack of Bias| A uniform distribution suggests that there is no bias or preference for specific values within the feature. All values are equally likely. |
| Predictive Power| In some cases, a feature with a uniform distribution may not provide strong predictive power on its own because it doesn't differentiate between data points effectively. However, it can still be useful when combined with other features in a predictive model. |
| Independence| If a feature with a uniform distribution is independent of the target variable, it may not be a strong predictor. However, it's important to assess its relationship with the target variable through statistical tests or visualizations. |
| Data Quality Check| A uniform distribution could be an indication of data quality if you expect the feature to have more variation. It's essential to verify that the data collection process is working as intended. |
| Normalization| In some machine learning algorithms, having features with a uniform distribution can be beneficial because it ensures that no feature dominates the others due to extreme values. It can help in achieving better convergence during training. |
| Visualization| Visualizing the uniform distribution can help confirm that the data follows a uniform pattern. You can create histograms or density plots to visualize the distribution. |
| Randomness| In certain contexts, a uniform distribution may indicate randomness or an equal likelihood of occurrence, which can be relevant for simulations or random processes. |
| Sampling| If the data was generated through a random or uniform sampling process, the uniform distribution may be expected and might not require further analysis. |
| Domain Knowledge| Consider the domain and the specific problem you are working on. In some cases, a uniform distribution may be expected and even desired. |

In summary, a uniform distribution in a feature suggests that all values are equally likely, and it may have varying degrees of usefulness depending on the context and its relationship with the target variable. Further analysis is often required to determine its significance and impact on the overall analysis or modeling task.

## Almost uniform, but not perfectly

In Reema's table: `weekday`, seven values, variance `4.03`, information gain `0.0017`: close to evenly spread, with one small real effect hidden in it.

When a feature exhibits an almost uniform distribution but is not perfectly uniform, it can provide some valuable insights during data analysis. Here are several analysis insights you can draw from such a feature:

|Insight|Description|
|--|--|
| Lack of Discriminatory Power| The feature may not provide strong discriminatory power for predicting or explaining the target variable. Its values are distributed relatively evenly across categories or classes, indicating that it doesn't strongly differentiate between them. |
| Low Information Gain| In classification tasks, a feature with an almost uniform distribution is likely to have low information gain. Information gain measures the reduction in uncertainty about the target variable when you know the value of the feature. |
| Potential Noise or Randomness| The feature's distribution might suggest that it contains noise or randomness, especially if there's no clear pattern or trend in its values concerning the target variable. |
| Reduced Feature Importance| Machine learning models might assign lower importance to features with almost uniform distributions, as they may not contribute significantly to predictive performance. |
| Data Quality Check| Investigate whether the nearly uniform distribution is due to data quality issues, such as missing values or measurement errors. Ensure that the data is accurate and complete. |
| Feature Engineering| Consider transforming or combining the feature with other related variables to create more informative features. This process might improve its predictive power. |
| Interactions| Explore potential interactions between this feature and other features. Even if the feature itself is not highly informative, it might interact with other features to reveal more about the target variable. |
| Visualization| Visualize the distribution of this feature in relation to the target variable. Although the feature might not be individually informative, it could show variations in its distribution within different target variable categories when visualized. |
| Domain Knowledge| Consult domain experts to determine whether the feature's distribution aligns with what is expected based on prior knowledge. They might provide insights into why the distribution is the way it is. |
| Subsampling| If the feature's distribution is almost uniform but not perfectly so, subsampling or data augmentation techniques can help balance the dataset and improve model performance. |

In summary, a feature with an almost uniform distribution suggests that it may have limited discriminatory power on its own. However, it's essential to consider it in the broader context of the dataset and explore potential interactions and transformations to maximize its usefulness in data analysis and modeling. Additionally, understanding the domain and the data collection process is crucial for interpreting such features effectively.

## Never again

- Never drop a column for a small score alone. Check it against the target with a plot or a test first.
- Never keep a column you have not looked at. A constant column carries no information, so check whether it is a data problem or just metadata.
- Never read a feature importance from a small sample as a ranking. A noise column can outscore a weak real one.
- Never forget the encoding: a yes/no column may need one-hot or 0/1 before a model can use it.

**Next:** two columns that tell the same story are a problem of their own: [extreme correlation](/fields/tabular-data/data-eda/correlation/extreme-correlation.md).

## 📜 The Scroll (keep this)

```text
constant        one value, no variance: usually remove; check data quality and metadata first
binary          two states, treat as categorical; check imbalance, encoding, importance
uniform         all values equally likely: no bias, usually weak alone; check independence from target
almost uniform  low information gain, maybe noise; look for interactions, transformations, domain hints
always          plot against the target, check data quality, ask a domain expert
```

**Takeaway:** profile each column alone first. The profile tells you what to check, not what to delete.

<!-- related-block -->
<div class="see-also">

**See also**

- [Feature Cross: Hand the Model the Combination](/fields/design-patterns/feature-cross/README.md) — The Feature Cross pattern: join categorical features into one combined feature so a model can learn their interaction faster, even a simple linear one.
- [One Metric in Twenty Was "Significant"](/fields/tabular-data/concept-in-machine-learning/data-eda-analysis.md) — The machine learning workflow, how data gets messy, and how to handle missing values and outliers, run EDA, transform features, select variables, and tell correlation from causation.
- [Samples, Data Types and Tables: Who You Asked, What Kind of Column, How to Count It](/fields/data-science/probability-statistics/describing-data/samples-data-types-and-tables.md) — A sample speaks for a crowd only if you chose it fairly. The kind of column decides which arithmetic is allowed, and a frequency table counts it without losing the shape, if the drawers touch.
- [Should You Delete the Outliers?](/fields/tabular-data/data-processing/handling-outliers/README.md) — A checklist of factors to weigh before deleting outliers in a customer segmentation task, since the answer depends on context.
- [Thirty Columns, Six Real Ones](/fields/tabular-data/data-feature-engineering/pca.md) — When to use PCA, how to choose the number of components, how to read explained variance, and how PCA compares with kernel PCA.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.
- [Thirty Columns, Six Real Ones](/fields/tabular-data/data-feature-engineering/pca.md) — When to use PCA, how to choose the number of components, how to read explained variance, and how PCA compares with kernel PCA.

</div>
