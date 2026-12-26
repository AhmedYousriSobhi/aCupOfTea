
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/data-processing/">Data Processing</a> / <a href="#/fields/tabular-data/data-processing/handling-object-data/">Handling Object Data</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/data-processing/handling-object-data/words-similarity">📍 Find in the palace</a></nav>

# Four Spellings of Air Conditioner

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 5 min read · Updated 15 Dec 2026</div>


> **Part of [handling object data](/fields/tabular-data/data-processing/handling-object-data/README.md).** The same idea can be typed in several ways, and a model counts each way as a different feature. By the end you will know how to measure how different two spellings are, by hand and in Python. Lina and her listing keywords are invented. The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Lina's keyword column

Lina has a column of feature keywords for rental listings. It holds `air-conditioner`, `airconditioner`, `conditioner` and more spellings of the same thing, so a model sees three features where there is one. She needs a number for "how different are two words", and a cut-off below which she merges them.

<details class="callout note hint">
<summary>Quick hint: What counts as one edit?</summary>

Inserting a letter, deleting a letter, or replacing one letter by another. The Levenshtein distance is the smallest number of such steps that turns one word into the other.

</details>

```python
def lev(a, b):                                  # edit distance, row by row
    prev = list(range(len(b) + 1))              # distances from "" to b[:j]
    for i in range(1, len(a) + 1):              # walk through string a
        cur = [i]                               # turning a[:i] into "" costs i
        for j in range(1, len(b) + 1):          # walk through string b
            same = 0 if a[i - 1] == b[j - 1] else 1   # equal letters: free
            cur.append(min(prev[j] + 1,         # delete a letter from a
                           cur[j - 1] + 1,      # insert a letter into a
                           prev[j - 1] + same))   # keep or swap a letter
        prev = cur                              # keep the row for the next i
    return prev[-1]                             # the corner is the answer


def lcs(a, b):                                  # longest common subsequence
    prev = [0] * (len(b) + 1)                   # best length so far per column
    for x in a:                                 # walk through string a
        cur = [0]                               # empty prefix of b: length 0
        for j, y in enumerate(b, 1):            # walk through string b
            cur.append(prev[j - 1] + 1 if x == y   # a match extends the run
                       else max(prev[j], cur[j - 1]))  # else take the best
        prev = cur                              # next row
    return prev[-1]                             # length of the common part


pairs = [("cat", "cap"), ("kitten", "sitting"),
         ("air-conditioner", "airconditioner"),
         ("air-conditioner", "conditioner"),
         ("airconditioner", "conditioner")]     # the page's own examples
print(f"{'word 1':<16} {'word 2':<15} {'edits':>5} {'similarity':>10}")
for a, b in pairs:                              # one row per pair
    ratio = 100 * 2 * lcs(a, b) / (len(a) + len(b))   # 0-100, insert/delete
    print(f"{a:<16} {b:<15} {lev(a, b):5d} {ratio:10.0f}")   # the numbers
```

```text
word 1           word 2          edits similarity
cat              cap                 1         67
kitten           sitting             3         62
air-conditioner  airconditioner      1         97
air-conditioner  conditioner         4         85
airconditioner   conditioner         3         88
```

`cat` to `cap` is one swap (`1`). `kitten` to `sitting` is `3`: swap `k` for `s`, swap `e` for `i`, add `g`. For Lina's words: `air-conditioner` is one letter away from `airconditioner` (`1`), but `4` away from `conditioner`, which is just the word with `air-` cut off. The last column is a 0 to 100 similarity (built from insertions and deletions only), where more is more alike: `97`, `85` and `88`.

> **Takeaway:** the distance says how many edits apart two words are. A cut-off (a few edits, or a similarity above 85) turns it into a rule for merging spellings. Choose the cut-off by looking at pairs on both sides of it.

<details class="callout tip hint ari">
<summary>Ari's rule: pick the cut-off by reading pairs</summary>

List the pairs just below and just above your threshold and read them. A threshold you never looked at will merge the wrong words.

</details>

## Abstract
We come into a case, where have a dataset containing a object column which are keywords of item's features.

Each feature in this column, describe how this item is special from the other items.

But the case here, some of the featurs are duplicated because of different syntax like extra-word added or removed.
- For exmaple: air-conditioner, airconditioner, conditioner. So all these features could be replaced by a single keyword 'conditioner'.

So we need to do something like normalizing the features in that column, and re-assign the normalized keywords for all the features.

In Lina's table: `air-conditioner` is `1` edit from `airconditioner` and `4` from `conditioner`; `airconditioner` is `3` from `conditioner`. A cut-off of about `4` edits would merge all three.

## Methodology: Levenshtein Distance
A required here, is to measure the similarity between words, so the matched words should be reduced into a single words.

This problem is converted to the number of edits to convert from word to the other, a solution for this is Levenshtein Distance.

This problem is a Dynamic programming problem.

Informally, the Levenshtein distance between two words is the minimum number of single-character edits (insertions, deletions or substitutions) required to change one word into the other.

So this distance calculate how different two strings are, So the higher the number, the more different the strings are.

It is named after the Soviet mathematician Vladimir Levenshtein, who considered this distance in 1965

## Diving Deep
![Lavenshtein distance equation](https://miro.medium.com/v2/resize:fit:720/format:webp/1*o9k-pcrM-4NUrMNAqQbH9A.png)

Let's understand what a, b, i, and j stand for:
- a = string #1
- b = string #2
- i = the terminal character position of string #1
- j = the terminal character position of string #2.

The positions are 1-indexed. Consider the below example where we compare string“cat” with string “cap”:

![Example](https://miro.medium.com/v2/resize:fit:720/format:webp/1*qJB_N3hI1JZfORX3dh8XPg.jpeg)

From the equation: The conditional (aᵢ ≠bⱼ)
- aᵢ refers to the character of string a at position i
- bⱼ refers to the character of string b at position j

We want to check that these are not equal, because if they are equal, no edit is needed, so we should not add 1. Conversely, if they are not equal, we want to add 1 to account for a necessary edit.

### Example
- Let's take an example between 'sitting' & 'kitten'.
  
![Example-p1](https://miro.medium.com/v2/resize:fit:720/format:webp/1*st1J8w7x_TurdmsLN7dk5w.jpeg)
![Example-p2](https://miro.medium.com/v2/resize:fit:720/format:webp/1*Gh7uOddcEo5f7-p6MToK5Q.jpeg)

So following up, The calculated metrix

![calculated matrix](https://miro.medium.com/v2/resize:fit:640/format:webp/1*xyoq20suqByW8wzlKe9O-A.png)

In Lina's table (the script at the top): `kitten` and `sitting` need `3` edits, and `cat` and `cap` need `1`.

## Implementation: fuzzywuzzy
In Python, there is a developed package designed to do that similatity calculation called __fuzzywuzzy__, which in deep calculate the Levenshtein distance.

```python
from fuzzywuzzy import fuzz
```

> [!NOTE]
> `fuzz.ratio` returns a similarity from 0 to 100, not the distance. A similarity built only from insertions and deletions gives `62` for `kitten` and `sitting` (the script computes it that way, from the longest common part), while the edit distance is `3`. Which numbers a given `fuzzywuzzy` install returns depends on which of its backends is present, and I did not install it, so run `fuzz.ratio` yourself before choosing a threshold.

## Resources
- [medium](https://medium.com/@ethannam/understanding-the-levenshtein-distance-equation-for-beginners-c4285a5604f0)

## Never again

- Never merge keywords by a distance cut-off you have not read through: short words are one or two edits from many different words.
- Never use edit distance where the meaning matters (`hot` and `cold` are also close in letters).
- Never normalise only one column and leave the same words spelled differently in another.

**Next:** more on cleaning a text column is on the [handling object data](/fields/tabular-data/data-processing/handling-object-data/README.md) index.

## 📜 The Scroll (keep this)

```text
distance    fewest insertions, deletions and substitutions between two words
cat/cap      1;  kitten/sitting  3
lina         air-conditioner vs airconditioner 1; vs conditioner 4
similarity   0-100 score; more = more alike (not the same as the distance)
method       dynamic programming: one table of prefixes, filled row by row
```

**Takeaway:** count the edits, then decide where to cut.
