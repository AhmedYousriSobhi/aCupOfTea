<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/deep-learning/">Deep Learning</a> / <a href="#/fields/deep-learning/concepts/">Concepts</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/deep-learning/concepts/history-of-ai">📍 Find in the palace</a></nav>

# Four Dots That Stopped a Field: A Short History of AI

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 7 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/neural-networks">neural-networks</a></div>


![Four dots on the corners of a square, two filled and two empty, on opposite corners. A straight line keeps turning, trying to put the filled dots on one side and the empty ones on the other. It never gets more than three of four right.](images/ai-four-dots.svg)

One straight line. Filled dots on one side, empty dots on the other. Go on, try. Ten seconds.

You can't. Nobody can. In 1969 two professors proved it in a book, and it helped send a whole field into the cold.

The strange part is that the way out was known, and it's one more line.

## A machine that learns by being wrong

Eleven years earlier, everyone was in love. In July 1958 the US Office of Naval Research showed off an IBM 704, a computer the size of a room, that was fed punch cards marked on the left or on the right. Nobody told it the rule. After 50 tries it had found it. *The New Yorker* called the idea "the first serious rival to the human brain ever devised".

The idea was the **perceptron**, by a psychologist named Frank Rosenblatt. For something that rivals the human brain, it's short:

```python
got = int(a * x + b * y + c > 0)     # add things up, say yes or no
miss = want - got                    # was I wrong?
a += miss * x                        # if so, nudge. If not, relax
b += miss * y
c += miss
```

That's the learning. When it's right it does nothing. When it's wrong it leans a little toward the right answer, and tries again.

It works, too. So what did the two professors find?

## What one line can't do

Look at the first line of that code: `a*x + b*y + c > 0`. On paper, that's a straight line. Yes on one side, no on the other. Whatever the perceptron learns, it can only ever draw one of those.

![A square with four dots in four versions. AND and OR are each split by one straight line. For XOR the filled dots sit on opposite corners, and one line gets three of four right at best. Two lines catch both filled dots between them.](images/ai-sc-lines.svg ':class=scrolly')

1. **AND**: yes only when both inputs are 1. One line does it. The perceptron needed 6 rounds.
2. **OR**: yes when at least one is. Easier still: 4 rounds.
3. **XOR**: yes when exactly one is. After 1,000 rounds it's still wrong. The best any line can do is 3 of 4.
4. Two lines, and the filled dots are caught in between. That needs two perceptrons, and a third to combine them.

Marvin Minsky and Seymour Papert put the proof in a book called *Perceptrons*. They knew about step 4. The trouble was the ones in the middle: when the final answer is wrong, *which* of them made the mistake, and how do you nudge it? Nobody had a good way to tell.

Money hates that kind of question. It went elsewhere.

## Winter, a summer, and another winter

The rest of AI wasn't doing better. The name had been around since a 1955 proposal for a summer workshop at Dartmouth, and most people in the field worked with symbols and rules, not with brain-like machines. The demos were lovely. In 1973 Sir James Lighthill was asked to look into it for the UK's Parliament, and reported that the methods solved toys and fell apart on real problems. Britain cut its funding hard. In the US, DARPA was cutting too.

They called it the **AI winter**.

Then rules had their summer. In the 1980s companies bought **expert systems**: sit the expert down, write out what they know as rules, let the computer follow them. One called XCON configured orders for the computer maker DEC, and it saved real money. It also grew to thousands of rules, and somebody had to keep every one of them true.

In 1987 the market for the special computers that ran such programs collapsed. Winter again. If you're keeping count, that's twice that a demo was mistaken for a product.

## The blame, passed backwards

In between, almost quietly, somebody had answered the question about the ones in the middle.

In 1986 David Rumelhart, Geoffrey Hinton and Ronald Williams published a short paper in *Nature*. Swap the hard yes/no for a smooth curve, and you can work backwards from the mistake and calculate how much each one in the middle contributed. Everybody gets nudged by exactly their share of the blame. It's called **back-propagation**. They weren't the first to think of it, but theirs is the paper that made people use it.

Four dots, two units in the middle, 20,000 rounds:

```text
wanted  [0, 1, 1, 0]
got     [0.02, 0.98, 0.98, 0.02]
solved from 17 of 20 random starts
```

Solved. Seventeen years late, with two extra units.

Read the last line too, though. Three starts out of twenty got stuck and never found it. For years that was life with neural networks: right idea, bad days. ([Jun's ten-layer network](/fields/deep-learning/concepts/basics.md) had nothing but bad days, and that page shows why.)

So they had the answer in 1986. What were they waiting for?

## They were waiting for graphics cards

And for photographs. The method was right, and it was starving.

In 2012 three researchers in Toronto, Hinton among them, entered an image-recognition contest with a network of 60 million weights. It had learned from more than a million labelled photos, on two graphics cards made for playing games. The score is how often the right answer wasn't even in the first five guesses:

| ImageNet contest, 2012 | Missed |
| --- | --- |
| Second place | 26.2% |
| Theirs, **AlexNet** | **15.3%** |

Most of the recipe was old: layers, back-propagation, and [convolutions](/fields/deep-learning/concepts/convolution.md) from the 1980s. What had changed was how much you could feed it, and a few tricks to keep a deep network trainable.

Five years later, "Attention Is All You Need" threw out the word-by-word reading of [sequence models](/fields/deep-learning/concepts/sequence-models.md) and looked at all the words together. That's the **transformer**, the thing under today's chatbots. One of its selling points should sound familiar by now: it runs well on parallel hardware. You can feed it more.

<details class="callout tip hint ari">
<summary>Ari's rule: look for the four dots</summary>

Every wave had a demo that worked and a simple case that didn't. The perceptron's fits on a napkin. When the next breakthrough arrives, find its four dots before you plan around it.

</details>

> **If you keep one thing:** the perceptron wasn't wrong. It was one layer short, and it took seventeen years to learn how to train that layer, and twenty-six more to feed it.

<details>
<summary>The dates, for the day you need one</summary>

| Year | What happened | What it left behind |
| --- | --- | --- |
| 1955 | The Dartmouth proposal | The name "artificial intelligence" |
| 1958 | Rosenblatt's perceptron | Learning from mistakes |
| 1969 | *Perceptrons*, Minsky and Papert | Proof that one layer isn't enough |
| 1973 | The Lighthill report | The first winter |
| 1980s | Expert systems, XCON | Rules work, until you maintain them |
| 1986 | Back-propagation in *Nature* | A way to teach the middle |
| 1987 | The Lisp machine market collapses | The second winter |
| 2012 | AlexNet | Data and GPUs change the result |
| 2017 | The transformer | The base of today's language models |

</details>

Which leaves the question for today's machines. They write, they draw, they pass exams. What are *their* four dots?

If you want to see the middle layers do real work, [start with the basics](/fields/deep-learning/concepts/basics.md).

## Run it yourself

Both need Python and nothing else.

<details>
<summary>perceptron.py: one line against AND, OR and XOR</summary>

```python
# perceptron.py: Rosenblatt's rule on three tiny puzzles
points = [(0, 0), (0, 1), (1, 0), (1, 1)]        # the four possible inputs
puzzles = {"AND": [0, 0, 0, 1],                  # yes when both are 1
           "OR":  [0, 1, 1, 1],                  # yes when any is 1
           "XOR": [0, 1, 1, 0]}                  # yes when they differ


def learn(answers, rounds=1000):
    a = b = c = 0                                # two weights and an offset
    for n in range(1, rounds + 1):               # go over the dots again
        mistakes = 0
        for (x, y), want in zip(points, answers):
            got = int(a * x + b * y + c > 0)     # the whole machine
            miss = want - got                    # 0 when it was right
            a += miss * x                        # nudge only when wrong
            b += miss * y
            c += miss
            mistakes += miss != 0
        if mistakes == 0:                        # a clean round: done
            return f"solved in round {n}: {a}*x + {b}*y + {c} > 0"
    return f"still wrong after {rounds} rounds"


for name, answers in puzzles.items():
    print(name, learn(answers))
```

```text
AND solved in round 6: 2*x + 1*y + -2 > 0
OR solved in round 4: 1*x + 1*y + 0 > 0
XOR still wrong after 1000 rounds
```

</details>

<details>
<summary>hidden.py: the same dots, with a layer in the middle</summary>

```python
# hidden.py: the same four dots, with a middle layer
import math, random

points = [(0, 0), (0, 1), (1, 0), (1, 1)]    # the inputs
xor = [0, 1, 1, 0]                           # yes when they differ


def smooth(z):                               # a soft yes/no, from 0 to 1
    return 1 / (1 + math.exp(-z))


def train(seed, rounds=20000, rate=0.5):
    r = random.Random(seed)                  # random starting weights
    w = [[r.uniform(-1, 1) for _ in range(3)] for _ in range(2)]   # middle
    v = [r.uniform(-1, 1) for _ in range(3)]                       # final

    def run(x, y):                           # forward: middle, then final
        h = [smooth(p * x + q * y + s) for p, q, s in w]
        return h, smooth(v[0] * h[0] + v[1] * h[1] + v[2])

    for _ in range(rounds):
        for (x, y), want in zip(points, xor):
            h, out = run(x, y)
            d = (out - want) * out * (1 - out)        # blame at the end
            for i in range(2):
                e = d * v[i] * h[i] * (1 - h[i])      # blame passed back
                v[i] -= rate * d * h[i]               # nudge the final one
                for k, value in enumerate((x, y, 1)):
                    w[i][k] -= rate * e * value       # nudge the middle
            v[2] -= rate * d
    return [run(x, y)[1] for x, y in points]


print("wanted ", xor)
print("got    ", [round(o, 2) for o in train(seed=0)])
good = sum([round(o) for o in train(s)] == xor for s in range(20))
print(f"solved from {good} of 20 random starts")
```

</details>

Run with Python 3.14.4. "3 of 4 at best" comes from trying every combination of weights on a grid. This is a short history with one thread through it: search, games, speech, robots and reinforcement learning all deserve their own cup.

## References

- [Professor's perceptron paved the way for AI, 60 years too soon](https://news.cornell.edu/stories/2019/09/professors-perceptron-paved-way-ai-60-years-too-soon), Cornell Chronicle, 2019: the 1958 demonstration and the press.
- [Perceptron](https://en.wikipedia.org/wiki/Perceptron), Wikipedia: Minsky and Papert's result, and what is often misquoted about it.
- [AI winter](https://en.wikipedia.org/wiki/AI_winter), Wikipedia: the Lighthill report, DARPA, expert systems and Lisp machines.
- [XCON](https://en.wikipedia.org/wiki/Xcon), Wikipedia: its rules and savings.
- J. McCarthy and others, [A Proposal for the Dartmouth Summer Research Project on Artificial Intelligence](http://jmc.stanford.edu/articles/dartmouth/dartmouth.pdf), 1955.
- D. Rumelhart, G. Hinton, R. Williams, [Learning representations by back-propagating errors](https://www.nature.com/articles/323533a0), *Nature*, 1986.
- A. Krizhevsky, I. Sutskever, G. Hinton, [ImageNet Classification with Deep Convolutional Neural Networks](https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html), 2012.
- A. Vaswani and others, [Attention Is All You Need](https://arxiv.org/abs/1706.03762), 2017.

<!-- related-block -->
<div class="see-also">

**See also**

- [The Autocomplete That Forgot the Start of the Sentence](/fields/deep-learning/concepts/sequence-models.md) — How models handle ordered data like text, from RNNs and LSTMs to transformers and LLMs.
- [The Ten-Layer Network That Learned Nothing](/fields/deep-learning/concepts/basics.md) — Neurons, loss and cost, and the common activation functions, explained from first principles.
- [Three Billion Weights for One Photo](/fields/deep-learning/concepts/convolution.md) — Convolution for computer vision, step by step: edge-detecting filters, padding, stride, multi-channel volumes, parameter counts and pooling layers.

</div>
