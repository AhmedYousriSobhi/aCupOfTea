<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tips/">Tips</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=tips/kaggle-tips">📍 Find in the palace</a></nav>

# Tips - Kaggle Tips & Tricks

<!-- related-block -->
<div class="reading-time">1 min read · Updated 11 Dec 2026</div>


## Connecting Kaggle Api (Linux)
In case of downloading dataset from Kaggle into Google Colab notebook using Kaggle Api, It is required to have user credentials to be able to connect using the Api.

The following code snipet, illustrate how to do so:

```python
!mkdir -p ~/.kaggle/ && mv kaggle.json ~/.kaggle/ && chmod 600 ~/.kaggle/kaggle.json
```

Descriptions:
- mkdir: create a new directory named .kaggle (. for been hidden),
- mv: move the json (credentials) file to the .kaggle dir.
- chmod 600: sets permissions so that, (U)ser / owner can read, can write and can't execute.

<!-- related-block -->
<div class="see-also">

**See also**

- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.

</div>
