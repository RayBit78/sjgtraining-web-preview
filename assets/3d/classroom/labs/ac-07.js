/* ENG-EMT-001 · labs/ac-07.js · Power, the power triangle and power factor */
(function () {
  'use strict';
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js
  /* ---------- drawing kit, private to this lesson ---------- */
  var INK = '#163447', SOFT = '#465862', EDGE = '#8c9ea7', GOOD = '#1c6b3c', WARN = '#a3222c';
  var TAU = Math.PI * 2, W = 0, H = 0;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fmt(v, dp) {
    var t = Math.abs(v).toFixed(dp || 0), bits = t.split('.');
    if (bits[0].length > 4) bits[0] = bits[0].replace(/\B(?=(\d{3})+$)/g, '\u00a0');
    return (v < 0 && Number(t) !== 0 ? '−' : '') + bits.join('.');
  }
  function font(c, size, weight) { c.font = (weight || 600) + ' ' + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'; }
  // Shrinks to fit o.max, then keeps the words inside the canvas.
  function label(c, words, x, y, o) {
    o = o || {};
    var size = o.size || 13, align = o.align || 'center', wide;
    font(c, size, o.weight);
    wide = c.measureText(words).width;
    while (o.max && wide > o.max && size > 11) { size -= 0.5; font(c, size, o.weight); wide = c.measureText(words).width; }
    var left = align === 'left' ? x : align === 'right' ? x - wide : x - wide / 2;
    left = clamp(left, 3, Math.max(3, W - 3 - wide));
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    if (o.halo) {
      var room = size + 1;
      c.fillStyle = '#fff';
      c.fillRect(left - 2, clamp(y, 8, H - 8) - room / 2, wide + 4, room);
    }
    c.fillStyle = o.colour || INK;
    c.fillText(words, left, clamp(y, 8, H - 8));
    return wide;
  }
  function rounded(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function tagWidth(c, words, size) { font(c, size, 700); return c.measureText(words).width + 12; }
  function tag(c, words, x, y, o) {
    o = o || {};
    var size = o.size || 12, wide = tagWidth(c, words, size), tall = size + 7;
    x = clamp(x, wide / 2 + 2, Math.max(wide / 2 + 2, W - 2 - wide / 2));
    y = clamp(y, tall / 2 + 1, H - tall / 2 - 1);
    rounded(c, x - wide / 2, y - tall / 2, wide, tall, 5);
    c.fillStyle = o.solid ? o.colour : 'rgba(255,255,255,0.94)';
    c.fill();
    c.strokeStyle = o.colour || EDGE;
    c.lineWidth = 1.5;
    c.stroke();
    label(c, words, x, y + 0.5, { size: size, weight: 700, colour: o.solid ? '#fff' : o.colour || INK });
  }
  function path(c, pts, colour, width, dash) {
    c.save();
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.lineJoin = 'round';
    c.strokeStyle = colour;
    c.lineWidth = width || 2;
    if (dash) c.setLineDash(dash);
    c.stroke();
    c.restore();
  }
  function area(c, pts, colour) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.closePath();
    c.fillStyle = colour;
    c.fill();
  }
  function panel(c, x, y, w, h) {
    rounded(c, x, y, w, h, 7);
    c.fillStyle = '#fff';
    c.fill();
    c.strokeStyle = '#c2cdd2';
    c.lineWidth = 1;
    c.stroke();
  }
  function begin(c, w, h) {
    W = w;
    H = h;
    var sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#fbfdfd');
    sky.addColorStop(1, '#edf3f5');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
  }

  /* ---------- small 3D kit: solids and wires, sorted far to near ----------
     x right, y up, z towards the viewer. The scale is found from a ring round the whole scene,
     so nothing leaves its frame at any turn and the size never pulses. */
  function tint(hex, by) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(clamp(v * by, 0, 255)); }).join(',') + ')';
  }
  function world(c, x, y, w, h, reach, top, angle) {
    var CAMERA = 11, yaw = (angle - 24) * Math.PI / 180, tilt = 25 * Math.PI / 180;
    var cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), jobs = [];
    function turn(p) { var z = -p[0] * sy + p[2] * cy; return [p[0] * cy + p[2] * sy, p[1] * ct - z * st, p[1] * st + z * ct]; }
    function flat(v) { var k = CAMERA / (CAMERA - v[2]); return [v[0] * k, -v[1] * k, v[2]]; }
    var x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    for (var i = 0; i < 48; i++) [0, top].forEach(function (up) {
      var a = i / 48 * TAU, q = flat(turn([reach * Math.cos(a), up, reach * Math.sin(a)]));
      x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
    });
    var scale = Math.min(w / (x1 - x0), h / (y1 - y0)), ox = x + w / 2, oy = y + h / 2 - (y0 + y1) / 2 * scale;
    function at(p) { var q = flat(turn(p)); return [ox + q[0] * scale, oy + q[1] * scale, q[2]]; }
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function middle(pts) { return [0, 1, 2].map(function (k) { return pts.reduce(function (t, p) { return t + p[k]; }, 0) / pts.length; }); }
    function job(depth, f) { jobs.push([depth, f]); }
    // One flat face. It is skipped when it looks away from the viewer.
    function face(pts, from, colour, alpha, edge) {
      var a = sub(pts[1], pts[0]), b = sub(pts[2], pts[0]), m = middle(pts);
      var n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], size = Math.sqrt(dot3(n, n)) || 1;
      if (dot3(n, sub(m, from)) < 0) size = -size;
      var v = turn([n[0] / size, n[1] / size, n[2] / size]), e = turn(m);
      if (-v[0] * e[0] - v[1] * e[1] + v[2] * (CAMERA - e[2]) <= 0) return;
      var shade = tint(colour, 0.66 + 0.46 * Math.max(0, -0.35 * v[0] + 0.72 * v[1] + 0.6 * v[2]));
      c.globalAlpha = alpha;
      area(c, pts.map(at), shade);
      path(c, pts.concat([pts[0]]).map(at), edge ? 'rgba(20,35,43,0.32)' : shade, edge ? 1 : 0.7);
      c.globalAlpha = 1;
    }
    // Convex solid. Marks are extra faces lying on its surface.
    function solid(faces, colour, o) {
      o = o || {};
      var from = middle([].concat.apply([], faces));
      job(turn(from)[2] + (o.lift || 0), function () {
        faces.forEach(function (f) { face(f, from, colour, o.alpha || 1, o.edge !== false); });
        (o.marks || []).forEach(function (m) { face(m[0], from, m[1], 1, false); });
      });
    }
    function box(a, b, colour, o) {
      function p(i, j, k) { return [i ? b[0] : a[0], j ? b[1] : a[1], k ? b[2] : a[2]]; }
      solid([
        [p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0)], [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)],
        [p(0, 0, 0), p(0, 1, 0), p(0, 1, 1), p(0, 0, 1)], [p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)],
        [p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)], [p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)]
      ], colour, o);
    }
    // Round bar starting at a, running along axis 0 (x), 1 (y) or 2 (z).
    function round(a, axis, length, r, colour, o) {
      var n = 18, u = (axis + 1) % 3, v = (axis + 2) % 3, ends = [0, length].map(function (l) {
        var ring = [];
        for (var i = 0; i < n; i++) { var p = a.slice(); p[axis] += l; p[u] += r * Math.cos(i / n * TAU); p[v] += r * Math.sin(i / n * TAU); ring.push(p); }
        return ring;
      }), faces = [ends[0], ends[1]];
      for (var i = 0; i < n; i++) { var j = (i + 1) % n; faces.push([ends[0][i], ends[0][j], ends[1][j], ends[1][i]]); }
      solid(faces, colour, Object.assign({ edge: false }, o));
    }
    function between(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function gap(a, b) { var d = sub(b, a); return Math.sqrt(dot3(d, d)); }
    // Wire through a list of points, cut short so it sorts correctly.
    function wire(pts, colour, width, o) {
      o = o || {};
      for (var i = 1; i < pts.length; i++) {
        var cuts = Math.max(1, Math.ceil(gap(pts[i - 1], pts[i]) / 0.22));
        for (var k = 0; k < cuts; k++) (function (a, b) {
          job(turn(between(a, b, 0.5))[2] + (o.lift || 0), function () {
            var line = [at(a), at(b)];
            path(c, line, o.rim || 'rgba(20,35,43,0.55)', width + 2);
            c.lineCap = 'round';
            path(c, line, colour, width);
            c.lineCap = 'butt';
          });
        })(between(pts[i - 1], pts[i], k / cuts), between(pts[i - 1], pts[i], (k + 1) / cuts));
      }
    }
    // Beads along a wire, moved by shift (world units).
    function beads(pts, shift, colour, r) {
      var total = 0, i, step = 0.36;
      for (i = 1; i < pts.length; i++) total += gap(pts[i - 1], pts[i]);
      for (var s = ((shift % step) + step) % step; s < total; s += step) {
        var left = s;
        for (i = 1; i < pts.length; i++) {
          var l = gap(pts[i - 1], pts[i]);
          if (left <= l) { bead(between(pts[i - 1], pts[i], left / l), colour, r); break; }
          left -= l;
        }
      }
    }
    function bead(p, colour, r) {
      job(turn(p)[2] + 0.12, function () {
        var q = at(p);
        c.beginPath();
        c.arc(q[0], q[1], r, 0, TAU);
        c.fillStyle = colour;
        c.fill();
        c.strokeStyle = '#fff';
        c.lineWidth = 1;
        c.stroke();
      });
    }
    function glow(p, r, rgb, strength) {
      if (strength < 0.02) return;
      job(turn(p)[2] + 0.5, function () {
        var q = at(p), size = r * scale, wash = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], size);
        wash.addColorStop(0, 'rgba(' + rgb + ',' + (0.6 * strength).toFixed(3) + ')');
        wash.addColorStop(1, 'rgba(' + rgb + ',0)');
        c.fillStyle = wash;
        c.beginPath();
        c.arc(q[0], q[1], size, 0, TAU);
        c.fill();
      });
    }
    function bench(colour) {
      var rim = [], shadow = [];
      for (var i = 0; i < 48; i++) {
        var a = i / 48 * TAU, p = [reach * 0.98 * Math.cos(a), 0, reach * 0.98 * Math.sin(a)];
        rim.push(at(p));
        shadow.push(at([p[0], 0, p[2]]).map(function (v, k) { return k === 1 ? v + Math.max(3, scale * 0.07) : v; }));
      }
      area(c, shadow, '#9fb0b8');
      area(c, rim, colour || '#dfe8eb');
      path(c, rim.concat([rim[0]]), '#f8fbfc', 1.5);
    }
    return {
      at: at, scale: scale, box: box, round: round, solid: solid, wire: wire, beads: beads, glow: glow, bench: bench,
      draw: function () { jobs.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (j) { j[1](); }); jobs = []; }
    };
  }
  // A row of named tags with leader lines, kept in left-to-right order so the lines never cross.
  function callouts(c, items, y, x0, x1) {
    var size = 12, gap = 5, total;
    items = items.slice().sort(function (a, b) { return a.p[0] - b.p[0]; });
    do {
      total = items.reduce(function (t, i) { i.w = tagWidth(c, i.text, size); return t + i.w + gap; }, -gap);
      if (total <= x1 - x0) break;
      size -= 0.5;
    } while (size >= 11);
    var edge = x0;
    items.forEach(function (i) { i.x = Math.max(edge, i.p[0] - i.w / 2); edge = i.x + i.w + gap; });
    edge = x1;
    items.slice().reverse().forEach(function (i) { i.x = Math.min(i.x, edge - i.w); edge = i.x - gap; });
    items.forEach(function (i) {
      var from = [clamp(i.p[0], i.x + 6, i.x + i.w - 6), y];
      path(c, [from, i.p], '#fff', 3.5);
      path(c, [from, i.p], i.colour || INK, 1.5, i.behind ? [4, 3] : null);
      c.beginPath();
      c.arc(i.p[0], i.p[1], 3, 0, TAU);
      c.fillStyle = i.behind ? '#fff' : i.colour || INK;
      c.fill();
      if (i.behind) { c.strokeStyle = i.colour || INK; c.lineWidth = 1.5; c.stroke(); }
    });
    items.forEach(function (i) { tag(c, i.text, i.x + i.w / 2, y, { size: size, colour: i.colour, solid: i.solid }); });
  }

  /* ---------- the sums ---------- */
  var ROOT3 = Math.sqrt(3), LINE = AU.lineVolts, PHASE = AU.phaseVolts, REAL = '#b3541e', QUAD = '#6a3fb0', TOTAL = '#0a6a80';
  function whole(v, unit) { return fmt(v) + ' ' + unit; }
  function triangle(p, q) {
    var va = Math.sqrt(p * p + q * q);
    return { p: p, q: q, va: va, pf: va ? p / va : 1, lag: Math.atan2(q, p) * 180 / Math.PI };
  }
  // Teaching motor, defined on the nominal line voltage. Full load is 20 A at 0.8 power factor, the same amps and power factor as the 415 V worked example.
  function motor(load) {
    var part = load / 100, working = 1 + 15 * part, magnetising = 9.4 - 0.4 * part, reactive = magnetising + 3 * part * part;
    var amps = Math.sqrt(working * working + reactive * reactive), k = ROOT3 * LINE;
    return Object.assign(triangle(k * working, k * reactive), { working: working, magnetising: magnetising, reactive: reactive, amps: amps });
  }
  function model(s) {
    var three = s.supply === 'three', volts = three ? LINE : PHASE, k = three ? ROOT3 * LINE : PHASE;
    var pf = clamp(s.pf, 0.01, 1), va = s.watts / pf, q = Math.sqrt(Math.max(0, va * va - s.watts * s.watts));
    var t = triangle(s.watts, q);
    return Object.assign(t, { pf: pf, volts: volts, three: three, amps: t.va / k, unity: s.watts / k, heat: 1 / (pf * pf), motor: motor(s.load) });
  }

  /* ---------- the power triangle, used by both views ----------
     k is pixels per unit. room keeps the left corner still; leave it out to centre the drawing. */
  function drawTriangle(c, box, t, k, o) {
    var pw = t.p * k, qh = t.q * k, len = Math.sqrt(pw * pw + qh * qh) || 1, sin = qh / len, cos = pw / len;
    var words = { p: 'P ' + whole(t.p, 'W'), q: 'Q ' + whole(t.q, 'var'), s: 'S ' + whole(t.va, 'VA') };
    var size = 12, two = o.names, pWide = tagWidth(c, words.p, size), qWide = Math.max(tagWidth(c, words.q, size), two ? tagWidth(c, 'Reactive', size) : 0), sWide = tagWidth(c, words.s, size);
    var half = sWide / 2, off = sin * half + cos * 10 + 7, sx = pw / 2 - sin * off, sy = qh / 2 + cos * off;
    var room = o.room === undefined ? Math.max(8, half - sx) : o.room, across = room + pw + 8 + qWide;
    var x0 = box.x + (o.span ? Math.max(room, (box.w - room - o.span - qWide - 8) / 2 + room) : Math.max(room, (box.w - across) / 2 + room)), base = box.base, x1 = x0 + pw, top = base - qh;
    var beat = o.phase, lit = beat === undefined || beat === 0 ? 4 : Math.floor(beat / 90), done = beat === undefined ? 1 : (beat % 90) / 90;
    function side(n, a, b, colour, width) {
      var full = lit === 4 || lit > n, now = lit === n, f = full ? 1 : now ? done : 0;
      c.globalAlpha = 0.32;
      path(c, [a, b], colour, width);
      c.globalAlpha = 1;
      if (!f) return;
      var tip = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], d = Math.sqrt(Math.pow(tip[0] - a[0], 2) + Math.pow(tip[1] - a[1], 2));
      if (d < 1) return;
      var ux = (tip[0] - a[0]) / d, uy = (tip[1] - a[1]) / d, head = Math.min(11, d * 0.6), back = [tip[0] - ux * head, tip[1] - uy * head];
      path(c, [a, back], colour, width);
      area(c, [tip, [back[0] - uy * head * 0.5, back[1] + ux * head * 0.5], [back[0] + uy * head * 0.5, back[1] - ux * head * 0.5]], colour);
    }
    area(c, [[x0, base], [x1, base], [x1, top]], 'rgba(10,106,128,0.09)');
    side(0, [x0, base], [x1, base], REAL, 5);
    side(1, [x1, base], [x1, top], QUAD, 5);
    // At unity S lies along P, so it is drawn thinner on top and both stay visible.
    side(2, [x0, base], [x1, top], TOTAL, qh < 2 ? 2 : 4);
    if (qh > 12 && pw > 12) path(c, [[x1 - 9, base], [x1 - 9, base - 9], [x1, base - 9]], SOFT, 1.2);
    if (pw > 58 && qh > 16) {
      var turn = t.lag * Math.PI / 180, arc = [];
      for (var i = 0; i <= 12; i++) arc.push([x0 + 28 * Math.cos(turn * i / 12), base - 28 * Math.sin(turn * i / 12)]);
      path(c, arc, INK, 1.5);
      label(c, 'φ', x0 + 41 * Math.cos(turn / 2), base - 41 * Math.sin(turn / 2), { size: 13, weight: 700 });
    }
    tag(c, words.s, x0 + sx, base - sy, { colour: TOTAL, size: size });
    label(c, two && box.w > 330 ? 'True power ' + words.p : words.p, Math.max(x0 + pw / 2, box.x + pWide / 2), base + 13, { size: size + 0.5, weight: 700, colour: REAL });
    var qy = Math.min(base - qh / 2, base - (two ? 16 : 9));
    if (two) label(c, 'Reactive', x1 + 9, qy - 8, { size: size, align: 'left', weight: 600, colour: QUAD });
    label(c, words.q, x1 + 9, two ? qy + 8 : qy, { size: size, align: 'left', weight: 700, colour: QUAD });
  }

  /* ---------- 2D: Balance a factory ---------- */
  function stage(s, d) {
    if (s.phase === 0) return 'Power triangle: P ÷ S = ' + fmt(d.pf, 2);
    return ['1. P: power that does the useful work', '2. Q: power that swings to and fro', '3. S = ' + (d.three ? '√3 × ' : '') + 'V × I: what the supply carries', 'P ÷ S = power factor ' + fmt(d.pf, 2)][Math.min(3, Math.floor(s.phase / 90))];
  }
  function trianglePanel(c, x, y, w, h, s, d) {
    var tall = h - 22 - 24 - 24, room = 44, k = Math.min(tall / Math.sqrt(3), w - room - 104) / d.p;
    panel(c, x, y, w, h);
    label(c, stage(s, d), x + 10, y + 13, { align: 'left', weight: 700, max: w - 20 });
    drawTriangle(c, { x: x + 4, w: w - 8, base: y + h - 25 - Math.max(0, (tall - d.p * k * Math.sqrt(3)) / 2) }, d, k, { phase: s.phase, room: room, span: d.p * k, names: true });
  }
  // Small shaded block in the same corner view for both ends of the cable.
  function block(c, x, y, w, h, colour) {
    var e = Math.min(9, w * 0.25);
    area(c, [[x, y], [x + e, y - e], [x + w + e, y - e], [x + w, y]], tint(colour, 1.22));
    area(c, [[x + w, y], [x + w + e, y - e], [x + w + e, y + h - e], [x + w, y + h]], tint(colour, 0.72));
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  }
  function factory(c, x, y, w, h) {
    var roof = h * 0.36, tooth = w / 3, e = Math.min(9, w * 0.2);
    block(c, x, y + roof, w, h - roof, '#7d929d');
    for (var i = 0; i < 3; i++) {
      area(c, [[x + tooth * i, y + roof], [x + tooth * i, y + 2], [x + tooth * i + e, y + 2 - e], [x + tooth * (i + 1) + e, y + roof - e], [x + tooth * (i + 1), y + roof]], '#50636e');
      area(c, [[x + tooth * i, y + roof], [x + tooth * i, y + 2], [x + tooth * (i + 1), y + roof]], '#98abb5');
    }
    for (i = 0; i < 3; i++) { c.fillStyle = '#ffe49b'; c.fillRect(x + tooth * i + tooth * 0.25, y + roof + (h - roof) * 0.25, tooth * 0.5, (h - roof) * 0.3); }
  }
  function flow(c, x, y, w, h, s, d) {
    var title = h > 100 ? 22 : 0, cy = y + title + (h - title) / 2 + 3, tall = clamp((h - title) * 0.56, 28, 74), wide = clamp(w * 0.15, 30, 66);
    var a = x + 10 + wide + 14, b = x + w - 22 - wide, gap = clamp(tall * 0.27, 9, 18), i;
    panel(c, x, y, w, h);
    if (title) label(c, 'One supply cycle, shown for one phase', x + 10, y + 13, { align: 'left', weight: 700, max: w - 20 });
    block(c, x + 9, cy - tall / 2, wide, tall, '#58707d');
    label(c, wide > 46 ? 'Supply' : '~', x + 9 + wide / 2, cy, { size: 12, weight: 700, colour: '#fff', max: wide - 2 });
    factory(c, x + w - 13 - wide, cy - tall / 2, wide, tall);
    [[-1, REAL, 'P'], [1, QUAD, 'Q']].forEach(function (lane) {
      var ly = cy + lane[0] * gap, from = a + 16, span = b - from;
      path(c, [[from, ly], [b, ly]], '#d5dfe4', 9);
      label(c, lane[2], a + 5, ly, { size: 13, weight: 700, colour: lane[1] });
      if (lane[0] < 0) {
        for (i = 0; i < 6; i++) {
          var px = from + ((i / 6 + s.phase / 180) % 1) * span;
          area(c, [[px - 4, ly - 5], [px + 6, ly], [px - 4, ly + 5]], REAL);
        }
      } else {
        // More beads for more reactive power. They swing out and back twice in each supply cycle.
        var n = Math.round(d.q / d.p * 5), swing = Math.sin(s.phase * Math.PI / 90) * span * 0.09;
        for (i = 0; i < n; i++) { c.beginPath(); c.arc(from + span * (0.12 + 0.76 * (i + 0.5) / n) + swing, ly, 4.5, 0, TAU); c.fillStyle = QUAD; c.fill(); }
        if (!n) label(c, 'none at unity', from + span / 2, ly, { size: 11.5, colour: SOFT, max: span });
      }
    });
  }
  function bars(c, x, y, w, h, s, d) {
    var title = h > 100 ? 22 : 0, foot = h > 130 ? 24 : 0, tall = (h - title - foot - 6) / 2, most = d.unity * 2, left = x + 74, room = w - 74 - 64;
    panel(c, x, y, w, h);
    if (title) label(c, 'Supply current for the same ' + whole(d.p, 'W'), x + 10, y + 13, { align: 'left', weight: 700, max: w - 20 });
    [['Now', d.amps, TOTAL], ['At unity', d.unity, GOOD]].forEach(function (r, i) {
      var cy = y + title + 3 + tall * (i + 0.5), thick = Math.min(26, tall * 0.6);
      label(c, i || h > 100 ? r[0] : 'Current', x + 9, cy, { align: 'left', size: 12.5, weight: 700, colour: r[2], max: 62 });
      c.fillStyle = '#e8eef1';
      c.fillRect(left, cy - thick / 2, room, thick);
      var shine = c.createLinearGradient(0, cy - thick / 2, 0, cy + thick / 2);
      shine.addColorStop(0, tint(r[2], 1.5));
      shine.addColorStop(1, r[2]);
      c.fillStyle = shine;
      c.fillRect(left, cy - thick / 2, room * r[1] / most, thick);
      label(c, fmt(r[1], 1) + ' A', x + w - 8, cy, { align: 'right', size: 13, weight: 700, max: 56 });
    });
    if (foot) label(c, 'Same cable: ' + fmt(d.heat, 2) + ' times the heating at unity', x + w / 2, y + h - 14, { size: 12.5, weight: 700, colour: d.heat > 1.001 ? WARN : GOOD, max: w - 16 });
  }
  function draw2(c, w, h, s, d) {
    begin(c, w, h);
    if (w >= 560) {
      var cut = Math.round(w * 0.55), mid = Math.round(h * 0.47);
      trianglePanel(c, 6, 6, cut - 10, h - 12, s, d);
      flow(c, cut + 2, 6, w - cut - 8, mid - 10, s, d);
      bars(c, cut + 2, mid + 2, w - cut - 8, h - mid - 8, s, d);
    } else {
      var one = Math.round(h * 0.6), two = Math.round(h * 0.79);
      trianglePanel(c, 4, 4, w - 8, one - 8, s, d);
      flow(c, 4, one, w - 8, two - one - 4, s, d);
      bars(c, 4, two, w - 8, h - two - 4, s, d);
    }
  }

  /* ---------- 3D: factory supply, cable, motor and conveyor ---------- */
  var BELT = 2.6, DRUM = BELT / (4 * Math.PI);
  function motorPanel(c, x, y, w, h, m) {
    var full = motor(100), wide = w >= 330, stack = h > 230 && !wide, rows = [['Line', m.amps, TOTAL], ['Working', m.working, REAL], ['Magnetising', m.magnetising, QUAD]];
    var tw = stack ? w - 8 : w * 0.59 + (w < 310 ? 10 : 0), th = stack ? h - 104 : h, tall = th - 20 - 24 - 20;
    panel(c, x, y, w, h);
    label(c, 'Power factor ' + fmt(m.pf, 2) + ' lagging', x + 9, y + 13, { align: 'left', weight: 700, size: 12.5, max: tw - 8 });
    drawTriangle(c, { x: x + 4, w: tw - 4, base: y + th - 24 }, m, Math.min(tall / full.q, (tw - (tw < 185 ? 122 : 112)) / full.p), {});
    var rx = stack ? x + 10 : x + tw + 6, rw = stack ? w - 20 : w - tw - 14, ry = stack ? y + th : y + 4, rh = (stack ? 98 : h - 8) / 3;
    rows.forEach(function (r, i) {
      var cy = ry + rh * i + rh / 2, thick = Math.min(12, rh * 0.32);
      label(c, i === 2 && rw < 121 ? 'Field' : r[0], rx, cy - thick / 2 - 3, { align: 'left', size: 12, weight: 700, colour: r[2], max: rw - 44 });
      label(c, fmt(r[1], 1) + ' A', rx + rw, cy - thick / 2 - 3, { align: 'right', size: 12, weight: 700 });
      c.fillStyle = '#e8eef1';
      c.fillRect(rx, cy + 6, rw, thick);
      c.fillStyle = r[2];
      c.fillRect(rx, cy + 6, rw * r[1] / full.amps, thick);
    });
  }
  // Painted stripes round a disc that turns about the x axis.
  function stripes(x0, x1, y, z, r, spin, count, colour) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var a = spin + i / count * TAU, b = a + 0.45;
      out.push([[x0, a], [x1, a], [x1, b], [x0, b]].map(function (q) { return [q[0], y + r * 1.01 * Math.cos(q[1]), z + r * 1.01 * Math.sin(q[1])]; }));
    }
    return out.map(function (f) { return [f, colour]; });
  }
  function draw3(c, w, h, s, d) {
    begin(c, w, h);
    var m = d.motor, full = motor(100), side = w >= 560, pw = side ? Math.min(300, w * 0.38) : w - 8, ph = side ? Math.min(330, h - 16) : clamp(h * 0.42, 128, 176);
    var sw = side ? w - pw - 12 : w, sh = side ? h : h - ph - 6, k = world(c, 5, 30, sw - 10, sh - 60, 2.1, 1.6, s.angle);
    var spin = s.phase * Math.PI / 90, running = s.load > 0, y = 0.48, z = 1.05, i, half = running ? 0 : 0.14, beltSpin = running ? spin : 0;
    k.bench();

    // Switchboard at the back.
    k.box([-1.8, 0, -0.95], [-1.0, 1.25, -0.5], '#7f939e', { marks: [
      [[[-1.7, 0.72, -0.5], [-1.1, 0.72, -0.5], [-1.1, 1.13, -0.5], [-1.7, 1.13, -0.5]], '#f4f8f9'],
      [[[-1.6, 0.8, -0.5], [-1.6 + 0.4 * m.amps / full.amps, 0.8, -0.5], [-1.6 + 0.4 * m.amps / full.amps, 0.98, -0.5], [-1.6, 0.98, -0.5]], TOTAL],
      [[[-1.62, 0.2, -0.5], [-1.18, 0.2, -0.5], [-1.18, 0.56, -0.5], [-1.62, 0.56, -0.5]], '#50636e']
    ] });

    // Motor: feet, finned body, fan cover, terminal box and shaft.
    k.box([-1.05, 0, z - 0.3], [-0.4, 0.18, z + 0.3], '#40535d', { lift: -0.2 });
    for (i = 0; i < 8; i++) k.round([-1.14 + i * 0.105, y, z], 0, 0.105, i % 2 ? 0.33 : 0.3, i % 2 ? '#3d7f97' : '#2f6b81');
    var blades = [];
    for (i = 0; i < 5; i++) blades.push([[[-1.28, y, z]].concat([0, 0.6].map(function (t) { var a = spin + i / 5 * TAU + t; return [-1.28, y + 0.24 * Math.cos(a), z + 0.24 * Math.sin(a)]; })), '#e6eef1']);
    k.round([-1.28, y, z], 0, 0.14, 0.29, '#2a4552', { marks: blades });
    k.box([-0.9, y + 0.3, z - 0.15], [-0.55, y + 0.5, z + 0.15], '#8fa3ad', { lift: 0.12 });
    k.round([-0.3, y, z], 0, 0.16, 0.06, '#c4ced3');
    k.round([-0.14, y, z], 0, 0.08, 0.2, '#d49a3a', { marks: stripes(-0.14, -0.06, y, z, 0.2, spin, 3, '#3a2a10') });
    // The stronger the magnetising current, the stronger this turning field.
    [0, Math.PI].forEach(function (a, n) { k.glow([-0.72, y + 0.2 * Math.cos(spin + a), z + 0.2 * Math.sin(spin + a)], 0.42, n ? '120,80,220' : '20,170,200', m.magnetising / 10); });

    // Clutch half, belt shaft, drum and conveyor. The clutch opens at no load.
    k.round([-0.05 + half, y, z], 0, 0.08, 0.2, '#d49a3a', { marks: stripes(-0.05 + half, 0.03 + half, y, z, 0.2, beltSpin, 3, '#3a2a10') });
    k.round([0.03 + half, y, z], 0, 0.33 - half, 0.05, '#c4ced3');
    k.round([0.38, y, z], 0, 0.72, DRUM, '#5b6d77', { marks: stripes(0.38, 1.1, y, z, DRUM, beltSpin, 4, '#aebbc2') });
    k.round([0.38, y, z - BELT], 0, 0.72, DRUM, '#5b6d77');
    for (i = 0; i < 8; i++) k.box([0.36, y + DRUM - 0.03, z - BELT * (i + 1) / 8], [1.12, y + DRUM + 0.02, z - BELT * i / 8], '#33444d', { edge: false });
    [z - 0.35, z - BELT + 0.35].forEach(function (v) { [0.4, 1.04].forEach(function (x) { k.box([x, 0, v - 0.03], [x + 0.05, y + DRUM - 0.03, v + 0.03], '#8c9ea7'); }); });
    var crates = Math.round(s.load / 25);
    for (i = 0; i < crates; i++) {
      var along = ((i + 0.5) / crates + (running ? s.phase / 360 : 0)) % 1, size = 0.21 * clamp(Math.min(along, 1 - along) * 12, 0.05, 1), cz = z - BELT + along * BELT, cy = y + DRUM + 0.02;
      k.box([0.74 - size, cy, cz - size], [0.74 + size, cy + size * 1.7, cz + size], '#c08a4e', { lift: 0.16, marks: [[[[0.74 - size * 0.2, cy + size * 1.7, cz - size], [0.74 + size * 0.2, cy + size * 1.7, cz - size], [0.74 + size * 0.2, cy + size * 1.7, cz + size], [0.74 - size * 0.2, cy + size * 1.7, cz + size]], '#e3c48f']] });
    }

    // Supply cable grows with line current. P beads travel one way, Q beads swing to and fro.
    // It hangs overhead, so the motor never hides it.
    var way = [], ends = [[-1.4, 1.25, -0.72], [-1.4, 1.95, -0.5], [-0.72, 1.75, 0.95], [-0.72, 0.98, 1.05]];
    for (i = 0; i <= 12; i++) way.push([0, 1, 2].map(function (n) { var t = i / 12, u = 1 - t; return u * u * u * ends[0][n] + 3 * u * u * t * ends[1][n] + 3 * u * t * t * ends[2][n] + t * t * t * ends[3][n]; }));
    function beside(dx, dy) { return way.map(function (p) { return [p[0] + dx, p[1] + dy, p[2]]; }); }
    k.wire(way, '#33444d', 3 + m.amps * k.scale * 0.006);
    k.beads(beside(-0.09, 0.05), s.phase / 360 * 1.44, '#ff9a4d', 1.6 + 3 * Math.sqrt(m.p / full.p));
    k.beads(beside(0.1, 0.05), 0.15 * Math.sin(spin), '#9b74e6', 1.6 + 3 * Math.sqrt(m.q / full.q));
    k.draw();

    callouts(c, [
      { text: 'Supply ' + fmt(m.amps, 1) + ' A', p: k.at([-1.4, 1.0, -0.5]), colour: TOTAL },
      { text: running ? 'Conveyor ' + s.load + '% load' : 'Conveyor stopped', p: k.at([0.74, y + DRUM, z - BELT * 0.62]), colour: REAL }
    ], 14, 4, sw - 4);
    callouts(c, [
      { text: 'Magnetising ' + fmt(m.magnetising, 1) + ' A', p: k.at([-0.72, y, z + 0.3]), colour: QUAD },
      { text: running ? 'Clutch closed' : 'Clutch open', p: k.at([-0.02, y + 0.16, z]), colour: INK }
    ], sh - 13, 4, sw - 4);
    if (side) motorPanel(c, w - pw - 6, (h - ph) / 2, pw, ph, m);
    else motorPanel(c, 4, h - ph - 4, pw, ph, m);
  }

  /* ---------- words ---------- */
  function readFactory(s, d) {
    return [['True power P', whole(d.p, 'W')], ['Reactive power Q', whole(d.q, 'var')], ['Apparent power S', whole(d.va, 'VA')], ['Power factor', fmt(d.pf, 2) + (d.pf < 1 ? ' lagging' : ' (unity)')], ['Supply current', fmt(d.amps, 1) + ' A'], ['Current at unity', fmt(d.unity, 1) + ' A']];
  }
  function describeFactory(s, d) {
    var step = s.phase === 0 ? 'The whole power triangle is shown.' : ['Drawing true power P.', 'Drawing reactive power Q.', 'Drawing apparent power S.', 'The triangle is complete.'][Math.min(3, Math.floor(s.phase / 90))];
    return step + ' A ' + (d.three ? 'three-phase ' : 'single-phase ') + d.volts + ' volt' + ' load uses ' + fmt(d.p) + ' watts at power factor ' + fmt(d.pf, 2) + '. Reactive power is ' + fmt(d.q) + ' var and apparent power is ' + fmt(d.va) + ' VA. The angle is ' + fmt(d.lag, 1) + ' degrees. The supply current is ' + fmt(d.amps, 1) + ' amps' +
      (d.pf < 0.999 ? ', compared with ' + fmt(d.unity, 1) + ' amps at unity power factor for the same true power.' : '. At unity, all the apparent power is true power.');
  }
  function readMotor(s, d) {
    var m = d.motor;
    return [['Line current', fmt(m.amps, 1) + ' A'], ['Magnetising current', fmt(m.magnetising, 1) + ' A'], ['Power factor', fmt(m.pf, 2) + ' lagging'], ['True power P', whole(m.p, 'W')], ['Reactive power Q', whole(m.q, 'var')], ['Apparent power S', whole(m.va, 'VA')]];
  }
  function describeMotor(s, d) {
    var m = d.motor;
    return (s.load ? 'The clutch is closed and the motor drives the conveyor at ' + s.load + ' percent load.' : 'The clutch is open. The motor spins with no load and the conveyor is stopped.') + ' Line current is ' + fmt(m.amps, 1) + ' amps. Magnetising current is ' + fmt(m.magnetising, 1) + ' amps. True power is ' + fmt(m.p) + ' watts, reactive power is ' + fmt(m.q) + ' var and apparent power is ' + fmt(m.va) + ' VA. Power factor is ' + fmt(m.pf, 2) + ' lagging.';
  }

  ECD.lab({
    id: 'ac-07',
    outcome: 'The apprentice can draw and label the power triangle, calculate true power (W), reactive power (var) and apparent power (VA), and explain the effects of low power factor.',
    term: 'Power factor is true power divided by apparent power. Unity power factor is 1.0, where all the apparent power is true power.',
    topic: 'AC power',
    mapping: 'UEEEL0020 Element 2, PC 2.6. Knowledge: power in an a.c. circuit, including power factor and phase angle, measuring single-phase power, energy and demand, and the effects of low power factor. Also true, apparent and reactive power and their units in three-phase systems. Performance: drawing and labelling the power triangle.',
    notes: [
      { title: 'Three kinds of power', body: ['True power P, in watts (W), is the power doing useful work, with a little lost as heat.', 'Reactive power Q, in var, builds magnetic and electric fields. It swings back and forth between the supply and the load.', 'Apparent power S, in volt-amperes (VA), is the supply voltage times the current. The supply and cables have to carry it all.'] },
      { title: 'Draw and label the triangle', body: ['Draw P flat along the bottom. For a motor or other lagging load, draw Q straight up from the end of P. Join the start of P to the top of Q. That long side is S.', 'The angle between P and S is the phase angle φ, the angle between voltage and current. For the smooth 50 Hz waves used here, power factor = P ÷ S = cos φ.', 'P and Q do not add like ordinary numbers. Use S = √(P² + Q²).'] },
      { title: 'Single phase and three phase', body: ['Single phase: S = V × I.', 'Balanced three phase: S = √3 × line voltage × line current.', 'For both: P = S × power factor, and Q = √(S² − P²).'] },
      { title: 'What low power factor does', body: ['The supply current is higher for the same useful power. That means bigger cables and switchgear, more voltage drop and higher losses.', 'Cable heating follows current squared. At 0.6 power factor the current is 1.67 times the unity value, so the same cable heats 2.78 times as much.', 'The supply authority may charge more or require correction.'] },
      { title: 'Power, energy and demand', body: ['A wattmeter reads true power. A voltmeter and an ammeter give V × I, which is apparent power. Divide watts by volt-amperes to get power factor.', 'Energy is power used over time. A 2.4 kW load running for 5 hours uses 2.4 × 5 = 12 kWh.', 'Demand is the average power taken over a set period, such as a metering interval. Maximum demand is the highest of those averages. It can be recorded in kW or kVA.'] },
      { title: 'On the job: Balance a factory', body: ['A factory leaves big motors running with nothing on the conveyors. Little useful work is done, but each motor still draws magnetising current. The power factor is poor and the supply cables stay loaded.', 'Matching the motor to the job and switching off idle machines both help. Adding capacitors is covered in the next lesson, LESSON-AC-08.'] },
      { title: 'Safety', body: ['Power readings on a switchboard can expose people to electric shock and arc flash. They are taken only by authorised people using suitable rated instruments under workplace procedures.', 'This lesson is a model. It is not an instruction to test or work live.'] },
      { title: 'Voltage and standards', body: [AU.note, 'The live views use ' + PHASE + ' V single phase and ' + LINE + ' V three phase at ' + AU.hertz + ' Hz. The worked example and the last check question are site cases at 240 V and 415 V. They do not set wiring limits.', AU.standard, AU.otherStandard] }
    ],
    state: { supply: 'single', watts: 2400, pf: 0.6, load: 100 },
    controls: [
      { key: 'pf', label: 'Power factor (lagging)', min: 0.5, max: 1, step: 0.05, unit: '', parts: ['teach', 'calc'] },
      { key: 'watts', label: 'True power P', min: 600, max: 12000, step: 600, unit: 'W', parts: ['teach', 'calc'] },
      { key: 'supply', label: 'Supply', options: [['single', PHASE + ' V single phase'], ['three', LINE + ' V three phase']], parts: ['teach', 'calc'] },
      { key: 'load', label: 'Motor load', min: 0, max: 100, step: 25, unit: '%', parts: ['rig'] },
      { label: 'No load', action: function () { return { load: 0 }; }, parts: ['rig'] },
      { label: 'Full load', action: function () { return { load: 100 }; }, parts: ['rig'] }
    ],
    model: model,
    speed: 45,
    step: 15,
    teach: {
      lead: 'Balance a factory. Keep the useful power the same, lower the power factor and watch S and the supply current grow.',
      caption: 'Orange P goes one way to the factory. Purple Q swings out and back. In three phase, the swinging happens in each phase. The triangle is redrawn to keep P the same length, so read the numbers when P changes. More purple dots mean more Q for each watt.',
      hint: 'Press Play or Step to build P, then Q, then S. Slide power factor up to 1.00 and Q disappears.',
      draw: draw2, read: readFactory, describe: describeFactory
    },
    rig: {
      title: 'Load up the factory motor',
      lead: 'Change the motor from no load to full load. Watch the magnetising current, line current and power triangle change together.',
      caption: 'Teaching motor on ' + LINE + ' V three phase, not a real nameplate. Its magnetising current barely moves, from 9.4 A at no load to 9.0 A at full load. The working current rises a lot, so the power factor improves. Working and magnetising amps are out of step, so they do not simply add. Stray magnetic fields add more reactive current, up to 3 A at full load. That is why working and magnetising current alone do not account for all the line current. The cable is drawn thicker as current rises.',
      studio: { make: 'createFactory' },
      hint: 'Press No load, then move the load up one crate at a time. Swipe or use the turn button to look around. Slow motion, not to scale. P is the electrical power into the motor, including its losses.',
      draw: draw3, read: readMotor, describe: describeMotor
    },
    calc: {
      title: 'Work out the power triangle',
      intro: 'Site case, 240/415 V. Single phase: a 240 V load takes 2400 W at 0.6 power factor lagging. Three phase: a balanced 415 V load draws 20 A in each line at 0.8 power factor lagging.',
      basis: 'Illustrative example only, at the 240/415 V still very standard on site. The live sum uses the ' + PHASE + '/' + LINE + ' V nominal supply, so the same power needs a little more current. No AS/NZS or IEC limit is applied. Use the equipment ratings for a real installation.',
      steps: [
        { title: 'Single phase: apparent power', math: 'S = P ÷ power factor = 2400 ÷ 0.6 = 4000 VA', say: 'The supply has to carry more than the 2400 W doing the work.', answer: true },
        { title: 'Single phase: reactive power', math: 'Q = √(S² − P²) = √(4000² − 2400²) = 3200 var', say: 'This is the upright side of the triangle.', answer: true },
        { title: 'Single phase: supply current', math: 'I = S ÷ V = 4000 ÷ 240 = 16.7 A', say: 'Use apparent power to find the current, not true power.', answer: true },
        { title: 'Compare with unity power factor', math: 'I = 2400 ÷ 240 = 10 A', say: 'The same useful power would need only 10 A at a power factor of 1.0.' },
        { title: 'Check power factor from readings', math: 'Power factor = P ÷ (V × I) = 2400 ÷ (240 × 16.67) = 0.6', say: 'With watts, volts and amps measured, this gives the power factor.' },
        { title: 'Three phase: apparent power', math: 'S = √3 × V × I = √3 × 415 × 20 = 14 376 VA', say: 'Use line voltage and line current. The √3 is for a balanced three-phase load.', answer: true },
        { title: 'Three phase: true power', math: 'P = S × power factor = 14 376 × 0.8 = 11 501 W', say: 'The 3D motor also draws 20 A at 0.8 on full load. It is on ' + LINE + ' V, not 415 V, so its true power is ' + whole(motor(100).p, 'W') + '.', answer: true },
        { title: 'Three phase: reactive power', math: 'sin φ = √(1 − 0.8²) = 0.6, so Q = 14 376 × 0.6 = 8626 var', say: 'S is the long side, so S × sin φ gives the upright side Q.', answer: true }
      ],
      sum: function (s, d) {
        return 'S = ' + fmt(d.p) + ' ÷ ' + fmt(d.pf, 2) + ' = ' + whole(d.va, 'VA') + '.  Q = √(S² − P²) = ' + whole(d.q, 'var') + '.  I = S ÷ ' + (d.three ? '(√3 × ' + LINE + ')' : PHASE) + ' = ' + fmt(d.amps, 1) + ' A';
      },
      status: function (s, d) {
        return d.pf > 0.999 ? 'Unity power factor. S equals P, Q is 0 var and the current is ' + fmt(d.amps, 1) + ' A, the lowest for this power.' : 'With your numbers the supply carries ' + fmt(d.amps, 1) + ' A. At unity it would carry ' + fmt(d.unity, 1) + ' A for the same ' + whole(d.p, 'W') + '. The same cable heats ' + fmt(d.heat, 2) + ' times as much.';
      }
    },
    check: [
      { prompt: 'Which power does the motor turn into useful work?', options: [['q', 'Reactive power (Q, in var)'], ['p', 'True power (P, in watts)'], ['s', 'Apparent power (S, in volt-amperes)']], answer: 'p',
        right: 'Correct. True power (P, in watts) does the useful work. A little of it is lost as heat in the motor.',
        wrong: { q: 'Not quite. Reactive power builds the magnetic field and swings back and forth. True power (P, in watts) does the useful work.', s: 'Not quite. Apparent power is the supply voltage times the current, so it covers P and Q together. True power (P, in watts) does the useful work.' } },
      { prompt: 'Choose two effects of low power factor on an installation.', options: [
        ['amps', 'Higher supply current for the same useful power'],
        ['slow', 'The supply frequency drops below 50 Hz'],
        ['size', 'Bigger cables and switchgear needed'],
        ['drop', 'More voltage drop'],
        ['loss', 'Higher losses'],
        ['less', 'Less current in the supply cables'],
        ['bill', 'Possible supply authority charges or correction requirements']], answers: ['amps', 'size', 'drop', 'loss', 'bill'],
        right: 'Correct. Any two of these: higher supply current for the same useful power, bigger cables and switchgear needed, more voltage drop, higher losses, and possible supply authority charges or correction requirements.',
        wrong: { slow: 'Not quite. Power factor does not set the supply frequency. Low power factor means higher supply current for the same useful power, bigger cables and switchgear, more voltage drop, higher losses, and possible supply authority charges or correction requirements.', less: 'Not quite. Low power factor means more current, not less, for the same useful power. That brings bigger cables and switchgear, more voltage drop, higher losses, and possible supply authority charges or correction requirements.' } },
      { prompt: 'Site case: a balanced 415 V three-phase load draws 10 A in each line at 0.75 power factor. Find the true power P in watts.', fields: [{ label: 'True power P', value: 5391, unit: 'W', aliases: ['watt', 'watts'] }],
        right: 'Correct. P = √3 × 415 × 10 × 0.75 = 5391 W.',
        wrong: 'Not quite. Use P = √3 × line voltage × line current × power factor. √3 × 415 × 10 × 0.75 = 5391 W. Enter the answer in watts.' }
    ]
  });
})();
