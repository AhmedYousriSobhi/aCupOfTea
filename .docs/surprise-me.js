// "Surprise me": a link at the top of the side menu that opens a random
// content page from the menu (not a folder index, not a generated page, not
// the page already open, not a draft). Good for a coffee break, and resurfaces old pages.
// Which pages are drafts comes from .docs/index-titles.json, loaded on the first click; without
// that file (a local preview) every page can come up.
(function () {
  function pages() {
    var seen = {};
    return Array.prototype.map.call(document.querySelectorAll('.sidebar-nav a[href^="#/"]'), function (a) {
      return a.getAttribute('href').split('?')[0];
    }).filter(function (h) {
      if (seen[h] || /\/README(\.md)?$|^#\/$|^#\/\.docs\//.test(h)) return false;
      seen[h] = true;
      return true;
    });
  }

  var drafts;
  function loadDrafts() {
    drafts = drafts || fetch('./.docs/index-titles.json').then(function (r) {
      return r.ok ? r.json() : [];
    }).then(function (all) {
      var out = {};
      all.forEach(function (p) { if (p.draft) out['#/' + p.path.replace(/\.md$/, '')] = true; });
      return out;
    }).catch(function () { return {}; });
    return drafts;
  }

  function go(e) {
    e.preventDefault();
    loadDrafts().then(function (skip) {
      var here = location.hash.split('?')[0];
      var list = pages().filter(function (h) { return h !== here && !skip[h.replace(/\.md$/, '')]; });
      if (list.length) location.hash = list[Math.floor(Math.random() * list.length)].slice(1);
    });
  }

  function add() {
    var nav = document.querySelector('.sidebar-nav');
    if (!nav || document.getElementById('surprise-me')) return;
    var a = document.createElement('a');
    a.id = 'surprise-me';
    a.href = '#/';
    a.textContent = '🎲 Surprise me';
    a.title = 'Open a random page';
    a.addEventListener('click', go);
    nav.parentNode.insertBefore(a, nav);
  }

  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    hook.doneEach(add);
  });
})();
