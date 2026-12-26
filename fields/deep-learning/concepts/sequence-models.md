
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/deep-learning/">Deep Learning</a> / <a href="#/fields/deep-learning/concepts/">Concepts</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/deep-learning/concepts/sequence-models">📍 Find in the palace</a></nav>

# The Autocomplete That Forgot the Start of the Sentence

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 8 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/llm">llm</a> <a class="chip" href="#/.docs/generated/explore/tags/rnn">rnn</a> <a class="chip" href="#/.docs/generated/explore/tags/transformers">transformers</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [The Ten-Layer Network That Learned Nothing](/fields/deep-learning/concepts/basics.md)  ·  **Read next:** [Encoder-Decoder for Machine Translation](/fields/generative-ai/machine-translator/encoder-decoder.md)

</div>


> **Part of [deep learning concepts](/fields/deep-learning/concepts/README.md).** Text, speech and DNA come in an order, and the model has to carry what it read earlier. By the end you will know why a plain recurrent network forgets, what the LSTM and the Transformer did about it, and how an LLM relates to the field of NLP. Teo and his autocomplete are invented. The numbers are real, from a script on this page (Python 3.14.4, numpy 2.5.5, no other library).

## Teo's 50-word sentence

Teo's autocomplete suggests the next word. On short sentences it is fine; on a 50-word sentence it ignores the subject at the start and gets the verb wrong. A plain recurrent network (an RNN) reads one word at a time and keeps a running summary. The training signal for the first words has to travel back through every later word, and on the way it fades.

<details class="callout note hint">
<summary>Quick hint: What does "d h_50 / d h_t" mean?</summary>

How much the state after word 50 changes when the state after word t changes a little. If it is tiny, word t cannot influence the end of the sentence, and the training cannot teach it to.

</details>

```python
import numpy as np                       # arrays and random numbers

rng = np.random.default_rng(61)          # seeded: every run matches
n, T = 30, 50                            # hidden size, sentence length
W = rng.normal(size=(n, n)) / np.sqrt(n)     # recurrent weights
W *= 0.9 / np.abs(np.linalg.eigvals(W)).max()   # scale: largest eigenvalue 0.9
x = rng.normal(size=(T, n))              # 50 input vectors (50 words)
U = rng.normal(size=(n, n)) / np.sqrt(n)     # input weights

h, jac = np.zeros(n), []                 # state, and the step-by-step slopes
for t in range(T):                       # run the plain RNN over the sentence
    h = np.tanh(W @ h + U @ x[t])        # one step: new state from the old one
    jac.append((1 - h ** 2)[:, None] * W)    # d h_t / d h_(t-1), a matrix

print("distance  size of d h_50 / d h_t")   # how much word t still matters
for gap in (1, 5, 10, 25, 49):           # words back from the end
    m = np.eye(n)                        # product of the steps in between
    for t in range(T - gap, T):          # multiply the step slopes together
        m = jac[t] @ m                   # one more step of the chain rule
    print(f"{gap:8d}  {np.linalg.norm(m, 2):.2e}")   # largest stretch of m

q = rng.normal(size=(T, 16))             # attention: one query per word
k = rng.normal(size=(T, 16))             # and one key per word
s = q @ k.T / 4.0                        # every word scores every other word
a = np.exp(s - s.max(1, keepdims=True))  # softmax, row by row (stable form)
a /= a.sum(1, keepdims=True)             # each row now adds up to 1
print("attention matrix:", a.shape, " row sums:", a.sum(1)[:3].round(3))
print("word 50 reads word 1 directly, weight", round(float(a[-1, 0]), 4))
print("steps between word 1 and word 50: RNN", T - 1, " attention 1")
```

```text
distance  size of d h_50 / d h_t
       1  1.15e+00
       5  1.63e-01
      10  8.08e-03
      25  3.39e-07
      49  2.94e-14
attention matrix: (50, 50)  row sums: [1. 1. 1.]
word 50 reads word 1 directly, weight 0.004
steps between word 1 and word 50: RNN 49  attention 1
```

Read the first table: `d h_50 / d h_t` is the size of the influence of word `t` on the state at the end. One word back it is `1.15`; ten words back `8.08e-03`; twenty-five words back `3.39e-07`; forty-nine words back `2.94e-14`. This is the vanishing gradient of the [basics page](/fields/deep-learning/concepts/basics.md) along time, and it is what the LSTM was built to soften. The last four lines are the Transformer's answer: every word scores every other word, so word 50 reaches word 1 in one step (`1` instead of `49`), at the price of a `50 x 50` table of scores.

> **Takeaway:** an order-aware model has to keep a path from early words to the end. An RNN's path gets longer with every word and fades; attention makes the path one step long and pays in compute that grows with the square of the length.

<details class="callout tip hint ari">
<summary>Ari's rule: measure the path, not the diagram</summary>

Before you trust a sequence model on long inputs, measure how much the last position still depends on the first one. If it is `1e-7`, the first part of your input is decoration.

</details>

## The original guide

![Title card reading Sequence Models under the heading Deep Learning](images/sequence-models-01.webp ':size=1301x354')

## History of Large Language Model
The term "Large Language Model" (LLM) refers to a class of artificial intelligence models designed for natural language understanding and generation tasks. The history of LLMs is closely tied to the development and advancement of deep learning and neural network-based models for language processing. Here's a brief history of LLMs:

|Architect|Details|
|--|--|
|Early Neural Networks (1940s-1950s)| The history of neural networks dates back to the 1940s and 1950s when researchers first proposed simple computational models inspired by the human brain's neurons. These early models were rudimentary and lacked the depth and complexity seen in modern LLMs. |
| Connectionist Models (1980s-1990s)| The 1980s and 1990s saw the emergence of connectionist models, including the development of recurrent neural networks (RNNs) and feedforward neural networks. These models showed promise in natural language processing tasks but were limited by their architecture and the available computational resources. |
| Recurrent Neural Networks (RNNs)| RNNs, introduced in the 1980s, marked an important step in sequence modeling. They had the ability to capture sequential dependencies in text, making them suitable for tasks like language modeling and text generation. |
| Word Embeddings (Word2Vec, GloVe)| In the early 2010s, word embeddings like Word2Vec and GloVe gained popularity. These techniques represented words as continuous vectors in a lower-dimensional space, enabling semantic relationships to be captured. Word embeddings served as pre-trained representations for downstream language tasks. |
| Introduction of LSTMs (Late 1990s, Early 2000s)| Long Short-Term Memory (LSTM) networks, introduced by Hochreiter and Schmidhuber in the late 1990s, addressed some of the vanishing gradient problems in RNNs. LSTMs became instrumental in sequence-to-sequence tasks and improved the performance of language models. |
| Deep Learning Renaissance (2010s)| The 2010s witnessed a resurgence of interest in deep learning, driven by advancements in hardware (e.g., GPUs) and large-scale labeled datasets. This period saw the development of deep neural networks for various language tasks, including machine translation, sentiment analysis, and text classification. |
| Transformer Architecture (2017)| The introduction of the Transformer architecture in the paper "Attention Is All You Need" by Vaswani et al. in 2017 marked a significant breakthrough in natural language processing. The Transformer's self-attention mechanism allowed for parallel processing of sequential data, making it highly efficient and effective for tasks like machine translation. |
| BERT (2018)| Bidirectional Encoder Representations from Transformers (BERT), introduced by Google AI in 2018, revolutionized the field of NLP. BERT-based models achieved state-of-the-art performance on a wide range of language understanding tasks. BERT demonstrated the power of pre-trained language representations. |
| GPT-2 and GPT-3 (2019)| OpenAI's Generative Pre-trained Transformer (GPT) models, starting with GPT-2 in 2019 and followed by GPT-3, pushed the boundaries of LLMs. GPT-3, in particular, demonstrated remarkable language generation capabilities and garnered widespread attention. |
| Continued Advancements| Since GPT-3, the development of LLMs has continued with even larger models, such as GPT-4 and successors. These models are applied to tasks like text generation, question answering, summarization, and more. |

In Teo's script (at the top): the LSTM row is the answer to the first column below, the Transformer row to the last two lines. A plain RNN passes the gradient back through every word: after `10` words it is `8.08e-03` of its size, after `25` words `3.39e-07`. Self-attention reads word 1 from word 50 in a single step.

> [!NOTE]
> The last row of the table dates GPT-2 and GPT-3 both to 2019. GPT-2 is from 2019 and GPT-3 from 2020. The original text is kept as written.

The history of LLMs reflects the evolution of deep learning and its impact on natural language understanding and generation. LLMs have become integral to various applications, from chatbots and virtual assistants to content generation and language translation. Researchers and organizations continue to explore ways to make LLMs more powerful, efficient, and capable.

## Examples of Sequence Data
![Slide of sequence data examples: speech, music, sentiment, DNA, translation, video, entities](images/sequence-models-02.webp ':size=1014x572')

## Different between NLP and LLM
Large Language Models (LLMs) and Natural Language Processing (NLP) are related concepts, but they represent different aspects of the field of natural language understanding and language technology. Here are the key differences between LLM and NLP:

|Key|Difference|
|--|--|
|Definition|LLM (Large Language Model): LLM refers to a specific type of artificial intelligence model, often based on the Transformer architecture, that is trained on large amounts of text data to perform various language-related tasks. LLMs are a subset of NLP models but have gained significant attention due to their remarkable capabilities.<br><br>NLP (Natural Language Processing): NLP is a broader field that encompasses the study and development of algorithms and techniques for processing, understanding, and generating human language by computers. It includes various tasks and technologies, including but not limited to LLMs. |
|Scope|LLM: LLMs are a specific type of NLP model. They are characterized by their large parameter sizes and pre-training on vast corpora of text data, which enables them to excel at a wide range of NLP tasks.<br><br>NLP: NLP covers a wide range of topics and techniques beyond just LLMs. It includes tasks such as text classification, sentiment analysis, machine translation, information retrieval, speech recognition, and more. NLP also involves the development of linguistic resources, tools, and algorithms. |
|Technology vs. Field|LLM: LLM refers to the technology or model itself. It represents a specific approach to solving NLP tasks using large neural networks.<br><br>NLP: NLP is the broader field of study that encompasses research, development, and application of technologies and methods for natural language understanding and generation. It includes traditional rule-based methods, statistical approaches, and modern deep learning techniques like LLMs. |
|Use Cases|LLM: LLMs are primarily used as powerful tools for various NLP tasks. They can be fine-tuned for specific applications, such as text generation, question answering, summarization, and more.<br><br>NLP: NLP encompasses a wide range of real-world applications, including chatbots, virtual assistants, language translation services, sentiment analysis in social media, medical record analysis, and many others. |
|Development Focus|LLM: LLM development often focuses on the architecture, scale, and training methods of large neural networks. Recent advancements have been driven by scaling up model sizes.<br><br>NLP: NLP research and development involve a broader set of concerns, including linguistics, data preprocessing, evaluation metrics, and domain-specific challenges. |

In summary, LLMs are a specific subset of NLP models that have gained prominence due to their size and capabilities. NLP, on the other hand, is a larger field that encompasses various technologies and approaches to work with human language in computational systems. LLMs are a powerful tool within the domain of NLP, but NLP itself is a multidisciplinary field with diverse applications and research areas.

## Never again

- Never judge a sequence model on short sentences only. Test it on the longest input you will meet.
- Never use "NLP" and "LLM" as one word: one is the field, the other one tool inside it.
- Never take a model's date from a summary table without a second source.

**Next:** how face recognition uses embeddings and distances, in [state of the art](/fields/deep-learning/concepts/state-of-art.md).

## 📜 The Scroll (keep this)

```text
RNN          reads in order, one state; gradient to word t fades with distance (1e-7 at 25 words)
LSTM         gates keep a path for the gradient; built for exactly that fading
attention    every word scores every word: 1 step between any two, n x n scores
LLM          a large Transformer trained on text; a tool inside NLP
NLP          the whole field: rules, statistics and models like LLMs
```

**Takeaway:** pick a sequence model by how far back it must remember, and measure that distance.

<!-- related-block -->
<div class="see-also">

**See also**

- [Four Dots That Stopped a Field: A Short History of AI](/fields/deep-learning/concepts/history-of-ai.md) — One straight line, four dots, and a field that went cold. The history of AI from the 1958 perceptron to the transformer, told through a puzzle you can fail at yourself in ten seconds.
- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The Deep Learning Journey: From One Neuron to a Face in a Crowd](/fields/deep-learning/deep-learning-journey.md) — A field told as a role, from a single neuron through convolution and sequence models to state-of-the-art face recognition, and where the work branches into language models and image processing.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Four Dots That Stopped a Field: A Short History of AI](/fields/deep-learning/concepts/history-of-ai.md) — One straight line, four dots, and a field that went cold. The history of AI from the 1958 perceptron to the transformer, told through a puzzle you can fail at yourself in ten seconds.
- [Mira at the Bank Counter: Is This the Face on the ID?](/fields/deep-learning/concepts/state-of-art.md) — What state of the art means, shown through face detection and recognition: history, current models, the RetinaFace architecture and face embeddings.
- [The Data Scientist's Journey: Could Plain Luck Have Done This?](/fields/data-science/data-scientist-journey.md) — A field told as a role, why data science starts with doubting a number, the stages from what you collected to describing, testing, cleaning and honest model scoring, and where the work branches.
- [The Deep Learning Journey: From One Neuron to a Face in a Crowd](/fields/deep-learning/deep-learning-journey.md) — A field told as a role, from a single neuron through convolution and sequence models to state-of-the-art face recognition, and where the work branches into language models and image processing.
- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.
- [Three Billion Weights for One Photo](/fields/deep-learning/concepts/convolution.md) — Convolution for computer vision, step by step: edge-detecting filters, padding, stride, multi-channel volumes, parameter counts and pooling layers.

</div>
