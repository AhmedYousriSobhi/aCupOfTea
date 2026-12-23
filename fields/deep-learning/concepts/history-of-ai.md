---
id: history-of-ai
title: "Four Dots That Stopped a Field: A Short History of AI"
sidebar_label: History of AI
summary: From the 1958 perceptron to the transformer, told through one puzzle of four points that you can run yourself. Why AI got its winters, and what brought it back.
type: concept
status: stable
level: beginner
domains: [deep-learning, machine-learning]
tags: [neural-networks]
relations:
  related: [deep-learning-basics, convolution, sequence-models]
---
# Four Dots That Stopped a Field: A Short History of AI

> In 1958 a machine learned to tell left from right, and newspapers met the thinking computer. Eleven years later a book showed what a machine like that can't learn, and the example fits on four dots. You'll run both, and the history around them will make sense.

In July 1958 the US Office of Naval Research showed off a room-sized IBM 704. It was fed punch cards, some marked on the left and some on the right. Nobody told it the rule. After 50 tries it had worked out which was which. *The New Yorker* called the idea behind it "the first serious rival to the human brain ever devised".

The idea was the **perceptron**, by a psychologist named Frank Rosenblatt. It's small enough to fit on this page.

## The machine that learns from being wrong

A perceptron multiplies each input by a weight, adds everything up, and says "yes" if the total is above zero. To learn, it does nothing clever: when it's right, it changes nothing; when it's wrong, it nudges the weights toward the right answer.

Give it two inputs, each 0 or 1, and ask for a rule. AND means "yes when both are 1". OR means "yes when at least one is". XOR means "yes when exactly one is".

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

AND took six rounds, OR took four. XOR never comes. A million rounds won't help either, and you can see why without any maths.

## Four dots and one line

`a*x + b*y + c > 0` is a straight line across the page: yes on one side, no on the other. That's all a perceptron can draw. So put the four dots down and try to separate the ● (yes) from the ○ (no) with one ruler:

```text
     AND            OR            XOR

  ○       ●      ●       ●      ●       ○


  ○       ○      ○       ●      ○       ●
```

☕ Take ten seconds with the last one. Any angle you like.

There's no such line. The two ● sit on opposite corners, and whatever side you put them on, a ○ comes along. The best a single line can do is three dots out of four.

In 1969 Marvin Minsky and Seymour Papert published *Perceptrons*, a book of proofs about what such machines can and can't do, and this one became the famous one. The repair was no secret: use two lines, meaning two perceptrons, and a third to combine them. The authors knew that. What nobody had was a good way to *teach* the ones in the middle. When the final answer is wrong, which of the inner ones should be nudged, and by how much?

Money and interest moved elsewhere. Four dots didn't do that alone, but they made a very good argument.

## The winters

Neural networks were only one branch. "Artificial intelligence" had been the name of the field since a 1955 proposal for a summer workshop at Dartmouth College, and most of its people worked with symbols and rules. They had the same problem in another costume: large promises, small demos.

In 1973 Sir James Lighthill reported to the UK's Parliament that the methods worked on toy problems and fell apart on real ones. British funding was cut back hard, and in the US DARPA cut its own at around the same time. People call it the first **AI winter**.

Then rules had their summer. In the 1980s companies bought **expert systems**: ask the experts, write down their rules, let the computer follow them. The best known, XCON, configured computer orders for Digital Equipment Corporation, and it did save money. It also grew to thousands of rules that somebody had to keep correct by hand. In 1987 the market for the special machines that ran such programs collapsed, and it got cold again.

Meanwhile, the question about the inner ones had been answered.

## 1986: somebody teaches the middle

David Rumelhart, Geoffrey Hinton and Ronald Williams published a short paper in *Nature* on **back-propagation**. Replace the hard yes/no with a smooth curve, and you can work backwards from the error and compute how much each inner weight contributed. Then everybody gets nudged by their share. They weren't the first to have the idea, but this is the paper that made people use it.

Here are the four dots again, with two units in the middle:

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

```text
wanted  [0, 1, 1, 0]
got     [0.02, 0.98, 0.98, 0.02]
solved from 17 of 20 random starts
```

Solved. And the last line is worth a look: three starts out of twenty got stuck. That's also part of the story. For years, training these networks was a craft with bad days, and a bigger network had more ways to go wrong. [Jun's ten-layer network](/fields/deep-learning/concepts/basics.md) learns nothing at all, and that page shows why.

So the method was there in 1986. Why did the world wait until the 2010s?

## 2012: the same idea, with enough of everything

Because the method was hungry. In 2012 Alex Krizhevsky, Ilya Sutskever and Geoffrey Hinton entered an image contest with a network of 60 million parameters, trained on more than a million labelled photos, on two graphics cards made for games. They count a miss when the right answer isn't in the network's first five guesses:

| ImageNet contest, 2012 | Missed |
| --- | --- |
| Second place | 26.2% |
| Their network, AlexNet | **15.3%** |

Eleven points between first and second. The recipe was mostly old: layers, back-propagation, and [convolutions](/fields/deep-learning/concepts/convolution.md) known since the 1980s. What was new was the amount of data, the amount of computing, and a few tricks to keep a deep network trainable.

Five years later came the paper behind today's chatbots. "Attention Is All You Need" (2017) dropped the word-by-word reading of [sequence models](/fields/deep-learning/concepts/sequence-models.md) for a design that looks at all the words together, the **transformer**. One reason it won will sound familiar by now: it runs well on parallel hardware, so you can feed it more.

## The whole road on one card

No need to memorise it. It's here for the day you want a date:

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

<details class="callout tip hint ari">
<summary>Ari's rule: ask what it can't draw</summary>

Every wave had a demo that worked and a simple case that didn't. The perceptron's fits on four dots. When the next breakthrough arrives, look for its four dots before you plan around it.

</details>

> **Takeaway:** the perceptron wasn't wrong, it was one layer short. The missing part was a way to train the middle, and then enough data and computing to make it worth it.

To see those middle layers do real work, start with [the basics](/fields/deep-learning/concepts/basics.md).

## How this was checked

Both scripts ran with Python 3.14.4 and nothing installed. The "three of four" for a single line comes from trying every combination of weights on a grid. This is a short history with one thread through it, so it leaves out a lot, such as search, games, speech, robots and reinforcement learning.

## References

- [Professor's perceptron paved the way for AI, 60 years too soon](https://news.cornell.edu/stories/2019/09/professors-perceptron-paved-way-ai-60-years-too-soon), Cornell Chronicle, 2019: the 1958 demonstration and the press.
- [Perceptron](https://en.wikipedia.org/wiki/Perceptron), Wikipedia: Minsky and Papert's result, and what is often misquoted about it.
- [AI winter](https://en.wikipedia.org/wiki/AI_winter), Wikipedia: the Lighthill report, DARPA, expert systems and Lisp machines.
- [XCON](https://en.wikipedia.org/wiki/Xcon), Wikipedia: its rules and savings.
- J. McCarthy and others, [A Proposal for the Dartmouth Summer Research Project on Artificial Intelligence](http://jmc.stanford.edu/articles/dartmouth/dartmouth.pdf), 1955.
- D. Rumelhart, G. Hinton, R. Williams, [Learning representations by back-propagating errors](https://www.nature.com/articles/323533a0), *Nature*, 1986.
- A. Krizhevsky, I. Sutskever, G. Hinton, [ImageNet Classification with Deep Convolutional Neural Networks](https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html), 2012.
- A. Vaswani and others, [Attention Is All You Need](https://arxiv.org/abs/1706.03762), 2017.
