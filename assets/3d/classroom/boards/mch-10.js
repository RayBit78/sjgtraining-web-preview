/* ENG-EMT-001 · Studio v1 rollout · boards/mch-10.js · LESSON-MCH-10
   Efficiency, MEPS and low efficiency. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['mch-10'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template, with a few extra marks.
   Power figures use the same simplified energy balance as labs/mch-10.js. Teaching sketches, not design data. */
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
    '\u03c9': [68, '14,43 4,64 8,92 21,99 32,86 34,62|34,62 36,88 47,99 60,90 64,64 53,43'],
    '\u03b7': [52, '8,41 8,100|8,68 24,42 40,48 44,68 44,133'],
    '\u03a9': [72, '6,99 26,98! 8,70 7,30 35,2 64,30 63,70 45,98! 66,99'],
    '\u00b5': [56, '10,41 8,134|9,76 18,97 33,94 45,72|46,41 46,90 54,99'],
    '\u2192': [66, '4,56 60,56|40,36 61,56! 40,76'],
    '>': [50, '6,30 46,54! 6,78'],
    '?': [50, '6,20 22,1 42,10 42,32 25,52 24,72|24,94 26,99']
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
  var MECH = '#7a48c2', OUT = '#0f7a70', PALE_OUT = '#bfe9df', PALE_IN = '#cfe4fb', PALE_LOSS = '#ffd0c4';
  var LOSSES = [['Copper', 'copper', COPPER], ['Iron', 'iron', GREY], ['Mechanical', 'mech', MECH]];
  var SHOWN = 0.6; // fault severity on board 4, the same as its preset
  var FAULTS = [['none', 'Healthy', 'motor'], ['vents', 'Blocked', 'cooling'], ['bearing', 'Dragging', 'bearing'], ['supply', 'Low, uneven', 'supply'], ['winding', 'Shorted', 'turns']];

  // Same balance as labs/mch-10.js for a 7.5 kW, 4-pole motor on a constant-torque load. Powers in kW, efficiency in %.
  // Only power shares are used here. They do not depend on the supply voltage, so the current is worked per unit of full load.
  function balance(load, fault, x) {
    var ws = 50 * Math.PI, w0 = ws * 0.97, slip0 = 0.03, full = 7500 / w0, friction = 150 / w0, torque0 = full + friction;
    var stator0 = 500 - torque0 * ws * slip0, magnet0 = Math.sqrt(1 - 0.86 * 0.86);
    var v = fault === 'supply' ? 1 - 0.1 * x : 1, hot = fault === 'vents' ? 1 + 1.6 * x : 1, drag = fault === 'bearing' ? 12 * x : 0;
    var extra = fault === 'supply' ? 600 * x : fault === 'winding' ? 2000 * x : 0, magnet = magnet0 * v * (fault === 'winding' ? 1 + 0.3 * x : 1);
    var torque = full * load + friction + drag, slip = slip0 * torque / torque0 * hot / (v * v), w = ws * (1 - slip);
    var out = full * load * w, mech = (friction + drag) * w, iron = 250 * v * v, copper = 0, pin = 0, amps = 1;
    for (var i = 0; i < 40; i++) {
      copper = torque * ws * slip + extra + stator0 * hot * amps * amps;
      pin = out + mech + iron + copper;
      amps = Math.hypot(pin / 8400 * 0.86 / v, magnet);
    }
    return { pin: pin / 1000, out: out / 1000, copper: copper / 1000, iron: iron / 1000, mech: mech / 1000, lost: (pin - out) / 1000, eta: out / pin * 100 };
  }
  var OK = balance(1, 'none', 0);
  function kw(v) { return v.toFixed(2) + ' kW'; }
  function pc(v) { return v.toFixed(1) + '%'; }

  // Volts and hertz come from the one country profile in shell/course.js, read each time a board is drawn.
  function supply() {
    var au = window.ECD.course.countries.AU;
    return {
      nominal: au.phaseVolts + '/' + au.lineVolts + ' V nominal at ' + au.hertz + ' Hz',
      site: au.sitePhaseVolts + '/' + au.siteLineVolts + ' V still very standard on site',
      pair: au.sitePhaseVolts + '/' + au.siteLineVolts + ' V', line: au.siteLineVolts,
      asnzs: 'Standard: AS/NZS TBC', iec: 'Standard: IEC TBC'
    };
  }
  // The syllabus exercise: a different, worse motor than the one in the pictures.
  function exercise() {
    var volts = supply().line, pin = Math.sqrt(3) * volts * 20 * 0.86 / 1000;
    return { volts: volts, watts: String(Math.round(pin * 1000)).replace(/(\d{3})$/, ' $1'), pin: pin.toFixed(2), eta: pc(7.5 / pin * 100), lost: (pin - 7.5).toFixed(2) };
  }

  /* ---------- 1. where the power goes ---------- */
  function flowPicture(p, x0, x1, tip, top, k, xs, base, kb, size) {
    var h = OK.out * k, under = top + OK.pin * k;
    p.part('band', function () { p.poly([[x0, top], [x1, top], [x1, top - 10], [tip, top + h / 2], [x1, top + h + 10], [x1, top + h], [x0, top + h]], OUT, 4, PALE_OUT); });
    LOSSES.forEach(function (e, i) { // the lowest strip leaves first, so the strips never cross
      var w = OK[e[1]] * k, y = under - w / 2, x = xs[i], bh = OK[e[1]] * kb;
      under -= w;
      p.part('drop' + i, function () { p.add('M' + r(x0) + ' ' + r(y) + 'L' + r(x - 18) + ' ' + r(y) + 'C' + [x - 6, y, x, y + 6, x, y + 18].map(r).join(' ') + 'L' + r(x) + ' ' + r(base - bh), e[2], r(w)); });
      p.part('block' + i, function () { p.poly([[x - 46, base - bh], [x + 46, base - bh], [x + 46, base], [x - 46, base]], INK, 4, e[2]); });
      p.text(e[0], x, base + size * 1.4, size, { align: 'centre', bold: true });
      p.text(kw(OK[e[1]]), x, base + size * 2.7, size, { align: 'centre' });
    });
    p.text('In ' + kw(OK.pin), x0 + 20, top + h / 2 + size * 0.55, size + 3, { bold: true });
    p.text('Shaft ' + kw(OK.out), x1 - 8, top + h / 2 + size * 0.55, size + 3, { bold: true, align: 'right', color: OUT });
    p.flow = { x0: x0, x1: x1, top: top, h: h, xs: xs, base: base, kb: kb };
  }
  function power(p, tall) {
    var v = supply();
    if (tall) {
      p.title(['Where the motor\'s', 'power goes'], 34, 60, 40, OUT);
      flowPicture(p, 30, 522, 572, 168, 15, [110, 296, 482], 446, 130, 24);
      p.text('Losses: ' + kw(OK.lost) + ', mostly heat', 300, 566, 27, { align: 'centre', swipe: HI.coral, bold: true });
      p.text('Illustrative motor at full load', 300, 612, 23, { align: 'centre' });
      p.text('Loss blocks use a bigger scale', 300, 644, 23, { align: 'centre' });
      p.text(v.nominal, 300, 694, 23, { align: 'centre' });
      p.text(v.site, 300, 726, 23, { align: 'centre' });
      p.text(v.asnzs, 34, 774, 22, { color: GREY }); p.text(v.iec, 566, 774, 22, { color: GREY, align: 'right' });
      return;
    }
    p.title(['Where the motor\'s power goes'], 50, 74, 46, OUT);
    flowPicture(p, 60, 730, 790, 142, 17, [190, 410, 630], 440, 140, 26);
    p.text('Losses', 850, 178, 34, { swipe: HI.coral, bold: true });
    p.text(kw(OK.lost), 850, 230, 34);
    p.text('mostly heat', 850, 274, 28);
    p.text('More loss means', 850, 338, 28); p.text('a hotter motor', 850, 376, 28);
    p.text('Illustrative motor', 850, 436, 24); p.text('at full load', 850, 468, 24);
    p.text('Blocks: bigger scale', 850, 512, 24);
    p.text(v.nominal, 50, 552, 24); p.text(v.site, 560, 552, 24);
    p.text(v.asnzs, 50, 588, 23, { color: GREY }); p.text(v.iec, 560, 588, 23, { color: GREY });
  }

  /* ---------- 2. efficiency as a share ---------- */
  function shareBars(p, x, y, w, h, gap, size) {
    var use = w * OK.out / OK.pin, y2 = y + h + gap;
    p.text('Power in', x, y - 14, size, { bold: true });
    p.box(x, y, w, h, BLUE, 4, PALE_IN, 4);
    p.part('inText', function () { p.text(kw(OK.pin), x + 20, y + h / 2 + size * 0.5, size); });
    p.text('Power out at the shaft', x, y2 - 14, size, { bold: true });
    p.box(x, y2, use, h, OUT, 4, PALE_OUT, 4);
    p.part('lost', function () { p.box(x + use + 4, y2, w - use - 4, h, CORAL, 4, PALE_LOSS, 4); });
    p.part('outText', function () { p.text(kw(OK.out), x + 20, y2 + h / 2 + size * 0.5, size); });
    p.text('Lost ' + kw(OK.lost), x + w, y2 + h + size * 1.45, size, { align: 'right', color: CORAL, bold: true });
    p.share = { x: x, y: y, y2: y2, w: w, h: h, use: use };
  }
  function etaFraction(p, x, y, size) {
    p.fraction('\u03b7 =', 'P_o_u_t', 'P_i_n', x, y, size);
    p.text('\u00d7 100', x + measure('\u03b7 =', size) + size * 1.0 + measure('P_o_u_t', size), y + size * 0.5, size, { bold: true });
  }
  function ratio(p, tall) {
    if (tall) {
      p.title(['Efficiency: how much', 'gets to the shaft'], 34, 60, 40, BLUE);
      shareBars(p, 40, 194, 520, 54, 66, 27);
      p.part('formula', function () { p.swipe(116, 494, 360, 118, HI.yellow); });
      etaFraction(p, 146, 494, 40);
      p.text('= ' + OK.out.toFixed(2) + ' \u00f7 ' + OK.pin.toFixed(2) + ' \u00d7 100', 60, 612, 31);
      p.text('= ' + pc(OK.eta), 190, 678, 42, { bold: true }); p.ring(296, 658, 142, 40, CORAL, 5);
      p.text('Same unit for both powers', 300, 736, 25, { align: 'centre' });
      p.text('Over 100%? Check the readings', 300, 776, 25, { align: 'centre', color: CORAL });
      return;
    }
    p.title(['Efficiency: how much gets to the shaft'], 50, 74, 44, BLUE);
    shareBars(p, 60, 176, 560, 66, 74, 29);
    p.part('formula', function () { p.swipe(690, 212, 420, 130, HI.yellow); });
    etaFraction(p, 720, 212, 44);
    p.text('= ' + OK.out.toFixed(2) + ' \u00f7 ' + OK.pin.toFixed(2) + ' \u00d7 100', 720, 346, 34);
    p.text('= ' + pc(OK.eta), 740, 432, 48, { bold: true }); p.ring(866, 410, 160, 48, CORAL, 6);
    p.text('\u03b7 is said eta', 720, 506, 26);
    p.text('Same unit for both powers', 60, 506, 27);
    p.text('Over 100%? A motor cannot do that. Check the readings', 60, 562, 27, { color: CORAL });
  }

  /* ---------- 3. MEPS is a line to clear before supply ---------- */
  function littleMotor(p, x, y, k, fill) {
    p.poly([[x - 24 * k, y + 26 * k], [x - 32 * k, y + 38 * k], [x + 32 * k, y + 38 * k], [x + 24 * k, y + 26 * k]], INK, 4, STEEL2);
    p.line(x + 42 * k, y, x + 68 * k, y, INK, 9);
    p.box(x - 16 * k, y - 40 * k, 32 * k, 14 * k, INK, 4, HI.yellow, 3);
    p.box(x - 42 * k, y - 27 * k, 84 * k, 54 * k, INK, 4, fill, 9);
    [-20, 0, 20].forEach(function (d) { p.line(x + d * k, y - 16 * k, x + d * k, y + 16 * k, GREY, 3); });
  }
  function gate(p, x, y, w, h, mid, size) { // axis foot x, y. The minimum line sits at y = mid
    var mx = x + 100, a = mid - (mid - (y - h)) * 0.5, b = mid + (y - mid) * 0.52;
    p.arrow([[x, y], [x, y - h]], INK, 5, 16); p.line(x, y, x + w, y, INK, 5);
    p.text('Rated efficiency', x + 18, y - h + 10, size, { bold: true });
    p.part('limit', function () { p.line(x - 12, mid, x + w, mid, CORAL, 6); });
    p.text('Minimum', x + w, mid - 14, size, { color: CORAL, bold: true, align: 'right' });
    p.part('m0', function () { littleMotor(p, mx, a, 1, HI.green); });
    p.part('m1', function () { littleMotor(p, mx, b, 1, HI.coral); });
    p.part('ok', function () { p.path([[mx + 100, a], [mx + 112, a + 16, true], [mx + 140, a - 22]], GREEN, 8); p.text('Can be supplied', mx + 156, a + size * 0.4, size); });
    p.part('no', function () { p.line(mx + 102, b - 17, mx + 136, b + 17, CORAL, 8); p.line(mx + 136, b - 17, mx + 102, b + 17, CORAL, 8); p.text('Cannot be supplied', mx + 156, b + size * 0.4, size); });
    p.gate = { y: y - 44, a: a, b: b };
  }
  function meps(p, tall) {
    if (tall) {
      p.title(['MEPS: a line to clear', 'before a motor is sold'], 34, 60, 38, GREEN);
      p.text('Minimum Energy', 300, 171, 28, { align: 'centre', swipe: HI.yellow }); p.text('Performance Standards', 300, 208, 28, { align: 'centre', swipe: HI.yellow });
      gate(p, 46, 510, 520, 270, 376, 23);
      p.text('For motor types the rules cover', 40, 558, 25);
      p.text('It checks the rated performance', 40, 596, 25);
      p.text('It does not prove an old motor', 40, 634, 25, { color: CORAL }); p.text('is still efficient today', 40, 668, 25, { color: CORAL });
      p.text('MEPS rules: AS/NZS TBC', 40, 712, 23, { color: GREY }); p.text('IE classes: IEC TBC', 40, 744, 23, { color: GREY });
      p.text('Separate systems. Limits TBC', 40, 776, 23, { color: GREY });
      return;
    }
    p.title(['MEPS: a line to clear before a motor is sold'], 50, 74, 40, GREEN);
    gate(p, 74, 520, 560, 380, 336, 26);
    p.text('Minimum Energy', 690, 168, 32, { swipe: HI.yellow }); p.text('Performance Standards', 690, 212, 32, { swipe: HI.yellow });
    p.text('For motor types the rules cover', 690, 274, 26);
    p.text('It checks the rated performance', 690, 316, 26);
    p.text('It does not prove an old motor', 690, 372, 26, { color: CORAL }); p.text('is still efficient today', 690, 408, 26, { color: CORAL });
    p.text('MEPS rules: AS/NZS TBC', 690, 466, 24, { color: GREY }); p.text('IE classes: IEC TBC', 690, 502, 24, { color: GREY });
    p.text('Separate systems. Limits TBC', 690, 538, 24, { color: GREY });
    p.text('Drawing only. No real limit is shown', 74, 566, 24);
  }

  /* ---------- 4. each fault makes a loss grow ---------- */
  // Corners of one loss block. Bars stack up on a wide board and run across on a tall one.
  function blockAt(b, from, to) {
    return b.up ? [[b.x, b.y - to * b.k], [b.x + b.t, b.y - to * b.k], [b.x + b.t, b.y - from * b.k], [b.x, b.y - from * b.k]]
      : [[b.x + from * b.k, b.y], [b.x + to * b.k, b.y], [b.x + to * b.k, b.y + b.t], [b.x + from * b.k, b.y + b.t]];
  }
  function causes(p, tall) {
    p.stack = [];
    var key = function (xs, y, size) { LOSSES.forEach(function (e, i) { p.poly([[xs[i], y - 20], [xs[i] + 24, y - 20], [xs[i] + 24, y + 2], [xs[i], y + 2]], INK, 3, e[2]); p.text(e[0], xs[i] + 36, y, size); }); };
    p.title(tall ? ['What pulls efficiency', 'down'] : ['What pulls efficiency down'], tall ? 34 : 50, tall ? 60 : 74, tall ? 40 : 46, CORAL);
    if (tall) key([40, 206, 340], 168, 23); else key([700, 876, 1000], 72, 24);
    FAULTS.forEach(function (e, i) {
      var q = balance(1, e[0], SHOWN), at = 0, b = tall ? { x: 212, y: 196 + i * 94, t: 40, k: 112 } : { up: true, x: 84 + i * 226, y: 418, t: 92, k: 104 }, mid = b.x + 46;
      p.part('bar' + i, function () { LOSSES.forEach(function (l) { p.poly(blockAt(b, at, at + q[l[1]]), INK, 3, l[2]); at += q[l[1]]; }); });
      if (tall) {
        p.text(e[1], 34, b.y + 14, 24, { bold: true }); p.text(e[2], 34, b.y + 44, 24, { bold: true });
        p.part('value' + i, function () { p.text(kw(q.lost), b.x + q.lost * b.k + 14, b.y + 30, 23); p.text('Efficiency ' + pc(q.eta), b.x + 4, b.y + 68, 22, { color: i ? CORAL : GREEN }); });
      } else {
        p.text(e[1], mid, 452, 25, { align: 'centre', bold: true }); p.text(e[2], mid, 482, 25, { align: 'centre', bold: true });
        p.part('value' + i, function () { p.text(kw(q.lost), mid, b.y - q.lost * b.k - 16, 24, { align: 'centre' }); p.text('\u03b7 ' + pc(q.eta), mid, 520, 25, { align: 'centre', color: i ? CORAL : GREEN }); });
      }
      p.stack.push(b);
    });
    if (tall) {
      p.text('Bars show losses at full load', 300, 690, 24, { align: 'centre' });
      p.text('Signs overlap: test to confirm', 300, 730, 26, { align: 'centre', swipe: HI.yellow, bold: true });
      p.text('Teaching model, faults exaggerated', 300, 772, 23, { align: 'centre' });
      return;
    }
    p.line(56, 419, 1140, 418, INK, 5);
    p.text('Losses at full load', 50, 142, 26);
    p.text('Signs overlap: test to confirm', 50, 572, 27, { swipe: HI.yellow, bold: true });
    p.text('Teaching model, faults exaggerated', 1150, 572, 24, { align: 'right' });
  }

  /* ---------- 5. light load wastes power with nothing broken ---------- */
  var LOW = balance(0.2, 'none', 0), MOST = 1.1;
  function loadPlot(p, x, y, w, h, size) {
    var pts = [], i, at = function (L) { return [x + w * L / MOST, y - h * balance(L, 'none', 0).eta / 100]; };
    p.arrow([[x, y], [x, y - h - 34]], INK, 5, 16); p.arrow([[x, y], [x + w + 30, y]], INK, 5, 16);
    [50, 100].forEach(function (n) { p.line(x - 9, y - h * n / 100, x + 9, y - h * n / 100, INK, 4); p.text(String(n), x - 16, y - h * n / 100 + size * 0.46, size, { align: 'right' }); });
    p.text('Efficiency %', x + 20, y - h - 18, size, { bold: true });
    [20, 50, 100].forEach(function (n) { var a = x + w * n / 100 / MOST; p.line(a, y - 8, a, y + 8, INK, 4); p.text(String(n), a, y + size * 1.5, size, { align: 'centre' }); });
    p.text('Load %', x + w * 0.68, y + size * 1.5, size, { align: 'centre', bold: true });
    p.part('curve', function () { for (i = 0; i <= 40; i++) pts.push(at(MOST * Math.pow(i / 40, 1.7))); p.path(pts, BLUE, 7); });
    [0.2, 1].forEach(function (L, n) { var q = at(L); p.oval(q[0], q[1], 10, 10, INK, 4, n ? HI.green : HI.coral); });
    p.text(pc(LOW.eta), at(0.2)[0] + 18, at(0.2)[1] + size * 1.5, size, { bold: true, color: CORAL });
    p.text(pc(OK.eta), at(1)[0], at(1)[1] + size * 1.9, size, { bold: true, align: 'centre', color: GREEN });
    p.plot = { x: x, y: y, w: w, h: h, at: at, say: [x + w * 0.4, y - h * 0.2, size + 3] };
  }
  function lightLoad(p, tall) {
    if (tall) {
      p.title(['Light load, poor efficiency'], 34, 64, 38, BLUE);
      loadPlot(p, 90, 432, 440, 270, 24);
      p.text('Iron + mechanical loss', 40, 526, 27, { swipe: HI.yellow }); p.text('stays near 0.40 kW', 40, 564, 27);
      p.text('At light load that is a big share', 40, 606, 25);
      p.text('Power factor drops too', 40, 646, 25);
      p.text('Too big a motor wastes energy', 40, 692, 26, { color: CORAL }); p.text('every hour it runs', 40, 728, 26, { color: CORAL });
      p.text('Healthy motor, teaching model', 300, 776, 23, { align: 'centre' });
      return;
    }
    p.title(['Light load, poor efficiency'], 50, 74, 46, BLUE);
    loadPlot(p, 120, 496, 520, 330, 26);
    p.text('Iron + mechanical loss', 720, 172, 30, { swipe: HI.yellow }); p.text('stays near 0.40 kW', 720, 214, 30);
    p.text('At light load that is a big share', 720, 262, 26);
    p.text('Power factor drops too', 720, 316, 28);
    p.text('Too big a motor wastes', 720, 380, 28, { color: CORAL }); p.text('energy every hour it runs', 720, 418, 28, { color: CORAL });
    p.text('Compare with the nameplate', 720, 478, 26); p.text('only at or near full load', 720, 514, 26);
    p.text('Healthy motor, teaching model', 720, 572, 24);
  }

  /* ---------- 6. the site exercise, worked in order ---------- */
  function worked(p, tall) {
    var v = supply(), e = exercise();
    var picture = function (mx, my, k, size) {
      var left = mx - 110 * k, shaft = 46, top = my - 104 * k;
      p.text(e.volts + ' V, 20 A, pf 0.86', mx, top - 74, size, { align: 'centre', bold: true });
      p.part('feed', function () { p.arrow([[mx, top - 60], [mx, top - 6]], BLUE, 8, 20); });
      p.machine(mx, my, k, shaft);
      p.part('shaftOut', function () { p.arrow([[left - shaft - 8, my], [left - shaft - 78, my]], OUT, 8, 20); });
      p.text('7.5 kW', left - shaft - 4, my - 32, size, { align: 'right', bold: true, color: OUT });
      p.job = { mx: mx, my: my, k: k, left: left, shaft: shaft, top: top };
    };
    var steps = function (x, ys, size, small) {
      [['Input power', 'P_i_n = \u221a3 \u00d7 ' + e.volts + ' \u00d7 20 \u00d7 0.86'], ['', '= ' + e.watts + ' W = ' + e.pin + ' kW'], ['Efficiency', '\u03b7 = 7.5 \u00f7 ' + e.pin + ' \u00d7 100'], ['', '= ' + e.eta], ['Losses', e.pin + ' \u2212 7.5 = ' + e.lost + ' kW']].forEach(function (q, i) {
        if (q[0]) p.text(q[0], x, ys[i] - size * 1.35, small, { color: BLUE });
        p.part('step' + i, function () { p.text(q[1], x, ys[i], size, { bold: i === 3 }); });
        p.steps.push({ x: x - 14, y: ys[i] - size * 0.35, w: measure(q[1], size) + 28, h: size * 1.35 });
      });
    };
    p.steps = [];
    if (tall) {
      p.title(['Worked example:', 'a hot-running motor'], 34, 60, 38, COPPER);
      p.text(v.pair + ' site exercise', 34, 163, 25, { swipe: HI.yellow });
      picture(360, 344, 0.72, 24);
      steps(44, [474, 516, 588, 632, 700], 28, 23);
      p.text('Wasted every hour: ' + e.lost + ' kWh', 44, 742, 25, { color: CORAL });
      p.text('Low near full load: test for the cause', 300, 780, 22, { align: 'centre' });
      return;
    }
    p.title(['Worked example: a hot-running motor'], 50, 74, 44, COPPER);
    p.text(v.pair + ' site exercise', 50, 142, 27, { swipe: HI.yellow });
    picture(370, 370, 0.95, 27);
    p.text('Not the motor in the 3D view', 50, 530, 24);
    steps(590, [182, 228, 316, 368, 452], 32, 25);
    p.text('Wasted every hour: ' + e.lost + ' kWh', 590, 506, 28, { color: CORAL });
    p.text('Low for a motor near full load. Test to find the cause', 50, 576, 27);
  }

  /* ---------- lesson list ---------- */
  function faultWords() { return FAULTS.map(function (e) { var q = balance(1, e[0], SHOWN); return e[1] + ' ' + e[2] + ': ' + kw(q.lost) + ' lost, efficiency ' + pc(q.eta) + ', made of ' + kw(q.copper) + ' copper, ' + kw(q.iron) + ' iron and ' + kw(q.mech) + ' mechanical loss.'; }).join(' '); }
  var BOARDS = [
    { draw: power, title: 'Where the Motor\u2019s Power Goes', description: function () { var v = supply(); return 'Power flow through an illustrative 7.5 kW motor at full load. ' + kw(OK.pin) + ' goes in. ' + kw(OK.out) + ' leaves at the shaft. Three losses drop away: ' + kw(OK.copper) + ' copper loss in the windings and rotor bars, ' + kw(OK.iron) + ' iron loss in the steel core and ' + kw(OK.mech) + ' mechanical loss in the bearings and fan. Together that is ' + kw(OK.lost) + ', mostly heat. The loss blocks use a bigger scale than the flow. Australian supply: ' + v.nominal + '. ' + v.site + '. ' + v.asnzs + '. ' + v.iec + '.'; } },
    { draw: ratio, title: 'Efficiency: How Much Gets to the Shaft', description: 'Two bars on one scale. Power in is ' + kw(OK.pin) + '. Power out at the shaft is ' + kw(OK.out) + ', and ' + kw(OK.lost) + ' is lost. Efficiency, eta, equals output power divided by input power, times 100. ' + OK.out.toFixed(2) + ' divided by ' + OK.pin.toFixed(2) + ', times 100, is ' + pc(OK.eta) + '. Use the same unit for both powers. A result over 100% is not possible, so check the readings. Illustrative figures.' },
    { draw: meps, title: 'MEPS: A Line to Clear Before Sale', description: 'MEPS stands for Minimum Energy Performance Standards. A chart of rated efficiency has one minimum line. A motor above the line can be supplied. A motor below it cannot. This applies to motor types the rules cover. MEPS checks rated performance. It does not prove that an old or damaged motor is still efficient today. Drawing only, with no real limit shown. Australian and New Zealand MEPS rules: AS/NZS TBC. Efficiency classes, called IE: IEC TBC. These are separate systems and the limits are TBC.' },
    { draw: causes, title: 'What Pulls Efficiency Down', description: function () { return 'Losses at full load for a healthy motor and four faults, from a simplified teaching model with the faults exaggerated. ' + faultWords() + ' Blocked cooling, supply problems and shorted turns mainly raise copper loss. A dragging bearing mainly raises mechanical loss. The signs overlap, so test to confirm the cause.'; } },
    { draw: lightLoad, title: 'Light Load, Poor Efficiency', description: 'Efficiency against load for a healthy motor in the teaching model. At 20% load it is ' + pc(LOW.eta) + '. At full load it is ' + pc(OK.eta) + '. Iron and mechanical loss together stay near 0.40 kW, which is a big share of a small input. Power factor drops at light load too. A motor that is far too big for the job wastes energy every hour it runs. Compare with nameplate efficiency only at or near full load.' },
    { draw: worked, title: 'Worked Example: A Hot-Running Motor', description: function () { var v = supply(), e = exercise(); return v.pair + ' site exercise, illustrative figures. A three-phase motor gives 7.5 kW and draws 20 A at ' + e.volts + ' V with a power factor of 0.86. Input power is root 3 times ' + e.volts + ' times 20 times 0.86, which is ' + e.watts + ' W or ' + e.pin + ' kW. Efficiency is 7.5 divided by ' + e.pin + ', times 100, which is ' + e.eta + '. Losses are ' + e.pin + ' minus 7.5, which is ' + e.lost + ' kW, so ' + e.lost + ' kWh is wasted every hour. That is low for a motor near full load, so test to find the cause. This is not the motor in the 3D view.'; } }
  ];

  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('MCH-10 board index must be 0 to ' + (BOARDS.length - 1));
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

    // A wavy heat mark that drifts up and fades. Purely a function of time.
    function heat(g, x, y, rise, delay, color) {
      var el = path(g, 'M0 0C7 -6 7 -12 0 -18C-7 -24 -7 -30 0 -36', color || CORAL, 5);
      return function (t, k) { var u = wrap(t / 1.8 + delay, 1); place(el, x, y - rise * u); show(el, k * Math.min(1, u * 5, (1 - u) * 3)); };
    }

    /* ---------- 1. power runs to the shaft and drops off as heat ---------- */
    function powerSketch() {
      var f = p.flow, low = after('drop2'), g = top(), rows = [0.14, 0.86], hots = [];
      rows.forEach(function (q) { flow(low, seg(f.x0 + 10, f.top + f.h * q, f.x1 - 4, f.top + f.h * q), OUT, 5, 90); });
      LOSSES.forEach(function (e, i) {
        flow(low, data[part('drop' + i)[0]].d, PAPER, 2, 60);
        [-26, 0, 26].forEach(function (d, n) { hots.push([heat(g, f.xs[i] + d, f.base - OK[e[1]] * f.kb - 6, 26, n / 3 + i * 0.13), OK[e[1]] / OK.copper]); });
      });
      frames.push(function (t) { hots.forEach(function (q) { q[0](t, 0.35 + 0.65 * q[1]); }); });
    }

    /* ---------- 2. fill the input bar, then share it out ---------- */
    function ratioSketch() {
      var b = p.share, T = 9, a = under('inText'), c = under('outText'), H = b.h - 14;
      var fill = path(a, 'M0 0', '#8fc0f2', H), good = path(c, 'M0 0', '#7fd3bf', H), bad = path(c, 'M0 0', '#ff8f76', H);
      [fill, good, bad].forEach(function (el) { el.style.strokeLinecap = 'butt'; });
      var runIn = group(a), runOut = group(c); // power keeps running while the bars hold
      flow(runIn, seg(b.x + 14, b.y + b.h - 13, b.x + b.w - 14, b.y + b.h - 13), PAPER, 3, 50); flow(runOut, seg(b.x + 14, b.y2 + b.h - 13, b.x + b.use - 14, b.y2 + b.h - 13), PAPER, 3, 50);
      function bar(el, x, y, w) { el.setAttribute('d', seg(x, y + b.h / 2, x + Math.max(0.1, w), y + b.h / 2)); show(el, w > 0.2 ? 1 : 0); }
      frames.push(function (t) {
        var u = wrap(t, T), one = clamp((u + 0.2) / 2.6), sent = clamp((u - 3) / 3), end = 1 - ease((u - 8) / 0.8);
        bar(fill, b.x + 7 + (b.w - 14) * sent, b.y, (b.w - 14) * Math.max(0, one - sent)); // the same power leaves the top bar
        bar(good, b.x + 7, b.y2, (b.use - 14) * sent); bar(bad, b.x + b.use + 11, b.y2, (b.w - b.use - 18) * sent);
        good.style.opacity = bad.style.opacity = String(n2(sent > 0 ? end : 0));
        show(runIn, one - sent); show(runOut, sent * end);
        fade('formula', 0.45 + 0.55 * ease((u - 6) / 0.6) * end);
      });
    }

    /* ---------- 3. two motors rise to their rated efficiency. One clears the line ---------- */
    function mepsSketch() {
      var q = p.gate, T = 9;
      frames.push(function (t) {
        var u = wrap(t, T), up = ease((u + 0.4) / 3.4) * (1 - ease((u - 8) / 1)), said = ease((u - 3.2) / 0.5) * (1 - ease((u - 7.6) / 0.5));
        move('m0', 'translate(0 ' + n2((q.y - q.a) * (1 - up)) + ')'); move('m1', 'translate(0 ' + n2((q.y - q.b) * (1 - up)) + ')');
        fade('m1', 1 - 0.55 * said); // sits back once it has missed the line
        fade('ok', 0.12 + 0.88 * said); fade('no', 0.12 + 0.88 * said);
        fade('limit', 0.55 + 0.45 * Math.abs(Math.sin(t * 2)));
      });
    }

    /* ---------- 4. each fault grows its own loss block from the healthy size ---------- */
    function causesSketch() {
      var EACH = 2.6, T = EACH * 4 + 4, line = top(), dashes = [], sets = p.stack.map(function (b, i) {
        if (!i) return null;
        hide('bar' + i);
        var g = after('bar' + i);
        return LOSSES.map(function (l) { return path(g, 'M0 0', INK, 3, l[2]); });
      });
      p.stack.forEach(function (b, i) { // healthy total, carried across to every bar
        if (!i) return;
        var d = b.up ? seg(b.x - 16, b.y - OK.lost * b.k, b.x + b.t + 16, b.y - OK.lost * b.k) : seg(b.x + OK.lost * b.k, b.y - 9, b.x + OK.lost * b.k, b.y + b.t + 7);
        path(line, d, PAPER, 9); var dash = path(line, d, GREEN, 5);
        dash.style.strokeDasharray = '9 9'; dashes.push(dash);
      });
      frames.push(function (t) {
        var u = wrap(t, T), back = 1 - ease((u - T + 1.4) / 1.2);
        dashes.forEach(function (el) { el.style.strokeDashoffset = String(n1(-wrap(t * 10, 18))); });
        sets.forEach(function (set, i) {
          if (!set) return;
          var k = ease((u - (i - 1) * EACH + 0.15) / 1.9) * back, q = balance(1, FAULTS[i][0], SHOWN * k), at = 0;
          set.forEach(function (el, n) {
            var size = q[LOSSES[n][1]], c = blockAt(p.stack[i], at, at + size);
            at += size;
            el.setAttribute('d', 'M' + c.map(function (z) { return n1(z[0]) + ' ' + n1(z[1]); }).join('L') + 'Z');
          });
          fade('value' + i, 0.12 + 0.88 * clamp((k - 0.85) / 0.15));
        });
      });
    }

    /* ---------- 5. the load comes off and goes back on ---------- */
    function loadSketch() {
      var c = p.plot, T = 14, low = under('curve'), drop = path(low, 'M0 0', GREY, 3), rule = path(low, 'M0 0', GREY, 3), g = top(), point = dot(g, 12, PAPER, INK);
      drop.style.strokeDasharray = rule.style.strokeDasharray = '2 9';
      var load = live(g, c.say[0], c.say[1], c.say[2], { bold: true }), eff = live(g, c.say[0], c.say[1] + c.say[2] * 1.45, c.say[2], { bold: true, color: BLUE });
      frames.push(function (t) {
        var u = wrap(t, T), L = 1 - 0.8 * (ease((u + 0.3) / 5.5) - ease((u - 7.2) / 5)), q = c.at(L);
        point.setAttribute('transform', 'translate(' + n2(q[0]) + ' ' + n2(q[1]) + ') scale(' + n2(1 + 0.14 * Math.sin(t * 4)) + ')');
        drop.setAttribute('d', seg(q[0], q[1], q[0], c.y)); rule.setAttribute('d', seg(c.x, q[1], q[0], q[1]));
        load('Load ' + Math.round(L * 100) + '%'); eff('\u03b7 ' + pc(balance(Math.round(L * 100) / 100, 'none', 0).eta));
      });
    }

    /* ---------- 6. power in, power out, heat, and the steps read in order ---------- */
    function workedSketch() {
      var j = p.job, EACH = 2.8, T = EACH * 5 + 1.2, g = top();
      flow(after('feed'), seg(j.mx, j.top - 58, j.mx, j.top - 12), PAPER, 3, 44);
      flow(after('shaftOut'), seg(j.left - j.shaft - 10, j.my, j.left - j.shaft - 70, j.my), PAPER, 3, 34);
      var key = path(g, seg(j.left - j.shaft + 6, 0, j.left - 6, 0), GREY, 4);
      var hots = [-60, -20, 20, 60].map(function (d, i) { return heat(g, j.mx + d * j.k, j.my + 48 * j.k, 44 * j.k, i * 0.29); });
      var swipes = p.steps.map(function (q, i) { return path(under('step' + i), 'M0 0', i === 3 ? HI.yellow : HI.green, q.h * 0.8); });
      frames.push(function (t) {
        var u = wrap(t, T), a = t * TAU / 1.4;
        place(key, 0, j.my - Math.cos(a) * 7 * j.k); show(key, Math.sin(a) * 2.5);
        hots.forEach(function (h) { h(t, 1); });
        swipes.forEach(function (el, i) {
          var q = p.steps[i], k = ease((u - i * EACH) / 0.8), pad = q.h * 0.4;
          el.setAttribute('d', seg(q.x + pad, q.y, q.x + pad + Math.max(1, (q.w - pad * 2) * k), q.y));
          show(el, k ? (i === 3 ? T - u : u < (i + 1) * EACH ? 1 : 1 - (u - (i + 1) * EACH) / 0.5) : 0);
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
    try { [powerSketch, ratioSketch, mepsSketch, causesSketch, loadSketch, workedSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     Points 1 to 5 use the nominal line voltage, like the lab. Point 6 sets the 240/415 V site exercise. No worked result is stored. */
  var POINTS = [
    { fault: 'none', load: 100 },  // the healthy power split
    { fault: 'none', load: 100 },  // the motor behind the two bars
    { fault: 'none', load: 100 },  // rated load, where MEPS applies
    { fault: 'vents', load: 100 }, // blocked cooling, the first fault on the board
    { fault: 'none', load: 20 },   // light load with nothing broken
    { fault: 'none', load: 100 }   // a healthy motor to compare with the site exercise
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('MCH-10 preset point must be 1 to ' + POINTS.length);
    return { fault: q.fault, severity: SHOWN * 100, load: q.load, kw: 7.5, volts: point === 6 ? supply().line : window.ECD.course.countries.AU.lineVolts, amps: 20, pf: 0.86, phase: 0, playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['mch-10'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
