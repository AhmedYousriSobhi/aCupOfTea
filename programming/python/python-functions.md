
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/python/">Python</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/python/python-functions">📍 Find in the palace</a></nav>

# Python Functions

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 6 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [101 - Python](/programming/python/101-python.md)  ·  **Read next:** [Python, One Item at a Time](/programming/python/python-iteration.md), [Python Classes and Modules](/programming/python/python-classes.md)

</div>


A tiny café program. Each customer orders a drink and gets a tray:

```python
# put a drink on a tray; without a tray, start with an empty one
def order(drink, tray=[]):
    tray.append(drink)
    return tray

print(order("tea"))
# => ['tea']
print(order("coffee"))
# => ['tea', 'coffee']
```

The second customer asked for a coffee and got somebody else's tea with it. Every line looks innocent, and this has been catching people for decades.

Two facts explain it, and both are about labels. The first one answers a question left open in [101 - Python](/programming/python/101-python.md).

## You hand over the label, not a copy

When you pass a list to a function, the parameter becomes one more label on the same list. It's `=` in disguise, and `=` never copies.

```python
# drink is a label on whatever the caller passed
def add_sugar(drink):
    # changes the caller's own list
    drink.append("sugar")

mug = ["tea"]
add_sugar(mug)
print(mug)
# => ['tea', 'sugar']
```

Often that's what you want, because copying a big table on every call would be slow. When it isn't, copy inside the function: `drink = drink.copy()`.

So `order` changes the tray it's given. But nobody gave it one, twice. Which tray was that?

## `def` runs once

A `def` is not a description that Python consults later. It's an instruction: when Python reaches it, it builds a function *object*, right then, and the default values are built with it. One time.

You can look at the tray. It's hanging on the function:

```python
# the default values this function carries around
print(order.__defaults__)
# => (['tea', 'coffee'],)
```

There it is, tea and all. Every call without a tray gets that one list. The cure is a default that can't change, and a new list made *inside*, where the code runs on every call:

```python
# None means "nobody gave me a tray"
def order(drink, tray=None):
    # so make a fresh one for this call
    if tray is None:
        tray = []
    tray.append(drink)
    return tray

print(order("tea"), order("coffee"))
# => ['tea'] ['coffee']
```

<details class="callout tip hint ari">
<summary>Ari's rule: a default should be something you can't put things into</summary>

`None`, numbers, text and tuples made of those are safe defaults, because no call can change them. A list, a dictionary or a set is shared by every call that doesn't bring its own.

</details>

Good. Now, what about a customer who orders seven things?

## Any number of arguments

A star in front of a parameter means "collect the rest here". One star collects the values given by position, into a tuple. Two stars collect the values given by name, into a dictionary.

```python
# args and kwargs are only habits; the stars do the work
def receipt(*args, **kwargs):
    print(args)
    print(kwargs)

receipt("tea", "cake", table=4, paid=True)
# => ('tea', 'cake')
# => {'table': 4, 'paid': True}
```

In a call, the same stars do the reverse. They open a tuple or a dictionary and lay the contents out as arguments:

```python
# things we already have in containers
items = ("tea", "cake")
details = {"table": 4, "paid": True}

# same as receipt("tea", "cake", table=4, paid=True)
receipt(*items, **details)
# => ('tea', 'cake')
# => {'table': 4, 'paid': True}
```

Either star works alone, too: `receipt(*items)`, or `receipt(**details)`. Collect in the `def`, spread in the call. Keep that pair near; a decorator is built on it.

What goes in can be many things. What comes out is always one object, although it doesn't always look that way.

## Returning two things

```python
# a comma makes a tuple, here as anywhere
def swap(x, y):
    return y, x

print(swap(1, 2))
# => (2, 1)

# and the tuple is taken apart on arrival
x, y = swap(1, 2)
print(x, y)
# => 2 1
```

One tuple leaves, two labels catch it. Parentheses are allowed on either side and change nothing: `(x, y) = swap(1, 2)`.

So a function can return any object. We've also just seen that a function *is* an object. Put those two sentences next to each other.

## Functions that make functions

```python
# build a function and return it, without calling it
def create_adder(x):
    # this inner function uses the outer x
    def adder(y):
        return x + y
    # no parentheses: the function itself
    return adder

add_10 = create_adder(10)
print(add_10(3))
# => 13
```

Read it again slowly, there's something odd in it. By the time you call `add_10(3)`, `create_adder` has finished and gone home. Its `x` should be gone too. Yet the 10 is still there.

The inner function kept it. A function that remembers the variables around the place where it was born is called a **closure**. The memory is real, and you can peek at it:

```python
# what add_10 packed when it left home
print(add_10.__closure__[0].cell_contents)
# => 10
```

(You'll never need that line at work. It's just nice to see that nothing magical is going on.)

It can read what it packed. Can it change it?

## Changing what you remember

Here is a function that keeps a running average:

```python
# builds a function with a memory
def create_avg():
    # the memory: sum so far, numbers so far
    total = 0
    count = 0
    def avg(n):
        # these two belong to create_avg, don't make new ones
        nonlocal total, count
        total += n
        count += 1
        return total / count
    return avg

avg = create_avg()
print(avg(3), avg(5), avg(7))
# => 3.0 4.0 5.0
```

The line that matters is `nonlocal`. Assigning to a name inside a function normally creates a *new* local name, so `total += n` would try to add to a `total` that doesn't exist yet:

```python
# the same thing, without nonlocal
def create_broken_avg():
    total = 0
    def avg(n):
        total += n
        return total
    return avg

create_broken_avg()(3)
# => UnboundLocalError: cannot access local variable 'total' where it is not associated with a value
```

`nonlocal` looks in the enclosing functions, nearest first. It never reaches the names at the top level of the file; those have a keyword of their own, `global`.

Each call to `create_avg()` starts a separate average, with its own total. Two customers, two trays, this time on purpose.

Some functions are so small that a name is more than they deserve.

## Functions without a name

`lambda` builds a function from a single expression:

```python
# is the argument bigger than 2?
(lambda x: x > 2)(3)
# => True
# two arguments, one result
(lambda x, y: x ** 2 + y ** 2)(2, 1)
# => 5
```

Nobody writes it like that in earnest. A lambda is for handing a small rule to another function, and Python has two old friends that live on this: `map` applies a function to every item, and `filter` keeps the items for which it says yes.

```python
# add 10 to each number
list(map(add_10, [1, 2, 3]))
# => [11, 12, 13]

# with two lists, map takes one item from each
list(map(max, [1, 2, 3], [4, 2, 1]))
# => [4, 2, 3]

# keep the numbers above 5
list(filter(lambda x: x > 5, [3, 4, 5, 6, 7]))
# => [6, 7]
```

The middle one deserves a slower look. `map` walks both lists side by side:

| From the first list | From the second | `max` of the two |
|-|-|-|
| 1 | 4 | 4 |
| 2 | 2 | 2 |
| 3 | 1 | 3 |

And why is `list()` wrapped around everything? Take it off and you get no numbers at all, only an object that says it's a `map`. It hasn't done any work yet. That's the opening scene of [the next page](/programming/python/python-iteration.md), so leave it wrapped for now.

`map` takes a function. `create_adder` returns one. The last trick on this page does both.

## A function that wraps a function

Say you want to know when a function starts and ends. You could add two `print` lines to it, and to the next one, and to the other forty. Or you could write the two lines once:

```python
# takes a function, returns a chattier one
def log_function(func):
    # *args, **kwargs: accept whatever the original accepts
    def wrapper(*args, **kwargs):
        print("Entering", func.__name__)
        # ...and pass it all on
        result = func(*args, **kwargs)
        print("Exiting", func.__name__)
        # hand back what the original returned
        return result
    return wrapper
```

You've met every piece of it: a closure (`wrapper` remembers `func`), stars that collect, stars that spread. Now put it on a function:

```python
# the line with @ means: brew = log_function(brew)
@log_function
def brew(water, leaves):
    return water + leaves

print(brew(1, 2))
# => Entering brew
# => Exiting brew
# => 3
```

That's a **decorator**. The `@` adds no new power, only comfort: the same thing written in a nicer way, which people call *syntactic sugar*. The comfort is real, though. The wrapping is announced above the function, instead of in a line after its end that nobody reads.

There's one little lie in it.

## Give the name back

Ask the function who it is:

```python
print(brew.__name__)
# => wrapper
```

Of course. The label `brew` now leads to the `wrapper` that came out of `log_function`. Error messages, help pages and debuggers will all talk about a certain `wrapper`, and with forty decorated functions that's not much help.

The cure is itself a decorator, from the standard library:

```python
# copies the name, the docs and more from one function to another
from functools import wraps
# shows how a function wants to be called
from inspect import signature

def log_function(func):
    # dress the wrapper up as func
    @wraps(func)
    def wrapper(*args, **kwargs):
        print("Entering", func.__name__)
        result = func(*args, **kwargs)
        print("Exiting", func.__name__)
        return result
    return wrapper

@log_function
def brew(water, leaves):
    return water + leaves

print(brew.__name__, signature(brew))
# => brew (water, leaves)
```

<details>
<summary>For the curious: it's still a wrapper underneath</summary>

`wraps` copies the labels, not the code. The number of named parameters in the compiled code is still the wrapper's, which has none of its own, only the two starred ones:

```python
# named parameters of the wrapper: *args and **kwargs don't count
print(brew.__code__.co_argcount)
# => 0
# the original is kept here
print(brew.__wrapped__.__code__.co_argcount)
# => 2
```

`signature` gives the right answer because it follows `__wrapped__`.

</details>

More patterns to run and break are in the [decorators notebook](/programming/decorators/README.md).

And the `map` that hadn't done any work? Ask it for its total twice and you get two different answers. [Python, One Item at a Time](/programming/python/python-iteration.md) starts right there.

## References

- The Python documentation: [defining functions](https://docs.python.org/3/tutorial/controlflow.html#more-on-defining-functions), with the warning about default values, [`nonlocal`](https://docs.python.org/3/reference/simple_stmts.html#the-nonlocal-statement) and [`functools.wraps`](https://docs.python.org/3/library/functools.html#functools.wraps)
- [Learn X in Y minutes: Python](https://learnxinyminutes.com/docs/python/), where `create_adder`, `create_avg` and `log_function` come from
- Every example on this page was run with Python 3.14.4 on Ubuntu 26.04.

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [101 - Python](/programming/python/101-python.md) — Python from its one big idea, names on objects: is and ==, copies, tuples, dictionaries, sets, and the two operators that surprise people from C.
- [Python Classes and Modules](/programming/python/python-classes.md) — Imports and the file you should not call random.py, then classes: shared and own attributes, properties, inheritance and two parents at once.

</div>
