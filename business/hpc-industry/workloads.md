
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/business/">Data Science in Business</a> / <a href="#/business/hpc-industry/">HPC Industry</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=business/hpc-industry/workloads">📍 Find in the palace</a></nav>

# A Job That Used 0% of the CPU and Was Not Broken

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 13 min read · Updated 25 Dec 2026</div>


> **Part of [HPC industry](/business/hpc-industry/README.md).** A workload is what the machine is asked to do, and each kind stresses a different part of it. By the end you will know how to tell the common kinds apart from two numbers, and why the right hardware depends on the kind. Tomas and his dashboards are invented. The numbers are real, measured by scripts on this page on one 16-core laptop-class machine (Python 3.14.4, numpy 2.5.5); timings differ a little on every run and on every machine, the shape of the result does not.

## Tomas and the idle job

Tomas watches a cluster dashboard and sees a job that has held eight cores for an hour and uses `0%` of them. He opens a ticket: "stuck job". It is not stuck. It is waiting for data from a slow storage system, and the cores are reserved for nothing. The dashboard needed one more number to tell him what kind of workload it was.

<details class="callout note hint">
<summary>Quick hint: What is the difference between wall time and CPU time?</summary>

Wall time is the time on the clock. CPU time is the time the processor was actually busy for your program. A job that waits for disk, network or other jobs has CPU time well below wall time.

</details>

```python
import os, time                          # environment settings, timers
os.environ["OPENBLAS_NUM_THREADS"] = "1"     # no helper threads in the count
import numpy as np                       # arrays


def measure(name, fn):                   # run fn, report wall and CPU time
    w0, c0 = time.perf_counter(), time.process_time()   # clocks at the start
    gb = fn() or 0                       # the workload; it may report GB moved
    wall = time.perf_counter() - w0      # seconds on the wall clock
    cpu = time.process_time() - c0       # seconds the CPU was really busy
    print(f"{name:<9} wall {wall:5.2f} s  cpu {cpu:5.2f} s"
          f"  busy {cpu / wall:4.0%}"
          + (f"  {gb / wall:4.1f} GB/s" if gb else ""))


def compute():                           # compute-intensive: arithmetic only
    s = 0                                # running total
    for i in range(10_000_000):           # a tight loop
        s += i * i % 7                   # a little arithmetic per step


def memory():                            # memory-intensive: walk a big array
    big = np.ones(150_000_000)           # 1.2 GB of numbers
    for _ in range(3):                   # read all of it three times
        big.sum()                        # almost no arithmetic per byte
    return 3 * big.nbytes / 1e9          # GB read from memory


def waiting():                           # a stand-in for a slow network call
    time.sleep(0.5)                      # the CPU does nothing meanwhile


for name, fn in [("compute", compute), ("memory", memory),
                 ("waiting", waiting)]:  # one line per workload
    measure(name, fn)
```

```text
compute   wall  0.60 s  cpu  0.60 s  busy 100%
memory    wall  0.85 s  cpu  0.85 s  busy 100%   4.2 GB/s
waiting   wall  0.50 s  cpu  0.00 s  busy   0%
```

The first number separates the families: a compute workload keeps the CPU busy for the whole wall time (`100%`) and a waiting workload does not (`0%`). The memory workload is also at `100%`, so the busy share cannot tell it from compute; its mark is the rate, `4.2` GB/s here, far below what the arithmetic could consume. So two numbers (CPU busy share and bytes moved per second) already sort most jobs: busy and fast arithmetic is compute-bound, busy and moving data is memory-bound, and idle is waiting for storage, network or other nodes. A real I/O workload needs a disk or a network to wait on; the script uses a sleep for that, since the temporary folder of this machine is memory-backed (checked with `df`).

> **Takeaway:** a workload is a shape of resource use. Measure busy share and data rate before you decide that a job is slow, stuck or fine.

<details class="callout tip hint ari">
<summary>Ari's rule: classify the job before you tune it</summary>

Faster arithmetic does nothing for a job that is waiting on storage, and a faster disk does nothing for a job that is limited by arithmetic. Look at the busy share first.

</details>

## The original guide

A workload is the amount of work that a computer system or software needs to do in a given period of time. It is measured in terms of the resources that are required, such as CPU time, memory, storage, and network bandwidth.

## 1- Definition
In the context of High-Performance Computing (HPC), "workloads" refer to the specific tasks or computations that need to be performed on a computing system. Workloads can vary significantly in terms of their computational complexity and resource requirements.

For More info regarding [HPC](/references/glossary?id=hpc "High-Performance Computing: Using many machines together, usually through a scheduler such as Slurm, to solve problems one computer cannot."), please refere to this [blog](/business/hpc-industry/README.md) to have more information regarding what is HPC, its task and duties, and even how it is related to Data science.

## 2- Workloads Common Types
Workloads are typically categorized into different types based on the nature of the tasks and how they use the resources of an HPC system. Here are some common types of workloads in HPC:

|Type|Details|
|--|--|
|Compute-Intensive Workloads| These workloads require a high amount of computational power but may not necessarily need a significant amount of data movement. Scientific simulations, weather forecasting, and some data analytics tasks often fall into this category. |
|Data-Intensive Workloads| These workloads involve processing and analyzing large datasets. Big data analytics, machine learning, and bioinformatics are examples of workloads that fall into this category. They often require fast data access and data movement capabilities. |
|Memory-Intensive Workloads| Certain tasks need a large amount of memory to store and manipulate data. These can include tasks like genome sequencing and some scientific simulations that deal with large arrays or matrices. |
|I/O-Intensive Workloads| These workloads are characterized by frequent Input/Output (I/O) operations, such as reading and writing data from/to storage devices. Examples include database applications, simulations that generate a lot of output data, and video processing. |
|Communication-Intensive Workloads| Some HPC applications involve frequent communication between multiple computing nodes. This includes tasks like molecular dynamics simulations or large-scale parallel processing. |
|Mixed Workloads| Many real-world applications combine aspects of the above categories, making them mixed workloads. For instance, a weather forecasting model might involve both compute-intensive numerical simulations and data-intensive data assimilation from various sources. |

In Tomas's script (at the top): a tight arithmetic loop kept the CPU `100%` busy for `0.60` s; a pass over a 1.2 GB array kept it busy too, but the interesting number was `4.2` GB/s, the speed at which memory fed it; a job that only waited used `0%` of the CPU.

Understanding the nature of the workload is crucial when designing and configuring HPC systems because it helps determine the appropriate hardware, software, and system architecture needed to achieve optimal performance.

When discussing HPC, it's essential to consider the workload's characteristics and how well the system can be optimized to meet the specific requirements of the tasks being performed. Workload management and workload scheduling are critical aspects of HPC system administration to ensure efficient utilization of the available resources.

## 3- Relation between Linux and Workloads
Linux basics are the fundamental concepts and skills that are required to use the Linux operating system. This includes understanding the basic concepts of file systems, directories, and permissions, as well as being able to navigate the operating system using the command line and GUI.

Workloads are the tasks and applications that are run on Linux systems. Linux systems are used to run a wide range of workloads, including web servers, database servers, email servers, and application servers.

There is a close relationship between Linux basics and workloads. To be able to manage Linux workloads effectively, it is important to have a good understanding of Linux basics. For example, to deploy a web application on a Linux system, you need to understand how to create and manage users and groups, configure the network, and install and configure the necessary software.

Here are some specific examples of how Linux basics are used to manage Linux workloads:

- Using the command line to start and stop applications
- Using the file system to store and manage application data
- Using permissions to control who can access and modify application data
- Using system services to manage the overall operation of the system
- Using monitoring tools to track the performance and health of the system and its workloads

If you are interested in managing Linux workloads, it is important to have a good understanding of Linux basics. There are a number of resources available online and in libraries to help you learn about Linux basics. You can also find many helpful articles and tutorials on the websites of Linux vendors and distributors.

## 4- RDMA Workloads
[RDMA](/references/glossary?id=rdma "Remote Direct Memory Access: One machine's network card reads or writes another machine's memory by itself, so neither CPU has to copy the data."), which stands for Remote Direct Memory Access, is a technology that allows data to be transferred directly from the memory of one computer into the memory of another computer without involving the processors or operating systems of either computer. This can significantly reduce latency and increase network throughput, making it a valuable technology in High-Performance Computing (HPC) environments.

RDMA workloads typically involve **data-intensive and communication-intensive tasks where low-latency, high-bandwidth data transfer is critical**. Some common examples of RDMA workloads in HPC include:

|RDMA Workload|Description|
|--|--|
|Parallel File Systems| RDMA is often used to improve the performance of parallel file systems like Lustre and GPFS. These file systems are commonly employed in HPC environments to manage and store large datasets. RDMA allows for faster data transfers between storage nodes and compute nodes. |
|Message Passing Interface (MPI) Applications| Many HPC applications use MPI for parallel computing. RDMA can accelerate MPI communication, reducing the time it takes for messages to be exchanged between nodes in a cluster. This is crucial for tasks like simulations and scientific computing. |
|Distributed Databases| RDMA can be employed in distributed databases to enhance data transfer between nodes. This is particularly important in scenarios where large datasets are distributed across multiple nodes, such as in data analytics or scientific research. |
|HPC Cluster Interconnects| In large HPC clusters, RDMA-capable network interconnects (e.g., InfiniBand or RoCE) are used to facilitate fast and efficient data exchange between compute nodes, storage, and other components of the cluster. |
|Machine Learning and Deep Learning| In the context of deep learning, RDMA can be used to accelerate data transfer during training of neural networks. It can be especially beneficial when dealing with large datasets and distributed training across multiple GPUs or nodes. |
|Cloud Computing and Virtualization| RDMA can also be leveraged in cloud environments and virtualized data centers to enhance network performance for workloads that require low-latency communication, such as database applications and virtualized HPC. |

RDMA workloads demand specialized hardware and network infrastructure that supports RDMA protocols. Network technologies like InfiniBand, [RoCE](/references/glossary?id=roce "RDMA over Converged Ethernet: RDMA, where the network card moves data without the CPU, running on Ethernet instead of InfiniBand.") (RDMA over Converged Ethernet), and iWARP are commonly used to enable RDMA in HPC environments.

Two rows of that table have a longer story here: what a [parallel file system](/fields/system-administration/ai-storage-and-fabric/parallel-filesystems-for-ai.md) such as Lustre is made of, drawn one machine at a time, and [how RDMA takes the CPU out of the way](/fields/system-administration/ai-storage-and-fabric/rdma-infiniband-gpudirect.md).

In summary, RDMA workloads are characterized by the use of RDMA technology to achieve high-speed, low-latency data transfers, which is essential for many HPC applications and tasks that require fast communication and data movement within a high-performance computing cluster.

## 5- RDMA & Data Science
RDMA (Remote Direct Memory Access) is not specific to data science work alone; it's a technology used to enhance network performance and reduce latency in data transfer for a wide range of applications, including but not limited to data science. RDMA is a valuable tool in the broader field of High-Performance Computing (HPC), and its applications extend to various domains, each with its specific requirements.

While RDMA can be beneficial for data-intensive tasks, such as those found in data science workloads, it's also valuable for other types of HPC workloads. Here are a few examples:

|Workload Type|Details|
|--|--|
|Data Science| In data science, particularly for distributed data analytics and machine learning, fast data transfer between nodes is crucial. RDMA can significantly accelerate data movement in distributed data processing frameworks like Apache Spark or Hadoop. |
|Scientific Simulations| RDMA is commonly used in scientific simulations, which may involve large-scale numerical modeling, weather forecasting, or molecular dynamics simulations. These simulations require efficient communication between computing nodes for faster results. |
|Parallel File Systems| RDMA is used to optimize the performance of parallel file systems like Lustre and GPFS, which are widely used in HPC environments for data storage and access. |
|Message Passing Interface (MPI) Applications| Many HPC applications, including those used in scientific research and engineering, rely on MPI for parallel processing. RDMA can reduce the latency in message passing, improving the performance of these applications. |
|Distributed Databases| RDMA can be beneficial in distributed databases used for data management and analytics in various domains, including data science and beyond. |

While RDMA is a valuable technology for data science, it has broader applicability in HPC and data-intensive computing in general. Its primary purpose is to improve network performance and reduce communication latency, which can benefit a wide array of applications where efficient data transfer is essential.

## 6- Data Science Workloads
Data science encompasses a wide range of tasks and workloads that involve the analysis, processing, and interpretation of data to extract insights and make data-driven decisions. Workloads in data science can vary depending on the specific goals and techniques being used. Here are some common workloads in data science:

|Workload|Details|
|--|--|
|Data Cleaning and Preprocessing| This workload involves cleaning and preparing raw data for analysis. It includes tasks such as handling missing values, data imputation, data normalization, and data transformation. |
|Exploratory Data Analysis (EDA)| EDA involves visualizing and summarizing data to understand its characteristics and relationships. This can include creating histograms, scatter plots, and summary statistics to identify patterns and outliers. |
|Data Visualization| Data visualization workloads focus on creating informative and visually appealing graphs and charts to communicate data insights effectively. Tools like Matplotlib, Seaborn, and Tableau are commonly used for this purpose. |
|Machine Learning Training and Inference| This is one of the most computation-intensive workloads in data science. It involves training machine learning models using algorithms like regression, decision trees, support vector machines, or deep learning with neural networks. Inference, which is using trained models to make predictions on new data, is another aspect of this workload. |
|Big Data Processing| Data science often deals with large datasets. Big data processing workloads use distributed computing frameworks like Apache Hadoop, Apache Spark, and Apache Flink to process, analyze, and extract insights from vast amounts of data. |
|Natural Language Processing (NLP)| NLP workloads focus on processing and understanding human language. This includes tasks like text classification, sentiment analysis, named entity recognition, and language translation using models like BERT and GPT. |
|Computer Vision| Computer vision workloads involve analyzing and interpreting images and videos. This includes tasks such as image classification, object detection, and image segmentation using convolutional neural networks (CNNs). |
|Recommendation Systems| Building recommendation systems, such as those used in e-commerce or content recommendations, involves collaborative filtering, matrix factorization, and deep learning techniques. |
|Time Series Analysis| Time series workloads analyze data collected over time, making predictions or identifying trends. These are commonly used in financial forecasting, stock market analysis, and demand forecasting. |
|Feature Engineering| This workload is about creating new features from existing data to improve the performance of machine learning models. It requires domain expertise to identify relevant features. |
|Anomaly Detection| Anomaly detection workloads identify unusual patterns or outliers in data, which can be valuable for fraud detection, network security, and quality control. |
|Cluster Analysis and Dimensionality Reduction| Clustering algorithms group similar data points, while dimensionality reduction techniques like PCA (Principal Component Analysis) reduce the dimensionality of data, making it more manageable for analysis. |

These workloads can be resource-intensive, and the choice of tools and technologies often depends on factors like the volume of data, the complexity of the analysis, and the specific goals of the data science project. In many cases, data scientists work with specialized software libraries and frameworks tailored to these tasks, such as scikit-learn, TensorFlow, PyTorch, and others.

## Never again

- Never read an idle job as a stuck job: check what it is waiting for.
- Never buy faster CPUs for a memory-bound or I/O-bound workload.
- Never describe a workload by its field ("weather", "genomics") alone: say whether it is compute, memory, I/O or communication bound.

**Next:** how to make a compute-bound job use the cores it was given, in [102 - a gentler introduction](/business/hpc-industry/102-hpc.md).

## 📜 The Scroll (keep this)

```text
compute-bound   CPU busy 100%, data rate low
memory-bound    CPU busy 100%, limited by GB/s from memory (4.2 GB/s in the script)
I/O or network  CPU mostly idle while it waits (0% in the script)
communication   many nodes waiting on each other: look at the interconnect
```

**Takeaway:** before you tune a job, say what kind of workload it is.

<!-- related-block -->
<div class="see-also">

**See also**

- [Four Failed Jobs on the HPC Team's First Morning](/business/hpc-industry/101-hpc.md) — What HPC systems are, what an HPC systems team does, the skills the role needs, and how it compares with MLOps for someone coming from data science.
- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Four Failed Jobs on the HPC Team's First Morning](/business/hpc-industry/101-hpc.md) — What HPC systems are, what an HPC systems team does, the skills the role needs, and how it compares with MLOps for someone coming from data science.
- [Sixteen Workers, Four Times Faster](/business/hpc-industry/102-hpc.md) — A gentler HPC introduction from a Coursera course: filesystems, supercomputer architecture, modules, Slurm jobs, memory models, parallelism and high throughput computing.
- [The HPC Journey: From a Job Interview to Owning a Cluster](/business/hpc-industry/hpc-career-journey.md) — The HPC field told as a role, what an HPC systems team does, what workloads it serves and what AI infrastructure adds, as a front door to the journeys for each seat in the field.

</div>
