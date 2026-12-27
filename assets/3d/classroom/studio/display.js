/* ENG-EMT-001 · studio/display.js
   Split-Screen puts the live 2D or 3D model beside the whiteboard. Dual-Screen puts it in a second window.
   Load after studio/integration.js, before shell/app.js. Both modes open index.html again as a receiver:
   index.html?display=split|dual&link=<random>&style=n. The receiver shows only the model part of a lesson.

   The teacher's page sends one small, complete picture of what to show, and only when it changes:
     { lesson, point, view: 'rig'|'teach', play: true|false|null, step, style, cue, seq }
   cue changes when the model must be set again. seq drops repeats and late arrivals. play null keeps the point's own setting.
   Answers, ticks, comments, page text and practice page numbers are never sent, stored or put in the address.

   Messages go by BroadcastChannel and by postMessage straight to the other window. localStorage is used only when the channel
   is missing or has not answered, and each entry is removed as soon as it is written. */
(function (root) {
  'use strict';
  var ECD = root.ECD, h = ECD.h, doc = document, page = doc.documentElement, studio = ECD.studio, host = studio.host;
  var POINTS = studio.points, APP = 'ecd-display', RETRY = 400, PATIENCE = 20000;
  var receiver = /^(split|dual)$/.test(page.dataset.receiver || '') ? page.dataset.receiver : '';
  var local = root.location.protocol === 'file:' || root.origin === 'null'; // no usable origin, so windows are told apart by source and link

  function whole(v, low, high) { return Number.isInteger(v) && v >= low && v <= high; }

  /* ---------- one link between two pages ---------- */
  // me and other are 'board' or 'view'. peer() gives the other window, or null. heard(kind, message) gets checked messages only.
  function connect(id, me, peer, heard) {
    var other = me === 'board' ? 'view' : 'board', key = 'ecd.display.' + id, channel = null, met = false, store = false, closed = false;
    function take(m, stored) {
      if (closed || !m || typeof m !== 'object' || m.app !== APP || m.link !== id || m.to !== me || typeof m.kind !== 'string') return;
      met = true;
      if (stored) store = true; // answer the way it came
      heard(m.kind, m);
    }
    function direct(e) {
      if (!e.source || e.source !== peer() || (!local && e.origin !== root.location.origin)) return;
      take(e.data);
    }
    function stored(e) {
      if (e.key !== key || !e.newValue) return;
      var m = null;
      try { m = JSON.parse(e.newValue); } catch (error) { return; }
      take(m, true);
    }
    try { channel = new root.BroadcastChannel(key); channel.onmessage = function (e) { take(e.data); }; } catch (e) { channel = null; }
    root.addEventListener('message', direct);
    root.addEventListener('storage', stored);
    return {
      send: function (kind, body) {
        if (closed) return;
        var m = Object.assign({}, body, { app: APP, link: id, to: other, kind: kind }), to = null;
        try { to = peer(); if (to) to.postMessage(m, local ? '*' : root.location.origin); } catch (e) { /* that window has gone */ }
        try { if (channel) channel.postMessage(m); } catch (e) { channel = null; }
        if (channel && !store && (met || me === 'board')) return;
        try { root.localStorage.setItem(key, JSON.stringify(m)); root.localStorage.removeItem(key); } catch (e) { /* storage blocked */ }
      },
      close: function () {
        closed = true;
        root.removeEventListener('message', direct);
        root.removeEventListener('storage', stored);
        try { if (channel) channel.close(); } catch (e) { /* already closed */ }
      }
    };
  }

  /* ================= receiver: the page inside the pane or the second window ================= */
  // Checks every field and copies only the known ones.
  function clean(m) {
    if (typeof m.lesson !== 'string' || !Object.hasOwn(ECD.course.ready, m.lesson) || !whole(m.point, 1, POINTS) ||
      (m.view !== 'rig' && m.view !== 'teach') || !whole(m.style, 1, 3) || !whole(m.cue, 0, 1e9) || !whole(m.seq, 1, 1e9) ||
      (m.play !== null && typeof m.play !== 'boolean') || typeof m.step !== 'boolean') return null;
    return { lesson: m.lesson, point: m.point, view: m.view, style: m.style, cue: m.cue, seq: m.seq, play: m.play, step: m.step };
  }
  // present(state) shows a new picture. lost(words) shows a message in place of the lesson.
  function receive(present, lost) {
    var id = new URLSearchParams(root.location.search).get('link'), seq = 0, timer = 0, began = root.performance.now(), over = false, told = false;
    var peer = function () { return receiver === 'split' ? (root.parent !== root ? root.parent : null) : root.opener; };
    var wire = connect(id, 'view', peer, function (kind, m) {
      if (over) return;
      if (kind === 'bye') { end(); return; }
      var next = kind === 'state' ? clean(m) : null;
      if (!next || next.seq <= seq) return;
      seq = next.seq;
      present(next);
    });
    function end() {
      over = true;
      root.clearInterval(timer);
      wire.close();
      lost('The whiteboard has closed this display. You can close this window.');
      if (receiver === 'dual') root.close();
    }
    function check() {
      if (receiver === 'dual') { try { if (root.opener && root.opener.closed) { end(); return; } } catch (e) { /* not readable */ } }
      if (seq || told) return;
      if (root.performance.now() - began < PATIENCE) { wire.send('ready'); return; }
      told = true; // say it once. A late answer still opens the lesson
      lost('This display is not connected. Close it, then choose Split-Screen or Dual-Screen on the whiteboard again.');
    }
    wire.send('ready');
    timer = root.setInterval(check, RETRY);
  }

  if (receiver) {
    // Nothing here may read or change what the lesson keeps on this device.
    ECD.progress.load = ECD.progress.save = ECD.progress.clear = function () {};
    var none = function () {};
    ECD.displays = {
      receiver: receiver, pane: null, divider: null, receive: receive, mount: none, lesson: none, show: none, step: none, exit: none,
      active: function () { return ''; }, point: function () { return 1; }, section: function () { return 'theory'; }
    };
    return;
  }

  /* ================= the teacher's page ================= */
  var mode = '', wire = null, frame = null, popup = null, timer = 0, opened = 0, met = false, count = 0;
  var now = { lesson: '', point: 1, view: 'rig', play: null, step: false, cue: 0, seq: 0 }, drawn = 'still';

  /* ---------- buttons ---------- */
  function button(name, label, short, click) {
    return h('button', { type: 'button', class: 'wb-btn', 'data-display': name, 'aria-label': label, title: label, on: { click: click } },
      h('span', { class: 'wb-display-long', text: label }), h('span', { class: 'wb-display-short', text: short }));
  }
  var split = button('split', 'Split-Screen', 'Split', function () { choose('split'); });
  var dual = button('dual', 'Dual-Screen', 'Dual', function () { choose('dual'); });
  var leave = button('exit', 'Exit second view', 'Exit', function (e) {
    var from = mode === 'dual' ? dual : split;
    exit('');
    if (!e.detail) from.focus({ preventScroll: true }); // keyboard only. After a tap, Space goes back to the board
  });
  var set = h('div', { class: 'wb-display-set', role: 'group', 'aria-label': 'Second view of the live model' }, split, dual, leave);
  var words = h('p'), note = h('div', { class: 'wb-display-note', role: 'alert', hidden: true }, words,
    h('button', { type: 'button', class: 'wb-btn', 'data-display': 'dismiss', text: 'OK', on: { click: function () { tell(''); } } }));
  function tell(text) { words.textContent = text; note.hidden = !text; }

  /* ---------- the pane beside the board. It stays put in the page, because moving a frame would load it again ---------- */
  var wait = h('p', { class: 'display-wait', role: 'status' });
  var view = h('div', { class: 'display-view' });

  /* ---------- Split-Screen layout ----------
     Auto follows the size of the screen. The teacher can fix either layout and drag the divider. Both choices last until Reset all
     or a reload: they are kept in this page only and never stored. Changing the layout changes styles, never the frame, so the model stays open. */
  var STEP = 0.02, LEAP = 0.1; // share of the space moved by an arrow key, and by Page Up or Page Down
  var small = root.matchMedia('(max-width: 960px)'), low = root.matchMedia('(max-height: 480px)'); // same widths as display.css
  var ROOM = 698, UNDER = 90; // --split-room on a small screen, and the divider, the layout buttons and a 6px edge under the board
  var pick = 'auto', axis = '', shares = { side: 0, stack: 0 }, drag = null; // shares: the board's part of the space, or 0 until it is chosen
  function shape(d) {
    var NS = 'http://www.w3.org/2000/svg', svg = doc.createElementNS(NS, 'svg'), path = doc.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', 'wb-ico'); svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', d);
    svg.append(path);
    return svg;
  }
  function layoutButton(name, text, label, title, d, click) {
    return h('button', { type: 'button', class: 'wb-btn', 'data-split': name, 'aria-label': label, title: title, on: { click: function (e) {
      click();
      if (e.detail) e.currentTarget.blur(); // after a tap, Space and the arrows go back to the board
    } } }, d && shape(d), h('span', { text: text }));
  }
  var picks = [
    layoutButton('auto', 'Auto', 'Auto layout', 'Auto: follows the size of the screen', '', function () { choosePick('auto'); }),
    layoutButton('side', 'Side by side', 'Side by side', 'Side by side', 'M3.500 5h17v14h-17zM12 5v14', function () { choosePick('side'); }),
    layoutButton('stack', 'Top and bottom', 'Top and bottom', 'Top and bottom', 'M3.500 5h17v14h-17zM3.500 12h17', function () { choosePick('stack'); })
  ];
  var layoutBar = h('div', { class: 'split-bar', role: 'group', 'aria-label': 'Split-Screen layout' }, picks,
    layoutButton('even', '50/50', '50/50, equal sizes', '50/50: make both sides the same size', '', function () { share(0.5); }));
  var pane = h('section', { id: 'display-pane', 'aria-label': 'Live model', hidden: true }, layoutBar, view);
  var divider = h('div', { id: 'split-divider', role: 'separator', tabindex: '0', hidden: true, 'aria-label': 'Whiteboard size', 'aria-controls': 'main', title: 'Drag to resize' },
    h('span', { class: 'split-grip' }, h('i')));

  // Two readable columns can be wider than a phone. Keep the layout choices
  // in reach on both sides. Move only the controls, never the live frame.
  var narrow = root.matchMedia('(max-width: 731px)');
  var swap = h('button', { type: 'button', class: 'wb-btn split-swap', text: 'Model →', on: { click: function () {
    var app = pane.parentNode;
    app.scrollLeft = onModel() ? 0 : app.scrollWidth;
  } } });
  function onModel() {
    var app = pane.parentNode;
    return app.scrollLeft > (app.scrollWidth - app.clientWidth) / 2;
  }
  function labelSwap() {
    var text = onModel() ? '← Board' : 'Model →';
    if (swap.textContent !== text) swap.textContent = text;
  }
  function placeBar() {
    var app = pane.parentNode, across = narrow.matches && axis === 'side';
    if (!app || across === (layoutBar.parentNode === app)) return;
    var focused = doc.activeElement;
    if (across) {
      app.insertBefore(layoutBar, doc.getElementById('main'));
      layoutBar.append(swap);
      app.addEventListener('scroll', labelSwap, { passive: true });
      labelSwap();
    } else {
      app.removeEventListener('scroll', labelSwap);
      pane.prepend(layoutBar);
      swap.remove();
    }
    if (layoutBar.contains(focused)) focused.focus({ preventScroll: true });
  }

  // The smallest useful board and model, in px along the axis. The page scrolls when the screen cannot hold both.
  function least() { return axis === 'side' ? [316, 316] : [small.matches && !low.matches ? 340 : 300, 240]; }
  function usual() {
    if (axis === 'side') return 1.08 / 2.08;
    if (low.matches) return 0.48;
    if (!small.matches) return 0.5;
    // A short phone cannot hold both halves. The board then gives way, as far as equal halves,
    // until the layout buttons under it are on the first screen.
    var app = pane.parentNode, top = app && app.querySelector('header');
    if (!top || !app.clientHeight) return 0.58;
    var space = app.clientHeight - top.offsetHeight;
    return Math.max(0.5, Math.min(0.58, (space - UNDER) / Math.max(ROOM, space - 32)));
  }
  // What is on screen now, as shares of the space the two panes have between them. Null while they are not showing.
  function measure() {
    var main = doc.getElementById('main');
    if (!axis || !main) return null;
    var a = main.getBoundingClientRect(), b = pane.getBoundingClientRect(), key = axis === 'side' ? 'width' : 'height', from = axis === 'side' ? 'left' : 'top';
    var total = a[key] + b[key], min = least();
    if (!a[key] || !b[key]) return null;
    var lo = Math.min(1, min[0] / total);
    return { start: a[from], end: a[from] + a[key], total: total, now: a[key] / total, lo: lo, hi: Math.max(lo, 1 - min[1] / total) };
  }
  function tellDivider() {
    var m = measure();
    if (!m) return;
    var lo = Math.round(m.lo * 100), hi = Math.round(m.hi * 100), at = Math.min(hi, Math.max(lo, Math.round(m.now * 100)));
    divider.setAttribute('aria-valuemin', lo);
    divider.setAttribute('aria-valuemax', hi);
    divider.setAttribute('aria-valuenow', at);
    divider.setAttribute('aria-valuetext', 'Whiteboard ' + at + '%, live model ' + (100 - at) + '%');
  }
  function putShare(part) {
    page.style.setProperty('--split-share', part.toFixed(4));
    page.style.setProperty('--split-board', (part * 100).toFixed(2) + 'fr');
    page.style.setProperty('--split-model', ((1 - part) * 100).toFixed(2) + 'fr');
  }
  function layout() {
    var was = axis, put = page.style, min;
    axis = mode !== 'split' ? '' : pick !== 'auto' ? pick : small.matches || low.matches ? 'stack' : 'side';
    if (axis !== was) drop();
    placeBar();
    picks.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.split === pick)); });
    if (!axis) { delete page.dataset.splitAxis; return; }
    min = least();
    putShare(shares[axis] || usual());
    put.setProperty('--split-board-min', min[0] + 'px');
    put.setProperty('--split-model-min', min[1] + 'px');
    page.dataset.splitAxis = axis;
    divider.setAttribute('aria-orientation', axis === 'side' ? 'vertical' : 'horizontal');
    tellDivider();
  }
  function choosePick(name) { pick = name; layout(); }
  function keep(part, m) { shares[axis] = Math.min(m.hi, Math.max(m.lo, part)); }
  function share(part) {
    var m = measure();
    if (!m) return;
    keep(part, m);
    layout();
  }

  /* A drag moves the divider at most once a frame. Each frame measures once, because the page can scroll or change size
     under the pointer, then writes only the three sizes. The ResizeObserver below updates the numbers for screen readers. */
  function along(e) { return axis === 'side' ? e.clientX : e.clientY; }
  function reach() { // puts the divider where the pointer last was. True when it could
    var m = measure();
    if (m) keep((drag.at - drag.hold - m.start) / m.total, m);
    return !!m;
  }
  function slide() {
    if (!drag) return;
    drag.raf = 0;
    if (reach()) putShare(shares[axis]);
  }
  function drop() { // every way out of a drag comes through here, so no frame is left waiting
    var old = drag;
    drag = null;
    delete page.dataset.resizing;
    if (!old) return;
    if (old.raf) root.cancelAnimationFrame(old.raf);
    try { divider.releasePointerCapture(old.id); } catch (e) { /* already let go */ }
  }
  divider.addEventListener('pointerdown', function (e) {
    var m = !drag && e.isPrimary && e.button === 0 && measure();
    if (!m) return;
    drag = { id: e.pointerId, hold: along(e) - m.end, at: along(e), moved: false, raf: 0 };
    page.dataset.resizing = axis; // the frame takes no pointer until the divider is let go
    try { divider.setPointerCapture(e.pointerId); } catch (error) { /* this pointer has gone */ }
  });
  divider.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id || along(e) === drag.at) return;
    drag.at = along(e);
    drag.moved = true;
    if (!drag.raf) drag.raf = root.requestAnimationFrame(slide);
  });
  // Letting go settles on the last position at once, without waiting for a frame. A press that never moved leaves Auto sizes alone.
  divider.addEventListener('pointerup', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var moved = drag.moved || along(e) !== drag.at;
    drag.at = along(e);
    moved = moved && reach();
    drop();
    if (moved) layout();
  });
  // These two carry no position to trust, so the divider stays where the last frame put it.
  ['pointercancel', 'lostpointercapture'].forEach(function (name) {
    divider.addEventListener(name, function (e) { if (drag && e.pointerId === drag.id) drop(); });
  });
  divider.addEventListener('mousedown', function (e) { e.preventDefault(); }); // a drag leaves the keyboard with the board, so the arrows still turn its pages
  // On the window and before the board's own listeners, so an arrow on the divider never turns a page or stops a 2D sketch.
  // Space does nothing on the divider. It stops here, so it cannot play, pause or replay the board or its sketch, or scroll the page.
  function spare(e) { return e.key === ' ' || e.code === 'Space'; }
  root.addEventListener('keydown', function (e) {
    if (e.target !== divider || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var by = { ArrowLeft: -STEP, ArrowUp: -STEP, ArrowRight: STEP, ArrowDown: STEP, PageDown: LEAP, PageUp: -LEAP, Home: -1, End: 1 }[e.key], m;
    if (!by && !spare(e)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!by) return;
    m = measure();
    if (m) share(m.now + by);
  }, true);
  root.addEventListener('keyup', function (e) {
    if (e.target !== divider || !spare(e) || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  small.addEventListener('change', layout);
  low.addEventListener('change', layout);
  narrow.addEventListener('change', layout);
  new root.ResizeObserver(tellDivider).observe(pane);

  function sync() {
    split.setAttribute('aria-pressed', String(mode === 'split'));
    dual.setAttribute('aria-pressed', String(mode === 'dual'));
    leave.classList.toggle('wb-display-off', !mode); // keeps its place, so the other buttons never move
    leave.disabled = !mode;
    if (mode) page.dataset.viewMode = mode; else delete page.dataset.viewMode;
    pane.hidden = divider.hidden = mode !== 'split';
    layout();
  }

  /* ---------- sending ---------- */
  function send() { if (wire && now.lesson) wire.send('state', Object.assign({ style: studio.style() }, now)); }
  function changed(cue) { now.seq = ++count; if (cue) now.cue++; send(); }
  function show(view) { now.view = view; now.play = null; changed(true); }

  /* ---------- reading the board ---------- */
  function section() { return host.dataset.section || 'theory'; }
  function boardPoint() { var n = Number(host.dataset.point); return section() === 'theory' && whole(n, 1, POINTS) ? n : 0; }
  // Worked calc and Questions number their own pages, so the model stays on the last theory point.
  // What the board's sketch is doing, as the second view sees it. A sketch that started by itself after the drawing moves on the board only.
  // It counts as still unless the second view is already on 2D, so it never takes that view away from the 3D model.
  function sketchNow(view) {
    var state = host.dataset.sketch || 'still';
    return state === 'playing' && host.dataset.sketchBy === 'auto' && view !== 'teach' ? 'still' : state;
  }
  function follow() {
    var n = boardPoint(), sketch = sketchNow(now.view), was = drawn, moved = !!n && n !== now.point;
    drawn = sketch;
    if (moved) { now.point = n; now.play = null; }
    if (sketch === was || (sketch !== 'playing' && (moved || now.view !== 'teach'))) { if (moved) changed(true); return; }
    var fresh = sketch === 'playing' && (was === 'still' || now.view !== 'teach');
    if (sketch === 'playing') now.view = 'teach';
    now.play = sketch === 'playing';
    changed(moved || fresh);
  }
  new root.MutationObserver(follow).observe(host, { attributes: true, attributeFilter: ['data-point', 'data-section', 'data-sketch'] });
  host.addEventListener('click', function (e) { // Reset 2D has no mark of its own on the board
    if (mode && now.view === 'teach' && e.target.closest && e.target.closest('[data-wb="rewind"]')) { now.play = false; changed(true); }
  });
  root.addEventListener('studio-style', function () { changed(false); });

  /* ---------- opening and closing ---------- */
  function token() { return Array.from(root.crypto.getRandomValues(new Uint8Array(16)), function (b) { return b.toString(16).padStart(2, '0'); }).join(''); }
  // Always the learner page, so a review copy never shows its comment tools here.
  function address(kind, id) {
    var to = new URL('index.html', root.location.href);
    to.search = '?display=' + kind + '&link=' + id + '&style=' + studio.style();
    to.hash = '';
    return to.href;
  }
  function choose(kind) { if (mode === kind) exit(''); else open(kind); }
  function open(kind) {
    var id = token(), next = null;
    tell('');
    if (kind === 'dual') { // straight from the tap, or the browser blocks it. Nothing else changes until it has opened
      try {
        next = root.open(address(kind, id), 'ecd-display-' + id.slice(0, 8),
          'popup=yes,resizable=yes,scrollbars=yes,width=' + Math.min(1280, root.screen.availWidth) + ',height=' + Math.min(800, root.screen.availHeight));
      } catch (e) { next = null; }
      if (!next || next.closed) {
        tell('The browser blocked the second window. Allow pop-ups for this page and press Dual-Screen again, or use Split-Screen.');
        return;
      }
    }
    exit('');
    mode = kind; popup = next; met = false; opened = root.performance.now();
    drawn = sketchNow('rig'); // only Play 2D opens the second view on 2D
    now.view = drawn === 'playing' ? 'teach' : 'rig'; now.play = drawn === 'playing' || null; now.point = boardPoint() || now.point;
    now.cue++; now.seq = ++count;
    wire = connect(id, 'board', function () { return popup || (frame && frame.contentWindow); }, function (kind) {
      if (kind !== 'ready') return;
      if (!met) { met = true; wait.hidden = true; tell(''); }
      send();
    });
    if (kind === 'split') {
      wait.hidden = false;
      wait.textContent = 'Loading the live model…';
      frame = h('iframe', { title: 'Live 2D and 3D model', src: address(kind, id) });
      view.replaceChildren(wait, frame);
    }
    timer = root.setInterval(watch, 500);
    sync();
  }
  var CLOSED = 'The second window is closed. The whiteboard is back on one screen.'; // old news once another lesson opens
  function watch() {
    if (popup && popup.closed) { exit(CLOSED); return; }
    if (met || root.performance.now() - opened < PATIENCE) return;
    opened = Infinity; // say it once
    tell('The live model has not connected. Press Exit, then try again. The 2D & Graphs and 3D Machine tabs still work.');
  }
  function exit(text) {
    if (!mode) { if (text) tell(text); return; }
    var old = popup;
    root.clearInterval(timer);
    wire.send('bye');
    wire.close();
    mode = ''; wire = null; popup = null; frame = null; timer = 0;
    view.replaceChildren(); // closes the framed page and its 3D view
    if (old) { try { old.close(); } catch (e) { /* already closed */ } }
    sync();
    tell(text || '');
  }
  root.addEventListener('pagehide', function () { exit(''); });
  sync();

  ECD.displays = {
    receiver: '', pane: pane, divider: divider, receive: null,
    // The board calls this each time it is made. The same buttons move to the new place.
    mount: function (slot) { if (slot) slot.replaceChildren(set, note); },
    active: function () { return mode; },
    section: section,
    point: function () { return boardPoint() || now.point; },
    show: show,
    // Called by shell/app.js after a lesson is on the page.
    lesson: function (id) {
      if (words.textContent === CLOSED) tell('');
      now.lesson = id; now.point = boardPoint() || 1; now.play = null; drawn = sketchNow(now.view); changed(true);
    },
    step: function (on) { if (now.step !== on) { now.step = on; changed(false); } },
    // Only Reset all calls this, so the layout goes back to the start as well. The Exit button keeps it.
    exit: function () { pick = 'auto'; shares.side = shares.stack = 0; exit(''); layout(); }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
