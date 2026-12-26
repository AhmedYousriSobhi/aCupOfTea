/* config.js */
try {
// Docsify settings, and the one page behaviour that is not a plugin.
// Kept in a file rather than inline in index.html: the site's
// Content-Security-Policy allows scripts from files only, so a script
// injected into a page cannot run.
window.$docsify = Object.assign(window.$docsify || {}, {
  name: 'aCupOfTea',
  repo: 'AhmedYousriSobhi/aCupOfTea',
  // basePath: '../', // Tell docsify to look for the markdown files in the parent directory
  loadSidebar: './.docs/_sidebar.md',
  loadNavbar: './.docs/_navbar.md',
  notFoundPage: './.docs/_404.md',
  relativePath: false, // Use relative paths for sidebar and navbar links
  // The page's sections are shown by .docs/page-outline.js (a rail, or a button and sheet on narrow
  // screens), so the sidebar does not list them.
  subMaxLevel: 0,
  auto2top: true,
  plugins: [window.themeToggle, function (hook) {
    // Docsify 5's auto2top leaves the window where it was (the window, not an
    // inner box, is the scroller), so Next opened the next page mid-page:
    // start every page at its top unless the link names a section.
    hook.doneEach(function () {
      if (!/[?&]id=/.test(location.hash)) window.scrollTo(0, 0);
    });
  }],
   pagination: {
    previousText: 'Previous',
    nextText: 'Next',
    crossChapter: true,
    crossChapterText: true,
  },
  // Configure the tabs plugin
  tabs: {
    persist: true,      // stay on the same tab when refreshing
    sync: true,         // sync tabs with same label across page
    theme: 'classic',   // 'classic' or 'material'
  },
  // Add this to help Docsify match URLs to the sidebar entries
  alias: {
    '/(.*)/_sidebar.md': './.docs/_sidebar.md',
    '/(.*)/_navbar.md': './.docs/_navbar.md'
  },
});

// On phones the sidebar covers the page: close it after any page or section
// link in it is tapped (and "Surprise me"), so the reader sees the page they
// chose, not the menu. Docsify 5 leaves the menu open otherwise.
document.addEventListener('click', function (e) {
  var link = e.target.closest && e.target.closest('.sidebar-nav a[href^="#/"], #surprise-me');
  if (!link || window.innerWidth > 768) return;
  setTimeout(function () {
    var open = document.querySelector('aside.sidebar.show');
    var toggle = document.querySelector('button.sidebar-toggle');
    if (open && toggle) toggle.click();
  }, 0);
});

// Phones hide the GitHub corner (the theme button takes its place in the top
// bar), so the side menu ends with a link to the repository instead.
window.$docsify.plugins = [].concat(window.$docsify.plugins || [], function (hook) {
  hook.doneEach(function () {
    var nav = document.querySelector('.sidebar-nav');
    if (!nav || document.getElementById('menu-github')) return;
    var p = document.createElement('p');
    p.id = 'menu-github';
    var a = document.createElement('a');
    a.href = 'https://github.com/AhmedYousriSobhi/aCupOfTea';
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Source on GitHub';
    p.appendChild(a);
    nav.parentNode.insertBefore(p, nav.nextSibling);
  });
});

} catch (e) { console.error("config.js", e); }
/* math.js */
try {
// Formulas. A line that is only $$...$$ is shown as a display formula with
// KaTeX (pages stay plain LaTeX, which GitHub also renders). Lines inside code
// fences are left alone, and inline $...$ is not touched, so shell snippets and
// prices never turn into maths.
(function () {
  var FENCE = /^\s*(```|~~~)/;
  var BLOCK = /^\s*\$\$(.+?)\$\$\s*$/;
  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function protect(md) {
    var fence = false;
    return md.split('\n').map(function (line) {
      if (FENCE.test(line)) { fence = !fence; return line; }
      var m = !fence && line.match(BLOCK);
      return m ? '\n<div class="math-block" data-tex="' + esc(m[1].trim()) + '"></div>\n' : line;
    }).join('\n');
  }
  function render() {
    if (typeof katex === 'undefined') return;
    Array.prototype.forEach.call(document.querySelectorAll('.math-block[data-tex]'), function (el) {
      try {
        katex.render(el.getAttribute('data-tex'), el, { displayMode: true, throwOnError: false });
      } catch (e) {
        el.textContent = el.getAttribute('data-tex');
      }
      el.removeAttribute('data-tex');
    });
  }
  // KaTeX itself is loaded by .docs/lazy-libs.js only on pages with a formula,
  // which then calls this.
  window.renderMath = render;
  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    hook.beforeEach(protect);
    hook.doneEach(render);
  });
})();

} catch (e) { console.error("math.js", e); }
/* lazy-libs.js */
try {
// Heavy libraries load only on pages that need them: Mermaid (about 1.5 MB) for
// a page with a ```mermaid block, KaTeX for a page with a $$ formula line
// (.docs/math.js marks those), and the palace (our own .docs/palace.js and .css) for the
// Map page, which has a <div id="palace">, and Ari's bar (.docs/ari-bar.js and .css) for the home page (<div id="ari-bar">). Versions stay pinned here, like in index.html.
(function () {
  // [address, integrity hash]; `check_pins.py --sri --write` fills the hashes
  // The Map page opened as map?from=<route> (top bar, "Find in the palace") opens in that page's room.
  function fromRoute() {
    var m = /[?&]from=([^&]*)/.exec(location.hash);
    try { return m ? decodeURIComponent(m[1]) : null; } catch (e) { return null; }
  }
  var LIBS = {
    mermaid: {
      js: ['https://cdn.jsdelivr.net/npm/mermaid@12.2.0/dist/mermaid.min.js', 'sha384-8xUhuLNMjW/cI2Dacg3DR4WliYznvIg0LVG1stctThKD/YVrJFI9TNCFxft5NYgp'],
    },
    katex: {
      css: ['https://cdn.jsdelivr.net/npm/katex@0.19.0/dist/katex.min.css', 'sha384-3rdsX6e5mueWyoweR9NIVmtEsUkokpBT/0ALqKKIBMr9j4qhHkaIkAcGgsE6uVlp'],
      js: ['https://cdn.jsdelivr.net/npm/katex@0.19.0/dist/katex.min.js', 'sha384-QFFtAGzvvj+bfgCGxXJlNZZR1nXEZgvG8tDLCCY1F19xl20WlfTYgguB4VcNdxYk'],
    },
    palace: { css: ['.docs/palace.css'], js: ['.docs/palace.js'] },   // this site's own files: no hash
    ari: { css: ['.docs/ari-bar.css'], js: ['.docs/ari-bar.js'] },
  };
  function attach(el, attr, pair) {
    el[attr] = pair[0];
    if (pair[1]) { el.integrity = pair[1]; el.crossOrigin = 'anonymous'; }
    document.head.appendChild(el);
  }
  var loading = {};

  // Loads a library once and resolves when its script has run.
  function load(name) {
    if (loading[name]) return loading[name];
    var lib = LIBS[name];
    loading[name] = new Promise(function (resolve, reject) {
      if (lib.css) {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        attach(link, 'href', lib.css);
      }
      var s = document.createElement('script');
      s.onload = resolve;
      s.onerror = function () { delete loading[name]; reject(new Error('could not load ' + name)); };
      attach(s, 'src', lib.js);
    });
    return loading[name];
  }
  window.lazyLibs = { load: load, LIBS: LIBS };

  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    // ```mermaid blocks become <div class="mermaid"> (what docsify-mermaid did)
    hook.afterEach(function (html, next) {
      if (html.indexOf('data-lang="mermaid"') < 0) return next(html);
      var box = document.createElement('div');
      box.innerHTML = html;
      box.querySelectorAll('pre[data-lang=mermaid]').forEach(function (pre) {
        var div = document.createElement('div');
        div.className = 'mermaid';
        div.textContent = pre.textContent;
        pre.parentNode.replaceChild(div, pre);
      });
      next(box.innerHTML);
    });
    var stopPalace = null;
    hook.doneEach(function () {
      if (stopPalace) { stopPalace(); stopPalace = null; }   // left the Map page: drop its listeners
      var palace = document.querySelector('.markdown-section #palace');
      if (palace) {
        load('palace').then(function () {
          if (palace.isConnected && !stopPalace) stopPalace = window.palace.mount(palace, { from: fromRoute() });
        }).catch(function (e) { console.warn(e.message); });
      }
      var bar = document.querySelector('.markdown-section #ari-bar');
      if (bar) {
        load('ari').then(function () { if (bar.isConnected) window.ariBar.mount(bar); }).catch(function (e) { console.warn(e.message); });
      }
      if (document.querySelector('.markdown-section .mermaid:not([data-processed])')) {
        load('mermaid').then(function () {
          if (!window.__mermaidReady) { mermaid.initialize({ startOnLoad: false }); window.__mermaidReady = true; }
          return mermaid.run({ querySelector: '.markdown-section .mermaid:not([data-processed])' });
        }).catch(function (e) { console.warn(e.message); });
      }
      if (document.querySelector('.markdown-section .math-block[data-tex]')) {
        load('katex').then(function () { if (window.renderMath) window.renderMath(); })
          .catch(function (e) { console.warn(e.message); });
      }
    });
  });
})();

} catch (e) { console.error("lazy-libs.js", e); }
/* phone-tables.js */
try {
// Phone tables. A 2-4 column table squeezes into narrow columns on a phone, so
// each row is shown as a small card (first cell as the title, the other cells
// labelled by their column heading). Wider tables keep their grid and scroll
// sideways. The layout itself lives in the CSS in index.html (table.stack).
(function () {
  function prepare() {
    var tables = document.querySelectorAll('.markdown-section table');
    Array.prototype.forEach.call(tables, function (t) {
      var heads = Array.prototype.map.call(t.querySelectorAll('thead th'), function (h) {
        return h.textContent.trim();
      });
      if (heads.length < 2 || heads.length > 4) return;
      t.classList.add('stack');
      Array.prototype.forEach.call(t.querySelectorAll('tbody tr'), function (tr) {
        Array.prototype.forEach.call(tr.children, function (td, i) {
          if (i > 0 && heads[i]) td.setAttribute('data-label', heads[i]);
        });
      });
    });
  }
  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    hook.doneEach(prepare);
  });
})();

} catch (e) { console.error("phone-tables.js", e); }
/* load-error.js */
try {
// When a page's Markdown cannot be fetched, Docsify shows an empty page headed
// "0 -" (the request failed before any answer) or "503 -". Replace that with an
// honest message: ask for the same file once more and say what happened
// (it answered after all, the file is missing, the server errored, or the
// connection failed), with a Try again button. A page that does not exist keeps
// its own 404 page (notFoundPage in config.js). A first retry runs by itself.
(function () {
  function failed() {
    var h = document.querySelector('.markdown-section h1');
    return !!h && /^\s*(0|5\d\d)\s+-/.test(h.textContent);
  }

  function file() {
    var path = decodeURIComponent((location.hash || '#/').replace(/^#\/?/, '').split('?')[0]);
    if (path === '' || /\/$/.test(path)) path += 'README';
    return path + '.md';
  }

  function show() {
    if (!failed()) return;
    var f = file();
    var sec = document.querySelector('.markdown-section');
    var h = document.createElement('h1');
    h.textContent = 'This page could not be loaded';
    var p = document.createElement('p');
    p.textContent = 'Checking what went wrong...';
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'load-retry';
    b.textContent = 'Try again';
    b.addEventListener('click', function () { location.reload(); });
    sec.replaceChildren(h, p, b);
    document.title = 'Page not loaded - aCupOfTea';

    var hash = location.hash;
    var key = 'load-retry:' + hash;
    var again = false;
    try { again = !!sessionStorage.getItem(key); sessionStorage.setItem(key, '1'); } catch (e) { /* no storage */ }
    var note = function (text) { if (location.hash === hash) p.textContent = text; };

    fetch('./' + f, { cache: 'no-store' }).then(function (r) {
      if (r.ok) {
        // the file is there and answers: the first request was lost on the way
        note('The page file is on the server and answers now (' + r.status + '); the first request was lost on the way.' + (again ? '' : ' Reloading...'));
        if (!again) setTimeout(function () { if (location.hash === hash) location.reload(); }, 800);
      } else if (r.status === 404) {
        note('The page file ' + f + ' is not on the server (404). The link may be out of date.');
      } else {
        note('The server answered ' + r.status + ' for ' + f + '. Try again in a moment.');
      }
    }, function (e) {
      note('The connection failed before the server answered (' + (navigator.onLine === false ? 'the device reports it is offline' : 'the device reports it is online') +
        '; ' + (e && e.name ? e.name : 'network error') + '). The page file ' + f + ' was not reached. Try again when the connection is back.');
    });
  }

  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    hook.doneEach(show);
  });
})();

} catch (e) { console.error("load-error.js", e); }
/* lazy-images.js */
try {
// Lazy images: every picture in a page except the first is marked
// loading="lazy", so a long page fetches images as the reader scrolls instead
// of all at once (matters on a phone connection). The first image stays eager
// because it is usually on screen at the start. Done on the page's HTML before
// it is inserted, so the browser never starts the early download.
(function () {
  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    hook.afterEach(function (html) {
      var seen = 0;
      return html.replace(/<img\b(?![^>]*\bloading=)/g, function (tag) {
        seen += 1;
        return seen === 1 ? tag : tag + ' loading="lazy" decoding="async"';
      });
    });
  });
})();

} catch (e) { console.error("lazy-images.js", e); }
/* page-footer.js */
try {
// Page footer: "Edit this page" (opens the file on GitHub, on dev) and, on the
// deployed site, "Last updated" from .docs/last-updated.json (written by
// stage_site.py from git history) and "Copy share link" (the page's own folder
// address, a share page written by stage_site.py whose preview shows this page's
// title and summary). The homepage, generated pages and the 404 page get no
// footer. Without the dates file (local preview) only the edit link shows.
(function () {
  var EDIT = 'https://github.com/AhmedYousriSobhi/aCupOfTea/edit/dev/';
  var dates = null;
  function loadDates() {
    if (!dates) {
      dates = fetch('./.docs/last-updated.json')
        .then(function (r) { return r.ok ? r.json() : {}; })
        .catch(function () { return {}; });
    }
    return dates;
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var t = document.createElement('textarea');
      t.value = text;
      t.setAttribute('readonly', '');
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { /* not allowed */ }
      t.remove();
      if (ok) resolve(); else reject(new Error('copy refused'));
    });
  }
  // the share page of a page: its path without .md (a folder README: the folder), as a folder address
  function shareUrl(file) {
    var site = location.href.split('#')[0].replace(/index\.html$/, '');
    if (site.charAt(site.length - 1) !== '/') site = site.replace(/[^/]*$/, '');
    var dir = file.replace(/\/README\.md$/, '').replace(/\.md$/, '');
    return site + dir.split('/').map(encodeURIComponent).join('/') + '/';
  }
  function render(file) {
    loadDates().then(function (d) {
      var section = document.querySelector('.markdown-section');
      if (!section || section.querySelector('.page-footer')) return;
      var known = Object.keys(d).length > 0;
      if (known && !d[file]) return; // not a real page (the 404 page, for one)
      var foot = document.createElement('p');
      foot.className = 'page-footer';
      var a = document.createElement('a');
      a.href = EDIT + file.split('/').map(encodeURIComponent).join('/');
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Edit this page';
      foot.appendChild(a);
      if (d[file]) foot.appendChild(document.createTextNode(' \u00b7 Last updated ' + d[file]));
      if (known) {
        foot.appendChild(document.createTextNode(' \u00b7 '));
        var share = document.createElement('button');
        share.type = 'button';
        share.className = 'share-link';
        share.textContent = 'Copy share link';
        var timer;
        share.addEventListener('click', function () {
          copy(shareUrl(file)).then(function () { share.textContent = 'Link copied'; },
            function () { share.textContent = 'Could not copy'; });
          clearTimeout(timer);
          timer = setTimeout(function () { share.textContent = 'Copy share link'; }, 2000);
        });
        foot.appendChild(share);
      }
      section.appendChild(foot);
    });
  }
  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook, vm) {
    hook.doneEach(function () {
      var file = vm.route.file || '';
      if (!file || file === 'README.md' || file.indexOf('.docs/') === 0) return;
      render(file);
    });
  });
})();

} catch (e) { console.error("page-footer.js", e); }
/* lab-embed.js */
try {
// Embedded labs: a link written as [text](/folder/labs/name.html#embed ':ignore') becomes a small card under the
// text: the lab's name, a button that opens the lab in a frame right there (nothing loads before that) and a link to
// open it full screen. GitHub or a reader without scripts still sees the plain link.
//
// Security, in layers (see the policy in index.html):
//  - only a path of the form <folders>/labs/<name>.html is ever framed (allowlist below), resolved
//    against this site's own address, so no other URL can become a frame;
//  - the frame is sandboxed with allow-scripts only (no allow-same-origin): the lab gets an opaque
//    origin and cannot read this page, its storage or its cookies, and it cannot navigate the top
//    page, open popups or submit forms;
//  - the lab page carries its own strict policy (no inline scripts, nothing but its own files);
//  - messages are accepted only from a frame this script created, with origin "null" (a sandboxed
//    frame), and the one number in them (the height) is clamped. Nothing from a message is ever put
//    into the page as HTML.
(function () {
  'use strict';
  var PATH = /^[a-z0-9][a-z0-9\/-]*\/labs\/[a-z0-9-]+\.html$/;
  var MIN = 240, MAX = 3000;
  var live = [];
  var hold = null; // the heading a link jumped to: kept in view while the frames above it grow to their height

  function siteBase() { return location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, ''); }
  function mode() { return document.documentElement.getAttribute('data-mode') === 'dark' ? 'dark' : 'light'; }

  // the lab's address when the link is an allowed one, else null
  function labUrl(a) {
    var m = /^\/?([^?#]+\.html)#embed$/.exec(a.getAttribute('href') || '');
    if (!m || !PATH.test(m[1])) return null;
    var u = new URL(siteBase() + m[1]);
    return u.origin === location.origin ? u : null;
  }

  // The card: a short bar with the lab's name and three controls. No frame exists until the reader asks for it, so a
  // page stays a short read and a lab loads only when wanted. The frame is built with the same sandbox as before.
  var seq = 0;
  function frameFor(url, label) {
    var f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts'); // before src, so the frame is never loaded unsandboxed
    f.setAttribute('referrerpolicy', 'no-referrer');
    f.setAttribute('loading', 'lazy');
    f.setAttribute('title', label + ' (interactive lab)');
    f.style.height = '520px';
    f.src = url.href + '?embed=1&theme=' + mode();
    live.push(f);
    return f;
  }
  function build(url, label) {
    var fig = document.createElement('figure');
    fig.className = 'lab-embed';
    var id = 'lab-frame-' + (++seq);
    var bar = document.createElement('div');
    bar.className = 'lab-bar';
    var name = document.createElement('span');
    name.className = 'lab-name';
    name.textContent = label + ' \u00b7 interactive lab';
    var open = document.createElement('button');
    open.type = 'button';
    open.className = 'lab-open';
    open.textContent = 'Open the lab here';
    open.setAttribute('aria-expanded', 'false');
    open.setAttribute('aria-controls', id);
    var full = document.createElement('a');
    full.className = 'lab-full';
    full.href = url.href + '?standalone=1';
    full.target = '_blank';
    full.rel = 'noopener noreferrer';
    full.textContent = 'Open full screen';
    var box = document.createElement('div');
    box.id = id;
    box.hidden = true;
    open.addEventListener('click', function () {
      if (box.hidden) {
        if (!box.firstChild) box.appendChild(frameFor(url, label));
        box.hidden = false;
        open.textContent = 'Hide the lab';
        open.setAttribute('aria-expanded', 'true');
      } else {
        box.hidden = true;
        open.textContent = 'Open the lab here';
        open.setAttribute('aria-expanded', 'false');
      }
    });
    bar.appendChild(name);
    bar.appendChild(open);
    bar.appendChild(full);
    fig.appendChild(bar);
    fig.appendChild(box);
    fig.openLab = function () { if (box.hidden) open.click(); };
    return fig;
  }

  // A link such as quick-guide.md?id=wavelets-lab lands on its heading, but frames above it then load and grow, which
  // pushes the heading away. Until the reader scrolls (or 8 s pass) put the heading back each time a frame reports its height.
  function holdAnchor() {
    hold = null;
    var m = /[?&]id=([^&#]+)/.exec(location.hash);
    var el = m && document.getElementById(decodeURIComponent(m[1]));
    if (!el || !document.querySelector('.markdown-section figure.lab-embed')) return;
    hold = el;
    for (var n = el.nextElementSibling; n && !/^H[1-6]$/.test(n.tagName); n = n.nextElementSibling) {
      if (n.classList && n.classList.contains('lab-embed')) { n.openLab(); break; }
    }
    var evs = ['wheel', 'touchstart', 'keydown', 'mousedown'];
    var stop = function () { hold = null; evs.forEach(function (n) { window.removeEventListener(n, stop, true); }); };
    evs.forEach(function (n) { window.addEventListener(n, stop, true); });
    setTimeout(stop, 8000);
  }
  function keep() { if (hold && hold.isConnected) hold.scrollIntoView({ block: 'start', behavior: 'instant' }); }

  function scan() {
    live = live.filter(function (f) { return f.isConnected; });
    var section = document.querySelector('.markdown-section');
    if (!section) return;
    fixLinks(section);
    Array.prototype.forEach.call(section.querySelectorAll('a[href$="#embed"]'), function (a) {
      if (a.getAttribute('data-embedded')) return;
      var url = labUrl(a);
      if (!url) return;
      a.setAttribute('data-embedded', '1');
      var fig = build(url, a.textContent.trim() || 'Lab');
      var block = a.closest('p, li') || a;
      if (block !== a && block.textContent.trim() === a.textContent.trim()) block.replaceWith(fig);
      else block.after(fig);
    });
    holdAnchor();
  }

  // a plain link to a lab page (":ignore" keeps it root-absolute, which misses the site's folder
  // on GitHub Pages): point it at the same allowed address under this site and open it in a new tab
  function fixLinks(section) {
    Array.prototype.forEach.call(section.querySelectorAll('a[href$=".html"]'), function (a) {
      var m = /^\/([^?#]+\.html)$/.exec(a.getAttribute('href') || '');
      if (!m || !PATH.test(m[1])) return;
      a.setAttribute('href', siteBase() + m[1]);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    });
  }

  window.addEventListener('message', function (e) {
    var d = e.data;
    if (e.origin !== 'null' || !d || typeof d !== 'object' || d.type !== 'lab-height') return;
    live.forEach(function (f) {
      if (e.source !== f.contentWindow) return;
      var h = Number(d.h);
      if (isFinite(h)) f.style.height = Math.min(MAX, Math.max(MIN, Math.ceil(h))) + 'px';
    });
    keep();
  });

  // keep the frames in step with the site's theme (the sandboxed origin "null" can only be reached with "*")
  if (window.MutationObserver) {
    new MutationObserver(function () {
      live.forEach(function (f) { if (f.contentWindow) f.contentWindow.postMessage({ type: 'lab-theme', theme: mode() }, '*'); });
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });
  }

  // a link on the same page (the "Interactive lab" line under the title) changes only the hash: Docsify does not render again
  window.addEventListener('hashchange', function () { setTimeout(holdAnchor, 0); });

  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) { hook.doneEach(scan); });
})();

} catch (e) { console.error("lab-embed.js", e); }
/* page-outline.js */
try {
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

} catch (e) { console.error("page-outline.js", e); }
/* reading-progress.js */
try {
// Long pages: a thin bar at the top shows how far you have read, and a
// back-to-top button appears after scrolling a screen and a half. Both stay
// hidden on pages shorter than two screens. Smooth scrolling is skipped for
// readers who ask for reduced motion.
// The bar has two colours: green while you read the page itself, and a muted
// one for the blocks added at the end ("See also", "Mentioned in", the page
// footer), which are fine to skip. Green reaches 100% when the last line of the
// page is at the bottom of the screen, so the bar shows the real reading progress.
(function () {
  var bar, main, extra, top;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  // document y of the first appended block (end of the page text), or null
  function endOfText() {
    var el = document.querySelector('.markdown-section .realm, .markdown-section .see-also, .markdown-section .mentioned-in, .page-footer');
    return el ? el.getBoundingClientRect().top + (window.scrollY || document.documentElement.scrollTop) : null;
  }

  function update() {
    if (!bar) return;
    var doc = document.documentElement;
    var room = doc.scrollHeight - window.innerHeight;
    var y = window.scrollY || doc.scrollTop;
    var long = room > window.innerHeight;
    bar.hidden = !long;
    // scroll position at which the page text ends at the bottom of the screen
    var end = endOfText();
    var edge = end === null ? room : Math.max(0, Math.min(room, end - window.innerHeight));
    var cut = long ? edge / room : 1;
    var at = long ? Math.min(1, y / room) : 0;
    main.style.width = Math.min(at, cut) * 100 + '%';
    extra.style.left = cut * 100 + '%';
    extra.style.width = Math.max(0, at - cut) * 100 + '%';
    top.hidden = !(long && y > window.innerHeight * 1.5);
  }

  function build() {
    bar = document.createElement('div');
    bar.id = 'read-progress';
    bar.setAttribute('aria-hidden', 'true');
    main = document.createElement('span');
    main.className = 'read-main';
    extra = document.createElement('span');
    extra.className = 'read-extra';
    bar.appendChild(main);
    bar.appendChild(extra);
    top = document.createElement('button');
    top.id = 'back-to-top';
    top.type = 'button';
    top.title = 'Back to top';
    top.setAttribute('aria-label', 'Back to top');
    top.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' });
    });
    document.body.appendChild(bar);
    document.body.appendChild(top);
    window.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    hook.ready(build);
    // images load late and make the page longer, so measure again shortly after
    hook.doneEach(function () { update(); setTimeout(update, 800); });
  });
})();

} catch (e) { console.error("reading-progress.js", e); }
/* reading-focus.js */
try {
// Reading focus: the paragraph you are reading stays at full brightness and the
// blocks around it dim a little, so your eye keeps its place. The "reading line"
// sits 40% down the window; the block that holds it (or the next one below, when
// the line is in a gap) is the active one. Text blocks (paragraphs, lists, quotes,
// tables, folded hints) are dimmed; headings, code, pictures, the scrolly figures
// and the blocks added at the end of a page never are. Short pages (fewer than 8
// text blocks) and the home page are left alone.
// The menu button (theme-toggle.js) switches it off: it sets html[data-focus="off"],
// and the dimming rule in site.css only applies without it. Nothing is stored here.
(function () {
  var LINE = 0.4;                       // reading line, as a share of the window height
  var MIN_BLOCKS = 8;                   // fewer text blocks than this: no dimming
  var TEXT = { P: 1, UL: 1, OL: 1, BLOCKQUOTE: 1, TABLE: 1, DETAILS: 1, DL: 1 };
  // blocks that are never dimmed, and when one is active everything else dims as usual
  var SKIP = '.scrolly, .realm, .see-also, .mentioned-in, .page-footer, #palace, .lab-card, .page-header, .page-meta';
  var blocks = [];                      // every direct child of the page text
  var active = -1;
  var queued = false;

  // a paragraph that holds only a picture is a figure, not text
  function dimmable(el) {
    if (!TEXT[el.tagName] || el.matches(SKIP)) return false;
    if (el.tagName === 'P' && el.children.length === 1 && el.firstElementChild.tagName === 'IMG' && !el.textContent.trim()) return false;
    return true;
  }

  function collect() {
    var page = document.querySelector('.markdown-section');
    blocks = [];
    active = -1;
    if (!page) return;
    Array.prototype.forEach.call(page.children, function (el) {
      el.classList.remove('rf-dim');
      blocks.push(el);
    });
    var text = blocks.filter(dimmable).length;
    var home = /^#?\/?$/.test(location.hash.split('?')[0]);
    if (text < MIN_BLOCKS || home) blocks = [];
    update();
  }

  function update() {
    queued = false;
    if (!blocks.length) return;
    var line = window.innerHeight * LINE;
    var now = blocks.length - 1;
    for (var i = 0; i < blocks.length; i++) {
      // the first block whose bottom is below the line holds it (or is the next one)
      if (blocks[i].getBoundingClientRect().bottom > line) { now = i; break; }
    }
    if (now === active) return;
    active = now;
    for (var j = 0; j < blocks.length; j++) {
      blocks[j].classList.toggle('rf-dim', j !== now && dimmable(blocks[j]));
    }
  }

  function queue() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(update);
  }

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', function () { active = -1; queue(); });

  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    // a short wait: pictures and the page header settle, then the first block lights up
    hook.doneEach(function () { setTimeout(collect, 60); });
  });
})();

} catch (e) { console.error("reading-focus.js", e); }
/* timeline-rail.js */
try {
// Timeline rail: when a page tells its story as timed beats, a run of paragraphs that each open with a bold
// time ("**9:00. Two groups...**"), a vertical line with one dot per beat runs down the left of them and
// follows the reading: beats already read are filled, the beat at the reading line (40% down the window,
// the same line reading-focus.js uses) has a ring, the beats to come are hollow, and the line fills as you go.
// Needs no authoring: the pages stay plain Markdown, the beats are found by their bold opening time.
// Three beats in a row are the least that counts as a timeline.
(function () {
  var LINE = 0.4;                                         // reading line, share of the window height
  var TIME = /^\d{1,2}:\d{2}(\s?[ap]m)?\b/i;              // "9:00", "14:00", "9:30 am"
  var groups = [];                                        // arrays of <p> beats
  var queued = false;

  function isBeat(el) {
    if (!el || el.tagName !== 'P') return false;
    var s = el.firstElementChild;
    if (!s || s.tagName !== 'STRONG' || el.firstChild !== s) return false;   // the bold time opens the paragraph
    return TIME.test(s.textContent.trim());
  }

  function collect() {
    groups = [];
    var page = document.querySelector('.markdown-section');
    if (!page) return;
    Array.prototype.forEach.call(page.querySelectorAll('.tl'), function (p) {
      p.classList.remove('tl', 'tl-first', 'tl-last', 'tl-done', 'tl-now');
    });
    var run = [];
    function flush() {
      if (run.length >= 3) {
        run.forEach(function (p, i) {
          p.classList.add('tl');
          if (i === 0) p.classList.add('tl-first');
          if (i === run.length - 1) p.classList.add('tl-last');
        });
        groups.push(run);
      }
      run = [];
    }
    Array.prototype.forEach.call(page.children, function (el) { if (isBeat(el)) run.push(el); else flush(); });
    flush();
    update();
  }

  function update() {
    queued = false;
    var line = window.innerHeight * LINE;
    groups.forEach(function (beats) {
      var now = -1;
      for (var i = 0; i < beats.length; i++) {
        if (beats[i].getBoundingClientRect().top <= line) now = i; else break;
      }
      // past the end of the last beat: the story is over, every beat counts as read
      var over = now === beats.length - 1 && beats[now].getBoundingClientRect().bottom < line;
      beats.forEach(function (p, i) {
        p.classList.toggle('tl-done', i < now || over);
        p.classList.toggle('tl-now', i === now && !over);
      });
    });
  }

  function queue() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(update);
  }

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);

  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    // a short wait: the page header and pictures settle first
    hook.doneEach(function () { setTimeout(collect, 80); });
  });
})();

} catch (e) { console.error("timeline-rail.js", e); }
/* surprise-me.js */
try {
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

} catch (e) { console.error("surprise-me.js", e); }
/* scrolly.js */
try {
// Scrolly figures: a picture that stays in view while you read, and changes with the step you are on.
//
// In a page, write an SVG image with the class "scrolly" and, right after it, a numbered list:
//
//   ![alt text](images/scene.svg ':class=scrolly')
//
//   1. First step.
//   2. Second step.
//
// This script turns the pair into one block: the steps scroll, the picture is pinned beside (wide
// screens) or above (phones), and reading a step sets data-step="N" on the picture, which the SVG's
// own CSS uses to show that step. Dots under the picture say which step you are on and jump to one.
// A thin track joins the numbered circles of the steps: the part behind you is filled, the part ahead is
// empty, so a reader can see at a glance that there are more steps to come.
// Without this script (GitHub, a search result, no JavaScript) the page shows the plain image and
// the list. The SVG is a file of this site; it is read as text, checked (no script, no foreignObject,
// no on... handlers), and only then put in the page.
(function () {
  function safe(svg) {
    if (svg.querySelector('script, foreignObject, iframe, object, embed, a, use, image')) return false;
    var all = svg.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var attrs = all[i].attributes;
      for (var j = 0; j < attrs.length; j++) {
        if (/^on/i.test(attrs[j].name) || /javascript:/i.test(attrs[j].value)) return false;
      }
    }
    return true;
  }

  function build(img) {
    if (img.getAttribute('data-scrolly')) return;
    img.setAttribute('data-scrolly', '1');
    var p = img.closest('p') || img;
    var ol = p.nextElementSibling;
    if (!ol || ol.tagName !== 'OL') return;
    var src = img.currentSrc || img.src;
    fetch(src).then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (txt) {
      var doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
      var root = doc.documentElement;
      if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror') || !safe(root)) return;
      var svg = document.importNode(root, true);
      svg.classList.add('live');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', img.alt || '');
      svg.setAttribute('focusable', 'false');
      svg.removeAttribute('width');
      svg.removeAttribute('height');

      var items = Array.prototype.slice.call(ol.children);
      var wrap = document.createElement('section');
      wrap.className = 'scrolly' + (root.classList && root.classList.contains('wide') ? ' wide' : ''); // a picture with the class "wide" in its own svg tag gets a wider column
      var fig = document.createElement('figure');
      fig.className = 'scrolly-fig';
      fig.appendChild(svg);
      var dots = document.createElement('div');
      dots.className = 'scrolly-dots';
      dots.setAttribute('role', 'group');
      dots.setAttribute('aria-label', 'Steps');
      var buttons = items.map(function (li, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = String(i + 1);
        b.setAttribute('aria-label', 'Step ' + (i + 1) + ' of ' + items.length);
        b.addEventListener('click', function () { li.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
        dots.appendChild(b);
        return b;
      });
      fig.appendChild(dots);
      var steps = document.createElement('div');
      steps.className = 'scrolly-steps';
      wrap.appendChild(fig);
      wrap.appendChild(steps);
      p.parentNode.insertBefore(wrap, p);
      steps.appendChild(ol);
      p.remove();

      // the track: one short segment between each pair of step circles (drawn by hand, not as a line behind the
      // circles, because the steps fade and a faded circle would show the line through it)
      var segs = items.slice(1).map(function () {
        var d = document.createElement('span');
        d.className = 'scrolly-track';
        d.setAttribute('aria-hidden', 'true');
        ol.appendChild(d);
        return d;
      });
      function layout() {
        var em = parseFloat(getComputedStyle(items[0]).fontSize) || 16;
        var r = 0.765 * em + 2;                              // circle radius: 1.7em of a 0.9em font, plus its 2px border
        var x = r;                                           // centre of the circles, from the left edge of the list
        items.forEach(function (li, i) {
          if (i === items.length - 1) return;
          var c1 = li.offsetTop + 0.99 * em + 2, c2 = items[i + 1].offsetTop + 0.99 * em + 2;
          var seg = segs[i];
          seg.style.left = (x - 1) + 'px';
          seg.style.top = (c1 + r + 3) + 'px';
          seg.style.height = Math.max(0, c2 - c1 - 2 * r - 6) + 'px';
        });
      }

      var current = 0;
      function set(n) {
        if (n === current) return;
        current = n;
        segs.forEach(function (d, i) { d.classList.toggle('done', i < n - 1); });
        svg.setAttribute('data-step', String(n));
        items.forEach(function (li, i) { li.classList.toggle('on', i === n - 1); });
        buttons.forEach(function (b, i) { b.classList.toggle('on', i === n - 1); b.setAttribute('aria-current', i === n - 1 ? 'step' : 'false'); });
      }
      var ticking = false;
      function update() {
        ticking = false;
        var line = window.innerHeight * 0.5;
        var n = 1;
        for (var i = 0; i < items.length; i++) {
          if (items[i].getBoundingClientRect().top <= line) n = i + 1;
        }
        set(n);
      }
      function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', function () { layout(); onScroll(); });
      layout();
      setTimeout(layout, 400);                               // again once fonts and pictures have settled
      set(1);
      update();
    }).catch(function () { /* keep the plain image and list */ });
  }

  function run() { document.querySelectorAll('.markdown-section img.scrolly').forEach(build); }

  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) { hook.doneEach(run); });
})();

} catch (e) { console.error("scrolly.js", e); }
/* reading-history.js */
try {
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

} catch (e) { console.error("reading-history.js", e); }
/* scroll-memory.js */
try {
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

} catch (e) { console.error("scroll-memory.js", e); }
/* realm.js */
try {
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

} catch (e) { console.error("realm.js", e); }
/* section-links.js */
try {
// A small link button after each h2/h3 heading copies the address of that
// section (#/page?id=section), so "see this part" is one tap to share.
// Shown on hover on desktop, always on touch screens; a short "Copied" note
// confirms it.
(function () {
  var ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/></svg>';

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var t = document.createElement('textarea');
      t.value = text;
      t.setAttribute('readonly', '');
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { /* not allowed */ }
      t.remove();
      if (ok) resolve(); else reject(new Error('copy refused'));
    });
  }

  function add() {
    var page = location.hash.split('?')[0] || '#/';
    document.querySelectorAll('.markdown-section h2[id], .markdown-section h3[id]').forEach(function (h) {
      if (h.querySelector('.section-link-copy')) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'section-link-copy';
      b.innerHTML = ICON;
      b.title = 'Copy a link to this section';
      b.setAttribute('aria-label', 'Copy a link to the section ' + h.textContent.trim());
      b.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var url = location.origin + location.pathname + page + '?id=' + encodeURIComponent(h.id);
        b.setAttribute('data-url', url);
        copy(url).then(function () { b.setAttribute('data-note', 'Copied'); },
          function () { b.setAttribute('data-note', 'Could not copy'); })
          .then(function () { setTimeout(function () { b.removeAttribute('data-note'); }, 1600); });
      });
      h.appendChild(b);
    });
  }

  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    hook.doneEach(add);
  });
})();

} catch (e) { console.error("section-links.js", e); }
/* link-previews.js */
try {
// Hover-to-peek link previews: on a device with a real mouse, resting on (or tabbing to) an internal link in a
// page shows a small card with the target page's title, kind, level, reading time and summary, so a reader can
// get the context without leaving the place. The text comes from the search index (.docs/index-titles.json,
// loaded on the first hover, no page fetch); without it (a local preview) nothing is shown. Never on touch.
// A glossary link shows the term and its meaning instead, from its own title attribute (glossary_links.py).
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  var DELAY = 300, GAP = 8, MARGIN = 8;
  var index = null, loading = null, card = null, timer = null, link = null, tip = null, seq = 0;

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

  // [NFS](/references/glossary?id=nfs "Network File System: One computer keeps ...") -> the card of that term.
  function term(a) {
    if (!/^#\/references\/glossary(\.md)?\?id=/.test(a.getAttribute('href') || '')) return null;
    var says = a === link ? tip : a.getAttribute('title');
    if (!says) return null;
    var at = says.indexOf(': ');
    return { title: a.textContent.trim() + ': ' + (at < 0 ? says : says.slice(0, at)), desc: at < 0 ? '' : says.slice(at + 2), tip: says };
  }

  function close() {
    clearTimeout(timer);
    timer = null;
    seq++;
    if (link) {
      link.removeAttribute('aria-describedby');
      if (tip) link.setAttribute('title', tip);
      link = tip = null;
    }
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
    if (e.tip) { tip = e.tip; a.removeAttribute('title'); }   // the card replaces the browser's own tooltip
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
    if (e.desc) card.appendChild(s);
    document.body.appendChild(card);
    a.setAttribute('aria-describedby', card.id);
    place();
    card.classList.add('open');
  }

  function arm(a) {
    if (a === link) return;
    close();
    var mine = ++seq, word = term(a);
    if (word) { timer = setTimeout(function () { if (mine === seq) show(a, word); }, DELAY); return; }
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
    if (a) { if (index && !term(a) && !entry(a)) return; arm(a); }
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

} catch (e) { console.error("link-previews.js", e); }
/* echoes.js */
try {
// Memory echoes: a concept the page explained earlier shows up again, and resting on it (or tapping it) shows
// its one-line reminder in a small card above the word, so nobody has to scroll back or remember.
// The words are marked at staging time (.docs/tools/echoes.py) as <span class="echo" tabindex="0" data-echo="...">;
// the span can take focus, which is how a tap opens the card on a touch screen. The text is set with textContent.
(function () {
  var GAP = 8, MARGIN = 8;
  var card = null, word = null;

  function close() {
    if (word) { word.removeAttribute('aria-describedby'); word = null; }
    if (card) { card.remove(); card = null; }
  }

  function place() {
    var r = word.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    var vw = document.documentElement.clientWidth;
    var left = Math.min(Math.max(MARGIN, r.left + r.width / 2 - w / 2), Math.max(MARGIN, vw - w - MARGIN));
    var top = r.top - GAP - h;                       // above the word, as the reminder sits "on" it
    if (top < MARGIN) top = r.bottom + GAP;          // no room above: below
    card.style.left = left + 'px';
    card.style.top = top + 'px';
  }

  function show(el) {
    if (el === word) return;
    close();
    var say = el.getAttribute('data-echo');
    if (!say) return;
    word = el;
    card = document.createElement('div');
    card.className = 'echo-card';
    card.id = 'echo-card';
    card.setAttribute('role', 'tooltip');
    var t = document.createElement('span');
    t.className = 'echo-term';
    t.textContent = el.textContent.trim();
    card.appendChild(t);
    card.appendChild(document.createTextNode(' ' + say));
    document.body.appendChild(card);
    el.setAttribute('aria-describedby', card.id);
    place();
    card.classList.add('open');
  }

  function target(ev) {
    return ev.target && ev.target.closest ? ev.target.closest('.markdown-section .echo') : null;
  }

  document.addEventListener('mouseover', function (ev) { var e = target(ev); if (e) show(e); });
  document.addEventListener('mouseout', function (ev) {
    var e = target(ev);
    if (e && !(ev.relatedTarget && e.contains(ev.relatedTarget))) close();
  });
  document.addEventListener('focusin', function (ev) { var e = target(ev); if (e) show(e); });
  document.addEventListener('focusout', function (ev) { if (target(ev)) close(); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') close(); });
  window.addEventListener('scroll', close, { passive: true, capture: true });
  window.addEventListener('hashchange', close);
  window.addEventListener('resize', close);
})();

} catch (e) { console.error("echoes.js", e); }
/* pin-this.js */
try {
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

} catch (e) { console.error("pin-this.js", e); }
