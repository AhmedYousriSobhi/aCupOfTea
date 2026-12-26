
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/python/">Python</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/python/python-iteration">📍 Find in the palace</a></nav>

# Python, One Item at a Time

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 7 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Python Functions](/programming/python/python-functions.md)

</div>


Double three numbers, then add them up. Twice, to be sure:

```python
# double every number
doubled = map(lambda x: x * 2, [1, 2, 3])

print(sum(doubled))
# => 12
print(sum(doubled))
# => 0
```

No error and no warning, just a different answer. If the second `sum` sits forty lines further down, you'll suspect everything except that line.

`doubled` was never a list of numbers. It's something that hands out numbers, one at a time, and it had already handed out all of them.

## The menu and the waiter

There are two kinds of object in every loop, and it pays to tell them apart.

An **iterable** is anything you can go through: a list, a dictionary, a set, a piece of text, a file. An **iterator** is the one who goes through it and remembers where he is. Think of a menu, and a waiter reading it to you. The menu can be read again. The waiter goes forward only.

```python
drinks = {"tea": 1, "coffee": 2, "juice": 3}

# the menu: a view of the dictionary's keys
menu = drinks.keys()
print(menu)
# => dict_keys(['tea', 'coffee', 'juice'])

# iter() calls a waiter
waiter = iter(menu)
# next() asks him for one item
next(waiter)
# => 'tea'
next(waiter)
# => 'coffee'

# list() takes everything he has left...
list(waiter)
# => ['juice']
# ...so now he has nothing
list(waiter)
# => []

# the menu itself never wore out
list(menu)
# => ['tea', 'coffee', 'juice']
```

`map` and `filter` return waiters. That's the whole mystery: the first `sum` heard him out, and the second got silence. If you need the values twice, keep them in a list.

Being iterable is a modest promise, by the way. It doesn't include page numbers:

```python
# a view of the keys can be walked, not indexed
menu[1]
# => TypeError: 'dict_keys' object is not subscriptable
```

How does a loop know that the waiter is done?

## What `for` does for you

He says so, by raising an error:

```python
waiter = iter(["tea"])
next(waiter)
# => 'tea'
# nothing left
next(waiter)
# => StopIteration
```

A `for` loop is this exact conversation, held politely. It calls `iter()` once, calls `next()` over and over, and when `StopIteration` arrives it ends the loop instead of bothering you.

```python
for name in menu:
    print(name)
# => tea
# => coffee
# => juice
```

One protocol, and every container, file and generator speaks it. So the same loop works on all of them.

The loops you'll write most are short ones that fill a new list, and Python has a shorthand for those.

## A loop inside brackets

```python
# x * 2, for every x
[x * 2 for x in [1, 2, 3]]
# => [2, 4, 6]
# only the ones that pass a test
[x for x in [3, 4, 5, 6, 7] if x > 5]
# => [6, 7]
```

That's a **comprehension**. It does what `map` and `filter` do, needs no lambda, and gives you a real list. Read it from the middle: *for every x in here, if this holds, give me that.*

Change the brackets and you get the other containers:

```python
# curly brackets: a set, so no repeats
letters = {x for x in "abcddeef" if x not in "abc"}
# a set has no order of its own, so sort it to show it
sorted(letters)
# => ['d', 'e', 'f']

# key: value makes a dictionary
{x: x ** 2 for x in range(5)}
# => {0: 0, 1: 1, 2: 4, 3: 9, 4: 16}
```

If a comprehension no longer fits on a line, it has stopped being a shorthand. Write the loop.

All of these build the whole result before you see the first item. That's fine for five numbers. How about nine hundred million?

## Functions that pause

Put `yield` in a function and it becomes a different animal, a **generator function**. Calling it runs nothing. It gives you a waiter, and the body runs only as far as you ask:

```python
# yield hands out a value and pauses right there
def my_generator():
    print("  (woke up)")
    yield 1
    print("  (woke up again)")
    yield 2

# nothing is printed yet
gen = my_generator()

print(next(gen))
# =>   (woke up)
# => 1
print(next(gen))
# =>   (woke up again)
# => 2
# the function reaches its end
next(gen)
# => StopIteration
```

A `return` ends a function and forgets its variables. A `yield` freezes it mid-line, variables and all, until somebody says `next`.

So this is no problem at all:

```python
# doubles whatever it is given, one item at a time
def double_numbers(numbers):
    for i in numbers:
        print("  doubling", i)
        yield i + i

# almost a billion numbers, in theory
for d in double_numbers(range(1, 900_000_000)):
    print("got", d)
    # stop as soon as we have enough
    if d >= 6:
        break
# =>   doubling 1
# => got 2
# =>   doubling 2
# => got 4
# =>   doubling 3
# => got 6
```

Look at how the lines alternate. One number goes in, one comes out, and the next isn't touched until the loop asks for it. The loop asked three times, so three numbers were doubled, and the other 899,999,996 never existed.

That's called being **lazy**, and here it's a compliment. The numbers may even go on forever: a generator with a `while True` inside is fine, as long as the loop outside knows when to stop.

The gain is easy to measure. Adding up a million doubled numbers, with a list and then with the generator, and measuring the most memory each one needed:

| | Most memory in use |
|-|-|
| `sum([i + i for i in range(1_000_000)])` | 40 MB |
| `sum(double_numbers(range(1_000_000)))` | 0.004 MB |

The same answer, from ten thousand times less memory. (The `print` was taken out for that one. A million lines of "doubling" helps nobody.)

Short generators have a shorthand too: a comprehension in round brackets, as in `sum(i + i for i in range(1_000_000))`.

<details>
<summary>For the curious: is <code>range</code> a generator?</summary>

People often say so, and it's lazy like one, but it's closer to a menu than to a waiter. It can be read again and even has page numbers:

```python
r = range(1, 900_000_000)
# item number 10, computed on the spot
r[10]
# => 11
# it isn't an iterator, so next() doesn't work on it
next(r)
# => TypeError: 'range' object is not an iterator
```

It stores only the start, the end and the step. In Python 2 the lazy one was called `xrange`, which you may still meet in old code; Python 3 kept the behaviour and dropped the x.

</details>

The best-known lazy thing in Python isn't a function you write. You open it.

## Files are read line by line

```python
# "w" is for writing: creates the file, or empties an old one
with open("orders.txt", "w") as f:
    f.write("tea\n")
    f.write("coffee\n")

# no letter means "r", reading; f hands out one line at a time
with open("orders.txt") as f:
    for line in f:
        # each line still ends with its line break; strip() removes it
        print(line.strip())
# => tea
# => coffee
```

A file is one more iterable, so a log of 50 GB passes through this loop in little more than the memory of its longest line. `f.read()` is the opposite: the whole file, as one text.

The letter decides what you may do, and one of them bites:

| Mode | Read | Write | What happens to an existing file | If it doesn't exist |
|-|-|-|-|-|
| `r` | yes | | Kept, you start at the beginning | `FileNotFoundError` |
| `r+` | yes | yes | Kept, you start at the beginning and write over it | `FileNotFoundError` |
| `w` | | yes | **Emptied on opening** | Created |
| `w+` | yes | yes | **Emptied on opening** | Created |
| `a` | | yes | Kept, you write at the end | Created |

Writing a dictionary takes one more decision, because a file holds text:

```python
# the standard module for JSON, a text format every language reads
import json

contents = {"aa": 12, "bb": 21}
# Python's own spelling, then the JSON spelling
print(str(contents))
# => {'aa': 12, 'bb': 21}
print(json.dumps(contents))
# => {"aa": 12, "bb": 21}
```

Single quotes, double quotes. It looks like nothing, and it's the difference between a file you can load again and one you can't:

```python
# write JSON straight into a file...
with open("counts.json", "w") as f:
    json.dump(contents, f)

# ...and get a real dictionary back
with open("counts.json") as f:
    print(json.load(f)["bb"])
# => 21

# the single-quoted version is not JSON
json.loads(str(contents))
# => json.decoder.JSONDecodeError: Expecting property name enclosed in double quotes: line 1 column 2 (char 1)
```

Files are also where things go wrong through no fault of yours: gone, locked, half-written. So it's time to talk about errors.

## When something goes wrong

Python reports trouble by raising an **exception**, an object that travels up through the calls until someone catches it. If nobody does, the program ends with a traceback.

```python
# how many cups are on the order?
def read_count(text):
    try:
        # the one line that may fail
        n = int(text)
    except ValueError as e:
        # only for this kind of error; e is the error itself
        print("not a number:", e)
        n = 0
    except (TypeError, OverflowError):
        # several kinds, handled the same way
        print("that isn't even text")
        n = 0
    else:
        # only when nothing went wrong; goes after every except
        print("all good")
    finally:
        # always, whatever happened above
        print("next, please")
    return n

read_count("3")
# => all good
# => next, please
# => 3
read_count("three")
# => not a number: invalid literal for int() with base 10: 'three'
# => next, please
# => 0
read_count(None)
# => that isn't even text
# => next, please
# => 0
```

You can raise one yourself, and you should when your function is handed nonsense: `raise ValueError("a cup can't be negative")`. The caller finds out today, rather than next month in a report.

What you do in the `except` matters more than having one. This is legal, and it's how errors get lost:

```python
# please don't
try:
    raise IndexError("the shelf has no third row")
except IndexError:
    # says nothing, fixes nothing
    pass
```

Catch the errors you have an answer for, and let the others through.

> [!WARNING]
> Never write `except:` with nothing after it.
>
> <details>
> <summary>Why</summary>
>
> It catches everything, including `KeyboardInterrupt`, so your program may ignore Ctrl+C. If you really need a wide net, write `except Exception as e:` and log `e`.
>
> </details>

## What `with` was doing all along

Now you can read it. A file should be closed whatever happens, which is a job for `finally`. These two do the same:

```python
# by hand
f = open("orders.txt")
try:
    first = f.readline()
finally:
    # runs even if the reading failed
    f.close()

# the short way
with open("orders.txt") as f:
    first = f.readline()
# already closed, without asking
f.closed
# => True
```

Anything that must be given back works like this: files, locks, network connections. If it can go in a `with`, put it in one.

By now your script has functions, loops, files and a few apologies for errors, and it's getting long. The natural move is to split it into several files. Just don't call one of them `random.py`; [Python Classes and Modules](/programming/python/python-classes.md) opens with what happens.

## References

- The Python documentation: [iterators and generators](https://docs.python.org/3/tutorial/classes.html#iterators), [`open()` and its modes](https://docs.python.org/3/library/functions.html#open), [errors and exceptions](https://docs.python.org/3/tutorial/errors.html), [`json`](https://docs.python.org/3/library/json.html)
- [The difference between the file modes](https://stackoverflow.com/questions/1466000/difference-between-modes-a-a-w-w-and-r-in-built-in-open-function), with a good table, on Stack Overflow
- [Learn X in Y minutes: Python](https://learnxinyminutes.com/docs/python/), the source of `double_numbers`
- Every example on this page was run with Python 3.14.4 on Ubuntu 26.04. The memory was measured with the standard `tracemalloc` module.

<!-- related-block -->
<div class="see-also">

**See also**

- [Python Classes and Modules](/programming/python/python-classes.md) — Imports and the file you should not call random.py, then classes: shared and own attributes, properties, inheritance and two parents at once.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [101 - Python](/programming/python/101-python.md) — Python from its one big idea, names on objects: is and ==, copies, tuples, dictionaries, sets, and the two operators that surprise people from C.
- [Python Functions](/programming/python/python-functions.md) — Why a default list remembers the last caller, what star arguments do, how functions carry memory (closures), and what the @ of a decorator really is.

</div>
