<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/generative-ai/">Generative AI</a></nav>

# Generative AI - Evaluation and Debugging Using Weights & Biases Tools

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 2 min read · Updated 23 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/model-evaluation">model-evaluation</a></div>


## Table of Content
## Motivation
We all have that case, when we train a model, tune the architecture, changing in the training dataset, then iterating more and more, then we decide to go back to last week model which had better performance, but what were the tuning parameters used, and even what was the dataset used for that training, did I saved them?

Many teams have a large difficulty to manage these process during training a model, and more complexity in bigger teams.

So In this article, we will cover tools and best practices to solve these problems.

Also all experimental projects are saved in our [https://wandb.ai/acupoftea/projects](https://wandb.ai/acupoftea/projects) page for public usage.

## Topic Covered
- Instrument W&B in an ML training pipeline.
- Training diffusion models.
- Evaluating diffusion models.
- Evaluating LLMs.
- Fine-Tuning LLMs.

Availalbe wide range of tools:
![Weights and Biases MLOps portfolio slide listing Models, Prompts, Monitoring and Platform tools](images/evaluation-and-debugging-01.webp ':size=1776x1041')

These tools could work with wide range of ML frameworks:
![Slide showing frameworks and cloud providers the Weights and Biases platform integrates with](images/evaluation-and-debugging-02.webp ':size=1785x987')

## Instrument W&B
### Why use Weights & Biases?
- Integrate quickly, track & version automatically.
- Visualize your data & uncover critical insights.
- Improve performance so you can evaluate and deploy with confidence.

### Integrate with any Python script
```python
# pip install wandb
import wandb

# 1. Organize your hyperparameters
config = {'learning_rate': 0.001}

# 2. Start wandb run
wandb.init(project='gpt5', config=config)

# Model Training here.

# 3. Log metrics over time to visualize performance
wandb.log({'loss':loss})

# 4. When working in notebook, finish
wandb.finish()
```

In some step, you will need an account for W&B to store the results of your experiments and use advanced W&B features. You can also continue to learn in anonymous mode.
```python
wandb.login(anonymous='allow')
```
Note: you can find your API key in your browser throught: [https://wandb.ai.authorize](https://wandb.ai.authorize)

### Overview
[Experimental Projects](https://wandb.ai/acupoftea/projects)

The idea during using this tool, is to just update the configuration for the model, then simply run again the training model process, the W&B tool will create a new run, save it, and compare it with other previous runs.

### Overview - pick a run
![Weights and Biases run overview page with run name, state, hostname and hardware details](images/evaluation-and-debugging-03.webp ':size=775x680')
![Weights and Biases run config parameters and summary metrics with confusion matrices](images/evaluation-and-debugging-04.webp ':size=1832x726')

You can see that W&B catches the Git repository that you are in, and commits your works, so you can easily pull back to this stage where this run was made.

![Weights and Biases run Files tab listing config, requirements and metadata files](images/evaluation-and-debugging-05.webp ':size=1163x510')
Even it saves the commit diff of files changes, also all the parameters and configuration used.

## Credits
- [DeepLearning.AI - Evaluating and Debugging Generative AI course](https://www.deeplearning.ai/short-courses/evaluating-debugging-generative-ai/)

<!-- related-block -->
<div class="see-also">

**See also**

- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The LLM Engineer's Journey: From a Demo That Works to One That Answers Fast](/fields/generative-ai/llm-engineer-journey.md) — A field told as a role, why LLM work starts when the demo meets real hardware, the stages from how models work to running, scaling, speeding up and checking them, and where it branches.

</div>
