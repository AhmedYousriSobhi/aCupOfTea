# copies-or-threads.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/system-administration/first-week-on-a-cluster/labs/copies-or-threads.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/system-administration/first-week-on-a-cluster/labs/copies-or-threads.js)

</div>

```javascript
// Copies or threads? 13 real jobs: tasks, CPUs per task, threads, seconds until the last copy finished.
(function () {
  "use strict";
  var JOBS = { "1,1,1": 12.2, "1,2,2": 6.2, "1,4,4": 3.3, "1,8,8": 1.8, "2,1,1": 12.8, "2,2,2": 6.5, "2,4,4": 3.5, "4,1,1": 12.2, "4,2,2": 6.1, "8,1,1": 15.5, "1,2,8": 6.2, "1,8,1": 11.9, "1,8,2": 6.1 };
  var ONE = 12.2; // CPU seconds one answer needs
  if (typeof module !== "undefined") module.exports = JOBS;
  if (typeof document === "undefined") return;
  var $ = Lab.$, s = { tasks: 8, cpus: 1, thr: "same" };
  var PRE = {
    bad: [8, 1, "same", "Eight tasks. Eight CPUs busy, and the same number printed eight times. Now fix it without asking for a single CPU more."],
    good: [1, 8, "same", "The same eight CPUs under one copy. The work is shared, and one answer comes back."],
    one: [1, 1, "same", "The starting point: one copy, one CPU, about twelve seconds of work."],
    idle: [1, 8, "1", "Eight CPUs reserved, one used. Slurm doesn't tell you, and seven CPUs sit there with your name on them."],
    crowd: [1, 2, "8", "Eight threads on two CPUs take as long as two threads. Threads don't bring CPUs with them."],
    both: [2, 4, "same", "Two copies with four threads each. Right for programs that use MPI and threads together; for this one it's the answer, twice."]
  };
  function threads() { return s.thr === "same" ? s.cpus : +s.thr; }
  function key(t, c, h) { return t + "," + c + "," + h; }
  function press(id, v) { document.querySelectorAll("#" + id + " button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.k === String(v))); }); }
  function draw(pre) {
    var h = threads(), sec = JOBS[key(s.tasks, s.cpus, h)], n = s.tasks * s.cpus, busy = Math.min(h, s.cpus), held = n * sec, i;
    press("pre", pre || ""); press("tasks", s.tasks); press("cpus", s.cpus); press("thr", s.thr);
    document.querySelectorAll("#tasks button").forEach(function (b) { b.disabled = !JOBS[key(+b.dataset.k, s.cpus, s.cpus)]; });
    document.querySelectorAll("#cpus button").forEach(function (b) { b.disabled = !JOBS[key(s.tasks, +b.dataset.k, +b.dataset.k)]; });
    document.querySelectorAll("#thr button").forEach(function (b) { b.disabled = b.dataset.k !== "same" && !JOBS[key(s.tasks, s.cpus, +b.dataset.k)]; });
    $("say").textContent = pre ? PRE[pre][3] : "Your own job. Grey buttons are combinations that don't fit on eight CPUs, or that were not run.";
    $("big").textContent = s.tasks === 1 ? "1 answer in " + sec.toFixed(1) + " s" : "The same answer " + s.tasks + " times, in " + sec.toFixed(1) + " s";
    $("why").textContent = s.tasks > 1 ? s.tasks + " copies, and each one did all the work." : busy < s.cpus ? "One copy with " + h + (h > 1 ? " threads" : " thread") + " on " + s.cpus + " CPUs: " + (s.cpus - busy) + " of them had nothing to do." : h > s.cpus ? h + " threads taking turns on " + s.cpus + " CPUs." : s.cpus > 1 ? "One copy, and " + h + " threads that share the work." : "One copy, one thread, one CPU.";
    var box = $("node"), txt = []; box.textContent = "";
    for (i = 0; i < 8; i++) {
      var d = document.createElement("div"), c = Math.floor(i / s.cpus), on = i < n, use = on && i % s.cpus < busy;
      d.textContent = !on ? "free" : use ? "copy " + c : "idle";
      d.className = !on ? "" : use ? "on k" + (c % 2) : "idle"; txt.push("CPU " + i + " " + d.textContent); box.appendChild(d);
    }
    box.setAttribute("aria-label", "Eight CPUs: " + txt.join(", "));
    $("held").textContent = held.toFixed(0) + " CPU seconds";
    var part = Math.min(100, Math.round(100 * ONE / held)); $("need").textContent = part + "%"; $("m-w").classList.toggle("warn", part < 60);
    $("hint").textContent = "This request: " + s.tasks + " × " + s.cpus + " = " + n + " CPUs.";
    $("term").textContent = "#!/bin/bash\n#SBATCH --ntasks=" + s.tasks + "\n#SBATCH --cpus-per-task=" + s.cpus + "\n#SBATCH --time=00:05:00\nexport OMP_NUM_THREADS=" + (s.thr === "same" ? "$SLURM_CPUS_PER_TASK" : s.thr) + "\nsrun ./chains";
    $("ari").textContent = s.tasks > 1 ? "Count the answers first. More than one of the same means copies, and this program wanted threads." : part < 60 ? "You're paying for " + n + " CPUs. Ask for the ones you use, and somebody else's job starts today." : "One answer, and nearly every CPU second went into it. This is the shape you want.";
  }
  Object.keys(PRE).forEach(function (k) {
    document.querySelector('#pre [data-k="' + k + '"]').addEventListener("click", function () { s = { tasks: PRE[k][0], cpus: PRE[k][1], thr: PRE[k][2] }; draw(k); });
  });
  ["tasks", "cpus", "thr"].forEach(function (id) {
    document.querySelectorAll("#" + id + " button").forEach(function (b) {
      b.addEventListener("click", function () {
        s[id] = id === "thr" ? b.dataset.k : +b.dataset.k;
        if (!JOBS[key(s.tasks, s.cpus, threads())]) s.thr = "same";
        draw(null);
      });
    });
  });
  Lab.theme($("theme"));
  draw("bad");
})();
```
