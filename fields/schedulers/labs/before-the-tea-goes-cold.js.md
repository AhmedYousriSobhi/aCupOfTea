# before-the-tea-goes-cold.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/labs/before-the-tea-goes-cold.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/labs/before-the-tea-goes-cold.js)

</div>

```javascript
// The desk around the small cluster in tea-cluster.js: the cup, the terminal, Laila, Ari and the debrief.
(function () {
  "use strict";
  var $ = Lab.$, T = TeaCluster, PAUSE = "\u0000pause";
  Lab.theme($("theme"));

  /* ---------- words ---------- */
  var REPLY = {
    limit: "You asked for 3 days. This partition stops at 2.",
    dep: "It waits for job 12, and job 12 failed.",
    hold: "It is on hold. Your script asked for that.",
    full: "Nothing is wrong. You are first in line.",
    tmp: "cn004's disk was full of old files in /tmp.",
    ghost: "cn004's disk was full of a file nobody could see.",
    stuck: "cn004 was benched after a job refused to die."
  };
  var NAME = { limit: "3 days, 2 allowed", dep: "failed parent", hold: "on hold", full: "just a queue", tmp: "full /tmp", ghost: "ghost file", stuck: "kill task failed" };
  // what Ari asks when more than one cause is still possible: the question, then the command that answers it
  var ASK = {
    "squeue": "The scheduler already wrote down why. Far right column, the one nobody reads.",
    "sinfo": "What does the cluster think of its own nodes?",
    "sinfo -R": "Somebody put that node in the corner. Did they leave a note?",
    "cat train.sh": "What did she actually ask for? Not what she says she asked for.",
    "scontrol show job 14": "The whole record is one command away.",
    "sacct -u laila": "This job may have a past. Who came before it?",
    "ssh cn004 df -h /tmp": "How full is the disk under that folder? The folder itself may be innocent.",
    "ssh cn004 du -sh /tmp /var/log /var/spool/slurmd": "Everyone blames the folder in the error message. Weigh all three.",
    "ssh cn004 lsof +L1": "Can a file be gone and still be here?",
    "ssh cn004 ps -eo pid,user,stat,cmd": "Who is still home on that node?"
  };
  var NUDGE = {
    limit: "You know this one. Nothing on the cluster will ever change its mind, so the job has to get smaller.",
    dep: "You know this one. It is waiting for good news from a job that is dead. Let it go, then tell her what failed.",
    hold: "You know this one. It is not even in line. Let it in.",
    full: "You know this one, and you will not like it. Take your hands off the keyboard and tell her when.",
    tmp: "You know this one. The name of the folder says job 9: make sure squeue no longer knows it. Then clean, then bring the node back. The other order is a very short celebration.",
    ghost: "You know this one. Deleting is not enough while someone still holds the file open. Find the hand that holds it.",
    stuck: "You know this one. First make sure nothing is still stuck on the node. Then somebody has to say it may come back, because it will not do that by itself."
  };
  var LESSON = {
    limit: "PartitionTimeLimit never clears by itself. Slurm accepted the job and was happy to let it wait forever. Tell Laila it now stops after a day, so she can save her work on the way.",
    dep: "DependencyNeverSatisfied is final: the parent ended the wrong way. Cancelling is the small half of the job. The big half is telling Laila that job 12 exited with 3, because that is what she has to fix.",
    hold: "JobHeldUser means priority 0. The job is not considered at all, however empty the cluster is. It was one forgotten line in her own script.",
    full: "Resources means first in line, and squeue --start even gives a time. The skill here is leaving it alone. Every other fix takes a machine away from somebody.",
    tmp: "The message says SlurmdSpoolDir, but that folder held 3 MB. The disk under it was full: job 9 was long over, its scratch files were not. And a drained node stays drained after the disk is clean, until somebody resumes it.",
    ghost: "df said full, du found nothing. That gap is a deleted file that a process still holds open: here a forgotten tail\u00a0\u2011f. The space comes back when the process ends, not when the file does.",
    stuck: "The job was killed while it waited on storage, and Slurm gave up on it. The storage answered later, so the node was clean and still wearing the drain flag. Look with ps before you resume it."
  };

  var MUG = '<svg viewBox="0 0 120 104" aria-hidden="true"><path class="china" d="M22 30h70v24c0 21-14 36-35 36S22 75 22 54z"/><path class="handle" d="M92 38h7a12 12 0 0 1 0 26h-9" fill="none" stroke-width="7" stroke-linecap="round"/></svg>';
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function many(n, one) { return n + " " + one + (n === 1 ? "" : "s"); }

  /* ---------- the deck: the gentle ticket first, the other six shuffled ---------- */
  var rnd = Lab.rng(Date.now()), deck = T.CAUSES.slice(1);
  for (var i = deck.length - 1; i > 0; i--) { var k = Math.floor(rnd() * (i + 1)), t = deck[i]; deck[i] = deck[k]; deck[k] = t; }
  deck.unshift("limit");
  var at = 0, shelf = {}, W, log, past, back, pick, tried, sips, closed;

  /* ---------- the cup ---------- */
  function degrees() { return Math.round(22 + 60 * Math.exp(-W.min / 35)); }   // a mug cooling towards a 22 degree room
  function feel(d) { return d >= 70 ? "too hot to drink" : d >= 57 ? "just right" : d >= 46 ? "drink it now" : d >= 36 ? "lukewarm" : "cold, we have all been there"; }
  function cup() {
    var d = degrees();
    $("deg").textContent = d + "\u00b0"; $("feel").textContent = feel(d);
    $("clock").textContent = T.clock(W) + " \u00b7 " + W.min + " min in";
    $("steam").style.opacity = Math.max(0, Math.min(1, (d - 38) / 34));
    $("tea").style.y = Math.min(112, 66 + sips * 11) + "px";
    var hot = Math.max(0, Math.min(1, (d - 30) / 45));   // amber while hot, dull brown once it is cold
    $("tea").style.fill = "rgb(" + [130 + 72 * hot, 92 + 22 * hot, 66 - 26 * hot].map(Math.round).join(",") + ")";
    $("needle").style.left = Math.max(0, Math.min(100, (d - 22) / 0.6)) + "%";
    $("where").textContent = W.host; $("ps1").textContent = W.host + " #";
  }

  /* ---------- the terminal ---------- */
  function print(txt, cls) {
    var p = el("pre", cls, txt); $("out").appendChild(p);
    while ($("out").children.length > 200) $("out").removeChild($("out").firstChild);
    return p;
  }
  // an answer, line by line: column headings go quiet and Laila's own lines stand out
  function paper(txt) {
    var p = print("", "ans");
    txt.split("\n").forEach(function (l, n) {
      var head = /^(\s*JOBID|JobID|PARTITION|REASON|Filesystem|COMMAND|\s+PID|-{8})/.test(l);
      p.appendChild(el("span", head ? "hd" : /\blaila\b/.test(l) && !/^\s+(UserId|Command)/.test(l) ? "her" : "", (n ? "\n" : "") + l));
    });
  }
  function run(line) {
    line = line.trim(); if (!line || closed) return;
    past.push(line); back = past.length;
    if (line === "clear") { $("out").textContent = ""; return; }
    var typed = print(W.host + " # " + line, "in"), r = T.run(W, line);
    if (r.out && r.kind === "look" && !r.err) paper(r.out);
    else if (r.out) print(r.out, r.kind === "none" ? "say" : r.err ? "err" : "");
    else print(r.kind === "wait" ? "(you drink some tea. nobody dies.)" : r.kind === "change" ? "(done, and it says nothing. That is how it says yes.)" : "(nothing)", "say");
    log.push({ line: line, kind: r.kind, min: r.min });
    if (r.kind === "wait") sips++;
    // show the command and the start of its answer; the far right of a wide table stays one scroll away, as in real life
    $("out").scrollTop = typed.offsetHeight + r.out.split("\n").length * 20 > $("out").clientHeight ? typed.offsetTop - $("out").offsetTop : $("out").scrollHeight;
    $("out").scrollLeft = 0;
    cup(); marks();
  }
  function submit() { var v = $("cmd").value; $("cmd").value = ""; run(v); }
  $("go").addEventListener("click", submit);
  $("cmd").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); submit(); }
    else if (e.key === "ArrowUp" && past.length) { e.preventDefault(); back = Math.max(0, back - 1); this.value = past[back]; }
    else if (e.key === "ArrowDown" && past.length) { e.preventDefault(); back = Math.min(past.length, back + 1); this.value = past[back] || ""; }
  });

  /* ---------- the tray ---------- */
  function chip(box, label, fn) { var b = el("button", "chip", label); b.type = "button"; b.addEventListener("click", fn); $(box).appendChild(b); return b; }
  var PRICE = { "t-slurm": "runs at once, 1 minute", "t-node": "runs at once, 1 minute", "t-fix": "fills the line, you press Run, 2 minutes" };
  function drawer(id) {
    document.querySelectorAll("[data-tab]").forEach(function (b) { var on = b.dataset.tab === id; b.setAttribute("aria-pressed", on ? "true" : "false"); $(b.dataset.tab).hidden = !on; });
    $("price").textContent = PRICE[id];
  }
  document.querySelectorAll("[data-tab]").forEach(function (b) { b.addEventListener("click", function () { drawer(b.dataset.tab); }); });
  T.LOOKS.forEach(function (l) {
    var node = l.indexOf("ssh ") === 0;
    chip(node ? "t-node" : "t-slurm", l, function () { run(node && W.host !== "teapot" ? l.replace("ssh cn004 ", "") : l); }).dataset.line = l;
  });
  ["scontrol update jobid=14 timelimit=", "scontrol release 14", "scancel ", "sbatch train.sh", "scontrol update nodename=cn004 state=resume", "ssh cn004 rm -rf /tmp/", "ssh cn004 kill "].forEach(function (l) {
    chip("t-fix", /[= /]$/.test(l) ? l.trim() + "\u2026" : l, function () {
      if (closed) return;
      $("cmd").value = W.host !== "teapot" ? l.replace("ssh cn004 ", "") : l; $("cmd").focus();
    });
  });
  function marks() {
    document.querySelectorAll("[data-line]").forEach(function (b) {
      var l = b.dataset.line; b.classList.toggle("used", past.indexOf(l) >= 0 || past.indexOf(l.replace("ssh cn004 ", "")) >= 0);
    });
  }
  $("sip").addEventListener("click", function () { run("sleep 600"); });

  /* ---------- Ari ---------- */
  function lines() { return log.map(function (x) { return x.line; }); }
  function alive() { var s = log.length ? T.suspects(W.cause, lines()) : []; return s.length ? s[s.length - 1] : T.CAUSES; }
  $("ari").addEventListener("click", function () {
    if (closed) return;
    var left = alive(), v = T.verdict(W), said, j = W.jobs.filter(function (x) { return x.user === "laila" && x.state === "PD"; })[0];
    if (left.length > 1) {
      var l = T.bestLook(left, lines());
      said = (ASK[l] || "One more look.") + " (" + l + ")";
    } else if (v.done && W.cause !== "full") said = "It is fixed. Tell Laila, and drink that.";
    else if (j && /^launch failed/.test(j.held || "") && !v.drained) said = "Job " + j.id + " still remembers the bad launch. On the test cluster behind the spool page, releasing it ended the same way again. Cancel it and submit a fresh one: scancel " + j.id + ", then sbatch train.sh.";
    else {
      var asked = log.some(function (x) { return x.told; }), todo = T.FIX[W.cause].filter(function (f) { return lines().indexOf(f) < 0; })[0];
      said = NUDGE[W.cause] + (asked && todo ? " (" + todo + ")" : "");
    }
    T.pause(W, 2); log.push({ line: PAUSE, kind: "ari", min: 2, told: left.length === 1 });
    $("ari-says").textContent = said; cup();
  });

  /* ---------- Laila ---------- */
  T.CAUSES.forEach(function (c) {
    var b = chip("replies", REPLY[c], function () { if (closed) return; pick = c; paint(); }); b.dataset.c = c;
  });
  function paint() {
    document.querySelectorAll("#replies .chip").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.c === pick ? "true" : "false"); b.classList.toggle("tried", !!tried[b.dataset.c]);
    });
  }
  function say(who, s) {
    var p = el("p", who === "Laila" ? "her" : "you"); p.appendChild(el("b", "", who)); p.appendChild(document.createTextNode(s));
    $("thread").appendChild(p); $("thread").scrollTop = $("thread").scrollHeight;
  }
  function laila(s) { say("Laila", s); }
  $("send").addEventListener("click", function () {
    if (closed) return;
    if (!pick) { laila("hello? is anyone there?"); return; }
    say("You", REPLY[pick]); T.pause(W, 1);
    var v = T.verdict(W), right = pick === W.cause, mine = W.jobs.filter(function (j) { return j.user === "laila" && j.state === "PD"; })[0];
    if ((right && (v.done || v.harmed.length)) || (v.done && v.running && W.cause !== "full")) { close(right ? "right" : "luck"); return; }
    if (right) {
      if (W.cause === "full") laila(!mine ? "ok, but then where did my job go?" : "ok, but you changed something about my job, didn't you?");
      else if (v.blind) laila("oh, it runs now! it is training on the data that job 12 never finished. is that good?");
      else if (v.drained) laila("ah, that explains it! and cn004 can take jobs again?");
      else if (mine) laila("ah, that explains it! it still says PD " + mine.reason + " though.");
      else laila("ah, that explains it! but where is my job now?");
    } else {
      tried[pick] = true; pick = null; paint();
      if (!mine) laila("are you sure? and where did my job go?");
      else laila(Object.keys(tried).length > 1 ? "that is what the other admin said, before you. any other ideas?" : "are you sure? that does not match what I see here.");
    }
    cup();
  });
  $("show").addEventListener("click", function () { if (!closed) close("shown"); });

  /* ---------- the debrief ---------- */
  function close(how) {
    closed = true;
    var c = W.cause, v = T.verdict(W), trail = T.suspects(c, lines()), d = degrees(), before = T.CAUSES.length, blind = [], rows = 0;
    var left = trail.length ? trail[trail.length - 1].length : before;
    $("trail").textContent = "";
    log.forEach(function (x, n) {
      var now = trail[n].length;
      if (x.kind === "change" && before > 1) blind.push({ line: x.line, n: before });
      if (x.kind !== "none") {
        rows++;
        var li = el("li", x.kind === "change" ? "touch" : ""), pips = el("span", "pips"), ari = x.kind === "ari";
        li.appendChild(ari ? el("span", "", "asked Ari") : el("code", "", x.line));
        pips.setAttribute("aria-hidden", "true");
        T.CAUSES.forEach(function (q) { var i = el("i", trail[n].indexOf(q) >= 0 ? "on" : ""); i.innerHTML = MUG; pips.appendChild(i); });
        li.appendChild(pips);
        li.appendChild(el("small", "", x.kind === "wait" ? "a sip of tea" : ari ? "2 minutes well spent" : x.kind === "change" ? (before > 1 ? "touched something while " + before + " causes still fitted" : "touched something") :
          now < before ? "from " + before + " possible causes to " + now : now === 1 ? "the cause was already clear" : "ruled nothing out"));
        $("trail").appendChild(li);
      }
      before = now;
    });
    if (!rows) $("trail").appendChild(el("li", "", "Not a single command."));

    var h, s, bob = v.harmed[0];
    if (how === "shown") { h = "It was this one"; s = REPLY[c] + " No shame in it. Pour a fresh cup and try the same ticket again, now that you know where to look." + (bob ? " (And " + bob.user + " is asking what happened to job " + bob.id + ".)" : ""); }
    else if (bob) { h = "It works, and " + bob.user + " would like a word"; s = "You cancelled job " + bob.id + (bob.ran ? ", which had been running for " + T.span(bob.ran) : "") + ". Laila is happy. That was never the only thing to get right."; }
    else if (how === "luck") { h = "Fixed, with the wrong story"; s = "The job runs, but you told her something else. The real one: " + REPLY[c] + " She will repeat your version to everyone."; }
    else if (v.moved) { h = "Right, and she lost her place"; s = "Nothing was wrong, but her job has a new number now and starts from the back of the line."; }
    else if (left > 1) { h = "Right, and lucky"; s = "When you answered, " + left + " causes still fitted everything you had seen. The next ticket may not be so kind."; }
    else if (v.again) { h = "Fixed, on the second try"; s = "The first resume put a node with a full disk back to work. It drained itself again and took the job down with it."; }
    else if (c === "full" && !v.touched) { h = "The hardest fix: none"; s = "You looked, you knew, and you left it alone."; }
    else { h = "Closed, and you knew why"; s = "Laila's job is " + (c === "dep" ? "out of the queue and she knows what to repair." : c === "full" && !v.running ? "still first in line." : "running."); }
    $("h-d").textContent = h;
    $("d-says").textContent = s + (how === "shown" ? "" : " The tea: " + d + "\u00b0, " + feel(d) + ".");
    var g = "";
    if (blind.length) g = "One to notice: \u201c" + blind[0].line + "\u201d came while " + blind[0].n + " causes were still possible. It may have helped. It was still a guess.";
    else if (c === "stuck" && how === "right" && !log.some(function (x) { return /\bps\b/.test(x.line); })) g = "One to notice: you brought cn004 back without looking at ps. The stuck process was gone, this time.";
    $("d-guess").textContent = g; $("d-guess").hidden = !g;

    $("fell").textContent = "";
    T.CAUSES.forEach(function (q) {
      if (q === c) return;
      var n = trail.findIndex(function (t) { return t.indexOf(q) < 0; }), li = el("li", n < 0 ? "open" : "", NAME[q] + " ");
      li.appendChild(n < 0 ? el("small", "", "still possible") : el("code", "", log[n].line)); $("fell").appendChild(li);
    });
    $("road").textContent = "";
    T.road(c).concat(T.FIX[c]).forEach(function (l) { var li = el("li"); li.appendChild(el("code", "", l)); $("road").appendChild(li); });
    if (c === "full") $("road").appendChild(el("li", "", "a sip, and nothing else"));
    $("lesson").textContent = LESSON[c];
    $("stamp").textContent = how === "shown" ? "try again" : bob ? "closed?" : left > 1 || how === "luck" ? "lucky" : "closed";
    if (how !== "shown" && !(c in shelf)) shelf[c] = d;
    var all = Object.keys(shelf).length === T.CAUSES.length;
    $("next").textContent = all ? "Start the deck again" : "Next ticket";
    drawShelf(); cup();
    $("answer").hidden = $("tray").hidden = $("line").hidden = $("ari-box").hidden = $("sip").hidden = true; $("debrief").hidden = false;
    $("h-d").focus({ preventScroll: true }); land($("debrief"));
  }
  function drawShelf() {
    $("shelf").textContent = "";
    T.CAUSES.map(function (c, n) { return deck[n]; }).forEach(function (c) {
      var li = el("li", c in shelf ? "full" : ""); li.innerHTML = MUG;   // a constant drawing, no reader text in it
      li.appendChild(el("b", "", c in shelf ? shelf[c] + "\u00b0" : "\u00a0")); li.appendChild(document.createTextNode(c in shelf ? NAME[c] : "not yet"));
      $("shelf").appendChild(li);
    });
    var n = Object.keys(shelf).length;
    $("shelf-says").textContent = n === T.CAUSES.length ? "full. Seven causes, one sentence. You can go home." : n ? n + " of 7 closed" : "one cup per closed ticket";
  }

  function pour() {
    W = T.world(deck[at]); log = []; past = []; back = 0; pick = null; tried = {}; sips = 0; closed = false;
    $("tno").textContent = at + 1; $("out").textContent = ""; $("cmd").value = "";
    print("Welcome to teapot, the machine on your desk. Four nodes, cn001 to cn004, one partition.\nType help if you are lost. Looking costs a minute of tea, touching costs two." + (window.innerWidth < 640 ? " Wide answers scroll sideways." : ""), "say");
    $("debrief").hidden = true; $("answer").hidden = $("tray").hidden = $("line").hidden = $("ari-box").hidden = $("sip").hidden = false;
    $("ari-says").textContent = "I am here if you get stuck. I talk slowly, mind your tea."; $("thread").textContent = ""; drawer("t-slurm");
    paint(); marks(); cup(); drawShelf();
  }
  // inside a page the frame changes its height when parts fold away: jump once that has settled, or the scroll stops half way
  function land(e) { setTimeout(function () { e.scrollIntoView({ block: "start", behavior: "instant" }); }, 150); }
  function top() { land($("scene")); }
  $("next").addEventListener("click", function () {
    if (Object.keys(shelf).length === deck.length) shelf = {}, at = 0;
    else do { at = (at + 1) % deck.length; } while (deck[at] in shelf);
    pour(); top();
  });
  $("again").addEventListener("click", function () { delete shelf[W.cause]; pour(); top(); });
  pour();
})();
```
