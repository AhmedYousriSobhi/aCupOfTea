// Hover-to-peek link previews: on a device with a real mouse, resting on (or tabbing to) an internal link in a
// page shows a small card with the target page's title, kind, level, reading time and summary, so a reader can
// get the context without leaving the place. The text comes from the search index (.docs/index-titles.json,
// loaded on the first hover, no page fetch); without it (a local preview) nothing is shown. Never on touch.
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  var DELAY = 300, GAP = 8, MARGIN = 8;
  var index = null, loading = null, card = null, timer = null, link = null, seq = 0;

  function load() {
    if (index) return Promise.resolve(index);
    if (loading) return loading;
    loading = fetch('./.docs/index-titles.json').then(function (r) {
      if (!r.ok) throw new Error('missing');
      return r.json();
    }).then(function (pages) {
      var map = {};
      (Array.isArray(pages) ? pages : []).forEach(function (p) { if (p && p.path) map[p.path] = p; });
      index = map;
      return map;
    }).catch(function () { index = {}; return index; });
    return loading;
  }

  // "#/fields/a/b.md?id=x" -> "fields/a/b.md"; a folder address ("#/fields/a/") -> its README.md.
  function pathOf(hash) {
    var s = hash.replace(/^#\/?/, '').split('?')[0].split('#')[0];
    try { s = decodeURIComponent(s); } catch (e) { return ''; }
    if (!s || s.slice(-1) === '/') s += 'README.md';
    return /\.md$/.test(s) ? s : s + '.md';
  }
  function here() { return pathOf(location.hash); }

  function entry(a) {
    var href = a.getAttribute('href') || '';
    if (href.indexOf('#/') !== 0 || a.target === '_blank') return null;
    if (a.closest('pre, code, .section-link-copy') || (a.querySelector('img, svg') && !a.textContent.trim())) return null;
    var path = pathOf(href);
    if (!path || path === here()) return null;
    var e = index[path] || index[path.replace(/\/README\.md$/, '/README.md')];
    if (!e) return null;
    var text = (e.desc || '').trim();
    return text ? e : null;
  }

  function close() {
    clearTimeout(timer);
    timer = null;
    seq++;
    if (link) { link.removeAttribute('aria-describedby'); link = null; }
    if (card) { card.remove(); card = null; }
  }

  function meta(e) {
    var bits = [];
    if (e.type) bits.push(String(e.type).replace(/^./, function (c) { return c.toUpperCase(); }));
    if (e.level) bits.push(String(e.level).replace(/^./, function (c) { return c.toUpperCase(); }));
    if (e.min) bits.push(e.min + ' min read');
    return bits.join(' · ');
  }

  function place() {
    var r = link.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var left = Math.min(Math.max(MARGIN, r.left), Math.max(MARGIN, vw - w - MARGIN));
    var below = vh - r.bottom - GAP - MARGIN, above = r.top - GAP - MARGIN;
    var top = (below >= h || below >= above) ? r.bottom + GAP : r.top - GAP - h;
    top = Math.min(Math.max(MARGIN, top), Math.max(MARGIN, vh - h - MARGIN));
    card.style.left = left + 'px';
    card.style.top = top + 'px';
  }

  function show(a, e) {
    close();
    link = a;
    card = document.createElement('div');
    card.className = 'link-preview';
    card.id = 'link-preview';
    card.setAttribute('role', 'tooltip');
    var t = document.createElement('div');
    t.className = 'lp-title';
    t.textContent = e.title || e.label || '';
    var m = document.createElement('div');
    m.className = 'lp-meta';
    m.textContent = meta(e);
    var s = document.createElement('div');
    s.className = 'lp-summary';
    s.textContent = e.desc;
    card.appendChild(t);
    if (m.textContent) card.appendChild(m);
    card.appendChild(s);
    document.body.appendChild(card);
    a.setAttribute('aria-describedby', card.id);
    place();
    card.classList.add('open');
  }

  function arm(a) {
    if (a === link) return;
    close();
    var mine = ++seq;
    timer = setTimeout(function () {
      load().then(function () {
        if (mine !== seq) return;
        var e = entry(a);
        if (e) show(a, e);
      });
    }, DELAY);
  }

  function target(ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('.markdown-section a[href]') : null;
    return a || null;
  }

  document.addEventListener('mouseover', function (ev) {
    var a = target(ev);
    if (a) { if (index && !entry(a)) return; arm(a); }
  });
  document.addEventListener('mouseout', function (ev) {
    var a = target(ev);
    if (a && !(ev.relatedTarget && a.contains(ev.relatedTarget))) close();
  });
  document.addEventListener('focusin', function (ev) {
    var a = target(ev);
    if (a) arm(a);
  });
  document.addEventListener('focusout', function (ev) { if (target(ev)) close(); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') close(); });
  window.addEventListener('scroll', close, { passive: true, capture: true });
  window.addEventListener('hashchange', close);
  window.addEventListener('resize', close);
})();
