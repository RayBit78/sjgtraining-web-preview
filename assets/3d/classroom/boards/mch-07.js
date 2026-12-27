/* ENG-EMT-001 · Studio v1 · boards/mch-07.js · LESSON-MCH-07
   Synchronous machines and alternators. The six approved MCH-07 whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['mch-07'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   The approved ink is unchanged. Grey standard labels are written after it, so its stroke order stays the same.
   Supply figures come from the country profile in shell/course.js. Illustrative teaching sketches, not design data. */
(function () {
  'use strict';

  /* ---------- marker colours for a white board ---------- */
  var INK = '#1b1d22', GREY = '#6c747e', BLUE = '#1c67c4', GREEN = '#1f8449', CORAL = '#d2452f', COPPER = '#bd6a26';
  var PHASE = ['#c07a00', BLUE, GREEN]; // L1 amber, matching the studio scope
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
    '!': [18, '9,0 8,70|8,94 10,99']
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
  pen.waves = function (x, y, w, amp, width) {
    for (var i = 0; i < 3; i++) this.sine(x, y, w, amp, 120 * i, 1.5, PHASE[i], width);
    return this;
  };

  /* ---------- shared sketches, k is scale ---------- */
  // Spinning drive wheel with curved blades and a rotation arrow.
  pen.wheel = function (cx, cy, R) {
    this.oval(cx, cy, R, R, INK, 5, '#fff4bf');
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3 + 0.2;
      this.path([[cx + Math.cos(a) * R * 0.24, cy + Math.sin(a) * R * 0.24], [cx + Math.cos(a + 0.32) * R * 0.6, cy + Math.sin(a + 0.32) * R * 0.6], [cx + Math.cos(a + 0.3) * R * 0.93, cy + Math.sin(a + 0.3) * R * 0.93]], INK, 4);
    }
    this.oval(cx, cy, R * 0.2, R * 0.2, INK, 5, STEEL2);
    return this.arrow(round(cx, cy, R * 1.28, R * 1.28, -2.7, 2.1), CORAL, 6, 20);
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
  pen.fins = function (x, y, k) {
    for (var i = 0; i < 3; i++) { this.line(x - 66 * k, y + (-54 + i * 13) * k, x + 66 * k, y + (-54 + i * 13) * k, GREY, 3); this.line(x - 66 * k, y + (30 + i * 13) * k, x + 66 * k, y + (30 + i * 13) * k, GREY, 3); }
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

  /* ---------- supply and standards ---------- */
  // Volts and hertz come from the one country profile in shell/course.js.
  function supply() {
    var au = window.ECD.course.countries.AU;
    return { phase: au.phaseVolts, line: au.lineVolts, hertz: au.hertz, peak: Math.round(au.phaseVolts * Math.SQRT2), cycle: 1000 / au.hertz,
      site: au.sitePhaseVolts + ' V / ' + au.siteLineVolts + ' V', sitePair: au.sitePhaseVolts + ' V and ' + au.siteLineVolts + ' V' };
  }
  // Clear space on each board, wide then tall: x and y of the AS/NZS label, x and y of the IEC label, size, both aligned right.
  // Tall point 3 has no clear space, so its description carries the labels.
  var PLACES = [
    [[96, 458, 420, 458, 23], [1150, 50, 1150, 80, 22, true], [1150, 50, 1150, 80, 22, true], [1150, 50, 1150, 80, 22, true], [1150, 50, 1150, 80, 22, true], [1150, 50, 1150, 80, 22, true]],
    [[34, 793, 350, 793, 21],[570, 300, 570, 334, 21, true], null, [34, 138, 350, 138, 22], [34, 352, 350, 352, 20], [34, 788, 350, 788, 22]]
  ];
  function standards(p, index, tall) {
    var at = PLACES[tall ? 1 : 0][index], o;
    if (!at) return;
    o = { color: GREY, align: at[5] ? 'right' : 'left' };
    p.text('Standard: AS/NZS TBC', at[0], at[1], at[4], o);
    p.text('Standard: IEC TBC', at[2], at[3], at[4], o);
  }

  /* ---------- 1. purpose ---------- */
  function purpose(p, tall) {
    var v = supply();
    if (tall) {
      p.title(['What a synchronous', 'alternator does'], 34, 66, 40, CORAL);
      p.wheel(108, 270, 58).machine(330, 270, 0.94, 60).fins(330, 270, 0.94);
      p.text('AC', 330, 283, 34, { align: 'centre', bold: true });
      p.text('Rotation in', 34, 408, 28, { swipe: HI.yellow });
      p.arrow([[442, 270], [520, 290], [540, 350], [500, 408]], INK, 6, 22);
      p.waves(300, 470, 264, 42, 6);
      p.text('3-phase AC', 40, 482, 32, { swipe: HI.green, bold: true });
      p.text('Australian nominal at ' + v.hertz + ' Hz', 300, 582, 30, { align: 'centre' });
      p.text(v.phase + ' V phase', 158, 644, 36, { align: 'centre', swipe: HI.blue, bold: true });
      p.text(v.line + ' V line', 442, 644, 36, { align: 'centre', swipe: HI.yellow, bold: true });
      p.text(v.site + ' is still', 300, 714, 28, { align: 'centre' });
      p.text('very standard on site', 300, 756, 28, { align: 'centre' });
      return;
    }
    p.title(['What a synchronous alternator does'], 50, 76, 46, CORAL);
    p.wheel(200, 262, 76).machine(520, 262, 1.12, 118).fins(520, 262, 1.12);
    p.text('AC', 520, 278, 40, { align: 'centre', bold: true });
    p.arrow([[668, 262], [712, 252], [762, 260]], INK, 7, 24);
    p.waves(796, 262, 344, 72, 7);
    p.text('Mechanical rotation', 200, 412, 28, { align: 'centre', swipe: HI.yellow });
    p.text('Alternator', 520, 412, 28, { align: 'centre' });
    p.text('3-phase AC', 968, 412, 28, { align: 'centre', swipe: HI.green });
    p.text('Australian nominal', 96, 508, 28);
    p.text(v.phase + ' V phase / ' + v.line + ' V line', 394, 510, 38, { swipe: HI.blue, bold: true });
    p.text('at ' + v.hertz + ' Hz', 904, 510, 34, { bold: true });
    p.text(v.site + ' is still very standard on site', 600, 572, 26, { align: 'centre' });
  }

  /* ---------- 2. speed and frequency ---------- */
  var SPEEDS = [['2p', '3000'], ['4p', '1500'], ['6p', '1000'], ['8p', '750']];
  function speed(p, tall) {
    var i;
    if (tall) {
      p.title(['Speed & frequency formula'], 34, 62, 38, BLUE);
      p.fraction('f =', 'N \u00d7 p', '120', 44, 172, 36, HI.yellow);
      p.fraction('N =', '120 \u00d7 f', 'p', 318, 172, 36, HI.blue);
      p.text('f = frequency (Hz)', 44, 286, 27);
      p.text('N = speed (rpm)', 44, 328, 27);
      p.text('p = number of poles', 44, 370, 27);
      p.text('4-pole machine at 1500 rpm', 44, 446, 28, { color: CORAL });
      p.text('f = (1500 \u00d7 4) \u00f7 120', 44, 502, 32);
      p.text('= 50 Hz', 330, 574, 40, { bold: true });
      p.ring(416, 555, 118, 40, CORAL, 5);
      p.text('Speed at 50 Hz (rpm)', 300, 640, 28, { align: 'centre', swipe: HI.green });
      p.line(34, 712, 566, 711, INK, 4);
      for (i = 0; i < 4; i++) {
        if (i) p.line(34 + 133 * i, 662, 34 + 133 * i, 772, GREY, 3);
        p.text(SPEEDS[i][0], 100 + 133 * i, 692, 28, { align: 'centre' });
        p.text(SPEEDS[i][1], 100 + 133 * i, 760, 32, { align: 'centre', bold: true, swipe: i === 1 ? HI.yellow : null });
      }
      return;
    }
    p.title(['Speed & frequency formula'], 50, 76, 46, BLUE);
    p.fraction('f =', 'N \u00d7 p', '120', 66, 200, 44, HI.yellow);
    p.fraction('N =', '120 \u00d7 f', 'p', 420, 200, 44, HI.blue);
    p.text('f = frequency (Hz)', 62, 344, 25);
    p.text('N = speed (rpm)', 62, 388, 25);
    p.text('p = number of poles', 62, 432, 25);
    p.text('4-pole machine at 1500 rpm', 392, 344, 25, { color: CORAL });
    p.text('f = (1500 \u00d7 4) \u00f7 120', 392, 396, 30);
    p.text('= 50 Hz', 470, 476, 46, { bold: true });
    p.ring(570, 454, 136, 46, CORAL, 6);
    p.box(836, 112, 314, 370, INK, 5, '#fbfcfe', 14);
    p.text('At 50 Hz', 993, 158, 30, { align: 'centre', swipe: HI.green });
    p.text('Poles', 912, 208, 25, { align: 'centre' });
    p.text('rpm', 1068, 208, 25, { align: 'centre' });
    p.line(852, 226, 1134, 225, INK, 4);
    for (i = 0; i < 4; i++) {
      p.text(SPEEDS[i][0], 912, 274 + 58 * i, 32, { align: 'centre' });
      p.text(SPEEDS[i][1], 1068, 274 + 58 * i, 34, { align: 'centre', bold: true, swipe: i === 1 ? HI.yellow : null });
    }
    p.line(990, 192, 989, 466, GREY, 3);
    p.text('More poles means a slower shaft at the same frequency', 600, 560, 28, { align: 'centre' });
  }

  /* ---------- 3. construction ---------- */
  // End view of a two-pole machine. U, V, W follow the clockwise rotation, so N passes them in that order.
  function section(p, cx, cy, R, size, turn) {
    var bore = R * 0.6, mid = R * 0.81, i, j, a, names = 'UVW';
    p.oval(cx, cy, R, R, INK, 6, STEEL);
    p.oval(cx, cy, bore, bore, INK, 5, PAPER);
    for (i = 0; i < 3; i++) {
      a = -Math.PI / 2 + i * 2 * Math.PI / 3;
      var at = function (rad, side) { return [cx + Math.cos(a) * rad * R - Math.sin(a) * side * R, cy + Math.sin(a) * rad * R + Math.cos(a) * side * R]; };
      // One continuous winding, spiralling out around its phase letter.
      var loops = [];
      for (j = 0; j <= 48; j++) { var v = j / 48, h = v * Math.PI * 6; loops.push(at(0.81 + Math.sin(h) * (0.115 + v * 0.045), Math.cos(h) * (0.17 + v * 0.11))); }
      p.path(loops, COPPER, r(R * 0.022));
      p.oval(at(0.81, 0)[0], at(0.81, 0)[1], size * 0.66, size * 0.66, PHASE[i], 4, PAPER);
      p.text(names[i], at(0.81, 0)[0], at(0.81, 0)[1] + size * 0.42, size * 0.84, { align: 'centre', color: PHASE[i], bold: true });
    }
    for (i = 0; i < 3; i++) {
      a = -Math.PI / 6 + i * 2 * Math.PI / 3;
      var tx = cx + Math.cos(a) * mid, ty = cy + Math.sin(a) * mid;
      p.text('120\u00b0', tx, ty + size * 0.38, size * 0.76, { align: 'centre' });
    }
    // Rotor: field body, two pole shoes, winding and shaft.
    var w = R * 0.15, t = 0.44; // radians half width of a pole shoe below
    var tip = R * 0.51, neck = R * 0.33;
    p.box(cx - w, cy - neck, w * 2, neck * 2, INK, 4, STEEL2, 3);
    [[-1, HI.coral, 'N', CORAL], [1, HI.blue, 'S', BLUE]].forEach(function (e) {
      var pts = round(cx, cy, tip, tip, e[0] * Math.PI / 2 - t * 1.35, t * 2.7);
      pts[0][2] = pts[pts.length - 1][2] = true;
      var x = Math.cos(Math.PI / 2 - t * 1.35) * tip;
      p.path(pts.concat([[cx - e[0] * x, cy + e[0] * neck * 0.72, true], [cx + e[0] * x, cy + e[0] * neck * 0.72, true], pts[0]]), INK, 5, { fill: e[1] });
      p.text(e[2], cx, cy + e[0] * R * 0.375 + size * 0.46, size * 0.92, { align: 'centre', color: e[3], bold: true });
    });
    for (i = 0; i < 3; i++) p.line(cx - w * 1.35, cy + (i - 1) * R * 0.085 - 3, cx + w * 1.35, cy + (i - 1) * R * 0.085 + 3, COPPER, r(R * 0.035));
    p.arrow(round(cx, cy, R * 0.43, R * 0.43, turn - 0.55, 1.1), CORAL, 5, 17);
  }
  function inside(p, tall) {
    if (tall) {
      p.title(['Inside the machine'], 34, 66, 44, GREEN);
      section(p, 300, 312, 192, 32, 0);
      p.text('2-pole', 34, 150, 26); p.text('sketch', 34, 184, 26);
      p.text('Stator', 566, 150, 30, { align: 'right', swipe: HI.green, bold: true });
      p.arrow([[520, 166], [512, 192], [470, 214]], GREEN, 5, 17);
      p.text('Rotor', 34, 496, 30, { swipe: HI.coral, bold: true });
      p.arrow([[58, 456], [56, 372], [108, 316], [244, 312]], CORAL, 5, 17);
      p.text('Stationary 3-phase windings U V W', 300, 546, 25, { align: 'centre' });
      p.text('spaced 120\u00b0 electrical apart', 300, 582, 25, { align: 'centre' });
      p.text('DC-excited N/S poles rotate', 300, 618, 25, { align: 'centre' });
      p.text('E \u221d \u03a6 \u00d7 N', 300, 688, 48, { align: 'centre', swipe: HI.yellow, bold: true });
      p.text('E = generated voltage', 300, 740, 25, { align: 'centre' });
      p.text('\u03a6 = flux per pole, N = speed', 300, 777, 25, { align: 'centre' });
      return;
    }
    p.title(['Inside the machine'], 50, 76, 46, GREEN);
    section(p, 310, 352, 222, 36, Math.PI);
    p.text('2-pole', 50, 144, 23); p.text('sketch', 50, 174, 23);
    p.text('Stator', 650, 134, 36, { swipe: HI.green, bold: true });
    p.text('Stationary 3-phase windings U V W', 650, 184, 25);
    p.text('spaced 120\u00b0 electrical apart', 650, 224, 25);
    p.arrow([[628, 126], [560, 136], [496, 194]], GREEN, 6, 20);
    p.text('Rotor', 650, 304, 36, { swipe: HI.coral, bold: true });
    p.text('DC-excited N/S poles rotate', 650, 354, 25);
    p.arrow([[628, 306], [560, 342], [470, 354], [366, 352]], CORAL, 6, 20);
    p.text('E \u221d \u03a6 \u00d7 N', 650, 462, 60, { swipe: HI.yellow, bold: true });
    p.text('E = generated voltage', 650, 524, 24);
    p.text('\u03a6 = flux per pole     N = speed', 650, 566, 24);
  }

  /* ---------- 4. waveform ---------- */
  function waveform(p, tall) {
    var v = supply();
    var x = tall ? 110 : 142, w = tall ? 450 : 610, y = tall ? 330 : 318, amp = tall ? 116 : 130, s = tall ? 26 : 25, i;
    p.title(['Three-phase waveform'], tall ? 34 : 50, tall ? 66 : 76, tall ? 42 : 46, CORAL);
    p.arrow([[x, y + amp + 26], [x, y - amp - 30]], INK, 5, 16);
    p.arrow([[x, y], [x + w + 26, y]], INK, 5, 16);
    p.line(x - 9, y - amp, x + 9, y - amp, INK, 4); p.line(x - 9, y + amp, x + 9, y + amp, INK, 4);
    if (tall) {
      p.text('+' + v.peak, x - 16, y - amp + 12, 24, { align: 'right' }); p.text('\u2212' + v.peak, x - 16, y + amp + 12, 24, { align: 'right' });
      p.text('0', x - 18, y + 12, 24, { align: 'right' }); p.text('V', x - 18, y - amp - 24, 24, { align: 'right' });
    } else {
      p.text('+' + v.peak + ' V', x - 16, y - amp + 12, 23, { align: 'right' }); p.text('\u2212' + v.peak + ' V', x - 16, y + amp + 12, 23, { align: 'right' });
      p.text('0', x - 18, y + 11, 23, { align: 'right' });
    }
    ['L1 U', 'L2 V', 'L3 W'].forEach(function (n, k) {
      p.sine(x, y, w, amp, 120 * k, 1, PHASE[k], 7);
      p.text(n, x + w * (0.25 + k / 3), y - amp - 18, s + 2, { align: 'centre', color: PHASE[k], bold: true });
    });
    // Peak to peak spacing, drawn under the first two crests.
    var a = x + w * 0.25, b = x + w * (0.25 + 1 / 3), g = y + amp + 38;
    p.line(a, g - 12, a, g + 12, INK, 4); p.line(b, g - 12, b, g + 12, INK, 4);
    p.line(a, g, b, g, INK, 4);
    p.text('120\u00b0', b + 14, g + 11, s);
    var c = y + amp + (tall ? 84 : 82);
    p.line(x, c - 13, x, c + 13, GREY, 4); p.line(x + w, c - 13, x + w, c + 13, GREY, 4);
    p.arrow([[x + w / 2, c], [x + 6, c]], GREY, 4, 15); p.arrow([[x + w / 2, c], [x + w - 6, c]], GREY, 4, 15);
    p.text('1 cycle = ' + v.cycle + ' ms at ' + v.hertz + ' Hz', x + w / 2, c + 46, s, { align: 'centre', swipe: HI.green });
    if (tall) {
      p.text('Phase', 40, 656, 28); p.text(v.phase + ' V RMS', 176, 656, 32, { swipe: HI.blue, bold: true }); p.text(v.peak + ' V peak', 412, 656, 25);
      p.text('Line', 40, 716, 28); p.text(v.line + ' V RMS', 176, 716, 32, { swipe: HI.yellow, bold: true });
      p.text('\u221a3 \u00d7 ' + v.phase + ' V \u2248 ' + v.line + ' V', 300, 774, 30, { align: 'centre' });
      return;
    }
    p.text('Phase', 838, 150, 30);
    p.text(v.phase + ' V RMS', 838, 208, 42, { swipe: HI.blue, bold: true });
    p.text(v.peak + ' V peak', 838, 262, 28);
    p.line(838, 294, 1130, 292, GREY, 3);
    p.text('Line', 838, 346, 30);
    p.text(v.line + ' V RMS', 838, 404, 42, { swipe: HI.yellow, bold: true });
    p.text('\u221a3 \u00d7 ' + v.phase + ' V', 838, 470, 32);
    p.text('\u2248 ' + v.line + ' V', 838, 520, 32);
  }

  /* ---------- 5. AVR and load ---------- */
  // Terminal voltage with fixed field and speed. Same relation as math.js, 0.8 power factor for lagging and leading.
  function sag(load, s) { var x = 0.4 * load; return 1 / Math.sqrt(1 + 2 * x * s + x * x); }
  function droop(p, x, y, w, h, s) {
    var kinds = [[-0.6, BLUE], [0, INK], [0.6, CORAL]], unit = h * 1.25, zero = y - h * 0.52;
    p.arrow([[x, y], [x, y - h]], INK, 5, 16);
    p.arrow([[x, y], [x + w, y]], INK, 5, 16);
    var ends = kinds.map(function (k) {
      var pts = [];
      for (var i = 0; i <= 8; i++) pts.push([x + (w - 26) * i / 8, zero - unit * (sag(i / 8, k[0]) - 1)]);
      p.path(pts, k[1], 7);
      return pts[8];
    });
    p.text('V', x - 12, y - h + s * 0.9, s, { align: 'right' });
    p.text('Load', x + w - 4, y + s * 1.4, s, { align: 'right' });
    return ends;
  }
  function loop(p, x, y, k, s) {
    var q = function (a, b) { return [x + a * k, y + b * k]; };
    p.path([q(44, 0), q(330, 0)], INK, 5);
    p.oval(x, y, 44 * k, 44 * k, INK, 5, STEEL);
    p.sine(x - 24 * k, y, 48 * k, 13 * k, 0, 1, CORAL, 5);
    p.box(x + 330 * k, y - 34 * k, 118 * k, 68 * k, INK, 5, HI.green, 8);
    p.text('Load', x + 389 * k, y + s * 0.46, s, { align: 'centre' });
    p.box(x + 146 * k, y + 104 * k, 122 * k, 72 * k, INK, 5, HI.yellow, 8);
    p.text('AVR', x + 207 * k, y + 140 * k + s * 0.56, s * 1.2, { align: 'centre', bold: true });
    p.arrow([q(207, 4), q(207, 100)], BLUE, 5, 17);
    p.text('senses V', x + 222 * k, y + 60 * k + s * 0.4, s, { color: BLUE });
    p.arrow([q(142, 140), q(50, 128), q(4, 50)], CORAL, 5, 17);
    p.text('sets I_f', x + 58 * k, y + 140 * k + s * 1.3, s, { align: 'centre', color: CORAL });
  }
  function avr(p, tall) {
    var e;
    if (tall) {
      p.title(['AVR & load power factor'], 34, 62, 36, BLUE);
      loop(p, 88, 152, 0.98, 26);
      p.text('I_f = rotor', 384, 278, 25, { color: CORAL }); p.text('field current', 384, 316, 25, { color: CORAL });
      p.text('V falls: I_f \u2191', 60, 392, 32, { swipe: HI.coral });
      p.text('V rises: I_f \u2193', 330, 392, 32, { swipe: HI.blue });
      p.text('AVR off', 60, 462, 30, { swipe: HI.coral, bold: true }); p.text('fixed field and speed', 212, 462, 26);
      e = droop(p, 62, 744, 204, 250, 26);
      p.text('Leading', 290, e[0][1] - 8, 28, { color: BLUE, bold: true });
      p.text('(capacitive)', 422, e[0][1] - 8, 24, { color: BLUE });
      p.text('V can rise', 290, e[0][1] + 29, 25, { color: BLUE });
      p.text('Unity: small drop', 290, e[1][1] + 14, 27, { bold: true });
      p.text('Lagging', 290, e[2][1] + 24, 28, { color: CORAL, bold: true });
      p.text('(inductive)', 422, e[2][1] + 24, 24, { color: CORAL });
      p.text('biggest drop', 290, e[2][1] + 60, 25, { color: CORAL });
      return;
    }
    p.title(['AVR & load power factor'], 50, 76, 46, BLUE);
    p.text('AVR on', 50, 152, 30, { swipe: HI.green, bold: true });
    p.text('automatic voltage regulator', 186, 152, 24);
    loop(p, 104, 232, 0.98, 26);
    p.text('V falls: I_f \u2191', 58, 494, 32, { swipe: HI.coral });
    p.text('V rises: I_f \u2193', 320, 494, 32, { swipe: HI.blue });
    p.text('I_f = rotor field current', 50, 564, 26);
    p.line(604, 126, 602, 566, GREY, 3);
    p.text('AVR off', 646, 152, 30, { swipe: HI.coral, bold: true });
    p.text('fixed field and speed', 806, 152, 25);
    e = droop(p, 684, 530, 232, 344, 25);
    p.text('Leading', 938, e[0][1] - 34, 27, { color: BLUE, bold: true });
    p.text('(capacitive)', 938, e[0][1] + 2, 23, { color: BLUE });
    p.text('can rise', 938, e[0][1] + 38, 24, { color: BLUE });
    p.text('Unity', 938, e[1][1] + 10, 27, { bold: true });
    p.text('small drop', 1034, e[1][1] + 10, 23);
    p.text('Lagging', 938, e[2][1] + 12, 27, { color: CORAL, bold: true });
    p.text('(inductive)', 938, e[2][1] + 48, 23, { color: CORAL });
    p.text('biggest drop', 938, e[2][1] + 84, 24, { color: CORAL });
  }

  /* ---------- 6. alternator and motor ---------- */
  function swap(p, tall) {
    if (tall) {
      p.title(['Alternator vs', 'synchronous motor'], 34, 60, 38, GREEN);
      p.text('Alternator', 300, 196, 34, { align: 'centre', swipe: HI.green, bold: true });
      p.text('Shaft in', 34, 244, 28); p.text('AC out', 566, 244, 28, { align: 'right' });
      p.arrow([[186, 236], [300, 226], [428, 235]], GREEN, 9, 26);
      p.wheel(94, 370, 48).machine(300, 370, 0.78, 72);
      p.text('Same', 300, 364, 26, { align: 'centre' }); p.text('machine', 300, 400, 26, { align: 'centre' });
      p.waves(410, 370, 156, 44, 6);
      p.text('Shaft out', 34, 500, 28); p.text('AC in', 566, 500, 28, { align: 'right' });
      p.arrow([[440, 490], [330, 500], [204, 491]], CORAL, 9, 26);
      p.text('Motor', 300, 558, 34, { align: 'centre', swipe: HI.coral, bold: true });
      p.text('Locked at synchronous speed', 300, 628, 28, { align: 'centre' });
      p.fraction('N_s =', '120 \u00d7 f', 'p', 40, 706, 34, HI.yellow);
      p.text('Zero slip', 454, 718, 38, { align: 'centre', bold: true });
      p.ring(454, 700, 112, 42, CORAL, 5);
      return;
    }
    p.title(['Alternator vs synchronous motor'], 50, 76, 46, GREEN);
    p.text('Alternator', 600, 151, 34, { align: 'centre', swipe: HI.green, bold: true });
    p.text('Shaft power in', 60, 190, 27); p.text('3-phase AC out', 1140, 190, 27, { align: 'right' });
    p.arrow([[330, 184], [600, 172], [876, 183]], GREEN, 10, 30);
    p.wheel(190, 304, 58).machine(600, 304, 0.86, 255);
    p.text('Same', 600, 296, 27, { align: 'centre' }); p.text('machine', 600, 336, 27, { align: 'centre' });
    p.arrow([[712, 304], [776, 304]], INK, 5, 16); p.head(712, 304, Math.PI, 16, INK, 5);
    p.waves(806, 304, 310, 54, 7);
    p.text('Shaft power out', 60, 436, 27); p.text('3-phase AC in', 1140, 436, 27, { align: 'right' });
    p.arrow([[876, 424], [610, 438], [346, 425]], CORAL, 10, 30);
    p.text('Motor', 600, 484, 34, { align: 'centre', swipe: HI.coral, bold: true });
    p.text('Locked at synchronous speed', 50, 558, 28);
    p.text('N_s = 120 \u00d7 f \u00f7 p', 514, 558, 34, { swipe: HI.yellow, bold: true });
    p.text('Zero slip', 1012, 556, 38, { align: 'centre', bold: true });
    p.ring(1012, 538, 126, 40, CORAL, 5);
  }

  /* ---------- lesson list ---------- */
  function nominal(v) {
    return 'The Australian nominal supply is ' + v.phase + ' V phase and ' + v.line + ' V line at ' + v.hertz + ' Hz. ' + v.sitePair + ' are still very standard on Australian sites and equipment nameplates.';
  }
  var LABELS = ' Standard: AS/NZS TBC. Standard: IEC TBC. They are separate, and exact references are to be confirmed.';
  var BOARDS = [
    { draw: purpose, title: 'What a Synchronous Alternator Does', about: function (v) { return 'A spinning drive wheel turns an alternator shaft. The alternator converts mechanical rotation into three-phase AC, shown as three sine waves. ' + nominal(v); } },
    { draw: speed, title: 'Speed & Frequency Formula', about: function () { return 'Frequency f equals speed N times the number of poles p, divided by 120. Speed N equals 120 times f, divided by p. Frequency is in hertz and speed is in rpm. Worked example: a 4-pole machine at 1500 rpm gives 1500 times 4 divided by 120, which is 50 Hz. At 50 Hz, 2 poles run at 3000 rpm, 4 poles at 1500 rpm, 6 poles at 1000 rpm and 8 poles at 750 rpm.'; } },
    { draw: inside, title: 'Inside the Machine', about: function () { return 'End view of a simplified 2-pole machine. The rotor has DC-excited north and south poles and turns clockwise. Around it, the stationary stator holds three-phase windings U, V and W, spaced 120 electrical degrees apart. Generated voltage E is proportional to flux per pole, phi, times speed N.'; } },
    { draw: waveform, title: 'Three-Phase Waveform', about: function (v) { return 'Three sine waves of equal height, 120 degrees apart: L1 U, then L2 V, then L3 W. One cycle takes ' + v.cycle + ' ms at ' + v.hertz + ' Hz. Each phase is ' + v.phase + ' V RMS and peaks at about ' + v.peak + ' V. Line voltage is ' + v.line + ' V RMS, because the square root of 3 times ' + v.phase + ' V is approximately ' + v.line + ' V.'; } },
    { draw: avr, title: 'AVR & Load Power Factor', about: function () { return 'The automatic voltage regulator, or AVR, senses terminal voltage and sets the rotor field current I f as the load changes. If voltage falls, it raises field current. If voltage rises, it lowers field current. A graph shows terminal voltage against load with the AVR off, at fixed field and speed. A lagging, inductive load gives the biggest drop. Unity power factor gives a small drop. A leading, capacitive load can raise the voltage.'; } },
    { draw: swap, title: 'Alternator vs Synchronous Motor', about: function () { return 'The same machine works both ways, and the power flow reverses. As an alternator, shaft power goes in and three-phase AC comes out. As a motor, three-phase AC goes in and shaft power comes out. In steady running the rotor is locked at synchronous speed, N s equals 120 times f divided by p, with zero slip.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('MCH-07 board index must be 0 to ' + (BOARDS.length - 1));
    var p = new Pen(portrait ? 600 : 1200, portrait ? 800 : 600);
    b.draw(p, !!portrait);
    standards(p, index, !!portrait);
    return { board: b, pen: p };
  }
  function boards(index, portrait) {
    var o = draw(index, portrait);
    return { title: o.board.title, description: o.board.about(supply()) + LABELS, width: o.pen.w, height: o.pen.h, strokes: o.pen.strokes };
  }

  /* ---------- moving sketches ----------
     Brings each finished drawing to life in place. Every frame depends only on seconds, so pause, still mode and backward jumps are safe.
     Parts are found by colour, width and shape, never by stroke number. dispose() removes all moving ink and puts every attribute back.
     Its own scope keeps its colours and helpers apart from the pen above. */
  var createSketch = (function () {

  /* ---------- colours shared with boards.js ---------- */
  var INK = '#1b1d22', GREY = '#6c747e', BLUE = '#1c67c4', GREEN = '#1f8449', CORAL = '#d2452f', COPPER = '#bd6a26';
  var PHASE = ['#c07a00', BLUE, GREEN];
  var YELLOW = '#ffe14a', PALE_BLUE = '#a9d8ff', PALE_GREEN = '#b4ebb2', PALE_CORAL = '#ffb9a8';
  var STEEL = '#e6ebf0', STEEL2 = '#d3dbe3', PAPER = '#ffffff', WHEEL = '#fff4bf', CARD = '#fbfcfe';
  var FLUX = '#7a48c2'; // only used for magnetic field

  var NS = 'http://www.w3.org/2000/svg', TAU = Math.PI * 2, THIRD = TAU / 3;

  /* ---------- numbers ---------- */
  function n1(v) { return Math.round(v * 10) / 10; }
  function n2(v) { return Math.round(v * 100) / 100; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { v = clamp(v); return v * v * (3 - 2 * v); }
  function wrap(v, m) { return ((v % m) + m) % m; }
  function near(a, b, t) { return Math.abs(a - b) <= t; }
  function dist(p, x, y) { return Math.hypot(p[0] - x, p[1] - y); }

  /* ---------- reading the drawing ---------- */
  // boards.js writes absolute M, L and C only.
  function read(stroke, el) {
    var knots = [], line = [], at = null, m, rx = /([MLC])([^MLC]*)/g;
    while ((m = rx.exec(stroke.d))) {
      var v = (m[2].match(/-?\d*\.?\d+/g) || []).map(Number);
      if (m[1] !== 'C') { at = [v[0], v[1]]; line.push(at); knots.push(at); continue; }
      for (var i = 1; i <= 8; i++) {
        var t = i / 8, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
        line.push([a * at[0] + b * v[0] + c * v[2] + e * v[4], a * at[1] + b * v[1] + c * v[3] + e * v[5]]);
      }
      at = [v[4], v[5]]; knots.push(at);
    }
    var xs = line.map(function (p) { return p[0]; }), ys = line.map(function (p) { return p[1]; });
    var o = { el: el, d: stroke.d, color: stroke.color, width: stroke.width, fill: stroke.fill || null, opacity: stroke.opacity || 1, knots: knots, line: line,
      left: Math.min.apply(null, xs), right: Math.max.apply(null, xs), top: Math.min.apply(null, ys), bottom: Math.max.apply(null, ys) };
    o.w = o.right - o.left; o.h = o.bottom - o.top; o.x = (o.left + o.right) / 2; o.y = (o.top + o.bottom) / 2;
    o.first = knots[0]; o.last = knots[knots.length - 1];
    return o;
  }

  function createSketch(svg, paths, index, portrait) {
    var data = boards(index, !!portrait).strokes; // throws for an unknown board
    if (!paths || paths.length !== data.length) throw new Error('createSketch needs one path for each board stroke');
    var ink = data.map(function (s, i) { var o = read(s, paths[i]); o.order = i; return o; });
    var saved = [], layers = [], frames = [], over = false;

    /* ---------- finding strokes ---------- */
    function all(test) { return ink.filter(test); }
    function one(name, test) {
      var hit = ink.filter(test);
      if (!hit.length) throw new Error('Sketch ' + (index + 1) + ' could not find the ' + name);
      return hit[0];
    }
    function biggest(name, test, size) {
      one(name, test);
      return all(test).reduce(function (a, b) { return size(b) > size(a) ? b : a; });
    }

    /* ---------- borrowed paths, always returned ---------- */
    function borrow(o) {
      if (!o.kept) { o.kept = true; saved.push([o.el, o.el.getAttribute('style'), o.el.getAttribute('transform')]); o.base = o.el.getAttribute('transform') || ''; }
      return o.el;
    }
    function move(o, how) { borrow(o).setAttribute('transform', how + (o.base ? ' ' + o.base : '')); }
    function hide(o) { borrow(o).style.setProperty('visibility', 'hidden', 'important'); }
    function fade(o, k) { borrow(o).style.setProperty('opacity', String(n2(k)), 'important'); }
    function putBack() {
      layers.forEach(function (g) { if (g.parentNode) g.parentNode.removeChild(g); });
      saved.forEach(function (s) {
        [['style', s[1]], ['transform', s[2]]].forEach(function (a) { if (a[1] === null) s[0].removeAttribute(a[0]); else s[0].setAttribute(a[0], a[1]); });
      });
      layers = []; saved = []; frames = [];
    }

    /* ---------- new ink ---------- */
    function set(el, attrs) { for (var k in attrs) el.setAttribute(k, attrs[k]); return el; }
    // A layer sits straight after one stroke, so anything drawn later stays on top. Inline style keeps page CSS out.
    function layer(after) {
      var g = set(document.createElementNS(NS, 'g'), { 'aria-hidden': 'true', 'data-sketch': '', 'pointer-events': 'none' });
      after.el.parentNode.insertBefore(g, after.el.nextSibling);
      layers.push(g);
      return g;
    }
    function top() { return layer(ink[ink.length - 1]); }
    function group(parent) { return parent.appendChild(document.createElementNS(NS, 'g')); }
    function path(g, d, color, width, fill) {
      var el = set(document.createElementNS(NS, 'path'), { d: d });
      el.style.cssText = 'fill:' + (fill || 'none') + ';stroke:' + (color || 'none') + ';stroke-width:' + (width || 0) + ';stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:none;stroke-dashoffset:0;opacity:1;visibility:visible;transition:none;animation:none';
      return g.appendChild(el);
    }
    function dot(g, r, color, rim) { // drawn at 0,0 and placed with a transform
      return path(g, 'M' + -r + ' 0A' + r + ' ' + r + ' 0 1 1 ' + r + ' 0A' + r + ' ' + r + ' 0 1 1 ' + -r + ' 0Z', rim || PAPER, 2.5, color);
    }
    function place(el, x, y) { el.setAttribute('transform', 'translate(' + n2(x) + ' ' + n2(y) + ')'); }
    function show(el, k) { el.style.opacity = String(n2(clamp(k))); }
    // Dashes that run along a line. way is 1 from its start to its end, -1 for the reverse.
    function flow(g, d, color, width, way, speed) {
      var on = width * 2.2, gap = width * 3.6, el = path(g, d, color, width);
      el.style.strokeDasharray = n1(on) + ' ' + n1(gap);
      var span = n1(on) + n1(gap);
      frames.push(function (t) { el.style.strokeDashoffset = String(n1(-way * wrap(t * speed, span))); });
      return el;
    }

    /* ---------- parts used by more than one board ---------- */
    // Drive wheel. Blades and hub turn clockwise, matching the drawn arrow.
    function wheel(turn) {
      var rim = one('drive wheel', function (o) { return o.fill === WHEEL; }), R = rim.w / 2;
      var inner = all(function (o) { return o.order > rim.order && o.line.every(function (p) { return dist(p, rim.x, rim.y) < R; }); });
      if (inner.length < 2) throw new Error('Sketch ' + (index + 1) + ' could not find the wheel blades');
      frames.push(function (t) { var a = 'rotate(' + n2(wrap(turn(t), TAU) * 360 / TAU) + ' ' + n1(rim.x) + ' ' + n1(rim.y) + ')'; inner.forEach(function (o) { move(o, a); }); });
      return rim;
    }
    // Side view of the shaft. A keyway crosses the near face once each turn.
    function shaft(turn) {
      var s = biggest('shaft', function (o) { return o.fill === STEEL2 && o.w > o.h * 2.3; }, function (o) { return o.w / o.h; });
      var g = layer(s), key = path(g, 'M' + n1(s.left + 9) + ' 0L' + n1(s.right - 9) + ' 0', GREY, 3.5);
      frames.push(function (t) { var a = turn(t); place(key, 0, s.y - Math.cos(a) * (s.h / 2 - 4)); show(key, Math.sin(a) * 2.5); });
      s.layer = g;
      return s;
    }
    // Three-phase traces. Amber identifies the set, then its blue and green partners share the same span and width.
    function traces() {
      var a = biggest('three-phase traces', function (o) { return o.color === PHASE[0] && !o.fill && o.knots.length > 20 && o.w > o.h * 1.5; }, function (o) { return o.w; });
      var set3 = PHASE.map(function (c) { return one('three-phase traces', function (o) { return o.color === c && o.width === a.width && near(o.left, a.left, 1) && near(o.right, a.right, 1); }); });
      var amp = Math.max.apply(null, set3.map(function (o) { return o.h; })) / 2;
      return { ink: set3, x: a.left, w: a.w, y: a.first[1], amp: amp, cycles: (a.knots.length - 1) / 24, width: a.width,
        last: set3.reduce(function (p, q) { return q.order > p.order ? q : p; }) };
    }
    function wave(tr, phase, from, to, angle) {
      if (to - from < 0.001) return '';
      var n = Math.max(1, Math.ceil((to - from) * tr.cycles * 48)), d = '';
      for (var i = 0; i <= n; i++) {
        var u = from + (to - from) * i / n;
        d += (i ? 'L' : 'M') + n1(tr.x + tr.w * u) + ' ' + n1(tr.y - tr.amp * Math.sin(angle(u) - phase * THIRD));
      }
      return d;
    }
    // Time runs left to right, so L1, L2, L3 peak in that order. The pen leaves the machine side, as on a scope.
    function sweep(tr, g, turn) {
      var pens = PHASE.map(function (c) { return [path(g, 'M0 0', c, tr.width), path(g, 'M0 0', c, tr.width)]; });
      var dots = PHASE.map(function (c) { return dot(g, tr.width * 1.15, c); });
      frames.push(function (t) {
        var e = turn(t) / TAU / tr.cycles, pass = Math.floor(e), u = e - pass, gap = 0.045;
        var now = function (v) { return (v + pass) * tr.cycles * TAU; }, before = function (v) { return (v + Math.max(0, pass - 1)) * tr.cycles * TAU; };
        PHASE.forEach(function (c, k) {
          pens[k][0].setAttribute('d', wave(tr, k, 0, u, now));
          pens[k][1].setAttribute('d', wave(tr, k, Math.min(1, u + gap), 1, before));
          place(dots[k], tr.x + tr.w * u, tr.y - tr.amp * Math.sin(now(u) - k * THIRD));
        });
      });
    }

    /* ---------- 1. purpose: rotation in, three-phase AC out ---------- */
    function purpose() {
      var turn = function (t) { return t * TAU / 3; }; // one cycle for each turn, as for two poles
      wheel(turn);
      var s = shaft(turn), tr = traces();
      flow(s.layer, 'M' + n1(s.left + 6) + ' ' + n1(s.y) + 'L' + n1(s.right) + ' ' + n1(s.y), CORAL, 4, 1, 46);
      var out = one('output arrow', function (o) { return o.color === INK && !o.fill && o.width >= 6 && Math.max(o.w, o.h) > 80; });
      flow(layer(out), out.d, YELLOW, 3.5, 1, 60);
      tr.ink.forEach(hide);
      sweep(tr, layer(tr.last), turn);
    }

    /* ---------- 2. speed: same frequency, different shaft speeds ---------- */
    function speed() {
      var header, cells = [], wide = ink.reduce(function (m, o) { return Math.max(m, o.right); }, 0);
      var upright = function (o) { return o.color === GREY && !o.fill && o.w < 6 && o.h > 60; };
      var isText = function (o) { return o.color === INK && !o.fill && o.w < 60 && o.h < 60; };
      function bounds(list) {
        if (!list.length) throw new Error('Sketch 2 could not read the pole table');
        var b = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
        list.forEach(function (o) { b.left = Math.min(b.left, o.left); b.right = Math.max(b.right, o.right); b.top = Math.min(b.top, o.top); b.bottom = Math.max(b.bottom, o.bottom); });
        return b;
      }
      var card = all(function (o) { return o.fill === CARD; })[0], heading;
      if (card) { // rows inside a card
        var within = function (o) { return o !== card && o.left > card.left && o.right < card.right && o.top > card.top && o.bottom < card.bottom; };
        var bar = one('pole table divider', function (o) { return within(o) && upright(o); });
        header = one('pole table header', function (o) { return within(o) && o.color === INK && o.h < 6 && o.w > card.w * 0.7; });
        var rows = [];
        all(function (o) { return within(o) && isText(o) && o.right < bar.x && o.top > header.y; }).sort(function (a, b) { return a.y - b.y; }).forEach(function (o) {
          var r = rows[rows.length - 1];
          if (r && o.y - r[0].y < 26) r.push(o); else rows.push([o]);
        });
        rows.forEach(function (r) {
          var a = bounds(r), v = bounds(all(function (o) { return within(o) && isText(o) && o.left > bar.x && near(o.y, (a.top + a.bottom) / 2, 26); }));
          cells.push({ x: (a.right + bar.x) / 2 + 1, y: (a.top + a.bottom) / 2 + 1, r: Math.min(19, (bar.x - a.right) / 2 - 6), mid: (v.left + v.right) / 2, low: v.bottom + 9, max: 112 });
        });
        heading = one('frequency heading', function (o) { return within(o) && o.color === PALE_GREEN; });
        heading = { x: heading.right + 26, y: heading.y, w: card.right - heading.right - 44 };
      } else { // columns across the board
        header = biggest('pole table header', function (o) { return o.color === INK && o.h < 6 && o.w > wide * 0.7; }, function (o) { return o.y; });
        var bars = all(function (o) { return upright(o) && o.top < header.y && o.bottom > header.y; }).sort(function (a, b) { return a.x - b.x; });
        var edges = [header.left].concat(bars.map(function (o) { return o.x; }), [header.right]);
        for (var i = 0; i < edges.length - 1; i++) {
          var inCell = function (o) { return isText(o) && o.left > edges[i] && o.right < edges[i + 1]; };
          var a = bounds(all(function (o) { return inCell(o) && o.bottom < header.y + 4 && o.top > header.y - 62; })), v = bounds(all(function (o) { return inCell(o) && o.top > header.y; }));
          cells.push({ x: (a.right + edges[i + 1]) / 2 + 1, y: header.y - 27, r: Math.min(17, (edges[i + 1] - a.right) / 2 - 5), mid: (edges[i] + edges[i + 1]) / 2, low: v.bottom + 9, max: 112 });
        }
        heading = biggest('frequency heading', function (o) { return o.color === PALE_GREEN && o.y < header.y; }, function (o) { return o.y; });
        heading = { x: heading.right + 34, y: heading.y, w: 74 };
      }
      var angle = function (t) { return t * TAU / 2.4; }; // shared electrical angle
      var g = top();
      cells.forEach(function (c, i) {
        var poles = 2 * (i + 1), dial = group(g), spin, r = c.r;
        path(dial, 'M' + -r + ' 0A' + r + ' ' + r + ' 0 1 1 ' + r + ' 0A' + r + ' ' + r + ' 0 1 1 ' + -r + ' 0Z', INK, 2.4, PAPER);
        place(dial, c.x, c.y);
        spin = group(dial);
        for (var j = 0; j < poles; j++) {
          var a = -TAU / 4 + j * TAU / poles, out = r * 0.72, inn = r * (poles > 4 ? 0.42 : 0.2);
          path(spin, 'M' + n1(Math.cos(a) * inn) + ' ' + n1(Math.sin(a) * inn) + 'L' + n1(Math.cos(a) * out) + ' ' + n1(Math.sin(a) * out), j % 2 ? BLUE : CORAL, r * (poles > 6 ? 0.27 : 0.33));
        }
        var mark = dot(spin, r * 0.1, INK, INK); place(mark, 0, -r * 0.72); mark.style.strokeWidth = '1'; // follow one pole around
        path(dial, 'M0 ' + n1(-r - 2) + 'L0 ' + n1(-r - 6), INK, 3.5); // fixed point every pole must pass
        var len = c.max / (poles / 2), d = 'M' + n1(c.mid - len / 2) + ' ' + n1(c.low) + 'L' + n1(c.mid + len / 2) + ' ' + n1(c.low);
        path(g, d, GREEN, 6);
        flow(g, d, PAPER, 2.6, 1, 84 / (poles / 2)).style.strokeDasharray = '5.7 9.4';
        frames.push(function (t) { spin.setAttribute('transform', 'rotate(' + n2(wrap(angle(t) / (poles / 2), TAU) * 360 / TAU) + ')'); });
      });
      // One shared trace. It crests each time a north pole passes every fixed point at once.
      var tr = { x: heading.x, w: heading.w, y: heading.y, amp: 11, cycles: 1.5 }, line = path(g, 'M0 0', GREEN, 3.5), tip = dot(g, 5, GREEN);
      frames.push(function (t) {
        var e = angle(t) + TAU / 4;
        line.setAttribute('d', wave(tr, 0, 0, 1, function (u) { return e - (1 - u) * tr.cycles * TAU; }));
        place(tip, tr.x + tr.w, tr.y - tr.amp * Math.sin(e));
      });
    }

    /* ---------- 3. construction: poles and flux turn, windings stay put ---------- */
    function inside() {
      var stator = biggest('stator', function (o) { return o.fill === STEEL; }, function (o) { return o.w; }), cx = stator.x, cy = stator.y, R = stator.w / 2;
      var bore = one('stator bore', function (o) { return o.fill === PAPER && near(o.x, cx, 4) && near(o.y, cy, 4) && o.w > R; });
      // The Rotor label arrow ends inside the bore. It and its head must not turn.
      var calls = all(function (o) { return !o.fill && o.knots.length > 2 && dist(o.first, cx, cy) > R && dist(o.last, cx, cy) < R * 0.55; });
      var isHead = function (o, call) { return o !== call && o.knots.length === 3 && dist(o.knots[1], call.last[0], call.last[1]) < 1.5; };
      var turning = all(function (o) {
        return o.order > bore.order && o.line.every(function (p) { return dist(p, cx, cy) < R * 0.54; }) &&
          !calls.some(function (c) { return isHead(o, c); });
      });
      var letters = [[CORAL, -1], [BLUE, 1]].map(function (e) {
        var list = turning.filter(function (o) { return !o.fill && o.color === e[0] && dist([o.x, o.y], cx, cy + e[1] * R * 0.375) < R * 0.1; });
        if (!list.length) throw new Error('Sketch 3 could not find the pole letters');
        return { ink: list, y: (Math.min.apply(null, list.map(function (o) { return o.top; })) + Math.max.apply(null, list.map(function (o) { return o.bottom; }))) / 2 };
      });
      var body = turning.filter(function (o) { return !letters.some(function (l) { return l.ink.indexOf(o) >= 0; }); });
      if (body.length < 5) throw new Error('Sketch 3 could not find the rotor');
      var turn = function (t) { return t * TAU / 7; };

      // Field lines leave N, split through both halves of the stator and return to S.
      var host = layer(bore), flux = group(host), at = function (rad, a) { return n1(cx + Math.cos(a) * rad * R) + ' ' + n1(cy + Math.sin(a) * rad * R); };
      [1, -1].forEach(function (side) {
        [[0.14, 0.92], [0.29, 0.8], [0.44, 0.68]].forEach(function (f, i) {
          var a = function (v) { return side > 0 ? v : Math.PI - v; }, from = -TAU / 4 + f[0], to = TAU / 4 - f[0], ry = f[1], c = 0.12, arc = n1(ry * R), way = side > 0 ? 1 : 0;
          path(flux, 'M' + at(0.525, a(from)) + 'L' + at(ry - 0.06, a(from)) + 'Q' + at(ry, a(from)) + ' ' + at(ry, a(from + c)) + 'A' + arc + ' ' + arc + ' 0 0 ' + way + ' ' + at(ry, a(to - c)) +
            'Q' + at(ry, a(to)) + ' ' + at(ry - 0.06, a(to)) + 'L' + at(0.525, a(to)), FLUX, 3);
          var h = -0.1 + i * 0.1, s = 0.045; // arrowhead points from N towards S
          path(flux, 'M' + at(ry - s, a(h - s / ry * 1.5)) + 'L' + at(ry, a(h)) + 'L' + at(ry + s, a(h - s / ry * 1.5)), FLUX, 3);
        });
      });
      // Steel-coloured halos keep the 120 degree labels clear as flux passes behind them.
      var labels = all(function (o) { return o.color === INK && !o.fill && o.order > bore.order && o.line.every(function (p) { var q = dist(p, cx, cy); return q > R * 0.62 && q < R * 0.98; }); });
      [-1 / 12, 1 / 4, 7 / 12].forEach(function (a) {
        if (!labels.some(function (o) { return dist([o.x, o.y], cx + Math.cos(a * TAU) * R * 0.81, cy + Math.sin(a * TAU) * R * 0.81) < R * 0.17; })) throw new Error('Sketch 3 could not find the 120 degree labels');
      });
      labels.forEach(function (o) { path(host, o.d, STEEL, o.width + 10); });
      frames.push(function (t) {
        var a = turn(t), deg = n2(wrap(a, TAU) * 360 / TAU), spin = 'rotate(' + deg + ' ' + n1(cx) + ' ' + n1(cy) + ')';
        body.forEach(function (o) { move(o, spin); });
        letters.forEach(function (l) { var up = spin + ' rotate(' + -deg + ' ' + n1(cx) + ' ' + n1(l.y) + ')'; l.ink.forEach(function (o) { move(o, up); }); });
        flux.setAttribute('transform', spin);
      });

      // While the rotor turns, the label arrow stops at its edge so it never crosses N or S.
      calls.forEach(function (c) {
        var reach = c.line.filter(function (p) { return dist(p, cx, cy) > R * 0.56; }), a = reach[reach.length - 1], b = c.line[reach.length] || c.last;
        var to = Math.atan2(b[1] - a[1], b[0] - a[0]), size = R * 0.08, g = top();
        var barb = function (v) { return n1(a[0] - Math.cos(to + v) * size) + ' ' + n1(a[1] - Math.sin(to + v) * size); };
        hide(c); all(function (o) { return isHead(o, c); }).forEach(hide);
        path(g, 'M' + reach.map(function (p) { return n1(p[0]) + ' ' + n1(p[1]); }).join('L'), c.color, c.width);
        path(g, 'M' + barb(0.5) + 'L' + n1(a[0]) + ' ' + n1(a[1]) + 'L' + barb(-0.5), c.color, c.width);
      });

      // Winding tint shows flux linkage, not voltage. Coral as N faces it, blue as S faces it.
      var coils = all(function (o) { return o.color === COPPER && !o.fill && near(dist([o.x, o.y], cx, cy), R * 0.81, R * 0.08); });
      if (coils.length !== 3) throw new Error('Sketch 3 could not find the three windings');
      coils.forEach(function (o) {
        var axis = Math.atan2(o.y - cy, o.x - cx) + TAU / 4, g = layer(o), n = path(g, o.d, CORAL, o.width * 1.25), s = path(g, o.d, BLUE, o.width * 1.25);
        frames.push(function (t) { var k = Math.cos(turn(t) - axis); show(n, k * 1.8 - 0.8); show(s, -k * 1.8 - 0.8); });
      });
    }

    /* ---------- 4. waveform: one time cursor, three crests 120 degrees apart ---------- */
    function waveform() {
      var tr = traces(), T = 7, crest = [0.25, 0.25 + 1 / 3, 0.25 + 2 / 3], x = function (u) { return tr.x + tr.w * u; };
      var gauge = one('120 degree bracket', function (o) { return o.color === INK && o.h < 6 && near(o.left, x(crest[0]), 3) && near(o.right, x(crest[1]), 3); });
      var ends = all(function (o) { return o.color === GREY && o.w < 6 && o.h > 15 && (near(o.x, tr.x, 3) || near(o.x, tr.x + tr.w, 3)); });
      tr.ink.forEach(hide);
      var under = layer(tr.ink.reduce(function (p, q) { return q.order < p.order ? q : p; }));
      var drops = PHASE.map(function (c, k) {
        var g = group(under), l = path(g, 'M0 0', c, 3.5), d = dot(g, 6.5, PAPER, c);
        l.style.strokeDasharray = '2 9'; d.style.strokeWidth = '4';
        return { g: g, line: l, dot: d, x: x(crest[k]) };
      });
      var beam = path(under, 'M0 ' + n1(tr.y - tr.amp - 8) + 'L0 ' + n1(tr.y + tr.amp + 12), INK, 2.5);
      sweep(tr, layer(tr.last), function (t) { return t * TAU / T; });
      var clock = ends.length ? dot(top(), 7, INK) : null;
      frames.push(function (t) {
        var e = t / T, u = wrap(e, 1);
        place(beam, x(u), 0);
        if (clock) place(clock, x(u), ends[0].y);
        drops.forEach(function (o, k) {
          var past = e - crest[k], age = wrap(past, 1), grow = ease(age / 0.07), high = tr.y - tr.amp;
          show(o.g, past < 0 ? 0 : (0.9 - age) / 0.05);
          o.line.setAttribute('d', 'M' + n1(o.x) + ' ' + n1(high) + 'L' + n1(o.x) + ' ' + n1(high + (gauge.y - high) * grow));
          place(o.dot, o.x, high + (gauge.y - high) * grow);
        });
      });
    }

    /* ---------- 5. AVR: closed loop on one side, no regulation on the other ---------- */
    function avr() {
      var gen = one('generator', function (o) { return o.fill === STEEL; }), load = one('load box', function (o) { return o.fill === PALE_GREEN; }), box = one('AVR box', function (o) { return o.fill === YELLOW; });
      var sine = one('generator sine', function (o) { return o.color === CORAL && !o.fill && o.left > gen.left && o.right < gen.right && o.top > gen.top && o.bottom < gen.bottom; });
      var main = one('supply line', function (o) { return o.color === INK && !o.fill && near(o.first[0], gen.right, 6) && near(o.last[0], load.left, 6); });
      var sense = one('sensing arrow', function (o) { return o.color === BLUE && !o.fill && o.w < 8 && near(o.first[1], main.y, 12) && near(o.last[1], box.top, 12); });
      var field = one('field arrow', function (o) { return o.color === CORAL && !o.fill && near(o.first[0], box.left, 12) && near(o.last[0], gen.x, 20) && o.h > 40; });
      var rises = one('V rises note', function (o) { return o.color === PALE_BLUE; }), falls = one('V falls note', function (o) { return o.color === PALE_CORAL && near(o.y, rises.y, 8); });
      // Demand moves first and the field follows. Voltage is off only while the field catches up.
      var T = 12, lag = 0.7, demand = function (t) { t = wrap(t, T); return ease((t - 1) / 2.6) - ease((t - 7) / 2.6); };
      var error = function (t) { return Math.max(-1, Math.min(1, (demand(t - lag) - demand(t)) / 0.38)); };
      var level = path(layer(load), 'M0 0', null, 0, GREEN), strong = path(layer(field), field.d, CORAL, field.width);
      show(level, 0.42);
      var power = path(layer(main), main.d, INK, main.width);
      flow(power.parentNode, main.d, YELLOW, 3.5, 1, 58);
      flow(layer(sense), sense.d, PAPER, 2.6, 1, 40);
      flow(strong.parentNode, field.d, PAPER, 2.8, 1, 40);
      frames.push(function (t) {
        var want = demand(t), e = error(t), low = clamp(-e), high = clamp(e), full = load.h - 8, y = load.bottom - 4, h = full * (0.16 + 0.68 * want);
        level.setAttribute('d', 'M' + n1(load.left + 4) + ' ' + n1(y) + 'L' + n1(load.left + 4) + ' ' + n1(y - h) + 'L' + n1(load.right - 4) + ' ' + n1(y - h) + 'L' + n1(load.right - 4) + ' ' + n1(y) + 'Z');
        power.style.strokeWidth = String(n1(main.width + 4 * want));
        strong.style.strokeWidth = String(n1(field.width + 3.5 * demand(t - lag)));
        move(sine, 'translate(0 ' + n2(gen.y) + ') scale(1 ' + n2(1 + 0.5 * e) + ') translate(0 ' + n2(-gen.y) + ')'); // dip enlarged to be seen
        fade(falls, falls.opacity + 0.28 * low - 0.5 * high);
        fade(rises, rises.opacity + 0.28 * high - 0.5 * low);
      });

      // AVR off. One load value read on all three curves.
      var kinds = [CORAL, INK, BLUE].map(function (c) {
        return one('load curves', function (o) { return o.color === c && !o.fill && o.knots.length === 9 && o.width >= 7 && o.w > 100; });
      });
      var x0 = kinds[0].left, x1 = kinds[0].right, y0 = kinds[0].first[1];
      var axis = one('load axis', function (o) { return o.color === INK && !o.fill && near(o.first[0], x0, 3) && o.h < 6 && o.w > 100 && o.y > y0 + 40; });
      var under = layer(axis), ref = path(under, 'M' + n1(x0) + ' ' + n1(y0) + 'L' + n1(x1) + ' ' + n1(y0), GREY, 3), rule = path(under, 'M0 0', GREY, 3), g = top();
      ref.style.strokeDasharray = rule.style.strokeDasharray = '2 9';
      var marks = kinds.map(function (o) { return { ink: o, bar: path(g, 'M0 0', o.color, 5) }; });
      marks.forEach(function (m) { m.dot = dot(g, 8, m.ink.color); });
      var foot = dot(g, 7, GREY);
      function height(o, x) {
        for (var i = 1; i < o.line.length; i++) if (o.line[i][0] >= x) { var a = o.line[i - 1], b = o.line[i]; return a[1] + (b[1] - a[1]) * (b[0] - a[0] ? (x - a[0]) / (b[0] - a[0]) : 0); }
        return o.last[1];
      }
      frames.push(function (t) {
        var x = x0 + (x1 - x0) * (0.5 - 0.5 * Math.cos(t * TAU / 8)), up = Infinity;
        marks.forEach(function (m) {
          var y = height(m.ink, x); up = Math.min(up, y);
          m.bar.setAttribute('d', 'M' + n1(x) + ' ' + n1(y0) + 'L' + n1(x) + ' ' + n1(y)); place(m.dot, x, y);
        });
        rule.setAttribute('d', 'M' + n1(x) + ' ' + n1(axis.y) + 'L' + n1(x) + ' ' + n1(up));
        show(rule, (x - x0) / 12);
        place(foot, x, axis.y);
      });
    }

    /* ---------- 6. alternator and motor: power reverses, rotation does not ---------- */
    function swap() {
      var turn = function (t) { return t * TAU / 3; }, T = 14; // speed never changes, so slip stays zero
      var motor = function (t) { t = wrap(t, T); return ease(t - 6) - ease(t - 13); };
      wheel(turn);
      var s = shaft(turn), tr = traces();
      var both = function (g, d, forward) { // alternator flow and motor flow share one line
        var a = flow(g, d, forward[0], forward[2], 1, 52), b = flow(g, d, forward[1], forward[2], -1, 52);
        frames.push(function (t) { var m = motor(t); show(a, 1 - 2 * m); show(b, 2 * m - 1); });
      };
      both(s.layer, 'M' + n1(s.left + 6) + ' ' + n1(s.y) + 'L' + n1(s.right) + ' ' + n1(s.y), [GREEN, CORAL, 4]);
      [[GREEN, PALE_GREEN, 0], [CORAL, PALE_CORAL, 1]].forEach(function (e) {
        var shafts = all(function (o) { return o.color === e[0] && !o.fill && o.width >= 9; });
        var body = biggest('power arrow', function (o) { return o.color === e[0] && !o.fill && o.width >= 9; }, function (o) { return o.w; });
        var note = one('mode heading', function (o) { return o.color === e[1] && !o.fill; });
        var g = layer(body), run = flow(g, body.d, PAPER, 4, 1, 70);
        frames.push(function (t) {
          var on = e[2] ? motor(t) : 1 - motor(t);
          shafts.forEach(function (o) { fade(o, 0.28 + 0.72 * on); });
          fade(note, 0.25 + 0.65 * on); show(run, on);
        });
      });
      // Desktop also has a two-way arrow between the machine and the supply.
      all(function (o) { return o.color === INK && !o.fill && o.width >= 5 && o.w > 50 && o.h < 6 && o.left > s.right && o.right < tr.x && near(o.y, s.y, 12); })
        .forEach(function (o) { var g = layer(o); path(g, o.d, PAPER, 9); path(g, o.d, INK, 2.5); both(g, o.d, [GREEN, CORAL, 5]); });

      tr.ink.forEach(hide);
      var host = layer(tr.last), out = group(host), into = group(host);
      sweep(tr, out, turn);
      // Motor supply enters from the right. Time still reads left to right, so the phase order is unchanged.
      var pens = PHASE.map(function (c) { return path(into, 'M0 0', c, tr.width); }), dots = PHASE.map(function (c) { return dot(into, tr.width * 1.15, c); });
      frames.push(function (t) {
        var m = motor(t), e = turn(t);
        show(out, 1 - 2 * m); show(into, 2 * m - 1);
        pens.forEach(function (p, k) {
          p.setAttribute('d', wave(tr, k, 0, 1, function (u) { return e - (1 - u) * tr.cycles * TAU; }));
          place(dots[k], tr.x + tr.w, tr.y - tr.amp * Math.sin(e - k * THIRD));
        });
      });

      // Violet stator field and dark rotor travel together. The rotor leads as an alternator and trails as a motor.
      var ring = one('zero slip ring', function (o) { return o.color === CORAL && !o.fill && o.width < 8 && o.w > 180 && o.h > 60; });
      var g = top(), fieldDot = dot(g, 6.5, FLUX), rotorDot = dot(g, 6.5, INK);
      frames.push(function (t) {
        var a = turn(t) - TAU / 4, lead = 0.3 * (1 - 2 * motor(t));
        [[fieldDot, a], [rotorDot, a + lead]].forEach(function (e) { place(e[0], ring.x + Math.cos(e[1]) * ring.w * 0.505, ring.y + Math.sin(e[1]) * ring.h * 0.505); });
      });
    }

    function render(seconds) {
      if (over) return;
      var t = Number(seconds);
      if (!isFinite(t) || t < 0) t = 0;
      for (var i = 0; i < frames.length; i++) frames[i](t);
    }
    function dispose() { if (!over) { over = true; putBack(); } }

    try { [purpose, speed, inside, waveform, avr, swap][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  return createSketch;
  })();

  /* ---------- 3D presets ----------
     The approved machine settings and picture for each point. The apprentice’s own full-load current for Calc is left alone. */
  var LINKED = { machine: 'alternator', poles: '4', rpm: 1500, excite: 100, load: 0, pf: 'one', avr: 'on', shaft: 50, turn: 0, phase: 0, rigLabels: false, rigExploded: false, rigCutaway: true, playing: true };
  var POINTS = [
    {},                                                                       // rotation in, three-phase AC out
    {},                                                                       // 1500 rpm x 4 poles / 120 = 50 Hz
    { poles: '2', rpm: 3000, rigExploded: true, rigLabels: true },                // the 2-pole machine, opened up
    {},                                                                       // three waves, 120 degrees apart
    { load: 100, pf: 'lag', power: 0.8, rigLabels: true },                        // the board draws its load curves at 0.8
    { machine: 'motor', avr: 'off', shaft: 100 }                                // in step, 30 electrical degrees behind
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('MCH-07 preset point must be 1 to ' + POINTS.length);
    return Object.assign({}, LINKED, { lineV: supply().line }, q);
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['mch-07'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).pen.labels; } }, api);
})();
