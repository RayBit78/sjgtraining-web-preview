/* ENG-EMT-001 · MCH-07 Studio v1 · whiteboard.js
   Full-screen whiteboard player. Needs boards.js and hand.js first.
   window.createWhiteboard(host, go, practice) returns {show(), hide(), finish(), reset(), section(name), openPage(name, page)}.
   practice is optional and belongs to integration.js: the Worked calc and Questions pages, drawn by the same pen, hand and clock as the theory points.
   One clock drives everything. draw(t) paints the board for any moment, so a pause keeps the exact stroke and hand position, and a style change touches only CSS.
   Ink and nib are pure functions of t. Only the wrist angle has memory. It is stepped in playback time, so a pause freezes it and frame rate does not change it.
   host.dataset.section is theory, calc or check. host.dataset.point is the page in it, from 1. Theory has 6. host.dataset.status is playing, paused or finished.
   When the pen draws a theory point to its end at 1× or 1.5× and the hand has left, host gets one 'wb-drawn' event, and bridge.js then moves the sketch.
   Instant, a review pin, reduced motion, Worked calc, Questions and a redraw for a new layout finish the drawing without it. */
(function (root) {
  'use strict';
  var doc = document, NS = 'http://www.w3.org/2000/svg', COUNT = 6, SECTIONS = [['theory', 'Theory'], ['calc', 'Worked calc'], ['check', 'Questions']];
  // Deliberate writing: every time below is exactly twice that of build 6e596fbb3a61. 1.5× and Instant are unchanged.
  var ENTER = 1.1, EXIT = 1.2; // seconds for the hand to arrive and leave
  var PACE = 310, SHORTEST = 48, TARGET = 92; // board units per second and target writing times at 1×
  var EASE = 0.3, GLIDE = 0.35; // share of a stroke, and of a pen lift, spent gathering speed. The same share slows it again
  var WRIST = 7, ROLL = 1.2, STEP = 1 / 120, JUMP = 0.25; // wrist stiffness a second, look-back after a jump, longest sub-step, and the gap in playback seconds that counts as a jump
  var STILL = { x: 0, y: 0 };
  var ICON = {
    back: 'M19 5v14L9 12zM5 5v14', next: 'M5 5v14l10-7zM19 5v14', pause: 'M8 5v14M16 5v14', play: 'M7 4.500v15l12-7.500z',
    replay: 'M4 12a8 8 0 1 0 2.700-6M4 3.500V8h4.500', graph: 'M3 4v16h18M6 14c2-9 4-9 6-3s4 6 7-4', cube: 'm12 2.500 8.500 4.700v9.600L12 21.500l-8.500-4.700V7.200zM3.500 7.200 12 12l8.500-4.800M12 12v9.500'
  };

  function h(tag, attrs) {
    var el = doc.createElement(tag), k;
    for (k in attrs) if (k === 'text') el.textContent = attrs[k]; else el.setAttribute(k, attrs[k]);
    for (k = 2; k < arguments.length; k++) el.append(arguments[k]);
    return el;
  }
  function s(tag, attrs) { var el = doc.createElementNS(NS, tag), k; for (k in attrs) el.setAttribute(k, attrs[k]); return el; }
  function icon(name) { var v = s('svg', { viewBox: '0 0 24 24', 'class': 'wb-ico wb-ico-' + name, 'aria-hidden': 'true', focusable: 'false' }); v.append(s('path', { d: ICON[name] })); return v; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  // Progress along a move that starts and ends at rest. Speed and acceleration both grow from zero over the share r, hold, then fade the same way.
  // Top speed is 1 / (1 - r) of the average, so nothing darts.
  function glide(u, r) {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    if (u > 0.5) return 1 - glide(1 - u, r);
    var top = 1 / (1 - r);
    return u < r ? top * (u / 2 - r / (2 * Math.PI) * Math.sin(Math.PI * u / r)) : top * (u - r / 2);
  }
  function aim(p, q) { var d = Math.hypot(q.x - p.x, q.y - p.y); return d > 1e-6 ? { x: (q.x - p.x) / d, y: (q.y - p.y) / d } : STILL; }
  // A pen lift follows a soft curve. It leaves along the stroke just finished, bows a little up and away from the forearm, and comes in along the stroke to come.
  function hop(g, tail, lead, high) {
    var gap = g.gap, reach = Math.min(30, gap * 0.3), bow = Math.min(34, gap * 0.12);
    var nx = gap ? (g.to.y - g.from.y) / gap : 0, ny = gap ? (g.from.x - g.to.x) / gap : 0;
    if (nx * 0.5 + ny * 0.85 > 0) { nx = -nx; ny = -ny; }
    g.c1 = { x: g.from.x + tail.x * reach + nx * bow, y: g.from.y + tail.y * reach + ny * bow };
    g.c2 = { x: g.to.x - lead.x * reach + nx * bow, y: g.to.y - lead.y * reach + ny * bow };
    g.high = high;
    return g;
  }

  root.createWhiteboard = function (host, go, practice) {
    var calm = root.matchMedia('(prefers-reduced-motion: reduce)');
    var index = 0, portrait = null, board = null, lesson = null, begun = false;
    var t = 0, seg = 0, status = '', speed = 'normal', drawSpeed = 'normal', bare = false; // bare: ink only, no moving hand
    var shown = false, held = false, frame = 0, last = 0;                                  // held: stopped by a hidden page or tab, not by the student
    var part = 'theory', places = { theory: 0, calc: 0, check: 0 }; // the section on the board, and the page last open in each
    var hand = root.MCH07Hand();
    var wrist = { on: false, t: 0, aim: 0, a: 0, v: 0 }; // on: the angle a and its rate v belong to playback time t on this board

    /* ---------- page ---------- */
    function button(act, label, name, title) {
      var b = h('button', { type: 'button', 'class': 'wb-btn', 'data-wb': act, 'aria-label': title || label });
      if (name) b.append(icon(name));
      b.append(h('span', { text: label }));
      return b;
    }
    var ink = s('svg', { 'class': 'wb-ink', role: 'img', 'aria-describedby': 'wb-about' });
    var over = s('svg', { 'class': 'wb-over', 'aria-hidden': 'true', focusable: 'false' });
    var about = h('p', { id: 'wb-about', 'class': 'wb-unseen' });
    var hits = s('svg', { 'class': 'wb-hits', 'aria-hidden': 'true', focusable: 'false' }); // the places on a question page that take a tap
    var surface = h('div', { 'class': 'wb-surface' }, ink, hits, over);
    var frameBox = h('div', { 'class': 'wb-frame' }, surface, h('div', { 'class': 'wb-tray', 'aria-hidden': 'true' }, h('i', { 'class': 'wb-eraser' }), h('i', { 'class': 'wb-pen' }), h('i', { 'class': 'wb-pen' }), h('i', { 'class': 'wb-pen' })));

    var back = button('back', 'Back', 'back', 'Back to the previous point'), next = button('next', 'Next', 'next', 'Next point');
    var play = button('play', 'Pause', 'pause'), replay = button('replay', 'Replay', 'replay', 'Replay this point');
    var playText = play.querySelector('span');
    play.append(icon('play'));
    var speeds = { normal: button('normal', '1×', null, 'Draw at normal speed'), fast: button('fast', '1.5×', null, 'Draw at one and a half times speed'), instant: button('instant', 'Instant', null, 'Instant: finish this point now') };
    var label = h('p', { 'class': 'wb-label', role: 'status' }), dots = [], dotRow = h('div', { 'class': 'wb-dots', role: 'group', 'aria-label': 'Whiteboard points' });
    for (var n = 0; n < COUNT; n++) (function (n) {
      var b = h('button', { type: 'button', 'class': 'wb-dot', 'data-point': n + 1, 'aria-label': 'Point ' + (n + 1) }, h('i', {}));
      b.addEventListener('click', function () { section('theory', n); }); // a dot always means a theory point, even when a review pin presses it from another section
      dots.push(b); dotRow.append(b);
    }(n));
    var toGraphs = h('button', { type: 'button', 'class': 'wb-btn wb-main', 'data-wb': 'graphs' }, icon('graph'), h('span', { text: '2D & Graphs' }));
    var toRig = h('button', { type: 'button', 'class': 'wb-btn wb-main', 'data-wb': 'rig' }, icon('cube'), h('span', { text: '3D Machine' }));
    var jumps = h('div', { 'class': 'wb-jumps', role: 'group', 'aria-label': 'Now try it' }, toGraphs, toRig);
    var bar = h('div', { 'class': 'wb-bar', role: 'group', 'aria-label': 'Whiteboard controls' }, jumps,
      h('div', { 'class': 'wb-steps' }, back, play, next, replay),
      h('div', { 'class': 'wb-where' }, label, dotRow),
      h('div', { 'class': 'wb-speeds', role: 'group', 'aria-label': 'Drawing speed' }, speeds.normal, speeds.fast, speeds.instant));
    var jump = h('select', { 'class': 'wb-jump', 'aria-label': 'Go to page', hidden: '' });
    jump.addEventListener('change', function () { open(jump.selectedIndex); });
    dotRow.after(jump);

    /* ---------- sections: buttons where there is room, one list on a narrow screen ---------- */
    var picks = SECTIONS.map(function (x) {
      var b = h('button', { type: 'button', 'class': 'wbs-btn', 'data-section': x[0], 'aria-pressed': String(x[0] === part), text: x[1] });
      b.addEventListener('click', function () { if (part !== x[0]) section(x[0]); });
      return b;
    });
    var pick = h('select', { 'class': 'wbs-pick', 'aria-label': 'Whiteboard section' });
    SECTIONS.forEach(function (x) { pick.append(h('option', { value: x[0], text: x[1] })); });
    pick.addEventListener('change', function () { if (!section(pick.value)) pick.value = part; });
    var tabs = h('div', { 'class': 'wbs-tabs', role: 'group', 'aria-label': 'Whiteboard section' });
    tabs.append.apply(tabs, picks);
    var note = h('p', { 'class': 'wb-unseen', role: 'status' }), slot = h('div', { id: 'wb-displays' });
    var tools = h('div', { id: 'wb-tools' }, h('div', { id: 'wb-sections' }, tabs, pick, note), slot);
    host.classList.add('wb');
    host.dataset.section = part;
    host.replaceChildren(tools, about, frameBox, bar);
    if (practice) { frameBox.after(practice.strip); bar.after(practice.panel); }
    if (root.ECD && root.ECD.displays) {
      try { root.ECD.displays.mount(slot); } catch (e) { root.console.error('The display buttons did not open.', e); }
    }

    /* ---------- timeline ---------- */
    function count() { return part === 'theory' ? COUNT : practice.pages(part, !!portrait).length; }
    function build() {
      var data = part === 'theory' ? root.MCH07Boards(index, portrait) : practice.pages(part, !!portrait)[index], W = data.width, H = data.height, i;
      var box = '0 0 ' + W + ' ' + H, art = s('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), strokes = [], write = 0, move = 0;
      ink.setAttribute('viewBox', box); over.setAttribute('viewBox', box); hits.setAttribute('viewBox', box);
      hits.replaceChildren();
      if (part !== 'theory') practice.targets(hits, data);
      data.strokes.forEach(function (d) {
        var el = s('path', { d: d.d, stroke: d.color, 'stroke-width': d.width });
        if (d.opacity !== undefined) el.setAttribute('opacity', d.opacity);
        el.style.visibility = 'hidden';
        art.append(el);
        strokes.push({ el: el, color: d.color, fill: d.fill, wide: d.width });
      });
      ink.replaceChildren(art);
      strokes.forEach(function (k) {
        k.len = k.el.getTotalLength();
        k.a = k.el.getPointAtLength(0); k.b = k.el.getPointAtLength(k.len);
        var near = Math.min(k.len, 4); // the way the stroke sets off and the way it finishes
        k.lead = aim(k.a, k.el.getPointAtLength(near)); k.tail = aim(k.el.getPointAtLength(k.len - near), k.b);
      });
      // A long line is drawn faster than a letter, as a person would. A dot still takes a moment.
      var home = { x: W * 0.78, y: H * 1.12 }, from = home, segs = [], at = 0, tail = STILL;
      strokes.forEach(function (k) {
        k.time = Math.max(0.15, k.len / (PACE * (1 + Math.min(1.6, k.len / 420))));
        k.gap = Math.hypot(k.a.x - from.x, k.a.y - from.y); k.from = from; from = k.b;
        k.move = k === strokes[0] ? 0 : 0.1 + Math.min(0.68, k.gap / 750);
        write += k.time; move += k.move;
      });
      // Allow dense pages to run past the target. Never compress strokes or lifts
      // beyond 1.25 times the base pace, within the approved alternator range.
      var scale = Math.max(0.8, clamp(write + move, SHORTEST, TARGET) / (write + move));
      for (i = 0; i < strokes.length; i++) {
        var k = strokes[i], wait = i ? k.move * scale : ENTER;
        segs.push(hop({ kind: 'move', from: k.from, to: k.a, gap: k.gap, i: i, t0: at, t1: at += wait }, tail, k.lead, i ? 5 + Math.min(34, k.gap * 0.11) : 60));
        segs.push({ kind: 'ink', i: i, t0: at, t1: at += k.time * scale });
        tail = k.tail;
      }
      segs.push(hop({ kind: 'exit', from: from, to: home, gap: Math.hypot(home.x - from.x, home.y - from.y), i: strokes.length, t0: at, t1: at + EXIT }, tail, STILL, 60));
      board = { W: W, H: H, strokes: strokes, segs: segs, inked: at, total: at + EXIT, size: portrait ? 0.62 : 0.74 };
      lesson = data; seg = 0; wrist.on = false;
      over.replaceChildren(hand.el);
      ink.setAttribute('aria-label', 'Whiteboard drawing. ' + data.title);
      about.textContent = data.description;
    }
    function whole(k) { k.el.style.visibility = ''; k.el.removeAttribute('stroke-dasharray'); if (k.fill) k.el.style.fill = k.fill; }
    function blank(k) { k.el.style.visibility = 'hidden'; k.el.style.fill = ''; }

    /* ---------- pen and wrist ---------- */
    // Where the nib is at one moment of one segment. A pure function of playback time.
    // done is the one inked length, to a millionth of a board unit. The dash and the nib both use that same number, so they cannot part.
    function pen(g, time) {
      var u = clamp((time - g.t0) / (g.t1 - g.t0), 0, 1), p, m, w, turn;
      if (g.kind === 'ink') {
        var k = board.strokes[g.i], done = Math.min(k.len, Math.round(k.len * glide(u, EASE) * 1e6) / 1e6);
        p = k.el.getPointAtLength(done);
        return { x: p.x, y: p.y, lift: 0, done: done, u: u };
      }
      // Height follows time, so the nib leaves the board and meets it again with no vertical speed. It rises before it travels and arrives before it settles.
      turn = Math.cos(Math.PI * u);
      m = glide(u, GLIDE); w = 1 - m;
      return {
        x: w * w * w * g.from.x + 3 * w * w * m * g.c1.x + 3 * w * m * m * g.c2.x + m * m * m * g.to.x,
        y: w * w * w * g.from.y + 3 * w * w * m * g.c1.y + 3 * w * m * m * g.c2.y + m * m * m * g.to.y,
        lift: g.high * (g.kind === 'exit' ? (1 - turn) / 2 : g.i ? 1 - turn * turn : (1 + turn) / 2), u: u
      };
    }
    // The wrist leans a little as the arm reaches across the board. This is the angle it settles toward.
    function lean(p) { return (p.x / board.W - 0.5) * 9 - (p.y / board.H - 0.5) * 7; }
    // One exact step of a critically damped spring toward a held angle. It cannot overshoot from rest, and the step size does not change the curve.
    function swing(to, dt) {
      var x = wrist.a - to, e = Math.exp(-WRIST * dt), c = (wrist.v + WRIST * x) * dt;
      wrist.a = to + (x + c) * e; wrist.v = (wrist.v - WRIST * c) * e;
    }
    // Follow the target from where it was to where it is, in sub-steps short enough that 30, 60 and 120 frames a second agree.
    function follow(to, dt) {
      var n = Math.max(1, Math.ceil(dt / STEP - 1e-9)), from = wrist.aim, i;
      for (i = 1; i <= n; i++) swing(from + (to - from) * i / n, dt / n);
      wrist.aim = to;
    }
    // The damped wrist angle for playback time `time`, with the nib now at `here`. Only this angle is damped, never the nib.
    function turnTo(time, here) {
      var dt = time - wrist.t, segs = board.segs, j, at, n, i, when;
      if (!wrist.on || dt < 0 || dt > JUMP) {
        // New board, replay, new layout or any jump in time: rebuild the swing from the last moments of the timeline, so the wrist neither lags nor snaps.
        at = Math.max(0, time - ROLL);
        for (j = seg; j > 0 && segs[j].t0 > at; ) j--;
        wrist.aim = wrist.a = lean(pen(segs[j], at)); wrist.v = 0;
        n = Math.ceil((time - at) * 60);
        for (i = 1; i <= n; i++) {
          when = at + (time - at) * i / n;
          while (j < seg && segs[j].t1 <= when) j++;
          follow(i < n ? lean(pen(segs[j], when)) : here, (time - at) / n);
        }
        wrist.on = true;
      } else if (dt > 0) follow(here, dt);
      wrist.t = time;
      return wrist.a;
    }
    function draw() {
      var segs = board.segs, list = board.strokes, g, k, p;
      if (t < segs[seg].t0) { list.forEach(blank); seg = 0; }
      while (seg < segs.length - 1 && t >= segs[seg].t1) { if (segs[seg].kind === 'ink') whole(list[segs[seg].i]); seg++; }
      g = segs[seg];
      var gone = t >= board.total || bare;
      hand.el.style.display = gone ? 'none' : '';
      if (gone) wrist.on = false;
      if (gone && g.kind !== 'ink') return;
      p = pen(g, t);
      if (g.kind === 'ink') {
        k = list[g.i];
        k.el.style.visibility = p.done > 0 ? '' : 'hidden';
        k.el.setAttribute('stroke-dasharray', p.done + ' ' + (k.len + 200).toFixed(0));
        if (gone) return;
        hand.ink(k.color);
      } else if (!g.i) hand.ink(list[0].color);
      else if (g.kind !== 'exit') hand.ink(list[p.u < 0.5 ? g.i - 1 : g.i].color); // the marker changes colour in mid-air
      hand.el.setAttribute('transform', 'translate(' + p.x.toFixed(6) + ' ' + p.y.toFixed(6) + ')');
      hand.pose(board.size, turnTo(t, lean(p)), p.lift);
    }

    /* ---------- clock ---------- */
    function tick(now) {
      frame = 0;
      if (status !== 'playing') return;
      t += Math.min(0.05, Math.max(0, (now - last) / 1000)) * (speed === 'fast' ? 1.5 : 1);
      last = now;
      if (t >= (bare ? board.inked : board.total)) {
        var drawn = !bare && part === 'theory' && speed !== 'instant'; // the pen and the hand ran to the end by themselves
        finish();
        if (drawn) host.dispatchEvent(new root.Event('wb-drawn'));
        return;
      }
      draw();
      frame = root.requestAnimationFrame(tick);
    }
    function run() { if (!frame) { last = root.performance.now(); frame = root.requestAnimationFrame(tick); } }
    function halt() { if (frame) root.cancelAnimationFrame(frame); frame = 0; }
    function setStatus(x) {
      status = host.dataset.status = x;
      var on = x === 'playing';
      play.classList.toggle('wb-is-playing', on);
      playText.textContent = on ? 'Pause' : 'Play';
      play.setAttribute('aria-label', on ? 'Pause drawing' : x === 'finished' ? 'Play this ' + noun() + ' again' : 'Play drawing');
      if (on) run(); else halt();
    }
    function finish() { t = board.total; draw(); setStatus('finished'); }

    /* ---------- actions ---------- */
    function setSpeed(x) {
      speed = x;
      if (x !== 'instant') drawSpeed = x;
      Object.keys(speeds).forEach(function (k) { speeds[k].setAttribute('aria-pressed', k === x); });
    }
    // Instant stays on while the student moves between points. Replay and Play go back to the last drawing speed.
    function start(force) {
      if (force && speed === 'instant') setSpeed(drawSpeed);
      t = 0; seg = 0; held = false; bare = calm.matches;
      board.strokes.forEach(blank);
      if (speed === 'instant' || (bare && !force)) { finish(); return; }
      draw(); setStatus('playing');
    }
    function noun() { return part === 'theory' ? 'point' : 'page'; }
    function mark() { // the section controls and the page list
      picks.forEach(function (b, i) { b.setAttribute('aria-pressed', String(SECTIONS[i][0] === part)); });
      pick.value = part;
      var theory = part === 'theory';
      dotRow.hidden = !theory; jump.hidden = theory;
      back.setAttribute('aria-label', 'Back to the previous ' + noun()); next.setAttribute('aria-label', 'Next ' + noun());
      replay.setAttribute('aria-label', 'Replay this ' + noun()); speeds.instant.setAttribute('aria-label', 'Instant: finish this ' + noun() + ' now');
      if (theory || jump.dataset.of === part) return;
      jump.dataset.of = part;
      jump.replaceChildren.apply(jump, practice.names(part).map(function (name) { return h('option', { text: name }); }));
    }
    function open(n) {
      var total = count(), lost = doc.activeElement;
      if (n < 0 || n >= total) return;
      index = places[part] = n; begun = true;
      host.dataset.section = part;
      host.dataset.point = n + 1;
      mark();
      // Everything around the board takes its place first. Then the layout is chosen, and only then does the pen start.
      if (practice) practice.open(part, n);
      orient();
      build();
      if (part === 'theory') label.replaceChildren(h('b', { text: 'Point ' + (n + 1) }), ' of ' + total, h('span', { 'class': 'wb-title', text: lesson.title }));
      else { jump.selectedIndex = n; label.replaceChildren(h('b', { text: 'Page ' + (n + 1) }), ' of ' + total, h('span', { 'class': 'wb-title', text: lesson.title })); }
      dots.forEach(function (b, k) { if (k === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('wb-past', k < n); });
      back.disabled = n === 0; next.disabled = n === total - 1;
      // Never leave the keyboard on a control that has just gone.
      if ((lost === back && back.disabled) || (lost === next && next.disabled) || (lost && lost !== doc.body && (!lost.isConnected || (host.contains(lost) && lost.closest('[hidden]'))))) play.focus({ preventScroll: true });
      jumps.hidden = part !== 'theory' || n !== total - 1;
      start(false);
    }
    // Opens a section at one page, or at the page it was left on. Worked calc opens at the line showing in the Calc tab.
    // If its pages cannot be made, the board stays where it is and theory carries on.
    function section(name, n) {
      var old = part, total;
      if (!SECTIONS.some(function (x) { return x[0] === name; }) || (name !== 'theory' && !practice)) return false;
      part = name;
      try { total = count(); if (n === undefined) n = name === 'calc' ? practice.line() : places[name]; } catch (e) {
        root.console.error('The practice pages did not open.', e);
        part = old;
        picks.forEach(function (b) { if (b.dataset.section === name) b.disabled = true; });
        note.textContent = 'These pages are not available for this lesson.';
        return false;
      }
      if (!Number.isInteger(n) || n < 0 || n >= total) { part = old; return false; }
      note.textContent = '';
      open(n);
      return true;
    }
    function toggle() {
      if (status === 'playing') setStatus('paused');
      else if (status === 'paused') { held = false; if (speed === 'instant') finish(); else setStatus('playing'); }
      else start(true);
    }
    back.addEventListener('click', function () { open(index - 1); });
    next.addEventListener('click', function () { open(index + 1); });
    play.addEventListener('click', toggle);
    replay.addEventListener('click', function () { start(true); });
    speeds.normal.addEventListener('click', function () { setSpeed('normal'); });
    speeds.fast.addEventListener('click', function () { setSpeed('fast'); });
    speeds.instant.addEventListener('click', function () { setSpeed('instant'); if (status !== 'finished') finish(); });
    toGraphs.addEventListener('click', function () { go('teach'); });
    toRig.addEventListener('click', function () { go('rig'); });
    // After a mouse or touch press here or in the header, give the keyboard back to the board so Space means pause. Keyboard users keep their place.
    doc.addEventListener('click', function (e) { var b = shown && e.detail > 0 && e.target.closest('#whiteboard button, .top button'); if (b) b.blur(); });

    function key(e) {
      if (!shown || host.hidden || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var on = doc.activeElement, tab = on && on.closest && on.closest('[data-go][aria-current]');
      if (on && (on.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(on.tagName))) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); if (!e.repeat) open(index + (e.key === 'ArrowLeft' ? -1 : 1)); return; }
      if (e.key !== ' ' && e.code !== 'Space') return;
      if (on && on !== doc.body && !tab && on.closest('button, a, summary')) return; // a focused control keeps its own Space press
      e.preventDefault();
      if (e.type === 'keydown' && !e.repeat) toggle();
    }
    doc.addEventListener('keydown', key);
    doc.addEventListener('keyup', function (e) { if (e.key === ' ') key(e); });

    /* ---------- size, visibility, motion setting ---------- */
    function orient() {
      host.dataset.room = host.clientWidth >= 900 && host.clientHeight > 480 ? 'side' : 'stack'; // where the answers go on a question page
      var w = surface.clientWidth, hgt = surface.clientHeight;
      if (!w || !hgt) return;
      var wide = Math.min(w / 1200, hgt / 600), tall = Math.min(w / 600, hgt / 800);
      // Take the layout that shows the writing larger. The margin stops it flipping back and forth.
      portrait = portrait === null ? tall > wide : portrait ? tall * 1.08 > wide : tall > wide * 1.08;
    }
    function fit() {
      var before = portrait;
      orient();
      if (before === null || before === portrait || !begun) return;
      var share = t / board.total, was = status;
      build();
      if (was === 'finished') finish(); else { t = share * board.total; draw(); }
    }
    var sizes = new root.ResizeObserver(function () { if (shown) fit(); });
    sizes.observe(host); sizes.observe(surface);

    function rest() { if (status === 'playing') { held = true; setStatus('paused'); } }
    function wake() { if (held && shown && !doc.hidden) { held = false; setStatus('playing'); } }
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) rest(); else wake(); });
    calm.addEventListener('change', function () { if (begun && calm.matches && status !== 'finished') { held = false; finish(); } });

    setSpeed('normal');
    host.dataset.point = 1;
    return {
      show: function () {
        host.hidden = false;
        if (shown) return;
        shown = true;
        fit();
        if (portrait === null) portrait = false;
        if (!begun) { open(0); if (doc.hidden) rest(); } else wake();
      },
      hide: function () { rest(); shown = false; host.hidden = true; },
      reset: function () {
        held = false;
        setSpeed('normal');
        part = 'theory'; places = { theory: 0, calc: 0, check: 0 };
        picks.forEach(function (b) { b.disabled = false; });
        delete jump.dataset.of;
        note.textContent = '';
        if (practice) practice.close();
        if (shown) { open(0); return; }
        begun = false; // build the first point when its surface is visible
        host.dataset.section = part; host.dataset.point = 1;
        mark();
      },
      section: function (name) { return shown && section(name); },
      // One page at once, already drawn, for a review pin. The chosen speed is left alone.
      openPage: function (name, page) {
        if (!shown || !Number.isInteger(page) || !section(name, page - 1)) return false;
        if (status !== 'finished') { held = false; finish(); }
        return true;
      },
      // Completes the drawing at once and leaves the chosen speed alone.
      finish: function () { if (begun && status !== 'finished') { held = false; finish(); } }
    };
  };
})(window);
