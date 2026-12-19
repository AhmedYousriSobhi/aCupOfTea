# one-core.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/labs/one-core.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/labs/one-core.js)

</div>

```javascript
// One-core lab: a cycle-by-cycle model of one core running additions.
// Each cycle: finished additions retire in order (up to 4), ready ones start on free units (oldest first),
// then up to 4 new ones are fetched while the reorder buffer holds fewer than 352. Addition i needs addition i - chains.
(function () {
  "use strict";
  var $ = Lab.$, WIDTH = 4, ROB = 352, DEMO = 16, LONG = 4096;
  var MEASURED = { 1: 0.886, 2: 0.442, 4: 0.223, 8: 0.117 }, CLOCK = 4.47; // ns per addition from ilp.c, sampled GHz

  function fresh(n, k, L, P) {
    var s = { n: n, k: k, L: L, P: P, c: 0, fetched: 0, retired: 0, started: 0, start: [], unit: [], hist: [], log: [] };
    for (var i = 0; i < n; i++) { s.start.push(-1); s.unit.push(-1); }
    return s;
  }
  function ready(s, i) { var d = i - s.k; return d < 0 || (s.start[d] >= 0 && s.c >= s.start[d] + s.L); }
  function tick(s, talk) {
    s.c++;
    var r = 0;
    while (r < WIDTH && s.retired < s.n && s.start[s.retired] >= 0 && s.c >= s.start[s.retired] + s.L) { s.retired++; r++; }
    var began = [];
    for (var i = s.retired; i < s.fetched && began.length < s.P; i++) {
      if (s.start[i] < 0 && ready(s, i)) { s.start[i] = s.c; s.unit[i] = began.length; began.push(i); s.started++; }
    }
    s.hist.push(began.length);
    var f = 0;
    while (f < WIDTH && s.fetched < s.n && s.fetched - s.retired < ROB) { s.fetched++; f++; }
    if (!talk) return;
    var say = [];
    if (r) say.push(r + " finished and retired in program order");
    if (began.length) say.push("started " + began.map(function (x) { return "#" + x; }).join(", ") + " on " + (began.length === 1 ? "a unit" : began.length + " units"));
    for (var j = s.retired; j < s.fetched; j++) {
      if (s.start[j] < 0 && !ready(s, j)) {
        var d = j - s.k;
        say.push("#" + j + " waits: it needs the result of #" + d + (s.start[d] >= 0 ? ", due at cycle " + (s.start[d] + s.L) : ", which has not started"));
        break;
      }
    }
    var idle = s.P - began.length;
    if (idle > 0 && s.fetched > 0 && s.retired < s.n) say.push(idle + (idle === 1 ? " unit sits" : " units sit") + " idle");
    if (f) say.push(f + " fetched in order");
    s.log = say;
  }
  function longRun(k, L, P) {
    var s = fresh(LONG, k, L, P);
    while (s.retired < s.n) tick(s, false);
    return { cpa: s.c / s.n, use: s.started / (s.P * s.c) };
  }

  var kIn = Lab.slider("k", function (v) { return String(v); }, changed);
  var lIn = Lab.slider("l", function (v) { return v + (v === 1 ? " cycle" : " cycles"); }, changed);
  var pIn = Lab.slider("p", function (v) { return String(v); }, changed);
  var chips = document.querySelectorAll("#presets .chip");
  var S, timer = null;

  function pressChip(btn) {
    chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c === btn)); });
    $("notice-t").textContent = btn ? btn.getAttribute("data-n") : "Your own setting. Step through it below.";
  }
  function changed(fromChip) {
    if (fromChip !== true) pressChip(null);
    var k = kIn(), L = lIn(), P = pIn(), res = longRun(k, L, P);
    $("cpa").firstChild.nodeValue = res.cpa.toFixed(2);
    $("bound").textContent = Math.max(L / k, 1 / P).toFixed(2);
    $("need").textContent = (L * P) + " chains" + (k >= L * P ? " (you have them)" : " (you have " + k + ")");
    $("use").textContent = (100 * res.use).toFixed(1) + "%";
    $("meas").textContent = (L === 4 && P === 2 && MEASURED[k]) ? (MEASURED[k] * CLOCK).toFixed(2) + " cycles" : "not measured";
    $("says").textContent = k >= L * P
      ? "Enough independent chains: every unit starts an addition every cycle, so the units are the limit."
      : "Too few chains: each addition waits " + L + " cycles for the one before it in its chain, and " + (L * P - k) + " more chains would fit.";
    restart();
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function state(i) {
    if (i >= S.fetched) return "";
    if (i < S.retired) return "done";
    return S.start[i] >= 0 ? "run" : "wait";
  }
  function draw() {
    var prog = $("prog"), i; prog.textContent = "";
    for (i = 0; i < S.n; i++) {
      var st = state(i), chip = el("div", "ins " + st);
      chip.setAttribute("role", "listitem");
      chip.title = "addsd x[" + i + "], %xmm" + (i % S.k);
      chip.appendChild(document.createTextNode("#" + i)); chip.appendChild(el("br")); chip.appendChild(document.createTextNode("xmm" + (i % S.k)));
      chip.setAttribute("aria-label", "addition " + i + " into xmm" + (i % S.k) + ": " + ({ "": "not fetched", wait: "waiting", run: "running", done: "retired" })[st]);
      prog.appendChild(chip);
    }
    var rob = $("rob"); rob.textContent = ""; var shown = 0, waiting = 0;
    for (i = S.retired; i < S.fetched; i++) {
      if (S.start[i] >= 0) continue;
      waiting++;
      if (shown < 6) { rob.appendChild(el("div", "ins " + (ready(S, i) ? "run" : "wait"), "#" + i + (ready(S, i) ? " ready to start" : " waits for #" + (i - S.k)))); shown++; }
    }
    if (waiting > shown) rob.appendChild(el("div", "empty", "+ " + (waiting - shown) + " more waiting"));
    if (!waiting) rob.appendChild(el("div", "empty", S.c ? "empty" : "empty: nothing fetched yet"));
    var units = $("units"); units.textContent = "";
    for (var u = 0; u < S.P; u++) {
      var row = el("div", "unit"), pipe = el("div", "pipe");
      row.appendChild(el("span", "", "Unit " + u));
      for (var a = 0; a < S.L; a++) {
        var who = -1;
        for (i = S.retired; i < S.fetched; i++) if (S.unit[i] === u && S.start[i] >= 0 && S.c - S.start[i] === a) who = i;
        var box = el("div", "stage" + (who >= 0 ? (a === S.L - 1 ? " out" : " on") : ""), who >= 0 ? "#" + who : "");
        pipe.appendChild(box);
      }
      row.appendChild(pipe); units.appendChild(row);
    }
    $("pipecap").textContent = S.L === 1 ? "1 cycle, then the result" : "cycle 1 → " + S.L + ", then the result";
    $("cyc").textContent = String(S.c);
    $("ret").textContent = S.retired + " of " + S.n;
    $("narr").textContent = S.c === 0 ? "Press Step. Each press is one clock cycle."
      : S.retired >= S.n ? "Done: " + S.n + " additions in " + S.c + " cycles. The first and last few cycles fill and drain the core; the long run above has no such edge."
      : "Cycle " + S.c + ": " + (S.log.length ? S.log.map(function (t) { return t.charAt(0).toUpperCase() + t.slice(1); }).join(". ") : "Nothing changes") + ".";
    var hist = $("hist"), cols = Math.max(DEMO, S.c); hist.textContent = "";
    hist.style.gridTemplateColumns = "repeat(" + cols + ", minmax(0, 1fr))";
    for (u = 0; u < S.P; u++) for (var c = 0; c < cols; c++) hist.appendChild(el("i", c < S.hist.length && S.hist[c] > u ? "on" : ""));
    $("hist-end").textContent = "cycle " + cols;
    hist.setAttribute("aria-label", S.started + " additions started in " + S.c + " cycles on " + S.P + " units");
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } $("play").textContent = "Play"; }
  function step() { if (S.retired >= S.n) { stop(); return; } tick(S, true); draw(); if (S.retired >= S.n) stop(); }
  function restart() { stop(); S = fresh(DEMO, kIn(), lIn(), pIn()); draw(); }

  $("step").addEventListener("click", function () { stop(); step(); });
  $("play").addEventListener("click", function () {
    if (timer) { stop(); return; }
    if (S.retired >= S.n) restart();
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer = setInterval(step, reduce ? 900 : 500); $("play").textContent = "Pause";
  });
  $("restart").addEventListener("click", restart);
  chips.forEach(function (btn) {
    btn.addEventListener("click", function () {
      ["k", "l", "p"].forEach(function (id) { var e = $(id); e.value = btn.getAttribute("data-" + id); e._upd(); });
      pressChip(btn); changed(true);
    });
  });
  Lab.theme($("theme"));
  pressChip(chips[0]); changed(true);
})();
```
