
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/python/">Python</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/python/python-classes">📍 Find in the palace</a></nav>

# Python Classes and Modules

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 7 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Python Functions](/programming/python/python-functions.md)

</div>


You want to try out random numbers. Being a tidy person, you call the practice file `random.py`:

```bash
# a practice file, sensibly named
echo 'print("just practising")' > random.py

# and next to it, a program that rolls a die
echo 'import random; print(random.randint(1, 6))' > play.py

# show the last line of the error only
python3 play.py 2>&1 | tail -1
# => AttributeError: module 'random' has no attribute 'randint' (consider renaming '~/tea/random.py' since it has the same name as the standard library module named 'random' and prevents importing that standard library module)

# apologise, and delete it
rm random.py
```

You broke Python by practising. At least it has learned to say so (with the full path; it's shortened here). Older versions stop after "no attribute", and leave you wondering who stole `randint`.

## What `import` really does

A **module** is a Python file. `import random` looks for a file of that name, runs it from top to bottom, and ties the label `random` to the result. The second import in the same program doesn't run it again; it only ties another label.

Where it looks is an ordered list, `sys.path`, and the first match wins. The folder of the script you started comes first. The standard library comes after it. So your `random.py` wins against Python's.

<details>
<summary>For the curious: <code>math.py</code> may get away with it</summary>

A few modules are compiled into the `python3` program itself, and those are found before any folder is searched. Which ones depends on how your Python was built. On Ubuntu 26.04 `math` is one of them, so a file of yours called `math.py` is simply ignored. That's a different surprise, not a better one. You can check:

```python
# the names that no file of yours can replace
import sys
"math" in sys.builtin_module_names, "random" in sys.builtin_module_names
# => (True, False)
```

</details>

There are several ways to write an import, and they differ in which labels you get:

| You write | Then you use | Good for |
|-|-|-|
| `import math` | `math.floor(2.7)` | Everyday use: you see where it comes from |
| `from math import floor` | `floor(2.7)` | One or two names you use a lot |
| `import math as m` | `m.floor(2.7)` | Long names, and habits like `import pandas as pd` |
| `from math import *` | everything, bare | Avoid it: it can quietly replace your own names |

And `dir(math)` lists everything a module has, for when you know it's in there somewhere.

Importing a file runs it. Keep that in mind, because the next file wants to be imported *and* run.

## A class is a mould

When some data and the functions that work on it keep travelling together, tie them up in a **class**. The class describes what every drink has and can do. Each drink made from it is an **instance**.

```python
# file: drink.py
class Drink:
    # a class attribute: one value, shared by all drinks
    served_in = "cup"

    # runs when a drink is made; self is the new drink
    def __init__(self, name):
        # instance attributes: each drink has its own
        self.name = name
        # the underscore means "internal, please don't touch"
        self._sips = 10

    # an ordinary method works on one drink
    def describe(self):
        return f"{self.name}, in a {self.served_in}"

# only when this file is run, not when it is imported
if __name__ == "__main__":
    print(Drink("water").describe())
```

The last two lines settle the "imported *and* run" question. Python gives every module a `__name__`. In the file you start it's `"__main__"`; in an imported file it's the module's own name.

```bash
# run it: the last two lines take part
python3 drink.py
# => water, in a cup

# import it: they stay quiet
python3 -c 'import drink; print(drink.__name__)'
# => drink
```

Names with two underscores on each side, like `__init__`, belong to Python. It calls them for you at the right moment: `__init__` when an object is made, `__str__` when it's printed, `__repr__` when the prompt or a debugger shows it. Fill in the ones that exist, and don't invent new ones.

Now make two drinks.

## What is shared, and what is yours

```python
from drink import Drink

mine = Drink("Mint tea")
yours = Drink("Coffee")
# mine.describe() is short for Drink.describe(mine)
print(mine.describe())
# => Mint tea, in a cup

# change the class, and every drink follows
Drink.served_in = "mug"
print(mine.describe(), "|", yours.describe())
# => Mint tea, in a mug | Coffee, in a mug

# change it on one drink, and only that one differs
mine.served_in = "jar"
print(mine.describe(), "|", yours.describe())
# => Mint tea, in a jar | Coffee, in a mug
```

That's the label rule from [101 - Python](/programming/python/101-python.md) in work clothes. Reading `mine.served_in` looks on the drink first, then on the class. Writing always ties a label on the drink itself.

So don't put a list in a class attribute unless every instance should share it. You know that soup by now.

So far a method has worked on one drink. A few of them don't need any.

## Methods with something above them

You've seen `@` in [Python Functions](/programming/python/python-functions.md). Python brings three decorators that change what a method is given, or how it's called:

```python
# file: drink.py
class Drink:
    served_in = "cup"

    def __init__(self, name):
        self.name = name
        self._sips = 10

    def describe(self):
        return f"{self.name}, in a {self.served_in}"

    # gets the class itself, not one drink
    @classmethod
    def vessel(cls):
        return cls.served_in

    # gets neither; a plain function that lives here
    @staticmethod
    def clink():
        return "*clink*"

    # looks like an attribute, runs like a method
    @property
    def sips(self):
        return self._sips

    # runs on: drink.sips = value
    @sips.setter
    def sips(self, value):
        if value < 0:
            raise ValueError("the cup is empty")
        self._sips = value

    # runs on: del drink.sips
    @sips.deleter
    def sips(self):
        del self._sips
```

```bash
# a fresh Python, so the new file is read
python3 -c '
from drink import Drink
tea = Drink("Mint tea")
# both work on the class, and on a drink too
print(Drink.vessel(), Drink.clink(), tea.clink())
# no parentheses: the getter and the setter run behind the scenes
tea.sips = 3
print(tea.sips)
# the setter says no
try:
    tea.sips = -1
except ValueError as e:
    print(e)
# after a delete there is nothing left to get
del tea.sips
print(hasattr(tea, "sips"))
'
# => cup *clink* *clink*
# => 3
# => the cup is empty
# => False
```

A **property** without a setter can be read but not assigned. And if your getter and setter only pass a value through, skip them and use a plain attribute. You can turn it into a property later, and nobody who uses the class has to change a line. That's why Python code isn't full of `get_this()` and `set_that()`.

`_sips` is still reachable from outside, underscore or not. The underscore is a request to other developers, not a lock.

Tea is a drink, but it isn't *just* a drink.

## Inheritance: like that one, except

A class can start from another one. It gets everything the parent has, and you write down only the differences:

```python
# file: tea.py
from drink import Drink

# the parent goes in the parentheses
class Tea(Drink):
    # replaces the parent's value
    served_in = "glass"

    # None, not []: a default list would be shared by all teas
    def __init__(self, name, milk=False, extras=None):
        # let the parent set the name and the sips
        super().__init__(name)
        # then add what only teas have
        self.milk = milk
        self.extras = extras or []

    # replaces the parent's method, and still uses it
    def describe(self):
        text = super().describe()
        # an empty list counts as "no"
        if self.extras:
            text += ", with " + " and ".join(self.extras)
        return text

    # a method that other drinks don't have
    def steep(self):
        return "three minutes, no peeking"
```

`super()` means "the next class in line", which is the parent here. Without that call to `super().__init__`, your tea would have extras but no name. A child that writes no `__init__` of its own simply uses the parent's.

```bash
python3 -c '
from drink import Drink
from tea import Tea
cup = Tea("Karak", milk=True, extras=["cardamom", "sugar"])
print(cup.describe())
# inherited, but it reads the value of Tea
print(cup.vessel(), cup.sips, cup.milk)
print(cup.steep())
# a tea is a drink; its exact type is Tea
print(isinstance(cup, Drink), type(cup) is Tea, type(cup) is Drink)
'
# => Karak, in a glass, with cardamom and sugar
# => glass 10 True
# => three minutes, no peeking
# => True True False
```

Prefer `isinstance` for such questions: it says yes to children as well, which is usually what you mean.

If a child needs no differences at all, only a name of its own, its body is the single word `pass`.

One parent is simple: look on the child, then on the parent. Two parents need a rule.

## Two parents, and who gets asked first

Here's a second class that has nothing to do with drinks, except that it also has a `describe`:

```python
# file: iced.py
class Iced:
    served_in = "tall glass"

    def __init__(self, cubes=3):
        self.cubes = cubes

    def describe(self):
        return "something cold"

    def rattle(self):
        return " ".join(["clink"] * self.cubes)
```

```python
# file: iced_tea.py
from tea import Tea
from iced import Iced

# two parents, and the order matters
class IcedTea(Tea, Iced):
    def __init__(self, name, cubes=5):
        # each parent prepares its own part
        Tea.__init__(self, name, extras=["lemon"])
        Iced.__init__(self, cubes)
```

Both parents have a `describe` and a `served_in`. Which one does an iced tea use? Python settles it once, when the class is created, by putting all the ancestors in a queue. It's called the **method resolution order**, or MRO, and every lookup walks it from the front:

```bash
python3 -c '
from iced_tea import IcedTea
# the queue, by name
print([c.__name__ for c in IcedTea.__mro__])
glass = IcedTea("Peach tea")
# Tea is ahead of Iced, so its describe and served_in win
print(glass.describe())
# only Iced has a rattle, so the search goes on until there
print(glass.rattle())
'
# => ['IcedTea', 'Tea', 'Drink', 'Iced', 'object']
# => Peach tea, in a glass, with lemon
# => clink clink clink clink clink
```

![The queue for IcedTea: IcedTea, Tea, Drink, Iced, object, checked from left to right. The search for describe stops at Tea, the second in line. The search for rattle passes Tea and Drink and stops at Iced, the fourth](images/python-mro.svg)

`object` stands last in every queue: it's the ancestor of all classes. And notice that `Drink` comes before `Iced`. Python asks the whole of Tea's family before it turns to the other parent.

(The queue isn't carved in stone. Swap a class's parents through `__bases__` and Python works it out again. You can now forget that sentence.)

There's one oddity in `IcedTea`: it calls each parent by name instead of using `super()`. A single `super().__init__` here would reach `Tea`, whose own `super()` reaches `Drink`, and there it ends, because `Drink` calls nobody. `Iced` would never get its cubes.

<details>
<summary>Doing it with <code>super()</code> all the way</summary>

It works if every class in the queue passes the call on, along with the arguments it doesn't know:

```python
# each class takes what it knows and hands on the rest
class Drink:
    def __init__(self, name, **rest):
        super().__init__(**rest)
        self.name = name

class Iced:
    def __init__(self, cubes=3, **rest):
        super().__init__(**rest)
        self.cubes = cubes

class IcedTea(Drink, Iced):
    pass

# Drink takes the name, Iced takes the cubes
vars(IcedTea(name="Peach tea", cubes=5))
# => {'cubes': 5, 'name': 'Peach tea'}
```

That's a promise all the classes must keep, so use it when you own all of them. When you don't, call the parents by name, and pass each one only the arguments it expects.

</details>

<details class="callout tip hint ari">
<summary>Ari's rule: look at the queue before you guess</summary>

When an object with several ancestors does something you didn't expect, print `type(x).__mro__`. The first class in it that has the method is the one that ran. If the queue is hard to follow, the class probably wants to *have* one of its parents as an attribute, instead of being its child.

</details>

## One last look at the soup

Three pages ago, a bowl of soup turned up in somebody's breakfast. Since then the same idea has come back as a tray with a stranger's tea on it, a decorated function that forgot its name, a waiter with nothing left to say, a practice file that hid a whole module, and a jar on one drink but not the other.

Names lead to objects. Ask which object, and most of Python's surprises introduce themselves.

From here, the [notebook on object-oriented programming](/programming/oop/README.md) asks when a class is a good idea at all, and [clean code](/programming/python-clean-code/README.md) is about writing one that others can read. Or open the [basics notebook](/programming/python/101_python_nb.ipynb) and break something on purpose. It's the quickest way to learn, and soup washes off.

## References

- The Python documentation: [modules](https://docs.python.org/3/tutorial/modules.html), [the search path](https://docs.python.org/3/library/sys_path_init.html), [classes](https://docs.python.org/3/tutorial/classes.html), [`property`](https://docs.python.org/3/library/functions.html#property) and [the method resolution order](https://docs.python.org/3/howto/mro.html)
- [Learn X in Y minutes: Python](https://learnxinyminutes.com/docs/python/), which tells the same story with a superhero and a sad Batman
- Every example on this page was run with Python 3.14.4 on Ubuntu 26.04.

<!-- related-block -->
<div class="see-also">

**See also**

- [Python, One Item at a Time](/programming/python/python-iteration.md) — Why a total can be 12 the first time and 0 the second: iterables and iterators, comprehensions, generators with yield, reading files, and handling errors.
- [The Job That Only Worked From One Terminal: Python in a Job](/fields/system-administration/first-week-on-a-cluster/python-in-a-job.md) — The same script, submitted from two windows, works once and fails once. How Python finds its packages, what a virtual environment is, and the one line that fixes the job.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Python, One Item at a Time](/programming/python/python-iteration.md) — Why a total can be 12 the first time and 0 the second: iterables and iterators, comprehensions, generators with yield, reading files, and handling errors.
- [The Job That Only Worked From One Terminal: Python in a Job](/fields/system-administration/first-week-on-a-cluster/python-in-a-job.md) — The same script, submitted from two windows, works once and fails once. How Python finds its packages, what a virtual environment is, and the one line that fixes the job.

</div>
