/* ENG-EMT-001 · Studio v1 rollout · boards/em-01.js · LESSON-EM-01
   Magnetic flux and the right-hand rules. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['em-01'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. Directions follow math/model.js:
   current towards you is a dot and its field runs anticlockwise. End A is the right-hand end of the coil.
   Teaching sketches, not design data. */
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
    '\u0394': [68, '34,2 5,98! 64,97! 35,1']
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

  // Named groups of strokes, so the moving sketch never has to guess which ink is which.
  pen.part = function (name, draw) {
    var from = this.strokes.length;
    draw.call(this);
    var list = this.parts[name] || (this.parts[name] = []);
    for (var i = from; i < this.strokes.length; i++) list.push(i);
    return this;
  };

  /* ---------- lesson colours and numbers ---------- */
  var FIELD = '#7a48c2', PALE_FIELD = '#dccdf5', AMPS = '#d2452f', SKIN = '#f2d3b3', CUFF = '#2c3a58', GOLD = '#ffb000';
  var TURNS = 250, I = 2, MMF = TURNS * I, PER_LOOP = 50; // the lesson example. One drawn loop stands for 50 turns
  /* ---------- drawing parts for this lesson ---------- */
  // Supply comes from the one country profile in shell/course.js.
  function supply() {
    var ecd = typeof window !== 'undefined' && window.ECD, au = ecd && ecd.course && ecd.course.countries && ecd.course.countries.AU || {};
    return { line: au.lineVolts || 400, phase: au.phaseVolts || 230, siteLine: au.siteLineVolts || 415, sitePhase: au.sitePhaseVolts || 240, hertz: au.hertz || 50 };
  }
  // Two separate labels, the same as boards/mch-01.js. Clause and edition stay TBC until checked.
  function standards(p, x, y, gap) {
    p.text('Standard: AS/NZS TBC', x, y, 23, { color: GREY });
    p.text('Standard: IEC TBC', x + gap, y, 23, { color: GREY });
  }
  // Bar magnet. N is on the right unless flipped.
  pen.magnet = function (cx, cy, hw, hh, flip, size) {
    var self = this;
    [-1, 1].forEach(function (side) {
      var north = side > 0 !== flip;
      self.poly([[cx, cy - hh], [cx + side * hw, cy - hh], [cx + side * hw, cy + hh], [cx, cy + hh]], INK, 4, north ? HI.coral : HI.blue);
      self.text(north ? 'N' : 'S', cx + side * hw * 0.52, cy + size * 0.46, size, { align: 'centre', bold: true, color: north ? CORAL : BLUE });
    });
    return this;
  };
  // Current in a cut wire. Plus is a dot, towards you. Minus is a cross, away from you.
  pen.sign = function (x, y, rad, v) {
    var q = rad * 0.5;
    if (v > 0) return this.oval(x, y, rad * 0.24, rad * 0.24, INK, 4, INK);
    this.line(x - q, y - q, x + q, y + q, INK, 4);
    return this.line(x + q, y - q, x - q, y + q, INK, 4);
  };
  // One field line from N at the right to S at the left, for poles d either side of the middle. deg is the angle it leaves at.
  // Along a line, the cosines of its angles at the two poles have a fixed sum. Only the part outside the metal is kept.
  function fluxLine(cx, cy, d, deg, up, hw, hh) {
    var a = deg * Math.PI / 180, sum = 1 + Math.cos(a), mid = Math.acos(sum / 2), half = [], i, n = 60;
    for (i = 1; i <= n; i++) {
      var u = i / n, f = a - (a - mid) * u * u, g = Math.acos(Math.min(1, sum - Math.cos(f))), k = 2 * d / Math.sin(f + g);
      half.push([-d + k * Math.sin(f) * Math.cos(g), k * Math.sin(f) * Math.sin(g)]);
    }
    half = half.filter(function (q) { return Math.abs(q[0]) > hw + 3 || q[1] > hh + 3; });
    var all = half.concat(half.slice(0, -1).reverse().map(function (q) { return [-q[0], q[1]]; })), step = (all.length - 1) / 20, out = [];
    for (i = 0; i <= 20; i++) { var q = all[Math.round(i * step)]; out.push([cx + q[0], cy + up * q[1]]); }
    return out;
  }
  // Place and heading at a share of the way along a line of points.
  function along(pts) {
    var len = [0], i;
    for (i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var full = len[len.length - 1];
    function at(u) {
      var want = Math.min(1, Math.max(0, u)) * full, k = 1;
      while (k < len.length - 1 && len[k] < want) k++;
      var a = pts[k - 1], b = pts[k], f = (want - len[k - 1]) / (len[k] - len[k - 1] || 1);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI];
    }
    at.full = full;
    return at;
  }
  function arc(cx, cy, rx, ry, from, sweep) {
    var out = [];
    for (var i = 0; i <= 48; i++) { var a = from + sweep * i / 48; out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    return out;
  }
  function circle(cx, cy, R) { return arc(cx, cy, R, R, 0, Math.PI * 2); } // clockwise on the board

  /* ---------- 1. field lines, attraction and repulsion ---------- */
  function gapLines(kind, a, b, y, h) { // a and b are the two inner faces
    var m = (a + b) / 2, w = b - a;
    if (kind === 'unlike') return [-1, 0, 1].map(function (k) { return [[a, y + k * h * 0.6], [m - w * 0.2, y + k * h * 0.86], [m + w * 0.2, y + k * h * 0.86], [b, y + k * h * 0.6]]; });
    var out = [];
    [-1, 1].forEach(function (up) { [-1, 1].forEach(function (side) { // the field turns away before the middle
      var f = side < 0 ? a : b;
      out.push([[f, y + up * h * 0.4], [f - side * w * 0.22, y + up * h * 0.62], [m + side * w * 0.12, y + up * h * 1.15], [m + side * w * 0.09, y + up * h * 1.75]]);
    }); });
    return out;
  }
  function pair(p, kind, cx, y, hw, hh, gap, size) {
    var a = cx - gap / 2, b = cx + gap / 2, pull = kind === 'unlike', reach = hw * 0.62;
    p.part(kind + 'Lines', function () { gapLines(kind, a, b, y, hh).forEach(function (l) { p.arrow(l, FIELD, 4, 11); }); });
    [-1, 1].forEach(function (side) {
      p.part(kind + (side < 0 ? 'Left' : 'Right'), function () {
        p.magnet(cx + side * (gap / 2 + hw), y, hw, hh, side > 0 && !pull, size);
        var end = cx + side * (gap / 2 + 2 * hw + 14), far = end + side * reach;
        p.arrow(pull ? [[far, y], [end, y]] : [[end, y], [far, y]], CORAL, 7, 17);
      });
    });
    p[kind] = { a: a, b: b, y: y, h: hh };
  }
  function lines(p, tall) {
    var cx = tall ? 292 : 292, cy = tall ? 286 : 350, d = tall ? 82 : 102, hw = d / 0.85, hh = d * 0.29, size = tall ? 32 : 38;
    var all = [];
    p.title(['Magnets and their field'], tall ? 34 : 50, tall ? 60 : 74, tall ? 40 : 46, FIELD);
    [95, 72, 45].forEach(function (deg) { [-1, 1].forEach(function (up) { all.push(fluxLine(cx, cy, d, deg, up, hw, hh)); }); });
    all.forEach(function (l) { p.path(l, FIELD, 4); });
    p.part('heads', function () { all.forEach(function (l) { var q = along(l)(0.5); p.head(q[0] - 5, q[1], q[2] * Math.PI / 180, 15, FIELD, 4); }); });
    p.arrow([[cx + hw + 6, cy], [cx + hw + (tall ? 62 : 84), cy]], FIELD, 4, 14); p.arrow([[cx - hw - (tall ? 62 : 84), cy], [cx - hw - 6, cy]], FIELD, 4, 14);
    p.magnet(cx, cy, hw, hh, false, size);
    p.flux = all;
    if (tall) {
      p.text('Leaves N,', 440, 176, 26, { bold: true }); p.text('enters S', 440, 212, 26, { bold: true });
      p.text('Lines never cross. Close = strong', 300, 494, 25, { align: 'centre', swipe: HI.yellow });
      p.text('Unlike poles attract', 34, 544, 27, { bold: true });
      pair(p, 'unlike', 300, 584, 72, 20, 86, 24);
      p.text('Like poles repel', 34, 650, 27, { bold: true });
      pair(p, 'like', 300, 700, 72, 20, 86, 24);
      p.text('Flux: all the field through an area', 300, 778, 25, { align: 'centre' });
      return;
    }
    p.text('Leaves N, enters S', 610, 158, 33, { swipe: HI.yellow, bold: true });
    p.text('Lines never cross', 610, 206, 28); p.text('Close lines = strong field', 610, 248, 28);
    p.text('Unlike poles attract', 610, 310, 30, { bold: true });
    pair(p, 'unlike', 880, 352, 78, 23, 96, 27);
    p.text('Like poles repel', 610, 430, 30, { bold: true });
    pair(p, 'like', 880, 484, 78, 23, 96, 27);
    p.text('Flux: all the field through an area', 610, 574, 28);
  }

  /* ---------- 2. field around the cut end of a conductor ---------- */
  function cutEnd(p, cx, cy, radii, out, n) { // out: current towards you
    radii.forEach(function (R, k) { p.part('ring' + k, function () { p.oval(cx, cy, R, R, FIELD, 6 - k); }); });
    radii.forEach(function (R, k) {
      p.part('heads', function () { [0.12, 0.62].forEach(function (f) { var a = (f + k * 0.17) * Math.PI * 2; p.head(cx + Math.cos(a) * R, cy + Math.sin(a) * R, a + (out ? -1 : 1) * Math.PI / 2, 17, FIELD, 6 - k); }); });
    });
    p.oval(cx, cy, radii[0] * 0.5, radii[0] * 0.5, INK, 5, '#e9b98d');
    p.part('mark', function () { p.sign(cx, cy, radii[0] * 0.5, out ? 1 : -1); });
    p.wires[n] = { cx: cx, cy: cy, radii: radii, out: out };
  }
  function conductor(p, tall) {
    p.wires = [];
    if (tall) {
      p.title(['Current makes a field'], 34, 60, 42, AMPS);
      p.text('Towards you: dot', 155, 118, 25, { align: 'centre', bold: true }); p.text('Away: cross', 445, 118, 25, { align: 'centre', bold: true });
      cutEnd(p, 155, 272, [54, 90, 134], true, 0); cutEnd(p, 445, 272, [54, 90, 134], false, 1);
      p.text('Anticlockwise', 155, 448, 28, { align: 'centre', swipe: PALE_FIELD, bold: true }); p.text('Clockwise', 445, 448, 28, { align: 'centre', swipe: PALE_FIELD, bold: true });
      gauge(p, 40, 540, 360, 30, 27);
      p.text('More amps: stronger field', 40, 630, 30, { bold: true });
      p.text('Zero amps: no field', 40, 676, 29);
      p.text('Reverse the current: field reverses', 40, 722, 27);
      p.text('More rings mean stronger. Not to scale', 300, 780, 24, { align: 'centre' });
      return;
    }
    p.title(['Current makes a field'], 50, 74, 46, AMPS);
    p.text('Towards you: dot', 220, 148, 28, { align: 'centre', bold: true }); p.text('Away: cross', 580, 148, 28, { align: 'centre', bold: true });
    cutEnd(p, 220, 334, [64, 110, 164], true, 0); cutEnd(p, 580, 334, [64, 110, 164], false, 1);
    p.text('Anticlockwise', 220, 546, 31, { align: 'centre', swipe: PALE_FIELD, bold: true }); p.text('Clockwise', 580, 546, 31, { align: 'centre', swipe: PALE_FIELD, bold: true });
    gauge(p, 800, 176, 270, 30, 28);
    p.text('More amps:', 800, 280, 31, { bold: true }); p.text('stronger field', 800, 320, 31);
    p.text('Zero amps: no field', 800, 376, 29);
    p.text('Reverse the current:', 800, 432, 29); p.text('the field reverses', 800, 470, 29);
    p.text('More rings mean stronger.', 800, 536, 24); p.text('Not to scale', 800, 568, 24);
  }
  function gauge(p, x, y, w, h, size) {
    p.text('Current', x, y - 14, size); p.part('amps', function () { p.text('5.0 A', x + measure('Current ', size) + 14, y - 14, size, { bold: true }); });
    p.box(x, y, w, h, INK, 4, STEEL, 5);
    p.part('level', function () { p.line(x + 14, y + h / 2, x + w - 14, y + h / 2, CORAL, h * 0.5); });
    p.gauge = { x: x, y: y + h / 2, w: w, h: h, tx: x + measure('Current ', size) + 14, ty: y - 14, size: size };
  }

  /* ---------- 3. right-hand grip, seen from the back of the hand ----------
     Current up. The palm faces the conductor from behind the picture plane, so the fingers cross the front from left to right. */
  function capsule(p, a, b, w) { // a finger from a to b
    var d = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / d, y = (b[1] - a[1]) / d, q = w / 2;
    function at(c, f, s) { return [c[0] + x * f - y * s, c[1] + y * f + x * s]; }
    return p.path([at(a, 0, -q), at(b, -q * 0.6, -q), at(b, q * 0.2, -q * 0.75), at(b, q * 0.55, 0), at(b, q * 0.2, q * 0.75), at(b, -q * 0.6, q), at(a, 0, q)], INK, 4, { fill: SKIN });
  }
  function grip(p, cx, cy, k, ringTop, ringLow, rodTop, rodLow) {
    var w = 17 * k, rx = 112 * k, ry = 26 * k, q = function (x, y) { return [cx + x * k, cy + y * k]; };
    [ringTop, ringLow].forEach(function (y) { p.path(round(cx, y, rx, ry, Math.PI, Math.PI), FIELD, 4); });
    p.poly([[cx - w, rodTop], [cx + w, rodTop], [cx + w, rodLow], [cx - w, rodLow]], INK, 4, '#e9b98d');
    [ringTop, ringLow].forEach(function (y) { p.path(round(cx, y, rx, ry, 0, Math.PI), FIELD, 6); });
    p.part('heads', function () { [ringTop, ringLow].forEach(function (y) { p.head(cx + 36 * k, y + ry * 0.95, -0.06, 18, FIELD, 6); }); });
    p.part('hand', function () {
      p.box(cx - 226 * k, cy - 42 * k, 44 * k, 84 * k, INK, 4, CUFF, 5);
      p.path([q(-182, -34), q(-120, -46), q(-78, -72), q(-30, -76), q(-14, 0), q(-34, 72), q(-84, 68), q(-126, 44), q(-182, 34)], INK, 5, { fill: SKIN });
      capsule(p, q(-46, -64), q(-6, -140), 36 * k);
      [[-50, 40], [-17, 50], [17, 47], [50, 35]].forEach(function (f) { capsule(p, q(-50, f[0]), q(f[1], f[0]), 33 * k); });
    });
    p.grip = { cx: cx, cy: cy, w: w, rx: rx, ry: ry, rings: [ringTop, ringLow], top: rodTop, low: rodLow, k: k };
  }
  function hand(p, tall) {
    if (tall) {
      p.title(['The right-hand grip rule'], 34, 60, 40, CORAL);
      grip(p, 300, 318, 1, 136, 500, 106, 542);
      p.part('way', function () { p.arrow([[500, 232], [500, 142]], AMPS, 8, 22); });
      p.text('Current', 500, 270, 26, { align: 'centre', color: AMPS, bold: true });
      p.text('Field', 122, 150, 26, { align: 'centre', color: FIELD, bold: true });
      p.text('Thumb = current', 40, 594, 31, { swipe: HI.coral, bold: true }); p.text('Fingers = field', 330, 594, 31, { swipe: PALE_FIELD, bold: true });
      p.text('Current up: in front of the conductor', 40, 648, 26); p.text('the field runs left to right', 40, 684, 26);
      p.text('Current reversed: thumb turns down', 40, 734, 26); p.text('and the field reverses', 40, 770, 26);
      p.way = [500, 187];
      return;
    }
    p.title(['The right-hand grip rule'], 50, 74, 46, CORAL);
    grip(p, 300, 352, 1, 160, 538, 126, 580);
    p.part('way', function () { p.arrow([[500, 262], [500, 166]], AMPS, 8, 22); });
    p.text('Current', 500, 296, 26, { align: 'centre', color: AMPS, bold: true });
    p.text('Field', 122, 172, 28, { align: 'centre', color: FIELD, bold: true });
    p.text('Thumb = current', 630, 168, 38, { swipe: HI.coral, bold: true });
    p.text('Fingers = field', 630, 236, 38, { swipe: PALE_FIELD, bold: true });
    p.text('Current up:', 630, 316, 30, { bold: true }); p.text('in front of the conductor', 630, 356, 28); p.text('the field runs left to right', 630, 394, 28);
    p.text('Current reversed:', 630, 460, 30, { bold: true }); p.text('thumb turns down', 630, 500, 28); p.text('and the field reverses', 630, 538, 28);
    p.way = [500, 214];
  }

  /* ---------- 4. a coil cut in half, and both ends looked at face on ---------- */
  function coil(p, tall) {
    var cx = tall ? 300 : 300, cy = tall ? 262 : 330, hw = tall ? 132 : 150, hh = tall ? 30 : 34, d = hw * 0.85, size = tall ? 28 : 32, i, x, all = [];
    p.title([tall ? 'Find the north end' : 'Coil: find the north end'], tall ? 34 : 50, tall ? 60 : 74, tall ? 44 : 46, GREEN);
    [80, 56].forEach(function (deg) { [-1, 1].forEach(function (up) { all.push(fluxLine(cx, cy, d, deg, up, hw, hh)); }); });
    all.forEach(function (l) { p.path(l, FIELD, 4); });
    p.part('heads', function () { all.forEach(function (l) { var q = along(l)(0.5); p.head(q[0] - 5, q[1], q[2] * Math.PI / 180, 15, FIELD, 4); }); });
    p.box(cx - hw, cy - hh, hw * 2, hh * 2, INK, 5, STEEL2, 6);
    p.part('inner', function () { p.arrow([[cx - hw * 0.62, cy], [cx + hw * 0.6, cy]], FIELD, 6, 18); });
    p.part('poles', function () {
      p.text('S', cx - hw * 0.84, cy + size * 0.46, size, { align: 'centre', bold: true, color: BLUE }); p.text('N', cx + hw * 0.84, cy + size * 0.46, size, { align: 'centre', bold: true, color: CORAL });
    });
    p.turnsAt = [];
    for (i = 0; i < 7; i++) [-1, 1].forEach(function (row) {
      x = cx + (i - 3) * hw * 0.23; var y = cy + row * (hh + 19), rad = tall ? 13 : 15;
      p.oval(x, y, rad, rad, COPPER, 4, PAPER);
      p.part('marks', function () { p.sign(x, y, rad, -row); });
      p.turnsAt.push([x, y, rad, -row]);
    });
    p.text('End A', cx + hw + 18, cy + size * 0.4, 25, { bold: true }); p.text('End B', cx - hw - 18, cy + size * 0.4, 25, { bold: true, align: 'right' });
    var ex = tall ? [160, 440] : [745, 1035], ey = tall ? 532 : 252, R = tall ? 48 : 60;
    p.ends = [];
    ['A', 'B'].forEach(function (name, n) {
      p.text('Facing End ' + name, ex[n], ey - R - 30, tall ? 25 : 27, { align: 'centre', bold: true });
      p.oval(ex[n], ey, R, R, COPPER, 9, STEEL2);
      p.part('spin', function () { [0.1, 0.43, 0.77].forEach(function (f) { var a = f * Math.PI * 2; p.head(ex[n] + Math.cos(a) * R, ey + Math.sin(a) * R, a + (n ? 1 : -1) * Math.PI / 2, 17, INK, 5); }); });
      p.part('faces', function () { p.text(n ? 'S' : 'N', ex[n], ey + 18, 40, { align: 'centre', bold: true, color: n ? BLUE : CORAL }); });
      p.part('words', function () { p.text(n ? 'Clockwise' : 'Anticlockwise', ex[n], ey + R + 40, tall ? 25 : 27, { align: 'centre' }); });
      p.ends.push([ex[n], ey, R]);
    });
    p.core = { cx: cx, cy: cy, hw: hw, size: size }; p.flux = all; p.wordSize = tall ? 25 : 27;
    if (tall) {
      p.text('Fingers curl with the current', 300, 680, 29, { align: 'centre' });
      p.text('Thumb points to the north end', 300, 726, 29, { align: 'centre', swipe: HI.yellow, bold: true });
      p.text('Reverse the current: poles swap', 300, 776, 28, { align: 'centre' });
      return;
    }
    p.text('Right hand: fingers curl with the current', 610, 420, 27);
    p.text('Thumb points to the north end', 610, 474, 33, { swipe: HI.yellow, bold: true });
    p.text('Reverse the current: the poles swap', 610, 530, 28);
    p.text('Coil cut in half. Not to scale', 300, 572, 24, { align: 'centre' });
  }

  /* ---------- 5. magnetomotive force. Five loops, then ten ---------- */
  function winding(p, x, y, n, step, h, w) {
    p.box(x, y - h * 0.46, w, h * 0.92, INK, 4, STEEL2, 6);
    for (var i = 0; i < n; i++) (function (i) {
      var at = x + 28 + i * step;
      p.part(n > 5 && i > 4 ? 'loop' + i : 'loops', function () { p.path([[at, y + h * 0.5], [at - 3, y + h * 0.62], [at + step * 0.2, y + h * 0.56], [at + step * 0.44, y], [at + step * 0.62, y - h * 0.56], [at + step * 0.8, y - h * 0.62], [at + step * 0.84, y - h * 0.48]], COPPER, 9); });
    }(i));
  }
  function mmf(p, tall) {
    var x = tall ? 40 : 56, w = tall ? 400 : 430, step = tall ? 35 : 38, h = tall ? 62 : 76, y1 = tall ? 198 : 206, y2 = tall ? 390 : 424, s = tall ? 27 : 28, bw = tall ? 520 : 450;
    p.title(['Magnetomotive force: mmf'], tall ? 34 : 50, tall ? 60 : 74, tall ? 37 : 46, BLUE);
    p.text(TURNS + ' turns, ' + I + ' A', x, y1 - h * 0.62 - 20, s, { bold: true });
    winding(p, x, y1, TURNS / PER_LOOP, step, h, w);
    bar(p, x, y1 + h * 0.62 + 26, bw, MMF, 'one', s);
    p.part('count', function () { p.text(2 * TURNS + ' turns', x, y2 - h * 0.62 - 20, s, { bold: true }); });
    p.text(I + ' A', x + measure('500 turns ', s) + 18, y2 - h * 0.62 - 20, s, { bold: true });
    winding(p, x, y2, 2 * TURNS / PER_LOOP, step, h, w);
    bar(p, x, y2 + h * 0.62 + 26, bw, 2 * MMF, 'two', s);
    p.count = [x, y2 - h * 0.62 - 20, s];
    if (tall) {
      p.text('1 loop drawn = 50 turns', 300, 512, 24, { align: 'centre' });
      p.text('mmf: the magnetic push of a coil', 300, 560, 27, { align: 'centre' });
      p.text('F = N \u00d7 I', 40, 626, 42, { swipe: HI.yellow, bold: true });
      p.text('= 250 \u00d7 2', 300, 624, 34);
      p.text('= 500 At', 70, 692, 40, { bold: true }); p.ring(154, 674, 122, 38, CORAL, 5);
      p.text('ampere-turns', 312, 688, 28);
      p.text('Twice the turns: 500 \u00d7 2 = 1000 At', 300, 766, 28, { align: 'centre', swipe: HI.green });
      return;
    }
    p.text('1 loop drawn = 50 turns', x, 562, 25);
    p.text('mmf: the magnetic push of a coil', 610, 160, 29);
    p.text('F = N \u00d7 I', 610, 246, 52, { swipe: HI.yellow, bold: true });
    p.text('Turns \u00d7 amps', 900, 240, 28);
    p.text('= 250 \u00d7 2', 610, 326, 40);
    p.text('= 500 At', 636, 416, 48, { bold: true }); p.ring(736, 394, 142, 48, CORAL, 6);
    p.text('ampere-turns', 910, 410, 29);
    p.text('Twice the turns, same amps:', 610, 498, 28);
    p.text('500 \u00d7 2 = 1000 At', 610, 548, 34, { swipe: HI.green, bold: true });
  }
  function bar(p, x, y, w, value, name, size) { // full width is 1000 At
    var tx = x + w + 8 - measure('1000 At', size), room = w - measure('1000 At', size) - 14;
    p.line(x, y, x + room, y, STEEL2, 16);
    p.part(name, function () { p.line(x, y, x + room * value / (2 * MMF), y, FIELD, 16); });
    p.part(name + 'Text', function () { p.text(value + ' At', tx, y + size * 0.4, size, { bold: true }); });
    p[name] = { x: x, y: y, w: room, tx: tx, ty: y + size * 0.4, size: size };
  }

  /* ---------- 6. a contactor coil pulls in ---------- */
  var TRAVEL = 24;
  function contactor(p, cx, y) { // y is the top of the coil box
    var i;
    p.poly([[cx - 104, y + 194], [cx + 104, y + 194], [cx + 104, y + 218], [cx - 104, y + 218]], INK, 4, STEEL2);
    p.box(cx - 38, y - 42, 76, 236, INK, 4, STEEL2, 4);
    p.box(cx - 80, y, 160, 150, INK, 4, '#f6e3cf', 6);
    p.turnY = [];
    for (i = 0; i < 5; i++) { var ty = y + 22 + i * 27; p.line(cx - 80, ty + 5, cx + 80, ty - 5, COPPER, 11); p.turnY.push(ty); }
    p.part('turnHeads', function () { p.turnY.forEach(function (ty) { p.head(cx + 14, ty, -0.06, 11, INK, 4); }); });
    p.part('poles', function () { p.text('N', cx, y - 9, 28, { align: 'centre', bold: true, color: CORAL }); p.text('S', cx, y + 184, 28, { align: 'centre', bold: true, color: BLUE }); });
    [-1, 1].forEach(function (s) { p.line(cx + s * 212, y - 112, cx + s * 148, y - 112, COPPER, 9); p.line(cx + s * 170, y - 119, cx + s * 148, y - 119, INK, 7); });
    p.part('mover', function () {
      p.poly([[cx - 112, y - 92], [cx + 112, y - 92], [cx + 112, y - 68], [cx - 112, y - 68]], INK, 4, HI.blue);
      p.line(cx, y - 94, cx, y - 148, INK, 9);
      p.line(cx - 176, y - 151, cx + 176, y - 151, INK, 9);
    });
    p.job = { cx: cx, y: y };
  }
  function job(p, tall) {
    var v = supply(), nominal = v.phase + '/' + v.line + ' V nominal at ' + v.hertz + ' Hz', site = v.sitePhase + '/' + v.siteLine + ' V still very standard on site';
    if (tall) {
      p.title(['On the job: contactor coil'], 34, 58, 37, COPPER);
      contactor(p, 300, 262);
      p.text('Contacts', 484, 126, 22); p.text('Armature', 424, 196, 24); p.text('Coil', 396, 346, 25);
      p.text('1 In front, current goes left to right', 34, 522, 25);
      p.text('2 Right-hand fingers follow it', 34, 557, 25);
      p.text('3 Thumb points up: top is north', 34, 597, 27, { swipe: HI.yellow, bold: true });
      p.text('DC coil: the poles stay put', 34, 632, 25); p.text('AC coil: they swap every half cycle', 34, 666, 25);
      p.text(nominal, 300, 701, 23, { align: 'centre' }); p.text(site, 300, 730, 23, { align: 'centre' });
      standards(p, 30, 761, 296);
      p.text('Isolate and prove dead first', 300, 789, 23, { align: 'centre', color: CORAL });
      return;
    }
    p.title(['On the job: contactor coil'], 50, 74, 46, COPPER);
    contactor(p, 290, 332);
    p.text('Contacts', 50, 156, 26); p.text('Armature', 420, 268, 26); p.text('Coil', 388, 420, 27);
    p.text('1 In front, current goes left to right', 610, 166, 28);
    p.text('2 Right-hand fingers follow it', 610, 218, 28);
    p.text('3 Thumb points up: top is north', 610, 278, 31, { swipe: HI.yellow, bold: true });
    p.text('DC coil: the poles stay put', 610, 352, 28); p.text('AC coil: they swap every half cycle', 610, 400, 28);
    p.text(nominal, 610, 452, 25); p.text(site, 610, 488, 25);
    standards(p, 610, 525, 300);
    p.text('Isolate and prove dead first', 610, 568, 27, { color: CORAL });
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: lines, title: 'Magnets and Their Field', about: function () { return 'A bar magnet with S on the left and N on the right. Field lines leave the north pole, curve around the outside and enter the south pole. Lines never cross, and lines close together mean a strong field. Magnetic flux is the total magnetic field passing through an area. Below or beside it, two pairs of magnets: unlike poles facing, N to S, attract each other. Like poles facing, N to N, repel. Not to scale.'; } },
    { draw: conductor, title: 'Current Makes a Field', about: function () { return 'Two cut ends of a conductor. On the left a dot means current towards you, and the field circles anticlockwise. On the right a cross means current away from you, and the field circles clockwise. More amps give a stronger field, shown as more rings. Zero amps gives no field. Reverse the current and the field reverses. Not to scale.'; } },
    { draw: hand, title: 'The Right-Hand Grip Rule', about: function () { return 'A right hand grips an upright conductor, seen from the back of the hand. The thumb points up, the way the current flows. The fingers curl the way the field circles, so in front of the conductor the field runs from left to right. In the moving sketch the current reverses: the thumb turns down and the field runs from right to left in front.'; } },
    { draw: coil, title: 'Coil: Find the North End', about: function () { return 'A coil on a steel core, cut in half. Dots along the top are current towards you and crosses along the bottom are current away. The field runs from left to right inside the core, so End A on the right is north and End B on the left is south. Facing End A, the current runs anticlockwise, which means north. Facing End B it runs clockwise, which means south. Curl the right-hand fingers with the current and the thumb points to the north end. Reverse the current and the poles swap. Not to scale.'; } },
    { draw: mmf, title: 'Magnetomotive Force: Turns \u00d7 Amps', about: function () { return 'Magnetomotive force, or mmf, is the magnetic push of a coil. F equals N times I, turns times amps. A coil of 250 turns carrying 2 A has an mmf of 250 times 2, which is 500 ampere-turns, written At. Twice the turns at the same current, 500 times 2, is 1000 At. Each loop drawn stands for 50 turns. This is a practice example.'; } },
    { draw: job, title: 'On the Job: Contactor Coil', about: function () { var v = supply(); return 'A simplified contactor. A contactor is a switch worked by a coil. The coil sits on an upright steel core. In front of the coil the current goes from left to right. The right-hand fingers follow the current and the thumb points up, so the top end is north when the coil pulls in. The armature is pulled down and the contacts close. With direct current the poles stay put. With alternating current they swap every half cycle. Australian supply: ' + v.phase + '/' + v.line + ' V nominal at ' + v.hertz + ' Hz, with ' + v.sitePhase + '/' + v.siteLine + ' V still very standard on site. Standard: AS/NZS TBC. Standard: IEC TBC. Isolate and prove dead first. Teaching sketch only.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('EM-01 board index must be 0 to ' + (BOARDS.length - 1));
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

    /* ---------- moving arrows and current marks ---------- */
    function chevron(g, size, color, width) {
      var el = path(g, 'M' + n1(-size * 0.5) + ' ' + n1(-size * 0.55) + 'L' + n1(size * 0.4) + ' 0L' + n1(-size * 0.5) + ' ' + n1(size * 0.55), color, width);
      return function (x, y, deg, k) { el.setAttribute('transform', 'translate(' + n2(x) + ' ' + n2(y) + ') rotate(' + n2(deg) + ')'); show(el, k); };
    }
    // Arrows that run along a line. phase is the distance moved. v is the strength, and its sign turns the arrows round.
    function runners(g, pts, n, size, color, width, closed) {
      var at = along(pts), list = [];
      for (var i = 0; i < n; i++) list.push(chevron(g, size, color, width));
      return function (phase, v) {
        list.forEach(function (put, i) {
          var u = wrap(phase / at.full + (i + 0.5) / n, 1), q = at(u);
          put(q[0], q[1], q[2] + (v < 0 ? 180 : 0), clamp(Math.abs(v)) * (closed ? 1 : clamp(Math.min(u, 1 - u) * at.full / 14)));
        });
      };
    }
    function sign(g, rad) { // dot for plus, cross for minus, nothing for zero
      var b = group(g), q = rad * 0.5, on = dot(b, rad * 0.3, INK, INK), off = path(b, seg(-q, -q, q, q) + seg(-q, q, q, -q), INK, 4);
      return function (x, y, v) { place(b, x, y); show(on, v * 2); show(off, -v * 2); };
    }

    // Direct current, reversed half way through each pass. travel is its running total, so arrows never jump.
    var SWAP = 1.4;
    function area(u) { return u <= 0 ? 0 : u >= 1 ? u - 0.5 : u * u * u - u * u * u * u / 2; } // integral of ease
    function current(s, T) { var v = 1 - 2 * ease((s - T / 2 + SWAP) / SWAP) + 2 * ease((s - T + SWAP) / SWAP); return Math.abs(v) < 0.03 ? 0 : v; }
    function travel(t, T) { var s = wrap(t, T); return s - 2 * SWAP * area((s - T / 2 + SWAP) / SWAP) + 2 * SWAP * area((s - T + SWAP) / SWAP); }

    /* ---------- 1. flux runs N to S, a compass follows it, the pairs pull in and push apart ---------- */
    function linesSketch() {
      var g = after('heads'), runs = p.flux.map(function (l) { return runners(g, l, 3, 13, FIELD, 4); });
      hide('heads'); hide('unlikeLines'); hide('likeLines');
      var low = under('unlikeLeft'), sets = ['unlike', 'like'].map(function (kind) { return gapLines(kind, 0, 1, 0, 1).map(function () { return { line: path(low, 'M0 0', FIELD, 4), tip: chevron(low, 11, FIELD, 4) }; }); });
      var host = top(), needle = group(host), walk = along(p.flux[0]), q = portrait ? 19 : 23;
      dot(needle, q, PAPER, INK);
      path(needle, 'M0 ' + -q * 0.28 + 'L' + n1(q * 0.8) + ' 0L0 ' + q * 0.28 + 'Z', null, 0, CORAL); path(needle, 'M0 ' + -q * 0.28 + 'L' + n1(-q * 0.8) + ' 0L0 ' + q * 0.28 + 'Z', null, 0, BLUE);
      frames.push(function (t) {
        runs.forEach(function (f) { f(t * 34, 1); });
        var u = 0.1 + 0.8 * (0.5 - 0.5 * Math.cos(t * TAU / 14)), c = walk(u);
        needle.setAttribute('transform', 'translate(' + n2(c[0]) + ' ' + n2(c[1]) + ') rotate(' + n2(c[2]) + ')'); // red tip points along the field
        var go = 0.5 - 0.5 * Math.cos(t * TAU / 5);
        ['unlike', 'like'].forEach(function (kind, n) {
          var o = p[kind], shift = go * (n ? 15 : -17);
          move(kind + 'Left', 'translate(' + n2(-shift) + ' 0)'); move(kind + 'Right', 'translate(' + n2(shift) + ' 0)');
          gapLines(kind, o.a - shift, o.b + shift, o.y, o.h).forEach(function (l, i) {
            var e = l[l.length - 1], b = l[l.length - 2];
            sets[n][i].line.setAttribute('d', curve(l)); sets[n][i].tip(e[0], e[1], Math.atan2(e[1] - b[1], e[0] - b[0]) * 180 / Math.PI, 1);
          });
        });
      });
    }

    /* ---------- 2. the current rises and falls, the rings follow ---------- */
    function conductorSketch() {
      var T = 11, q = p.gauge, g = after('mark');
      ['heads', 'amps', 'level'].forEach(hide);
      var rings = p.wires.map(function (w) { return w.radii.map(function (R, k) { return runners(g, circle(w.cx, w.cy, R), 3, 16, FIELD, 6 - k, true); }); });
      var host = top(), fill = path(host, 'M0 0', CORAL, q.h * 0.5), say = live(host, q.tx, q.ty, q.size, { bold: true });
      frames.push(function (t) {
        var s = wrap(t, T), v = ease((s + 0.6) / 4.6) - ease((s - 7) / 3) + ease((s - T + 0.6) / 4.6), amps = Math.round(50 * v) / 10, k = amps / 5; // zero reads zero, as in the lesson
        say(amps.toFixed(1) + ' A');
        fill.setAttribute('d', seg(q.x + 14, q.y, q.x + 14 + (q.w - 28) * k, q.y)); show(fill, k ? 1 : 0);
        [0, 1, 2].forEach(function (n) {
          var on = clamp(k * 3 - n);
          fade('ring' + n, on);
          rings.forEach(function (r, side) { r[n](t * 46 * (p.wires[side].out ? -1 : 1), on * (p.wires[side].out ? -1 : 1)); });
        });
        fade('mark', clamp(k * 5));
      });
    }

    /* ---------- 3. current up, then reversed. The same right hand turns over ---------- */
    function handSketch() {
      var o = p.grip, T = 12, g = under('hand');
      hide('heads');
      var rod = runners(g, [[o.cx, o.low - 8], [o.cx, o.top + 8]], 9, 13, AMPS, 5);
      var loops = o.rings.map(function (y) { return runners(g, arc(o.cx, y, o.rx, o.ry, Math.PI, -Math.PI), 3, 16, FIELD, 6); }); // front half, left to right
      frames.push(function (t) {
        var s = wrap(t, T), v = current(s, T), turned = v < 0;
        var run = travel(t, T) * 44;
        rod(run, v); loops.forEach(function (f) { f(run, v); });
        turn('hand', turned ? 180 : 0, o.cx, o.cy); fade('hand', clamp(Math.abs(v) * 1.6 - 0.3));
        turn('way', turned ? 180 : 0, p.way[0], p.way[1]); fade('way', Math.abs(v));
      });
    }

    /* ---------- 4. reverse the current and every direction swaps ---------- */
    function coilSketch() {
      var T = 12, c = p.core, g = after('inner'), host = after('poles');
      ['heads', 'inner', 'poles', 'marks', 'spin', 'faces', 'words'].forEach(hide);
      var flux = p.flux.map(function (l) { return runners(g, l, 3, 14, FIELD, 4); });
      flux.push(runners(g, [[c.cx - c.hw * 0.64, c.cy], [c.cx + c.hw * 0.64, c.cy]], 4, 14, FIELD, 5));
      var signs = p.turnsAt.map(function (q) { var f = sign(after('marks'), q[2]); return function (v) { f(q[0], q[1], v * q[3]); }; });
      function letter(name, x, y, size) { return ['N', 'S'].map(function (ch) { var b = group(host); live(b, x, y, size, { align: 'centre', bold: true, color: ch === 'N' ? CORAL : BLUE })(ch); return b; }); }
      var letters = [[letter('A', c.cx + c.hw * 0.84, c.cy + c.size * 0.46, c.size), 1], [letter('B', c.cx - c.hw * 0.84, c.cy + c.size * 0.46, c.size), -1]];
      host = top();
      var rims = p.ends.map(function (e, n) {
        letters.push([letter('', e[0], e[1] + 18, 40), n ? -1 : 1]);
        return runners(host, circle(e[0], e[1], e[2]), 4, 17, INK, 5, true);
      });
      var words = p.ends.map(function (e) { return live(host, e[0], e[1] + e[2] + 40, p.wordSize, { align: 'centre' }); });
      frames.push(function (t) {
        var v = current(wrap(t, T), T), run = travel(t, T);
        flux.forEach(function (f) { f(run * 34, v); });
        signs.forEach(function (f) { f(v); });
        letters.forEach(function (l) { show(l[0][0], v * l[1] * 1.6); show(l[0][1], -v * l[1] * 1.6); });
        rims.forEach(function (f, n) { f(run * 40 * (n ? 1 : -1), v * (n ? 1 : -1)); }); // End A anticlockwise while the current is forward
        words.forEach(function (say, n) { say(v === 0 ? 'No current' : (v > 0) === (n === 0) ? 'Anticlockwise' : 'Clockwise'); });
      });
    }

    /* ---------- 5. wind on five more loops at the same current ---------- */
    function mmfSketch() {
      var T = 13, b = p.two, host = top(), extra = [5, 6, 7, 8, 9];
      ['two', 'twoText', 'count'].forEach(hide);
      var strip = path(host, 'M0 0', FIELD, 16), say = live(host, b.tx, b.ty, b.size, { bold: true }), turns = live(host, p.count[0], p.count[1], p.count[2], { bold: true });
      var lit = [].concat(p.parts.loops, extra.map(function (n) { return p.parts['loop' + n][0]; })).map(function (i) { return flow(host, data[i].d, GOLD, 4, 30); });
      frames.push(function (t) {
        var s = wrap(t, T), loops = 5 + clamp((s - 0.4) / 7) * 5 * (s < 12 ? 1 : 0), whole = Math.floor(loops + 1e-9), n = whole * PER_LOOP, F = n * I;
        extra.forEach(function (k) { fade('loop' + k, clamp((loops - k) * 3)); });
        lit.forEach(function (el, k) { show(el, k < 10 ? 1 : clamp((loops - (k - 5)) * 3)); });
        turns(n + ' turns'); say(F + ' At');
        strip.setAttribute('d', seg(b.x, b.y, b.x + b.w * F / (2 * MMF), b.y));
      });
    }

    /* ---------- 6. DC on: poles, pull, contacts close. DC off: all let go ---------- */
    function jobSketch() {
      var o = p.job, T = 10, coilRun = after('turnHeads'), low = under('mover');
      hide('turnHeads');
      var turns = p.turnY.map(function (y) { return runners(coilRun, [[o.cx - 74, y + 5], [o.cx + 74, y - 5]], 3, 11, INK, 4); });
      var y = o.y - 151 + TRAVEL, glow = [path(after('mover'), 'M0 0', GOLD, 4)], heads = runners(top(), [[o.cx - 206, o.y - 112], [o.cx - 160, o.y - 112]], 2, 9, INK, 4), last = runners(top(), [[o.cx + 160, o.y - 112], [o.cx + 206, o.y - 112]], 2, 9, INK, 4);
      var pull = [-1, 1].map(function (s) { var k = group(low); path(k, seg(o.cx + s * 62, o.y - 60, o.cx + s * 62, o.y - 22) + 'M' + n1(o.cx + s * 62 - 9) + ' ' + n1(o.y - 33) + 'L' + n1(o.cx + s * 62) + ' ' + n1(o.y - 22) + 'L' + n1(o.cx + s * 62 + 9) + ' ' + n1(o.y - 33), CORAL, 6); return k; });
      frames.push(function (t) {
        var s = wrap(t, T), on = ease((s - 0.1) / 0.9) - ease((s - 6.5) / 0.6), down = ease((s - 1) / 0.45) - ease((s - 7) / 0.5), made = down === 1 ? 1 : 0;
        turns.forEach(function (f) { f(t * 40, on); });
        fade('poles', on);
        move('mover', 'translate(0 ' + n2(down * TRAVEL) + ')');
        pull.forEach(function (el) { show(el, on * (1 - down)); });
        glow[0].setAttribute('d', seg(o.cx - 160, y, o.cx + 160, y)); show(glow[0], made);
        heads(t * 40, made); last(t * 40, made);
      });
    }

    var SKETCHES = [linesSketch, conductorSketch, handSketch, coilSketch, mmfSketch, jobSketch];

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
    try { SKETCHES[index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets ----------
     Points 1, 2, 3 and 6 open their own machine in rigs/coil.js: magnets, conductors, right hand and contactor. Points 4 and 5 open the coil.
     Every one sets all lesson settings, so nothing is left over from earlier work. None uses a practice answer. */
  var POINTS = [
    { scene: 'magnets', turns: 250, amps: 2, angle: 0, trace: 20, playing: true },     // side on, N at the right as drawn, compass on an outside line
    { scene: 'conductor', turns: 250, amps: 5, angle: 60, trace: 20, playing: true },  // full current, strongest field, cut ends towards you
    { scene: 'conductor', turns: 250, amps: 2, angle: 30, trace: 20, playing: true },  // thumb up with the current
    { scene: 'coil', turns: 250, amps: 2, angle: 90, trace: 0, playing: false },       // facing End A: anticlockwise, north
    { scene: 'coil', turns: 500, amps: 2, angle: 30, trace: 20, playing: true },       // 500 x 2 = 1000 At
    { scene: 'coil', turns: 250, amps: 2, angle: 330, trace: 20, playing: true }       // nearly front on, so the contacts are seen closing
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('EM-01 preset point must be 1 to ' + POINTS.length);
    return { scene: q.scene, magnets: 'unlike', turns: q.turns, amps: q.amps, dir: 1, angle: q.angle, trace: q.trace, grip: true, playing: q.playing };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['em-01'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
