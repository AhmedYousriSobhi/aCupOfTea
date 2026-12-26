
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/python/">Python</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/python/101-python">📍 Find in the palace</a></nav>

# 101 - Python

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 7 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [Python Functions](/programming/python/python-functions.md)

</div>


Open a terminal, type `python3`, and plan two meals:

```python
# a list with two things in it
breakfast = ["tea", "toast"]
# lunch starts out the same
lunch = breakfast
# and then gets something extra
lunch.append("soup")

print(breakfast)
# => ['tea', 'toast', 'soup']
```

There is soup in the breakfast. Nobody touched `breakfast`, and Python did exactly what it was told.

(`# =>` marks what Python answers. Everything else after a `#` is me talking.)

This one surprise explains a good part of the language: why some copies aren't copies, why a list can't be a dictionary key, and a bug that waits for you in [functions](/programming/python/python-functions.md). So let's take it apart slowly.

## A name is a label, not a box

Many of us learned that a variable is a box with a value inside. In C that's a fair picture. In Python it will hurt you.

Python keeps **objects** in memory: a list, a number, a piece of text. A **name** is a label tied to one of them. The `=` sign ties the label. It never copies the object, no matter how big or small it is.

![Two labels, breakfast and lunch, tied to the same list. Adding soup through lunch shows up under both labels. After lunch = breakfast.copy() there are two lists, and adding cake through lunch leaves breakfast alone](images/python-sc-names.svg ':class=scrolly')

1. `breakfast = ["tea", "toast"]` builds one list and ties a label to it.
2. `lunch = breakfast` ties a second label to the same list. Nothing was copied.
3. `lunch.append("soup")` changes the list. Both labels lead to it, so both show soup.
4. `lunch = breakfast.copy()` builds a second list and moves the `lunch` label over.
5. `lunch.append("cake")` now changes only the second list. Breakfast is safe.

So the question to ask about two names is never "do they look the same?" It's "do they lead to the same thing?" Python has a word for each.

## Same thing, or just alike?

`is` asks whether two names lead to the same object. `==` asks whether the objects have the same contents.

```python
# two labels on one list
a = [1, 2, 3, 4]
b = a
print(b is a, b == a)
# => True True

# a new list that happens to look the same
b = [1, 2, 3, 4]
print(b is a, b == a)
# => False True
```

Two cups of tea can be equal and still be two cups. You can drink one of them.

Nearly always you want `==`. The famous exception is `None`, Python's object for "nothing here". There is only one `None` in the whole program, so asking "is it that very one?" is the right question:

```python
# nobody has ordered yet
answer = None
print(answer is None)
# => True

# an empty text is something, not nothing
answer = ""
print(answer is None, answer is not None)
# => False True
```

`== None` often works too, but a class can redefine `==` to answer whatever it likes. Nobody can redefine `is`.

Back to that `.copy()`, because it's a little less generous than it sounds.

## A copy goes one layer deep

Put lists inside a list and copy the outer one:

```python
# two tables, each with its own order
tables = [["tea"], ["coffee"]]
# a new outer list...
backup = tables.copy()
# ...so adding a table to the backup is harmless
backup.append(["juice"])
# but changing an order inside it is not
backup[0].append("cake")

print(tables)
# => [['tea', 'cake'], ['coffee']]
```

The juice stayed out and the cake got in. `.copy()` made a new outer list and filled it with the *same* inner lists. It's called a **shallow copy**: labels copied, objects shared.

When you need the whole tree, ask for it:

```python
# the standard tool for copying all the way down
import copy

tables = [["tea"], ["coffee"]]
backup = copy.deepcopy(tables)
backup[0].append("cake")
print(tables)
# => [['tea'], ['coffee']]
```

<details class="callout tip hint ari">
<summary>Ari's rule: <code>=</code> never copies</summary>

If two names may end up changing the same list, dictionary or set, write the copy yourself: `.copy()` when it's flat, `copy.deepcopy()` when there are containers inside. It costs memory, so do it where you need it, not everywhere.

</details>

All this trouble needs an object that can change. What if it couldn't?

## Tuples: a list that has made up its mind

Numbers and text can't change after they are built, and neither can a **tuple**. Two labels on a number are harmless, since nobody can put soup in it. When you "change" a number, you really tie the label to another number:

```python
# two labels on the number 5
x = 5
y = x
# x moves to the number 6; y stays where it was
x += 1
print(x, y)
# => 6 5
```

You write a tuple with commas. The parentheses are mostly there to keep the rain out, which shows when there's just one item:

```python
type((1))    # just the number 1 in parentheses
# => <class 'int'>
type((1,))   # the comma makes the tuple
# => <class 'tuple'>
type(())     # the empty one needs no comma
# => <class 'tuple'>
```

You can also take a tuple (or a list) apart in one move. A star collects whatever is left over:

```python
# first, last, and everybody in between
a, *b, c = (1, 2, 3, 4)
print(a, b, c)
# => 1 [2, 3] 4
```

One small print: a tuple can't swap its items, but a list sitting *inside* a tuple can still change.

Objects that promise never to change turn out to be exactly what the next container needs.

## Dictionaries: ask by name

To find something in a list, Python walks through it from the start. In a list of 100,000 numbers, finding the last one took about 1.6 milliseconds on the machine used for this page. In a dictionary of the same size it took about 0.1 *micro*seconds, more than ten thousand times less.

The trick is a **hash**: a number computed from the key, which tells Python where to look. No walking. But it only works if the key still gives the same number tomorrow, so a list isn't allowed to be one:

```python
# a tuple is a fine key, and the value can be anything
seats = {(1, 2, 3): ["window", "aisle"]}

# a list could change later, so Python refuses it
seats = {[1, 2, 3]: "window"}
# => TypeError: cannot use 'list' as a dict key (unhashable type: 'list')
```

The word to remember from that message is **hashable**. Integers, floats, text and tuples are, as long as a tuple has nothing unhashable inside: `(1, [2])` is refused too.

Now the everyday part. What do you want to happen when the key isn't there?

| You write | Key is there | Key is missing |
|-|-|-|
| `d["four"]` | Its value | `KeyError` |
| `d.get("four")` | Its value | `None` |
| `d.get("four", 4)` | Its value | `4`, and `d` stays as it was |
| `d.setdefault("four", 4)` | Its value, unchanged | `4`, and `d` now has it |

The last two look alike and aren't. One answers the question, the other also writes the answer down:

```python
prices = {"tea": 1, "coffee": 2, "juice": 3}

# get only answers
prices.get("cake", 4)
# => 4
"cake" in prices
# => False

# setdefault answers and remembers, the first time only
prices.setdefault("cake", 5)
# => 5
prices.setdefault("cake", 6)
# => 5
```

Adding, merging and listing:

```python
# one key at a time
prices["water"] = 0
# several at once; existing keys are overwritten
prices.update({"tea": 2, "soup": 4})

# the values, in the order the keys were first added
list(prices.values())
# => [2, 2, 3, 5, 0, 4]

# ** pours one dictionary into a new one; the last one wins
{"a": 1, **{"b": 2}}
# => {'a': 1, 'b': 2}
{"a": 1, **{"a": 2}}
# => {'a': 2}
```

That order is a promise since Python 3.7. Before that you couldn't count on it, so old answers on the internet may show the values shuffled. `list()` is there because `values()` gives you a live view of the dictionary, not a list. That's a story for [the page about loops](/programming/python/python-iteration.md).

Throw away the values, keep only the keys, and you have the last container.

## Sets: no duplicates, no order

A **set** keeps one of each. Like dictionary keys, its members must be hashable:

```python
# the repeats disappear
drinks = {1, 1, 2, 2, 3, 4}
print(drinks)
# => {1, 2, 3, 4}

# a tuple may join
{(1,), 1} == {1, (1,)}
# => True
# a list may not
{[1], 1}
# => TypeError: cannot use 'list' as a set element (unhashable type: 'list')
```

Before you run the next one, guess what `drinks` is at the end:

```python
# give the set a second... what, exactly?
more = drinks
# add a new member, then add it again
more.add(5)
more.add(5)
```

Decided? Then ask it:

```python
print(drinks)
# => {1, 2, 3, 4, 5}

# with a real copy, the two go their own way
more = drinks.copy()
more is drinks
# => False
```

If you said the 5 is in both, you've got it. It's the soup again, in a different bowl.

Sets earn their place when you compare two groups. With `a = {1, 2, 3, 4}` and `b = {2, 3, 5}`:

| Question | You write | Answer |
|-|-|-|
| Who is in both? (intersection) | `a & b` | `{2, 3}` |
| Who is in either? (union) | `a \| b` | `{1, 2, 3, 4, 5}` |
| Who is in `a` but not in `b`? (difference) | `a - b` | `{1, 4}` |
| Who is in exactly one? (symmetric difference) | `a ^ b` | `{1, 4, 5}` |
| Is everyone in `{1, 2}` also in `a`? (subset) | `{1, 2} <= a` | `True` |
| Does `{1, 2}` contain all of `a`? (superset) | `{1, 2} >= a` | `False` |

"Which columns are missing from the new file?" is one minus sign.

One loose end before the coffee is finished. It isn't about containers at all.

## Two sums that surprise people

```python
# // divides and rounds down, towards the smaller number
5 // 3
# => 1
-5 // 3
# => -2

# % is what remains, with the sign of the number on the right
-7 % 3
# => 2
7 % -3
# => -2
```

C would say -1 for `-5 / 3`, cutting towards zero, and -1 for `-7 % 3`. Python rounds *down*, and the remainder follows from that: -7 is three steps of -3, plus 2.

It's useful more often than you'd think. Anything that goes round in a circle just works:

```python
# it is 2 at night; what did the clock say five hours ago?
(2 - 5) % 24
# => 21
```

## The label and the function

You now know what happens when you write `lunch = breakfast`. So here's one to take with you: when you *hand* a list to a function, does the function get the list, or a copy?

No `=` in sight, and yet it's the same question. The answer, and a tray that remembers the previous customer, are in [Python Functions](/programming/python/python-functions.md).

## References

- [Learn X in Y minutes: Python](https://learnxinyminutes.com/docs/python/), the commented tour these four pages grew out of. If you want the whole syntax in one sitting, go there
- The Python documentation on [objects and values](https://docs.python.org/3/reference/datamodel.html#objects-values-and-types), [copy](https://docs.python.org/3/library/copy.html) and [dictionaries](https://docs.python.org/3/library/stdtypes.html#mapping-types-dict)
- Courses, when you'd like exercises: [Google's Python Class](https://developers.google.com/edu/python?hl=en), [Codecademy](https://www.codecademy.com/learn/learn-python-3), [PythonSpot](https://pythonspot.com/)
- On this site: a [notebook with the basics](/programming/python/101_python_nb.ipynb) to run yourself, and [data structures](/programming/data-structure/README.md) for what is under the containers
- Every Python example on this page was run with Python 3.14.4 on Ubuntu 26.04. Older versions word some error messages differently.

<!-- related-block -->
<div class="see-also">

**See also**

- [101 - Pandas](/fields/libraries-frameworks-containers/101-pandas.md) — Pandas basics: what a DataFrame is, ways to create one, display options, and reading CSV files with pd.read_csv.
- [Packages - Conda](/fields/libraries-frameworks-containers/101-conda.md) — Conda basics: creating, listing, removing and sharing environments, plus channels and the .condarc configuration file.
- [PyTorch 101](/fields/libraries-frameworks-containers/101-pytorch.md) — Notes for starting with PyTorch: where to learn, data type precision, GPU properties, the training loop, making predictions, and saving and loading models.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Python Classes and Modules](/programming/python/python-classes.md) — Imports and the file you should not call random.py, then classes: shared and own attributes, properties, inheritance and two parents at once.
- [Python Functions](/programming/python/python-functions.md) — Why a default list remembers the last caller, what star arguments do, how functions carry memory (closures), and what the @ of a decorator really is.

</div>
