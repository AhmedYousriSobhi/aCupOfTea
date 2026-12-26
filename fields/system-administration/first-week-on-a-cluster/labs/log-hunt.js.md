# log-hunt.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/system-administration/first-week-on-a-cluster/labs/log-hunt.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/system-administration/first-week-on-a-cluster/labs/log-hunt.js)

</div>

```javascript
// Find the nine: 200 logs and a pipe built from small commands, each one written out here.
(function () {
  "use strict";
  var runs = RUNS;                               // from log-hunt-data.js
  var pad = function (n) { return ("00" + n).slice(-3); }, byText = function (a, b) { return a < b ? -1 : a > b ? 1 : 0; };
  var FILES = runs.map(function (r, i) {
    var l = ["run " + pad(i + 1) + " on node0" + r[0], "reading input.dat"], k;
    for (k = 1; k <= r[1]; k++) { l.push("step " + k + " of 5, residual 1e-0" + k); if (r[2] >> k & 1) l.push("warning: 0 errors in halo check"); }
    if (r[3] === "o") l.push("finished in " + r[4] + " s");
    if (r[3] === "m") l.push("ERROR: cell " + r[4] + " has negative volume");
    if (r[3] === "d") l.push("ERROR: No space left on device");
    if (r[3] === "n") l.push("ERROR: residual is nan");
    return { name: "logs/run-" + pad(i + 1) + ".log", lines: l };
  });
  function pick(re, names, without) { // grep: lines, or file names with (-l) or without (-L) a match
    var out = [];
    FILES.forEach(function (f) {
      var hit = f.lines.filter(function (x) { return re.test(x); });
      if (!names) hit.forEach(function (x) { out.push(names === false ? f.name + ":" + x : x); });
      else if (!!hit.length !== !!without) out.push(f.name);
    });
    return out;
  }
  var SRC = [
    { k: "err", t: "grep -h ERROR logs/*.log", f: function () { return pick(/ERROR/, null); } },
    { k: "files", t: "grep -l ERROR logs/*.log", f: function () { return pick(/ERROR/, true); } },
    { k: "any", t: "grep -i error logs/*.log", f: function () { return pick(/error/i, false); } },
    { k: "done", t: "grep -l 'finished in' logs/*.log", f: function () { return pick(/finished in/, true); } },
    { k: "neither", t: "grep -LE 'finished in|ERROR' logs/*.log", f: function () { return pick(/finished in|ERROR/, true, true); } }
  ];
  var STEPS = [
    { k: "sed", t: "sed 's/[0-9][0-9]*/N/g'", f: function (a) { return a.map(function (x) { return x.replace(/[0-9]+/g, "N"); }); } },
    { k: "head", t: "xargs head -qn1", f: function (a) {
      var by = {}; FILES.forEach(function (f) { by[f.name] = f.lines[0]; });
      return a.every(function (x) { return by[x]; }) ? a.map(function (x) { return by[x]; }) : null; } },
    { k: "awk", t: "awk '{print $4}'", f: function (a) { return a.map(function (x) { return x.trim().split(/\s+/)[3] || ""; }); } },
    { k: "sort", t: "sort", f: function (a) { return a.slice().sort(byText); } },
    { k: "uniq", t: "uniq -c", f: function (a) {
      var o = []; a.forEach(function (x) { var l = o[o.length - 1]; if (l && l[1] === x) l[0]++; else o.push([1, x]); });
      return o.map(function (l) { return ("       " + l[0]).slice(-7) + " " + l[1]; }); } },
    { k: "sortn", t: "sort -rn", f: function (a) { var n = function (x) { return parseFloat(x) || 0; }; return a.slice().sort(function (x, y) { return n(y) - n(x) || byText(y, x); }); } },
    { k: "wc", t: "wc -l", f: function (a) { return [String(a.length)]; } }
  ];
  function run(src, on) {
    var a = SRC.filter(function (x) { return x.k === src; })[0].f();
    for (var i = 0; i < STEPS.length; i++) if (on.indexOf(STEPS[i].k) >= 0) { a = STEPS[i].f(a); if (!a) return null; }
    return a;
  }
  if (typeof module !== "undefined") module.exports = { FILES: FILES, SRC: SRC, STEPS: STEPS, run: run };
  if (typeof document === "undefined") return;

  var $ = Lab.$, src, on, MAX = 12;
  var PRE = {
    who: ["err", [], "Fourteen lines, one per unhappy run. Readable, for now.", "Fourteen shouted. Before you fix anything, count the finishes: 177 of 200. Fourteen doesn't cover the gap."],
    what: ["err", ["sed", "sort", "uniq", "sortn"], "Blur the numbers, group, count, biggest first: fourteen errors are three problems.", "Now take sort out, and see why nobody should."],
    nosort: ["err", ["sed", "uniq"], "The same lines without sort. \"No space\" turns up in several places, because uniq only looks at the line before.", "It looks like a proper answer, which is what makes it dangerous."],
    trust: ["any", ["wc"], "296 errors in 200 runs, most of which worked? Switch wc off and read what was matched.", "\"0 errors\" contains the word error. Look at the lines before you believe the number."],
    silent: ["neither", [], "Files with no ERROR and no finish. No search for errors would ever have found these.", "These nine are the reason to count finishes, not errors."],
    where: ["neither", ["head", "awk", "sort", "uniq"], "First line of each silent log, fourth word, counted: six on node03, three on node07.", "That's not a bug in the program. It's a mail to the admins, with two names in it."]
  };
  function button(box, o, cb) { var b = document.createElement("button"); b.type = "button"; b.textContent = o.t.replace(" logs/*.log", ""); b.dataset.k = o.k; b.addEventListener("click", cb); $(box).appendChild(b); }
  function draw(pre) {
    document.querySelectorAll("#pre .chip").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.k === pre)); });
    document.querySelectorAll("#src button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.k === src)); });
    document.querySelectorAll("#steps button").forEach(function (b) { b.setAttribute("aria-pressed", String(on.indexOf(b.dataset.k) >= 0)); });
    var parts = [SRC.filter(function (x) { return x.k === src; })[0].t].concat(STEPS.filter(function (x) { return on.indexOf(x.k) >= 0; }).map(function (x) { return x.t; }));
    $("cmd").textContent = "$ " + parts.join(" |\n    ");
    var a = run(src, on);
    $("out").textContent = !a ? "head: cannot open these: they are lines, not file names" : a.slice(0, MAX).join("\n");
    $("more").textContent = !a ? "Give head file names: start from a grep with -l or -L, and leave sed out." : a.length > MAX ? "... and " + (a.length - MAX) + " more lines." : a.length + (a.length === 1 ? " line." : " lines.");
    $("say").textContent = pre ? PRE[pre][2] : "Your own pipe. Switch steps on one at a time, and look each time.";
    $("ari").textContent = pre ? PRE[pre][3] : !a ? "Each step only understands what the step before hands it. Lines and file names are not the same thing." : on.indexOf("uniq") >= 0 && on.indexOf("sort") < 0 ? "uniq without sort: equal lines that aren't neighbours are counted separately." : src === "neither" ? "Searching for what isn't there. Keep this one." : "One command, one look. Then the next command.";
  }
  SRC.forEach(function (o) { button("src", o, function () { src = o.k; draw(null); }); });
  STEPS.forEach(function (o) { button("steps", o, function () { var i = on.indexOf(o.k); if (i < 0) on.push(o.k); else on.splice(i, 1); draw(null); }); });
  document.querySelectorAll("#pre .chip").forEach(function (b) { b.addEventListener("click", function () { src = PRE[b.dataset.k][0]; on = PRE[b.dataset.k][1].slice(); draw(b.dataset.k); }); });
  Lab.theme($("theme"));
  src = PRE.who[0]; on = []; draw("who");
})();
```
