
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/devops/">DevOps: Where Code Meets the Machines That Run It</a> / <a href="#/fields/devops/kubernetes/">Kubernetes, for People Who Have Other Things to Do</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/devops/kubernetes/cheatsheet">📍 Find in the palace</a></nav>

# kubectl Troubleshooting Cheat Sheet: Five Questions, in Order

<!-- related-block -->
<div class="reading-time">Intermediate · Reference · 8 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/kubernetes">kubernetes</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Kubernetes in Five Nouns, Explained Like You Just Inherited the Cluster](/fields/devops/kubernetes/kubernetes-in-five-nouns.md)

</div>


> **A companion to the [Kubernetes series](/fields/devops/kubernetes/README.md).** It's 6 PM, a pod is wrong, and you remember half of a command. This page is the shelf: five questions, asked in the same order every time, with the command for each.

---

## The ritual

Think of a nurse doing rounds. She doesn't start with surgery. She checks the same five things, in the same order, on every patient, and most of the time the answer is on the second one.

Do the same with a pod. Where is it, what does it say, what did the cluster say about it, why did it die, and only then, how do I look inside. The order matters because each step is cheaper than the next, and the first three fix most tickets. [Part 4](/fields/devops/kubernetes/broken-pods-rogues-gallery.md) is the long version of this ritual with the gallery of failures. This page is the short one.

> [!NOTE]
> The commands come from the Kubernetes reference pages. I also ran them on 8 November 2026 against deliberately broken pods and a failing Indexed Job, on a throwaway single-node k3s v1.37.2+k3s1 (Ubuntu 22.04.3, kernel 5.15.0-91), destroyed afterwards. Where the real output differed from what I expected, the page says so. Not tested: a multi-node cluster, other Kubernetes versions, and `kubectl debug` in a real terminal (my run had no TTY, so it fell back to streaming logs). Replace `POD`, `NS` and `JOB` with your own names.

---

## 1. Where is it?

```bash
kubectl get pods -n NS -o wide            # status, restarts, and which node it landed on
kubectl get pods -A                       # every namespace, when you forgot which one
kubectl get pods -l app=web --show-labels # filter by label, and show the labels
```

`-o wide` adds the node name. A pod that is `Pending` has no node yet, and a pod on the wrong node tells you to look at taints and selectors ([part 7](/fields/devops/kubernetes/isolating-gpu-workloads.md)).

The docs give the first split: a pod stuck in `Pending` "can not be scheduled onto a node", usually because of insufficient resources. A pod stuck in `Waiting` was scheduled but "can't run on that machine", most often because the image can't be pulled.

---

## 2. What does it say?

```bash
kubectl logs POD -n NS                    # the container's output so far
kubectl logs POD -c CONTAINER             # pick one container in a multi-container pod
kubectl logs -p POD                       # the PREVIOUS instance, after a restart
kubectl logs POD --tail=20 --since=1h     # the recent part only
kubectl logs -l app=web --all-containers  # every pod matching a label
kubectl logs job/JOB                      # a Job's first container
kubectl logs -f POD --timestamps          # follow it live, with times
```

The one people forget is `-p`. A pod in `CrashLoopBackOff` keeps restarting, so the container you ask for may be a new one with nothing in it yet. The docs describe `--previous` as printing "the logs for the previous instance of the container in a pod if it exists."

What the test showed:

- On a pod that exits with code 3, plain `kubectl logs crasher` printed `starting` and `fatal-detail-here`, because it was between restarts and the last instance had just died. `kubectl logs -p crasher` printed `unable to retrieve container logs for containerd://...` instead. So if `-p` fails, try plain `logs` as well, and the other way round.
- `kubectl logs -p` on a pod that never restarted failed with `previous terminated container "c" in pod "fine" not found`. That's the correct answer: there is no previous instance.
- With a label selector, one bad pod makes the whole command exit 1, although the other pods' logs still print. In the test, `kubectl logs -l app=demo --all-containers` printed the healthy pod and then `container "c" in pod "badimage" is waiting to start: image can't be pulled`.

Two limits from the docs: with a selector, `--tail` defaults to 10 lines, and `--max-log-requests` defaults to 5 pods followed at once.

---

## 3. What did the cluster say?

```bash
kubectl describe pod POD -n NS            # state, restart count, and the Events at the bottom
kubectl events -n NS --for pod/POD        # just that pod's events
kubectl events -n NS --types=Warning      # only the bad news
kubectl events -A --watch                 # watch events arrive
```

`describe` prints "a detailed description of the selected resources, including related resources such as events". Read the **Events** section at the bottom first: the scheduler writes its reason there. In the test, a pod asking for 64 CPUs got `0/1 nodes are available: 1 Insufficient cpu. preemption: 0/1 nodes are available: 1 Preemption is not helpful for scheduling.` A [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") request fails the same way, with `Insufficient nvidia.com/gpu`. The bad-image pod showed `ErrImagePull` first and `ImagePullBackOff` a few seconds later, with the registry's `not found` message in between.

> [!TIP]
> For several pods or a prefix match, `describe` doesn't show events unless you ask: `--show-events` defaults to true only for a single object. Name the pod.

---

## 4. Why did it die?

Logs show what the program said. The pod status shows what Kubernetes saw: the exit code and the reason.

```bash
kubectl get pod POD -o yaml               # look at status.containerStatuses[].lastState.terminated
# print each container name and the message of its last termination (a Go template)
kubectl get pod POD -o go-template='{{range .status.containerStatuses}}{{.name}}: {{.lastState.terminated.message}}{{"\n"}}{{end}}'
```

Look for `lastState.terminated`: it carries `exitCode`, `reason` and `message`. In the test, a container that tried to hold about 100 MB under a 20Mi limit showed `OOMKilled exit 137`. That means the memory limit, and [part 10](/fields/devops/kubernetes/oomkilled-with-memory-to-spare.md) explains why it can happen with RAM to spare.

Your program can leave a note too. The docs say Kubernetes reads a termination message from `/dev/termination-log` by default. If the file is empty and the container failed, setting `terminationMessagePolicy: FallbackToLogsOnError` uses the last chunk of the log instead, limited to 2048 bytes or 80 lines. You can't change `terminationMessagePath` after the pod has started. In the test, a container that wrote `fatal-detail-here` to stderr and exited with 3 got that line back in `lastState.terminated.message` with `FallbackToLogsOnError`, and the same field was empty for a pod that had never started.

> [!NOTE]
> `lastState` holds the previous run. For a pod with `restartPolicy: Never`, such as a Job's pod, there is no restart, so look under `state.terminated` instead.

| What you see | Where to look |
| --- | --- |
| `Pending` | `describe`, Events: the scheduler's reason |
| `ImagePullBackOff` | `describe`: the image name, the registry, the pull secret |
| `Error`, then `CrashLoopBackOff` | `logs` and `logs -p`, then `lastState.terminated` |
| `OOMKilled` | `lastState.terminated.reason`, then the memory limit |
| `Completed` but wrong | `logs`: the exit code was 0, so look at the program |

---

## 5. How do I look inside?

Only now. If the pod is up and its image has no shell, `kubectl debug` adds one:

```bash
kubectl debug POD -it --image=busybox                          # an ephemeral debug container in the pod
kubectl debug POD -it --image=busybox --copy-to=my-debugger    # a copy of the pod, so the original is untouched
kubectl debug node/NODE -it --image=busybox                    # a pod on the node, host filesystem at /host
```

The docs describe the first form as adding "an ephemeral container to an already running pod, for example to add debugging utilities without restarting the pod." For a node, "the host's filesystem will be mounted at /host".

My recommendation: prefer `--copy-to` on anything that matters. A debug session in the real pod can disturb the very problem you came to see, and a copy can be thrown away.

What the test showed: all three forms worked. The ephemeral container appeared in `spec.ephemeralContainers` and, with `--target`, could see the original container's process (`sh -c echo all good; sleep 3600` as PID 1). The `--copy-to` copy ran as a second pod, `fine-debug`, with `2/2` containers, and the node form listed the host's `/`. A copy is a real pod: delete it when you're done, and look at `kubectl get pods` afterwards for a leftover node-debugger pod. I didn't check what happens to that one.

> [!WARNING]
> `kubectl debug node/...` runs in the node's host namespaces. Treat it like root on that machine, and check who is allowed to do it ([part 13](/fields/devops/kubernetes/rbac-and-the-limited-viewer.md)).

---

## The Job that lost index 417

[Page 15](/fields/devops/kubernetes/kubernetes-at-hpc-scale.md) ended on a challenge: index 417 of an Indexed Job failed twice. Here is the same ritual, applied to a small version of it: a 6-index Job where index 4 always exits 1, with `backoffLimitPerIndex: 1` and `ttlSecondsAfterFinished: 60`.

```bash
kubectl get job JOB -o jsonpath='{.status.failedIndexes}'                 # which indexes failed
# list the pods of one index of the Job
kubectl get pods -l batch.kubernetes.io/job-name=JOB,batch.kubernetes.io/job-completion-index=417   # that index's pods
kubectl logs -l batch.kubernetes.io/job-name=JOB,batch.kubernetes.io/job-completion-index=417       # what they said
```

What the test showed:

- `failedIndexes` printed `4`, and `completedIndexes` printed `0-3,5`. The Job's status was `Failed` with `5/6` completions, as the docs say it would be.
- Index 4 had **two pods**, `sweep-4-b9ljl` and `sweep-4-4clfz`, both in `Error`. With `restartPolicy: Never` a retry is a new pod, not a restart, so the selector returns every attempt and `logs` printed both.
- `kubectl logs -p` failed here: `previous terminated container "task" in pod "sweep-4-4clfz" not found`. Use plain `logs`.
- `kubectl logs job/JOB` is not the way to find the failure. It printed `Found 7 pods, using pod/sweep-0-29gs6`: the first pod, which was a healthy one.
- The pods carry both `batch.kubernetes.io/job-name=sweep` and the older `job-name=sweep`, so you can scope the selector to one Job.

If the pods are already gone, what is left depends on what deleted them:

```bash
kubectl describe job JOB            # the Job's events: pods created, "Job has failed indexes"
kubectl events --for job/JOB        # the same, as a list
kubectl get job JOB -o jsonpath='{.status.conditions}'   # why it failed
```

After I deleted the two pods by hand, all three still worked. The Job's events showed a `SuccessfulCreate` line per pod and `FailedIndexes`, and the conditions showed `reason: FailedIndexes`.

After `ttlSecondsAfterFinished` fired, `kubectl get job sweep` and `describe job sweep` returned `jobs.batch "sweep" not found`, and `kubectl get pods` showed nothing for it. The TTL controller had deleted the Job together with its pods, as the docs say. Only `kubectl events --for job/sweep` still printed lines, and they only say that pods were created and that indexes failed. That was about 90 seconds in. I didn't measure how long events stay. They say nothing about why index 4 failed: the log lines `index-4-broke` and `task 4` were gone with the pods.

So the TTL decides how long you can debug. My recommendation: ship logs off the cluster, or set the TTL long enough for the humans, before you rely on `ttlSecondsAfterFinished`. That is advice, not a Kubernetes rule.

**Takeaway:** ask the same five questions in the same order, read the Events section before anything else, and remember that a Job's TTL deletes the evidence along with the pods.

---

## References

- [Debug Pods](https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/): `describe`, Pending and Waiting pods.
- [kubectl logs](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/): `--previous`, selectors, `--tail`, `--since`, `--max-log-requests`.
- [kubectl events](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_events/): `--for`, `--types`, `--watch`.
- [kubectl describe](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_describe/): events and `--show-events`.
- [kubectl get](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_get/): `-o wide`, selectors, output formats.
- [Determine the reason for Pod failure](https://kubernetes.io/docs/tasks/debug/debug-application/determine-reason-pod-failure/): `lastState.terminated`, termination messages, `FallbackToLogsOnError`.
- [kubectl debug](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_debug/): ephemeral containers, `--copy-to`, node debugging.
- [Jobs](https://kubernetes.io/docs/concepts/workloads/controllers/job/): `failedIndexes`, the completion index label, `ttlSecondsAfterFinished`.

<!-- related-block -->
<div class="see-also">

**See also**

- [Broken Pods: A Rogues' Gallery (and the One Command That Catches Them All)](/fields/devops/kubernetes/broken-pods-rogues-gallery.md) — How to recognise CrashLoop, OOMKilled, ImagePull and Pending pods by reading status, events and previous logs.
- [Kubernetes at HPC Scale: The Front Desk Meets a 100,000-Task Array](/fields/devops/kubernetes/kubernetes-at-hpc-scale.md) — What changes when a cluster gets big and the work looks like an HPC job array: the published limits, where the pressure lands, and how to turn an array into one Indexed Job.
- [The Kubernetes Journey: From Inheriting a Cluster to Running an 8-GPU Job](/fields/devops/kubernetes/kubernetes-journey.md) — A field told as a role, why Kubernetes lands on you before you chose it, the stages from the five nouns through reading sick pods, access and GPUs to a job's whole life, and where the work branches.
- [The Pod Killed With Memory to Spare](/fields/devops/kubernetes/oomkilled-with-memory-to-spare.md) — Why a training pod is OOMKilled on a node with memory free: three killers, per-container limits, working set, /dev/shm, QoS and a spike no dashboard caught.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Kubernetes at HPC Scale: The Front Desk Meets a 100,000-Task Array](/fields/devops/kubernetes/kubernetes-at-hpc-scale.md) — What changes when a cluster gets big and the work looks like an HPC job array: the published limits, where the pressure lands, and how to turn an array into one Indexed Job.
- [Kubernetes for HPC People - Overview](/fields/devops/kubernetes/README.md) — A fifteen-page Kubernetes series for HPC people, from core concepts and a two-node lab to GPU scheduling and a job's journey, with a list of planned pages.
- [The Kubernetes Journey: From Inheriting a Cluster to Running an 8-GPU Job](/fields/devops/kubernetes/kubernetes-journey.md) — A field told as a role, why Kubernetes lands on you before you chose it, the stages from the five nouns through reading sick pods, access and GPUs to a job's whole life, and where the work branches.

</div>
