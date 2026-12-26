// Reading history and saved pages: pages already opened get a check in the side
// menu, a "Continue" link under "Surprise me" returns to the last page read, and
// a "Save for later" button under the title collects pages in a "Saved" list in
// the menu. It lives only in this browser (localStorage); without storage
// nothing is kept.
(function () {
  var KEY = 'acot-read', LAST = 'acot-last', SAVED = 'acot-saved';
  function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private window or blocked storage */ }
  }
  function route() {
    return decodeURIComponent(location.hash.replace(/^#/, '').split('?')[0]).replace(/\.md$/, '');
  }
  function isContent(r) {
    return r && r !== '/' && r.indexOf('/.docs/') !== 0;
  }
  // The top bar's Map link opens the palace at the page being read ("You are here"). Set on each page
  // and again when the link is pressed (the top bar can be redrawn after a page loads).
  function mapLink(a) {
    var r = route();
    a = a || document.querySelector('nav.app-nav a[href*="explore/map"]');
    if (!a) return;
    var base = a.getAttribute('href').split('?')[0];
    a.setAttribute('href', isContent(r) ? base + '?from=' + encodeURIComponent(r.replace(/^\//, '')) : base);
  }
  function record() {
    mapLink();
    var r = route(), h1 = document.querySelector('.markdown-section h1');
    if (!isContent(r) || !h1) return;
    save(LAST, { route: r, title: h1.textContent.trim() });
  }
  // A page counts as read only when it was really read: the end of its text was reached (90% of the way
  // down, or no scrolling needed) and the page was in front of you for 20 seconds. Opening it is not enough.
  var watching = null;
  function textEnd() {
    var end = document.querySelector('.markdown-section .realm, .markdown-section .series-next, .markdown-section .see-also, .markdown-section .mentioned-in, .page-footer');
    var y = window.scrollY || document.documentElement.scrollTop;
    return end ? end.getBoundingClientRect().top + y - window.innerHeight : document.documentElement.scrollHeight - window.innerHeight;
  }
  function watchReading() {
    if (watching) clearInterval(watching);
    var r = route(), secs = 0;
    if (!isContent(r)) return;
    watching = setInterval(function () {
      if (route() !== r) { clearInterval(watching); return; }
      if (document.visibilityState === 'visible') secs++;
      var y = window.scrollY || document.documentElement.scrollTop, stop = textEnd();
      if (secs >= 20 && (stop <= 0 || y >= 0.9 * stop)) {
        clearInterval(watching);
        var read = load(KEY, {});
        read[r] = Date.now();
        save(KEY, read);
        mark();
      }
    }, 1000);
  }
  function mark() {
    var read = load(KEY, {});
    Array.prototype.forEach.call(document.querySelectorAll('.sidebar-nav li:not(.group) > a.page-link[href^="#/"]'), function (a) {
      if (a.closest('.app-sub-sidebar')) return; // the page's own sections are not pages
      var h = decodeURIComponent(a.getAttribute('href').replace(/^#/, '').split('?')[0]).replace(/\.md$/, '');
      a.classList.toggle('read', !!read[h]);
    });
  }
  function resume() {
    var last = load(LAST, null), link = document.getElementById('continue-reading');
    if (!last || last.route === route()) {
      if (link) link.remove();
      return;
    }
    var nav = document.querySelector('.sidebar-nav');
    if (!nav) return;
    if (!link) {
      link = document.createElement('a');
      link.id = 'continue-reading';
      nav.parentNode.insertBefore(link, document.getElementById('saved-pages') || nav);
    }
    link.href = '#' + last.route;
    link.textContent = '▶ Continue: ' + last.title;
    link.title = 'Open the last page you read';
  }
  function saved() { return load(SAVED, []); }
  function isSaved(r) { return saved().some(function (p) { return p.route === r; }); }
  function toggleSaved(r, title) {
    var list = saved();
    var kept = list.filter(function (p) { return p.route !== r; });
    if (kept.length === list.length) kept.push({ route: r, title: title });
    save(SAVED, kept);
  }
  // "Save for later" under the page title
  function saveButton() {
    var old = document.querySelector('.markdown-section .save-page');
    if (old) old.remove();
    var r = route(), h1 = document.querySelector('.markdown-section h1');
    if (!isContent(r) || !h1) return;
    var title = h1.textContent.trim();
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'save-page';
    function paint() {
      var on = isSaved(r);
      btn.textContent = on ? '★' : '☆';
      btn.setAttribute('aria-label', on ? 'Saved, click to remove' : 'Save for later');
      btn.title = on ? 'Saved: click to remove' : 'Save for later';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    btn.addEventListener('click', function () { toggleSaved(r, title); paint(); savedList(); });
    paint();
    // a star at the right end of the meta line under the title; pages without one get it under the title
    var meta = document.querySelector('.markdown-section .reading-time');
    if (meta) meta.appendChild(btn); else h1.parentNode.insertBefore(btn, h1.nextSibling);
  }
  // "Saved (N)" list in the side menu, hidden when empty
  function savedList() {
    var list = saved(), box = document.getElementById('saved-pages');
    if (!list.length) {
      if (box) box.remove();
      return;
    }
    var nav = document.querySelector('.sidebar-nav');
    if (!nav) return;
    var wasOpen = !!(box && box.open);
    if (!box) {
      box = document.createElement('details');
      box.id = 'saved-pages';
      nav.parentNode.insertBefore(box, nav);
    }
    box.textContent = '';
    var sum = document.createElement('summary');
    sum.textContent = '★ Saved (' + list.length + ')';
    box.appendChild(sum);
    var ul = document.createElement('ul');
    list.forEach(function (p) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + p.route;
      a.textContent = p.title;
      var x = document.createElement('button');
      x.type = 'button';
      x.textContent = '×';
      x.setAttribute('aria-label', 'Remove ' + p.title + ' from Saved');
      x.addEventListener('click', function () {
        toggleSaved(p.route, p.title);
        savedList();
        saveButton();
      });
      li.appendChild(a);
      li.appendChild(x);
      ul.appendChild(li);
    });
    box.appendChild(ul);
    box.open = wasOpen;
  }
  // Homepage: the Search button focuses the search box, and the last page read is offered again.
  function home() {
    var btn = document.querySelector('.markdown-section .home-search');
    if (btn && !btn.getAttribute('data-ready')) {
      btn.setAttribute('data-ready', '1');
      btn.addEventListener('click', function () {
        var input = document.querySelector('.srch input');
        if (input && !input.offsetParent) {
          var t = document.querySelector('button.sidebar-toggle');
          if (t) t.click();
        }
        setTimeout(function () { if (input) input.focus(); }, 150);
      });
    }
    var box = document.querySelector('.markdown-section .home-continue'), last = load(LAST, null);
    if (box && last && isContent(last.route)) {
      box.textContent = '';
      var a = document.createElement('a');
      a.href = '#' + last.route;
      a.textContent = '\u25b6 Continue: ' + last.title;
      box.appendChild(a);
      box.hidden = false;
    }
  }

  // Learning paths: "Part 2 of 6" and a Next button at the end of a page, and
  // "2 of 6 read" under each path on Start here (data: .docs/generated/paths.json).
  var paths = null, pathsLoading = null;
  function loadPaths() {
    if (!pathsLoading) {
      pathsLoading = fetch('./.docs/generated/paths.json').then(function (r) { return r.ok ? r.json() : {}; })
        .catch(function () { return {}; }).then(function (d) { paths = d; return d; });
    }
    return pathsLoading;
  }
  function seriesBlock() {
    var old = document.querySelector('.markdown-section .series-next');
    if (old) old.remove();
    var r = route();
    if (!isContent(r)) return;
    loadPaths().then(function (all) {
      var e = all[r.replace(/^\//, '')], sec = document.querySelector('.markdown-section');
      if (!e || !sec || route() !== r || sec.querySelector('.series-next')) return;
      var box = document.createElement('div');
      box.className = 'series-next';
      var t = document.createElement('p');
      t.textContent = 'Part ' + e.pos + ' of ' + e.total + ' in this learning path';
      box.appendChild(t);
      if (e.next) {
        var a = document.createElement('a');
        a.className = 'next-btn';
        a.href = '#/' + e.next.path;
        a.textContent = 'Next: ' + e.next.title + ' \u2192';
        box.appendChild(a);
      } else {
        t.textContent += ' \u2014 you reached the last step.';
      }
      var before = sec.querySelector('.see-also, .page-footer, .docsify-pagination-container');
      if (before) sec.insertBefore(box, before); else sec.appendChild(box);
    });
  }
  // Series bar and route: pages in a series (a prerequisite chain, or a folder ordered with `order`)
  // get a bar above the title ("Part 7 of 8", one segment per step, read ones filled, the current one
  // fills as you scroll) and a "Your route" list of all steps, open on the first step.
  // Data: the "@routes" list in .docs/generated/paths.json. Read state: the history above.
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function seriesBar() {
    ['.series-bar', '.series-route'].forEach(function (q) {
      var old = document.querySelector('.markdown-section ' + q);
      if (old) old.remove();
    });
    var r = route();
    if (!isContent(r)) return;
    loadPaths().then(function (all) {
      var e = all[r.replace(/^\//, '')], sec = document.querySelector('.markdown-section');
      var h1 = sec && sec.querySelector('h1');
      if (!e || e.route === undefined || !all['@routes'] || !h1 || route() !== r || sec.querySelector('.series-bar')) return;
      var rt = all['@routes'][e.route], read = load(KEY, {}), here = '/' + r.replace(/^\//, '');
      var state = function (s, n) { return n + 1 === e.pos ? 'current' : (read['/' + s.path] ? 'done' : 'todo'); };
      var bar = el('nav', 'series-bar');
      bar.setAttribute('aria-label', 'Progress in this series');
      bar.appendChild(el('span', 'series-pos', (rt.name ? rt.name + ' \u00b7 ' : '') + 'Part ' + e.pos + ' of ' + e.total));
      var dots = el('ol', 'series-dots');
      rt.steps.forEach(function (s, n) {
        var li = el('li', state(s, n)), a = el('a');
        a.href = '#/' + s.path;
        a.title = (n + 1) + '. ' + s.title;
        a.setAttribute('aria-label', 'Part ' + (n + 1) + ': ' + s.title + (state(s, n) === 'current' ? ' (this page)' : ''));
        if (state(s, n) === 'current') a.setAttribute('aria-current', 'page');
        li.appendChild(a);
        dots.appendChild(li);
      });
      bar.appendChild(dots);
      var mins = rt.steps[e.pos - 1].min;
      bar.appendChild(el('span', 'series-min', mins ? 'about ' + mins + ' min' : ''));
      h1.parentNode.insertBefore(bar, h1);
      var box = el('details', 'series-route');
      var all_min = rt.steps.reduce(function (a, s) { return a + (s.min || 0); }, 0);
      if (e.pos === 1 && e.total <= 8) box.open = true;
      box.appendChild(el('summary', '', 'Your route through this series (' + e.total + ' steps' + (all_min ? ', about ' + (all_min >= 60 ? Math.floor(all_min / 60) + ' h ' + (all_min % 60) + ' min' : all_min + ' min') : '') + ')'));
      var ol = el('ol', 'series-steps');
      rt.steps.forEach(function (s, n) {
        var li = el('li', state(s, n)), a = el('a');
        a.href = '#/' + s.path;
        if (state(s, n) === 'current') a.setAttribute('aria-current', 'page');
        a.appendChild(el('span', 'series-num', String(n + 1)));
        a.appendChild(el('span', 'series-title', s.title));
        if (s.min) a.appendChild(el('span', 'series-time', s.min + ' min'));
        li.appendChild(a);
        ol.appendChild(li);
      });
      box.appendChild(ol);
      // below the title block (reading time, tags, "Read first / Read next"), so those stay right under the title
      var strip = sec.querySelector('.related-strip'), anchor = strip && strip.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_PRECEDING ? strip : h1;
      anchor.parentNode.insertBefore(box, anchor.nextSibling);
      // the bar and route were added after the page scrolled to a ?id= section: scroll there again
      var id = decodeURIComponent((location.hash.split('?id=')[1] || '').split('&')[0]), target = id && document.getElementById(id);
      if (target) target.scrollIntoView();
      seriesFill();
    });
  }
  // The current segment fills as the page is read (same end-of-text rule as the top bar).
  function seriesFill() {
    var cur = document.querySelector('.series-dots .current');
    if (!cur) return;
    var end = document.querySelector('.markdown-section .realm, .markdown-section .series-next, .markdown-section .see-also, .markdown-section .mentioned-in, .page-footer');
    var y = window.scrollY || document.documentElement.scrollTop;
    var stop = end ? end.getBoundingClientRect().top + y - window.innerHeight : document.documentElement.scrollHeight - window.innerHeight;
    cur.style.setProperty('--fill', Math.round(100 * Math.max(0, Math.min(1, stop > 0 ? y / stop : 1))) + '%');
  }
  window.addEventListener('scroll', seriesFill, { passive: true });
  window.addEventListener('resize', seriesFill);
  // Section progress: each section heading of a page with 3 or more sections gets a line above it,
  // "Section 3 of 7 ▰▰▰▱▱▱▱▱▱▱ · almost done" (drawn by CSS from data-where), so you know how far through the page you are.
  function sectionTracks() {
    var sec = document.querySelector('.markdown-section'), r = route();
    if (!sec || !isContent(r) || /\/README$/.test(r)) return;
    var endEl = sec.querySelector('.realm, .series-next, .see-also, .mentioned-in'), heads = [];
    Array.prototype.forEach.call(sec.querySelectorAll('h2'), function (h) {
      if (!endEl || (h.compareDocumentPosition(endEl) & Node.DOCUMENT_POSITION_FOLLOWING)) heads.push(h);
    });
    if (heads.length < 3) return;
    heads.forEach(function (h, n) {
      var cells = Math.max(1, Math.round(10 * (n + 1) / heads.length)), tag = '';
      if (n + 1 === heads.length) tag = ' \u00b7 last section';
      else if (heads.length >= 4 && n + 2 === heads.length) tag = ' \u00b7 almost done';
      h.setAttribute('data-where', 'Section ' + (n + 1) + ' of ' + heads.length + '  ' + new Array(cells + 1).join('\u25b0') + new Array(11 - cells).join('\u25b1') + tag);
    });
  }
  function startProgress() {
    if (route() !== '/.docs/generated/explore/start-here') return;
    var read = load(KEY, {});
    Array.prototype.forEach.call(document.querySelectorAll('.markdown-section h3'), function (h) {
      var list = h.nextElementSibling;
      if (!list || list.tagName !== 'OL') return;
      var links = Array.prototype.slice.call(list.querySelectorAll(':scope > li > a[href^="#/"]'));
      var done = 0, next = null;
      links.forEach(function (a) {
        var k = decodeURIComponent(a.getAttribute('href').replace(/^#/, '').split('?')[0]).replace(/\.md$/, '');
        if (read[k]) done++; else if (!next) next = a;
      });
      if (!done) return;
      var p = document.createElement('p');
      p.className = 'path-progress';
      p.textContent = done + ' of ' + links.length + ' read';
      if (next) {
        p.appendChild(document.createTextNode(' \u00b7 '));
        var n = document.createElement('a');
        n.href = next.getAttribute('href');
        n.textContent = 'Next: ' + next.textContent;
        p.appendChild(n);
      }
      h.parentNode.insertBefore(p, list);
    });
  }

  // Move reading history and saved pages to another browser: a JSON file, no account.
  function exportData() {
    var data = { app: 'acupoftea', version: 1, read: load(KEY, {}), last: load(LAST, null), saved: saved(), pos: load('aCupOfTea-pos', {}) };
    var url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = 'acupoftea-reading-data.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function importData(text) {
    var d = JSON.parse(text);
    if (!d || d.app !== 'acupoftea' || typeof d.read !== 'object' || !Array.isArray(d.saved)) throw new Error('not a reading-data file');
    var read = load(KEY, {});
    Object.keys(d.read).forEach(function (k) {
      if (typeof d.read[k] === 'number' && k.charAt(0) === '/') read[k] = Math.max(read[k] || 0, d.read[k]);
    });
    save(KEY, read);
    var have = saved();
    d.saved.forEach(function (p) {
      if (p && typeof p.route === 'string' && typeof p.title === 'string' && p.route.charAt(0) === '/' &&
          !have.some(function (q) { return q.route === p.route; })) have.push({ route: p.route, title: p.title });
    });
    save(SAVED, have);
    // where pages were left (.docs/scroll-memory.js): keep the newer record per page, at most 60 pages
    if (d.pos && typeof d.pos === 'object') {
      var pos = load('aCupOfTea-pos', {});
      Object.keys(d.pos).forEach(function (k) {
        var p = d.pos[k];
        if (k.charAt(0) === '/' && p && typeof p.t === 'number' && typeof p.f === 'number' && (!pos[k] || pos[k].t < p.t)) {
          pos[k] = { f: p.f, t: p.t };
          if (typeof p.h === 'string' && typeof p.o === 'number') { pos[k].h = p.h; pos[k].o = p.o; }
        }
      });
      var keys = Object.keys(pos).sort(function (x, y) { return pos[y].t - pos[x].t; }).slice(0, 60), kept = {};
      keys.forEach(function (k) { kept[k] = pos[k]; });
      save('aCupOfTea-pos', kept);
    }
    if (d.last && typeof d.last.route === 'string' && !load(LAST, null)) save(LAST, { route: d.last.route, title: String(d.last.title || '') });
  }
  function dataButtons() {
    var menu = document.getElementById('theme-menu');
    if (!menu || menu.querySelector('.data-row')) return;
    var row = document.createElement('div');
    row.className = 'data-row';
    var note = document.createElement('span');
    row.appendChild(note);
    function btn(label, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.addEventListener('click', fn);
      row.appendChild(b);
    }
    var file = document.createElement('input');
    file.type = 'file';
    file.accept = 'application/json,.json';
    file.hidden = true;
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      f.text().then(function (t) {
        importData(t);
        note.textContent = 'Imported';
        mark(); savedList(); saveButton(); startProgress();
      }, function () { note.textContent = 'Could not read the file'; }).catch(function () { note.textContent = 'Not a reading-data file'; });
      file.value = '';
    });
    note.textContent = 'Reading data';
    btn('Export', exportData);
    btn('Import', function () { file.click(); });
    row.appendChild(file);
    menu.appendChild(row);
  }

  document.addEventListener('pointerdown', function (e) {
    var a = e.target.closest && e.target.closest('nav.app-nav a[href*="explore/map"]');
    if (a) mapLink(a);
  }, true);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('nav.app-nav a[href*="explore/map"]');
    if (a) mapLink(a);
  }, true);
  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    hook.doneEach(function () {
      // the link shows the page read before this one, so refresh it first, then record this page
      resume();
      record();
      watchReading();
      sectionTracks();
      setTimeout(function () { mapLink(); }, 300); // the top bar can be redrawn just after the page
      saveButton();
      savedList();
      home();
      seriesBlock();
      seriesBar();
      startProgress();
      dataButtons();
      setTimeout(dataButtons, 300); // the theme menu is built just after the first page
      mark();
      setTimeout(mark, 300); // Docsify redraws the menu after the page loads
    });
  });
})();
