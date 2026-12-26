
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/deep-learning/">Deep Learning</a> / <a href="#/fields/deep-learning/concepts/">Concepts</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/deep-learning/concepts/state-of-art">📍 Find in the palace</a></nav>

# Mira at the Bank Counter: Is This the Face on the ID?

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 19 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Three Billion Weights for One Photo](/fields/deep-learning/concepts/convolution.md)

</div>


> **Part of [deep learning concepts](/fields/deep-learning/concepts/README.md).** "State of the art" is a moving target, so this page shows one task from end to end: finding a face on an ID, turning it into numbers and deciding whether two faces match. By the end you will know the pipeline, what an embedding is, and how a single threshold trades missed matches for false ones. Mira and her bank are invented. The numbers are real, from two scripts on this page (Python 3.14.4, numpy 2.5.5, no other library; the embeddings are random vectors made to behave like face embeddings, not a real model).

## Mira's threshold

Mira checks customers against the face on their ID. The model gives each photo a vector of 128 numbers. The decision is one number: how close two vectors have to be before the bank says "same person". Set it too strict and honest customers are turned away; too loose and a stranger gets in.

<details class="callout note hint">
<summary>Quick hint: What is cosine similarity?</summary>

The cosine of the angle between two vectors: `1` for the same direction, `0` for unrelated, `-1` for opposite. It ignores the length of the vectors and looks only at where they point.

</details>

```python
import numpy as np                       # arrays and random numbers

rng = np.random.default_rng(62)          # seeded: every run matches
people, dim = 300, 128                   # 300 people, 128-number embeddings
base = rng.normal(size=(people, dim))    # each person's "true" face vector
a = base + 0.8 * rng.normal(size=(people, dim))   # photo 1 (ID card)
b = base + 0.8 * rng.normal(size=(people, dim))   # photo 2 (live camera)
a /= np.linalg.norm(a, axis=1, keepdims=True)     # length 1 for every vector
b /= np.linalg.norm(b, axis=1, keepdims=True)     # so only direction is left

cos = a @ b.T                            # cosine similarity, all pairs
same = np.diag(cos)                      # photo 1 vs photo 2 of one person
diff = cos[~np.eye(people, dtype=bool)]  # photos of two different people
print(f"same person   mean cosine {same.mean():.2f}")   # high
print(f"different     mean cosine {diff.mean():.2f}")   # near zero
print("threshold  missed matches  false matches")      # the trade-off
for th in (0.2, 0.3, 0.4, 0.5):          # try four thresholds
    miss = np.mean(same < th)            # a real match scored below threshold
    false = np.mean(diff >= th)          # a stranger scored above threshold
    print(f"{th:9.1f}  {miss:14.3f}  {false:13.4f}")    # both error rates

dist2 = ((a[:, None, :] - b[None, :, :]) ** 2).sum(-1)   # squared Euclidean
print("euclid^2 == 2 - 2*cosine:", np.allclose(dist2, 2 - 2 * cos))   # exact
print("same ranking for person 0:",
      np.array_equal(np.argsort(-cos[0]), np.argsort(dist2[0])))  # same order
```

```text
same person   mean cosine 0.60
different     mean cosine -0.00
threshold  missed matches  false matches
      0.2           0.000         0.0113
      0.3           0.000         0.0003
      0.4           0.003         0.0000
      0.5           0.047         0.0000
euclid^2 == 2 - 2*cosine: True
same ranking for person 0: True
```

Two photos of the same person score a mean cosine of `0.60`; two different people score `-0.00`. The table is the whole trade-off: at a threshold of `0.2` nobody honest is turned away but `1.13%` of stranger pairs pass; at `0.4` almost nobody of either kind goes wrong (`0.3%` missed, no false matches); at `0.5` strangers are all rejected and `4.7%` of honest customers are. The last two lines show that for vectors of length 1, cosine and Euclidean distance carry the same information: the squared distance is `2 - 2 * cosine` and the ranking is identical.

> **Takeaway:** the model gives a similarity; the threshold is a business decision. Choose it by the cost of a false match against the cost of a refused customer, on data that looks like yours.

<details class="callout tip hint ari">
<summary>Ari's rule: tune the threshold on your own faces</summary>

A threshold from a paper was set on someone else's photos. Take your own matched and unmatched pairs, plot both error rates against the threshold, and choose the point your risk team can live with.

</details>

## Mira loads the embeddings file

The page below stores the known faces in a pickle file. One more small script, because loading a pickle is not as innocent as it looks:

```python
import pickle                            # the module DeepFace uses to save


class Harmless:                          # a class that runs code when loaded
    def __reduce__(self):                # pickle asks this how to rebuild it
        return (print, ("this ran just by loading the file",))   # a call


blob = pickle.dumps({"John Doe": [0.1, 0.2], "x": Harmless()})   # "the file"
print("loading it now...")               # nothing has run yet
data = pickle.loads(blob)                # load: the call happens right here
print("loaded keys:", list(data))        # and the data looks normal
```

```text
loading it now...
this ran just by loading the file
loaded keys: ['John Doe', 'x']
```

The message printed between "loading it now..." and "loaded keys" came from the file, not from the loader. The data looks normal afterwards, so nothing warns you.

## The original guide

![Title card reading State-of-Art under the heading AI Realm](images/state-of-art-01.webp ':size=1221x298')

## Abstract
Machine learning and deep learning have revolutionized the way we approach and solve real-life problems across various domains. This blog explores the applications of state-of-the-art models in addressing some of the most prominent challenges faced by society today. From image recognition and natural language processing to medical diagnostics and autonomous systems, machine learning algorithms have demonstrated exceptional capabilities in analyzing complex data patterns, making informed decisions, and driving innovation. This abstract provides an overview of the significant impact of these models on real-life scenarios, highlighting their ability to extract meaningful insights, enhance decision-making processes, and pave the way for future advancements. Through an examination of recent developments and breakthroughs, we showcase the power of machine learning and deep learning in transforming the landscape of problem-solving, ultimately leading to more efficient and effective solutions for a wide range of practical challenges

The term "state of the art" refers to the current highest level of development or advancement in a particular field or technology. It describes the most advanced and innovative techniques, methods, or models that are currently being used or recognized as the best solutions to a specific problem. In the context of machine learning and deep learning, the "state of the art" refers to the most advanced and effective models, algorithms, and approaches that have been developed to tackle various challenges.

For example, in image recognition, the "state of the art" model might refer to the most accurate and efficient deep learning architecture that can accurately classify objects within images. Similarly, in natural language processing, the "state of the art" might describe the most advanced language model capable of understanding and generating human-like text.

"State of the art" is often used to highlight the cutting-edge advancements in a particular field and represents the highest standard of performance or innovation at a given point in time.

## Architecture Vs Model

|KeyWord|Definition|
|--|--|
|__Architecture__|An architecture refers to the overall design and structure of a neural network or a machine learning algorithm.It encompasses the arrangement of layers, types of layers, and how they are connected.<br><br>Architectures define the high-level framework of the model, including the flow of data and the transformations applied to that data. <br><br>Different architectures are designed to address specific types of problems or challenges. They can have various configurations of layers, connections, and operations.<br><br>Examples of architectures include convolutional neural networks (CNNs), recurrent neural networks (RNNs), and transformer architectures. |
|__Model__|A model is a specific instance or implementation of an architecture with specific weights and parameters trained on a dataset.<br><br>Models are the learned representations that result from training an architecture on a specific task or dataset. While architectures provide the blueprint, models have actual numerical values assigned to the parameters that make the architecture capable of performing tasks.<br><br>Models are what get deployed and used for inference on new, unseen data. |

## Id Face Extraction
![Title card reading ID Face Extraction](images/state-of-art-02.webp ':size=1242x294')


###  Introduction
ID face extraction is a specific task within the realm of computer vision that involves extracting and recognizing faces from identification documents, such as passports, driver's licenses, and ID cards. The goal is to accurately locate and extract facial images from these documents, which can then be used for various purposes, such as identity verification, biometric authentication, and database management

This can be done using a variety of computer vision techniques, such as:
- __Face Detection__: This is the process of finding the face in the image. This can be done using a variety of algorithms, such as Haar Cascades, Convolution neural networks (CNNs), and region proposal networks (RPNs).
- __Face Alignment__: This is the process of adjusting the position of the face so that it is centered and aligned. This can be done using a variety of algorithms, such as affine transfromation and similarity transformations.
- __Face Cropping__: This is the process of cropping the image to only include the face. This can be done using the bounding box generated by the face detection algorithm.

ID face extraction can be used for a variety of applications, such as:
- __Identity verification__: This is the process of verifying the identity of an individual by comparing their face to a face in a database.
- __Fraud detection__: This is the process of detecting fraudulent ID documents, such as fake passports or driver's licenses.
- __Access control__: This is the process of controlling access to a restricted area by verifying the identity of individuals.

ID face extraction is a challenging task because ID images can be of poor quality, and the faces in the images can be obscured by sunglasses, hats, or other objects. However, recent advances in computer vision have made ID face extraction more accurate and reliable.

Here are some of the challenges of ID face extraction:

|Challenge|Description|
|-|-|
|__Variation in ID document formats__| ID documents come in a variety of formats, such as driver's licenses, passports, and ID cards. This can make it difficult to develop a single algorithm that can extract faces from all types of ID documents. |
|__Variation in face quality__| The quality of the face in an ID image can vary significantly. Some images may be of high quality, while others may be of poor quality due to factors such as blur, noise, or occlusion. |
|__Occlusion__| The face in an ID image may be partially or completely obscured by objects such as sunglasses, hats, or other objects. This can make it difficult to extract the face from the image. |

### Approaches for ID Face Extraction
The task of ID face extraction typically involves several key steps:
1. __Image Preprocessing__: The document images need to be preprocessed to enhance the quality of the images and improve the accuracy of subsequent steps. This can involve techniques like resizing, normalization, and noise reduction.
2. __Face Detection__: Face detection is the process of locating faces within an image. Various algorithms, both traditional and deep learning-based, are used for this purpose. Deep learning-based methods, especially convolutional neural networks (CNNs), have shown superior performance in detecting faces even under challenging conditions.
3. __Face Recognition__: After face detection, the next step is to recognize and extract the face region accurately. This can involve tasks like aligning the face to a standardized orientation and cropping it for further processing

### Face Detection
![Title card reading Face Detection](images/state-of-art-03.webp ':size=1221x298')

#### History Timeline

|TimeLine|Event|
|--|--|
|__Early Days: Viola-Jones Algorithm (2001)__|Our story begins in the early 2000s when Paul Viola and Michael Jones introduced the Viola-Jones algorithm. This algorithm laid the foundation for modern face detection. Using Haar-like features and a cascading architecture, it could quickly identify faces in real-time. Although simple by today's standards, the Viola-Jones algorithm showcased the potential of machine learning in solving complex tasks like face detection. |
|__Mid-2000s: Haar Cascades and Boosting__|As the mid-2000s rolled around, the concept of using cascades to efficiently detect faces gained momentum. Adaboost, a boosting algorithm, was integrated with Haar-like features to create robust face detection systems. This era marked an essential shift from traditional computer vision techniques towards machine learning-based approaches. |
|__2010s: Deep Learning Revolution__|The landscape of face detection underwent a revolutionary transformation with the rise of deep learning. In 2012, AlexNet demonstrated the power of deep convolutional neural networks (CNNs) in image classification. The idea quickly extended to face detection. Researchers began applying CNNs to detect faces, and models like the Deep Pyramid Deformable Part Model (DP2M) and Multi-task Cascaded Convolutional Networks (MTCNN) brought significant improvements. |
|__2014: R-CNN and the Birth of Region-based Approaches__|In 2014, the introduction of R-CNN (Region Convolutional Neural Network) further advanced face detection. R-CNN combined CNNs with region proposals to achieve object detection. While not exclusively designed for faces, this approach paved the way for more accurate and scalable face detection by focusing on regions of interest. |
|__2015: Faster R-CNN and YOLO__|The following year, Faster R-CNN refined the R-CNN concept by integrating the region proposal process into the CNN itself. This innovation streamlined the detection pipeline, leading to more efficient and accurate results. Around the same time, the You Only Look Once (YOLO) algorithm presented a groundbreaking approach by performing object detection in a single pass. YOLO's real-time capabilities were particularly promising for real-world applications. |
|__Present: Specialized Architectures and State-of-the-Art Models__| As we reach the present day, specialized architectures like RetinaFace and CenterFace have emerged. These models focus on handling varying scales and orientations of faces in challenging environments. Moreover, ArcFace, FaceNet, and OpenFace have revolutionized face recognition with embedding techniques, enabling precise identification and verification. |
|__The Future: Advancements Await__|The journey of face detection models has seen an evolution from traditional methods to machine learning-based approaches, and eventually to deep learning breakthroughs. As technology continues to advance, we can anticipate even more accurate, efficient, and adaptable models that can detect faces across diverse scenarios, contributing to enhanced security, user experiences, and human-computer interaction. |

#### Current Architectures
Table 1: Face Detection Architectures

|Architecture| Year| Paper| Notable Features| How It Works| Performance|Availability|
|--|--|--|--|--|--|--|
|MTCNN| 2016| "Joint Face Detection and Alignment" by Zhang et al.| Cascade architecture, handles multiple scales, detects landmarks| Multi-stage network for detection and alignment, progressively refines face regions |Widely used, real-time| [GitHub](https://github.com/kpzhang93/MTCNN_face_detection_alignment)|
|RetinaFace| 2019|"RetinaFace: Single-stage Dense Face Localisation in the Wild" by Deng et al.| Single-stage detector, robust to scale variations| Single-shot network with anchor-based predictions, utilizes dense feature maps| High accuracy| [GitHub](https://github.com/deepinsight/insightface/tree/master/RetinaFace)|
|YOLO (You Only Look Once)| Varies| Original YOLO Paper by Redmon et al. |Unified object detection, real-time |Single-stage architecture that simultaneously predicts bounding boxes and class probabilities| Fast and accurate| [GitHub](https://github.com/AlexeyAB/darknet) |

### Face Recognition
![Title card reading Face Recognition](images/state-of-art-04.webp ':size=1242x285')

#### Current Models
Table 2: Face Recognition Models

|Model|  Architecture| Year| Paper| Notable Features| How It Works| Performance| Availability|
|--|--|--|--|--|--|--|--|
|DeepID| Multi-layer neural network |2014| "Deep Learning Face Representation from Predicting 10,000 Classes" by Sun et al.| Deep features for face recognition| Multi-layer architecture learns deep representations for faces| Notable at the time| -|
|VGGNet| CNN (VGG architecture)| 2014| "Very Deep Convolutional Networks for Large-Scale Image Recognition" by Simonyan and Zisserman |Uniform architecture, deep layers |Consists of convolutional layers with 3x3 filters and max-pooling layers |Benchmark architecture|-|
| FaceNet | CNN (GoogleNet inception)|2015| "FaceNet: A Unified Embedding for Face Recognition and Clustering" by Schroff et al.| Triplet loss, embedding space| Learns embeddings such that distances correspond to similarity| State-of-the-art| [GitHub](https://github.com/davidsandberg/facenet)|
|OpenFace| CNN (GoogleNet inception)|2015| "OpenFace: A General-Purpose Face Recognition Framework" by Amos et al.| Triplet loss, 3D alignment| Embeds face images in a shared space, using triplets for learning| Notable at the time| [GitHub](https://github.com/cmusatyalab/openface)|
|ResNet |CNN (Residual architecture) |2015 |"Deep Residual Learning for Image Recognition" by He et al. |Residual blocks, deep network| Introduces residual connections for training deep networks |State-of-the-art| [GitHub](https://github.com/KaimingHe/deep-residual-networks)|
|ArcFace| CNN (various backbones)|2018| "ArcFace: Additive Angular Margin Loss for Deep Face Recognition" by Deng et al.| Margin-based loss, improved discrimination| Embeds angular margin in softmax loss for enhanced feature separation| State-of-the-art| [GitHub](https://github.com/deepinsight/insightface)|

### Exploring Detection Model: RetinaFace
RetinaFace is a single-stage face detection model developed by the InsightFace team at the University of Chinese Academy of Sciences in 2019. It is one of the most accurate and efficient face detection models available, achieving state-of-the-art results on several benchmark datasets.

#### RetinaFace Architecture
RetinaFace is based on a feature pyramid network (FPN), which allows it to extract features at multiple scales from the input image. This is important for face detection, as faces can vary greatly in size and appearance.

__The RetinaFace architecture consists of three main components:__

|Component|Details|
|--|--|
|Feature pyramid network (FPN)| The FPN extracts features from the input image at multiple scales. This is done by combining the outputs of different layers of a convolutional neural network (CNN). |
|Context modules| The context modules model the long-range dependencies between features at different scales. This helps to improve the accuracy of face detection, especially in challenging conditions such as occlusion and heavy makeup. |
|Classification and regression heads| The classification head predicts the probability that a given anchor box contains a face. The regression head predicts the bounding box of the face, as well as the location of five key facial landmarks. |

#### RetinaFace Development

The RetinaFace model was developed using a combination of supervised and unsupervised learning. Supervised learning was used to train the model to predict the bounding boxes and key facial landmarks of faces in a labeled dataset. Unsupervised learning was used to train the model to learn the long-range dependencies between features at different scales.

#### Technical Information About RetinaFace
__RetinaFace is a single-stage face detection model__, which means that it can detect faces in a single forward pass through the network. This makes it very efficient, as it does not require any iterative refinement steps.

__RetinaFace is a multi-scale face detection model__, which means that it can detect faces of different sizes. This is done by using a feature pyramid network (FPN) to extract features at multiple scales from the input image.

__RetinaFace is a context-aware face detection model__, which means that it can model the long-range dependencies between features at different scales. This helps to improve the accuracy of face detection in challenging conditions such as occlusion and heavy makeup.

#### RetinaFace Benefits

RetinaFace has a number of benefits over other face detection models, including:
- It is very accurate, achieving state-of-the-art results on several benchmark datasets.
- It is very efficient, as it can detect faces in a single forward pass through the network.
- It is robust to challenging conditions such as occlusion and heavy makeup.
- It is open source and freely available.

#### RetinaFace Applications
RetinaFace can be used for a variety of applications, including:
- Face detection in images and videos
- Face recognition
- Face tracking
- Augmented reality
- Virtual reality

### Face Embedding Representation
The embedding representation of a face is a vector of numbers that represents the face in a high-dimensional space. This representation is generated by a deep learning model, and it is unique to each face.

Here is an example of the embedding representation of a face, in Python code:
```Python

# numpy: arrays of numbers
import numpy as np

# one face as a list of numbers (a vector); the dots stand for the rest of the 128 numbers
face_embedding = np.array([
    0.12345,
    0.56789,
    0.98765,
    ...
])
```

This face embedding representation is a 128-dimensional vector. Each number in the vector represents a different feature of the face. For example, the first number might represent the distance between the eyes, the second number might represent the shape of the nose, and so on.

In Mira's script, the embeddings are `128` numbers each, as here: two photos of the same person score a mean cosine of `0.60`, photos of two different people `-0.00`.

Deep learning models are trained to learn the features that are most important for face recognition. By comparing the face embedding representations of different faces, the model can identify faces and verify that people are who they say they are.

### Face Matching Comparision Methods
#### Distance Metric

The comparison of face embedding representations is done using a distance metric. A distance metric is a function that measures the distance between two points in a vector space.

##### Cosine Similarity

One common distance metric used for comparing face embedding representations is the cosine similarity. The cosine similarity between two vectors is a measure of how similar the two vectors are in direction.

To compare two face embedding representations using the cosine similarity, you would first calculate the cosine similarity between the two vectors. Then, you would compare the cosine similarity to a threshold value. If the cosine similarity is greater than the threshold value, then the two faces are considered to be a match. Otherwise, the two faces are not considered to be a match.

The threshold value is a hyperparameter that needs to be tuned for each specific application. The higher the threshold value, the more confident you can be that a match is genuine. However, the higher the threshold value, the more likely it is that you will miss genuine matches.

In Mira's script (at the top): with a cosine threshold of `0.2` no real match is missed but `1.13%` of stranger pairs are accepted; at `0.5` no stranger is accepted but `4.7%` of real matches are missed.

##### Eculidean Distance
Another common distance metric used for comparing face embedding representations is the Euclidean distance. The Euclidean distance between two vectors is the length of the line segment that connects the two vectors.

To compare two face embedding representations using the Euclidean distance, you would first calculate the Euclidean distance between the two vectors. Then, you would compare the Euclidean distance to a threshold value. If the Euclidean distance is less than the threshold value, then the two faces are considered to be a match. Otherwise, the two faces are not considered to be a match.

Again, the threshold value is a hyperparameter that needs to be tuned for each specific application. The lower the threshold value, the more confident you can be that a match is genuine. However, the lower the threshold value, the more likely it is that you will get false positives (i.e., matches that are not actually genuine).

> [!NOTE]
> For embeddings of length 1, which is what the script uses, the squared Euclidean distance is exactly `2 - 2 * cosine` (checked in Mira's script), so both metrics rank the same faces in the same order. They differ in the number you compare with a threshold, not in who is closest. The advice below about choosing one metric for confidence and the other for catching all matches is kept as written, but the trade-off is set by the threshold.

##### Important Note
Which distance metric you use to compare face embedding representations depends on the specific application. The cosine similarity is often used for applications where you need to be confident that a match is genuine, such as unlocking a smartphone with facial recognition. The Euclidean distance is often used for applications where you need to be able to identify all genuine matches, even if it means getting some false positives, such as identifying criminals in surveillance footage.


### DeepFace
#### Face Representation Pickle File
The pickle file that DeepFace uses to store the representation embeddings for database faces contains a list of dictionaries. Each dictionary contains the following information for a single face:
```
identity: The name of the person in the face.
embedding: A NumPy array containing the face embedding representation.
```
The face embedding representation is a vector of numbers that represents the face in a high-dimensional space. This representation is generated by a deep learning model, and it is unique to each face.

When DeepFace needs to perform face recognition, it loads the pickle file and compares the face embedding representations of the database faces to the face embedding representation of the input face. The face with the most similar face embedding representation is considered to be a match.

Here is an example of how to load the pickle file and get the face embedding representation for a single face:
```Python

# pickle: Python module that saves and loads objects from a file
import pickle

# Load the pickle file
# open it for reading in binary mode (rb); it closes at the end of the block
with open('database_embeddings.pickle', 'rb') as f:
    # load the saved dictionary: person name -> face vector
    database_embeddings = pickle.load(f)

# Get the face embedding representation for a single face
face_embedding = database_embeddings['John Doe']
```

The face_embedding variable will contain a NumPy array containing the face embedding representation for the person named John Doe.
> [!NOTE]
> `pickle.load` runs code that is inside the file. In the script, a file holding a harmless object whose rebuild step calls `print` prints its message the moment it is loaded, and a real attacker would call something worse. Load an embeddings pickle only from a place you control, or store the vectors in a format that holds no code (for example `.npy` with `allow_pickle=False`, or JSON). The original text is kept as written.


## Never again

- Never copy a similarity threshold from a paper. Measure both error rates on your own pairs.
- Never load a pickle you did not write. It can run code.
- Never read a single dimension of an embedding as "the distance between the eyes": the meaning is spread over all of them.
- Never call a model "state of the art" without saying on which data and in which year.

**Next:** the ideas for ordered data, in [sequence models](/fields/deep-learning/concepts/sequence-models.md).

## 📜 The Scroll (keep this)

```text
pipeline     detect the face -> align and crop -> embed (128 numbers) -> compare -> threshold
cosine       1 same direction, 0 unrelated; for unit vectors euclid^2 = 2 - 2 cos
threshold    higher: fewer false matches, more missed matches (0.2: 1.13% false, 0.5: 4.7% missed)
pickle       loading runs code; load only files you wrote
state of art a model, a dataset and a year, never a word on its own
```

**Takeaway:** a face match is a distance and a threshold. Know both before you trust the answer.

<!-- related-block -->
<div class="see-also">

**See also**

- [One Empty Slot: How a Shop Guesses Your Next Tea](/fields/recommender-systems/README.md) — Laila drinks mint and sage, and the shop has room to suggest one tea. Build the guess by hand and in plain Python, then find out why the lazy bestseller list ties with it.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [One Empty Slot: How a Shop Guesses Your Next Tea](/fields/recommender-systems/README.md) — Laila drinks mint and sage, and the shop has room to suggest one tea. Build the guess by hand and in plain Python, then find out why the lazy bestseller list ties with it.
- [The Autocomplete That Forgot the Start of the Sentence](/fields/deep-learning/concepts/sequence-models.md) — How models handle ordered data like text, from RNNs and LSTMs to transformers and LLMs.
- [The Deep Learning Journey: From One Neuron to a Face in a Crowd](/fields/deep-learning/deep-learning-journey.md) — A field told as a role, from a single neuron through convolution and sequence models to state-of-the-art face recognition, and where the work branches into language models and image processing.
- [Three Billion Weights for One Photo](/fields/deep-learning/concepts/convolution.md) — Convolution for computer vision, step by step: edge-detecting filters, padding, stride, multi-channel volumes, parameter counts and pooling layers.

</div>
