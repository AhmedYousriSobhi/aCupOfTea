
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/concept-in-machine-learning/">Concept in Machine Learning</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/concept-in-machine-learning/data-eda-analysis">📍 Find in the palace</a></nav>

# One Metric in Twenty Was "Significant"

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 35 min read · Updated 15 Dec 2026</div>


> **Part of [machine learning concepts](/fields/tabular-data/concept-in-machine-learning/README.md).** This page walks the whole workflow before the model: cleaning, exploring, transforming, then the statistics that tell you whether a result is real. By the end you'll know what to do about messy data, how to read a hypothesis test, and why testing many things at once fools you. Dina and her campaign are invented. The numbers are real, from scripts on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Dina's twenty metrics

Dina runs a marketing campaign that, unknown to her, changed nothing. She checks twenty metrics (visits, orders, basket size...) and, as everyone is taught, calls a metric "significant" when its p-value is under `0.05`. One of the twenty is. She reports it. Next quarter it vanishes.

<details class="callout note hint">
<summary>Quick hint: What is a p-value?</summary>

If the campaign really did nothing, the p-value is the chance of seeing a result at least as extreme as yours just by luck. A small p-value (under `0.05`, by convention) means "this would be unusual by luck alone".

</details>

To see how often that happens, the script below runs 4000 imaginary campaigns with no effect and counts how often at least one of twenty metrics looks significant. It also tries a stricter threshold (`0.05/20`, the Bonferroni correction, explained below), and measures how often each rule finds an effect that is really there (the "power"):

```python
import math                   # erf, for the normal curve
import numpy as np            # random numbers and arrays

rng = np.random.default_rng(12)  # seeded: every run matches
runs, tests, n = 4000, 20, 50  # 4000 campaigns, 20 metrics, 50 rows


def p_value(z):               # two-sided p for a z statistic
    return 1 - math.erf(abs(z) / math.sqrt(2)) # tail area outside +-|z|


def p_values(effect):         # p-values of one z-test per metric
    x = rng.normal(effect, 1, size=(runs, tests, n))  # metric values, sd = 1
    z = x.mean(axis=2) * math.sqrt(n)  # z = mean / (sd / sqrt(n))
    return np.vectorize(p_value)(z)  # p-value for each metric


null = p_values(0.0)          # campaign changed nothing
real = p_values(0.4)          # every metric moved by 0.4 sd
print("threshold   any false alarm in 20   power on a real effect")  # header
for name, alpha in [("0.05", 0.05), ("0.05/20", 0.05 / tests)]:  # 2 rules
    false_alarm = (null < alpha).any(axis=1).mean()  # >= 1 'significant' metric
    power = (real[:, 0] < alpha).mean()  # one real effect, found or not
    print(f"{name:<9}  {false_alarm:21.3f}  {power:24.3f}")  # one row per rule
print("formula 1 - (1 - 0.05)**20 =", round(1 - (1 - 0.05) ** tests, 3))  # page
```

```text
threshold   any false alarm in 20   power on a real effect
0.05                       0.643                     0.806
0.05/20                    0.051                     0.421
formula 1 - (1 - 0.05)**20 = 0.642
```

With the usual threshold, `0.643` of campaigns that did nothing still produced a "significant" metric. That is close to the formula in the last line, `0.642`. Dina was not unlucky; she was almost certain to find one. The stricter threshold cuts false alarms to `0.051`, but it also cuts the chance of catching a real effect from `0.806` to `0.421`.

> **Takeaway:** one test at `0.05` is a fair bet. Twenty tests at `0.05` is a lottery you win about two times in three. The rest of the page is the groundwork: how data gets clean, what a hypothesis test is, and what the p-value does and does not say.

<details class="callout tip hint ari">
<summary>Ari's rule: count your tests before you count your wins</summary>

Decide how many comparisons you will make before looking at any p-value, and set the threshold for that number. A "significant" result found by scanning twenty metrics is a candidate, not a finding.

</details>

## The workflow, start to finish

|Step|Description|
|--|--|
|Problem Statement|What problem are we trying to solve.<br><br>“A problem well-stated is a problem half-solved" by Charles Kettering, the head of research at General Motors |
|Data Collection|What data do we need to solve that problem |
|Data Exploration and Preprocessing|Expolre and analysis the collected data.<br><br>How should we clean our data so our model can use it |
|Modeling|Build a model to solve our problem |
|Validation|Did that model solve the problem |
|Decision Making and Deployment|Putting the model into production |

## Why dirty data hurts every part of the workflow

Decisions in analytics are increasingly driven by data and models, and key aspects of our Machine Learning Workflow are getting depend on cleaning data

|Aspect|Description|
|--|--|
|Ovservations| An instance of the data (usually a row of the dataset), if a row "an obsevation" is not clean, we are misrepresenting, to our model, the relationship between our features and our targets. |
|Labels| They have to be labeled correctly. |
|Algorithms| Which is the computer programs that estimate models based on avaliable data, we need to recognize that our algorithms are going to be learned assuming the data accurately represents a real world. |
|Features| The information we have for each observation, if the recording of certain features are out, such as transaction amounts or locations with fraud, think about how easily that can throw off fraud detection. |
|Model| The hypothesized relationship between observations and data, the model itself is going to be assuming that this is actual data representing real world. |

## How data gets messy

__Duplicate or unnecessary data__
- It bring extra weight to observations to our model or bring unnecessary noise.
- Pay attention to duplicate values and research why there are multiple values, it's a good idea to look at the features you bringing in and filter the data as necessary; be carful not to filter too much if you may use features later.

__Inconsistent text and typos__
- data will often depend on correct spelling, you have to have no extra spaces, capitalized vs non-capitalized letters, this will all lead to the same feature, the same value for a feature being categorized as different value within the same feature set, even though they should be categorized as the same.

__Missing data__
- Missing data is something that should be delt with to some degree no matter what, but too much in the wrong fields can lead to an inability to use certain features which otherwise may have been powerful predictors.

__Outliers__
- When outliers occur they can skew a feature disproportionately and make it difficult to find the (true/best fit) underlying model.
  
__Data sourcing issues__
- Multiple systems
- Different database types
- Combining data from on-premises and on-the-cloud

## Missing data: remove it, impute it or mask it

Remove the missing data, it'll quickly clean our data without having to guess an appropriate replacement value, on the other hand we may end up losing too much information, or biasing our dataset to some reason that the data is not collected for a particular field.

We can impute our data, and that means that we would be replacing our null values with either the mean, or the median, or even a more complex estimation of the value, the pro to this is that we don't lose full rows or columns that may be important to our model, but on the other hand we add another level of uncertainty to our model as this is now based on estimates of what we think that true value for that missing value should have been, and reduce variability.

We can mask the data, so that all of our missing values are their own category, this would be under the assumption that missing values are actually indicative of useful infromation, also the cons here is we add another level of uncertainty to our model.

Check markdown note regarding missing data in 'tabularData/dataProcessing/handlingMissingData'.

## Outliers: residuals and four policies

An outlier is an observation in data that is distinct from most other observations, typically these observations are aberrations, and do not accurately represent the phenomenon we are trying to explain through to our model.

Residuals: differences between actual and predicted values given your model, and they are going to represent model failure approaches that we can use in order to leverage residuals (detecting outliers):

- Standaradized Residual: which it's going to take our residual and divided by the standard error, the idea being here, if you have an outcome variables between 10 million and 100 million versus between 0 and 5, being off by 4 means much different thing given those different outcome ranges, so we want to standardized it according to those ranges.

- Deleted Residual: what we can do here is you remove that observation from the dataframe, and once you do that, you see what the new model will predict and see if there's a big difference between the original model and the model with deleted observation.

- Studentized Residual (Externally Studentized Residual): This is essentially just going to take our deleted residuals and standardize them.

Polices for outliers (what should we do):
- Remove them altogether; you don't need to worry about their effects, but you may have lost not only an important value, but the entire row related to that value.

- Assign; you can assign a different value to the outlier (mean, median, etc), again then you don't have to worry about the effects of this outlier on your model, but again you lose what may have been an important value, but here you won't lose the remainder of the row.

- Transform; we can transform the column that actually had the outlier something like the log transformation then that outlier given the new range, may no longer be an outlier.

- Predict; we can predict what that value would have been, we can do that:
  - By using similar observations.
  - By using regression and that can do a good job of predicting what that value would have been given the other features
  - Or we can just keep that value; the idea here that you will probably want to use a model that is resistant to outliers.

Check markdown note regarding missing data in 'tabularData/dataProcessing/handlingOutliers'.

## Exploratory data analysis: the first conversation with the data

EDA is going to be the approach to analyzing datasets to summarize their main characteristics, often with visual methods and statistical summary as well.

EDA is useful as it's like the initial conversation with data before getting started, this will determine if the data that we are looking at actually makes sense, or if we need further cleaning, or if more data is actually needed.

EDA will help us identify patterns and trends in the actual dataset, sometimes this can be as important if not more important than the actual findings from the modeling.

## EDA techniques

__Summary statistics__
- Average, Mean, Median, Min, Max, Correlations, etc.

__Visualization__
- Histograms, Scatter Plots, Box Plots, etc.

__EDA tools__
- Pandas; data wrangling or summary statistics
- Matplotlib, Seaborn for visualization

## Feature engineering and variable transformation

Before we move to modeling, we'll most likely need to adjust the raw data coming in, to optimize model performance.

Models used in Machine Learning Workflows will often be based off of some assumptions about the data, a common example is a linear regression models where it's going to assume a linear relationship between the observations and the target (outcome) variable.

The mathematical theory behind a linear regression is going to assume that our residuals from our model are going to be normally distributed Often the raw data that we get both the features and the target (outcome) variable can be negatively or positively skewed, and in real life that data can come in all shapes and sizes and data transformations can help the algorithm find a better solution that will end up having residuals that are actually normally distributed.

## Transformations: log and polynomial features

__Log transformation__
- Log transformation can be a useful way to find a linear relationship when the underlying raw data, which may not actually have a linear relationship. So the resulting algorithm will still be a linear regression, as the features now have been transformed, feature engineered, so that we can input those into the linear regression model.
- ```python
	y = a + b * log(x) # example a box office budget with diminishing returns.
  ```

__Polynomial features__
- We can estiamte higher-order relationships in this data by adding polynomial features, for example instead of only incorporating budget, we can incorporate budget squared as a feature and add more flexibility to our model and fit a linear model using these polynomial features, and again we will end up with a linear model even though we've included new features.

## Variable selection: encoding and scaling

Variable selection involves choosing the set of features to include in the model; variables must often transformed before they can be included in models, in addition to log and polynomial transformations, this can involve:

- __Encoding__
  - Converting non-numeric features to numeric features.
    - __Nominal__: Categorical variables take values in unordered categories (Red, Blue, Green; True, False).
    - __Ordinal__: Categorical variables take values in ordered categories (High, Medium, Low; Cold, Warm, Hot)
  
  - There are several common approaches to encode variables:
  	- __Binary Encoding__: Converts variables to either 0 or 1 and it's suitable for variables that take two possible values for example (True, False; Male, Female; Married, Not Married)
	- __One-hot Encoding__: Converts variables that take multiple values into binary (0, 1) variables, one for each category, this will create several new variables. (using one-hot will result to lose ordering)
	- __Ordinal Encoding__: Involves converting ordered categories to numerical values, for example (0, 1, 2, 3, ...), for this, we would have to take into account whether that ordering or the separation of categories is more important, as you are assigning a set distance between for example low and medium and high that may not actually exist.

- __Scaling__: 
  - Convert the scale of numeric data so they are on a comparable scale.
  - There are several approaches to scale features:

    - __Standard Scale__: Converts features to standard normal variables (by subtracting the mean and dividing by standard error), note this method slightly affected by outliers
    - __Min-Max Scale__: Converts variables to continuous variable in the (0, 1) interval by mapping maximum value to 1 and minimum value to 0, beware that this type of scaling is sensitive to outliers.
    - __Robust Scale__: It's similar to min-max scaling, but instead maps the interquartile range (75th percentile - 25th percentile) to (0, 1). This means the variable itself takes values outside of the (0, 1) interval.
  - The appropiate method of scaling or encoding depends on the type of feature.

> [!NOTE]
> The Standard Scale bullet says "dividing by standard error". Standard scaling divides by the standard deviation, not the standard error (the standard error is the standard deviation divided by the square root of the sample size). See the scikit-learn page on standardization in the references. The bullet is kept as originally written.

### The three scalers on one outlier

Take one column of incomes (in thousands) with a single outlier, and rescale it each way. The robust scaler here centres on the median and divides by the interquartile range, which is how scikit-learn's `RobustScaler` works:

```python
import numpy as np            # arrays and percentiles

income = np.array([38, 41, 43, 45, 47, 50, 52, 55, 400.0])  # one outlier
print("mean", round(income.mean(), 1), "median", np.median(income))  # skew

q1, q3 = np.percentile(income, [25, 75])  # quartiles for the robust scale
scaled = {                    # three ways to rescale the column
    "standard": (income - income.mean()) / income.std(),  # mean 0, spread 1
    "min-max": (income - income.min()) / (income.max() - income.min()),  # 0..1
    "robust": (income - np.median(income)) / (q3 - q1),  # centred, IQR = 1
}
print("scale      38    45    55   400")  # four of the nine values
for name, col in scaled.items():  # one row per method
    pick = col[[0, 3, 7, 8]]  # the first, middle, last normal, outlier
    print(f"{name:<9}", "  ".join(f"{v:5.2f}" for v in pick))  # show the values
```

```text
mean 85.7 median 47.0
scale      38    45    55   400
standard  -0.43  -0.37  -0.28   2.83
min-max    0.00   0.02   0.05   1.00
robust    -1.00  -0.22   0.89  39.22
```

The outlier (`400`) drags the mean to `85.7` while the median stays `47.0`. Min-max squeezes every normal value into `0.00` to `0.05`, because the outlier takes the whole top of the range. Standard scaling puts the normal values between `-0.43` and `-0.28`, close together, with the outlier at `2.83`. The robust scale keeps the normal values spread (`-1.00` to `0.89`) and lets the outlier sit far out at `39.22`, which is the point of it.

## A few notes before modelling

If you have a columns consists of all/mostly unique values eg: ID, that's not going to give us any predictive value for tying to run  a machine learning model, it can't learn anything if every single value for that column is a unique value.

We want to ensure that there's not too heavy of a multi-collinearity between each one of our features, as that can throw off our interpretation of something like linear regression (use pair plot to see that).

A side note: It's ok to have 'some' multi-collinearity when your doing multiple regressions.
- Check markdown note regarding missing data in 'tabularData/dataEda/correlation'.

## Estimation vs inference

__Estimation__: Is the application of an algorithm, for example taking the average; keep in mind that estimate is just going to give us an estimate of a certian parameter, such as the mean.

__Inference__: Invovles putting an accuracy on the estimate, for example standard error of the average; when performing statistical inference, we are trying to understand the underlying distribution of the population including our estimate of the mean.

## Machine learning and statistical inference

Machine Learning and Statistical Inference are similar, in both cases, we're using some sample data in order to infer qualities of the  actual underlying population distribution in the real world and the models that would have generated that data. When we say here our data-generating process, we can think of the linear model as an example of a data-generating process representing the actual joint distribution between our x and the y variable.

We may care about the whole distribution when doing machine learning, or just some features of our distribution, such as just getting the point estimate of for example our mean.

Machine Learning that focuses on understanding the underlying parameters and individual effects of all of our parameters require tools pulled from statistical inference. On the other hand, some machine learning models tend to only mildly focus on all these different parameters of the underlying parameters of our distribution, and just focus instead on prediction results, or just those estimates.

## Parametric vs non-parametric

A parametric model is a particular type of statistical model: it's also a set of distributions or regressions, but they have a finite number of parameters. 

So we can think here with ordinary least squares (OLS) with our linear models, where what we saw is that we had to predefine the number of coefficients according to the features or transformed features, that we were working with, and we had to assume also a linear distribution.

So that's going to be parametric and having the constraints that come along with it, so sometimes those will be a bit easier and quicker to solve, but on the other hand, they're going to be constrained compared to non-parametric models which won't have similar constraints

Examples of parametric models: 
- __Normal Distribution__: We see that there is a set equation for the normal distribution, and it's going to depend on a set number of parameters, namely the mean and the standard deviation, and that essentially going to be the parameters that will define what our normal distribution actually look like with the assumption that we were using the normal distribution.

- __Maximum Likelihood__: 
  - The most common way of estimating parameters in a parametric model is through Maximum Likelihood Estimation (MLE), the likelihood function is related to probability and is a function of the parameters of the model; for example, in the normal distribution those parameters were the mean and standard deviation.
  - The idea here is that our likelihood function is going to be a function of the parameters, to make this clear, think about the likelihood function as taking all of your data and saying, "What is the most likely value for the mean and standard deviation given the sample data that we see?". 
  - In general, what is the most likely parameters given our sample? And that's going to be your maximum likelihood estimation, then we choose the value of each of those parameters that's going to maximize that likelihood function, that's going to maximize what is most likely to occur given the data we have.

In non-parameteric statistics, we make fewer assumptions (our inference will not rely on as many assumptions); in particular, we don't assume that the data belong to any particular distribution (aka, distribution-free inference) This doesn't mean we don't know anything, we will be using insights from the data we have available.

Example non-parametric models: 
- Creating a distribution of the data (CDF; cumulative distribution function) using a histogram as the probability of where a certain value will fall according to the actual data, so we're not assuming a normal distribution or exponential distribution, but a distribution defined by the actual data that you've pulled from your sample.
- In this case, we wouldn't be specifying any of the parameters that we need for let's say a normal distribution.

## Common distributions

__Uniform Distribution__
- Uniform because it is a uniformly equal chance that you'll get any value within our range, you can think here, the chances of rolling a dice where a 1 is equally likely to 6 versus 3 versus 4, every single value is equally likely.

__Gaussian/Normal Distribution__
- The idea that the guassian/normal distribution being that common, being that the most likely value is going to be those values that are closest to the mean and those that are further out on either side are going to be equally unlikely the further away we move form the mean.

- With differnet means, define where the distribution will be on the graph, as well as the different standard deviations defining how spread out or pointed that curve is, where lower standard deviations means a tighter distribution.

- One of the major claims to fame that makes the normal distribution so popular is the Central Limit Theorem (CLT); the idea behind the CLT is that if you take the average value from a bunch of samples, so you have a bunch of random samples and you take the average value of each one of those random samples, the distribution of those averages is going to a normal distribution if we have enough values.

- Also in the real world you see this in examples such as height, where most people are going to be close to the average height and it's very unlikely to be at the extremes of the average.

__Log Normal Distribution__
- The idea being that if you took the log of this variable, then you have the normal distribution, we can see that in dealing with skewed data take the log transformation about data and end up with a more normally distributed dataset. Now if we see, the tighter we are around the mean values in regards to the standard deviation, the closer it looks to the normal curve.
   
- If you think about there being large outliers, then we'll have a larger tail, and we'll have a bigger standard deviation, because it's more spread out and therefore you'll be further away from normal.

- A common place that you'll see this distribution in the real world is most times when dealing with money, such as household income where most people are averaging around, lets say the left side of the distribution (eg, 60000 of a median income) and then you have large outliers out to the right (billionaires and so on)

__Exponential Distribution__
- Where most of the values closer to the left side and the idea is that it'll often be used to say what is going to be the amount of time before the next event.
- For example, the time between when you and someone else ends up watching a youtube video, so the time will be, let's say 1 minute and then assume someone else watches, then you restart and most people are around 1 minute whereas at some point there's this long spread out, some type of break that's less likely to happen where it takes 10~15 minutes before the next person watching this video.

__Poisson Distribution__
- A good way to think about this in the real-world is the number of events that happened during a certian amount of time, an example for it is how many people are going to watch a youtube video in the next 10 minutes? If the Lambda parameter is 1, then we'd say most of the time there's only 1 person that watches this video every 10 minutes, and it's tight around that 1, but if it's something like lambda = 10, then 10 people watch it every 10 minutes, and you'd probably have more of a spread of your standard deviation (covered under lambda) because it could be closer to 5 or 15 when you have a larger value of lambda.

## Frequentist vs Bayesian statistics

__Frequentist Statistics__
- Frequentist statistics is concerned with repeated observations to the limit, for a frequentist statistics, the idea is that we start without any idea for the probabilities we're trying to estimate.
- Let's start thinking about how it works in regards to queuing theory, queuing theory is an important concept to keep in mind for many businesses, and that idea is that it's the study of working with queues or lines and how many servers we need to match the size of that queue, so you can think about a grocery store and how many cashiers will need to check out customers in a timely fashion.
- So what we need in the frequentist approach is to estimate the probabilities of a certian number of customers coming over a fixed time period, and when we think about how many will come in over a fixed time period that we'll be working with a Poisson Distribution.
- Processes may have true frequencies in their real population eg, mean, but we're interested in modeling probabilities as many, many repeats of an experiment. So we assume no prior knowledge of the true frequencies, instead we rely on the fact that if our sample is large enough, if we've seen enough cues or lines, we can have a strong estimate of the probabilities of a certian number of people that will come in given a fixed time period and the parameters of our Poisson Distribution.
- And then we can infer an estimate of our probabilities given that sample, so we're going to want many repeats of our experiment together as much data as possible in our frequentist approach.

__Frequentist approach__
- 1- __Derive__: there is a fixed value for a given probability in the population of our sample, and we DERIVE the estimate directly from the data with no external influence, we give our level of confidence of our estimate on how likely our size sample actually covered the true population parameter. In other words, the more data we have, the more confident we can be that the data that we sampled actually covered the population parameter."Drive the probabilistic property of a procedure"

- 2- __Apply__:  Once we have that estimate, we can then apply that to that derived value to our observed data. "Apply the probability directly to the observed data"

__Bayesian Statistics__
- For Bayesian statistics, the parameters themselves can have a probability distribution, so rather than having a direct guess for the probability distribution and our uncertainty being around whather their sample covered that population parameter, we provide probability distributions to the parameters themselves. In other words, the more data we have, the tighter that probability distribution will be around the parameter estimate that we have.

- Bayesian also allows for experimenters to incorporate their prior beliefs of the distribution, for Frequentists, it's going to be solely based on the data available, for the probability of seeing X amount of people in line during a certain time period, we can have actually an educated guess to start off with, and Bayesian allows us to incorporate this into our prior distribution.

- This prior distribution is then updated after seeing the data, so we had our initial guess and after seeing more and more data, we can change what the distribution of our parameter estimate is. Then after updating, the distribution is now called the posterior distribution which has now incorporated the data to update our guess of what that estimate will be.

- We use much of the same math and the same formulas in both Frequentist and Bayesian Statistics, the main element that's going to differs is essentially the interpretation as: are we estimating how likely we are to cover the actual population mean? (Frequentist) Or we coming up with a distribution for that population mean (Bayesian).

To summerize: 
- If you have certain beliefs or knowledge about your area of research, a Bayesian approach might be better.
- Frequentist statiscs never uses or calculate the probability of the hypothesis, while Bayesian uses probabilities of data and probabilities of both hypothesis.

## Recap

Machine Learning may only focus on the estimation, whereas statistical inference will look to the underlying data generating process.

Parametric modeling will rely on assumptions of distributions and number of parameters of that distribution.

Non-parameteric models will not have as strong assumption as parametric.

## Hypothesis testing

Hypothesis is a statement about a population parameter such as mean of our Poisson Distribution and our estimate of the number of people that will come into the line for our grocery store example in the next hour.

We create two hypotheses:
- The Null Hypothesis (H0)
- The Alternative Hypothesis (H1 or Ha)

And we decide which one to call the null depending on how the problem is set up.

Given the data from the sample we use, a hypothesis testing procedure gives us a rule to decide:
- For which values of the test statistic do we accept H0
- For which values of the test statistic do we reject H0 and accept H1

Now it's often said that you can reject the null H0 but never accept the alternative H1, here this doesn't matter very much, since we are using hypothesis testing in order to decide which of two paths to take in the project.

__Hypothesis Testing: Bayesian Approach__
- In the Bayesian interpretation, we won't get a decision boundary, rather we'll get posterior probabilities of the null and alternative hypotheses, and see which one is more likely.

- Example: Imagine you have two coins, Coin1 has 70% probability of coming up heads, and Coin2 has 50:50 chance of coming up heads, so we want to pick one without looking between these two, toss that coin 10 times and see how many times heads comes up. Then given the number of heads that come up, you will say which one is more likely between the two coins?

- As we know in the Bayesian interpretation, we need priors for each hypothesis, in this case we randomly chose the coin that we're going to flip, whether it was 0.5 or 0.7, so we're going to say that our prior estimate of each one of these values of the chances of choosing either 0.5 or 0.7 are each going to be half.

- Since we have no way before seeing the data to determine the coin that was actually chosen, we say it's a 50/50 chance Updating priors after seeing the data 3 heads with Bayes' Rule. We can write out the ratio: 
```
    P(H0.5 | Data) / P(H0.7 | Data)
```

- The priors are multiplied by the likelihood ratio, which does not depend on the priors. The likelihood ratio tells us how we should update the priors in reaction to seeing a given set of data and that will give us our posterior distribution.

## Type 1 and Type 2 errors

Let's think of an example; we're going to imagine we're tossing a coin, and our null hypothesis H0 is that we are working with a fair coin, and the alternative hypothesis H1 is that it's not a fair coin.

__Type1 Error__ in this case is going to be incorectly rejecting the null H0, so this would mean we are indeed working with a fair coin, but we make the error given our sample data that we should decide to reject the null.

__Type2 Error__ on the other hand, is going to incorrectly accept the null H0, so this would mean we are working with a biased coin, but instead we accepted that we are working with a fair coin given our data (fail to reject that it is a fair coin given our data)

```
Power of a test = 1 - P(Type2 Error)	
			    = 1 - the probability of incorrectly accepting the null
```

## Hypothesis terminology

__The Likelihood Ratio__; is called a Test Statistic; we use it to decide wether to accept/reject the null hypothesis H0.

__The Rejection Region__; is the set of values of the test statistic that lead to rejecting null hypothesis H0.

__The Acceptance Region__; is the set of values of the test statistic that lead to accept the null hypothesis H0.

__The Null Distribution__; is the test statistic's distribution when the null hypothesis is true.

## Business examples

__Testing marketing intervention effectiveness__
- For a new direct mail marketing compaign to existing customers, the null hypothesis (H0) would be that our campaign does not actually impact purchasing.
The alternative hypothesis (H1) would suggest that it does indeed have an impact.

__Website Layout__
- For a proposed change to a website layout, we may test the null hypothesis (H0) that the change had no impact on traffic.
- Or we would look for evidence to reject the null hypothesis in favor of an alternative hypothesis (H1), that there is indeed an impact of the website layout on traffic.

## Significance level and p-value

We know the distribution of the null hypothesis, such as the odds the coin is fair or the distribution of marketing intervention effectiveness.

To get a rejection reason, we have to calculate the test statistic. We will choose before testing the data, the level at which we're going to actually reject our null hypothesis.

To make this clear, we have to choose the Significance level (alpha) beforehand, which is the probability threshold which the null hypothesis will be rejected. the significance level should tie closely with how important to you. It is to avoid Type1 or Type2 Error.

The idea of being a lower significance level, means that we would only reject the null if the probability of the data that we see is extremely low, assuming the null hypothesis.

We must choose (alpha) before computing the test statistic, if we don't we might be accused of p-hacking, which is changing the p-value for which we will accept or reject the null.

If you need to be absolutely certain that you can reject the null, (aka, avoid Type1 Error of incorrectly reject the null) you choose
- a very low (alpha),  # common values for p-value 0.01,0.05; for extreme safty maybe 0.001

Example
- If a medication has dangerous side effects, and the null is that it will not aid in recovery from a disease, while the alternative is that it will aid in the recovery from the desease, you want to be very cetain that you can reject the null (there is no effect).

- On the other hand, it may not be as strict for deciding wheter to increase the font size for ads, and seeing whether that would effect, where the null being no effect and alternative has effect; here a Type2 error a failure to reject the null (falsly accept the null) is not as dangerous as the medicaton one.

__p-value__: The smallest significance level at which the null hypothesis would be rejected The probability under the null distribution of result as or more extreme than what was actually observed.
- p-value measures the probability of getting a more extreme values than the one you got from the experiment.
- If the p-value is greater than alpha, you accept the null hypothesis.

__Confidence Interval__: the values for which we accept the null hypothesis, essentially the other side of the p-value.

> [!NOTE]
> "If the p-value is greater than alpha, you accept the null hypothesis" disagrees with the sections before it, which say you can reject the null but never accept the alternative, and describe the other outcome as failing to reject the null. The safer wording is "fail to reject". The sentence is kept as originally written.

## The F-statistic

The null hypothesis (H0) for the F-Statistic, which is just a test statistic for regression, is that the data can be modeled by setting all (weights) to zero. So that you can ask yourself: does adding the features actually give us an extra indicator of what the target will actually be compared to just taking the mean of that target variable?

You reject the null hypothesis, which means that you are not getting any better than the mean value if your p-value is small enough for your F-Statistic.

F-Statistic value is a number that relate to some probability, if that probability being very low, it means that the probability of coming up with the data given that the coefficients are not actually going to have any effect (so you reject the H0)

In other words, the probability of just using the mean and coming up with values that you did is going to be very low, so you reject the null hypothesis and assume that those coefficients actually do have an effect on the target variable.

## Power and sample size

Probability of at least one Type1 Error is approximately:
```python
probability = 1 - (1 - 0.05)^num_tests	 # for 5% significance p-value = 0.05
```

> [!NOTE]
> In Python, `^` is the bitwise XOR operator, not a power, so this line would not compute the formula as written (the power operator is `**`; see the Python reference in the references). The formula in words is `1 - (1 - 0.05)` raised to the number of tests. The line is kept as originally written, and the script at the top of the page uses `**`.

__Bonferroni Correction__
- The Bonferroni Correction says choose p_threshold so that the probability of making a Type1 Error (assuming no effect) is 5%
- Typically choose p_threshold = 0.05/(#tests)
- Bonferroni Correction allows the probability of Type1 Error to be controlled but at the cost of power.
- Effects either need to be larger or the tests need larger samples to be detected.
- Best practice is to limit the number of comparisons done to a few well-motivated cases.

In Dina's campaign (the script at the top): with 20 tests at `0.05`, a false alarm turned up in `0.643` of the simulated campaigns, and the formula says `0.642`. With the Bonferroni threshold `0.05/20`, false alarms fall to `0.051`, but power falls from `0.806` to `0.421`: the cost the bullets above describe.

## Correlation vs causation

__Does it rain more on cooler days?__

Maybe it depend on where you are, some places have summer monsoons, so maybe as it gets warmer there it rains more.
- Warmer wether increases evaporation, which can increase humidity, in warmer wether, there is water in the air to form precipitation. This mechanism would suggest warmer wether -> more rain
- Cooler wether decreases dew point (i.e. air can hold less water), this suggests if humid air enters the air and cools, it will turn into rain. This mechanism would suggest cooler wether -> more rain

The idea here that we want to think about the underlying mechanism when we are talking about cause and effect

__How correlations are important?__

If two variables X and Y are correlated, then X is useful for predicting Y, not necessarily going to tell you the cause and effects, but it may be good at predicting another value.

If we are trying to model Y, and we find things that correlate with Y, we may be able to improve our modeling, so it worth knowing that even if there's no casual factor, if the correlation is strong and we are not trying to directly manipulate our X 'features' as a casual factor, it can still prove useful to make predictions.

But note that; it just might be slightly more dangerous as this relationship, if we don't understand the underlying factors, it may not hold in the future. Also, we definitely want to make sure to weigh against ever using it as a feature that we can tweak in order to adjust the target variable

We should be careful about changing X with the hope of changing Y, X and Y can be correlated for different reasons:
- X causes Y (what we want, causation = correlation)
- Y causes X (mixing up cause-and-effect)
- X and Y are both caused by something else (confounding, external variable)
- X and Y are not related at all, we just got unlucky in the sample (spurious)

### The three ways it goes wrong, simulated

Three tiny experiments on made-up data, the last two straight from the list above ("X and Y are both caused by something else", and "we just got unlucky in the sample"):

```python
import numpy as np            # random numbers and correlation

rng = np.random.default_rng(6)  # seeded: every run matches
temp = rng.uniform(5, 35, 365)  # daily temperature, one year
ice = 10 * temp + rng.normal(0, 40, 365)  # ice cream sales rise with heat
swim = 2 * temp + rng.normal(0, 8, 365)  # so do swimming accidents
r = np.corrcoef(ice, swim)[0, 1]  # correlation of the two
print("ice cream vs accidents, all days:", round(r, 2))  # looks like a link

hot = (temp > 28) & (temp < 32)  # only days of about the same heat
r_hot = np.corrcoef(ice[hot], swim[hot])[0, 1]  # heat held fixed
print("days 28-32 degrees only:", round(r_hot, 2), f"({hot.sum()} days)")

target = rng.normal(size=30)  # 30 rows of a pure-noise target
cols = rng.normal(size=(30, 200))  # 200 columns of pure noise
r = [abs(np.corrcoef(cols[:, j], target)[0, 1]) for j in range(200)]  # all
best = max(r)  # the luckiest one
print("best of 200 noise columns on 30 rows: |r| =", round(best, 2))  # unlucky
```

```text
ice cream vs accidents, all days: 0.83
days 28-32 degrees only: -0.05 (69 days)
best of 200 noise columns on 30 rows: |r| = 0.47
```

Ice cream sales and swimming accidents correlate at `0.83` over the year, and it would be easy to blame the ice cream. Both are driven by temperature. Hold the temperature roughly fixed (days between 28 and 32 degrees) and the correlation drops to `-0.05`. The last line is the unlucky sample: among 200 columns of pure noise, on only 30 rows, the luckiest one correlates with the target at `0.47`.

## Never again

- Never report the one significant metric out of many without saying how many you tested. Count the tests and correct the threshold (or say you did not).
- Never rescale a column with an outlier by min-max and assume the other values keep their spread. Check the scaled values.
- Never read a correlation as a cause until you have asked what else moves both (temperature, season, size).
- Never choose alpha after seeing the p-value.
- Never drop rows or fill in missing values without writing down why: removing, imputing and masking each change what the model learns.

**Next:** the model that uses these clean columns, and the penalties that guard against too many of them, is in [supervised regression](/fields/tabular-data/concept-in-machine-learning/ml-supervised-regression.md).

## 📜 The Scroll (keep this)

```text
workflow        problem, data, explore and clean, model, validate, deploy
messy data      duplicates, typos, missing values, outliers, many sources
missing         remove (lose rows), impute (add uncertainty), mask (its own category)
outliers        remove, assign, transform, predict, or keep with a robust model
scaling         standard (affected by outliers), min-max (sensitive), robust (median and IQR)
test            H0 vs H1; Type 1 = reject a true H0; Type 2 = keep a false H0; power = 1 - P(Type 2)
many tests      P(at least one false alarm) = 1 - (1 - alpha)**tests; Bonferroni: alpha / tests, costs power
correlation     X causes Y, Y causes X, a third thing causes both, or luck
```

**Takeaway:** clean the data, look at it, test one honest question, and count your tests.

## References

- [scikit-learn: standardization and scaling (StandardScaler, RobustScaler)](https://scikit-learn.org/stable/modules/preprocessing.html#standardization-or-mean-removal-and-variance-scaling)
- [Python reference: the power operator](https://docs.python.org/3/reference/expressions.html#the-power-operator)

## Credits

- IBM Coursera Specialization

<!-- related-block -->
<div class="see-also">

**See also**

- [Four Columns, Four Verdicts](/fields/tabular-data/data-eda/feature-analysis.md) — What a single feature tells you about your data, from constant and binary columns to uniform and near-uniform distributions, and what to do about each.
- [Summarise a Data Set: Which Number, Which Picture](/fields/data-science/probability-statistics/describing-data/quick-guide.md) — A cheat sheet for parts 1 to 6 - choose a sampling method, classify the data, pick the picture, pick the middle and the spread, and place one value in its crowd.
- [Three Forecasts That Ignored the Calendar](/fields/tabular-data/concept-in-time-series/timeseriesfield.md) — A step-by-step learning path for time series analysis, from the basics through data preparation, analysis techniques and forecasting to advanced techniques and practical projects.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.
- [Three Forecasts That Ignored the Calendar](/fields/tabular-data/concept-in-time-series/timeseriesfield.md) — A step-by-step learning path for time series analysis, from the basics through data preparation, analysis techniques and forecasting to advanced techniques and practical projects.

</div>
