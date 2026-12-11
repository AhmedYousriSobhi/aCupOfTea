# preempt-fate.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/labs/preempt-fate.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/labs/preempt-fate.js)

</div>

```javascript
(function () {
  "use strict";
  var $ = Lab.$, S = { rq: "no", jr: "0", gt: "0", su: "off" };
  Lab.theme($("theme"));

  // Rows are the measured results on the page (Slurm 23.11.4): fate needs --requeue or JobRequeue=1;
  // the early GraceTime signal reaches srun steps, not the batch shell; --signal=B: reaches the shell at preemption only with send_user_signal.
  function result() {
    var back = S.rq === "yes" || S.jr === "1", g = +S.gt, shell, step, why;
    if (g === 0) {
      shell = "SIGCONT + SIGTERM at once";
      step = "SIGTERM (twice) + SIGCONT at once";
    } else {
      step = "SIGTERM + SIGCONT about 1 s after";
      shell = S.su === "on" ? "USR1 + SIGCONT about 1 s after" : "nothing until the grace window ends";
    }
    why = g === 0 ? "With GraceTime 0 there is no grace period: both listeners are told at once, then KillWait applies to a job that ignores SIGTERM."
      : (S.su === "on" ? "send_user_signal turns --signal=B:USR1@N into a real preemption warning for the batch shell. The step has its own, earlier SIGTERM."
        : "The early GraceTime signal goes to srun steps. Without send_user_signal the batch shell hears only the end of the window, and the USR1 you asked for never fires at preemption.");
    return { back: back, shell: shell, step: step, why: why };
  }

  function render() {
    var R = result();
    $("fate").textContent = R.back ? "Requeued" : "Cancelled";
    $("fatesay").textContent = R.back
      ? "The victim goes back in line. Requeue means the script starts again, so it must find its own checkpoint."
      : "Without --requeue and with JobRequeue=0, a REQUEUE preemption becomes a cancel: sacct shows PREEMPTED and no second run.";
    var pre = $("term");
    while (pre.firstChild) pre.removeChild(pre.firstChild);
    [["Early warning, batch shell:  ", R.shell], ["Early warning, srun step:    ", R.step], ["End of the window:           ", "everyone gets SIGCONT + SIGTERM, then SIGKILL after KillWait"]].forEach(function (r, i) {
      var l = document.createElement("span"); l.className = i === 2 ? "" : "hd"; l.textContent = r[0] + r[1] + (i < 2 ? "\n" : ""); pre.appendChild(l);
    });
    $("lesson").textContent = R.why;
    ["rq", "jr", "gt", "su"].forEach(function (id) {
      document.querySelectorAll("#" + id + " button").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.v === S[id] ? "true" : "false"); });
    });
  }

  ["rq", "jr", "gt", "su"].forEach(function (id) {
    document.querySelectorAll("#" + id + " button").forEach(function (b) {
      b.addEventListener("click", function () { S[id] = b.dataset.v; render(); });
    });
  });
  var X = { gone: { rq: "no", jr: "0", gt: "0", su: "off" }, quiet: { rq: "yes", jr: "0", gt: "30", su: "off" }, wake: { rq: "yes", jr: "0", gt: "30", su: "on" } };
  document.querySelectorAll(".xcard").forEach(function (b) {
    b.addEventListener("click", function () {
      S = Object.assign({}, X[b.dataset.x]); render();
      document.querySelectorAll(".xcard").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    });
  });
  render();
})();
```
