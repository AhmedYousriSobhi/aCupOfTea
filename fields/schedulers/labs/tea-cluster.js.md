# tea-cluster.js

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/labs/tea-cluster.js)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/labs/tea-cluster.js)

</div>

```javascript
// The small cluster behind "Before the tea goes cold". No page code in here, so Node can run it too.
//
// One ticket ("my job is pending"), seven causes. TeaCluster.world(cause) builds a cluster with that cause hidden in it and
// TeaCluster.run(world, line) answers one command and changes the cluster when the command changes something.
// The seven clusters look the same until a command tells them apart. That is what makes the debrief honest: suspects()
// replays the reader's own commands in all seven, and a cause is still possible while its answers match word for word.
(function (g) {
  "use strict";

  var CAUSES = ["limit", "dep", "hold", "full", "tmp", "ghost", "stuck"];
  var T0 = Date.UTC(2026, 10, 17, 9, 0, 0);           // Tuesday morning, the ticket is on the screen
  var DAY = 86400, MAXTIME = 2 * DAY;
  var SPOOL = "SlurmdSpoolDir is full", KTF = "Kill task failed", NOTAVAIL = "ReqNodeNotAvail, May be reserved for other job";
  var RELAUNCH = "launch failed requeued held";       // what a job says after slurmd could not start it

  function two(n) { return (n < 10 ? "0" : "") + n; }
  function iso(ms) { return new Date(ms).toISOString().slice(0, 19); }
  function span(s) {                                  // seconds as Slurm prints them: 1-19:02:11
    var d = Math.floor(s / DAY), r = s % DAY;
    return (d ? d + "-" : "") + two(Math.floor(r / 3600)) + ":" + two(Math.floor(r % 3600 / 60)) + ":" + two(r % 60);
  }
  function short(s) { return s >= 3600 ? span(s).replace(/^0(\d:)/, "$1") : Math.floor(s / 60) + ":" + two(s % 60); }
  function limitSecs(t) {                             // the forms scontrol and sbatch accept; NaN when it is none of them
    var m = /^(\d+)-(\d+)(?::(\d+))?(?::(\d+))?$/.exec(t);
    if (m) return +m[1] * DAY + +m[2] * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
    if (/^\d+$/.test(t)) return +t * 60;
    m = /^(\d+):(\d+)(?::(\d+))?$/.exec(t);
    return m ? (m[3] === undefined ? +m[1] * 60 + +m[2] : +m[1] * 3600 + +m[2] * 60 + +m[3]) : NaN;
  }

  /* ---------- the cluster ---------- */
  function world(cause) {
    var drained = cause === "tmp" || cause === "ghost" || cause === "stuck";
    var w = { cause: cause, min: 0, host: "teapot", next: 16, harmed: [], seen: {}, jobs: [], touched: false };
    function job(id, name, user, state, more) {
      var j = { id: id, name: name, user: user, state: state, reason: "", limit: MAXTIME, node: "", began: 0, submit: T0 - 2 * DAY * 1000, prio: 4000, restarts: 0 };
      for (var k in more) j[k] = more[k];
      w.jobs.push(j); return j;
    }
    if (cause === "full") job(9, "sweep", "bob", "R", { node: "cn004", began: -(DAY + 68531) });
    job(10, "sweep", "bob", "R", { node: "cn001", began: -98412 });
    job(11, "fold", "carol", "R", { node: "cn002", began: -33127 });
    job(13, "render", "dave", "R", { node: "cn003", began: -30480 });
    job(14, "train", "laila", "PD", {
      submit: Date.UTC(2026, 10, 16, 10, 42, 7),
      limit: cause === "limit" ? 3 * DAY : DAY,
      held: cause === "hold" ? "JobHeldUser" : "",
      dep: cause === "dep" ? "afterok:12(failed)" : "",
      pin: drained ? "cn004" : "", prio: 4200
    });
    if (cause === "full") job(15, "post", "dave", "PD", { prio: 3100, submit: Date.UTC(2026, 10, 16, 15, 5, 40) });
    w.drain = drained ? { why: cause === "stuck" ? KTF : SPOOL, at: "2026-11-17T03:12:09" } : null;
    w.junk = cause === "tmp" ? 108 : 0;               // GB of old files in cn004:/tmp
    w.ghost = cause === "ghost" ? 108 : 0;            // GB of a deleted file that a process still holds open
    settle(w);
    return w;
  }
  function find(w, id) { return w.jobs.filter(function (j) { return String(j.id) === String(id); })[0]; }
  function live(j) { return j.state === "R" || j.state === "PD"; }
  function diskFull(w) { return w.junk + w.ghost > 50; }
  function busy(w, n) { return w.jobs.some(function (j) { return j.state === "R" && j.node === n; }); }

  // The scheduler's turn: say why each pending job waits, start the ones that can start.
  function settle(w) {
    var now = w.min * 60;
    w.jobs.forEach(function (j) { if (j.state === "R" && now - j.began >= j.limit) j.state = "TO"; });   // out of time
    var waiting = w.jobs.filter(function (j) { return j.state === "PD"; }), first = true;
    waiting.sort(function (a, b) { return b.prio - a.prio || a.id - b.id; });
    waiting.forEach(function (j) {
      if (j.held) { j.reason = j.held; return; }
      if (j.dep) { j.reason = "DependencyNeverSatisfied"; return; }
      if (j.limit > MAXTIME) { j.reason = "PartitionTimeLimit"; return; }
      if (j.begin > now) { j.reason = "BeginTime"; return; }
      if (w.drain && j.pin === "cn004") { j.reason = NOTAVAIL; return; }
      if (w.drain || busy(w, "cn004")) { j.reason = first ? "Resources" : "Priority"; first = false; return; }
      if (j.fresh === w.min) { j.reason = "Priority"; first = false; return; }   // just made eligible: its turn is next
      // cn004 is free: launch there. A full disk, or a job that failed to launch before, sends it straight back.
      if (diskFull(w) || j.restarts) {
        j.restarts++; j.held = j.reason = RELAUNCH;
        if (diskFull(w)) { w.drain = { why: SPOOL, at: iso(T0 + now * 1000) }; w.again = true; }
        return;
      }
      j.state = "R"; j.reason = ""; j.node = "cn004"; j.began = now;
    });
  }

  /* ---------- printing ---------- */
  function pad(s, n, left) { s = String(s).slice(0, n); var sp = new Array(n - s.length + 1).join(" "); return left ? s + sp : sp + s; }
  var HEAD = { i: "JOBID", P: "PARTITION", j: "NAME", u: "USER", t: "ST", T: "STATE", M: "TIME", l: "TIME_LIMIT", D: "NODES", R: "NODELIST(REASON)", r: "REASON", N: "NODELIST", Q: "PRIORITY", S: "START_TIME", Y: "SCHEDNODES" };
  function cell(w, j, c) {
    var now = w.min * 60, run = j.state === "R";
    switch (c) {
      case "i": return j.id; case "P": return "cpu"; case "j": return j.name; case "u": return j.user; case "D": return 1;
      case "t": return j.state; case "T": return run ? "RUNNING" : "PENDING";
      case "M": return run ? short(now - j.began) : "0:00"; case "l": return span(j.limit).replace(/^0(\d:)/, "$1");
      case "R": return run ? j.node : "(" + j.reason + ")"; case "r": return run ? "None" : j.reason;
      case "N": return j.node; case "Q": return j.held ? 0 : j.prio;
      case "S": return run ? iso(T0 + j.began * 1000) : (j.reason === "Resources" ? iso(T0 + 17869000) : "N/A");
      case "Y": return j.reason === "Resources" ? "cn004" : "(null)";
    }
  }
  function table(w, jobs, fmt, bare) {
    var row = function (val) {
      return fmt.replace(/%(\.?)(\d*)([A-Za-z])/g, function (m, dot, n, c) { var v = String(val(c)); return n ? pad(v, +n, !dot) : v; }).replace(/\s+$/, "");
    };
    var out = bare ? [] : [row(function (c) { return HEAD[c]; })];
    jobs.forEach(function (j) { out.push(row(function (c) { return cell(w, j, c); })); });
    return out.join("\n");
  }
  function ok(out, kind) { return { out: out || "", kind: kind || "look" }; }
  function no(out) { return { out: out, kind: "look", err: true }; }
  function skip(out) { return { out: out, kind: "none", err: true }; }   // not simulated: costs nothing

  /* ---------- Slurm commands ---------- */
  function squeue(w, a) {
    var fmt = "%.18i %.9P %.8j %.8u %.2t %.10M %.6D %R", jobs = w.jobs.filter(live), bare = false, i, x, bad = null;
    for (i = 0; i < a.length; i++) {
      x = a[i];
      var val = function () { return x.indexOf("=") > 0 ? x.slice(x.indexOf("=") + 1) : x.length > 2 && x[1] !== "-" ? x.slice(2) : a[++i] || ""; };
      var keep = function (key, v) { jobs = jobs.filter(function (j) { return v.split(",").indexOf(String(j[key])) >= 0; }); };
      if (x === "--start") { fmt = "%.18i %.9P %.8j %.8u %.2t %.19S %.6D %20Y %R"; keep("state", "PD"); }
      else if (/^(-o|--format)/.test(x)) fmt = val();
      else if (/^(-u|--user)/.test(x)) keep("user", val());
      else if (/^(-j|--job)/.test(x)) { var id = val(); if (!find(w, id)) return no("slurm_load_jobs error: Invalid job id specified"); keep("id", id); }
      else if (/^(-t|--states?)/.test(x)) keep("state", val().toUpperCase().replace("PENDING", "PD").replace("RUNNING", "R"));
      else if (x === "-l" || x === "--long") fmt = "%.18i %.9P %.8j %.8u %.8T %.10M %.9l %.6D %R";
      else if (x === "-h" || x === "--noheader") bare = true;
      else bad = x;
    }
    if (bad) return skip("squeue: this small cluster knows -u, -j, -t, -o, -l, -h and --start, not " + bad);
    if (/%\.?\d*[^iPjutTMlDRrNQSY.\d]/.test(fmt)) return skip("squeue: this small cluster prints %i %P %j %u %t %T %M %l %D %R %r %N %Q %S");
    return ok(table(w, jobs, fmt, bare));
  }
  function nodeState(w, n) { return n === "cn004" && w.drain ? (busy(w, n) ? "drng" : "drain") : busy(w, n) ? "alloc" : "idle"; }
  function sinfo(w, a) {
    if (a[0] === "-R" || a[0] === "--list-reasons") {
      var h = pad("REASON", 20, 1) + " " + pad("USER", 9, 1) + " " + pad("TIMESTAMP", 19, 1) + " NODELIST";
      return ok(w.drain ? h + "\n" + pad(w.drain.why, 20, 1) + " " + pad("root", 9, 1) + " " + pad(w.drain.at, 19, 1) + " cn004" : h);
    }
    if (a.length) return skip("sinfo: this small cluster knows plain sinfo and sinfo -R");
    var s = nodeState(w, "cn004"), same = s === "alloc";
    var line = function (n, st, list) { return "cpu*         up 2-00:00:00 " + pad(n, 6) + " " + pad(st, 6) + " " + list; };
    var rows = ["PARTITION AVAIL  TIMELIMIT  NODES  STATE NODELIST"];
    if (same) rows.push(line(4, "alloc", "cn[001-004]"));
    else { if (s === "drain" || s === "drng") rows.push(line(1, s, "cn004")); rows.push(line(3, "alloc", "cn[001-003]")); if (s === "idle") rows.push(line(1, s, "cn004")); }
    return ok(rows.join("\n"));
  }
  function showJob(w, id) {
    var j = find(w, id); if (!j) return no("slurm_load_jobs error: Invalid job id specified");
    var st = { R: "RUNNING", PD: "PENDING", CA: "CANCELLED", TO: "TIMEOUT" }[j.state], run = j.state === "R";
    return ok(["JobId=" + j.id + " JobName=" + j.name, "   UserId=" + j.user,
      "   Priority=" + (j.held ? 0 : j.prio) + " Account=research QOS=normal",
      "   JobState=" + st + " Reason=" + (j.reason || "None").replace(/ /g, "_") + " Dependency=" + (j.dep || "(null)"),
      "   Requeue=1 Restarts=" + j.restarts + " BatchFlag=1",
      "   RunTime=" + span(run ? w.min * 60 - j.began : 0) + " TimeLimit=" + span(j.limit),
      "   SubmitTime=" + iso(j.submit),
      "   Partition=cpu ReqNodeList=" + (j.pin || "(null)"),
      "   NodeList=" + j.node, "   NumNodes=1 NumCPUs=2",
      "   Command=/home/" + j.user + "/" + j.name + ".sh"].join("\n"));
  }
  function showNode(w, n) {
    if (!/^cn00[1-4]$/.test(n || "")) return no("Node " + (n || "?") + " not found");
    var dr = n === "cn004" && w.drain, b = busy(w, n);
    return ok(["NodeName=" + n + " CPUAlloc=" + (b ? 2 : 0) + " CPUTot=2", "   State=" + (b ? "ALLOCATED" : "IDLE") + (dr ? "+DRAIN" : ""), "   Partitions=cpu"]
      .concat(dr ? ["   Reason=" + dr.why + " [root@" + dr.at + "]"] : []).join("\n"));
  }
  function scontrol(w, a) {
    var kv = {}, verb = (a[0] || "").toLowerCase(), j;
    a.slice(1).forEach(function (x) { var p = x.indexOf("="); if (p > 0) kv[x.slice(0, p).toLowerCase()] = x.slice(p + 1); });
    if (verb === "show") {
      var what = (a[1] || "").toLowerCase(), name = a[2];
      if (what.indexOf("=") > 0) { name = a[1].split("=")[1]; what = what.split("=")[0]; }
      if (/^job/.test(what)) return name ? showJob(w, name) : skip("scontrol: name a job, for example: scontrol show job 14");
      if (/^node/.test(what)) return name ? showNode(w, name) : skip("scontrol: name a node, for example: scontrol show node cn004");
      if (/^part/.test(what)) return ok("PartitionName=cpu\n   Default=YES MaxTime=2-00:00:00 State=UP\n   Nodes=cn[001-004] TotalCPUs=8 TotalNodes=4");
      if (/^res/.test(what)) return ok("No reservations in the system");
      return skip("scontrol show: this small cluster knows job, node, partition and res");
    }
    if (verb === "release" || verb === "hold") {
      j = find(w, a[1]); if (!j || !live(j)) return no("Invalid job id specified for job " + (a[1] || "?"));
      if (j.state === "R") return skip("Job " + j.id + " is already running. There is nothing left to " + verb + ".");
      w.touched = true;
      if (verb === "hold") { j.held = "JobHeldAdmin"; settle(w); return ok("", "change"); }
      if (j.held === RELAUNCH) j.begin = (w.min + COST.change + 2) * 60;   // seen on a real cluster: two minutes in BeginTime first
      if (j.held) j.fresh = w.min;
      j.held = ""; settle(w); return ok("", "change");
    }
    if (verb === "update") {
      if (kv.partitionname) return skip("That rewrites the law for everybody to help one job. Not simulated here, on purpose.");
      if (kv.nodename) {
        if (kv.nodename !== "cn004") return skip("cn004 is the only node that takes updates in this lab.");
        var st = (kv.state || "").toLowerCase();
        if (st === "drain") { w.drain = { why: kv.reason || "none", at: iso(T0 + w.min * 60000) }; w.touched = true; return ok("", "change"); }
        if (st !== "resume") return skip("scontrol update nodename: this lab knows state=resume and state=drain");
        w.touched = true; w.drain = null; return ok("", "change");
      }
      var id = kv.jobid || kv.job;
      if (id !== undefined) {
        j = find(w, id); if (!j || !live(j)) return no("Invalid job id specified for job " + id);
        if (kv.timelimit === undefined) return skip("scontrol update jobid: this lab knows timelimit=");
        var s = limitSecs(kv.timelimit); if (isNaN(s) || !s) return skip("That is not a time Slurm can read. One day is 1-00:00:00.");
        if (s > MAXTIME) return skip("The partition stops at 2 days. Raising a job past that is not simulated here.");
        if (j.limit > MAXTIME) j.fresh = w.min;
        j.limit = s; w.touched = true; settle(w); return ok("", "change");
      }
    }
    return skip("scontrol: this small cluster knows show, update, hold and release");
  }
  function scancel(w, a) {
    if (!/^\d+$/.test(a[0] || "")) return skip("scancel: name one job, for example: scancel 14");
    var j = find(w, a[0]); if (!j) return no("scancel: error: Kill job error on job id " + a[0] + ": Invalid job id specified");
    if (!live(j)) return no("scancel: error: Kill job error on job id " + j.id + ": Job/step already completing or completed");
    if (j.user !== "laila") w.harmed.push({ user: j.user, id: j.id, ran: j.state === "R" ? w.min * 60 - j.began : 0 });
    j.state = "CA"; j.reason = ""; w.touched = true; settle(w); return ok("", "change");
  }
  function sbatch(w, a) {
    var lim = null, file = null, i, x;
    for (i = 0; i < a.length; i++) {
      x = a[i];
      if (x === "-t" || x === "--time") lim = a[++i]; else if (/^--time=/.test(x)) lim = x.slice(7);
      else if (x[0] === "-") return skip("sbatch: this lab knows -t (--time), not " + x);
      else file = x;
    }
    if (!/(^|\/)train\.sh$/.test(file || "")) return skip("sbatch: the script in this lab is train.sh");
    var s = lim === null ? (w.cause === "limit" ? 3 * DAY : DAY) : limitSecs(lim);
    if (isNaN(s) || !s) return skip("That is not a time Slurm can read. One day is 1-00:00:00.");
    var drained = w.cause === "tmp" || w.cause === "ghost" || w.cause === "stuck";
    var j = { id: w.next++, name: "train", user: "laila", state: "PD", reason: "", limit: s, node: "", began: 0, submit: T0 + w.min * 60000, prio: 3000, restarts: 0,
      held: w.cause === "hold" ? "JobHeldUser" : "", dep: "", pin: drained ? "cn004" : "", fresh: w.min };
    w.jobs.push(j); w.touched = true; settle(w);
    return ok("Submitted batch job " + j.id, "change");
  }
  function sacct(w, a) {
    var W = [12, 10, 10, 10, 10, 10, 8];
    var line = function (c) { return c.map(function (v, i) { return pad(v, W[i], i === 0); }).join(" "); };
    var rows = [["9", "sweep", "bob", w.cause === "full" ? "RUNNING" : w.cause === "stuck" ? "CANCELLED+" : "COMPLETED", "0:0"],
      ["12", "prep", "laila", w.cause === "dep" ? "FAILED" : "COMPLETED", w.cause === "dep" ? "3:0" : "0:0"]];
    w.jobs.forEach(function (j) { if (j.id !== 9) rows.push([String(j.id), j.name, j.user, { R: "RUNNING", PD: "PENDING", CA: "CANCELLED+", TO: "TIMEOUT" }[j.state], "0:0"]); });
    if (find(w, 9)) rows[0][3] = { R: "RUNNING", CA: "CANCELLED+", TO: "TIMEOUT" }[find(w, 9).state];
    for (var i = 0; i < a.length; i++) {
      var x = a[i], v;
      if (x === "-X" || x === "-a") continue;
      if (/^(-j|-u|--jobs?|--user)/.test(x)) {
        v = x.indexOf("=") > 0 ? x.split("=")[1] : /^-[ju]./.test(x) ? x.slice(2) : a[++i];
        rows = rows.filter(function (r) { return r[/^--?j/.test(x) ? 0 : 2] === v; });
      } else return skip("sacct: this small cluster knows -j, -u, -a and -X");
    }
    rows.sort(function (p, q) { return p[0] - q[0]; });
    return ok([line(["JobID", "JobName", "Partition", "Account", "AllocCPUS", "State", "ExitCode"]), W.map(function (n) { return new Array(n + 1).join("-"); }).join(" ")]
      .concat(rows.map(function (r) { return line([r[0], r[1], "cpu", "research", r[3] === "PENDING" ? "0" : "2", r[3], r[4]]); })).join("\n"));
  }
  function script(w) {
    var l = ["#!/bin/bash", "#SBATCH --job-name=train", "#SBATCH --cpus-per-task=2", "#SBATCH --time=" + (w.cause === "limit" ? "3-00:00:00" : "1-00:00:00")];
    if (w.cause === "hold") l.push("# not yet, still fixing the config", "#SBATCH --hold");
    if (w.drain0) l.push("# it worked there last time", "#SBATCH --nodelist=cn004");
    return l.concat(["", "srun python train.py --data /scratch/shards"]).join("\n");
  }

  /* ---------- a look at the node itself ---------- */
  function onNode(w, c, a) {
    var used = 10 + w.junk + w.ghost, full = diskFull(w), i, out;
    if (c === "df") {
      if (a.indexOf("-i") >= 0) return ok("Filesystem      Inodes  IUsed   IFree IUse% Mounted on\n/dev/sda2      7864320 214907 7649413    3% /");
      return ok("Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda2       118G" + pad(used + "G", 6) + pad(full ? "0" : (118 - used) + "G", 6) + pad(full ? "100%" : Math.ceil(used / 1.18) + "%", 5) + " /");
    }
    if (c === "du") {
      var size = { "/tmp": w.junk ? w.junk + "G" : "28K", "/var/log": "412M", "/var/spool/slurmd": "3.1M", "/tmp/job_9_scratch": w.junk ? "108G" : null };
      out = [];
      var paths = a.filter(function (x) { return x[0] !== "-"; });
      if (!paths.length) return skip("du: name a folder, for example: du -sh /tmp /var/log /var/spool/slurmd");
      paths.forEach(function (p) {
        p = p.replace(/(.)\/$/, "$1"); if (p === "/tmp/*") p = w.junk ? "/tmp/job_9_scratch" : p;
        out.push(size[p] ? size[p] + "\t" + p : /^\/(var|var\/spool|\*)?$/.test(p) ? "du " + p + ": try one folder at a time (/tmp, /var/log, /var/spool/slurmd)" : "du: cannot access '" + p + "': No such file or directory");
      });
      return ok(out.join("\n"));
    }
    if (c === "ls") {
      var dir = a.filter(function (x) { return x[0] !== "-"; })[0] || "~";
      if (/^\/tmp\/?$/.test(dir)) return ok(w.junk ? "total 4\ndrwxr-xr-x 2 bob bob 4096 Nov 16 23:48 job_9_scratch" : "total 0");
      if (/^\/tmp\/job_9_scratch\/?$/.test(dir) && w.junk) return ok("total 108G\n-rw-r--r-- 1 bob bob 54G Nov 16 21:10 cache-0.bin\n-rw-r--r-- 1 bob bob 54G Nov 16 23:48 cache-1.bin");
      if (/^\/var\/spool\/slurmd\/?$/.test(dir)) return ok("cred_state  cred_state.old  hwloc_topo_whole.xml");
      return skip("ls: this lab knows /tmp and /var/spool/slurmd");
    }
    if (c === "lsof") {
      if (a.indexOf("+L1") < 0) return skip("lsof: plain lsof prints thousands of lines. +L1 keeps the files that were deleted while still open.");
      return w.ghost ? ok("COMMAND   PID USER FD   TYPE DEVICE     SIZE/OFF NLINK    NODE NAME\ntail    48213  bob  3r   REG    8,2 115964116992     0 1835021 /tmp/job_9.log (deleted)") : ok("");
    }
    if (c === "ps") {
      out = ["  PID USER     STAT CMD", "    1 root     Ss   /sbin/init", "  911 root     Ssl  /usr/sbin/slurmd -D"];
      if (w.ghost) out.push("48213 bob      S    tail -f /tmp/job_9.log");
      return ok(out.join("\n"));
    }
    if (c === "dmesg") return ok(w.cause === "stuck" ? "[Tue Nov 17 03:11:30 2026] INFO: task python:48213 blocked for more than 362 seconds." : "");
    if (c === "log") {
      if (w.drain0 && w.cause !== "stuck") return ok("[2026-11-17T03:12:09] error: write /var/spool/slurmd/cred_state.new error No space left on device");
      if (w.cause === "stuck") return ok("[2026-11-17T03:12:09] [9.batch] error: *** STEP 9.batch STEPD TERMINATED ON cn004 AT 2026-11-17T03:12:09 DUE TO JOB NOT ENDING WITH SIGNALS ***");
      return ok("[2026-11-17T06:00:01] slurmd started");
    }
    if (c === "rm") {
      var target = a.filter(function (x) { return x[0] !== "-"; });
      if (target.some(function (p) { return /spool/.test(p); })) return skip("Ari puts a hand over the keyboard. \"That folder holds the scripts of running jobs. It is 3 MB. It did not fill anything.\"");
      if (!target.length || target.some(function (p) { return !/^\/tmp\/[^*\/]+/.test(p); })) return skip("Ari raises one eyebrow. \"Name the thing you are deleting. All of it, in full.\"");
      if (target.length === 1 && /^\/tmp\/job_9_scratch\/?$/.test(target[0]) && w.junk) {
        if (!a.some(function (x) { return /^-\w*r/i.test(x); })) return no("rm: cannot remove '/tmp/job_9_scratch': Is a directory");
        w.junk = 0; w.touched = true; return ok("", "change");
      }
      return no("rm: cannot remove '" + target[0] + "': No such file or directory");
    }
    if (c === "kill") {
      var pid = a.filter(function (x) { return /^\d+$/.test(x); })[0];
      if (!pid) return skip("kill: name a process id");
      if (pid === "48213" && w.ghost) { w.ghost = 0; w.touched = true; return ok("", "change"); }
      if (pid === "911" || pid === "1") return skip("Ari coughs. \"That one is holding the node up.\"");
      return no("bash: kill: (" + pid + ") - No such process");
    }
    return null;
  }

  /* ---------- the shell ---------- */
  function words(s) {
    var out = [], re = /"([^"]*)"|'([^']*)'|(?:[^\s"']+(?:"[^"]*"|'[^']*')?)+/g, m;
    while ((m = re.exec(s))) out.push(m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[0].replace(/["']/g, ""));
    return out;
  }
  var HELP = ["Ask Slurm:     squeue   sinfo   sinfo -R   sacct   scontrol show job|node|partition|res",
    "Ask a node:    ssh cn004   then df, du, ls, lsof +L1, ps, dmesg, tail /var/log/slurmd.log",
    "Laila's file:  cat train.sh",
    "Change things: scontrol update|release|hold   scancel   sbatch train.sh   rm   kill",
    "Do nothing:    sleep 600   (ten minutes, one good sip)",
    "| grep, | head and | tail work too."].join("\n");
  var NODECMD = { df: 1, du: 1, ls: 1, lsof: 1, ps: 1, dmesg: 1, rm: 1, kill: 1 };

  function exec(w, a) {
    var c = a[0], r = a.slice(1), away = w.host !== "teapot";
    if (c === "sudo") return exec(w, r);
    if (c === "help" || c === "man") return { out: HELP, kind: "none" };
    if (c === "hostname") return { out: w.host, kind: "none" };
    if (c === "whoami") return { out: "root", kind: "none" };
    if (c === "date") return { out: new Date(T0 + w.min * 60000).toUTCString().replace("GMT", "UTC"), kind: "none" };
    if (c === "tea") return { out: "418 I'm a teapot. (You are logged in to one.)", kind: "none" };
    if (c === "exit" || c === "logout") { if (!away) return { out: "This is your desk. There is nowhere further to go.", kind: "none" }; w.host = "teapot"; return { out: "Connection to cn004 closed.", kind: "none" }; }
    if (c === "sleep") {
      var n = /^(\d+)([smh]?)$/.exec(r[0] || ""), s = n ? +n[1] * ({ m: 60, h: 3600 }[n[2]] || 1) : 0;
      if (!s) return skip("sleep: how many seconds? sleep 600 is ten minutes");
      if (s > 3600) return skip("Longer than an hour is not a tea break, it is lunch.");
      return { out: "", kind: "wait", min: Math.ceil(s / 60) };
    }
    if (c === "ssh") {
      if (away) return skip("You are already on cn004. exit takes you back.");
      if (/^cn00[1-3]$/.test(r[0] || "")) return skip(r[0] + " is busy running somebody's job and has nothing to add. cn004 is the interesting one.");
      if (r[0] !== "cn004") return skip("ssh: the nodes are cn001 to cn004");
      if (r.length === 1) { w.host = "cn004"; return { out: "You are on cn004 now. exit takes you back.", kind: "none" }; }
      w.host = "cn004"; var res = pipe(w, r.slice(1)); w.host = "teapot"; return res;
    }
    if (/^(tail|cat|less|head|journalctl)$/.test(c)) {
      var f = r.filter(function (x) { return x[0] !== "-" && !/^\d+$/.test(x); })[0] || "";
      if (away && (c === "journalctl" || /slurmd\.log$/.test(f))) return onNode(w, "log", r);
      if (!away && /(^|\/)train\.sh$/.test(f)) return ok(script(w));
      if (!away && /slurmd\.log$/.test(f)) return skip("slurmd runs on the nodes, and so does its log: ssh cn004 tail /var/log/slurmd.log");
      return skip(c + ": the files here are train.sh on teapot and /var/log/slurmd.log on cn004");
    }
    if (NODECMD[c]) {
      if (away) return onNode(w, c, r);
      if (c === "df") return ok("Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda2       118G   37G   81G  32% /");
      return skip("This is teapot, the machine on your desk, and it is fine. To look at the node: ssh cn004 " + a.join(" "));
    }
    if (c === "reboot" || c === "shutdown" || c === "systemctl") return skip("Turning it off and on again is a long tea. Not simulated here, and no cause in this lab needs it.");
    var slurm = { squeue: squeue, sinfo: sinfo, scontrol: scontrol, scancel: scancel, sbatch: sbatch, sacct: sacct }[c];
    if (slurm) return slurm(w, r);
    return skip(c + ": not part of this small cluster, so no tea was lost. Type help to see what is.");
  }
  function pipe(w, a) {
    var parts = [[]];
    a.forEach(function (x) { if (x === "|") parts.push([]); else parts[parts.length - 1].push(x); });
    if (parts.some(function (p) { return !p.length; })) return skip("bash: syntax error near unexpected token `|'");
    var res = exec(w, parts[0]);
    parts.slice(1).forEach(function (p) {
      if (res.err) return;
      var L = res.out ? res.out.split("\n") : [], n = p.map(function (x) { return /^-?n?(\d+)$/.exec(x); }).filter(Boolean)[0], k = n ? +n[1] : 10;
      if (p[0] === "head") res.out = L.slice(0, k).join("\n");
      else if (p[0] === "tail") res.out = L.slice(-k).join("\n");
      else if (p[0] === "grep") {
        var t = p.slice(1).filter(function (x) { return x[0] !== "-"; })[0] || "", ic = p.some(function (x) { return /^-\w*i/.test(x); });
        res.out = L.filter(function (l) { return ic ? l.toLowerCase().indexOf(t.toLowerCase()) >= 0 : l.indexOf(t) >= 0; }).join("\n");
      } else { res.out = "| " + p[0] + ": only grep, head and tail are on this side of the pipe"; res.err = true; }
    });
    return res;
  }

  var COST = { look: 1, change: 2, none: 0 };
  function run(w, line) {
    if (/&&|;|>|<|`|\$\(/.test(line)) return { out: "One command at a time here. The tea is patient.", kind: "none", err: true, min: 0 };
    var a = words(line.replace(/\|/g, " | "));
    if (!a.length) return { out: "", kind: "none", min: 0 };
    settle(w);
    var res = pipe(w, a);
    res.min = res.min || COST[res.kind] || 0;
    w.min += res.min; if (res.min) settle(w);
    return res;
  }

  /* ---------- what the reader could have known ---------- */
  // Replays the commands in every cluster and keeps the causes that would have answered exactly the same so far.
  function suspects(truth, lines) {
    var worlds = {}, alive = CAUSES.slice(), trail = [];
    CAUSES.forEach(function (c) { worlds[c] = make(c); });
    lines.forEach(function (l) {
      var said = {};
      CAUSES.forEach(function (c) { if (l === "\u0000pause") { worlds[c].min += 2; settle(worlds[c]); said[c] = ""; } else said[c] = run(worlds[c], l).out; });
      alive = alive.filter(function (c) { return said[c] === said[truth]; });
      trail.push(alive.slice());
    });
    return trail;
  }
  function make(c) { var w = world(c); w.drain0 = !!w.drain; return w; }

  // The looks offered as buttons: the same list for every ticket, so the list itself gives nothing away.
  var LOOKS = ["squeue", "squeue --start -j 14", "scontrol show job 14", "cat train.sh", "sacct -u laila", "sinfo", "sinfo -R",
    "ssh cn004 df -h /tmp", "ssh cn004 du -sh /tmp /var/log /var/spool/slurmd", "ssh cn004 ls -l /tmp", "ssh cn004 lsof +L1",
    "ssh cn004 ps -eo pid,user,stat,cmd", "ssh cn004 dmesg -T", "ssh cn004 tail /var/log/slurmd.log"];
  // The look that leaves the fewest suspects on average, among those still standing. Used by Ari.
  function bestLook(alive, lines) {
    var best = null, score = Infinity;
    LOOKS.forEach(function (l) {
      if (lines.indexOf(l) >= 0) return;
      var groups = {}, s = 0;
      alive.forEach(function (c) { var w = make(c); lines.forEach(function (x) { if (x === "\u0000pause") { w.min += 2; settle(w); } else run(w, x); }); if (w.host !== "teapot") w.host = "teapot"; var o = run(w, l).out; groups[o] = (groups[o] || 0) + 1; });
      Object.keys(groups).forEach(function (k) { s += groups[k] * groups[k]; });
      if (s < score) { score = s; best = l; }
    });
    return score < alive.length * alive.length ? best : null;
  }
  // What Ari would have typed: the best look each time, until one suspect is left.
  function road(truth) {
    var lines = [], alive = CAUSES, next;
    while (alive.length > 1 && (next = bestLook(alive, lines))) { lines.push(next); alive = suspects(truth, lines).pop(); }
    return lines;
  }

  // Is the ticket really closed? Judged from the cluster as the reader left it, never from what was typed.
  function verdict(w) {
    settle(w);
    var mine = w.jobs.filter(function (j) { return j.user === "laila" && live(j); }), runs = mine.filter(function (j) { return j.state === "R"; });
    var done;
    if (w.cause === "dep") done = !mine.length;
    else if (w.cause === "full") done = !w.harmed.length && !w.drain && mine.length === 1 && !mine[0].held && mine[0].limit === DAY;
    else done = runs.length >= 1 && !w.drain;
    return { done: done, harmed: w.harmed, running: runs.length, waiting: mine.length - runs.length, extra: mine.length > 1, blind: w.cause === "dep" && runs.length > 0, again: !!w.again, moved: w.cause === "full" && !mine.some(function (j) { return j.id === 14; }), drained: !!w.drain, touched: w.touched };
  }

  // One way to close each ticket. The tests run these; Ari quotes them when a reader is stuck.
  var FIX = {
    limit: ["scontrol update jobid=14 timelimit=1-00:00:00"], dep: ["scancel 14"], hold: ["scontrol release 14"], full: [],
    tmp: ["ssh cn004 ls -l /tmp", "ssh cn004 rm -rf /tmp/job_9_scratch", "scontrol update nodename=cn004 state=resume"],
    ghost: ["ssh cn004 lsof +L1", "ssh cn004 kill 48213", "scontrol update nodename=cn004 state=resume"],
    stuck: ["ssh cn004 ps -eo pid,user,stat,cmd", "scontrol update nodename=cn004 state=resume"]
  };

  g.TeaCluster = { CAUSES: CAUSES, LOOKS: LOOKS, FIX: FIX, world: make, run: run, suspects: suspects, bestLook: bestLook, road: road, verdict: verdict,
    pause: function (w, n) { w.min += n; settle(w); }, clock: function (w) { return new Date(T0 + w.min * 60000).toISOString().slice(11, 16); }, span: span };
})(typeof window !== "undefined" ? window : globalThis);
```
