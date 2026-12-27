/* ENG-EMT-001 · Studio v1 rollout · boards/mch-02.js · LESSON-MCH-02
   Slip, rotor frequency and the speed-torque curve. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['mch-02'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. Course default C41: 50 Hz, 4 poles, 3% slip, 1455 rpm.
   Curve and load values use the same simplified model as labs/mch-02.js. Teaching sketches, not design data. */
(function () {
  'use strict';

  /* ---------- marker colours for a white board ---------- */
  var INK = '#1b1d22', GREY = '#6c747e', BLUE = '#1c67c4', GREEN = '#1f8449', CORAL = '#d2452f', COPPER = '#bd6a26';
  var HI = { yellow: '#ffe14a', blue: '#a9d8ff', green: '#b4ebb2', coral: '#ffb9a8' };
  var STEEL = '#e6ebf0', STEEL2 = '#d3dbe3', PAPER = '#ffffff';

  /* ---------- hand-drawn single-line alphabet ----------
     Cap top 0, baseline 100, small letters from 40, tails to 134. Each entry is [width, strokes].
     Strokes split at |. Points are x,y and joined by a smooth curve. A trailing ! makes a sharp corner. */
  var GLYPH = {
    A: [66, '2,100 34,0! 64,100|14,67 55,64'],
    B: [58, '9,0 8,100|5,4! 32,0 49,13 42,38 11,47! 42,50 56,70 46,93 6,99'],
    C: [60, '57,18 40,1 17,13 5,48 13,86 33,100 58,87'],
    D: [64, '9,0 9,100|4,3! 36,8 60,42 50,82 4,100'],
    E: [52, '50,2 9,3! 8,98! 52,96|9,49 44,47'],
    F: [50, '51,2 9,3! 8,101|9,50 43,48'],
    G: [66, '58,18 40,1 17,13 5,48 13,86 34,100 56,87 61,58! 37,59'],
    H: [66, '8,0 8,100|59,-1 58,100|9,51 58,48'],
    I: [44, '6,3 39,1|22,2 22,98|5,99 40,97'],
    J: [50, '44,0 44,68 34,96 17,98 4,80'],
    K: [58, '9,0 8,100|53,1 11,57! 56,100'],
    L: [50, '9,0 8,98! 51,96'],
    M: [80, '5,100 13,1! 40,68! 67,0! 75,100'],
    N: [68, '8,100 9,1! 58,99! 60,0'],
    O: [70, '41,1 20,5 6,28 4,58 14,88 35,100 56,89 66,62 65,32 52,7 34,1'],
    P: [58, '9,0 8,101|5,4! 36,1 54,20 46,47 10,57'],
    Q: [72, '41,1 20,5 6,28 4,58 14,88 35,100 56,89 66,62 65,32 52,7 34,1|42,74 70,106'],
    R: [60, '9,0 8,100|5,4! 35,1 52,19 43,43 10,53! 29,51! 57,100'],
    S: [56, '50,15 32,0 11,11 12,34 32,48 49,64 47,88 28,100 4,87'],
    T: [58, '1,4 57,1|29,3 28,101'],
    U: [64, '8,0 7,62 15,92 32,100 49,90 57,60 57,0'],
    V: [60, '1,0 30,100! 59,0'],
    W: [88, '2,0 21,100! 44,32! 65,100! 86,0'],
    X: [58, '4,0 55,100|54,0 3,100'],
    Y: [58, '2,0 29,50|57,0 29,50! 28,101'],
    Z: [56, '5,3 52,2! 4,98! 54,96'],
    a: [52, '45,47 27,39 9,51 4,75 14,97 31,94 44,70|46,41 45,84 53,99'],
    b: [52, '9,0 8,99|9,64 24,42 42,50 48,72 38,95 21,100 9,90'],
    c: [46, '43,50 27,39 10,50 4,73 13,95 28,100 45,89'],
    d: [54, '45,50 27,39 9,51 4,75 14,97 31,94 45,72|47,0 46,99'],
    e: [50, '7,71! 45,66! 40,46 25,39 9,51 4,74 14,96 30,100 46,89'],
    f: [38, '39,7 28,0 17,12 16,40 15,101|1,46 34,43'],
    g: [52, '45,49 27,39 9,51 4,72 14,92 31,89 45,68|47,41 46,106 36,130 20,134 6,123'],
    h: [52, '9,0 8,100|8,68 24,42 40,48 44,68 44,100'],
    i: [18, '9,41 9,99|8,14 10,21'],
    j: [26, '18,41 17,112 8,133 -3,128|17,14 19,21'],
    k: [46, '9,0 8,100|41,43 11,74! 43,100'],
    l: [22, '9,0 9,80 12,95 21,97'],
    m: [76, '8,41 8,100|8,66 21,42 35,48 38,68 38,100|38,66 51,42 64,48 68,68 68,100'],
    n: [52, '8,41 8,100|8,68 24,42 40,48 44,68 44,100'],
    o: [52, '31,40 13,46 4,69 11,93 26,100 42,92 48,69 40,46 23,40'],
    p: [52, '8,41 7,134|8,64 24,41 42,49 48,71 38,94 21,99 8,88'],
    q: [54, '45,50 27,39 9,51 4,75 14,97 31,94 45,72|47,41 46,134'],
    r: [36, '8,41 8,100|8,70 17,48 35,43'],
    s: [42, '37,49 23,39 9,47 13,61 29,70 38,82 31,97 18,100 3,92'],
    t: [38, '17,13 16,76 22,97 37,94|1,44 35,41'],
    u: [52, '7,41 7,76 16,97 31,94 44,72|45,41 45,99'],
    v: [46, '2,41 23,99! 45,41'],
    w: [68, '2,41 17,99! 34,56! 50,99! 66,41'],
    x: [46, '4,41 43,100|43,41 3,100'],
    y: [48, '3,41 25,94|46,41 25,96 14,125 1,132'],
    z: [44, '4,43 40,42! 4,98! 42,96'],
    0: [56, '34,2 16,6 5,31 4,63 12,90 28,100 44,90 52,65 51,33 41,7 27,1'],
    1: [36, '5,22 24,1! 24,101'],
    2: [54, '6,22 22,1 42,8 42,33 24,64 4,98! 52,96'],
    3: [52, '6,8 28,0 43,14 37,37 19,46! 40,51 48,72 38,95 4,93'],
    4: [58, '34,0 4,68! 56,65|40,38 39,101'],
    5: [54, '47,3 13,4! 10,45! 32,41 49,59 45,87 26,100 4,91'],
    6: [54, '42,3 20,22 6,58 11,90 28,100 46,87 45,64 27,55 9,69'],
    7: [52, '3,4 49,3! 20,101'],
    8: [54, '43,14 27,1 11,12 16,36 40,56 48,78 38,97 17,98 6,80 15,58 39,37 44,16'],
    9: [54, '45,30 28,46 9,37 8,14 26,1 43,12 45,34 40,72 27,100'],
    '.': [18, '8,95 10,99'],
    ',': [18, '10,94 5,114'],
    ':': [20, '9,52 10,57|9,93 10,98'],
    '(': [30, '26,-6 9,22 6,64 23,110'],
    ')': [30, '4,-6 22,22 24,64 7,110'],
    '/': [46, '42,-4 4,106'],
    '+': [54, '27,28 27,82|3,56 51,54'],
    '-': [40, '4,58 36,56'],
    '\u2212': [54, '4,56 50,54'],
    '=': [54, '4,42 50,40|4,70 50,68'],
    '\u00d7': [48, '6,34 42,78|42,33 6,79'],
    '\u00f7': [56, '4,56 52,54|27,26 29,31|27,79 29,84'],
    '\u221d': [72, '68,34 48,42 30,68 14,74 4,56 14,38 30,44 48,70 68,78'],
    '\u221a': [62, '2,60 12,54! 26,98! 44,-8! 64,-9'],
    '\u2248': [56, '4,46 17,37 34,45 51,36|4,71 17,62 34,70 51,61'],
    '\u00b0': [28, '16,0 5,9 12,23 23,14 14,0'],
    '\u03a6': [72, '36,20 9,31 5,55 17,77 40,80 63,68 65,42 53,24 31,20|36,-1 35,101'],
    '\u2191': [44, '22,100 22,4|5,30 22,3! 40,31'],
    '\u2193': [44, '22,0 22,96|4,70 22,98! 40,69'],
    '&': [66, '62,98 22,40 16,14 31,1 43,16 30,40 8,62 9,90 28,100 48,86 60,58'],
    "'": [16, '9,0 7,20'],
    '!': [18, '9,0 8,70|8,94 10,99'],
    '%': [70, '60,2 8,99|19,4 7,14 9,34 21,40 31,28 28,9 17,4|51,60 40,70 41,91 53,98 64,86 61,66 49,60'],
    '\u00b7': [20, '8,54 11,58'],
    '\u03c0': [60, '3,48 18,41 56,42|20,43 17,78 8,99|42,43 41,82 53,98'],
    '\u03c9': [68, '14,43 4,64 8,92 21,99 32,86 34,62|34,62 36,88 47,99 60,90 64,64 53,43']
  };
  var SPACE = 30, GAP = 11, SUB = 0.66;

  /* ---------- curve helpers. All output uses absolute M, L and C ---------- */
  function r(n) { return Math.round(n * 10) / 10; }
  // Repeatable hand wobble, from -1 to 1. No random numbers, so every replay matches.
  function shake(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }
  // Points are [x, y, corner]. Corners split the curve into separate smooth runs.
  function curve(p) {
    var d = 'M' + r(p[0][0]) + ' ' + r(p[0][1]);
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i], b = p[i + 1], back = i > 0 && !a[2] ? p[i - 1] : null, on = i + 2 < p.length && !b[2] ? p[i + 2] : null;
      if (!back && !on) { d += 'L' + r(b[0]) + ' ' + r(b[1]); continue; }
      var k = Math.hypot(b[0] - a[0], b[1] - a[1]), t1 = back ? tangent(back, a, b) : null, t2 = on ? tangent(a, b, on) : null;
      var c1 = t1 ? [a[0] + t1[0] * k * 0.36, a[1] + t1[1] * k * 0.36] : null;
      var c2 = t2 ? [b[0] - t2[0] * k * 0.36, b[1] - t2[1] * k * 0.36] : null;
      if (!c1) c1 = [a[0] + (c2[0] - a[0]) * 0.5, a[1] + (c2[1] - a[1]) * 0.5];
      if (!c2) c2 = [b[0] + (c1[0] - b[0]) * 0.5, b[1] + (c1[1] - b[1]) * 0.5];
      d += 'C' + [c1[0], c1[1], c2[0], c2[1], b[0], b[1]].map(r).join(' ');
    }
    return d;
  }
  // Direction at b, weighted towards the nearer neighbour so uneven points stay round.
  function tangent(a, b, c) {
    var h1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    var x = (b[0] - a[0]) / h1 * h2 + (c[0] - b[0]) / h2 * h1, y = (b[1] - a[1]) / h1 * h2 + (c[1] - b[1]) / h2 * h1, n = Math.hypot(x, y) || 1;
    return [x / n, y / n];
  }
  var parsed = {};
  function glyph(ch) {
    if (parsed[ch]) return parsed[ch];
    var g = GLYPH[ch];
    if (!g) throw new Error('No marker glyph for "' + ch + '"');
    return parsed[ch] = { w: g[0], strokes: g[1].split('|').map(function (s) {
      return s.split(' ').map(function (q) { var n = q.replace('!', '').split(','); return [Number(n[0]), Number(n[1]), q.indexOf('!') > 0]; });
    }) };
  }
  // An underscore sets the next character as a subscript.
  function measure(s, size) {
    var w = 0, k = 1;
    for (var i = 0; i < s.length; i++) {
      if (s[i] === '_') { k = SUB; continue; }
      w += (s[i] === ' ' ? SPACE : glyph(s[i]).w + GAP) * k; k = 1;
    }
    return (w - GAP) * size / 100;
  }

  /* ---------- pen ---------- */
  function Pen(w, h) { this.w = w; this.h = h; this.strokes = []; this.labels = []; this.seed = 1; }
  var pen = Pen.prototype;
  pen.add = function (d, color, width, more) {
    var s = { d: d, color: color || INK, width: width || 4 };
    if (more && more.opacity) s.opacity = more.opacity;
    if (more && more.fill) s.fill = more.fill;
    this.strokes.push(s); return this;
  };
  pen.path = function (pts, color, width, more) { return this.add(curve(pts), color, width, more); };
  // Options: color, align (left, centre or right), swipe (highlight colour), bold.
  pen.text = function (s, x, y, size, o) {
    o = o || {};
    var w = measure(s, size), left = o.align === 'centre' ? x - w / 2 : o.align === 'right' ? x - w : x, k = 1, at = left;
    if (o.swipe) this.swipe(left - size * 0.1, y - size * 0.45, w + size * 0.2, size * 1.22, o.swipe);
    for (var i = 0; i < s.length; i++) {
      if (s[i] === '_') { k = SUB; continue; }
      if (s[i] === ' ') { at += SPACE * size / 100; continue; }
      var g = glyph(s[i]), z = size * k / 100, n = ++this.seed, lean = shake(n) * 0.022, bob = shake(n + 50) * 1.7, base = y + (k < 1 ? size * 0.2 : 0);
      for (var j = 0; j < g.strokes.length; j++) {
        this.path(g.strokes[j].map(function (p) {
          var up = p[1] - 100;
          return [at + (p[0] - up * lean) * z, base + (up + (p[0] - g.w / 2) * lean + bob) * z, p[2]];
        }), o.color, r(size * (o.bold ? 0.165 : 0.135) * (k < 1 ? 0.86 : 1)));
      }
      at += (g.w + GAP) * z; k = 1;
    }
    this.labels.push({ text: s, size: size, x: left, y: y - size, w: w, h: size * 1.1 });
    return this;
  };
  // Broad soft highlighter, one pass out and a short pass back.
  pen.swipe = function (x, cy, w, h, color) {
    var b = h * 0.6, e = h * 0.2, i = Math.min(b * 0.4, w / 4);
    return this.path([[x + i, cy - e + 3], [x + w * 0.5, cy - e - 2], [x + w - i, cy - e + 1, true], [x + w - i - 3, cy + e, true], [x + w * 0.45, cy + e + 2], [x + i + 5, cy + e - 1]], color, r(b), { opacity: 0.72 });
  };
  pen.line = function (x1, y1, x2, y2, color, width) {
    var n = ++this.seed, len = Math.hypot(x2 - x1, y2 - y1) || 1, b = shake(n) * Math.min(3, len * 0.012);
    return this.path([[x1, y1], [(x1 + x2) / 2 - (y2 - y1) / len * b, (y1 + y2) / 2 + (x2 - x1) / len * b], [x2, y2]], color, width);
  };
  pen.head = function (x, y, angle, size, color, width) {
    var a = angle + Math.PI - 0.5, b = angle + Math.PI + 0.5;
    return this.path([[x + Math.cos(a) * size, y + Math.sin(a) * size], [x, y, true], [x + Math.cos(b) * size, y + Math.sin(b) * size]], color, width);
  };
  // Curved arrow through any number of points.
  pen.arrow = function (pts, color, width, size) {
    this.path(pts, color, width);
    var b = pts[pts.length - 1], a = pts[pts.length - 2], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (pts.length > 2) { // follow the curve as it lands
      var o = pts[pts.length - 3], t = Math.atan2(a[1] - o[1], a[0] - o[0]), turn = Math.atan2(Math.sin(ang - t), Math.cos(ang - t));
      ang += turn * 0.4;
    }
    return this.head(b[0], b[1], ang, size || 18, color, width);
  };
  function round(cx, cy, rx, ry, from, sweep, wob) {
    var n = Math.max(4, Math.ceil(Math.abs(sweep) / 0.5)), out = [];
    for (var i = 0; i <= n; i++) {
      var a = from + sweep * i / n, k = 1 + (wob || 0) * shake(i + cx);
      out.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    return out;
  }
  pen.oval = function (cx, cy, rx, ry, color, width, fill) {
    return this.path(round(cx, cy, rx, ry, -1.9, Math.PI * 2 + 0.12, 0.006), color, width, { fill: fill });
  };
  // Loose double loop drawn around an answer.
  pen.ring = function (cx, cy, rx, ry, color, width) {
    var p = round(cx, cy, rx, ry, -2.3, Math.PI * 2 + 0.55, 0).map(function (q, i, all) { var k = 0.97 + 0.07 * i / all.length; return [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k]; });
    return this.path(p, color, width);
  };
  pen.box = function (x, y, w, h, color, width, fill, c) {
    c = c === undefined ? 9 : c;
    return this.path([[x + c, y + 1], [x + w - c, y - 1, true], [x + w - c * 0.3, y + c * 0.3], [x + w, y + c, true], [x + w + 1, y + h - c, true], [x + w - c * 0.3, y + h - c * 0.3], [x + w - c, y + h, true],
      [x + c, y + h + 1, true], [x + c * 0.3, y + h - c * 0.3], [x, y + h - c, true], [x - 1, y + c, true], [x + c * 0.3, y + c * 0.3], [x + c + 3, y]], color, width, { fill: fill });
  };
  pen.poly = function (pts, color, width, fill) {
    return this.path(pts.concat([pts[0]]).map(function (p) { return [p[0], p[1], true]; }), color, width, { fill: fill });
  };
  pen.underline = function (x, y, w, color, width) {
    return this.path([[x, y + 3], [x + w * 0.35, y - 3], [x + w, y - 1, true], [x + w * 0.55, y + 5], [x + w * 0.3, y + 10]], color, width);
  };
  pen.title = function (lines, x, y, size, color) {
    var self = this;
    lines.forEach(function (s, i) { self.text(s, x, y + i * size * 1.34, size, { bold: true }); });
    return this.underline(x, y + (lines.length - 1) * size * 1.34 + size * 0.5, measure(lines[lines.length - 1], size), color, 6);
  };
  // Sampled sine. Phase delay in degrees, cycles across the width.
  pen.sine = function (x, y, w, amp, delay, cycles, color, width) {
    var n = Math.ceil(cycles * 24), p = [];
    for (var i = 0; i <= n; i++) p.push([x + w * i / n, y - amp * Math.sin(2 * Math.PI * cycles * i / n - delay * Math.PI / 180)]);
    return this.path(p, color, width);
  };

  // Machine from the side, shaft to the left. Centre x, y. Body about 220 by 150 at k = 1.
  pen.machine = function (x, y, k, shaft) {
    var q = function (a, b) { return [x + a * k, y + b * k]; };
    this.poly([q(-110 - shaft / k, -11), q(-108, -11), q(-108, 11), q(-110 - shaft / k, 11)], INK, 4, STEEL2);
    this.poly([q(-78, 70), q(-94, 98), q(-34, 98), q(-44, 70)], INK, 4, STEEL2);
    this.poly([q(44, 70), q(34, 98), q(94, 98), q(78, 70)], INK, 4, STEEL2);
    this.box(x - 34 * k, y - 104 * k, 68 * k, 34 * k, INK, 4, HI.yellow, 5);
    this.path([q(-84, -62), q(-106, -40), q(-112, 0), q(-106, 40), q(-84, 62)], INK, 5, { fill: STEEL2 });
    this.path([q(84, -62), q(106, -40), q(112, 0), q(106, 40), q(84, 62)], INK, 5, { fill: STEEL2 });
    this.box(x - 85 * k, y - 74 * k, 170 * k, 148 * k, INK, 5, STEEL, 10 * k);
    return this;
  };
  // Fraction with its left side, x is the left edge, y the bar height.
  pen.fraction = function (lead, top, bottom, x, y, size, swipe) {
    var a = measure(lead, size) + size * 0.4, w = Math.max(measure(top, size), measure(bottom, size)) + size * 0.4;
    if (swipe) this.swipe(x - size * 0.25, y, a + w + size * 0.5, size * 2.75, swipe);
    this.text(lead, x, y + size * 0.5, size, { bold: true });
    this.text(top, x + a + w / 2, y - size * 0.52, size, { bold: true, align: 'centre' });
    this.line(x + a, y, x + a + w, y, INK, 5);
    return this.text(bottom, x + a + w / 2, y + size * (bottom === 'p' ? 1.16 : 1.4), size, { bold: true, align: 'centre' });
  };

  // Named groups of strokes, so the moving sketch never has to guess which ink is which.
  pen.part = function (name, draw) {
    var from = this.strokes.length;
    draw.call(this);
    var list = this.parts[name] || (this.parts[name] = []);
    for (var i = from; i < this.strokes.length; i++) list.push(i);
    return this;
  };

  /* ---------- lesson colours and numbers ---------- */
  var FIELD = '#7a48c2', PALE_FIELD = '#dccdf5', ROTOR = COPPER, PALE_ROTOR = '#ffd3a6', PAINT = '#ffb000';
  // ROTOR orange stands for rotor speed and frequency, not a metal. The cage bars are aluminium, apart from the one painted amber to follow.
  // studio/whiteboard.css already has a Graphite colour for this fill.
  var ALU_FILL = '#c3ccd4';
  var HZ = 50, POLES = 4, NS = 120 * HZ / POLES, FULL = 0.03, PEAK = 3, PEAK_SLIP = FULL / (PEAK - Math.sqrt(PEAK * PEAK - 1));
  // Same relations as labs/mch-02.js: torque in multiples of full load, and the steady slip for a load.
  function torqueAt(slip) { return slip <= 0 ? 0 : 2 * PEAK / (slip / PEAK_SLIP + PEAK_SLIP / slip); }
  function slipAt(share) { var q = Math.min(1, Math.max(0, share / PEAK)); return q ? PEAK_SLIP * (1 - Math.sqrt(1 - q * q)) / q : 0; }
  function currentAt(slip) { return slip / Math.hypot(slip, PEAK_SLIP) / (FULL / Math.hypot(FULL, PEAK_SLIP)); }

  // Supply wording for board 1 and its description. Volts and hertz come from the one country profile in shell/course.js.
  function supply() {
    var au = window.ECD.course.countries.AU;
    return {
      nominal: au.phaseVolts + '/' + au.lineVolts + ' V nominal at ' + au.hertz + ' Hz',
      site: au.sitePhaseVolts + '/' + au.siteLineVolts + ' V still very standard on site',
      asnzs: 'Standard: AS/NZS TBC', iec: 'Standard: IEC TBC'
    };
  }

  /* ---------- 1. why the rotor cannot catch the field ---------- */
  var BARS = 8;
  function endView(p, cx, cy, R, size) {
    var i, a;
    p.oval(cx, cy, R, R, INK, 6, STEEL);
    p.oval(cx, cy, R * 0.66, R * 0.66, INK, 5, PAPER);
    for (i = 0; i < 4; i++) (function (i) {
      a = -Math.PI / 2 + i * Math.PI / 2;
      p.part('poles', function () { p.path(round(cx, cy, R * 0.83, R * 0.83, a - 0.52, 1.04), i % 2 ? HI.blue : HI.coral, r(R * 0.2)); });
      p.part('letter' + i, function () { p.text(i % 2 ? 'S' : 'N', cx + Math.cos(a) * R * 0.83, cy + Math.sin(a) * R * 0.83 + size * 0.5, size, { align: 'centre', bold: true, color: i % 2 ? BLUE : CORAL }); });
    }(i));
    p.part('rotor', function () {
      p.oval(cx, cy, R * 0.57, R * 0.57, INK, 5, STEEL2);
      for (i = 0; i < BARS; i++) { a = -Math.PI / 2 + i * 2 * Math.PI / BARS; p.oval(cx + Math.cos(a) * R * 0.45, cy + Math.sin(a) * R * 0.45, R * 0.065, R * 0.065, INK, 3, i ? ALU_FILL : PAINT); }
      p.oval(cx, cy, R * 0.12, R * 0.12, INK, 4, STEEL);
    });
    p.arrow(round(cx, cy, R * 1.11, R * 1.11, -2.75, 0.95), FIELD, 6, 20);
    p.part('rotorArrow', function () { p.arrow(round(cx, cy, R * 0.28, R * 0.28, -2.6, 2), ROTOR, 5, 15); });
    p.spot = { cx: cx, cy: cy, R: R };
  }
  // One line leads to the next with a hooked arrow in the margin.
  function chain(p, lines, x, y, gap, size) {
    lines.forEach(function (s, i) {
      p.text(s, x, y + gap * i, size);
      if (i) p.part('hooks', function () { p.arrow([[x - 12, y + gap * (i - 1) - size * 0.4], [x - 34, y + gap * (i - 0.5) - size * 0.4], [x - 12, y + gap * i - size * 0.4]], GREEN, 5, 14); });
    });
  }
  function chase(p, tall) {
    var v = supply(), steps = ['Field sweeps past the bars', 'Current flows in the bars', 'Force turns the rotor'];
    if (tall) {
      p.title(['Why the rotor never', 'catches the field'], 34, 62, 40, FIELD);
      endView(p, 186, 332, 146, 28);
      p.text('Field', 378, 212, 30, { swipe: PALE_FIELD, bold: true }); p.text('1500 rpm', 378, 256, 32);
      p.text('Rotor', 378, 326, 30, { swipe: PALE_ROTOR, bold: true }); p.text('1455 rpm', 378, 370, 32);
      p.text('Slip enlarged', 378, 436, 24); p.text('when moving', 378, 468, 24);
      chain(p, steps, 78, 540, 50, 28);
      p.part('caught', function () { p.text('Caught up: no current, no torque', 300, 698, 25, { align: 'centre', swipe: HI.yellow }); });
      p.text(v.nominal, 300, 735, 22, { align: 'centre' });
      p.text(v.site, 300, 763, 22, { align: 'centre' });
      p.text(v.asnzs, 34, 795, 22, { color: GREY }); p.text(v.iec, 566, 795, 22, { color: GREY, align: 'right' });
      return;
    }
    p.title(['Why the rotor never catches the field'], 50, 74, 44, FIELD);
    endView(p, 260, 346, 184, 34);
    p.text('Slip enlarged when moving', 260, 580, 23, { align: 'centre' });
    p.text('Field 1500 rpm', 540, 164, 34, { swipe: PALE_FIELD, bold: true });
    p.text('Rotor 1455 rpm', 860, 164, 34, { swipe: PALE_ROTOR, bold: true });
    chain(p, steps, 580, 246, 66, 32);
    p.part('caught', function () { p.text('Caught up: no current, no torque', 540, 468, 32, { swipe: HI.yellow }); });
    p.text(v.nominal, 540, 515, 25);
    p.text(v.site, 540, 549, 25);
    p.text(v.asnzs, 540, 588, 23, { color: GREY }); p.text(v.iec, 850, 588, 23, { color: GREY });
  }

  /* ---------- 2. slip as a gap in angle and in speed ---------- */
  function dial(p, cx, cy, R, size) {
    var i, a, lag = 3 * 360 * FULL * Math.PI / 180, up = -Math.PI / 2;
    p.oval(cx, cy, R, R, INK, 5, '#fbfcfe');
    for (i = 0; i < 12; i++) { a = i * Math.PI / 6; p.line(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9, cx + Math.cos(a) * R * 0.97, cy + Math.sin(a) * R * 0.97, GREY, 3); }
    p.part('lagArc', function () { p.path(round(cx, cy, R * 0.6, R * 0.6, up - lag, lag), HI.yellow, r(R * 0.15)); });
    p.part('fieldHand', function () { p.arrow([[cx, cy], [cx, cy - R * 0.86]], FIELD, 7, 20); });
    p.part('rotorHand', function () { p.arrow([[cx, cy], [cx + Math.cos(up - lag) * R * 0.86, cy + Math.sin(up - lag) * R * 0.86]], ROTOR, 7, 20); });
    p.oval(cx, cy, R * 0.07, R * 0.07, INK, 4, STEEL2);
    p.part('handNames', function () {
      p.text('Field', cx + 2, cy - R - 12, size, { color: FIELD, bold: true });
      p.text('Rotor', cx + Math.cos(up - lag) * R * 1.08 - 4, cy + Math.sin(up - lag) * R * 1.02, size, { color: ROTOR, bold: true, align: 'right' });
    });
    p.arrow(round(cx, cy, R * 1.12, R * 1.12, -0.75, 1), INK, 5, 18);
    p.spot = { cx: cx, cy: cy, R: R, lag: lag };
  }
  function speedBars(p, x, y, w, h, size) {
    var short = w * (1 - FULL);
    p.box(x, y, w, h, FIELD, 4, PALE_FIELD, 4);
    p.text('Field N_s = 1500 rpm', x + 16, y + h / 2 + size * 0.46, size);
    p.box(x, y + h + 12, short, h, ROTOR, 4, PALE_ROTOR, 4);
    p.text('Rotor N = 1455 rpm', x + 16, y + h * 1.5 + 12 + size * 0.46, size);
    p.part('gap', function () { p.line(x + short + 1, y + h + 16, x + short, y + 2 * h + 16, CORAL, 5); p.line(x + w, y + h + 6, x + w + 1, y + 2 * h + 16, CORAL, 5); });
    p.text('45 rpm gap', x + w, y + 2 * h + 28 + size, size, { align: 'right', color: CORAL, bold: true });
    p.bars = { x: x, y: y, w: w, h: h, short: short };
  }
  function slip(p, tall) {
    if (tall) {
      p.title(['Slip: how far the rotor', 'falls behind'], 34, 58, 38, CORAL);
      dial(p, 158, 314, 120, 26);
      p.part('lagWhen', function () { p.text('After 3 field turns', 326, 208, 25); });
      p.part('lagText', function () { p.text('32.4\u00b0', 326, 256, 34, { bold: true }); }); p.text('behind', 446, 256, 28);
      p.lag = [326, 256, 34];
      p.text('N_s = 120 \u00d7 f \u00f7 p', 326, 340, 28); p.text('= 120 \u00d7 50 \u00f7 4', 326, 384, 27); p.text('= 1500 rpm', 326, 428, 30, { bold: true });
      speedBars(p, 40, 470, 520, 40, 25);
      p.fraction('s =', 'N_s \u2212 N', 'N_s', 40, 674, 34, HI.yellow);
      p.text('= 45 \u00f7 1500', 300, 670, 32);
      p.text('= 3%', 330, 736, 42, { bold: true }); p.ring(388, 715, 92, 38, CORAL, 5);
      p.text('4 poles, 50 Hz, full load', 300, 784, 24, { align: 'centre' });
      return;
    }
    p.title(['Slip: how far the rotor falls behind'], 50, 74, 46, CORAL);
    dial(p, 240, 326, 160, 28);
    p.part('lagText', function () { p.text('32.4\u00b0', 60, 548, 36, { bold: true }); }); p.text('behind', 192, 546, 25); p.part('lagWhen', function () { p.text('after 3 field turns', 291, 546, 25); });
    p.lag = [60, 548, 36];
    p.text('N_s = 120 \u00d7 f \u00f7 p = 120 \u00d7 50 \u00f7 4 = 1500 rpm', 520, 166, 29);
    speedBars(p, 520, 204, 620, 48, 28);
    p.fraction('s =', 'N_s \u2212 N', 'N_s', 536, 434, 42, HI.yellow);
    p.text('= 45 \u00f7 1500', 786, 448, 32);
    p.text('= 3%', 1040, 452, 44, { bold: true }); p.ring(1094, 431, 82, 44, CORAL, 6);
    p.text('4-pole motor, 50 Hz, at full load', 640, 566, 27);
  }

  /* ---------- 3. rotor frequency, both waves over the same 200 ms ---------- */
  var SPAN = 0.2; // seconds across the board
  function twoWaves(p, x, w, y1, y2, amp, size) {
    [[y1, HZ, FIELD, 'Supply', '50 Hz'], [y2, HZ * FULL, ROTOR, 'Rotor', '1.5 Hz']].forEach(function (e, k) {
      p.line(x, e[0] - amp - 10, x, e[0] + amp + 10, INK, 5);
      p.line(x, e[0], x + w, e[0], GREY, 3);
      p.text(e[3], x - 14, e[0] - 6, size, { align: 'right', color: e[2], bold: true });
      p.text(e[4], x - 14, e[0] + size * 1.2, size, { align: 'right', color: e[2] });
      p.part('wave' + k, function () {
        var n = k ? 16 : 120, pts = [];
        for (var i = 0; i <= n; i++) pts.push([x + w * i / n, e[0] - amp * Math.sin(2 * Math.PI * e[1] * SPAN * i / n)]);
        p.path(pts, e[2], k ? 7 : 5);
      });
    });
    var c = y2 + amp + 34;
    p.line(x, c - 12, x, c + 12, INK, 4); p.line(x + w, c - 12, x + w, c + 12, INK, 4);
    p.part('ruler', function () { p.line(x, c, x + w, c, INK, 4); });
    p.waves = { x: x, w: w, y: [y1, y2], amp: amp, base: c };
    return c;
  }
  function rotorHz(p, tall) {
    var c;
    if (tall) {
      p.title(['Rotor frequency'], 34, 66, 44, ROTOR);
      c = twoWaves(p, 136, 424, 192, 342, 50, 25);
      p.text('Same 200 ms. Heights not to scale', 300, c + 46, 23, { align: 'centre' });
      p.text('10 supply cycles, 0.3 rotor cycle', 300, 528, 25, { align: 'centre', swipe: HI.green });
      p.text('f_r = s \u00d7 f', 300, 604, 44, { align: 'centre', swipe: HI.yellow, bold: true });
      p.text('= 0.03 \u00d7 50', 70, 684, 34); p.text('= 1.5 Hz', 336, 684, 40, { bold: true }); p.ring(424, 666, 122, 42, CORAL, 5);
      p.text('Standstill: s = 1, so f_r = 50 Hz', 300, 768, 27, { align: 'centre' });
      return;
    }
    p.title(['Rotor frequency'], 50, 76, 46, ROTOR);
    c = twoWaves(p, 156, 610, 200, 374, 62, 27);
    p.text('Same 200 ms. Heights not to scale', 461, c + 44, 24, { align: 'centre' });
    p.text('10 supply cycles', 850, 160, 28, { swipe: HI.green }); p.text('0.3 of a rotor cycle', 850, 210, 28, { swipe: HI.green });
    p.text('f_r = s \u00d7 f', 850, 304, 48, { swipe: HI.yellow, bold: true });
    p.text('= 0.03 \u00d7 50', 850, 374, 36);
    p.text('= 1.5 Hz', 870, 454, 46, { bold: true }); p.ring(970, 432, 134, 46, CORAL, 6);
    p.text('Standstill: slip = 1, so f_r = 50 Hz', 600, 574, 28, { align: 'centre' });
  }

  /* ---------- 4. speed-torque curve, plotted from the lesson model ---------- */
  function plot(p, x, y, w, unit, size) {
    var pts = [], i, u, px = x + w * (1 - PEAK_SLIP), fx = x + w * (1 - FULL);
    p.part('running', function () { p.line((fx + x + w) / 2, y - 6, (fx + x + w) / 2, y - unit * 1.3, HI.green, r(w * FULL + 8)); });
    p.arrow([[x, y], [x, y - unit * 3.55]], INK, 5, 16);
    p.arrow([[x, y], [x + w + 44, y]], INK, 5, 16);
    for (i = 1; i <= 3; i++) { p.line(x - 9, y - unit * i, x + 9, y - unit * i, INK, 4); p.text(i + '\u00d7', x - 16, y - unit * i + size * 0.46, size, { align: 'right' }); }
    p.line(x + w, y - 9, x + w, y + 9, INK, 4);
    p.text('0', x, y + size * 1.55, size, { align: 'centre' }); p.text('1500 rpm', x + w, y + size * 1.55, size, { align: 'centre' });
    p.text('Speed', x + w * 0.42, y + size * 1.55, size, { align: 'centre', bold: true });
    p.text('Torque', x + 22, y - unit * 3.3, size, { bold: true });
    p.part('curve', function () {
      for (i = 0; i <= 44; i++) { u = i < 24 ? 0.8 * i / 24 : 0.8 + 0.2 * (i - 24) / 20; pts.push([x + w * u, y - unit * torqueAt(1 - u)]); }
      p.path(pts, BLUE, 7);
    });
    p.oval(px, y - unit * PEAK, 9, 9, INK, 4, HI.coral);
    p.text('Peak', px, y - unit * PEAK - 20, size, { align: 'centre', bold: true });
    p.text('Start', x + 16, y - unit * torqueAt(1) - 32, size, { bold: true });
    p.part('point', function () { p.oval(fx, y - unit, 10, 10, INK, 4, HI.yellow); });
    p.part('fullNote', function () {
      p.text('Full load', fx - 20, y - unit + size * 1.5, size, { align: 'right', bold: true });
      p.text('1455 rpm', fx - 20, y - unit + size * 2.8, size, { align: 'right' });
    });
    p.plot = { x: x, y: y, w: w, unit: unit };
  }
  function curveBoard(p, tall) {
    if (tall) {
      p.title(['Reading the', 'speed-torque curve'], 34, 60, 40, BLUE);
      plot(p, 84, 512, 430, 88, 25);
      p.text('Start: speed 0, slip 1', 40, 600, 26);
      p.part('peakNote', function () { p.text('Peak: any more load stalls it', 40, 644, 26, { swipe: HI.coral }); });
      p.part('runNote', function () { p.text('Normal running: steep right side', 40, 690, 26, { swipe: HI.green }); });
      p.text('1500 rpm: no slip, no torque', 40, 734, 26);
      p.text('Teaching model: peak = 3 \u00d7 full load', 300, 780, 23, { align: 'centre' });
      return;
    }
    p.title(['Reading the speed-torque curve'], 50, 74, 46, BLUE);
    plot(p, 112, 494, 590, 106, 26);
    p.text('Start', 800, 168, 30, { bold: true }); p.text('Speed 0, slip 1', 800, 208, 26);
    p.part('peakNote', function () { p.text('Peak torque', 800, 268, 30, { bold: true, swipe: HI.coral }); }); p.text('Any more load stalls it', 800, 310, 26);
    p.part('runNote', function () { p.text('Normal running', 800, 370, 30, { bold: true, swipe: HI.green }); }); p.text('Steep right side,', 800, 412, 26); p.text('up to full load', 800, 448, 26);
    p.text('1500 rpm: no torque', 800, 510, 28, { color: CORAL });
    p.text('Simplified teaching model: peak = 3 \u00d7 full load', 600, 580, 24, { align: 'centre' });
  }

  /* ---------- 5. a loaded conveyor: more load, more slip ---------- */
  var LOADS = [0.5, 1, 2];
  function conveyor(p, x, y, w, k, size) { // x, y is the motor and drive roller centre
    var R = 34 * k, M = 66 * k, b = 54 * k, i;
    p.poly([[x - M * 0.7, y + M * 0.6], [x - M * 0.95, y + M * 1.25], [x + M * 0.95, y + M * 1.25], [x + M * 0.7, y + M * 0.6]], INK, 4, STEEL2);
    p.oval(x, y, M, M, INK, 5, STEEL);
    [x, x + w].forEach(function (cx, n) {
      p.oval(cx, y, R, R, INK, 5, HI.yellow);
      p.part('spokes' + n, function () { for (i = 0; i < 3; i++) { var a = i * Math.PI / 3 + 0.3; p.line(cx - Math.cos(a) * R * 0.75, y - Math.sin(a) * R * 0.75, cx + Math.cos(a) * R * 0.75, y + Math.sin(a) * R * 0.75, INK, 4); } });
    });
    p.part('belt', function () { p.line(x, y - R - 3, x + w, y - R - 3, INK, 7); p.line(x + w, y + R + 3, x, y + R + 3, INK, 7); });
    [0.1775, 0.6075].forEach(function (u) { // where the moving sketch starts
      var at = x + w * u;
      p.part('boxes', function () { p.box(at - b / 2, y - R - 7 - b, b, b, INK, 4, '#e9c79b', 4); p.line(at, y - R - 6 - b, at, y - R - 6 - b * 0.62, COPPER, 5); });
    });
    p.text('Motor', x, y + M * 1.25 + size * 1.35, size, { align: 'centre', bold: true });
    p.conveyor = { x: x, y: y, w: w, R: R, b: b };
  }
  function pct(v) { return String(Math.round(v * 10000) / 100) + '%'; } // same rounding as the lesson readouts
  function table(p, xs, y, step, size) {
    ['Load', 'rpm', 'Slip', 'f_r'].forEach(function (s, i) { p.text(s, xs[i], y, size, { align: 'centre', bold: true }); });
    p.line(xs[0] - 58, y + 16, xs[3] + 62, y + 15, INK, 4);
    p.rows = [];
    LOADS.forEach(function (L, i) {
      var s = slipAt(L), at = y + 8 + step * (i + 1);
      [pct(L), String(Math.round(NS * (1 - s) * 10) / 10), pct(s), String(Math.round(s * HZ * 100) / 100) + ' Hz'].forEach(function (v, n) { p.text(v, xs[n], at, size + 2, { align: 'centre', swipe: n ? null : [HI.green, HI.yellow, HI.coral][i] }); });
      p.rows.push({ x: xs[0] - 60, y: at - size * 1.25, w: xs[3] - xs[0] + 126, h: size * 1.75 });
    });
  }
  function results(p, xs, ys, size) {
    p.gauges = [];
    ['Load \u2191', 'Speed \u2193', 'Slip \u2191', 'f_r \u2191', 'Current \u2191', 'Torque \u2191'].forEach(function (s, i) {
      var x = xs[i % xs.length], y = ys[Math.floor(i / xs.length)];
      p.text(s, x, y, size, { bold: true, color: i === 1 ? CORAL : INK });
      p.gauges.push({ x: x, y: y + size * 0.62 });
    });
  }
  function loading(p, tall) {
    if (tall) {
      p.title(['More load, more slip'], 34, 64, 44, GREEN);
      p.text('Each box = 50% load', 330, 152, 26, { align: 'centre' });
      conveyor(p, 116, 270, 420, 1, 25);
      p.text('Motion slowed down', 270, 364, 24);
      table(p, [94, 226, 360, 494], 436, 48, 26);
      results(p, [40, 226, 408], [638, 696], 27);
      p.text('Torque rises to match the load', 300, 750, 25, { align: 'centre' });
      p.text('200% is overload: drawing only', 300, 786, 24, { align: 'centre', color: CORAL });
      return;
    }
    p.title(['More load, more slip'], 50, 76, 46, GREEN);
    p.text('Each box = 50% load', 345, 152, 28, { align: 'centre' });
    conveyor(p, 134, 282, 420, 1.06, 27);
    p.text('Motion slowed down', 270, 376, 25);
    table(p, [704, 836, 970, 1096], 162, 64, 29);
    results(p, [50, 230, 420, 590, 745, 955], [472], 31);
    p.text('Torque rises until it matches the load', 50, 566, 27);
    p.text('200% is overload: drawing only', 676, 566, 27, { color: CORAL });
  }

  /* ---------- 6. nameplate, tacho and five steps ---------- */
  function example(p, tall) {
    var plate = function (x, y, w, h, size) {
      p.box(x, y, w, h, INK, 5, STEEL, 10);
      p.text('Nameplate', x + w / 2, y + h * 0.3, size, { align: 'centre', bold: true });
      p.text('7.5 kW', x + 28, y + h * 0.6, size); p.text('50 Hz', x + w - 28, y + h * 0.6, size, { align: 'right' });
      p.text('4 poles', x + 28, y + h * 0.88, size); p.text('1455 rpm', x + w - 28, y + h * 0.88, size, { align: 'right' });
    };
    var tacho = function (mx, my, k, shaft, tx, ty, size) { // motor centre, then tacho top left
      p.machine(mx, my, k, shaft);
      var left = mx - 110 * k - shaft, at = left + shaft * 0.36, h = 11 * k;
      p.part('mark', function () { p.line(at - 5, my, at + 5, my, PAINT, r(h * 1.3)); });
      p.box(tx, ty, size * 4, size * 1.7, INK, 5, HI.green, 8);
      p.text('1455', tx + size * 2, ty + size * 1.32, size, { align: 'centre', bold: true });
      p.part('beam', function () { p.line(at, ty - 5, at, my + h + 7, CORAL, 4); });
      p.shaft = { left: left, right: mx - 110 * k, y: my, h: h, at: at, low: ty };
    };
    var steps = function (x, ys, size, small) { // ys are the maths baselines. Terms new to this board get a heading
      ['N_s = 120 \u00d7 50 \u00f7 4 = 1500 rpm', 's = (1500 \u2212 1455) \u00f7 1500 = 3%', 'f_r = 0.03 \u00d7 50 = 1.5 Hz',
        '\u03c9 = 2\u03c0 \u00d7 1455 \u00f7 60 = 152.4 rad/s', 'T = 7500 \u00f7 152.4 = 49.2 N\u00b7m'].forEach(function (s, i) {
        p.part('step' + i, function () {
          if (i > 2) p.text(['Shaft speed', 'Torque at the shaft'][i - 3], x, ys[i] - size * 1.4, small, { color: BLUE });
          p.text(s, x, ys[i], size, { bold: i === 4 });
        });
        p.steps.push({ x: x - 20, y: ys[i] - size * 0.35, w: measure(s, size) + 34, h: size * 1.35 });
      });
    };
    p.steps = [];
    if (tall) {
      p.title(['Check a running motor'], 34, 62, 42, CORAL);
      plate(30, 124, 292, 130, 25);
      tacho(474, 176, 0.7, 50, 346, 268, 25);
      p.text('Tacho', 466, 300, 25);
      p.text('Same speed: full load', 34, 298, 24);
      p.text('Guards on, hands clear', 34, 342, 24, { color: CORAL });
      steps(44, [414, 476, 538, 630, 720], 28, 24);
      p.text('Teaching example only', 300, 780, 23, { align: 'centre' });
      return;
    }
    p.title(['Check a running motor'], 50, 74, 46, CORAL);
    plate(50, 130, 380, 142, 27);
    tacho(330, 380, 0.88, 112, 60, 470, 28);
    p.text('Tacho', 212, 506, 26);
    p.text('Same speed: full load', 50, 556, 24);
    p.text('Guards on, hands clear', 50, 588, 24, { color: CORAL });
    steps(566, [168, 236, 304, 402, 500], 32, 25);
    p.text('Teaching example only', 566, 566, 24);
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: chase, title: 'Why the Rotor Never Catches the Field', description: function () { var v = supply(); return 'End view of a 4-pole cage motor. The stator field, poles N, S, N, S, turns clockwise at 1500 rpm. The rotor follows the same way at 1455 rpm. Its cage bars are drawn as aluminium, with one painted amber so you can follow it. The field sweeps past the rotor bars, so current flows in the bars and force turns the rotor. In the moving sketch a dot marks current coming out of the page, under N. A cross marks current going in, under S. If the rotor caught up there would be no sweep, no bar current and no torque. In the moving sketch the slip is enlarged, and near the end the rotor is shown at field speed so the bar currents go out. Australian supply: ' + v.nominal + '. ' + v.site + '. ' + v.asnzs + '. ' + v.iec + '.'; } },
    { draw: slip, title: 'Slip: How Far the Rotor Falls Behind', description: 'Field speed N s equals 120 times f divided by p, which is 120 times 50 divided by 4, or 1500 rpm. The rotor turns at 1455 rpm, 45 rpm slower. Slip s equals N s minus N, divided by N s. 45 divided by 1500 is 0.03, or 3%. A dial shows the same slip as an angle: after 3 field turns the rotor is 32.4 degrees behind. The angle and the speed bars are drawn to scale.' },
    { draw: rotorHz, title: 'Rotor Frequency', description: 'Two waves over the same 200 ms. The 50 Hz supply makes 10 cycles. The 1.5 Hz rotor wave makes only 0.3 of a cycle. Rotor frequency f r equals slip times supply frequency: 0.03 times 50 is 1.5 Hz. At standstill slip is 1, so rotor frequency is 50 Hz. Wave heights are not to scale.' },
    { draw: curveBoard, title: 'Reading the Speed\u2013Torque Curve', description: 'Torque against speed for a 4-pole, 50 Hz motor. Torque is marked in multiples of full-load torque. Start is on the left at zero speed, where slip is 1. The curve climbs to peak torque at 3 times full load, then falls steeply to zero torque at 1500 rpm. Normal running is the steep right side, up to full load at 1455 rpm. Any load above the peak stalls the motor. This is a simplified teaching model.' },
    { draw: loading, title: 'More Load, More Slip', description: 'A motor drives a conveyor, and each box on the belt adds 50% load. At 50% load the motor runs at 1478 rpm with 1.47% slip and 0.73 Hz in the rotor. At 100% it runs at 1455 rpm with 3% slip and 1.5 Hz. At 200% it runs at 1399.8 rpm with 6.68% slip and 3.34 Hz. As load goes up, speed drops a little. Slip, rotor frequency, rotor current and torque rise until torque matches the load. 200% is overload and is a drawing only, not a test to try.' },
    { draw: example, title: 'Worked Example: Check a Running Motor', description: 'A nameplate reads 7.5 kW, 50 Hz, 4 poles and 1455 rpm. A non-contact tacho on the shaft also reads 1455 rpm, so the motor is at full load. Step 1, field speed is 120 times 50 divided by 4, which is 1500 rpm. Step 2, slip is 1500 minus 1455, divided by 1500, which is 3%. Step 3, rotor frequency is 0.03 times 50, which is 1.5 Hz. Step 4, shaft speed is 2 pi times 1455 divided by 60, which is 152.4 radians per second. Step 5, torque is 7500 divided by 152.4, which is 49.2 newton metres. Keep guards on and hands clear. Illustrative teaching example only.' }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('MCH-02 board index must be 0 to ' + (BOARDS.length - 1));
    var p = new Pen(portrait ? 600 : 1200, portrait ? 800 : 600);
    p.parts = {};
    b.draw(p, !!portrait);
    return p;
  }
  function boards(index, portrait) {
    var p = draw(index, portrait), b = BOARDS[index];
    return { title: b.title, description: typeof b.description === 'function' ? b.description() : b.description, width: p.w, height: p.h, strokes: p.strokes };
  }

  /* ---------- moving sketches ----------
     Every frame depends only on seconds, so pause, replay and backward jumps are safe. The board's own strokes move where they can.
     dispose() removes the added ink and restores every attribute it touched. */
  var XML = 'http://www.w3.org/2000/svg', TAU = Math.PI * 2;
  function n1(v) { return Math.round(v * 10) / 10; }
  function n2(v) { return Math.round(v * 100) / 100; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { v = clamp(v); return v * v * (3 - 2 * v); }
  function wrap(v, m) { return ((v % m) + m) % m; }
  function mix(a, b, k) { return a + (b - a) * k; }

  function createSketch(svg, paths, index, portrait) {
    var p = draw(index, portrait), data = p.strokes;
    if (!paths || paths.length !== data.length) throw new Error('createSketch needs one path for each board stroke');
    var saved = [], layers = [], frames = [], over = false;

    function part(name) { if (!p.parts[name]) throw new Error('No board part called ' + name); return p.parts[name]; }
    function borrow(i) {
      var el = paths[i], old = saved.filter(function (s) { return s[0] === el; })[0];
      if (!old) saved.push(old = [el, el.getAttribute('style'), el.getAttribute('transform')]);
      return old;
    }
    function move(name, how) { part(name).forEach(function (i) { var b = borrow(i); b[0].setAttribute('transform', how + (b[2] ? ' ' + b[2] : '')); }); }
    function hide(name) { part(name).forEach(function (i) { borrow(i)[0].style.setProperty('visibility', 'hidden', 'important'); }); }
    function fade(name, k) { part(name).forEach(function (i) { borrow(i)[0].style.setProperty('opacity', String(n2(k * (data[i].opacity || 1))), 'important'); }); }
    function turn(name, deg, cx, cy) { move(name, 'rotate(' + n2(deg) + ' ' + n1(cx) + ' ' + n1(cy) + ')'); }

    function put(g, el, before) { if (before) el.parentNode.insertBefore(g, el); else el.parentNode.insertBefore(g, el.nextSibling); }
    function layer(i, before) {
      var g = document.createElementNS(XML, 'g');
      [['aria-hidden', 'true'], ['data-sketch', ''], ['pointer-events', 'none']].forEach(function (a) { g.setAttribute(a[0], a[1]); });
      put(g, paths[i], before); layers.push(g);
      return g;
    }
    function after(name) { var l = part(name); return layer(l[l.length - 1]); }
    function under(name) { return layer(part(name)[0], true); }
    function top() { return layer(paths.length - 1); }
    function group(g) { return g.appendChild(document.createElementNS(XML, 'g')); }
    function path(g, d, color, width, fill) {
      var el = document.createElementNS(XML, 'path');
      el.setAttribute('d', d);
      el.style.cssText = 'fill:' + (fill || 'none') + ';stroke:' + (color || 'none') + ';stroke-width:' + (width || 0) + ';stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:none;stroke-dashoffset:0;opacity:1;visibility:visible;transition:none;animation:none';
      return g.appendChild(el);
    }
    function dot(g, rad, color, rim) { return path(g, 'M' + -rad + ' 0A' + rad + ' ' + rad + ' 0 1 1 ' + rad + ' 0A' + rad + ' ' + rad + ' 0 1 1 ' + -rad + ' 0Z', rim || PAPER, 2.5, color); }
    function place(el, x, y) { el.setAttribute('transform', 'translate(' + n2(x) + ' ' + n2(y) + ')'); }
    function show(el, k) { el.style.opacity = String(n2(clamp(k))); }
    function seg(x1, y1, x2, y2) { return 'M' + n1(x1) + ' ' + n1(y1) + 'L' + n1(x2) + ' ' + n1(y2); }
    function flow(g, d, color, width, speed) {
      var el = path(g, d, color, width), span = n1(width * 2.2) + n1(width * 3.6);
      el.style.strokeDasharray = n1(width * 2.2) + ' ' + n1(width * 3.6);
      frames.push(function (t) { el.style.strokeDashoffset = String(n1(-wrap(t * speed, span))); });
      return el;
    }
    // Hand-lettered live value. Redrawn only when the words change.
    function live(g, x, y, size, options) {
      var now = null, box = group(g);
      return function (s) {
        if (s === now) return;
        now = s;
        while (box.firstChild) box.removeChild(box.firstChild);
        var q = new Pen(p.w, p.h);
        q.seed = 500; q.text(s, x, y, size, options);
        q.strokes.forEach(function (k) { path(box, k.d, k.color, k.width); });
      };
    }

    /* ---------- 1. field, bars and torque, then the rotor shown at field speed ---------- */
    function chaseSketch() {
      var v = p.spot, T = 16, SHOWN = 0.1, FIELD_TURN = 60; // slip drawn at 10%, field at 60 degrees a second
      function caught(t) { return ease((t - 10) / 1.2) - ease((t - 14.8) / 1.2); }
      function area(u) { return u <= 0 ? 0 : u >= 1 ? u - 0.5 : u * u * u - u * u * u * u / 2; } // integral of ease
      function lagged(t) { // seconds spent slipping, exact at any moment
        var n = Math.floor(t / T), f = function (s) { return s - 1.2 * (area((s - 10) / 1.2) - area((s - 14.8) / 1.2)); };
        return n * f(T) + f(t - n * T);
      }
      var glow = after('rotor'), bars = [];
      for (var i = 0; i < BARS; i++) bars.push([0, 1].map(function (into) { // trade marks: dot is out of the page, cross is into it
        var b = group(glow), q = v.R * 0.05;
        dot(b, v.R * 0.095, i ? ALU_FILL : PAINT, INK);
        if (into) { path(b, seg(-q, -q, q, q), INK, 3.5); path(b, seg(-q, q, q, -q), INK, 3.5); } else dot(b, v.R * 0.028, INK, INK);
        return b;
      }));
      var hooks = part('hooks'), g = top();
      var runs = hooks.filter(function (n, k) { return k % 2 === 0; }).map(function (n) { return flow(g, data[n].d, PAPER, 2.6, 34); });
      frames.push(function (t) {
        var field = t * FIELD_TURN, rotor = field - FIELD_TURN * SHOWN * lagged(t), cut = 1 - caught(wrap(t, T)), k, a, b;
        turn('poles', wrap(field, 360), v.cx, v.cy);
        for (k = 0; k < 4; k++) {
          a = (field - 90 + k * 90) * Math.PI / 180; b = -Math.PI / 2 + k * Math.PI / 2;
          move('letter' + k, 'translate(' + n2((Math.cos(a) - Math.cos(b)) * v.R * 0.83) + ' ' + n2((Math.sin(a) - Math.sin(b)) * v.R * 0.83) + ')');
        }
        turn('rotor', wrap(rotor, 360), v.cx, v.cy); turn('rotorArrow', wrap(rotor, 360), v.cx, v.cy);
        bars.forEach(function (d, n) {
          var deg = rotor - 90 + n * 360 / BARS, rad = deg * Math.PI / 180, flux = Math.cos((deg + 90 - field) * 2 * Math.PI / 180) * cut;
          d.forEach(function (el, m) { place(el, v.cx + Math.cos(rad) * v.R * 0.45, v.cy + Math.sin(rad) * v.R * 0.45); show(el, (m ? -flux : flux) * 1.15); });
        });
        runs.forEach(function (el) { show(el, cut); });
        fade('hooks', 0.2 + 0.8 * cut);
        fade('caught', 0.45 + 0.55 * (1 - cut));
      });
    }

    /* ---------- 2. three field turns at true 3% slip ---------- */
    function slipSketch() {
      var v = p.spot, RUN = 9, T = 13, arcs = under('fieldHand'), arc = path(arcs, 'M0 0', HI.yellow, v.R * 0.15), g = top();
      var say = live(g, p.lag[0], p.lag[1], p.lag[2], { bold: true });
      var b = p.bars, gap = path(under('gap'), 'M' + n1(b.x + b.short + 3) + ' ' + n1(b.y + b.h + 16) + 'L' + n1(b.x + b.w - 2) + ' ' + n1(b.y + b.h + 16) + 'L' + n1(b.x + b.w - 2) + ' ' + n1(b.y + 2 * b.h + 14) + 'L' + n1(b.x + b.short + 3) + ' ' + n1(b.y + 2 * b.h + 14) + 'Z', null, 0, CORAL);
      hide('lagArc'); hide('lagText');
      frames.push(function (t) {
        var s = wrap(t, T), done = clamp(s / RUN), field = 1080 * done, lag = field * FULL, a0 = (field - lag - 90) * Math.PI / 180, a1 = (field - 90) * Math.PI / 180, d = '';
        turn('fieldHand', wrap(field, 360), v.cx, v.cy); turn('rotorHand', wrap(field - lag + 1080 * FULL, 360), v.cx, v.cy);
        for (var i = 0; i <= 8; i++) d += (i ? 'L' : 'M') + n1(v.cx + Math.cos(mix(a0, a1, i / 8)) * v.R * 0.6) + ' ' + n1(v.cy + Math.sin(mix(a0, a1, i / 8)) * v.R * 0.6);
        arc.setAttribute('d', d); show(arc, lag * 2);
        ['handNames', 'lagWhen'].forEach(function (n) { fade(n, done === 1 ? 0.12 + 0.88 * ease((s - RUN) / 0.5) : 0.12); });
        say(lag.toFixed(1) + '\u00b0');
        show(gap, 0.35 + 0.25 * Math.sin(t * TAU / 2));
      });
    }

    /* ---------- 3. one time cursor on both waves. The slow wave carries on from pass to pass ---------- */
    function hzSketch() {
      var w = p.waves, T = 9, hz = [HZ, HZ * FULL], colors = [FIELD, ROTOR];
      hide('wave0'); hide('wave1');
      var g = after('wave1'), beam = path(g, seg(0, w.y[0] - w.amp - 8, 0, w.base), INK, 2.5), clock = dot(top(), 7, INK); place(clock, w.x, w.base);
      var traces = hz.map(function (f, k) { return { old: path(g, 'M0 0', colors[k], k ? 7 : 5), now: path(g, 'M0 0', colors[k], k ? 7 : 5), dot: dot(g, 8, colors[k]) }; });
      function wave(k, pass, from, to) {
        if (to - from < 0.001) return 'M0 0';
        var n = Math.max(1, Math.ceil((to - from) * (k ? 40 : 240))), d = '';
        for (var i = 0; i <= n; i++) { var u = mix(from, to, i / n); d += (i ? 'L' : 'M') + n1(w.x + w.w * u) + ' ' + n1(w.y[k] - w.amp * Math.sin(TAU * hz[k] * SPAN * (u + pass))); }
        return d;
      }
      frames.push(function (t) {
        var e = t / T, pass = Math.floor(e), u = e - pass, x = w.x + w.w * u;
        place(beam, x, 0); place(clock, x, w.base);
        traces.forEach(function (r, k) {
          r.now.setAttribute('d', wave(k, pass, 0, u)); show(r.now, u > 0.001 ? 1 : 0);
          r.old.setAttribute('d', wave(k, Math.max(0, pass - 1), Math.min(1, u + 0.03), 1)); show(r.old, u < 0.965 ? 0.3 : 0);
          place(r.dot, x, w.y[k] - w.amp * Math.sin(TAU * hz[k] * SPAN * (u + pass)));
        });
      });
    }

    /* ---------- 4. run up from start, load to the peak, then back to full load ---------- */
    function curveSketch() {
      var c = p.plot, T = 16, run = 1 - FULL, peak = 1 - PEAK_SLIP;
      function speedAt(s) { return s < 6 ? run * ease((s - 0.5) / 5) : mix(run, peak, ease((s - 7) / 3) - ease((s - 12) / 2.5)); }
      var low = under('curve'), rule = path(low, 'M0 0', GREY, 3), drop = path(low, 'M0 0', GREY, 3), trail = path(low, 'M0 0', HI.yellow, 17);
      rule.style.strokeDasharray = drop.style.strokeDasharray = '2 9';
      hide('point');
      var g = after('point'), calm = dot(g, 12, PAINT, INK), hot = dot(g, 12, CORAL, INK);
      frames.push(function (t) {
        var s = wrap(t, T), u = speedAt(s), q = torqueAt(1 - u), x = c.x + c.w * u, y = c.y - c.unit * q, d = '', over1 = s > 6.5 ? clamp((q - 1) / 0.4) : 0;
        for (var i = 0; i <= 40; i++) { var v = u * i / 40; d += (i ? 'L' : 'M') + n1(c.x + c.w * v) + ' ' + n1(c.y - c.unit * torqueAt(1 - v)); }
        trail.setAttribute('d', d); show(trail, s < 6 ? 1 : 1 - (s - 6));
        rule.setAttribute('d', seg(c.x, y, x, y)); drop.setAttribute('d', seg(x, y, x, c.y));
        place(calm, x, y); place(hot, x, y); show(hot, over1);
        fade('peakNote', 0.35 + 0.65 * clamp((q - 2.6) / 0.4) * (s > 6.5 ? 1 : 0));
        fade('runNote', 0.35 + 0.65 * clamp((u - 0.955) / 0.012));
        fade('fullNote', 0.15 + 0.85 * clamp((u - 0.955) / 0.012));
        fade('running', 0.6 + 0.4 * clamp((u - 0.955) / 0.012));
      });
    }

    /* ---------- 5. boxes go on and off, the motor finds its new speed ---------- */
    function loadSketch() {
      var c = p.conveyor, T = 20, span = c.w * 0.86, x0 = c.x + c.w * 0.07, floor = c.y - c.R - 7, most = slipAt(2), last = [2, 1, most, most, currentAt(most), 2]; // each bar is full at 200% load, or at field speed
      function loadAt(t) { t = wrap(t, T); return 1 + ease((t - 4) / 2) - 1.5 * ease((t - 10) / 2.5) + 0.5 * ease((t - 17) / 1.5); }
      hide('boxes');
      var g = after('boxes'), slots = [0, 1, 2, 3].map(function () {
        var b = group(g), h = c.b / 2;
        path(b, 'M' + -h + ' 0L' + -h + ' ' + -c.b + 'L' + h + ' ' + -c.b + 'L' + h + ' 0Z', INK, 4, '#e9c79b'); path(b, seg(0, -c.b + 1, 0, -c.b * 0.62), COPPER, 5);
        return b;
      });
      var belt = after('belt'), above = top();
      flow(belt, seg(c.x, c.y - c.R - 3, c.x + c.w, c.y - c.R - 3), PAPER, 2.6, 42); flow(belt, seg(c.x + c.w, c.y + c.R + 3, c.x, c.y + c.R + 3), PAPER, 2.6, 42);
      var marks = p.rows.map(function (q) { return path(above, 'M' + n1(q.x) + ' ' + n1(q.y) + 'L' + n1(q.x + q.w) + ' ' + n1(q.y) + 'L' + n1(q.x + q.w) + ' ' + n1(q.y + q.h) + 'L' + n1(q.x) + ' ' + n1(q.y + q.h) + 'Z', CORAL, 4); });
      var meters = p.gauges.map(function (q, i) { path(above, seg(q.x, q.y, q.x + 104, q.y), STEEL2, 9); return path(above, 'M0 0', i === 1 ? CORAL : i ? ROTOR : GREEN, 9); });
      frames.push(function (t) {
        var L = loadAt(t), s = slipAt(loadAt(Math.max(0, t - 0.35))), q = [L, 1 - s, s, s, currentAt(s), torqueAt(s)];
        meters.forEach(function (el, i) { var m = p.gauges[i]; el.setAttribute('d', seg(m.x, m.y, m.x + 104 * q[i] / last[i], m.y)); });
        marks.forEach(function (el, i) { show(el, 1 - Math.abs(L - LOADS[i]) / 0.12); });
        slots.forEach(function (b, j) { // 0 always, then 2, 1 and 3 as the load grows
          var on = [1, (L - 1) / 0.5, (L - 0.5) / 0.5, (L - 1.5) / 0.5][j], at = wrap(t * 42 + span * (j + 0.5) / 4, span);
          place(b, x0 + at, floor - 40 * (1 - ease(on))); show(b, Math.min(clamp(on), at / 16, (span - at) / 16));
        });
        for (var n = 0; n < 2; n++) turn('spokes' + n, wrap(t * 42 / c.R * 180 / Math.PI, 360), c.x + c.w * n, c.y);
      });
    }

    /* ---------- 6. the tacho sees the mark once a turn while the steps are read in order ---------- */
    function exampleSketch() {
      var s = p.shaft, EACH = 3, T = EACH * 5 + 1, g = after('mark');
      hide('mark'); fade('beam', 0.25);
      var mark = path(g, seg(s.at - 5, 0, s.at + 5, 0), PAINT, s.h * 0.8), key = path(g, seg(s.left + 7, 0, s.right - 8, 0), GREY, 3);
      var flash = path(after('beam'), seg(s.at, s.low - 5, s.at, s.y + s.h + 7), CORAL, 7);
      var swipes = p.steps.map(function (q, i) { return path(under('step' + i), 'M0 0', i === 4 ? HI.yellow : HI.green, q.h * 0.85); });
      frames.push(function (t) {
        var a = t * TAU / 1.6, u = wrap(t, T);
        [[mark, 0], [key, Math.PI]].forEach(function (e) { place(e[0], 0, s.y - Math.cos(a + e[1]) * (s.h - 4)); show(e[0], Math.sin(a + e[1]) * 2.5); });
        show(flash, (-Math.cos(a) - 0.8) * 6); // the mark has rolled round to face the tacho below
        swipes.forEach(function (el, i) {
          var q = p.steps[i], k = ease((u - i * EACH) / 0.8), pad = q.h * 0.4;
          el.setAttribute('d', seg(q.x + pad, q.y, q.x + pad + Math.max(1, (q.w - pad * 2) * k), q.y));
          show(el, k ? (i === 4 ? T - u : u < (i + 1) * EACH ? 1 : 1 - (u - (i + 1) * EACH) / 0.5) : 0);
        });
      });
    }

    function render(seconds) {
      if (over) return;
      var t = Number(seconds);
      if (!isFinite(t) || t < 0) t = 0;
      frames.forEach(function (f) { f(t); });
    }
    function dispose() {
      if (over) return;
      over = true;
      layers.forEach(function (g) { if (g.parentNode) g.parentNode.removeChild(g); });
      saved.forEach(function (s) { [['style', s[1]], ['transform', s[2]]].forEach(function (a) { if (a[1] === null) s[0].removeAttribute(a[0]); else s[0].setAttribute(a[0], a[1]); }); });
      layers = []; saved = []; frames = [];
    }
    try { [chaseSketch, slipSketch, hzSketch, curveSketch, loadSketch, exampleSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ---------- */
  var POINTS = [
    { load: 100, view: 'floor' }, // field and rotor both turn forward
    { load: 100, view: 'floor' }, // three field turns, 32.4 degrees behind, as on the dial
    { load: 100, view: 'ride' },  // the rotor drifts back slowly: 1.5 Hz
    { load: 300, view: 'floor' }, // peak torque on the curve
    { load: 200, view: 'ride' },  // the 200% row, seen as a bigger lag
    { load: 100, view: 'floor' }  // the worked example
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('MCH-02 preset point must be 1 to ' + POINTS.length);
    return { load: q.load, slipModel: '3', poles: '4', zoom: 'all', view: q.view, phase: 0, playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['mch-02'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
