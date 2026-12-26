# which-gcc.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/system-administration/first-week-on-a-cluster/labs/which-gcc.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/system-administration/first-week-on-a-cluster/labs/which-gcc.js)

</div>

```javascript
// Which gcc runs? A small model of Lmod for the four modules of the page.
(function () {
  "use strict";
  var $ = Lab.$, SYS = ["/usr/local/bin", "/usr/bin"], LOG = 7;
  var DIR = { "gcc/14.3": "/shared/apps/gcc/14.3/bin", "gcc/15.2": "/shared/apps/gcc/15.2/bin", "viewer/1.4": "/shared/apps/viewer/1.4/bin" };
  var OPS = ["load gcc/15.2", "load gcc/14.3", "load wavelib", "load viewer", "unload gcc", "unload wavelib", "unload viewer", "purge"];
  var st, log, words = "";

  function fresh() { return { mods: [], path: SYS.slice() }; }
  function drop(s, m) { s.mods = s.mods.filter(function (x) { return x !== m; }); s.path = s.path.filter(function (d) { return d !== DIR[m]; }); }
  function add(s, m) { drop(s, m); s.mods.push(m); if (DIR[m]) s.path.unshift(DIR[m]); }
  function gcc(s) { return s.mods.filter(function (m) { return m.indexOf("gcc/") === 0; })[0]; }
  // Returns what Lmod prints, or "".
  function run(s, op) {
    var p = op.split(" "), had, m;
    if (p[0] === "purge") { s.mods = []; s.path = SYS.slice(); return ""; }
    m = { gcc: gcc(s), wavelib: "wavelib/1.0", viewer: "viewer/1.4" }[p[1]] || p[1];
    if (p[0] === "unload") {
      if (!m || s.mods.indexOf(m) < 0) return "";
      if (m === "viewer/1.4") drop(s, "gcc/14.3"); // it takes along what it brought
      drop(s, m);
      return "";
    }
    had = gcc(s);
    var want = m === "viewer/1.4" ? "gcc/14.3" : m.indexOf("gcc/") === 0 ? m : null;
    if (want && had && had !== want) drop(s, had);          // one compiler at a time
    if (want) add(s, want);
    if (want !== m) add(s, m);
    return want && had && had !== want ? had + " => " + want : "";
  }
  if (typeof module !== "undefined") module.exports = { fresh: fresh, run: run, OPS: OPS };
  if (typeof document === "undefined") return;

  var PRE = {
    trap: [["load gcc/15.2", "load wavelib", "load viewer", "unload viewer"], "She closed the viewer, and her compiler left with it. Nothing on the screen says so. One command brings GCC 15.2 back: which?"],
    fresh: [[], "A new terminal starts with the system's list. Whatever you loaded this morning lives in another window."],
    load: [["load gcc/15.2"], "One folder more, at the front. That is all a compiler module does."],
    last: [["load viewer", "load gcc/15.2"], "Now the viewer has lost its GCC 14.3. It still starts, but it was built with another compiler. Swapping is quiet in both directions."],
    purge: [["load viewer", "purge", "load gcc/15.2", "load wavelib"], "Start from nothing, then name everything. It doesn't matter any more what was loaded before, so this is the version for a job script."]
  };
  function type(op) { var said = run(st, op); log.push([op, said]); }
  function draw(key) {
    var g = gcc(st), v = g ? g.split("/")[1] : "13.4", win = false;
    document.querySelectorAll("#pre .chip").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.k === key)); });
    if (key) words = PRE[key][1];
    $("say").textContent = words;
    var t = $("term"); t.textContent = "";
    if (!log.length) t.textContent = "$ ";
    log.slice(-LOG).forEach(function (l) {
      t.appendChild(document.createTextNode("$ module " + l[0] + "\n"));
      if (l[1]) { var h = document.createElement("span"); h.className = "hot"; h.textContent = "  reloaded with a version change: " + l[1] + "\n"; t.appendChild(h); }
    });
    $("big").textContent = "gcc " + v;
    $("why").textContent = g ? "Found in the module's folder, before the search ever reaches /usr/bin." : "No compiler module is loaded, so the search walks on to the system's own gcc.";
    var ol = $("path"); ol.textContent = "";
    st.path.forEach(function (d, i) {
      var has = d === "/usr/bin" ? "13.4" : (/gcc\/([\d.]+)/.exec(d) || [])[1], li = document.createElement("li"), n = document.createElement("span"), b = document.createElement("b"), e = document.createElement("i");
      n.textContent = i + 1; b.textContent = d;
      e.textContent = !has ? (win ? "never reached" : "no gcc here") : win ? "gcc " + has + ", never reached" : "gcc " + has + " runs";
      li.className = has && !win ? "win" : win ? "late" : ""; if (has) win = true;
      li.appendChild(n); li.appendChild(b); li.appendChild(e); ol.appendChild(li);
    });
    var lib = st.mods.indexOf("wavelib/1.0") >= 0;
    $("wave").textContent = lib ? "Yes" : "No: libwave.so not found"; $("m-wave").classList.toggle("warn", !lib);
    $("mods").textContent = st.mods.length ? st.mods.join(", ") : "none";
    $("ari").textContent = !lib && g === "gcc/15.2" ? "The right compiler, and the program still won't start. Finding a program and finding its library are two separate searches." : g === "gcc/15.2" ? "Good. Now write these modules into the job script, so that you never have to rebuild this by hand." : "Not sure what you're standing on? module list, then which gcc. Two seconds, no guessing.";
  }
  function preset(k) { st = fresh(); log = []; PRE[k][0].forEach(type); draw(k); }
  OPS.forEach(function (op) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = "module " + op;
    b.addEventListener("click", function () { type(op); words = "Your turn. Try to end on GCC 15.2 with ./wave running."; draw(null); });
    $("ops").appendChild(b);
  });
  document.querySelectorAll("#pre .chip").forEach(function (b) { b.addEventListener("click", function () { preset(b.dataset.k); }); });
  Lab.theme($("theme"));
  preset("trap");
})();
```
