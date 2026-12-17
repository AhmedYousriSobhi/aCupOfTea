// Scroll-position memory: remember where a reader stopped on a content page and put them back there
// when they come back to that page later. Same browser only (localStorage key aCupOfTea-pos, nothing
// is sent); without storage nothing is kept and nothing breaks.
//
// What is stored, per page route: { h: id of the section heading at the top of the window,
// o: pixels the window top is below that heading, f: fraction of the page height, t: time }.
// Why a section plus an offset: pictures after the first load lazily and a text size change reflows the
// page, so a fraction or a raw pixel position drifts; a heading is anchored to the text itself and the
// offset is small. The fraction is only the fallback for a page with no heading above the position. The
// restore is applied once the page is drawn and once more after the page has loaded (heights settle),
// unless the reader has already scrolled by hand.
//
// The decision: restore when a page is opened (any way: link, menu, Next/Previous, search, reload) and
// its stored position is deeper than 300px, unless the address names a section (?id=, which means "open
// at that section"). A page whose text end was reached counts as finished: its record is deleted, so it
// opens at the top. Scrolling back above 300px also deletes it. A quiet note with "Start from the top"
// lets the reader undo the jump. Never kept: the home page, generated Explore pages and the Map.
(function () {
  var KEY = 'aCupOfTea-pos', MAX = 60, MIN_Y = 300;
  var cur = null, ready = false, touched = false, timer = null, note = null, noteTimer = null;

  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; }
  }
  function store(d) {
    var keys = Object.keys(d);
    if (keys.length > MAX) {
      keys.sort(function (a, b) { return (d[a].t || 0) - (d[b].t || 0); });
      keys.slice(0, keys.length - MAX).forEach(function (k) { delete d[k]; });
    }
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* private window or blocked storage */ }
  }
  function route() {
    return decodeURIComponent(location.hash.replace(/^#/, '').split('?')[0]).replace(/\.md$/, '');
  }
  function isContent(r) {
    return r && r !== '/' && r.indexOf('/.docs/') !== 0 && r.indexOf('/explore/') !== 0;
  }
  function scrollY() { return window.scrollY || document.documentElement.scrollTop || 0; }
  function pageHeight() { return Math.max(document.documentElement.scrollHeight - window.innerHeight, 1); }
  // where the text ends: the first block added after it ("Realm", "See also", ...), as reading-history.js
  function textEnd() {
    var end = document.querySelector('.markdown-section .realm, .markdown-section .series-next, .markdown-section .see-also, .markdown-section .mentioned-in, .page-footer');
    return end ? end.getBoundingClientRect().top + scrollY() - window.innerHeight : pageHeight();
  }
  function heading(y) {
    var hs = document.querySelectorAll('.markdown-section h2[id], .markdown-section h3[id], .markdown-section h4[id]'), best = null;
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].getBoundingClientRect().top + scrollY() <= y + 1) best = hs[i]; else break;
    }
    return best;
  }
  function save() {
    if (!ready || route() !== cur) return;
    var y = scrollY(), d = load(), stop = textEnd();
    if (y < MIN_Y || (stop > 0 && y >= 0.9 * stop)) {
      if (d[cur]) { delete d[cur]; store(d); }
      return;
    }
    var h = heading(y), rec = { f: Math.round(y / pageHeight() * 1000) / 1000, t: Date.now() };
    if (h) { rec.h = h.id; rec.o = Math.round(y - (h.getBoundingClientRect().top + y)); }
    d[cur] = rec;
    store(d);
  }
  function onScroll() {
    if (timer) return;
    timer = setTimeout(function () { timer = null; save(); }, 400);
  }
  function target(rec) {
    var h = rec.h && document.getElementById(rec.h);
    if (h && typeof rec.o === 'number') return h.getBoundingClientRect().top + scrollY() + rec.o;
    return (rec.f || 0) * pageHeight();
  }
  function jump(y) { window.scrollTo({ top: Math.max(0, y), left: 0, behavior: 'instant' }); }
  function hideNote() {
    if (noteTimer) { clearTimeout(noteTimer); noteTimer = null; }
    if (note) { note.remove(); note = null; }
  }
  function showNote() {
    hideNote();
    note = document.createElement('div');
    note.className = 'scroll-memory-note';
    note.setAttribute('role', 'status');
    var s = document.createElement('span');
    s.textContent = 'Back where you left off · ';
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Start from the top';
    b.addEventListener('click', function () {
      var d = load(); delete d[cur]; store(d);
      jump(0);
      hideNote();
    });
    note.appendChild(s);
    note.appendChild(b);
    document.body.appendChild(note);
    noteTimer = setTimeout(hideNote, 6000);
  }
  function restore() {
    hideNote();
    touched = false;
    ready = false;
    cur = route();
    if (!isContent(cur)) return;
    var rec = load()[cur], r = cur;
    if (!rec || /[?&]id=/.test(location.hash)) { ready = true; return; }
    var y = target(rec);
    if (!(y > MIN_Y)) { ready = true; return; }
    // after config.js has sent the window to the top
    requestAnimationFrame(function () {
      if (route() !== r) return;
      jump(target(rec));
      showNote();
      // pictures and figures change the height: place it again once, unless the reader moved by hand
      var again = function () { if (route() === r && !touched) jump(target(rec)); };
      setTimeout(again, 700);
      if (document.readyState !== 'complete') window.addEventListener('load', function () { setTimeout(again, 100); }, { once: true });
      setTimeout(function () { if (route() === r) ready = true; }, 1000);
    });
  }

  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) {
    window.addEventListener(ev, function () { touched = true; }, { passive: true });
  });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') save(); });
  // leaving the page by route change: stop saving until the new page is drawn
  window.addEventListener('hashchange', function () { if (route() !== cur) { ready = false; hideNote(); } });

  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    hook.doneEach(restore);
  });
})();
