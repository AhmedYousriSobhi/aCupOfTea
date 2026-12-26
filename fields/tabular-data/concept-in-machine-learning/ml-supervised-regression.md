
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/concept-in-machine-learning/">Concept in Machine Learning</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/concept-in-machine-learning/ml-supervised-regression">📍 Find in the palace</a></nav>

# The Column That Raised R² and Broke the Model

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 26 min read · Updated 15 Dec 2026</div>


> **Part of [machine learning concepts](/fields/tabular-data/concept-in-machine-learning/README.md).** A regression model that scores better every time you add a column is not getting better. By the end you'll know what R² can and cannot tell you, what to do about too many columns (Ridge, Lasso, feature selection), and the traps on the way (leakage, the dummy-variable trap, scaling). Layla and her model are invented. The numbers are real, from scripts on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Layla's twenty useless columns

Layla has 30 rows of data and a real signal in one column. Her R² is `0.71`. She adds a column of random numbers and R² goes up. She adds more, and R² climbs to the high eighties. Nobody told her that, with no real signal in the new columns, it would. She scores the model on 1000 rows it has never seen, to check:

<details class="callout note hint">
<summary>Quick hint: What is a train and a test set?</summary>

Training rows are the ones the model learns from. Test rows are held back and never shown to it, so the score on them says how it will do on data it has not met.

</details>

```python
import numpy as np                              # arrays and least squares

rng = np.random.default_rng(5)                  # seeded: every run matches
n = 30                                          # 30 rows to train on
x = rng.normal(size=(n, 1))                     # the one column that matters
y = 2 * x[:, 0] + rng.normal(size=n)            # target: 2*x plus noise
x_t = rng.normal(size=(1000, 1))                # 1000 fresh test rows
y_t = 2 * x_t[:, 0] + rng.normal(size=1000)     # their targets, same recipe
junk = rng.normal(size=(n, 20))                 # 20 columns of pure noise
junk_t = rng.normal(size=(1000, 20))            # the same junk for the test rows


def r2(y_true, y_pred):                         # R2 = 1 - SSE / TSS
    sse = np.sum((y_true - y_pred) ** 2)        # SSE: error left unexplained
    tss = np.sum((y_true - y_true.mean()) ** 2) # TSS: total variation
    return 1 - sse / tss                        # share of variation explained


print("junk columns  train R2  test R2")        # table header
for k in [0, 5, 10, 20]:                        # add more and more junk
    a = np.column_stack([np.ones(n), x, junk[:, :k]])        # train features
    a_t = np.column_stack([np.ones(1000), x_t, junk_t[:, :k]])  # test features
    w = np.linalg.lstsq(a, y, rcond=None)[0]    # ordinary least squares
    print(f"{k:>12}  {r2(y, a @ w):8.3f}  {r2(y_t, a_t @ w):7.3f}")  # one row
```

```text
junk columns  train R2  test R2
           0     0.712    0.778
           5     0.760    0.739
          10     0.774    0.712
          20     0.876    0.396
```

The `train R2` column only goes up as junk columns arrive: `0.712`, `0.760`, `0.774`, `0.876`. The `test R2` column goes down, from `0.778` to `0.396`. With 20 junk columns and 30 rows, the model is mostly remembering the 30 rows.

> **Takeaway:** R² on the training rows can never fall when you add a column, so a rising R² alone proves nothing. Compare train with test, every time. The rest of this page is the toolbox around that one fact.

<details class="callout tip hint ari">
<summary>Ari's rule: a column that can't lower the score isn't earning its place</summary>

Adding a feature can only raise or keep the training R², because the model can always set its weight to zero. So judge features on rows the model has not seen.

</details>

## When you know the process, and when you don't

Traditional Statistical Modeling, we often know a good deal about the underlying process, thus we can choose a model of analysis that closely approximates that underlying process and use this to develop a predictive model.

Machine Learning on the other hand, we often know less about the underlying process or it's too complicated to express, instead we learn or we approximate the equation from the data. Function approximation enables future values to be pridected using the machine learning model.

## Where machine learning sits in AI

Thinking Humanely -> Thinking Rationally | Acting Humanely -> Acting Rationally

The focus of machine learning will be honing in more on the "Thinking" processes (Thinking Humanly Thinking Rationally), and whether we're trying to think specifically in regards to humanely or rationally will depend on our hope for the outcome.
- Ex- With marketing we want to see how humans will react to certain comgaigns, whereas with supply chain optimization, we want to come up with the most rational means of producing and delivering products.

Thus Machine Learning will fall into the subset of AI define as when our machine is able to Learn.

## A model is a map

A model is a small thing that captures a larger thing, a good model is going to omit unimportant details while retaining what's important.
- Ex- World map, which represents a much larger reality.

In choosing the right representation or model, we always reduce the amount of information covered, but we need to do so in a way that preserves the features or relationships that we're interested in.

A good model is able to do both; capture the important relationships and also reduce the complexity of a real world phenomenon enough for us to be able to take it in and understand and represents that real world.

## Explain it, or predict it?

### Interpretation
We're going to be training our model with the focus of finding insights about the data.

In the inerpretation approach, we look to our parameters to provide insight into our system. Generally, this will give us an idea of the different features that are providing the most value in predicting our outcome variable (target).

So our focus here is trying to understand the underlying difference in features that are going to affect our outcome variable (target).

The workflow will be gather x, y; train model by finding the parameters that gives the best prediction, but our main focus will be on the parameters themselves rather than the best prediction. So while we are indeed finding the best prediction, we may choose a less complex model to actually learn, so we're optimizing for a specific model with high interpretability, rather than a model that may have high prediction power below interpretability since high interpretability is going to be our focus.

|Examples|
|--|
|Customer demographics vs sales data, where we care more about the loyalty by segments, in other words, what's driving sales rather focusing on predicting what the future sales will be.|
|Figure out the right safty features that will prevent accidents, so how can we adjust our safty features to prevent as many accidents as possible, rather than just trying to predict how many accidents a certain car will have, which would be important in its own right, but different in regards to our interpretation vs prediction trade-off.|
|It could be the effect of our marketing budget on movie revenue, so we will know how much should we spend on our marketing budget, what does its effectiveness, rather than just trying to guess what a certain movie will actually have in box office revenue, which is again, is important in its own right.|

### Predection
With the prediction approach, we're focusing on how well our predictions will do compared to the actual values.
   
The focus here will be on performance metrics, this will just be some quantitatiev measure of the closeness between y_prediction and y, without focusing on interpretability, we risk having a black-box model, this will happen more often when we move to more complicated models like deep learning.

|Examples|
|--|
|We many not have the ability to control many features for customer churn, all we care about is correctly predicting the likelihood of a certain customer to churn.|
|When predicting whether a certain customer will default, we will care much more about getting it right that getting the underlying interpretation (focus on predicting load defualt).|
|Given past purchase history, what we can predict is just the future purchases, and that maybe more important that tying to figure out what the underlying factor is in regards to figure out those future purchases.|

For all these examples, we obviously would like to have interpretability of the underlying model, but if we think back to the interpretability examples, we obviously also wanted good prediction for those.

The idea is that there's often going to be a trade-off, and when we're using supervised machine learning for our own business example, we will have to think between choosing between a model that has high interpretability and a model that has high level of prediction, and that will have to be defined by your given business objective.

## R²: how much of the wobble did the model explain?

Layla's table used it, and this is how it works.

![R2 Score](https://www.investopedia.com/thmb/lvCmuo4Is4GX_i7KWIc0S7G5iT8=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/R-Squared-final-cc82c183ea7743538fdeed1986bd00c3.png)
![R2 Formula](https://www.freecodecamp.org/news/content/images/2022/08/image.png)

R2: Coefficient of Determination

The first component is going to be the sum squared error SSE, and that's going to measure the distance between truth and our predictions.

The second part is going to be the total squared error TSS, which measures the distance between the truth and the average values of the truth.

So sum of squared error is the unexplained variation from our model, and the total squared error is the total variation.

So R2 is a measure of the explained variation by our model: 1 - (SSE/TSS), so we say how well our model explain the variation from the mean? How much was it able to reduce the amount of unexplained variance?

The Sum of Squared Errors (SSE) can be used to select the best-fitting regression model. Thus the closer this metric to 1 the better we did in regards to explaning the overall variance.

> [!NOTE]
> The sentence above names the wrong metric: the sum of squared errors (SSE) is an error, so smaller is better, and it is R² that is better the closer it is to 1. R² is `1 - SSE/TSS`, as the paragraph before it says. See the scikit-learn page on R² in the references. The paragraph is kept as originally written.

Note: keep in mind that as we make any model more complex, we can better fit to every single data point if we'd like, so we can always for example add on more features, and even if those features don't have any predictive power, they will never bring down the R2 score. If you think about it if you were to add on another feature and it didn't have any predictive power we could just set that coefficient to zero and it wouldn't bring down our R2 because we will still be explaining the same amount of variation.

## Transforming features and target

Making our target variable normally distributed often will lead to better results, but it is not necessary for linear regression for the target variable to be normally distributed, it may help and it's worth trying, but it's not necessary.

What is necessary for linear regression is that our errors are normally distributed. If our target is not normally distributed, we can apply a transformation to it and then fit our regression to predict the transformed values.

Notes:
- For vanilla linear regression with no regularization, scaling actually doesn't matter for performance.
- If you're taking a log transformation of some variables, you're bring them down to a very similar scale as if you're doing normal scaling.

### Train-Test Split

Some transformations are done before we split the data into train and test like PloynomialFeatures which for example with degree= 2, will squares the features as well as interactions between each feature. Then we have something like StandardScaler which MUST be used after the train-test split, just keep in mind to apply it for both train and test.

When doing train-test splits make sure that your splits are independent from one another, often, parts of your test data can end up leaking into the training data, so that it's not really unseen data, and we would actually learn to that test data. (__Data Leakage__)

### One-Hot Encoding
When we do linear regrssion with one-hot encoding, for example; one-hot encoding if the location is beachfront or not .

| | | |
|-|-|-|
|1|0|5|
|0|1|4|

As we can see here, the first column is corresponding to beachfront and the second not beachfront and the third is the price, if we don't drop one of these columns, we can end up with an infine amount of different coefficients. 

In order to define coefficient for the first column and second column, so imagine if we'r trying to get to the numbers 5 and 4 and start off with the intercept equal to 1 and then the coeeficient for our first column would be 4, so 1 + 4 = 5, but we also can start with the intercept being equal to 5 and the first coefficient equals to 0 thus 5 + 0 = 5, so if we don't drop one of these columns (column one -beachfront- or column 2 -not beachfront-), we can end up with an infinite amount of what your INTERCEPT  would be, because the first column and second column are completely dependent on one another; there is complete multicollinearity: when the first column is one the second column is always zero and vice versa. So let's say we drop column 2 -not beachfront- [1, 5] [0, 4], then we can only have one option, for the second row our intercept will have to be 4, because we only have one coefficient which is -is is beachfront?- so for second row 4 + 0 = 4.

So that's the danger of multicollinearity, it probabily won't affect predictions, but it will affect the interpretability, but still best practice will generally be to drop one of these columns.

```python
ohe= OneHotEncoder(drop= 'first')
```

One huge advantage of ohe over get_dummies is ohe returns a sparse matrix, which actually going to save alot of memory.

![compare ohe vs get_dummies](https://i.ytimg.com/vi/PJ3E45AopM8/maxresdefault.jpg)

### The trap, run for real

The page's own two rows, run in numpy. With both dummy columns and an intercept, the matrix has fewer independent columns than coefficients, so more than one answer fits perfectly:

```python
import numpy as np                           # arrays and linear algebra

# columns: intercept, beachfront, not beachfront
both = np.array([[1, 1, 0], [1, 0, 1]])      # keep both dummy columns
price = np.array([5, 4])                     # the prices from the page
print("rank with both columns:", np.linalg.matrix_rank(both), "of 3")  # 2 < 3
for w in ([1, 4, 3], [5, 0, -1]):            # two different coefficient sets
    print("coefficients", w, "predict", both @ w)  # both give exactly 5 and 4

one = both[:, :2]                            # drop 'not beachfront'
print("rank with one dummy:", np.linalg.matrix_rank(one), "of 2")   # full rank
print("the one answer:", np.linalg.solve(one, price))  # intercept 4, slope 1
```

```text
rank with both columns: 2 of 3
coefficients [1, 4, 3] predict [5 4]
coefficients [5, 0, -1] predict [5 4]
rank with one dummy: 2 of 2
the one answer: [4. 1.]
```

Two different sets of coefficients predict `5` and `4` exactly. Drop one dummy column and there is a single answer, which is the argument above in four lines of output.

## Cross-validation: more than one test

A better way to validate our model is to use Cross Validation which going to calculate error across multiple train-test splits then we will average the resulting error for each one of these errors, it's going to take more time, however, the performance measure is going to be more statistically significant. 

Note that: the validation set must be mutually exclusive (independent and no overlap) from all of the other validation sets.

### KFold
With KFold the training set can overlap but the test set have to be exclusive so that we are looking at different test sets every single time.

Pipeline; pipelines are going to allow you to chain together multiple operators on your data as long as they each have fit method, and then on
    top of that, every step leading up to the last step has to have a fit and transform so that the output of one can be the input of the next step,
    so you can chain together more than two steps as long as each one of those steps has fit_transform, and the last step has fit.

A high variance of parameter estimates across cross-validation subsamples indicates likely overfitting.

For a dataset with M observations and N features, Leave-one-out cross-validation is equivalent to k-fold cross-validation with k =M-1.

> [!NOTE]
> With M observations, leave-one-out has M splits, each holding out one observation, so it is k-fold with k = M, not M-1. See the scikit-learn page on cross-validation in the references. The sentence is kept as originally written.

When using polynomial features and let's say we get X and then X^2 which is a non-linear relationship between that feature and the target y, but the resulting algorithm is STILL LINEAR regression, since the outcome is still going to be a linear combination of the features that we have transformed into square of the original X variable that we are working with.

The non-linear relationship between one feature and the other is not going to make the algorithm non-linear as the algorithm itself still a
    linear combination of the different features that we have now created.

In K-fold cross-validation, how will increasing k affect the variance, increasing k will usually increase the variance of estimated parameters.

## Bias and variance, the short version

Bias
- Bias is a tendency to miss,
- So for high bias and low variance: We are consistent, but we are consistently missing our target. That's our tendency to miss.

Variance
- Variance is tendency to be inconsistent
- So for low bias and high variance: So low bias means you won't have tendency to miss, but because high variance you be fairly inconsistent.

Idealy, we want to have low bias -less tendency to miss- and low variance -less tendency to be inconsistent-

We want to think about this tendency of our models as the expectation of out-of-sample behavior over many training set samples, so something like cross-validation would refer to our tendency to have high or low variance as well as high or low bias given our hold out sets. So that's going to allow us to understand whether or not we have high bias, high variance, both high, or both low.

For Better Explanation of Bias-Variance, Please refer to chapter: [fields/tabularData/dataEvaluation/modelBehaviour/biasVarianceTradeOff](/fields/tabular-data/data-evaluation/model-behavior/bias-variance-trade-off.md)

## Where the error comes from

|Source|Explanation|
|--|--|
|__The model itself can be wrong (Bias)__|This will generally refer to models that are not doing well in identifying the relationship between our feature and target. This will generally be a bias model where our predictions are fairly consistent, but due to the model choice not properly defining the relationship between the X and y variable, we are consistently getting the wrong prediction.|
|__The model can be unstable (Variance)__| This generally relate to models with high variance, we can think our models are too perfectly identifying the relationship between X and y. So it's actually incorporating random nosie besides the actual underlying function, and in that effort to perfectly define that relationship it may become unstable in their predictions. |
|__Unavoidable randomness (Irreducible Error)__| All our models are going to depend on real-world data, where there will always be a level of randomness within each one of our data points that we collect that could not be perfectly predicted. The idea is to find a model that finds the actual relationship while avoiding accidentally trying to incorporate this information that is just random noise.|
|__Bias__|Tendency of prediction to miss the true values, this can happen due to either missing infromation or overly simplistic models; think we are biased to the simplicity of our model or we are biased to the missrepresentation of our data given that missing data.<br><br>High bias will happen when we missed the real pattern of our data, and we can associate high bias with the concept of underfitting or there not being enough complexity in our model.|
|__Variance__|Tendency of prediction is fluctuate, this is generally characterized by very high sensitivity of our output to small changes in our input.<br><br>If you think about our overfit models that were too complex, we notice how a slight change in X values can end up with drastically different outcome y given the high fluctuation of our model.|

Model adjustments that decrease bias will often increase variance, and vice versa, we either biased to a very simple model or we can have high variance (high sensitivity) due to an overly complex model.

## Regularization: charging the model for being complicated

The means by which our machine learns the parameters from the data is that we try minimize some cost function, for example minimizing the mean squared error for linear regression.

The new cost function with regularization will be that original cost function lets call it M(w), plus lambda multiplied by R(w), where R(w) is just going to be a function of the strength of our different parameters.

The regularization portion (lambda * R(w)) is added onto our original cost function so that we can penalize the model extra if it is too complex, essentially, this will allow us to dumb down the model, so the stronger our weights (the stronger our parameters), the higher this cost function (lambda * R(w)) is going to be, and we're trying to ultimately minimize this, so we're not going to be able to fit it as closely to the actual training data.

The lambda is going to add a penalty proportional to the size of the strenth of estimated model parameters, or it can be a function of these parameters, so the larger lambda is, the more we penalize stronger parameters, and again the more we penalize our model for being stronger and having stronger parameters, the less complex that model will be. That'll make it so that we are trying to mizimize the strenth of all of our parameters while minimizing our original cost function.

Therefore, we're going to increasing our original cost function according to how much we want to penalize our model for being more complex.

### Regularization as Feature Selection
Regularization perform feature selection by shrinking the contribution of features since it's going to take the contribution of each one of those features and eliminate or reduce them as it adds more weight to the penality.

So this is going to be most obvious with Lasso regression, for L1-reguralization this is accomplished by driving some of the coefficients in our linear regression down to zero.

It's going to be the same effect as manual removing some features prior to modeling, except that with Lasso, it'll find which ones to remove automatically according to some mathematical formula.

Another way to perform feature selection would be to just remove some of features right at the start, this would have to be done quantitatively, and a way that we can do this is remove a feature at a time and measure the predictive results via cross-validation, and if the feature elimination does improve the model on the holdout set or it doesn't reduce the error that much, then we would say that we can probably safely remove that feature and perhaps even generalize better if that feature was not included.

## Feature selection

### Why feature selection is improtant?
- Reducing the number of features can prevent overfitting
- For some models, fewer features can improve fitting time and/or results
- Identifying most critical features can improve model interpretability

Keep in mind with original Linear Regression cost function, scaling would not have a large effect on our eventual outcome, but with Ridge Regression's added coeffeicient weights to its cost function, scale will be of utmost importance, why?
- let's say X1 has value between 8 and 10, while X2 10000 and 20000 a 1 unit change will have a much larger coefficient in X1 compared to 1 unit change in X2, therefore if we end up with higher X1 coefficient we'll end up being highly penalized for X1 coefficient.

## Ridge: shrink everything

### Notes
The complexity penality lambda is going to be applied proportionally to the square of the coefficient values, so as we increase or decrease lambda what we're doing is increasing or decreasing the effect of the square of each one of the coefficient values.

The penalty term has the effect of therfore "shrinking" our coefficients towards 0, not exacly 0 like Lasso, but the higher the coefficient is the more the penality is, therefore we want to be reducing the size of those coefficients.

This is going to impose bias on the model, but also reduce variance; the idea of regularization is inherently to reduce variance, which  reduces the complexity of the model.

The penalty shrinks the magnitude of all of our coefficients by adding on the extra weight to our cost function, and larger coefficients are more strongly penalized because of the squaring  // M(w) + [lambda * sum(w^2)]
So a coefficient of 2 will be penalized x4 times as much as coefficient 1, because 1^2 = 1, and 2^2 = 4, so it will penalize larger weights even propotionally to the lower weight coefficients.

|Value of Lambda|Effect|
|--|--|
|For a high lambda| lambda value being high will be relative according to the coefficients that we have-, therefore we will end up with a high bias model -regularization was too much the model is now simple and cant fit well- because we put too much weight on the coefficients on our regularization term.|
|For a middle value| sweet spot- we have regularized our weights so it won't be as complex as with no regularization, but also it won't be as simple as the high lambda value |
|For extreamly low value of lambda (even 0)| we won't have any regularization term.|

So as lambda increases the standardized coefficients should decrease so there should be inverse relationship, BUT we may see feature coefficient that can increase -temporary- while increasing lambda and other features are decreasing, and that would just be something due to multicollinearity, and at a certian point that feature will decrease as well, so all features decrease monotonically towards 0 once it reaches a certian threshold.

It's possible that variance reduction may actually outpace the bias increase, so we can find a better fit model without having to increase bias too much, so what we mean is we can reduce the complexity while still consistently having enough information to show that relationship between X and y in our training set.

The idea here being that there may not necessarily be a linear trade-off between variance and bias, so we may be able to reduce complexity for some time while barely affecting the bias, and this may happen if we're starting with an extreamly overfit model and we can keep reducing variance without increasing that bias.

## Lasso: zero some out

Also Known for __Least Absolute Shrinkage and Selection Operator__

The main diiference between Lasso and Ridge is how we penalize the coefficients, with Ridge (L2), we use the coefficient squared, while with Lasso (L1) we'll be using the absolute value of each one of these coefficients

Lasso is directly propotional to the absolute value of the coefficients, rather than with Ridge where it's propotional to the square of the coefficients so don't be askewed by the outliers.

Similar Ridge this will work by giving the user a mean to reduce complexity, an increase in lambda again will raise the bias and lower the variance and our complexity.

Lasso is more likely than Ridge to perform feature selection, meaning it's more likely to completely zero out certain coefficients

The larger values of the coefficients are still going to be penalized, but again not as strongly as Ridge, with Ridge we squared the coefficients, so larger values had even more of a penality in relation to the coefficients.

The fact that it's going to selectively shrink some coefficients compared to Ridge which is more likely to shrink all the coefficients at once. Lasso therefore actually eliminate certian features and perform feature selection for you, but it worth knowing that Lasso is slower to converge than Ridge due to the underlying optimization solution, so keep in mind the computation timing which will be faster for Ridge vs. perhaps higher interpretability of Lasso because once you remove certian features you can get a better idea of which features are actually improtant

### Ridge and Lasso on the same table, measured

Both penalties, on a table with 30 rows and 15 columns where only the first three columns matter (the other twelve are noise). Scaling uses the training rows only, as the train-test section says. The script does Ridge and Lasso by hand, so no library is needed:

```python
import numpy as np                              # arrays and linear algebra

rng = np.random.default_rng(11)                 # seeded: every run matches
n, p = 30, 15                                   # 30 rows, 15 columns
true_w = np.zeros(p)                            # most columns do nothing
true_w[:3] = [3.0, -2.0, 1.5]                   # only the first 3 matter
x = rng.normal(size=(n, p))                     # training columns
y = x @ true_w + rng.normal(size=n)             # training target + noise
x_t = rng.normal(size=(1000, p))                # 1000 fresh rows
y_t = x_t @ true_w + rng.normal(size=1000)      # their targets
mu, sd = x.mean(axis=0), x.std(axis=0)          # scale using TRAIN rows only
x, x_t = (x - mu) / sd, (x_t - mu) / sd         # same scaling for both sets
y_mean = y.mean()                               # centre the target too


def ols():                                      # no penalty at all
    return np.linalg.lstsq(x, y - y_mean, rcond=None)[0]   # plain least squares


def ridge(lam):                                 # penalty on squared weights
    return np.linalg.solve(x.T @ x + lam * np.eye(p), x.T @ (y - y_mean))


def lasso(lam):                                 # penalty on absolute weights
    w = np.zeros(p)                             # start from all zeros
    for _ in range(300):                        # coordinate descent sweeps
        for j in range(p):                      # update one weight at a time
            r = (y - y_mean) - x @ w + x[:, j] * w[j]    # residual without j
            z = x[:, j] @ r                     # how much column j helps
            shrunk = max(abs(z) - lam * n, 0)   # soft threshold: small -> 0
            w[j] = np.sign(z) * shrunk / (x[:, j] @ x[:, j])  # new weight j
    return w                                    # small weights land on 0


def r2(w, a, b):                                # R2 on any rows
    return 1 - np.sum((b - y_mean - a @ w) ** 2) / np.sum((b - b.mean()) ** 2)


print("model        test R2  zeroed  weights on the 3 real columns")  # header
rows = [("OLS", ols())]                         # the baseline goes first
rows += [(f"Ridge {l}", ridge(l)) for l in (2, 10, 100)]  # mild to strong
rows += [(f"Lasso {l}", lasso(l)) for l in (0.1, 0.2, 0.6)]  # mild to strong
for name, w in rows:                            # one printed row per model
    print(f"{name:<11}  {r2(w, x_t, y_t):7.3f}  {int(np.sum(w == 0)):6}  "  # R2
          f"{np.round(w[:3], 2)}")              # first three weights
```

```text
model        test R2  zeroed  weights on the 3 real columns
OLS            0.828       0  [ 2.94 -2.68  1.53]
Ridge 2        0.817       0  [ 2.64 -2.45  1.45]
Ridge 10       0.721       0  [ 2.02 -1.93  1.11]
Ridge 100      0.189       0  [ 0.68 -0.67  0.25]
Lasso 0.1      0.893       3  [ 2.88 -2.64  1.43]
Lasso 0.2      0.908       7  [ 2.83 -2.5   1.31]
Lasso 0.6      0.854      12  [ 2.45 -2.06  0.8 ]
```

Read the columns: `test R2` is the score on 1000 fresh rows, `zeroed` counts weights that Lasso set to exactly zero, and the last column is the weights on the three real columns (true values `3.0`, `-2.0`, `1.5`).

- **OLS** (no penalty) fits the noise columns a little and scores `0.828`.
- **Ridge** shrinks everything and zeroes nothing. At `2` it barely moves; at `100` the weights are cut to a third and the test score falls to `0.189`. Too much penalty is the high-lambda row of the table above: a model too simple to fit.
- **Lasso** zeroes columns. At `0.2` it removes seven of the twelve noise columns and scores `0.908`, better than no penalty. At `0.6` it removes twelve, which also starts to cut the real weights, and the score drops to `0.854`.

In this run Ridge never beat plain least squares, and Lasso did, because most columns were useless. Change the data and the ranking can change, which is why the penalty strength is chosen by cross-validation.

## Elastic Net: a bit of both

Elastic Net is an alternative hybird approach, introduces a new parameter alpha tht determines a weighted average of L1 (Lasso) and L2 (Ridge) penalities.

## Recursive feature elimination: drop the weakest, repeat

It's the tool that sklearn provides to do feature selection recursively and automatically, the way it works is:
- First choosing the model; which model we want to limit the features of.
- Second we explicitly define how many features we want to end up with.
- Then RFE will repeatedly run the model, it will measure the different feature importances and recursively remove the less important features

The model that we choose to pass through must either have an attribute for the coefficients or for feature importance, and then the RFE will then eliminate the smallest value.

With that in mind we must ensure that we first scale our data if we're going to do something like linear regression so that each one of the coefficients that are linear regression learns are going to be measured on the same scale.

## Regularization under the hood

### The Analytic View
The analytic view is going to present the obvious, as we incur L1 and L2 penalties, we force our coefficients to be smaller thus restricting their plausible range.

Think a smaller range for coefficients must imply a simpler model with lower variance than a model with an infinite possible coefficient range.

When we eliminate features (Lasso L1), this is clear, how we're quickly eliminating that variance as we can just think of the difference between the possible solutions that are available for target y as a function of X only vs. being as function of X and X squared.

In regards to just shrinking coefficients (Ridge L2), so not necessarily eliminating coefficients we can think about how much that target y variable actually changes in response to a feature, so if the coefficient is close to 0, that's essentially saying that, that feature has almost no effects, whereas if the coefficient is large, a small change in that feature will have a large impact on our target variable y, thus it will be higher sensitivity to a change in that feature and thus a higher vaiance in that underlying model.

## Never again

- Never trust R² on the rows the model trained on. Always put the train score and the test score side by side.
- Never fit a scaler on all the rows before splitting. Fit it on the training rows and reuse it on the test rows.
- Never keep every dummy column plus the intercept. Drop one (`OneHotEncoder(drop='first')`).
- Never scale by habit when a penalty is involved. Ridge and Lasso care about the scale of each column; plain least squares does not.
- Choose the penalty strength (lambda) by cross-validation, not by the score on the training rows.

**Next:** the same two failures, told in more depth, are in [bias and variance](/fields/tabular-data/data-evaluation/model-behavior/bias-variance-trade-off.md).

## 📜 The Scroll (keep this)

```text
R2              1 - SSE/TSS; never falls on train when you add a column; judge on test rows
split first     train/test split, then fit scalers on train only; leakage = test info in training
dummies         drop one column per category, or the intercept is not unique
cross-validate  mutually exclusive validation sets; leave-one-out is k-fold with k = M
ridge (L2)      penalty on squared weights: shrinks all, zeroes none; scale matters
lasso (L1)      penalty on absolute weights: zeroes some, slower to converge
elastic net     weighted average of L1 and L2, controlled by alpha
RFE             fit, drop the weakest feature, repeat until N features are left
```

**Takeaway:** more columns always flatter the training score. Regularization and feature selection are how you stop paying for columns that do nothing.

## References

- [scikit-learn: R² score (coefficient of determination)](https://scikit-learn.org/stable/modules/model_evaluation.html#r2-score)
- [scikit-learn: cross-validation, leave-one-out](https://scikit-learn.org/stable/modules/cross_validation.html#leave-one-out-loo)

## Credits:

- IBM Coursera Specialization

<!-- related-block -->
<div class="see-also">

**See also**

- [Ninety-Nine Percent Accurate, and It Found Nobody](/fields/tabular-data/concept-in-machine-learning/ml-supervised-classification.md) — Supervised classification concepts, from the confusion matrix and metrics like precision, recall, F1 and ROC AUC to choosing an error metric, with KNN and other classifiers.
- [Predicting the Gaps, and Making the Data Too Tidy](/fields/tabular-data/data-processing/handling-missing-data/regression-imputing.md) — How to fill missing values by predicting them with a regression model built on the other features.
- [Regression Metrics: Which Kind of Wrong Do You Mind?](/fields/tabular-data/data-evaluation/regression/README.md) — A comparison of regression evaluation metrics, including MSE, RMSE, MAE, R-squared, MAPE, RMSLE, MedAE, explained variance, AIC and BIC.
- [The Model That Scored Zero Error and Failed in Production](/fields/tabular-data/data-evaluation/model-behavior/bias-variance-trade-off.md) — What bias and variance are, how they trade off, and the difference between a model that is consistent but inaccurate and one that is inconsistent but accurate.
- [Two Things Moving Together: Correlation and the Line](/fields/data-science/probability-statistics/inference/two-things-moving-together.md) — Correlation is the average product of paired z-scores, a number about straight-line togetherness only. The regression line is least squared walking applied to a line. Graph first, always.
- [XGBoost, from Ensembles and Boosting Up](/fields/tabular-data/data-modeling/xgboost/README.md) — A walk from ensembles, bagging and boosting through AdaBoost and gradient boosting to XGBoost, its architecture and its advantages.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.

</div>
