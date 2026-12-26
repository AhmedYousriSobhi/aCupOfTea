# Tabular Data - Data Processing - Handling Missing Data - Overview


> What to do about empty cells. By the end you'll know how to find where your data is missing, and two ways to fill the gaps: with the mean, or with a regression.

Empty cells are not all equal. Before you fill anything, find out where the gaps are and whether they follow a pattern. Then pick a fill strategy.

| Step | Page |
|------|------|
| 1. Find the gaps | [determine-missing-values](/fields/tabular-data/data-processing/handling-missing-data/determine-missing-values.md) |
| 2. Fill with the average | [mean-imputing](/fields/tabular-data/data-processing/handling-missing-data/mean-imputing.md) |
| 2. Or predict the missing value | [regression-imputing](/fields/tabular-data/data-processing/handling-missing-data/regression-imputing.md) |

"Imputing" just means filling in a missing value with an estimate.

## Contents

| File | Description |
|------|-------------|
| [determine-missing-values](/fields/tabular-data/data-processing/handling-missing-data/determine-missing-values.md) | Identifying missing value patterns |
| [handle_missingdata](/fields/tabular-data/data-processing/handling-missing-data/handle_missingdata.py) | Missing data handling script |
| [mean-imputing](/fields/tabular-data/data-processing/handling-missing-data/mean-imputing.md) | Mean imputation techniques |
| [regression-imputing](/fields/tabular-data/data-processing/handling-missing-data/regression-imputing.md) | Regression-based imputation |

Techniques to handle missing data while preserving data integrity.

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [One Average for Studios and Villas Is Wrong](/fields/tabular-data/data-processing/handling-missing-data/mean-imputing.md) — How to fill missing values with a column mean, or with a mean per category, in pandas.
- [Predicting the Gaps, and Making the Data Too Tidy](/fields/tabular-data/data-processing/handling-missing-data/regression-imputing.md) — How to fill missing values by predicting them with a regression model built on the other features.
- [The Missing Values That Were Typed as Zeros](/fields/tabular-data/data-processing/handling-missing-data/determine-missing-values.md) — How to find missing data that is hidden as zeros instead of NaN, using the Pima Indians Diabetes dataset, and how to visualize missing values with missingno.

</div>
