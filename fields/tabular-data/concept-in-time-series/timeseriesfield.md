
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/tabular-data/">Tabular Data</a> / <a href="#/fields/tabular-data/concept-in-time-series/">Concept in Time Series</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/tabular-data/concept-in-time-series/timeseriesfield">📍 Find in the palace</a></nav>

# Three Forecasts That Ignored the Calendar

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 11 min read · Updated 22 Dec 2026</div>


> **Part of [concept in time series](/fields/tabular-data/concept-in-time-series/README.md).** Data where the order of the rows matters needs its own toolbox: components, lags, decomposition and forecasts you can score. By the end you'll know the learning path from the basics to advanced models, and why the simplest forecasts fail when there is a season. Selim and his tea sales are invented. The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Selim's 72 months of tea sales

Selim has six years of monthly tea sales and has to forecast the next twelve months. He keeps the last twelve months aside, then tries the three simple methods from the forecasting step below: repeat the last value, average the last year, and exponentially smooth. He scores them against the twelve months he held back.

<details class="callout note hint">
<summary>Quick hint: Why hold back the last months instead of random rows?</summary>

A forecast is always about the future, so the test months must come after the training months. Picking random rows lets the model see months on both sides of the ones it is tested on, which is not what forecasting will ever allow.

</details>

The series is built from the three components the page describes (a trend, a yearly season and noise), so the script can check what each method recovers:

```python
import numpy as np            # arrays and random numbers

rng = np.random.default_rng(14)  # seeded: every run matches
t = np.arange(72)             # 72 months = 6 years
y = 100 + 0.8 * t + 15 * np.sin(2 * np.pi * t / 12) + rng.normal(0, 4, 72)
train, test = y[:60], y[60:]  # forecast the last 12 months

print("first 36 months mean:", round(y[:36].mean(), 1),
      " last 36:", round(y[36:].mean(), 1))  # not stationary: the mean moves
d = np.diff(y)                # first difference: month to month
print("after differencing:  ", round(d[:35].mean(), 2),
      round(d[35:].mean(), 2))  # the two halves now agree


def acf(x, lag):              # autocorrelation at one lag
    x = x - x.mean()          # centre the series
    return np.sum(x[lag:] * x[:-lag]) / np.sum(x * x)  # corr with the past


print("autocorrelation of the differences at lag 1, 6, 12:",
      [round(float(acf(d, k)), 2) for k in (1, 6, 12)])  # 12 = the season

trend = np.convolve(y, np.ones(12) / 12, mode="valid")  # 12-month average
mid = y[6:6 + len(trend)]     # months the average is centred on
gap = mid - trend             # what is left: season + noise
month = (np.arange(len(gap)) + 6) % 12  # calendar month of each value
season = np.array([gap[month == m].mean() for m in range(12)])  # typical season
resid = gap - season[month]   # whatever the season cannot explain
print("season swing:", round(season.max() - season.min(), 1),
      " residual std:", round(resid.std(), 1))  # true values: 30 and 4


def report(name, forecast):   # score one forecast on the test
    err = test - forecast     # forecast errors, month by month
    mae, mse = np.abs(err).mean(), (err ** 2).mean()  # MAE and MSE
    print(f"{name:<21} {mae:6.1f} {mse:8.1f} {np.sqrt(mse):6.1f}")  # + RMSE


level = train[0]              # exponential smoothing level
for v in train[1:]:           # walk through the history
    level = 0.3 * v + 0.7 * level  # recent values weigh more
print("forecast                 MAE      MSE   RMSE")  # table header
report("naive", np.full(12, train[-1]))  # repeat the last value
report("moving average", np.full(12, train[-12:].mean()))  # mean of last year
report("exp. smoothing", np.full(12, level))  # the smoothed level
report("same month last year", train[-12:])  # a seasonal naive forecast
slope = np.polyfit(np.arange(len(trend)), trend, 1)[0]  # trend per month
report("last year + trend", train[-12:] + 12 * slope)  # + a year of trend
```

```text
first 36 months mean: 114.0  last 36: 143.1
after differencing:   0.62 0.64
autocorrelation of the differences at lag 1, 6, 12: [0.08, -0.46, 0.31]
season swing: 32.8  residual std: 3.5
forecast                 MAE      MSE   RMSE
naive                   10.7    194.9   14.0
moving average           9.7    166.2   12.9
exp. smoothing          15.5    325.5   18.0
same month last year     8.9    114.6   10.7
last year + trend        5.1     35.0    5.9
```

Read the bottom table first. The three simple methods score an RMSE of `14.0`, `12.9` and `18.0`. Copying the same month from last year does better, `10.7`, because it knows about the season. Adding one year of trend on top gives `5.9`, close to the noise itself (the noise in the data has a standard deviation of `4`). The top lines explain why: the mean of the first 36 months is `114.0` and of the last 36 `143.1` (a trend, so the series is not stationary), and the 12-month decomposition recovers a seasonal swing of `32.8` and a residual spread of `3.5`.

> **Takeaway:** a series with a trend and a season punishes any forecast that forgets either one. Start with the simplest forecasts as a baseline, score them on the held-out end of the series, and let the gap tell you what the next technique must capture.

<details class="callout tip hint ari">
<summary>Ari's rule: always beat the boring forecast first</summary>

Before any advanced model, score "same as last month" and "same month last year" on held-out months. If a complex model does not beat them clearly, it has not learned anything the calendar does not already say.

</details>

## The learning path

Time series analysis is a crucial skill in the field of data science, as it allows us to extract valuable insights from data that evolves over time. Let's break down the learning process step by step:

## The basics: what a time series is made of

Time series data is a sequence of observations collected at equally spaced time intervals. These observations could be stock prices, temperature readings, sales data, and more. Start by grasping the fundamental concepts:

1. __Time Series Components__: Time series data generally consists of three main components:
    - Trend: The long-term movement or pattern in the data.
    - Seasonality: Repeating patterns at fixed intervals (e.g., daily, monthly, yearly).
    - Noise: Random fluctuations that make predictions challenging. </br>
2. __Stationarity__: Stationary data has constant statistical properties over time, making it easier to model. Learn about methods to check and achieve stationarity.

In Selim's series: the first 36 months average `114.0` and the last 36 `143.1`, so it is not stationary. After taking month-to-month differences, the two halves agree (`0.62` and `0.64`), which is the usual first step to make a series stationary.

## Preparing and exploring the data

__Data Collection__: Obtain a relevant time series dataset. Public sources like Kaggle, government databases, or financial data providers can be good places to start.

__Data Cleaning__: Deal with missing values, outliers, and inconsistencies. In time series data, missing values might have specific implications due to temporal dependencies.

__Data Visualization__: Plot the time series to visually identify trends, seasonality, and anomalies.

## Analysis techniques: lags, averages, decomposition

__Autocorrelation and Lag__: Understand autocorrelation, which measures the relationship between a data point and its previous points at different lags.

__Moving Averages__: Learn about simple moving averages and exponentially weighted moving averages. These techniques help in smoothing out noise and highlighting trends.

__Decomposition__: Decompose a time series into its trend, seasonality, and residual components. This aids in understanding the underlying patterns.

In Selim's series: the autocorrelation of the differenced series is `0.08` at lag 1, `-0.46` at lag 6 and `0.31` at lag 12. The pull at lag 12 is the yearly season. A 12-month moving average gave the trend; subtracting it and averaging by calendar month gave a seasonal swing of `32.8` (true value `30`) and a residual spread of `3.5` (true value `4`).

## Forecasting: from naive to ARIMA

__Forecasting Methods__: Explore various forecasting techniques:
- Naive Methods: Using the last observed value as a forecast.
- Moving Averages: Using moving average values for forecasting.
- Exponential Smoothing: Weighted average of past observations, with more recent observations having higher weights.
- ARIMA (AutoRegressive Integrated Moving Average): A widely-used model that combines autoregression, differencing, and moving averages.

__Model Evaluation__: Use appropriate metrics like Mean Absolute Error (MAE), Mean Squared Error (MSE), and Root Mean Squared Error (RMSE) to assess the accuracy of your forecasts.

In Selim's series, on the 12 held-out months (the rows of the table at the top): naive RMSE `14.0`, moving average `12.9`, exponential smoothing `18.0`. None of them knows about the season, which is why the next step lists seasonal models such as SARIMA.

## Advanced techniques: when the basics run out

### Objective
The objective of using advanced techniques in time series analysis is to improve the accuracy, interpretability, and efficiency of your models when dealing with complex and challenging time series data. These techniques address specific issues and nuances that might not be adequately handled by basic methods. Here's a breakdown of the objectives behind using advanced techniques:

|Objective|Description|
|--|--|
|Improved Accuracy and Performance|Advanced techniques are designed to capture more intricate patterns and relationships present in time series data. They can lead to more accurate forecasts and better insights, especially in cases where basic methods might not adequately capture the complexity of the data. |
|Handling Complex Patterns|Time series data can exhibit various complexities, such as multiple interacting components (trend, seasonality, etc.), irregular seasonality, sudden changes, and long-term dependencies. Advanced techniques are equipped to handle these complexities, resulting in more accurate and meaningful models. |
|Incorporating Uncertainty|Many advanced techniques provide uncertainty estimates for their predictions. This is crucial in decision-making scenarios where you need to understand the range of possible outcomes. Bayesian methods and probabilistic models are particularly adept at quantifying uncertainty. |
|Interpretable Insights|Some advanced techniques offer more interpretability, allowing you to understand the underlying drivers of the observed patterns. This is essential for making informed business decisions based on the insights from your time series analysis. |
|Robustness to Noisy Data|Real-world time series data often contains noise, outliers, and missing values. Advanced techniques can be more robust to such data imperfections, producing reliable forecasts and analyses even in the presence of noise. |
|Handling Large Datasets|As the scale of time series data grows, basic techniques might struggle to provide accurate and efficient results. Advanced techniques, such as machine learning and deep learning models, can leverage the power of modern computing resources to handle large datasets effectively. |
|Scalability and Automation|Advanced techniques can sometimes be applied in a more automated and scalable manner, reducing the manual effort required for feature engineering and model tuning. This is especially beneficial when dealing with numerous time series or frequent updates to the data. |
|Tackling Specialized Domains|Certain domains have specific characteristics that demand advanced techniques. For instance, financial time series often exhibit complex nonlinear behaviors that necessitate sophisticated modeling approaches. |

In essence, the objective of using advanced techniques in time series analysis is to elevate your ability to extract meaningful insights, make accurate forecasts, and handle the unique challenges posed by time-evolving data. However, it's important to note that while these techniques offer great potential, they might also require a deeper understanding and careful parameter tuning to achieve optimal results. It's recommended to start with basic techniques and progressively incorporate advanced ones as you become more comfortable with the concepts and practical implementations.

### Techniques

|Technique|Details|
|--|--|
|__Seasonal Decomposition of Time Series (STL)__| A more sophisticated decomposition method that handles irregular seasonality. |
|__Machine Learning Models__| Explore using machine learning algorithms like Support Vector Machines, Random Forests, and Neural Networks for time series forecasting. |
|__Long Short-Term Memory (LSTM)__| Delve into deep learning with LSTMs, a type of recurrent neural network well-suited for sequential data like time series. |
|__Vector Autoregression (VAR)__| VAR models extend the idea of autoregressive models to multiple time series variables. It's particularly useful when you have multiple interrelated time series and want to model their interactions and dependencies. |
|__Seasonal Autoregressive Integrated Moving-Average (SARIMA)__|SARIMA is an extension of the ARIMA model that includes seasonality components. It's suitable for time series data that exhibit both trend and seasonal patterns. |
|__State Space Models__|State space models provide a flexible framework for modeling complex time series behavior. They involve two components\| the observed series and an unobserved (latent) series. Kalman filters and particle filters are often used to estimate the hidden states. |
|__Bayesian Structural Time Series (BSTS)__|BSTS is a Bayesian approach to time series forecasting. It can capture various components like trend, seasonality, and holidays, along with incorporating uncertainty estimates. |
|__Dynamic Time Warping (DTW)__| DTW is used to measure the similarity between two time series sequences, even if they have different lengths or patterns. It's valuable for cases where alignment and shape similarity matter more than specific values. |
|__Gaussian Process Regression (GPR)__| Gaussian Process models are used for non-parametric regression, which means they can capture complex patterns without assuming a specific functional form. They are especially useful when dealing with irregular and noisy data. |
|__Prophet__| Prophet is a forecasting tool developed by Facebook that can handle time series data with strong seasonality and holiday effects. It's designed to be user-friendly and robust, making it a good choice for quick and effective forecasting. |
|__DeepAR__| DeepAR is a deep learning model specifically designed for probabilistic time series forecasting. It's based on recurrent neural networks (RNNs) and can capture complex patterns in the data. |
|__Causal Inference in Time Series__| If you're interested in understanding causality and how one time series might affect another, techniques like Granger Causality, Directed Acyclic Graphs (DAGs), and various causal inference frameworks can be valuable. |
|__Transfer Learning for Time Series__| Transfer learning involves training a model on one task and transferring the knowledge to a related task. In time series analysis, this could involve pretraining on a related time series and fine-tuning on the target time series. |

Remember that the choice of technique depends on the specific characteristics of your data and the problem you're trying to solve. As you become more comfortable with time series analysis, you can experiment with these advanced techniques to tackle more complex and nuanced forecasting and analytical tasks.

## Practical projects and applications

__Real-World Projects__: Apply your knowledge to real-world time series problems. This could involve stock price prediction, demand forecasting, energy consumption analysis, and more.

__Feature Engineering__: Learn how to create relevant features for time series models, such as lag features, rolling statistics, and calendar-related features.

The [notebook in this folder](/fields/tabular-data/concept-in-time-series/Time_Series_Analysis_Guide.ipynb) is the hands-on companion to this page.

## Never again

- Never shuffle a time series or split it at random. Hold out the end and forecast it.
- Never trust a forecast you have not compared with "same as last month" and "same month last year".
- Never use a plain moving average or exponential smoothing on a series with a trend or a season and expect it to follow them.
- Never quote a single error number without saying which one (MAE, MSE or RMSE), because they punish big misses differently.

**Next:** the clean-and-explore steps before any model are in [data EDA and analysis](/fields/tabular-data/concept-in-machine-learning/data-eda-analysis.md).

## 📜 The Scroll (keep this)

```text
components     trend + seasonality + noise
stationary     constant statistical properties over time; differencing is the usual first fix
lags           autocorrelation compares a point with its past; a peak at the season length shows the season
decompose      moving average gives the trend; average by calendar month gives the season; the rest is noise
baselines      naive, moving average, exponential smoothing, same month last year; score on held-out end
metrics        MAE, MSE, RMSE (RMSE is in the units of the data and punishes big misses)
beyond         ARIMA, SARIMA, VAR, state space, Prophet, LSTM/DeepAR, GPR, DTW, causal inference
```

**Takeaway:** the calendar is information. Check what a series is made of before you choose how to forecast it.

<!-- related-block -->
<div class="see-also">

**See also**

- [One Metric in Twenty Was "Significant"](/fields/tabular-data/concept-in-machine-learning/data-eda-analysis.md) — The machine learning workflow, how data gets messy, and how to handle missing values and outliers, run EDA, transform features, select variables, and tell correlation from causation.
- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The Machine Learning Journey: From a CSV and a Friday Deadline to a Model You Can Trust](/fields/tabular-data/machine-learning-journey.md) — A field told as a role, from a messy CSV through cleaning, exploring, features, models and honest scoring, and where the work branches into statistics and deep learning.

</div>
