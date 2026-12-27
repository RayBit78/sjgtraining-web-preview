/* ENG-EMT-001 · Studio v1 rollout · boards/mch-09.js · LESSON-MCH-09
   Motor protection. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['mch-09'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. Supply values come from ECD.course.countries.AU.
   The 11 kW, 415 V motor is the labelled syllabus example. Curves use the same teaching model as labs/mch-09.js.
   Not a trip curve and not a selection tool. No preset turns phase failure protection off. */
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
  GLYPH['?'] = [50, '5,18 20,1 42,10 42,32 25,52 24,72|24,93 26,99'];
  var RED = '#c8202c', DEEP = '#1f4b9c', AMBER = '#d9912b', PAINT = '#ffb000', TINT = [RED, PAPER, DEEP];
  var KW = 11, VOLTS = 415, PF = 0.85, EFF = 88, ROOT3 = Math.sqrt(3), FLC = fullLoad(VOLTS), LOOP = FLC / ROOT3, LOST = FLC * ROOT3;
  var SPAN = 100, EVENT = 35, WARM = 120, TRIP = 1.1, LIMIT = 1.25, START = 6.5, DT = 0.5; // as in labs/mch-09.js
  function fullLoad(volts) { return KW * 1000 / (ROOT3 * volts * PF * EFF / 100); }
  function amps(v) { return v.toFixed(1) + ' A'; }
  // One run with the dial set to full-load current in the supply line: line current, overload heat and winding heat.
  function run(event) {
    var out = [], heat = 0, off = null, last = Math.exp(-DT / WARM);
    for (var i = 0; i <= SPAN / DT; i++) {
      var t = i * DT, begin = event === 'starts' ? t % 20 : t, line = 1 + (START - 1) * Math.exp(-Math.pow(begin / 2.5, 2));
      if (event === 'starts' && begin >= 16) line = 0;
      if (event === 'over' && t >= EVENT) line = 1.5;
      if (off !== null) line = 0;
      if (i) heat = line * line + (heat - line * line) * last;
      out.push({ t: t, line: line, relay: heat / TRIP, winding: heat / LIMIT });
      if (off === null && heat >= TRIP) off = t;
    }
    return { points: out, off: off };
  }

  // Supply wording for board 1 and its description. Volts and hertz come from the one country profile in shell/course.js.
  function supply() {
    var au = window.ECD.course.countries.AU;
    return {
      nominal: au.phaseVolts + '/' + au.lineVolts + ' V nominal at ' + au.hertz + ' Hz',
      site: au.sitePhaseVolts + '/' + au.siteLineVolts + ' V still very standard on site',
      asnzs: 'Standard: AS/NZS TBC', iec: 'Standard: IEC TBC'
    };
  }

  /* ---------- shared pictures ---------- */
  // White needs a dark edge to show on a white board.
  function wire(p, pts, color, width) { if (color === PAPER) p.path(pts, INK, width + 4); p.path(pts, color, width); }
  function lines(p, list, x, y, gap, size, o) { list.forEach(function (s, i) { p.text(s, x, y + gap * i, size, o); }); }
  // Current above, heat below, on one time scale. Current is squeezed above twice full load, as in the lesson.
  function plot(p, event, span, x, w, cy, ch, hy, hh, size) {
    var r = run(event), X = function (t) { return x + w * t / span; };
    var C = function (v) { return cy - ch * (v <= 2 ? v * 0.35 : 0.7 + (v - 2) / 5 * 0.3); }, H = function (v) { return hy - hh * v; };
    var seen = r.points.filter(function (q) { return q.t <= span; });
    p.arrow([[x, cy], [x, cy - ch - 8]], INK, 4, 13); p.line(x, cy, x + w, cy, INK, 4);
    p.arrow([[x, hy], [x, hy - hh - 26]], INK, 4, 13); p.arrow([[x, hy], [x + w + 16, hy]], INK, 4, 13);
    p.text('1\u00d7', x - 12, C(1) + size * 0.45, size, { align: 'right' }); p.text('Trip', x - 12, H(1) + size * 0.45, size, { align: 'right', color: CORAL });
    p.line(x, C(1), x + w, C(1), GREEN, 3); p.line(x, H(1), x + w, H(1), CORAL, 3);
    p.part('current', function () { p.path(seen.map(function (q) { return [X(q.t), C(q.line), true]; }), BLUE, 5); });
    p.part('winding', function () { p.path(seen.map(function (q) { return [X(q.t), H(q.winding), true]; }), COPPER, 5); });
    p.part('relay', function () { p.path(seen.map(function (q) { return [X(q.t), H(q.relay), true]; }), AMBER, 6); });
    p.part('off', function () { p.oval(X(r.off), H(1), 9, 9, INK, 4, HI.coral); });
    p.text('Time', x + w, hy + size * 1.35, size, { align: 'right' });
    p.plot = { x: x, w: w, span: span, X: X, C: C, H: H, cy: cy, ch: ch, hy: hy, hh: hh, run: seen, off: r.off };
  }

  /* ---------- 1. two jobs ---------- */
  function jobs(p, tall) {
    var v = supply();
    var chain = function (x0, xs, y, w, h, size, motor) {
      var end = xs[2] + w, k = motor.k, box = [motor.x - 34 * k, motor.y - 87 * k], to = [[end, y], [end + (box[0] - end) * 0.42, y - 4], [end + (box[0] - end) * 0.6, box[1] + 2], box];
      p.line(x0, y, xs[0], y, INK, 6); p.line(xs[0] + w, y, xs[1], y, INK, 6); p.line(xs[1] + w, y, xs[2], y, INK, 6); p.path(to, INK, 6);
      ['Fuses', 'Contactor', 'Overload'].forEach(function (s, i) { p.box(xs[i], y - h / 2, w, h, INK, 4, PAPER, 8); p.text(s, xs[i] + w / 2, y - h / 2 - 14, size, { align: 'centre', bold: true }); });
      var f = xs[0], c = xs[1], o = xs[2];
      p.box(f + w * 0.2, y - 15, w * 0.6, 30, INK, 4, '#f3efe2', 5);
      p.part('link', function () { p.line(f + 5, y, f + w - 5, y, COPPER, 5); });
      p.line(c + 5, y, c + w * 0.27, y, INK, 5); p.line(c + w * 0.73, y, c + w - 5, y, INK, 5);
      p.part('blade', function () { p.line(c + w * 0.27, y, c + w * 0.73, y, COPPER, 8); });
      p.oval(c + w * 0.27, y, 6, 6, INK, 4, PAPER); p.oval(c + w * 0.73, y, 6, 6, INK, 4, PAPER);
      p.path([[o + 5, y], [o + w * 0.25, y, true], [o + w * 0.25, y - 20, true], [o + w * 0.75, y - 20, true], [o + w * 0.75, y, true], [o + w - 5, y]], INK, 5);
      p.part('strip', function () { p.line(o + w * 0.22, y + h * 0.3, o + w * 0.78, y + h * 0.3, AMBER, 8); });
      p.machine(motor.x, motor.y, k, 14 * k);
      p.text('Motor', motor.x, motor.y + 98 * k + size * 1.25, size, { align: 'centre', bold: true });
      p.chain = { blade: [c + w * 0.27, y], strip: [o + w * 0.22, y + h * 0.3], w: w, link: [f + w / 2, y],
        d: 'M' + x0 + ' ' + y + 'L' + r(o + w * 0.25) + ' ' + y + 'L' + r(o + w * 0.25) + ' ' + (y - 20) + 'L' + r(o + w * 0.75) + ' ' + (y - 20) + 'L' + r(o + w * 0.75) + ' ' + y + 'L' + r(end) + ' ' + y + curve(to).replace(/^M[^LC]*/, '') };
    };
    if (tall) {
      p.title(['Two different jobs'], 34, 66, 44, CORAL);
      chain(12, [36, 178, 320], 196, 116, 92, 23, { x: 520, y: 208, k: 0.5 });
      p.part('jobA', function () { p.text('Overload', 34, 322, 30, { bold: true, swipe: HI.yellow }); lines(p, ['A bit too high, for too long', 'The overload heats and trips', 'The contactor opens'], 34, 362, 36, 26); });
      p.part('jobB', function () { p.text('Short circuit', 34, 488, 30, { bold: true, swipe: HI.coral }); lines(p, ['Very high fault current', 'HRC fuses or a magnetic trip', 'clear it fast'], 34, 528, 36, 26); });
      lines(p, ['An overload relay is not made', 'to break a short circuit'], 300, 650, 32, 25, { align: 'centre', color: CORAL });
      p.text(v.nominal, 300, 720, 22, { align: 'centre' });
      p.text(v.site, 300, 748, 22, { align: 'centre' });
      p.text(v.asnzs, 34, 783, 22, { color: GREY }); p.text(v.iec, 566, 783, 22, { color: GREY, align: 'right' });
      return;
    }
    p.title(['Two different jobs'], 50, 74, 46, CORAL);
    chain(50, [110, 326, 542], 210, 156, 106, 26, { x: 900, y: 214, k: 0.8 });
    p.part('jobA', function () { p.text('Overload', 50, 324, 31, { bold: true, swipe: HI.yellow }); lines(p, ['A bit too high, for too long', 'The overload heats up and trips', 'The contactor opens'], 50, 366, 37, 27); });
    p.part('jobB', function () { p.text('Short circuit', 640, 356, 31, { bold: true, swipe: HI.coral }); lines(p, ['Very high fault current', 'HRC fuses or a magnetic trip', 'clear it fast'], 640, 396, 35, 27); });
    p.text('An overload relay is not made', 50, 486, 26, { color: CORAL }); p.text('to break a short circuit', 50, 518, 26, { color: CORAL });
    p.text(v.nominal, 640, 510, 25);
    p.text(v.site, 640, 542, 25);
    p.text(v.asnzs, 50, 576, 23, { color: GREY }); p.text(v.iec, 640, 576, 23, { color: GREY });
  }

  /* ---------- 2. full-load current and the dial ---------- */
  function dialAngle(v) { return (135 + 270 * (v - 3) / 39) * Math.PI / 180; } // 3 A to 42 A, as on the 3D starter
  function current(p, tall) {
    var rated = window.ECD.course.countries.AU.lineVolts; // the 3D motor is rated at the nominal supply, so its dial is a separate job
    var plate = function (x, y, w, h, size) {
      p.box(x, y, w, h, INK, 5, STEEL, 10);
      p.text('Example nameplate', x + w / 2, y + h * 0.27, size, { align: 'centre', bold: true });
      p.text(KW + ' kW', x + 24, y + h * 0.58, size); p.text(VOLTS + ' V', x + w - 24, y + h * 0.58, size, { align: 'right' });
      p.text('pf ' + PF, x + 24, y + h * 0.87, size); p.text('eff ' + EFF + '%', x + w - 24, y + h * 0.87, size, { align: 'right' });
    };
    var dial = function (cx, cy, R, size) {
      p.oval(cx, cy, R, R, INK, 5, HI.yellow);
      [3, 10, 20, 30, 42].forEach(function (n) { var a = dialAngle(n); p.line(cx + Math.cos(a) * R * 0.76, cy + Math.sin(a) * R * 0.76, cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92, INK, 4); });
      p.text('3 A', cx - R * 0.92, cy + R * 0.78 + size * 0.5, size, { align: 'right' }); p.text('42 A', cx + R * 0.92, cy + R * 0.78 + size * 0.5, size);
      var a = dialAngle(FLC);
      p.part('needle', function () { p.arrow([[cx, cy], [cx + Math.cos(a) * R * 0.7, cy + Math.sin(a) * R * 0.7]], CORAL, 7, 15); });
      p.oval(cx, cy, R * 0.09, R * 0.09, INK, 4, STEEL2);
      p.part('dialText', function () { p.text(amps(FLC), cx, cy + R * 0.62, size + 2, { align: 'centre', bold: true }); });
      p.dial = { cx: cx, cy: cy, R: R, say: [cx, cy + R * 0.62, size + 2] };
    };
    var top = KW + ' 000', bottom = '\u221a3 \u00d7 ' + VOLTS + ' \u00d7 ' + PF + ' \u00d7 ' + EFF / 100;
    if (tall) {
      p.title(['Full-load current'], 34, 66, 44, BLUE);
      plate(34, 116, 300, 142, 25);
      dial(470, 190, 78, 22);
      p.part('step0', function () { p.text('I = P \u00f7 (\u221a3 \u00d7 V_L \u00d7 pf \u00d7 eff)', 300, 332, 30, { align: 'centre' }); });
      p.part('step1', function () { p.fraction('I =', top, bottom, 70, 408, 30, HI.blue); });
      p.part('step2', function () { p.text('= ' + amps(FLC), 300, 528, 46, { align: 'centre', bold: true }); }); p.ring(300, 508, 146, 44, CORAL, 5);
      p.text('Syllabus example, 415 V', 300, 602, 26, { align: 'centre', swipe: HI.yellow });
      p.part('step3', function () { lines(p, ['Overload in the supply line:', 'set the dial to ' + amps(FLC)], 300, 646, 36, 28, { align: 'centre' }); });
      p.text('Use the real nameplate on a real job', 300, 720, 24, { align: 'centre' });
      p.text('3D motor: ' + rated + ' V. Work out its own dial', 300, 753, 24, { align: 'centre', color: GREEN });
      p.text('AS/NZS 3000 rule TBC. IEC separate, TBC', 300, 786, 22, { align: 'centre', color: GREY });
      return;
    }
    p.title(['Full-load current sets the dial'], 50, 74, 46, BLUE);
    plate(50, 130, 380, 160, 28);
    dial(240, 428, 104, 24);
    p.text('Overload dial', 240, 572, 25, { align: 'centre' });
    p.part('step0', function () { p.text('I = P \u00f7 (\u221a3 \u00d7 V_L \u00d7 pf \u00d7 eff)', 520, 164, 34); });
    p.part('step1', function () { p.fraction('I =', top, bottom, 520, 248, 34, HI.blue); });
    p.part('step2', function () { p.text('= ' + amps(FLC), 690, 376, 48, { align: 'centre', bold: true }); }); p.ring(690, 354, 156, 46, CORAL, 6);
    p.text('Syllabus example,', 880, 350, 27, { swipe: HI.yellow }); p.text('415 V', 880, 390, 27, { swipe: HI.yellow });
    p.part('step3', function () { p.text('Overload in the supply line: dial to ' + amps(FLC), 520, 444, 28); });
    p.text('Use the real nameplate on a real job', 520, 486, 26);
    p.text('3D motor: rated ' + rated + ' V. Work out its own dial', 520, 526, 26, { color: GREEN });
    p.text('AS/NZS 3000 rule TBC. IEC separate, TBC', 520, 568, 24, { color: GREY });
  }

  /* ---------- 3. heat builds, then it trips ---------- */
  function heat(p, tall) {
    if (tall) {
      p.title(['Heat builds, then it trips'], 34, 64, 40, AMBER);
      plot(p, 'over', SPAN, 82, 484, 272, 146, 452, 104, 23);
      p.text('Start', 118, 156, 24, { bold: true }); p.part('mark', function () { p.text('Overload: 1.5\u00d7', 262, 172, 24, { bold: true, color: CORAL }); });
      p.part('ride', function () { p.text('Slow enough to ride through a start', 300, 524, 25, { align: 'centre' }); });
      p.part('trip', function () { p.text('Overload trips before the winding limit', 300, 564, 25, { align: 'centre', swipe: HI.green }); });
      p.text('Overload heat', 40, 614, 25, { color: '#a06510', bold: true }); p.text('Winding heat', 560, 614, 25, { color: COPPER, bold: true, align: 'right' });
      p.text('Dial too low: nuisance trip', 40, 664, 26);
      p.text('Dial too high: winding cooks first', 40, 704, 26, { color: CORAL });
      p.text('Teaching model. Time is squeezed', 300, 768, 24, { align: 'centre', color: GREY });
      return;
    }
    p.title(['Heat builds, then it trips'], 50, 74, 46, AMBER);
    plot(p, 'over', SPAN, 112, 620, 318, 180, 540, 134, 25);
    p.text('Start', 156, 164, 26, { bold: true }); p.part('mark', function () { p.text('Overload: 1.5\u00d7', 340, 194, 26, { bold: true, color: CORAL }); });
    p.part('ride', function () { p.text('Slow enough to ride', 790, 160, 28); p.text('through a normal start', 790, 196, 28); });
    p.part('trip', function () { p.text('Overload trips before', 790, 256, 28, { swipe: HI.green }); p.text('the winding limit', 790, 294, 28, { swipe: HI.green }); });
    p.text('Overload heat', 790, 350, 27, { color: '#a06510', bold: true }); p.text('Winding heat', 790, 388, 27, { color: COPPER, bold: true });
    p.text('Dial too low:', 790, 440, 26); p.text('nuisance trip', 970, 440, 26);
    p.text('Dial too high: the winding', 790, 480, 26, { color: CORAL }); p.text('overheats first', 790, 514, 26, { color: CORAL });
    p.text('Teaching model. Time squeezed', 790, 566, 24, { color: GREY });
  }

  /* ---------- 4. overload inside the delta loop ---------- */
  // Coil along any line from a to b. Bumps sit on the left as you travel.
  function side(a, b, from, to, loops, tall) {
    var L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, out = [];
    function at(s, h) { return [a[0] + ux * s + uy * h, a[1] + uy * s - ux * h]; }
    out.push(at(0, 0).concat(true), at(L * from, 0).concat(true));
    for (var i = 0; i < loops; i++) for (var k = 1; k <= 4; k++) out.push(at(L * (from + (to - from) * (i + k / 4) / loops), tall * Math.sin(Math.PI * k / 4)).concat(k === 4));
    out.push(at(L, 0).concat(true));
    return out;
  }
  function loop(p, tall) {
    var tri = function (A, B, C, tails, half, size) {
      p.sides = [[A, B], [B, C], [C, A]];
      p.tails = tails;
      tails.forEach(function (t, i) { wire(p, t, TINT[i], 7); });
      p.sides.forEach(function (s, i) {
        p.path(side(s[0], s[1], 0.42, 0.86, 4, -15), COPPER, 6);
        var x = s[0][0] + (s[1][0] - s[0][0]) * 0.22, y = s[0][1] + (s[1][1] - s[0][1]) * 0.22;
        p.part('relay' + i, function () { p.box(x - half, y - half, half * 2, half * 2, INK, 4, HI.yellow, 5); });
        p.oval(s[0][0], s[0][1], 8, 8, INK, 4, STEEL2);
      });
      tails.forEach(function (t, i) { p.text('L' + (i + 1), t[0][0] + (i === 2 ? -4 : 4), t[0][1] - 16, size, { bold: true, align: i === 2 ? 'right' : 'left' }); });
    };
    var sum = FLC.toFixed(1) + ' \u00f7 \u221a3 = ' + amps(LOOP), rough = '0.58 \u00d7 ' + FLC.toFixed(1) + ' = ' + amps(0.58 * Number(FLC.toFixed(1)));
    if (tall) {
      p.title(['Inside the delta loop'], 34, 66, 44, GREEN);
      tri([300, 156], [450, 392], [150, 392], [[[34, 156], [300, 156]], [[546, 392], [450, 392]], [[54, 392], [150, 392]]], 17, 25);
      p.box(34, 442, 26, 26, INK, 4, HI.yellow, 5); p.text('Overload in each winding', 76, 465, 26);
      p.part('lineText', function () { p.text('Line current: ' + amps(FLC), 34, 516, 28, { swipe: HI.blue }); });
      p.part('coilText', function () { p.text('Winding current:', 34, 562, 28, { swipe: '#ffd3a6' }); });
      p.text(sum, 300, 624, 38, { align: 'centre', bold: true }); p.ring(300, 607, 212, 38, CORAL, 5);
      p.text('Rounded: ' + rough, 300, 682, 25, { align: 'centre' });
      p.text('Left at ' + amps(FLC) + ' it may not trip', 300, 724, 26, { align: 'centre', color: CORAL });
      p.text('Syllabus example, 415 V. Rule TBC', 300, 772, 24, { align: 'centre', color: GREY });
      return;
    }
    p.title(['Overload inside the delta loop'], 50, 74, 46, GREEN);
    tri([330, 160], [500, 440], [160, 440], [[[50, 160], [330, 160]], [[620, 440], [500, 440]], [[50, 440], [160, 440]]], 19, 27);
    p.box(50, 500, 28, 28, INK, 4, HI.yellow, 5); p.text('Overload pole in each winding', 94, 525, 27);
    p.text('Syllabus example, 415 V. Setting rule TBC', 50, 574, 24, { color: GREY });
    p.part('lineText', function () { p.text('Line current: ' + amps(FLC), 700, 164, 31, { swipe: HI.blue }); });
    p.part('coilText', function () { p.text('Winding current:', 700, 224, 31, { swipe: '#ffd3a6' }); });
    p.text(sum, 910, 306, 42, { align: 'centre', bold: true }); p.ring(910, 287, 232, 44, CORAL, 6);
    p.text('Rounded: ' + rough, 700, 386, 28);
    p.text('In the loop the overload sees', 700, 440, 27); p.text('winding current, so set it lower', 700, 476, 27);
    p.text('Left at ' + amps(FLC) + ' it may not trip', 700, 530, 28, { color: CORAL });
  }

  /* ---------- 5. one phase lost ---------- */
  function phase(p, tall) {
    var feed = function (x, end, ys, cx, cy, R, gap, size) {
      p.feeds = [];
      ys.forEach(function (y, i) {
        var stop = cx - Math.sqrt(R * R - (y - cy) * (y - cy));
        if (i) wire(p, [[x, y], [stop, y]], TINT[i], 7);
        else { wire(p, [[x, y], [gap, y]], RED, 7); wire(p, [[gap + 46, y], [stop, y]], RED, 7); p.part('cross', function () { p.line(gap + 10, y - 13, gap + 36, y + 13, CORAL, 6); p.line(gap + 36, y - 13, gap + 10, y + 13, CORAL, 6); }); }
        p.text('L' + (i + 1), x - 10, y + size * 0.42, size, { align: 'right', bold: true });
        p.feeds.push({ x: x, y: y, end: stop });
      });
      p.oval(cx, cy, R, R, INK, 6, STEEL);
      p.part('hot', function () { p.oval(cx, cy, R * 0.72, R * 0.72, CORAL, 7, HI.coral); });
      p.text('Motor', cx, cy + size * 0.4, size, { align: 'centre', bold: true });
      p.gap = { x: gap, y: ys[0] }; p.motor = { cx: cx, cy: cy, R: R };
    };
    var bars = function (x, ys, h, unit, size) {
      p.bars = ys.map(function (y, i) {
        p.text('L' + (i + 1), x - 12, y + h / 2 + size * 0.42, size, { align: 'right', bold: true });
        p.part('bar' + i, function () { p.box(x, y, i ? LOST * unit : 8, h, INK, 4, [HI.coral, '#f1f3f5', HI.blue][i], 3); });
        p.part('amps' + i, function () { p.text(i ? amps(LOST) : '0.0 A', x + LOST * unit + 14, y + h / 2 + size * 0.45, size, { bold: true }); });
        return { x: x, y: y, h: h, unit: unit, say: [x + LOST * unit + 14, y + h / 2 + size * 0.45, size] };
      });
      p.line(x + FLC * unit, ys[0] - 12, x + FLC * unit, ys[2] + h + 12, GREEN, 4);
      p.text('Full load ' + amps(FLC), x + FLC * unit, ys[2] + h + 14 + size * 1.15, size - 2, { align: 'centre', color: GREEN });
    };
    if (tall) {
      p.title(['When one phase is lost'], 34, 66, 42, CORAL);
      feed(70, 0, [156, 208, 260], 476, 208, 82, 190, 25);
      bars(86, [334, 382, 430], 34, 9.4, 25);
      p.part('rise', function () { p.text(FLC.toFixed(1) + ' \u00d7 \u221a3 = ' + amps(LOST), 300, 562, 36, { align: 'centre', bold: true, swipe: HI.yellow }); });
      p.text('L2 and L3 rise at the same load', 300, 610, 26, { align: 'centre' });
      p.part('burn', function () { p.text('Windings can overheat and burn out', 300, 652, 25, { align: 'centre', color: CORAL }); });
      p.part('relay', function () { lines(p, ['Phase failure relay trips early.', 'It does not wait for the heat'], 300, 700, 34, 26, { align: 'centre', swipe: HI.green }); });
      p.text('Teaching model, 415 V example', 300, 782, 23, { align: 'centre', color: GREY });
      return;
    }
    p.title(['When one phase is lost'], 50, 74, 46, CORAL);
    feed(96, 0, [168, 240, 312], 530, 240, 104, 240, 28);
    bars(760, [146, 204, 262], 40, 8.4, 27);
    p.part('rise', function () { p.text(FLC.toFixed(1) + ' \u00d7 \u221a3 = ' + amps(LOST), 50, 418, 40, { bold: true, swipe: HI.yellow }); });
    p.text('L2 and L3 rise at the same shaft load', 50, 470, 27);
    p.part('burn', function () { p.text('Windings can overheat and burn out', 50, 516, 27, { color: CORAL }); });
    p.part('relay', function () { lines(p, ['Phase failure relay', 'trips early. It does not', 'wait for the heat'], 760, 420, 42, 29, { swipe: HI.green }); });
    p.text('Teaching model, 415 V example', 50, 568, 24, { color: GREY });
  }

  /* ---------- 6. repeat starts, and the rest of the job ---------- */
  function repeat(p, tall) {
    if (tall) {
      p.title(['Repeat starts add heat'], 34, 66, 42, COPPER);
      plot(p, 'starts', 40, 82, 484, 252, 122, 412, 88, 23);
      p.text('Start 1', 122, 160, 23, { bold: true }); p.text('Start 2', 368, 160, 23, { bold: true });
      p.part('trip', function () { p.text('No time to cool: it trips', 300, 484, 27, { align: 'centre', swipe: HI.coral, bold: true }); });
      p.part('cause', function () { p.text('Find the cause before resetting', 300, 530, 27, { align: 'centre', swipe: HI.green }); });
      lines(p, ['Low volts: more current under load', 'High volts: hot iron, tired insulation', 'Thermistor: senses winding heat', 'Hot, dusty, wet or hazardous areas', 'may need special gear'], 40, 580, 36, 25);
      p.text('Isolate first. Trained people only', 300, 774, 25, { align: 'centre', color: CORAL });
      return;
    }
    p.title(['Repeat starts add heat'], 50, 74, 46, COPPER);
    plot(p, 'starts', 40, 112, 560, 296, 158, 484, 112, 25);
    p.text('Start 1', 160, 164, 26, { bold: true }); p.text('Start 2', 444, 164, 26, { bold: true });
    p.part('trip', function () { p.text('No time to cool: it trips', 740, 160, 29, { swipe: HI.coral, bold: true }); });
    p.part('cause', function () { p.text('Find the cause', 740, 216, 29, { swipe: HI.green }); p.text('before resetting', 740, 256, 29, { swipe: HI.green }); });
    lines(p, ['Low volts: more current', 'High volts: hot iron,', 'tired insulation', 'Thermistor: senses', 'the winding heat itself'], 740, 314, 36, 26);
    lines(p, ['Hot, dusty, wet or hazardous', 'areas may need special gear'], 740, 510, 36, 26);
    p.text('Isolate before setting work. Trained people only', 50, 570, 25, { color: CORAL });
  }

  /* ---------- lesson list ---------- */
  var OVER = run('over'), AGAIN = run('starts');
  var BOARDS = [
    { draw: jobs, title: 'Two Different Jobs', about: function () { var v = supply(); return 'One supply line runs through fuses, a contactor and an overload relay to a motor. The two protection jobs are different. Overload: current is somewhat too high for too long, the overload heats up and trips, and the contactor opens. Short circuit: fault current is very high, and high rupturing capacity (HRC) fuses or a magnetic trip clear it fast. An overload relay is not made to break a short circuit. Australian supply: ' + v.nominal + '. ' + v.site + '. ' + v.asnzs + '. ' + v.iec + '. The two sets of rules are separate.'; } },
    { draw: current, title: 'Full-Load Current Sets the Dial', about: function () { return 'Syllabus example on a 415 V site supply, not the nominal supply. The example nameplate reads ' + KW + ' kW, ' + VOLTS + ' V, power factor ' + PF + ' and efficiency ' + EFF + '%. Full-load current is output power divided by root 3 times line volts times power factor times efficiency. 11 000 divided by root 3 times 415 times 0.85 times 0.88 is ' + amps(FLC) + '. An overload in the supply line sees line current, so the example dial is set to ' + amps(FLC) + '. For comparison, a TECO 11 kW 4-pole motor datasheet gives 91.5% efficiency and 19.8 A. The 3D motor is rated at the ' + window.ECD.course.countries.AU.lineVolts + ' V nominal supply, so its full-load current is a little different. Work out its dial setting separately. Use the real nameplate on a real job. The setting rule is TBC against maker data and AS/NZS 3000. IEC rules are separate and TBC.'; } },
    { draw: heat, title: 'Heat Builds, Then It Trips', about: function () { return 'Two graphs on one time scale. Line current peaks at ' + START + ' times full load during the start, falls to full load, then an overload takes it to 1.5 times. Below, overload heat climbs slowly. It stays under the trip mark through the start, then reaches it during the overload and the motor is switched off. Winding heat stays under its limit. A dial set too low gives nuisance trips. A dial set too high lets the winding overheat first. This is a teaching model with time squeezed, not a manufacturer trip curve.'; } },
    { draw: loop, title: 'Overload Inside the Delta Loop', about: function () { return 'Three windings make a triangle, with one overload pole inside each side. Lines L1, L2 and L3 join at the corners. Line current is ' + amps(FLC) + '. Winding current is line current divided by root 3: ' + FLC.toFixed(1) + ' divided by root 3 is ' + amps(LOOP) + '. With the rounded 0.58 it is ' + amps(0.58 * Number(FLC.toFixed(1))) + '. An overload inside the loop sees winding current, so its setting is lower. Left at ' + amps(FLC) + ' it may not trip on an overload. Syllabus example at 415 V. The setting rule is TBC against maker data and AS/NZS 3000. IEC rules are separate and TBC.'; } },
    { draw: phase, title: 'When One Phase Is Lost', about: function () { return 'L1 is broken on the way to a running motor, the 415 V syllabus example. In this teaching model the shaft load stays the same, so current in L2 and L3 rises from ' + amps(FLC) + ' to ' + FLC.toFixed(1) + ' times root 3, which is ' + amps(LOST) + '. L1 carries nothing. The windings can overheat and burn out. A phase failure relay sees the missing phase and trips early, without waiting for the overload to heat up. In the moving sketch all three currents then drop to zero.'; } },
    { draw: repeat, title: 'Repeat Starts Add Heat', about: function () { return 'Two starts close together. Each start draws a high current and adds heat. There is no time to cool, so the overload reaches its trip mark on the second start and the motor is switched off. Find the cause before resetting. Low supply voltage can make a loaded motor draw more current. High voltage can overheat the iron and stress the insulation. A thermistor senses winding heat directly. Hot, dusty, wet or hazardous areas may need special motors and protection. Setting work is for trained and authorised people on isolated equipment. Teaching model only.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('MCH-09 board index must be 0 to ' + (BOARDS.length - 1));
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

    /* ---------- 1. an overload opens the contactor. A short circuit blows the fuse ---------- */
    function jobSketch() {
      var c = p.chain, T = 16, g = after('strip'), calm = flow(g, c.d, AMBER, 4, 46), heavy = flow(g, c.d, CORAL, 7, 90);
      var flash = path(g, seg(c.link[0] - c.w * 0.26, c.link[1], c.link[0] + c.w * 0.26, c.link[1]), PAINT, 20), burnt = path(g, seg(c.link[0] - 12, c.link[1] - 9, c.link[0] + 12, c.link[1] + 9) + seg(c.link[0] + 12, c.link[1] - 9, c.link[0] - 12, c.link[1] + 9), INK, 5);
      frames.push(function (t) {
        var s = wrap(t, T), warm = clamp((s - 2) / 4) * (s < 8.8 ? 1 : 0), open = s < 8.8 ? ease((s - 6) / 0.2) : 0, scene = Math.min(1 - ease((s - 8.3) / 0.45) + ease((s - 8.85) / 0.45), ease(s / 0.4)), over = s >= 2 && s < 6, short = s >= 11 && s < 11.35, blown = s >= 11.35;
        // The contactor never closes by itself. The picture fades out, then a new scene starts
        fade('blade', scene); fade('strip', scene);
        turn('blade', -32 * open, c.blade[0], c.blade[1]);
        turn('strip', -13 * warm, c.strip[0], c.strip[1]);
        show(calm, s > 0.4 && s < 2 || s >= 9.4 && s < 11 ? 1 : 0); show(heavy, over || short ? 1 : 0);
        show(flash, short ? 1 : blown ? 1 - (s - 11.35) / 0.4 : 0);
        fade('link', blown ? 0 : scene); show(burnt, blown ? 1 : 0);
        fade('jobA', s < 9 ? 1 : 0.35); fade('jobB', s < 9 ? 0.35 : 1);
      });
    }

    /* ---------- 2. the sum in order, then the dial comes to the answer ---------- */
    function currentSketch() {
      var T = 13, v = p.dial, rest = dialAngle(FLC) * 180 / Math.PI, say = live(top(), v.say[0], v.say[1], v.say[2], { align: 'centre', bold: true });
      hide('dialText');
      frames.push(function (t) {
        var s = wrap(t, T), at = 3 + (10 - 3) * ease((s - 0.1) / 3) + (FLC - 10) * ease((s - 6.6) / 2) - (FLC - 3) * ease((s - 12) / 1);
        turn('needle', dialAngle(at) * 180 / Math.PI - rest, v.cx, v.cy);
        say(amps(at));
        [0.2, 2.2, 4.4, 6.4].forEach(function (from, i) { fade('step' + i, 0.2 + 0.8 * ease((s - from) / 0.6) * (1 - ease((s - 12.4) / 0.5))); });
      });
    }

    /* ---------- 3 and 6. a time cursor draws current and heat together ---------- */
    function plotSketch(T, notes) {
      var c = p.plot, keys = [['current', 'line', c.C, BLUE, 5], ['winding', 'winding', c.H, COPPER, 5], ['relay', 'relay', c.H, AMBER, 6]];
      keys.forEach(function (k) { hide(k[0]); });
      var g = after('relay'), cursor = path(g, seg(0, c.cy - c.ch, 0, c.hy), GREY, 2.5);
      cursor.style.strokeDasharray = '2 8';
      var trace = keys.map(function (k) { return path(g, 'M0 0', k[3], k[4]); }), heads = keys.map(function (k) { return dot(g, 8, k[3]); });
      frames.push(function (t) {
        var s = wrap(t, T), now = Math.min(1, s / (T - 2)) * c.span, n = Math.min(c.run.length - 1, Math.floor(now / DT)), a = c.run[n], b = c.run[Math.min(c.run.length - 1, n + 1)], f = now / DT - n;
        place(cursor, c.X(now), 0);
        keys.forEach(function (k, i) {
          var d = 'M' + n1(c.X(0)) + ' ' + n1(k[2](c.run[0][k[1]])), y = k[2](mix(a[k[1]], b[k[1]], f));
          for (var j = 1; j <= n; j++) d += 'L' + n1(c.X(c.run[j].t)) + ' ' + n1(k[2](c.run[j][k[1]]));
          trace[i].setAttribute('d', d + 'L' + n1(c.X(now)) + ' ' + n1(y)); place(heads[i], c.X(now), y);
        });
        fade('off', now >= c.off ? 1 : 0);
        notes(now, now >= c.off);
      });
    }
    function heatSketch() {
      plotSketch(15, function (now, off) { fade('ride', now < EVENT ? 1 : 0.4); fade('mark', now < EVENT ? 0.12 : 1); fade('trip', off ? 1 : 0.3); });
    }
    function repeatSketch() {
      plotSketch(13, function (now, off) { fade('trip', off ? 1 : 0.3); fade('cause', off ? 1 : 0.3); });
    }

    /* ---------- 4. line current splits between two windings ---------- */
    function loopSketch() {
      var g = layer(part('relay0')[0], true);
      var outer = p.tails.map(function (q, i) { return flow(g, curve(q), i === 1 ? INK : PAPER, 3.4, 50); });
      var inner = p.sides.map(function (q) { return flow(g, curve(side(q[0], q[1], 0.42, 0.86, 4, -15)), PAPER, 2.6, 50 / ROOT3); });
      frames.push(function (t) {
        var s = wrap(t, 8), a = 0.5 + 0.5 * Math.cos(s * TAU / 8); // attention moves from the lines to the windings and back
        outer.forEach(function (el) { show(el, 0.35 + 0.65 * a); }); inner.forEach(function (el) { show(el, 1 - 0.65 * a); });
        fade('lineText', 0.45 + 0.55 * a); fade('coilText', 1 - 0.55 * a);
        [0, 1, 2].forEach(function (i) { fade('relay' + i, 1 - 0.5 * a); });
      });
    }

    /* ---------- 5. L1 goes, L2 and L3 rise, then the relay opens all three ---------- */
    function phaseSketch() {
      var T = 13, LOSE = 2.6, OFF = 7, g = after('cross'), f = p.feeds, fills = [HI.coral, '#f1f3f5', HI.blue];
      var bridge = path(g, seg(p.gap.x - 4, p.gap.y, p.gap.x + 50, p.gap.y), RED, 7);
      var moving = f.map(function (q, i) { return flow(g, seg(q.x, q.y, q.end - 5, q.y), i === 1 ? INK : PAPER, 3, 46); });
      [0, 1, 2].forEach(function (i) { hide('bar' + i); hide('amps' + i); });
      var low = after('bar2'), up = top(), bars = p.bars.map(function (b, i) { return path(low, 'M0 0', INK, 4, fills[i]); }), say = p.bars.map(function (b) { return live(up, b.say[0], b.say[1], b.say[2], { bold: true }); });
      frames.push(function (t) {
        var s = wrap(t, T), gone = ease((s - LOSE) / 0.3), on = 1 - ease((s - OFF) / 0.25), scene = ease(s / 0.6) * (1 - ease((s - 12.5) / 0.4)); // stays off once tripped. The picture fades before a new scene
        [FLC * (1 - gone), mix(FLC, LOST, gone), mix(FLC, LOST, gone)].forEach(function (a, i) {
          var b = p.bars[i], now = a * on, w = Math.max(1, now * b.unit);
          bars[i].setAttribute('d', 'M' + n1(b.x) + ' ' + n1(b.y) + 'h' + n1(w) + 'v' + n1(b.h) + 'h' + n1(-w) + 'Z');
          say[i](amps(now)); show(moving[i], now / FLC);
        });
        show(up, scene); show(low, scene); show(bridge, ease(s / 0.6) * (1 - gone)); fade('cross', gone);
        fade('hot', clamp((s - LOSE) / 4) * (1 - ease((s - OFF) / 4)));
        fade('rise', 0.3 + 0.7 * gone); fade('burn', s > LOSE + 1 && s < OFF ? 1 : 0.4); fade('relay', s > OFF ? 1 : 0.3);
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
    try { [jobSketch, currentSketch, heatSketch, loopSketch, phaseSketch, repeatSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets ----------
     Every one sets the example motor again, so nothing is left over from earlier work.
     Points 2 and 4 start with the dial too low, the safe side, so the apprentice works out the setting. They never start it too high.
     Phase failure protection is always on here. The apprentice can switch it off in the lesson to compare. Events open just before they happen.
     In Step mode and reduced motion nothing plays, so the event has already happened, or the whole run is shown. */
  var POINTS = [
    { event: 'short', phase: 120 },                          // the fuses clear it
    { event: 'run', dial: 15, phase: 1 },                    // nuisance trip until the dial is set
    { event: 'over', phase: 120 },                           // heat builds and it trips
    { event: 'run', dial: 8, place: 'delta', phase: 1 },     // inside the loop, too low until it is set
    { event: 'phase', phase: 120 },                          // L1 lost, phase failure trip
    { event: 'starts', phase: 1 }                            // the second start trips it
  ];
  function still() { var now = window.ECD.current; return !!(now && now.id === 'mch-09' && now.store && now.store.get().stepMode); }
  function preset(point) {
    var q = POINTS[point - 1], suits = Math.round(fullLoad(window.ECD.course.countries.AU.lineVolts) * 10) / 10; // the 3D motor, as in the lesson default
    if (!q) throw new RangeError('MCH-09 preset point must be 1 to ' + POINTS.length);
    return { event: q.event, dial: q.dial || suits, place: q.place || 'line', guard: 'on', kw: KW, pf: PF, eff: EFF, phase: still() ? (q.phase === 120 ? 135 : 0) : q.phase, playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['mch-09'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; }, runs: { over: OVER, starts: AGAIN } }, api);
})();
