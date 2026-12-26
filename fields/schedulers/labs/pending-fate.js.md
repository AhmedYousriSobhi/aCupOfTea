# pending-fate.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/labs/pending-fate.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/labs/pending-fate.js)

</div>

```javascript
(function () {
  "use strict";
  var $ = Lab.$, K = "res", guess = null, results = {}, demo = false, cmpOn = false;
  var ORDER = ["res", "dep", "dns", "beg", "hold", "node", "ptl", "grp"];
  Lab.theme($("theme"));

  // Reasons, causes and fixes are the ones produced on purpose in the page's lab (Slurm 23.11.4).
  var HD = "ST  REASON";
  var JOBS = {
    res:  { did: "The partition was full when it was submitted, and this job is first in line.", fate: "itself", reason: "Resources",
      lesson: "Only the top job in a partition says Resources. It is waiting for nodes to free up. Wait; squeue --start gives an estimate." },
    dep:  { did: "Submitted with --dependency=afterok:12 while job 12 was still pending.", fate: "itself", reason: "Dependency",
      lesson: "It starts when job 12 succeeds. Wait." },
    dns:  { did: "Submitted with afterok on a job that exited 3.", fate: "never", reason: "DependencyNeverSatisfied",
      lesson: "The job it depends on ended the wrong way, so this one will never start. scancel it and resubmit." },
    beg:  { did: "Submitted with --begin=now+2hours.", fate: "itself", reason: "BeginTime",
      lesson: "It starts at that time. Do nothing, or move it earlier with scontrol update jobid=<id> starttime=now." },
    hold: { did: "Submitted with sbatch -H.", fate: "never", reason: "JobHeldUser",
      lesson: "A held job is not considered at all (priority 0 in our lab). It never starts until its owner runs scontrol release <id>." },
    node: { did: "Asked for -w cn004 while cn004 was drained.", fate: "depends", reason: "ReqNodeNotAvail, Unavailable nodes",
      lesson: "It starts only when the node returns. Drop the -w, or ask why it is drained: sinfo -R." },
    ptl:  { did: "Asked for 3 days on a partition whose limit is 2 days.", fate: "never", reason: "PartitionTimeLimit",
      lesson: "It will never start. Slurm accepts the job and lets it wait. Lower the time limit." },
    grp:  { did: "The account's GPU limit was already reached.", fate: "depends", reason: "AssocGrpGRES",
      lesson: "It starts when the account's other jobs end. Wait, or talk to your group." }
  };
  var NAMES = { itself: "Starts by itself", never: "Never starts alone", depends: "Depends on something else" };

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function fill(pre, k) { while (pre.firstChild) pre.removeChild(pre.firstChild); pre.appendChild(el("span", "hd", HD + "\n")); pre.appendChild(el("span", "", "PD  " + JOBS[k].reason)); }

  function render() {
    var J = JOBS[K];
    document.querySelectorAll("#seg button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.k === K ? "true" : "false"); });
    $("did").textContent = "What the user did: " + J.did;
    document.querySelectorAll("#answers .chip").forEach(function (b) {
      b.classList.remove("right", "wrong"); b.removeAttribute("aria-pressed");
      if (guess) {
        if (b.dataset.a === guess) b.setAttribute("aria-pressed", "true");
        if (b.dataset.a === J.fate) b.classList.add("right"); else if (b.dataset.a === guess) b.classList.add("wrong");
      }
    });
    $("reveal").hidden = !guess;
    if (!guess) return;
    var good = guess === J.fate;
    if (!demo) results[K] = good;
    var n = Object.keys(results).length, r = Object.keys(results).filter(function (k) { return results[k]; }).length;
    $("tally").textContent = n ? "Right on " + r + " of " + n + " case" + (n === 1 ? "" : "s") + " so far." : "";
    $("next").textContent = n >= ORDER.length ? "Start again" : "Next case";
    $("recap").textContent = J.did + (!demo ? " You guessed: " + NAMES[guess].toLowerCase() + "." : "");
    $("verdict").textContent = demo ? "Its fate: " + NAMES[J.fate].toLowerCase() + ". The reason reads " + J.reason + "." : (good ? "Right: " + NAMES[guess].toLowerCase() : "Not quite. Its fate: " + NAMES[J.fate].toLowerCase()) + ". The reason reads " + J.reason + ".";
    $("lesson").textContent = J.lesson;
    fill($("term"), K);
    $("cmp").hidden = !cmpOn;
    if (cmpOn) { $("cmplabel").textContent = "For comparison: " + JOBS.dep.did; fill($("term2"), "dep"); }
  }

  function scrollToAnswer() { if (!document.documentElement.classList.contains("embed")) $("recap").scrollIntoView({ block: "nearest", behavior: "smooth" }); }
  function pick(k) { K = k; guess = null; demo = false; cmpOn = false; render(); }
  $("next").addEventListener("click", function () {
    if (Object.keys(results).length >= ORDER.length) results = {};
    var i = ORDER.indexOf(K), k = ORDER.filter(function (x) { return !(x in results); })[0] || ORDER[(i + 1) % ORDER.length];
    pick(k); $("did").scrollIntoView({ block: "nearest" });
  });
  document.querySelectorAll("#seg button").forEach(function (b) { b.addEventListener("click", function () { pick(b.dataset.k); }); });
  document.querySelectorAll("#answers .chip").forEach(function (b) { b.addEventListener("click", function () { guess = b.dataset.a; demo = false; cmpOn = false; render(); scrollToAnswer(); }); });

  // Card 2: time limit against the partition's 2-day MaxTime
  var act = "lower";
  function ask() {
    var d = +$("td").value; $("td-v").textContent = d + (d === 1 ? " day" : " days"); Lab.paint($("td"));
    var over = d > 2, t;
    $("big").textContent = over ? "PartitionTimeLimit" : "Resources or Priority";
    if (act === "lower") t = over ? "Allowed: a pending job can be made smaller. At 1 day it fits the partition, so it moves to Priority and starts in its turn." : "Nothing to fix: the request already fits the 2-day partition.";
    else t = "Refused: Access/permission denied. Only an operator or admin can raise a limit, so a user cannot grow a job after it is queued.";
    $("dsay").textContent = (over ? "Asking for " + d + " days is over the 2-day MaxTime: the job is accepted and waits forever. " : "Asking for " + d + (d === 1 ? " day" : " days") + " fits: the job waits only for its turn. ") + t;
  }
  $("td").addEventListener("input", ask);
  document.querySelectorAll("#act button").forEach(function (b) {
    b.addEventListener("click", function () {
      act = b.dataset.s;
      document.querySelectorAll("#act button").forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); });
      ask();
    });
  });

  document.querySelectorAll(".xcard").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.dataset.x; K = k; guess = JOBS[k].fate; demo = true; cmpOn = (k === "dns"); render();
      document.querySelectorAll(".xcard").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    });
  });
  ask(); render();
})();
```
