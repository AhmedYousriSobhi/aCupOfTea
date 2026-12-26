// The realm around a page: a wide-angle view that keeps your place.
//
// Under a page that takes part in relations, a folded "Realm around this page" opens a small
// panel built from the generated indexes (objects.json, relationships.json, domains.json, read
// once the page is idle, so reading starts first):
//   * the worlds (subjects) the page belongs to, each linking to its Explore page;
//   * Before / After / Beside: what to read first, what builds on it, what is related;
//   * where the realm branches into other worlds, with the pages that lead there.
// Every neighbour can be peeked at: the panel moves to it and shows its summary, while the page
// you are reading stays put. A trail shows where you have been, with Back and "Leave realm"
// (back to the start); "Open this page" is the only thing that navigates. Nothing is stored.
(function () {
  var BASE = './.docs/generated/';
  var loaded = null;
  var BRANCH_DOMAINS = 5;  // other worlds shown under "Branches into"
  var BRANCH_PAGES = 4;    // pages listed per other world

  function load() {
    if (!loaded) {
      var get = function (name) {
        return fetch(BASE + name).then(function (r) {
          if (!r.ok) throw new Error(name + ' ' + r.status);
          return r.json();
        });
      };
      loaded = Promise.all([get('objects.json'), get('relationships.json'), get('domains.json')])
        .then(function (a) {
          var byPath = {};
          Object.keys(a[0]).forEach(function (id) { byPath[a[0][id].path] = id; });
          return { objects: a[0], rel: a[1], domains: a[2], byPath: byPath };
        });
      loaded.catch(function () { loaded = null; }); // try again on the next page
    }
    return loaded;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function uniq(list) {
    var seen = {};
    return list.filter(function (x) { if (seen[x]) return false; seen[x] = 1; return true; });
  }

  // ids of the pages around one page, by role
  function around(d, id) {
    var r = d.rel[id] || {};
    var ok = function (x) { return d.objects[x] && x !== id; };
    var before = uniq((r.prerequisites || []).filter(ok));
    var after = uniq((r.prerequisite_of || []).filter(ok));
    var taken = {};
    before.concat(after).forEach(function (x) { taken[x] = 1; });
    var beside = uniq((r.related || []).concat(r.related_by || [])).filter(function (x) { return ok(x) && !taken[x]; });
    return { before: before, after: after, beside: beside };
  }

  function neighbours(d, id) {
    var a = around(d, id);
    return a.before.concat(a.after, a.beside);
  }

  function route(d, id) { return '#/' + d.objects[id].path.replace(/\.md$/, ''); }

  // "Short name: a long subtitle" shows as the short name in lists; the full title stays as a tooltip
  function shortTitle(t) {
    var i = t.indexOf(':');
    return t.length > 48 && i >= 2 ? t.slice(0, i) : t;
  }

  function worldLabel(d, key) { return (d.domains[key] && d.domains[key].label) || key; }

  // other worlds reached from the start page within two steps: [{key, ids}], biggest first
  function branches(d, start) {
    var own = {};
    (d.objects[start].domains || []).forEach(function (x) { own[x] = 1; });
    var ring = {};
    neighbours(d, start).forEach(function (n) {
      ring[n] = 1;
      neighbours(d, n).forEach(function (m) { if (m !== start) ring[m] = 1; });
    });
    var out = {};
    Object.keys(ring).forEach(function (id) {
      (d.objects[id].domains || []).forEach(function (dom) {
        if (own[dom]) return;
        (out[dom] = out[dom] || []).push(id);
      });
    });
    return Object.keys(out).sort(function (a, b) { return out[b].length - out[a].length || (a < b ? -1 : 1); })
      .slice(0, BRANCH_DOMAINS).map(function (k) { return { key: k, ids: out[k].sort() }; });
  }

  // The way back: opening a neighbour from the realm remembers where you started, and the next
  // page shows "Back to <start page>" until you use it or dismiss it. Kept for this tab only.
  var KEY = 'realm-from';
  function remember(from) {
    try { sessionStorage.setItem(KEY, JSON.stringify(from)); } catch (e) { /* storage blocked: no way-back bar */ }
  }
  function recall() {
    try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function forget() {
    try { sessionStorage.removeItem(KEY); } catch (e) { /* nothing to clear */ }
  }

  function showReturn() {
    var section = document.querySelector('.markdown-section');
    if (!section) return;
    var old = section.querySelector('.realm-return');
    if (old) old.remove();
    var from = recall();
    if (!from || !from.href) return;
    if (from.href === location.hash.split('?')[0]) { forget(); return; } // you are back
    var bar = el('div', 'realm-return');
    bar.appendChild(el('span', null, 'You left the realm of '));
    var a = el('a', null, '\u21a9 ' + shortTitle(from.title));
    a.href = from.href;
    a.title = from.title;
    a.addEventListener('click', forget);
    bar.appendChild(a);
    var x = el('button', null, 'Dismiss');
    x.type = 'button';
    x.addEventListener('click', function () { forget(); bar.remove(); });
    bar.appendChild(x);
    section.insertBefore(bar, section.firstChild);
  }

  function build(d, startId, container) {
    var trail = [startId];
    var body = el('div', 'realm-body');
    container.appendChild(body);

    function current() { return trail[trail.length - 1]; }

    function peek(id) {
      if (current() !== id) trail.push(id);
      render();
    }

    function item(id) {
      var o = d.objects[id];
      var b = el('button', 'realm-item');
      b.type = 'button';
      b.title = o.title;
      b.appendChild(el('span', 'realm-item-title', shortTitle(o.title)));
      var worlds = (o.domains || []).map(function (x) { return worldLabel(d, x); }).join(' · ');
      if (worlds) b.appendChild(el('span', 'realm-item-meta', worlds));
      b.addEventListener('click', function () { peek(id); });
      return b;
    }

    function column(title, hint, ids) {
      var col = el('div', 'realm-col');
      col.appendChild(el('h4', null, title));
      col.appendChild(el('p', 'realm-hint', hint));
      if (!ids.length) col.appendChild(el('p', 'realm-none', 'nothing here'));
      ids.forEach(function (id) { col.appendChild(item(id)); });
      return col;
    }

    function render() {
      var id = current();
      var o = d.objects[id];
      body.textContent = '';

      // where you are in the realm, and the way out
      var bar = el('div', 'realm-trail');
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', 'Realm trail');
      trail.forEach(function (tid, i) {
        if (i) bar.appendChild(el('span', 'realm-sep', '›'));
        var last = i === trail.length - 1;
        var t = el(last ? 'span' : 'button', last ? 'realm-here' : 'realm-step', shortTitle(d.objects[tid].title));
        t.title = d.objects[tid].title;
        if (!last) {
          t.type = 'button';
          t.addEventListener('click', function () { trail = trail.slice(0, i + 1); render(); });
        }
        bar.appendChild(t);
      });
      if (trail.length > 1) {
        var back = el('button', 'realm-back', '↩ Back');
        back.type = 'button';
        back.addEventListener('click', function () { trail.pop(); render(); });
        var leave = el('button', 'realm-leave', 'Leave realm');
        leave.type = 'button';
        leave.addEventListener('click', function () { trail = [startId]; render(); });
        bar.appendChild(back);
        bar.appendChild(leave);
      }
      if (trail.length > 1) body.appendChild(bar);

      // the page in focus
      var card = el('div', 'realm-card');
      card.setAttribute('aria-live', 'polite');
      card.appendChild(el('h3', null, o.title));
      var facts = [];
      if (o.level) facts.push(o.level.charAt(0).toUpperCase() + o.level.slice(1));
      if (o.reading_time_min) facts.push(o.reading_time_min + ' min read');
      if (facts.length) card.appendChild(el('p', 'realm-facts', facts.join(' · ')));
      if (o.summary) card.appendChild(el('p', 'realm-summary', o.summary));
      var worlds = el('p', 'realm-worlds');
      (o.domains || []).forEach(function (dom) {
        var a = el('a', 'chip', worldLabel(d, dom));
        a.href = '#/.docs/generated/explore/domains/' + dom;
        worlds.appendChild(a);
      });
      card.appendChild(worlds);
      if (id !== startId) {
        var open = el('a', 'realm-open', 'Open this page');
        open.href = route(d, id);
        open.addEventListener('click', function () {
          remember({ href: route(d, startId), title: d.objects[startId].title });
        });
        card.appendChild(open);
      } else {
        card.appendChild(el('p', 'realm-hint', 'You are reading this page. Pick a neighbour to look at it from here.'));
      }
      body.appendChild(card);

      // the neighbourhood of the page in focus
      var a = around(d, id);
      var cols = el('div', 'realm-cols');
      cols.appendChild(column('Before', 'read first', a.before));
      cols.appendChild(column('After', 'builds on it', a.after));
      cols.appendChild(column('Beside', 'related', a.beside));
      body.appendChild(cols);

      // other worlds the whole realm (of the page you are reading) reaches
      var br = branches(d, startId);
      if (br.length) {
        var box = el('div', 'realm-branches');
        box.appendChild(el('h4', null, 'Branches into other worlds'));
        br.forEach(function (b) {
          var row = el('div', 'realm-branch');
          var name = el('a', 'realm-world', worldLabel(d, b.key));
          name.href = '#/.docs/generated/explore/domains/' + b.key;
          row.appendChild(name);
          b.ids.slice(0, BRANCH_PAGES).forEach(function (bid) { row.appendChild(item(bid)); });
          if (b.ids.length > BRANCH_PAGES) {
            row.appendChild(el('span', 'realm-more', '+' + (b.ids.length - BRANCH_PAGES) + ' more in this world'));
          }
          box.appendChild(row);
        });
        body.appendChild(box);
      }
    }
    render();
  }

  function mount(file) {
    load().then(function (d) {
      var section = document.querySelector('.markdown-section');
      if (!section || section.querySelector('.realm')) return;
      var id = d.byPath[file];
      if (!id || !neighbours(d, id).length) return; // not in the index, or an island
      var box = el('details', 'realm');
      box.appendChild(el('summary', null, '🔭 Realm around this page'));
      var inner = el('div', 'realm-inner');
      box.appendChild(inner);
      var built = false;
      box.addEventListener('toggle', function () {
        if (box.open && !built) {
          built = true;
          build(d, id, inner);
          var nav = document.querySelector('nav.app-nav a[href*="explore/map"]');
          if (nav) { // the palace opens in this page's room, with the page marked
            var here = el('a', 'realm-palace', '\ud83d\uddfa Show this page in the palace');
            here.href = nav.getAttribute('href').split('?')[0] + '?from=' + encodeURIComponent(file.replace(/^\//, '').replace(/\.md$/, ''));
            inner.appendChild(here);
          }
        }
      });
      var anchor = section.querySelector('.see-also, .mentioned-in, .page-footer');
      section.insertBefore(box, anchor); // a null anchor appends
    }).catch(function () { /* no indexes: no panel */ });
  }

  function whenIdle(fn) {
    if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 3000 });
    else setTimeout(fn, 1500);
  }

  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook, vm) {
    hook.doneEach(function () {
      var file = vm.route.file || '';
      if (!file || file === 'README.md' || file.indexOf('.docs/') === 0) return;
      showReturn();
      whenIdle(function () { if (vm.route.file === file) mount(file); });
    });
  });
})();
