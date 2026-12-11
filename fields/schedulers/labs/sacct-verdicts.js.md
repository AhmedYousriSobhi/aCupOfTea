# sacct-verdicts.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/labs/sacct-verdicts.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/labs/sacct-verdicts.js)

</div>

```javascript
(function () {
  "use strict";
  var $ = Lab.$, K = "44", guess = null, results = {}, demo = false, cmpOn = false;
  var ORDER = ["44", "45", "46", "47", "23", "55"];
  Lab.theme($("theme"));

  // Every line below is a tested sacct output from the page (Slurm 23.11.4), cut to a few columns.
  var HD3 = "JobID      State               ExitCode";
  var JOBS = {
    "44": { did: "The job ran sleep 2.", cause: "none", cols: HD3,
      full: ["44         COMPLETED           0:0", "44.batch   COMPLETED           0:0"], short: ["44         COMPLETED           0:0"], opt: "-X (job line only)",
      verdict: "COMPLETED 0:0", lesson: "The ordinary, happy ending: exit code 0 and no signal." },
    "45": { did: "The job ran exit 3.", cause: "code", cols: HD3,
      full: ["45         FAILED              3:0", "45.batch   FAILED              3:0"], short: ["45         FAILED              3:0"], opt: "-X (job line only)",
      verdict: "FAILED 3:0", lesson: "The script itself returned 3 and no signal was involved. The bug is in the script." },
    "46": { did: "The job ran kill -9 on itself.", cause: "code", also: "cluster", cols: HD3,
      full: ["46         FAILED              0:9", "46.batch   CANCELLED           0:9"], short: ["46         FAILED              0:9"], opt: "-X (job line only)",
      verdict: "FAILED 0:9", lesson: "Exit code 0, signal 9: something killed it with SIGKILL. The out-of-memory killer and an admin's kill -9 look the same here, so this line cannot say who. Both “the code” and “the cluster” are fair guesses." },
    "47": { did: "A user ran scancel on it while it slept.", cause: "person", cols: HD3,
      full: ["47         CANCELLED by 30033  0:0", "47.batch   CANCELLED           0:15"], short: ["47         CANCELLED by 30033  0:0"], opt: "-X (job line only)",
      verdict: "CANCELLED by 30033, 0:0", lesson: "A person, and 30033 is their user ID. The job line says 0:0 because nothing failed; the .batch step says 0:15 because scancel sends SIGTERM first. Different lines of one record tell different parts of the story." },
    "23": { did: "A 2-minute time limit, and the job ignored SIGTERM on purpose.", cause: "clock", cols: "JobID  State    Timelimit Elapsed  Exit",
      full: ["23     TIMEOUT  00:02:00  00:02:26 0:9"], short: null, opt: null,
      verdict: "TIMEOUT, 0:9", lesson: "TIMEOUT is unambiguous. Elapsed is 26 seconds over the limit because Slurm waits after SIGTERM before it kills. The job ignored SIGTERM, which is why the signal is 9. Job 46 (the kill -9 one) also ended 0:9, with a different State." },
    "55": { did: "A low-priority job that a high-priority job pushed out (QOS preemption), and it could be requeued.", cause: "cluster", cols: "JobID  QOS          State",
      full: ["55     low          PREEMPTED", "56     high_physics COMPLETED", "55     low          RUNNING"],
      short: ["56     high_physics COMPLETED", "55     low          RUNNING"], opt: "-D (every run)", optIsDup: true,
      verdict: "PREEMPTED, then RUNNING again", lesson: "Job 55 has two lives. Without -D you only see the latest run; with it, the first run reads PREEMPTED. The cluster, or really the QOS policy, ended it, not the job." }
  };
  var NAMES = { person: "A person", clock: "The clock", code: "The code", cluster: "The cluster", none: "Nothing: it finished" };

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }

  function term() {
    var J = JOBS[K], on = $("opt").checked, pre = $("term");
    while (pre.firstChild) pre.removeChild(pre.firstChild);
    pre.appendChild(el("span", "hd", J.cols + "\n"));
    var lines = !J.short ? J.full : (J.optIsDup ? (on ? J.full : J.short) : (on ? J.short : J.full));
    lines.forEach(function (ln, i) { pre.appendChild(el("span", "", ln + (i < lines.length - 1 ? "\n" : ""))); });
  }

  function render() {
    var J = JOBS[K];
    document.querySelectorAll("#seg button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.k === K ? "true" : "false"); });
    $("did").textContent = "What the test did: " + J.did;
    document.querySelectorAll("#answers .chip").forEach(function (b) {
      b.classList.remove("right", "wrong"); b.removeAttribute("aria-pressed");
      if (guess) {
        var ok = b.dataset.a === J.cause || b.dataset.a === J.also;
        if (b.dataset.a === guess) { b.setAttribute("aria-pressed", "true"); }
        if (ok) b.classList.add("right"); else if (b.dataset.a === guess) b.classList.add("wrong");
      }
    });
    $("reveal").hidden = !guess;
    if (!guess) return;
    var good = guess === J.cause || guess === J.also;
    if (!demo) results[K] = good;
    var n = Object.keys(results).length, r = Object.keys(results).filter(function (k) { return results[k]; }).length;
    $("tally").textContent = n ? "Right on " + r + " of " + n + " case" + (n === 1 ? "" : "s") + " so far." : "";
    $("next").textContent = n >= ORDER.length ? "Start again" : "Next case";
    $("recap").textContent = "Job " + K + " \u00b7 " + J.did + (guess && !demo ? " You guessed: " + NAMES[guess].toLowerCase() + "." : "");
    $("verdict").textContent = demo ? "The cause: " + NAMES[J.cause].toLowerCase() + ". The record reads " + J.verdict + "." : (good ? "Right: " + NAMES[guess] : "Not quite: it was " + NAMES[J.cause].toLowerCase()) + ". The record reads " + J.verdict + ".";
    $("lesson").textContent = J.lesson;
    $("optrow").hidden = !J.opt;
    if (J.opt) $("optlabel").textContent = J.opt;
    term();
    $("cmp").hidden = !cmpOn;
    if (cmpOn) {
      var C = JOBS["46"], pre = $("term2");
      $("cmplabel").textContent = "For comparison: job 46 \u00b7 " + C.did;
      while (pre.firstChild) pre.removeChild(pre.firstChild);
      pre.appendChild(el("span", "hd", C.cols + "\n"));
      pre.appendChild(el("span", "", C.short[0]));
    }
  }

  function scrollToAnswer() { if (!document.documentElement.classList.contains("embed")) $("recap").scrollIntoView({ block: "nearest", behavior: "smooth" }); }
  $("next").addEventListener("click", function () {
    var n = Object.keys(results).length;
    if (n >= ORDER.length) results = {};
    var i = ORDER.indexOf(K), k = ORDER.filter(function (x) { return !(x in results); })[0] || ORDER[(i + 1) % ORDER.length];
    K = k; guess = null; demo = false; cmpOn = false; $("opt").checked = false; render();
    $("did").scrollIntoView({ block: "nearest" });
  });
  function pick(k) { K = k; guess = null; demo = false; cmpOn = false; $("opt").checked = false; render(); }

  document.querySelectorAll("#seg button").forEach(function (b) { b.addEventListener("click", function () { pick(b.dataset.k); }); });
  document.querySelectorAll("#answers .chip").forEach(function (b) { b.addEventListener("click", function () { guess = b.dataset.a; demo = false; cmpOn = false; $("opt").checked = false; render(); scrollToAnswer(); }); });
  $("opt").addEventListener("change", term);

  // Decoder: exit code : signal
  var sig = 0;
  function decode() {
    var rc = +$("rc").value; $("rc-v").textContent = String(rc); Lab.paint($("rc"));
    $("big").textContent = rc + ":" + sig;
    var t;
    if (sig === 9) t = "Stopped by signal 9 (SIGKILL): killed outright. The script's own return value is the first number. The out-of-memory killer and an admin's kill -9 look the same here.";
    else if (sig === 15) t = "Stopped by signal 15 (SIGTERM): asked to stop. scancel sends it first, which is why the scancel job (47) has a .batch step at 0:15.";
    else if (rc === 0) t = "Nothing failed: the script returned 0 and no signal stopped it.";
    else t = "No signal; the script itself returned " + rc + ". Read the script's own output: the bug is in the script.";
    $("dsay").textContent = t + " (State is a separate field: the scancel job's own line reads CANCELLED with 0:0.)";
  }
  $("rc").addEventListener("input", decode);
  document.querySelectorAll("#sig button").forEach(function (b) {
    b.addEventListener("click", function () {
      sig = +b.dataset.s;
      document.querySelectorAll("#sig button").forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); });
      decode();
    });
  });

  // Experiments
  document.querySelectorAll(".xcard").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.dataset.x; K = k; guess = JOBS[k].cause; demo = true; cmpOn = (k === "23"); $("opt").checked = (k === "55"); render();
      document.querySelectorAll(".xcard").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    });
  });

  decode(); render();
})();
```
