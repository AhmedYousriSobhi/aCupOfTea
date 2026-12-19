# backfill-window.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/labs/backfill-window.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/labs/backfill-window.js)

</div>

```javascript
(function () {
  "use strict";
  var $ = Lab.$, S = { bw: "1440", br: "60", qn: "4000", bt: "100" }, IDS = ["bw", "br", "qn", "bt"];
  Lab.theme($("theme"));
  var MAXTIME = 10080; // the cluster's longest time limit: 7 days, in minutes (the page's scenario)

  function fmt(n) { return n.toLocaleString("en-US"); }
  function render() {
    var win = +S.bw, res = +S.br, q = +S.qn, t = +S.bt;
    var slots = Math.round(win * 60 / res), covered = win >= MAXTIME;
    var tested = Math.min(q, t), unseen = Math.max(0, q - t);
    $("fate").textContent = covered ? "The 6-day job can be planned" : "The 6-day job is not protected";
    $("fatesay").textContent = covered
      ? "The window reaches the longest allowed time limit, so backfill can reserve a slot for the big job."
      : "The window is shorter than the longest time limit, so small jobs keep filling the gaps in front of the big one.";
    var rows = [
      ["Planning horizon:           ", win === 1440 ? "1 day" : win === 10080 ? "7 days" : win + " min"],
      ["Slots in the plan:          ", fmt(slots) + (slots === 1440 ? " (the default plan)" : " (" + (Math.round(slots / 1440 * 10) / 10) + "x the default)")],
      ["Jobs tested per cycle:      ", fmt(tested) + " of " + fmt(q)],
      ["Never tested this cycle:    ", fmt(unseen)]
    ];
    var pre = $("term");
    while (pre.firstChild) pre.removeChild(pre.firstChild);
    rows.forEach(function (r, i) {
      var l = document.createElement("span"); l.className = (i === 0 && !covered) || (i === 3 && unseen > 0) ? "hd" : ""; l.textContent = r[0] + r[1] + (i < 3 ? "\n" : ""); pre.appendChild(l);
    });
    $("lesson").textContent = unseen > 0
      ? "By default backfill never reaches the 101st job in priority order, so lower-priority work deep in the queue is invisible to it."
      : "The whole queue fits inside the depth, so every pending job is tested each cycle.";
    IDS.forEach(function (id) {
      document.querySelectorAll("#" + id + " button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.v === S[id] ? "true" : "false"); });
    });
  }
  IDS.forEach(function (id) {
    document.querySelectorAll("#" + id + " button").forEach(function (b) {
      b.addEventListener("click", function () { S[id] = b.dataset.v; render(); });
    });
  });
  var X = { day: { bw: "1440", br: "60", qn: "100", bt: "100" }, wide: { bw: "10080", br: "60", qn: "100", bt: "100" }, both: { bw: "10080", br: "600", qn: "100", bt: "100" }, deep: { bw: "1440", br: "60", qn: "4000", bt: "100" } };
  document.querySelectorAll(".xcard").forEach(function (b) {
    b.addEventListener("click", function () {
      S = Object.assign({}, X[b.dataset.x]); render();
      document.querySelectorAll(".xcard").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    });
  });
  render();
})();
```
