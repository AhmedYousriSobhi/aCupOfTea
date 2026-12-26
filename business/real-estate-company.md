
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/business/">Data Science in Business</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=business/real-estate-company">📍 Find in the palace</a></nav>

# The Report That Priced Every House Like a Palace

<!-- related-block -->
<div class="reading-time">Beginner · 13 min read · Updated 25 Dec 2026</div>


> **Part of [business](/business/README.md).** A real estate company earns a commission on every deal, so its numbers are about volume, price and days. By the end you will know what the company does, how its KPIs are calculated, and which of them an average can mislead. Karim and his sales report are invented. The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Karim's yearly report

Karim sends the board a yearly report: 400 properties sold, an average price of `106,692`, an average of `30.6` days on the market. The board uses the price to set the agents' targets and the days to promise new sellers. Most sellers then wait less than the promise, and most buyers find prices well below the average. Eight luxury sales and twenty slow listings had moved the averages.

<details class="callout note hint">
<summary>Quick hint: Mean and median, in one line?</summary>

The mean adds everything and divides. The median is the middle value: half the sales are below it. A few very large values pull the mean up and leave the median where it was.

</details>

```python
import numpy as np                       # arrays and random numbers

rng = np.random.default_rng(72)          # seeded: every run matches
n = 400                                  # properties sold in a year, invented
price = np.concatenate([rng.lognormal(np.log(80_000), 0.35, n - 8),   # normal
                        rng.lognormal(np.log(1_500_000), 0.3, 8)])    # luxury
days = np.concatenate([rng.gamma(2.0, 12.0, n - 20),   # most sell in weeks
                       rng.gamma(2.0, 90.0, 20)])      # a few sit for months
print(f"average sales price {price.mean():>10,.0f}"
      f"   median {np.median(price):>9,.0f}")
print(f"time on market      {days.mean():>7.1f} d"
      f"   median {np.median(days):>7.1f} d")
print(f"share of properties sold within the average time: "
      f"{np.mean(days <= days.mean()):.0%}")

volume = 8_000_000                       # the page's example: $8 million sold
print("GCI at 5%:", f"{volume * 0.05:,.0f}")     # 400,000 as in the page
income, cost = 50_000, 500_000           # the page's ROI example
print("page formula:", f"{(income - cost) / cost * 100:.0f}%",
      " yearly yield:", f"{income / cost * 100:.0f}%")   # what is really 10%
```

```text
average sales price    106,692   median    80,445
time on market         30.6 d   median    21.0 d
share of properties sold within the average time: 71%
GCI at 5%: 400,000
page formula: -90%  yearly yield: 10%
```

The average price (`106,692`) sits far above the median (`80,445`) because eight sales were above 1 million. The same for days: the average is `30.6` and the median `21.0`, and `71%` of the properties sold within the average time. The last lines check two examples of the KPI table: a 5% commission on `8,000,000` is a GCI of `400,000`, as the page says, but the ROI formula printed as the page writes it gives `-90%`, while the `10%` the page quotes is the yield.

> **Takeaway:** a real estate KPI is an average over a lopsided market. Report the median next to the average, and say which one you quote.

<details class="callout tip hint ari">
<summary>Ari's rule: quote the median when a few deals are huge</summary>

If one sale can be ten times a normal one, the average describes nobody. Put the median beside it in every report.

</details>

## What is a real-state company?
A real estate company, also known as a real estate agency or brokerage, is a business that deals with the buying, selling, renting, or management of properties. These properties can include residential houses, commercial buildings, land, and other real estate assets.

Real estate companies typically employ licensed real estate agents or brokers who assist clients in various real estate transactions. They act as intermediaries between buyers and sellers, helping clients navigate the complex process of buying or selling properties.

Real estate companies offer a range of services, including property listing and marketing, property valuation, market analysis, property management, and investment advice. They may specialize in specific types of properties, such as residential, commercial, or industrial real estate, or focus on particular geographical areas.

The main sources of revenue for real estate companies are commissions earned from successful property transactions. When a property is sold or rented through the company, a percentage of the transaction value is paid as a commission to the real estate agent or broker involved.

In addition to traditional real estate companies, there are also online platforms and technology-driven startups that offer alternative models for buying, selling, or renting properties. These companies often leverage digital tools and platforms to streamline the real estate process and provide more transparency and convenience to clients.

It's worth noting that real estate practices and regulations can vary between countries and regions, so the specific operations and requirements of a real estate company can differ depending on the location.

## KPIs
Key Performance Indicators (KPIs) for real estate companies can vary based on their specific business model and goals. However, here are some common KPIs that are often tracked in the real estate industry:

|KPI|Definition|
|-|-|
|__Sales Volume__| This KPI measures the total value of property sales or rentals generated by the company within a specific period. It provides an overview of the company's revenue-generating activities.|
|__Gross Commission Income (GCI)__| GCI is the total amount of commission earned from property transactions. It is calculated by applying the commission percentage to the sales volume. GCI reflects the company's financial performance and revenue streams.|
|__Average Sales Price__| This KPI calculates the average selling price of properties sold or rented by the company. It helps gauge the company's market positioning and the value of properties in its portfolio. |
|__Time on Market__| Time on Market measures the average number of days it takes for a property to sell or rent after it is listed. It reflects the company's efficiency in marketing and attracting potential buyers or tenants. |
|__Occupancy Rate__| This KPI is particularly relevant for companies involved in property management or leasing. It measures the percentage of properties that are currently occupied or rented out, indicating the company's ability to maintain high occupancy levels. |
|__Customer Satisfaction__| This KPI assesses the level of satisfaction among clients who have engaged with the company's services. It can be measured through customer surveys, feedback ratings, or online reviews. |
|__Return on Investment (ROI)__| ROI measures the profitability of real estate investments made by the company. It compares the gains or income generated from investments against the initial investment cost. |
|__Market Share__| Market share indicates the company's portion of the overall real estate market in a specific area or segment. It helps assess the company's competitive position and market presence. |
|__Lead Conversion Rate__| This KPI measures the percentage of leads or inquiries that successfully convert into actual property sales or rentals. It reflects the company's sales and marketing effectiveness. |
|__Cost per Acquisition__| Cost per Acquisition calculates the average cost incurred by the company to acquire a new client or close a property transaction. It helps evaluate the efficiency of marketing and sales efforts. |

In Karim's script (at the top): the average sales price of 400 sales is `106,692` and the median `80,445`; the average time on market is `30.6` days against a median of `21.0`, and `71%` of the properties sold within the average time.

These are just a few examples of KPIs that real estate companies commonly track. The specific KPIs can vary based on the company's objectives, business model, and areas of focus.

## KPI Calculation
Here are the calculations for some of the key performance indicators (KPIs) mentioned earlier:

|KPI|Calculation|
|-|-|
|Sales Volume|Calculation: Total value of property sales or rentals generated by the company within a specific period. <br/>Example: If a real estate company sold properties worth $5 million and rented properties worth $3 million in a year, the sales volume would be $8 million.|
|Gross Commission Income (GCI)|Calculation: Total amount of commission earned from property transactions. <br/>Example: If the company's commission rate is 5% and the sales volume is $8 million, the GCI would be $400,000 ($8 million * 0.05). |
|Average Sales Price|Calculation: Average selling price of properties sold or rented by the company. <br/>Example: If the company sold 100 properties with a total sales volume of $8 million, the average sales price would be $80,000 ($8 million / 100).|
|Time on Market|Calculation: Average number of days it takes for a property to sell or rent after it is listed. <br/>Example: If the company's listed properties took a total of 500 days to sell or rent and there were 100 properties listed, the average time on market would be 5 days (500 days / 100 properties)|
|Occupancy Rate|Calculation: Percentage of properties that are currently occupied or rented out. <br/>Example: If the company manages 200 properties and 180 of them are currently rented, the occupancy rate would be 90% (180 rented properties / 200 total properties * 100).|
|Return on Investment (ROI)|Calculation: (Gains or Income - Initial Investment Cost) / Initial Investment Cost * 100. <br/>Example: If an investment property generates rental income of $50,000 per year and the initial investment cost was $500,000, the ROI would be 10% (($50,000 - $500,000) / $500,000 * 100)|

> [!NOTE]
> The ROI example subtracts the whole investment from one year of income: `($50,000 - $500,000) / $500,000 * 100` is `-90%`, not `10%`. `10%` is the yearly yield, income divided by cost (Karim's script prints both). Return on investment needs the gain over the period against the cost, for example a year of income plus the rise in value minus costs. The original text is kept as written.

These calculations are just examples, and the specific formulas and data required may vary depending on the company's needs and the KPI being measured. It's important to adapt the calculations based on the specific context and data available to the real estate company.

## Possible DS Projects
As a data scientist working for a real estate company, there are various projects you can undertake to leverage data and provide valuable insights. Here are a few project ideas

|Project|Objective|
|-|-|
|__Predictive Modeling for Property Valuation__| Develop a predictive model that uses historical property data, market trends, and other relevant factors to estimate property values accurately. This model can assist in pricing properties, making investment decisions, and identifying potential undervalued opportunities. |
|__Demand Forecasting__| Build a model to forecast the demand for different property types in specific areas. By analyzing historical sales and rental data, economic indicators, demographic information, and other relevant variables, you can help the company identify areas with high growth potential and guide their development and investment strategies. |
|__Customer Segmentation and Targeted Marketing__| Utilize clustering algorithms to segment the company's customer base based on various criteria such as demographics, preferences, buying patterns, and property characteristics. This segmentation can inform targeted marketing campaigns and personalized offerings to different customer groups. |
|__Real Estate Market Analysis__| Conduct comprehensive market analysis by combining and analyzing various data sources, such as property listings, transaction data, economic indicators, and social media sentiment. This analysis can help the company identify emerging market trends, assess market competitiveness, and make informed decisions on pricing and property development strategies. |
|__Rental Yield Optimization__| Develop a model that considers property rental prices, occupancy rates, maintenance costs, and other factors to optimize rental yields. This can help the company identify rental properties with the highest potential returns and make data-driven decisions on rental pricing and property management strategies. |
|__Risk Assessment and Fraud Detection__| Create algorithms and models to identify potential risks, such as fraudulent activities, non-payment, or defaulting tenants. By analyzing historical data and applying machine learning techniques, you can help the company mitigate risks and improve decision-making processes. |
|__Real Estate Portfolio Optimization__| Apply optimization techniques and algorithms to determine the optimal allocation of real estate assets within the company's portfolio. This project can consider factors such as risk, return, diversification, and market conditions to optimize the portfolio and maximize overall returns. |
|__Property Recommendation Engine__| Develop a recommendation system that suggests properties to potential buyers or tenants based on their preferences, budget, location, and other relevant criteria. This can improve customer experience, increase engagement, and drive conversions. |

Remember, the specific projects will depend on the company's goals, available data, and challenges they are facing. It's important to work closely with stakeholders to understand their needs and align the projects with the company's objectives.

## Projects
### Mainly Projects 

|Project|Description|
|-----|----|
|Property's Offering Time| Estimating the offering time for a property, it is the time when a property will be sold or rent after once it is announced in the market.<br/>This time will be calculated based on selected features.<br/>This project will help the company to determine its inventory and depended profit from these property.|
|Property forecasted Price|Forecasting the estimated price of a property for future interval.|
|Property Current Price|Estimating current price for property based on corresponding features.|

### Related Projects

|Projects|Description|
|---|---|
|Predictive Property Valuation| Build a model to predict property values based on various features like location, size, amenities, and historical sales data. <br/>This can help in accurately pricing properties and understanding market trends. |
|Demand Forecasting| Develop models to forecast the demand for properties in different areas, allowing the company to anticipate market trends and plan their investments accordingly. |
|Customer Segmentation| Use clustering techniques to segment customers based on their preferences, behaviors, and needs. <br/>This can help in targeted marketing and personalized recommendations. |
|Churn Prediction| Build a model to predict customer churn, helping the company retain existing customers by identifying potential churners and implementing appropriate strategies. |
|Optimized Property Search| Create algorithms that help customers find properties that best match their preferences and budget, making the property search process more efficient and personalized. |
|Rental Price Prediction| Develop models to predict rental prices based on factors such as location, property type, and local amenities, enabling landlords to set competitive rental rates. |
|Automated Property Appraisal| Build a system to automatically appraise properties based on historical sales data and market trends, streamlining the property valuation process. |
|Real Estate Market Analysis| Conduct comprehensive market analysis to identify emerging trends, hotpots, and investment opportunities for the company and its clients. |
|Image Analysis for Property Photos| Implement computer vision techniques to analyze property images and extract relevant features, improving the property listing quality. |
|Property Portfolio Optimization| Optimize the company's property portfolio by analyzing property performance metrics, return on investment (ROI), and risk factors. |
|Time-to-Sell Prediction| Develop models to predict the time it takes to sell a property, helping real estate agents and sellers set realistic expectations. |
|Real Estate Sentiment Analysis| Analyze sentiment from customer reviews, social media, and other sources to gain insights into customer satisfaction and areas for improvement. |
|Fraud Detection| Build fraud detection models to identify potentially fraudulent transactions or property listings, enhancing security and trust for customers. |
|Market Price Index| Create a real estate market price index to track the overall health and performance of the real estate market in different regions. |

## Never again

- Never quote an average price or an average time on market without the median beside it.
- Never call income divided by cost an ROI without saying over which period, or call a one-year income minus the whole cost an ROI at all.
- Never set agent targets from an average that eight luxury sales inflated.

**Next:** the data science projects this page lists, such as valuation and time-to-sell, start from [used cars](/business/used-cars-retailer.md) (the same price and time questions on cars).

## 📜 The Scroll (keep this)

```text
median      the middle value; with a few huge deals the mean is 106,692, the median 80,445
time on market  mean 30.6 days, median 21.0; 71% sold within the mean
GCI         sales volume x commission rate (8,000,000 x 5% = 400,000)
ROI         gain over the period / cost; income / cost alone is the yield (10%)
projects    price estimate, offering time, forecasted price
```

**Takeaway:** report the median beside the average, and name your ratios correctly.

<!-- related-block -->
<div class="see-also">

**See also**

- [An Estimated Time That Was Right on Average](/business/food-delivery-service-company.md) — How a food delivery company works from order to doorstep, the KPIs it targets and how each is calculated, plus related data projects.
- [Two Numbers for How Fast the Cars Sell](/business/used-cars-retailer.md) — The KPIs a used-car buying and selling company should target, how to calculate each, and the projects that relate to them.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [An Estimated Time That Was Right on Average](/business/food-delivery-service-company.md) — How a food delivery company works from order to doorstep, the KPIs it targets and how each is calculated, plus related data projects.
- [Two Numbers for How Fast the Cars Sell](/business/used-cars-retailer.md) — The KPIs a used-car buying and selling company should target, how to calculate each, and the projects that relate to them.

</div>
