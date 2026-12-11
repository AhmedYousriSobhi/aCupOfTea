<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-eda/">Data EDA</a> / <a href="#/fields/tabular-data/data-eda/correlation/">Correlation</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/data-eda/correlation/detect-multicollinearity">📍 Find in the palace</a></nav>

# Tabular Data - Data EDA - Correlation - Detect Multicollinearity

<!-- related-block -->
<div class="reading-time">Guide · 2 min read · Updated 11 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [Tabular Data - Data EDA - Correlation - Extreme Correlation](/fields/tabular-data/data-eda/correlation/extreme-correlation.md)

</div>


## Table of Content
- [Tabular Data - Data EDA - Correlation - Detect Multicollinearity](#tabular-data---data-eda---correlation---detect-multicollinearity)
  - [Table of Content](#table-of-content)
  - [How to detect correlation between features?](#how-to-detect-correlation-between-features)

## How to detect correlation between features?
1. Correlation is measured between numeric features only.
   - Starting with calculating the correlation metric between numeric features
     ```python
     corr_matrix = df.select_dtypes('number').corr()
     ```

2. Secondly, visualizing the metric using heatmap
    ```python
    _, ax = plt.subplots(figsize =(10,8)) 
    sns.heatmap(corr_matrix,ax = ax, linewidths = 0.1)
    plt.title('Features Correlation')
    plt.savefig('../report/plots/correlation.jpg')
    plt.show()
    ```
    ![Correlation_metric](https://vitalflux.com/wp-content/uploads/2020/09/Screenshot-2020-09-29-at-11.19.40-AM.png)

   - Heatmap is not very easily to be visualized, So for better interpreting, we will jump to third step.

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
    ax = corr_values.abs_correlation.hist(bins=50, figsize=(12, 8))
    ax.set(xlabel='Absolute Correlation', ylabel='Frequency')
    ```

5. Lastly, Check which of the featueres has a correlation above certain threshold like 0.8
    ```python
    corr_values.sort_values('correlation', ascending=False).query('abs_correlation>0.8')
    ```

<!-- related-block -->
<div class="see-also">

**See also**

- [Two Things Moving Together: Correlation and the Line](/fields/data-science/probability-statistics/inference/two-things-moving-together.md) — Correlation is the average product of paired z-scores, a number about straight-line togetherness only. The regression line is least squared walking applied to a line. Graph first, always.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.

</div>
