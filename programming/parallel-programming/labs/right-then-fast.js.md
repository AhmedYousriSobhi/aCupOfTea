# right-then-fast.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/labs/right-then-fast.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/labs/right-then-fast.js)

</div>

```javascript
// "Right, then fast": every answer is looked up in tally-data.js, which record-tally.py wrote. Nothing is computed about speed
// here except medians and ratios of those recordings.
(function (g) {
  "use strict";
  var D = g.TALLY, TOTAL = { 1: 24000000, 2: 2000000 }, RIGHT = { 1: 8000000, 2: 148933 }, THREADS = [1, 2, 4, 8, 16];
  function key(c) { return "" + c.j + c.h + c.s + c.o + "-" + c.t; }
  function unkey(k) { return { j: +k[0], h: +k[1], s: +k[2], o: +k[3], t: +k.slice(5) }; }
  function median(k) { return D[k].r.map(function (r) { return r[1]; }).sort(function (a, b) { return a - b; })[2]; }
  function right(k) { return D[k].r.every(function (r) { return r[0] === RIGHT[k[0]]; }); }
  // the yardstick: the plain loop on one thread, same question, same flag
  function alone(c) { return median(key({ j: c.j, h: 0, s: 0, o: c.o, t: 1 })); }
  function all(j) { return Object.keys(D).filter(function (k) { return k[0] === String(j); }); }
  function record(j) { return all(j).filter(right).sort(function (a, b) { return median(a) - median(b); }); }

  // Each dare looks at the run just made (c, its key k) and at everything run before it (log: keys in order).
  var DARES = [
    { id: "sure", name: "Wrong, and very sure of itself", ask: "Get the same wrong answer three times in a row from one program.",
      why: function (c) { return c.s === 0 ? "With -O2 each thread reads the count once, counts in a register and writes it back once at the end. The last one to finish wins, so the wrong answer is one thread's share. Running it twice proves nothing." :
        "With this schedule each thread writes the count back once per piece, and here the same number survived three times in a row. Try static: there it happens every time. Either way, running it twice proves nothing."; },
      test: function (c, k, log, runs) { var l = runs.slice(-3); return l.length === 3 && l.every(function (r) { return r.k === k && r.n === l[0].n && r.n !== RIGHT[c.j]; }); } },
    { id: "wild", name: "Now make it look like a race", ask: "Get three different wrong answers from one program.",
      why: function (c) { return c.o === 0 ? "With -O0 the count is read and written for every single hit, so threads overwrite each other again and again, differently each time. It is the same bug. This one is only easier to notice." :
        "This schedule hands the numbers out in pieces, and even with -O2 each thread reads and writes the count once per piece. Many pieces, many chances to overwrite somebody. With static there is one piece each, and the answer looks steady."; },
      test: function (c, k, log, runs) { var l = runs.slice(-3); return l.length === 3 && l.every(function (r) { return r.k === k && r.n !== RIGHT[c.j]; }) && l[0].n !== l[1].n && l[1].n !== l[2].n && l[0].n !== l[2].n; } },
    { id: "slower", name: "Slower together", ask: "A right answer, on 8 threads or more, at least ten times slower than one thread alone.",
      why: function (c) { return c.h === 1 || c.h === 2 ? "The threads did not share the work, they queued for one counter. Protecting a line that runs millions of times costs more than the work around it." :
        "Nobody waits for the counter here. The numbers are handed out one at a time, and asking for the next one costs more than answering the question about it."; },
      test: function (c, k) { return right(k) && c.t >= 8 && median(k) > 10 * alone(c); } },
    { id: "free", name: "A lock that costs nothing", ask: "Use critical or atomic on 8 threads or more, and still be at least four times faster than one thread.",
      why: "The lock did not change. The question did: finding a prime takes so long that threads rarely meet at the counter. Ask how often the line runs, not whether locks are bad.",
      test: function (c, k) { return right(k) && c.t >= 8 && (c.h === 1 || c.h === 2) && alone(c) > 4 * median(k); } },
    { id: "gap", name: "Move the counters apart", ask: "Run mine[me] and then the version 64 bytes apart, with everything else equal, and find a case where the gap alone makes it at least twice as fast.",
      why: "The threads never touch the same number, but side by side the numbers share a 64-byte cache line, and only one core may write a line at a time. It is called false sharing, and the code looks perfectly innocent.",
      test: function (c, k, log) { if (c.h !== 3 && c.h !== 4) return false; var a = key({ j: c.j, h: 3, s: c.s, o: c.o, t: c.t }), b = key({ j: c.j, h: 4, s: c.s, o: c.o, t: c.t }); return log.indexOf(a) >= 0 && log.indexOf(b) >= 0 && median(a) >= 2 * median(b); } },
    { id: "top", name: "Among the ten fastest", ask: "Land a right answer in the ten fastest right programs, for both questions.",
      why: "One recipe is at the top of both lists: everyone keeps their own count, and guided deals large pieces first and small ones last. That costs an even loop almost nothing and rescues an uneven one. Do not read much into the exact order up there, the next recording would shuffle it.",
      test: function (c, k, log) { return [1, 2].every(function (j) { var top = record(j).slice(0, 10); return log.some(function (x) { return top.indexOf(x) >= 0; }); }); } }
  ];
  g.RightThenFast = { key: key, unkey: unkey, median: median, right: right, alone: alone, all: all, record: record, DARES: DARES, RIGHT: RIGHT };
  if (!g.document) return;

  /* ---------- the page ---------- */
  var $ = Lab.$, runs = [], log = [], turn = {}, done = {}, trusted = false, fog = false, now = null;
  Lab.theme($("theme"));
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ","); }
  function ms(x) { return (x < 10 ? x.toFixed(1) : num(Math.round(x))) + " ms"; }
  function times(x) { return x < 10 ? x.toFixed(1) : String(Math.round(x)); }
  function chosen() { return { j: +$("j").value, h: +$("h").value, s: +$("s").value, o: +$("o").value, t: +$("t").value }; }

  function code() {
    var c = chosen();
    $("n").textContent = num(TOTAL[c.j]);
    $("red").hidden = c.h !== 5;
    $("guard").hidden = c.h !== 1 && c.h !== 2; $("guard-t").textContent = c.h === 1 ? "critical" : "atomic";
    $("after").textContent = c.h === 3 ? "// then add up mine[0], mine[1], \u2026" : c.h === 4 ? "// then add up mine[0].n, mine[1].n, \u2026" : "";
    $("after").hidden = c.h !== 3 && c.h !== 4;
  }
  ["j", "h", "s", "o", "t"].forEach(function (id) { $(id).addEventListener("change", function () { code(); if (id === "j") map(); }); });

  $("run").addEventListener("click", function () {
    var c = chosen(), k = key(c), i = turn[k] || 0, r = D[k].r[i];
    turn[k] = (i + 1) % D[k].r.length;
    now = { c: c, k: k, n: r[0], ms: r[1] }; runs.push(now); if (log.indexOf(k) < 0) log.push(k);
    $("count").textContent = num(r[0]);
    $("ms").textContent = "in " + ms(r[1]) + (i ? ", recording " + (i + 1) + " of 5" : "");
    $("run").textContent = "Run it again";
    if (!trusted) { $("ask").hidden = false; $("verdict").hidden = $("whos-box").hidden = true; return; }
    judge("");
  });
  function answered(how) { trusted = true; $("ask").hidden = true; judge(how); $("verdict").scrollIntoView({ block: "nearest" }); }
  $("ship").addEventListener("click", function () { answered("ship"); });
  $("check").addEventListener("click", function () { answered("check"); });

  function judge(how) {
    var c = now.c, good = now.n === RIGHT[c.j], x = alone(c) / now.ms, v = $("verdict"), head, body, part = RIGHT[c.j] / now.n;
    head = good ? (how === "ship" ? "Shipped, and it was right." : "Right.") : how === "ship" ? "You shipped it. It was wrong." : how === "check" ? "Good instinct. It is wrong." : "Wrong.";
    if (!good) body = "One thread alone says " + num(RIGHT[c.j]) + "." + (part > 1.5 && Math.abs(part - Math.round(part)) < 1e-9 ? " This is exactly one part in " + Math.round(part) + "." : "");
    else if (c.t === 1) body = "One thread cannot get in its own way. This is " + (x > 1.15 || x < 0.87 ? (x > 1 ? times(x) + " times faster than" : times(1 / x) + " times slower than") : "about the same as") + " the plain loop on one thread.";
    else body = x >= 1.1 ? times(x) + " times faster than one thread alone." : x > 0.9 ? "And no faster than one thread alone." : times(1 / x) + " times slower than one thread alone.";
    v.textContent = ""; v.appendChild(el("b", "", head)); v.appendChild(document.createTextNode(body)); v.className = "verdict" + (good ? "" : " bad"); v.hidden = false;
    lanes(); map(); dares();
  }

  function lanes() {
    var b = D[now.k].b, whole = Math.max(median(now.k), Math.max.apply(null, b)), box = $("whos"), sum = b.reduce(function (a, x) { return a + x; }, 0), idle = 1 - sum / (whole * b.length);
    box.textContent = ""; box.classList.toggle("many", b.length > 8);
    b.forEach(function (x, i) {
      var l = el("div", "who"), t = el("span"), f = el("b"); l.appendChild(el("span", "", "t" + i)); t.appendChild(f); l.appendChild(t); box.appendChild(l);
      requestAnimationFrame(function () { requestAnimationFrame(function () { f.style.width = 100 * x / whole + "%"; }); });
    });
    $("whos-cap").textContent = b.length === 1 ? "The one thread, in the loop all the way" : "Time each thread spent in the loop" + (now.c.h === 1 || now.c.h === 2 ? ", waiting for the counter included. " : ". ") + (idle > 0.12 ? "Another " + Math.round(100 * idle) + "% was waiting for the slowest to finish." : "They finished at nearly the same time.");
    box.setAttribute("aria-label", b.map(function (x, i) { return "thread " + i + " in the loop " + ms(x); }).join(", ") + ", of " + ms(whole)); $("whos-box").hidden = false;
  }

  /* the map: time on a log axis, right answers in one band, wrong ones in the other; the dot's height inside a band only avoids overlap */
  var NS = "http://www.w3.org/2000/svg";
  function svg(tag, at, txt) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (txt !== undefined) e.textContent = txt; return e; }
  function map() {
    var j = +$("j").value, ks = all(j), W = Math.max(330, Math.min(860, $("map").clientWidth || 600)), top = 26, bandR = 118, bandW = 78, L = 8, Rr = 8, H = top + bandR + 10 + bandW + 40;
    var ts = ks.map(median), lo = Math.log10(Math.min.apply(null, ts)) - 0.06, hi = Math.log10(Math.max.apply(null, ts)) + 0.06;
    var X = function (t) { return L + 10 + (Math.log10(t) - lo) / (hi - lo) * (W - L - Rr - 20); }, s = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img" });
    var y2 = top + bandR + 10;
    s.appendChild(svg("rect", { "class": "band", x: L, y: top, width: W - L - Rr, height: bandR, rx: 10 })); s.appendChild(svg("rect", { "class": "band bad", x: L, y: y2, width: W - L - Rr, height: bandW, rx: 10 }));
    [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].forEach(function (t) {
      if (Math.log10(t) < lo || Math.log10(t) > hi) return; var first = /^1/.test(t);
      s.appendChild(svg("line", { "class": "tick", x1: X(t), x2: X(t), y1: y2 + bandW, y2: y2 + bandW + 6 }));
      if (first || W > 560) s.appendChild(svg("text", { x: X(t), y: y2 + bandW + 20, "text-anchor": "middle" }, t >= 1000 ? t / 1000 + " s" : t + " ms"));
    });
    var one = X(alone({ j: j, o: 1 }));
    s.appendChild(svg("line", { "class": "one", x1: one, x2: one, y1: top - 6, y2: y2 + bandW })); s.appendChild(svg("text", { x: one, y: 13, "text-anchor": one > W - 110 ? "end" : one < 110 ? "start" : "middle" }, "one thread, -O2"));
    var seen = ks.filter(function (k) { return log.indexOf(k) >= 0; }), put = { true: [], false: [] };
    function dot(k, cls) {
      var ok = right(k), x = X(median(k)), b = ok ? bandR : bandW, y0 = ok ? top : y2, row = 0, rows = Math.floor((b - 22) / 8.5), used = put[ok];
      while (row < rows - 1 && used.some(function (u) { return u.r === row && Math.abs(u.x - x) < 8; })) row++;
      used.push({ r: row, x: x });
      var d = svg("circle", { "class": "dot" + (ok ? "" : " bad") + cls, cx: x, cy: y0 + b - 8 - row * 8.5, r: /fog/.test(cls) ? 2.8 : 5 }); s.appendChild(d);
    }
    seen.forEach(function (k) { dot(k, now && k === now.k ? " now" : ""); });
    if (fog) ks.forEach(function (k) { if (seen.indexOf(k) < 0) dot(k, " fog"); });
    s.appendChild(svg("text", { "class": "name", x: L + 12, y: top + 18 }, "right")); s.appendChild(svg("text", { "class": "name", x: L + 12, y: y2 + 18 }, "wrong"));
    var bad = ks.filter(function (k) { return !right(k); }).length, rec = record(j), mine = seen.filter(right).sort(function (a, b2) { return median(a) - median(b2); })[0];
    s.setAttribute("aria-label", "Map of run times. You ran " + seen.length + " of " + ks.length + " programs for this question" + (mine ? ", the fastest right one in " + ms(median(mine)) : "") + ".");
    $("map").textContent = ""; $("map").appendChild(s);
    $("map-says").textContent = "For this question there are " + ks.length + ". " + (trusted ? bad + " of them are wrong, and the clock cannot tell you which. " : "") + "Further left is faster.";
    $("rank").textContent = mine ? "Your best right one: " + ms(median(mine)) + ", number " + (rec.indexOf(mine) + 1) + " of " + rec.length + "." : seen.length ? "Nothing right yet." : "";
  }
  $("fog").addEventListener("click", function () { fog = !fog; this.setAttribute("aria-pressed", String(fog)); this.textContent = fog ? "Hide them again" : "Show the ones you have not run"; map(); });

  function dares() {
    DARES.forEach(function (d) { if (now && !done[d.id] && d.test(now.c, now.k, log, runs)) done[d.id] = typeof d.why === "function" ? d.why(now.c) : d.why; });
    var box = $("dares"), n = 0; box.textContent = "";
    DARES.forEach(function (d) { var li = el("li", done[d.id] ? "done" : ""); li.appendChild(el("b", "", d.name)); li.appendChild(el("p", "", done[d.id] || d.ask)); box.appendChild(li); n += done[d.id] ? 1 : 0; });
    $("d-count").textContent = n === DARES.length ? "all of them. Go and drink something" : n ? n + " done" : "";
  }
  var w = 0; g.addEventListener("resize", function () { if ($("map").clientWidth !== w) { w = $("map").clientWidth; map(); } });
  code(); map(); dares();
})(typeof window !== "undefined" ? window : globalThis);
```
