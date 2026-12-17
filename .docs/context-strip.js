// Pinned context strip: while the reader is inside a section that leans on a few facts, a thin line under the top
// bar repeats them ("Context: 6 nodes · Genomics (1-3) · ML (4-6)"), and fades away when they leave the section.
// The facts come from the page's front matter `context:`; staging (.docs/tools/context_strip.py) writes them as
// <div class="ctx-data" hidden data-section="<heading id>" data-text="..."> at the top of the page. Everything is
// set with textContent. The strip is role="note" and toggles aria-hidden (not a live region, so a screen reader is
// not interrupted while scrolling). Reading line: 40% of the window height. Nothing on the page itself changes.
(function () {
  var LINE = 0.4;
  var strip = null, label = null, body = null, items = [], ticking = false, shown = null;

  function teardown() {
    if (strip) { strip.remove(); strip = label = body = null; }
    items = []; shown = null;
  }

  function build() {
    teardown();
    var data = document.querySelectorAll('.markdown-section .ctx-data');
    if (!data.length) return;
    var heads = Array.prototype.slice.call(document.querySelectorAll('.markdown-section h2[id], .markdown-section h3[id], .markdown-section h4[id]'));
    Array.prototype.forEach.call(data, function (d) {
      var i = -1;
      heads.forEach(function (h, k) { if (h.id === d.getAttribute('data-section')) i = k; });
      if (i < 0) return;
      var level = +heads[i].tagName.charAt(1), end = null;
      for (var k = i + 1; k < heads.length; k++) {
        if (+heads[k].tagName.charAt(1) <= level) { end = heads[k]; break; }
      }
      items.push({ head: heads[i], end: end, text: d.getAttribute('data-text') || '' });
    });
    if (!items.length) return;
    strip = document.createElement('div');
    strip.className = 'ctx-strip';
    strip.id = 'ctx-strip';
    strip.setAttribute('role', 'note');
    strip.setAttribute('aria-label', 'Context for this section');
    strip.setAttribute('aria-hidden', 'true');
    label = document.createElement('b');
    label.textContent = 'Context: ';
    body = document.createElement('span');
    strip.appendChild(label);
    strip.appendChild(body);
    document.body.appendChild(strip);
    update();
  }

  function update() {
    ticking = false;
    if (!strip) return;
    var y = window.innerHeight * LINE, hit = null;
    items.forEach(function (it) {
      var top = it.head.getBoundingClientRect().top;
      var end = it.end ? it.end.getBoundingClientRect().top : Infinity;
      if (top <= y && y < end) hit = it;
    });
    if (hit === shown) return;
    shown = hit;
    if (hit) {
      body.textContent = hit.text;
      strip.title = hit.text;
      strip.classList.add('on');
      strip.setAttribute('aria-hidden', 'false');
    } else {
      strip.classList.remove('on');
      strip.setAttribute('aria-hidden', 'true');
    }
  }

  function onScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  var cfg = window.$docsify = window.$docsify || {};
  cfg.plugins = [].concat(cfg.plugins || [], function (hook) {
    hook.doneEach(function () { window.setTimeout(build, 0); });
  });
})();
