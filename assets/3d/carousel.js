/* SJG Training preview: 3D model flick-through carousel.
   The cards in the page are the model list (data-model, data-lesson). No 3D code loads until "Spin it in 3D" is tapped.
   Only one live model runs at a time. If the live model cannot start, the picture stays. */
(function () {
  'use strict';
  var root = document.getElementById('models-3d');
  if (!root) return;
  var track = root.querySelector('.m3d-track');
  var cards = Array.prototype.slice.call(track.querySelectorAll('.m3d-card'));
  var prev = root.querySelector('.m3d-prev');
  var next = root.querySelector('.m3d-next');
  var count = root.querySelector('.m3d-count');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var live = null; // { card, frame, button }
  var CLASSROOM = 'assets/3d/classroom/index.html';
  var EMBED_CSS = 'assets/3d/embed.css';

  function cardLeft(card) { return card.offsetLeft - track.offsetLeft; }
  function current() {
    var x = track.scrollLeft, best = 0, dist = Infinity;
    cards.forEach(function (c, i) { var d = Math.abs(cardLeft(c) - x); if (d < dist - 1) { dist = d; best = i; } });
    return best;
  }
  function update() {
    var i = current();
    count.textContent = (i + 1) + ' of ' + cards.length;
    prev.disabled = i === 0;
    next.disabled = i === cards.length - 1;
    cards.forEach(function (c, k, ) { c.setAttribute('aria-hidden', 'false'); });
  }
  function go(i) {
    i = Math.max(0, Math.min(cards.length - 1, i));
    var left = cardLeft(cards[i]);
    if (track.scrollTo) track.scrollTo({ left: left, behavior: reduce.matches ? 'auto' : 'smooth' });
    else track.scrollLeft = left;
    window.setTimeout(update, reduce.matches ? 0 : 400);
  }
  prev.addEventListener('click', function () { go(current() - 1); });
  next.addEventListener('click', function () { go(current() + 1); });
  track.addEventListener('keydown', function (e) {
    if (e.target !== track) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(cards.length - 1); }
  });
  var tick = 0;
  track.addEventListener('scroll', function () {
    if (tick) return;
    tick = window.requestAnimationFrame(function () { tick = 0; update(); });
  }, { passive: true });
  window.addEventListener('resize', update);

  function unload() {
    if (!live) return;
    var l = live; live = null;
    if (l.timer) window.clearTimeout(l.timer);
    if (l.frame) { l.frame.src = 'about:blank'; l.frame.remove(); }
    l.card.classList.remove('is-live');
    l.button.textContent = 'Spin it in 3D';
    l.button.setAttribute('aria-pressed', 'false');
    if (l.status) l.status.remove();
  }

  function fail(l) {
    if (live !== l) return;
    unload();
    var s = document.createElement('p');
    s.className = 'm3d-status';
    s.textContent = '3D could not start here, so this is the picture.';
    l.button.parentNode.insertBefore(s, l.button.nextSibling);
    window.setTimeout(function () { s.remove(); }, 6000);
  }

  function webglOK(win) {
    try {
      var c = win.document.createElement('canvas');
      var gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return false;
      var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
      return true;
    } catch (e) { return false; }
  }

  function waitFor(fn, timeout, done) {
    var start = Date.now();
    (function poll() {
      var v = null;
      try { v = fn(); } catch (e) { v = null; }
      if (v) return done(v);
      if (Date.now() - start > timeout) return done(null);
      window.setTimeout(poll, 150);
    })();
  }

  function visibleCanvas(doc) {
    var list = doc.querySelectorAll('canvas');
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.offsetParent !== null && c.getBoundingClientRect().width > 80) return c;
    }
    return null;
  }

  function start(card, button) {
    unload();
    var lesson = card.getAttribute('data-lesson');
    var media = card.querySelector('.m3d-media');
    var frame = document.createElement('iframe');
    frame.className = 'm3d-frame';
    frame.title = 'Live 3D model: ' + card.querySelector('.m3d-name').textContent + '. Drag to turn it.';
    frame.setAttribute('loading', 'eager');
    frame.setAttribute('allow', '');
    var l = { card: card, frame: frame, button: button, timer: 0 };
    live = l;
    button.textContent = 'Loading 3D...';
    frame.addEventListener('load', function () {
      if (live !== l) return;
      var win, doc;
      try { win = frame.contentWindow; doc = frame.contentDocument; } catch (e) { return fail(l); }
      if (!doc || !doc.body || frame.getAttribute('src') === 'about:blank') return;
      if (!webglOK(win)) return fail(l);
      waitFor(function () { return doc.querySelector('[data-part="rig"]'); }, 15000, function (tab) {
        if (live !== l) return;
        if (!tab) return fail(l);
        tab.click();
        if (card.getAttribute('data-model') === 'M19') {
          waitFor(function () { return doc.querySelector('[data-mv-view="live"]'); }, 8000, function (b) { if (b && live === l) b.click(); });
        }
        waitFor(function () { return visibleCanvas(doc); }, 15000, function (canvas) {
          if (live !== l) return;
          if (!canvas) return fail(l);
          try {
            var link = doc.createElement('link');
            link.rel = 'stylesheet'; link.href = new URL(EMBED_CSS, document.baseURI).href;
            doc.head.appendChild(link);
            canvas.addEventListener('webglcontextlost', function () { fail(l); });
          } catch (e) { return fail(l); }
          window.setTimeout(function () {
            if (live !== l) return;
            if (!visibleCanvas(doc)) return fail(l);
            button.textContent = 'Close 3D';
            button.setAttribute('aria-pressed', 'true');
            card.classList.add('is-live');
          }, 600);
        });
      });
    });
    frame.addEventListener('error', function () { fail(l); });
    l.timer = window.setTimeout(function () { if (live === l && button.textContent !== 'Close 3D') fail(l); }, 30000);
    frame.src = CLASSROOM + '?style=2&embed=1&m=' + encodeURIComponent(card.getAttribute('data-model')) + '#' + lesson;
    media.appendChild(frame);
  }

  cards.forEach(function (card) {
    var button = card.querySelector('.m3d-spin');
    if (!button) return;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', function () {
      if (live && live.card === card) { unload(); button.focus(); return; }
      start(card, button);
    });
  });

  update();
})();
