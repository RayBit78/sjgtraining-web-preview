/* ENG-EMT-001 · Studio v1 rollout · boards/ac-09.js · LESSON-AC-09
   Three-phase generation, phase sequence, star and delta. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['ac-09'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet, pen and sketch harness are local copies of the ones in boards/ac-01.js.
   Needs shell/course.js for the supply values. Values use the same relations as labs/ac-09.js. Teaching sketches, not design data. */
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

  /* ---------- lesson colours and numbers ----------
     Conductors are red, white and dark blue. Links and elements are ink. Purple is voltage and copper is current, as in the lab. Nothing live is green. */
  var VOLTS = '#5a3a9c', AMPS = '#a94b12', PHASE = ['#c22a2a', PAPER, '#1f3f96'], NAME = ['#a81f26', INK, '#1f3f96'], PALE = '#dccdf5';
  var ROOT3 = Math.sqrt(3), OHMS = 24, LAGS = [[0, 120, 240], [0, 240, 120]]; // L1, L2, L3 then L1, L3, L2
  function whole(v) { return String(Math.round(v)); }
  function nominal(s) { return s.volts + '/' + s.line + ' V nominal at ' + s.hz + ' Hz'; }
  function onSite(s) { return s.site + '/' + s.siteLine + ' V still very standard on site'; }
  function wire(p, pts, k, width) { // the white lead has a dark edge so it shows on a white board
    if (k === 1) p.path(pts, INK, width + 5);
    return p.path(pts, PHASE[k], width);
  }
  function corner(cx, cy, R, deg) { return [cx + R * Math.sin(deg * RAD), cy - R * Math.cos(deg * RAD)]; } // clockwise from the top
  function between(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  // The same span moved sideways. Positive is to the left of the way it points, on the board.
  function beside(a, b, by, from, to) {
    var len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / len * by, ny = -(b[0] - a[0]) / len * by, m = between(a, b, from), n = between(a, b, to);
    return [m[0] + nx, m[1] + ny, n[0] + nx, n[1] + ny];
  }
  function element(a, b, amp) { // resistor zigzag
    var len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / len * amp, ny = -(b[0] - a[0]) / len * amp, pts = [[a[0], a[1], true], between(a, b, 0.24).concat(true)], i, m;
    for (i = 0; i < 6; i++) { m = between(a, b, 0.24 + (i + 0.5) * 0.52 / 6); pts.push([m[0] + nx * (i % 2 ? -1 : 1), m[1] + ny * (i % 2 ? -1 : 1), true]); }
    pts.push(between(a, b, 0.76).concat(true), [b[0], b[1], true]);
    return pts;
  }
  function standards(p, x1, y1, x2, y2, size) {
    p.text('Standard: AS/NZS TBC', x1, y1, size, { color: GREY }); p.text('Standard: IEC TBC', x2, y2, size, { color: GREY });
  }

  /* ---------- three waves on one axis ---------- */
  function trio(p, key, x, w, y, amp, lags, size) {
    p.line(x, y - amp - 6, x, y + amp + 6, INK, 4); p.line(x, y, x + w, y, GREY, 3);
    [0, 1, 2].forEach(function (k) {
      p.part(key + 'wave' + k, function () { if (k === 1) p.sine(x, y, w, amp, lags[k], 1, INK, 10); p.sine(x, y, w, amp, lags[k], 1, PHASE[k], 5); });
      p.text('L' + (k + 1), x + w * ((90 + lags[k]) % 360) / 360, y - amp - 14, size, { align: 'centre', bold: true, color: NAME[k] });
    });
    p[key] = { x: x, w: w, y: y, amp: amp, lags: lags };
  }

  /* ---------- 1. one alternator. The rotor is drawn with L1 at its peak ---------- */
  var START = 90;
  function alternator(p, cx, cy, R, size) {
    p.oval(cx, cy, R, R, INK, 5, STEEL); p.oval(cx, cy, R * 0.62, R * 0.62, INK, 4, PAPER);
    [0, 1, 2].forEach(function (k) {
      var q = corner(cx, cy, R * 0.81, k * 120), b = R * 0.21;
      p.box(q[0] - b, q[1] - b, b * 2, b * 2, INK, 4, PHASE[k], 5);
      p.text('L' + (k + 1), q[0], q[1] + size * 0.44, size, { align: 'centre', bold: true, color: k === 1 ? INK : PAPER });
    });
    p.part('rotor', function () {
      [[1, HI.coral], [-1, HI.blue]].forEach(function (pole) {
        var e = corner(cx, cy, R * 0.52 * pole[0], START), s = corner(0, 0, R * 0.17, START + 90);
        p.poly([[cx + s[0], cy + s[1]], [e[0] + s[0], e[1] + s[1]], [e[0] - s[0], e[1] - s[1]], [cx - s[0], cy - s[1]]], INK, 4, pole[1]);
      });
      p.oval(cx, cy, R * 0.05, R * 0.05, INK, 4, INK);
    });
    [1, -1].forEach(function (side) { var q = corner(cx, cy, R * 0.33 * side, START); p.part(side > 0 ? 'poleN' : 'poleS', function () { p.text(side > 0 ? 'N' : 'S', q[0], q[1] + size * 0.46, size, { align: 'centre', bold: true }); }); });
    p.machine = { cx: cx, cy: cy, R: R };
  }
  function moment(p, key) { // cursor and dots at the drawn instant
    var q = p[key], x = q.x + q.w * START / 360;
    p.part('now', function () {
      p.line(x, q.y - q.amp - 4, x, q.y + q.amp + 6, INK, 3);
      q.lags.forEach(function (lag, k) { if (k !== 2) p.oval(x, q.y - q.amp * Math.sin((START - lag) * RAD), 7, 7, INK, 4, k ? HI.yellow : PHASE[0]); });
    });
  }
  function generate(p, tall) {
    var s = supply(), T = 1000 / s.hz, apart = 'Peaks are 120\u00b0, or ' + num(T / 3, 2) + ' ms, apart';
    function times(q, size) { [0, 1, 2, 3].forEach(function (i) { p.text(i % 3 ? num(T * i / 3, 1) : i ? num(T) + ' ms' : '0', q.x + q.w * i / 3, q.y + q.amp + 14 + size, size, { align: 'centre' }); }); }
    if (tall) {
      p.title(['One alternator', 'makes three waves'], 34, 60, 42, AMPS);
      alternator(p, 150, 272, 108, 24);
      p.text('Three windings,', 292, 214, 27); p.text('120\u00b0 apart', 292, 250, 27);
      p.text('N passes each one', 292, 306, 27); p.text('in turn', 292, 342, 27);
      trio(p, 'main', 56, 474, 506, 76, LAGS[0], 27); moment(p, 'main'); times(p.main, 23);
      p.text(apart, 300, 664, 28, { align: 'centre', bold: true, swipe: HI.yellow });
      p.text(nominal(s), 34, 708, 25); p.text(onSite(s), 34, 742, 25);
      standards(p, 34, 782, 330, 782, 23);
      return;
    }
    p.title(['One alternator makes three waves'], 50, 74, 46, AMPS);
    alternator(p, 200, 306, 140, 29);
    trio(p, 'main', 430, 690, 286, 106, LAGS[0], 30); moment(p, 'main'); times(p.main, 25);
    p.text('Three windings, 120\u00b0 apart', 50, 494, 27); p.text('N passes each one in turn', 50, 534, 27);
    p.text(apart, 560, 486, 29, { bold: true, swipe: HI.yellow });
    p.text(nominal(s), 560, 532, 26); p.text(onSite(s), 560, 566, 26);
    p.text('Standard: AS/NZS TBC', 50, 580, 23, { color: GREY }); p.text('Standard: IEC TBC', 330, 580, 23, { color: GREY });
  }

  /* ---------- 2. phase sequence. The same three waves, then with L2 and L3 swapped ---------- */
  function dial(p, n, cx, cy, R) {
    p.oval(cx, cy, R, R, INK, 4, STEEL);
    p.part('hand' + n, function () { p.arrow([corner(cx, cy, -R * 0.6, 0), corner(cx, cy, R * 0.72, 0)], INK, 6, 15); });
    p.part('way' + n, function () { p.arrow([0, 1, 2, 3, 4].map(function (i) { return corner(cx, cy, R + 13, (n ? -1 : 1) * (20 + i * 25)); }), n ? CORAL : BLUE, 5, 14); });
    p['dial' + n] = { cx: cx, cy: cy };
  }
  function sequence(p, tall) {
    var order = ['Order: L1, L2, L3', 'Order: L1, L3, L2'];
    if (tall) {
      p.title(['Phase sequence'], 34, 64, 44, BLUE);
      p.text(order[0], 40, 138, 29, { bold: true, color: BLUE });
      trio(p, 'seq0', 40, 390, 238, 52, LAGS[0], 25); dial(p, 0, 516, 238, 46);
      p.text(order[1], 40, 340, 29, { bold: true, color: CORAL });
      trio(p, 'seq1', 40, 390, 440, 52, LAGS[1], 25); dial(p, 1, 516, 440, 46);
      p.text('Swap any two lines and the', 34, 552, 28, { bold: true, swipe: HI.yellow }); p.text('sequence reverses', 34, 592, 28, { bold: true, swipe: HI.yellow });
      p.text('A three-phase motor turns the', 34, 640, 27); p.text('other way', 34, 676, 27);
      p.text('Check with a phase sequence meter', 34, 726, 27, { bold: true });
      p.text('Colours alone are not proof', 34, 770, 28, { bold: true, color: CORAL });
      return;
    }
    p.title(['Phase sequence: the order of the peaks'], 50, 74, 46, BLUE);
    [60, 640].forEach(function (x, n) {
      p.text(order[n], x, 148, 30, { bold: true, color: n ? CORAL : BLUE });
      trio(p, 'seq' + n, x, 370, 282, 74, LAGS[n], 28);
      dial(p, n, x + 446, 282, 50);
    });
    p.text('Field turns one way', 245, 400, 26, { align: 'centre' }); p.text('Field turns the other way', 825, 400, 26, { align: 'centre' });
    p.text('Swap any two lines and the sequence reverses', 60, 464, 31, { bold: true, swipe: HI.yellow });
    p.text('A three-phase motor then turns the other way', 60, 512, 28);
    p.text('Check with a phase sequence meter', 60, 562, 29, { bold: true }); p.text('Colours alone are not proof', 690, 562, 29, { bold: true, color: CORAL });
  }

  /* ---------- 3 and 4. the two connections, with line and phase values marked ---------- */
  function load(p, key, cx, cy, R, kind, size) {
    var tip = [0, 120, 240].map(function (a) { return corner(cx, cy, R, a); }), far = [0, 120, 240].map(function (a) { return corner(cx, cy, R * 1.44, a); }), star = kind === 'star', big = size > 0;
    tip.forEach(function (a, k) {
      wire(p, [far[k], a], k, big ? 7 : 5);
      p.part(key + 'el' + k, function () { p.path(element(a, star ? [cx, cy] : tip[(k + 1) % 3], big ? R * 0.075 : R * 0.1), INK, big ? 5 : 4); });
      if (big) p.text('L' + (k + 1), far[k][0] + [16, 0, 0][k], far[k][1] + [size * 0.9, size * 1.35, size * 1.35][k], size, { align: k ? 'centre' : 'left', bold: true, color: NAME[k] });
    });
    if (star) p.oval(cx, cy, big ? 9 : 5, big ? 9 : 5, INK, 4, HI.yellow); else tip.forEach(function (q) { p.oval(q[0], q[1], big ? 7 : 4, big ? 7 : 4, INK, 4, INK); });
    p[key] = { cx: cx, cy: cy, R: R, tip: tip, far: far, star: star };
  }
  function marks(p, size) { // the four values, each its own part so the sketch can light one at a time
    var q = p.net, t = q.tip, c = [q.cx, q.cy], R = q.R, il = beside(q.far[0], t[0], -16, 0, 0.92), v = beside(t[0], t[1], q.star ? 0 : 24, 0.08, 0.92), u, i;
    p.part('vl', function () { p.dim(v[0], v[1], v[2], v[3], VOLTS, 5); p.text('V_L', (v[0] + v[2]) / 2 + 14, (v[1] + v[3]) / 2 - 8, size, { bold: true, color: VOLTS }); });
    p.part('il', function () { p.arrow([[il[0], il[1]], [il[2], il[3]]], AMPS, 6, 15); p.text('I_L', il[0] - 14, (il[1] + il[3]) / 2 + size * 0.4, size, { align: 'right', bold: true, color: AMPS }); });
    if (q.star) {
      u = beside(t[1], c, 20, 0.04, 0.9); i = beside(t[0], c, -20, 0.12, 0.88);
      p.part('vp', function () { p.dim(u[0], u[1], u[2], u[3], VOLTS, 5); p.text('V_p_h', (u[0] + u[2]) / 2 - 14, (u[1] + u[3]) / 2 + size * 1.25, size, { align: 'centre', bold: true, color: VOLTS }); });
      p.part('ip', function () { p.arrow([[i[0], i[1]], [i[2], i[3]]], AMPS, 6, 15); p.text('I_p_h', i[0] - 14, (i[1] + i[3]) / 2 + size * 0.7, size, { align: 'right', bold: true, color: AMPS }); });
      return;
    }
    u = beside(t[2], t[0], 24, 0.08, 0.92); i = beside(t[1], t[2], -24, 0.2, 0.8);
    p.part('vp', function () { p.dim(u[0], u[1], u[2], u[3], VOLTS, 5); p.text('V_p_h', (u[0] + u[2]) / 2 - 14, (u[1] + u[3]) / 2 - 8, size, { align: 'right', bold: true, color: VOLTS }); });
    p.part('ip', function () { p.arrow([[i[0], i[1]], [i[2], i[3]]], AMPS, 6, 15); p.text('I_p_h', q.cx, i[1] - 16, size, { align: 'centre', bold: true, color: AMPS }); });
  }
  function star(p, tall) {
    var s = supply(), rows = ['V_L: line to line, ' + s.line + ' V', 'V_p_h = V_L \u00f7 \u221a3 \u2248 ' + whole(s.line / ROOT3) + ' V', 'I_L: current in a supply line', 'I_p_h = I_L: only one path'];
    p.lit = ['vl', 'vp', 'il', 'ip'];
    if (tall) {
      p.title(['Star: three ends joined'], 34, 64, 42, VOLTS);
      load(p, 'net', 300, 288, 118, 'star', 27); marks(p, 27);
      rows.forEach(function (t, i) { step(p, i, t, 44, 460 + i * 46, 29, { bold: true, color: i < 2 ? VOLTS : AMPS }); });
      p.text('V_L = \u221a3 \u00d7 V_p_h', 40, 656, 36, { bold: true, swipe: HI.yellow }); p.text('I_L = I_p_h', 372, 656, 36, { bold: true, swipe: HI.yellow });
      p.text('Called ' + s.volts + ' V nominal, phase to neutral', 34, 714, 26);
      p.text('On site: ' + s.siteLine + ' \u00f7 \u221a3 \u2248 ' + whole(s.siteLine / ROOT3) + ' V', 34, 756, 28);
      return;
    }
    p.title(['Star: one end of each element joined'], 50, 74, 46, VOLTS);
    load(p, 'net', 280, 348, 146, 'star', 31); marks(p, 31);
    p.text('Yellow dot: star point', 280, 548, 26, { align: 'centre' });
    rows.forEach(function (t, i) { step(p, i, t, 620, 164 + i * 54, 32, { bold: true, color: i < 2 ? VOLTS : AMPS }); });
    p.text('V_L = \u221a3 \u00d7 V_p_h', 620, 412, 40, { bold: true, swipe: HI.yellow }); p.text('I_L = I_p_h', 960, 412, 40, { bold: true, swipe: HI.yellow });
    p.text('Called ' + s.volts + ' V nominal, phase to neutral', 620, 482, 27);
    p.text('On site: ' + s.siteLine + ' \u00f7 \u221a3 \u2248 ' + whole(s.siteLine / ROOT3) + ' V', 620, 532, 29);
  }
  function delta(p, tall) {
    var s = supply(), rows = ['V_L: line to line, ' + s.line + ' V', 'V_p_h = V_L = ' + s.line + ' V', 'I_p_h: current in one element', 'I_L: each line feeds two elements'];
    p.lit = ['vl', 'vp', 'ip', 'il'];
    if (tall) {
      p.title(['Delta: joined end to end'], 34, 64, 42, AMPS);
      load(p, 'net', 300, 288, 118, 'delta', 27); marks(p, 27);
      rows.forEach(function (t, i) { step(p, i, t, 44, 460 + i * 46, 29, { bold: true, color: i < 2 ? VOLTS : AMPS }); });
      p.text('V_L = V_p_h', 40, 656, 36, { bold: true, swipe: HI.yellow }); p.text('I_L = \u221a3 \u00d7 I_p_h', 300, 656, 36, { bold: true, swipe: HI.yellow });
      p.text('\u221a3 rule is for a balanced load', 34, 710, 26);
      p.text('On site, V_p_h = ' + s.siteLine + ' V. Check the', 34, 750, 26); p.text('load rating before using delta', 34, 784, 26);
      return;
    }
    p.title(['Delta: elements joined end to end'], 50, 74, 46, AMPS);
    load(p, 'net', 280, 348, 146, 'delta', 31); marks(p, 31);
    p.text('Each element sits across two lines', 280, 548, 26, { align: 'centre' });
    rows.forEach(function (t, i) { step(p, i, t, 620, 164 + i * 54, 32, { bold: true, color: i < 2 ? VOLTS : AMPS }); });
    p.text('V_L = V_p_h', 620, 412, 40, { bold: true, swipe: HI.yellow }); p.text('I_L = \u221a3 \u00d7 I_p_h', 880, 412, 40, { bold: true, swipe: HI.yellow });
    p.text('\u221a3 rule is for a balanced load', 620, 476, 27);
    p.text('On site, V_p_h = ' + s.siteLine + ' V', 620, 516, 27); p.text('Check the load rating before using delta', 620, 556, 27, { color: CORAL, bold: true });
  }

  /* ---------- 5. one star supply winding reversed. Arrow tips are the lines, so tip to tip is line voltage ---------- */
  function fan(p, key, cx, cy, R, turn, size) { // turn is 1 for a correct third winding and -1 for a reversed one
    var tip = [corner(cx, cy, R, 0), corner(cx, cy, R, 120), corner(cx, cy, R * turn, 240)];
    p.part(key + 'sides', function () { [0, 1, 2].forEach(function (k) { var a = tip[k], b = tip[(k + 1) % 3]; p.line(a[0], a[1], b[0], b[1], VOLTS, 4); }); });
    tip.forEach(function (q, k) {
      p.part(key + 'arm' + k, function () {
        if (k === 1) p.line(cx, cy, q[0], q[1], INK, 11);
        p.arrow([[cx, cy], q], k === 1 ? '#aab3bc' : PHASE[k], 6, 16);
      });
      p.part(key + 'tip' + k, function () { var low = q[1] > cy; p.text('L' + (k + 1), q[0] + (low ? 0 : 14), q[1] + (low ? size * 1.4 : -8), size, { align: low ? 'centre' : 'left', bold: true, color: NAME[k] }); });
    });
    p.oval(cx, cy, 6, 6, INK, 4, HI.yellow);
    p[key] = { cx: cx, cy: cy, R: R, tip: tip, size: size };
  }
  function reversed(p, tall) {
    var s = supply(), full = s.line, low = s.line / ROOT3, names = ['L1 to L2', 'L2 to L3', 'L3 to L1'];
    function table(x, x1, x2, y, gap, size) {
      p.text('Correct', x1, y, size, { align: 'centre', bold: true, color: BLUE }); p.text('Reversed', x2, y, size, { align: 'centre', bold: true, color: CORAL });
      p.cells = [];
      names.forEach(function (t, i) {
        var at = y + gap * (i + 1);
        p.text(t, x, at, size); p.text(whole(full) + ' V', x1, at, size + 2, { align: 'centre', bold: true });
        p.part('cell', function () { p.text(whole(i ? low : full) + ' V', x2, at, size + 2, { align: 'centre', bold: true, color: i ? CORAL : INK }); });
        p.cells.push([x2, at, size + 2]);
      });
    }
    if (tall) {
      p.title(['One star supply', 'winding reversed'], 34, 60, 42, CORAL);
      fan(p, 'good', 140, 276, 84, 1, 25); fan(p, 'bad', 420, 276, 84, -1, 25);
      p.text('Correct', 140, 384, 25, { align: 'centre', color: BLUE, bold: true }); p.text('Winding 3 reversed', 430, 384, 25, { align: 'centre', color: CORAL, bold: true });
      table(44, 288, 470, 434, 41, 27);
      p.text('Two line voltages drop to', 34, 604, 28, { bold: true, swipe: HI.yellow }); p.text('the phase voltage', 34, 642, 28, { bold: true, swipe: HI.yellow });
      p.text('On site: ' + s.siteLine + ', ' + whole(s.siteLine / ROOT3) + ' and ' + whole(s.siteLine / ROOT3) + ' V', 34, 686, 27);
      p.text('Isolate, prove dead, then fix the ends', 34, 728, 26, { color: CORAL, bold: true });
      p.text('Unbalanced star: keep the neutral', 34, 770, 27);
      return;
    }
    p.title(['One star supply winding reversed'], 50, 74, 46, CORAL);
    fan(p, 'good', 180, 286, 116, 1, 28); fan(p, 'bad', 480, 286, 116, -1, 28);
    p.text('Correct', 180, 424, 28, { align: 'centre', color: BLUE, bold: true }); p.text('Winding 3 reversed', 490, 424, 28, { align: 'centre', color: CORAL, bold: true });
    table(730, 940, 1090, 166, 52, 29);
    p.text('On site: ' + s.siteLine + ', ' + whole(s.siteLine / ROOT3) + ' and ' + whole(s.siteLine / ROOT3) + ' V', 730, 390, 27);
    p.text('Isolate, prove dead,', 730, 440, 27, { color: CORAL, bold: true }); p.text('then fix the winding ends', 730, 476, 27, { color: CORAL, bold: true });
    p.text('Two line voltages drop to the phase voltage', 50, 494, 29, { bold: true, swipe: HI.yellow });
    p.text('Unbalanced star load: the neutral carries the leftover current', 50, 544, 27); p.text('and holds the phase voltages steady, so keep it connected', 50, 580, 27);
  }

  /* ---------- 6. the syllabus example at the site voltage ---------- */
  function example(p, tall) {
    var s = supply(), V = s.siteLine, vp = whole(V / ROOT3), one = V / ROOT3 / OHMS, leg = V / OHMS, line = ROOT3 * leg;
    var sums = ['V_p_h = ' + V + ' \u00f7 \u221a3 = ' + vp + ' V', 'I_p_h = ' + vp + ' \u00f7 ' + OHMS + ' = ' + num(one) + ' A', 'I_L = I_p_h = ' + num(one) + ' A',
      'V_p_h = V_L = ' + V + ' V', 'I_p_h = ' + V + ' \u00f7 ' + OHMS + ' = ' + leg.toFixed(1) + ' A', 'I_L = \u221a3 \u00d7 ' + V + ' \u00f7 ' + OHMS + ' = ' + line.toFixed(1) + ' A'];
    function bars(x, y, gap, k, h, size) {
      p.bars = [];
      [['Star', one, num(one) + ' A', VOLTS, PALE], ['Delta', line, line.toFixed(1) + ' A', AMPS, '#ffd3a6']].forEach(function (b, i) {
        var at = y + gap * i, w = b[1] * k;
        p.text(b[0], x - 14, at + size * 0.45, size, { align: 'right', bold: true });
        p.part('bar' + i, function () { p.box(x, at - h / 2, w, h, b[3], 4, b[4], 4); });
        p.part('amps' + i, function () { p.text(b[2], x + w + 14, at + size * 0.45, size, { bold: true }); });
        p.bars.push({ x: x, y: at, w: w, h: h, edge: b[3], fill: b[4] });
      });
    }
    if (tall) {
      p.title(['Worked example: ' + V + ' V,', OHMS + ' \u03a9 per phase'], 34, 58, 40, CORAL);
      load(p, 'mini0', 100, 230, 52, 'star', 0); load(p, 'mini1', 100, 408, 52, 'delta', 0);
      sums.forEach(function (t, i) { step(p, i, t, 196, (i < 3 ? 186 : 210) + i * 48, i % 3 === 2 ? 27 : 28, { bold: i % 3 === 2 }); });
      p.text('Star', 100, 298, 25, { align: 'centre', bold: true }); p.text('Delta', 100, 476, 25, { align: 'centre', bold: true });
      p.text('Line current', 34, 532, 27, { bold: true, color: AMPS });
      bars(118, 566, 46, 11.6, 30, 26);
      p.text('Delta takes three times as much', 34, 672, 28, { bold: true, swipe: HI.yellow });
      p.text('Move links on isolated gear only', 34, 720, 27, { color: CORAL, bold: true });
      p.text(V + ' V is a site figure. ' + s.line + ' V is nominal', 34, 766, 26);
      return;
    }
    p.title(['Worked example: ' + V + ' V, ' + OHMS + ' \u03a9 per phase'], 50, 74, 46, CORAL);
    load(p, 'mini0', 116, 226, 58, 'star', 0); load(p, 'mini1', 690, 226, 58, 'delta', 0);
    p.text('Star', 116, 304, 27, { align: 'centre', bold: true }); p.text('Delta', 690, 304, 27, { align: 'centre', bold: true });
    sums.forEach(function (t, i) { step(p, i, t, i < 3 ? 220 : 790, 174 + (i % 3) * 56, i === 5 ? 28 : 30, { bold: i % 3 === 2 }); });
    p.text('Line current', 50, 366, 28, { bold: true, color: AMPS });
    bars(160, 404, 52, 24, 34, 28);
    p.text('Same load in delta takes three times the line current', 50, 526, 29, { bold: true, swipe: HI.yellow });
    p.text('Move links on isolated gear only', 50, 574, 27, { color: CORAL, bold: true }); p.text(V + ' V is a site figure. ' + s.line + ' V is nominal', 640, 574, 26);
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: generate, title: 'One Alternator Makes Three Waves', about: function () { var s = supply(), T = 1000 / s.hz; return 'End view of an alternator with three windings, L1, L2 and L3, spaced 120 degrees apart. A magnet rotor turns inside them. Its N pole passes each winding in turn, so the three equal voltages peak in turn. One cycle takes ' + num(T) + ' milliseconds and the peaks are 120 degrees, or ' + num(T / 3, 2) + ' milliseconds, apart. For a balanced load three-phase power is steady, it needs less conductor for the same power, and it can make a rotating field. Australian supply is ' + nominal(s) + '. ' + onSite(s) + '. Standard: AS/NZS TBC. Standard: IEC TBC. They are separate, and exact references are to be confirmed.'; } },
    { draw: sequence, title: 'Phase Sequence', about: function () { return 'Two sets of three waves. In the first the peaks come in the order L1, L2, L3. In the second L2 and L3 have been swapped, so the order is L1, L3, L2 and the field turns the other way. Swapping any two supply lines reverses the sequence, and a three-phase motor then turns the other way. Check with a phase sequence meter, also called a phase rotation meter. Conductor colours alone are not proof.'; } },
    { draw: star, title: 'Star Connection', about: function () { var s = supply(); return 'Three equal elements with one end of each joined at the star point. The other ends go to L1, L2 and L3. Line voltage is measured between two lines. Phase voltage is measured across one element. Line voltage is root 3 times phase voltage, so ' + s.line + ' volts gives about ' + whole(s.line / ROOT3) + ' volts, called ' + s.volts + ' volts nominal. On site ' + s.siteLine + ' volts gives about ' + whole(s.siteLine / ROOT3) + ' volts. Each line feeds one element, so line current equals phase current.'; } },
    { draw: delta, title: 'Delta Connection', about: function () { var s = supply(); return 'Three equal elements joined end to end in a triangle, with a line at each corner. Each element sits across two lines, so phase voltage equals line voltage: ' + s.line + ' volts nominal, or ' + s.siteLine + ' volts on site. Each line feeds two elements whose currents peak at different times. For a balanced load, line current is root 3 times phase current. Check the rating of the load before using delta.'; } },
    { draw: reversed, title: 'One Star Supply Winding Reversed', about: function () { var s = supply(), low = whole(s.line / ROOT3), site = whole(s.siteLine / ROOT3); return 'Two arrow diagrams of a star supply. The distance between two arrow tips is the line voltage. When all windings are correct, all three line voltages are ' + s.line + ' volts. With winding 3 reversed, L1 to L2 stays at ' + s.line + ' volts, but L2 to L3 and L3 to L1 drop to the phase voltage, about ' + low + ' volts. On a ' + s.site + '/' + s.siteLine + ' volt site supply they would be ' + s.siteLine + ', ' + site + ' and ' + site + ' volts. Isolate and prove dead before correcting the winding ends. With an unbalanced star load, the neutral carries the leftover current and holds the phase voltages steady. The 3D view shows the same two sets of supply windings, with the load isolated. ' + s.site + '/' + s.siteLine + ' volts is still very standard on site. Standard: AS/NZS TBC. Standard: IEC TBC. They are separate.'; } },
    { draw: example, title: 'Worked Example: Star Then Delta', about: function () { var s = supply(), V = s.siteLine, one = num(V / ROOT3 / OHMS), leg = V / OHMS; return 'A balanced load has ' + OHMS + ' ohms per phase on a ' + V + ' volt, ' + s.hz + ' hertz site supply. In star, phase voltage is ' + V + ' divided by root 3, or ' + whole(V / ROOT3) + ' volts. Phase current is ' + one + ' amps, and line current is the same. In delta, phase voltage is ' + V + ' volts. Phase current is ' + leg.toFixed(1) + ' amps. Line current is root 3 times ' + V + ' divided by ' + OHMS + ', or ' + (ROOT3 * leg).toFixed(1) + ' amps, three times the star line current. Links are moved on isolated equipment only. This is a teaching example. ' + s.line + ' volts is the nominal line voltage.'; } }
  ];

  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('AC-09 board index must be 0 to ' + (BOARDS.length - 1));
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

    /* ---------- a time cursor with one dot on each wave ---------- */
    function cursor(key, g) {
      var q = p[key], beam = path(g, seg(0, q.y - q.amp - 4, 0, q.y + q.amp + 6), INK, 3), dots = [0, 1, 2].map(function (k) { return dot(g, 9, PHASE[k], INK); });
      return function (deg) {
        var x = q.x + q.w * deg / 360;
        place(beam, x, 0);
        dots.forEach(function (d, k) { place(d, x, q.y - q.amp * Math.sin((deg - q.lags[k]) * RAD)); });
      };
    }
    // One current marker rocking along a span, as alternating current does. lead is in degrees.
    function rock(g, a, b, lead) {
      var d = dot(g, 7, '#f2a65e', INK);
      frames.push(function (t) { var q = between(a, b, 0.5 + 0.38 * Math.sin((t * 100 + lead) * RAD)); place(d, q[0], q[1]); });
    }

    /* ---------- 1. the rotor and the time cursor share one angle ---------- */
    function generateSketch() {
      var m = p.machine, at = cursor('main', after('now'));
      hide('now');
      frames.push(function (t) {
        var deg = wrap(START + t * 45, 360), a = corner(0, 0, m.R * 0.33, deg), b = corner(0, 0, m.R * 0.33, START), dx = a[0] - b[0], dy = a[1] - b[1];
        turn('rotor', deg - START, m.cx, m.cy);
        move('poleN', 'translate(' + n2(dx) + ' ' + n2(dy) + ')'); move('poleS', 'translate(' + n2(-dx) + ' ' + n2(-dy) + ')');
        at(deg);
      });
    }

    /* ---------- 2. both orders run at once. The fields turn opposite ways ---------- */
    function sequenceSketch() {
      var g = top(), a = cursor('seq0', g), b = cursor('seq1', g);
      frames.push(function (t) {
        var deg = wrap(t * 50, 360);
        a(deg); b(deg);
        turn('hand0', deg, p.dial0.cx, p.dial0.cy); turn('hand1', -deg, p.dial1.cx, p.dial1.cy);
      });
    }

    /* ---------- 3 and 4. one value lights at a time while current rocks in every path ---------- */
    function valuesSketch() {
      var q = p.net, reading = stepper(2.6), g = top();
      q.tip.forEach(function (a, k) {
        rock(g, q.far[k], a, -120 * k);
        rock(g, a, q.star ? [q.cx, q.cy] : q.tip[(k + 1) % 3], -120 * k + (q.star ? 0 : 30)); // a delta element follows its line voltage, 30 degrees ahead
      });
      frames.push(function (t) { var r = reading(t); p.lit.forEach(function (name, i) { fade(name, i === r.at ? 1 : 0.22); }); });
    }

    /* ---------- 5. the third winding's ends swap over ---------- */
    function reversedSketch() {
      var q = p.bad, T = 9, size = q.size;
      hide('badsides'); hide('badarm2'); hide('badtip2'); hide('cell');
      var g = under('badarm0'), sides = [0, 1, 2].map(function () { return path(g, 'M0 0', VOLTS, 5); }), over = top();
      var arm = path(over, 'M0 0', PHASE[2], 6), tag = group(over);
      live(tag, 0, 0, size, { bold: true, color: NAME[2] })('L3');
      var say = p.cells.map(function (c) { return live(over, c[0], c[1], c[2], { align: 'centre', bold: true }); }), s = supply();
      frames.push(function (t) {
        var u = wrap(t, T), k = 1 - 2 * (ease((u - 0.2) / 2) - ease((u - 6.6) / 2)), c = [q.cx, q.cy], tip = [q.tip[0], q.tip[1], corner(q.cx, q.cy, q.R * k, 240)];
        sides.forEach(function (el, i) { var a = tip[i], b = tip[(i + 1) % 3]; el.setAttribute('d', seg(a[0], a[1], b[0], b[1])); });
        var e = tip[2], ang = Math.atan2(e[1] - c[1], e[0] - c[0]), h = 16 * Math.min(1, Math.abs(k) * 3);
        arm.setAttribute('d', seg(c[0], c[1], e[0], e[1]) + (h > 0.5 ? seg(e[0], e[1], e[0] - h * Math.cos(ang - 0.5), e[1] - h * Math.sin(ang - 0.5)) + seg(e[0], e[1], e[0] - h * Math.cos(ang + 0.5), e[1] - h * Math.sin(ang + 0.5)) : ''));
        place(tag, e[0] + (k < 0 ? 14 : -size * 0.6), e[1] + (k < 0 ? -8 : size * 1.4));
        var done = k < -0.999, fine = k > 0.999; // no reading while the ends are being moved
        say.forEach(function (f, i) { f(!done && !fine && i ? '-' : whole(done && i ? s.line / ROOT3 : s.line) + ' V'); });
      });
    }

    /* ---------- 6. each line is read, then its line current bar grows ---------- */
    function exampleSketch() {
      var reading = stepper(2.6), bars = p.bars.map(function (b, i) { hide('bar' + i); return path(under('bar' + i), 'M0 0', b.edge, 4, b.fill); });
      var glow = [0, 1].map(function (n) { var g = top(), q = p['mini' + n]; q.tip.forEach(function (a, k) { rock(g, q.far[k], a, -120 * k); }); return g; });
      frames.push(function (t) {
        var r = reading(t);
        p.bars.forEach(function (b, i) {
          var last = i * 3 + 2, k = r.at > last ? 1 : r.at === last ? ease(r.s / 1.2) : 0, w = Math.max(1, b.w * k * clamp(r.end / 0.6));
          bars[i].setAttribute('d', 'M' + n1(b.x) + ' ' + n1(b.y - b.h / 2) + 'h' + n1(w) + 'v' + n1(b.h) + 'h' + n1(-w) + 'Z'); show(bars[i], w > 1 ? 1 : 0);
          fade('amps' + i, k > 0.95 ? 1 : 0.2);
          show(glow[i], Math.floor(r.at / 3) === i ? 1 : 0);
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
    try { [generateSketch, sequenceSketch, valuesSketch, valuesSketch, reversedSketch, exampleSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     The 3D machine is the terminal block. links: 11000 is star and 00111 is delta. source: 'block' is that block.
     Point 5 opens the supply windings instead, with winding 3 reversed and the load isolated. Point 6 opens in star and leaves the change to delta to the apprentice. */
  var STAR = '11000', DELTA = '00111';
  var POINTS = [
    { links: STAR, phase: START },
    { links: STAR, order: '132', phase: 0 },
    { links: STAR, phase: 0 },
    { links: DELTA, phase: 0 },
    { links: STAR, phase: 0, source: 'rev' },
    { links: STAR, phase: 0, site: true }
  ];
  function preset(point) {
    var q = POINTS[point - 1], s = supply();
    if (!q) throw new RangeError('AC-09 preset point must be 1 to ' + POINTS.length);
    return { links: q.links, slot: q.links === DELTA ? '2' : '0', live: q.source ? 'off' : 'on', source: q.source || 'block', order: q.order || '123', volts: q.site ? s.siteLine : s.line, ohms: OHMS, phase: q.phase, angle: 0, playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['ac-09'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
