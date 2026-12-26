
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/deep-learning/">Deep Learning</a> / <a href="#/fields/deep-learning/concepts/">Concepts</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/deep-learning/concepts/basics">📍 Find in the palace</a></nav>

# The Ten-Layer Network That Learned Nothing

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 32 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/neural-networks">neural-networks</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [The Autocomplete That Forgot the Start of the Sentence](/fields/deep-learning/concepts/sequence-models.md), [Three Billion Weights for One Photo](/fields/deep-learning/concepts/convolution.md)

</div>


> **Part of [deep learning concepts](/fields/deep-learning/concepts/README.md).** Most deep learning problems come down to one thing: how a signal, and the gradient that trains it, travels through many layers. By the end you will know what activation functions are for, why gradients vanish or explode, and what the first fixes are. Jun and his network are invented. The numbers are real, from three scripts on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Jun's ten sigmoid layers

Jun stacks ten layers with sigmoid activations, because the course slide said sigmoid is the S-curve for probabilities. The loss does not move for hours. Nothing crashes and no error appears. The reason is in the gradient: the number that says how to change each layer's weights.

<details class="callout note hint">
<summary>Quick hint: What is a gradient, in one line?</summary>

For each weight, how much the loss would change if that weight changed a little. Training moves every weight against its gradient. A gradient of `1e-6` means that weight is almost not being trained.

</details>

```python
import numpy as np                       # arrays and random numbers

rng = np.random.default_rng(51)          # seeded: every run matches
ACT = {                                  # activation and its derivative
    "sigmoid": (lambda z: 1 / (1 + np.exp(-z)),
                lambda z, a: a * (1 - a)),       # derivative uses the output a
    "tanh": (np.tanh, lambda z, a: 1 - a ** 2),
    "relu": (lambda z: np.maximum(0, z), lambda z, a: (z > 0) * 1.0),
}


def grad_norms(name, scale, depth=10, width=30):    # backprop through a stack
    f, df = ACT[name]                    # pick the activation
    x = rng.normal(size=(64, width))     # a batch of 64 inputs
    ws = [rng.normal(size=(width, width)) * scale / np.sqrt(width)
          for _ in range(depth)]         # weights: std = scale / sqrt(width)
    acts, zs, a = [x], [], x             # remember what each layer saw
    for w in ws:                         # forward pass
        z = a @ w                        # linear part
        a = f(z)                         # activation
        zs.append(z); acts.append(a)     # keep both for the backward pass
    g = a - rng.normal(size=a.shape)     # gradient of a squared error
    norms = []                           # gradient norm of each layer's weights
    for k in reversed(range(depth)):     # backward pass, last layer first
        g = g * df(zs[k], acts[k + 1])   # through the activation
        norms.append(np.linalg.norm(acts[k].T @ g) / 64)   # weight gradient
        g = g @ ws[k].T                  # to the layer below
    return norms[::-1]                   # first layer first


print(f"{'activation / weight scale':<26} {'layer 1':>10} {'layer 10':>10}")
for name, scale in [("sigmoid", 1.0), ("tanh", 1.0), ("relu", 1.0),
                    ("relu", 2 ** 0.5),  # He initialisation for relu
                    ("relu", 1.0 * 2), ("relu", 0.5)]:    # too big, too small
    n = grad_norms(name, scale)          # gradient norms for this setup
    print(f"{name + ' x' + format(scale, '.2f'):<26} "
          f"{n[0]:10.2e} {n[-1]:10.2e}")  # first and last layer
z = rng.normal(size=100000) * 1000       # tanh inputs after randn * 1000
print("tanh derivative, weights x1000: mean",
      round(float(np.mean(1 - np.tanh(z) ** 2)), 4))   # close to zero
```

```text
activation / weight scale     layer 1   layer 10
sigmoid x1.00                2.14e-06   1.86e+00
tanh x1.00                   9.67e-01   9.34e-01
relu x1.00                   5.86e-02   6.19e-02
relu x1.41                   1.71e+00   4.48e+00
relu x2.00                   2.81e+03   2.95e+03
relu x0.50                   1.72e-04   1.10e-04
tanh derivative, weights x1000: mean 0.0008
```

Read the first column against the last. With sigmoid, the gradient on the **first** layer is `2.14e-06` and on the last layer `1.86e+00`: the signal shrinks about a million times on its way down, because each sigmoid multiplies it by at most `0.25`. ReLU at the usual scale keeps both ends alike. Weights that are too small (`x0.50`) make it vanish (`1.72e-04`) and too large (`x2.00`) make it explode (`2.81e+03`) even with ReLU, so the starting weights matter as much as the activation. The last line is a quiz from the page: tanh with weights multiplied by 1000 has a mean derivative of `0.0008`.

## Jun reads the curves

He then looks at the slopes and at the table of activation functions the page gives.

```python
import numpy as np                       # arrays

sig = lambda z: 1 / (1 + np.exp(-z))     # sigmoid
print("input    sigmoid'  tanh'")        # header: the slope of each curve
for z in (0.0, 2.0, 6.0, -6.0):          # the middle and the tails
    s = sig(z)                           # sigmoid value
    print(f"{z:5.1f} {s * (1 - s):10.4f} {1 - np.tanh(z) ** 2:7.4f}")  # slopes

x = np.array([-1.0, 1.0])                # two test inputs
page = x * (1 - np.exp(-x))              # ELU as the comparison table writes it
elu = np.where(x > 0, x, np.exp(x) - 1)  # the usual ELU (alpha = 1)
print("ELU at -1 and 1: table", page.round(3), " usual", elu.round(3))

v = np.array([1.3, 5.1, 2.2, 0.7, 1.1])  # the slide's output layer values
p = np.exp(v) / np.exp(v).sum()          # softmax: positive, sums to 1
print("softmax:", p.round(3), "sum", p.sum().round(3))   # a distribution
J = np.diag(p) - np.outer(p, p)          # the full softmax derivative
same = np.allclose(np.diag(J), p * (1 - p))   # the page's formula
print("diagonal of the Jacobian == p(1-p):", same)
print("off-diagonal J[0, 1] =", J[0, 1].round(3), "(not zero)")
```

```text
input    sigmoid'  tanh'
  0.0     0.2500  1.0000
  2.0     0.1050  0.0707
  6.0     0.0025  0.0000
 -6.0     0.0025  0.0000
ELU at -1 and 1: table [1.718 0.632]  usual [-0.632  1.   ]
softmax: [0.02  0.903 0.05  0.011 0.017] sum 1.0
diagonal of the Jacobian == p(1-p): True
off-diagonal J[0, 1] = -0.018 (not zero)
```

The slope of the sigmoid peaks at `0.25` in the middle and nearly disappears in both tails (`0.0025` at `+6` and `-6`). Tanh is steeper in the middle (`1.0`) and dies just as fast in the tails. The ELU of the table, `x * (1 - exp(-x))`, gives `1.718` at `-1`; the usual ELU gives `-0.632`. Softmax turns the slide's five values into probabilities that add to `1`, and its slope is a matrix, not just `p(1-p)`.

## Jun's dead neuron

Last, the two problems the page names but does not show: a ReLU neuron that never recovers, and a layer started at zero.

```python
import numpy as np                       # arrays

rng = np.random.default_rng(52)          # seeded: every run matches
x = rng.random(200)                      # inputs between 0 and 1
y = 2 * x                                # the target: twice the input


def train(slope_below_zero, b0=-5.0, lr=0.1, steps=20000):  # one neuron
    w, b = 1.0, b0                       # start with a very negative bias
    for _ in range(steps):               # plain gradient descent
        z = w * x + b                    # pre-activation
        a = np.where(z > 0, z, slope_below_zero * z)   # relu / leaky relu
        d = np.where(z > 0, 1.0, slope_below_zero)     # its derivative
        g = (a - y) * d                  # gradient at the pre-activation
        w -= lr * np.mean(g * x)         # update the weight
        b -= lr * np.mean(g)             # update the bias
    a = np.where(w * x + b > 0, w * x + b, slope_below_zero * (w * x + b))
    return np.mean((a - y) ** 2), w, b   # final loss and parameters


for name, slope in [("relu", 0.0), ("leaky relu", 0.01)]:   # compare the two
    loss, w, b = train(slope)            # train from the bad start
    print(f"{name:<11} loss {loss:6.3f}  w {w:5.2f}  b {b:6.2f}")
print("loss of always answering 0:", round(float(np.mean(y ** 2)), 3))

x2 = rng.normal(size=(200, 2))              # two input columns
y2 = (x2[:, :1] * x2[:, 1:] > 0) * 1.0     # target: do the signs agree
for init in ("zeros", "random"):         # the page's zero-initialisation quiz
    w1 = np.zeros((2, 2)) if init == "zeros" else rng.normal(size=(2, 2))
    w2 = np.zeros((2, 1)) if init == "zeros" else rng.normal(size=(2, 1))
    for _ in range(300):                 # train a 2-unit hidden layer
        h = np.tanh(x2 @ w1)             # hidden layer
        p = 1 / (1 + np.exp(-(h @ w2)))  # output probability
        e = (p - y2) / len(x2)           # error signal at the output
        gh = (e @ w2.T) * (1 - h ** 2)   # back through tanh
        w2 -= 0.5 * h.T @ e              # update output weights
        w1 -= 0.5 * x2.T @ gh            # update hidden weights
    gap = np.abs(w1[:, 0] - w1[:, 1]).max()     # how far apart the units are
    print(f"{init:<7} hidden units differ by {gap:.3f}")
```

```text
relu        loss  1.185  w  1.00  b  -5.00
leaky relu  loss  0.000  w  2.00  b  -0.00
loss of always answering 0: 1.185
zeros   hidden units differ by 0.000
random  hidden units differ by 1.464
```

The ReLU neuron started with a bias of `-5` on inputs between 0 and 1 never fires: its loss stays at `1.185`, the loss of always answering `0`, and its weights do not move at all. The leaky version has a small slope on the negative side, so it gets a gradient, climbs out and reaches loss `0.000`. The last two lines are the page's zero-initialisation question: with all zeros the two hidden units stay copies of each other (`0.000` apart); with random weights they separate (`1.464`).

> **Takeaway:** a deep network trains only as far as its gradient reaches. Choose the activation for the slope (ReLU or leaky ReLU in the middle), choose the starting weights for the scale (random, and sized for the activation), and look at the gradient of the first layer when the loss stands still.

<details class="callout tip hint ari">
<summary>Ari's rule: when the loss is flat, print the first layer's gradient</summary>

Before changing the architecture, print the gradient norm of the first and the last layer. A million-to-one ratio is a vanishing gradient, and a ratio that grows is an exploding one. The activation and the starting weights are the first two things to change.

</details>

## The original guide

![Title slide with the words DEEP DEEP DEEP LEARNING in shrinking sizes under the heading Artificial Intelligence](images/basics-01.webp ':size=1221x369')

In this article, we'll start explaining the important basics in deep learning

A neural network tries to represent a given output based on its inputs by learning the appropaite parameters that could map the input to the target output.

In real life the relation between output and input are not a linear relation, but a non-linear complex one. This force us to choose methods that introduce this non-linearity, these methods are called activation functions.

## Neural Network
A neural network is a machine learning model that is inspired by the human brain. It is made up of interconnected nodes, called neurons, that are arranged in layers.

The first layer is called the input layer, and it receives the data that the network will process. The last layer is called the output layer, and it produces the network's output. The layers in between are called hidden layers.

The neurons in each layer are connected to the neurons in the next layer. The connections between neurons are called synapses. The strength of each synapse is determined by a weight.

The network learns by adjusting the weights of the synapses. This is done through a process called backpropagation. Backpropagation is an algorithm that calculates the error of the network's output and then adjusts the weights to reduce the error.

The more the network is trained, the better it will become at predicting the output for a given input.

So Let's define a deep network to be : 
```
DEEP Networks are gigantic Non-Linear or implicit sophisticated look-up table.
```

![Slide showing a neuron as input times weights, summed with an intercept, passed through activation function g, then minimized](images/basics-02.webp ':size=1371x717')

Here are some of the key features of a neural network:

* **Non-linearity:** Neural networks are able to learn non-linear relationships between the input and output data. This is because the activation functions used in neural networks are non-linear.
* **Parallel processing:** Neural networks can process data in parallel. This means that the network can learn from multiple data points at the same time.
* **Adaptability:** Neural networks are able to adapt to new data. This is because the weights of the synapses can be adjusted to improve the network's performance.
* **Generalization:** Neural networks are able to generalize to new data. This means that the network can learn from a limited amount of data and then apply the knowledge to new data that it has not seen before.

Neural networks are a powerful tool that can be used for a variety of tasks, including:

* **Classification:** Neural networks can be used to classify data into different categories. For example, a neural network can be used to classify images into different objects or to classify text into different categories.
* **Regression:** Neural networks can be used to predict a continuous value, such as the price of a stock or the number of sales.
* **Natural language processing:** Neural networks can be used to process natural language, such as text and speech. For example, a neural network can be used to translate text from one language to another or to generate text.
* **Computer vision:** Neural networks can be used to process images and videos. For example, a neural network can be used to identify objects in an image or to track the movement of people in a video.

Neural networks are a rapidly growing field of machine learning. As the technology continues to develop, neural networks will be able to solve even more complex problems.

Note: Number of layers = number of hidden layers + 1

### Loss functions Vs Cost function
The loss function computes the error for a single training example; The Cost function is the average of the loss functions of the entire training set.

### Removing INTERCEPT?
Let's reacall a real linear regression line: y = a + b*x + Error, where
- a: INTERCEPT.
- Error: they are the residuals which are normally distributed.

Assume removing the intercept, then the line will go through the origin wherein the dependent variable and the independent variable is equal to zero.

## Activation Function
An activation function is a function that is applied to the output of a neuron in a neural network. It is used to introduce non-linearity into the network, which is essential for learning complex patterns.

### Linear Function
![Slide on the linear activation g of x equals x, with a straight line through the origin on axes](images/basics-03.webp ':size=863x467')

The linear activation function is not commonly used in neural networks. It is a simple function that outputs the input value unchanged. This means that the output of each neuron is simply a linear combination of the inputs. As a result, the network cannot learn any non-linear relationships between the inputs and the outputs.

The linear activation function can be used in some cases, such as when the input data is already in a linear relationship with the output data. However, it is not generally recommended for most neural network applications.

Here are some of the problems with using the linear activation function:
- It cannot learn any non-linear relationships between the inputs and the outputs.
- It is not computationally efficient, as the gradients of the function must be calculated for each update.
- It can lead to the vanishing gradient problem, which can make it difficult for the network to learn.

Overall, the linear activation function is not a good choice for most neural network applications. It is better to use a different activation function, such as the ReLU function, which is more powerful and efficient.

### Most Common Activation Functions
#### Relu
The ReLU function is a non-linear function that outputs the input value if it is positive, and zero otherwise. That's mean if the input is negative, then the output of the neuron will always be zero. 

It is computationally efficient and does not suffer from the vanishing gradient problem, but it can lead to the dying ReLU problem.

![ReLU activation slide with max of 0 and z formula and a plot flat at zero for negative inputs, annotated dying ReLU problem](images/basics-04.webp ':size=931x439')

##### What is Dying Relu Problem?
- It can occur when the weights of neural network are initialized in a way that causes many of the neurons to output zero. This can happen if the weights are initialized to be too small or if the data is not well-scalled.
- When a neuron outputs zero, it will not contribute to the learning process. This can cause the network to become stuck in a local minimum, where it is unable to learn the desired function.
- The dying ReLU problem is more likely to occur in deep neural networks. This is because the ReLU function is applied many times in a deep neural network.

In Jun's third script, the neuron is dead from the first step: with the pre-activation below zero for every input, the gradient is exactly zero, so the weight and the bias never move (`w 1.00`, `b -5.00` after 20000 steps).
##### How to Prevent the Dying Relu Problem?
- The dying ReLU problem is a common problem that can occur in neural networks. However, there are a number of ways to prevent it. By following these techniques, you can help to ensure that your neural networks are able to learn effectively.
- Here are some additional things to keep in mind about the dying ReLU problem:
    - There are a number of ways to prevent the dying ReLU problem. One way is to initialize the weights of the network carefully. Another way is to use a variant of the ReLU function that outputs a small positive value for negative input values. This is called the leaky ReLU function.
    - The dying ReLU problem can be mitigated by using a learning rate that is not too large. A large learning rate can cause the weights of the network to be updated too quickly, which can lead to the dying ReLU problem.
    - The dying ReLU problem can also be mitigated by using a regularization technique, such as L2 regularization. L2 regularization helps to prevent the weights of the network from becoming too large, which can help to prevent the dying ReLU problem.

#### Leaky Relu
The Leaky ReLU function is a variant of the ReLU function that outputs a small positive value for negative input values. 

This prevents the dying ReLU problem.

In Jun's third script: a ReLU neuron started with a bias of `-5` on inputs between 0 and 1 stays at loss `1.185`, the loss of answering `0` forever. The same neuron as a leaky ReLU reaches loss `0.000`.

![Leaky ReLU slide with plot having a small slope for negative z and formula max of a times z and z](images/basics-05.webp ':size=915x422')

#### Sigmoid
The sigmoid function is a special activation function because it has a few properties that make it useful for neural networks.
- S-shaped curve: The sigmoid function is a S-shaped curve that outputs a value between 0 and 1. This makes it a good choice for binary classification problems, where the output of the network should be a probability.
- Smooth and continuous: The sigmoid function is smooth and continuous, which makes it easy to differentiate. This is important for the backpropagation algorithm, which is used to update the weights of the network during training.
- Interpretable: The sigmoid function is relatively easy to interpret, which can be helpful for debugging and understanding the behavior of the network.

![sigmoid](images/basics-06.webp ':size=882x418')

However, the sigmoid function also has some limitations.
- Vanishing gradient problem: The sigmoid function has a derivative that approaches zero as the input approaches 0 or 1. This can make it difficult for the network to learn, as the updates to the weights become very small.
- Sensitive to outliers: The sigmoid function is sensitive to outliers, which can cause the network to make incorrect predictions.

> [!NOTE]
> The slope of the sigmoid is largest at `0` (`0.2500`) and vanishes in both tails (`0.0025` at `+6` and at `-6`), not as the input approaches `0` or `1`: those are values of the output. The same goes for tanh, whose slope is `1.0000` at `0` and `0.0000` at `6` (Jun's second script). The same sentences appear for tanh below. The original text is kept as written.

#### Tanh
The hyperbolic tangent (tanh) function is an activation function that is similar to the sigmoid function, but it has a range of -1 to 1. This makes it a good choice for regression problems, where the output of the network should be a continuous value.

The tanh function is also less sensitive to outliers than the sigmoid function, which makes it a good choice for problems where the data may contain outliers.

Here are some of the reasons why the tanh function is preferred over the sigmoid function:
- Range: The tanh function has a range of -1 to 1, which is suitable for regression problems where the output should be a continuous value. The sigmoid function has a range of 0 to 1, which can be restrictive in some cases.
- Sensitivity to outliers: The tanh function is less sensitive to outliers than the sigmoid function. This is because the tanh function is symmetric around 0, while the sigmoid function is not.
- Smoothness: The tanh function is a smooth function, which makes it easier to train neural networks. The sigmoid function is not as smooth, which can make it more difficult to train neural networks.

![Tanh activation slide with S-shaped curve between minus 1 and 1 on z axis, noting it keeps the sign of the input](images/basics-07.webp ':size=970x444')

Here are some cases where the tanh function is preferred over the sigmoid function:
- Regression problems: The tanh function is a good choice for regression problems where the output should be a continuous value.
- Problems with outliers: The tanh function is less sensitive to outliers than the sigmoid function, so it is a good choice for problems where the data may contain outliers.
- Problems where smoothness is important: The tanh function is a smooth function, which makes it easier to train neural networks. This is important for problems where the output of the network should be smooth, such as image classification.

However, the tanh function also has some limitations.
- Vanishing gradient problem: The tanh function has a derivative that approaches zero as the input approaches 0 or 1. This can make it difficult for the network to learn, as the updates to the weights become very small.
- Not interpretable: The tanh function is not as interpretable as the sigmoid function. This can make it more difficult to debug and understand the behavior of the network.

#### SoftMax
The softmax function is a special activation function because it is used in classification problems with multiple output classes. The softmax function takes a vector of real numbers as input and outputs a vector of probabilities, where each probability represents the likelihood of the input belonging to a particular class.

The softmax function is a versatile and useful activation function. It is a good choice for classification problems with multiple output classes.

![Softmax slide: output layer values 1.3, 5.1, 2.2, 0.7, 1.1 passed through softmax formula into probabilities summing to 1](images/basics-08.webp ':size=832x405')

In Jun's second script, the slide's five values `1.3, 5.1, 2.2, 0.7, 1.1` become `0.020, 0.903, 0.050, 0.011, 0.017`, which add to `1`.

Here are some of the reasons why the softmax function is special:
- Normalization: The softmax function is a normalization function, which means that the sum of the outputs is always equal to 1. This is important for classification problems, where the output should represent the probability of the input belonging to a particular class.
- Non-linearity: The softmax function is a non-linear function, which means that it can learn complex relationships between the input and output data. This is important for classification problems, where the data may not be linearly separable.
- Differentiability: The softmax function is differentiable, which means that it can be used with backpropagation to train neural networks. Backpropagation is an algorithm that is used to update the weights of a neural network based on the error of the network's predictions.

Here are some cases where the softmax function is used:
- Classification problems: The softmax function is used in classification problems with multiple output classes. For example, the softmax function can be used to classify images into different categories, such as cats and dogs.
- Ranking problems: The softmax function can also be used in ranking problems, where the goal is to rank a set of items in order of their importance. For example, the softmax function can be used to rank search results or to rank products on an e-commerce website.

However, the softmax function also has some limitations.
- Vanishing gradient problem: The softmax function can suffer from the vanishing gradient problem, which can make it difficult for the network to learn.
- Not interpretable: The softmax function is not as interpretable as some other activation functions, such as the sigmoid function. This can make it more difficult to debug and understand the behavior of the network.

##### Why not to use MAX function instead?
Max function is not differentiable!!, that's why they introduced a function represent 'probability and outputs from 0 to 1'.

#### Absolute
The absolute activation function is a non-linear function that outputs the absolute value of its input. It is defined as follows:

```
abs(x) = |x|
```

where x is the input to the function.

The absolute activation function is a simple function, but it can be useful in some cases. For example, it can be used to make neural networks more robust to outliers. Outliers are data points that are very different from the rest of the data. When a neural network is trained on data that contains outliers, the absolute activation function can help to prevent the network from being affected by these outliers.

The absolute activation function is also less sensitive to the vanishing gradient problem than some other activation functions, such as the sigmoid function. __The vanishing gradient problem is a problem that can occur when the derivatives of the activation function approach zero__. This can make it difficult for the network to learn, as the updates to the weights become very small.

![Absolute value activation slide with plot of y equals abs of x, a V shape with its vertex at the origin](images/basics-09.webp ':size=852x420')

However, the absolute activation function also has some limitations. It is not as interpretable as some other activation functions, such as the sigmoid function. This can make it more difficult to debug and understand the behavior of the network.

Here are some cases where the absolute activation function is used:
- Outlier detection: The absolute activation function can be used to make neural networks more robust to outliers.
- Robust regression: The absolute activation function can be used to improve the robustness of regression models to outliers.
- Image processing: The absolute activation function can be used to remove noise from images.

##### Can ABS() be used as activation function?
![Quora answer by Prasoon Goyal saying abs of x can be used as an activation but is non-monotonic and harder to train](images/basics-10.webp ':size=751x607')

![Quora answer by Michael Naunton saying abs of x being non-differentiable at zero is not a concern for gradient descent](images/basics-11.webp ':size=980x253')

To conclude: If you will use abs(x), adjust your calculation such that, when a zero input is used, add some small fraction to zero to make it differentiable.

#### Comparison between Activation Functions

|Activation Function|Full Name| Working Principle| Equation| Derivative| Advantages| Disadvantages| Where is commoly uses|
|--|--|--|--|--|--|--|--|
| Sigmoid|Sigmoid function|S-shaped curve that outputs a value between 0 and 1.| sigmoid(x) = 1 / (1 + exp(-x))| sigmoid'(x) = sigmoid(x) * (1 - sigmoid(x))| Smooth and easy to interpret| Sensitive to outliers. <br> Slow convergence| Binary classification problems|
| Tanh| Tanh function| Similar to the sigmoid function, but has a range of -1 to 1.| tanh(x) = (exp(x) - exp(-x)) / (exp(x) + exp(-x))| tanh'(x) = 1 - tanh^2(x)| More symmetrical than the sigmoid function.| Sensitive to outliers. <br> Slow convergence| Binary classification problems|
| ReLU| Rectified Linear Unit (ReLU)| Outputs the input value if it is positive, and zero otherwise.| ReLU(x) = max(0, x)| ReLU'(x) = 1 if x > 0 else 0| Computationally efficient and does not suffer from the vanishing gradient problem.| Can lead to the dying ReLU problem.| Regression problems, image classification, natural language processing|
| Leaky ReLU| Leaky Rectified Linear Unit (Leaky ReLU)| Variant of the ReLU function that outputs a small positive value for negative input values.| LeakyReLU(x) = max(0.01x, x)| LeakyReLU'(x) = 0.01 if x < 0 else 1| Prevents the dying ReLU problem.| Gradients can still vanish for very large negative values.| Regression problems, image classification, natural language processing|
| ELU|Exponential Linear Unit (ELU)| Variant of the ReLU function that outputs a negative exponential value for negative input values.| ELU(x) = x * (1 - exp(-x))| ELU'(x) = 1 - exp(-x) if x >= 0 else x * exp(-x)| Improves the performance of the network in certain cases.| Gradients can still vanish for very large negative values. <br> Not suitable for regression problems| Image classification, natural language processing|
| Softmax|Softmax function| Normalization function that outputs a vector of probabilities.| Softmax(x) = exp(x) / sum(exp(x))| Softmax'(x) = Softmax(x) * (1 - Softmax(x))| Used in classification problems with multiple output classes.| Not suitable for regression problems. <br> Not suitable for regression problems| Classification problems with multiple output classes|

> [!NOTE]
> Two cells of the table do not match the usual definitions, and Jun's second script shows how. ELU is written `x * (1 - exp(-x))`: at `-1` that gives `1.718` and at `1` it gives `0.632`, so it is positive for negative inputs and not continuous with the identity. The usual ELU is `x` for positive input and `exp(x) - 1` otherwise (`-0.632` and `1.000`). And `Softmax'(x) = Softmax(x) * (1 - Softmax(x))` is only the diagonal of the derivative; the off-diagonal entries are `-Softmax(x)i * Softmax(x)j` (`-0.018` in the script). The original text is kept as written.

#### Activation Function must be differentiable ?
As we used chain rule, so during calculating the G.D to minimize the error, an differentiation is required, which mean we will need to differentiate the Activation function as well.

#### Which Activation Function should we use?
For Output Laysers: Depends on the task whether it is classification or regression.
- Regression:
  - Linear: no limits on the output.
  - Relu: Output is positive.
  - Sigmoid: Output between 0 & 1.
  - Tanh: Output between -1 & 1. 
- Classification: (Probability of class)
  - Binary Classifier: Sigmoid.
  - Multi-Class Classifier: SoftMax.

## The PERCEPTRION ERROR
![Title slide reading Neural Networks, The Perceptron Error](images/basics-12.webp ':size=1272x552')

## Gradient in Neural Network
### 1- What is a Gradient?
A gradient is the direction of greatest change in a function. It is a vector that points in the direction of the steepest ascent of the function. The gradient can be calculated using calculus, and it is used in many machine learning algorithms, such as gradient descent.

In machine learning, the gradient is used to update the weights of a neural network. The gradient of the loss function with respect to the weights is calculated, and the weights are updated in the direction of the negative gradient. This means that the weights are updated in the direction that minimizes the loss function.

The gradient can also be used to visualize the shape of a function. By plotting the gradient of a function, we can see the direction of greatest change in the function. This can be helpful for understanding the behavior of the function.

Here are some of the applications of gradients:
- Gradient descent: Gradient descent is an optimization algorithm that uses the gradient of a function to update the parameters of the function.
- Neural networks: Gradients are used to update the weights of a neural network.
- Machine learning: Gradients are used in many machine learning algorithms, such as support vector machines and logistic regression.
-Natural language processing: Gradients are used in natural language processing tasks, such as sentiment analysis and machine translation.
-Computer vision: Gradients are used in computer vision tasks, such as object detection and image classification.

### 3- What is Gradient Descend?
Gradient descent is an optimization algorithm used in machine learning to find the minimum of a function. It works by iteratively moving in the direction of the negative gradient of the function, which is the direction of steepest descent.

The gradient of a function is a vector that points in the direction of the greatest increase of the function. The negative gradient points in the direction of the greatest decrease of the function.

Gradient descent is a simple algorithm, but it can be very effective in finding the minimum of a function. It is often used in neural networks to train the weights of the network.

#### 3.1- How does it works?
Here is an example of how gradient descent works:

Let's say we have a function f(x) that we want to minimize. We can start with an initial guess for the value of x, and then use gradient descent to update our guess.

The first step is to calculate the gradient of f(x) at our current guess. The gradient tells us the direction of steepest descent, so we can update our guess by moving in the opposite direction of the gradient.

We can then repeat this process, updating our guess each time in the direction of the negative gradient. This process will eventually converge to the minimum of the function.

Gradient descent is a powerful algorithm, but it can be slow to converge. There are a number of variations of gradient descent that can be used to speed up convergence.

#### 3.2- Common types of Gradient Descent
Here are some of the most common variations of gradient descent:
- Stochastic gradient descent: Stochastic gradient descent uses a single data point to update the weights of the network at each iteration. This can be more efficient than batch gradient descent, but it can also be less accurate.
- Mini-batch gradient descent: Mini-batch gradient descent uses a small batch of data points to update the weights of the network at each iteration. This can be more efficient than stochastic gradient descent, but it can also be more accurate.
- Momentum: Momentum is a technique that can be used to accelerate the convergence of gradient descent. It works by adding a weighted average of the previous gradients to the current gradient.
- Adagrad: Adagrad is a technique that can be used to prevent the gradients from becoming too small. It works by adjusting the learning rate based on the magnitude of the gradients.
- RMSprop: RMSprop is a technique that is similar to Adagrad, but it is more efficient. It works by averaging the squared gradients over time.

## Vanishing/Exploding Gradient
![Title slide reading Neural Networks, Vanishing/Exploding Gradient](images/basics-13.webp ':size=1291x543')

The vanishing gradient and exploding gradient problems are two common problems that can occur in neural networks. The vanishing gradient problem occurs when the gradients of the activation function become very small as the network learns. This can make it difficult for the network to learn, as the updates to the weights become very small.

The exploding gradient problem occurs when the gradients of the activation function become very large as the network learns. This can cause the network to become unstable, and the weights can become very large or very small.

### 1.1.1- Vanishing Gradient Problem
The vanishing gradient problem occurs when the derivative of the activation function approaches zero as the input approaches a certain value. This can happen with activation functions that have a narrow range of output values, such as the sigmoid function.

The vanishing gradient problem can make it difficult for the network to learn because the updates to the weights become very small. This is because the gradients are used to determine how much the weights should be updated, and if the gradients are very small, the updates will be very small as well. This can make it difficult for the network to make significant changes to its predictions, and it can prevent the network from learning.

The vanishing gradient problem is most likely to occur in deep neural networks with many layers. This is because the gradients are multiplied by the derivative of the activation function at each layer, and if the derivative of the activation function approaches zero, the gradients will become very small very quickly.

In Jun's first script, ten sigmoid layers: the gradient on the weights of the first layer is `2.14e-06`, the one on the last layer `1.86e+00`, a million times apart, so the lower layers barely move.

### 1.1.2- Solutions to Vanishing Gradient Problem
There are a number of solutions to the vanishing gradient problem. 
1. Using different activation function such as the ReLU function. The ReLU function has a non-zero derivative for all positive values, so it does not suffer from the vanishing gradient problem.
2. Weights Initialization: The weights should be initialized in a way that ensures that the gradients do not become too small.
3. Decreasing the learning rate: The learning rate is the step size that is used to update the weights of the network. If the learning rate is too large, the gradients can become too small.

### 1.2.1- Exploding Gradient Problem
The exploding gradient problem occurs when the derivative of the activation function approaches infinity as the input approaches a certain value. This can happen with activation functions that have a wide range of output values, such as the ReLU function.

> [!NOTE]
> The derivative of ReLU is `0` or `1`; it never approaches infinity. Exploding gradients come from the weights: each layer multiplies the gradient by weights, and weights that are too big compound. In Jun's first script, the same ten ReLU layers with weights twice as large as the usual scale give a gradient of `2.81e+03` in the first layer. The original text is kept as written.

The exploding gradient problem can make the network unstable because the updates to the weights can become very large. This is because the gradients are used to determine how much the weights should be updated, and if the gradients are very large, the updates will be very large as well. This can cause the network to make sudden and unpredictable changes to its predictions, and it can prevent the network from learning.

The exploding gradient problem is most likely to occur in deep neural networks with many layers. This is because the gradients are multiplied by the derivative of the activation function at each layer, and if the derivative of the activation function approaches infinity, the gradients will become very large very quickly.

### 1.2.2- Solutions to Exploding Gradient Problem
There are a number of solutions to the exploding gradient problem. 
1. Using a different activation function: Such as the tanh function. The tanh function has a derivative that is bounded between -1 and 1, so it does not suffer from the exploding gradient problem.
2. __Gradient Clipping__: Clipping the gradients means that the gradients are limited to a certain range. This can help to prevent the gradients from becoming too large.
3. Decreasing the learning rate: The learning rate is the step size that is used to update the weights of the network. If the learning rate is too small, the gradients will not become too large.

### 1.3- Common Solution for Both [Vanishing/Exploding] Gradient
1. Batch Normalization: It occurs after the activation function.
    ![Slide on batch normalization at training time: per mini-batch mean and variance, then normalize to mean 0 and variance 1](images/basics-14.webp ':size=828x235')
    ![Slide on batch normalization at test time: use average mean and variance computed across training mini-batches](images/basics-15.webp ':size=846x139')
    - Note: We can't use normalizer paramters of the test set, and instead we use the parameters of the training set, As if we use the test set normalizer parameters, there will be __Data Leakage__.
2. Weight Initialization: 
    ![Slide on weight initialization: He initialization for ReLU and Xavier Glorot initialization for tanh, with variance formulas](images/basics-16.webp ':size=850x366')

### 1.4- Summary
Here is a table that summarizes the key differences between the two problems:

|Problem| Description|
|--|--|
|Vanishing Gradient Problem| The gradients of the activation function become very small as the network learns. |
|Exploding Gradient Problem| The gradients of the activation function become very large as the network learns. |
|Direction of Gradients| Gradients become smaller and smaller. |
|Effect on Learning| Makes it difficult for the network to learn. |


### 2- Vanishing/Exploding Gradient in NN
![Handwritten diagram of a deep network of many layers with inputs x1, x2, showing weights compounding to explode or vanish](images/basics-17.webp ':size=1243x699')

If we start with weights so large, so y-pred will have total of large value due to weight multiplication. Same if we start with weights so small.
This will lead us to Exploding and vanishing of gradient respectively .

In Jun's first script, ten ReLU layers: weights twice too large give a first-layer gradient of `2.81e+03`, half the size give `1.72e-04`, and the usual scale for ReLU (`sqrt(2 / n)`, the He initialisation of the slide) gives `1.71e+00` against `4.48e+00` in the last layer.

## Weights Initialization In NN
### Notes
Initialize the weights and biases to be zero:
- Each neuron in the first hidden layer will perform the same computation. So even after multiple iterations of gradient descent each neuron in the layer will be computing the same thing as other neurons.
- Can't break the similarity.

In Jun's third script: a hidden layer of two units with all-zero weights keeps the two units identical after 300 steps (the weights differ by `0.000`); with random weights they differ by `1.464` and learn different things.

[True/False] Logistic regression weights w should be initialized randomly rather than to all zeros, because if you initialize to all zeros, then logistic regression will fail to learn a useful decision boundary because it will fail to “break symmetry”. 
- False!!! As: Logistic Regression doesn't have a hidden layer. If you initialize the weights to zeros, the first example x fed in the logistic regression will output zero but the derivatives of the Logistic Regression depend on the input x (because there's no hidden layer) which is not zero. So at the second iteration, the weights values follow x's distribution and are different from each other if x is not a constant vector.

[What will happen?] You have built a network using the tanh activation for all the hidden units. You initialize the weights to relative large values, using np.random.randn(..,..)*1000. 
- This will cause the inputs of the tanh to also be very large, thus causing gradients to be close to zero. The optimization algorithm will thus become slow.

In Jun's first script: tanh inputs scaled by 1000 have a mean derivative of `0.0008`.

## Regularization
![Title slide reading Neural Networks, Regularization](images/basics-18.webp ':size=1272x552')

## Normalization
![Title slide reading Neural Networks, Normalization](images/basics-19.webp ':size=1272x452')

## Parameters Initialization
![Title slide reading Neural Networks, Parameters Initialization](images/basics-20.webp ':size=1269x457')

## Gradient Checking
![Title slide reading Neural Networks, Gradient Checking](images/basics-21.webp ':size=1272x452')

## Optimizers
![Title slide reading Neural Networks, Optimizers](images/basics-22.webp ':size=1272x452')

### Mini-Batch
![Title slide reading Neural Networks, Optimizers, Mini-Batch](images/basics-23.webp ':size=1272x509')

### Exponential Weighted Average
![Title slide reading Neural Networks, Optimizers, Exponentially Weighted Average](images/basics-24.webp ':size=1295x567')

### Momentum GD
![Title slide reading Neural Networks, Optimizers, Momentum GD](images/basics-25.webp ':size=1295x487')

### RMSPROP GD
![Title slide reading Neural Networks, Optimizers, RMSprop GD](images/basics-26.webp ':size=1295x487')

### ADAM
![Title slide reading Neural Networks, Optimizers, Adam](images/basics-27.webp ':size=1295x487')

### Learning Rate
![Title slide reading Neural Networks, Optimizers, Learning Rate](images/basics-28.webp ':size=1295x487')

### ADAGRAD
![Title slide reading Neural Networks, Optimizers, Adagrad](images/basics-29.webp ':size=1295x487')

### Local Minima
![Title slide reading Neural Networks, Optimizers, Local Minima](images/basics-30.webp ':size=1295x487')

### Transfer Learning
![Title slide reading Neural Networks, Optimizers, Transfer Learning](images/basics-31.webp ':size=1295x487')

## Hyper-Parameters Tuning
![Title slide reading Neural Networks, Hyperparameters Tuning](images/basics-32.webp ':size=1295x487')

## Batch Normalization
![Title slide reading Neural Networks, Batch Normalization](images/basics-33.webp ':size=1295x487')

## Multi-Class Classification
![Title slide reading Neural Networks, Multi-Class Classification](images/basics-34.webp ':size=1295x487')

## BIAS - Variance
![Title slide reading Neural Networks, Bias-Variance](images/basics-35.webp ':size=1295x487')

## Single Number Evaluation Metric
![Title slide reading Neural Networks, Single Number Evaluation Metric](images/basics-36.webp ':size=1295x533')

## Avoidable Bias
![Title slide reading Neural Networks, Avoidable Bias](images/basics-37.webp ':size=1253x446')

## Error Analysis
![Title slide reading Neural Networks, Error Analysis](images/basics-38.webp ':size=1253x446')

Tip: Build your system quickly then iterate.

## Mismatched Training & Dev/Test Sets
![Title slide reading Neural Networks, Mismatched Training and Dev/Test Set](images/basics-39.webp ':size=1253x534')

## Learning From Multiple Tasks
![Title slide reading Neural Networks, Learning From Multiple Tasks](images/basics-40.webp ':size=1253x534')

## End-To-End Deep Learning
![Title slide reading Neural Networks, End-to-End Deep Learning](images/basics-41.webp ':size=1253x471')

End-to_end deep leanring is a techinque where a single neural network trained to perform a task directly from the input data, without any manual feature extraction. This is in contrast to traditional machine learning approaches , which typically involve manually extraction features from the input data and then training a seperate machine learning model on those features.

Compared to a multiple stage approach, where there are more than one stage, and each stage takes an input and result to an output which is the input to the next stage. This is similir to mappping and input X to a final output Y.

Briefly, there have been some data processing systems, or learning systems that require multiple stages of processing. And what end-to-end deep learning does, is it can take all those multiple stages, and replace it usually with just a single neural network.

End-to-end deep learning has been used to achieve state-of-art results on wide range of tasks, including image recognition, natural language processing, and speech recognition.

### Face Recognition as end-to-end approach
We could create a single neaural network to be able to detect the input image and output the identity of the people in the images, which is called a signle stage approach.

Alternatively, We could uses a two stage approach, where the first stage is face detection for the input image, and extract that face, then pass this output face detected into a second stage which is face recognition, where the detected face is comapred with a predefined database of labeld faces vectores and measure the similarity between these two faces. 

![Face recognition slide comparing a single-stage image to identity network with a two-stage detect face then identify pipeline](images/basics-42.webp ':size=858x539')

Two reasons for why two stages NN is better than one stage NN to determine Identity of employee:
- Each of two problem you’re solving is much simpler (one to detect faces, second to determine  employee).
- You have a lot of data compared for each stage bigger than one stage.

A Question Here: Do you have the sufficient data to learn a function of the complexity needed to map x to y?

## Credits
- Deep Learning Specialization By Andrew NG in Coursera

## Never again

- Never stack many sigmoid or tanh layers and expect the lower ones to learn. Print the first layer's gradient.
- Never initialise a hidden layer with zeros: the units stay identical for ever.
- Never pick the starting weights without the activation in mind: ReLU wants `sqrt(2 / n)`, tanh wants `sqrt(1 / n)`.
- Never leave a ReLU network with a large negative bias or a huge learning rate unchecked: dead units never come back.

**Next:** how convolutions keep the weights small enough to train, in [convolution](/fields/deep-learning/concepts/convolution.md).

## 📜 The Scroll (keep this)

```text
sigmoid slope    max 0.25 at 0, about 0 in both tails -> ten layers: gradient / 1e6
relu             slope 0 or 1; dead if the input is always negative; leaky relu avoids it
weight scale     too big explodes, too small vanishes; He sqrt(2/n) for relu, Xavier for tanh
zero init        all units stay identical (0.000 apart); random weights break the symmetry
softmax          outputs add to 1; slope is a matrix, not p(1-p)
check            print the gradient norm of the first and the last layer
```

**Takeaway:** gradients are products of many small factors. Keep every factor near 1.

<!-- related-block -->
<div class="see-also">

**See also**

- [Four Dots That Stopped a Field: A Short History of AI](/fields/deep-learning/concepts/history-of-ai.md) — One straight line, four dots, and a field that went cold. The history of AI from the 1958 perceptron to the transformer, told through a puzzle you can fail at yourself in ten seconds.
- [Reinforcement Learning Basics](/fields/reinforcement-learning/concepts-in-reinforcement-learning/basics.md) — Reinforcement learning basics: how an agent learns by trial and error, its components, policies, exploration vs exploitation, Markov decision processes and early algorithms.
- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The Deep Learning Journey: From One Neuron to a Face in a Crowd](/fields/deep-learning/deep-learning-journey.md) — A field told as a role, from a single neuron through convolution and sequence models to state-of-the-art face recognition, and where the work branches into language models and image processing.
- [The Image Processing Journey: From a Scan That Opened Black to Seeing at Many Scales](/fields/digital-image-processing/image-processing-journey.md) — A field told as a role, from an image that opened black through brightness, filters, edges, geometry and noise to the Fourier view and wavelets, and where the work branches.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Four Dots That Stopped a Field: A Short History of AI](/fields/deep-learning/concepts/history-of-ai.md) — One straight line, four dots, and a field that went cold. The history of AI from the 1958 perceptron to the transformer, told through a puzzle you can fail at yourself in ten seconds.
- [The Autocomplete That Forgot the Start of the Sentence](/fields/deep-learning/concepts/sequence-models.md) — How models handle ordered data like text, from RNNs and LSTMs to transformers and LLMs.
- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The Deep Learning Journey: From One Neuron to a Face in a Crowd](/fields/deep-learning/deep-learning-journey.md) — A field told as a role, from a single neuron through convolution and sequence models to state-of-the-art face recognition, and where the work branches into language models and image processing.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.

</div>
