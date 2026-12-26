
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-processing/">Data Processing</a> / <a href="#/fields/tabular-data/data-processing/handling-missing-data/">Handling Missing Data</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/data-processing/handling-missing-data/regression-imputing">📍 Find in the palace</a></nav>

# Predicting the Gaps, and Making the Data Too Tidy

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 5 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [The Missing Values That Were Typed as Zeros](/fields/tabular-data/data-processing/handling-missing-data/determine-missing-values.md)

</div>


> **Part of [handling missing data](/fields/tabular-data/data-processing/handling-missing-data/README.md).** Regression imputing fills a gap with a prediction instead of an average. By the end you will know why it beats the mean, and the one thing it quietly does to your data. Nadia and her patients are invented. The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Nadia's skinfold column

Nadia has 2000 patients and `30%` of the skinfold thickness is missing, while BMI is complete and tied to it. The mean fill ignores BMI. A regression of skinfold on BMI uses it. She scores three fills on the rows she hid, where she knows the truth.

<details class="callout note hint">
<summary>Quick hint: Why does the fill change the correlation?</summary>

A prediction lies exactly on the regression line, with none of the noise real values have. Fill 30% of a column with points on a line and the line looks tighter than it ever was.

</details>

```python
import numpy as np                              # arrays and random numbers

rng = np.random.default_rng(33)                 # seeded: every run matches
n = 2000                                        # patients, invented
bmi = rng.normal(32, 6, n)                      # a column that is complete
skin = 0.9 * bmi + rng.normal(0, 4, n)          # tied to bmi, plus noise
gone = rng.random(n) < 0.3                      # 30% of skin is missing
known = ~gone                                   # rows we still have


def report(name, filled):                       # score one way of filling
    err = np.sqrt(np.mean((filled[gone] - skin[gone]) ** 2))   # RMSE
    corr = np.corrcoef(bmi, filled)[0, 1]       # link to bmi after filling
    print(f"{name:<12} {err:5.2f} {filled.std():5.2f} {corr:6.2f}")  # row


print("fill with    RMSE   std   corr")         # header
print(f"{'(truth)':<12} {'-':>5} {skin.std():5.2f} "
      f"{np.corrcoef(bmi, skin)[0, 1]:6.2f}")   # what we want to recover
mean_fill = np.where(gone, skin[known].mean(), skin)   # centre of the column
report("mean", mean_fill)                       # fill with one value
slope, icpt = np.polyfit(bmi[known], skin[known], 1)   # the regression line
reg_fill = np.where(gone, slope * bmi + icpt, skin)    # points on the line
report("regression", reg_fill)                  # fill with predictions
noisy = reg_fill + gone * rng.normal(0, 4, n)   # put the noise back
report("reg + noise", noisy)                    # the usual repair
```

```text
fill with    RMSE   std   corr
(truth)          -  6.57   0.80
mean          6.39  5.54   0.68
regression    3.93  6.24   0.85
reg + noise   5.65  6.60   0.81
```

On the hidden rows, the mean is off by `6.39`; the regression by `3.93`. But look at the other two columns. The true spread of the column is `6.57`; the mean fill shrinks it to `5.54`, the regression fill is closer (`6.24`). And the true correlation with BMI is `0.80`: the mean fill cuts it to `0.68`, the regression fill raises it to `0.85`. Putting the noise back (`reg + noise`) lands at `0.81`, near the truth, at the cost of a bigger error per row (`5.65`).

> **Takeaway:** regression imputing gives the best single guess for each gap, and a column that is a little too neat. If the next step looks at correlations or variance, add noise back or use multiple imputation.

<details class="callout tip hint ari">
<summary>Ari's rule: the best guess is not a typical value</summary>

A prediction is the most likely value, not a sample of the possible ones. Use it to fill for a model, be careful using it to measure spread or correlation.

</details>

## The original guide

It is recommened to read __determineMissingValues__ before starting.

## Methods for Handling Missing Values: __Regression Imputing__
From [kaggle notebook](https://www.kaggle.com/code/shashankasubrahmanya/missing-data-imputation-using-regression), the author tried to explain how to use the regression imputing method for missing values.

The Reason for not just imputing the missing values by the __Measure of centeral tendency__, as this would lead to over(under)estimate, which means we add some bias in our estimation.
  
    For example, a person who earns just enough to meet his daily needs might not be comfortable in mentioning his salary, and thus the value for the variable salary would be missing for such a person. However, if we impute it with the mean value of the variable, we are overestimating that person's salary and thus introducing bias in our analysis.

So an interesting method to use is __Regression Imputing__ which we estimate the missing values by Regression using other variables as parameters.

Continuting the __determineMissingValues__ markdown file, we saw that, there were around 5 features with missing values in the diabetes dataset, so we can't just directly use Regression Imputation to impute one of them as the predictors contain missing data themselves.

This is called __Catch-22__ a problematic situation for which the only solution is denied by a circumstance inherent in the problem or by a rule. It was taken from the show-business catch-22 "no work unless you have an agent, no agent unless you've worked Mary Murphy. also : the circumstance or rule that denies a solution."

```python
# the five columns whose zeros were turned into NaN
missing_columns = ["Glucose", "BloodPressure", "SkinThickness", "Insulin", "BMI"]
```
 
We can avoid this Catch-22 situation by initially imputing all the variables with missing values using some trivial methods like Simple Random Imputation (we impute the missing data with random observed values of the variable) which is later followed by Regression Imputation of each of the variables iteratively.

```python
# fill one column with random values drawn from its own observed values
def random_imputation(df, feature):

    # how many values are missing in this column
    number_missing = df[feature].isnull().sum()
    
    # the values we do have
    observed_values = df.loc[df[feature].notnull(), feature]
    
    # write a random observed value into each missing spot of the new copy column (_imp)
    df.loc[df[feature].isnull(), feature + '_imp'] = np.random.choice(observed_values, number_missing, replace = True)
    
    # give the dataframe back
    return df
```

Then we apply this function on each of column of the columns which contains missing values.

```python
# for each column with gaps
for feature in missing_columns:
    # start the _imp copy as the original column
    df[feature + '_imp'] = df[feature]
    # fill its gaps randomly
    df = random_imputation(df, feature)
```

Now we have none missing columns, which will help us use the regression imputing on each target missing column, based on other features.

```python
# an empty table to hold the regression-filled versions
deter_data = pd.DataFrame(columns = ["Det" + name for name in missing_columns])

# repeat for each column with gaps
for feature in missing_columns:
        
    # start from the randomly filled column
    deter_data["Det" + feature] = df[feature + "_imp"]
    
    # the predictors: every column except the five with gaps and this feature copy
    parameters = list(set(df.columns) - set(missing_columns) - {feature + '_imp'})
    
    #Create a Linear Regression model to estimate the missing data
    model = linear_model.LinearRegression()
   
    # learn the link between the predictors and the filled column
    model.fit(X = df[parameters], y = df[feature + '_imp'])
    
    #observe that I preserve the index of the missing data from the original dataframe
    deter_data.loc[df[feature].isnull(), "Det" + feature] = model.predict(df[parameters])[df[feature].isnull()]

    # draw the missing-data map of the new table (it should have no gaps)
    mno.matrix(deter_data, figsize = (20,5))
```
### Disadvantage

In Nadia's run (the script at the top): the mean fill has an error of `6.39`, the regression fill `3.93`; the regression fill keeps most of the spread (`6.24` against the true `6.57`) but makes the link with the other column stronger than it is (`0.85` against `0.80`).
A major disadvantage in this method is that we reduce the inherent variability in the imputed variable. In other words, since we substitute the missing data with regression outputs, the predicted values lie along the regression hyperplane where the variable would have actually contained some noise/bias.

Another point:

When we compare both complete data with the incomplete data:
- the complete data has a lesser standard deviation (thus lesser variability) than the incomplete data.
```python
# side by side: the original columns and their regression-filled versions, with summary statistics
pd.concat([df[["Insulin", "SkinThickness"]], deter_data[["DetInsulin", "DetSkinThickness"]]], axis = 1).describe().T
```

### Conclusion
Regression Imputation might not serve as the best method when a variable is missing majority of it's data, as in case of insulin. In these cases we have to use more powerful approaches as __Maximum Likelihood Imputation__ and __Multple Imputaton__.

## Never again

- Never impute a column with a regression and then report its standard deviation or correlations as if the filled values were measured.
- Never fit the imputing regression on the whole table before the train-test split; the test rows would leak into the fill.
- Never use it on a column that is mostly missing: the regression is then fitted on a handful of rows.

**Next:** back to the simpler fill with [mean imputing](/fields/tabular-data/data-processing/handling-missing-data/mean-imputing.md).

## 📜 The Scroll (keep this)

```text
mean fill        one value; RMSE 6.39; spread 5.54; corr with BMI 0.68
regression fill  points on a line; RMSE 3.93; spread 6.24; corr 0.85 (truth 0.80)
reg + noise      spread 6.60; corr 0.81; RMSE 5.65
catch-22         predictors with gaps: random-fill first, then regress, iterate
```

**Takeaway:** a regression fill is the best guess for each gap and too tidy for the whole column.

<!-- related-block -->
<div class="see-also">

**See also**

- [One Average for Studios and Villas Is Wrong](/fields/tabular-data/data-processing/handling-missing-data/mean-imputing.md) — How to fill missing values with a column mean, or with a mean per category, in pandas.
- [The Column That Raised R² and Broke the Model](/fields/tabular-data/concept-in-machine-learning/ml-supervised-regression.md) — Supervised regression in context, covering interpretation versus prediction, the R2 metric, feature and target transformation, train-test split, cross validation and the bias-variance trade-off.
- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [One Average for Studios and Villas Is Wrong](/fields/tabular-data/data-processing/handling-missing-data/mean-imputing.md) — How to fill missing values with a column mean, or with a mean per category, in pandas.
- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.
- [The Missing Values That Were Typed as Zeros](/fields/tabular-data/data-processing/handling-missing-data/determine-missing-values.md) — How to find missing data that is hidden as zeros instead of NaN, using the Pima Indians Diabetes dataset, and how to visualize missing values with missingno.

</div>
