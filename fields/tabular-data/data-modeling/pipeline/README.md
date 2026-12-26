<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-modeling/">Data Modeling</a></nav>

# Tabular Data - DATA MODELING - PIPELINE

<!-- related-block -->
<div class="reading-time">Beginner · 1 min read · Updated 23 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/clustering">clustering</a></div>


> One diagram of a scikit-learn pipeline: preprocessing, scaling, PCA, then agglomerative clustering, chained into a single flow. By the end you'll see why people wire the steps together instead of running them by hand.

A pipeline is a recipe written down. Data goes in at one end, passes through each step in order, and comes out the other as clusters. Same steps, same order, every time.

# Table of Content
- [Tabular Data - DATA MODELING - PIPELINE](#tabular-data---data-modeling---pipeline)
- [Table of Content](#table-of-content)
- [PipeLine](#pipeline)

# PipeLine
![Diagram of a scikit-learn pipeline from preprocessing and scaling to PCA and agglomerative clustering](images/pipeline-01.webp ':size=369x443')

<!-- related-block -->
<div class="see-also">

**See also**

- [Naming Your Clusters: From Cluster 0 to a Real Group](/fields/tabular-data/data-evaluation/clustering/README.md) — How to inspect clusters and turn them into groups you can name, including why only the first two PCA components are plotted and how to describe each cluster.
- [Thirty Columns, Six Real Ones](/fields/tabular-data/data-feature-engineering/pca.md) — When to use PCA, how to choose the number of components, how to read explained variance, and how PCA compares with kernel PCA.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.

</div>
