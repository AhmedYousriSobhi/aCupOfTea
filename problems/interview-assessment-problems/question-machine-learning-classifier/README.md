<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/problems/">Problems</a> / <a href="#/problems/interview-assessment-problems/">Interview Assessment Problems</a></nav>

# Who Says Yes to the Bank? (Two Classifiers)

<!-- related-block -->
<div class="reading-time">Problem · 9 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/model-evaluation">model-evaluation</a></div>


A bank wants to sell term deposits: you lock your money away for a while, and it pays you a little more for it. It has a list of customers and a phone. Whom should it call first?

Here's a model that gets 93% of the test customers right:

```python
def will_subscribe(customer):
    return "no"          # to everybody, always
```

Of the 100 customers in the test file, 7 said yes. This model finds none of them, and it still scores 93%. The whole assignment is about not handing in a longer version of those two lines.

## The question

Write a function `identify_customers(data_train, data_test)` that builds two classifiers. Both arguments are pandas DataFrames with the same columns:

| Columns | What's in them |
|-|-|
| `label` | 1 if the client subscribed to a term deposit, 0 if not |
| `age`, `account`, `duration` | Whole numbers: the age, the account balance, and the time of being a customer (hold on to your doubts about that last one) |
| 17 more | `yes` or `no`: married, has a loan, is a student, and so on |

Inside the function:

1. Turn `yes` into 1 and `no` into 0 in the 17 columns, and leave the rest alone. Call the results `onehot_train` and `onehot_test`.
2. Compute `prep`, the share of clients in `onehot_train` who subscribed, rounded to 3 decimals.
3. Train a `LogisticRegression` on `onehot_train` with `class_weight={0: prep, 1: 1-prep}`, `random_state=0`, `max_iter=50`.
4. Train a `RandomForestClassifier` on it with `max_depth=10`, `random_state=0`, `n_estimators=30` and the same `class_weight`.
5. Predict on `onehot_test`.

Then return a dictionary:

| Key | Value |
|-|-|
| `onehot_train`, `onehot_test` | The two converted DataFrames, without `label` |
| `prep` | The share from step 2 |
| `negative_impact` | Names of the columns that lower the chance of a yes when they go up, read from the logistic regression |
| `feature_importance` | The five most important columns of the random forest, as `(name, importance)` pairs |
| `lr_recall`, `rf_recall` | For each model, the pair (recall on train, recall on test) |
| `lr_obs`, `rf_obs` | The probabilities each model gives |

It looks like a shopping list. Most of the items are one line of code. The interesting ones are `prep`, `recall` and `negative_impact`, so we'll take those slowly.

## Eleven in a hundred

The training file next to this page holds 4400 customers. Plain Python is enough to count them:

```python
import csv

with open("data/data_train.csv", newline="") as f:
    labels = [int(row["label"]) for row in csv.DictReader(f)]

yes = sum(labels)                       # a yes is a 1, so the sum counts them
no = len(labels) - yes
prep = round(yes / len(labels), 3)      # the share the task asks for
print(yes, no, prep)

# what each side weighs with class_weight={0: prep, 1: 1-prep}
print(round(yes * (1 - prep)), round(no * prep))
```

```text
512 3888 0.116
453 451
```

512 said yes, 3888 said no. Left alone, a model hears "no" almost eight times for every "yes", and learns the lazy lesson from the top of this page.

Now look at the second line of output. The weights are crossed on purpose: every no counts for 0.116 and every yes for 0.884. Added up, the two sides weigh the same. That's all `class_weight` does here: it gives the small group a microphone.

What does the microphone change?

## Recall: how many of the yeses did we find?

**Recall** is the share of the real yeses that the model catches. The lazy model has a recall of 0, and that's why the task asks for recall and not for accuracy. (More on that trap: [the accuracy paradox](/fields/tabular-data/data-evaluation/classification/accuracy-paradox.md).)

Here is the same logistic regression with and without the weights, on the 4400 training customers:

| | No weights | With the weights |
|-|-|-|
| Yeses found, of 512 | 106 | 393 |
| Recall | 0.207 | 0.768 |
| False alarms | 63 | 784 |
| Accuracy | 0.893 | 0.795 |

The weighted model finds almost four times as many future customers, and its accuracy got *worse*. It pays with false alarms: twelve times as many calls to people who will say no.

Is that a good trade? A phone call is cheap and a new deposit isn't, so probably. If a false alarm meant blocking somebody's card, you'd think again. The numbers don't decide that. You do, and saying so in the interview is worth more than the code.

> [!NOTE]
> These numbers come from the small solver folded at the end of this page, not from scikit-learn, which wasn't installed where it was written. It minimises the same formula, all the way to the bottom. scikit-learn may stop earlier, at `max_iter=50`, so its numbers may differ from these.

On the 100 test customers the weighted model finds 6 of the 7 yeses, a recall of 0.857. Lovely, but one customer more or less moves that by 14 points. Seven people aren't a test, they're a dinner party.

## The whole function

```python
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import recall_score

def to_numbers(df):
    df = df.copy()                      # never change the caller's data
    # the yes/no columns are the ones that hold nothing else
    yes_no = [c for c in df if set(df[c].unique()) <= {"yes", "no"}]
    df[yes_no] = (df[yes_no] == "yes").astype(int)
    return df

def identify_customers(data_train, data_test):
    # step 1: words to numbers, then set the answers apart
    x_train, x_test = to_numbers(data_train), to_numbers(data_test)
    y_train, y_test = x_train.pop("label"), x_test.pop("label")

    # step 2: the share of yeses, and the crossed weights
    prep = round(float(y_train.mean()), 3)
    weights = {0: prep, 1: 1 - prep}

    # steps 3 and 4: the two models, with the settings from the task
    lr = LogisticRegression(class_weight=weights, random_state=0, max_iter=50)
    rf = RandomForestClassifier(max_depth=10, random_state=0,
                                n_estimators=30, class_weight=weights)
    lr.fit(x_train, y_train)
    rf.fit(x_train, y_train)

    def recalls(model):                 # step 5 happens inside: predict
        return (recall_score(y_train, model.predict(x_train)),
                recall_score(y_test, model.predict(x_test)))

    # a minus sign means: when this goes up, the chance of a yes goes down
    negative = [c for c, w in zip(x_train.columns, lr.coef_[0]) if w < 0]

    # pair every column with its importance, biggest first, keep five
    top5 = sorted(zip(x_train.columns, rf.feature_importances_),
                  key=lambda pair: pair[1], reverse=True)[:5]

    return {
        "onehot_train": x_train, "onehot_test": x_test,
        "prep": prep,
        "negative_impact": negative,
        "feature_importance": top5,
        "lr_recall": recalls(lr), "rf_recall": recalls(rf),
        # column 1 is the probability of label 1, one number per customer
        "lr_obs": lr.predict_proba(x_test)[:, 1],
        "rf_obs": rf.predict_proba(x_test)[:, 1],
    }
```

This function was **not run** here, for the same reason as above; it's written against the scikit-learn documentation. So there are no random forest numbers on this page: I'd rather leave a hole than guess them.

Two footnotes on the task. Its text says `max_inter`; the parameter is `max_iter`. And it describes `lr_obs` only as "the probability of variables", which could mean several things. I read it as each test customer's chance of a yes. In a real interview, ask.

One line in there is the most common place to slip.

## A small number is not a negative number

`negative_impact` wants the columns that push *towards no*. In a logistic regression every column gets a coefficient, and the **sign** tells the direction. These are the five lowest and all the positive ones, from the weighted fit:

| Column | Coefficient | Pushes towards |
|-|-|-|
| `if_housing` | -1.09 | No |
| `education_primary` | -0.82 | No |
| `occupation_own-business` | -0.74 | No |
| `if_loan` | -0.65 | No |
| `occupation_cleaner` | -0.62 | No |
| `account` | 0.00002 | Yes |
| `duration` | 0.005 | Yes |
| `occupation_student` | 0.20 | Yes |
| `if_active_selling` | 0.61 | Yes |
| `occupation_retired` | 0.64 | Yes |

Fifteen of the twenty are negative. A housing loan or another loan lowers the chance; being retired or a student raises it. (The job columns are compared with the customers whose job has no column of its own.)

It's tempting to sort by size and take the smallest. The [notebook next to this page](/problems/interview-assessment-problems/question-machine-learning-classifier/solution.ipynb) does that, with `abs()`, and with these coefficients it would pick `account`, `duration` and `age`. Two of those three push towards *yes*.

And don't read `account` as useless because its number is tiny. It's the effect of **one more euro** in the account. A thousand more is a different conversation. Coefficients of columns with different units can't be compared by size.

<details class="callout tip hint ari">
<summary>Ari's rule: read the sign first, and the size only after the units</summary>

The sign says which way a column pushes, whatever it's measured in. The size says how much *per unit*, and one euro, one year and one yes are very different units. Rescale the columns first if you want to compare sizes.

</details>

Which brings us to the column you were asked to doubt.

## The column that knows too much

The task calls `duration` "the time of being a bank customer". This data looks a lot like the public [Bank Marketing data set](https://archive.ics.uci.edu/dataset/222/bank+marketing): a Portuguese bank, selling term deposits by phone, with an age, a balance, housing and personal loans, a job, an education. There, `duration` is the *length of the last phone call, in seconds*.

That it's the same data is my reading of the columns; the task doesn't say. But look what depends on it. In the training file, half of the yeses have a `duration` above 430, and half of the noes are below 161. If those are seconds, it makes sense: people who hang up after two minutes rarely open an account.

And then the column is useless for the job. We want to know **whom to call**, and the length of a call is known when it's over. A model that uses it is reading tomorrow's newspaper. This is called **data leakage**.

Here is the weighted regression again, without that column:

| Training customers | With `duration` | Without |
|-|-|-|
| Recall | 0.768 | 0.629 |
| False alarms | 784 | 1412 |

Worse on both counts, and more honest. In the interview, build what the task asks, with the column. Then say this sentence: *"Before I'd use it, I'd check when `duration` is known."*

## Before you compare notes with the notebook

The notebook is the original attempt, kept as it was. It has no saved results, and it differs from the task in a few places:

| In the notebook | What the task asks |
|-|-|
| `negative_impact` holds the three coefficients closest to zero | The negative ones |
| `rf_recall` gives the training recall twice | Train, then test |
| `feature_importance` has names only | Pairs of name and importance |
| The key is called `prop` | `prep` |
| The returned DataFrames still contain `label` | Without it |
| `lr_obs` and `rf_obs` are row numbers, sorted by probability | The probabilities |

None of those would raise an error. Nothing in Python tells you that you answered a different question, and that may be the most useful thing this assignment teaches.

<details>
<summary>The small solver behind the numbers (plain Python, takes a few seconds)</summary>

```python
import csv, math

def load(path):
    word = {"yes": 1, "no": 0}
    with open(path, newline="") as f:
        return [{k: word[v] if v in word else int(v) for k, v in row.items()}
                for row in csv.DictReader(f)]

train, test = load("data/data_train.csv"), load("data/data_test.csv")
names = [c for c in train[0] if c != "label"]

def chance(w, x):                       # the logistic curve: any number to 0..1
    return 1 / (1 + math.exp(-sum(a * b for a, b in zip(w, x))))

def solve(A, b):                        # solve A*x = b by elimination
    M, n = [row + [v] for row, v in zip(A, b)], len(b)
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(M[r][i]))
        M[i], M[p] = M[p], M[i]
        for r in range(n):
            if r != i:
                f = M[r][i] / M[i][i]
                M[r] = [a - f * c for a, c in zip(M[r], M[i])]
    return [M[i][n] / M[i][i] for i in range(n)]

def fit(cols, w_no, w_yes):             # Newton's method, 25 rounds
    n = len(cols) + 1                   # one extra for the intercept
    w = [0.0] * n
    for _ in range(25):
        # the L2 penalty of scikit-learn's default; the intercept is free
        g = w[:-1] + [0.0]
        H = [[float(i == j < n - 1) for j in range(n)] for i in range(n)]
        for row in train:
            x = [row[c] for c in cols] + [1]
            p, y = chance(w, x), row["label"]
            s = w_yes if y else w_no    # the class weight
            for i in range(n):
                g[i] += s * (p - y) * x[i]
                if x[i]:
                    k = s * p * (1 - p) * x[i]
                    for j in range(n):
                        H[i][j] += k * x[j]
        w = [a - d for a, d in zip(w, solve(H, g))]
    return w

def report(title, cols, w, data):
    said_yes = [chance(w, [r[c] for c in cols] + [1]) >= 0.5 for r in data]
    found = sum(s and r["label"] for s, r in zip(said_yes, data))
    alarms = sum(said_yes) - found
    total = sum(r["label"] for r in data)
    right = len(data) - alarms - (total - found)
    print(title, f"found {found} of {total}, recall {found / total:.3f},",
          f"false alarms {alarms}, accuracy {right / len(data):.3f}")

plain = fit(names, 1, 1)
weighted = fit(names, 0.116, 0.884)
fewer = [c for c in names if c != "duration"]
honest = fit(fewer, 0.116, 0.884)

report("no weights, train: ", names, plain, train)
report("weighted, train:   ", names, weighted, train)
report("weighted, test:    ", names, weighted, test)
report("no duration, train:", fewer, honest, train)

# the coefficients, lowest first
for value, name in sorted(zip(weighted, names)):
    print(f"{value:9.5f}  {name}")
```

```text
no weights, train:  found 106 of 512, recall 0.207, false alarms 63, accuracy 0.893
weighted, train:    found 393 of 512, recall 0.768, false alarms 784, accuracy 0.795
weighted, test:     found 6 of 7, recall 0.857, false alarms 22, accuracy 0.770
no duration, train: found 322 of 512, recall 0.629, false alarms 1412, accuracy 0.636
 -1.09156  if_housing
 -0.82254  education_primary
 -0.74435  occupation_own-business
 -0.65465  if_loan
 -0.61704  occupation_cleaner
 -0.61241  occupation_services
 -0.56827  occupation_production
 -0.56433  occupation_unemployed
 -0.45052  education_secondary
 -0.42159  occupation_management
 -0.35179  occupation_technician
 -0.23777  if_default
 -0.21457  if_marital
 -0.02102  education_unknown
 -0.00906  age
  0.00002  account
  0.00504  duration
  0.19594  occupation_student
  0.60553  if_active_selling
  0.64426  occupation_retired
```

</details>

## References

- [LogisticRegression](https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html), [RandomForestClassifier](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.RandomForestClassifier.html) and [recall_score](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.recall_score.html) in the scikit-learn documentation
- [The formula behind the logistic regression](https://scikit-learn.org/stable/modules/linear_model.html#logistic-regression), including the class weights and the penalty
- S. Moro, P. Rita and P. Cortez, [Bank Marketing](https://archive.ics.uci.edu/dataset/222/bank+marketing), UCI Machine Learning Repository, 2014, [doi:10.24432/C5K306](https://doi.org/10.24432/C5K306)
- The counting and the solver were run on Python 3.14, on the two CSV files in the `data` folder.
