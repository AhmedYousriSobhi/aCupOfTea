# lanes.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/programming/parallel-programming/labs/lanes.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/programming/parallel-programming/labs/lanes.js)

</div>

```javascript
// Lanes lab: FLOPs per cycle of one core = FMA instructions started per cycle x doubles per instruction x 2.
// A 512-bit FMA either joins the two 256-bit units (the laptop's core) or runs on a full 512-bit unit of its own.
(function () {
  "use strict";
  var $ = Lab.$, CLOCK = 4.4;
  var MEASURED = { 64: 17.7, 128: 34.9, 256: 70.1, 512: 69.3 }; // GFLOP/s from peak.c on the laptop
  var st = { w: 256, u: 2, own: 0 };

  function model(s) {
    var lanes = s.w / 64;
    var ipc = (s.w <= 256 || s.own) ? s.u : s.u / 2;
    return { lanes: lanes, ipc: ipc, fpc: ipc * lanes * 2 };
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function unitBox(title, slots, used, letter, cls) {
    var box = el("div", "fu"); box.appendChild(el("h3", "", title));
    var reg = el("div", "reg");
    reg.style.gridTemplateColumns = "repeat(" + slots + ", minmax(0, 1fr))";
    for (var i = 0; i < slots; i++) reg.appendChild(el("div", "lane" + (i < used ? " on " + cls : ""), i < used ? letter : ""));
    box.appendChild(reg);
    return box;
  }
  function seg(id, val) { document.querySelectorAll("#" + id + " button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-v") === String(val))); }); }

  function draw() {
    var m = model(st), i;
    seg("width", st.w); seg("units", st.u); seg("own", st.own);
    $("own").parentNode && ($("own").hidden = st.w !== 512);
    $("own").previousElementSibling.hidden = st.w !== 512;
    $("fpc").firstChild.nodeValue = String(m.fpc);
    $("dpi").textContent = String(m.lanes);
    $("ipc").textContent = m.ipc === 0.5 ? "1 every 2 cycles" : String(m.ipc);
    $("gf").textContent = (m.fpc * CLOCK).toFixed(1) + " GFLOP/s";
    $("meas").textContent = (st.u === 2 && !st.own) ? MEASURED[st.w] + " GFLOP/s" : "not measured";
    $("says").textContent = m.fpc >= 16
      ? (st.w === 512 && !st.own ? "Twice the width, half the instructions per cycle: 512 bits gives the same 16 FLOPs as 256 on this core."
        : m.fpc > 16 ? "Full 512-bit units double the core: this is the design where AVX-512 pays." : "Both 256-bit units take a full instruction every cycle: this core's peak.")
      : "The core can do 16 FLOPs per cycle; this setting reaches " + m.fpc + ", " + Math.round(100 * m.fpc / 16) + "% of it.";

    var reg = $("reg"); reg.textContent = "";
    for (i = 0; i < 8; i++) reg.appendChild(el("div", "lane" + (i < m.lanes ? " on" : ""), "x" + i));
    reg.setAttribute("aria-label", m.lanes + " of 8 lanes used by one instruction");

    var fus = $("fus"); fus.textContent = "";
    if (st.w === 512 && !st.own) {
      fus.appendChild(unitBox("FMA units 0 + 1, joined: " + (st.u === 2 ? "one 512-bit FMA" : "one 512-bit FMA every 2 cycles"), 8, 8, "A", ""));
    } else {
      var width = st.own && st.w === 512 ? 8 : 4;
      for (i = 0; i < 2; i++) {
        var fed = i < st.u;
        fus.appendChild(unitBox("FMA unit " + i + " (" + width * 64 + " bits)" + (fed ? "" : ": nothing ready"), width, fed ? m.lanes : 0, i ? "B" : "A", i ? "b" : ""));
      }
    }
    var ipcTxt = m.ipc === 0.5 ? "1/2 instruction" : m.ipc + (m.ipc === 1 ? " instruction" : " instructions");
    $("math").textContent = ipcTxt + " × " + m.lanes + (m.lanes === 1 ? " double" : " doubles") + " × 2 FLOPs = " + m.fpc + " FLOPs per cycle";
  }

  function pressChip(btn) {
    document.querySelectorAll("#presets .chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c === btn)); });
    $("notice-t").textContent = btn ? btn.getAttribute("data-n") : "Your own setting.";
  }
  ["width", "units", "own"].forEach(function (id) {
    document.querySelectorAll("#" + id + " button").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = +b.getAttribute("data-v");
        if (id === "width") st.w = v; else if (id === "units") st.u = v; else st.own = v;
        pressChip(null); draw();
      });
    });
  });
  document.querySelectorAll("#presets .chip").forEach(function (btn) {
    btn.addEventListener("click", function () {
      st.w = +btn.getAttribute("data-w"); st.u = +btn.getAttribute("data-u"); st.own = +btn.getAttribute("data-own");
      pressChip(btn); draw();
    });
  });
  Lab.theme($("theme"));
  pressChip(document.querySelector("#presets .chip")); draw();
})();
```
