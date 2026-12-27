/* ENG-EMT-001 · Studio v1 rollout · boards/mch-04.js · LESSON-MCH-04
   Star and delta terminal connections and reversal. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['mch-04'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. Supply values come from ECD.course.countries.AU.
   415 V and 240 V on nameplates are labelled examples and match labs/mch-04.js. Teaching sketches. The maker's diagram comes first. */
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
    '\u0394': [68, '34,1 5,98! 64,97! 34,1'],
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
  // Named groups of strokes, so the moving sketch never has to guess which ink is which.
  pen.part = function (name, draw) {
    var from = this.strokes.length;
    draw.call(this);
    var list = this.parts[name] || (this.parts[name] = []);
    for (var i = from; i < this.strokes.length; i++) list.push(i);
    return this;
  };

  /* ---------- lesson colours and numbers ---------- */
  var ROTOR = COPPER, PAINT = '#ffb000', GOLD = '#e0ad4b', ROOT3 = Math.sqrt(3), RAD = Math.PI / 180;
  var WIND = ['#7a48c2', GREEN, COPPER], LEAD = { R: ['Red', '#c22a2a'], W: ['White', PAPER], B: ['Blue', '#1f3f96'] };
  var PLATE = 415, FLC = 20, TIMES = 6; // example nameplate and starting multiple, as in labs/mch-04.js
  function supply() {
    var ecd = typeof window !== 'undefined' && window.ECD, au = ecd && ecd.course && ecd.course.countries && ecd.course.countries.AU || {};
    return { line: au.lineVolts || 400, phase: au.phaseVolts || 230, hertz: au.hertz || 50, siteLine: au.siteLineVolts || 415, sitePhase: au.sitePhaseVolts || 240 };
  }
  function whole(v) { return String(Math.round(v)); }
  function onSite(v) { return v.sitePhase + '/' + v.siteLine + ' V very standard on site'; }
  function nominal(v) { return 'Nominal ' + v.phase + '/' + v.line + ' V, ' + v.hertz + ' Hz'; }

  /* ---------- shared shapes ---------- */
  function coilPoints(x1, y1, x2, y2, n, amp) {
    var len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, lead = len * 0.16, step = (len - lead * 2) / n, pts = [[x1, y1]], i, j, u, v;
    for (i = 0; i < n; i++) for (j = i ? 1 : 0; j <= 4; j++) { u = lead + step * (i + j / 4); v = amp * Math.sin(Math.PI * j / 4); pts.push([x1 + ux * u + uy * v, y1 + uy * u - ux * v, j % 4 === 0]); }
    pts.push([x2, y2]);
    return pts;
  }
  function wire(p, pts, key, width) { // the white lead has a dark edge so it shows on a white board
    if (key === 'W') p.path(pts, INK, width + 5);
    p.path(pts, LEAD[key][1], width);
  }
  // Terminal board: U1 V1 W1 over W2 U2 V2. links is 'star', 'delta' or nothing. leadTop is where the supply leads start.
  function terminals(p, o) {
    var i, xs = [0, 1, 2].map(function (n) { return o.x + o.dx * n; }), y2 = o.y + o.dy, pad = o.size + 28, b = 11, names = ['U1', 'V1', 'W1', 'W2', 'U2', 'V2'];
    p.box(o.x - 40, o.y - pad, o.dx * 2 + 88 + o.size, o.dy + pad * 2, INK, 5, '#f3ecda', 8);
    if (o.lead !== undefined) ['R', 'W', 'B'].forEach(function (key, n) { p.part('lead' + n, function () { wire(p, [[xs[n], o.lead], [xs[n], o.y - 8]], key, 7); }); });
    if (o.links === 'star') for (i = 0; i < 2; i++) p.part('link' + i, function () { p.box(xs[i] - b, y2 - b, o.dx + b * 2, b * 2, '#6f4d0c', 4, GOLD, 8); });
    if (o.links === 'delta') for (i = 0; i < 3; i++) p.part('link' + i, function () { p.box(xs[i] - b, o.y - b, b * 2, o.dy + b * 2, '#6f4d0c', 4, GOLD, 8); });
    names.forEach(function (s, n) {
      var x = xs[n % 3], y = n < 3 ? o.y : y2;
      p.oval(x, y, 9, 9, INK, 4, PAPER);
      p.text(s, x + 17, n < 3 ? y - 14 : y + o.size + 13, o.size, { bold: true, color: o.tint ? WIND[[0, 1, 2, 2, 0, 1][n]] : INK });
    });
    p.board = { xs: xs, y1: o.y, y2: y2, dx: o.dx, dy: o.dy, lead: o.lead };
  }
  function corner(cx, cy, R, i) { return [cx + R * Math.sin(i * 120 * RAD), cy - R * Math.cos(i * 120 * RAD)]; }
  function windings(p, cx, cy, R, kind, size) {
    for (var i = 0; i < 3; i++) (function (i) {
      var a = corner(cx, cy, R, i), b = kind === 'star' ? [cx, cy] : corner(cx, cy, R, (i + 1) % 3);
      p.part('coil' + i, function () { p.path(coilPoints(a[0], a[1], b[0], b[1], kind === 'star' ? 3 : 4, R * 0.1), WIND[i], 5); });
    }(i));
    for (var n = 0; n < 3; n++) {
      var q = corner(cx, cy, R, n), mate = ['W2', 'U2', 'V2'][n], word = 'UVW'[n] + '1' + (kind === 'star' ? '' : ' ' + mate);
      p.oval(q[0], q[1], 7, 7, INK, 4, PAPER);
      if (size) p.text(word, q[0], n ? q[1] + size * 1.5 : q[1] - 16, size, { align: 'centre', bold: true });
    }
    if (kind === 'star') p.part('starPoint', function () { p.oval(cx, cy, 8, 8, INK, 4, HI.yellow); });
    p.wound = { cx: cx, cy: cy, R: R, kind: kind };
  }

  /* ---------- 1. six terminals, three windings ---------- */
  function six(p, tall) {
    var v = supply();
    var coils = function (xs, y1, y2, size) {
      xs.forEach(function (x, i) {
        p.part('coil' + i, function () { p.path(coilPoints(x, y1, x, y2, 4, 20), WIND[i], 6); });
        p.oval(x, y1, 7, 7, INK, 4, PAPER); p.oval(x, y2, 7, 7, INK, 4, PAPER);
        p.text('UVW'[i] + '1', x, y1 - 16, size, { align: 'centre', bold: true, color: WIND[i] }); p.text('UVW'[i] + '2', x, y2 + size * 1.45, size, { align: 'centre', bold: true, color: WIND[i] });
      });
    };
    if (tall) {
      p.title(['Six terminals,', 'three windings'], 34, 60, 40, BLUE);
      coils([110, 290, 470], 196, 326, 27);
      terminals(p, { x: 110, y: 454, dx: 130, dy: 92, size: 26, tint: true });
      p.text('Supply', 474, 462, 26); p.text('Links', 474, 556, 26);
      p.text('Lower row shifts along one place,', 34, 642, 26, { swipe: HI.yellow }); p.text('so straight links make star or delta', 34, 678, 26);
      p.text(nominal(v), 300, 716, 24, { align: 'centre' }); p.text(onSite(v), 300, 746, 23, { align: 'centre' });
      p.text('Isolate, lock off, prove dead', 300, 784, 26, { align: 'centre', color: CORAL, bold: true });
      return;
    }
    p.title(['Six terminals, three windings'], 50, 74, 46, BLUE);
    coils([110, 240, 370], 184, 388, 30);
    p.text('Each colour is one winding', 60, 482, 27);
    terminals(p, { x: 600, y: 206, dx: 150, dy: 136, size: 30, tint: true });
    p.text('Supply', 1016, 216, 28); p.text('Links', 1016, 352, 28);
    p.text('Lower row shifts along one place,', 560, 462, 27, { swipe: HI.yellow }); p.text('so straight links make star or delta', 560, 500, 27);
    p.text(nominal(v) + '. ' + onSite(v), 600, 544, 24, { align: 'centre' });
    p.text('Isolate, lock off and prove dead before opening the box', 600, 582, 26, { align: 'centre', color: CORAL, bold: true });
  }

  /* ---------- 2 and 3. the two connections ---------- */
  function colours(p, xs, y, size) { ['Red', 'White', 'Blue'].forEach(function (s, i) { p.text(s, xs[i], y, size, { align: 'centre', color: i === 1 ? INK : LEAD['RWB'[i]][1] }); }); }
  function star(p, tall) {
    var v = supply(), one = v.line + ' \u00f7 \u221a3 \u2248 ' + whole(v.line / ROOT3) + ' V', two = v.siteLine + ' \u00f7 \u221a3 \u2248 ' + whole(v.siteLine / ROOT3) + ' V';
    if (tall) {
      p.title(['Star: join W2, U2, V2'], 34, 64, 42, GREEN);
      colours(p, [82, 172, 262], 140, 24);
      terminals(p, { x: 82, y: 238, dx: 90, dy: 96, size: 24, links: 'star', lead: 154 });
      windings(p, 456, 292, 104, 'star', 25);
      p.part('off', function () { p.text('Fit links with power off', 34, 432, 26, { color: CORAL, bold: true }); });
      p.text('Star point', 456, 432, 26, { align: 'centre', swipe: HI.yellow });
      p.text('Each winding gets line \u00f7 \u221a3', 34, 492, 29, { bold: true });
      p.text(one, 34, 548, 36, { bold: true, swipe: HI.green }); p.text('(' + v.phase + ' V nominal)', 354, 546, 26);
      p.text(two, 34, 604, 32); p.text('on site', 338, 602, 26);
      p.text('Winding current = line current', 34, 660, 28);
      p.text('Run in star only if the nameplate', 34, 716, 26); p.text('says Y for this supply', 34, 752, 26);
      return;
    }
    p.title(['Star: join W2, U2 and V2'], 50, 74, 46, GREEN);
    colours(p, [106, 216, 326], 148, 26);
    terminals(p, { x: 106, y: 262, dx: 110, dy: 126, size: 27, links: 'star', lead: 164 });
    windings(p, 590, 318, 142, 'star', 28);
    p.part('off', function () { p.text('Fit links with the power off', 60, 494, 26, { color: CORAL, bold: true }); });
    p.text('Star point', 590, 494, 27, { align: 'centre', swipe: HI.yellow });
    p.text('Each winding gets', 800, 160, 29, { bold: true }); p.text('line voltage \u00f7 \u221a3', 800, 200, 29, { bold: true });
    p.text(one, 800, 268, 37, { bold: true, swipe: HI.green }); p.text('(' + v.phase + ' V nominal)', 800, 308, 26);
    p.text(two, 800, 368, 33); p.text('on site', 1094, 368, 26);
    p.text('Winding current', 800, 434, 28); p.text('= line current', 800, 472, 28);
    p.text('Run in star only if the nameplate says Y for this supply', 600, 562, 28, { align: 'centre' });
  }
  function delta(p, tall) {
    var v = supply(), amps = (FLC / ROOT3).toFixed(1);
    if (tall) {
      p.title(['Delta: three links across'], 34, 64, 40, COPPER);
      colours(p, [82, 172, 262], 140, 24);
      terminals(p, { x: 82, y: 238, dx: 90, dy: 96, size: 24, links: 'delta', lead: 154 });
      windings(p, 464, 304, 100, 'delta', 24);
      p.part('off', function () { p.text('Fit links with power off', 34, 432, 26, { color: CORAL, bold: true }); });
      p.text('U1 to W2, V1 to U2, W1 to V2', 300, 484, 28, { align: 'centre', swipe: HI.yellow });
      p.text('Each winding gets line voltage', 34, 540, 29, { bold: true });
      p.text(v.line + ' V', 34, 594, 38, { bold: true, swipe: HI.green }); p.text('nominal', 172, 592, 26); p.text(v.siteLine + ' V on site', 330, 592, 28);
      p.text('Winding current = line \u00f7 \u221a3', 34, 650, 28);
      p.text('Example: ' + FLC + ' \u00f7 \u221a3 = ' + amps + ' A', 34, 700, 31, { bold: true });
      p.text('Run in delta only if the nameplate', 34, 746, 26); p.text('says \u0394 for this supply', 34, 780, 26);
      return;
    }
    p.title(['Delta: three links across'], 50, 74, 46, COPPER);
    colours(p, [106, 216, 326], 148, 26);
    terminals(p, { x: 106, y: 262, dx: 110, dy: 126, size: 27, links: 'delta', lead: 164 });
    windings(p, 600, 338, 142, 'delta', 27);
    p.part('off', function () { p.text('Fit links with the power off', 60, 494, 26, { color: CORAL, bold: true }); });
    p.text('Each winding gets', 800, 160, 29, { bold: true }); p.text('full line voltage', 800, 200, 29, { bold: true });
    p.text(v.line + ' V', 800, 264, 40, { bold: true, swipe: HI.green }); p.text('nominal', 950, 262, 27); p.text(v.siteLine + ' V on site', 800, 312, 29);
    p.text('Winding current', 800, 374, 28); p.text('= line current \u00f7 \u221a3', 800, 412, 28);
    p.text(FLC + ' \u00f7 \u221a3 = ' + amps + ' A', 800, 468, 35, { bold: true });
    p.text('Links: U1 to W2, V1 to U2, W1 to V2', 60, 550, 28, { swipe: HI.yellow });
    p.text('Run in delta only if the', 750, 536, 25); p.text('nameplate says \u0394 for this supply', 750, 574, 25);
  }

  /* ---------- 4. nameplate against connection, on an example 415 V supply ---------- */
  var CASES = [ // plate row, column, winding volts, rated volts, verdict, colour
    [0, 0, PLATE / ROOT3, PLATE, 'Start only', 'yellow'], [0, 1, PLATE, PLATE, 'Matches', 'green'],
    [1, 0, PLATE / ROOT3, PLATE / ROOT3, 'Matches', 'green'], [1, 1, PLATE, PLATE / ROOT3, 'Too high!', 'coral']
  ];
  function match(p, tall) {
    var v = supply();
    var grid = function (px, pw, cx, cw, ys, h, size, gx, gy, gh, gw) {
      p.text('Star', cx[0] + cw / 2, ys[0] - 16, size + 3, { align: 'centre', bold: true }); p.text('Delta', cx[1] + cw / 2, ys[0] - 16, size + 3, { align: 'centre', bold: true });
      [['415 V \u0394'], ['240 V \u0394', '415 V Y']].forEach(function (lines, i) {
        p.box(px, ys[i], pw, h, INK, 5, STEEL, 9);
        lines.forEach(function (s, n) { p.text(s, px + pw / 2, ys[i] + h / 2 + size * 0.5 + (n - (lines.length - 1) / 2) * size * 1.45, size + 4, { align: 'centre', bold: true }); });
      });
      p.cells = [];
      CASES.forEach(function (c, i) {
        var x = cx[c[1]], y = ys[c[0]];
        p.part('cell' + i, function () { p.box(x, y, cw, h, INK, 4, HI[c[5]], 7); });
        p.text(whole(c[2]) + ' V', x + cw / 2, y + h * 0.43, size + 4, { align: 'centre', bold: true }); p.text(c[4], x + cw / 2, y + h * 0.82, size, { align: 'centre', bold: true, color: i === 3 ? '#a3222c' : INK });
        p.cells.push({ x: x, y: y, w: cw, h: h });
      });
      // One meter for the winding: ink is what it gets, the line is what it is made for.
      p.box(gx, gy, gw, gh, INK, 5, PAPER, 6);
      p.part('level', function () { p.box(gx + 7, gy + gh * (1 - PLATE / 480), gw - 14, gh * PLATE / 480 - 7, GREEN, 3, HI.green, 3); });
      p.part('rating', function () { p.line(gx - 14, gy + gh * (1 - PLATE / 480), gx + gw + 14, gy + gh * (1 - PLATE / 480), INK, 5); });
      p.meter = { x: gx, y: gy, w: gw, h: gh };
    };
    if (tall) {
      p.title(['Match the nameplate', 'to the supply'], 34, 60, 40, CORAL);
      p.text('Example site supply: 415 V', 34, 176, 27, { swipe: HI.blue });
      grid(30, 152, [200, 344], 130, [240, 362], 104, 23, 510, 240, 226, 48);
      p.text('Winding volts', 566, 502, 23, { align: 'right' }); p.text('Line = rating', 566, 534, 23, { align: 'right' });
      p.text('240 V \u0394 motor in delta', 34, 512, 27, { color: CORAL, bold: true }); p.text('gets 415 V: never do it', 34, 550, 27, { color: CORAL, bold: true });
      p.text('First read V, Y or \u0394, and FLC', 34, 600, 28, { swipe: HI.yellow });
      p.text(nominal(v), 34, 650, 27); p.text(onSite(v), 34, 688, 25);
      p.text('Standard: AS/NZS TBC', 34, 734, 23, { color: GREY }); p.text('Standard: IEC TBC', 34, 768, 23, { color: GREY });
      return;
    }
    p.title(['Match the nameplate to the supply'], 50, 74, 46, CORAL);
    p.text('Example site supply:', 60, 146, 27, { swipe: HI.blue }); p.text('415 V', 60, 182, 27, { swipe: HI.blue, bold: true });
    grid(60, 230, [350, 610], 230, [196, 324], 108, 27, 980, 150, 282, 76);
    p.text('Winding volts', 1018, 468, 25, { align: 'centre' }); p.text('Line = rating', 1018, 500, 25, { align: 'centre' });
    p.text('415 V on 240 V windings: never do it', 60, 486, 28, { color: CORAL, bold: true });
    p.text('First read V, Y or \u0394, and FLC', 60, 532, 27, { swipe: HI.yellow });
    p.text(nominal(v), 500, 532, 25); p.text(onSite(v), 500, 568, 24);
    p.text('Standard: AS/NZS TBC', 912, 540, 23, { color: GREY }); p.text('Standard: IEC TBC', 912, 574, 23, { color: GREY });
  }

  /* ---------- 5. star-delta start ---------- */
  function starDelta(p, tall) {
    var dol = TIMES * FLC, k = tall ? 2.35 : 2.8;
    var boxes = function (x, y, w, h, gap, size) {
      p.lamps = [];
      ['Main', 'Star', 'Delta'].forEach(function (s, i) {
        var at = x + i * (w + gap);
        p.box(at, y, w, h, INK, 4, PAPER, 7); p.part('lamp' + i, function () { p.text(s, at + w / 2, y + h / 2 + size * 0.46, size, { align: 'centre', bold: true }); });
        p.lamps.push({ x: at, y: y, w: w, h: h });
      });
    };
    var bars = function (key, x, y, step, h, size, rows) {
      p[key] = [];
      rows.forEach(function (q, i) {
        var at = y + step * i;
        p.text(q[0], x - 12, at + size * 0.46, size, { align: 'right' });
        p.part(key + i, function () { p.box(x, at - h / 2, q[1] * k, h, q[3], 4, q[4], 3); });
        p.text(q[2], x + q[1] * k + 12, at + size * 0.46, size, { bold: true });
        p[key].push({ x: x, y: at, w: q[1] * k, h: h });
      });
    };
    var amps = [['DOL', dol, dol + ' A', CORAL, HI.coral], ['Star', dol / 3, whole(dol / 3) + ' A', GREEN, HI.green], ['Full load', FLC, FLC + ' A', BLUE, HI.blue]];
    var pull = [['DOL', 100, '100%', CORAL, HI.coral], ['Star, theory', 100 / 3, 'about 33%', GREEN, HI.green], ['In practice', 25, 'about 25%', GREEN, HI.yellow]];
    if (tall) {
      p.title(['Star-delta start'], 34, 64, 44, GREEN);
      boxes(26, 112, 98, 44, 12, 25);
      windings(p, 456, 188, 76, 'star', 0);
      p.text('Links out: the starter', 26, 198, 25); p.text('changes the connection', 26, 232, 25);
      p.text('Line current', 34, 294, 27, { bold: true, color: BLUE });
      bars('amps', 180, 330, 40, 26, 24, amps);
      p.text('Starting torque, % of DOL', 34, 466, 27, { bold: true, color: BLUE });
      bars('pull', 180, 502, 40, 26, 24, pull);
      p.text('Example: 415 V \u0394, FLC ' + FLC + ' A, DOL ' + TIMES + '\u00d7', 300, 642, 25, { align: 'centre' });
      p.text('Often 6 to 8\u00d7: check maker\'s data', 300, 680, 24, { align: 'centre' });
      p.text('Motor must be \u0394 rated for the supply', 300, 726, 26, { align: 'centre', swipe: HI.yellow }); p.text('Light starting loads only', 300, 768, 27, { align: 'centre', swipe: HI.yellow });
      return;
    }
    p.title(['Star-delta start'], 50, 74, 46, GREEN);
    boxes(60, 130, 130, 50, 16, 28);
    windings(p, 200, 330, 104, 'star', 0);
    p.text('Links out:', 330, 300, 27, { bold: true }); p.text('starter does', 330, 338, 27); p.text('the change', 330, 374, 27);
    p.text('Line current', 640, 146, 29, { bold: true, color: BLUE });
    bars('amps', 760, 186, 48, 32, 26, amps);
    p.text('Starting torque, % of DOL', 640, 342, 29, { bold: true, color: BLUE });
    bars('pull', 760, 382, 46, 32, 26, pull);
    p.text('Example: 415 V \u0394, FLC ' + FLC + ' A, DOL ' + TIMES + '\u00d7', 60, 478, 24);
    p.text('Often 6 to 8\u00d7: check maker\'s data', 60, 518, 24);
    p.text('Must be \u0394 rated for this supply. Light starting loads only', 60, 566, 29, { swipe: HI.yellow });
  }

  /* ---------- 6. reversing ---------- */
  function reverse(p, tall) {
    var panel = function (n, x, y, dx, top, R, size) { // three leads down to U1 V1 W1, then the shaft end
      var xs = [0, 1, 2].map(function (i) { return x + dx * i; }), foot = y - 9, order = n ? [1, 0, 2] : [0, 1, 2], cy = y + size * 1.9 + R, cx = x + dx;
      colours(p, xs, top - 14, size);
      ['R', 'W', 'B'].forEach(function (key, i) {
        var to = xs[order[i]];
        p.part('lead' + n + i, function () { wire(p, to === xs[i] ? [[to, top], [to, foot]] : [[xs[i], top], [xs[i], top + 14], [to, foot - 14], [to, foot]], key, 7); });
      });
      xs.forEach(function (at, i) { p.oval(at, y, 9, 9, INK, 4, PAPER); p.text('UVW'[i] + '1', at, y + size * 1.5, size, { align: 'centre', bold: true }); });
      p.oval(cx, cy + 8, R, R, INK, 5, STEEL); p.oval(cx, cy + 8, R * 0.42, R * 0.42, INK, 4, STEEL2);
      p.part('mark' + n, function () { p.line(cx, cy + 8 - R * 0.08, cx, cy + 8 - R * 0.38, CORAL, 6); });
      p.part('spin' + n, function () { p.arrow(round(cx, cy + 8, R * 0.7, R * 0.7, n ? -0.4 : -2.74, n ? -4 : 4), n ? CORAL : BLUE, 5, 14); });
      p.part('way' + n, function () { p.text(n ? 'Anticlockwise' : 'Clockwise', cx, cy + R + 8 + size * 1.5, size + 1, { align: 'centre', bold: true, color: n ? CORAL : BLUE }); });
      p['panel' + n] = { xs: xs, top: top, foot: foot, y: y, cx: cx, cy: cy + 8, R: R };
    };
    var chain = function (lines, x, y, gap, size) {
      lines.forEach(function (s, i) {
        p.part('do' + i, function () { p.text(s, x, y + gap * i, size, { bold: !i, color: i ? INK : CORAL }); });
        if (i) p.arrow([[x - 12, y + gap * (i - 1) - size * 0.4], [x - 32, y + gap * (i - 0.5) - size * 0.4], [x - 12, y + gap * i - size * 0.4]], GREEN, 5, 13);
      });
    };
    var steps = ['Isolate, lock off, prove dead', 'Swap any two supply leads', 'Check supply phase rotation', 'Bump test, not coupled', 'Isolate, then couple the pump'];
    if (tall) {
      p.title(['Reverse: swap any two leads'], 34, 60, 37, BLUE);
      panel(0, 72, 250, 86, 146, 50, 25); panel(1, 362, 250, 86, 146, 50, 25);
      p.text('Viewed from the shaft end', 300, 482, 24, { align: 'centre' });
      chain(steps, 80, 532, 43, 28);
      p.text('Moving all three along one place', 300, 748, 25, { align: 'centre', swipe: HI.yellow }); p.text('does not reverse it', 300, 782, 25, { align: 'centre', swipe: HI.yellow });
      return;
    }
    p.title(['Reverse: swap any two leads'], 50, 74, 46, BLUE);
    panel(0, 96, 276, 100, 160, 66, 27); panel(1, 426, 276, 100, 160, 66, 27);
    p.text('Viewed from the shaft end', 361, 572, 25, { align: 'centre' });
    chain(steps, 750, 170, 62, 27);
    p.text('Moving all three along', 716, 494, 27, { swipe: HI.yellow }); p.text('one place does not reverse it', 716, 534, 27, { swipe: HI.yellow });
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: six, title: 'Six Terminals, Three Windings', about: function () { var v = supply(); return 'A three-phase motor has three separate windings: U1 to U2, V1 to V2 and W1 to W2. In the terminal box the top row is U1, V1, W1 and takes the supply. The lower row is usually W2, U2, V2, one place along, so straight links can make star or delta. The nominal supply is ' + v.phase + '/' + v.line + ' V at ' + v.hertz + ' Hz, and ' + v.sitePhase + '/' + v.siteLine + ' V is still very standard on site. Isolate, lock off and prove dead before opening the box.'; } },
    { draw: star, title: 'Star Connection', about: function () { var v = supply(); return 'Two links join W2, U2 and V2 to make the star point. The red, white and blue supply leads go to U1, V1 and W1. Each winding gets line voltage divided by root 3. ' + v.line + ' divided by root 3 is about ' + whole(v.line / ROOT3) + ' V, called ' + v.phase + ' V nominal. ' + v.siteLine + ' divided by root 3 is about ' + whole(v.siteLine / ROOT3) + ' V on site. Winding current equals line current. Run in star only if the nameplate gives Y for this supply. Links are fitted with the power off.'; } },
    { draw: delta, title: 'Delta Connection', about: function () { var v = supply(); return 'Three links join U1 to W2, V1 to U2 and W1 to V2. The windings form a triangle, so each winding gets full line voltage: ' + v.line + ' V nominal, or ' + v.siteLine + ' V on site. Winding current is line current divided by root 3. For an example ' + FLC + ' A line current that is ' + (FLC / ROOT3).toFixed(1) + ' A. Run in delta only if the nameplate gives delta for this supply. Links are fitted with the power off.'; } },
    { draw: match, title: 'Match the Nameplate to the Supply', about: function () { var v = supply(); return 'Two example nameplates on an example 415 V site supply. A 415 V delta motor matches in delta. In star its windings get 240 V, which is for starting only. A motor marked 240 V delta, 415 V star matches in star. In delta its 240 V windings would get 415 V, which is too high, so never do it. The nominal supply is ' + v.phase + '/' + v.line + ' V, and ' + v.sitePhase + '/' + v.siteLine + ' V is still very standard on site. AS/NZS and IEC references are separate and to be confirmed.'; } },
    { draw: starDelta, title: 'Star\u2013Delta Start', about: function () { return 'A star-delta starter takes the place of the links. It starts the motor in star, opens the star contactor, then closes the delta contactor. Example motor: 415 V delta, full-load line current ' + FLC + ' A. Direct-on-line starting current at ' + TIMES + ' times is ' + TIMES * FLC + ' A. In star the line starting current is one third, ' + whole(TIMES * FLC / 3) + ' A. Starting torque is one third in theory and about 25% in practice as quoted by makers. Direct-on-line starting current is typically about 6 to 8 times full-load current, so check the data from the maker. It only suits a motor rated for delta on that supply, with a light starting load. The 3D view shows the same starter, with the links out. ' + onSite(supply()) + '. Standard: AS/NZS TBC. Standard: IEC TBC. They are separate.'; } },
    { draw: reverse, title: 'Reverse: Swap Any Two Leads', about: function () { return 'Two drawings of the supply leads at U1, V1 and W1. With red, white, blue the shaft turns clockwise viewed from the shaft end. With red and white swapped it turns anticlockwise. The real supply order must be checked. Steps: isolate, lock off and prove dead. Swap any two supply leads. Check supply phase rotation with a phase-rotation meter. Bump test with the motor not coupled. Isolate again, then couple the pump. Moving all three leads along one place does not reverse the motor.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('MCH-04 board index must be 0 to ' + (BOARDS.length - 1));
    var p = new Pen(portrait ? 600 : 1200, portrait ? 800 : 600);
    p.parts = {};
    b.draw(p, !!portrait);
    return p;
  }
  function boards(index, portrait) {
    var p = draw(index, portrait), b = BOARDS[index];
    return { title: b.title, description: b.about(), width: p.w, height: p.h, strokes: p.strokes };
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

    function tint(name) { var i = part(name)[part(name).length - 1]; return data[i]; }

    /* ---------- 1. one winding at a time, on the coil and at its two terminals ---------- */
    function sixSketch() {
      var EACH = 2.6, b = p.board, g = top(), ends = [[0, 4], [1, 5], [2, 3]];
      var sets = [0, 1, 2].map(function (i) {
        var s = group(g), d = tint('coil' + i), run = flow(s, d.d, PAPER, 2.6, 26);
        var rings = ends[i].map(function (n) { return path(s, 'M-17 0A17 17 0 1 1 17 0A17 17 0 1 1 -17 0Z', WIND[i], 6); });
        rings.forEach(function (el, k) { place(el, b.xs[ends[i][k] % 3], k ? b.y2 : b.y1); });
        run.style.strokeLinecap = 'butt';
        return s;
      });
      frames.push(function (t) {
        var u = wrap(t, EACH * 3);
        sets.forEach(function (s, i) { var k = u - i * EACH, on = clamp(Math.min(k / 0.3 + (i || t >= EACH * 3 ? 0 : 1), (EACH - k) / 0.3)); show(s, on); fade('coil' + i, 0.3 + 0.7 * on); });
      });
    }

    /* ---------- 2 and 3. links go on dead, then the supply comes on ---------- */
    function connect(kind) {
      var T = 13, b = p.board, w = p.wound, n = kind === 'star' ? 2 : 3, g = top();
      var glow = [0, 1, 2].map(function (i) { return path(under('coil' + i), tint('coil' + i).d, HI.yellow, 20); });
      var leads = [0, 1, 2].map(function (i) { return dot(g, 7, PAINT, INK); });
      var currents = [];
      for (var i = 0; i < 3; i++) for (var k = 0; k < 2; k++) currents.push([dot(g, 6, WIND[i]), i, k]);
      frames.push(function (t) {
        var u = wrap(t, T), on = clamp((u - 4) / 0.3) * clamp((11 - u) / 0.3), away = ease((u - 11.4) / 1.4), a = t * 3;
        for (var i = 0; i < n; i++) {
          var k = (1 - ease((u - i * 0.9) / 1.4)) + away;
          move('link' + i, 'translate(' + n1(kind === 'star' ? 0 : -14 * k) + ' ' + n1(b.dy * (kind === 'star' ? 0.42 : 0.34) * k) + ')'); fade('link' + i, 1 - 0.75 * k);
        }
        fade('off', on ? 0.25 : 1);
        for (i = 0; i < 3; i++) {
          show(glow[i], on * Math.abs(Math.sin(a - i * TAU / 3)));
          place(leads[i], b.xs[i], mix(b.lead, b.y1, 0.42) + 20 * Math.sin(a - i * TAU / 3)); show(leads[i], on);
        }
        currents.forEach(function (c) {
          var from = corner(w.cx, w.cy, w.R, c[1]), to = kind === 'star' ? [w.cx, w.cy] : corner(w.cx, w.cy, w.R, (c[1] + 1) % 3), m = 0.35 + 0.3 * c[2] + 0.1 * Math.sin(a - c[1] * TAU / 3);
          place(c[0], mix(from[0], to[0], m), mix(from[1], to[1], m)); show(c[0], on);
        });
      });
    }
    function starSketch() { connect('star'); }
    function deltaSketch() { connect('delta'); }

    /* ---------- 4. the meter tries all four cases. The wrong one is a drawing only ---------- */
    function matchSketch() {
      var m = p.meter, EACH = 3, T = EACH * 4, g = top(), low = after('level'), FULL = 480;
      hide('level'); hide('rating');
      var fills = ['yellow', 'green', 'green', 'coral'].map(function (c) { return path(low, 'M0 0', HI[c], m.w - 16); }), rate = path(low, seg(m.x - 14, 0, m.x + m.w + 14, 0), INK, 5);
      fills.forEach(function (el) { el.style.strokeLinecap = 'butt'; });
      var frame = path(g, 'M0 0', INK, 9);
      frames.push(function (t) {
        var u = wrap(t, T), n = Math.floor(u / EACH), s = u - n * EACH, c = CASES[n], q = p.cells[n], last = CASES[(n + 3) % 4], k = ease(s / 0.9);
        var volts = c[2] * k, base = m.y + m.h - 6, pulse = n === 3 ? 1 + 0.5 * Math.sin(s * 9) : 1;
        fills.forEach(function (el, i) { el.setAttribute('d', seg(m.x + m.w / 2, base, m.x + m.w / 2, base - Math.max(0.1, (m.h - 6) * volts / FULL))); show(el, i === n ? 1 : 0); });
        place(rate, 0, m.y + m.h * (1 - mix(last[3], c[3], ease(s / 0.5)) / FULL));
        frame.setAttribute('d', 'M' + n1(q.x) + ' ' + n1(q.y) + 'L' + n1(q.x + q.w) + ' ' + n1(q.y) + 'L' + n1(q.x + q.w) + ' ' + n1(q.y + q.h) + 'L' + n1(q.x) + ' ' + n1(q.y + q.h) + 'Z');
        frame.style.strokeWidth = String(n1(7 * pulse)); frame.style.stroke = n === 3 ? CORAL : INK;
        CASES.forEach(function (e, i) { fade('cell' + i, i === n ? 1 : 0.35); });
      });
    }

    /* ---------- 5. main and star, a short gap, then main and delta ---------- */
    function starDeltaSketch() {
      var T = 13, w = p.wound, OPEN = 5, SHUT = 6.2, OFF = 11.6;
      [0, 1, 2].forEach(function (i) { hide('coil' + i); });
      var g = after('coil2'), glow = [], coils = [], over1 = top();
      [0, 1, 2].forEach(function (i) { glow.push(path(g, 'M0 0', HI.yellow, 18)); });
      [0, 1, 2].forEach(function (i) { coils.push(path(g, 'M0 0', WIND[i], 5)); });
      var lit = p.lamps.map(function (b, i) { return path(under('lamp' + i), seg(b.x + b.h * 0.45, b.y + b.h / 2, b.x + b.w - b.h * 0.45, b.y + b.h / 2), i ? HI.yellow : HI.green, b.h - 12); });
      var rows = [['amps', 1], ['pull', 1], ['pull', 2], ['amps', 2]].map(function (e) { var q = p[e[0]][e[1]]; return [q, path(over1, 'M0 0', e[1] === 2 && e[0] === 'amps' ? BLUE : GREEN, 9)]; });
      frames.push(function (t) {
        var u = wrap(t, T), k = ease((u - OPEN) / (SHUT - OPEN)) - ease((u - OFF - 0.2) / 1.1), inStar = u < OPEN, inDelta = u >= SHUT && u < OFF, on = inStar || inDelta;
        [u < OFF, inStar, inDelta].forEach(function (x, i) { show(lit[i], x ? 1 : 0); });
        for (var i = 0; i < 3; i++) {
          var a = corner(w.cx, w.cy, w.R, i), b = corner(w.cx, w.cy, w.R, (i + 1) % 3);
          var d = coilPoints(a[0], a[1], mix(w.cx, b[0], k), mix(w.cy, b[1], k), 4, w.R * 0.1).map(function (q, n) { return (n ? 'L' : 'M') + n1(q[0]) + ' ' + n1(q[1]); }).join('');
          coils[i].setAttribute('d', d); glow[i].setAttribute('d', d); show(glow[i], on ? Math.abs(Math.sin(t * 3 - i * TAU / 3)) : 0);
        }
        fade('starPoint', 1 - k);
        rows.forEach(function (e, i) {
          var q = e[0], grow = i < 3 ? ease(u / 0.8) : ease((u - SHUT) / 0.8);
          e[1].setAttribute('d', seg(q.x + 7, q.y, q.x + 7 + Math.max(0.1, (q.w - 14) * grow), q.y)); show(e[1], i < 3 ? (inStar ? 1 : 0) : (inDelta ? 1 : 0));
        });
      });
    }

    /* ---------- 6. clockwise, stop and isolate, swap two leads, check rotation, then a short bump anticlockwise ---------- */
    function reverseSketch() {
      var T = 16, a = p.panel0, b = p.panel1, g = top(), RATE = 200, STOP = 3.5, SWAP = 5.7, CHECK = 8.2, BUMP = 10.4, DONE = 12.6, RESET = 15.6, low = after('lead12');
      function area(v) { return v <= 0 ? 0 : v >= 1 ? v - 0.5 : v * v * v - v * v * v * v / 2; } // integral of ease
      // Speed and distance turned for a run that starts at `from` and stops at `to`, exact at any moment.
      function speed(u, from, to) { return ease((u - from) / 0.8) - ease((u - to + 0.8) / 0.8); }
      function turned(u, from, to) { return RATE * 0.8 * (area((u - from) / 0.8) - area((u - to + 0.8) / 0.8)); }
      var one = turned(T, 0, STOP), two = turned(T, BUMP, DONE);
      ['lead10', 'lead11', 'lead12'].forEach(hide);
      var wires = [0, 1, 2].map(function (i) { return [i === 1 ? path(low, 'M0 0', INK, 12) : null, path(low, 'M0 0', LEAD['RWB'[i]][1], 7)]; });
      var pulses = [a, b].map(function (q) { return q.xs.map(function (x) { var el = path(g, 'M-16 0A16 16 0 1 1 16 0A16 16 0 1 1 -16 0Z', PAINT, 6); place(el, x, q.y); return el; }); });
      frames.push(function (t) {
        var lap = Math.floor(t / T), u = t - lap * T, swap = u < RESET ? ease((u - SWAP - 0.2) / 2) : 0, v0 = speed(u, 0, STOP), v1 = speed(u, BUMP, DONE), seen = Math.max(v1, u < DONE ? ease((u - CHECK) / 0.3) : 0), wt = t * 3.4;
        turn('mark0', wrap(lap * one + turned(u, 0, STOP), 360), a.cx, a.cy); turn('mark1', wrap(-lap * two - turned(u, BUMP, DONE), 360), b.cx, b.cy);
        fade('spin0', 0.2 + 0.8 * v0); fade('spin1', 0.2 + 0.8 * v1); fade('way1', u < RESET ? 0.2 + 0.8 * ease((u - CHECK) / 0.5) : 0.2);
        wires.forEach(function (e, i) {
          var x = b.xs[i], to = i === 2 ? x : mix(x, b.xs[1 - i], swap), d = 'M' + n1(x) + ' ' + n1(b.top) + 'C' + n1(x) + ' ' + n1(mix(b.top, b.foot, 0.55)) + ' ' + n1(to) + ' ' + n1(mix(b.top, b.foot, 0.45)) + ' ' + n1(to) + ' ' + n1(b.foot);
          e.forEach(function (el) { if (el) { el.setAttribute('d', d); show(el, Math.abs(u - RESET) / 0.35); } }); // the leads fade out before the drawing starts again
        });
        // The supply peaks red, then white, then blue. Swapping two leads changes which terminal gets each peak.
        pulses.forEach(function (set, n) { set.forEach(function (el, i) { var phase = n ? [1, 0, 2][i] : i; show(el, Math.max(0, Math.cos(wt - phase * TAU / 3)) * (n ? seen : v0)); }); });
        var now = u < STOP ? -1 : u < SWAP ? 0 : u < CHECK ? 1 : u < BUMP ? 2 : u < DONE ? 3 : 4;
        for (var i = 0; i < 5; i++) fade('do' + i, now < 0 || i === now ? 1 : 0.3);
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
    try { [sixSketch, starSketch, deltaSketch, matchSketch, starDeltaSketch, reverseSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     bits: 24 is star, 7 is delta. order and swaps go together, so the next swap in the lesson follows on. */
  var POINTS = [
    { bits: '0', nameplate: 'd', pos: '1', still: true },                                          // no links yet: six separate terminals
    { bits: '24', nameplate: 'y', pos: '8', run: 'jog' },                             // star, right for this nameplate
    { bits: '7', nameplate: 'd', pos: '1', run: 'jog' },                              // delta, right for this nameplate
    { bits: '7', nameplate: 'y', pos: '1', still: true },                                          // the wrong match. The machine stays isolated and blocks it
    { bits: '0', nameplate: 'd', pos: '1', run: 'jog', demo: 'move', starter: 'on' }, // links out: a star-delta starter makes star, then delta
    { bits: '7', nameplate: 'd', pos: '1', run: 'jog', order: 'WRB', swaps: 1 }       // two leads swapped: anticlockwise
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('MCH-04 preset point must be 1 to ' + POINTS.length);
    return { demo: q.demo || 'set', bits: q.bits, nameplate: q.nameplate, order: q.order || 'RWB', swaps: q.swaps || 0, pos: q.pos, run: q.run || 'off', starter: q.starter || 'off', flc: FLC, mult: TIMES, phase: 0, playing: !q.still };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['mch-04'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
