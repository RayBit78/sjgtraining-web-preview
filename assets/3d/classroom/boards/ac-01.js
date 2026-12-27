/* ENG-EMT-001 · Studio v1 rollout · boards/ac-01.js · LESSON-AC-01
   The AC waveform: peak, RMS, average and period. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['ac-01'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet, pen and sketch harness are local copies of the shared ones in boards/mch-02.js.
   Needs shell/course.js for the supply values. Values use the same relations as labs/ac-01.js. Teaching sketches, not design data. */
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

  /* ---------- lesson colours and numbers ---------- */
  var AC = '#c4551a', DC = '#0a6a80', RMS = '#7a48c2', PALE_RMS = '#dccdf5', HOT = '#e0662a';
  var OHMS = 57.6, AVERAGE = 0.637; // heater and rounded 2 / pi, as in labs/ac-01.js
  function wave(rms) { var m = rms * Math.SQRT2; return { rms: rms, m: m, pp: 2 * m, av: AVERAGE * m, watts: rms * rms / OHMS, at: function (deg) { return m * Math.sin(deg * RAD); } }; }

  /* ---------- 1. a turning coil draws the wave. N above, S below, side A starts at the right and rises ---------- */
  var START = 45;
  function coil(p, cx, cy, R, size) {
    var a = START * RAD, ax = cx + R * Math.cos(a), ay = cy - R * Math.sin(a), bx = 2 * cx - ax, by = 2 * cy - ay, q = R * 0.17;
    [-1, 1].forEach(function (side) {
      var pts = [[cx - R * 0.95, cy + side * R * 1.75, true], [cx + R * 0.95, cy + side * R * 1.75, true]], i, x;
      for (i = 0; i <= 8; i++) { x = 0.95 - 1.9 * i / 8; pts.push([cx + R * x, cy + side * R * Math.sqrt(1.7424 - x * x), i === 0 || i === 8]); }
      pts.push(pts[0]);
      p.path(pts, INK, 4, { fill: side < 0 ? HI.coral : HI.blue });
      p.text(side < 0 ? 'N' : 'S', cx, cy + side * R * 1.53 + size * 0.5, size, { align: 'centre', bold: true });
    });
    [-0.55, 0, 0.55].forEach(function (x) { var y = Math.sqrt(1.7424 - x * x) - 0.09; p.arrow([[cx + R * x, cy - R * y], [cx + R * x, cy + R * y]], GREY, 3, 12); });
    p.text('Field', cx + R * 0.95 + 12, cy - R * 1.36, size * 0.9, { color: GREY });
    p.part('coil', function () { p.line(bx, by, ax, ay, COPPER, 9); p.oval(cx, cy, R * 0.08, R * 0.08, INK, 4, STEEL2); });
    p.part('marks', function () { // dot: the voltage acts out of the board. Cross: into it
      p.oval(ax, ay, q, q, INK, 4, '#ffd3a6'); p.oval(ax, ay, q * 0.25, q * 0.25, INK, 4, INK);
      p.oval(bx, by, q, q, INK, 4, PAPER); p.line(bx - q * 0.5, by - q * 0.5, bx + q * 0.5, by + q * 0.5, INK, 4); p.line(bx + q * 0.5, by - q * 0.5, bx - q * 0.5, by + q * 0.5, INK, 4);
    });
    p.part('letter', function () { p.text('A', ax - q - 9, ay + size * 0.42, size, { align: 'right', bold: true }); });
    p.part('angle', function () { p.text('Coil at ' + START + '\u00b0', cx, cy + R * 1.75 + size * 1.25, size, { align: 'centre' }); });
    p.coil = { cx: cx, cy: cy, R: R, q: q, size: size, text: [cx, cy + R * 1.75 + size * 1.25] };
  }
  function coilWave(p, x, w, size) {
    var c = p.coil, y = c.cy, dx = x + w * START / 360, dy = y - c.R * Math.sin(START * RAD);
    p.line(x, y - c.R - 14, x, y + c.R + 14, INK, 4); p.line(x, y, x + w, y, INK, 4);
    [0, 90, 180, 270, 360].forEach(function (deg) {
      if (deg) p.line(x + w * deg / 360, y - 7, x + w * deg / 360, y + 7, INK, 4);
      p.text(deg + '\u00b0', x + w * deg / 360, y + c.R + 20 + size, size, { align: 'centre' });
    });
    p.part('wave', function () { p.sine(x, y, w, c.R, 0, 1, AC, 7); });
    p.part('link', function () { p.line(c.cx + c.R * Math.cos(START * RAD) + c.q + 5, dy, dx - 10, dy, GREY, 3); });
    p.part('dot', function () { p.oval(dx, dy, 9, 9, INK, 4, HI.yellow); });
    p.wave = { x: x, w: w };
  }
  function turning(p, tall) {
    if (tall) {
      p.title(['One turn of the coil', 'draws one sine wave'], 34, 60, 40, AC);
      coil(p, 142, 334, 88, 27);
      coilWave(p, 272, 286, 23);
      p.text('90\u00b0: sides cut straight across the', 34, 576, 26); p.text('field, so voltage is at its peak', 34, 610, 26);
      p.text('0\u00b0 and 180\u00b0: sides move along the', 34, 658, 26); p.text('field, so the voltage is zero', 34, 692, 26);
      p.text('v = V_m \u00d7 sin \u03b8', 40, 760, 40, { bold: true, swipe: HI.yellow }); p.text('\u03b8 = coil angle', 384, 758, 25);
      return;
    }
    p.title(['One turn of the coil draws one sine wave'], 50, 74, 46, AC);
    coil(p, 200, 346, 110, 30);
    coilWave(p, 420, 680, 25);
    p.text('90\u00b0: sides cut straight across the field, so peak voltage', 420, 176, 27);
    p.text('v = V_m \u00d7 sin \u03b8', 812, 272, 40, { bold: true, swipe: HI.yellow }); p.text('\u03b8 = coil angle', 812, 322, 25);
    p.text('0\u00b0 and 180\u00b0: sides move along the field, so 0 V', 420, 562, 27);
  }

  /* ---------- 2. peak, peak to peak, instantaneous and RMS on one wave ---------- */
  var MOMENT = 60;
  function anatomy(p, x, w, y, amp, tagX, size) {
    var mx = x + w * MOMENT / 360, my = y - amp * Math.sin(MOMENT * RAD), px = x + w / 4;
    p.line(x, y - amp - 16, x, y + amp + 16, INK, 4); p.line(x, y, tagX - 16, y, INK, 4);
    p.line(px + 6, y - amp, tagX + 10, y - amp, GREY, 2.5); p.line(x + w * 0.75 + 6, y + amp, tagX + 10, y + amp, GREY, 2.5);
    p.part('wave', function () { p.sine(x, y, w, amp, 0, 1, AC, 7); });
    p.part('peak', function () { p.dim(px, y - 3, px, y - amp + 6, CORAL, 5); p.text('V_m', px + 14, y - amp * 0.3, size, { color: CORAL, bold: true }); });
    p.part('whole', function () { p.dim(tagX, y + amp - 3, tagX, y - amp + 3, BLUE, 5); });
    p.part('moment', function () { p.line(mx, y - 3, mx, my + 9, GREEN, 5); p.oval(mx, my, 9, 9, INK, 4, HI.green); });
    p.part('momentName', function () { p.text('v', mx - 9, y - amp * 0.14, size, { color: GREEN, bold: true, align: 'right' }); });
    p.wave = { x: x, w: w, y: y, amp: amp, tagX: tagX };
  }
  function names(p, tall) {
    var s = supply(), v = wave(s.volts), at = 'At ' + MOMENT + '\u00b0, v = ' + num(v.at(MOMENT)) + ' V';
    var mains = s.volts + '/' + s.line + ' V nominal at ' + s.hz + ' Hz', site = s.site + '/' + s.siteLine + ' V still very standard on site';
    if (tall) {
      p.title(['Name the parts', 'of the wave'], 34, 60, 42, AC);
      anatomy(p, 46, 430, 288, 104, 506, 27);
      p.text('V_p_p', 520, 270, 27, { color: BLUE, bold: true });
      p.text('Peak: ' + s.volts + ' \u00d7 \u221a2 = ' + num(v.m) + ' V', 34, 456, 29, { color: CORAL, bold: true });
      p.text('Peak to peak: 2 \u00d7 V_m = ' + num(v.pp) + ' V', 34, 502, 29, { color: BLUE, bold: true });
      p.text('Double the unrounded peak', 34, 536, 23);
      p.part('now', function () { p.text(at, 34, 584, 29, { color: GREEN, bold: true }); });
      p.nowAt = [34, 584, 29];
      p.text('That is one instant on the wave', 34, 616, 23);
      p.text(s.volts + ' V is the RMS value', 34, 662, 29, { bold: true, swipe: PALE_RMS });
      p.text(mains, 34, 704, 25); p.text(site, 34, 738, 25);
      p.text('Standard: AS/NZS TBC', 34, 782, 23, { color: GREY }); p.text('Standard: IEC TBC', 330, 782, 23, { color: GREY });
      return;
    }
    p.title(['Name the parts of the wave'], 50, 74, 46, AC);
    anatomy(p, 80, 540, 330, 148, 660, 32);
    p.text('V_p_p', 676, 310, 30, { color: BLUE, bold: true });
    p.text('Peak, V_m', 780, 156, 30, { color: CORAL, bold: true }); p.text(s.volts + ' \u00d7 \u221a2 = ' + num(v.m) + ' V', 780, 198, 30);
    p.text('Peak to peak, V_p_p', 780, 260, 30, { color: BLUE, bold: true }); p.text('2 \u00d7 V_m = ' + num(v.pp) + ' V', 780, 302, 30);
    p.text('Double the unrounded peak', 780, 331, 22);
    p.text('Instantaneous, v', 780, 364, 30, { color: GREEN, bold: true }); p.part('now', function () { p.text(at, 780, 406, 30); });
    p.nowAt = [780, 406, 30];
    p.text(s.volts + ' V is the RMS value', 780, 474, 30, { bold: true, swipe: PALE_RMS });
    p.text(mains, 50, 542, 26); p.text(site, 50, 580, 26);
    p.text('Standard: AS/NZS TBC', 780, 542, 24, { color: GREY }); p.text('Standard: IEC TBC', 780, 580, 24, { color: GREY });
  }

  /* ---------- 3. the same 40 ms at the supply frequency and at double ---------- */
  function twoRates(p, x, w, rows, amp, size) {
    var hz = supply().hz;
    p.rates = { x: x, w: w, span: 2 / hz, rows: [] };
    rows.forEach(function (y, k) {
      var f = hz * (k + 1), cycles = 2 * (k + 1), one = w / cycles, color = k ? DC : AC, d = y + amp + 20;
      p.line(x, y - amp - 8, x, y + amp + 8, INK, 4); p.line(x, y, x + w, y, GREY, 3);
      p.text(f + ' Hz', x - 14, y - 4, size + 2, { align: 'right', color: color, bold: true });
      p.part('count' + k, function () { p.text(cycles + ' cycles', x - 14, y + size * 1.25, size, { align: 'right' }); });
      p.part('wave' + k, function () { p.sine(x, y, w, amp, 0, cycles, color, 6); });
      p.part('period' + k, function () { p.dim(x + 2, d, x + one, d, INK, 4, 11); });
      p.text('T = ' + num(1000 / f, 2) + ' ms', x + one + 18, d + size * 0.42, size, { bold: true });
      p.rates.rows.push({ y: y, amp: amp, f: f, d: d, one: one, color: color, text: [x - 14, y + size * 1.25, size] });
    });
  }
  function period(p, tall) {
    var hz = supply().hz, T = 1 / hz;
    if (tall) {
      p.title(['Period and frequency'], 34, 64, 44, DC);
      twoRates(p, 142, 420, [172, 336], 48, 24);
      p.text('Same ' + num(2000 * T) + ' ms for both waves', 352, 442, 24, { align: 'centre' });
      p.text('T = 1 \u00f7 f', 40, 516, 44, { bold: true, swipe: HI.yellow }); p.text('= 1 \u00f7 ' + hz + ' = ' + num(T, 3) + ' s', 262, 514, 32);
      p.text('= ' + num(1000 * T) + ' ms', 246, 588, 42, { bold: true }); p.ring(328, 571, 124, 40, CORAL, 5);
      p.text('T: time for one full cycle', 34, 662, 27); p.text('f: cycles each second, in hertz (Hz)', 34, 704, 27);
      p.text('Double the frequency, half the period', 300, 762, 27, { align: 'centre', swipe: HI.green });
      return;
    }
    p.title(['Period and frequency'], 50, 74, 46, DC);
    twoRates(p, 184, 540, [204, 396], 60, 26);
    p.text('Same ' + num(2000 * T) + ' ms for both waves', 454, 532, 26, { align: 'centre' });
    p.text('T = 1 \u00f7 f', 800, 178, 48, { bold: true, swipe: HI.yellow });
    p.text('= 1 \u00f7 ' + hz + ' = ' + num(T, 3) + ' s', 800, 248, 34);
    p.text('= ' + num(1000 * T) + ' ms', 820, 326, 46, { bold: true }); p.ring(908, 306, 134, 46, CORAL, 6);
    p.text('T: time for one full cycle', 800, 408, 28); p.text('f: cycles each second,', 800, 456, 28); p.text('in hertz (Hz)', 836, 492, 28);
    p.text('Double the frequency, half the period', 600, 582, 29, { align: 'centre', swipe: HI.green });
  }

  /* ---------- 4. match the heat. Two equal heaters, then the DC level on the AC wave ---------- */
  function heater(p, key, x, y, w, h, name, color, watts, size) {
    p.part(key + 'Name', function () { p.text(name, x + w / 2, y - 12, size, { align: 'centre', color: color, bold: true }); });
    p.box(x, y, w, h, color, 5, '#f7f1ec', 9);
    p.part(key, function () { p.sine(x + 24, y + h / 2, w - 48, h * 0.27, 0, 5, HOT, 9); });
    p.part(key + 'Watts', function () { p.text(num(watts, 0) + ' W', x + w / 2, y + h + size * 1.35, size + 2, { align: 'centre', bold: true }); });
    p.heat[key] = { x: x, y: y, w: w, h: h, name: [x + w / 2, y - 12, size], watts: [x + w / 2, y + h + size * 1.35, size + 2] };
  }
  function level(p, x, w, y, amp, size, side) { // side: names sit to the right of the wave
    var v = wave(supply().volts), top = y - amp, line = y - amp / Math.SQRT2;
    p.line(x, top - 12, x, y + amp + 12, INK, 4); p.line(x, y, x + w, y, GREY, 3);
    p.line(x, top, x + w, top, GREY, 2.5);
    p.part('wave', function () { p.sine(x, y, w, amp, 0, 1, AC, 6); });
    p.part('dcLine', function () { p.line(x, line, x + w, line, DC, 6); });
    p.text('Peak ' + num(v.m) + ' V', x + w + 12, top + size * 0.1, size, { color: AC });
    p.part('dcTag', function () { p.text('RMS ' + num(v.rms) + ' V', x + w + 12, line + size * 0.9, size, { color: RMS, bold: true }); });
    p.level = { x: x, w: w, y: y, amp: amp };
  }
  function heat(p, tall) {
    var s = supply(), v = wave(s.volts), sum = 'Heat = V\u00b2 \u00f7 R = ' + s.volts + '\u00b2 \u00f7 ' + OHMS + ' = ' + num(v.watts, 0) + ' W';
    p.heat = {};
    if (tall) {
      p.title(['RMS: match the heat'], 34, 64, 44, RMS);
      heater(p, 'ac', 40, 150, 230, 84, 'AC ' + s.volts + ' V RMS', AC, v.watts, 26);
      heater(p, 'dc', 330, 150, 230, 84, 'DC ' + s.volts + ' V', DC, v.watts, 26);
      p.part('verdict', function () { p.text('Same heat', 300, 318, 27, { align: 'centre', bold: true, swipe: HI.green }); });
      p.verdict = [300, 318, 27];
      level(p, 50, 330, 424, 74, 25);
      p.text('Two equal heaters, ' + OHMS + ' \u03a9 each', 34, 548, 26); p.text(sum, 34, 590, 26);
      p.text('RMS is the DC voltage that', 34, 644, 28, { bold: true, swipe: PALE_RMS }); p.text('gives the same heat', 34, 684, 28, { bold: true, swipe: PALE_RMS });
      p.text('V_r_m_s = V_m \u00f7 \u221a2 = 0.707 \u00d7 V_m', 34, 738, 30, { bold: true });
      p.text('This rule is for a sine wave only', 34, 778, 25);
      return;
    }
    p.title(['RMS: match the heat'], 50, 74, 46, RMS);
    heater(p, 'ac', 60, 176, 240, 110, 'AC ' + s.volts + ' V RMS', AC, v.watts, 28);
    heater(p, 'dc', 350, 176, 240, 110, 'DC ' + s.volts + ' V', DC, v.watts, 28);
    p.part('verdict', function () { p.text('Same heat', 325, 382, 30, { align: 'centre', bold: true, swipe: HI.green }); });
    p.verdict = [325, 382, 30];
    level(p, 660, 330, 266, 112, 26);
    p.text('Two equal heaters, ' + OHMS + ' \u03a9 each', 60, 436, 27); p.text(sum, 60, 478, 27);
    p.text('V_r_m_s = V_m \u00f7 \u221a2', 700, 446, 36, { bold: true }); p.text('= 0.707 \u00d7 V_m, sine wave only', 700, 490, 27);
    p.text('RMS is the DC voltage that gives the same heat', 600, 562, 32, { align: 'centre', bold: true, swipe: PALE_RMS });
  }

  /* ---------- 5. average over half a cycle and over a whole cycle ---------- */
  function hump(x, w, y, amp, from, to) { // closed area between the wave and zero, angles in degrees
    var n = Math.max(2, Math.ceil((to - from) / 12)), pts = [[x + w * from / 360, y, true]], i, a;
    for (i = 0; i <= n; i++) { a = from + (to - from) * i / n; pts.push([x + w * a / 360, y - amp * Math.sin(a * RAD), i === 0 || i === n]); }
    pts.push([x + w * to / 360, y, true], pts[0]);
    return pts;
  }
  function halves(p, x, w, y, amp, size) {
    var v = wave(supply().volts), line = y - amp * AVERAGE;
    p.part('up', function () { p.path(hump(x, w, y, amp, 0, 180), HI.coral, 3, { fill: HI.coral }); });
    p.part('down', function () { p.path(hump(x, w, y, amp, 180, 360), HI.blue, 3, { fill: HI.blue }); });
    p.line(x, y - amp - 16, x, y + amp + 16, INK, 4); p.line(x, y, x + w, y, INK, 4);
    p.part('wave', function () { p.sine(x, y, w, amp, 0, 1, AC, 6); });
    p.part('avLine', function () { p.line(x, line, x + w / 2, line, GREEN, 6); });
    p.part('avTag', function () { p.text(num(v.av) + ' V', x + w / 4, line + size * 1.35, size, { align: 'centre', bold: true }); });
    p.text('+', x + w / 4, y - 6, size, { align: 'centre', bold: true }); p.text('\u2212', x + w * 0.75, y + amp * 0.55, size * 1.1, { align: 'centre', bold: true });
    p.area = { x: x, w: w, y: y, amp: amp, size: size };
  }
  function average(p, tall) {
    var s = supply(), v = wave(s.volts);
    if (tall) {
      p.title(['Average is a', 'different value'], 34, 60, 42, GREEN);
      halves(p, 60, 480, 300, 116, 27);
      p.text('Half cycle', 34, 486, 30, { bold: true, swipe: HI.coral }); p.text('V_a_v = 0.637 \u00d7 V_m', 236, 486, 30);
      p.text('= ' + num(v.av) + ' V', 312, 530, 32, { bold: true }); p.text('0.637 = 2 \u00f7 \u03c0', 34, 530, 26);
      p.text('Full cycle', 34, 594, 30, { bold: true, swipe: HI.blue }); p.text('the halves cancel: 0 V', 230, 594, 29);
      p.text('Heat depends on V\u00b2, so a heater', 34, 662, 28); p.text('goes by RMS, not by average', 34, 700, 28);
      p.text('RMS ' + s.volts + ' V, average ' + num(v.av) + ' V', 300, 762, 30, { align: 'centre', bold: true, swipe: HI.yellow });
      return;
    }
    p.title(['Average is a different value'], 50, 74, 46, GREEN);
    halves(p, 80, 600, 318, 150, 32);
    p.text('Half cycle', 760, 166, 32, { bold: true, swipe: HI.coral });
    p.text('V_a_v = 0.637 \u00d7 V_m', 760, 220, 34); p.text('= ' + num(v.av) + ' V', 812, 272, 38, { bold: true });
    p.text('0.637 = 2 \u00f7 \u03c0, rounded', 760, 316, 25);
    p.text('Full cycle', 760, 384, 32, { bold: true, swipe: HI.blue });
    p.text('The halves cancel: 0 V', 760, 436, 30);
    p.text('RMS ' + s.volts + ' V, average ' + num(v.av) + ' V', 80, 532, 31, { bold: true, swipe: HI.yellow });
    p.text('Heat depends on V\u00b2, so a heater goes by RMS, not by average', 80, 580, 28);
  }

  /* ---------- 6. the syllabus example at the site voltage ---------- */
  function example(p, tall) {
    var s = supply(), v = wave(s.site), T = 1000 / s.hz, m = num(v.m);
    var sums = ['T = 1 \u00f7 ' + s.hz + ' = ' + num(1 / s.hz, 3) + ' s = ' + num(T) + ' ms', 'V_m = ' + s.site + ' \u00d7 \u221a2 = ' + m + ' V', 'V_p_p = 2 \u00d7 ' + m + ' = ' + num(v.pp) + ' V',
      'V_a_v = 0.637 \u00d7 ' + m + ' = ' + num(v.av) + ' V', 'At 30\u00b0: v = ' + m + ' \u00d7 0.5 = ' + num(v.at(30)) + ' V'];
    function graph(x, w, y, amp, size) {
      p.line(x, y - amp - 12, x, y + amp + 12, INK, 4); p.line(x, y, x + w, y, INK, 4);
      p.part('wave', function () { p.sine(x, y, w, amp, 0, 1, AC, 6); });
      p.part('span', function () { p.dim(x + 2, y + amp + 28, x + w, y + amp + 28, INK, 4, 12); });
      p.text(num(T) + ' ms', x + w / 2, y + amp + 36 + size, size, { align: 'centre' });
      p.graph = { x: x, w: w, y: y, amp: amp };
    }
    function meter(x, y, size) {
      p.box(x, y, size * 6.4, size * 1.9, INK, 5, HI.green, 9);
      p.text(s.site + ' V', x + size * 3.2, y + size * 1.42, size, { align: 'centre', bold: true });
    }
    if (tall) {
      p.title(['Worked example:', s.site + ' V on site'], 34, 58, 40, CORAL);
      graph(50, 270, 246, 70, 25);
      meter(388, 188, 28); p.text('True-RMS', 478, 276, 25, { align: 'centre' }); p.text('meter', 478, 306, 25, { align: 'centre' });
      sums.forEach(function (t, i) { step(p, i, t, 44, 424 + i * 52, 29, { bold: i === 4 }); });
      p.text('Insulation must withstand the peak', 34, 690, 27, { bold: true });
      p.text('Isolate, prove dead, record the units', 34, 732, 26, { color: CORAL });
      p.text('Teaching example. ' + s.volts + ' V is nominal', 34, 776, 25);
      return;
    }
    p.title(['Worked example: ' + s.site + ' V on site'], 50, 74, 46, CORAL);
    graph(70, 390, 246, 100, 27);
    meter(70, 442, 32); p.text('True-RMS meter', 296, 482, 28);
    sums.forEach(function (t, i) { step(p, i, t, 560, 168 + i * 62, 32, { bold: i === 4 }); });
    p.text('Insulation must withstand the peak', 560, 484, 29, { bold: true });
    p.text('Isolate, prove dead, record the units', 560, 528, 28, { color: CORAL });
    p.text('Teaching example. ' + s.volts + ' V is the nominal supply', 560, 572, 26);
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: turning, title: 'One Turn of the Coil Draws One Sine Wave', about: function () { return 'End view of a single-turn coil between a north pole above and a south pole below, so the field points down. The coil turns anticlockwise from side A at the right. A level line joins side A to the same point on a sine wave. At 0 and 180 degrees the sides move along the field, so the voltage is zero. At 90 and 270 degrees they cut straight across it, so the voltage is at its peak. The voltage v equals V m times the sine of the coil angle. A dot means the voltage acts out of the board and a cross means into it. One full turn makes one full cycle.'; } },
    { draw: names, title: 'Name the Parts of the Wave', about: function () { var s = supply(), v = wave(s.volts); return 'One cycle of a ' + s.volts + ' volt RMS sine wave. Peak, V m, is the height from zero: ' + s.volts + ' times root 2 is ' + num(v.m) + ' volts. Peak to peak is from the lowest point to the highest: ' + num(v.pp) + ' volts. It doubles the unrounded peak, and only the shown value is rounded. The instantaneous value v is the voltage at one moment. At ' + MOMENT + ' degrees it is ' + num(v.at(MOMENT)) + ' volts. Australian nominal supply is ' + s.volts + '/' + s.line + ' volts at ' + s.hz + ' hertz. ' + s.site + '/' + s.siteLine + ' volts is still very standard on site. AS/NZS and IEC standards are separate. Exact references are to be confirmed.'; } },
    { draw: period, title: 'Period and Frequency', about: function () { var hz = supply().hz; return 'Two waves over the same ' + num(2000 / hz) + ' milliseconds. The ' + hz + ' hertz wave makes 2 cycles and the ' + 2 * hz + ' hertz wave makes 4. Period T is the time for one full cycle. Frequency f is the number of cycles each second, in hertz. T equals 1 divided by f. 1 divided by ' + hz + ' is ' + num(1 / hz, 3) + ' seconds, or ' + num(1000 / hz) + ' milliseconds. Double the frequency gives half the period.'; } },
    { draw: heat, title: 'RMS: Match the Heat', about: function () { var s = supply(), v = wave(s.volts); return 'Two equal ' + OHMS + ' ohm heaters. One runs on ' + s.volts + ' volts RMS AC and the other on ' + s.volts + ' volts DC. Both give ' + num(v.watts, 0) + ' watts, so RMS is the DC voltage that gives the same average heat. The AC peak is higher, at ' + num(v.m) + ' volts. V RMS equals V m divided by root 2, or about 0.707 times V m, for a sine wave only. In the moving sketch the DC voltage goes below, onto and above the matching value.'; } },
    { draw: average, title: 'Average Is a Different Value', about: function () { var s = supply(), v = wave(s.volts); return 'One cycle with the area under each half shaded. Over the positive half cycle the average is 0.637 times V m, which is ' + num(v.av) + ' volts. 0.637 is 2 divided by pi, rounded. Over the full cycle the two halves cancel, so the average is zero. Heat depends on voltage squared, so a heater goes by the RMS value of ' + s.volts + ' volts and not by the average.'; } },
    { draw: example, title: 'Worked Example: Site Voltage', about: function () { var s = supply(), v = wave(s.site); return 'A site supply is ' + s.site + ' volts RMS at ' + s.hz + ' hertz. Step 1, the period is 1 divided by ' + s.hz + ', which is ' + num(1000 / s.hz) + ' milliseconds. Step 2, the peak is ' + s.site + ' times root 2, which is ' + num(v.m) + ' volts. Step 3, peak to peak is ' + num(v.pp) + ' volts. Step 4, the half-cycle average is ' + num(v.av) + ' volts. Step 5, at 30 degrees the voltage is ' + num(v.at(30)) + ' volts. A true-RMS meter shows ' + s.site + ' volts, but insulation and electronic parts must withstand the peak. Isolate, prove dead, and record values with their units. This is a teaching example, not an instruction to measure live equipment. The nominal supply is ' + s.volts + ' volts.'; } }
  ];

  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('AC-01 board index must be 0 to ' + (BOARDS.length - 1));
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


    function curveD(x, y, w, amp, cycles, from, to) { // part of a wave, from and to in shares of the width
      if (to - from < 0.0005) return 'M0 0';
      var n = Math.max(1, Math.ceil((to - from) * cycles * 40)), d = '';
      for (var i = 0; i <= n; i++) { var u = mix(from, to, i / n); d += (i ? 'L' : 'M') + n1(x + w * u) + ' ' + n1(y - amp * Math.sin(TAU * cycles * u)); }
      return d;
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

    /* ---------- 1. the coil turns, side A lifts the pen on the wave ---------- */
    function turningSketch() {
      var c = p.coil, w = p.wave, q = c.q;
      hide('marks'); hide('link'); hide('dot'); hide('angle'); fade('wave', 0.25);
      var g = after('dot'), trace = path(g, 'M0 0', AC, 7), link = path(g, 'M0 0', INK, 3), nib = dot(g, 10, HI.yellow, INK);
      link.style.strokeDasharray = '3 9';
      var sides = [1, -1].map(function (side) {
        var b = group(g), out, into;
        dot(b, q, side > 0 ? '#ffd3a6' : PAPER, INK);
        out = dot(b, q * 0.3, INK, INK);
        into = path(b, seg(-q * 0.5, -q * 0.5, q * 0.5, q * 0.5) + seg(q * 0.5, -q * 0.5, -q * 0.5, q * 0.5), INK, 4);
        return { el: b, side: side, out: out, into: into };
      });
      var say = live(g, c.text[0], c.text[1], c.size, { align: 'centre' });
      frames.push(function (t) {
        var deg = wrap(START + t * 45, 360), a = deg * RAD, sin = Math.sin(a), x = w.x + w.w * deg / 360, y = c.cy - c.R * sin, ax = c.cx + c.R * Math.cos(a);
        turn('coil', START - deg, c.cx, c.cy);
        move('letter', 'translate(' + n2(ax - c.cx - c.R * Math.cos(START * RAD)) + ' ' + n2(y - c.cy + c.R * Math.sin(START * RAD)) + ')');
        sides.forEach(function (s) {
          place(s.el, c.cx + s.side * c.R * Math.cos(a), c.cy - s.side * c.R * sin);
          show(s.out, s.side * sin * 6); show(s.into, -s.side * sin * 6);
        });
        trace.setAttribute('d', curveD(w.x, c.cy, w.w, c.R, 1, 0, deg / 360)); show(trace, deg > 0.5 ? 1 : 0);
        link.setAttribute('d', seg(ax + q + 5, y, x - 10, y)); place(nib, x, y);
        say('Coil at ' + Math.floor(deg / 5) * 5 + '\u00b0');
      });
    }

    /* ---------- 2. one instant travels along the wave. Peak and peak to peak light up as it reaches them ---------- */
    function namesSketch() {
      var w = p.wave, v = wave(supply().volts);
      hide('moment'); hide('momentName'); hide('now');
      var g = after('moment'), stem = path(g, 'M0 0', GREEN, 5), spot = dot(g, 10, HI.green, INK), say = live(top(), p.nowAt[0], p.nowAt[1], p.nowAt[2], { color: GREEN, bold: true });
      frames.push(function (t) {
        var deg = wrap(MOMENT + t * 36, 360), x = w.x + w.w * deg / 360, y = w.y - w.amp * Math.sin(deg * RAD), whole = Math.round(deg / 5) * 5 % 360;
        stem.setAttribute('d', seg(x, w.y, x, y)); place(spot, x, y);
        say('At ' + whole + '\u00b0, v = ' + num(v.at(whole)) + ' V');
        fade('peak', 0.3 + 0.7 * clamp(1.6 - Math.abs(deg - 90) / 25));
        fade('whole', 0.3 + 0.7 * clamp((deg - 90) / 180) * (deg > 90 && deg < 330 ? 1 : clamp((360 - deg) / 30)));
      });
    }

    /* ---------- 3. one time cursor. Both waves share it, and the cycles are counted ---------- */
    function periodSketch() {
      var r = p.rates, T = 9, a = r.rows[0], b = r.rows[1], beam = path(under('wave0'), seg(0, a.y - a.amp - 8, 0, b.y + b.amp + 8), HI.yellow, 7);
      var rows = r.rows.map(function (q, k) {
        fade('wave' + k, 0.22); hide('count' + k);
        var g = after('wave' + k);
        return { q: q, line: path(g, 'M0 0', q.color, 6), dot: dot(g, 9, q.color), time: path(after('period' + k), 'M0 0', CORAL, 7), say: live(top(), q.text[0], q.text[1], q.text[2], { align: 'right' }) };
      });
      frames.push(function (t) {
        var u = Math.min(1, wrap(t, T) / 8), x = r.x + r.w * u;
        place(beam, x, 0);
        rows.forEach(function (o) {
          var q = o.q, cycles = r.span * q.f, done = Math.floor(cycles * u + 1e-6), part = Math.min(q.one, x - r.x);
          o.line.setAttribute('d', curveD(r.x, q.y, r.w, q.amp, cycles, 0, u)); show(o.line, u > 0.001 ? 1 : 0);
          place(o.dot, x, q.y - q.amp * Math.sin(TAU * cycles * u));
          o.time.setAttribute('d', seg(r.x + 2, q.d, r.x + 2 + Math.max(0.1, part - 2), q.d));
          o.say(done + (done === 1 ? ' cycle' : ' cycles'));
        });
      });
    }

    /* ---------- 4. the DC voltage goes under, onto and over the matching value ---------- */
    function heatSketch() {
      var v = wave(supply().volts), l = p.level, T = 17, low = Math.round(v.rms / 2), most = v.m * v.m / OHMS;
      function dcAt(s) { return mix(low, v.rms, ease((s - 0.3) / 3.7)) + (v.m - v.rms) * (ease((s - 7) / 3) - ease((s - 11.5) / 1.5)) - (v.rms - low) * ease((s - 15.5) / 1.5); }
      function glow(k) { // same colour scale for both heaters, set by heat only
        var c = [[120, 104, 100], [196, 52, 32], [242, 122, 28], [255, 190, 60]], q = clamp(k) * 3, i = Math.min(2, Math.floor(q));
        return 'rgb(' + c[i].map(function (a, n) { return Math.round(mix(a, c[i + 1][n], q - i)); }).join(',') + ')';
      }
      var parts = ['ac', 'dc'].map(function (key) {
        var d = data[part(key)[0]].d; hide(key);
        return { halo: path(under(key), d, HI.coral, 26), wire: path(after(key), d, HOT, 9) };
      });
      hide('dcName'); hide('dcWatts'); hide('verdict'); hide('dcLine');
      var g = after('dcLine'), line = path(g, seg(l.x, 0, l.x + l.w, 0), DC, 6), spot = dot(g, 9, AC), h = p.heat.dc, over = top();
      var name = live(over, h.name[0], h.name[1], h.name[2], { align: 'centre', color: DC, bold: true }), watts = live(over, h.watts[0], h.watts[1], h.watts[2], { align: 'centre', bold: true });
      var band = path(over, seg(p.verdict[0] - p.verdict[2] * 2.4, p.verdict[1] - p.verdict[2] * 0.42, p.verdict[0] + p.verdict[2] * 2.4, p.verdict[1] - p.verdict[2] * 0.42), HI.green, p.verdict[2] * 1.2), say = live(over, p.verdict[0], p.verdict[1], p.verdict[2], { align: 'centre', bold: true });
      frames.push(function (t) {
        var dc = dcAt(wrap(t, T)), same = Math.abs(dc - v.rms) < 0.5, volts = same ? v.rms : dc, u = wrap(t / 4, 1);
        [v.watts, volts * volts / OHMS].forEach(function (heat, i) { var k = Math.sqrt(heat / most); parts[i].wire.style.stroke = glow(k); show(parts[i].halo, k * k); });
        place(line, 0, l.y - l.amp * dc / v.m); place(spot, l.x + l.w * u, l.y - l.amp * Math.sin(TAU * u));
        name('DC ' + num(volts, 0) + ' V'); watts(num(volts * volts / OHMS, 0) + ' W');
        say(same ? 'Same heat' : volts < v.rms ? 'DC is cooler' : 'DC is hotter'); show(band, same ? 1 : 0);
        fade('dcTag', same ? 1 : 0.25);
      });
    }

    /* ---------- 5. running average. It reaches 0.637 of the peak at 180 degrees, then falls to zero ---------- */
    function averageSketch() {
      var a = p.area, v = wave(supply().volts), T = 14;
      hide('up'); hide('down'); fade('avLine', 0.25); fade('avTag', 0.25);
      var g = under('up'), fills = [HI.coral, HI.blue].map(function (c) { return path(g, 'M0 0', c, 3, c); }), line = path(after('avLine'), 'M0 0', GREEN, 7), nib = dot(after('avTag'), 9, AC), over = top();
      live(over, a.x + a.w * 0.76, a.y - a.amp * 0.72, a.size * 0.82, { align: 'centre' })('Average so far');
      var say = live(over, a.x + a.w * 0.76, a.y - a.amp * 0.72 + a.size * 1.35, a.size, { align: 'centre', bold: true, color: GREEN });
      function area(k, from, to) { var on = to - from > 1; show(fills[k], on ? 1 : 0); fills[k].setAttribute('d', on ? curve(hump(a.x, a.w, a.y, a.amp, from, to)) : 'M0 0'); }
      frames.push(function (t) {
        var s = wrap(t, T), deg = s < 6.5 ? 180 * clamp(s / 5) : 180 + 180 * clamp((s - 6.5) / 5), rad = Math.max(0.001, deg * RAD);
        var share = AVERAGE * Math.PI / 2 * (1 - Math.cos(rad)) / rad, y = a.y - a.amp * share, x = a.x + a.w * deg / 360;
        area(0, 0, Math.min(180, deg)); area(1, 180, Math.max(180, deg));
        line.setAttribute('d', seg(a.x, y, Math.max(a.x + 0.1, x), y)); place(nib, x, a.y - a.amp * Math.sin(deg * RAD));
        say(num(v.m * share, deg === 180 ? 1 : 0) + ' V');
        fade('avTag', deg === 180 ? 1 : 0.25);
      });
    }

    /* ---------- 6. each step is marked on the wave while it is read ---------- */
    function exampleSketch() {
      var q = p.graph, reading = stepper(3), g = after('span'), px = q.x + q.w / 4, up = q.y - q.amp, down = q.y + q.amp, line = q.y - q.amp * AVERAGE, x30 = q.x + q.w / 12;
      function both(x1, y1, x2, y2, color) {
        var b = group(g), a = Math.atan2(y2 - y1, x2 - x1), d = seg(x1, y1, x2, y2);
        [[x1, y1, a], [x2, y2, a + Math.PI]].forEach(function (e) { [-0.5, 0.5].forEach(function (k) { d += seg(e[0], e[1], e[0] + 15 * Math.cos(e[2] + k), e[1] + 15 * Math.sin(e[2] + k)); }); });
        path(b, d, color, 6); return b;
      }
      var marks = [
        both(q.x + 2, down + 28, q.x + q.w, down + 28, CORAL), both(px, q.y, px, up, CORAL),
        group(g), group(g), group(g)
      ];
      marks[2].appendChild(both(q.x + q.w / 2, down, q.x + q.w / 2, up, BLUE)); path(marks[2], seg(px, up, q.x + q.w / 2 + 14, up) + seg(q.x + q.w / 2 - 14, down, q.x + q.w * 0.75, down), BLUE, 3);
      path(marks[3], curve(hump(q.x, q.w, q.y, q.amp, 0, 180)), null, 0, HI.green).style.opacity = '0.6'; path(marks[3], seg(q.x, line, q.x + q.w / 2, line), GREEN, 6);
      path(marks[4], seg(x30, q.y, x30, q.y - q.amp / 2), GREEN, 5); place(dot(marks[4], 10, HI.green, INK), x30, q.y - q.amp / 2);
      frames.push(function (t) {
        var r = reading(t);
        marks.forEach(function (m, i) { show(m, i === r.at ? Math.min(0.15 + r.s / 0.5, i === 4 ? r.end : 3 - r.s) * 2 : 0); });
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
    try { [turningSketch, namesSketch, periodSketch, heatSketch, averageSketch, exampleSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     The 3D machine is the coil and its wave. Point 4 adds the two heaters and point 5 adds the average so far, from rigs/coil.js.
     DC goes back to its starting value, so Match the heat is still there to solve. */
  var VIEWS = [
    { phase: 0, playing: true },              // one full turn from the start
    { phase: MOMENT, playing: false },        // held at the instant drawn on the board
    { phase: 0, playing: true },              // one period
    { phase: 0, playing: true },              // two heaters beside the coil, same RMS and peak as the board
    { phase: 0, playing: true },              // the average builds over a half cycle, then the other half cancels it
    { phase: 30, playing: false, site: true } // the last step of the worked example
  ];
  function preset(point) {
    var q = VIEWS[point - 1], s = supply();
    if (!q) throw new RangeError('AC-01 preset point must be 1 to ' + VIEWS.length);
    return { volts: q.site ? s.site : s.volts, dc: 120, hz: s.hz, phase: q.phase, angle: 0, playing: q.playing };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['ac-01'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
