/* ENG-EMT-001 · Studio v1 rollout · boards/mch-03.js · LESSON-MCH-03
   Wound-rotor induction motors. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['mch-03'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. Supply values come from ECD.course.countries.AU.
   Curve values use the same simplified model as labs/mch-03.js: 6 poles, 4% full-load slip, peak 2.5 times full load. Not design data. */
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
    '?': [50, '5,18 20,1 42,10 42,32 25,52 24,72|24,93 26,99'],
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

  /* ---------- lesson numbers. Same relations as labs/mch-03.js, for a 6-pole motor ---------- */
  var ROTOR = COPPER, PALE_ROTOR = '#ffd3a6', PAINT = '#ffb000', TINT = [INK, GREEN, BLUE, CORAL];
  var POLES = 6, FULL = 0.04, PEAK = 2.5, BASE = FULL / (PEAK - Math.sqrt(PEAK * PEAK - 1));
  var ADDED = [0, 1, 2, 4], NAMES = ['Shorted', '1 in', '2 in', '3 in']; // outside resistance, times the rotor winding's own
  function supply() {
    var ecd = typeof window !== 'undefined' && window.ECD, au = ecd && ecd.course && ecd.course.countries && ecd.course.countries.AU || {};
    return { line: au.lineVolts || 400, phase: au.phaseVolts || 230, hertz: au.hertz || 50, siteLine: au.siteLineVolts || 415, sitePhase: au.sitePhaseVolts || 240 };
  }
  function fieldSpeed() { return 120 * supply().hertz / POLES; }
  function slipPeak(added) { return BASE * (1 + added); }
  function torqueAt(slip, added) { var k = slipPeak(added); return slip <= 0 ? 0 : 2 * PEAK / (slip / k + k / slip); }
  function currentAt(slip, added) { return slip / Math.hypot(slip, slipPeak(added)) / (FULL / Math.hypot(FULL, BASE)); }
  function settle(added) { return slipPeak(added) * (PEAK - Math.sqrt(PEAK * PEAK - 1)); } // steady slip at full load
  function changeSlip(step) { return Math.sqrt(slipPeak(ADDED[step]) * slipPeak(ADDED[step - 1])); } // where this step is cut out
  function autoStep(slip) { for (var i = 3; i > 0; i--) if (slip > changeSlip(i)) return i; return 0; }
  function whole(v) { return String(Math.round(v)); }
  function dashes(p, x1, y1, x2, y2, n, color, width) {
    for (var i = 0; i < n; i++) { var a = (i + 0.15) / n, b = (i + 0.7) / n; p.line(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a, x1 + (x2 - x1) * b, y1 + (y2 - y1) * b, color, width); }
  }

  /* ---------- 1. cage rotor or wound rotor ---------- */
  function drumLines(p, x1, x2, y, H, n, color, width) { // lines on the near side of a turning drum
    for (var i = 0; i < n; i++) { var a = i * 2 * Math.PI / n + 0.2; if (Math.cos(a) > 0.1) p.line(x1, y + H * Math.sin(a), x2, y + H * Math.sin(a), color, width); }
  }
  function cageRotor(p, x, y, L, H) {
    p.box(x - 48, y - 11, L + 96, 22, INK, 4, STEEL2, 3);
    p.box(x, y - H, L, H * 2, INK, 5, STEEL, 5);
    p.part('cageBars', function () { drumLines(p, x + 18, x + L - 18, y, H * 0.92, 12, COPPER, 7); });
    p.box(x - 8, y - H - 4, 24, H * 2 + 8, INK, 5, HI.yellow, 5); p.box(x + L - 16, y - H - 4, 24, H * 2 + 8, INK, 5, HI.yellow, 5);
    p.cage = { x1: x + 22, x2: x + L - 22, y: y, H: H * 0.92 };
  }
  function woundRotor(p, x, y, L, H, end, rings, size) {
    p.box(x - 40, y - 11, end - x + 40, 22, INK, 4, STEEL2, 3);
    p.oval(x + 4, y, 24, H * 0.8, INK, 4, PALE_ROTOR); p.oval(x + L - 4, y, 24, H * 0.8, INK, 4, PALE_ROTOR);
    p.box(x, y - H, L, H * 2, INK, 5, STEEL, 5);
    p.part('slots', function () { drumLines(p, x + 14, x + L - 14, y, H * 0.92, 12, COPPER, 5); });
    p.rings = [];
    rings.forEach(function (at, i) {
      var h = H * 0.62, top = y - h;
      p.box(at - 12, top, 24, h * 2, INK, 4, HI.yellow, 3);
      p.part('ringMarks', function () { p.line(at - 7, y + h * 0.3, at + 7, y + h * 0.3, INK, 4); });
      p.box(at - 10, top - 28, 20, 25, INK, 4, '#8a929c', 3);
      p.line(at, top - 29, at, top - 78, TINT[i + 1], 5);
      p.rings.push({ x: at, y: y, h: h, top: top - 29 });
    });
    p.wound = { x1: x + 16, x2: x + L - 16, y: y, H: H * 0.92 };
    p.text('Slip rings', rings[1], y + H * 0.62 + size * 1.35, size, { align: 'centre', bold: true });
    p.text('Brushes', rings[2] + 24, y - H * 0.62 - 12, size, { bold: true });
  }
  function kinds(p, tall) {
    var v = supply(), nominal = 'Nominal ' + v.phase + '/' + v.line + ' V, ' + v.hertz + ' Hz', site = v.sitePhase + '/' + v.siteLine + ' V very standard on site';
    if (tall) {
      p.title(['Cage rotor or', 'wound rotor?'], 34, 60, 40, ROTOR);
      cageRotor(p, 84, 214, 200, 50);
      p.text('Cage rotor', 364, 176, 30, { bold: true, swipe: HI.blue }); p.text('Bars joined', 364, 218, 26); p.text('by end rings', 364, 252, 26);
      woundRotor(p, 72, 390, 186, 58, 560, [330, 390, 450], 25);
      p.text('Wound rotor', 34, 508, 30, { bold: true, swipe: HI.yellow });
      p.text('Three-phase winding', 34, 550, 26); p.text('Its ends go to 3 slip rings', 34, 588, 26);
      p.text('Clue outside: rings and brushes', 300, 642, 28, { align: 'centre', swipe: HI.green });
      p.text(nominal, 300, 692, 26, { align: 'centre' }); p.text(site, 300, 728, 24, { align: 'centre' });
      p.text('Standard: AS/NZS TBC', 34, 770, 23, { color: GREY }); p.text('Standard: IEC TBC', 344, 770, 23, { color: GREY });
      return;
    }
    p.title(['Cage rotor or wound rotor?'], 50, 74, 46, ROTOR);
    cageRotor(p, 116, 236, 280, 72);
    p.text('Cage rotor', 60, 376, 34, { bold: true, swipe: HI.blue }); p.text('Bars joined by end rings', 60, 420, 27); p.text('Its resistance is fixed', 60, 456, 27);
    woundRotor(p, 610, 236, 230, 76, 1140, [910, 975, 1040], 27);
    p.text('Wound rotor', 580, 376, 34, { bold: true, swipe: HI.yellow }); p.text('Three-phase winding', 580, 420, 27); p.text('Ends go to 3 slip rings', 580, 456, 27);
    p.text('Clue: rings and brushes', 60, 520, 28, { swipe: HI.green });
    p.text(nominal, 660, 516, 26); p.text(site, 660, 552, 24);
    p.text('Standard: AS/NZS TBC', 60, 578, 23, { color: GREY }); p.text('Standard: IEC TBC', 350, 578, 23, { color: GREY });
  }

  /* ---------- 2. the rotor circuit through the rings to the resistors ---------- */
  function coil(p, x1, y1, x2, y2, color, n, amp, width) {
    var len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, lead = len * 0.14, step = (len - lead * 2) / n, pts = [[x1, y1]], i, j, u, v;
    for (i = 0; i < n; i++) for (j = i ? 1 : 0; j <= 4; j++) { u = lead + step * (i + j / 4); v = amp * Math.sin(Math.PI * j / 4); pts.push([x1 + ux * u + uy * v, y1 + uy * u - ux * v, j % 4 === 0]); }
    pts.push([x2, y2]);
    return p.path(pts, color, width);
  }
  function circuit(p, o) {
    var i, j, a, end, t = o.taps, half = o.half;
    p.oval(o.cx, o.cy, o.R, o.R, INK, 5, STEEL);
    for (i = 0; i < 3; i++) {
      a = (-90 + i * 120) * Math.PI / 180; end = [o.cx + Math.cos(a) * o.R * 0.72, o.cy + Math.sin(a) * o.R * 0.72];
      coil(p, o.cx, o.cy, end[0], end[1], ROTOR, 3, o.R * 0.13, 4);
      p.path([[end, [o.cx + o.R * 0.7, o.ys[0]], [o.ring - 14, o.ys[0]]], [end, [o.cx + o.R * 0.8, o.ys[1] + 5], [o.ring - 14, o.ys[1]]], [end, [o.cx - o.R * 0.1, o.cy + o.R * 0.84], [o.cx + o.R * 0.7, o.ys[2]], [o.ring - 14, o.ys[2]]]][i], ROTOR, 4);
    }
    o.ys.forEach(function (y) { p.oval(o.ring, y, 13, 25, INK, 4, HI.yellow); p.box(o.ring + 14, y - 11, 24, 22, INK, 4, '#8a929c', 3); p.line(o.ring + 39, y, t[3], y, INK, 4); });
    p.boxes = [];
    for (j = 0; j < 3; j++) for (i = 0; i < 3; i++) {
      var pad = (t[j + 1] - t[j]) * (j === 2 ? 0.14 : 0.22), q = { x: t[j] + pad, y: o.ys[i] - half, w: t[j + 1] - t[j] - pad * 2, h: half * 2, j: j };
      p.box(q.x, q.y, q.w, q.h, INK, 4, PALE_ROTOR, 3); p.boxes.push(q);
    }
    p.line(t[3], o.ys[0], t[3], o.ys[2], INK, 6);
    for (j = 0; j < 3; j++) for (i = 0; i < 2; i++) { // open contacts
      var top = o.ys[i], gap = o.ys[i + 1] - top;
      p.path([[t[j], top], [t[j], top + gap * 0.3, true], [t[j] + gap * 0.2, top + gap * 0.62]], GREEN, 4); p.line(t[j], top + gap * 0.7, t[j], top + gap, GREEN, 4);
    }
    NAMES.forEach(function (s, n) { p.part('tap' + n, function () { p.text(s, t[n], o.ys[0] - o.lift, o.size, { align: 'centre', bold: true, color: GREEN }); }); });
    ['1\u00d7', '1\u00d7', '2\u00d7'].forEach(function (s, n) { p.text(s, (t[n] + t[n + 1]) / 2, o.ys[2] + half + o.size * 1.25, o.size, { align: 'centre' }); });
    p.circuit = o;
  }
  function rotorCircuit(p, tall) {
    if (tall) {
      p.title(['The rotor circuit'], 34, 66, 44, ROTOR);
      p.text('Rotor winding', 26, 172, 24, { bold: true });
      circuit(p, { cx: 98, cy: 280, R: 78, ring: 212, ys: [212, 280, 348], taps: [280, 362, 444, 556], half: 13, size: 23, lift: 38 });
      p.text('Slip rings', 150, 408, 24, { bold: true }); p.text('and brushes', 150, 440, 24, { bold: true });
      p.text('Turning: winding and slip rings', 34, 502, 27, { swipe: PALE_ROTOR });
      p.text('Still: brushes and resistors', 34, 550, 27, { swipe: HI.blue });
      p.text('Supply feeds the stator only', 34, 598, 27);
      p.text('Green contacts cut the steps out', 34, 646, 27, { color: GREEN });
      p.text('1\u00d7 = rotor winding resistance', 34, 694, 26);
      p.text('Rings and resistors can be live', 300, 744, 26, { align: 'centre', color: CORAL, bold: true }); p.text('and hot', 300, 780, 26, { align: 'centre', color: CORAL, bold: true });
      return;
    }
    p.title(['The rotor circuit'], 50, 74, 46, ROTOR);
    p.text('Rotor winding', 46, 154, 26, { bold: true });
    circuit(p, { cx: 156, cy: 280, R: 106, ring: 340, ys: [196, 280, 364], taps: [450, 620, 790, 1110], half: 17, size: 26, lift: 40 });
    p.text('Slip rings and brushes', 210, 436, 26, { bold: true });
    p.text('1\u00d7 = rotor winding', 700, 454, 25);
    p.text('Turning: winding and slip rings', 60, 496, 27, { swipe: PALE_ROTOR }); p.text('Still: brushes and resistors', 700, 500, 27, { swipe: HI.blue });
    p.text('Supply feeds the stator only', 60, 542, 27); p.text('Contacts cut steps out', 700, 546, 27, { color: GREEN });
    p.text('Rings and resistors can be live and hot', 600, 582, 26, { align: 'centre', color: CORAL, bold: true });
  }

  /* ---------- 3. starting torque and starting current, step by step ---------- */
  function startBars(p, o) {
    var i, y, w;
    p.text('Starting torque', o.x1, o.y - o.step * 0.9, o.size, { bold: true, color: BLUE }); p.text(o.short ? 'Rotor current' : 'Rotor current', o.x2, o.y - o.step * 0.9, o.size, { bold: true, color: CORAL });
    p.rows = [];
    for (i = 0; i < 4; i++) {
      y = o.y + o.step * i; var T = torqueAt(1, ADDED[i]), I = currentAt(1, ADDED[i]);
      p.text(NAMES[i], o.x1 - 14, y + o.size * 0.46, o.size, { align: 'right', bold: true });
      p.part('torque' + i, function () { p.box(o.x1, y - o.h / 2, T * o.k1, o.h, BLUE, 4, HI.blue, 3); });
      p.text(T.toFixed(2), o.x1 + Math.max(T, T < 1 ? 1 : 0) * o.k1 + 12, y + o.size * 0.46, o.size);
      w = I * o.k2;
      p.part('amps' + i, function () { p.box(o.x2, y - o.h / 2, w, o.h, CORAL, 4, HI.coral, 3); });
      p.text(I.toFixed(2), o.x2 + w + 12, y + o.size * 0.46, o.size);
      p.rows.push({ y: y, t: T * o.k1, i: w, torque: T });
    }
    p.part('needed', function () { dashes(p, o.x1 + o.k1, o.y - o.step * 0.55, o.x1 + o.k1, o.y + o.step * 3.5, 7, INK, 4); });
    p.text('Load 1\u00d7', o.x1 + o.k1, o.y + o.step * 3.5 + o.size * 1.15, o.size, { align: 'centre' });
    p.bar = o;
  }
  function pulley(p, x, y, R) {
    p.oval(x, y, R, R, INK, 5, STEEL); p.oval(x, y, R * 0.78, R * 0.78, INK, 4, HI.yellow);
    p.part('spokes', function () { for (var i = 0; i < 3; i++) { var a = i * Math.PI / 3 + 0.3; p.line(x - Math.cos(a) * R * 0.7, y - Math.sin(a) * R * 0.7, x + Math.cos(a) * R * 0.7, y + Math.sin(a) * R * 0.7, INK, 5); } });
    p.oval(x, y, R * 0.2, R * 0.2, INK, 4, STEEL2); p.wheel = { x: x, y: y, R: R };
  }
  function starting(p, tall) {
    var hz = supply().hertz;
    if (tall) {
      p.title(['More resistance,', 'more pull at the start'], 34, 60, 40, BLUE);
      startBars(p, { x1: 130, x2: 372, y: 222, step: 50, h: 30, k1: 58, k2: 28, size: 23, short: true });
      pulley(p, 94, 516, 52);
      p.part('stuck', function () { p.text('Shorted: too weak, stuck', 170, 498, 27, { color: CORAL, bold: true }); });
      p.part('starts', function () { p.text('Resistance in: it starts', 170, 546, 27, { color: GREEN, bold: true }); });
      p.text('At standstill the rotor sees ' + hz + ' Hz', 34, 614, 26);
      p.text('Resistance cuts the current and', 34, 656, 26, { swipe: HI.yellow }); p.text('lets more of it make torque', 34, 694, 26, { swipe: HI.yellow });
      p.text('\u00d7 full load. Teaching model', 300, 762, 23, { align: 'centre' });
      return;
    }
    p.title(['More resistance, more pull at the start'], 50, 74, 46, BLUE);
    startBars(p, { x1: 170, x2: 590, y: 200, step: 56, h: 36, k1: 116, k2: 54, size: 26 });
    pulley(p, 1072, 214, 66);
    p.part('stuck', function () { p.text('Shorted: stuck', 1072, 326, 26, { align: 'centre', color: CORAL, bold: true }); });
    p.part('starts', function () { p.text('Steps in: starts', 1072, 370, 26, { align: 'centre', color: GREEN, bold: true }); });
    p.text('At standstill the rotor sees ' + hz + ' Hz: high reactance', 60, 476, 27);
    p.text('Resistance cuts the current and lets more make torque', 60, 526, 27, { swipe: HI.yellow });
    p.text('\u00d7 full load. Teaching model', 600, 580, 23, { align: 'centre' });
  }

  /* ---------- 4 and 5. speed-torque axes and curves ---------- */
  function axes(p, x, y, w, unit, size) {
    p.arrow([[x, y], [x, y - unit * 2.85]], INK, 5, 16); p.arrow([[x, y], [x + w + 36, y]], INK, 5, 16);
    [1, 2].forEach(function (i) { p.line(x - 8, y - unit * i, x + 8, y - unit * i, INK, 4); p.text(i + '\u00d7', x - 14, y - unit * i + size * 0.46, size, { align: 'right' }); });
    p.line(x + w, y - 8, x + w, y + 8, INK, 4);
    p.text('0', x, y + size * 1.5, size, { align: 'centre' }); p.text(whole(fieldSpeed()) + ' rpm', x + w, y + size * 1.5, size, { align: 'centre' });
    p.text('Speed', x + w * 0.42, y + size * 1.5, size, { align: 'centre', bold: true });
    p.axes = { x: x, y: y, w: w, unit: unit };
  }
  function curvePoints(q, of, from, to, n) {
    var out = [];
    for (var i = 0; i <= n; i++) { var u = i / n, s = from + (to - from) * (1 - (1 - u) * (1 - u)); out.push([q.x + q.w * (1 - s), q.y - q.unit * torqueAt(s, of(s))]); }
    return out;
  }
  function family(p, tall) {
    var plot = function (x, y, w, unit, size) {
      axes(p, x, y, w, unit, size);
      p.text('Torque', x + 18, y - unit * 2.74, size, { bold: true });
      dashes(p, x, y - unit, x + w, y - unit, 9, GREY, 3);
      for (var i = 0; i < 4; i++) (function (i) {
        p.part('curves', function () { p.path(curvePoints(p.axes, function () { return ADDED[i]; }, 1, 0, 30), TINT[i], 5); });
        p.part('peaks', function () { p.oval(x + w * (1 - slipPeak(ADDED[i])), y - unit * PEAK, 7, 7, TINT[i], 4, PAPER); });
        p.text(NAMES[i], i === 3 ? x + w * 0.65 : x + 12, i === 3 ? y - unit * 0.6 : y - unit * torqueAt(1, ADDED[i]) + size * 1.2, size, { color: TINT[i], bold: true });
      }(i));
    };
    var speeds = function (x1, x2, y, step, size) {
      p.rows = [];
      for (var i = 0; i < 4; i++) (function (i) {
        p.part('speed' + i, function () { p.text(NAMES[i], x1, y + step * i, size, { color: TINT[i], bold: true }); p.text(whole(fieldSpeed() * (1 - settle(ADDED[i]))) + ' rpm', x2, y + step * i, size); });
      }(i));
    };
    if (tall) {
      p.title(['Same peak,', 'moved towards standstill'], 34, 58, 38, BLUE);
      plot(74, 454, 440, 100, 23);
      p.text('Resistance slides the peak to the left', 300, 530, 26, { align: 'centre', swipe: HI.yellow });
      p.text('The peak stays 2.5\u00d7 full load', 300, 572, 26, { align: 'centre' });
      p.text('Speed at full load:', 34, 620, 26, { bold: true });
      speeds(300, 434, 620, 36, 25);
      p.text('Leave a step in:', 34, 660, 25); p.text('slower, and the', 34, 694, 25); p.text('resistors stay hot', 34, 728, 25);
      p.text('Simplified teaching model', 300, 778, 23, { align: 'centre' });
      return;
    }
    p.title(['Same peak, moved towards standstill'], 50, 72, 44, BLUE);
    plot(100, 486, 600, 126, 25);
    p.text('Resistance slides', 800, 158, 29, { swipe: HI.yellow }); p.text('the peak to the left', 800, 198, 29, { swipe: HI.yellow });
    p.text('It stays 2.5\u00d7 full load', 800, 240, 27);
    p.text('Speed at full load:', 800, 302, 28, { bold: true });
    speeds(800, 960, 344, 38, 27);
    p.text('Step left in: slower,', 800, 514, 27); p.text('resistors stay hot', 800, 550, 27);
    p.text('Teaching model', 400, 576, 24, { align: 'centre' });
  }

  function conveyor(p, x, y, w, k) { // x, y is the motor and drive roller centre
    var R = 34 * k, M = 62 * k, b = 50 * k, i;
    p.poly([[x - M * 0.7, y + M * 0.6], [x - M * 0.95, y + M * 1.2], [x + M * 0.95, y + M * 1.2], [x + M * 0.7, y + M * 0.6]], INK, 4, STEEL2);
    p.oval(x, y, M, M, INK, 5, STEEL);
    [x, x + w].forEach(function (cx, n) {
      p.oval(cx, y, R, R, INK, 5, HI.yellow);
      p.part('roller' + n, function () { for (i = 0; i < 3; i++) { var a = i * Math.PI / 3 + 0.3; p.line(cx - Math.cos(a) * R * 0.75, y - Math.sin(a) * R * 0.75, cx + Math.cos(a) * R * 0.75, y + Math.sin(a) * R * 0.75, INK, 4); } });
    });
    p.part('belt', function () { p.line(x, y - R - 3, x + w, y - R - 3, INK, 7); p.line(x + w, y + R + 3, x, y + R + 3, INK, 7); });
    [0.2, 0.62].forEach(function (u) {
      var at = x + w * u;
      p.part('rocks', function () { p.poly([[at - b * 0.5, y - R - 8], [at - b * 0.42, y - R - 8 - b * 0.6], [at - b * 0.05, y - R - 8 - b * 0.9], [at + b * 0.4, y - R - 8 - b * 0.62], [at + b * 0.5, y - R - 8]], INK, 4, '#c9bda9'); });
    });
    p.conveyor = { x: x, y: y, w: w, R: R, b: b };
  }
  function cutOut(p, tall) {
    var plot = function (x, y, w, unit, size) {
      axes(p, x, y, w, unit, size);
      p.text('Torque', x + 18, y - unit * 2.74, size, { bold: true });
      dashes(p, x, y - unit, x + w, y - unit, 9, CORAL, 3); p.text('Load', x + 14, y - unit + size * 1.15, size, { color: CORAL });
      p.part('path', function () { p.path(curvePoints(p.axes, function (s) { return ADDED[autoStep(s)]; }, 1, FULL, 90), BLUE, 6); });
      [3, 2, 1].forEach(function (i) { var s = changeSlip(i); p.oval(x + w * (1 - s), y - unit * torqueAt(s, ADDED[i]), 7, 7, INK, 4, HI.yellow); });
    };
    var lamps = function (x, y, w, h, gap, size) {
      p.lamps = [];
      [3, 2, 1, 0].forEach(function (i, n) {
        var at = x + n * (w + gap);
        p.box(at, y, w, h, INK, 4, PAPER, 6); p.lamps[i] = { x: at, y: y, w: w, h: h };
        p.part('lamp' + i, function () { p.text(NAMES[i], at + w / 2, y + h * 0.5 + size * 0.46, size, { align: 'centre', bold: true }); });
        p.text(n ? 'from ' + whole(fieldSpeed() * (1 - changeSlip(i + 1))) : 'from 0', at + w / 2, y + h + size * 1.2, size - 1, { align: 'centre' });
      });
    };
    if (tall) {
      p.title(['Cut the steps out', 'as it speeds up'], 34, 60, 40, GREEN);
      conveyor(p, 106, 222, 390, 0.86); p.text('Conveyor or crusher', 314, 230, 24, { align: 'centre', bold: true });
      lamps(26, 300, 127, 44, 14, 24);
      plot(74, 620, 440, 72, 24);
      p.text('Shorted at speed: low slip, less heat', 300, 702, 26, { align: 'centre', swipe: HI.green });
      p.text('Isolate, lock off, prove dead', 300, 746, 26, { align: 'centre', color: CORAL, bold: true }); p.text('on the stator and the rotor', 300, 780, 26, { align: 'centre', color: CORAL, bold: true });
      return;
    }
    p.title(['Cut the steps out as it speeds up'], 50, 74, 46, GREEN);
    plot(94, 462, 470, 116, 25);
    conveyor(p, 740, 206, 370, 0.95);
    lamps(660, 306, 118, 50, 12, 25);
    p.text('Speeds in rpm, teaching model', 920, 424, 24, { align: 'centre' });
    p.text('Shorted at speed:', 680, 470, 28, { swipe: HI.green }); p.text('low slip, less heat', 680, 510, 28, { swipe: HI.green });
    p.text('Conveyor or crusher', 938, 214, 25, { align: 'centre', bold: true });
    p.text('Isolate, lock off, prove dead on the stator and the rotor', 600, 570, 27, { align: 'centre', color: CORAL, bold: true });
  }

  /* ---------- 6. rotor frequency falls in a straight line as speed rises ---------- */
  function example(p, tall) {
    var hz = supply().hertz, ns = fieldSpeed(), n = ns * (1 - FULL);
    var graph = function (x, y, w, h, size) {
      p.arrow([[x, y], [x, y - h - 34]], INK, 5, 16); p.arrow([[x, y], [x + w + 36, y]], INK, 5, 16);
      p.text(hz + ' Hz', x - 12, y - h + size * 0.46, size, { align: 'right' }); p.text('0', x - 12, y + size * 0.4, size, { align: 'right' });
      p.text('Standstill', x, y + size * 1.5, size); p.text(whole(ns) + ' rpm', x + w, y + size * 1.5, size, { align: 'centre' });
      p.text('Rotor frequency', x + 22, y - h - 14, size, { bold: true, color: ROTOR });
      p.part('slope', function () { p.line(x, y - h, x + w, y, ROTOR, 6); });
      p.oval(x, y - h, 9, 9, INK, 4, HI.yellow); p.oval(x + w * (1 - FULL), y - h * FULL, 9, 9, INK, 4, HI.green);
      p.text(whole(FULL * hz) + ' Hz', x + w * (1 - FULL) + 4, y - h * FULL - 24, size, { bold: true });
      p.graph = { x: x, y: y, w: w, h: h };
    };
    var steps = function (x, y, step, size, small) {
      p.steps = [];
      [['Field speed', 'N_s = 120 \u00d7 ' + hz + ' \u00f7 6 = ' + whole(ns) + ' rpm'], ['At standstill, slip = 1', 'f_r = 1 \u00d7 ' + hz + ' = ' + hz + ' Hz'],
        ['Slip when running', 's = (' + whole(ns) + ' \u2212 ' + whole(n) + ') \u00f7 ' + whole(ns) + ' = 4%'], ['Rotor frequency when running', 'f_r = 0.04 \u00d7 ' + hz + ' = ' + whole(FULL * hz) + ' Hz']].forEach(function (s, i) {
        var at = y + step * i;
        p.text(s[0], x, at - size * 1.35, small, { color: BLUE });
        p.part('step' + i, function () { p.text(s[1], x, at, size, { bold: i === 3 }); });
        p.steps.push({ x: x - 14, y: at - size * 0.38, w: measure(s[1], size) + 28, h: size * 1.3 });
      });
    };
    var plate = '6 poles, ' + hz + ' Hz, ' + whole(n) + ' rpm';
    if (tall) {
      p.title(['Worked example'], 34, 64, 44, CORAL);
      p.text(plate, 300, 136, 29, { align: 'centre', bold: true, swipe: HI.yellow });
      graph(106, 382, 390, 168, 24);
      steps(44, 490, 80, 30, 23);
      p.text('Illustrative example only', 300, 782, 23, { align: 'centre' });
      return;
    }
    p.title(['Worked example'], 50, 74, 46, CORAL);
    p.text(plate, 610, 78, 31, { bold: true, swipe: HI.yellow });
    graph(130, 494, 370, 300, 26);
    steps(620, 184, 102, 33, 25);
    p.text('Illustrative example only', 620, 566, 24);
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: kinds, title: 'Cage Rotor or Wound Rotor?', about: function () { var v = supply(); return 'Two rotors from the side. A cage rotor has bars joined by an end ring at each end, and nothing outside can change its resistance. A wound rotor has a three-phase winding. Its three ends go to three slip rings on the shaft, and a brush rests on each ring. From outside, slip rings and brushes are the clue to a wound-rotor motor. The nominal supply is ' + v.phase + '/' + v.line + ' V at ' + v.hertz + ' Hz, and ' + v.sitePhase + '/' + v.siteLine + ' V is still very standard on site. AS/NZS and IEC references are separate and to be confirmed.'; } },
    { draw: rotorCircuit, title: 'The Rotor Circuit', about: function () { return 'The star-connected rotor winding joins three slip rings. Brushes carry the current to three resistor legs outside the motor. The far ends of the legs are joined. Green contacts can join the legs earlier, which cuts steps out. The three sections are 1, 1 and 2 times the resistance of the rotor winding. The winding and rings turn. The brushes and resistors stay still. The supply feeds the stator only, but the rings and resistors can still be live, and hot.'; } },
    { draw: starting, title: 'More Resistance, More Pull at the Start', about: function () { return 'Bars at standstill, in multiples of full load. With the rings shorted, starting torque is ' + torqueAt(1, 0).toFixed(2) + ' and rotor current is ' + currentAt(1, 0).toFixed(2) + ', so the motor cannot start a full load. With 1, 2 and 3 steps in, torque is ' + [1, 2, 4].map(function (a) { return torqueAt(1, a).toFixed(2); }).join(', ') + ' and rotor current is ' + [1, 2, 4].map(function (a) { return currentAt(1, a).toFixed(2); }).join(', ') + '. At standstill the rotor sees ' + supply().hertz + ' Hz, so its reactance is high. Resistance limits the current and lets more of it make torque. Too much resistance would lower starting torque again. This is a simplified teaching model.'; } },
    { draw: family, title: 'Same Peak, Moved Towards Standstill', about: function () { return 'Four speed-torque curves for a 6-pole motor with a field speed of ' + whole(fieldSpeed()) + ' rpm. Every curve has the same peak, 2.5 times full-load torque. Added rotor resistance moves that peak towards standstill. At full load the speed is ' + ADDED.map(function (a, i) { return whole(fieldSpeed() * (1 - settle(a))) + ' rpm with ' + ['the rings shorted', '1 step in', '2 steps in', '3 steps in'][i]; }).join(', ') + '. A step left in makes the motor run slower and keeps the resistors hot. This is a simplified teaching model.'; } },
    { draw: cutOut, title: 'Cut the Steps Out as It Speeds Up', about: function () { return 'A wound-rotor motor suits a job such as a conveyor or crusher that needs high starting torque. Here it starts a loaded conveyor with all three resistance steps in. In this teaching model the steps are cut out at ' + [3, 2, 1].map(function (i) { return whole(fieldSpeed() * (1 - changeSlip(i))); }).join(', ') + ' rpm. Torque stays well above the load, then falls to match it at ' + whole(fieldSpeed() * (1 - FULL)) + ' rpm. With the rings shorted at speed, slip is low and less heat is wasted. Before any work, isolate, lock off and prove dead on both the stator and rotor circuits.'; } },
    { draw: example, title: 'Worked Example: Rotor Frequency', about: function () { var hz = supply().hertz, ns = whole(fieldSpeed()), n = whole(fieldSpeed() * (1 - FULL)); return 'A 6-pole wound-rotor motor on ' + hz + ' Hz runs at ' + n + ' rpm. Field speed is 120 times ' + hz + ' divided by 6, which is ' + ns + ' rpm. At standstill slip is 1, so rotor frequency is ' + hz + ' Hz. Running slip is ' + ns + ' minus ' + n + ', divided by ' + ns + ', which is 4%. Running rotor frequency is 0.04 times ' + hz + ', which is ' + whole(FULL * hz) + ' Hz. The graph is a straight line from ' + hz + ' Hz at standstill to zero at field speed. Illustrative example only.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('MCH-03 board index must be 0 to ' + (BOARDS.length - 1));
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

    /* ---------- 1. both rotors turn, the brushes stay still ---------- */
    function kindsSketch() {
      function drum(name, q, width) {
        hide(name);
        var g = after(name), list = [];
        for (var i = 0; i < 12; i++) list.push(path(g, seg(q.x1, 0, q.x2, 0), COPPER, width));
        return function (a) { list.forEach(function (el, i) { var b = a + i * TAU / 12; place(el, 0, q.y + q.H * Math.sin(b)); show(el, Math.cos(b) * 4); }); };
      }
      var cage = drum('cageBars', p.cage, 7), wound = drum('slots', p.wound, 5);
      hide('ringMarks');
      var g = after('ringMarks'), marks = p.rings.map(function (q) { return path(g, seg(q.x - 7, 0, q.x + 7, 0), INK, 4); }), over1 = top();
      var dots = p.rings.map(function (q, i) { return dot(over1, 7, TINT[i + 1]); });
      frames.push(function (t) {
        var a = t * 1.5;
        cage(a); wound(a);
        marks.forEach(function (el, i) { var q = p.rings[i]; place(el, 0, q.y + q.h * 0.9 * Math.sin(a)); show(el, Math.cos(a) * 4); });
        dots.forEach(function (el, i) { place(el, p.rings[i].x, p.rings[i].top - 25 + 19 * Math.sin(t * 2.2 - i * TAU / 3)); }); // rotor current is AC, one third of a cycle apart
      });
    }

    /* ---------- 2. contacts close from the far end, so less resistance stays in the path ---------- */
    function circuitSketch() {
      var o = p.circuit, EACH = 3, T = EACH * 4, from = o.ring + 42;
      var labels = NAMES.map(function (s, n) { var w = measure(s, o.size) + 16, x = o.taps[n], y = o.ys[0] - o.lift - o.size * 0.42; return path(under('tap' + n), seg(x - w / 2 + 8, y, x + w / 2 - 8, y), HI.green, o.size); });
      var g = top(), heat = p.boxes.map(function (b) { return path(g, 'M' + n1(b.x + 6) + ' ' + n1(b.y + b.h / 2) + 'L' + n1(b.x + b.w - 6) + ' ' + n1(b.y + b.h / 2), CORAL, b.h - 9); });
      var joins = o.taps.map(function (x) { return path(g, seg(x, o.ys[0], x, o.ys[2]), GREEN, 8); });
      var dots = [];
      o.ys.forEach(function (y, i) { for (var k = 0; k < 7; k++) dots.push([dot(g, 6, BLUE), i, k]); });
      frames.push(function (t) {
        var u = wrap(t, T), n = Math.floor(u / EACH), step = 3 - n, s = u - n * EACH, on = ease(s / 0.3), end = o.taps[step];
        labels.forEach(function (el, i) { show(el, i === step ? on : 0); });
        joins.forEach(function (el, i) { show(el, i >= step ? (i === step ? on : 1) : 0); });
        heat.forEach(function (el, i) { show(el, p.boxes[i].j < step ? 0.34 + 0.1 * Math.sin(t * 4) : 0); });
        dots.forEach(function (d) {
          var gap = (o.taps[3] - from) / 6.5, x = from + gap * d[2] + gap * 0.42 * Math.sin(t * 3 - d[1] * TAU / 3);
          place(d[0], x, o.ys[d[1]]); show(d[0], Math.min((x - from + 4) / 8, (end - x + 2) / 8));
        });
      });
    }

    /* ---------- 3. each setting tries to start the same load from rest ---------- */
    function startSketch() {
      var o = p.bar, w = p.wheel, EACH = 3.2, T = EACH * 4, g = top(), swept = [], sum = 0;
      var bars = p.rows.map(function (q, i) { return [path(under('torque' + i), 'M0 0', HI.yellow, o.h + 16), path(g, 'M0 0', BLUE, 9), path(g, 'M0 0', CORAL, 9)]; });
      p.rows.forEach(function (q) { swept.push(sum); sum += Math.max(0, q.torque - 1) * 75 * EACH * EACH / 2; });
      frames.push(function (t) {
        var u = wrap(t, T), n = Math.floor(u / EACH), s = u - n * EACH, k = ease(s / 1.1), q = p.rows[n], pull = Math.max(0, q.torque - 1);
        bars.forEach(function (b, i) {
          var y = p.rows[i].y, off = i !== n;
          b[0].setAttribute('d', seg(o.x1 + o.h / 2, y, o.x1 + p.rows[i].t - o.h / 2, y)); show(b[0], off ? 0 : 0.8);
          b[1].setAttribute('d', seg(o.x1 + 6, y, o.x1 + 6 + (p.rows[i].t - 12) * k, y)); b[2].setAttribute('d', seg(o.x2 + 6, y, o.x2 + 6 + (p.rows[i].i - 12) * k, y));
          show(b[1], off ? 0 : 1); show(b[2], off ? 0 : 1);
        });
        // Stuck: it strains against the load and goes nowhere. Otherwise it speeds up with the spare torque.
        turn('spokes', wrap((Math.floor(t / T) * sum + swept[n]) + (pull ? pull * 75 * s * s / 2 : 1.6 * Math.sin(s * 20) * Math.min(1, s, (EACH - s) * 4)), 360), w.x, w.y);
        fade('stuck', pull ? 0.2 : 1); fade('starts', pull ? 1 : 0.2);
      });
    }

    /* ---------- 4. one curve slides between the four settings ---------- */
    function familySketch() {
      var q = p.axes, T = 16;
      fade('curves', 0.28);
      var g = top(), moving = path(g, 'M0 0', PAINT, 8), drop = path(g, 'M0 0', INK, 3), peak = dot(g, 11, CORAL, INK), load = dot(g, 11, PAINT, INK);
      drop.style.strokeDasharray = '2 9';
      function addedAt(t) { var s = wrap(t, T), i, up = 0; for (i = 0; i < 3; i++) up += (ADDED[i + 1] - ADDED[i]) * (ease((s - i * 2.4) / 1.4) - ease((s - 9.2 - (2 - i) * 2.2) / 1.4)); return up; }
      frames.push(function (t) {
        var a = addedAt(t), s = settle(a), x = q.x + q.w * (1 - s), y = q.y - q.unit;
        moving.setAttribute('d', curvePoints(q, function () { return a; }, 1, 0, 60).map(function (e, i) { return (i ? 'L' : 'M') + n1(e[0]) + ' ' + n1(e[1]); }).join(''));
        place(peak, q.x + q.w * (1 - slipPeak(a)), q.y - q.unit * PEAK); place(load, x, y);
        drop.setAttribute('d', seg(x, y, x, q.y));
        ADDED.forEach(function (b, i) { fade('speed' + i, 0.3 + 0.7 * clamp(1 - Math.abs(a - b) / 0.35)); });
      });
    }

    /* ---------- 5. the run-up from labs/mch-03.js: time for each bit of speed is speed change over spare torque ---------- */
    function runUp() {
      var last = FULL + (1 - FULL) * 0.004, n = 240, ds = (1 - last) / n, list = [[0, 1, 0]], t = 0, turned = 0;
      for (var i = 0; i < n; i++) { var m = 1 - ds * (i + 0.5), dt = ds / Math.max(1e-6, torqueAt(m, ADDED[autoStep(m)]) - 1); t += dt; turned += dt * (1 - m); list.push([t, m - ds / 2, turned]); }
      return list;
    }
    function cutSketch() {
      var q = p.axes, c = p.conveyor, RUN = 10, T = 15, list = runUp(), span = list[list.length - 1][0], belt = 95, x0 = c.x + c.w * 0.07, wide = c.w * 0.86;
      function at(s) { // slip and distance the belt has moved
        if (s >= RUN) return [FULL, belt * (list[list.length - 1][2] / span * RUN + (1 - FULL) * (s - RUN))];
        var x = s / RUN * span, lo = 0, hi = list.length - 1;
        while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (list[mid][0] <= x) lo = mid; else hi = mid; }
        var k = (x - list[lo][0]) / (list[hi][0] - list[lo][0]);
        return [mix(list[lo][1], list[hi][1], k), belt * RUN / span * mix(list[lo][2], list[hi][2], k)];
      }
      var lap = at(T)[1];
      hide('rocks');
      var rocks = after('rocks'), slots = [0, 1, 2].map(function () { var b = c.b; return path(rocks, 'M' + n1(-b * 0.5) + ' 0L' + n1(-b * 0.42) + ' ' + n1(-b * 0.6) + 'L' + n1(-b * 0.05) + ' ' + n1(-b * 0.9) + 'L' + n1(b * 0.4) + ' ' + n1(-b * 0.62) + 'L' + n1(b * 0.5) + ' 0Z', INK, 4, '#c9bda9'); });
      var lines = after('belt'), runs = [seg(c.x, c.y - c.R - 3, c.x + c.w, c.y - c.R - 3), seg(c.x + c.w, c.y + c.R + 3, c.x, c.y + c.R + 3)].map(function (d) { var el = path(lines, d, PAPER, 2.6); el.style.strokeDasharray = '6 10'; return el; });
      var low = under('path'), trail = path(low, 'M0 0', HI.yellow, 16);
      var lit = p.lamps.map(function (b, i) { return path(under('lamp' + i), seg(b.x + b.h * 0.4, b.y + b.h / 2, b.x + b.w - b.h * 0.4, b.y + b.h / 2), i ? PALE_ROTOR : HI.green, b.h - 10); });
      var ball = dot(top(), 11, PAINT, INK);
      frames.push(function (t) {
        var lapNo = Math.floor(t / T), s = t - lapNo * T, e = at(s), step = autoStep(e[0]), dist = lapNo * lap + e[1], pts, end = clamp((T - s) / 0.5);
        lit.forEach(function (el, i) { show(el, i === step ? 1 : 0); });
        [0, 1].forEach(function (n) { turn('roller' + n, wrap(dist / c.R * 180 / Math.PI, 360), c.x + c.w * n, c.y); });
        runs.forEach(function (el) { el.style.strokeDashoffset = String(n1(-wrap(dist, 16))); });
        slots.forEach(function (el, j) { var x = wrap(dist + wide * (j + 0.4) / 3, wide); place(el, x0 + x, c.y - c.R - 8); show(el, Math.min(x / 16, (wide - x) / 16)); });
        pts = curvePoints(q, function (v) { return ADDED[autoStep(v)]; }, 1, Math.min(0.9999, e[0]), 60);
        trail.setAttribute('d', pts.map(function (k, i) { return (i ? 'L' : 'M') + n1(k[0]) + ' ' + n1(k[1]); }).join('')); show(trail, end);
        place(ball, pts[60][0], pts[60][1]); show(ball, end);
      });
    }

    /* ---------- 6. the motor runs up, the dot slides down the line and the steps are read in order ---------- */
    function exampleSketch() {
      var q = p.graph, EACH = 3, T = 14, hz = supply().hertz, ns = fieldSpeed(), g = top();
      var drop = path(g, 'M0 0', GREY, 3), ball = dot(g, 11, PAINT, INK), size = portrait ? 25 : 27;
      drop.style.strokeDasharray = '2 9';
      var x = portrait ? 316 : 296, y = q.y - q.h * (portrait ? 0.78 : 0.84), rpm = live(g, x, y, size, { bold: true }), rate = live(g, x, y + size * 1.4, size, { bold: true, color: ROTOR });
      var swipes = p.steps.map(function (b, i) { return path(under('step' + i), 'M0 0', i === 3 ? HI.yellow : HI.green, b.h * 0.85); });
      frames.push(function (t) {
        var u = wrap(t, T), s = mix(1, FULL, ease(u / 8) - ease((u - 13) / 1)), px = q.x + q.w * (1 - s), py = q.y - q.h * s;
        place(ball, px, py); drop.setAttribute('d', seg(px, py, px, q.y));
        rpm(whole(ns * (1 - s)) + ' rpm'); rate((s * hz).toFixed(1) + ' Hz');
        swipes.forEach(function (el, i) {
          var b = p.steps[i], k = ease((u - i * EACH) / 0.8), pad = b.h * 0.4;
          el.setAttribute('d', seg(b.x + pad, b.y, b.x + pad + Math.max(1, (b.w - pad * 2) * k), b.y));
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
    try { [kindsSketch, circuitSketch, startSketch, familySketch, cutSketch, exampleSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ---------- */
  var POINTS = [
    { mode: 'hold', rstep: '3', load: 20, phase: 0, playing: true },    // rings turn, brushes stay still
    { mode: 'hold', rstep: '3', load: 100, phase: 0, playing: true },   // current goes through every resistor
    { mode: 'hold', rstep: '0', load: 100, phase: 0, playing: true },   // shorted rings: cannot start a full load
    { mode: 'hold', rstep: '2', load: 100, phase: 0, playing: true },   // left on 2 steps, it settles at 880 rpm
    { mode: 'auto', rstep: '3', load: 100, phase: 0, playing: true },   // full start, steps cut out in turn
    { mode: 'auto', rstep: '3', load: 100, phase: 330, playing: false } // settled at 960 rpm. Held, because the start repeats
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('MCH-03 preset point must be 1 to ' + POINTS.length);
    return { mode: q.mode, rstep: q.rstep, load: q.load, poles: String(POLES), phase: q.phase, playing: q.playing };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['mch-03'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
