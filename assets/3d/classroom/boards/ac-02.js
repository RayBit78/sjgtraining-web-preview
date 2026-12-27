/* ENG-EMT-001 · Studio v1 rollout · boards/ac-02.js · LESSON-AC-02
   Reading AC with instruments and the CRO. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['ac-02'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet, pen and sketch harness are local copies of the shared ones in boards/mch-02.js.
   Needs shell/course.js for the supply values. Values use the same relations as labs/ac-02.js. Teaching sketches, not design data. */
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

  // Named groups of strokes, so the moving sketch never has to guess which ink is which.
  pen.part = function (name, draw) {
    var from = this.strokes.length;
    draw.call(this);
    var list = this.parts[name] || (this.parts[name] = []);
    for (var i = from; i < this.strokes.length; i++) list.push(i);
    return this;
  };

  /* ---------- additions for this lesson ---------- */
  GLYPH['\u03a9'] = [70, '3,98 24,97! 10,72 5,38 17,8 36,0 55,8 66,38 61,72 47,97! 68,98'];
  GLYPH['\u00b2'] = [34, '4,12 14,0 26,4 26,18 4,44! 30,43'];
  GLYPH['\u03b8'] = [52, '28,2 10,18 5,52 12,88 26,100 42,86 48,50 41,14 26,1|8,50 46,49'];
  var RAD = Math.PI / 180;
  // Mains values come only from the one country profile in shell/course.js. No voltage is repeated here.
  function supply() {
    var ecd = typeof window !== 'undefined' && window.ECD, au = ecd && ecd.course && ecd.course.countries && ecd.course.countries.AU;
    if (!au) throw new Error('Load shell/course.js before drawing this board');
    return { volts: au.phaseVolts, line: au.lineVolts, site: au.sitePhaseVolts, siteLine: au.siteLineVolts, hz: au.hertz };
  }
  // Same rounding as the lesson readouts.
  function num(v, places) { return String(Number(v.toFixed(places === undefined ? 1 : places)) + 0).replace('-', '\u2212'); }
  // Measuring arrow with a head at both ends.
  pen.dim = function (x1, y1, x2, y2, color, width, size) {
    var a = Math.atan2(y2 - y1, x2 - x1);
    this.line(x1, y1, x2, y2, color, width);
    this.head(x1, y1, a + Math.PI, size || 13, color, width);
    return this.head(x2, y2, a, size || 13, color, width);
  };

  // A written step the moving sketch can highlight.
  function step(p, i, s, x, y, size, o) {
    p.part('step' + i, function () { p.text(s, x, y, size, o); });
    p.steps[i] = { x: x - 18, y: y - size * 0.35, w: measure(s, size) + 34, h: size * 1.35 };
  }
  var FIELD = '#7a48c2', AMBER = '#a86400';

  /* ---------- lesson colours and numbers. The signal and load are the training values in labs/ac-02.js, not mains ---------- */
  var LIVE = '#c4262e', RETURN = '#2c3438', TRACE = '#14804a', GLASS = '#eef6f2', GRID = '#a9bfb7', JAW = '#e0592a', BODY = '#ffd75e';
  var SIGNAL = { vpp: 340, ms: 20, dc: 100 }, LOAD = 24, COLS = 10, ROWS = 8;
  var PEAK = SIGNAL.vpp / 2, VRMS = PEAK / Math.SQRT2, AMPS = VRMS / LOAD, VOLTS = num(VRMS) + ' V', CURRENT = AMPS.toFixed(1) + ' A';

  /* ---------- instruments ---------- */
  function display(p, name, s, cx, y, size, wide) { // reading window, y is its top
    var w = Math.max(wide || 0, measure(s, size) + size * 0.9), h = size * 1.6;
    p.box(cx - w / 2, y, w, h, INK, 4, HI.green, 6);
    p.part(name, function () { p.text(s, cx, y + size * 1.28, size, { align: 'centre', bold: true }); });
    return { x: cx, y: y + size * 1.28, size: size, w: w, h: h };
  }
  // Two conductors that end at two test points. The leads never cross a conductor.
  function points(p, x0, cx, y, k) {
    var a = [cx + 88 * k, y], b = [cx + 16 * k, y + 46 * k];
    p.line(x0, a[1], a[0], a[1], LIVE, 7); p.line(x0, b[1], b[0], b[1], RETURN, 7);
    p.oval(a[0], a[1], 9, 9, INK, 4, HI.yellow); p.oval(b[0], b[1], 9, 9, INK, 4, HI.yellow);
    return [a, b];
  }
  function leads(p, name, t, from1, from2) {
    p.part(name, function () {
      p.path([[from1[0], from1[1]], [from1[0] + 4, (from1[1] + t[1][1]) / 2], [t[1][0], t[1][1] + 11]], RETURN, 5);
      p.path([[from2[0], from2[1]], [t[0][0] + 6, from2[1] - (from2[1] - t[0][1]) * 0.45], [t[0][0], t[0][1] + 11]], LIVE, 5);
    });
  }
  function multimeter(p, key, x0, cx, y, k, size, reading) {
    var t = points(p, x0, cx, y, k), top = y + 104 * k, w = Math.max(126 * k, measure(reading, size) + size * 1.7), d;
    leads(p, key + 'Leads', t, [cx + 6 * k, top], [cx + 40 * k, top]);
    p.box(cx - w / 2, top, w, 128 * k, INK, 5, BODY, 12);
    d = display(p, key + 'Read', reading, cx, top + 12 * k, size);
    var dial = top + 12 * k + d.h + (116 * k - d.h) / 2;
    p.oval(cx, dial, 21 * k, 21 * k, INK, 4, STEEL2); p.line(cx, dial, cx - 9 * k, dial - 13 * k, INK, 4);
    return { points: t, read: d };
  }
  function scope(p, key, x0, cx, y, k, size) {
    var t = points(p, x0, cx, y, k), top = y + 104 * k, w = 196 * k, h = 128 * k, x = cx - w / 2 + 12 * k, sw = 122 * k, i;
    leads(p, key + 'Leads', t, [cx + 6 * k, top], [cx + 40 * k, top]);
    p.box(cx - w / 2, top, w, h, INK, 5, STEEL, 10);
    p.box(x, top + 12 * k, sw, h - 24 * k, INK, 4, GLASS, 4);
    p.line(x + 4, top + h / 2, x + sw - 4, top + h / 2, GRID, 3);
    p.part(key + 'Trace', function () { p.sine(x + 8, top + h / 2, sw - 16, h * 0.28, 0, 2, TRACE, 5); });
    for (i = 0; i < 3; i++) p.oval(cx + w / 2 - 28 * k, top + (30 + i * 34) * k, 9 * k, 9 * k, INK, 4, HI.yellow);
    return { points: t, trace: { x: x + 8, y: top + h / 2, w: sw - 16, amp: h * 0.28 } };
  }
  // The back of the jaw goes in before the conductors and the front after them, so the conductors pass through it.
  function jaw(p, cx, cy, rx, ry, front) {
    p.path(round(cx, cy, rx, ry, front ? Math.PI * 1.5 : -Math.PI / 2, front ? -Math.PI : Math.PI), JAW, 10);
  }
  function clampBody(p, key, cx, top, foot, size, reading) {
    p.box(cx - 13, top, 26, foot - top + 4, INK, 4, STEEL2, 5);
    return display(p, key + 'Read', reading, cx, foot, size, size * 4.2);
  }

  /* ---------- 1. three jobs, three instruments ---------- */
  function pick(p, tall) {
    var jobs = [['Voltage', 'Multimeter', ['Probes across', 'two points'], CORAL], ['Current', 'Clamp meter', ['Jaw around one', 'conductor'], BLUE], ['Wave shape', 'CRO', ['Shows shape,', 'height and time'], GREEN]];
    p.tools = [];
    function tool(i, x0, x1, cx, y, k, size) {
      p.part('tool' + i, function () {
        if (i === 0) p.tools[0] = multimeter(p, 'm', x0, cx, y, k, size, VOLTS);
        if (i === 2) p.tools[2] = scope(p, 's', x0, cx, y, k, size);
        if (i !== 1) return;
        var low = y + 46 * k, ry = 23 * k + 4;
        jaw(p, cx, low, 13, ry, false);
        p.line(x0, y, x1, y, LIVE, 7); p.line(x0, low, x1, low, RETURN, 7);
        jaw(p, cx, low, 13, ry, true);
        p.tools[1] = { wires: [y, low], x0: x0, x1: x1, gap: 30, cx: cx, read: clampBody(p, 'c', cx, low + ry + 5, y + 150 * k, size, CURRENT) };
      });
    }
    if (tall) {
      p.title(['Pick the right instrument'], 34, 62, 42, AMBER);
      jobs.forEach(function (j, i) {
        var y = 136 + i * 200;
        tool(i, 36, 292, 158, y, 0.76, 23);
        p.text(j[0], 330, y + 24, 31, { color: j[3], bold: true });
        p.part('name' + i, function () { p.text(j[1], 330, y + 70, 29, { bold: true, swipe: [HI.coral, HI.blue, HI.green][i] }); });
        p.text(j[2][0], 330, y + 114, 26); p.text(j[2][1], 330, y + 148, 26);
      });
      p.text('Three phase: volts line to line or line', 34, 744, 25); p.text('to neutral, amps one line at a time', 34, 780, 25);
      return;
    }
    p.title(['Pick the right instrument for the job'], 50, 74, 46, AMBER);
    jobs.forEach(function (j, i) {
      var cx = 220 + i * 380;
      p.text(j[0], cx, 150, 34, { align: 'centre', color: j[3], bold: true });
      tool(i, cx - 150, cx + 150, cx, 186, 0.96, 26);
      p.part('name' + i, function () { p.text(j[1], cx, 456, 32, { align: 'centre', bold: true, swipe: [HI.coral, HI.blue, HI.green][i] }); });
      p.text(j[2].join(' '), cx, 502, 26, { align: 'centre' });
    });
    p.text('Three phase: volts line to line or line to neutral, amps one line at a time', 600, 572, 26, { align: 'centre' });
  }

  /* ---------- 2. one conductor, then both ---------- */
  function around(p, key, x0, x1, y, both, size) { // two conductors carrying the same current in opposite directions
    var gap = 66, low = y + gap, cx = (x0 + x1) / 2, cy = both ? y + gap / 2 : low, ry = both ? 62 : 25, rx = both ? 21 : 14, a = x0 + (x1 - x0) * 0.12;
    jaw(p, cx, cy, rx, ry, false);
    p.line(x0, y, x1, y, LIVE, 8); p.line(x0, low, x1, low, RETURN, 8);
    jaw(p, cx, cy, rx, ry, true);
    p.part(key + 'Arrows', function () { p.arrow([[a, y - 19], [a + 84, y - 19]], CORAL, 5, 15); p.arrow([[a + 84, low + 21], [a, low + 21]], CORAL, 5, 15); });
    p.clamps[key] = { x0: x0, x1: x1, y: [y, low], cx: cx, cy: cy, rx: rx, ry: ry, arrow: a, both: both };
    clampBody(p, key, cx, cy + ry + 5, y + 168, size, both ? '0.0 A' : CURRENT);
  }
  function clampOne(p, tall) {
    var sum = VOLTS + ' \u00f7 ' + LOAD + ' \u03a9 = ' + CURRENT;
    p.clamps = {};
    if (tall) {
      p.title(['Clamp one conductor,', 'not both'], 34, 60, 42, BLUE);
      p.text('One conductor', 34, 184, 30, { bold: true, swipe: HI.green });
      around(p, 'one', 40, 360, 224, false, 30);
      p.text('Reads the', 386, 266, 28); p.text('RMS current', 386, 302, 28); p.text(VOLTS + ' \u00f7 ' + LOAD + ' \u03a9', 386, 352, 26); p.text('= ' + CURRENT, 386, 388, 28, { bold: true });
      p.text('Both conductors', 34, 486, 30, { bold: true, swipe: HI.coral });
      around(p, 'both', 40, 360, 526, true, 30);
      p.text('Equal and', 386, 556, 28); p.text('opposite', 386, 592, 28); p.text('currents', 386, 628, 28); p.text('cancel', 386, 664, 28);
      p.text('0.0 A here does not mean no current', 300, 782, 27, { align: 'centre', bold: true, swipe: HI.yellow });
      return;
    }
    p.title(['Clamp one conductor, not both'], 50, 74, 46, BLUE);
    p.text('One conductor', 310, 156, 34, { align: 'centre', bold: true, swipe: HI.green });
    p.text('Both conductors', 890, 156, 34, { align: 'centre', bold: true, swipe: HI.coral });
    around(p, 'one', 70, 550, 212, false, 34); around(p, 'both', 650, 1130, 212, true, 34);
    p.text('Reads the RMS current', 310, 482, 28, { align: 'centre' });
    p.text('Equal and opposite currents cancel', 890, 482, 28, { align: 'centre' });
    p.text('Training circuit: ' + sum, 50, 536, 27);
    p.text('A reading of 0.0 A here does not mean no current is flowing', 50, 582, 29, { bold: true, swipe: HI.yellow });
  }

  /* ---------- CRO grid. One division is one square ---------- */
  function screen(p, x, y, cell, cols, rows) {
    var w = cell * cols, h = cell * rows, i, a = [], b = [];
    p.box(x, y, w, h, INK, 6, GLASS, 5);
    for (i = 1; i < cols; i++) a.push([x + i * cell, i % 2 ? y + 3 : y + h - 3, true], [x + i * cell, i % 2 ? y + h - 3 : y + 3, true]);
    for (i = 1; i < rows; i++) b.push([i % 2 ? x + 3 : x + w - 3, y + i * cell, true], [i % 2 ? x + w - 3 : x + 3, y + i * cell, true]);
    p.path(a, GRID, 2); p.path(b, GRID, 2);
  }
  // Everything one setting draws: counted squares, limits, trace and numbers. Used for the board and for the moving sketch.
  function view(mode, set) {
    var high = mode === 'height', total = high ? SIGNAL.vpp / set : SIGNAL.ms / set, tall = high ? total : SIGNAL.vpp / 100, zero = high ? tall / 2 - Math.ceil(tall / 2 - 1e-9) : 0;
    return { set: set, total: total, tall: tall, zero: zero, low: zero - tall / 2, wide: SIGNAL.ms / (high ? 5 : set) };
  }
  function squares(s, v, mode) { // [x, y, width, height, words] for each counted division
    var out = [], n, part, mid = s.y + s.cell * ROWS / 2;
    for (n = 0; n < v.total - 1e-9; n++) {
      part = Math.min(1, v.total - n);
      out.push(mode === 'height' ? [s.x + s.cell * 9, mid - (v.low + n + part) * s.cell, s.cell, part * s.cell, part > 0.999 ? String(n + 1) : '+' + num(part)]
        : [s.x + s.cell * n, mid + s.cell * 3, s.cell * part, s.cell, String(n + 1)]);
    }
    return out;
  }
  function counted(q) { return [[q[0], q[1], true], [q[0] + q[2], q[1], true], [q[0] + q[2], q[1] + q[3], true], [q[0], q[1] + q[3], true], [q[0], q[1], true]]; }
  function numberAt(s, q, mode) { return mode === 'height' ? [s.x + s.cell * COLS + 14, q[1] + q[3] / 2 + s.size * 0.46, 'left'] : [q[0] + q[2] / 2, q[1] + q[3] / 2 + s.size * 0.46, 'centre']; }
  function limits(s, v, mode) {
    var mid = s.y + s.cell * ROWS / 2;
    return mode === 'height' ? [v.low + v.tall, v.low].map(function (d) { return [s.x + 4, mid - d * s.cell, s.x + s.cell * COLS - 4, mid - d * s.cell]; })
      : [0, v.wide].map(function (d) { return [s.x + d * s.cell + (d ? 0 : 3), s.y + s.cell, s.x + d * s.cell + (d ? 0 : 3), s.y + s.cell * ROWS - 4]; });
  }
  function trace(s, v, upTo) {
    var pts = [], i, n = Math.max(1, Math.ceil(upTo * 6)), mid = s.y + s.cell * ROWS / 2, u;
    for (i = 0; i <= n; i++) { u = upTo * i / n; pts.push([s.x + u * s.cell, mid - (v.zero + v.tall / 2 * Math.sin(u / v.wide * Math.PI * 2)) * s.cell]); }
    return pts;
  }
  function words(mode, v) {
    var c = num(v.total);
    return mode === 'height' ? ['Set: ' + v.set + ' V/div', c + ' divisions', 'V_p_p = ' + c + ' \u00d7 ' + v.set] : ['Set: ' + v.set + ' ms/div', c + ' divisions', 'T = ' + c + ' \u00d7 ' + v.set];
  }
  function count(p, mode, x, y, cell, size, spots) { // spots: where the three changing lines go
    var s = p.screen = { x: x, y: y, cell: cell, size: size }, high = mode === 'height', v = view(mode, high ? 100 : 5), w = words(mode, v);
    screen(p, x, y, cell, COLS, ROWS);
    p.part('squares', function () { squares(s, v, mode).forEach(function (q) { p.path(counted(q), AMBER, 3, { fill: HI.yellow }); }); });
    p.part('limits', function () { limits(s, v, mode).forEach(function (q) { p.line(q[0], q[1], q[2], q[3], AMBER, 4); }); });
    p.part('trace', function () { p.path(trace(s, v, COLS), TRACE, 6); });
    p.part('numbers', function () { squares(s, v, mode).forEach(function (q) { var a = numberAt(s, q, mode); p.text(q[4], a[0], a[1], size, { align: a[2], bold: true }); }); });
    p.spots = spots; p.mode = mode;
    spots.forEach(function (q, i) { p.part('word' + i, function () { p.text(w[i], q[0], q[1], q[2], { bold: i < 2, swipe: i ? null : HI.blue }); }); });
  }

  /* ---------- 3. height gives volts ---------- */
  function height(p, tall) {
    if (tall) {
      p.title(['Count up for volts'], 34, 62, 44, TRACE);
      count(p, 'height', 26, 112, 49, 25, [[34, 552, 29], [320, 552, 29], [34, 606, 34]]);
      p.text('= ' + SIGNAL.vpp + ' V', 396, 614, 38, { bold: true }); p.ring(464, 598, 108, 38, CORAL, 5);
      p.text('Peak to peak: lowest point to highest', 34, 672, 26); p.text('Small step = 0.2 div', 34, 706, 26);
      p.text('Change V/div and the count', 34, 746, 27, { swipe: HI.green }); p.text('changes. The voltage does not', 34, 784, 27, { swipe: HI.green });
      return;
    }
    p.title(['Count up for volts'], 50, 74, 46, TRACE);
    count(p, 'height', 60, 130, 53, 28, [[724, 168, 34], [724, 268, 36], [724, 342, 38]]);
    p.text('Count from lowest to highest', 724, 220, 27);
    p.text('= ' + SIGNAL.vpp + ' V peak to peak', 736, 414, 34, { bold: true }); p.ring(902, 400, 206, 44, CORAL, 6);
    p.text('Small step = 0.2 div', 724, 482, 27);
    p.text('Change V/div: the count changes,', 724, 532, 26, { swipe: HI.green }); p.text('the voltage does not', 724, 572, 26, { swipe: HI.green });
  }

  /* ---------- 4. width gives time ---------- */
  function width(p, tall) {
    var hz = 1000 / SIGNAL.ms, f = 'f = 1 \u00f7 T = 1 \u00f7 ' + num(SIGNAL.ms / 1000, 3);
    if (tall) {
      p.title(['Count across for time'], 34, 62, 44, TRACE);
      count(p, 'width', 26, 112, 49, 25, [[34, 552, 29], [320, 552, 29], [34, 604, 32]]);
      p.text('= ' + SIGNAL.ms + ' ms', 262, 604, 34, { bold: true });
      p.text(f, 34, 662, 32); p.text('= ' + num(hz) + ' Hz', 384, 662, 36, { bold: true }); p.ring(450, 645, 106, 34, CORAL, 5);
      p.text('T is one full cycle, in seconds here', 34, 710, 25);
      p.text('Change ms/div and the count', 34, 746, 27, { swipe: HI.green }); p.text('changes. The time does not', 34, 782, 27, { swipe: HI.green });
      return;
    }
    p.title(['Count across for time'], 50, 74, 46, TRACE);
    count(p, 'width', 60, 130, 53, 28, [[660, 168, 34], [660, 268, 36], [660, 338, 36]]);
    p.text('Count one full cycle', 660, 220, 27);
    p.text('= ' + SIGNAL.ms + ' ms', 896, 338, 38, { bold: true });
    p.text(f, 660, 412, 34); p.text('= ' + num(hz) + ' Hz', 1020, 414, 38, { bold: true }); p.ring(1088, 397, 98, 44, CORAL, 6);
    p.text('Change ms to seconds first', 660, 466, 27);
    p.text('Change ms/div: the count changes,', 660, 526, 28, { swipe: HI.green }); p.text('the time does not', 660, 570, 28, { swipe: HI.green });
  }

  /* ---------- 5. screen height to meter reading, with a DC level beside it ---------- */
  function reading(p, tall) {
    var s = supply(), mains = [s.volts + '/' + s.line + ' V nominal at ' + s.hz + ' Hz', s.volts + ' V RMS: ' + num(2 * Math.SQRT2 * s.volts) + ' V peak to peak', s.site + '/' + s.siteLine + ' V still very standard on site'], sums = ['V_p_p = 3.4 \u00d7 100 = ' + SIGNAL.vpp + ' V', 'V_m = ' + SIGNAL.vpp + ' \u00f7 2 = ' + PEAK + ' V', 'V_r_m_s = ' + PEAK + ' \u00f7 \u221a2 = ' + VOLTS];
    function graph(x, w, y, amp, size) {
      p.line(x, y - amp - 12, x, y + amp + 12, INK, 4); p.line(x, y, x + w, y, INK, 4);
      p.part('wave', function () { p.sine(x, y, w, amp, 0, 1, TRACE, 6); });
      p.part('rms', function () { p.line(x, y - amp / Math.SQRT2, x + w, y - amp / Math.SQRT2, FIELD, 4); });
      p.text('RMS', x + w + 10, y - amp / Math.SQRT2 + size * 0.45, size, { color: FIELD, bold: true });
      p.graph = { x: x, w: w, y: y, amp: amp };
    }
    function flat(x, y, cell) { // 100 V/div, zero on the middle line
      screen(p, x, y, cell, 5, 4);
      p.text('0', x - 8, y + cell * 2 + 11, 24, { align: 'right' });
      p.line(x + 3, y + cell * 2, x + cell * 5 - 3, y + cell * 2, INK, 4);
      p.part('dc', function () { p.line(x + 3, y + cell, x + cell * 5 - 3, y + cell, TRACE, 7); });
      p.flat = { x: x + 3, y: y + cell, w: cell * 5 - 6 };
    }
    if (tall) {
      p.title(['The meter does not', 'show peak to peak'], 34, 58, 40, FIELD);
      graph(44, 240, 236, 70, 25);
      p.text('True-RMS meter', 482, 196, 25, { align: 'centre' }); p.meter = display(p, 'meter', VOLTS, 482, 216, 32);
      sums.forEach(function (t, i) { step(p, i, t, 44, 368 + i * 50, 30, { bold: i === 2 }); });
      flat(56, 506, 30);
      p.text('DC: a flat line', 234, 536, 28, { bold: true }); p.text('1 div \u00d7 100 = ' + SIGNAL.dc + ' V', 234, 574, 28); p.text('No cycle, so no period', 234, 610, 26);
      p.text('This trace is not mains', 34, 660, 28, { bold: true, swipe: HI.coral });
      mains.forEach(function (t, i) { p.text(t, 34, 696 + i * 30, 24); });
      p.text('Standard: AS/NZS TBC', 34, 787, 23, { color: GREY }); p.text('Standard: IEC TBC', 330, 787, 23, { color: GREY });
      return;
    }
    p.title(['The meter does not show peak to peak'], 50, 74, 46, FIELD);
    graph(70, 330, 240, 96, 28);
    p.text('True-RMS meter', 600, 178, 26, { align: 'centre' }); p.meter = display(p, 'meter', VOLTS, 600, 200, 36);
    sums.forEach(function (t, i) { step(p, i, t, 744, 180 + i * 72, 29, { bold: i === 2 }); });
    flat(80, 398, 38);
    p.text('DC: a flat line above zero', 300, 428, 29, { bold: true }); p.text('1 div \u00d7 100 V/div = ' + SIGNAL.dc + ' V', 300, 474, 29); p.text('No cycle, so no period', 300, 520, 27);
    p.text('This trace is not mains', 744, 394, 30, { bold: true, swipe: HI.coral });
    mains.forEach(function (t, i) { p.text(t, 744, 438 + i * 35, 22); });
    p.text('Standard: AS/NZS TBC', 744, 548, 24, { color: GREY }); p.text('Standard: IEC TBC', 744, 582, 24, { color: GREY });
  }

  /* ---------- 6. the safe order, drawn with the supply off ---------- */
  function safe(p, tall) {
    var order = ['Check meter, leads, rating', 'Set function and range', 'Place probes, supply off', 'Supply on, take reading', 'Supply off, probes off'];
    function bench(x, y, cx, k, size) { // supply box at the left
      p.box(x, y - 26, 96, 98, INK, 5, STEEL2, 8);
      p.part('lamp', function () { p.oval(x + 48, y + 4, 15, 15, INK, 4, PAPER); });
      p.part('off', function () { p.text('Off', x + 48, y + 56, 25, { align: 'centre', bold: true }); });
      p.bench = multimeter(p, 'b', x + 99, cx, y, k, size, '0.0 V');
      p.bench.lamp = [x + 48, y + 4]; p.bench.word = [x + 48, y + 56];
    }
    function list(x, y, gap, size) {
      order.forEach(function (t, i) { p.text(String(i + 1), x, y + i * gap, size, { bold: true, color: BLUE }); step(p, i, t, x + 36, y + i * gap, size); });
    }
    if (tall) {
      p.title(['Set up safely'], 34, 62, 44, CORAL);
      bench(34, 156, 236, 0.86, 25);
      p.text('CAT III or', 392, 168, 27); p.text('CAT IV meter,', 392, 204, 27); p.text('shrouded', 392, 240, 27); p.text('probes', 392, 276, 27);
      list(34, 418, 46, 28);
      p.text('Isolate, prove dead where you can', 34, 654, 25, { color: CORAL }); p.text('Live tests: authorised, WHS only', 34, 688, 25, { color: CORAL });
      p.text('CRO earth clip: never on live', 34, 722, 25, { color: CORAL });
      p.text('Standard: AS/NZS 4836:2023, clause TBC', 34, 758, 23, { color: GREY }); p.text('Standard: IEC TBC', 34, 788, 23, { color: GREY });
      return;
    }
    p.title(['Set up safely'], 50, 74, 46, CORAL);
    bench(56, 176, 310, 1, 28);
    p.text('CAT III or IV, shrouded probes', 50, 474, 28);
    p.text('Service call: rated meter first', 50, 520, 28);
    list(600, 150, 54, 32);
    p.text('Isolate, prove dead where you can', 600, 432, 28, { color: CORAL });
    p.text('Live tests: authorised, WHS only', 600, 476, 28, { color: CORAL });
    p.text('CRO earth clip: never on live', 600, 520, 28, { color: CORAL });
    p.text('Standard: AS/NZS 4836:2023, clause TBC', 50, 572, 24, { color: GREY }); p.text('Standard: IEC TBC', 640, 572, 24, { color: GREY });
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: pick, title: 'Pick the Right Instrument', about: function () { return 'Three jobs and three instruments. For voltage, a multimeter with its probes across two points reads ' + VOLTS + ' RMS. For current, a clamp meter with its jaw around one conductor reads ' + CURRENT + ' RMS without breaking into the circuit. For wave shape, a CRO, or cathode-ray oscilloscope, shows shape, height and time. On three-phase, voltage is read line to line or line to neutral, and current one line conductor at a time. The values are from an isolated training circuit.'; } },
    { draw: clampOne, title: 'Clamp One Conductor, Not Both', about: function () { return 'The same two conductors are drawn twice. They carry equal currents in opposite directions. A clamp meter around one conductor reads ' + CURRENT + ' RMS. Around both conductors the two opposite currents cancel, so it reads 0.0 amps even though current is flowing. In the training circuit ' + num(VRMS) + ' volts divided by ' + LOAD + ' ohms is ' + CURRENT + '. The arrows show one moment. The current changes direction every half cycle.'; } },
    { draw: height, title: 'Count Up for Volts', about: function () { return 'A CRO screen 10 divisions wide and 8 high, set to 100 volts per division. The trace is moved so its lowest point sits on a grid line. It is 3.4 divisions from lowest to highest. 3.4 times 100 is ' + SIGNAL.vpp + ' volts peak to peak. Each division has five small steps of 0.2. In the moving sketch the setting changes to 200 volts per division. The trace is then 1.7 divisions high, and 1.7 times 200 is still ' + SIGNAL.vpp + ' volts.'; } },
    { draw: width, title: 'Count Across for Time', about: function () { return 'The same CRO screen set to 5 milliseconds per division. One full cycle is 4 divisions wide. 4 times 5 is ' + SIGNAL.ms + ' milliseconds, or 0.02 seconds. Frequency is 1 divided by 0.02, which is 50 hertz. In the moving sketch the setting changes to 10 milliseconds per division. One cycle is then 2 divisions wide, and 2 times 10 is still ' + SIGNAL.ms + ' milliseconds.'; } },
    { draw: reading, title: 'The Meter Does Not Show Peak to Peak', about: function () { var s = supply(); return 'The trace is ' + SIGNAL.vpp + ' volts peak to peak. Half of that is the peak, ' + PEAK + ' volts. ' + PEAK + ' divided by root 2 is ' + num(VRMS) + ' volts RMS, which is what a true-RMS multimeter shows. Dividing by root 2 is for a sine wave only. A second small screen shows DC as a flat line one division above zero. At 100 volts per division that is ' + SIGNAL.dc + ' volts. It has no cycle, so it has no period. The training trace is not mains. Australian nominal supply is ' + s.volts + '/' + s.line + ' volts at ' + s.hz + ' hertz. ' + s.volts + ' volts RMS is ' + num(2 * Math.SQRT2 * s.volts) + ' volts peak to peak. ' + s.site + '/' + s.siteLine + ' volts is still very standard on site. Standard: AS/NZS, to be confirmed (TBC). Standard: IEC, separate, to be confirmed (TBC).'; } },
    { draw: safe, title: 'Set Up Safely', about: function () { return 'A training supply, drawn off, with a multimeter placed across its two test points. The safe order is: 1, check the meter, leads and rating. 2, set the function and range before connecting. 3, place the probes with the supply off. 4, turn the supply on, read, and write down the units. 5, turn the supply off, then take the probes off. Use a CAT III or CAT IV meter with the right category and voltage rating, and shrouded probes. Isolate and prove dead wherever the job allows. Live tests are only for authorised people under WHS procedures. A CRO earth clip may be connected to earth, so never put it on a live point. On a service call, check a workshop power circuit or motor supply with a properly rated meter and scope before trusting any reading. Safe working practice: AS/NZS 4836:2023, clause to be confirmed. IEC is separate, reference to be confirmed. This is a simulation, not an instruction to work on live equipment.'; } }
  ];

  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('AC-02 board index must be 0 to ' + (BOARDS.length - 1));
    var p = new Pen(portrait ? 600 : 1200, portrait ? 800 : 600);
    p.parts = {}; p.steps = [];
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



    // Highlights the written steps one after another. Returns the step number and the seconds spent on it.
    function stepper(each) {
      var count = p.steps.length, T = each * count + 1;
      var bands = p.steps.map(function (q, i) { return path(under('step' + i), 'M0 0', i === count - 1 ? HI.yellow : HI.green, q.h * 0.85); });
      return function (t) {
        var u = wrap(t, T), now = Math.min(count - 1, Math.floor(u / each));
        bands.forEach(function (el, i) {
          var q = p.steps[i], k = ease((u - i * each) / 0.8), pad = q.h * 0.4;
          el.setAttribute('d', seg(q.x + pad, q.y, q.x + pad + Math.max(1, (q.w - pad * 2) * k), q.y));
          show(el, k ? (i === count - 1 ? T - u : 1 - (u - (i + 1) * each) / 0.5) : 0);
        });
        return { at: now, s: u - now * each, end: T - u };
      };
    }

    // Marks on a conductor that shuffle back and forth, as alternating current does.
    function shuffle(g, x0, x1, y, way) {
      var n = Math.floor((x1 - x0 - 30) / 34), list = [];
      for (var i = 0; i < n; i++) list.push(dot(g, 3.4, PAPER, PAPER));
      return function (t) { list.forEach(function (el, i) { place(el, x0 + 15 + (x1 - x0 - 30) * (i + 0.5) / n - way * 11 * Math.cos(t * TAU / 2.4), y); }); };
    }

    /* ---------- 1. each instrument takes its turn ---------- */
    function pickSketch() {
      var EACH = 4, tools = p.tools, s = tools[2].trace, g = after('tool1');
      var flows = [shuffle(g, tools[1].x0, tools[1].cx - 26, tools[1].wires[0], 1), shuffle(g, tools[1].x0, tools[1].cx - 26, tools[1].wires[1], -1), shuffle(g, tools[1].cx + 26, tools[1].x1, tools[1].wires[0], 1), shuffle(g, tools[1].cx + 26, tools[1].x1, tools[1].wires[1], -1)];
      hide('sTrace');
      var beam = path(after('sTrace'), 'M0 0', TRACE, 5), spot = dot(after('sTrace'), 5, INK), over = top();
      var rings = [0, 2].map(function (i) { return tools[i].points.map(function (q) { return path(over, round(q[0], q[1], 17, 17, 0, TAU, 0).map(function (a, n) { return (n ? 'L' : 'M') + n1(a[0]) + ' ' + n1(a[1]); }).join(''), CORAL, 4); }); });
      frames.push(function (t) {
        var u = wrap(t, EACH * 3), now = Math.floor(u / EACH), k = u - now * EACH, d = '', n, v, end = wrap(t / 2.4, 1);
        [0, 1, 2].forEach(function (i) { fade('tool' + i, i === now ? 0.4 + 0.6 * ease(k / 0.5) : i === (now + 2) % 3 ? 1 - 0.6 * ease(k / 0.5) : 0.4); fade('name' + i, i === now ? 1 : 0.4); });
        hide('sTrace');
        flows.forEach(function (f) { f(t); });
        for (n = 0; n <= 48; n++) { v = n / 48; d += (n ? 'L' : 'M') + n1(s.x + s.w * v) + ' ' + n1(s.y - s.amp * Math.sin(TAU * 2 * v)); }
        beam.setAttribute('d', d); show(beam, now === 2 ? 1 : 0.4); place(spot, s.x + s.w * end, s.y - s.amp * Math.sin(TAU * 2 * end)); show(spot, now === 2 ? 1 : 0.4);
        rings.forEach(function (pair, i) { pair.forEach(function (el) { show(el, now === i * 2 ? 0.5 + 0.5 * Math.sin(t * 5) : 0); }); });
      });
    }

    /* ---------- 2. same currents in both pictures. The clamp senses only what is left over ---------- */
    function clampSketch() {
      ['one', 'both'].forEach(function (key) {
        var c = p.clamps[key], g = after(key + 'Arrows'), near = c.cx - 34, far = c.cx + 34;
        hide(key + 'Arrows');
        var runs = [];
        c.y.forEach(function (y, i) { runs.push(shuffle(g, c.x0, near, y, i ? -1 : 1), shuffle(g, far, c.x1, y, i ? -1 : 1)); });
        var arrows = c.y.map(function () { return path(g, 'M0 0', CORAL, 5); });
        var glow = path(after(key + 'Arrows'), round(c.cx, c.cy, c.rx, c.ry, Math.PI * 1.5, -Math.PI, 0).map(function (a, n) { return (n ? 'L' : 'M') + n1(a[0]) + ' ' + n1(a[1]); }).join(''), HI.yellow, 5);
        frames.push(function (t) {
          var i = Math.sin(t * TAU / 2.4 + 0.9); // the speed of the marks, so arrows and marks agree
          runs.forEach(function (f) { f(t + 0.9 * 2.4 / TAU); });
          arrows.forEach(function (el, n) {
            var way = n ? -1 : 1, y = c.y[n] + (n ? 21 : -19), mid = c.arrow + 42, tip = mid + way * i * 42, back = mid - way * i * 42, h = way * i > 0 ? -1 : 1;
            el.setAttribute('d', seg(back, y, tip, y) + 'M' + n1(tip + h * 13) + ' ' + n1(y - 8) + 'L' + n1(tip) + ' ' + n1(y) + 'L' + n1(tip + h * 13) + ' ' + n1(y + 8)); show(el, Math.abs(i) * 3);
          });
          show(glow, c.both ? 0 : Math.abs(i));
        });
      });
    }

    /* ---------- 3 and 4. two settings, two counts, one answer ---------- */
    function countSketch() {
      var s = p.screen, mode = p.mode, HALF = 7, names = ['squares', 'limits', 'trace', 'numbers', 'word0', 'word1', 'word2'];
      names.forEach(hide);
      var low = under('squares'), mid = after('trace'), over = top();
      var says = p.spots.map(function (q, i) { return live(over, q[0], q[1], q[2], { bold: i < 2 }); });
      var sets = (mode === 'height' ? [100, 200] : [5, 10]).map(function (set) {
        var v = view(mode, set), a = group(low), b = group(mid);
        return {
          v: v, a: a, b: b, words: words(mode, v),
          squares: squares(s, v, mode).map(function (q) {
            var at = numberAt(s, q, mode), box = path(a, curve(counted(q)), AMBER, 3, HI.yellow), g = group(b);
            live(g, at[0], at[1], s.size, { align: at[2], bold: true })(q[4]);
            return { box: box, number: g };
          }),
          lines: limits(s, v, mode).map(function (q) { return path(a, seg(q[0], q[1], q[2], q[3]), AMBER, 4); }),
          ghost: path(b, curve(trace(s, v, COLS)), TRACE, 5), beam: path(b, 'M0 0', TRACE, 6), nib: dot(b, 9, TRACE)
        };
      });
      frames.push(function (t) {
        var u = wrap(t, HALF * 2), now = Math.floor(u / HALF), k = u - now * HALF;
        sets.forEach(function (q, n) { // the setting out of view waits at its start
          var own = n === now ? k : 0, pts = trace(s, q.v, Math.max(0.01, COLS * clamp(own / 4.5))), end = pts[pts.length - 1];
          show(q.a, n === now ? 1 : 0); show(q.b, n === now ? 1 : 0); show(q.ghost, 0.3);
          q.beam.setAttribute('d', curve(pts)); place(q.nib, end[0], end[1]);
          q.squares.forEach(function (d, i) { var on = ease((own - 0.6 - i * 0.8) / 0.4); show(d.box, 0.2 + 0.8 * on); show(d.number, on); });
        });
        sets[now].words.forEach(function (w, n) { says[n](w); });
      });
    }

    /* ---------- 5. peak to peak, peak, then RMS on the wave. The DC beam stays level ---------- */
    function readingSketch() {
      var q = p.graph, steps = stepper(3.4), g = after('rms'), x = q.x + q.w / 4, up = q.y - q.amp, down = q.y + q.amp, h = q.amp / Math.SQRT2, f = p.flat, m = p.meter;
      function arrow(b, x, y1, y2, color) { return path(b, seg(x, y1, x, y2) + 'M' + n1(x - 8) + ' ' + n1(y2 + 13) + 'L' + n1(x) + ' ' + n1(y2) + 'L' + n1(x + 8) + ' ' + n1(y2 + 13), color, 6); }
      var marks = [group(g), group(g), group(g)];
      arrow(marks[0], q.x + q.w / 2, down, up, CORAL); path(marks[0], seg(x, up, q.x + q.w / 2 + 14, up) + seg(q.x + q.w / 2 - 14, down, q.x + q.w * 0.75, down), CORAL, 3);
      arrow(marks[1], x, q.y, up, CORAL);
      path(marks[2], seg(q.x, q.y - h, q.x + q.w, q.y - h), FIELD, 9);
      var spot = dot(after('wave'), 9, TRACE), ring = path(top(), 'M' + n1(m.x - m.w / 2 - 7) + ' ' + n1(m.y - m.size * 1.28 - 7) + 'h' + n1(m.w + 14) + 'v' + n1(m.h + 14) + 'h' + n1(-m.w - 14) + 'Z', CORAL, 5);
      fade('dc', 0.3);
      var beam = path(after('dc'), 'M0 0', TRACE, 7), end = dot(after('dc'), 8, TRACE);
      frames.push(function (t) {
        var r = steps(t), u = wrap(t / 4, 1);
        marks.forEach(function (el, i) { show(el, i === r.at ? Math.min(0.1 + r.s / 0.5, i === 2 ? r.end : 3.4 - r.s) * 2 : 0); });
        show(ring, r.at === 2 ? Math.min(r.s / 0.5, r.end) : 0);
        place(spot, q.x + q.w * u, q.y - q.amp * Math.sin(TAU * u));
        beam.setAttribute('d', seg(f.x, f.y, f.x + Math.max(0.1, f.w * u), f.y)); place(end, f.x + f.w * u, f.y);
      });
    }

    /* ---------- 6. the five steps in order. The supply is on only while the probes are in place ---------- */
    function safeSketch() {
      var b = p.bench, steps = stepper(3), r = b.read;
      hide('lamp'); hide('off'); hide('bRead');
      var g = after('off'), lamp = dot(g, 15, PAPER, INK), red = dot(g, 15, '#e2392c', INK), word = live(g, b.word[0], b.word[1], 25, { align: 'centre', bold: true }), say = live(after('bRead'), r.x, r.y, r.size, { align: 'centre', bold: true });
      place(lamp, b.lamp[0], b.lamp[1]); place(red, b.lamp[0], b.lamp[1]);
      frames.push(function (t) {
        var s = steps(t), on = s.at === 3 && s.s > 0.6;
        var placed = s.at < 2 ? 0 : s.at === 2 ? ease((s.s - 0.4) / 1.2) : s.at === 3 ? 1 : 1 - ease((s.s - 1.4) / 1.2);
        move('bLeads', 'translate(0 ' + n2(22 * (1 - placed)) + ')'); fade('bLeads', 0.45 + 0.55 * placed);
        show(red, on ? 0.85 + 0.15 * Math.sin(t * 6) : 0); word(on ? 'On' : 'Off');
        say(s.at < 1 ? '' : on ? VOLTS : '0.0 V');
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
    try { [pickSketch, clampSketch, countSketch, countSketch, readingSketch, safeSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     The bench shows the AC signal only, so signal stays ac. V/div, ms/div and count carry over to 2D & Graphs. */
  var VIEWS = [
    { job: 'volts', meter: 'multi', place: 'across', on: true },             // reads RMS volts
    { job: 'amps', meter: 'clamp', place: 'both', on: true },                // reads 0.0 A. The apprentice moves the clamp
    { job: 'shape', meter: 'cro', place: 'across', on: true },               // counting height
    { job: 'shape', meter: 'cro', place: 'across', on: true, count: 'width' }, // counting one cycle
    { job: 'volts', meter: 'multi', place: 'across', on: true },             // the RMS reading for the same trace
    { job: 'volts', meter: 'multi', place: 'across', on: false }             // unchecked and off, so the safe steps are still to do
  ];
  function preset(point) {
    var q = VIEWS[point - 1];
    if (!q) throw new RangeError('AC-02 preset point must be 1 to ' + VIEWS.length);
    return { vdiv: '100', tdiv: '5', count: q.count || 'height', signal: 'ac', job: q.job, meter: q.meter, place: q.place, checked: q.on, power: q.on, vpp: SIGNAL.vpp, period: SIGNAL.ms, phase: 0, angle: 0, playing: q.on };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['ac-02'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
