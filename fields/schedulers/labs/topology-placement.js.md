# topology-placement.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/labs/topology-placement.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/labs/topology-placement.js)

</div>

```javascript
(function () {
  "use strict";
  var $ = Lab.$, S = { pl: "default", bz: "one", sw: "no" }, IDS = ["pl", "bz", "sw"];
  Lab.theme($("theme"));

  // Rows are the results on the page: nodes cn001-002 under leaf 1, cn003-004 under leaf 2.
  function calc() {
    var one = S.bz === "one", out;
    if (S.pl === "default") out = one ? { n: "cn[002-003]", st: true, w: "" } : { n: "cn[002,004]", st: true, w: "" };
    else if (S.pl === "tree") {
      if (one) out = { n: "cn[003-004]", st: false, w: "" };
      else if (S.sw === "yes") out = { n: "cn[002,004] after about a minute", st: true, w: "It waited, then gave up and took the straddling pair (98 s in the run)." };
      else out = { n: "cn[002,004]", st: true, w: "No single leaf has room: tree still starts the job, spread across leaves." };
    } else {
      if (one) out = { n: "cn[003-004]", st: false, w: "" };
      else out = { n: "pending (Resources)", st: false, w: "Two free nodes sat idle for 90 seconds; the job started inside nvl2 only when cn003 freed up." };
    }
    return out;
  }
  function render() {
    var R = calc(), pend = R.n.indexOf("pending") === 0;
    $("fate").textContent = pend ? "Waits: never straddles" : R.st ? "Straddles both leaves" : "One leaf";
    $("fatesay").textContent = pend ? "topology/block refuses to straddle, so the job waits for a block with room."
      : R.st ? "The two nodes sit under different leaf switches: the slow nights."
        : "Both nodes are under one leaf switch: the fast nights.";
    var pre = $("term");
    while (pre.firstChild) pre.removeChild(pre.firstChild);
    [["TopologyPlugin:  ", "topology/" + S.pl], ["Busy:            ", S.bz === "one" ? "cn001" : "cn001 and cn003"], ["Job -N2 lands on: ", R.n]].forEach(function (r, i) {
      var l = document.createElement("span"); l.className = i === 2 && R.st ? "hd" : ""; l.textContent = r[0] + r[1] + (i < 2 ? "\n" : ""); pre.appendChild(l);
    });
    var note = R.w || (S.pl === "default" ? "With no topology plugin Slurm treats nodes as a flat list and takes the first free ones." : "The topology file tells Slurm which nodes share a switch.");
    if (S.sw === "yes" && S.pl !== "tree") note += " The page tests --switches with the tree plugin only.";
    $("lesson").textContent = note;
    IDS.forEach(function (id) {
      document.querySelectorAll("#" + id + " button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.v === S[id] ? "true" : "false"); });
    });
  }
  IDS.forEach(function (id) {
    document.querySelectorAll("#" + id + " button").forEach(function (b) {
      b.addEventListener("click", function () { S[id] = b.dataset.v; render(); });
    });
  });
  var X = { tue: { pl: "default", bz: "one", sw: "no" }, tree: { pl: "tree", bz: "one", sw: "no" }, wait: { pl: "tree", bz: "two", sw: "yes" }, block: { pl: "block", bz: "two", sw: "no" } };
  document.querySelectorAll(".xcard").forEach(function (b) {
    b.addEventListener("click", function () {
      S = Object.assign({}, X[b.dataset.x]); render();
      document.querySelectorAll(".xcard").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    });
  });
  render();
})();
```
