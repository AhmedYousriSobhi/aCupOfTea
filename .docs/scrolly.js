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
