/* ENG-EMT-001 · Studio v1 rollout · boards/mch-11.js · LESSON-MCH-11
   Fault finding in AC rotating machines. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['mch-11'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template, with a few extra marks.
   Privacy: boards teach the method only. No title, drawing, description or preset names a mystery case or its answer.
   The 0/104/104 A stall model and the 0/38/37 A syllabus readings are separate examples and stay on separate boards. */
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
  var SAFE = '#0f7a70', LINES = [CORAL, INK, BLUE]; // L1, L2, L3 in marker colours that show on a white board
  var EXERCISE = { amps: [0, 38, 37], full: 20 };   // supplied by the syllabus. Not worked out from the stall model

  // Volts and hertz come from the one country profile in shell/course.js, read each time a board is drawn.
  function supply() {
    var au = window.ECD.course.countries.AU;
    return {
      nominal: au.phaseVolts + '/' + au.lineVolts + ' V nominal at ' + au.hertz + ' Hz',
      site: au.sitePhaseVolts + '/' + au.siteLineVolts + ' V still very standard on site',
      line: au.lineVolts, asnzs: 'Standard: AS/NZS TBC', iec: 'Standard: IEC TBC'
    };
  }
  // Same stall model as labs/mch-11.js: star, no neutral, standstill, equal impedances. Six times full load is illustrative.
  function stall() {
    var line = supply().line, all = 20 * 6, z = line / (Math.sqrt(3) * all), one = line / (2 * z);
    return { line: line, all: all, z: z.toFixed(3), one: one.toFixed(1), shown: Math.round(one) };
  }

  /* ---------- 1. the path. Each clue should rule something out ---------- */
  var PATH = [['Report', 'what was seen'], ['Readings', 'as supplied'], ['Isolate', 'prove it is dead'], ['Mechanical', 'shaft and load'], ['Windings', 'test and compare'], ['Parts', 'what feeds the motor']];
  function tiles(p, spots, w, h, size, tall) {
    p.tiles = [];
    PATH.forEach(function (e, i) {
      var x = spots[i][0], y = spots[i][1], gateway = i === 2;
      p.box(x, y, w, h, gateway ? CORAL : INK, gateway ? 6 : 4, '#fbfcfe', 9);
      p.part('tile' + i, function () {
        p.text(String(i + 1), x + 16, y + (tall ? h / 2 + size * 0.45 : h * 0.62), size + 6, { bold: true, color: BLUE });
        p.text(e[0], x + 58, y + (tall ? h / 2 + size * 0.45 : h * 0.42), size, { bold: true });
        if (tall) p.text(e[1], x + w - 16, y + h / 2 + size * 0.4, 23, { align: 'right' }); else p.text(e[1], x + 58, y + h * 0.82, 23);
      });
      p.tiles.push({ x: x, y: y, w: w, h: h });
    });
  }
  function cards(p, x, y, w, h, gap, size) {
    p.cards = [];
    for (var i = 0; i < 5; i++) (function (i) {
      var a = x + i * (w + gap);
      p.part('card' + i, function () { p.box(a, y, w, h, INK, 4, i === 3 ? HI.green : STEEL, 6); p.text('?', a + w / 2, y + h / 2 + size * 0.45, size, { align: 'centre', bold: true }); });
      p.cards.push({ x: a, y: y, w: w, h: h });
    }(i));
  }
  function route(p, tall) {
    var v = supply(), i;
    if (tall) {
      p.title(['Follow a path, do not guess'], 34, 60, 37, BLUE);
      tiles(p, [0, 1, 2, 3, 4, 5].map(function (n) { return [44, 104 + n * 74]; }), 512, 58, 27, true);
      p.text('Causes', 44, 594, 27, { bold: true }); cards(p, 180, 560, 60, 52, 16, 30);
      p.text('Each clue should rule something out', 300, 652, 25, { align: 'centre', swipe: HI.yellow });
      p.text(v.nominal, 300, 698, 23, { align: 'centre' }); p.text(v.site, 300, 730, 23, { align: 'centre' });
      p.text(v.asnzs, 34, 776, 22, { color: GREY }); p.text(v.iec, 566, 776, 22, { color: GREY, align: 'right' });
      return;
    }
    p.title(['Follow a path, do not guess'], 50, 74, 46, BLUE);
    tiles(p, [[60, 122], [440, 122], [820, 122], [60, 256], [440, 256], [820, 256]], 320, 88, 30, false);
    for (i = 0; i < 2; i++) { p.arrow([[386 + i * 380, 166], [434 + i * 380, 166]], GREEN, 6, 15); p.arrow([[386 + i * 380, 300], [434 + i * 380, 300]], GREEN, 6, 15); }
    p.path([[980, 217], [980, 233, true], [220, 232, true], [220, 250]], GREEN, 5); p.head(220, 250, Math.PI / 2, 13, GREEN, 5);
    p.text('Causes', 60, 414, 30, { bold: true }); cards(p, 210, 374, 62, 60, 18, 34);
    p.text('Each clue should rule something out', 640, 396, 27, { swipe: HI.yellow });
    p.text('Stop when the evidence fits one fault', 640, 440, 26); p.text('Then write down why', 640, 478, 26);
    p.text(v.nominal, 60, 536, 24); p.text(v.site, 640, 536, 24);
    p.text(v.asnzs, 60, 578, 23, { color: GREY }); p.text(v.iec, 640, 578, 23, { color: GREY });
  }

  /* ---------- 2. isolate, lock, tag, then prove, test, prove ---------- */
  function lockout(p, x, y, k, size) {
    var q = function (a) { return x + a * k; }, h = function (a) { return y + a * k; }, i;
    for (i = 0; i < 3; i++) { p.line(q(0), h(40 + i * 34), q(118), h(40 + i * 34), LINES[i], 6); p.line(q(242), h(40 + i * 34), q(370), h(40 + i * 34), LINES[i], 6); }
    p.box(q(120), h(0), 120 * k, 150 * k, INK, 5, STEEL, 8);
    p.text('ON', q(180), h(4) + size, size, { align: 'centre' }); p.text('OFF', q(180), h(146), size, { align: 'centre' });
    p.oval(q(180), h(74), 10, 10, INK, 4, STEEL2);
    p.part('lever', function () { p.line(q(180), h(74), q(225), h(98), CORAL, 11); });
    p.box(q(372), h(12), 128 * k, 126 * k, INK, 5, STEEL2, 12); p.text('Motor', q(436), h(75) + size * 0.4, size, { align: 'centre', bold: true });
    p.text('Supply side', q(0), h(-14), size - 2, { color: CORAL }); p.text('stays live', q(0), h(18), size - 2, { color: CORAL });
    p.part('lock', function () { p.path([[q(166), h(178)], [q(166), h(160)], [q(180), h(151)], [q(194), h(160)], [q(194), h(178)]], GREY, 7); p.box(q(154), h(178), 52 * k, 40 * k, INK, 4, HI.yellow, 4); p.line(q(180), h(190), q(180), h(204), INK, 5); });
    p.part('tag', function () { p.box(q(222), h(168), 88 * k, 52 * k, CORAL, 4, PAPER, 5); p.text('TAG', q(266), h(194) + size * 0.42, size, { align: 'centre', bold: true, color: CORAL }); });
    p.lever = { cx: q(180), cy: h(74) }; p.wires = { x: q(246), x2: q(368), ys: [40, 74, 108].map(h) };
  }
  function testers(p, x, y, w, h, gap, size) {
    p.testers = [];
    [['Prove', 'LIVE'], ['Test', 'DEAD'], ['Prove', 'LIVE']].forEach(function (e, i) {
      var a = x + i * (w + gap);
      p.text(e[0], a + w / 2, y - 12, size, { align: 'centre', bold: true });
      p.box(a, y, w, h, INK, 4, STEEL, 8);
      p.part('say' + i, function () { p.text(e[1], a + w / 2 + 16, y + h / 2 + size * 0.45, size, { align: 'centre', bold: true, color: i === 1 ? SAFE : CORAL }); });
      p.oval(a + 24, y + h / 2, 10, 10, INK, 4, i === 1 ? PAPER : HI.coral);
      p.text(i === 1 ? 'motor side' : 'known live', a + w / 2, y + h + size * 1.2, 22, { align: 'centre' });
      if (i) p.arrow([[a - gap + 5, y + h / 2], [a - 6, y + h / 2]], GREEN, 5, 12);
      p.testers.push({ x: a + 24, y: y + h / 2 });
    });
  }
  function safe(p, tall) {
    var list = function (rows, x, y, gap, size) { rows.forEach(function (s, i) { p.part('step' + i, function () { p.text(String(i + 1), x, y + gap * i, size, { bold: true, color: BLUE }); p.text(s, x + size * 1.35, y + gap * i, size); }); p.steps.push({ x: x + size * 1.35, y: y + gap * i - size * 0.35, w: measure(s, size), h: size * 1.3 }); }); };
    var steps = ['Isolate', 'Lock off and tag out', 'Prove the tester', 'Test: prove it dead', 'Prove the tester again'];
    p.steps = [];
    if (tall) {
      p.title(['Make it safe before', 'you test or touch'], 34, 60, 40, CORAL);
      lockout(p, 40, 190, 1.02, 24);
      testers(p, 44, 462, 146, 50, 34, 24);
      list(steps, 60, 582, 32, 25);
      p.text('Discharge capacitors where fitted', 300, 748, 24, { align: 'centre', swipe: HI.yellow });
      p.text('Live tests: authorised people only', 300, 783, 23, { align: 'centre', color: CORAL });
      return;
    }
    p.title(['Make it safe before you test or touch'], 50, 74, 44, CORAL);
    lockout(p, 50, 154, 1.04, 25);
    testers(p, 56, 450, 146, 54, 38, 25);
    list(steps, 650, 162, 46, 30);
    p.text('Verify isolation at the job', 650, 402, 27, { bold: true });
    p.text('Discharge capacitors where fitted', 650, 446, 27, { swipe: HI.yellow });
    p.text('Live readings: authorised, competent', 650, 496, 25, { color: CORAL }); p.text('people only, under WHS procedures', 650, 530, 25, { color: CORAL });
    p.text('Simulation only, not a work procedure', 650, 574, 24);
  }

  /* ---------- 3. take the coupling apart, then feel each side ---------- */
  function drive(p, x, y, k, size) { // x left edge, y shaft centre
    var q = function (a) { return x + a * k; }, h = 9;
    var bar = function (a, b) { p.poly([[q(a), y - h], [q(b), y - h], [q(b), y + h], [q(a), y + h]], INK, 4, STEEL2); };
    p.poly([[q(30), y + 62 * k], [q(14), y + 86 * k], [q(186), y + 86 * k], [q(170), y + 62 * k]], INK, 4, STEEL2);
    p.box(q(0), y - 66 * k, 200 * k, 132 * k, INK, 5, STEEL, 12); p.text('Motor', q(100), y + size * 0.4, size + 2, { align: 'centre', bold: true });
    bar(202, 292); bar(368, 458);
    p.box(q(460), y - 80 * k, 190 * k, 166 * k, INK, 5, HI.blue, 8); p.text('Load', q(555), y + size * 0.4, size + 2, { align: 'centre', bold: true });
    p.part('halfA', function () { p.box(q(294), y - 38 * k, 30 * k, 76 * k, INK, 5, HI.yellow, 5); });
    p.part('halfB', function () { p.box(q(334), y - 38 * k, 30 * k, 76 * k, INK, 5, HI.yellow, 5); });
    p.text('Coupling', q(329), y - 66 * k, size, { align: 'centre' });
    p.part('handA', function () { p.arrow(round(q(247), y, 20, 34, 2.3, -4.2), SAFE, 5, 13); });
    p.part('handB', function () { p.arrow(round(q(413), y, 20, 34, 2.3, -4.2), SAFE, 5, 13); });
    p.drive = { a: [q(206), q(290)], b: [q(372), q(456)], y: y, h: h, slip: 13 * k, la: q(247), lb: q(413), low: y + 52 * k };
  }
  function shaft(p, tall) {
    var rows = function (list, x, y, gap, size, sub) {
      list.forEach(function (e, i) { p.part('sign' + i, function () { p.text(e[0], x, y + gap * i, size, { bold: true }); p.text(e[1], x, y + gap * i + size * 1.35, sub); }); });
    };
    var signs = tall ? [['Rumble, hot end, rough shaft', 'check the bearing'], ['Vibration, worn rubber', 'check how the coupling lines up'], ['Will not turn', 'motor side or load side?']]
      : [['Rumble, hot end, rough shaft', 'Check the bearing'], ['Vibration, worn rubber', 'Check how the coupling lines up'], ['Will not turn', 'Motor side or load side?']];
    if (tall) {
      p.title(['Take the coupling apart,', 'feel each side'], 34, 60, 38, SAFE);
      p.text('Isolated and locked off first', 300, 172, 26, { align: 'centre', swipe: HI.coral });
      drive(p, 34, 292, 0.82, 23);
      p.text('Free? Rough? Stuck?', 300, 422, 32, { align: 'centre', bold: true, swipe: HI.yellow });
      rows(signs, 44, 490, 82, 28, 25);
      p.text('A sign is a clue, not proof', 300, 746, 26, { align: 'centre', color: CORAL });
      p.text('Compare it with the other tests', 300, 780, 24, { align: 'centre' });
      return;
    }
    p.title(['Take the coupling apart, feel each side'], 50, 74, 43, SAFE);
    drive(p, 60, 248, 0.9, 26);
    p.text('Isolated and locked off first', 60, 392, 27, { swipe: HI.coral });
    p.text('Free? Rough? Stuck?', 60, 460, 38, { bold: true, swipe: HI.yellow });
    p.text('Feel the motor side, then the load side', 60, 516, 25);
    rows(signs, 700, 178, 108, 30, 26);
    p.text('A sign is a clue, not proof', 700, 516, 28, { color: CORAL });
    p.text('Compare it with the winding and parts tests', 60, 572, 25);
  }

  /* ---------- 4. the modelled stall. Star motor, one line dead ---------- */
  function zig(p, x1, y1, x2, y2, color) { // lead, zigzag impedance, lead
    var L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, pts = [[x1, y1]], i;
    for (i = 0; i <= 6; i++) { var m = L * (0.26 + 0.08 * i), s = i === 0 || i === 6 ? 0 : i % 2 ? 13 : -13; pts.push([x1 + ux * m - uy * s, y1 + uy * m + ux * s, true]); }
    pts.push([x2, y2]);
    return p.path(pts, color, 6);
  }
  function star(p, cx, cy, R, size) {
    var ends = [[cx, cy - R], [cx + R * 0.87, cy + R * 0.5], [cx - R * 0.87, cy + R * 0.5]];
    ends.forEach(function (e, i) {
      p.part('wind' + i, function () { zig(p, e[0], e[1], cx, cy, LINES[i]); });
      p.oval(e[0], e[1], 8, 8, INK, 4, PAPER);
    });
    p.oval(cx, cy, 8, 8, INK, 4, INK);
    p.line(cx, cy - R - 8, cx, cy - R - 16, CORAL, 6);
    p.part('gap', function () { p.line(cx, cy - R - 46, cx + 20, cy - R - 20, CORAL, 6); });
    p.line(cx, cy - R - 46, cx, cy - R - 64, CORAL, 6);
    p.text('L1', cx - 20, cy - R - 28, size, { bold: true, color: CORAL, align: 'right' });
    p.text('L2', ends[1][0] + 4, ends[1][1] + size * 1.5, size, { bold: true, align: 'centre' }); p.text('L3', ends[2][0] - 4, ends[2][1] + size * 1.5, size, { bold: true, color: BLUE, align: 'centre' });
    p.star = { cx: cx, cy: cy, R: R, ends: ends };
  }
  function model(p, tall) {
    var m = stall(), read = function (x, y, step, size) {
      p.reads = [];
      [0, m.shown, m.shown].forEach(function (a, i) {
        p.box(x + i * step, y, step - 14, size * 2.9, INK, 4, STEEL, 7);
        p.text('L' + (i + 1), x + i * step + (step - 14) / 2, y + size * 1.15, size - 2, { align: 'centre' });
        p.part('read' + i, function () { p.text(a + ' A', x + i * step + (step - 14) / 2, y + size * 2.45, size, { align: 'centre', bold: true, color: LINES[i] }); });
        p.reads.push([x + i * step + (step - 14) / 2, y + size * 2.45, size]);
      });
    };
    if (tall) {
      p.title(['One line dead:', 'a modelled stall'], 34, 60, 40, CORAL);
      star(p, 158, 304, 104, 25);
      p.text('Model assumes', 326, 160, 26, { bold: true, swipe: HI.yellow });
      ['20 A star motor', 'No neutral', 'Held at standstill', 'Equal impedances', '6 \u00d7 is illustrative'].forEach(function (s, i) { p.text(s, 326, 204 + i * 36, 24); });
      read(34, 408, 182, 26);
      p.part('state', function () { p.text('L1 dead', 326, 392, 24, { color: CORAL, bold: true }); }); p.state = [326, 392, 24];
      p.text('All lines on: 6 \u00d7 20 = ' + m.all + ' A', 40, 534, 27);
      p.text('Z = ' + m.line + ' \u00f7 (\u221a3 \u00d7 ' + m.all + ') = ' + m.z + ' \u03a9', 40, 580, 27);
      p.text('I = ' + m.line + ' \u00f7 (2 \u00d7 ' + m.z + ')', 40, 626, 27); p.text('= ' + m.one + ' A', 380, 626, 29, { bold: true });
      p.text('L2 and L3: equal and opposite', 300, 678, 26, { align: 'centre' });
      p.text('Open line or open winding:', 300, 722, 25, { align: 'centre', color: CORAL }); p.text('same readings, so test both', 300, 756, 25, { align: 'centre', color: CORAL });
      p.text('Not maker\'s data', 300, 786, 22, { align: 'centre', color: GREY });
      return;
    }
    p.title(['One line dead: a modelled stall'], 50, 74, 46, CORAL);
    star(p, 180, 316, 126, 28);
    p.text('Model assumes', 352, 150, 27, { bold: true, swipe: HI.yellow });
    ['20 A star motor', 'No neutral', 'At standstill', 'Equal impedances', '6 \u00d7 is illustrative'].forEach(function (s, i) { p.text(s, 352, 196 + i * 38, 25); });
    read(50, 464, 180, 28);
    p.part('state', function () { p.text('L1 dead', 352, 434, 27, { color: CORAL, bold: true }); }); p.state = [352, 434, 27];
    p.text('All lines on: 6 \u00d7 20 = ' + m.all + ' A', 660, 168, 30);
    p.text('Z = ' + m.line + ' \u00f7 (\u221a3 \u00d7 ' + m.all + ') = ' + m.z + ' \u03a9', 660, 222, 30);
    p.text('L1 dead: two windings in series', 660, 288, 28);
    p.text('I = ' + m.line + ' \u00f7 (2 \u00d7 ' + m.z + ')', 660, 338, 30); p.text('= ' + m.one + ' A', 680, 402, 38, { bold: true }); p.ring(768, 386, 118, 33, CORAL, 5);
    p.text('L2 and L3: equal and opposite', 660, 452, 27);
    p.text('Open line or open winding:', 660, 500, 27, { color: CORAL }); p.text('same readings, so test both', 660, 536, 27, { color: CORAL });
    p.text('Teaching model, not maker\'s data', 660, 578, 24, { color: GREY });
  }

  /* ---------- 5. test the windings, then everything that feeds them ---------- */
  function chainGrid(p, x, y, w, h, step, drop, size) {
    var names = ['Fuse', 'Pole', 'Cable', 'Winding'], end = x + step * 3 + w + 26, i, j;
    names.forEach(function (s, n) { p.text(s, x + step * n + w / 2, y - 16, size, { align: 'centre', bold: true, color: n === 3 ? COPPER : INK }); });
    for (i = 0; i < 3; i++) {
      var cy = y + drop * i + h / 2;
      p.text('L' + (i + 1), x - 56, cy + size * 0.45, size, { bold: true, color: LINES[i] });
      for (j = 0; j < 4; j++) {
        p.line(j ? x + step * (j - 1) + w + 3 : x - 18, cy, x + step * j - 3, cy, LINES[i], 5);
        p.box(x + step * j, y + drop * i, w, h, INK, 4, j === 3 ? '#ffe3c8' : STEEL, 6);
        (function (a, b, c, kind) { // each part has its own simple sign
          p.part(kind + i, function () {
            if (j === 3) p.path([[a + 10, c], [a + w * 0.3, c - 13], [a + w * 0.42, c + 9], [a + w * 0.54, c - 13], [a + w * 0.66, c + 9], [a + w * 0.78, c - 13], [b - 8, c]], COPPER, 5);
            else if (j === 1) { p.line(a + 12, c, a + w * 0.4, c, INK, 5); p.line(a + w * 0.4, c - 2, b - 12, c - 2, INK, 5); }
            else p.line(a + 12, c, b - 12, c, INK, j ? 9 : 4);
          });
        }(x + step * j, x + step * j + w, cy, ['fuse', 'pole', 'cable', 'coil'][j]));
      }
      p.line(x + step * 3 + w + 3, cy, end, cy, LINES[i], 5);
    }
    p.line(end, y + h / 2, end, y + drop * 2 + h / 2, INK, 6);
    p.grid = { x: x, y: y, w: w, h: h, step: step };
  }
  function parts(p, tall) {
    if (tall) {
      p.title(['Where is the break?', 'Test both sides'], 34, 60, 40, COPPER);
      chainGrid(p, 84, 188, 98, 50, 122, 70, 23);
      p.part('before', function () { p.text('Before the motor', 40, 422, 26, { bold: true, swipe: HI.blue }); }); p.part('inside', function () { p.text('Or inside it', 370, 422, 26, { bold: true, swipe: HI.coral }); });
      p.text('Windings match', 40, 482, 26, { bold: true }); p.text('0.4, 0.4, 0.4 \u03a9', 330, 482, 26);
      p.text('OPEN', 40, 524, 26, { bold: true, color: CORAL }); p.text('no path through', 330, 524, 26);
      p.text('Low to frame', 40, 566, 26, { bold: true }); p.text('insulation fault', 330, 566, 26);
      p.text('No click and no current?', 40, 622, 25); p.text('Check the controls', 40, 654, 25);
      p.text('Single-phase: start capacitor', 40, 696, 25); p.text('and centrifugal switch', 40, 728, 25);
      p.text('Isolated, links off. Example values', 300, 776, 23, { align: 'centre', color: GREY });
      return;
    }
    p.title(['Where is the break? Test both sides'], 50, 74, 45, COPPER);
    chainGrid(p, 116, 172, 112, 54, 140, 76, 26);
    p.part('before', function () { p.text('Before the motor', 116, 436, 29, { bold: true, swipe: HI.blue }); }); p.part('inside', function () { p.text('Or inside it', 480, 436, 29, { bold: true, swipe: HI.coral }); });
    p.text('Windings match', 760, 168, 28, { bold: true }); p.text('0.4, 0.4, 0.4 \u03a9', 760, 206, 27);
    p.text('OPEN', 760, 260, 28, { bold: true, color: CORAL }); p.text('No path through', 760, 298, 27);
    p.text('Low to frame', 760, 352, 28, { bold: true }); p.text('Insulation fault', 760, 390, 27);
    p.text('Isolated, links off', 760, 444, 25, { color: GREY });
    p.text('No click and no current? Check the controls', 60, 502, 27);
    p.text('Single-phase: check the start capacitor and centrifugal switch', 60, 542, 26);
    p.text('Example values. Use maker\'s data on a real motor', 60, 582, 24, { color: GREY });
  }

  /* ---------- 6. the supplied exercise. The answer is left for the apprentice ---------- */
  function readings(p, x, y, w, row, h, size) { // bars run right. w is 40 A
    var fx = x + w * EXERCISE.full / 40;
    p.bars = [];
    EXERCISE.amps.forEach(function (a, i) {
      var at = y + row * i;
      p.text('L' + (i + 1), x - 14, at + h / 2 + size * 0.45, size, { align: 'right', bold: true, color: LINES[i] });
      if (a) p.part('bar' + i, function () { p.poly([[x, at], [x + w * a / 40, at], [x + w * a / 40, at + h], [x, at + h]], LINES[i], 4, i === 1 ? STEEL2 : HI.blue); });
      p.part('amps' + i, function () { p.text(a + ' A', x + 16, at + h / 2 + size * 0.45, size, { bold: true }); });
      p.part('times' + i, function () { p.text(a ? (a / EXERCISE.full).toFixed(2) + ' \u00d7' : '0 \u00d7', x + w + 16, at + h / 2 + size * 0.45, size, { bold: true }); });
      p.bars.push({ x: x, y: at, w: w * a / 40, h: h });
    });
    p.line(x, y - 14, x, y + row * 2 + h + 14, INK, 5);
    p.part('full', function () { p.line(fx, y - 14, fx, y + row * 2 + h + 14, GREEN, 5); });
    p.text('Full load 20 A', fx, y - 26, size - 2, { align: 'centre', color: GREEN });
  }
  function example(p, tall) {
    var notes = ['Readings before isolation', 'What each test ruled out', 'Likely fault, and why', 'The test that proves it'];
    p.notes = [];
    var write = function (x, y, gap, size) { notes.forEach(function (s, i) { p.oval(x + 10, y + gap * i - size * 0.36, 9, 9, INK, 4, PAPER); p.part('note' + i, function () { p.text(s, x + 36, y + gap * i, size); }); p.notes.push([x + 10, y + gap * i - size * 0.36]); }); };
    if (tall) {
      p.title(['Read the pattern,', 'then justify it'], 34, 60, 40, GREEN);
      p.text('Separate syllabus example', 300, 170, 27, { align: 'centre', swipe: HI.yellow, bold: true });
      p.text('It hums and will not start', 300, 212, 25, { align: 'centre' });
      readings(p, 84, 278, 380, 62, 44, 26);
      p.text('Supplied readings, not the stall model', 300, 492, 23, { align: 'centre', color: CORAL });
      p.text('What does the pattern point to?', 300, 540, 27, { align: 'centre', bold: true });
      p.text('Write it up', 44, 592, 27, { bold: true, color: BLUE });
      write(44, 630, 35, 25);
      p.text('Work it through in Calc', 300, 780, 25, { align: 'centre' });
      return;
    }
    p.title(['Read the pattern, then justify it'], 50, 74, 46, GREEN);
    p.text('Separate syllabus example', 60, 146, 29, { swipe: HI.yellow, bold: true });
    p.text('It hums and will not start', 60, 188, 26);
    readings(p, 110, 262, 440, 72, 50, 28);
    p.text('Supplied readings, not the stall model', 60, 512, 25, { color: CORAL });
    p.text('No locked-rotor data is given', 60, 548, 25);
    p.text('What does the pattern', 740, 172, 31, { bold: true }); p.text('point to?', 740, 214, 31, { bold: true });
    p.text('Write it up', 740, 284, 30, { bold: true, color: BLUE });
    write(740, 330, 46, 27);
    p.text('Work it through in Calc', 740, 548, 27, { swipe: HI.green });
  }

  /* ---------- lesson list. Titles name the method, never a fault ---------- */
  var BOARDS = [
    { draw: route, title: 'Follow a Path, Do Not Guess', description: function () { var v = supply(); return 'Six steps in order: report, readings, isolate, mechanical, windings, parts. Isolation is a gate, marked in red, before any hands-on check. Five blank cards stand for possible causes. Each clue should rule something out. In the moving sketch cards are crossed off as the steps go by, until one is left. Isolation crosses nothing off. Stop when the evidence fits one fault, then write down why. Australian supply: ' + v.nominal + '. ' + v.site + '. ' + v.asnzs + '. ' + v.iec + '.'; } },
    { draw: safe, title: 'Make It Safe Before You Test or Touch', description: 'An isolator between the supply and a motor is off, locked and tagged. The supply side stays live. Steps: isolate, lock off and tag out, prove the tester on a known live source, test the motor side to prove it dead, then prove the tester again. Verify isolation at the job. Discharge capacitors where fitted. Live readings are only for authorised, competent people under WHS live-testing procedures. This is a simulation, not a work procedure.' },
    { draw: shaft, title: 'Take the Coupling Apart, Feel Each Side', description: 'With the set isolated and locked off, the coupling between a motor and its load is taken apart. Each side is turned by hand and compared: free, rough or stuck. Rumbling, a hot end or a rough shaft: check the bearing. Vibration and worn coupling rubber: check how the coupling lines up. A shaft that will not turn: find out if it is the motor side or the load side. A sign is a clue, not proof. Compare it with the winding and parts tests.' },
    { draw: model, title: 'One Line Dead: A Modelled Stall', description: function () { var m = stall(); return 'A simplified stall model with stated assumptions: a 20 A star motor with no neutral, held at standstill, with equal impedances and an illustrative locked-rotor current of 6 times full load. With all lines on, each line carries 6 times 20, which is ' + m.all + ' A. Impedance Z is ' + m.line + ' divided by root 3 times ' + m.all + ', which is ' + m.z + ' ohms. With L1 dead, two windings are in series across the other two lines. Current is ' + m.line + ' divided by 2 times ' + m.z + ', which is ' + m.one + ' A. The meters show L1 0 A, L2 ' + m.shown + ' A and L3 ' + m.shown + ' A. L2 and L3 are equal and opposite. An open line and an open winding give the same readings, so test both. This is a teaching model, not maker\u2019s data.'; } },
    { draw: parts, title: 'Where Is the Break? Test Both Sides', description: 'Each supply line runs through a fuse, a contactor pole and a cable to a motor winding. The windings meet at a star point. A break can be before the motor or inside it. The moving sketch shows both possibilities in turn. Matching winding readings, here 0.4, 0.4 and 0.4 ohms, are a good sign. Open means no path through. A low reading to the frame means an insulation fault. With no click and no current, check the controls. On a single-phase motor also check the start capacitor and centrifugal switch. All tests are on an isolated motor with links off. Example values only. Use maker\u2019s data on a real motor.' },
    { draw: example, title: 'Read the Pattern, Then Justify It', description: 'A separate syllabus example. A three-phase motor hums and will not start. The supplied readings are L1 0 A, L2 38 A and L3 37 A. Full load is 20 A. As multiples of full load they are 0, 1.90 and 1.85. These are supplied readings, not the stall model, and no locked-rotor data is given. The board asks what the pattern points to and leaves the answer to the apprentice. Write up the readings before isolation, what each test ruled out, the likely fault and why, and the test that proves it. Work it through in the Calc tab.' }
  ];

  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('MCH-11 board index must be 0 to ' + (BOARDS.length - 1));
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

    function outline(q, pad) { return 'M' + n1(q.x - pad) + ' ' + n1(q.y - pad) + 'L' + n1(q.x + q.w + pad) + ' ' + n1(q.y - pad) + 'L' + n1(q.x + q.w + pad) + ' ' + n1(q.y + q.h + pad) + 'L' + n1(q.x - pad) + ' ' + n1(q.y + q.h + pad) + 'Z'; }
    // On between from and to seconds, with a short fade each side.
    function during(u, from, to) { return clamp(Math.min((u - from) / 0.3, (to - u) / 0.3)); }

    /* ---------- 1. walk the path and cross causes off. The cards stay blank ---------- */
    function pathSketch() {
      var EACH = 1.9, T = EACH * 6 + 3, OUTS = [1, 3, 4, 5], ORDER = [1, 4, 0, 2], g = top();
      var frame = p.tiles.map(function (q, i) { return path(g, outline(q, 3), i === 2 ? CORAL : GREEN, 8); });
      var crosses = ORDER.map(function (c) { var q = p.cards[c]; return path(g, seg(q.x + 8, q.y + 8, q.x + q.w - 8, q.y + q.h - 8) + seg(q.x + q.w - 8, q.y + 8, q.x + 8, q.y + q.h - 8), CORAL, 6); });
      var last = path(g, outline(p.cards[3], 4), GREEN, 7);
      frames.push(function (t) {
        var u = wrap(t, T), end = 1 - ease((u - T + 0.8) / 0.7);
        frame.forEach(function (el, i) { show(el, (i ? during(u, i * EACH, (i + 1) * EACH) : during(u + 0.3, 0, EACH + 0.3)) * (0.7 + 0.3 * Math.cos(t * 5))); });
        crosses.forEach(function (el, i) { var k = ease((u - OUTS[i] * EACH - 0.7) / 0.5) * end; show(el, k); fade('card' + ORDER[i], 1 - 0.6 * k); });
        show(last, ease((u - EACH * 6 + 0.3) / 0.5) * (1 - ease((u - T + 0.8) / 0.8)) * (0.75 + 0.25 * Math.cos(t * 5)));
      });
    }

    /* ---------- 2. off, locked, tagged, then prove, test, prove ---------- */
    function safeSketch() {
      var AT = [0, 2.4, 5, 7.4, 9.8, 12.2], T = 15, w = p.wires, g = top(), low = after('lever');
      var live1 = w.ys.map(function (y) { return flow(g, seg(w.x, y, w.x2, y), PAPER, 3, 60); });
      var lamps = p.testers.map(function (q, i) { var el = dot(g, 11, i === 1 ? '#4ec08a' : '#ff5a3c', INK); place(el, q.x, q.y); return el; });
      var swipes = p.steps.map(function (q, i) { return path(under('step' + i), seg(q.x, q.y, q.x + q.w, q.y), i === 0 || i === 3 ? HI.green : HI.yellow, q.h * 0.8); });
      var knob = dot(low, 6, CORAL, CORAL); place(knob, p.lever.cx, p.lever.cy);
      frames.push(function (t) {
        var u = wrap(t, T), off = ease((u - 0.5) / 1.1) * (1 - ease((u - 14.2) / 0.7)), lock = ease((u - AT[1]) / 1) * (1 - ease((u - 13.5) / 0.6));
        turn('lever', -56 * (1 - off), p.lever.cx, p.lever.cy);
        live1.forEach(function (el) { show(el, off < 0.5 ? 1 : 0); });
        move('lock', 'translate(0 ' + n2(30 * (1 - lock)) + ')'); fade('lock', 0.1 + 0.9 * lock);
        fade('tag', 0.1 + 0.9 * ease((u - AT[1] - 1.1) / 0.6) * (1 - ease((u - 13.5) / 0.6)));
        lamps.forEach(function (el, i) { var on = during(u, AT[i + 2], 13.4); show(el, on * (i === 1 ? 1 : 0.75 + 0.25 * Math.cos(t * 8))); fade('say' + i, 0.12 + 0.88 * on); });
        swipes.forEach(function (el, i) { show(el, i ? during(u, AT[i], AT[i + 1]) : during(u + 0.3, 0, AT[1] + 0.3)); });
      });
    }

    /* ---------- 3. together, apart, then one side at a time ---------- */
    function shaftSketch() {
      var d = p.drive, T = 13, g = top(), marks = [d.a, d.b].map(function (e) { return path(g, seg(e[0], 0, e[1], 0), PAPER, 5); });
      var tick = [d.la, d.lb].map(function (x) { return path(g, seg(x - 26, d.low, x + 26, d.low), SAFE, 6); });
      frames.push(function (t) {
        var u = wrap(t, T), apart = ease((u - 2.6) / 1) - ease((u - 11.4) / 1), whole = Math.min(clamp((2.6 - u) / 0.3) + clamp((u - 12.4) / 0.3), 1), one = Math.max(whole, during(u, 4, 7.4)), two = Math.max(whole, during(u, 7.8, 11.2)), rock = Math.sin(t * 2.6);
        move('halfA', 'translate(' + n2(-d.slip * apart) + ' 0)'); move('halfB', 'translate(' + n2(d.slip * apart) + ' 0)');
        [one, two].forEach(function (k, i) { place(marks[i], 0, d.y + (d.h - 4) * rock * k); show(tick[i], during(u, i ? 7.8 : 4, i ? 11.2 : 7.4)); fade(i ? 'handB' : 'handA', 0.15 + 0.85 * k); });
        for (var i = 0; i < 3; i++) fade('sign' + i, 0.55 + 0.45 * Math.max(0, Math.cos((t / 3.4 - i / 3) * TAU)));
      });
    }

    /* ---------- 4. all lines on, then L1 dead. Dots show size and direction of current, slowed right down ---------- */
    function modelSketch() {
      var s = p.star, m = stall(), T = 14, OPEN = 5, g = top(), dots = [], w = 1.9;
      s.ends.forEach(function (e, i) { for (var k = 0; k < 3; k++) dots.push([dot(g, 7, PAPER, INK), i, 0.25 + k * 0.25]); });
      var says = p.reads.map(function (q, i) { hide('read' + i); return live(g, q[0], q[1], q[2], { align: 'centre', bold: true, color: LINES[i] }); });
      hide('state'); var state = live(g, p.state[0], p.state[1], p.state[2], { bold: true, color: CORAL });
      frames.push(function (t) {
        var u = wrap(t, T), dead = u >= OPEN && u < T - 1, big = m.one / m.all;
        // Positive is into the star point. With L1 dead, what goes in on L2 comes out on L3.
        var now = [0, 1, 2].map(function (i) { return dead ? [0, 1, -1][i] * big * Math.sin(t * w) : Math.sin(t * w - i * TAU / 3); });
        dots.forEach(function (q) {
          var e = s.ends[q[1]], f = q[2] - 0.11 * (dead ? [0, 1, -1][q[1]] * big * Math.cos(t * w) : Math.cos(t * w - q[1] * TAU / 3)), size = 0.6 + 0.6 * Math.abs(now[q[1]]);
          q[0].setAttribute('transform', 'translate(' + n2(mix(e[0], s.cx, f)) + ' ' + n2(mix(e[1], s.cy, f)) + ') scale(' + n2(size) + ')');
          show(q[0], dead && !q[1] ? 0 : 1);
        });
        turn('gap', dead ? 0 : 38, s.cx, s.cy - s.R - 46); // the contact swings closed while all lines are on
        fade('wind0', dead ? 0.25 : 1);
        says.forEach(function (f, i) { f((dead ? (i ? m.shown : 0) : m.all) + ' A'); });
        state(dead ? 'L1 dead' : 'All lines on');
      });
    }

    /* ---------- 5. the tester works along one line. First the break is before the motor, then inside it ---------- */
    function partsSketch() {
      var q = p.grid, PASS = 7, T = PASS * 2, NAMES = ['fuse', 'pole', 'cable', 'coil'], g = top(), cy = q.y + q.h / 2;
      var probe = path(g, 'M0 0', SAFE, 8), cross = path(g, 'M0 0', CORAL, 8), hole = path(g, 'M0 0', PAPER, 20);
      g.insertBefore(hole, probe);
      hole.style.strokeLinecap = 'butt';
      frames.push(function (t) {
        var u = wrap(t, T), pass = Math.floor(u / PASS), k = u - pass * PASS, bad = pass ? 3 : 0, n = Math.min(3, Math.floor(k / 1.3)), x = q.x + q.step * n, bx = q.x + q.step * bad + q.w / 2, found = during(k, bad * 1.3 + 0.5, PASS);
        probe.setAttribute('d', outline({ x: x, y: q.y, w: q.w, h: q.h }, 4)); probe.style.stroke = n === bad && found ? CORAL : SAFE;
        show(probe, during(k, -0.4, 5.6) * (0.75 + 0.25 * Math.cos(t * 7)));
        hole.setAttribute('d', seg(bx - 8, cy, bx + 8, cy)); show(hole, found);
        cross.setAttribute('d', seg(bx - 9, cy - 11, bx + 9, cy + 11) + seg(bx + 9, cy - 11, bx - 9, cy + 11)); show(cross, found * (0.75 + 0.25 * Math.cos(t * 5)));
        NAMES.forEach(function (s, i) { fade(s + '0', i === bad ? 1 - 0.4 * found : 1); });
        fade('before', pass ? 0.25 : 0.4 + 0.6 * found); fade('inside', pass ? 0.4 + 0.6 * found : 0.25);
      });
    }

    /* ---------- 6. read each line, compare with full load, then write it up ---------- */
    function exampleSketch() {
      var EACH = 1.7, T = EACH * 3 + 8, g = top(), fills = p.bars.map(function (q, i) { return i ? path(under('amps' + i), 'M0 0', i === 1 ? '#a9b4bf' : '#6bb0ec', q.h - 10) : null; });
      var jaw = path(g, 'M0 0', PAPER, 6), ticks = p.notes.map(function (q) { return dot(g, 7, GREEN, GREEN); });
      fills.forEach(function (el) { if (el) el.style.strokeLinecap = 'butt'; });
      ticks.forEach(function (el, i) { place(el, p.notes[i][0], p.notes[i][1]); });
      frames.push(function (t) {
        var u = wrap(t, T), end = 1 - ease((u - T + 0.8) / 0.8), n = Math.min(2, Math.floor(u / EACH)), q = p.bars[n];
        jaw.setAttribute('d', outline({ x: q.x - 58, y: q.y, w: 48, h: q.h }, 3)); show(jaw, (u < EACH * 3 + 0.8 ? 1 : 0) * (0.7 + 0.3 * Math.cos(t * 6)));
        p.bars.forEach(function (b, i) {
          var k = ease((u + 0.1 - i * EACH) / 1.1) * end;
          if (fills[i]) { fills[i].setAttribute('d', seg(b.x + 5, b.y + b.h / 2, b.x + 5 + Math.max(0.1, (b.w - 10) * k), b.y + b.h / 2)); show(fills[i], k > 0.01 ? 1 : 0); }
          fade('times' + i, 0.12 + 0.88 * ease((u - i * EACH - 0.9) / 0.4) * end);
        });
        ticks.forEach(function (el, i) { show(el, ease((u - EACH * 3 - 0.6 - i * 1.3) / 0.4) * end * (0.75 + 0.25 * Math.cos(t * 5 - i))); });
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
    try { [pathSketch, safeSketch, shaftSketch, modelSketch, partsSketch, exampleSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     Diagnosis privacy: every point opens the same first case at clue 1, whatever the board was about. Only the part to
     inspect changes. No later clue, fault, evidence or mark is ever set. The Calc readings stay exactly as supplied,
     so the exercise does not name its own answer. */
  var INSPECT = ['latest', 'starter', 'load', 'meter', 'motor', 'meter'];
  function preset(point) {
    var part = INSPECT[point - 1], mode = 'projector', mystery = '1';
    if (!part) throw new RangeError('MCH-11 preset point must be 1 to ' + INSPECT.length);
    return {
      trace: 'supply', step: 2, mode: mode, mystery: mystery, clue: 1, clueFor: mode + mystery, inspect: part,
      area: 'none', guess: 'none', proof: '0', markFor: '', answerFor: '',
      l1: EXERCISE.amps[0], l2: EXERCISE.amps[1], l3: EXERCISE.amps[2], full: EXERCISE.full, phase: 0, playing: true
    };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['mch-11'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
