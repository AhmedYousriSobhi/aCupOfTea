<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-processing/">Data Processing</a></nav>

# Tabular Data - Data Processing - Handling Outliers

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 3 min read · Updated 23 Dec 2026</div>


> A decision guide for one tricky question: should you delete the outliers? By the end you'll have a checklist of eight factors to weigh, and the short answer, "it depends".

An outlier is a value far from the rest. Is it a typo, or your best customer? Delete the first and you fix your data. Delete the second and you erase the people you most wanted to find. The table below helps you tell them apart.

## Table of Content
- [Tabular Data - Data Processing - Handling Outliers](#tabular-data---data-processing---handling-outliers)
  - [Table of Content](#table-of-content)
  - [Removing outliers in Customer Segmentation Task](#removing-outliers-in-customer-segmentation-task)

## Removing outliers in Customer Segmentation Task
Removing outliers in a customer segmentation task depends on the specific context and goals of your analysis. It's not a one-size-fits-all decision, and you should carefully consider whether outlier removal is appropriate for your particular case. Here are some factors to consider:

|Factor|Description|
|--|--|
Nature of Outliers| Consider the nature of the outliers in your dataset. Are they genuinely erroneous data points, or do they represent extreme but valid customer behaviors? Valid extreme behaviors may be important for certain types of customer segments (e.g., high-value customers).
Impact on Segmentation| Removing outliers can significantly affect the distribution and characteristics of your data. Depending on the segmentation algorithm used, it might lead to a loss of information or distort the segmentation results.
Segmentation Objectives| Your segmentation objectives play a crucial role. If your goal is to identify and understand all customer segments, including potential high-value or unusual segments, removing outliers may not align with your objectives.
Data Size| Consider the size of your dataset. In larger datasets, outliers may have less impact on the overall segmentation results. In smaller datasets, the removal of a few outliers can be more influential.
Robust Algorithms| Some segmentation algorithms are more robust to outliers than others. For instance, clustering algorithms like K-means can be sensitive to outliers, while hierarchical clustering methods might be more robust.
Outlier Detection Methods| If you choose to remove outliers, use appropriate outlier detection methods that consider the characteristics of your data. Common methods include the IQR (Interquartile Range) method, z-scores, or domain-specific criteria.
Sensitivity Analysis| Perform sensitivity analysis to understand how outlier removal impacts your segmentation results. Compare segmentations with and without outliers to determine if the changes are substantial.
Data Integrity| Ensure that outliers are not the result of data quality issues, such as measurement errors or data entry mistakes. Addressing data quality issues is crucial before making decisions about outlier removal.

In summary, there is no universal answer to whether outliers should be removed in a customer segmentation task. It depends on your specific goals, the nature of your data, and the segmentation method you are using. It's advisable to carefully evaluate the impact of outlier removal on your results and consider alternative approaches, such as robust segmentation algorithms, if outliers are a concern.

<!-- related-block -->
<div class="see-also">

**See also**

- [Four Columns, Four Verdicts](/fields/tabular-data/data-eda/feature-analysis.md) — What a single feature tells you about your data, from constant and binary columns to uniform and near-uniform distributions, and what to do about each.
- [Naming Your Clusters: From Cluster 0 to a Real Group](/fields/tabular-data/data-evaluation/clustering/README.md) — How to inspect clusters and turn them into groups you can name, including why only the first two PCA components are plotted and how to describe each cluster.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.

</div>
