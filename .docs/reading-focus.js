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
