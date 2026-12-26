
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-evaluation/">Data Evaluation</a> / <a href="#/fields/tabular-data/data-evaluation/model-behavior/">Model Behavior</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/data-evaluation/model-behavior/bias-variance-trade-off">📍 Find in the palace</a></nav>

# The Model That Scored Zero Error and Failed in Production

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 12 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/model-evaluation">model-evaluation</a></div>


> **Part of [model behavior](/fields/tabular-data/data-evaluation/model-behavior/README.md).** A model can be wrong in two opposite ways, and the fixes pull in opposite directions. By the end you'll know which way yours is wrong, and what to do about it. Noor and her tea shop are invented. The numbers are real: one script, shown below, run on Python 3.14.4 and numpy 2.5.5.

## Noor's twelve months

Noor has twelve numbers: a tea shop's sales, one per month. They follow a smooth seasonal wave plus some random noise that no model could ever predict. She has to forecast the next months, so she fits three models of increasing flexibility: a straight line, a gentle curve, and a curve flexible enough to pass through every point.

<details class="callout note hint">
<summary>Quick hint: What is the "degree" of a curve?</summary>

The highest power of `x` in the formula. Degree 1 is a straight line. Degree 3 can bend twice. Degree 11 can bend up to ten times, which is enough to pass through all twelve points exactly.

</details>

She scores each model twice: on the twelve months it trained on, and on fresh months it has never seen. Then, because one lucky draw proves nothing, she repeats the whole thing with 300 different noisy versions of the same year. Here is the script, so you can run it too:

```python
import warnings                          # to silence a harmless warning
import numpy as np                       # numbers and curve fitting

warnings.simplefilter("ignore")          # polyfit warns on wild fits
rng = np.random.default_rng(7)           # seeded, so every run matches
truth = lambda x: np.sin(2 * np.pi * x)  # the hidden yearly wave
noise = 0.3                              # unpredictable part: 0.3**2 = 0.09
x = np.linspace(0, 1, 12)                # 12 months, scaled to 0..1
x_new = np.linspace(0, 1, 500)           # fresh months, never trained on

print("degree  train  new-data  answer  spread")   # the table header
for degree in [1, 3, 11]:                # line, gentle curve, wiggly curve
    train, new, answers = [], [], []     # one list per column to average
    for _ in range(300):                 # 300 different noisy years
        y = truth(x) + rng.normal(0, noise, x.size)  # this year's sales
        fit = np.polyfit(x, y, degree)   # fit a curve of this degree
        pred = np.polyval(fit, x)        # its predictions on trained months
        train.append(np.mean((pred - y) ** 2))  # error on trained months
        y_new = truth(x_new) + rng.normal(0, noise, x_new.size)  # new data
        pred_new = np.polyval(fit, x_new)  # predictions on fresh months
        new.append(np.mean((pred_new - y_new) ** 2))  # error on fresh months
        answers.append(np.polyval(fit, 0.25))  # its answer at x=0.25 (truth 1.00)
    print(f"{degree:>6}  {np.mean(train):5.3f}  {np.mean(new):8.3f}"  # row start
          f"  {np.mean(answers):6.2f}  {np.std(answers):6.2f}")      # avg, spread
```

And what it prints:

```text
degree  train  new-data  answer  spread
     1  0.332     0.316    0.36    0.11
     3  0.068     0.121    0.97    0.15
    11  0.000     3.267    1.01    0.41
```

The columns: `train` is the error on the twelve months the model trained on, and `new-data` the error on fresh months. `answer` is what the model predicts, on average, for `x = 0.25`, where the truth is `1.00`. `spread` is how much that prediction moves from one training set to the next.

Read it one row at a time. The noise alone puts a floor of about `0.09` on any error (`0.3` squared), so nothing can score below that on new data.

- **Degree 1, the straight line.** It scores `0.332` on the months it trained on and `0.316` on fresh ones. Bad in both places, and about equally bad. Asked about `x = 0.25`, where the truth is `1.00`, it answers `0.36` on average, and it gives nearly the same answer every time: the spread is only `0.11`. Wrong, but steady.
- **Degree 3.** `0.068` on training, `0.121` on fresh months, `0.97` at `x = 0.25`. Close to the floor and close to the truth.
- **Degree 11, the one that passes through every point.** Its training error is `0.000`. A perfect score. On fresh months the error is `3.267`, about 36 times the noise floor. Its answer at `x = 0.25` is `1.01` on average, which is right, but the spread is `0.41`: any single training set can send it far away.

Noor shipped the one with the perfect score. A month later, its forecasts were all over the chart.

> **Takeaway:** a perfect score on the data a model trained on tells you nothing about the data it hasn't seen. The two columns on the left of the table are the whole page: the training error and the new-data error, side by side.

<details class="callout tip hint ari">
<summary>Ari's rule: a perfect training score is a question, not an answer</summary>

Always compare the error on training data with the error on data the model has not seen. If the two are far apart, the model has memorized something it should not have.

</details>

## The line that was wrong the same way every time

The straight line is the first failure, and it has a name: **bias**.

Bias refers to the error introduced by approximating a real-world problem, which may be complex, by a simplified model. Bias in a machine learning model occurs when the predicted values are further from the actual values. Low bias indicates a model where the prediction values are very close to the actual ones.

A model with high bias makes strong assumptions about the underlying data distribution and may oversimplify the relationships between features and the target variable. That is exactly what the line did to a wave. This can result in systematic errors, causing the model to consistently miss the true patterns in the data. In other words, a biased model is inaccurate and might underperform both on the training data and new, unseen data. Look back at degree 1: bad on both, and the same size of bad.

**Underfitting:** high bias can cause an algorithm to miss the relevant relations between features and target outputs.

Characteristics of a high-bias model:

- Oversimplified representation of data.
- Fails to capture underlying patterns.
- Consistently performs poorly on both training and test data.

## The curve that learned the noise

The degree-11 curve is the second failure, and it is called **variance**.

Variance refers to the error due to the model's sensitivity to small fluctuations or noise in the training data. Variance refers to the amount the target model will change when trained with different training data. In the script, that is the spread column: the same recipe, 300 different noisy years, 300 different answers.

A model with high variance captures noise or random fluctuations in the training data as meaningful patterns, leading to high performance on the training data but poor generalization to new data. High variance models tend to overfit the training data by fitting it too closely, resulting in a poor fit to unseen data. For a good model, the variance should be minimized. Look back at degree 11: `0.000` on training, `3.267` on fresh months.

**Overfitting:** high variance can cause an algorithm to model the random noise in the training data rather than the intended outputs.

Characteristics of a high-variance model:

- Fits training data closely, including noise.
- Poor performance on new, unseen data.
- Prone to overfitting.

## Why you can't just push both down

![Bias and variance curves versus model complexity, with generalization error minimal between underfitting and overfitting zones](images/bias-variance-trade-off-01.webp ':size=901x594')

The picture is Noor's table drawn as curves: model complexity runs along the bottom, from the line on the left to the degree-11 curve on the right. The bias curve falls as the model gets more flexible. The variance curve rises. The generalization error is the red one, and it is lowest in between, where neither curve is high.

In summary, the main differences between bias and variance are:

| | Where it comes from | What you see |
|---|---|---|
| **Bias** | The error introduced due to oversimplification of the model | High bias results in consistently inaccurate predictions |
| **Variance** | The model's sensitivity to noise in the training data | High variance leads to inconsistent predictions that fit the training data closely but fail to generalize |

The goal in machine learning is to find a balance between bias and variance to create a model that can generalize well to new data. This balance is often referred to as the bias-variance trade-off. Models with an appropriate level of complexity and regularization techniques can strike this balance, leading to better overall performance on both training and test data.

The trade-off comes into play because reducing bias often leads to an increase in variance, and vice versa. A model that is too simple (high bias) will not be able to capture the underlying patterns in the data, resulting in systematic errors. Conversely, a very complex model (low bias) might fit the training data closely but will also fit the noise, leading to poor generalization. Noor's three rows are the whole argument.

The goal is to strike a balance between bias and variance, __to have the lowest generalization error__, which results in the best overall predictive performance on new, unseen data. This can be achieved by:

- **Selecting an appropriate model complexity:** choosing a model that is neither too simple (high bias) nor too complex (high variance) for the given problem. For Noor, that was degree 3.
- **Using regularization techniques:** methods like L1 or L2 regularization can help control model complexity and reduce variance.
- **Ensemble methods:** techniques like bagging and boosting combine multiple models to reduce variance and improve overall performance.
- **Cross-validation:** evaluating the model's performance on multiple subsets of the data helps in understanding its behavior and finding the right trade-off.

Finding the right balance between bias and variance depends on the specific problem, dataset, and the model's characteristics. It's important to strike this balance to create a model that can generalize well and make accurate predictions on new data.

## Steady but wrong, or right on average but all over the place

Noor's table also holds a second way to read the same two failures. Look at the last two columns again: how far the average answer sits from the truth, and how widely the answers scatter.

### The straight line: consistent but inaccurate

A machine learning model that is consistent but inaccurate refers to a situation where the model's predictions are systematically wrong in terms of their overall accuracy, despite demonstrating a certain level of consistency or stability in its behavior. In other words, the model consistently makes predictions that are biased or far from the true values, even though it might consistently produce similar predictions across different instances or datasets.

Consistency in this context means that the model's predictions don't vary significantly when given different inputs or when trained on different subsets of data. However, this doesn't guarantee that the model's predictions are accurate or close to the ground truth.

High bias and low variance algorithms train models that are consistent, but inaccurate on average. That is the degree-1 row: an average of `0.36` against a truth of `1.00`, with a spread of only `0.11`.

This situation can arise due to various reasons:

- **Biased data:** if the training data used to train the model is biased or not representative of the real-world distribution, the model might learn to consistently make predictions that reflect those biases, leading to inaccurate predictions.
- **Incorrect assumptions:** if the model's architecture or assumptions about the underlying relationships in the data are fundamentally flawed, the model might consistently produce inaccurate predictions.
- **Limited features:** if the model is using a limited set of features that don't capture the complexity of the underlying data, it might consistently make inaccurate predictions due to the missing information.
- **Overfitting to noise:** in some cases, a model might overfit to noise in the training data, which can lead to consistent but inaccurate predictions on new data.
- **Underfitting:** on the other hand, if the model is too simplistic or lacks the capacity to capture the true underlying patterns, it might also consistently produce inaccurate predictions.

It's important to address these issues in machine learning by improving the quality of training data, selecting appropriate features, refining the model architecture, and fine-tuning hyperparameters to strike a balance between bias and variance. Monitoring the model's performance on various metrics and using techniques like cross-validation can help detect and mitigate issues related to consistency and accuracy.

### The degree-11 curve: inconsistent but accurate

The model's predictions might be close to the true values or ground truth, but its behavior is unstable and varies widely across different instances or datasets.

High variance and low bias algorithms train models that are accurate but inconsistent. That is the degree-11 row: an average of `1.01` against a truth of `1.00`, with a spread of `0.41`.

Here's more detail about what this might entail:

- **Inconsistency:** the model's predictions vary significantly when given different inputs or when trained on different subsets of data. This inconsistency can lead to difficulties in trusting or relying on the model's predictions, as they can change drastically even for minor changes in input data.
- **Overfitting:** if the model is too complex and is capturing noise or outliers in the training data, it might exhibit inconsistent behavior when faced with new or slightly different data. This is often a sign of overfitting, where the model fits the training data too closely and struggles to generalize to unseen data.
- **Small sample size:** in some cases, when the available data is limited, a model might perform well on the available samples but exhibit inconsistency when faced with new data. This is because it hasn't learned the true underlying patterns and instead is fitting to the noise in the small training set. Noor had twelve rows.
- **Data drift:** if the distribution of the input data changes over time (data drift), a model that was originally accurate might become inconsistent in its predictions when faced with new data distributions that it hasn't encountered during training.

Addressing these issues involves ensuring that the model's complexity is appropriate for the available data, and it's important to monitor its performance on various data subsets to detect any inconsistencies. Techniques like cross-validation, ensemble methods, and regularization can help mitigate overfitting and improve the model's generalization capability. Additionally, continually updating and retraining the model to account for data drift can help maintain its accuracy and consistency over time.

## Never again

- Never judge a model by its training error alone. Put the training error and the new-data error side by side, every time.
- Both high: too simple (bias). Give it more capacity or better features.
- Training low, new data high: too flexible (variance). Simplify, regularize, add data, or combine models.
- A model that is right on average can still be wrong every single time you ask it. Look at the spread, not only the average.

**Next:** your model's score might also be lying for a different reason. [The accuracy paradox](/fields/tabular-data/data-evaluation/classification/accuracy-paradox.md) shows a model scoring 99 percent while being useless.

## 📜 The Scroll (keep this)

```text
bias       too simple     train error HIGH, new-data error HIGH     consistent, but wrong on average
variance   too flexible   train error LOW,  new-data error HIGH     right on average, but scattered
fix bias       more capacity, better features
fix variance   simpler model, L1/L2 regularization, bagging/boosting, more data
find the balance   cross-validation (evaluate on multiple subsets of the data)
goal       the lowest generalization error on unseen data
```

**Takeaway:** training error says how well the model remembers. New-data error says how well it learned.

<!-- related-block -->
<div class="see-also">

**See also**

- [The Column That Raised R² and Broke the Model](/fields/tabular-data/concept-in-machine-learning/ml-supervised-regression.md) — Supervised regression in context, covering interpretation versus prediction, the R2 metric, feature and target transformation, train-test split, cross validation and the bias-variance trade-off.
- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The Fraud Model With the Best Score Was the One That Did Nothing](/fields/tabular-data/data-evaluation/classification/accuracy-paradox.md) — Why accuracy can look high and still mislead on imbalanced classification, with the accuracy paradox explained.
- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.
- [XGBoost, from Ensembles and Boosting Up](/fields/tabular-data/data-modeling/xgboost/README.md) — A walk from ensembles, bagging and boosting through AdaBoost and gradient boosting to XGBoost, its architecture and its advantages.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Ninety-Nine Percent Accurate, and It Found Nobody](/fields/tabular-data/concept-in-machine-learning/ml-supervised-classification.md) — Supervised classification concepts, from the confusion matrix and metrics like precision, recall, F1 and ROC AUC to choosing an error metric, with KNN and other classifiers.
- [The Column That Raised R² and Broke the Model](/fields/tabular-data/concept-in-machine-learning/ml-supervised-regression.md) — Supervised regression in context, covering interpretation versus prediction, the R2 metric, feature and target transformation, train-test split, cross validation and the bias-variance trade-off.
- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.

</div>
