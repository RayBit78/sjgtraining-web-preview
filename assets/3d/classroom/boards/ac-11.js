/* ENG-EMT-001 · Studio v1 rollout · boards/ac-11.js · LESSON-AC-11
   Neutral current, unbalanced loads and the MEN system. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['ac-11'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet, pen and sketch harness are local copies of the shared ones in boards/ac-01.js.
   Needs shell/course.js for the supply values. Values use the same relations as labs/ac-11.js. Teaching sketches, not design data.
   The neutral current sum is the 240/415 V syllabus exercise and is labelled that way. Bad neutral voltages use the nominal supply, the same as the lab. Standards references stay TBC. */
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
    var first = this.strokes.length;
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
    this.labels.push({ text: s, size: size, x: left, y: y - size, w: w, h: size * 1.1, from: first, to: this.strokes.length });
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
  var RAD = Math.PI / 180;
  GLYPH['?'] = [50, '5,18 20,1 42,10 42,32 25,52 24,72|24,93 26,99'];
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
  var LEFT = '#7a48c2', LIVE = '#a3247a', EARTH = GREEN;
  // Phase lag in degrees, and the way each arrow points on the board: A up, B lower right, C lower left. White phase B is drawn grey.
  var PH = [
    { name: 'A', color: '#c8322b', lag: 0, way: [0, -1] },
    { name: 'B', color: '#66717d', lag: 120, way: [Math.sqrt(3) / 2, 0.5] },
    { name: 'C', color: '#1f55b5', lag: 240, way: [-Math.sqrt(3) / 2, 0.5] }
  ];
  var LOADS = [10, 6, 4]; // syllabus exercise, amps
  function sq(v) { return v * v; }
  function neutral(i) { return Math.sqrt(Math.max(0, sq(i[0]) + sq(i[1]) + sq(i[2]) - i[0] * i[1] - i[1] * i[2] - i[2] * i[0])); }
  // Open neutral. Loads are fixed resistances sized at the nominal phase voltage, as in labs/ac-11.js. share runs from 0, a good joint, to 1, open.
  function starPoint(share) {
    var vp = supply().volts, sum = 0, x = 0, y = 0;
    LOADS.forEach(function (i, k) { sum += i; x += i * PH[k].way[0]; y += i * PH[k].way[1]; });
    x *= share / sum; y *= share / sum; // as a share of the phase voltage
    return { x: x, y: y, volts: PH.map(function (h) { return vp * Math.hypot(h.way[0] - x, h.way[1] - y); }) };
  }
  function nominal() { var s = supply(); return s.volts + '/' + s.line + ' V nominal at ' + s.hz + ' Hz'; }
  function onSite() { var s = supply(); return s.site + '/' + s.siteLine + ' V still very standard on site'; }
  function exercise() { var s = supply(); return s.site + '/' + s.siteLine + ' V'; }
  function standards(p, x, y, gap, drop) {
    p.text('Standard: AS/NZS TBC', x, y, 23, { color: GREY });
    p.text('Standard: IEC TBC', x + gap, y + (drop || 0), 23, { color: GREY });
  }

  /* ---------- 1. four wires. Two star points, joined by the neutral ---------- */
  function wiring(p, x, w, y, gap, size) {
    var yn = y + gap * 3;
    function at(k) { return x + w * k; }
    p.box(x, y - gap * 0.6, w * 0.2, gap * 4.2, INK, 5, '#eef2f5', 10);
    p.text('Loads', at(0.72), y - gap * 0.42, size, { align: 'centre' });
    PH.forEach(function (h, i) {
      var yy = y + gap * i;
      p.sine(at(0.06), yy, w * 0.1, gap * 0.13, 0, 3, COPPER, 5);
      p.line(at(0.16), yy, at(0.62), yy, h.color, 7);
      p.text(h.name, at(0.24), yy - 9, size, { color: h.color, bold: true });
      p.box(at(0.62), yy - gap * 0.3, w * 0.2, gap * 0.6, h.color, 5, PAPER, 7);
      p.part('amps' + i, function () { p.text(LOADS[i] + ' A', at(0.72), yy + size * 0.42, size, { align: 'centre', bold: true }); });
      p.line(at(0.82), yy, at(0.92), yy, INK, 6);
    });
    p.line(at(0.06), y, at(0.06), yn, COPPER, 6); p.line(at(0.92), y, at(0.92), yn, INK, 6);
    p.part('neutral', function () { p.line(at(0.92), yn, at(0.06), yn, INK, 8); });
    p.oval(at(0.06), yn, 8, 8, INK, 4, HI.yellow); p.oval(at(0.92), yn, 8, 8, INK, 4, HI.yellow);
    p.text('Neutral', at(0.24), yn - 12, size, { bold: true });
    p.part('left', function () { p.text('N ' + num(neutral(LOADS), 2) + ' A', at(0.46), yn + size * 1.35, size, { align: 'centre', color: LEFT, bold: true }); });
    p.text('Star point', x, yn + gap * 0.6 + size * 1.3, size * 0.92);
    p.grid = { x: x, w: w, y: y, gap: gap, yn: yn, size: size };
  }
  function shared(p, tall) {
    if (tall) {
      p.title(['The neutral is the', 'shared return path'], 34, 60, 42, LEFT);
      wiring(p, 34, 532, 208, 60, 26);
      p.text('The neutral has two jobs', 34, 522, 29, { bold: true, swipe: HI.yellow });
      p.text('1  Carry the leftover current', 34, 566, 27);
      p.text('2  Hold the star point near 0 V, so', 34, 606, 27); p.text('each load gets its phase voltage', 72, 642, 27);
      p.text(nominal(), 34, 696, 26, { bold: true }); p.text(onSite(), 34, 732, 25);
      standards(p, 34, 776, 300);
      return;
    }
    p.title(['The neutral is the shared return path'], 50, 74, 46, LEFT);
    wiring(p, 60, 640, 186, 74, 28);
    p.text('The neutral has two jobs', 770, 176, 30, { bold: true, swipe: HI.yellow });
    p.text('1  Carry the current left', 770, 234, 28); p.text('over by the loads', 808, 270, 28);
    p.text('2  Hold the star point', 770, 326, 28); p.text('near 0 V, so each load', 808, 362, 28); p.text('gets its phase voltage', 808, 398, 28);
    p.text(nominal(), 60, 550, 27, { bold: true }); p.text(onSite(), 60, 586, 26);
    standards(p, 770, 550, 0, 36);
  }

  /* ---------- 2. equal loads. At any moment the currents above zero match the currents below ---------- */
  var MOMENT = 75;
  function currentAt(i, deg) { return Math.sin((deg - PH[i].lag) * RAD); }
  // Bars above zero stack up and bars below zero stack down. Each entry is [phase, top, height] as shares of one peak.
  function stacks(deg) {
    var up = 0, down = 0;
    return PH.map(function (h, i) {
      var v = currentAt(i, deg), row;
      if (v >= 0) { up += v; row = [i, -up, v]; } else { row = [i, down, -v]; down -= v; }
      return row;
    });
  }
  function balance(p, x, w, y, amp, bx, by, bar, size) {
    p.line(x, y - amp - 8, x, y + amp + 8, INK, 4); p.line(x, y, x + w, y, INK, 4);
    PH.forEach(function (h, i) {
      p.part('wave', function () { p.sine(x, y, w, amp, h.lag, 1, h.color, 6); });
      p.text(h.name, x + w * (90 + h.lag) / 360, y - amp - 12, size, { align: 'centre', color: h.color, bold: true });
    });
    p.dim(x + w * 150 / 360, y + amp + 22, x + w * 270 / 360, y + amp + 22, INK, 4, 12);
    p.text('120°', x + w * 210 / 360, y + amp + 34 + size, size, { align: 'centre' });
    p.part('cursor', function () { p.line(x + w * MOMENT / 360, y - amp - 2, x + w * MOMENT / 360, y + amp + 8, INK, 4); });
    p.part('bars', function () { stacks(MOMENT).forEach(function (r) { p.box(bx, by + amp * r[1], bar, amp * r[2], INK, 3, PH[r[0]].color, 3); }); });
    p.line(bx - 22, by, bx + bar + 22, by, INK, 5);
    p.beat = { x: x, w: w, y: y, amp: amp, bx: bx, by: by, bar: bar };
  }
  function cancel(p, tall) {
    if (tall) {
      p.title(['Equal loads cancel'], 34, 62, 44, GREEN);
      balance(p, 50, 500, 214, 78, 70, 466, 84, 26);
      p.text('Same moment,', 210, 426, 27); p.text('stacked up:', 210, 460, 27);
      p.text('above zero equals', 210, 494, 27); p.text('below zero', 210, 528, 27);
      p.text('A + B + C = 0', 300, 594, 40, { align: 'centre', bold: true, swipe: HI.green });
      p.text('10 A on each phase leaves 0 A in', 34, 652, 27); p.text('the neutral, not 30 A', 34, 688, 27);
      p.text('Equal loads, same power factor, sine', 34, 736, 25); p.text('waves only. Harmonics can add up', 34, 770, 25);
      return;
    }
    p.title(['Equal loads cancel in the neutral'], 50, 74, 46, GREEN);
    balance(p, 80, 560, 284, 122, 720, 284, 100, 28);
    p.text('Same moment,', 860, 212, 29); p.text('stacked up:', 860, 252, 29);
    p.text('above zero equals', 860, 292, 29); p.text('below zero', 860, 332, 29);
    p.text('A + B + C = 0', 868, 428, 42, { bold: true, swipe: HI.green });
    p.text('10 A on each phase leaves 0 A in the neutral, not 30 A', 80, 524, 31, { bold: true });
    p.text('Equal loads, same power factor, sine waves only. Harmonics can add up', 80, 574, 26);
  }

  /* ---------- 3. arrows from one point, then tip to tail ---------- */
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k]; }
  // Corners of the chain in board units: start, tip of A, tip of B, tip of C.
  function corners(amps, x, y, scale) {
    var out = [[x, y]];
    amps.forEach(function (i, k) { out.push(add(out[k], PH[k].way, i * scale)); });
    return out;
  }
  function chain(p, x, y, scale, size, width) {
    var c = corners(LOADS, x, y, scale);
    PH.forEach(function (h, i) { p.part('link' + i, function () { p.arrow([c[i], c[i + 1]], h.color, width, width * 2.8); }); });
    p.part('gap', function () { p.arrow([c[3], c[0]], INK, width, width * 2.6); });
    p.oval(x, y, 7, 7, INK, 4, HI.yellow);
    p.part('names', function () {
      var a = add(c[0], PH[0].way, 5 * scale), b = add(c[1], PH[1].way, 3 * scale), d = add(c[2], PH[2].way, 2 * scale);
      p.text('A 10 A', a[0] - 16, a[1], size, { align: 'right', color: PH[0].color, bold: true });
      p.text('B 6 A', b[0] + 10, b[1] - 12, size, { color: PH[1].color, bold: true });
      p.text('C 4 A', d[0] + 12, d[1] + size + 6, size, { color: PH[2].color, bold: true });
    });
    p.chain = { x: x, y: y, scale: scale, size: size, width: width };
    return c;
  }
  function gap(p, tall) {
    function fan(x, y, scale, size) {
      PH.forEach(function (h, i) {
        var tip = add([x, y], h.way, LOADS[i] * scale), t = add([x, y], h.way, LOADS[i] * scale + size * 0.75);
        p.arrow([[x, y], tip], h.color, 6, 16);
        p.text(h.name, t[0], t[1] + size * (i ? 0.6 : 0.15), size, { align: 'centre', color: h.color, bold: true });
      });
      p.oval(x, y, 7, 7, INK, 4, HI.yellow);
    }
    var c;
    if (tall) {
      p.title(['The leftover gap is', 'the neutral current'], 34, 60, 42, LEFT);
      fan(110, 352, 12, 26); p.text('One start', 110, 462, 25, { align: 'centre' });
      c = chain(p, 366, 448, 24, 26, 7);
      p.part('gapName', function () { p.text('I_N', c[3][0] + 24, c[3][1] + 92, 32, { color: LEFT, bold: true }); });
      p.part('caption', function () { p.text('Tip to tail', 390, 500, 27, { align: 'centre', bold: true }); }); p.caption = [390, 500, 27];
      p.text('1  Draw the arrows 120° apart', 34, 556, 28); p.text('2  Join them tip to tail', 34, 600, 28);
      p.text('3  The gap back to the start is I_N', 34, 644, 28, { bold: true, swipe: HI.yellow });
      p.text('Even up the loads and the gap closes', 34, 704, 26);
      p.text('Needs the same power factor on A, B and C', 34, 748, 24);
      return;
    }
    p.title(['The leftover gap is the neutral current'], 50, 74, 46, LEFT);
    fan(160, 370, 18, 30); p.text('From one start', 160, 484, 27, { align: 'centre' });
    c = chain(p, 450, 494, 33, 28, 8);
    p.part('gapName', function () { p.text('I_N', c[3][0] + 26, c[3][1] + 118, 38, { color: LEFT, bold: true }); });
    p.part('caption', function () { p.text('Tip to tail', 500, 560, 29, { align: 'centre', bold: true }); }); p.caption = [500, 560, 29];
    p.text('1  Draw the arrows', 760, 178, 30); p.text('120° apart', 800, 216, 30);
    p.text('2  Join them tip to tail', 760, 274, 30);
    p.text('3  The gap back to the', 760, 332, 30, { bold: true, swipe: HI.yellow }); p.text('start is I_N', 800, 376, 30, { bold: true, swipe: HI.yellow });
    p.text('Even up the loads', 760, 446, 28); p.text('and the gap closes', 760, 482, 28);
    p.text('Needs the same power', 760, 536, 26, { color: GREY }); p.text('factor on A, B and C', 760, 570, 26, { color: GREY });
  }

  /* ---------- 4. the syllabus exercise ---------- */
  function sums(p, tall) {
    var a = LOADS[0], b = LOADS[1], c = LOADS[2], squares = a * a + b * b + c * c, pairs = a * b + b * c + c * a;
    var lines = [a + '² + ' + b + '² + ' + c + '² = ' + squares, a + ' × ' + b + ' + ' + b + ' × ' + c + ' + ' + c + ' × ' + a + ' = ' + pairs,
      squares + ' − ' + pairs + ' = ' + (squares - pairs), 'I_N = √' + (squares - pairs) + ' = ' + num(neutral(LOADS), 2) + ' A'];
    var why = ['Square each, then add', 'Multiply pairs, add', 'Take the pairs away', 'Take the square root'];
    if (tall) {
      p.title(['Worked example:', 'neutral current'], 34, 60, 42, CORAL);
      p.text('Syllabus exercise at ' + exercise(), 34, 176, 26, { color: GREY });
      p.text('I_N = √(I_A² + I_B² + I_C²', 34, 232, 33, { bold: true }); p.text('− I_A×I_B − I_B×I_C − I_C×I_A)', 92, 280, 31, { bold: true });
      chain(p, 420, 612, 21, 25, 6);
      lines.forEach(function (s, i) { p.text(why[i], 34, 344 + i * 84, 23, { color: GREY }); step(p, i, s, 34, 380 + i * 84, i === 1 ? 25 : 30, { bold: i === 3 }); });
      p.text('Do not just add the amps', 34, 700, 28, { bold: true }); p.text('The arrows point different ways', 34, 738, 26);
      p.text('Same power factor on each phase', 34, 776, 25);
      return;
    }
    p.title(['Worked example: neutral current'], 50, 74, 46, CORAL);
    p.text('Syllabus exercise at ' + exercise(), 60, 137, 25, { color: GREY });
    p.text('I_N = √(I_A² + I_B² + I_C² − I_A×I_B − I_B×I_C − I_C×I_A)', 60, 194, 36, { bold: true });
    chain(p, 170, 526, 30, 27, 7);
    lines.forEach(function (s, i) { p.text(why[i], 880, 266 + i * 60, 25, { color: GREY }); step(p, i, s, 410, 268 + i * 60, 31, { bold: i === 3 }); });
    p.text('Do not just add the amps. The arrows differ', 410, 514, 28, { bold: true });
    p.text('Same power factor on each phase. Good neutral joint', 410, 558, 25);
  }

  /* ---------- 5. open neutral. The star point of the loads leaves the centre ---------- */
  function star(p, cx, cy, R, size) {
    var o = starPoint(1), s = [cx + o.x * R, cy + o.y * R], tips = PH.map(function (h) { return add([cx, cy], h.way, R); });
    p.poly(tips, '#b9c2ca', 4);
    p.oval(cx, cy, 7, 7, INK, 4, PAPER); p.text('N', cx, cy + size + 15, size, { align: 'centre', bold: true });
    p.part('spokes', function () { tips.forEach(function (t, i) { p.line(s[0], s[1], t[0], t[1], PH[i].color, 7); }); });
    p.part('point', function () { p.oval(s[0], s[1], 10, 10, INK, 4, HI.yellow); });
    PH.forEach(function (h, i) { p.text(h.name, tips[i][0] + (i ? h.way[0] * size : 0), tips[i][1] + (i ? size * 0.7 : -13), size, { align: 'centre', color: h.color, bold: true }); });
    p.star = { cx: cx, cy: cy, R: R };
  }
  function meters(p, x, w, y, gap, size) {
    var s = supply(), o = starPoint(1), mark = x + w * s.volts / s.line;
    PH.forEach(function (h, i) {
      var yy = y + gap * i;
      p.text(h.name, x - 14, yy + size * 0.42, size, { align: 'right', color: h.color, bold: true });
      p.box(x, yy - 13, w, 26, GREY, 3, '#eef2f5', 3);
      p.part('bars', function () { p.path([[x + 6, yy], [x - 6 + w * o.volts[i] / s.line, yy]], h.color, 15); });
      p.part('volts', function () { p.text(num(o.volts[i], 0) + ' V', x + w + 14, yy + size * 0.42, size, { bold: true }); });
    });
    p.line(mark, y - 22, mark, y + gap * 2 + 22, INK, 4);
    p.text(s.volts + ' V', mark, y - 30, size * 0.9, { align: 'centre' });
    p.meters = { x: x, w: w, y: y, gap: gap, size: size };
  }
  function shift(p, tall) {
    var s = supply(), loads = 'Loads: A 10 A, B 6 A, C 4 A';
    if (tall) {
      p.title(['Bad neutral: the', 'star point shifts'], 34, 60, 42, CORAL);
      p.text(nominal(), 34, 176, 25, { color: GREY });
      star(p, 180, 356, 126, 28);
      p.text('N: supply', 356, 262, 25); p.text('star point', 356, 294, 25);
      p.oval(368, 344, 10, 10, INK, 4, HI.yellow); p.text('Load star', 390, 352, 25); p.text('point', 390, 384, 25);
      p.part('joint', function () { p.text('Open neutral', 356, 446, 29, { color: CORAL, bold: true }); }); p.joint = [356, 446, 29];
      meters(p, 72, 400, 526, 42, 27);
      p.text(loads, 34, 668, 25);
      p.text('Heavy A sags. Light C goes high', 34, 708, 29, { bold: true, swipe: HI.yellow });
      p.text('A light load can climb towards ' + s.line + ' V', 34, 746, 25); p.text('On a ' + exercise() + ' site, towards ' + s.siteLine + ' V', 34, 780, 25);
      return;
    }
    p.title(['Bad neutral: the star point shifts'], 50, 74, 46, CORAL);
    p.text(nominal(), 610, 138, 25, { color: GREY });
    star(p, 250, 378, 200, 32);
    p.text('N: supply star point', 440, 176, 26); p.oval(452, 212, 10, 10, INK, 4, HI.yellow); p.text('Load star point', 474, 221, 26);
    p.part('joint', function () { p.text('Open neutral', 250, 556, 32, { align: 'centre', color: CORAL, bold: true }); }); p.joint = [250, 556, 32];
    meters(p, 660, 370, 292, 48, 29);
    p.text(loads, 760, 176, 26); p.text('Fixed resistances', 760, 212, 26);
    p.text('Heavy A sags. Light C goes high', 610, 460, 32, { bold: true, swipe: HI.yellow });
    p.text('A light load can climb towards ' + s.line + ' V', 610, 510, 26);
    p.text('On a ' + exercise() + ' site, towards ' + s.siteLine + ' V', 610, 546, 26); p.text('The supply has not changed', 610, 582, 26);
  }

  /* ---------- 6. which side of the MEN link the break is on ---------- */
  function link(p, o, size) {
    var bar = o.bar, mid = (bar[0] + bar[1]) / 2, L = o.load, S = o.supply, frame = L[0] + L[2] / 2;
    p.box(o.board[0], o.board[1], o.board[2], o.board[3], GREY, 4, '#f3f6f8', 10);
    p.text('Switchboard', mid, o.board[1] - 11, size, { align: 'centre' });
    p.box(S[0], S[1], S[2], S[3], INK, 5, '#eef2f5', 9); p.text('Supply', S[0] + S[2] / 2, S[1] + S[3] / 2 + size * 0.4, size, { align: 'centre' });
    p.box(L[0], L[1], L[2], L[3], INK, 9, STEEL, 9); p.text('Load', frame, L[1] + L[3] / 2 + size * 0.4, size, { align: 'centre' });
    p.arrow([[frame, L[1] - 50], [frame, L[1] - 8]], PH[0].color, 6, 15); p.text('Active', frame, L[1] - 58, size, { align: 'centre', color: PH[0].color });
    p.line(S[0] + S[2], o.yn, bar[0], o.yn, INK, 7); p.line(bar[1], o.yn, L[0], o.yn, INK, 7);
    p.path([[bar[0], o.ye, true], [o.stake, o.ye, true], [o.stake, o.ground, true]], EARTH, 6);
    [22, 14, 6].forEach(function (w, i) { p.line(o.stake - w, o.ground + i * 9, o.stake + w, o.ground + i * 9, EARTH, 5); });
    p.path([[bar[1], o.ye, true], [frame, o.ye, true], [frame, L[1] + L[3] + 6, true]], EARTH, 7);
    p.line(mid, o.yn, mid, o.ye, COPPER, 12);
    p.box(bar[0], o.yn - 13, bar[1] - bar[0], 26, INK, 4, '#aeb8c0', 4); p.box(bar[0], o.ye - 13, bar[1] - bar[0], 26, INK, 4, HI.green, 4);
    p.text('Neutral bar', mid, o.yn - 22, size, { align: 'centre', bold: true }); p.text('Earth bar', mid, o.ye + 18 + size, size, { align: 'centre', color: EARTH, bold: true });
    p.text('MEN', mid + 16, (o.yn + o.ye) / 2 - 2, size, { color: COPPER, bold: true }); p.text('link', mid + 16, (o.yn + o.ye) / 2 + size, size, { color: COPPER, bold: true });
    o.joints.forEach(function (x, i) { p.oval(x, o.yn, 9, 9, INK, 4, HI.yellow); p.text(String(i + 1), x, o.yn - 24, size * 1.15, { align: 'centre', color: CORAL, bold: true }); });
    p.men = { o: o, mid: mid, frame: frame };
  }
  function breaks(p, tall) {
    if (tall) {
      p.title(['MEN link: where is', 'the bad joint?'], 34, 60, 42, LIVE);
      link(p, { supply: [18, 236, 98, 76], load: [456, 236, 122, 76], board: [184, 196, 196, 246], bar: [200, 364], yn: 274, ye: 386, joints: [150, 418], stake: 146, ground: 432 }, 24);
      p.text('Electrode', 24, 486, 24, { color: EARTH }); p.text('Earth wire', 398, 422, 24, { color: EARTH }); p.text('Metal', 502, 348, 23, { align: 'right', color: LIVE });
      p.say = [396, 482, 26];
      step(p, 0, '1  Supply side: bonded metal can go live', 34, 540, 25, { color: LIVE, bold: true });
      step(p, 1, '2  Load side: load voltages still go wrong', 34, 588, 25, { bold: true });
      p.text('Clue: one phase high, another low', 34, 642, 27);
      p.text('Urgent: keep clear of metalwork. Tell the', 34, 690, 25, { color: CORAL }); p.text('supervisor and electricity distributor', 34, 722, 25, { color: CORAL });
      p.text('Model only. Never judge metal safe from it', 34, 770, 24, { color: GREY });
      return;
    }
    p.title(['MEN link: where is the bad joint?'], 50, 74, 46, LIVE);
    link(p, { supply: [60, 196, 130, 88], load: [850, 196, 150, 88], board: [400, 156, 250, 296], bar: [424, 626], yn: 240, ye: 376, joints: [296, 750], stake: 300, ground: 418 }, 27);
    p.text('Electrode', 146, 440, 26, { color: EARTH }); p.text('Earth wire', 700, 414, 26, { color: EARTH }); p.text('Metal frame', 1018, 250, 26, { color: LIVE });
    p.say = [920, 456, 30];
    step(p, 0, '1  Supply side: bonded metal can go live', 60, 506, 28, { color: LIVE, bold: true });
    step(p, 1, '2  Load side: load voltages still go wrong', 60, 548, 28, { bold: true });
    p.text('Clue: one phase high, another low', 690, 506, 27);
    p.text('Model only. It cannot prove safety', 690, 548, 25, { color: GREY });
    p.text('Urgent: keep clear of metalwork. Tell the supervisor and electricity distributor', 60, 588, 27, { color: CORAL });
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: shared, title: 'The Neutral Is the Shared Return Path', about: function () { var s = supply(); return 'A three phase four wire circuit. Three supply windings meet at the supply star point. Phases A, B and C each feed one load. The loads meet at their own star point, and the neutral joins the two star points. Loads of 10, 6 and 4 amps at the same power factor leave ' + num(neutral(LOADS), 2) + ' amps in the neutral. The neutral has two jobs. It carries the current left over by the loads, and it holds the star point near 0 volts so each load gets its phase voltage. White phase B is drawn grey. Australian nominal supply is ' + s.volts + '/' + s.line + ' volts at ' + s.hz + ' hertz. ' + s.site + '/' + s.siteLine + ' volts is still very standard on site. Standard: AS/NZS, reference to be confirmed. Standard: IEC, separate, reference to be confirmed.'; } },
    { draw: cancel, title: 'Equal Loads Cancel in the Neutral', about: function () { return 'Three equal sine wave currents, each 120 degrees after the last. A line marks one moment. Beside the waves, the currents above zero at that moment are stacked up and those below zero are stacked down. The two stacks are the same height, so A plus B plus C is zero at every moment. 10 amps on each phase leaves 0 amps in the neutral, not 30 amps. This holds for equal loads with the same power factor and clean sine waves. Harmonic currents can add up in the neutral.'; } },
    { draw: gap, title: 'The Leftover Gap Is the Neutral Current', about: function () { return 'Current arrows for A at 10 amps, B at 6 amps and C at 4 amps. First they are drawn 120 degrees apart from one start. Then they are joined tip to tail. The gap from the last tip back to the start is the neutral current, I N. When the loads are evened up, the gap closes. The three loads need the same power factor. In the moving sketch B slides onto the tip of A, C slides onto the tip of B, the gap is drawn, and then the loads even up at 6 amps each.'; } },
    { draw: sums, title: 'Worked Example: Neutral Current', about: function () { return 'Syllabus exercise at ' + exercise().replace(' V', ' volts') + '. Loads at the same power factor draw A 10 amps, B 6 amps and C 4 amps. The formula gives the length of the gap in the arrow chain. Step 1, square each current and add: 100 plus 36 plus 16 is 152. Step 2, multiply the pairs and add: 60 plus 24 plus 40 is 124. Step 3, take the pairs away: 28. Step 4, take the square root: ' + num(neutral(LOADS), 2) + ' amps. Do not just add the amps, because the arrows point different ways. The neutral joint is good. The result is illustrative.'; } },
    { draw: shift, title: 'Bad Neutral: The Star Point Shifts', about: function () { var s = supply(), v = starPoint(1).volts.map(function (n) { return num(n, 0); }); return 'The ' + s.volts + '/' + s.line + ' volt nominal supply, with fixed resistance loads that draw A 10, B 6 and C 4 amps at ' + s.volts + ' volts. A triangle joins the three supply phases, with the supply star point N at its centre. With a good neutral, each load gets ' + s.volts + ' volts. With an open neutral, the star point of the loads moves away from N towards phase A. In this model load A falls to ' + v[0] + ' volts, load B rises to ' + v[1] + ' volts and load C rises to ' + v[2] + ' volts. The heavily loaded phase sags and a lightly loaded phase can climb towards ' + s.line + ' volts. On a ' + s.site + '/' + s.siteLine + ' volt site supply it climbs towards ' + s.siteLine + ' volts. The supply voltages have not changed. In the moving sketch the joint goes from good to open and back.'; } },
    { draw: breaks, title: 'MEN Link: Where Is the Bad Joint?', about: function () { return 'A switchboard with a neutral bar joined to an earth bar by the MEN link. MEN means Multiple Earthed Neutral. The earth bar connects to the earth electrode and, by the earth wire, to the metal frame of the load. Position 1 is a bad neutral joint on the supply side of the MEN link. The neutral and the metalwork bonded to it can rise in voltage and give a shock. Position 2 is on the load side. Load voltages still go wrong, and in this simple model the bonded metal stays with the supply neutral. Current returning through the ground is left out. Never judge real metalwork safe from a model. The clue on the job is one phase high and another low. A suspected neutral fault is urgent. Keep people clear of metalwork and tell the supervisor and the electricity distributor.'; } }
  ];

  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('AC-11 board index must be 0 to ' + (BOARDS.length - 1));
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

    // Alternating current. The beads rock to and fro about their places. They do not travel round.
    function beads(g, d) {
      var rim = path(g, d, INK, 13), core = path(g, d, '#ffd24a', 8);
      [rim, core].forEach(function (el) { el.style.strokeDasharray = '0.1 27.900'; });
      return function (swing) { [rim, core].forEach(function (el) { el.style.strokeDashoffset = String(n1(-14 - swing * 12)); }); };
    }
    function arrowD(a, b, head) {
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), z = Math.min(head, len * 0.6);
      if (len < 1.5) return 'M0 0';
      return seg(a[0], a[1], b[0], b[1]) + 'M' + n1(b[0] - z * Math.cos(ang - 0.5)) + ' ' + n1(b[1] - z * Math.sin(ang - 0.5)) + 'L' + n1(b[0]) + ' ' + n1(b[1]) + 'L' + n1(b[0] - z * Math.cos(ang + 0.5)) + ' ' + n1(b[1] - z * Math.sin(ang + 0.5));
    }

    /* ---------- 1. equal loads leave the neutral still. Unequal loads set it moving ---------- */
    function sharedSketch() {
      var o = p.grid, T = 14, at = function (k) { return o.x + o.w * k; }, EVEN = [6, 6, 6];
      hide('left');
      var g = top(), rows = PH.map(function (h, i) {
        hide('amps' + i);
        var y = o.y + o.gap * i;
        return { move: beads(g, seg(at(0.29), y, at(0.6), y)), say: live(g, at(0.72), y + o.size * 0.42, o.size, { align: 'centre', bold: true }) };
      });
      // The neutral is drawn from the loads to the supply, so its current is the sum of the three.
      var back = beads(after('neutral'), seg(at(0.88), o.yn, at(0.1), o.yn)), say = live(g, at(0.46), o.yn + o.size * 1.35, o.size, { align: 'centre', color: LEFT, bold: true });
      frames.push(function (t) {
        var u = wrap(t, T), even = u < 6, k = u < 6 ? 0 : Math.min(ease((u - 6) / 1.2), ease((T - u) / 0.8)), sum = 0;
        rows.forEach(function (r, i) {
          var v = mix(EVEN[i], LOADS[i], k) / 10 * Math.sin(t * 3 - PH[i].lag * RAD);
          sum += v; r.move(v); r.say((even ? EVEN : LOADS)[i] + ' A');
        });
        back(sum); say('N ' + num(neutral(even ? EVEN : LOADS), 2) + ' A');
      });
    }

    /* ---------- 2. the moment slides along. The two stacks always match ---------- */
    function cancelSketch() {
      var b = p.beat, h = b.amp;
      hide('cursor'); hide('bars'); fade('wave', 0.55);
      var line = path(under('wave'), seg(0, b.y - h - 2, 0, b.y + h + 8), HI.yellow, 9), g = after('bars');
      var bars = PH.map(function (q) { return path(g, 'M0 0', INK, 3, q.color); }), over = after('wave'), dots = PH.map(function (q) { return dot(over, 9, q.color, INK); });
      frames.push(function (t) {
        var deg = wrap(MOMENT + t * 36, 360), x = b.x + b.w * deg / 360;
        place(line, x, 0);
        dots.forEach(function (d, i) { place(d, x, b.y - h * currentAt(i, deg)); });
        stacks(deg).forEach(function (r) {
          var y1 = b.by + h * r[1], y2 = y1 + h * r[2];
          bars[r[0]].setAttribute('d', r[2] < 0.01 ? 'M0 0' : seg(b.bx, y1, b.bx + b.bar, y1) + 'L' + n1(b.bx + b.bar) + ' ' + n1(y2) + 'L' + n1(b.bx) + ' ' + n1(y2) + 'Z');
          show(bars[r[0]], r[2] < 0.01 ? 0 : 1);
        });
      });
    }

    /* ---------- 3. join the arrows, draw the gap, then even up the loads ---------- */
    function gapSketch() {
      var c = p.chain, T = 15, EVEN = 6;
      ['link0', 'link1', 'link2', 'gap'].forEach(function (n) { fade(n, 0.15); });
      hide('names'); hide('gapName'); hide('caption');
      var g = after('gap'), arrows = PH.map(function (h) { return path(g, 'M0 0', h.color, c.width); }), left = path(g, 'M0 0', INK, c.width), tag = group(g), over = top();
      var names = PH.map(function (h, i) { var box = group(over); return { el: box, say: live(box, 0, 0, c.size, { align: i ? 'left' : 'right', color: h.color, bold: true }) }; });
      live(tag, 0, 0, c.size * 1.25, { color: LEFT, bold: true })('I_N'); path(tag, 'M0 0', 'none', 0);
      var caption = live(over, p.caption[0], p.caption[1], p.caption[2], { align: 'centre', bold: true });
      frames.push(function (t) {
        var u = wrap(t, T), b = ease((u - 1) / 2), d = ease((u - 3.5) / 2), close = ease((u - 6) / 1.2), k = ease((u - 9) / 3), out = clamp((T - u) / 0.5);
        var amps = LOADS.map(function (i) { return mix(i, EVEN, k); }), q = corners(amps, c.x, c.y, c.scale), origin = q[0];
        var from = [origin, [mix(origin[0], q[1][0], b), mix(origin[1], q[1][1], b)], [mix(origin[0], q[2][0], d), mix(origin[1], q[2][1], d)]];
        PH.forEach(function (h, i) {
          var tip = add(from[i], h.way, amps[i] * c.scale), mid = add(from[i], h.way, amps[i] * c.scale * 0.5);
          arrows[i].setAttribute('d', arrowD(from[i], tip, c.width * 2.8)); show(arrows[i], out);
          place(names[i].el, mid[0] + [-16, 12, 12][i], mid[1] + [0, -12, c.size + 6][i]); names[i].say(h.name + ' ' + num(amps[i], 0) + ' A');
          show(names[i].el, out * (i === 1 ? b : i === 2 ? d : 1));
        });
        var end = q[3], to = [mix(end[0], origin[0], close), mix(end[1], origin[1], close)], on = u > 6 ? out : 0;
        left.setAttribute('d', arrowD(end, to, c.width * 2.6)); show(left, on);
        place(tag, (end[0] + origin[0]) / 2 + 22, (end[1] + origin[1]) / 2 + c.size); show(tag, on * close * clamp((1 - k) * 4));
        caption(u < 1 ? 'All from one start' : u < 3.5 ? 'Slide B onto A' : u < 6 ? 'Slide C onto B' : u < 9 ? 'The gap is I_N' : u < 12 ? 'Even up the loads' : 'No gap, 0 A');
      });
    }

    /* ---------- 4. each line of the sum lights the arrows it uses ---------- */
    function sumsSketch() {
      var c = p.chain, q = corners(LOADS, c.x, c.y, c.scale), reading = stepper(3.2), g = under('link0');
      function glow(list, color) { return list.map(function (e) { return path(g, seg(q[e][0], q[e][1], q[(e + 1) % 4][0], q[(e + 1) % 4][1]), color, 24); }); }
      var sides = glow([0, 1, 2], HI.green), last = glow([3], HI.yellow)[0];
      frames.push(function (t) {
        var r = reading(t), two = Math.min(2, Math.floor(r.s / 1.05)), k = r.at === 3 ? clamp(r.end * 2) : 1;
        sides.forEach(function (el, i) {
          show(el, r.at === 0 ? ease((r.s - i * 0.8) / 0.5) : r.at === 1 ? (i === two || i === (two + 1) % 3 ? 1 : 0) : r.at === 2 ? 1 - ease(r.s / 1.5) : 0); // pairs run A and B, B and C, C and A
        });
        show(last, r.at === 3 ? k : r.at === 2 ? ease((r.s - 1) / 1.5) * 0.6 : 0);
      });
    }

    /* ---------- 5. the joint gets worse, the star point slides, and the voltages split ---------- */
    function shiftSketch() {
      var c = p.star, m = p.meters, s = supply(), T = 14;
      hide('spokes'); hide('point'); hide('joint'); hide('volts'); hide('bars');
      var g = after('spokes'), spokes = PH.map(function (h) { return path(g, 'M0 0', h.color, 7); }), spot = dot(after('point'), 11, HI.yellow, INK), over = top(), bg = after('bars');
      var rows = PH.map(function (h, i) { return { bar: path(bg, 'M0 0', h.color, 15), say: live(over, m.x + m.w + 14, m.y + m.gap * i + m.size * 0.42, m.size, { bold: true }) }; });
      var joint = live(over, p.joint[0], p.joint[1], p.joint[2], { align: portrait ? 'left' : 'centre', color: CORAL, bold: true });
      frames.push(function (t) {
        var u = wrap(t, T), share = ease((u - 1.5) / 4) - ease((u - 11) / 2), o = starPoint(share), x = c.cx + o.x * c.R, y = c.cy + o.y * c.R;
        spokes.forEach(function (el, i) { el.setAttribute('d', seg(x, y, c.cx + PH[i].way[0] * c.R, c.cy + PH[i].way[1] * c.R)); });
        place(spot, x, y);
        rows.forEach(function (r, i) { var yy = m.y + m.gap * i; r.bar.setAttribute('d', seg(m.x + 7, yy, m.x - 7 + m.w * o.volts[i] / s.line, yy)); r.say(num(o.volts[i], 0) + ' V'); });
        joint(share < 0.005 ? 'Good neutral' : share > 0.995 ? 'Open neutral' : 'Bad joint');
      });
    }

    /* ---------- 6. break one side, then the other. Pink marks what can rise in voltage ---------- */
    function breaksSketch() {
      var o = p.men.o, mid = p.men.mid, frame = p.men.frame, L = o.load, reading = stepper(5.5), g = under('step0'), over = top(), LONG = 13;
      var yn = o.yn, ye = o.ye, low = L[1] + L[3], ring = seg(L[0], L[1], L[0] + L[2], L[1]) + 'L' + (L[0] + L[2]) + ' ' + low + 'L' + L[0] + ' ' + low + 'Z';
      var supplySide = seg(o.joints[0] + 20, yn, L[0] - 8, yn) + seg(mid, yn, mid, ye) + seg(o.stake, ye, frame, ye) + 'L' + frame + ' ' + low + seg(o.stake, ye, o.stake, o.ground) + ring;
      var loadSide = seg(o.joints[1] + 20, yn, L[0] - 8, yn);
      var glow = [supplySide, loadSide].map(function (d) { return path(g, d, '#f29ad0', 9); });
      var gaps = o.joints.map(function (x) {
        var b = group(over);
        path(b, seg(x - 11, yn, x + 11, yn), PAPER, 24);
        path(b, seg(x - LONG, yn - LONG, x + LONG, yn + LONG) + seg(x + LONG, yn - LONG, x - LONG, yn + LONG), CORAL, 6);
        return b;
      });
      var say = live(over, p.say[0], p.say[1], p.say[2], { align: 'centre', bold: true, color: LIVE });
      frames.push(function (t) {
        var r = reading(t), k = Math.min(ease(r.s / 0.5), r.at ? clamp(r.end) : ease((5.5 - r.s) / 0.4)), beat = 0.72 + 0.28 * Math.sin(r.s * 4);
        [0, 1].forEach(function (i) { show(gaps[i], i === r.at ? k : 0); show(glow[i], i === r.at ? k * ease((r.s - 0.5) / 0.8) * beat : 0); });
        say(r.at ? 'Metal stays near N' : 'Metal can go live');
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
    try { [sharedSketch, cancelSketch, gapSketch, sumsSketch, shiftSketch, breaksSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     Only settings are returned. Check answers and calculation steps are never touched. The rig works at the nominal supply. */
  var VIEWS = [
    { amps: LOADS, joint: 'good', where: 'up', playing: true },      // four wires, some current left over
    { amps: [10, 10, 10], joint: 'good', where: 'up', playing: true }, // equal loads
    { amps: LOADS, joint: 'good', where: 'up', playing: true },      // the arrows drawn on the board
    { amps: LOADS, joint: 'good', where: 'up', playing: false },     // the loads in the worked example
    { amps: LOADS, joint: 'open', where: 'down', playing: true },    // star point shift only
    { amps: LOADS, joint: 'open', where: 'up', playing: true }       // break on the supply side of the MEN link
  ];
  function preset(point) {
    var q = VIEWS[point - 1];
    if (!q) throw new RangeError('AC-11 preset point must be 1 to ' + VIEWS.length);
    return { a: q.amps[0], b: q.amps[1], c: q.amps[2], joint: q.joint, where: q.where, phase: 0, angle: 0, playing: q.playing };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['ac-11'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; }, draw: draw }, api);
})();
