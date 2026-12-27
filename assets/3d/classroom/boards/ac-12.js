/* ENG-EMT-001 · Studio v1 rollout · boards/ac-12.js · LESSON-AC-12
   Fault-loop impedance and fault protection. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['ac-12'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet, pen and sketch harness are local copies of the shared ones in boards/ac-01.js.
   Needs shell/course.js for the supply values. Values use the same relations as labs/ac-12.js. Teaching sketches, not design data.
   The breaker curve and ohms a metre are made up for teaching. Standards references and limits stay TBC. */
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
  var AMBER = '#b45f00', RED = '#c8322b', FAULT = '#8a35a3', EARTH = GREEN, BROWN = '#8a5a12', LIVE = '#a3247a';
  var LOOP = [['Supply winding', AMBER], ['Active', RED], ['Fault to metal', FAULT], ['Earth wire', EARTH], ['MEN connection', BROWN], ['Neutral back to supply', INK]];
  var ZE = 0.35, PER_METRE = 0.015, TRIP = 150, FAST = 0.02, SLOW = 8; // syllabus example and made-up teaching values, as in labs/ac-12.js
  // Prospective fault current, model trip time and frame voltage for one cable run.
  function fault(metres, volts) {
    var cable = metres * PER_METRE, zs = ZE + cable, u = volts === undefined ? supply().volts : volts, amps = u / zs;
    return { u: u, r1: cable / 2, r2: cable / 2, cable: cable, zs: zs, amps: amps, time: tripTime(amps), frame: amps * cable / 2 };
  }
  function tripTime(amps) { return amps >= TRIP - 1e-9 ? FAST : SLOW * Math.pow(TRIP / amps, 2); }
  function ohms(v) { return v.toFixed(2) + ' Ω'; }
  function secs(v) { return num(v, v < 1 ? 2 : v < 10 ? 1 : 0) + ' s'; }
  function nominal() { var s = supply(); return s.volts + '/' + s.line + ' V nominal at ' + s.hz + ' Hz'; }
  function onSite() { var s = supply(); return s.site + '/' + s.siteLine + ' V still very standard on site'; }
  function corner(q) { return [q[0], q[1], true]; }
  // The part of a line between two shares of its length.
  function cut(pts, from, to) {
    var lens = [], total = 0, run = 0, out = [], i;
    for (i = 1; i < pts.length; i++) { lens.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); total += lens[i - 1]; }
    function at(n, d) { var k = lens[n] ? Math.max(0, Math.min(1, d / lens[n])) : 0; return [pts[n][0] + (pts[n + 1][0] - pts[n][0]) * k, pts[n][1] + (pts[n + 1][1] - pts[n][1]) * k]; }
    for (i = 0; i < lens.length; i++) {
      if (run + lens[i] >= from * total && run <= to * total) { if (!out.length) out.push(at(i, from * total - run)); out.push(at(i, to * total - run)); }
      run += lens[i];
    }
    return out;
  }

  /* ---------- 1. six parts of the fault loop ---------- */
  function circuit(p, o, size) {
    var xs = o.xs, xb = o.xb, xa = o.xa, yt = o.yt, yb = o.yb, ye = o.ye, yf = o.yf, aw = o.aw, winding = [], i, k;
    for (i = 0; i <= 40; i++) { k = i / 40; winding.push([xs + (k > 0.25 && k < 0.75 ? 13 * Math.sin((k - 0.25) * 2 * Math.PI * 4) : 0), yb + (yt - yb) * k]); }
    var parts = [winding, [[xs, yt], [xa, yt], [xa, yf]], [[xa, yf], [xa - 9, yf + 14], [xa + 9, yf + 20], [xa, yf + 34]],
      [[xa, yf + 34], [xa, ye], [xb, ye]], [[xb, ye], [xb, yb]], [[xb, yb], [xs, yb]]];
    p.box(xb - 60, yt - 46, 120, yb - yt + 74, GREY, 4, '#f3f6f8', 10);
    p.text('Switchboard', xb, yb + 34 + size, size, { align: 'centre' });
    p.box(xa - aw / 2, yf - 34, aw, 104, INK, 8, STEEL, 10);
    parts.forEach(function (q, n) { p.part('loop' + n, function () { p.path(n ? q.map(corner) : q, LOOP[n][1], n === 2 ? 6 : 8); }); });
    p.box(xb - 24, yt - 16, 48, 32, INK, 4, PAPER, 4); p.line(xb - 13, yt, xb + 13, yt, RED, 5);
    p.text('Breaker', xb, yt + 28 + size, size, { align: 'centre' });
    [[xs - 40, (yt + yb) / 2], [(xb + xa) / 2 + 16, yt - 34], [xa - 38, yf + 17], [(xb + xa) / 2 + 14, ye + 36], [xb + 32, (ye + yb) / 2 + 4], [(xs + xb) / 2 - 18, yb - 36]].forEach(function (q, n) {
      p.oval(q[0], q[1], size * 0.8, size * 0.8, LOOP[n][1], 4, PAPER);
      p.text(String(n + 1), q[0], q[1] + size * 0.46, size * 0.96, { align: 'centre', color: LOOP[n][1], bold: true });
    });
    p.loop = parts;
  }
  function item(p, i, x, y, size) {
    p.part('item' + i, function () { p.text((i + 1) + '  ' + LOOP[i][0], x, y, size, { color: LOOP[i][1], bold: true }); });
    p.items[i] = { x: x - 4, y: y - size * 0.4, w: measure((i + 1) + '  ' + LOOP[i][0], size) + 8, h: size };
  }
  function trace(p, tall) {
    var i; p.items = [];
    if (tall) {
      p.title(['Follow the fault', 'around its loop'], 34, 60, 42, FAULT);
      circuit(p, { xs: 76, xb: 282, xa: 470, yt: 206, yb: 448, ye: 404, yf: 270, aw: 150 }, 24);
      p.text('Metal', 484, 368, 24); p.text('frame', 484, 396, 24);
      for (i = 0; i < 6; i++) item(p, i, 34, 556 + i * 36, 26);
      p.text('Current flows in the whole loop at once', 34, 780, 25, { bold: true });
      return;
    }
    p.title(['Follow the fault around its loop'], 50, 74, 46, FAULT);
    circuit(p, { xs: 122, xb: 390, xa: 640, yt: 172, yb: 460, ye: 400, yf: 256, aw: 160 }, 26);
    p.text('Metal', 734, 278, 26); p.text('frame', 734, 312, 26);
    for (i = 0; i < 6; i++) item(p, i, 830, 170 + i * 54, 27);
    p.text('An active touches the earthed metal frame', 500, 524, 25);
    p.text('Current flows in the whole loop at once', 500, 572, 30, { bold: true, swipe: HI.yellow });
  }

  /* ---------- 2. add up the loop. A longer run adds more ohms ---------- */
  var RUN = 60;
  function longer(p, o, size) {
    var f = fault(RUN), xa = o.start + RUN * o.metre, y1 = o.y, y2 = o.y + o.drop, end;
    p.line(o.x + o.sw, y1, o.start - o.bw, y1, AMBER, 6); p.line(o.x + o.sw, y2, o.start - o.bw, y2, AMBER, 6);
    p.box(o.x, y1 - 26, o.sw, o.drop + 52, AMBER, 5, '#fff3e2', 9);
    p.text('Z_e', o.x + o.sw / 2, (y1 + y2) / 2 + size * 0.45, size * 1.1, { align: 'centre', color: AMBER, bold: true });
    p.box(o.start - o.bw, y1 - 26, o.bw, o.drop + 52, GREY, 4, '#f3f6f8', 6);
    p.part('cable', function () { p.line(o.start, y1, xa, y1, RED, 7); p.line(o.start, y2, xa, y2, EARTH, 7); });
    p.text('R_1', o.start + 10, y1 - 11, size, { color: RED, bold: true }); p.text('R_2', o.start + 10, y2 + size + 9, size, { color: EARTH, bold: true });
    p.part('appliance', function () {
      p.box(xa, y1 - 26, o.aw, o.drop + 52, INK, 7, STEEL, 9);
      p.path([[xa + o.aw / 2 + 4, y1], [xa + o.aw / 2 - 9, (y1 + y2) / 2 + 3], [xa + o.aw / 2 + 9, (y1 + y2) / 2 - 3], [xa + o.aw / 2 - 4, y2]].map(corner), FAULT, 6);
    });
    p.part('span', function () { p.dim(o.start, o.yd, xa, o.yd, INK, 4, 12); });
    p.part('metres', function () { p.text(RUN + ' m', (o.start + xa) / 2 + size, o.yd - 9, size, { align: 'centre', bold: true }); });
    end = o.x;
    p.part('bars', function () {
      [[ZE, '#ffd9a3', AMBER], [f.r1, '#ffb9a8', RED], [f.r2, HI.green, EARTH]].forEach(function (b) { p.box(end, o.yb, b[0] * o.ohm, o.bh, b[2], 4, b[1], 2); end += b[0] * o.ohm; });
    });
    p.part('total', function () { p.text('Z_s = ' + ohms(f.zs), end + 16, o.yb + o.bh / 2 + size * 0.42, size, { bold: true }); });
    p.run = { o: o, size: size };
  }
  function sumWords(f) { return '= ' + ZE.toFixed(2) + ' + ' + f.r1.toFixed(3) + ' + ' + f.r2.toFixed(3) + ' = ' + ohms(f.zs); }
  function addUp(p, tall) {
    var words = sumWords(fault(RUN));
    if (tall) {
      p.title(['Add up the loop', 'impedance'], 34, 60, 42, AMBER);
      longer(p, { x: 34, sw: 66, bw: 26, start: 164, metre: 2, aw: 76, y: 216, drop: 62, yd: 352, yb: 386, bh: 46, ohm: 136 }, 24);
      p.text('Z_s = Z_e + R_1 + R_2', 34, 494, 38, { bold: true, swipe: HI.yellow });
      p.part('sum', function () { p.text(words, 34, 544, 26); }); p.sumAt = [34, 544, 26];
      p.text('Z_e: outside the circuit', 34, 592, 25, { color: AMBER }); p.text('R_1: active  R_2: earth wire', 34, 624, 25);
      p.text('Long run, small wire, poor joint: more ohms', 34, 672, 25, { bold: true });
      p.text('Big cables have reactance too. Total R and', 34, 714, 24); p.text('X separately, then find the impedance', 34, 744, 24);
      p.text('0.015 Ω a metre is a teaching value', 34, 782, 23, { color: GREY });
      return;
    }
    p.title(['Add up the loop impedance'], 50, 74, 46, AMBER);
    longer(p, { x: 70, sw: 110, bw: 40, start: 280, metre: 5, aw: 110, y: 166, drop: 74, yd: 308, yb: 334, bh: 52, ohm: 290 }, 29);
    p.text('Z_s = Z_e + R_1 + R_2', 70, 454, 42, { bold: true, swipe: HI.yellow });
    p.part('sum', function () { p.text(words, 530, 452, 32); }); p.sumAt = [530, 452, 32];
    p.text('Z_e: outside the circuit.  R_1: active.  R_2: earth wire', 70, 504, 27);
    p.text('Long run, small wire or poor joint: more ohms', 70, 542, 27, { bold: true }); p.text('0.015 Ω a metre is a teaching value', 740, 542, 23, { color: GREY });
    p.text('Big cables have reactance too. Total R and X separately, then find the impedance', 70, 580, 25);
  }

  /* ---------- 3. fault current against loop impedance ---------- */
  var MAX_OHMS = 3, MAX_AMPS = 700;
  function curveGraph(p, x, y, w, h, size) {
    var f = fault(RUN), pts = [], i, z;
    function X(v) { return x + w * v / MAX_OHMS; }
    function Y(v) { return y - h * v / MAX_AMPS; }
    p.arrow([[x, y], [x, y - h - 14]], INK, 4, 13); p.arrow([[x, y], [x + w + 14, y]], INK, 4, 13);
    [200, 400, 600].forEach(function (v) { p.line(x - 6, Y(v), x + 6, Y(v), INK, 4); p.text(v + ' A', x - 14, Y(v) + size * 0.4, size, { align: 'right' }); });
    [1, 2, 3].forEach(function (v) { p.line(X(v), y - 6, X(v), y + 6, INK, 4); p.text(v + ' Ω', X(v), y + 14 + size, size, { align: 'centre' }); });
    p.text('I_f', x + 16, y - h + size * 0.2, size * 1.1, { color: RED, bold: true }); p.text('Z_s', x + w * 5 / 6, y + 15 + size, size * 1.1, { align: 'centre', color: AMBER, bold: true });
    for (i = 0; i <= 24; i++) { z = ZE + (MAX_OHMS - ZE) * Math.pow(i / 24, 1.6); pts.push([X(z), Y(f.u / z)]); }
    p.part('curve', function () { p.path(pts, RED, 7); });
    p.part('guides', function () { p.line(X(f.zs), y, X(f.zs), Y(f.amps), AMBER, 4); p.line(x, Y(f.amps), X(f.zs), Y(f.amps), RED, 4); });
    p.part('spot', function () { p.oval(X(f.zs), Y(f.amps), 10, 10, INK, 4, HI.yellow); });
    p.graph = { x: x, y: y, w: w, h: h };
  }
  function currentWords(f) { return '= ' + f.u + ' ÷ ' + f.zs.toFixed(2) + ' = ' + num(f.amps, 0) + ' A'; }
  function current(p, tall) {
    var words = currentWords(fault(RUN));
    if (tall) {
      p.title(['Low loop impedance,', 'big fault current'], 34, 60, 42, RED);
      curveGraph(p, 126, 440, 420, 246, 24);
      p.text('I_f = U ÷ Z_s', 34, 538, 42, { bold: true, swipe: HI.yellow });
      p.part('now', function () { p.text(words, 34, 592, 32, { bold: true }); }); p.nowAt = [34, 592, 32];
      p.text('U = ' + supply().volts + ' V, phase to earth', 34, 638, 26);
      p.text(nominal(), 34, 690, 26, { bold: true }); p.text(onSite(), 34, 728, 25);
      p.text('Standard: AS/NZS TBC', 34, 776, 23, { color: GREY }); p.text('Standard: IEC TBC', 330, 776, 23, { color: GREY });
      return;
    }
    p.title(['Low loop impedance, big fault current'], 50, 74, 46, RED);
    curveGraph(p, 150, 500, 480, 350, 26);
    p.text('I_f = U ÷ Z_s', 720, 184, 46, { bold: true, swipe: HI.yellow });
    p.part('now', function () { p.text(words, 720, 250, 36, { bold: true }); }); p.nowAt = [720, 250, 36];
    p.text('U = ' + supply().volts + ' V, phase to earth', 720, 304, 28);
    p.text('Double Z_s, half the current', 720, 356, 28, { swipe: HI.green });
    p.text(nominal(), 720, 432, 27, { bold: true }); p.text(onSite(), 720, 470, 24);
    p.text('Standard: AS/NZS TBC', 720, 528, 24, { color: GREY }); p.text('Standard: IEC TBC', 720, 564, 24, { color: GREY });
  }

  /* ---------- 4. does it trip fast. Time axis: each step is ten times longer ---------- */
  var TOP_AMPS = 400, SHORT = 30, LONG = 150;
  function tripGraph(p, x, y, w, h, size) {
    function X(v) { return x + w * v / TOP_AMPS; }
    function Y(s) { return y - h * (Math.log(s) / Math.LN10 + 2) / 4; }
    var i, slow = [], a = fault(SHORT), b = fault(LONG);
    p.arrow([[x, y], [x, y - h - 14]], INK, 4, 13); p.arrow([[x, y], [x + w + 14, y]], INK, 4, 13);
    [0.01, 0.1, 1, 10, 100].forEach(function (s) { p.line(x - 6, Y(s), x + 6, Y(s), INK, 4); p.text(s + ' s', x - 14, Y(s) + size * 0.4, size, { align: 'right' }); });
    [100, 200, 300, 400].forEach(function (v) { p.line(X(v), y - 6, X(v), y + 6, INK, 4); p.text(v + ' A', X(v), y + 14 + size, size, { align: 'centre' }); });
    for (i = 0; i <= 12; i++) { var amps = 46 + (TRIP - 46) * i / 12; slow.push([X(amps), Y(tripTime(Math.min(amps, TRIP - 0.01))), i === 12]); }
    p.part('curve', function () { p.path(slow.concat([[X(TRIP), Y(FAST), true], [X(TOP_AMPS), Y(FAST)]]), BLUE, 7); });
    p.text('Slow trip', X(TRIP) + 18, Y(3), size, { color: BLUE }); p.text('Fast trip', X(TRIP) + 18, Y(0.055), size, { color: BLUE });
    p.part('cases', function () {
      p.oval(X(a.amps), Y(a.time), 11, 11, INK, 4, HI.green); p.oval(X(b.amps), Y(b.time), 11, 11, INK, 4, HI.coral);
      p.text(SHORT + ' m', X(a.amps) + 22, Y(a.time) - 20, size, { color: EARTH, bold: true }); p.text(LONG + ' m', X(b.amps) + 20, Y(b.time) - 10, size, { color: CORAL, bold: true });
    });
    p.graph = { x: x, y: y, w: w, h: h, size: size };
  }
  function runWords(m) { var f = fault(m); return [m + ' m run, Z_s ' + ohms(f.zs), num(f.amps) + ' A, trips in ' + secs(f.time)]; }
  function trip(p, tall) {
    var a = runWords(SHORT), b = runWords(LONG);
    if (tall) {
      p.title(['Big current,', 'fast trip'], 34, 60, 42, BLUE);
      tripGraph(p, 126, 446, 412, 270, 24);
      p.text(a[0], 34, 532, 27, { color: EARTH, bold: true }); p.text(a[1], 34, 568, 27);
      p.text(b[0], 34, 616, 27, { color: CORAL, bold: true }); p.text(b[1], 34, 652, 27);
      p.text('Breaker curve made up for teaching', 34, 702, 26, { bold: true, swipe: HI.yellow });
      p.text("Real job: use the device's own curve", 34, 742, 25);
      p.text('Trip time limits: AS/NZS TBC. IEC TBC', 34, 780, 24, { color: GREY });
      return;
    }
    p.title(['Big current, fast trip'], 50, 74, 46, BLUE);
    tripGraph(p, 150, 506, 480, 350, 26);
    p.text(a[0], 720, 170, 30, { color: EARTH, bold: true }); p.text(a[1], 720, 212, 30);
    p.text(b[0], 720, 276, 30, { color: CORAL, bold: true }); p.text(b[1], 720, 318, 30);
    p.text('Breaker curve made up', 720, 390, 30, { bold: true, swipe: HI.yellow }); p.text('for teaching', 720, 430, 30, { bold: true, swipe: HI.yellow });
    p.text("Real job: use the device's own curve", 720, 484, 25);
    p.text('Trip time limit, AS/NZS: TBC', 720, 534, 24, { color: GREY }); p.text('Trip time limit, IEC: TBC', 720, 568, 24, { color: GREY });
  }

  /* ---------- 5. voltage on the frame, and how long it stays ---------- */
  var FAR = 100;
  function shares(f) { return [f.r2 / f.zs, f.r1 / f.zs, ZE / f.zs]; } // from the earth bar upwards
  function touch(p, o, size) {
    var f = fault(FAR), y = o.y, at = y, mid = o.ax + o.aw / 2, top = y - o.h * shares(f)[0], man = o.man, k = o.k;
    p.line(o.x - 14, y, man + 44 * k, y, EARTH, 7); p.text('Earth bar, 0 V', o.x - 10, y + 14 + size, size, { color: EARTH });
    p.part('stack', function () {
      shares(f).forEach(function (s, i) {
        var h = s * o.h;
        p.box(o.x, at - h, o.bw, h, [EARTH, RED, AMBER][i], 4, [HI.green, '#ffb9a8', '#ffd9a3'][i], 2);
        p.text(['R_2', 'R_1', 'Z_e'][i], o.x + o.bw / 2, at - h / 2 + size * 0.4, size, { align: 'centre', bold: true });
        at -= h;
      });
    });
    p.text(f.u + ' V', o.x + o.bw / 2, y - o.h - 13, size, { align: 'centre', bold: true });
    p.part('height', function () { p.dim(o.x + o.bw + 18, y - 4, o.x + o.bw + 18, top, LIVE, 5, 12); });
    p.part('reading', function () { p.text(num(f.frame, 0) + ' V', o.x + o.bw + 32, y - o.h * 0.17, size * 1.15, { color: LIVE, bold: true }); });
    p.arrow([[mid, o.ay - 74 * k], [mid, o.ay - 8]], RED, 6, 15); p.text('Active', mid, o.ay - 86 * k, size, { align: 'centre', color: RED });
    p.part('frame', function () { p.box(o.ax, o.ay, o.aw, o.ah, INK, 8, '#f7c3df', 10); });
    p.text('Metal', mid, o.ay + o.ah / 2 - 2, size, { align: 'centre' }); p.text('frame', mid, o.ay + o.ah / 2 + size + 2, size, { align: 'centre' });
    p.line(mid, o.ay + o.ah + 4, mid, y, EARTH, 7); p.text('R_2', mid + 14, (o.ay + o.ah + y) / 2 + size * 0.4, size, { color: EARTH, bold: true });
    var head = o.ay - 26 * k, r = 21 * k; // a person reaching for the frame
    p.oval(man, head, r, r, INK, 5, PAPER); p.line(man, head + r, man, y - 74 * k, INK, 6);
    p.line(man, head + r + 24 * k, o.ax + o.aw + 9, o.ay + 40 * k, INK, 6); p.line(man, head + r + 24 * k, man + 26 * k, head + r + 74 * k, INK, 6);
    p.line(man, y - 74 * k, man - 22 * k, y - 6, INK, 6); p.line(man, y - 74 * k, man + 22 * k, y - 6, INK, 6);
    p.touch = { o: o, size: size };
  }
  function frame(p, tall) {
    var f = fault(FAR), sum = '= ' + num(f.amps) + ' × ' + f.r2.toFixed(2) + ' = ' + num(f.frame, 0) + ' V', state = FAR + ' m run: ' + secs(f.time) + ' to trip';
    if (tall) {
      p.title(['Why a slow trip', 'is dangerous'], 34, 60, 42, LIVE);
      touch(p, { x: 44, bw: 70, y: 452, h: 256, ax: 262, aw: 124, ay: 280, ah: 100, man: 480, k: 0.8 }, 24);
      p.part('state', function () { p.text(state, 34, 536, 29, { color: CORAL, bold: true }); }); p.stateAt = [34, 536, 29];
      p.text('Frame voltage = I_f × R_2', 34, 594, 30, { bold: true, swipe: HI.yellow }); p.text(sum, 34, 638, 28);
      p.text('The frame stays live until the breaker trips', 34, 686, 25, { bold: true });
      p.text('Low Z_s: fast trip, short danger', 34, 726, 26);
      p.text('Model only. Measured to the earth bar', 34, 774, 24, { color: GREY });
      return;
    }
    p.title(['Why a slow trip is dangerous'], 50, 74, 46, LIVE);
    touch(p, { x: 74, bw: 90, y: 490, h: 330, ax: 350, aw: 150, ay: 268, ah: 130, man: 610, k: 1 }, 27);
    p.part('state', function () { p.text(state, 330, 562, 32, { color: CORAL, bold: true }); }); p.stateAt = [330, 562, 32];
    p.text('Frame voltage = I_f × R_2', 710, 184, 34, { bold: true, swipe: HI.yellow }); p.text(sum, 710, 236, 31);
    p.text('The frame stays live', 710, 306, 31, { bold: true }); p.text('until the breaker trips', 710, 346, 31, { bold: true });
    p.text('Low Z_s: fast trip, short danger', 710, 410, 28); p.text('High Z_s: slow trip, long danger', 710, 450, 28);
    p.text('Model only. Measured to the earth', 710, 512, 25, { color: GREY }); p.text('bar, with equal R_1 and R_2', 710, 546, 25, { color: GREY });
  }

  /* ---------- 6. the syllabus example ---------- */
  function example(p, tall) {
    var s = supply(), n = fault(SHORT), site = fault(SHORT, s.site);
    var lines = ['Z_s = ' + ZE.toFixed(2) + ' + ' + n.cable.toFixed(2) + ' = ' + ohms(n.zs), 'I_f = ' + s.volts + ' ÷ ' + n.zs.toFixed(2) + ' = ' + num(n.amps) + ' A', s.site + ' ÷ ' + n.zs.toFixed(2) + ' = ' + num(site.amps) + ' A', 'Is it enough for a fast trip?'];
    var why = ['Add up the loop', 'Use the ' + s.volts + ' V nominal supply', 'Compare ' + s.site + ' V, the site figure', "Check the device's own curve"];
    function sketch(x, y, w, h, size) {
      var pts = [[x, y + h], [x, y], [x + w, y], [x + w, y + h], [x, y + h]];
      p.part('ring', function () { p.path(pts.map(corner), INK, 6); });
      p.oval(x, y + h / 2, size * 1.25, size * 1.25, INK, 5, PAPER); p.sine(x - size * 0.7, y + h / 2, size * 1.4, size * 0.4, 0, 1, AMBER, 4);
      p.part('volts', function () { p.text(s.volts + ' V', x + size * 1.65, y + h / 2 + size * 0.45, size, { bold: true }); });
      p.box(x + w * 0.24, y - size * 0.8, w * 0.52, size * 1.6, AMBER, 5, '#fff3e2', 5); p.text(ohms(ZE), x + w / 2, y + size * 0.42, size, { align: 'centre', bold: true });
      p.text('Z_e', x + w / 2, y - size * 1.2, size, { align: 'centre', color: AMBER, bold: true });
      p.box(x + w * 0.24, y + h - size * 0.8, w * 0.52, size * 1.6, EARTH, 5, '#e9f8e8', 5); p.text(ohms(n.cable), x + w / 2, y + h + size * 0.42, size, { align: 'centre', bold: true });
      p.text('R_1 + R_2', x + w / 2, y + h + size * 2.15, size, { align: 'centre', color: EARTH, bold: true });
      p.text('I_f', x + w - 16, y + h / 2 + size * 0.4, size * 1.1, { align: 'right', color: RED, bold: true }); p.head(x + w, y + h / 2 + 8, Math.PI / 2, 19, RED, 6);
      p.net = { x: x, y: y, w: w, h: h, size: size, pts: pts };
    }
    if (tall) {
      p.title(['Worked example:', 'fault current'], 34, 60, 42, CORAL);
      sketch(80, 222, 430, 132, 27);
      lines.forEach(function (t, i) { p.text(why[i], 34, 456 + i * 68, 24, { color: GREY }); step(p, i, t, 34, 490 + i * 68, 30, { bold: i === 1 }); });
      p.text('A cold reading is lower than in service', 34, 738, 25);
      p.text('Authorised people do the testing', 34, 778, 25, { color: CORAL });
      return;
    }
    p.title(['Worked example: fault current'], 50, 74, 46, CORAL);
    sketch(110, 200, 300, 200, 29);
    lines.forEach(function (t, i) { p.text(why[i], 500, 156 + i * 80, 26, { color: GREY }); step(p, i, t, 500, 196 + i * 80, 34, { bold: i === 1 }); });
    p.text('Illustrative values', 948, 196, 25, { color: GREY });
    p.text('Limits: TBC', 948, 232, 25, { color: GREY });
    p.text('Wire resistance rises with heat, so a cold reading is lower than in service', 60, 526, 27);
    p.text('Authorised people test, under workplace procedures. RCD circuits: no-trip mode', 60, 574, 25, { color: CORAL });
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: trace, title: 'Follow the Fault Around Its Loop', about: function () { return 'An active touches the metal frame of an earthed appliance. The earth fault loop has six numbered parts. 1, the supply transformer winding. 2, the active conductor through the breaker to the fault. 3, the fault to the earthed metal. 4, the earth wire, also called the protective earthing conductor. 5, the MEN connection in the switchboard. 6, the neutral back to the supply. Current flows in the whole loop at once. The moving sketch only traces the order of the parts. The normal neutral wire of the appliance is left out.'; } },
    { draw: addUp, title: 'Add Up the Loop Impedance', about: function () { var f = fault(RUN); return 'A supply, a switchboard, a cable and an appliance with a fault. Z e is the impedance outside the circuit. R 1 is the active and R 2 is the earth wire. Z s, the fault-loop impedance, is Z e plus R 1 plus R 2. For a ' + RUN + ' metre run at a teaching value of 0.015 ohms a metre, Z s is ' + ZE + ' plus ' + num(f.r1, 3) + ' plus ' + num(f.r2, 3) + ', which is ' + f.zs.toFixed(2) + ' ohms. A long run, a small wire or a poor joint all add ohms. Adding directly suits small cables, where resistance does most of the opposing. In bigger cables, total the resistance and reactance separately, then find the impedance.'; } },
    { draw: current, title: 'Low Loop Impedance, Big Fault Current', about: function () { var s = supply(), f = fault(RUN); return 'A curve of prospective fault current against loop impedance. Current falls as impedance rises. I f equals U divided by Z s. U is ' + s.volts + ' volts, phase to earth. At ' + f.zs.toFixed(2) + ' ohms the current is ' + num(f.amps, 0) + ' amps. Double the impedance gives half the current. Australian nominal supply is ' + s.volts + '/' + s.line + ' volts at ' + s.hz + ' hertz. ' + s.site + '/' + s.siteLine + ' volts is still very standard on site. Standard: AS/NZS, reference to be confirmed. Standard: IEC, separate, reference to be confirmed.'; } },
    { draw: trip, title: 'Big Current, Fast Trip', about: function () { var a = fault(SHORT), b = fault(LONG); return 'A made-up breaker curve for teaching. It is not a real device or a limit. On the time scale each step is ten times longer. At ' + TRIP + ' amps or more the model trips in ' + FAST + ' seconds. Below that it is slow. A ' + SHORT + ' metre run has a loop impedance of ' + a.zs.toFixed(2) + ' ohms, so ' + num(a.amps) + ' amps flows and it trips in ' + num(a.time, 2) + ' seconds. A ' + LONG + ' metre run has ' + b.zs.toFixed(2) + ' ohms, so ' + num(b.amps) + ' amps flows and it takes about ' + num(b.time, 0) + ' seconds. On a real job, use the time-current curve for the actual device. Trip time limits under AS/NZS standards are to be confirmed. IEC limits are separate and are also to be confirmed.'; } },
    { draw: frame, title: 'Why a Slow Trip Is Dangerous', about: function () { var f = fault(FAR), a = fault(SHORT); return 'A bar shows how the ' + f.u + ' volts is shared around the loop between Z e, R 1 and R 2. The share across R 2 is the voltage from the metal frame to the earth bar. For a ' + FAR + ' metre run, ' + num(f.amps) + ' amps times ' + f.r2.toFixed(2) + ' ohms is about ' + num(f.frame, 0) + ' volts. A person reaching for the frame could get a shock until the breaker trips. The teaching breaker takes ' + secs(f.time).replace(' s', ' seconds') + '. The moving sketch first shows a ' + SHORT + ' metre run that trips in ' + num(a.time, 2) + ' seconds, then the ' + FAR + ' metre run with its clock sped up. This is a model with equal R 1 and R 2. Real touch voltage will differ.'; } },
    { draw: example, title: 'Worked Example: Fault Current', about: function () { var s = supply(), n = fault(SHORT), b = fault(SHORT, s.site); return 'A circuit has an external impedance Z e of ' + ZE + ' ohms. R 1 plus R 2 is ' + n.cable.toFixed(2) + ' ohms. Step 1, Z s is ' + n.zs.toFixed(2) + ' ohms. Step 2, at the ' + s.volts + ' volt nominal supply, I f is ' + s.volts + ' divided by ' + n.zs.toFixed(2) + ', which is ' + num(n.amps) + ' amps. Step 3, at ' + s.site + ' volts, the site figure, it is ' + num(b.amps) + ' amps. Step 4, compare the current with the time-current curve of the actual device. The sum alone does not prove the circuit is safe. Wire resistance rises with heat, so a cold reading is lower than the value in service. Testing is for authorised people under workplace procedures. On a circuit with a residual current device, an RCD, the tester is used in no-trip mode. The values are illustrative and the limits in AS/NZS and IEC standards are to be confirmed separately.'; } }
  ];

  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('AC-12 board index must be 0 to ' + (BOARDS.length - 1));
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
    function poly(pts) { return pts.map(function (q, i) { return (i ? 'L' : 'M') + n1(q[0]) + ' ' + n1(q[1]); }).join(''); }
    function box(el, x, y, w, h) { el.setAttribute('d', h < 1 || w < 1 ? 'M0 0' : seg(x, y, x + w, y) + 'L' + n1(x + w) + ' ' + n1(y + h) + 'L' + n1(x) + ' ' + n1(y + h) + 'Z'); }
    function both(x1, y1, x2, y2) { // straight line with a head at each end
      var a = Math.atan2(y2 - y1, x2 - x1), d = seg(x1, y1, x2, y2);
      [[x1, y1, a], [x2, y2, a + Math.PI]].forEach(function (e) { [-0.5, 0.5].forEach(function (k) { d += seg(e[0], e[1], e[0] + 13 * Math.cos(e[2] + k), e[1] + 13 * Math.sin(e[2] + k)); }); });
      return d;
    }

    /* ---------- 1. trace the six parts in order, then current in the whole loop at once ---------- */
    function traceSketch() {
      var EACH = 1.5, T = 6 * EACH + 5;
      p.loop.forEach(function (q, i) { fade('loop' + i, 0.18); });
      var g = after('loop5'), inks = p.loop.map(function (q, i) { return path(g, 'M0 0', LOOP[i][1], i === 2 ? 6 : 8); });
      var sway = p.loop.map(function (q, i) { var b = group(g); return { el: b, move: i === 2 ? function () {} : beads(b, poly(q)) }; }), nib = dot(g, 11, HI.yellow, INK);
      var bands = p.items.map(function (q, i) { return path(under('item' + i), seg(q.x + q.h * 0.4, q.y, q.x + q.w - q.h * 0.4, q.y), HI.yellow, q.h * 1.15); });
      frames.push(function (t) {
        var u = wrap(t, T), now = Math.floor(u / EACH), out = clamp((T - u) / 0.5), all = now > 5;
        p.loop.forEach(function (q, i) {
          var k = clamp(u / EACH - i);
          inks[i].setAttribute('d', k > 0.01 ? poly(cut(q, 0, k)) : 'M0 0'); show(inks[i], k > 0.01 ? out : 0);
          show(bands[i], i === now ? 1 : all ? out * 0.45 : 0);
          show(sway[i].el, all ? Math.min(out, ease((u - 6 * EACH) / 0.6)) : 0); sway[i].move(Math.sin((u - 6 * EACH) * 4));
        });
        var n = Math.min(5, now), at = cut(p.loop[n], 0, clamp(u / EACH - n)), end = at[at.length - 1];
        place(nib, end[0], end[1]); show(nib, all ? 0 : 1);
      });
    }

    /* ---------- 2. the appliance moves away, the cable gets longer and the bar grows ---------- */
    function addUpSketch() {
      var o = p.run.o, size = p.run.size, home = o.start + RUN * o.metre;
      ['cable', 'span', 'metres', 'bars', 'total', 'sum'].forEach(hide);
      var g = after('cable'), l1 = path(g, 'M0 0', RED, 7), l2 = path(g, 'M0 0', EARTH, 7), bg = after('bars'), over = top(), dim = path(over, 'M0 0', INK, 4);
      var bars = [['#ffd9a3', AMBER], ['#ffb9a8', RED], [HI.green, EARTH]].map(function (c) { return path(bg, 'M0 0', c[1], 4, c[0]); });
      var far = group(over), end = group(over), sayRun = live(far, 0, 0, size, { align: 'centre', bold: true }), sayTotal = live(end, 0, 0, size, { bold: true }), saySum = live(over, p.sumAt[0], p.sumAt[1], p.sumAt[2]);
      frames.push(function (t) {
        var m = 90 + 60 * Math.sin(t * 0.5 - Math.PI / 6), near = Math.round(m / 5) * 5, f = fault(m), shown = fault(near), xa = o.start + m * o.metre, x = o.x;
        move('appliance', 'translate(' + n2(xa - home) + ' 0)');
        l1.setAttribute('d', seg(o.start + 3, o.y, xa - 3, o.y)); l2.setAttribute('d', seg(o.start + 3, o.y + o.drop, xa - 3, o.y + o.drop));
        dim.setAttribute('d', both(o.start, o.yd, xa, o.yd));
        place(far, (o.start + xa) / 2 + size, o.yd - 9); sayRun(near + ' m');
        [ZE, f.r1, f.r2].forEach(function (z, i) { box(bars[i], x, o.yb, z * o.ohm, o.bh); x += z * o.ohm; });
        place(end, x + 16, o.yb + o.bh / 2 + size * 0.42); sayTotal('Z_s = ' + ohms(shown.zs)); saySum(sumWords(shown));
      });
    }

    /* ---------- 3. the point slides along the curve ---------- */
    function currentSketch() {
      var q = p.graph;
      hide('guides'); hide('spot'); hide('now');
      var g = after('curve'), up = path(g, 'M0 0', AMBER, 5), across = path(g, 'M0 0', RED, 5), spot = dot(g, 11, HI.yellow, INK), say = live(top(), p.nowAt[0], p.nowAt[1], p.nowAt[2], { bold: true });
      frames.push(function (t) {
        var m = 75 + 65 * Math.sin(t * 0.5 - 0.2329), f = fault(m), x = q.x + q.w * f.zs / MAX_OHMS, y = q.y - q.h * f.amps / MAX_AMPS; // starts at the 60 m point drawn on the board
        up.setAttribute('d', seg(x, q.y, x, y)); across.setAttribute('d', seg(q.x, y, x, y)); place(spot, x, y);
        say(currentWords(fault(Math.round(m / 5) * 5)));
      });
    }

    /* ---------- 4. lengthen the run and watch the trip point move ---------- */
    function tripSketch() {
      var q = p.graph;
      fade('cases', 0.3);
      var under1 = after('curve'), beam = path(under1, 'M0 0', HI.yellow, 9), spot = dot(top(), 12, HI.yellow, INK), over = top(), tag = [q.x + q.w - 4, q.y - q.h + q.size * 0.2, q.size * 1.1];
      var run = live(over, tag[0], tag[1], tag[2], { align: 'right', bold: true }), amps = live(over, tag[0], tag[1] + q.size * 1.45, tag[2], { align: 'right', color: RED, bold: true }), time = live(over, tag[0], tag[1] + q.size * 2.9, tag[2], { align: 'right', color: BLUE, bold: true });
      frames.push(function (t) {
        var u = wrap(t, 16), m = Math.round(SHORT + (LONG - SHORT) * (ease((u - 1.5) / 6) - ease((u - 10) / 4.5))), f = fault(m);
        var x = q.x + q.w * f.amps / TOP_AMPS, y = q.y - q.h * (Math.log(f.time) / Math.LN10 + 2) / 4;
        beam.setAttribute('d', seg(x, q.y, x, y)); place(spot, x, y);
        run(m + ' m run'); amps(num(f.amps, 0) + ' A'); time(secs(f.time));
      });
    }

    /* ---------- 5. a short run trips at once. A long run leaves the frame live ---------- */
    function frameSketch() {
      var o = p.touch.o, size = p.touch.size, T = 16, a = fault(SHORT), b = fault(FAR), START = 6.5, RATE = 2; // clock runs at twice real time
      ['stack', 'height', 'reading', 'state', 'frame'].forEach(hide);
      var g = after('stack'), fg = after('frame'), over = top();
      var halo = path(fg, 'M0 0', '#f29ad0', 13), body = path(fg, 'M0 0', INK, 8, STEEL);
      [halo, body].forEach(function (el) { box(el, o.ax, o.ay, o.aw, o.ah); });
      var pile = [[EARTH, HI.green, 'R_2'], [RED, '#ffb9a8', 'R_1'], [AMBER, '#ffd9a3', 'Z_e']].map(function (c) {
        var name = group(over);
        live(name, 0, 0, size, { align: 'centre', bold: true })(c[2]);
        return { bar: path(g, 'M0 0', c[0], 4, c[1]), name: name };
      });
      var arrow = path(over, 'M0 0', LIVE, 5), reading = live(over, o.x + o.bw + 32, o.y - o.h * 0.17, size * 1.15, { color: LIVE, bold: true }), state = live(over, p.stateAt[0], p.stateAt[1], p.stateAt[2], { color: CORAL, bold: true });
      frames.push(function (t) {
        var u = wrap(t, T), first = u < 5, f = first ? a : b, clock = first ? (u < 1 ? -1 : u < 1.25 ? 0 : 99) : (u - START) * RATE, on = clock >= 0 && clock < f.time, y = o.y;
        shares(f).forEach(function (s, i) {
          var h = s * o.h, k = on ? 1 : 0.25;
          box(pile[i].bar, o.x, y - h, o.bw, h); show(pile[i].bar, k); place(pile[i].name, o.x + o.bw / 2, y - h / 2 + size * 0.4); show(pile[i].name, on ? 1 : 0.5);
          y -= h;
        });
        arrow.setAttribute('d', both(o.x + o.bw + 18, o.y - 4, o.x + o.bw + 18, o.y - o.h * shares(f)[0])); show(arrow, on ? 1 : 0);
        reading(on ? num(f.frame, 0) + ' V' : '0 V');
        show(halo, on ? 0.75 + 0.25 * Math.sin(u * 9) : 0); body.style.fill = on ? '#f7c3df' : STEEL;
        state((first ? SHORT : FAR) + ' m run: ' + (clock < 0 ? 'no fault yet' : on ? 'live ' + (first ? '' : Math.floor(clock) + ' s') : 'off in ' + secs(f.time)));
      });
    }

    /* ---------- 6. each line lights the part of the loop it uses ---------- */
    function exampleSketch() {
      var q = p.net, s = supply(), reading = stepper(3.4), g = under('ring');
      hide('volts');
      var glow = [q.y, q.y + q.h].map(function (y) { return path(g, seg(q.x + q.w * 0.24, y, q.x + q.w * 0.76, y), HI.yellow, q.size * 2.3); });
      var bg = after('ring'), wave = group(bg), rock = beads(wave, poly(q.pts)), say = live(top(), q.x + q.size * 1.65, q.y + q.h / 2 + q.size * 0.45, q.size, { bold: true });
      frames.push(function (t) {
        var r = reading(t);
        glow.forEach(function (el, i) { show(el, r.at === 0 ? Math.min(ease((r.s - i) / 0.5), clamp(3.4 - r.s)) : 0); });
        show(wave, r.at === 0 ? 0 : r.at === 1 ? ease(r.s / 0.6) : Math.min(1, r.at === 3 ? r.end : 1)); rock(Math.sin(t * 4) * (r.at === 2 ? s.site / s.volts : 1));
        say((r.at === 2 ? s.site : s.volts) + ' V');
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
    try { [traceSketch, addUpSketch, currentSketch, tripSketch, frameSketch, exampleSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     Only settings are returned. Check answers and calculation steps are never touched. seg 0 shows the whole loop. */
  var VIEWS = [
    { metres: SHORT, seg: 0, playing: true },  // the whole loop
    { metres: RUN, seg: 2, playing: false },   // the run drawn on the board, active lit
    { metres: RUN, seg: 0, playing: true },    // the point drawn on the curve
    { metres: LONG, seg: 0, playing: true },   // long run, slow trip
    { metres: FAR, seg: 3, playing: true },    // the fault to the metal frame
    { metres: SHORT, seg: 0, playing: false }  // the circuit in the worked example
  ];
  function preset(point) {
    var q = VIEWS[point - 1];
    if (!q) throw new RangeError('AC-12 preset point must be 1 to ' + VIEWS.length);
    return { ze: ZE, metres: q.metres, trip: TRIP, volts: supply().volts, seg: q.seg, phase: 0, angle: 0, playing: q.playing };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['ac-12'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; }, draw: draw }, api);
})();
