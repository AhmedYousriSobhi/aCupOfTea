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
