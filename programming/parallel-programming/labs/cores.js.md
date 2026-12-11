# cores.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/labs/cores.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/labs/cores.js)

</div>

```javascript
// Cores lab: threads placed on the laptop's 8 cores (CPU n and n + 8 share core n).
// Measured runs of tlp.c are shown as measured; other settings use a labelled model (see "What this assumes").
(function () {
  "use strict";
  var $ = Lab.$, CORES = 8;
  var CLOCK = { 1: 4.51, 2: 4.38, 4: 4.11, 8: 4.01 };           // GHz implied by the measured spread runs
  var TRIAD = { 1: 18.0, 2: 20.9, 4: 18.8, 8: 16.1 };           // GB/s measured, spread runs
  var GF = { "1s": 72.2, "2s": 140.2, "4s": 263.1, "8s": 512.8, "16s": 498.1, "8p": 258.5 }; // GFLOP/s measured
  var st = { t: 8, pk: 0 };

  function interp(tab, x) {
    var ks = Object.keys(tab).map(Number).sort(function (a, b) { return a - b; });
    for (var i = 0; i < ks.length - 1; i++) {
      if (x >= ks[i] && x <= ks[i + 1]) return tab[ks[i]] + (tab[ks[i + 1]] - tab[ks[i]]) * (x - ks[i]) / (ks[i + 1] - ks[i]);
    }
    return tab[ks[ks.length - 1]];
  }
  // Which CPU each thread runs on.
  function place(t, pk) {
    var cpus = [], i;
    if (pk) { for (i = 0; i < t; i++) cpus.push(Math.floor(i / 2) + (i % 2) * CORES); }
    else {
      var first = Math.min(t, CORES);
      for (i = 0; i < first; i++) cpus.push(Math.floor(i * CORES / first));
      for (i = CORES; i < t; i++) cpus.push(i); // CPU i is the second thread of core i - 8
    }
    return cpus;
  }
  function model(s) {
    var cpus = place(s.t, s.pk), used = {};
    cpus.forEach(function (c) { used[c % CORES] = true; });
    var busy = Object.keys(used).length;
    var key = s.t + (s.pk && s.t > 1 ? "p" : "s");
    if (s.t === 1 || s.t === 16) key = s.t + "s"; // same placement either way
    var gfM = GF[key] !== undefined, bwM = !s.pk && s.t <= CORES && TRIAD[s.t] !== undefined;
    var gf = gfM ? GF[key] : 16 * busy * interp(CLOCK, busy);
    var bw = bwM ? TRIAD[s.t] : interp(TRIAD, busy);
    if (s.pk && s.t === 1) { bw = TRIAD[1]; bwM = true; }
    return { cpus: cpus, busy: busy, gf: gf, gfM: gfM, bw: bw, bwM: bwM, tgf: bw * 2 / 24 };
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function tag(measured) { return measured ? " (measured)" : " (model)"; }

  var tIn = Lab.slider("t", function (v) { return String(v); }, function () { pressChip(null); draw(); });

  function draw() {
    st.t = tIn();
    var m = model(st), i;
    document.querySelectorAll("#pack button").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-v") === st.pk)); });
    $("gf").firstChild.nodeValue = Math.round(m.gf).toString();
    $("gf-src").textContent = "GFLOP/s of arithmetic" + tag(m.gfM);
    $("thr").textContent = String(st.t);
    $("busy").textContent = m.busy + " of 8";
    $("bw").textContent = m.bw.toFixed(1) + tag(m.bwM);
    $("tgf").textContent = m.tgf.toFixed(1) + " GFLOP/s";
    $("says").textContent = m.busy < Math.min(st.t, CORES)
      ? "The thread count says " + st.t + ", the cores say " + m.busy + ": two threads on one core share its two FMA units."
      : st.t > CORES ? "More threads than cores: the extra threads share units that are already busy."
      : "Every thread has a core of its own. Arithmetic follows the cores; the memory triad does not.";

    var box = $("cores"); box.textContent = "";
    var on = {}; m.cpus.forEach(function (c) { on[c] = true; });
    for (i = 0; i < CORES; i++) {
      var c = el("div", "corebox" + (on[i] || on[i + CORES] ? " busy" : ""));
      c.appendChild(el("b", "", "Core " + i));
      var row = el("div", "cpus");
      row.appendChild(el("div", "cpu" + (on[i] ? " on" : ""), "cpu " + i));
      row.appendChild(el("div", "cpu" + (on[i + CORES] ? " on" : ""), "cpu " + (i + CORES)));
      c.appendChild(row); box.appendChild(c);
    }
    box.setAttribute("aria-label", st.t + " threads on " + m.busy + " of 8 cores");
    var scale = 520;
    $("bar-gf").style.width = Math.min(100, 100 * m.gf / scale) + "%";
    $("bar-t").style.width = Math.min(100, 100 * m.tgf / scale) + "%";
    $("cap-gf").textContent = Math.round(m.gf) + " GFLOP/s";
    $("cap-t").textContent = m.tgf.toFixed(1) + " GFLOP/s (" + m.bw.toFixed(1) + " GB/s)";
    $("print").textContent = m.cpus.map(function (cpu, k) {
      return "thread " + k + (k < 10 ? " " : "") + " on cpu " + cpu + (cpu < 10 ? " " : "") + "  core " + (cpu % CORES);
    }).join("\n");
  }
  function pressChip(btn) {
    document.querySelectorAll("#presets .chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c === btn)); });
    $("notice-t").textContent = btn ? btn.getAttribute("data-n") : "Your own setting. Tags say which numbers were measured.";
  }
  document.querySelectorAll("#pack button").forEach(function (b) {
    b.addEventListener("click", function () { st.pk = +b.getAttribute("data-v"); pressChip(null); draw(); });
  });
  document.querySelectorAll("#presets .chip").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var t = $("t"); t.value = btn.getAttribute("data-t"); t._upd(); st.pk = +btn.getAttribute("data-pk");
      pressChip(btn); draw();
    });
  });
  Lab.theme($("theme"));
  pressChip(document.querySelector("#presets .chip")); draw();
})();
```
