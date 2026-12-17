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
