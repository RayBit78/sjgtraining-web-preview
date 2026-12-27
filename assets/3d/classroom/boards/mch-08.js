/* ENG-EMT-001 · Studio v1 rollout · boards/mch-08.js · LESSON-MCH-08
   Tests before connection: IR, continuity, winding ID. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['mch-08'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. Supply values come from ECD.course.countries.AU.
   Readings are the made-up Motor A examples from labs/mch-08.js. Not a test procedure for real equipment, and no pass limits.
   A preset never confirms a safety step, records a reading, changes motor or discharges a winding. See the note at POINTS.
   v1.32, point 5 only: the black lead stays black on every board, a charged winding has a cue that does not depend on colour,
   and the discharge warning is never dimmed. Timing, routes, words, readings and presets are as before. */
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
  GLYPH['\u03a9'] = [70, '3,98 24,97! 10,72 5,38 17,8 36,0 55,8 66,38 61,72 47,97! 68,98'];
  GLYPH['?'] = [50, '5,18 20,1 42,10 42,32 25,52 24,72|24,93 26,99'];
  GLYPH['>'] = [54, '6,26 48,52! 6,80'];
  var RED = '#c8202c', DEEP = '#1f4b9c', TINT = [RED, PAPER, DEEP], PHASE = ['U', 'V', 'W'];
  var OHMS = [2.4, 2.4, 2.5], LOW = Math.min.apply(null, OHMS), HIGH = Math.max.apply(null, OHMS), SPREAD = (HIGH - LOW) / LOW * 100;
  function ohm(v) { return v.toFixed(1) + ' \u03a9'; }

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

  /* The black lead of the insulation tester, point 5. INK turns light on a graphite board, so a lead drawn in INK stops being black there.
     This lead keeps a black of its own over a pale sheath. Neither colour is in the surface tables of whiteboard.css, so both stay as drawn
     on every board: the black reads on a light board and the sheath gives it an edge on a dark one.
     The sheath stops short of both ends, so it never covers the meter, a terminal or the frame. */
  var LEAD = '#0c0d10', SHEATH = '#f2eee6', CORE = 6, COAT = 13, SHORT = [9, 7.5]; // sheath held back from the meter and from the tip
  // The cubic pieces that curve() draws through the same points, so a length of the same line can be drawn on its own.
  function cubics(p) {
    var out = [];
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i], b = p[i + 1], back = i > 0 && !a[2] ? p[i - 1] : null, on = i + 2 < p.length && !b[2] ? p[i + 2] : null;
      var k = Math.hypot(b[0] - a[0], b[1] - a[1]), t1 = back ? tangent(back, a, b) : null, t2 = on ? tangent(a, b, on) : null;
      var c1 = t1 ? [a[0] + t1[0] * k * 0.36, a[1] + t1[1] * k * 0.36] : null;
      var c2 = t2 ? [b[0] - t2[0] * k * 0.36, b[1] - t2[1] * k * 0.36] : null;
      if (!c1 && !c2) { c1 = between(a, b, 1 / 3); c2 = between(a, b, 2 / 3); }
      if (!c1) c1 = [a[0] + (c2[0] - a[0]) * 0.5, a[1] + (c2[1] - a[1]) * 0.5];
      if (!c2) c2 = [b[0] + (c1[0] - b[0]) * 0.5, b[1] + (c1[1] - b[1]) * 0.5];
      out.push([[a[0], a[1]], c1, c2, [b[0], b[1]]]);
    }
    return out;
  }
  function between(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  // One cubic cut in two at t.
  function split(q, t) {
    var a = between(q[0], q[1], t), b = between(q[1], q[2], t), c = between(q[2], q[3], t), d = between(a, b, t), e = between(b, c, t), f = between(d, e, t);
    return [[q[0], a, d, f], [f, e, c, q[3]]];
  }
  // How far along one cubic, from 0 to 1, a given length of line ends. Never more than 0.8, so a short piece is never used up.
  function reach(q, len) {
    var N = 32, at = q[0], run = 0;
    for (var i = 1; i <= N; i++) {
      var to = split(q, i / N)[0][3], step = Math.hypot(to[0] - at[0], to[1] - at[1]);
      if (run + step >= len) return Math.min(0.8, (i - 1 + (len - run) / (step || 1)) / N);
      run += step; at = to;
    }
    return 0.8;
  }
  // The line through pts, less a length at the start and at the end.
  function sheath(pts, start, end) {
    var q = cubics(pts), n = q.length - 1;
    q[0] = split(q[0], reach(q[0], start))[1];
    q[n] = split(q[n], 1 - reach(q[n].slice().reverse(), end))[0];
    return 'M' + r(q[0][0][0]) + ' ' + r(q[0][0][1]) + q.map(function (c) { return 'C' + [c[1][0], c[1][1], c[2][0], c[2][1], c[3][0], c[3][1]].map(r).join(' '); }).join('');
  }
  function blackLead(p, pts) { p.add(sheath(pts, SHORT[0], SHORT[1]), SHEATH, COAT); p.path(pts, LEAD, CORE); }
  // The outer edges of a named part, with the width of its ink.
  function bounds(p, name) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    p.parts[name].forEach(function (i) {
      var s = p.strokes[i], n = s.d.match(/-?\d+\.?\d*/g).map(Number), h = s.width / 2;
      for (var k = 0; k < n.length; k += 2) { x0 = Math.min(x0, n[k] - h); x1 = Math.max(x1, n[k] + h); y0 = Math.min(y0, n[k + 1] - h); y1 = Math.max(y1, n[k + 1] + h); }
    });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  function coilPoints(x, y, w, tall, loops) {
    var a = x + w * 0.14, step = w * 0.72 / loops, pts = [[x, y], [a, y, true]];
    for (var i = 0; i < loops; i++) for (var k = 1; k <= 4; k++) pts.push([a + step * (i + k / 4), y - tall * Math.sin(Math.PI * k / 4), k === 4]);
    pts.push([x + w, y]);
    return pts;
  }
  function stud(p, x, y, rad) { p.oval(x, y, rad, rad, INK, 4, '#e2a765'); }
  function earth(p, x, y, k) {
    p.line(x, y, x, y + 16 * k, GREEN, 5);
    [20, 13, 6].forEach(function (w, i) { p.line(x - w * k, y + (16 + 8 * i) * k, x + w * k, y + (16 + 8 * i) * k, GREEN, 5); });
  }
  function tick(p, name, x, y, s) { p.part(name, function () { p.path([[x, y], [x + s * 0.35, y + s * 0.4, true], [x + s, y - s * 0.55]], GREEN, 7); }); }
  function meter(p, x, y, w, h, says, size, name, small) {
    p.box(x, y, w, h, INK, 5, HI.yellow, 10);
    p.box(x + 16, y + 16, w - 32, size * 1.7, INK, 4, '#e8f7ea', 5);
    p.part('reading', function () { p.text(says, x + w / 2, y + 16 + size * 1.3, size, { align: 'centre', bold: true }); });
    name.forEach(function (s, i) { p.text(s, x + w / 2, y + 16 + size * 1.7 + small * (1.35 + 1.35 * i), small, { align: 'centre' }); });
    p.screen = { x: x + w / 2, y: y + 16 + size * 1.3, size: size };
  }

  /* ---------- 1. the three safety steps ---------- */
  function safe(p, tall) {
    var v = supply();
    var isolator = function (x, y, w, h, size) {
      var cx = x + w / 2, cy = y + h * 0.44, R = h * 0.16, ly = y + h * 0.875;
      p.box(x, y, w, h, INK, 5, STEEL, 10);
      p.text('Isolator', cx, y + size * 1.3, size, { align: 'centre', bold: true });
      p.oval(cx, cy, R, R, INK, 4, PAPER);
      p.part('handle', function () { p.line(cx - R * 0.72, cy, cx + R * 0.72, cy, CORAL, 12); });
      p.part('off', function () { p.text('OFF', cx, y + h * 0.735, size, { align: 'centre', bold: true }); });
      p.part('lock', function () {
        p.path([[cx - 11, ly], [cx - 11, ly - 10], [cx, ly - 19], [cx + 11, ly - 10], [cx + 11, ly]], INK, 5);
        p.box(cx - 18, ly, 36, 24, INK, 4, HI.yellow, 4);
      });
      p.iso = { cx: cx, cy: cy, ly: ly };
    };
    var tag = function (x, y, w, h, size) {
      p.part('tag', function () {
        p.path([[p.iso.cx + 20, p.iso.ly + 12], [(p.iso.cx + x) / 2 + 30, p.iso.ly + 18], [x, y + h / 2]], INK, 3);
        p.box(x, y, w, h, CORAL, 5, HI.coral, 6);
        p.text('Danger tag', x + w / 2, y + h / 2 + size * 0.45, size, { align: 'centre', bold: true });
      });
    };
    var prove = function (xs, y, w, h, size, small) {
      ['Prove', 'Test', 'Prove'].forEach(function (s, i) {
        p.box(xs[i], y, w, h, INK, 4, PAPER, 8);
        p.text(s, xs[i] + 16, y + h / 2 + size * 0.48, size, { bold: true });
        p.oval(xs[i] + w - 30, y + h / 2, 15, 15, INK, 4, i === 1 ? STEEL2 : '#ffb000');
        p.text(['Known source', 'Motor: dead', 'Known source'][i], xs[i] + w / 2, y + h + small * 1.35, small, { align: 'centre' });
        if (i) p.arrow([[xs[i - 1] + w + 6, y + h / 2], [xs[i] - 6, y + h / 2]], GREEN, 5, 12);
      });
      p.lamps = xs.map(function (x) { return { x: x + w - 30, y: y + h / 2 }; });
    };
    var steps = function (list, x, y, gap, size, line) {
      list.forEach(function (rows, i) {
        var at = y + gap * i;
        p.box(x, at - size * 0.95, size * 1.15, size * 1.15, INK, 4, PAPER, 5);
        tick(p, 'tick' + i, x + size * 0.18, at - size * 0.35, size * 0.95);
        rows.forEach(function (s, n) { p.text(s, x + size * 1.75, at + line * n, size); });
      });
    };
    if (tall) {
      p.title(['Make it safe', 'before any test'], 34, 60, 40, CORAL);
      isolator(34, 158, 150, 194, 24);
      wire(p, [[184, 205], [300, 178], [440, 176]], INK, 5);
      p.machine(478, 236, 0.66, 14);
      tag(208, 302, 158, 46, 22);
      p.text('Motor', 478, 336, 24, { align: 'centre' });
      prove([24, 214, 404], 376, 164, 56, 25, 22);
      steps([['Isolate, lock off, tag out'], ['Prove dead: prove, test, prove'], ['Links, VSD, soft starter off']], 34, 518, 46, 26, 0);
      p.text('Trained, authorised people only', 300, 664, 26, { align: 'centre', swipe: HI.yellow });
      p.text(v.nominal, 300, 712, 22, { align: 'centre' });
      p.text(v.site, 300, 742, 22, { align: 'centre' });
      p.text(v.asnzs, 34, 782, 22, { color: GREY }); p.text(v.iec, 566, 782, 22, { color: GREY, align: 'right' });
      return;
    }
    p.title(['Make it safe before any test'], 50, 74, 46, CORAL);
    isolator(50, 130, 200, 250, 26);
    wire(p, [[250, 200], [380, 168], [500, 184]], INK, 6);
    p.machine(540, 252, 0.76, 18);
    tag(276, 316, 166, 50, 23);
    p.text('Motor', 540, 362, 25, { align: 'centre' });
    prove([50, 250, 450], 408, 166, 64, 28, 23);
    steps([['Isolate, lock off', 'and tag out'], ['Prove dead:', 'prove, test, prove'], ['Links, VSD and', 'soft starter off']], 700, 158, 92, 29, 37);
    p.text('Trained, authorised people only', 700, 448, 27, { swipe: HI.yellow });
    p.text(v.nominal, 700, 505, 25);
    p.text(v.site, 700, 541, 25);
    p.text(v.asnzs, 50, 566, 23, { color: GREY }); p.text(v.iec, 380, 566, 23, { color: GREY });
  }

  /* ---------- 2. find the pairs with an ohmmeter ---------- */
  var ENDS = [[0, 4], [1, 5], [2, 3]]; // terminal numbers 1-5, 2-6 and 3-4, as in the lesson
  // Four points from a meter socket to a terminal. Top row leads go over, bottom row leads go under.
  function probe(p, jack, n) {
    var t = p.studs[n], top = n < 3;
    return [jack, top ? p.over : [Math.max(t[0] + 50, p.under[0] - 60), p.under[1]], [t[0] + 30, t[1] + (top ? -58 : 56)], [t[0], t[1] + (top ? -22 : 22)]];
  }
  function pairs(p, tall) {
    var block = function (x, y, w, h, xs, ys) {
      p.box(x, y, w, h, INK, 5, STEEL, 10);
      p.studs = [0, 1, 2, 3, 4, 5].map(function (n) { return [xs[n % 3], ys[n < 3 ? 0 : 1]]; });
      ENDS.forEach(function (e, k) { p.part('pair' + k, function () { wire(p, [p.studs[e[0]], p.studs[e[1]]], TINT[k], 7); }); });
      p.studs.forEach(function (t, n) { stud(p, t[0], t[1], 23); p.text(String(n + 1), t[0], t[1] + 11, 26, { align: 'centre', bold: true }); });
      ENDS.forEach(function (e, k) {
        p.part('name' + k, function () {
          p.text(PHASE[k] + '1', p.studs[e[0]][0] + 32, p.studs[e[0]][1] + 9, 23, { bold: true });
          p.text(PHASE[k] + '2', p.studs[e[1]][0] - 32, p.studs[e[1]][1] + 9, 23, { bold: true, align: 'right' });
        });
      });
    };
    var leads = function () {
      p.part('blackLead', function () { p.path(probe(p, p.jacks[1], 4), INK, 6); });
      p.part('redLead', function () { p.path(probe(p, p.jacks[0], 0), RED, 6); });
    };
    if (tall) {
      p.title(['Find the winding pairs'], 34, 66, 42, BLUE);
      block(24, 134, 450, 310, [120, 258, 396], [214, 354]);
      meter(p, 392, 512, 184, 116, ohm(OHMS[0]), 30, ['Ohms'], 25);
      p.over = [512, 220]; p.under = [470, 446]; p.jacks = [[520, 512], [450, 512]];
      leads();
      p.text('Links off first', 34, 506, 27, { bold: true, swipe: HI.blue });
      p.text('OL: no path', 34, 550, 27, { bold: true });
      p.text('Low ohms: a pair', 34, 594, 27, { bold: true, swipe: HI.green });
      ['U: 1 and 5', 'V: 2 and 6', 'W: 3 and 4'].forEach(function (s, k) { p.part('found' + k, function () { p.text(s + ', ' + ohm(OHMS[k]), 34, 644 + 36 * k, 26); }); });
      p.text('Proved dead', 392, 668, 25, { color: GREEN, bold: true }); p.text('before testing', 392, 700, 23, { color: GREEN });
      p.text('Numbers match the 3D lab.', 300, 756, 23, { align: 'centre' }); p.text('Real motors may differ', 300, 784, 23, { align: 'centre' });
      return;
    }
    p.title(['Find the winding pairs'], 50, 74, 46, BLUE);
    block(44, 136, 456, 326, [142, 282, 422], [222, 374]);
    meter(p, 572, 300, 180, 122, ohm(OHMS[0]), 32, ['Ohms'], 26);
    p.over = [536, 190]; p.under = [536, 440]; p.jacks = [[572, 330], [572, 392]];
    leads();
    p.text('Links off first', 800, 160, 29, { bold: true, swipe: HI.blue }); p.text('Each winding on its own', 800, 198, 25);
    p.text('OL: no path', 800, 254, 29, { bold: true }); p.text('Try the next terminal', 800, 292, 25);
    p.text('Low ohms: a pair', 800, 348, 29, { bold: true, swipe: HI.green }); p.text('Both ends of one winding', 800, 386, 25);
    ['U: 1 and 5', 'V: 2 and 6', 'W: 3 and 4'].forEach(function (s, k) { p.part('found' + k, function () { p.text(s + ', ' + ohm(OHMS[k]), 800, 442 + 40 * k, 28); }); });
    p.text('Isolated, locked off, tagged out, proved dead', 50, 518, 26, { swipe: HI.yellow });
    p.text('Numbers match the 3D lab. Real motors may differ', 50, 568, 24);
  }

  /* ---------- 3. starts and finishes ---------- */
  function ends(p, tall) {
    var one = function (x, y, w, h, mx, my, mw, size) {
      p.text('Start U1', x, y - 46, size, { align: 'centre', bold: true }); p.text('Finish U2', x + w, y - 46, size, { align: 'centre', bold: true });
      wire(p, coilPoints(x, y, w, h, 5), RED, 7);
      stud(p, x, y, 12); stud(p, x + w, y, 12);
      meter(p, mx, my, mw, 92, '+', 34, [], 0);
      p.tips = [[x, y + 14], [x + w, y + 14]]; p.jacks = [[mx, my + 62], [mx + mw, my + 62]];
      p.part('redLead', function () { p.path([p.jacks[0], [(mx + x) / 2, my + 58], p.tips[0]], RED, 6); });
      p.part('blackLead', function () { p.path([p.jacks[1], [(mx + mw + x + w) / 2, my + 58], p.tips[1]], INK, 6); });
    };
    var three = function (x, w, ys, h, ax, aw, size) {
      p.arrows = [];
      ys.forEach(function (y, k) {
        wire(p, coilPoints(x, y, w, h, 4), TINT[k], 6);
        p.part('left' + k, function () { p.text(PHASE[k] + '1', x - 12, y + size * 0.4, size, { align: 'right', bold: true }); });
        p.part('right' + k, function () { p.text(PHASE[k] + '2', x + w + 12, y + size * 0.4, size, { bold: true }); });
        p.part('arrow' + k, function () { p.arrow([[ax, y - 6], [ax + aw, y - 6]], GREEN, 7, 18); });
        p.arrows.push([ax + aw / 2, y - 6]);
      });
      p.wEnds = { left: x - 12, right: x + w + 12, y: ys[2] + size * 0.4, size: size };
    };
    if (tall) {
      p.title(['Starts and finishes'], 34, 66, 44, GREEN);
      one(110, 208, 380, 40, 220, 254, 160, 25);
      p.part('plus', function () { p.text('Red on the start: +', 300, 392, 27, { align: 'centre', swipe: HI.green }); });
      p.part('minus', function () { p.text('Red on the finish: \u2212', 300, 434, 27, { align: 'centre', swipe: HI.coral }); });
      p.text('Do this after the pairs are found', 300, 480, 25, { align: 'centre' });
      p.part('good', function () { p.text('All three the same way', 300, 528, 27, { align: 'centre', bold: true }); });
      three(96, 270, [580, 632, 684], 26, 440, 110, 25);
      p.part('bad', function () { p.text('One reversed winding upsets the field', 300, 734, 25, { align: 'centre', color: CORAL }); });
      p.text('Simplified teaching check', 300, 776, 23, { align: 'centre', color: GREY });
      return;
    }
    p.title(['Starts and finishes'], 50, 74, 46, GREEN);
    one(120, 232, 340, 44, 210, 300, 160, 27);
    p.part('plus', function () { p.text('Red on the start: +', 70, 462, 29, { swipe: HI.green }); });
    p.part('minus', function () { p.text('Red on the finish: \u2212', 70, 512, 29, { swipe: HI.coral }); });
    p.text('Do this after the pairs are found', 70, 566, 26);
    p.part('good', function () { p.text('All three the same way', 640, 158, 29, { bold: true }); });
    three(686, 270, [230, 306, 382], 32, 1036, 110, 27);
    p.part('bad', function () { p.text('One reversed winding', 640, 454, 29, { color: CORAL, bold: true }); p.text('upsets the motor field', 640, 494, 29, { color: CORAL, bold: true }); });
    p.text('Simplified teaching check', 640, 566, 25, { color: GREY });
  }

  /* ---------- 4. compare the three resistances. Bars start at zero ---------- */
  function compare(p, tall) {
    var bars = function (x, y, gap, h, unit, size) {
      p.line(x, y - 14, x, y + gap * 2 + h + 14, INK, 5);
      p.bars = OHMS.map(function (v, k) {
        var at = y + gap * k;
        p.text(PHASE[k] + '1-' + PHASE[k] + '2', x - 14, at + h / 2 + size * 0.46, size, { align: 'right', bold: true });
        p.part('bar' + k, function () { p.box(x + 3, at, v * unit, h, INK, 4, [HI.coral, '#f1f3f5', HI.blue][k], 3); });
        p.part('value' + k, function () { p.text(ohm(v), x + HIGH * unit + 22, at + h / 2 + size * 0.5, size + 3, { bold: true }); });
        return { x: x + 3, y: at, w: v * unit, h: h };
      });
      p.extra = { x: x + 3 + LOW * unit, y: y + gap * 2, w: (HIGH - LOW) * unit, h: h };
    };
    var sums = [HIGH.toFixed(1) + ' \u2212 ' + LOW.toFixed(1) + ' = ' + ohm(HIGH - LOW), (HIGH - LOW).toFixed(1) + ' \u00f7 ' + LOW.toFixed(1) + ' \u00d7 100 = ' + SPREAD.toFixed(1) + '%'], end = 'About ' + Math.round(SPREAD) + '%';
    if (tall) {
      p.title(['Compare the windings'], 34, 66, 42, COPPER);
      bars(150, 138, 66, 46, 122, 26);
      p.text('Example readings. Bars start at 0', 300, 362, 24, { align: 'centre' });
      p.part('sum0', function () { p.text(sums[0], 60, 420, 31); });
      p.part('sum1', function () { p.text(sums[1], 60, 474, 31); });
      p.part('sum2', function () { p.text(end, 300, 548, 42, { align: 'centre', bold: true }); }); p.ring(300, 530, 142, 42, CORAL, 5);
      p.text('A comparison, not a pass limit', 300, 620, 27, { align: 'centre', swipe: HI.yellow });
      p.text('One stands out? Suspect. Investigate', 300, 670, 25, { align: 'centre' });
      p.text('OL on the last pair: open winding', 300, 712, 25, { align: 'centre' });
      p.text('Do not connect. Record and report', 300, 756, 26, { align: 'centre', color: CORAL });
      return;
    }
    p.title(['Compare the windings'], 50, 74, 46, COPPER);
    bars(174, 146, 76, 54, 124, 28);
    p.text('Example readings. Bars start at 0', 50, 412, 25);
    p.part('sum0', function () { p.text(sums[0], 680, 170, 34); });
    p.part('sum1', function () { p.text(sums[1], 680, 232, 34); });
    p.part('sum2', function () { p.text(end, 850, 322, 46, { align: 'centre', bold: true }); }); p.ring(850, 301, 152, 46, CORAL, 6);
    p.text('A comparison, not a pass limit', 680, 412, 29, { swipe: HI.yellow });
    p.text('One stands out? It is suspect. Investigate', 50, 474, 28);
    p.text('OL on the last pair: open winding', 50, 520, 28);
    p.text('Do not connect. Record and report', 50, 568, 28, { color: CORAL });
  }

  /* ---------- 5. insulation resistance, then discharge every time ---------- */
  var ROUTES = [[0, 3], [1, 3], [2, 3], [0, 1], [1, 2], [2, 0]]; // windings 0 to 2, and 3 for the frame
  function clip(p, jack, n) { var t = p.spots[n]; return [jack, [p.turn, jack[1]], [p.turn - 12, t[1]], [t[0], t[1]]]; }
  function insulation(p, tall) {
    var motor = function (x, w, ys, h, fy, fh, size) {
      ys.forEach(function (y, k) {
        p.text(PHASE[k], x - 14, y + size * 0.4, size, { align: 'right', bold: true });
        p.part('coil' + k, function () { wire(p, coilPoints(x, y, w, h, 5), TINT[k], 7); });
        stud(p, x + w, y, 9);
      });
      p.box(x - 20, fy, w + 40, fh, INK, 5, STEEL2, 5);
      p.text('Motor frame', x + w / 2, fy + fh / 2 + size * 0.42, size - 3, { align: 'centre' });
      p.spots = ys.map(function (y) { return [x + w + 10, y]; }).concat([[x + w + 22, fy + fh / 2]]);
      p.coils = ys.map(function (y) { return { x: x, y: y, w: w, h: h }; });
    };
    var leads = function () {
      p.part('blackLead', function () { blackLead(p, clip(p, p.jacks[1], 3)); });
      p.part('redLead', function () { p.path(clip(p, p.jacks[0], 0), RED, 6); });
    };
    if (tall) {
      p.title(['Insulation resistance'], 34, 66, 42, CORAL);
      motor(66, 270, [178, 242, 306], 28, 346, 40, 26);
      meter(p, 412, 150, 170, 170, '>500 M\u03a9', 24, ['IR tester', '500 V', 'DC max'], 24);
      p.turn = 386; p.jacks = [[412, 206], [412, 280]]; leads();
      p.part('dis', function () { p.text('Discharge before moving the leads', 300, 436, 26, { align: 'centre', swipe: HI.coral, bold: true }); });
      p.warn = bounds(p, 'dis');
      p.part('first', function () { p.text('First: each winding to frame', 34, 490, 27); });
      p.part('then', function () { p.text('Then: winding to winding', 34, 532, 27); });
      p.text('>500 M\u03a9: example, not a limit', 34, 580, 26, { swipe: HI.yellow });
      p.text('Never test thermistors', 34, 624, 26, { color: CORAL, bold: true });
      p.text('VSD, soft starter off first', 34, 664, 26, { color: CORAL });
      p.text('Open winding: one end is partial.', 34, 714, 25); p.text('The other end is not tested', 34, 746, 25);
      p.text('Limits TBC: check maker data', 34, 784, 23, { color: GREY });
      return;
    }
    p.title(['Insulation resistance'], 50, 74, 46, CORAL);
    motor(100, 330, [182, 256, 330], 34, 380, 46, 28);
    meter(p, 540, 160, 186, 180, '>500 M\u03a9', 27, ['IR tester', '500 V', 'DC max'], 25);
    p.turn = 500; p.jacks = [[540, 214], [540, 304]]; leads();
    p.part('dis', function () { p.text('Discharge before', 540, 396, 27, { swipe: HI.coral, bold: true }); p.text('moving the leads', 540, 434, 27, { swipe: HI.coral, bold: true }); });
    p.warn = bounds(p, 'dis');
    p.part('first', function () { p.text('First: each winding', 800, 158, 28); p.text('to the frame', 800, 194, 28); });
    p.part('then', function () { p.text('Then: winding', 800, 246, 28); p.text('to winding', 800, 282, 28); });
    p.text('>500 M\u03a9: an example,', 800, 340, 27, { swipe: HI.yellow }); p.text('not a limit', 800, 378, 27, { swipe: HI.yellow });
    p.text('Never test thermistors', 800, 434, 27, { color: CORAL, bold: true });
    p.text('VSD, soft starter off first', 800, 474, 26, { color: CORAL });
    p.text('Open winding: IR from one end is a partial test.', 50, 500, 26); p.text('The other end is not tested', 50, 536, 26);
    p.text('Limits TBC: check maker data', 50, 576, 24, { color: GREY });
  }

  /* ---------- 6. fill in the sheet, then decide ---------- */
  var ROWS = [['Winding ohms', OHMS.map(function (v) { return v.toFixed(1); }).join(', ') + ' \u03a9'], ['Starts, finishes', 'Confirmed'], ['IR to frame', '>500 M\u03a9'], ['IR between windings', '>500 M\u03a9'], ['Earth to frame', '0.1 \u03a9']];
  function decide(p, tall) {
    var sheet = function (x, y, w, gap, size) {
      p.box(x, y, w, gap * 6 + 8, INK, 5, '#fbfcfe', 8);
      p.text('Test sheet: new pump motor', x + w / 2, y + gap * 0.68, size, { align: 'centre', bold: true });
      p.rows = ROWS.map(function (row, i) {
        var at = y + gap * (i + 1.7);
        p.line(x + 6, at - gap * 0.68, x + w - 6, at - gap * 0.68, STEEL2, 3);
        tick(p, 'tick' + i, x + 16, at - size * 0.4, size * 0.8);
        p.text(row[0], x + 24 + size, at, size);
        p.part('value' + i, function () { p.text(row[1], x + w - 16, at, size, { align: 'right', bold: true }); });
        return { x: x + 8, y: at - size * 0.4, w: w - 16, h: gap * 0.8 };
      });
    };
    // Pump on the left, motor on the right. Isolated, so the shaft never turns.
    var set = function (x, y, k) {
      var px = x - 200 * k;
      p.oval(px, y, 52 * k, 52 * k, INK, 5, HI.blue);
      p.poly([[px - 18 * k, y - 48 * k], [px - 18 * k, y - 84 * k], [px + 18 * k, y - 84 * k], [px + 18 * k, y - 48 * k]], INK, 4, HI.blue);
      p.machine(x, y, k, 38 * k);
      p.route = [[x + 64 * k, y + 70 * k], [x + 130 * k, y + 88 * k], [x + 154 * k, y + 60 * k]];
      p.part('bond', function () { p.path(p.route, GREEN, 6); });
      earth(p, x + 154 * k, y + 60 * k, 0.8);
    };
    if (tall) {
      p.title(['Record it, then decide'], 34, 66, 42, BLUE);
      sheet(24, 116, 552, 46, 25);
      p.text('Example readings only', 300, 434, 23, { align: 'centre', color: GREY });
      set(380, 520, 0.6);
      p.part('doubt', function () { p.text('Any doubt: do not connect', 300, 624, 28, { align: 'centre', bold: true, swipe: HI.coral }); });
      p.text('Record it and report it', 300, 662, 25, { align: 'centre' });
      p.part('clear', function () { p.text('No fault shown: check the limits', 300, 708, 26, { align: 'centre', swipe: HI.green }); });
      p.text('AS/NZS 3000 limits TBC. IEC separate, TBC', 300, 746, 22, { align: 'centre' });
      p.text('Open winding: mark its IR partial', 300, 782, 23, { align: 'centre' });
      return;
    }
    p.title(['Record it, then decide'], 50, 74, 46, BLUE);
    sheet(50, 124, 580, 62, 28);
    p.text('Example readings only', 50, 546, 25, { color: GREY });
    p.text('Open winding: mark its IR partial', 50, 580, 25);
    set(960, 214, 0.8);
    p.part('doubt', function () { p.text('Any doubt: do not connect', 690, 366, 30, { bold: true, swipe: HI.coral }); });
    p.text('Record it and report it', 690, 406, 27);
    p.part('clear', function () { p.text('No fault shown: check the limits', 690, 464, 28, { swipe: HI.green }); });
    p.text('AS/NZS 3000 and maker limits: TBC', 690, 508, 25);
    p.text('IEC limits are separate: TBC', 690, 546, 25);
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: safe, title: 'Make It Safe Before Any Test', about: function () { var v = supply(); return 'Three safety steps come before any resistance test. Step 1: isolate, lock off and tag out. An isolator is shown off, with a padlock and a danger tag. Step 2: prove it dead by prove, test, prove. Prove the tester on a known source, test the motor terminals, then prove the tester again. Step 3: disconnect the terminal links, the variable speed drive (VSD) and the soft starter. Only trained and authorised people test real equipment, using the site procedure. This drawing is not a work procedure. Australian supply: ' + v.nominal + '. ' + v.site + '. ' + v.asnzs + '. ' + v.iec + '. The two sets of rules are separate.'; } },
    { draw: pairs, title: 'Find the Winding Pairs', about: function () { return 'A motor terminal box with its links removed, after it is isolated, locked off, tagged out and proved dead. The top row is terminals 1, 2 and 3. The lower row is 4, 5 and 6. An ohmmeter shows OL, over limit, when there is no path. A low reading means the leads are on both ends of one winding. Terminals 1 and 5 are the U winding at ' + ohm(OHMS[0]) + '. Terminals 2 and 6 are V at ' + ohm(OHMS[1]) + '. Terminals 3 and 4 are W at ' + ohm(OHMS[2]) + '. The links come off first so each winding can be tested on its own. The numbers match the 3D lab. Real motors may differ.'; } },
    { draw: ends, title: 'Starts and Finishes', about: function () { return 'Finding a pair is only half the job. Each winding also has a start, such as U1, and a finish, such as U2. In this simplified teaching check the meter shows plus with the red lead on the start and minus with the red lead on the finish. The three windings are then drawn with all their starts on the left and their arrows pointing the same way. In the moving sketch the W winding is reversed and its arrow points the other way. One reversed winding upsets the motor field. Do this check after the pairs are found.'; } },
    { draw: compare, title: 'Compare the Windings', about: function () { return 'Example winding resistances as bars from zero: U1 to U2 is ' + ohm(OHMS[0]) + ', V1 to V2 is ' + ohm(OHMS[1]) + ' and W1 to W2 is ' + ohm(OHMS[2]) + '. The difference is ' + ohm(HIGH - LOW) + '. Divided by ' + LOW.toFixed(1) + ' and times 100 that is ' + SPREAD.toFixed(1) + '%, or about ' + Math.round(SPREAD) + '%. This is a comparison, not a pass limit. A winding that stands out is suspect and needs investigation. One reading does not tell you the cause. OL on the last pair means an open winding. Do not connect the motor. Record it and report it.'; } },
    { draw: insulation, title: 'Insulation Resistance, Then Discharge', about: function () { return 'An insulation resistance (IR) tester, 500 V DC maximum, is connected between a winding and the motor frame. First test each winding to the frame. Then test winding to winding: U to V, V to W and W to U. The windings hold charge after each test, so discharge them before moving the leads, every time. The example reading of more than 500 megohms is not a limit. Never use an IR tester on thermistors. Disconnect the variable speed drive (VSD) and soft starter first. If a winding is open, IR from one end is only a partial test, because the other end is not tested. Limits are TBC against maker data and the current AS/NZS 3000. IEC requirements are a separate check, TBC.'; } },
    { draw: decide, title: 'Record It, Then Decide', about: function () { return 'A test sheet for a replacement pump motor, with example readings only. ' + ROWS.map(function (r) { return r[0] + ': ' + r[1].replace('>', 'more than '); }).join('. ') + '. Earth to frame is the earth continuity test. The motor is still isolated. Any doubt means do not connect. Record it and report it. If no fault is shown, check every reading against the limits before deciding. AS/NZS 3000 and maker limits are TBC. IEC limits are separate and TBC. If a winding is open, mark its insulation readings as partial.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('MCH-08 board index must be 0 to ' + (BOARDS.length - 1));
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

    function blend(a, b, k) { return a.map(function (q, i) { return [mix(q[0], b[i][0], k), mix(q[1], b[i][1], k)]; }); }
    function reading(g, options) { hide('reading'); return live(g, p.screen.x, p.screen.y, p.screen.size, Object.assign({ align: 'centre', bold: true }, options)); }

    /* ---------- 1. each step is finished before the next one starts ---------- */
    function safeSketch() {
      var T = 16, g = top(), glow = p.lamps.map(function (l) { return path(g, 'M' + n1(l.x - 24) + ' ' + n1(l.y) + 'a24 24 0 1 1 48 0a24 24 0 1 1 -48 0', '#ffb000', 5); });
      var ring = dot(g, 7, GREEN);
      frames.push(function (t) {
        var s = wrap(t, T), gone = 1 - ease((s - 15) / 0.8), back = ease(s / 0.4);
        turn('handle', -90 * (1 - ease((s - 0.4) / 1.2)), p.iso.cx, p.iso.cy); // vertical is on, across is off
        fade('handle', Math.min(back, gone)); fade('off', ease((s - 1.4) / 0.3) * gone);
        move('lock', 'translate(0 ' + n2(-26 * (1 - ease((s - 1.9) / 0.7))) + ')');
        fade('lock', ease((s - 1.8) / 0.4) * gone); fade('tag', ease((s - 2.8) / 0.5) * gone);
        turn('tag', 1.6 * Math.sin(t * 2.4), p.iso.cx + 20, p.iso.ly + 12); // hangs from the lock
        [3.6, 10.2, 12].forEach(function (at, i) { fade('tick' + i, (0.08 + 0.92 * ease((s - at) / 0.4)) * gone); });
        glow.forEach(function (el, i) { show(el, i === 1 ? 0 : ease((s - 4.4 - i * 2) / 0.3) * (1 - ease((s - 5.9 - i * 2) / 0.3))); }); // no glow at the dead motor
        var u = clamp((s - 4.4) / 6) * 3, n = Math.min(2, Math.floor(u)), k = ease((u - n - 0.7) / 0.3), a = p.lamps[n], b = p.lamps[Math.min(2, n + 1)];
        place(ring, mix(a.x, b.x, k), a.y - 27); show(ring, s > 4 && s < 10.4 ? 1 : 0);
      });
    }

    /* ---------- 2. hold red still, move black until the ohms drop ---------- */
    function pairSketch() {
      var SEQ = [[0, 1], [0, 2], [0, 3], [0, 4, 0], [1, 2], [1, 3], [1, 5, 1], [2, 3, 2]], EACH = 1.3, T = SEQ.length * EACH + 2.6;
      hide('redLead'); hide('blackLead');
      var g = after('redLead'), black = path(g, 'M0 0', INK, 6), red = path(g, 'M0 0', RED, 6), halo = [RED, INK].map(function (c) { return path(g, 'M-31 0a31 31 0 1 1 62 0a31 31 0 1 1 -62 0', c, 3); }), say = reading(top());
      frames.push(function (t) {
        var s = wrap(t, T), n = Math.min(SEQ.length - 1, Math.floor(s / EACH)), from = SEQ[n ? n - 1 : 0], to = SEQ[n], u = s - n * EACH, k = n ? ease(u / 0.45) : 1;
        red.setAttribute('d', curve(blend(probe(p, p.jacks[0], from[0]), probe(p, p.jacks[0], to[0]), k)));
        black.setAttribute('d', curve(blend(probe(p, p.jacks[1], from[1]), probe(p, p.jacks[1], to[1]), k)));
        halo.forEach(function (el, i) { place(el, p.studs[to[i]][0], p.studs[to[i]][1]); show(el, k * (0.5 + 0.5 * Math.sin(t * 5))); });
        say(u < 0.5 ? '- - -' : to[2] === undefined ? 'OL' : ohm(OHMS[to[2]]));
        [3, 6, 7].forEach(function (at, w) {
          var seen = ease((s - at * EACH - 0.5) / 0.3) * (1 - ease((s - T + 0.4) / 0.4));
          fade('pair' + w, 0.05 + 0.95 * seen); fade('name' + w, seen); fade('found' + w, 0.15 + 0.85 * seen);
        });
      });
    }

    /* ---------- 3. swap the leads, then see what a reversed winding does ---------- */
    function endSketch() {
      var T = 10, w = p.wEnds, mid = [(p.jacks[0][0] + p.tips[0][0]) / 2, (p.jacks[1][0] + p.tips[1][0]) / 2];
      ['redLead', 'blackLead', 'left2', 'right2'].forEach(hide);
      var g = after('blackLead'), red = path(g, 'M0 0', RED, 6), black = path(g, 'M0 0', INK, 6), up = top(), say = reading(up);
      var left = live(up, w.left, w.y, w.size, { align: 'right', bold: true }), right = live(up, w.right, w.y, w.size, { bold: true });
      function lead(el, end, k) { // each lead keeps its own socket and crosses under the coil
        var a = p.jacks[end], x = mix(p.tips[end][0], p.tips[1 - end][0], k), dip = 30 * Math.sin(Math.PI * k);
        el.setAttribute('d', curve([a, [mix(mid[end], x, k), a[1] - 4 + dip * 0.4], [x, p.tips[0][1] + dip]]));
      }
      frames.push(function (t) {
        var s = wrap(t, T), k = ease((s - 0.7) / 0.9) - ease((s - 5.4) / 0.9), other = ease((s - 2.6) / 0.7) - ease((s - 8.6) / 0.7);
        lead(red, 0, k); lead(black, 1, k);
        say(k < 0.02 ? '+' : k > 0.98 ? '\u2212' : '- - -');
        fade('plus', 0.25 + 0.75 * (1 - k)); fade('minus', 0.25 + 0.75 * k);
        left(other > 0.5 ? 'W2' : 'W1'); right(other > 0.5 ? 'W1' : 'W2');
        turn('arrow2', 180 * other, p.arrows[2][0], p.arrows[2][1]);
        [0, 1].forEach(function (n) { move('arrow' + n, 'translate(' + n2(4 * Math.sin(t * 3)) + ' 0)'); });
        fade('good', 1 - 0.75 * other); fade('bad', 0.25 + 0.75 * other);
      });
    }

    /* ---------- 4. three readings, then the difference ---------- */
    function compareSketch() {
      var T = 14, g = after('bar2'), fills = [HI.coral, '#f1f3f5', HI.blue];
      p.bars.forEach(function (b, k) { hide('bar' + k); });
      var bars = p.bars.map(function (b, k) { return path(g, 'M0 0', INK, 4, fills[k]); }), e = p.extra;
      var more = path(g, 'M' + n1(e.x) + ' ' + n1(e.y) + 'h' + n1(e.w) + 'v' + n1(e.h) + 'h' + n1(-e.w) + 'Z', CORAL, 3, CORAL), rule = path(g, seg(e.x, p.bars[0].y - 8, e.x, e.y + e.h + 8), CORAL, 3);
      rule.style.strokeDasharray = '3 9';
      frames.push(function (t) {
        var s = wrap(t, T), gone = 1 - ease((s - 13.4) / 0.5);
        p.bars.forEach(function (b, k) {
          var u = ease((s - k * 1.4) / 1) * gone;
          bars[k].setAttribute('d', 'M' + n1(b.x) + ' ' + n1(b.y) + 'h' + n1(Math.max(1, b.w * u)) + 'v' + n1(b.h) + 'h' + n1(-Math.max(1, b.w * u)) + 'Z');
          fade('value' + k, ease((s - k * 1.4 - 0.9) / 0.3) * gone);
        });
        var seen = ease((s - 4.6) / 0.5) * gone;
        show(rule, seen); show(more, seen * (0.65 + 0.35 * Math.sin(t * 4)));
        [5, 7, 9].forEach(function (at, i) { fade('sum' + i, 0.12 + 0.88 * ease((s - at) / 0.5) * gone); });
      });
    }

    /* ---------- 5. six tests. The leads never move while a winding is charged, not even as the loop starts again ----------
       The discharge warning is never dimmed. A ring is drawn round it when it is time to discharge.
       A charged winding sits in a tinted panel, under the coil so nothing is blended, with a moving dashed edge and a bolt. The edge and the
       bolt are the cue that does not depend on colour. The panel is the board's own yellow highlight, which graphite turns to its deep tint.
       Everything added here carries data-mch08, and the lead layer says which test is showing and where it has got to. */
    var TESTS = ['U-frame', 'V-frame', 'W-frame', 'U-V', 'V-W', 'W-U']; // red lead first, as in ROUTES
    function mark(el, name) { el.setAttribute('data-mch08', name); return el; }
    function tell(el, name, value) { if (el.getAttribute(name) !== String(value)) el.setAttribute(name, String(value)); }
    function insulationSketch() {
      var EACH = 3.6, T = EACH * ROUTES.length, DASH = [8, 10];
      hide('redLead'); hide('blackLead');
      var back = mark(under('coil0'), 'charge'), marks = p.coils.map(function (c, w) {
        var all = mark(group(back), 'charged-winding'), x = c.x + 6, y = c.y - c.h - 9, wide = c.w - 24, high = c.h + 20, q = 12, tall = c.h * 0.78;
        var d = 'M' + n1(x + q) + ' ' + n1(y) + 'H' + n1(x + wide - q) + 'A' + q + ' ' + q + ' 0 0 1 ' + n1(x + wide) + ' ' + n1(y + q) + 'V' + n1(y + high - q) + 'A' + q + ' ' + q + ' 0 0 1 ' + n1(x + wide - q) + ' ' + n1(y + high) +
          'H' + n1(x + q) + 'A' + q + ' ' + q + ' 0 0 1 ' + n1(x) + ' ' + n1(y + high - q) + 'V' + n1(y + q) + 'A' + q + ' ' + q + ' 0 0 1 ' + n1(x + q) + ' ' + n1(y) + 'Z';
        // The bolt stands over the plain run of wire, before the first turn of the coil.
        var bx = (x + c.x + c.w * 0.14) / 2, by = c.y - 10 - tall / 2, bolt = 'M' + [[0.6, 0], [0.08, 0.58], [0.44, 0.58], [0.3, 1], [0.92, 0.38], [0.54, 0.38]].map(function (v) { return n1(bx + (v[0] - 0.5) * tall * 0.56) + ' ' + n1(by + (v[1] - 0.5) * tall); }).join('L') + 'Z';
        all.setAttribute('data-winding', PHASE[w]);
        mark(path(all, d, null, 0, HI.yellow), 'charge-panel');
        var edge = mark(path(all, d, INK, 4), 'charge-edge');
        edge.style.strokeDasharray = DASH.join(' ');
        mark(path(all, bolt, INK, 2, INK), 'charge-bolt');
        return { all: all, edge: edge };
      });
      var g = mark(after('redLead'), 'leads'), coat = mark(path(g, 'M0 0', SHEATH, COAT), 'black-lead-sheath'), black = mark(path(g, 'M0 0', LEAD, CORE), 'black-lead'), red = mark(path(g, 'M0 0', RED, 6), 'red-lead');
      var up = mark(top(), 'status'), say = reading(up), b = p.warn, ring = new Pen(p.w, p.h).box(b.x - 6, b.y - 6, b.w + 12, b.h + 12, CORAL, 4, undefined, 12).strokes[0];
      var cue = mark(path(up, ring.d, CORAL, 4), 'discharge-cue'), drawn = '';
      frames.push(function (t) {
        var s = wrap(t, T), n = Math.floor(s / EACH), u = s - n * EACH, to = ROUTES[n], from = ROUTES[(n + ROUTES.length - 1) % ROUTES.length], k = ease(u / 0.6);
        var held = ease((u - 0.9) / 0.6) * (1 - ease((u - 2.5) / 0.8)); // moves until 0.6, charged from 0.9, empty again by 3.3
        if (drawn !== n + ' ' + k) { // the leads are redrawn only while they move
          drawn = n + ' ' + k;
          var line = blend(clip(p, p.jacks[1], from[1]), clip(p, p.jacks[1], to[1]), k);
          red.setAttribute('d', curve(blend(clip(p, p.jacks[0], from[0]), clip(p, p.jacks[0], to[0]), k)));
          black.setAttribute('d', curve(line)); coat.setAttribute('d', sheath(line, SHORT[0], SHORT[1]));
        }
        marks.forEach(function (m, w) {
          var on = to.indexOf(w) >= 0 ? n2(held) : 0;
          show(m.all, on); tell(m.all, 'data-charged', on > 0);
          m.edge.style.strokeDashoffset = on ? String(n1(-wrap(t * 14, DASH[0] + DASH[1]))) : '0'; // an unseen edge rests, so a frame depends only on its second
        });
        say(u > 1.3 && u < 2.5 ? '>500 M\u03a9' : '- - -');
        show(cue, ease((u - 2.2) / 0.3) * (1 - ease((u - 3.35) / 0.2))); // the warning itself stays at full strength
        fade('first', n < 3 ? 1 : 0.3); fade('then', n < 3 ? 0.3 : 1);
        tell(g, 'data-test', n + 1); tell(g, 'data-route', TESTS[n]);
        tell(g, 'data-state', u < 0.6 ? 'moving' : u < 0.9 ? 'connected' : u < 2.5 ? 'charged' : u < 3.3 ? 'discharging' : 'discharged');
      });
    }

    /* ---------- 6. one line at a time, then the decision ---------- */
    function decideSketch() {
      var EACH = 1.6, T = EACH * 5 + 6, rows = p.rows, back = under('tick0'), bar = path(back, 'M0 0', HI.yellow, rows[0].h), g = after('bond'), run = flow(g, curve(p.route), PAPER, 2.4, 30);
      bar.style.strokeLinecap = 'butt';
      frames.push(function (t) {
        var s = wrap(t, T), n = Math.floor(s / EACH), gone = 1 - ease((s - T + 0.5) / 0.4), end = s - EACH * 5;
        rows.forEach(function (q, i) { var seen = ease((s - i * EACH - 0.5) / 0.4) * gone; fade('tick' + i, seen); fade('value' + i, 0.1 + 0.9 * seen); });
        if (n < 5) bar.setAttribute('d', seg(rows[n].x, rows[n].y, rows[n].x + Math.max(1, rows[n].w * ease((s - n * EACH) / 0.5)), rows[n].y));
        show(bar, n < 5 ? 0.55 : 0);
        show(run, n === 4 ? 1 : 0); // the earth continuity test
        fade('doubt', end > 0 ? 0.65 + 0.35 * Math.cos(end * 3) : 0.35); fade('clear', end > 0 ? 1 : 0.35);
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
    try { [safeSketch, pairSketch, endSketch, compareSketch, insulationSketch, decideSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets ----------
     The 3D lab has interlocks: three safety steps first, leads held while a winding is charged, and readings kept with their motor.
     A preset is written straight into the lesson state, so it must never undo them. It never sets unit, doneFor, safe, done, charged or interlock.
     It places the meter and leads only when the lesson itself would allow it: safety steps confirmed and windings discharged.
     Otherwise it only moves the 2D test sheet to the matching line. Pairs are left for the apprentice to find. */
  var POINTS = [
    { phase: 15 },                                                   // safety: empty sheet
    { phase: 15, leads: { meter: 'ohm', red: '1', black: '2' } },    // no path here. Move the black lead to find the pair
    { phase: 90, leads: { meter: 'polarity' } },                     // three pairs on the sheet. The leads stay where they are
    { phase: 90, leads: { meter: 'ohm' } },
    { phase: 120, leads: { meter: 'ir', red: '1', black: 'F' } },    // the lab holds this test until all the pairs are recorded
    { phase: 330, leads: { meter: 'ohm', red: 'E', black: 'F' } }    // every line but the decision
  ];
  function unlocked() {
    var ecd = typeof window === 'undefined' ? null : window.ECD, now = ecd && ecd.current, lesson = ecd && ecd.lessons && ecd.lessons['mch-08'];
    if (!now || now.id !== 'mch-08' || !now.store || !lesson || !lesson.labSpec) return false;
    var s = now.store.get(), d = lesson.labSpec.model(s);
    return d.ready === true && !d.charged && !s.charged;
  }
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('MCH-08 preset point must be 1 to ' + POINTS.length);
    return Object.assign({ phase: q.phase, playing: false }, q.leads && unlocked() ? q.leads : {});
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['mch-08'] = api;
  // Node also gets the text boxes, for overlap checks, and the stroke numbers of each named part, such as dis, blackLead, redLead and coil0.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; }, parts: function (i, t) { return draw(i, t).parts; } }, api);
})();
