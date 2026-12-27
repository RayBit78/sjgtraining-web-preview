/* LESSON-AC-10 · Star-delta interconnected systems and open delta.
   Connection view only: a supply winding set feeds a load set over three lines. No transformer theory.
   One private model feeds the 2D view, the 3D winding blocks, the worked example and the readouts. */
(function () {
  'use strict';
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js

  /* ---------- pure maths ---------- */
  var RAD = Math.PI / 180, ROOT3 = Math.sqrt(3);
  // First letter is the supply set, second is the load set: y for star, d for delta.
  var TOUR = ['yy', 'yd', 'dd', 'dy'], NAMES = { y: 'Star', d: 'Delta' };

  function polar(size, degrees) { return [size * Math.cos(degrees * RAD), size * Math.sin(degrees * RAD)]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function mag(a) { return Math.hypot(a[0], a[1]); }
  function smooth(t) { return t * t * (3 - 2 * t); }

  // Size of V12, V23 and V31 from the supply windings that are actually there.
  function lineVoltages(source, bank, line) {
    var e, lines;
    if (source === 'y') {
      e = [0, -120, 120].map(function (a) { return polar(line / ROOT3, a); });
      if (bank === 'rev') e[2] = polar(line / ROOT3, -60);
      if (bank === 'out') return [mag(sub(e[0], e[1])), 0, 0]; // L3 has no winding behind it
      lines = [sub(e[0], e[1]), sub(e[1], e[2]), sub(e[2], e[0])];
    } else {
      if (bank === 'rev') return [0, 0, 0]; // the corner stays open and the supply stays isolated
      e = [30, -90, 150].map(function (a) { return polar(line, a); });
      var third = bank === 'out' ? sub([0, 0], add(e[0], e[1])) : e[2]; // two windings still set the third voltage
      lines = [e[0], e[1], third];
    }
    return lines.map(mag);
  }
  // Voltage left across the last corner of a delta before it is closed.
  function cornerGap(bank, line) {
    var e = [30, -90, 150].map(function (a) { return polar(line, a); });
    return mag(add(add(e[0], e[1]), bank === 'rev' ? sub([0, 0], e[2]) : e[2]));
  }

  function model(s) {
    var phase = ((s.phase % 360) + 360) % 360, from = s.arr, to = s.arr, mix = 0;
    if (s.arr === 'tour') { // hold, then change one set at a time
      var i = Math.floor(phase / 90);
      from = TOUR[i]; to = TOUR[(i + 1) % 4];
      mix = smooth(Math.max(0, Math.min(1, (phase % 90 - 60) / 30)));
    }
    var arr = mix < 0.5 ? from : to, source = arr[0], load = arr[1];
    var state = s.bank === 'full' ? 'normal' : s.bank === 'out' ? (source === 'd' ? 'open' : 'lost') : (source === 'd' ? 'loop' : 'uneven');
    var ok = state === 'normal' || state === 'open';
    var closed = 3 * s.kva, open = ROOT3 * s.kva, room = state === 'normal' ? closed : state === 'open' ? open : 0;
    function part(pair, n) { return pair[n] === 'd' ? 1 : 0; }
    return {
      arr: arr, source: source, load: load, state: state, ok: ok, moving: mix > 0 && mix < 1,
      sourceMix: part(from, 0) + (part(to, 0) - part(from, 0)) * mix, loadMix: part(from, 1) + (part(to, 1) - part(from, 1)) * mix,
      lines: lineVoltages(source, s.bank, s.volts), gap: cornerGap(s.bank, s.volts),
      sourceVolts: source === 'd' ? s.volts : s.volts / ROOT3, loadVolts: load === 'd' ? s.volts : s.volts / ROOT3,
      starVolts: s.volts / ROOT3, closed: closed, open: open, room: room, spare: room - s.demand, over: ok && s.demand > room + 1e-9,
      ofClosed: 100 * open / closed, ofFitted: 100 * open / (2 * s.kva),
      glow: [0, 120, 240].map(function (lag) { return Math.abs(Math.sin((3 * s.phase - lag) * RAD)); })
    };
  }

  /* ---------- wording ---------- */
  function v0(x) { return Math.round(x) + ' V'; }
  function k1(x) { return (Math.abs(x - Math.round(x)) < 0.05 ? String(Math.round(x)) : x.toFixed(1)) + ' kVA'; }
  function title(d) { return NAMES[d.source] + ' supply, ' + NAMES[d.load].toLowerCase() + ' load'; }
  var BANK_WORDS = { normal: 'Three windings fitted', open: 'Open delta: two windings', lost: 'L3 supply lost', loop: 'Reversed: do not close', uneven: 'Reversed: uneven volts' };
  function message(s, d) {
    if (d.state === 'open') return 'Open delta: three line volts, less capacity';
    if (d.state === 'lost') return 'Not open delta: L3 has lost its supply';
    if (d.state === 'loop') return 'Do not close: ' + v0(d.gap) + ' across the corner';
    if (d.state === 'uneven') return 'Winding 3 reversed: line volts are uneven';
    if (d.source === d.load) return NAMES[d.load] + ' to ' + NAMES[d.load].toLowerCase() + ': both sets see ' + v0(d.loadVolts);
    return NAMES[d.source] + ' to ' + NAMES[d.load].toLowerCase() + ': ' + v0(d.sourceVolts) + ' winding, ' + v0(d.loadVolts) + ' load phase';
  }

  /* ---------- drawing tools ---------- */
  var INK = '#14232b', SOFT = '#4c5d66', VOLTS = '#5a3a9c', WARN = '#a3222c', GOOD = '#1c6b3c', JOIN = '#0a6a80';
  var PHASE = ['#c22a2f', '#ffffff', '#24418f'], PHASE_TEXT = ['#a81f26', INK, '#24418f'];

  function fit(g, text, x, y, room, colour, size, align, bold) {
    g.text(text, x, y, colour, Math.max(9, Math.min(size, room / (text.length * (bold ? 0.57 : 0.53)))), align, bold);
  }
  function stroke(c, pts, colour, width) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.strokeStyle = colour; c.lineWidth = width; c.lineJoin = c.lineCap = 'round'; c.stroke();
  }
  // White conductors get a dark edge so they show on a light page.
  function wire(c, pts, k, width) {
    if (k === 1) stroke(c, pts, '#4c5d66', width + 2.4);
    stroke(c, pts, PHASE[k], width);
  }
  function panel(c, x, y, w, h, fill, edge) {
    c.beginPath(); c.rect(x, y, w, h);
    c.fillStyle = fill; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1.2; c.stroke(); }
  }
  function mixPoint(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  /* ---------- small 3D kit: x right, y up, z towards the viewer ---------- */
  var FAR = 15;
  function camera(area, angle, tilt, bounds) {
    var a = angle * RAD, b = tilt * RAD, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    var eye = [-sa * cb, sb, ca * cb];
    function flat(p) {
      var z = -p[0] * sa + p[2] * ca, depth = p[0] * eye[0] + p[1] * eye[1] + p[2] * eye[2], k = FAR / (FAR - depth);
      return [(p[0] * ca + p[2] * sa) * k, -(p[1] * cb - z * sb) * k, depth];
    }
    var pts = bounds.map(flat), xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var k = Math.min(area.w / (x1 - x0), area.h / (y1 - y0));
    function at(p) { var q = flat(p); return [area.x + area.w / 2 + (q[0] - (x0 + x1) / 2) * k, area.y + area.h / 2 + (q[1] - (y0 + y1) / 2) * k, q[2]]; }
    at.k = k;
    at.sees = function (p, n) { return (eye[0] * FAR - p[0]) * n[0] + (eye[1] * FAR - p[1]) * n[1] + (eye[2] * FAR - p[2]) * n[2] > 0; };
    at.light = function (n) { return 0.62 + 0.36 * Math.max(0, n[1]) + 0.2 * Math.max(0, n[0] * ca + n[2] * sa) * 0.6 + 0.16 * Math.max(0, n[0] * eye[0] + n[2] * eye[2]); };
    return at;
  }
  function tone(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { return Math.max(0, Math.min(255, Math.round(v * f))); }).join(',') + ')';
  }
  function blend(a, b, t) {
    var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16);
    return '#' + [16, 8, 0].map(function (sh) { var u = (p >> sh) & 255, v = (q >> sh) & 255; return ('0' + Math.round(u + (v - u) * t).toString(16)).slice(-2); }).join('');
  }
  function stage(c, at) {
    var jobs = [];
    function add(p, bias, f) { jobs.push([at(p)[2] + (bias || 0), f]); }
    function face(q, colour) {
      c.beginPath();
      q.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
      c.closePath(); c.fillStyle = colour; c.fill(); c.strokeStyle = colour; c.lineWidth = 0.7; c.stroke();
    }
    return {
      box: function (x, y, z, sx, sy, sz, colour, bias) { // x, y, z is the middle
        add([x, y, z], bias, function () {
          [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (n) {
            var m = [x + n[0] * sx / 2, y + n[1] * sy / 2, z + n[2] * sz / 2];
            if (!at.sees(m, n)) return;
            var u = n[0] ? [0, sy / 2, 0] : [sx / 2, 0, 0], v = n[2] ? [0, sy / 2, 0] : [0, 0, sz / 2];
            face([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function (e) {
              return at([m[0] + u[0] * e[0] + v[0] * e[1], m[1] + u[1] * e[0] + v[1] * e[1], m[2] + u[2] * e[0] + v[2] * e[1]]);
            }), tone(colour, at.light(n)));
          });
        });
      },
      post: function (x, y0, y1, z, r, colour, bias) {
        add([x, (y0 + y1) / 2, z], bias, function () {
          var N = 12, i, topFace = [];
          for (i = 0; i < N; i++) {
            var a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, m = (a + b) / 2, n = [Math.cos(m), 0, Math.sin(m)];
            var p = [x + r * Math.cos(a), z + r * Math.sin(a)], q = [x + r * Math.cos(b), z + r * Math.sin(b)];
            topFace.push(at([p[0], y1, p[1]]));
            if (at.sees([x + r * n[0], (y0 + y1) / 2, z + r * n[2]], n)) face([at([p[0], y0, p[1]]), at([p[0], y1, p[1]]), at([q[0], y1, q[1]]), at([q[0], y0, q[1]])], tone(colour, at.light(n)));
          }
          face(topFace, tone(colour, 1));
        });
      },
      add: add,
      paint: function () { jobs.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (j) { j[1](); }); }
    };
  }

  function badge(c, g, text, p, size, fill, colour) {
    var w = text.length * size * 0.62 + 8;
    panel(c, p[0] - w / 2, p[1] - size * 0.72, w, size * 1.44, fill, '#6d7f88');
    g.text(text, p[0], p[1], colour, size, 'center', true);
  }

  /* ---------- 2D: two winding sets joined by three lines ---------- */
  function winding(c, a, b, glow, colour) {
    var len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, i, k;
    var pts = [a], loops = 5, start = 0.2, span = 0.6, size = Math.min(9, len * 0.1);
    for (i = 0; i <= loops * 10; i++) { // a row of coil bumps
      k = start + span * i / (loops * 10);
      var bump = Math.abs(Math.sin(i / 10 * Math.PI)) * size;
      pts.push([a[0] + ux * len * k - uy * bump, a[1] + uy * len * k + ux * bump]);
    }
    pts.push(b);
    if (glow > 0) { c.globalAlpha = 0.12 + 0.45 * glow; stroke(c, pts, '#8d6fd1', 11); c.globalAlpha = 1; }
    stroke(c, pts, colour, 3);
  }
  // flip mirrors the load so that L2 runs straight across between the two sets.
  function corners(cx, cy, r, flip) {
    return [[0, -1], [0.866 * flip, 0.5], [-0.866 * flip, 0.5]].map(function (u) { return [cx + u[0] * r, cy + u[1] * r]; });
  }
  function set2(c, g, w, cx, cy, r, flip, mix, s, d, isSource) {
    var t = corners(cx, cy, r, flip), k, live = d.ok || (isSource && d.state !== 'loop');
    for (k = 0; k < 3; k++) {
      var end = mixPoint([cx, cy], t[(k + 1) % 3], mix), a = t[k];
      if (isSource && k === 2 && s.bank === 'out') {
        c.setLineDash([5, 5]); stroke(c, [a, end], '#8798a1', 2); c.setLineDash([]);
        var gone = mixPoint(a, end, 0.5);
        g.line(gone[0] - 7, gone[1] - 7, gone[0] + 7, gone[1] + 7, WARN, 3); g.line(gone[0] - 7, gone[1] + 7, gone[0] + 7, gone[1] - 7, WARN, 3);
        continue;
      }
      var turned = isSource && k === 2 && s.bank === 'rev';
      if (turned && d.state === 'loop') end = mixPoint(a, end, 0.8); // the open corner
      winding(c, a, end, live ? d.glow[k] : 0, turned ? WARN : INK);
      if (isSource) { var dot = mixPoint(a, end, turned ? 0.88 : 0.12), len = Math.hypot(end[0] - a[0], end[1] - a[1]) || 1; g.dot(dot[0] + (end[1] - a[1]) / len * 7, dot[1] - (end[0] - a[0]) / len * 7, 3.2, turned ? WARN : INK); }
      if (turned && d.state === 'loop') { g.dot(end[0], end[1], 4, WARN); g.dot(t[0][0], t[0][1], 7, WARN); }
    }
    if (mix < 0.5) g.dot(cx, cy, 5, JOIN);
    t.forEach(function (p, i) { g.dot(p[0], p[1], 5.5, INK); g.dot(p[0], p[1], 3.6, PHASE[i]); });
    // The label rides on the third winding, so it moves as the connection changes.
    var last = mixPoint([cx, cy], t[0], mix), mid = mixPoint(t[2], last, 0.5), size = r > 80 ? 16 : 13;
    var value = isSource ? (s.bank === 'full' ? v0(d.sourceVolts) : d.state === 'open' ? v0(d.lines[2]) : d.state === 'lost' ? '0 V' : d.state === 'loop' ? v0(d.gap) : v0(d.sourceVolts)) : d.ok ? v0(d.loadVolts) : d.state === 'loop' ? '0 V' : 'Uneven';
    var reach = value.length * size * 0.58 + 4, tx = flip > 0 ? Math.max(reach, mid[0] - 14) : Math.min(w - reach, mid[0] + 14);
    g.text(value, tx, mid[1] - 9, !isSource && !d.ok || d.state === 'loop' ? WARN : VOLTS, size, flip > 0 ? 'right' : 'left', true);
    return t;
  }

  function meterBar(c, g, x, y, w, s, d, size) {
    var full = Math.max(d.closed, s.demand) || 1, bar = 14;
    panel(c, x, y, w, bar, '#ffffff', '#6d7f88');
    panel(c, x, y, w * d.closed / full, bar, '#d7e0e4', '#6d7f88');
    if (d.room) panel(c, x, y, w * d.room / full, bar, d.over ? '#e9b3b6' : '#8fc7a4', '#6d7f88');
    var at = x + w * s.demand / full;
    g.line(at, y - 4, at, y + bar + 4, d.over ? WARN : INK, 3);
    var words = !d.ok ? 'Not usable like this. Load asks for ' + k1(s.demand) : 'Supplies ' + k1(d.room) + '. Load ' + k1(s.demand) + (d.over ? ': overloaded' : '');
    fit(g, words, x + w / 2, y + bar + 15, w, !d.ok || d.over ? WARN : INK, size, 'center', true);
  }

  function draw2(c, w, h, s, d, g) {
    var wide = w >= 560, foot = wide ? 52 : 46, head = wide ? 52 : 42;
    fit(g, title(d), w / 2, 14, w - 16, INK, wide ? 19 : 16, 'center', true);
    fit(g, message(s, d), w / 2, wide ? 38 : 33, w - 12, d.ok ? SOFT : WARN, 14, 'center', !d.ok);
    var room = h - foot - head - 42, r = Math.min(room / 1.75, w * (wide ? 0.16 : 0.165)), top = head + 22 + Math.max(0, (room - 1.5 * r) / 2), cy = top + r;
    var ax = w * (wide ? 0.27 : 0.265), bx = w - ax, left = corners(ax, cy, r, 1), right = corners(bx, cy, r, -1), low = left[2][1] + (wide ? 24 : 17);
    var thick = wide ? 5 : 3.5, dead3 = d.state === 'lost';
    wire(c, [left[0], right[0]], 0, thick);
    wire(c, [left[1], right[1]], 1, thick);
    if (dead3) c.setLineDash([6, 7]);
    wire(c, [left[2], [left[2][0], low], [right[2][0], low], right[2]], 2, dead3 ? 2 : thick);
    c.setLineDash([]);
    set2(c, g, w, ax, cy, r, 1, d.sourceMix, s, d, true);
    set2(c, g, w, bx, cy, r, -1, d.loadMix, s, d, false);
    var mid = w / 2, x = wide ? mid - 22 : mid, y1 = left[0][1] + 7, y2 = left[1][1] - 8;
    g.arrow(x, y1, x, y2, VOLTS, 2); g.arrow(x, y2, x, y1, VOLTS, 2);
    if (!wide) panel(c, mid - 22, (y1 + y2) / 2 - 17, 44, 34, '#f4f7f8', null);
    g.text('VL', wide ? x + 12 : mid, (y1 + y2) / 2 - 9, VOLTS, 13, wide ? 'left' : 'center', true);
    g.text(d.state === 'loop' ? '0 V' : v0(d.lines[0]), wide ? x + 12 : mid, (y1 + y2) / 2 + 9, VOLTS, wide ? 16 : 13, wide ? 'left' : 'center', true);
    g.text('L1', mid, left[0][1] - 11, PHASE_TEXT[0], 13, 'center', true);
    g.text('L2', mid, left[1][1] + (wide ? 13 : 10), PHASE_TEXT[1], 11, 'center', true);
    g.text('L3', mid, low + 11, PHASE_TEXT[2], 13, 'center', true);
    g.text('Supply', ax, top - 14, INK, 13, 'center', true);
    g.text('Load', bx, top - 14, INK, 13, 'center', true);
    meterBar(c, g, wide ? w * 0.18 : 12, h - foot + 8, wide ? w * 0.64 : w - 24, s, d, 14);
  }

  /* ---------- 3D: winding blocks ---------- */
  var X = [-2.1, 0, 2.1], ROWS = [-1.65, 1.65], TOP = 1.5;
  var hits = [], last = { w: 1, h: 1 }; // where the last drawing put each block, for taps

  function draw3(c, w, h, s, d, g) {
    last = { w: w, h: h };
    var big = w >= 560, size = big ? 14 : 11, head = big ? 50 : 42, foot = big ? 52 : 46, bounds = [];
    [-3.1, 3.1].forEach(function (x) { [-2.8, 2.8].forEach(function (z) { bounds.push([x, 0, z], [x, 2.1, z]); }); });
    var at = camera({ x: 12, y: head, w: w - 24, h: h - head - foot - 6 }, s.angle - 18, 40, bounds), st = stage(c, at), thick = big ? 6 : 4, tags = [];
    hits = [];
    st.box(0, -0.08, 0, 6.2, 0.16, 5.4, '#cfd9dd', -60);

    function tube(pts, colour, width, bias, shadow) { // drawn in pieces so blocks can hide it
      for (var i = 1; i < pts.length; i++) (function (a, b) {
        var n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.35));
        for (var j = 0; j < n; j++) (function (t0, t1) {
          function on(t) { return [0, 1, 2].map(function (m) { return a[m] + (b[m] - a[m]) * t; }); }
          st.add(on((t0 + t1) / 2), bias, function () { var q = [at(on(t0)), at(on(t1))]; if (shadow) stroke(c, q, shadow, width + 2.4); stroke(c, q, colour, width); });
        })(j / n, (j + 1) / n);
      })(pts[i - 1], pts[i]);
    }
    function unit(k, row, z) {
      var source = row === 0, x = X[k], gone = source && k === 2 && s.bank === 'out', turned = source && k === 2 && s.bank === 'rev';
      if (gone) {
        st.add([x, 0.6, z], 0, function () {
          var low = [[-0.6, -0.5], [0.6, -0.5], [0.6, 0.5], [-0.6, 0.5]];
          c.setLineDash([5, 4]);
          [0.02, 1.25].forEach(function (y) { stroke(c, low.concat([low[0]]).map(function (e) { return at([x + e[0], y, z + e[1]]); }), WARN, 1.6); });
          low.forEach(function (e) { stroke(c, [at([x + e[0], 0.02, z + e[1]]), at([x + e[0], 1.25, z + e[1]])], WARN, 1.6); });
          c.setLineDash([]);
        });
        // The L3 terminal stays on its own stand-off, fed by winding 2.
        st.post(x - 0.45, 0, TOP, z, 0.07, '#7c8b93', 0);
        st.post(x - 0.45, TOP - 0.12, TOP + 0.12, z, 0.14, '#d9b45b', 0.4);
      } else {
        var glow = d.ok || (source && d.state !== 'loop') ? d.glow[k] : 0;
        st.box(x, 0.1, z, 1.35, 0.2, 0.95, '#6d7f88', -0.5);
        st.post(x, 0.2, 1.12, z, 0.52, blend(turned ? '#b8555c' : source ? '#b9713c' : '#5f8794', '#ffd08a', 0.6 * glow), 0);
        for (var r = 0; r < 4; r++) st.add([x, 0.3 + r * 0.24, z], 0.08 + r * 0.01, (function (y) { return function () { // turns on the near side
          var pts = [];
          for (var i = 0; i <= 14; i++) { var a = (s.angle - 18) * RAD + Math.PI * i / 14; pts.push(at([x + 0.525 * Math.cos(a), y, z + 0.525 * Math.sin(a)])); }
          stroke(c, pts, 'rgba(20,35,43,0.45)', 1.2);
        }; })(0.32 + r * 0.22));
        st.box(x, 1.22, z, 1.3, 0.2, 0.6, '#6d7f88', 0.3);
        [-0.45, 0.45].forEach(function (dx) { st.post(x + dx, 1.32, TOP + 0.12, z, 0.14, '#d9b45b', 0.5); });
        if (source) st.add([x, TOP, z], 1, function () { var p = at([x + (turned ? 0.2 : -0.2), 1.33, z]); g.dot(p[0], p[1], big ? 4 : 3, turned ? '#ffb3b6' : '#ffffff'); });
      }
      var p = at([x, 0.68, z]);
      tags.push([gone ? 'Out' : (source ? 'S' : 'E') + (k + 1), p, gone || turned ? WARN : INK]);
      hits.push({ x: p[0], y: p[1], row: row, unit: k });
    }
    ROWS.forEach(function (z, row) {
      var mix = row ? d.loadMix : d.sourceMix, delta = mix >= 0.5, lift = Math.sin(Math.PI * mix) * 0.7, side = row ? 1 : -1, k;
      for (k = 0; k < 3; k++) unit(k, row, z);
      var y = TOP + 0.06 + lift, out = z + side * 0.62, missing = row === 0 && s.bank === 'out', turned = row === 0 && s.bank === 'rev';
      function A(k) { return [X[k] - 0.45, y, z]; }
      function B(k) { return [X[k] + 0.45, y, z]; }
      if (delta) {
        tube([B(0), A(1)], JOIN, thick, 0.8); tube([B(1), A(2)], JOIN, thick, 0.8);
        if (!missing) {
          var long = [B(2), [X[2] + 0.45, y, out], [X[0] - 0.45, y, out], A(0)];
          if (turned) { // left open at the last corner
            long = [B(2), [X[2] + 0.45, y, out], [X[0] + 0.5, y, out]];
            var spot = at([X[0] - 0.2, y + 0.55, out]);
            tags.push(['Gap ' + v0(d.gap), [spot[0], Math.max(head + size, spot[1])], WARN]);
          }
          tube(long, turned ? WARN : JOIN, thick, 0.4);
        }
      } else {
        for (k = 0; k < (missing ? 2 : 3); k++) tube([B(k), [X[k] + 0.45, y, out]], JOIN, thick, 0.4);
        tube([[X[0] + 0.45, y, out], [X[missing ? 1 : 2] + 0.45, y, out]], JOIN, thick, 0.4);
      }
    });
    // Three lines from the supply set to the load set.
    for (var k = 0; k < 3; k++) {
      var lx = X[k] - 0.45, dead = k === 2 && d.state === 'lost';
      if (!dead) tube([[lx, TOP + 0.06, ROWS[0]], [lx, TOP - 0.5, -0.55], [lx, TOP - 0.5, 0.55], [lx, TOP + 0.06, ROWS[1]]], PHASE[k], thick, 0.2, k === 1 ? '#4c5d66' : null);
      tags.push([dead ? 'L3 lost' : 'L' + (k + 1), at([lx, TOP - 0.45, 0]), dead ? WARN : PHASE_TEXT[k]]);
    }
    st.paint();
    tags.forEach(function (t) { badge(c, g, t[0], t[1], size, '#ffffff', t[2]); });
    fit(g, title(d), w / 2, 14, w - 16, INK, big ? 19 : 16, 'center', true);
    fit(g, message(s, d), w / 2, big ? 38 : 33, w - 12, d.ok ? SOFT : WARN, 14, 'center', !d.ok);
    meterBar(c, g, big ? w * 0.18 : 12, h - foot + 8, big ? w * 0.64 : w - 24, s, d, 14);
  }

  /* ---------- changing connections ---------- */
  function flip(d, row) { // row 0 is the supply set, row 1 the load set
    var pair = d.arr.split('');
    pair[row] = pair[row] === 'y' ? 'd' : 'y';
    return { arr: pair.join('') };
  }
  function tap(x, y, s, d) {
    var best = null, near = Math.max(30, last.w * 0.075);
    hits.forEach(function (p) { var far = Math.hypot(p.x - x * last.w, p.y - y * last.h); if (far < near) { near = far; best = p; } });
    if (!best) return {};
    if (best.row === 0 && best.unit === 2) return { bank: s.bank === 'full' ? 'out' : 'full' };
    return flip(d, best.row);
  }

  /* ---------- live words ---------- */
  function lineText(d) {
    if (d.state === 'loop') return 'Isolated';
    if (d.state === 'lost') return v0(d.lines[0]) + ' L1 to L2 only';
    return d.ok ? v0(d.lines[0]) : d.lines.map(v0).join(', ');
  }
  function roomText(d) { return d.ok ? k1(d.room) : 'Do not use'; }
  function read(s, d) {
    return [['Arrangement', title(d)], ['Supply set', BANK_WORDS[d.state]], ['Line voltage', lineText(d)],
      ['Supply winding', d.state === 'loop' ? 'Isolated' : v0(d.sourceVolts)], ['Load phase', d.ok ? v0(d.loadVolts) : d.state === 'loop' ? '0 V' : 'Uneven'], ['Capacity', roomText(d)]];
  }
  function describe(s, d) {
    var text = title(d) + '. ' + (d.moving ? 'The connection is changing. ' : '');
    if (d.state === 'normal' || d.state === 'open') {
      text += (d.state === 'open' ? 'One supply winding is out, so this is open delta. Two windings still give three line voltages. ' : 'All three supply windings are fitted. ');
      return text + 'Line voltage ' + v0(d.lines[0]) + '. Each supply winding ' + v0(d.sourceVolts) + '. Each load phase ' + v0(d.loadVolts) + '. Capacity ' + k1(d.room) + ' for a load of ' + k1(s.demand) + (d.over ? ', so the bank is overloaded.' : ', leaving ' + k1(d.spare) + '.');
    }
    if (d.state === 'lost') return text + 'One star winding is out. L3 has lost its supply and only L1 to L2 has ' + v0(d.lines[0]) + '. This is not open delta.';
    if (d.state === 'loop') return text + 'Winding 3 is reversed. The open corner would show ' + v0(d.gap) + ', twice the winding voltage. Closing it would drive a very large current, so the supply stays isolated.';
    return text + 'Winding 3 is reversed. Line voltages are ' + d.lines.map(v0).join(', ') + ' instead of equal.';
  }

  /* ---------- lesson ---------- */
  var LINE = AU.lineVolts, FULL_V = v0(LINE), STAR_V = v0(LINE / ROOT3);
  ECD.lab({
    id: 'ac-10',
    outcome: 'The apprentice can identify star-star, star-delta, delta-star and delta-delta arrangements, trace line and phase voltages through them, and explain the uses and limits of open delta.',
    term: 'An interconnected system joins one star or delta set to another over three lines. Open delta is a delta bank running on only two transformers, for example after one unit fails.',
    topic: 'star, delta and open delta connections',
    mapping: 'UEEEL0020 Knowledge evidence: three-phase delta connections and interconnected systems, reversed phase winding of a delta connected transformer, limitations and uses of open delta, and line and phase relationships. Range: star-delta interconnected circuits and open delta circuits.',
    notes: [
      { title: 'Name the supply first, then the load', body: ['Star-delta here means a star supply feeding a delta load. The three lines between them carry the same line voltage for both sets.', 'Work through it in two moves. First find the line voltage. Then ask how each element sits: star elements get line voltage ÷ √3, and delta elements get the full line voltage.'] },
      { title: 'Four arrangements at ' + FULL_V + ' line', body: ['Star-star: ' + STAR_V + ' supply winding, ' + STAR_V + ' load phase.', 'Star-delta: ' + STAR_V + ' supply winding, ' + FULL_V + ' load phase.', 'Delta-star: ' + FULL_V + ' supply winding, ' + STAR_V + ' load phase.', 'Delta-delta: ' + FULL_V + ' supply winding, ' + FULL_V + ' load phase.', FULL_V + ' ÷ √3 is ' + STAR_V + ', called ' + AU.phaseVolts + ' V nominal. On a 415 V site supply, read 415 V and 240 V.'] },
      { title: 'Line and phase angles', body: ['In star, line voltage is √3 times phase voltage and 30° away from it. Line and phase currents are the same.', 'In delta, line voltage and phase voltage are the same. With a balanced load, line current is √3 times phase current and 30° away from it. Which one leads depends on the phase sequence.'] },
      { title: 'Open delta: uses and limits', body: ['Uses: keep a three-phase supply going if one transformer of a closed delta bank fails, or supply a growing load with two units until a third is added.', 'Limits: it can only deliver about 57.7% of the closed delta capacity with the same transformers, and voltage regulation can be poorer. That means voltages may sag and become uneven under load.'] },
      { title: 'One winding reversed', body: ['In a correct delta the three winding voltages cancel around the loop, so the last corner has 0 V across it before it is joined.', 'Reverse one winding and that corner has twice the winding voltage, ' + v0(2 * LINE) + ' for ' + FULL_V + ' windings. Closing it would drive a very large current around the loop. Choose One reversed to see it.'] },
      { title: 'On the job', body: ['A rural property or temporary site supply is running on open delta after one transformer fails. Know how much capacity is left before loading it up. Set the load slider and compare three windings with two.'] },
      { title: 'Trade habit and scope', body: ['Bank connections are changed only on isolated equipment, by authorised people. On site that means isolate, lock and tag, then prove the tester, test for dead and prove the tester again. This drawing is not a work procedure.', 'This view shows how to connect the bank. Transformer theory is covered in a separate course.', 'Check AS/NZS and IEC connection rules separately.'] },
      { title: 'Voltage and standards', body: [AU.note, 'The live views start at ' + FULL_V + ' between lines. The star supply, delta load step in Calc is a 415 V site case. Changing the line voltage does not change the kVA ratings used here.', AU.standard, AU.otherStandard] }
    ],
    state: { arr: 'tour', bank: 'full', volts: LINE, kva: 100, demand: 150 },
    controls: [
      { key: 'arr', label: 'Supply to load', options: [['tour', 'Tour all four'], ['yy', 'Star-star'], ['yd', 'Star-delta'], ['dy', 'Delta-star'], ['dd', 'Delta-delta']], parts: ['teach', 'rig'] },
      { key: 'bank', label: 'Supply windings', options: [['full', 'All three'], ['out', 'One removed'], ['rev', 'One reversed']], parts: ['teach', 'rig'] },
      { label: 'Show open delta', action: function () { return { arr: 'dd', bank: 'out' }; }, parts: ['teach', 'rig'] },
      { key: 'volts', label: 'Line voltage', min: 380, max: 440, step: 5, unit: 'V', parts: ['calc'] },
      { key: 'kva', label: 'Rating of each transformer', min: 10, max: 200, step: 10, unit: 'kVA', parts: ['calc'] },
      { key: 'demand', label: 'Load on the bank', min: 10, max: 600, step: 10, unit: 'kVA' }
    ],
    model: model,
    speed: 24, step: 15,
    teach: {
      lead: 'A supply set feeds a load set over three lines. Watch the windings swing from star to delta and the voltage labels change with them.',
      caption: 'A crossed-out winding has been removed. The dot marks the start of each supply winding. Glow follows the size of each voltage in slow motion. The bar shows closed delta capacity in grey, what can be supplied in green, and the load as a line.',
      hint: 'Press Show open delta, then compare the capacity with all three windings fitted. The tour changes one set at a time.',
      draw: draw2, read: read, describe: describe
    },
    rig: {
      title: 'Reconnect the winding blocks',
      lead: 'S1 to S3 are the supply windings. E1 to E3 are the load. Change the links, then take one supply unit out.',
      caption: 'Connection view only: the blocks show output windings, not how a transformer works. Teal straps make the star point or the delta loop. Red, white and dark blue are the lines. Capacity assumes a balanced load. Not to scale.',
      studio: { make: 'createDistribution' },
      hint: 'Tap S1 or S2 to swap the supply set, any E block to swap the load set, and S3 to remove or refit it. The buttons do the same. Swipe to turn.',
      draw: draw3, read: read, describe: describe, tap: tap
    },
    calc: {
      title: 'How much can open delta carry?',
      intro: 'A closed delta bank has three 100 kVA transformers. One fails and two stay in service as open delta. Find the capacity left. Then find the voltage on a delta load fed from a star supply in a 415 V site case.',
      basis: 'Illustrative example only. It assumes a balanced load and equal transformers, with kVA ratings that stay the same at any voltage here. The last step uses the 415 V still very standard on site. The live sum starts at the ' + FULL_V + ' nominal supply. Not a rating for a real bank, and no AS/NZS or IEC limit is applied.',
      steps: [
        { title: 'Closed delta capacity', math: 'S = 3 × 100 = 300 kVA', say: 'With all three units in, their ratings add.' },
        { title: 'Open delta capacity', math: 'S = √3 × 100 = 1.732 × 100 = 173.2 kVA', say: 'Not 200 kVA. Each remaining winding must now carry the full line current, so the bank reaches its limit sooner.', answer: true },
        { title: 'Compared with closed delta', math: '173.2 ÷ 300 × 100 = 57.7%', say: 'Just over half the original capacity is left. Shed load to suit.', answer: true },
        { title: 'Compared with the two units fitted', math: '173.2 ÷ (2 × 100) × 100 = 86.6%', say: 'Two units make 200 kVA on paper, but open delta can only use 86.6% of it.', answer: true },
        { title: 'Site case: star supply, delta load', math: 'Vph = VL = 415 V', say: 'Each delta load phase sits across two lines, so it sees the full line voltage. The supply being star does not change that.', answer: true }
      ],
      sum: function (s, d) {
        return 'Open delta = √3 × ' + s.kva + ' = ' + d.open.toFixed(1) + ' kVA. Closed delta = 3 × ' + s.kva + ' = ' + d.closed + ' kVA. On ' + s.volts + ' V line, a delta load phase sees ' + v0(s.volts) + ' and a star load phase sees ' + v0(d.starVolts) + '.';
      },
      status: function (s, d) {
        var left = d.open - s.demand;
        if (s.demand > d.closed) return s.demand + ' kVA is too much for either bank.';
        if (left < 0) return s.demand + ' kVA suits the closed delta but overloads open delta by ' + (-left).toFixed(1) + ' kVA.';
        return s.demand + ' kVA fits on open delta with ' + left.toFixed(1) + ' kVA to spare.';
      }
    },
    check: [
      {
        prompt: 'Which is a use of open delta?',
        options: [['more', 'Getting more capacity from the same transformers'], ['keep', 'Keeping a three-phase supply going if one transformer of a closed delta bank fails'], ['neutral', 'Giving a delta bank a star point for a neutral']], answer: 'keep',
        right: 'Correct. Two units keep the three-phase supply going at reduced capacity. Another use is supplying a growing load with two units until a third is added.',
        wrong: { more: 'Not quite. Open delta gives less capacity. It is used to keep a three-phase supply going if one transformer of a closed delta bank fails, or to supply a growing load with two units until a third is added.', neutral: 'Not quite. Removing a unit does not create a star point. Open delta is used to keep a three-phase supply going if one transformer of a closed delta bank fails, or to supply a growing load with two units until a third is added.' }
      },
      {
        prompt: 'What is one limitation of open delta?',
        options: [['cap', 'It delivers only about 57.7% of the closed delta capacity with the same transformers'], ['two', 'It gives only one line voltage instead of three'], ['zero', 'It cannot supply a delta load']], answer: 'cap',
        right: 'Correct. It can only deliver about 57.7% of the capacity of a closed delta bank using the same transformers. Voltage regulation can be poorer too.',
        wrong: { two: 'Not quite. Two windings still set all three line voltages. The limit is capacity: about 57.7% of a closed delta bank using the same transformers. Voltage regulation can be poorer too.', zero: 'Not quite. It can feed a star or a delta load. The limit is capacity: about 57.7% of a closed delta bank using the same transformers. Voltage regulation can be poorer too.' }
      },
      {
        prompt: 'An open delta bank uses two 50 kVA transformers. Find the bank capacity.',
        fields: [{ label: 'Bank capacity', value: 50 * ROOT3, unit: 'kVA', aliases: ['kilovolt-amps', 'kilovolt amps'] }],
        right: 'Correct. √3 × 50 = 86.6 kVA.',
        wrong: 'Not quite. Multiply the rating of one transformer by √3. Adding the two ratings gives more than open delta can deliver.'
      }
    ]
  });
})();
