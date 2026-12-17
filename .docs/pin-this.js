// Pin this: the reader pins a paragraph, list item or table row they fear forgetting. It stays as a quiet
// one-line note in a thin tray under the top bar until the reader removes it; a click on the note scrolls
// back to the pinned text. Pins live only in this browser (localStorage 'aCupOfTea-pins', nothing sent):
// { route: [ { h: nearest heading id, i: block index after that heading, text: first 90 characters, time } ] },
// the newest 20 pages, at most 5 pins per page. The page is rendered again on every visit, so a pin is found
// again by heading id + block index and checked against the text; if that fails, by a unique text prefix;
// if the block is gone the note stays but does not scroll. All text is set with textContent only.
//
// How a block is pinned: with a mouse, one small pin button appears at the edge of the block under the
// pointer (or the block with keyboard focus); nothing is drawn on the other paragraphs. On a touch screen
// (hover: none) the reliable way is a text selection followed by a small "Pin" bubble below it, because a
// long-press already starts the browser's own selection and would fight with it. Alt+Shift+P pins the block
// under the selection or keyboard focus. Text selection, taps and links are never blocked.
(function () {
  var KEY = 'aCupOfTea-pins', MAX_PAGES = 20, MAX_PINS = 5, SHOW = 3, TEXT_LEN = 90, PREFIX = 40, MIN_TEXT = 12;
  var SEL = '.markdown-section p, .markdown-section li, .markdown-section tbody tr, .markdown-section dt, .markdown-section dd';
  var SKIP = '.page-footer, .realm, .see-also, .mentioned-in, .series-next, .series-bar, .series-route, .offline-series, ' +
    '.pagination-item, .page-meta, .page-header, .crumbs, .breadcrumb, summary, pre, .echo-card, .save-page, .scrolly-fig, nav, aside';
  var mem = null; // a copy in memory, used when storage is blocked, so pinning still works until the page closes
  var tray, btn, hideTimer = null, cur = null, flashTimer = null;
  var touch = !!(window.matchMedia && window.matchMedia('(hover: none)').matches);

  function readAll() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = mem; }
    var out = {};
    if (!d || typeof d !== 'object' || Array.isArray(d)) return out;
    Object.keys(d).forEach(function (r) {
      if (!Array.isArray(d[r])) return;
      var list = d[r].filter(function (p) {
        return p && typeof p.text === 'string' && typeof p.time === 'number' && typeof p.h === 'string' && typeof p.i === 'number' && p.i >= 0;
      }).slice(0, MAX_PINS);
      if (list.length) out[r] = list;
    });
    return out;
  }
  function writeAll(d) {
    var routes = Object.keys(d).filter(function (r) { return d[r].length; });
    function newest(r) { return Math.max.apply(null, d[r].map(function (p) { return p.time; })); }
    routes.sort(function (a, b) { return newest(b) - newest(a); });
    var out = {};
    routes.slice(0, MAX_PAGES).forEach(function (r) { out[r] = d[r]; });
    mem = out;
    try { localStorage.setItem(KEY, JSON.stringify(out)); } catch (e) { /* private window or blocked storage */ }
  }
  function route() {
    return decodeURIComponent(location.hash.replace(/^#/, '').split('?')[0]).replace(/\.md$/, '');
  }
  function eligible(r) {
    return !!r && r !== '/' && r.indexOf('/.docs/') !== 0 && r.indexOf('/explore/') !== 0;
  }
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function pins() { return readAll()[route()] || []; }
  function setPins(list) {
    var d = readAll();
    if (list.length) d[route()] = list; else delete d[route()];
    writeAll(d);
  }

  // blocks that can be pinned, in document order
  function ok(el) {
    return !el.closest(SKIP) && norm(el.textContent).length >= MIN_TEXT;
  }
  function blocks() { return Array.prototype.filter.call(document.querySelectorAll(SEL), ok); }
  function headings() { return Array.prototype.slice.call(document.querySelectorAll('.markdown-section h1[id], .markdown-section h2[id], .markdown-section h3[id], .markdown-section h4[id]')); }
  function follows(a, b) { return !!(a.compareDocumentPosition(b) & 4); } // b comes after a
  function firstAfter(list, head) {
    if (!head) return 0;
    for (var k = 0; k < list.length; k++) if (follows(head, list[k])) return k;
    return -1;
  }
  function anchor(block) {
    var list = blocks(), idx = list.indexOf(block);
    if (idx < 0) return null;
    var head = null;
    headings().forEach(function (h) { if (follows(h, block)) head = h; });
    var first = firstAfter(list, head);
    return { h: head ? head.id : '', i: idx - first, text: norm(block.textContent).slice(0, TEXT_LEN) };
  }
  function resolve(pin) {
    var list = blocks(), head = null, want = pin.text.slice(0, PREFIX);
    function same(el) { return el && norm(el.textContent).slice(0, PREFIX) === want; }
    if (pin.h) head = document.getElementById(pin.h);
    if (!pin.h || head) {
      var first = firstAfter(list, head);
      if (first >= 0 && same(list[first + pin.i])) return list[first + pin.i];
    }
    var hits = list.filter(same);
    return hits.length === 1 ? hits[0] : null;
  }
  function pinOf(block) {
    var a = anchor(block);
    if (!a) return null;
    var found = null;
    pins().forEach(function (p) { if (p.h === a.h && p.i === a.i && p.text === a.text) found = p; });
    return found;
  }

  function toggle(block) {
    if (!eligible(route())) return;
    var a = anchor(block);
    if (!a) return;
    var list = pins(), had = pinOf(block);
    if (had) list = list.filter(function (p) { return p !== had && !(p.h === had.h && p.i === had.i && p.text === had.text); });
    else {
      list.unshift({ h: a.h, i: a.i, text: a.text, time: Date.now() }); // newest first
      list = list.slice(0, MAX_PINS);
    }
    setPins(list);
    render();
    refreshButton();
  }

  // the tray
  function reduced() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function flash(el) {
    clearTimeout(flashTimer);
    document.querySelectorAll('.pin-flash').forEach(function (e) { e.classList.remove('pin-flash'); });
    el.classList.add('pin-flash');
    flashTimer = setTimeout(function () { el.classList.remove('pin-flash'); }, 1800);
  }
  function go(pin) {
    var el = resolve(pin);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
    flash(el);
  }
  function mk(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function render() {
    if (!tray) {
      tray = mk('div', null);
      tray.id = 'pin-tray';
      tray.setAttribute('role', 'region');
      tray.setAttribute('aria-label', 'Pinned notes');
      tray.hidden = true;
      document.body.appendChild(tray);
    }
    var list = eligible(route()) ? pins() : [];
    tray.textContent = '';
    document.body.classList.toggle('has-pins', list.length > 0);
    if (!list.length) {
      tray.hidden = true;
      document.documentElement.style.removeProperty('--pin-h');
      return;
    }
    var ul = mk('ul', 'pin-list');
    list.slice(0, SHOW).forEach(function (p) {
      var li = mk('li', 'pin-item');
      var note = mk('button', 'pin-note', p.text);
      note.type = 'button';
      var found = !!resolve(p);
      note.title = found ? 'Back to this text' : 'This text is not on the page any more';
      if (!found) { note.classList.add('lost'); }
      note.addEventListener('click', function () { go(p); });
      var x = mk('button', 'pin-x', '×');
      x.type = 'button';
      x.setAttribute('aria-label', 'Remove pin: ' + p.text.slice(0, 40));
      x.addEventListener('click', function () {
        setPins(pins().filter(function (q) { return !(q.h === p.h && q.i === p.i && q.text === p.text); }));
        render();
        refreshButton();
      });
      li.appendChild(note);
      li.appendChild(x);
      ul.appendChild(li);
    });
    tray.appendChild(ul);
    if (list.length > 1) {
      var foot = mk('div', 'pin-foot');
      if (list.length > SHOW) foot.appendChild(mk('span', 'pin-more', '+' + (list.length - SHOW) + ' older'));
      var clear = mk('button', 'pin-clear', 'clear all');
      clear.type = 'button';
      clear.addEventListener('click', function () { setPins([]); render(); refreshButton(); });
      foot.appendChild(clear);
      tray.appendChild(foot);
    }
    tray.hidden = false;
    // the page text starts below the tray, so the title is not covered on load
    document.documentElement.style.setProperty('--pin-h', tray.offsetHeight + 'px');
  }

  // the pin button (one element, moved to the block that is pointed at)
  function makeButton() {
    btn = mk('button', 'pin-btn');
    btn.type = 'button';
    btn.hidden = true;
    btn.setAttribute('aria-label', 'Pin this paragraph');
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-keyshortcuts', 'Alt+Shift+P');
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/></svg><span class="pin-btn-label">Pin</span>';
    // pressing it must not clear the text selection or move focus away first
    btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
    btn.addEventListener('click', function () {
      if (cur) toggle(cur);
      if (touch && window.getSelection) window.getSelection().removeAllRanges();
      if (touch) hideNow();
    });
    btn.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
    btn.addEventListener('mouseleave', hideSoon);
    document.body.appendChild(btn);
  }
  function refreshButton() {
    if (!btn || btn.hidden || !cur) return;
    btn.setAttribute('aria-pressed', pinOf(cur) ? 'true' : 'false');
  }
  function hideNow() { clearTimeout(hideTimer); if (btn) { btn.hidden = true; } cur = null; }
  function hideSoon() { clearTimeout(hideTimer); hideTimer = setTimeout(hideNow, 350); }
  function blockOf(node) {
    var el = node && node.nodeType === 3 ? node.parentElement : node;
    el = el && el.closest ? el.closest(SEL) : null;
    return el && ok(el) && eligible(route()) ? el : null;
  }
  function showAt(block, below) {
    if (!btn) makeButton();
    clearTimeout(hideTimer);
    cur = block;
    btn.classList.toggle('bubble', !!below);
    btn.hidden = false;
    var r, left, top, bw = btn.offsetWidth, bh = btn.offsetHeight;
    if (below) {
      r = below;
      left = Math.min(Math.max(8, r.left), document.documentElement.clientWidth - bw - 8);
      top = r.bottom + 12;
    } else {
      // in the margin left of the text column (inside it where the margin is too narrow for the button)
      var ms = document.querySelector('.markdown-section').getBoundingClientRect();
      var side = document.querySelector('.sidebar'), sideRight = side && !document.body.classList.contains('close') ? side.getBoundingClientRect().right : 0;
      left = ms.left - bw - 6;
      if (left < sideRight + 2) left = ms.left + 2;
      top = Math.max(block.getBoundingClientRect().top, 74);
    }
    btn.style.left = Math.round(left) + 'px';
    btn.style.top = Math.round(top) + 'px';
    refreshButton();
  }

  // mouse: show on hover; keyboard: show when a link or other control inside the block has focus
  document.addEventListener('mouseover', function (e) {
    if (touch || (btn && btn.contains(e.target))) return;
    var b = blockOf(e.target);
    if (b) { if (b !== cur || !btn || btn.hidden) showAt(b); else clearTimeout(hideTimer); }
    else if (cur) hideSoon();
  });
  document.addEventListener('focusin', function (e) {
    if (btn && btn.contains(e.target)) return;
    var b = blockOf(e.target);
    if (b && !touch) showAt(b); else if (cur && !touch) hideSoon();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && cur) { hideNow(); return; }
    if (!(e.altKey && e.shiftKey && (e.key === 'P' || e.key === 'p' || e.code === 'KeyP'))) return;
    var sel = window.getSelection && window.getSelection();
    var b = (sel && sel.rangeCount && !sel.isCollapsed ? blockOf(sel.anchorNode) : null) || blockOf(document.activeElement) || cur;
    if (!b) return;
    e.preventDefault();
    toggle(b);
  });
  // while scrolling the button follows its block (the page can still be sliding after a jump); it goes when the block leaves the screen
  var raf = 0;
  window.addEventListener('scroll', function () {
    if (!cur || !btn || btn.hidden || raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      if (!cur) return;
      var r = cur.getBoundingClientRect();
      if (touch || r.bottom < 80 || r.top > window.innerHeight) hideNow(); else showAt(cur);
    });
  }, { passive: true });
  window.addEventListener('hashchange', hideNow);

  // touch: a selection inside one block shows the "Pin" bubble below it
  var selTimer = null;
  document.addEventListener('selectionchange', function () {
    if (!touch) return;
    clearTimeout(selTimer);
    selTimer = setTimeout(function () {
      var sel = window.getSelection();
      if (!sel || !sel.rangeCount || sel.isCollapsed) { if (cur) hideNow(); return; }
      var range = sel.getRangeAt(0);
      var b = blockOf(range.commonAncestorContainer);
      if (!b) { hideNow(); return; }
      var rects = range.getClientRects();
      var last = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect();
      showAt(b, last);
    }, 250);
  });

  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    hook.doneEach(function () {
      hideNow();
      render();
      // other scripts add blocks just after the page is shown; the notes are checked again once it settles
      setTimeout(render, 600);
    });
  });
})();
