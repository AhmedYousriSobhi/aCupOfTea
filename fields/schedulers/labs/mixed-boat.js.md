# mixed-boat.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/labs/mixed-boat.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/labs/mixed-boat.js)

</div>

```javascript
(function () {
  "use strict";
  var $ = Lab.$, S = { hn: "8", an: "8", bd: "math", sh: "eq" }, IDS = ["hn", "an", "bd", "sh"];
  Lab.theme($("theme"));

  // Ratios from the page's datasheet table: BF16 989/312, HBM 3350/2039 (ceilings, not measurements).
  function calc() {
    var h = +S.hn, a = +S.an, r = S.bd === "math" ? 989 / 312 : 3350 / 2039;
    var alone = h * r, mixed, idle = 0;
    if (a === 0) mixed = alone;
    else if (S.sh === "re") mixed = h * r + a;
    else { mixed = (h + a) * 1; idle = 1 - 1 / r; }
    return { mixed: mixed, alone: alone, idle: idle, r: r, a: a, h: h };
  }
  function f(x) { return (Math.round(x * 10) / 10).toString(); }

  function render() {
    var R = calc();
    $("fate").textContent = f(R.mixed) + " A100-equivalents";
    var better = R.mixed > R.alone + 0.05;
    $("fatesay").textContent = R.a === 0
      ? "Only H100s: nobody to wait for."
      : S.sh === "re"
        ? "Rebalanced, everyone finishes together. This is a ceiling: someone has to build and keep the split."
        : better ? "The whole job beats the H100s alone here, but the H100s still wait."
          : "The H100s alone are faster than the whole job: the A100s slow everyone down.";
    var pre = $("term");
    while (pre.firstChild) pre.removeChild(pre.firstChild);
    [["This job, all GPUs:      ", f(R.mixed)], ["The H100s alone:        ", f(R.alone)], ["H100 time waiting:      ", R.idle ? Math.round(R.idle * 100) + "%" : "0%"], ["H100 / A100 speed:      ", f(R.r) + "x (" + (S.bd === "math" ? "math" : "memory") + ")"]].forEach(function (r, i) {
      var l = document.createElement("span"); l.className = i === 2 && R.idle ? "hd" : ""; l.textContent = r[0] + r[1] + (i < 3 ? "\n" : ""); pre.appendChild(l);
    });
    $("lesson").textContent = R.a === 0 ? "Add A100s to see what they do to the pace."
      : "A synchronous job runs at the speed of its slowest participant. Slurm delivered the allocation; the shape of the workload decides the speed.";
    IDS.forEach(function (id) {
      document.querySelectorAll("#" + id + " button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.v === S[id] ? "true" : "false"); });
    });
  }
  IDS.forEach(function (id) {
    document.querySelectorAll("#" + id + " button").forEach(function (b) {
      b.addEventListener("click", function () { S[id] = b.dataset.v; render(); });
    });
  });
  var X = { page: { hn: "8", an: "8", bd: "math", sh: "eq" }, mem: { hn: "8", an: "8", bd: "mem", sh: "eq" }, re: { hn: "8", an: "8", bd: "math", sh: "re" } };
  document.querySelectorAll(".xcard").forEach(function (b) {
    b.addEventListener("click", function () {
      S = Object.assign({}, X[b.dataset.x]); render();
      document.querySelectorAll(".xcard").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    });
  });
  render();
})();
```
