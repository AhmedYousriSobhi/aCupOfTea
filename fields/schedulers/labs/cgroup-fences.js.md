# cgroup-fences.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/labs/cgroup-fences.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/labs/cgroup-fences.js)

</div>

```javascript
(function () {
  "use strict";
  var $ = Lab.$, S = { dv: "no", co: "no", ra: "no" }, IDS = ["dv", "co", "ra"];
  Lab.theme($("theme"));

  // Results follow the "Verify it in ten minutes" table on the page.
  function render() {
    var leaks = (S.dv === "no") + (S.co === "no") + (S.ra === "no");
    $("fate").textContent = leaks === 0 ? "No leaks" : leaks + (leaks === 1 ? " leak" : " leaks");
    $("fatesay").textContent = leaks === 0
      ? "Every fence is on, so each probe shows only what the job was given."
      : "Each leak is a switch still at its default of no. Loading task/cgroup does not turn it on.";
    var rows = [
      ["srun --gres=gpu:1 nvidia-smi -L", S.dv === "yes" ? "lists the 1 GPU the job was given" : "lists every GPU on the node (all 8)", S.dv === "yes"],
      ["srun --cpus-per-task=2 bash -c 'nproc; ...'", S.co === "yes" ? "nproc shows 2, matching the allocation" : "nproc shows more cores than the 2 requested", S.co === "yes"],
      ["srun --mem=500M python3 (allocates 2 GB)", S.ra === "yes" ? "dies; sacct says OUT_OF_MEMORY" : "prints survived: memory is not constrained", S.ra === "yes"]
    ];
    var pre = $("term");
    while (pre.firstChild) pre.removeChild(pre.firstChild);
    rows.forEach(function (r, i) {
      var l = document.createElement("span"); l.className = r[2] ? "" : "hd";
      l.textContent = (r[2] ? "fenced  " : "LEAKS   ") + r[0] + "\n          -> " + r[1] + (i < 2 ? "\n" : ""); pre.appendChild(l);
    });
    var tip = [];
    if (S.dv === "no") tip.push("CUDA_VISIBLE_DEVICES is a request the CUDA runtime honours; nvidia-smi ignores it, and only a device cgroup stops a process opening another GPU.");
    if (S.ra === "yes") tip.push("The step is flagged as out-of-memory but may keep running: for a multi-rank job, one rank can die while the rest wait.");
    if (!tip.length) tip.push("Turn a switch off to see which probe starts to leak.");
    $("lesson").textContent = tip.join(" ");
    IDS.forEach(function (id) {
      document.querySelectorAll("#" + id + " button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.v === S[id] ? "true" : "false"); });
    });
  }
  IDS.forEach(function (id) {
    document.querySelectorAll("#" + id + " button").forEach(function (b) {
      b.addEventListener("click", function () { S[id] = b.dataset.v; render(); });
    });
  });
  var X = { hint: { dv: "no", co: "yes", ra: "yes" }, mem: { dv: "yes", co: "yes", ra: "no" }, all: { dv: "no", co: "no", ra: "no" } };
  document.querySelectorAll(".xcard").forEach(function (b) {
    b.addEventListener("click", function () {
      S = Object.assign({}, X[b.dataset.x]); render();
      document.querySelectorAll(".xcard").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    });
  });
  render();
})();
```
