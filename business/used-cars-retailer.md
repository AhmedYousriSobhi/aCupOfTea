
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/business/">Data Science in Business</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=business/used-cars-retailer">📍 Find in the palace</a></nav>

# Two Numbers for How Fast the Cars Sell

<!-- related-block -->
<div class="reading-time">Beginner · 9 min read · Updated 15 Dec 2026</div>


> **Part of [business](/business/README.md).** A used car retailer buys cars first and sells them later, so its money sits on the lot until a buyer comes. By the end you will know the KPIs of that business, the difference between turnover and turnaround time, and the projects that fit. Hana and her lot are invented. The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Hana's lot

Hana runs the lot and gets two reports. One says the stock turns over `9.75` times a year. The other says a car stays `34.1` days. She thinks they disagree. They are one number in two units: how fast money comes back. A car that sits costs interest, space and a falling price.

<details class="callout note hint">
<summary>Quick hint: What is inventory turnover?</summary>

How many times the stock is sold and replaced in a period: cars sold divided by the average number of cars on the lot. Ten turns a year means each parking spot sells ten cars.

</details>

```python
import numpy as np                       # arrays and random numbers

rng = np.random.default_rng(73)          # seeded: every run matches
period = 365                             # one year, in days
bought = np.sort(rng.integers(0, period, 600))   # day each car was bought
stay = rng.gamma(2.0, 18.0, 600)         # days each car waits for a buyer
sold = bought + stay                     # day each car was sold
done = sold <= period                    # cars sold within the year
n_sold = int(done.sum())                 # how many left the lot

grid = np.arange(period)                 # every day of the year
stock = [(np.sum((bought <= d) & (sold > d))) for d in grid]   # cars on the lot
avg_stock = float(np.mean(stock))        # average inventory
turnover = n_sold / avg_stock            # sold / average inventory
days_held = float(stay[done].mean())     # average turnaround time, in days
print(f"cars sold {n_sold}, average inventory {avg_stock:.1f}")
print(f"inventory turnover {turnover:.2f} per year")       # a ratio
print(f"turnaround time    {days_held:.1f} days")          # a number of days
print(f"365 / turnover     {period / turnover:.1f} days")  # nearly the same

cost, price = 9000, 10200                # one car: bought, then sold
print(f"profit {price - cost}  margin {(price - cost) / price:.1%}"
      f"  return on the money tied up {(price - cost) / cost:.1%}")
```

```text
cars sold 542, average inventory 55.6
inventory turnover 9.75 per year
turnaround time    34.1 days
365 / turnover     37.4 days
profit 1200  margin 11.8%  return on the money tied up 13.3%
```

`542` cars were sold from an average stock of `55.6`: a turnover of `9.75` a year, which is `365 / 9.75 = 37.4` days of stock. The direct count of days between buying and selling gives `34.1`, close, since the cars still unsold at the end of the year are not in it. The last line is the page's profitability KPI on one car: a profit of `1,200` is `11.8%` of the selling price (the margin) and `13.3%` of what was paid (the return on the money tied up).

> **Takeaway:** turnover and turnaround time measure the same flow, one in times per year and one in days. Pick one for the dashboard and write its formula next to it.

<details class="callout tip hint ari">
<summary>Ari's rule: write the formula next to the KPI</summary>

Two KPIs with the same sentence under them are one KPI. Put the formula in the dashboard footer and the confusion disappears.

</details>

## Most important suggested KPIs for the company to target

|KPI| Description|
|---|------------|
|Acquisition Cost| Measures the average cost incurred by the company to acquire each used car. <br/>This includes factors such as the purchase price from the seller, any associated fees, and transportation cost. <br/>Company should aim to keep the acquisition cost as low as possible to maximize profitability.|
|Profitability| Main kpi the company should aim to maximize the profit margin on each acquired car. <br/>This could be achieved by accurately estimating the appropriate buying price based on the car's features, condition, market demands, and competitor prices.|
|Quality of Inventory| Can be measured by evaluating the condition of the cars, their maintenance history, and the presence of any significant issues or damages. <br/>Maintaining a high-quality inventory helps attract customers and ensures better resale opportunities. <br/>In this dataset, extra_features column could be considered as quality of inventory.|
|Turnaround Time| Refers to the duration between acquiring a used car and selling it. <br/>A shorter turnaround time allows the company to quickly recoup their investment and maximize cash flow. <br/>Calculation by dividing the total number of cars sold within a specific period by the average number of cars in inventory during that period.|
|Inventory Turnover|Measures how quickly the company buys and sells used cars. <br/>A higher inventory turnover indicates efficient operations and a better utilization of resources. <br/>It can be calculated by dividing the total number of cars sold within a specific period by the average number of cars in inventory during that period|
|Market Demands| Monitoring the market demands is essential for determining the types of used cars that are high in demand. <br/>Analyzing customer preferences and market trends can guide the company in focusing on popular car models, features, and price ranges, which can result in faster sales and higher profits.|
|Market Share| Monitoring the company's market share in the used car buying market is important to assess its competitive position. <br/>Increasing market share indicates that the company is successfully attracting sellers and outperforming competitors.|
|Customer Satisfaction| Although the company focuses on buying used cars, maintaining good relationships with sellers is crucial. <br/>Positive customer experiences can lead to word-of-mouth referrals and a larger pool of potential sellers. <br/>Gathering feedback from sellers can provide insights into their satisfaction level and identify areas for improvement.|

In Hana's script (at the top): `542` cars sold in a year from an average stock of `55.6`, so the inventory turnover is `9.75` a year, and the average turnaround time is `34.1` days. They tell the same story in two units: `365 / 9.75` is `37.4` days. Profit on one car bought at `9,000` and sold at `10,200` is `1,200`: `11.8%` of the price (margin) and `13.3%` of the money tied up (return).

> [!NOTE]
> The Turnaround Time row of the first table gives for its calculation the number of cars sold divided by the average number in inventory. That is the formula of Inventory Turnover (the row below it). The calculation table further down defines Turnaround Time correctly, as the average days between buying and selling a car. The original text is kept as written.

## For calculation of each KPI

|KPI| Calculation Method|
|---|-------------------|
|Acquisition Cost| Calculate the total cost incurred to acquire used cars (purchase price, fees, transportation costs, etc.). <br/>Divide the total acquisition cost by the number of cars acquired to get the average acquisition cost per car.|
|Profitability| Calculate the profit for each sold car by subtracting the acquisition cost from the selling price. <br/>Calculate the profit margin by dividing the total profit by the total revenue (sum of selling prices). <br/>Alternatively, calculate the return on investment (ROI) by dividing the total profit by the total investment.|
|Quality of inventory| Establish criteria for evaluating the quality of the acquired inventory (e.g., condition, maintenance history, damages). <br/>Assess each car against the defined criteria and assign a quality score or label. <br/>Calculate the percentage or ratio of high-quality cars in the inventory.|
|Turnaround Time| Track the acquisition date and the sale date for each car. <br/>Calculate the time difference (in days or any other unit) between acquisition and sale for each car. <br/>Calculate the average turnaround time by averaging the time differences across all sold cars.|
|Inventory Turnover| Track the number of used cars sold within a specific period (e.g., monthly, quarterly, annually). <br/>Calculate the average number of cars in inventory during that period. <br/>Divide the number of cars sold by the average inventory count to calculate the inventory turnover ratio.|
|Market Demands| Analyze market trends and customer preferences through market research, surveys, or monitoring industry reports. <br/>Identify popular car models, features, and price ranges based on market demand indicators.|
|Market Share| Collect market data on the total number of used cars sold in the market or within a specific region. <br/>Determine the number of used cars acquired by the company within the same market or region. <br/>Calculate the company's market share by dividing the number of cars acquired by the total market sales and multiplying by 100 for a percentage value.|
|Customer Satisfaction| Gather feedback from sellers after the transaction, either through surveys or direct communication. <br/>Design a satisfaction rating scale (e.g., 1 to 5) or collect qualitative feedback to assess seller satisfaction. <br/>Calculate the average satisfaction rating or percentage of satisfied sellers based on the collected feedback.|

## Projects
### Mainly Projects

|Project|Description|
|-----|----|
|Estimating Used cars price|In this project, our focus is estimating the price of used cars based on its selected features.|
|Estimating Offering time for used cars| In this project, our focus is on offering time of used car, which is the time for a used car take to be sold/bought.|
|Inspection Engineers Scheduler|The company has many time slots of inspection task for different types of customers cars, So the target of this project, is to schedule the time slots for the inspection engineers of the company.|

### Related Projects

|Project|Description|
|----|----|
|Demand Prediction| The company could develop a demand prediction model to forecast the demand for specific car models in the market. <br/>By understanding customer preferences and market trends, the company can optimize its inventory and pricing strategy.|
|Inventory Management| Developing an inventory management system that optimizes the procurement and allocation of used cars based on market demand and pricing trends. <br/>This system would help the company maintain a well-balanced inventory and reduce holding costs. |
|Customer Segmentation| Creating customer segmentation models to classify customers based on their preferences, buying behavior, and budget. <br/>This segmentation can assist in targeted marketing and personalized offerings to different customer segments. |
|Pricing Strategy Optimization|The company can work on refining its pricing strategy by considering factors such as competitors' prices, market demand, car condition, and features. <br/>Advanced pricing models can help maximize revenue while remaining competitive. |
|Car Valuation Tool| Building a car valuation tool that allows customers to get an estimated price for their used cars based on specific features and market data. This tool can enhance customer engagement and streamline the car buying process. |
|Market Intelligence Dashboard| Developing a real-time market intelligence dashboard that provides insights into market trends, competitor pricing, and customer preferences. <br/>This dashboard can aid in making data-driven decisions and staying ahead in a competitive market. |
|Customer Reviews and Sentiment Analysis| Analyzing customer reviews and feedback to understand their satisfaction levels and pain points.<br/> Sentiment analysis can help identify areas for improvement and enhance customer service. |
|Predictive Maintenance|Implementing predictive maintenance models for the company's fleet of cars to proactively identify potential issues and reduce maintenance costs. |
|Trade-In Value Estimation| Creating a trade-in value estimation tool to assist customers in determining the value of their cars when considering a trade-in for a new purchase. |
|Geospatial Analysis| Conducting geospatial analysis to identify potential locations for expansion or new outlets based on customer demographics, competitor presence, and market demand. |

## Never again

- Never give two KPIs the same formula: turnover is sales over average stock, turnaround time is days between buying and selling.
- Never judge a car by margin alone: compare it with the days it sat and the money it tied up.
- Never count only the cars sold when you measure how long cars wait: the unsold ones are the slowest.

**Next:** the price and time projects of this business reappear on [real estate](/business/real-estate-company.md).

## 📜 The Scroll (keep this)

```text
turnover        cars sold / average stock (542 / 55.6 = 9.75 a year)
turnaround time days between buying and selling (34.1 in the script)
relation        365 / turnover ~ turnaround time (37.4 vs 34.1; unsold cars skew it)
margin          profit / selling price (11.8%); return: profit / cost (13.3%)
projects        used car price, offering time, inspection scheduler
```

**Takeaway:** turnover and turnaround time are one flow in two units. Define each and keep them apart.

<!-- related-block -->
<div class="see-also">

**See also**

- [An Estimated Time That Was Right on Average](/business/food-delivery-service-company.md) — How a food delivery company works from order to doorstep, the KPIs it targets and how each is calculated, plus related data projects.
- [The Report That Priced Every House Like a Palace](/business/real-estate-company.md) — What a real estate company does, the KPIs it tracks and how they are calculated, and data science projects that could fit it.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [An Estimated Time That Was Right on Average](/business/food-delivery-service-company.md) — How a food delivery company works from order to doorstep, the KPIs it targets and how each is calculated, plus related data projects.
- [The Report That Priced Every House Like a Palace](/business/real-estate-company.md) — What a real estate company does, the KPIs it tracks and how they are calculated, and data science projects that could fit it.

</div>
