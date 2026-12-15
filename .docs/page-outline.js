// Page outline: on screens 1100px and wider a minimal rail of ticks sits on the
// right edge, halfway down the window (one tick per h2/h3, the section being
// read is the long green one). Hover, focus or tap opens it into a small card
// with the section names; the card scrolls the current section into view.
// Narrower screens (phones, small tablets) get a round "On this page" button
// above the back-to-top button; it opens a bottom sheet with the same list.
// It replaces the abandoned docsify-plugin-toc (the sidebar no longer lists
// the sections: subMaxLevel is 0 in config.js).
(function () {
  var MIN_WIDTH = 1100;
  var observer = null;
  var wide = null;
  function build() {
    document.querySelectorAll('aside.page-outline, .po-fab, .po-sheet, .po-scrim').forEach(function (n) { n.remove(); });
    if (observer) { observer.disconnect(); observer = null; }
    wide = window.innerWidth >= MIN_WIDTH;
    var heads = document.querySelectorAll('.markdown-section h2[id], .markdown-section h3[id]');
    if (heads.length < 2) return;
    var aside = document.createElement('aside');
    aside.className = wide ? 'page-outline' : 'po-sheet';
    aside.setAttribute('aria-label', 'On this page');
    if (wide) aside.tabIndex = 0; // a tap or a Tab key press opens the card (:focus-within)
    var list = document.createElement('nav');
    list.className = 'po-list';
    var title = document.createElement('p');
    title.textContent = 'On this page';
    list.appendChild(title);
    var links = {};
    var base = '#' + location.hash.replace(/^#/, '').split('?')[0] + '?id=';
    Array.prototype.forEach.call(heads, function (h) {
      var a = document.createElement('a');
      a.href = base + h.id;
      a.textContent = h.textContent.trim();
      a.className = h.tagName === 'H3' ? 'sub' : '';
      list.appendChild(a);
      links[h.id] = a;
    });
    aside.appendChild(list);
    document.body.appendChild(aside);
    var open = function () {};
    if (!wide) {
      var fab = document.createElement('button');
      fab.type = 'button'; fab.className = 'po-fab'; fab.setAttribute('aria-label', 'On this page'); fab.setAttribute('aria-expanded', 'false');
      fab.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h13"/></svg>';
      var scrim = document.createElement('div');
      scrim.className = 'po-scrim';
      open = function (on) {
        document.body.classList.toggle('po-open', on);
        fab.setAttribute('aria-expanded', String(on));
        if (on) { var cur = list.querySelector('a.active'); if (cur) list.scrollTop = Math.max(0, cur.offsetTop - list.clientHeight / 2); }
      };
      fab.addEventListener('click', function () { open(!document.body.classList.contains('po-open')); });
      scrim.addEventListener('click', function () { open(false); });
      list.addEventListener('click', function (e) { if (e.target.closest('a')) open(false); });
      document.body.appendChild(scrim);
      document.body.appendChild(fab);
    }
    function show(id) {
      Object.keys(links).forEach(function (k) { links[k].classList.remove('active'); });
      var a = links[id];
      a.classList.add('active');
      if (!wide || !aside.matches(':hover, :focus-within')) {
        // keep the current entry in view for when the card opens
        var top = a.offsetTop - list.clientHeight / 2 + a.offsetHeight / 2;
        list.scrollTop = Math.max(0, top);
      }
    }
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting && links[e.target.id]) show(e.target.id); });
    }, { rootMargin: '0px 0px -75% 0px' });
    Array.prototype.forEach.call(heads, function (h) { observer.observe(h); });
  }
  var timer = null;
  window.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (wide !== null && wide !== (window.innerWidth >= MIN_WIDTH)) build();
    }, 200);
  });
  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    hook.doneEach(build);
  });
})();
