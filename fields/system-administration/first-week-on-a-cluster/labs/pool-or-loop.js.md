# pool-or-loop.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/system-administration/first-week-on-a-cluster/labs/pool-or-loop.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/system-administration/first-week-on-a-cluster/labs/pool-or-loop.js)

</div>

```javascript
// Best of three runs, in seconds: work|kind|workers|tasks per message.
var T = {"tiny|loop|1|1":0.0034,
  "tiny|threads|1|1":0.6233,
  "tiny|processes|1|one":4.885,
  "tiny|processes|1|big":0.0276,
  "tiny|threads|2|1":0.5389,
  "tiny|processes|2|one":4.7664,
  "tiny|processes|2|big":0.0214,
  "tiny|threads|4|1":0.5736,
  "tiny|processes|4|one":4.7548,
  "tiny|processes|4|big":0.0229,
  "tiny|threads|8|1":0.5624,
  "tiny|processes|8|one":4.954,
  "tiny|processes|8|big":0.0266,
  "small|loop|1|1":0.4608,
  "small|threads|1|1":0.5565,
  "small|processes|1|one":0.9959,
  "small|processes|1|big":0.5167,
  "small|threads|2|1":0.5774,
  "small|processes|2|one":0.9226,
  "small|processes|2|big":0.2618,
  "small|threads|4|1":0.6992,
  "small|processes|4|one":0.9089,
  "small|processes|4|big":0.1351,
  "small|threads|8|1":0.6284,
  "small|processes|8|one":1.0053,
  "small|processes|8|big":0.0875,
  "medium|loop|1|1":0.5023,
  "medium|threads|1|1":0.5222,
  "medium|processes|1|one":0.5116,
  "medium|processes|1|big":0.4996,
  "medium|threads|2|1":0.489,
  "medium|processes|2|one":0.2969,
  "medium|processes|2|big":0.2624,
  "medium|threads|4|1":0.4995,
  "medium|processes|4|one":0.1559,
  "medium|processes|4|big":0.1521,
  "medium|threads|8|1":0.6104,
  "medium|processes|8|one":0.1058,
  "medium|processes|8|big":0.0912,
  "large|loop|1|1":0.7998,
  "large|threads|1|1":0.7293,
  "large|processes|1|one":0.8135,
  "large|processes|1|big":0.75,
  "large|threads|2|1":0.7205,
  "large|processes|2|one":0.3892,
  "large|processes|2|big":0.4658,
  "large|threads|4|1":0.7182,
  "large|processes|4|one":0.2196,
  "large|threads|8|1":0.905,
  "large|processes|8|one":0.1279,
  "wait|loop|1|1":1.6019,
  "wait|threads|1|1":1.6038,
  "wait|processes|1|one":1.614,
  "wait|processes|1|big":1.6135,
  "wait|threads|2|1":0.8016,
  "wait|processes|2|one":0.8158,
  "wait|processes|2|big":0.8106,
  "wait|threads|4|1":0.4018,
  "wait|processes|4|one":0.4165,
  "wait|threads|8|1":0.2009,
  "wait|processes|8|one":0.2117};
(function () {
  "use strict";
  if (typeof module !== "undefined") module.exports = T;
  if (typeof document === "undefined") return;
  var $ = Lab.$, s = { work: "tiny", kind: "processes", n: 8, chunk: "one" };
  var WORK = { tiny: ["weekday, range(100_000)", 100000], small: ["small_sum, items", 20000], medium: ["medium_sum, items", 1000], large: ["big_sum, items", 16], wait: ["wait, items", 16] };
  var PRE = {
    post: ["tiny", "processes", 8, "one", "100,000 tasks, 100,000 messages there and as many back. Almost nothing you see here is work."],
    chunk: ["tiny", "processes", 8, "big", "The same pool with 3,125 tasks in each message. Far better, and still behind the loop: the work is simply too small to share."],
    gil: ["large", "threads", 8, "one", "Sixteen big sums in pure Python, eight threads, one lock. They take turns."],
    proc: ["large", "processes", 8, "one", "The same sixteen sums. Eight processes, eight locks, and every core has something to do."],
    wait: ["wait", "threads", 8, "one", "Nobody computes here, everybody waits. A waiting thread lets go of the lock, so the waits overlap."]
  };
  function big() { return Math.max(1, Math.floor(WORK[s.work][1] / (4 * s.n))); }
  function press(id, v) { document.querySelectorAll("#" + id + " button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.k === String(v))); }); }
  function fmt(x) { return x < 0.01 ? x.toFixed(4) + " s" : x < 1 ? x.toFixed(3) + " s" : x.toFixed(2) + " s"; }
  function draw(pre) {
    var canChunk = s.kind === "processes" && big() > 1; if (!canChunk) s.chunk = "one";
    var loop = T[s.work + "|loop|1|1"], pool = T[s.work + "|" + s.kind + "|" + s.n + "|" + (s.kind === "threads" ? "1" : s.chunk)], r = loop / pool, top = Math.max(loop, pool);
    press("pre", pre || ""); press("work", s.work); press("kind", s.kind); press("n", s.n); press("chunk", s.chunk);
    document.querySelector('#chunk [data-k="big"]').disabled = !canChunk;
    $("say").textContent = pre ? PRE[pre][4] : "Your own race. Guess who wins before you look at the bars.";
    var x = r >= 1 ? r : 1 / r, near = x < 1.25, f = x >= 100 ? Math.round(x / 10) * 10 : x >= 10 ? Math.round(x) : x.toFixed(1);
    $("big").textContent = near ? "No real difference" : "The pool is " + Number(f).toLocaleString("en-US") + "× " + (r > 1 ? "faster" : "slower");
    $("why").textContent = near ? "The clock barely notices the pool." : r > 1 ? "Worth it: the workers were busy at the same time." : "The loop had finished long before.";
    $("t-loop").textContent = fmt(loop); $("t-pool").textContent = fmt(pool);
    $("n-pool").textContent = s.n + " " + (s.n === 1 ? { threads: "thread", processes: "process" }[s.kind] : s.kind) + (s.chunk === "big" ? ", " + big().toLocaleString("en-US") + " tasks per message" : "");
    $("b-loop").style.width = Math.max(0.6, 100 * loop / top) + "%"; $("b-pool").style.width = Math.max(0.6, 100 * pool / top) + "%";
    $("hint").textContent = s.kind === "threads" ? "Threads share memory, so there are no messages to make bigger." : big() === 1 ? "Sixteen tasks for " + s.n + " workers: a chunk would be a single task anyway." : "A chunk here is " + big().toLocaleString("en-US") + " tasks.";
    $("term").textContent = "with " + (s.kind === "threads" ? "ThreadPoolExecutor" : "ProcessPoolExecutor") + "(" + s.n + ") as pool:\n    list(pool.map(" + WORK[s.work][0] + (s.chunk === "big" ? ",\n                  chunksize=" + big() : "") + "))";
    $("ari").textContent = s.work === "wait" ? "Waiting is the one job where eight threads really are eight times as good." : s.kind === "threads" ? "Pure Python that computes, in threads: the lock lets one of them run at a time." : s.work === "tiny" ? "If the work is smaller than the message, no number of workers will save it. Leave it in the loop." : s.chunk === "one" && canChunk && s.work === "small" ? "Each of these takes less time than sending it. Try a chunk." : "Each task is worth sending. Now see how much the last four workers add.";
  }
  Object.keys(PRE).forEach(function (k) {
    document.querySelector('#pre [data-k="' + k + '"]').addEventListener("click", function () { var p = PRE[k]; s = { work: p[0], kind: p[1], n: p[2], chunk: p[3] }; draw(k); });
  });
  ["work", "kind", "n", "chunk"].forEach(function (id) {
    document.querySelectorAll("#" + id + " button").forEach(function (b) { b.addEventListener("click", function () { s[id] = id === "n" ? +b.dataset.k : b.dataset.k; draw(null); }); });
  });
  Lab.theme($("theme"));
  draw("post");
})();
```
