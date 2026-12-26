
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-processing/">Data Processing</a> / <a href="#/fields/tabular-data/data-processing/handling-missing-data/">Handling Missing Data</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/data-processing/handling-missing-data/determine-missing-values">📍 Find in the palace</a></nav>

# The Missing Values That Were Typed as Zeros

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 4 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [One Average for Studios and Villas Is Wrong](/fields/tabular-data/data-processing/handling-missing-data/mean-imputing.md), [Predicting the Gaps, and Making the Data Too Tidy](/fields/tabular-data/data-processing/handling-missing-data/regression-imputing.md)

</div>


> **Part of [handling missing data](/fields/tabular-data/data-processing/handling-missing-data/README.md).** A column can have no empty cells and still be full of holes. By the end you will know how to find missing values that were typed as zeros, and why mean and median hide them. Wen and her 768 patients are invented. The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Wen's clean-looking file

Wen opens a patient file, runs `isnull().sum()`, and gets `0` for every column. No gaps, she thinks, and starts modelling. Then she reads the minimum of each column: a blood pressure of `0`, a glucose of `0`, a BMI of `0`. Nobody has a blood pressure of zero. The clerk who typed the file wrote `0` where no value was taken.

<details class="callout note hint">
<summary>Quick hint: What is a five-number summary?</summary>

The minimum, the first quartile, the median, the third quartile and the maximum of a column. Pandas `describe()` prints them. A minimum that no real patient can have is the quickest way to spot a hidden gap.

</details>

```python
import numpy as np                              # arrays and random numbers

rng = np.random.default_rng(31)                 # seeded: every run matches
n = 768                                         # patients, invented
true = {                                        # what the lab really measured
    "Glucose": rng.normal(121, 30, n).clip(44, 199),
    "BloodPressure": rng.normal(72, 12, n).clip(40, 110),
    "Insulin": rng.gamma(2.0, 75, n).clip(14, 850),
    "BMI": rng.normal(32, 6, n).clip(18, 60),
}
share = {"Glucose": 0.01, "BloodPressure": 0.05,   # share typed as 0 by a
         "Insulin": 0.45, "BMI": 0.015}            # clerk: no value taken
cols = {}                                       # what the CSV holds
for name, values in true.items():               # one column at a time
    zero = rng.random(n) < share[name]          # which rows lost their value
    cols[name] = np.where(zero, 0.0, values)    # a 0 where a gap should be

print(f"{'column':<14} {'NaNs':>5} {'min':>6} {'zeros':>6} "
      f"{'mean':>7} {'mean w/o 0':>10}")        # header
for name, v in cols.items():                    # one row per column
    nans = int(np.isnan(v).sum())               # what isnull().sum() reports
    real = v[v != 0]                            # the values that are real
    print(f"{name:<14} {nans:5d} {v.min():6.1f} {(v == 0).sum():6d} "
          f"{v.mean():7.1f} {real.mean():10.1f}")   # the zeros drag the mean
```

```text
column          NaNs    min  zeros    mean mean w/o 0
Glucose            0    0.0      7   121.4      122.5
BloodPressure      0    0.0     38    68.1       71.7
Insulin            0    0.0    338    80.3      143.5
BMI                0    0.0     12    31.8       32.3
```

Read the `NaNs` column first: `0` everywhere, so the file looks complete. The `min` column says otherwise: `0.0` in all four. The zeros are not rare in `Insulin` (`338` of 768) and they drag its mean from `143.5` down to `80.3`. A model trained on that column learns that insulin is low, when it was simply never measured.

> **Takeaway:** `isnull()` only finds the gaps that were written as gaps. Check the minimum of every column, and turn impossible zeros into `NaN` before you do anything else.

<details class="callout tip hint ari">
<summary>Ari's rule: read the minimum before you trust the count</summary>

Before counting missing values, print the minimum of each numeric column. A minimum of zero where zero cannot happen is a missing value in disguise.

</details>

## Determining Missing Data: __Data Exists but Missing__
From [kaggle notebook](https://www.kaggle.com/code/shashankasubrahmanya/missing-data-imputation-using-regression), the author explained important point regarding determining the Missing Data in a dataset even there were no actual missing values in the data.

The dataset the author used was:
    
    Pima Indians Diabetes dataset is used for our analysis. The objective of the dataset is to diagnostically predict whether or not a patient has diabetes, based on certain diagnostic measurements included in the dataset

|Pregnancies|  Glucose|  BloodPressure|  SkinThickness|  Insulin| BMI  |DiabetesPedigreeFunction  |Age  |Outcome|
|---|----|----|----|----|----|----|----|----|
|6|  148|  72|  35|  0|  33.6|  0.627|  50|  1|
|1|  85|  66|  29|  0|  26.6|  0.351|  31|  0|
|8|  183|  64|  0|  0|  23.3|  0.672|  32|  1|

When you check for any Nans values in the dataset, you will find that all values exists and the total missing values are None.

But some data related to diabetes, five number summary would show that some variables have 0.0 as their minimum value which would be meaningless in their case. Plasma glucose concentration, Diastolic blood pressure, Triceps skinfold thickness, 2-Hour serum insulin and Body mass index cannot be zero.

In Wen's table (the script at the top): `Insulin` has `338` zeros in 768 rows, and its mean is `80.3` with them and `143.5` without. A zero is a value the lab never measured, typed as a number.

So for feasibility of the analysis, we replace all these 'missing' data with __nan__, and try to impute them again with more appropriate values.
```python
# where the value is exactly 0.0, replace it with NaN (the real missing marker)
df.loc[df["Glucose"] == 0.0, "Glucose"] = np.NAN
# same for blood pressure
df.loc[df["BloodPressure"] == 0.0, "BloodPressure"] = np.NAN
# same for skin thickness
df.loc[df["SkinThickness"] == 0.0, "SkinThickness"] = np.NAN
# same for insulin
df.loc[df["Insulin"] == 0.0, "Insulin"] = np.NAN
# same for BMI
df.loc[df["BMI"] == 0.0, "BMI"] = np.NAN

# For better visulizing of missing values in each column
# missingno package is used.
import missingno as mno
mno.matrix(df, figsize = (20, 6))
```

> [!NOTE]
> The code above writes `np.NAN`. NumPy 2.0 removed that spelling, and `np.NaN` too: on NumPy 2.5.5 both raise `AttributeError`, and only `np.nan` works. The original code is kept as written.

Then starting to impute these missing features by any appropriate method.

## Never again

- Never trust `isnull().sum() == 0` on its own. Look at the minimum and the maximum of each column too.
- Never fill the zeros with a mean before you have turned them into `NaN`: the zeros are already inside that mean.
- Never decide by yourself that a zero is a gap. Ask what the column can physically be.

**Next:** filling the gaps, with [mean imputing](/fields/tabular-data/data-processing/handling-missing-data/mean-imputing.md) or [regression imputing](/fields/tabular-data/data-processing/handling-missing-data/regression-imputing.md).

## 📜 The Scroll (keep this)

```text
hidden gap     a 0 (or -1, 999) typed where nothing was measured; isnull() cannot see it
find it        minimum of each column; a 0 that cannot be real
fix            replace the impossible value with NaN, then impute on purpose
cost           in the script: Insulin mean 80.3 with the zeros, 143.5 without
```

**Takeaway:** a file with no NaN can still be full of holes. Look at the minimum.

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.

</div>
