---
id: cheapest-flats-sql
title: "The Three Cheapest Flats in Every City (SQL)"
type: [problem, guide]
domains: [software-engineering]
sidebar_group: "Cheapest Flats per City (SQL)"
summary: "An interview SQL problem: the three cheapest flats in each city, solved with ROW_NUMBER and OVER, plus the tie that makes RANK return seven rows instead of six."
---
# The Three Cheapest Flats in Every City (SQL)

"Show me the three cheapest flats." Easy: sort by price, take three, go for coffee.

"In *each city*." Ah.

Those two words are the whole interview question. Here it is as it was asked, and then we'll get it wrong a few times on purpose, because the wrong answers explain the right one.

## The question

You're given a table of flats for sale. Each row is one flat, in one city, at one price:

```sql
create table flats (
    id integer primary key,      -- the flat's number
    city varchar(40) not null,   -- where it is
    price integer not null       -- what it costs
);
```

Write a query that finds, for each city, the three cheapest flats in that city. The fine print:

| Topic | What the task says |
|-|-|
| Columns | `id`, `city` and `price` |
| Order | The result is sorted by `id` |
| Small cities | Fewer than three flats for sale? Return all of them |
| Ties | Any three flats with the cheapest prices will do |
| Tool | Use an `OVER` clause to simplify the solution |
| Limits | At most 100 rows; prices from 1000 to 100000000 inclusive |

The example has eight flats:

| id | city | price |
|--|--|--|
| 25 | London | 200000 |
| 5 | Cairo | 90000 |
| 7 | London | 200000 |
| 18 | Warsaw | 150000 |
| 2 | London | 170000 |
| 3 | Cairo | 300000 |
| 21 | London | 500000 |
| 9 | London | 200000 |

And this is one of the accepted answers:

| id | city | price |
|--|--|--|
| 2 | London | 170000 |
| 3 | Cairo | 300000 |
| 5 | Cairo | 90000 |
| 7 | London | 200000 |
| 9 | London | 200000 |
| 18 | Warsaw | 150000 |

Cairo has two flats and Warsaw has one, so they all get in. In London, flat 2 is the cheapest, and then three flats cost exactly the same: 7, 9 and 25. Any two of them may join it.

Want to try it yourself first? Stop here. The next line starts spoiling it.

## Two good ideas that don't work

The first idea is the one from the top of the page:

```sql
-- cheapest first, then cut after three rows
SELECT id, city, price
FROM flats
ORDER BY price
LIMIT 3;
```

```text
 5  Cairo    90000
18  Warsaw  150000
 2  London  170000
```

Three flats, all right, but three *in the world*. `LIMIT` cuts the whole result once. It has never heard of cities.

What has heard of cities is `GROUP BY`:

```sql
-- one row per city, with its lowest price
SELECT city, MIN(price)
FROM flats
GROUP BY city;
```

```text
Cairo    90000
London  170000
Warsaw  150000
```

Now every city counts, but `GROUP BY` presses each city into a single row. We get the lowest price, and the second and third flats are gone for good.

So we want the thinking of `GROUP BY` without the pressing. Something that looks at a row's whole city and still leaves the row alone.

## Give every flat a number

That something is a **window function**. It computes a value for a row by looking at a set of related rows, its *window*, and hands the row back in one piece. `OVER` is where you describe the window:

```sql
SELECT id, city, price,
       ROW_NUMBER() OVER (       -- number the rows...
           PARTITION BY city     -- ...starting again at 1 in each city
           ORDER BY price, id    -- ...cheapest first, lower id on a tie
       ) AS row_num
FROM flats
ORDER BY city, price, id;        -- only so that we can read it
```

```text
id  city    price   row_num
 5  Cairo    90000  1
 3  Cairo   300000  2
 2  London  170000  1
 7  London  200000  2
 9  London  200000  3
25  London  200000  4
21  London  500000  5
18  Warsaw  150000  1
```

Eight flats in, eight flats out, and each one now knows its place in its own city. Watch it happen:

![Eight flat cards from three cities. They are split into columns for Cairo, London and Warsaw, sorted by price inside each column and numbered from 1. Cairo has numbers 1 and 2, Warsaw has 1, and in London flats 2, 7 and 9 have 1 to 3 while flats 25 and 21, with numbers 4 and 5, are faded out](images/flats-sc-row-number.svg ':class=scrolly')

1. The table as it comes: eight flats, in no order you can use.
2. `PARTITION BY city` splits them. No flat is lost, they only stand with their neighbours.
3. `ORDER BY price, id` sorts each city by itself. The London tie is settled by `id`.
4. `ROW_NUMBER()` counts, and starts again at 1 in every city.
5. Keep 3 and below. London loses two flats; Cairo and Warsaw never had that many.

The last step looks like the easy one. SQL has one more surprise there.

## You can't filter on a number that isn't there yet

The obvious place for "3 and below" is `WHERE`:

```sql
-- this one fails, on purpose
SELECT id, city, price
FROM flats
WHERE ROW_NUMBER() OVER (PARTITION BY city ORDER BY price, id) <= 3;
```

```text
misuse of window function ROW_NUMBER()
```

A query isn't carried out in the order you write it. `WHERE` picks the rows first, and window functions number what's left afterwards. At the moment `WHERE` runs, nobody has a number.

So do it in two rounds: number the flats, give that result a name, and filter it as if it were a table. `WITH` does the naming:

```sql
-- round 1: every flat gets its place in its own city
WITH numbered AS (
    SELECT id, city, price,
           ROW_NUMBER() OVER (
               PARTITION BY city
               ORDER BY price, id
           ) AS row_num
    FROM flats
)
-- round 2: the numbers exist now, so we can use them
SELECT id, city, price
FROM numbered
WHERE row_num <= 3
ORDER BY id;               -- the order the task asked for
```

```text
 2  London  170000
 3  Cairo   300000
 5  Cairo    90000
 7  London  200000
 9  London  200000
18  Warsaw  150000
```

The six rows of the example, in the right order. You could hand this in. But the interviewer put three flats at the same price into London, and that wasn't an accident.

## The tie is the real question

SQL has three functions that count this way, and as long as no two prices are equal you can't tell them apart. Here is London with all three, ordered by price alone (apart from `ROW_NUMBER`, which keeps `id` to settle ties):

| id | price | `ROW_NUMBER` | `RANK` | `DENSE_RANK` |
|-|-|-|-|-|
| 2 | 170000 | 1 | 1 | 1 |
| 7 | 200000 | 2 | 2 | 2 |
| 9 | 200000 | 3 | 2 | 2 |
| 25 | 200000 | 4 | 2 | 2 |
| 21 | 500000 | 5 | 5 | 3 |

`RANK` works like a race: three runners share second place, and the next one is fifth. `DENSE_RANK` shares too, but leaves no gap after it. Swap them into our query, still with "3 and below", and count what comes back:

| Function | Rows | What slipped in |
|-|-|-|
| `ROW_NUMBER` | 6 | Nothing |
| `RANK` | 7 | Flat 25: all three tied flats |
| `DENSE_RANK` | 8 | Flat 25, and flat 21 at 500000 |

With `DENSE_RANK`, the most expensive flat in London made it into the list of the cheapest three. It answers a different question: the three lowest *prices*, and every flat that has one of them.

<details class="callout tip hint ari">
<summary>Ari's rule: ask what a tie should do before you pick the function</summary>

"Three flats" means `ROW_NUMBER`. "Nobody who tied for third is left out" means `RANK`. "The three lowest prices" means `DENSE_RANK`. All three are right, for somebody. The task settles it here: *any three flats*.

</details>

The [notebook next to this page](/problems/interview-assessment-problems/question-cheapest-flats-per-city-using-sql/solution.ipynb) does use `DENSE_RANK`, and still gets six rows. Is that luck?

## Why the notebook gets away with it

It orders by `price, id`, and no two flats share an `id`. With no ties left, all three functions give the same numbers. It's correct, but the `id` is doing the work. Remove it as "just tidying up" and flat 21 walks in.

Two more differences, so they don't confuse you: the notebook's copy of the data prices flat 2 at 178000 instead of 170000, which changes nothing about who wins. And it names its column `rank`, which is a reserved word in MySQL. A dull name like `row_num` travels better.

The `id` earns its place in our version too. Without it, the database may choose any two of the three tied flats, and may choose differently tomorrow. The task allows that. Your tests won't enjoy it.

## Run it yourself

Python carries SQLite with it, so there's nothing to install. Put any query from this page in the marked place:

```python
import sqlite3                          # part of Python itself

db = sqlite3.connect(":memory:")        # a database that lives in memory
db.execute("""create table flats (
    id integer primary key,
    city varchar(40) not null,
    price integer not null)""")

# the eight flats of the example
db.executemany("insert into flats values (?, ?, ?)", [
    (25, "London", 200000), (5, "Cairo", 90000),
    (7, "London", 200000), (18, "Warsaw", 150000),
    (2, "London", 170000), (3, "Cairo", 300000),
    (21, "London", 500000), (9, "London", 200000),
])

query = "SELECT id, city, price FROM flats"   # <- your query here
for row in db.execute(query):           # run it and print every row
    print(row)
```

And if the interviewer smiles and asks for one more: *the cheapest flat in each city, and how much more the second one costs*. You have everything you need.

## References

- [Window functions](https://sqlite.org/windowfunctions.html) in SQLite: the three counting functions, and where a window function may appear
- [Keywords and reserved words](https://dev.mysql.com/doc/refman/8.4/en/keywords.html) in MySQL 8.4, for `RANK`
- Every query here was run on SQLite 3.46.1, which has had window functions since 3.25. The output is laid out by hand; the values are untouched.
