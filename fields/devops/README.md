
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a></nav>

# DevOps: Where Code Meets the Machines That Run It

<!-- related-block -->
<div class="reading-time">3 min read · Updated 11 Dec 2026</div>


Somewhere between "it works on my laptop" and "it works for 4,000 users at 3 AM" lives a whole discipline whose job is to make the second sentence true. This is the corner of the repo where we spill the tea on that discipline: clusters, containers, pipelines and the dashboards that tell you which of them is currently on fire.

The focus is practical and HPC-flavoured. Examples lean on [GPU](/references/glossary?id=gpu "Graphics Processing Unit") clusters, Slurm-style thinking and real lab setups, because that is where most of these notes were born.

---

## The menu

| Section | What you'll find | Best with |
| --- | --- | --- |
| [The DevOps journey](/fields/devops/devops-journey.md) | The field told as a role: from the second time you do something by hand to safe changes across a fleet, and where it branches | A first sip |
| [Kubernetes](/fields/devops/kubernetes/README.md) | Core concepts, a two-node lab you can break on purpose, RBAC, monitoring, and what changes at HPC scale | A strong builder's tea |
| [Ansible](/fields/devops/ansible/README.md) | A six-part series for cluster admins: a pinned install, inventories, idempotent playbooks and handlers, roles, rolling Slurm maintenance with a canary, secrets with vault, and a cheatsheet | A long pot |
| [VictoriaMetrics](/fields/devops/victoriametrics/README.md) | Why it exists, a locked-down single node, vmagent through outages, retention and tested backups, MetricsQL vs PromQL, alerts with tests that can fail, and a cheatsheet | A long pot |
| Observability | Prometheus, DCGM Exporter, Grafana, and the difference between "allocated" and "utilized" | *Brewing* |
| CI/CD | Pipelines that fail early and loudly, instead of late and quietly | *Brewing* |

Sections marked *Brewing* are planned and have no pages yet.

---

## Neighbours worth knowing

DevOps overlaps with a few folders that already exist. Those pages stay where they are; this section links to them instead of copying them.

| If you're looking for... | Go to |
| --- | --- |
| Slurm and other batch schedulers | [schedulers](/fields/schedulers/) |
| Linux administration and cluster plumbing | [system-administration](/fields/system-administration/) |
| Containers on HPC (Podman, Apptainer and friends) | [libraries-frameworks-containers](/fields/libraries-frameworks-containers/) |

---

## How the pages are written

- **Short.** One idea per page, finishable before the tea goes cold.
- **Checked against the source.** Claims about how Kubernetes behaves are verified against the official documentation, and each page lists its references at the bottom.
- **Honest about limits.** If something was only read and never run, the page says so.
- **Tested where it says it was.** Lab commands come from a real two-node k3s lab. Anything untested is marked.