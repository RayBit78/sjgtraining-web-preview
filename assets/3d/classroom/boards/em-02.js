/* ENG-EMT-001 · Studio v1 rollout · boards/em-02.js · LESSON-EM-02
   Making voltage: Faraday's and Lenz's laws. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['em-02'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. Shapes and signs follow math/induction.js:
   flux to the right is positive, e = -N x change in flux / time, and the magnet moves in from the left, north end first.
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
  var FIELD = '#7a48c2', PALE_FIELD = '#dccdf5', VOLTS = '#c23a26', OWN = '#0b7a75', PALE_OWN = '#b5e6e1', GOLD = '#ffb000';
  var TURNS = 250, FLUX = 0.005, TIME = 0.02, EMF = TURNS * FLUX / TIME, FAST = TURNS * FLUX / (TIME / 2); // 62.5 V and 125 V
  // Same shapes as math/induction.js. Magnet place 0 is right out and 1 is fully in. Peak size is 1.
  function linked(place) { return (1 - Math.cos(Math.PI * place)) / 2; }
  function kick(place, way) { return -way * Math.sin(Math.PI * place); } // minus going in, plus coming out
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

  // Coil cut in half. The top and bottom rows show each turn twice. Near end is on the left, facing the magnet.
  pen.cutCoil = function (name, cx, cy, hl, hr, n, rad, value) {
    var at = [];
    for (var i = 0; i < n; i++) for (var row = -1; row <= 1; row += 2) {
      var x = cx - hl + rad + i * (2 * hl - 2 * rad) / (n - 1), y = cy + row * hr;
      this.oval(x, y, rad, rad, COPPER, 4, PAPER);
      at.push([x, y, rad, -row]); // plus current is a dot in the top row
    }
    if (value) this.part(name, function () { at.forEach(function (q) { this.sign(q[0], q[1], q[2], value * q[3]); }, this); });
    return at;
  };
  // Centre-zero voltmeter. The needle turns about its pivot.
  var SPREAD = 50;
  pen.meter = function (name, cx, cy, R, size) {
    var px = cx, py = cy + R * 0.5, k;
    this.oval(cx, cy, R, R, INK, 5, '#fbfcfe');
    this.path(round(px, py, R * 1.08, R * 1.08, (-90 - SPREAD) * Math.PI / 180, 2 * SPREAD * Math.PI / 180), GREY, 3);
    for (k = -1; k <= 1; k++) { var a = (k * SPREAD - 90) * Math.PI / 180; this.line(px + Math.cos(a) * R * 1, py + Math.sin(a) * R * 1, px + Math.cos(a) * R * 1.14, py + Math.sin(a) * R * 1.14, INK, 4); }
    this.part(name, function () { this.line(px, py, px, py - R * 0.92, VOLTS, 5); });
    this.oval(px, py, R * 0.07, R * 0.07, INK, 4, INK);
    this.text('V', cx - R * 0.48, cy + R * 0.64, size, { align: 'centre', bold: true });
    (this.meters || (this.meters = {}))[name] = [px, py];
  };

  /* ---------- 1. a changing flux makes voltage, a steady flux makes none ---------- */
  function graphs(p, x, w, y1, a1, y2, a2, size) {
    var z = w / 3, i, f = [], v = [], n = 14;
    p.part('hold', function () { p.box(x + z, y1 - a1 - 8, z, y2 + a2 + 8 - (y1 - a1 - 8), HI.yellow, 3, '#fff6c9', 4); });
    ['In', 'Still', 'Out'].forEach(function (s, k) { p.text(s, x + z * (k + 0.5), y1 - a1 - 20, size, { align: 'centre', bold: true }); });
    p.line(x, y1 - a1 - 6, x, y2 + a2 + 6, INK, 4); p.line(x, y1, x + w, y1, GREY, 3); p.line(x, y2, x + w, y2, GREY, 3);
    p.text('Flux', x - 12, y1 - a1 * 0.4, size, { align: 'right', color: FIELD, bold: true }); p.text('Volts', x - 12, y2 + size * 0.36, size, { align: 'right', color: VOLTS, bold: true });
    p.text('0 V', x + z * 1.5, y2 - 12, size, { align: 'centre', bold: true });
    for (i = 0; i <= n; i++) { f.push([x + z * i / n, y1 - a1 * linked(i / n)]); v.push([x + z * i / n, y2 - a2 * kick(i / n, 1), i === n]); }
    for (i = 0; i <= n; i++) { f.push([x + z * (2 + i / n), y1 - a1 * linked(1 - i / n)]); v.push([x + z * (2 + i / n), y2 - a2 * kick(1 - i / n, -1), i === 0]); }
    p.part('fluxCurve', function () { p.path(f, FIELD, 6); }); p.part('voltCurve', function () { p.path(v, VOLTS, 6); });
    p.graph = { x: x, w: w, y1: y1, a1: a1, y2: y2, a2: a2 };
  }
  function pushMagnet(p, name, cx, cy, hw, hh, size) {
    p.part(name, function () { p.magnet(cx, cy, hw, hh, false, size); [-0.5, 0, 0.5].forEach(function (k) { p.arrow([[cx + hw + 5, cy + k * hh * 1.2], [cx + hw + 38, cy + k * hh * 1.7]], FIELD, 3, 9); }); });
  }
  function change(p, tall) {
    if (tall) {
      p.title(['Change makes voltage'], 34, 60, 43, VOLTS);
      p.cutCoil('', 330, 186, 74, 58, 5, 13, 0);
      pushMagnet(p, 'magnet', 100, 186, 66, 24, 28); p.slide = 230;
      p.line(404, 128, 424, 128, COPPER, 5); p.line(424, 128, 440, 154, COPPER, 5); p.line(404, 244, 424, 244, COPPER, 5); p.line(424, 244, 440, 218, COPPER, 5);
      p.meter('needle', 498, 186, 62, 24);
      graphs(p, 124, 440, 370, 60, 480, 48, 25);
      p.text('Flux changing: voltage', 40, 584, 30, { bold: true });
      p.text('Flux steady: 0 V, magnet still inside', 40, 630, 27, { swipe: HI.yellow });
      p.text('Pull it out: the sign flips', 40, 678, 28);
      p.text("Faraday's law: change makes voltage", 300, 730, 27, { align: 'centre', bold: true });
      p.text('Flux linking = field through the coil', 300, 778, 25, { align: 'centre' });
      return;
    }
    p.title(['Change makes voltage'], 50, 74, 46, VOLTS);
    p.cutCoil('', 410, 214, 90, 68, 5, 15, 0);
    pushMagnet(p, 'magnet', 130, 214, 80, 29, 34); p.slide = 280;
    p.line(500, 146, 530, 146, COPPER, 5); p.line(530, 146, 556, 176, COPPER, 5); p.line(500, 282, 530, 282, COPPER, 5); p.line(530, 282, 556, 252, COPPER, 5);
    p.meter('needle', 624, 214, 74, 26);
    graphs(p, 136, 570, 416, 60, 526, 48, 27);
    p.text('Flux changing:', 760, 166, 32, { bold: true }); p.text('voltage is made', 760, 206, 30);
    p.text('Flux steady: 0 V', 760, 278, 32, { bold: true, swipe: HI.yellow }); p.text('even with the magnet inside', 760, 320, 27);
    p.text('Pull it out: the sign flips', 760, 382, 28);
    p.text("Faraday's law:", 760, 452, 32, { bold: true }); p.text('change makes voltage', 760, 492, 30);
    p.text('Flux linking = field through the coil', 760, 556, 23);
  }

  /* ---------- 2. three moves timed together ---------- */
  function race(p, tall) {
    var LANES = [['First move', '1 \u00d7 volts', 1, 1, 3], ['Twice as fast', '2 \u00d7 volts, half the time', 0.5, 2, 3], ['Twice the turns', '2 \u00d7 volts, same time', 1, 2, 6]];
    p.title(['How to make more voltage'], tall ? 34 : 50, tall ? 60 : 74, tall ? 39 : 46, BLUE);
    p.text('Same magnet and same change in flux', tall ? 300 : 50, tall ? 118 : 142, tall ? 26 : 28, { align: tall ? 'centre' : 'left' });
    p.lanes = LANES.map(function (l, i) {
      var y = tall ? 226 + i * 196 : 214 + i * 136, mx = tall ? 82 : 326, cx = tall ? 264 : 520, gx = tall ? 390 : 690, gw = tall ? 176 : 180, base = y + (tall ? 38 : 42), unit = tall ? 38 : 40, pts = [], n;
      p.text(l[0], tall ? 34 : 50, tall ? y - 58 : y + 10, tall ? 28 : 29, { bold: true, swipe: [null, HI.blue, HI.green][i] });
      p.cutCoil('', cx, y, 60, 36, l[4], 9, 0);
      p.part('m' + i, function () { p.magnet(mx, y, 42, 16, false, 22); });
      p.line(gx, base - unit * 2 - 8, gx, base, INK, 4); p.line(gx, base, gx + gw + 14, base, INK, 4);
      for (n = 0; n <= 12; n++) pts.push([gx + gw * l[2] * n / 12, base - unit * l[3] * Math.sin(Math.PI * n / 12)]);
      p.part('pulse' + i, function () { p.path(pts, VOLTS, 6); });
      p.text(l[1], tall ? gx + gw : 896, tall ? base + 34 : y + 10, 24, { align: tall ? 'right' : 'left', bold: true });
      return { mx: mx, cx: cx, y: y, gx: gx, gw: gw, base: base, unit: unit, time: l[2], tall: l[3] };
    });
    if (tall) { p.text('Graphs show size only', 300, 740, 24, { align: 'centre' }); p.text('Faster change or more turns: more volts', 300, 782, 26, { align: 'centre', swipe: HI.yellow }); return; }
    p.text('Faster change or more turns: more volts', 50, 582, 29, { swipe: HI.yellow, bold: true });
    p.text('Graphs show size only', 800, 582, 25);
  }

  /* ---------- 3. Lenz's law, coming in and going out ---------- */
  var MOVE = 84;
  function lenzRow(p, name, y, mx, cx, inward, size) { // mx is where the magnet starts
    var hw = 66, hh = 25, way = inward ? 1 : -1, near = cx - 78, at;
    at = p.cutCoil(name + 'Fx', cx, y, 72, 52, 5, 13, -way);
    p.part(name + 'Fx', function () { p.arrow([[cx + way * 52, y], [cx - way * 52, y]], OWN, 8, 20); });
    p.part(name + 'Mag', function () { p.magnet(mx, y, hw, hh, false, 28); });
    p.part(name + 'Go', function () { p.arrow([[mx - way * 40, y - hh - 22], [mx + way * 40, y - hh - 22]], INK, 5, 16); });
    p.part(name + 'Fx', function () {
      p.text(inward ? 'N' : 'S', near - 20, y + 15, 36, { align: 'centre', bold: true, color: inward ? CORAL : BLUE });
      p.arrow([[mx + way * 40, y + hh + 24], [mx - way * 40, y + hh + 24]], OWN, 8, 19);
    });
    p.text(inward ? 'Pushed in' : 'Pulled out', mx + way * MOVE / 2, y - hh - 40, size, { align: 'centre', bold: true });
    p[name] = { at: at, way: way };
  }
  function lenz(p, tall) {
    if (tall) {
      p.title(["Lenz's law: which way"], 34, 60, 43, OWN);
      lenzRow(p, 'in', 208, 100, 470, true, 26);
      p.text('Flux rising: near end becomes N', 40, 326, 27, { swipe: HI.coral }); p.text('and pushes the magnet back', 40, 364, 27);
      lenzRow(p, 'out', 490, 184, 470, false, 26);
      p.text('Flux falling: near end becomes S', 40, 608, 27, { swipe: HI.blue }); p.text('and pulls the magnet back', 40, 646, 27);
      p.text("Teal: coil's own field and its force", 300, 696, 25, { align: 'centre', color: OWN });
      p.text('The current opposes the change,', 300, 742, 28, { align: 'centre', bold: true }); p.text('not the field itself', 300, 780, 28, { align: 'centre', bold: true });
      return;
    }
    p.title(["Lenz's law: which way"], 50, 74, 46, OWN);
    lenzRow(p, 'in', 218, 126, 500, true, 27);
    p.text('Flux rising', 650, 190, 32, { swipe: HI.coral, bold: true });
    p.text('Near end becomes N', 650, 236, 29); p.text('and pushes the magnet back', 650, 274, 29);
    lenzRow(p, 'out', 416, 210, 500, false, 27);
    p.text('Flux falling', 650, 388, 32, { swipe: HI.blue, bold: true });
    p.text('Near end becomes S', 650, 434, 29); p.text('and pulls the magnet back', 650, 472, 29);
    p.text("Teal: coil's own field and its force", 50, 526, 25, { color: OWN });
    p.text('The current opposes the change in flux, not the field itself', 50, 576, 31, { swipe: HI.yellow, bold: true });
  }

  /* ---------- 4. the same push with the switch closed and open ---------- */
  function circuit(p, name, ox, y, closed) {
    var cx = ox + 330, a = cx - 84, b = cx + 84, mx = ox + 92, i, x, low = y + 182, tops = [], step = 34;
    for (i = 0; i < 5; i++) { x = a + 6 + i * step; p.line(x + step * 0.5, y - 40, x + step, y + 40, '#d9a57c', 4); }
    p.part(name + 'Mag', function () { p.magnet(mx, y, 56, 20, false, 25); });
    for (i = 0; i < 5; i++) (function (x) { p.part(name + 'Loops', function () { p.path([[x, y + 40], [x + 2, y + 14], [x + step * 0.5 - 2, y - 14], [x + step * 0.5, y - 40]], COPPER, 8); }); }(a + 6 + i * step));
    var ey = y + 40, right = a + 6 + 5 * step;
    p.line(a + 6, ey, a, low - 20, COPPER, 5); p.line(right, ey, b + 6, low - 20, COPPER, 5);
    p.line(a, low - 20, a, low, COPPER, 5); p.line(b + 6, low - 20, b + 6, low, COPPER, 5);
    var my = y + 104, R = 40;
    p.line(a + 3, my, cx - R, my, COPPER, 4); p.line(cx + R, my, b + 5, my, COPPER, 4);
    p.meter(name + 'Needle', cx, my, R, 23);
    p.line(a, low, a + 24, low, COPPER, 5); p.oval(a + 46, low, 21, 21, INK, 5, '#fff6c9');
    p.part(name + 'Lamp', function () { p.line(a + 32, low - 14, a + 60, low + 14, INK, 4); p.line(a + 32, low + 14, a + 60, low - 14, INK, 4); });
    p.line(a + 68, low, a + 98, low, COPPER, 5); p.oval(a + 102, low, 4, 4, INK, 4, PAPER); p.oval(a + 142, low, 4, 4, INK, 4, PAPER); p.line(a + 146, low, b + 6, low, COPPER, 5);
    p.line(a + 102, low - 3, closed ? a + 142 : a + 136, closed ? low - 3 : low - 27, INK, 6);
    p[name] = { a: a, b: b + 6, ey: ey, right: right, low: low, cx: cx, y: y, lamp: [a + 46, low] };
  }
  function verdict(p, x, y, gap, size, closed) {
    p.text('Voltage: yes', x, y, size, { bold: true, swipe: HI.yellow });
    p.text(closed ? 'Current: yes' : 'Current: none', x, y + gap, size, { bold: true, swipe: closed ? HI.green : null });
    p.text(closed ? 'Push back: yes' : 'Push back: no', x, y + gap * 2, size, { bold: true, swipe: closed ? HI.green : null });
  }
  function circuits(p, tall) {
    if (tall) {
      p.title(['Voltage first, then current'], 34, 60, 37, GREEN);
      p.text('Switch closed', 34, 136, 28, { bold: true }); circuit(p, 'shut', -26, 182, true); verdict(p, 408, 206, 48, 22, true);
      p.text('Switch open', 34, 438, 28, { bold: true }); circuit(p, 'gap', -26, 484, false); verdict(p, 408, 508, 48, 22, false);
      p.text('Changing flux always induces a voltage', 300, 734, 26, { align: 'centre' });
      p.text('Current needs a closed circuit too', 300, 778, 28, { align: 'centre', bold: true });
      return;
    }
    p.title(['Voltage first, then current'], 50, 74, 46, GREEN);
    p.text('Switch closed', 50, 148, 31, { bold: true }); circuit(p, 'shut', -10, 206, true); verdict(p, 40, 290, 44, 23, true);
    p.text('Switch open', 640, 148, 31, { bold: true }); circuit(p, 'gap', 580, 206, false); verdict(p, 630, 290, 44, 23, false);
    p.text('Changing flux always induces a voltage', 50, 490, 31);
    p.text('Current needs a closed circuit too', 50, 552, 36, { bold: true, swipe: HI.yellow });
  }

  /* ---------- 5. Move a coil: looking down on one turn between two poles ---------- */
  var SHOWN = 50; // degrees turned in the drawn picture
  function sides(o, deg, k) { // the marked side, from above. Turning on is anticlockwise
    var a = deg * Math.PI / 180;
    return [o.cx - Math.sin(a) * o.R * k, o.cy - Math.cos(a) * o.R * k];
  }
  function between(p, cx, cy, R, size) {
    var o = p.turner = { cx: cx, cy: cy, R: R }, hh = R * 0.82, w = R * 0.62, k;
    p.box(cx - R * 1.36 - w, cy - hh, w, hh * 2, INK, 5, HI.coral, 6); p.text('N', cx - R * 1.36 - w / 2, cy + size * 0.5, size, { align: 'centre', bold: true, color: CORAL });
    p.box(cx + R * 1.36, cy - hh, w, hh * 2, INK, 5, HI.blue, 6); p.text('S', cx + R * 1.36 + w / 2, cy + size * 0.5, size, { align: 'centre', bold: true, color: BLUE });
    for (k = -1; k <= 1; k++) p.arrow([[cx - R * 1.28, cy + k * R * 0.56], [cx + R * 1.26, cy + k * R * 0.56]], FIELD, 3, 13);
    p.part('coil', function () {
      var m = sides(o, SHOWN, 1), n = sides(o, SHOWN, -1), b = sides(o, SHOWN, 0.55), c = sides(o, SHOWN, 0.72);
      p.line(m[0], m[1], n[0], n[1], COPPER, 13); p.line(b[0], b[1], c[0], c[1], GOLD, 13);
      p.oval(m[0], m[1], R * 0.18, R * 0.18, COPPER, 5, PAPER); p.oval(n[0], n[1], R * 0.18, R * 0.18, COPPER, 5, PAPER);
    });
    p.part('marks', function () { [1, -1].forEach(function (s) { var q = sides(o, SHOWN, s); p.sign(q[0], q[1], R * 0.18, s); }); });
    p.oval(cx, cy, R * 0.07, R * 0.07, INK, 4, STEEL2);
    p.part('turnArrow', function () { p.arrow(round(cx, cy, R * 1.24, R * 1.24, -1.2, -0.75), INK, 5, 17); });
  }
  function turnGraph(p, x, w, y, amp, size) {
    var i, f = [], v = [];
    p.line(x, y - amp - 12, x, y + amp + 12, INK, 5); p.line(x, y, x + w + 14, y, INK, 4);
    for (i = 0; i <= 24; i++) { f.push([x + w * i / 24, y - amp * Math.cos(i * Math.PI / 12)]); v.push([x + w * i / 24, y - amp * Math.sin(i * Math.PI / 12)]); }
    p.part('fluxCurve', function () { p.path(f, FIELD, 5); }); p.part('voltCurve', function () { p.path(v, VOLTS, 7); });
    for (i = 1; i <= 4; i++) { p.line(x + w * i / 4, y - 8, x + w * i / 4, y + 8, INK, 4); p.text(i * 90 + '\u00b0', x + w * i / 4, y + amp + 12 + size, size, { align: 'centre' }); }
    p.text('0\u00b0', x, y + amp + 12 + size, size, { align: 'centre' });
    p.graph = { x: x, w: w, y: y, amp: amp };
  }
  function moveCoil(p, tall) {
    var v = supply(), mains = 'Mains: ' + v.phase + '/' + v.line + ' V nominal at ' + v.hertz + ' Hz', site = v.sitePhase + '/' + v.siteLine + ' V still very standard on site';
    if (tall) {
      p.title(['Move a coil'], 34, 60, 46, COPPER);
      between(p, 300, 208, 94, 38);
      p.text('Seen from above. Yellow marks one side', 300, 348, 24, { align: 'centre' });
      p.text('Flux', 150, 394, 28, { color: FIELD, bold: true, align: 'centre' }); p.text('Voltage', 330, 394, 28, { color: VOLTS, bold: true, align: 'centre' });
      turnGraph(p, 60, 470, 492, 70, 23);
      p.text('Facing the poles: most flux, 0 V', 40, 627, 25, { swipe: PALE_FIELD });
      p.text('Edge-on: no flux, most volts', 40, 661, 25, { swipe: HI.coral });
      p.text('Flux changes fastest when edge-on', 300, 696, 23, { align: 'centre' });
      p.text(mains, 300, 731, 23, { align: 'centre' }); p.text(site, 300, 760, 23, { align: 'centre' });
      standards(p, 30, 790, 296);
      return;
    }
    p.title(['Move a coil'], 50, 74, 46, COPPER);
    between(p, 290, 270, 116, 44);
    p.text('Seen from above. Yellow marks one side', 290, 442, 24, { align: 'centre' });
    p.text('Flux', 690, 128, 30, { color: FIELD, bold: true }); p.text('Voltage', 820, 128, 30, { color: VOLTS, bold: true });
    turnGraph(p, 640, 480, 252, 92, 25);
    p.text('Facing the poles: most flux, 0 V', 610, 446, 29, { swipe: PALE_FIELD });
    p.text('Edge-on: no flux, most volts', 610, 494, 29, { swipe: HI.coral });
    p.text('Flux changes fastest when edge-on', 610, 540, 26);
    p.text('One full turn makes one full wave', 50, 484, 28, { bold: true });
    p.text(mains, 50, 516, 24); p.text(site, 50, 547, 24);
    standards(p, 50, 583, 290);
  }

  /* ---------- 6. average induced EMF ---------- */
  function ramps(p, x, y, w, h, size) {
    p.line(x, y - h, x + w * 0.5, y - h, GREY, 2); p.line(x + w, y - h, x + w, y, GREY, 2); p.line(x + w / 2, y - h, x + w / 2, y, GREY, 2);
    p.arrow([[x, y], [x, y - h - 34]], INK, 5, 15); p.arrow([[x, y], [x + w + 38, y]], INK, 5, 15);
    p.part('slow', function () { p.line(x, y, x + w, y - h, FIELD, 7); }); p.part('fast', function () { p.line(x, y, x + w / 2, y - h, CORAL, 7); });
    p.text('Flux', x + 14, y - h - 22, size, { bold: true }); p.text('0.005 Wb', x + w * 0.5 + 12, y - h - 14, size);
    p.text('0.01 s', x + w / 2, y + size * 1.4, size, { align: 'centre', color: CORAL }); p.text('0.02 s', x + w, y + size * 1.4, size, { align: 'centre', color: FIELD });
    p.ramp = { x: x, y: y, w: w, h: h };
  }
  function voltBars(p, x, y1, y2, w, size) { // full width is 125 V
    [[y1, EMF, FIELD, 'slowBar', EMF + ' V'], [y2, FAST, CORAL, 'fastBar', FAST + ' V']].forEach(function (e) {
      p.part(e[3], function () { p.line(x, e[0], x + w * e[1] / FAST, e[0], e[2], 18); });
      p.text(e[4], x + w + 20, e[0] + size * 0.4, size, { bold: true, color: e[2] });
    });
    p.bars = { x: x, w: w, y: [y1, y2] };
  }
  function example(p, tall) {
    var list = [TURNS + ' turns, \u0394\u03a6 = ' + FLUX + ' Wb', '\u0394t = ' + TIME + ' s', 'e = N \u00d7 \u0394\u03a6 \u00f7 \u0394t', '= ' + TURNS + ' \u00d7 ' + FLUX + ' \u00f7 ' + TIME, '= ' + EMF + ' V'];
    function steps(x, ys, sizes) {
      p.steps = list.map(function (s, i) {
        p.part('step' + i, function () { p.text(s, x, ys[i], sizes[i], { bold: i === 2 || i === 4 }); });
        return { x: x - 14, y: ys[i] - sizes[i] * 0.42, w: measure(s, sizes[i]) + 28, h: sizes[i] * 1.3 };
      });
    }
    function answer(wide) { var q = p.steps[4]; p.ring(q.x + q.w / 2, q.y, q.w / 2 + 22, q.h * 0.62, CORAL, wide); }
    if (tall) {
      p.title(['Average induced voltage'], 34, 60, 41, BLUE);
      ramps(p, 60, 296, 420, 146, 24);
      voltBars(p, 60, 368, 408, 360, 30);
      steps(44, [470, 510, 568, 620, 676], [27, 27, 40, 32, 42]);
      answer(5); p.text('average', 330, 672, 28);
      p.text('Same change in 0.01 s: 125 V', 300, 726, 29, { align: 'centre', swipe: HI.coral, bold: true });
      p.text("Size only. Lenz's law gives the direction", 300, 778, 25, { align: 'centre' });
      return;
    }
    p.title(['Average induced voltage'], 50, 74, 46, BLUE);
    ramps(p, 76, 366, 400, 200, 26);
    voltBars(p, 76, 462, 510, 330, 32);
    p.text('\u0394 means change in. \u03a6 is flux', 76, 572, 26);
    steps(630, [158, 206, 280, 340, 418], [30, 30, 46, 36, 48]);
    answer(6); p.text('average', 910, 414, 30);
    p.text('Same change in half the time:', 630, 484, 28);
    p.text('twice the voltage, 125 V', 630, 526, 30, { swipe: HI.coral, bold: true });
    p.text("Size only. Lenz's law gives the direction", 630, 576, 25);
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: change, title: 'Change Makes Voltage', about: function () { return "A bar magnet, north end first, moves into a coil joined to a voltmeter. While it moves in, flux rises and the needle kicks one way. While it is still inside the coil, flux is steady and the voltage is 0 V. While it is pulled out, flux falls and the needle kicks the other way. This is Faraday's law: change makes voltage. Flux linking the coil means the magnetic field passing through it. Graphs show flux and voltage for in, still and out. Slowed down and not to scale."; } },
    { draw: race, title: 'How to Make More Voltage', about: function () { return 'Three moves with the same magnet and the same change in flux. The first move makes a low, wide voltage pulse. Moving twice as fast makes twice the voltage for half the time. Twice the turns, moved at the first speed, makes twice the voltage for the same time. Graphs show size only. Not to scale.'; } },
    { draw: lenz, title: "Lenz's Law: Which Way", about: function () { return "Two pictures of a magnet with its north end facing a coil. Pushed in: flux is rising, the near end of the coil becomes a north pole and pushes the magnet back. Pulled out: flux is falling, the near end becomes a south pole and pulls the magnet back. Dots and crosses show the coil current, which is reversed between the two pictures. Teal arrows show the coil's own field and its force on the magnet. The current opposes the change in flux, not the field itself. Not to scale."; } },
    { draw: circuits, title: 'Voltage First, Then Current', about: function () { return 'The same magnet moves in two circuits, each with a coil, a voltmeter, a lamp and a switch. Switch closed: there is voltage, there is current, and the coil pushes back. Switch open: there is still voltage, but no current and no push back. A changing flux always induces a voltage. Current needs a closed circuit too. The tiny current through the voltmeter and the resistance of the coil are left out.'; } },
    { draw: moveCoil, title: 'Move a Coil', about: function () { var v = supply(); return 'A coil seen from above turns anticlockwise between a north pole on the left and a south pole on the right. Yellow marks one side. A dot is current towards you and a cross is current away, with the circuit closed. Facing the poles, the flux is greatest but not changing at that instant, so the voltage is 0 V. Edge-on, there is no flux but it changes fastest, so the voltage peaks. One full turn makes one full wave. Australian supply: ' + v.phase + '/' + v.line + ' V nominal at ' + v.hertz + ' Hz, with ' + v.sitePhase + '/' + v.siteLine + ' V still very standard on site. Standard: AS/NZS TBC. Standard: IEC TBC.'; } },
    { draw: example, title: 'Average Induced Voltage', about: function () { return "Practice example. The flux through a 250-turn coil changes by 0.005 Wb in 0.02 s. Average induced EMF e equals N times the change in flux divided by the time: 250 times 0.005 divided by 0.02 is 62.5 V. The same change in half the time, 0.01 s, gives twice the voltage, 125 V. A graph shows both changes as straight lines, with the faster one steeper. This is the size only. Lenz's law gives the direction."; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('EM-02 board index must be 0 to ' + (BOARDS.length - 1));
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

    // Fades out at the end of a pass and back in at the start, so a jump back to the start is never read as a move.
    function again(s, T) { return Math.min(ease((T - s) / 0.4), 0.15 + 0.85 * ease(s / 0.3)); }
    function needle(name, v) { var q = p.meters[name]; turn(name, clamp(Math.abs(v)) * (v < 0 ? -1 : 1) * (SPREAD - 6), q[0], q[1]); }

    /* ---------- 1. in, still, out ---------- */
    function changeSketch() {
      var EACH = 3, T = 10.5, o = p.graph, g = after('voltCurve'), beam = path(g, seg(0, o.y1 - o.a1 - 6, 0, o.y2 + o.a2 + 6), INK, 2.5);
      var f = path(g, 'M0 0', FIELD, 7), v = path(g, 'M0 0', VOLTS, 7), df = dot(g, 8, FIELD), dv = dot(g, 8, VOLTS);
      fade('fluxCurve', 0.25); fade('voltCurve', 0.25);
      function state(s) { // [place, way]
        return s < EACH ? [s / EACH, 1] : s < 2 * EACH ? [1, 0] : s < 3 * EACH ? [3 - s / EACH, -1] : [0, 0];
      }
      frames.push(function (t) {
        var s = wrap(t, T), q = state(s), e = kick(q[0], q[1]), end = Math.min(s, 3 * EACH), x = o.x + o.w * end / (3 * EACH), a = 'M', b = 'M', n = 60;
        move('magnet', 'translate(' + n2(q[0] * p.slide) + ' 0)'); needle('needle', e);
        for (var i = 0; i <= n; i++) { var at = end * i / n, k = state(at), X = n1(o.x + o.w * at / (3 * EACH)); a += (i ? 'L' : '') + X + ' ' + n1(o.y1 - o.a1 * linked(k[0])); b += (i ? 'L' : '') + X + ' ' + n1(o.y2 - o.a2 * kick(k[0], k[1])); }
        f.setAttribute('d', a); v.setAttribute('d', b);
        place(beam, x, 0); place(df, x, o.y1 - o.a1 * linked(q[0])); place(dv, x, o.y2 - o.a2 * e);
        fade('hold', q[1] === 0 && q[0] === 1 ? 1 : 0.35);
      });
    }

    /* ---------- 2. all three start together ---------- */
    function raceSketch() {
      var T = 6, FULL = 3.6, g = top();
      var traces = p.lanes.map(function (l, i) { fade('pulse' + i, 0.2); return { line: path(g, 'M0 0', VOLTS, 7), dot: dot(g, 8, VOLTS) }; });
      frames.push(function (t) {
        var s = wrap(t, T), k = again(s, T);
        p.lanes.forEach(function (l, i) {
          var u = clamp((s - 0.15) / (FULL * l.time)), d = '', q = traces[i];
          function pt(n) { return [l.gx + l.gw * l.time * n, l.base - l.unit * l.tall * Math.sin(Math.PI * n)]; }
          move('m' + i, 'translate(' + n2((l.cx - l.mx) * u) + ' 0)'); fade('m' + i, k);
          for (var n = 0; n <= 30; n++) { var e = pt(u * n / 30); d += (n ? 'L' : 'M') + n1(e[0]) + ' ' + n1(e[1]); }
          q.line.setAttribute('d', d); show(q.line, u ? k : 0); e = pt(u); place(q.dot, e[0], e[1]); show(q.dot, k);
        });
      });
    }

    /* ---------- 3. the coil only acts while the flux is changing ---------- */
    function lenzSketch() {
      var T = 6.2, GO = 3;
      frames.push(function (t) {
        var s = wrap(t, T), u = clamp((s - 0.1) / GO), at = ease(u), act = u > 0 && u < 1 ? clamp(4 * u * (1 - u) * 1.15) : 0, k = again(s, T);
        ['in', 'out'].forEach(function (name) {
          var shift = 'translate(' + n2(p[name].way * MOVE * at) + ' 0)';
          move(name + 'Mag', shift); fade(name + 'Mag', k); fade(name + 'Go', 0.15 + 0.85 * act); fade(name + 'Fx', act);
        });
      });
    }

    /* ---------- 4. both needles kick, one circuit carries current ---------- */
    function circuitSketch() {
      var T = 8, HALF = 3, REACH = 238; // in, a short rest, out, a short rest
      var o = p.shut, g = top(), glow = path(under('shutLamp'), 'M' + (o.lamp[0] - 17) + ' ' + o.lamp[1] + 'A17 17 0 1 1 ' + (o.lamp[0] + 17) + ' ' + o.lamp[1] + 'A17 17 0 1 1 ' + (o.lamp[0] - 17) + ' ' + o.lamp[1] + 'Z', null, 0, GOLD);
      var wire = runners(g, [[o.right, o.ey], [o.b, o.low - 20], [o.b, o.low], [o.a + 146, o.low]], 5, 11, INK, 4), back = runners(g, [[o.a + 24, o.low], [o.a, o.low], [o.a, o.low - 20], [o.a + 6, o.ey]], 5, 11, INK, 4);
      function state(s) { return s < HALF ? [s / HALF, 1] : s < 4 ? [1, 0] : s < 4 + HALF ? [1 - (s - 4) / HALF, -1] : [0, 0]; }
      frames.push(function (t) {
        var s = wrap(t, T), q = state(s), e = kick(q[0], q[1]);
        ['shut', 'gap'].forEach(function (n) { move(n + 'Mag', 'translate(' + n2(q[0] * REACH) + ' 0)'); needle(n + 'Needle', e); });
        // Charge moved so far follows the flux: out of the right end going in, back again coming out.
        wire(linked(q[0]) * 150, -e * 1.4); back(linked(q[0]) * 150, -e * 1.4);
        show(glow, e * e);
      });
    }

    /* ---------- 5. one slow turn, both curves drawn by the same angle ---------- */
    function turnSketch() {
      var SPIN = 40, o = p.turner, q = p.graph, marks = sign(after('marks'), o.R * 0.18), other = sign(after('marks'), o.R * 0.18), g = after('voltCurve');
      hide('marks'); fade('fluxCurve', 0.25); fade('voltCurve', 0.25);
      var beam = path(g, seg(0, q.y - q.amp - 10, 0, q.y + q.amp + 10), INK, 2.5), f = path(g, 'M0 0', FIELD, 6), v = path(g, 'M0 0', VOLTS, 8), df = dot(g, 8, FIELD), dv = dot(g, 9, VOLTS);
      frames.push(function (t) {
        var deg = wrap(t * SPIN, 360), a = deg * Math.PI / 180, x = q.x + q.w * deg / 360, d1 = '', d2 = '', n = 72;
        turn('coil', SHOWN - deg, o.cx, o.cy); // on screen, turning on is anticlockwise
        var m = sides(o, deg, 1), r = sides(o, deg, -1), e = Math.sin(a);
        marks(m[0], m[1], e); other(r[0], r[1], -e);
        for (var i = 0; i <= n; i++) { var b = a * i / n, X = n1(q.x + q.w * b / TAU); d1 += (i ? 'L' : 'M') + X + ' ' + n1(q.y - q.amp * Math.cos(b)); d2 += (i ? 'L' : 'M') + X + ' ' + n1(q.y - q.amp * Math.sin(b)); }
        f.setAttribute('d', d1); v.setAttribute('d', d2);
        place(beam, x, 0); place(df, x, q.y - q.amp * Math.cos(a)); place(dv, x, q.y - q.amp * e);
      });
    }

    /* ---------- 6. read the steps while the slow change runs, then the fast one ---------- */
    function exampleSketch() {
      var SLOW = 8, T = 14.5, o = p.ramp, b = p.bars, g = after('fast'), low = p.steps.map(function (q, i) { return path(under('step' + i), 'M0 0', i === 4 ? HI.yellow : HI.green, q.h * 0.8); });
      var line = path(g, 'M0 0', HI.yellow, 3), quick = path(g, 'M0 0', HI.yellow, 3), tip = dot(g, 9, FIELD), tip2 = dot(g, 9, CORAL);
      frames.push(function (t) {
        var s = wrap(t, T), u = clamp(s / SLOW), w = clamp((s - SLOW - 0.5) / (SLOW / 2)), end = Math.min(1, (T - s) / 0.4); // the fast change takes half as long
        line.setAttribute('d', seg(o.x, o.y, o.x + o.w * u, o.y - o.h * u)); quick.setAttribute('d', seg(o.x, o.y, o.x + o.w * w / 2, o.y - o.h * w));
        place(tip, o.x + o.w * u, o.y - o.h * u); place(tip2, o.x + o.w * w / 2, o.y - o.h * w); show(tip2, w ? end : 0); show(quick, w ? end : 0); show(line, end); show(tip, end);
        fade('slowBar', s < SLOW ? 1 : 0.35); fade('fastBar', w > 0 && w < 1 ? 1 : 0.35); // voltage is there only while its flux is changing
        low.forEach(function (el, i) {
          var q = p.steps[i], k = ease((s - i * 1.6) / 0.7), pad = q.h * 0.4;
          el.setAttribute('d', seg(q.x + pad, q.y, q.x + pad + Math.max(1, (q.w - pad * 2) * k), q.y));
          show(el, k * (i === 4 ? end : 1 - clamp((s - (i + 1) * 1.6) / 0.5)));
        });
      });
    }

    var SKETCHES = [changeSketch, raceSketch, lenzSketch, circuitSketch, turnSketch, exampleSketch];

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
     Points 1 to 4 open the sliding magnet and coil in rigs/coil.js. Points 5 and 6 open Move a coil.
     Place 3 has no flux and it is about to rise: the magnet starts right out, north end first.
     Tracks are made fresh and at rest by the lesson's own math, which loads with the lesson. None uses a practice answer. */
  var POINTS = [
    { turns: 250, time: 0.02, closed: true, place: 3 },  // in, held still, out: voltage only while the flux changes
    { turns: 250, time: 0.02, closed: true, place: 3 },  // the first move. The rig adds twice as fast and twice the turns
    { turns: 250, time: 0.02, closed: true, place: 3 },  // the near end pushes back, then pulls back
    { turns: 250, time: 0.02, closed: false, place: 3 }, // voltage with no current. Close the switch to light the lamp
    { turns: 250, time: 0.02, closed: true },  // the coil as drawn, starting face on
    { turns: 250, time: 0.02, closed: true }   // the worked example: 62.5 V average over each quarter turn
  ];
  function preset(point) {
    var q = POINTS[point - 1], math = typeof window !== 'undefined' && window.ECD && window.ECD.induction;
    if (!q) throw new RangeError('EM-02 preset point must be 1 to ' + POINTS.length);
    if (!math) throw new Error('EM-02 presets need math/induction.js, which loads with the lesson');
    return { turns: q.turns, flux: FLUX, time: q.time, closed: q.closed, magnet: math.track('magnet', 0), coil: math.track('coil', q.place || 0), playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['em-02'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
