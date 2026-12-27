/* ENG-EMT-001 · Studio v1 rollout · boards/ac-10.js · LESSON-AC-10
   Star-delta interconnected systems and open delta. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['ac-10'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet, pen and sketch harness are local copies of the ones in boards/ac-01.js.
   Needs shell/course.js for the supply values. Values use the same relations as labs/ac-10.js. Connection view only, no transformer theory.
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
     Lines are red, white and dark blue. Windings are ink. Purple is voltage and copper is current, as in the lab. Nothing live is green. */
  var VOLTS = '#5a3a9c', AMPS = '#a94b12', PHASE = ['#c22a2a', PAPER, '#1f3f96'], NAME = ['#a81f26', INK, '#1f3f96'], PALE = '#dccdf5', FADED = '#c3c9d0';
  var ROOT3 = Math.sqrt(3), KVA = 100, WORD = { y: 'star', d: 'delta' }; // example rating of each unit, as in labs/ac-10.js
  var TOUR = ['yy', 'yd', 'dd', 'dy']; // the supply set is named first. One set changes at a time
  function whole(v) { return String(Math.round(v)); }
  function each(kind, line) { return whole(kind === 'd' ? line : line / ROOT3) + ' V'; }
  function called(pair) { var s = WORD[pair[0]] + '-' + WORD[pair[1]]; return s[0].toUpperCase() + s.slice(1); }
  function nominal(s) { return s.volts + '/' + s.line + ' V nominal at ' + s.hz + ' Hz'; }
  function onSite(s) { return s.site + '/' + s.siteLine + ' V still very standard on site'; }
  function wire(p, pts, k, width) { // the white line has a dark edge so it shows on a white board
    if (k === 1) p.path(pts, INK, width + 5);
    return p.path(pts, PHASE[k], width);
  }
  function between(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  function winding(a, b, amp) { // a row of coil bumps
    var len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, pts = [[a[0], a[1]]], i, j, u, v;
    for (i = 0; i < 4; i++) for (j = i ? 1 : 0; j <= 4; j++) { u = len * (0.18 + 0.16 * (i + j / 4)); v = amp * Math.sin(Math.PI * j / 4); pts.push([a[0] + ux * u + uy * v, a[1] + uy * u - ux * v, j % 4 === 0]); }
    pts.push([b[0], b[1]]);
    return pts;
  }
  // L1 at the top, then L2 and L3. flip mirrors the load, so L2 runs straight across between the two sets.
  function corners(cx, cy, R, flip) { return [[cx, cy - R], [cx + 0.866 * flip * R, cy + R / 2], [cx - 0.866 * flip * R, cy + R / 2]]; }
  function swiped(p, i, x, y, w, size, draw) { // a row the moving sketch can highlight
    p.part('step' + i, draw);
    p.steps[i] = { x: x - 18, y: y - size * 0.35, w: w + 34, h: size * 1.35 };
  }

  /* ---------- a supply set and a load set joined by three lines ---------- */
  function set(p, key, cx, cy, R, flip, kind) {
    var t = corners(cx, cy, R, flip);
    [0, 1, 2].forEach(function (k) { p.part(key + 'coil', function () { p.path(winding(t[k], kind === 'd' ? t[(k + 1) % 3] : [cx, cy], R * 0.11), INK, 5); }); });
    p.part(key + 'mid', function () { p.oval(cx, cy, 7, 7, INK, 4, kind === 'd' ? PAPER : HI.yellow); });
    t.forEach(function (q, k) { p.oval(q[0], q[1], 7, 7, INK, 4, k === 1 ? PAPER : PHASE[k]); });
    p[key] = { cx: cx, cy: cy, R: R, tip: t, kind: kind };
  }
  function system(p, pair, ax, bx, cy, R, size) {
    var line = supply().line, a = corners(ax, cy, R, 1), b = corners(bx, cy, R, -1), low = cy + R / 2 + 30, mid = (ax + bx) / 2;
    p.runs = [[a[0], b[0]], [a[1], b[1]], [a[2], [a[2][0], low, true], [b[2][0], low, true], b[2]]];
    p.runs.forEach(function (q, k) { wire(p, q, k, 6); });
    set(p, 'sup', ax, cy, R, 1, pair[0]); set(p, 'out', bx, cy, R, -1, pair[1]);
    p.text('L1', mid, cy - R - 12, size, { align: 'centre', bold: true, color: NAME[0] });
    p.text('L2', mid, cy + R / 2 - 13, size, { align: 'centre', bold: true, color: NAME[1] });
    p.text('L3', mid, low + size * 1.3, size, { align: 'centre', bold: true, color: NAME[2] });
    p.dim(mid - 34, cy - R + 10, mid - 34, cy + R / 2 - 12, VOLTS, 4);
    p.text('V_L', mid - 20, cy - R * 0.42, size, { bold: true, color: VOLTS }); p.text(line + ' V', mid - 20, cy - R * 0.42 + size * 1.3, size, { bold: true, color: VOLTS });
    [['sup', ax, 'Supply: ', pair[0], 'Winding '], ['out', bx, 'Load: ', pair[1], 'Phase ']].forEach(function (q) {
      var n = [q[1], cy - R - 24, size], v = [q[1], low + size * 1.45, size];
      p.part(q[0] + 'Name', function () { p.text(q[2] + WORD[q[3]], n[0], n[1], n[2], { align: 'centre', bold: true }); });
      p.part(q[0] + 'Volts', function () { p.text(q[4] + each(q[3], line), v[0], v[1], v[2], { align: 'centre', bold: true, color: VOLTS }); });
      p[q[0]].name = n; p[q[0]].volts = v; p[q[0]].words = [q[2], q[4]];
    });
  }

  /* ---------- 1. the four arrangements ---------- */
  function four(p, tall) {
    var s = supply(), name = 'Name the supply first, then the load';
    function table(x, x1, x2, y, gap, size) {
      p.text('Supply', x1, y, size - 3, { align: 'centre', color: GREY }); p.text('Load phase', x2, y, size - 3, { align: 'centre', color: GREY });
      TOUR.forEach(function (pair, i) {
        var at = y + gap * (i + 1);
        swiped(p, i, x, at, x2 - x + size * 1.6, size, function () {
          p.text(called(pair), x, at, size, { bold: true });
          p.text(each(pair[0], s.line), x1, at, size, { align: 'centre' }); p.text(each(pair[1], s.line), x2, at, size, { align: 'centre' });
        });
      });
    }
    if (tall) {
      p.title(['Name the supply first,', 'then the load'], 34, 58, 40, VOLTS);
      system(p, 'yy', 132, 468, 277, 80, 25);
      table(44, 300, 486, 424, 41, 27);
      p.text('Star gets V_L \u00f7 \u221a3. Delta gets full V_L', 34, 642, 28, { bold: true, swipe: HI.yellow });
      p.text(nominal(s), 34, 696, 25); p.text(onSite(s), 34, 734, 25);
      standards(p, 34, 778, 330, 23);
      return;
    }
    p.title([name], 50, 74, 46, VOLTS);
    system(p, 'yy', 150, 510, 266, 106, 28);
    table(670, 938, 1096, 170, 50, 30);
    p.text('Both sets share the same line voltage', 660, 430, 27);
    p.text('Star gets V_L \u00f7 \u221a3. Delta gets full V_L', 50, 480, 31, { bold: true, swipe: HI.yellow });
    p.text(nominal(s), 50, 534, 26); p.text(onSite(s), 50, 574, 26);
    standards(p, 660, 534, 940, 23);
  }
  function standards(p, x1, y, x2, size) {
    p.text('Standard: AS/NZS TBC', x1, y, size, { color: GREY }); p.text('Standard: IEC TBC', x2, y, size, { color: GREY });
  }

  /* ---------- 2. star supply. Voltage traced through to a delta load ---------- */
  function lead30(p, x, y, r, size) { // phase voltage up the board, line voltage 30 degrees round and root 3 longer
    var a = [x, y - r], b = [x - r * ROOT3 * 0.5, y - r * 1.5], i, arc = [];
    for (i = 0; i <= 4; i++) arc.push([x - r * 0.5 * Math.sin(i * 7.5 * RAD), y - r * 0.5 * Math.cos(i * 7.5 * RAD)]);
    p.arrow([[x, y], a], PHASE[0], 6, 15); p.arrow([[x, y], b], VOLTS, 6, 15); p.path(arc, INK, 3);
    p.text('V_p_h', x + 14, y - r * 0.72, size, { bold: true, color: NAME[0] }); p.text('V_L', b[0] - 12, b[1] + size, size, { align: 'right', bold: true, color: VOLTS });
    p.text('30\u00b0', x + 14, y - r * 0.12, size - 2);
  }
  function starDelta(p, tall) {
    var s = supply(), low = whole(s.line / ROOT3), rows = ['Supply winding: ' + s.line + ' \u00f7 \u221a3 \u2248 ' + low + ' V', 'Across two lines: V_L = ' + s.line + ' V', 'Each delta load phase: ' + s.line + ' V'];
    if (tall) {
      p.title(['Star supply, delta load'], 34, 64, 43, VOLTS);
      system(p, 'yd', 132, 468, 248, 92, 26);
      rows.forEach(function (t, i) { p.text(t, 44, 434 + i * 46, 28, { bold: i === 2 }); });
      lead30(p, 160, 726, 98, 26);
      p.text('In a star set:', 280, 594, 27); p.text('V_L = \u221a3 \u00d7 V_p_h', 280, 642, 33, { bold: true, swipe: HI.yellow }); p.text('and 30\u00b0 apart', 280, 690, 27);
      p.text('On site: ' + s.siteLine + ' V per load phase', 34, 774, 27);
      return;
    }
    p.title(['Star supply, delta load'], 50, 74, 46, VOLTS);
    system(p, 'yd', 150, 510, 280, 112, 29);
    rows.forEach(function (t, i) { p.text(t, 670, 158 + i * 50, 29, { bold: i === 2 }); });
    lead30(p, 780, 512, 124, 29);
    p.text('In a star set:', 890, 340, 28); p.text('V_L = \u221a3 \u00d7 V_p_h', 890, 394, 36, { bold: true, swipe: HI.yellow }); p.text('and 30\u00b0 apart', 890, 446, 28);
    p.text('The load connection sets the load phase volts', 50, 500, 29, { bold: true, swipe: PALE });
    p.text('On site, each delta load phase gets ' + s.siteLine + ' V', 50, 556, 28);
  }

  /* ---------- 3. delta supply. Current traced through to a star load ---------- */
  function deltaStar(p, tall) {
    var s = supply(), rows = ['Line current I_L is in all three lines', 'Star load phase: I_p_h = I_L', 'Delta winding: I_p_h = I_L \u00f7 \u221a3'];
    if (tall) {
      p.title(['Delta supply, star load'], 34, 64, 43, AMPS);
      system(p, 'dy', 132, 468, 248, 92, 26);
      p.text('Supply winding = V_L = ' + s.line + ' V', 34, 436, 28); p.text('Load phase = ' + s.line + ' \u00f7 \u221a3 \u2248 ' + whole(s.line / ROOT3) + ' V', 34, 480, 28);
      rows.forEach(function (t, i) { step(p, i, t, 44, 540 + i * 48, 28, { bold: true, color: AMPS }); });
      p.text('Balanced load. In the delta, line and', 34, 696, 26); p.text('phase currents are 30\u00b0 apart', 34, 732, 26);
      p.text('Phase sequence sets which one leads', 34, 776, 26);
      return;
    }
    p.title(['Delta supply, star load'], 50, 74, 46, AMPS);
    system(p, 'dy', 150, 510, 280, 112, 29);
    p.text('Supply winding = V_L = ' + s.line + ' V', 670, 158, 29); p.text('Load phase = ' + s.line + ' \u00f7 \u221a3 \u2248 ' + whole(s.line / ROOT3) + ' V', 670, 206, 29);
    rows.forEach(function (t, i) { step(p, i, t, 670, 280 + i * 54, 28, { bold: true, color: AMPS }); });
    p.text('Rules are for a balanced load', 670, 452, 27, { swipe: HI.yellow });
    p.text('In the delta, line and phase currents are 30\u00b0 apart', 50, 516, 29);
    p.text('Phase sequence sets which one leads', 50, 562, 29);
  }

  /* ---------- 4. the last corner of a delta. Arrows run end to end round the loop ---------- */
  function loop(p, key, x, y, L, way, size) { // x, y is the start of winding 1. way is -1 when winding 3 is reversed
    var apex = [x - L / 2, y - 0.866 * L], back = [x - L, y], end = [back[0] + L * way, y], color = way < 0 ? CORAL : INK;
    p.arrow([[x, y], apex], INK, 6, 16); p.arrow([apex, back], INK, 6, 16);
    p.text('1', x - L * 0.25 + 18, y - L * 0.48, size, { bold: true }); p.text('2', x - L * 0.75 - 18, y - L * 0.48, size, { align: 'right', bold: true });
    p.part(key + 'arm', function () { p.arrow([back, end], color, 6, 16); });
    p.part(key + 'three', function () { p.text('3', (back[0] + end[0]) / 2, y - 14, size, { align: 'centre', bold: true, color: color }); });
    p.oval(x, y, 8, 8, INK, 4, HI.yellow);
    p[key] = { x: x, y: y, L: L, back: back, size: size };
  }
  function corner(p, tall) {
    var s = supply(), gap = 2 * s.line + ' V', q;
    function span(y) { q = p.bad; p.part('gap', function () { p.dim(q.x - 2 * q.L, y, q.x, y, CORAL, 5); }); p.bad.gapY = y; }
    if (tall) {
      p.title(['One delta winding', 'reversed'], 34, 60, 42, CORAL);
      loop(p, 'good', 178, 300, 124, 1, 27); loop(p, 'bad', 556, 300, 124, -1, 27); span(330);
      p.text('Correct: ends meet', 34, 366, 25, { color: BLUE, bold: true });
      p.part('gapText', function () { p.text(gap, 432, 368, 30, { align: 'centre', bold: true, color: CORAL }); }); p.gapAt = [432, 368, 30];
      p.text('Correct: 0 V across the last corner', 34, 432, 28);
      p.text('3 reversed: 2 \u00d7 ' + s.line + ' = ' + gap, 34, 482, 32, { bold: true, swipe: HI.yellow });
      p.text('On ' + s.siteLine + ' V site windings: ' + 2 * s.siteLine + ' V', 34, 530, 28);
      p.text('Do not close the corner!', 34, 594, 34, { color: CORAL, bold: true });
      p.text('A very large current would flow', 34, 642, 28); p.text('round the loop', 34, 680, 28);
      p.text('Keep isolated. Prove dead, then', 34, 732, 27, { bold: true }); p.text('correct the winding ends', 34, 770, 27, { bold: true });
      return;
    }
    p.title(['One delta winding reversed'], 50, 74, 46, CORAL);
    loop(p, 'good', 220, 322, 160, 1, 30); loop(p, 'bad', 620, 322, 160, -1, 30); span(358);
    p.text('Ends meet: 0 V', 140, 402, 28, { align: 'centre', color: BLUE, bold: true });
    p.part('gapText', function () { p.text(gap, 460, 402, 33, { align: 'centre', bold: true, color: CORAL }); }); p.gapAt = [460, 402, 33];
    p.text('Test the last corner on paper:', 690, 160, 28); p.text('Correct: 0 V across it', 690, 212, 30);
    p.text('3 reversed: 2 \u00d7 ' + s.line + ' = ' + gap, 690, 266, 32, { bold: true, swipe: HI.yellow });
    p.text('On ' + s.siteLine + ' V site windings: ' + 2 * s.siteLine + ' V', 690, 318, 28);
    p.text('Do not close the corner!', 690, 388, 34, { color: CORAL, bold: true });
    p.text('A very large current would flow round the loop', 50, 486, 30);
    p.text('Keep it isolated. Prove dead, then correct the winding ends', 50, 548, 30, { bold: true });
  }

  /* ---------- 5. open delta ---------- */
  function openDelta(p, tall) {
    var s = supply(), share = num(100 / ROOT3) + '%';
    function bank(cx, cy, R, size) {
      var t = corners(cx, cy, R, 1), amp = R * 0.11, m = between(t[2], t[0], 0.5), out = [[0, -34], [38, 18], [-38, 18]];
      t.forEach(function (q, k) { wire(p, [[q[0] + out[k][0], q[1] + out[k][1]], q], k, 7); });
      p.part('gone', function () { p.path(winding(t[2], t[0], amp), FADED, 4); });
      p.path(winding(t[0], t[1], amp), INK, 6); p.path(winding(t[1], t[2], amp), INK, 6);
      p.part('cross', function () { p.line(m[0] - 17, m[1] - 17, m[0] + 17, m[1] + 17, CORAL, 7); p.line(m[0] + 17, m[1] - 17, m[0] - 17, m[1] + 17, CORAL, 7); });
      t.forEach(function (q, k) { p.oval(q[0], q[1], 7, 7, INK, 4, k === 1 ? PAPER : PHASE[k]); });
      p.text('L1', t[0][0] + 16, t[0][1] - 14, size, { bold: true, color: NAME[0] }); p.text('L2', t[1][0] + 50, t[1][1] + 14, size, { bold: true, color: NAME[1] }); p.text('L3', t[2][0] - 50, t[2][1] + 14, size, { align: 'right', bold: true, color: NAME[2] });
      p.text(s.line + ' V', (t[0][0] + t[1][0]) / 2 + 26, m[1] - 4, size, { bold: true, color: VOLTS }); p.text(s.line + ' V', cx, t[1][1] + 26 + size, size, { align: 'centre', bold: true, color: VOLTS });
      p.text(s.line + ' V', m[0] - 28, m[1] - 4, size, { align: 'right', bold: true, color: VOLTS });
      p.bank = { coil: winding(t[2], t[0], amp) };
    }
    function bars(x, y, gap, full, h, size) {
      [['Three units', 1, '100%', GREY, STEEL2], ['Open delta', 1 / ROOT3, share, VOLTS, PALE]].forEach(function (b, i) {
        var top = y + gap * i;
        p.text(b[0], x, top - 10, size);
        p.part('bar' + i, function () { p.box(x, top, full * b[1], h, b[3], 4, b[4], 4); });
        p.part('per' + i, function () { p.text(b[2], x + full * b[1] + 12, top + h / 2 + size * 0.45, size, { bold: true }); });
      });
      p.cap = { x: x, y: y + gap, w: full, h: h, size: size };
    }
    if (tall) {
      p.title(['Open delta: two units'], 34, 64, 43, VOLTS);
      bank(210, 252, 104, 26);
      p.text('Three line', 408, 168, 26); p.text('volts stay', 408, 202, 26);
      p.text('Capacity', 34, 400, 28, { bold: true, color: VOLTS });
      bars(34, 446, 80, 420, 30, 25);
      p.text('Use: keep going if one unit fails', 34, 606, 28); p.text('Use: start with two, add one later', 34, 648, 28);
      p.text('Limit: about ' + share + ' of closed delta', 34, 696, 28, { bold: true, swipe: HI.yellow });
      p.text('Volts may sag and become uneven', 34, 738, 27); p.text('A star with one out is not open delta', 34, 778, 26, { color: CORAL });
      return;
    }
    p.title(['Open delta: two units, three line voltages'], 50, 74, 46, VOLTS);
    bank(270, 286, 130, 29);
    p.text('Unit 3 out', 100, 172, 28, { color: CORAL, bold: true });
    p.text('Capacity with the same units', 640, 154, 29, { bold: true, color: VOLTS });
    bars(640, 206, 92, 400, 36, 27);
    p.text('Use: keep going if one unit fails', 640, 400, 28); p.text('Use: start with two, add one later', 640, 444, 28);
    p.text('Limit: about ' + share + ' of closed delta', 640, 494, 30, { bold: true, swipe: HI.yellow });
    p.text('A star set with one winding out is', 50, 492, 28, { color: CORAL }); p.text('not open delta: that line loses supply', 50, 530, 28, { color: CORAL });
    p.text('Under load, volts may sag and become uneven', 50, 578, 27);
  }

  /* ---------- 6. the syllabus example ---------- */
  function example(p, tall) {
    var s = supply(), closed = 3 * KVA, open = ROOT3 * KVA, o = open.toFixed(1);
    var sums = ['Closed: 3 \u00d7 ' + KVA + ' = ' + closed + ' kVA', 'Open: \u221a3 \u00d7 ' + KVA + ' = ' + o + ' kVA', o + ' \u00f7 ' + closed + ' = ' + num(100 * open / closed) + '% of closed', o + ' \u00f7 ' + 2 * KVA + ' = ' + num(50 * open / KVA) + '% of two units', 'Star to delta: phase = V_L = ' + s.siteLine + ' V'];
    function bars(x, y, gap, k, h, size) {
      p.bars = [];
      [['Closed', closed, String(closed), GREY, STEEL2], ['Two units', 2 * KVA, String(2 * KVA), GREY, PAPER], ['Open', open, o, VOLTS, PALE]].forEach(function (b, i) {
        var at = y + gap * i, w = b[1] * k;
        p.text(b[0], x - 14, at + size * 0.45, size, { align: 'right', bold: i === 2 });
        p.part('bar' + i, function () { p.box(x, at - h / 2, w, h, b[3], 4, b[4], 4); });
        p.part('kva' + i, function () { p.text(b[2] + ' kVA', x + w + 12, at + size * 0.45, size, { bold: true }); });
        p.bars.push({ x: x, y: at, w: w, h: h, edge: b[3], fill: b[4] });
      });
    }
    if (tall) {
      p.title(['Worked example:', KVA + ' kVA units'], 34, 58, 42, CORAL);
      p.text('Three units, then one fails', 34, 184, 28);
      bars(166, 222, 52, 0.94, 34, 26);
      sums.forEach(function (t, i) { step(p, i, t, 44, 416 + i * 52, 28, { bold: i === 1 || i === 4 }); });
      p.text('Not ' + 2 * KVA + ' kVA. Shed load to suit', 34, 686, 29, { bold: true, color: CORAL });
      p.text('Balanced load and equal units', 34, 732, 26); p.text(s.siteLine + ' V is a site figure. ' + s.line + ' V is nominal', 34, 772, 26);
      return;
    }
    p.title(['Worked example: ' + KVA + ' kVA units'], 50, 74, 46, CORAL);
    p.text('Three units, then one fails', 50, 150, 29);
    bars(200, 216, 66, 0.82, 42, 28);
    sums.forEach(function (t, i) { step(p, i, t, 620, 160 + i * 62, 30, { bold: i === 1 || i === 4 }); });
    p.text('Not ' + 2 * KVA + ' kVA. Shed load to suit', 50, 436, 31, { bold: true, color: CORAL });
    p.text('Each winding must carry the full line current', 50, 494, 28);
    p.text('Balanced load and equal units', 50, 562, 27); p.text(s.siteLine + ' V is a site figure. ' + s.line + ' V is nominal', 620, 562, 27);
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: four, title: 'Name the Supply First, Then the Load', about: function () { var s = supply(); return 'A star supply set on the left feeds a star load set on the right over lines L1, L2 and L3. Both sets share the same line voltage. A star winding or phase gets line voltage divided by root 3. A delta one gets the full line voltage. At ' + s.line + ' volts line: ' + TOUR.map(function (t) { return called(t) + ' has ' + each(t[0], s.line) + ' supply windings and ' + each(t[1], s.line) + ' load phases'; }).join('. ') + '. Australian supply is ' + nominal(s) + '. ' + onSite(s) + '. Standard: AS/NZS TBC. Standard: IEC TBC. They are separate, and exact references are to be confirmed.'; } },
    { draw: starDelta, title: 'Star Supply, Delta Load', about: function () { var s = supply(); return 'A star supply set feeds a delta load set. Each supply winding is ' + s.line + ' divided by root 3, about ' + each('y', s.line) + '. Each delta load phase sits across two lines, so it gets the full ' + s.line + ' volts, or ' + s.siteLine + ' volts on a site supply. In a star set the line voltage is root 3 times the phase voltage and 30 degrees away from it. In the moving sketch the load changes between star and delta and its phase voltage changes with it.'; } },
    { draw: deltaStar, title: 'Delta Supply, Star Load', about: function () { var s = supply(); return 'A delta supply set feeds a star load set. Each supply winding has the full line voltage of ' + s.line + ' volts. Each star load phase has about ' + each('y', s.line) + '. In the star load, phase current equals line current. In the delta supply with a balanced load, winding current is line current divided by root 3, and the two are 30 degrees apart. The phase sequence sets which one leads.'; } },
    { draw: corner, title: 'One Delta Winding Reversed', about: function () { var s = supply(); return 'Three winding voltages drawn as arrows, end to end round the delta loop. When all are correct the ends meet, so there is 0 volts across the last corner before it is joined. With winding 3 reversed the ends finish two winding voltages apart: 2 times ' + s.line + ' is ' + 2 * s.line + ' volts. With ' + s.siteLine + ' volt site windings it is ' + 2 * s.siteLine + ' volts. Do not close that corner. A very large current would flow round the loop. Keep it isolated and prove dead before correcting the winding ends.'; } },
    { draw: openDelta, title: 'Open Delta: Two Units, Three Line Voltages', about: function () { var s = supply(); return 'A delta supply with unit 3, between L3 and L1, taken out. Units 1 and 2 still set all three line voltages at ' + s.line + ' volts. Capacity falls to about ' + num(100 / ROOT3) + ' percent of the closed delta with the same units. Open delta can keep a three-phase supply going if one unit fails, or supply a growing load with two units until a third is added. Voltages may sag and become uneven under load. A star set with one winding out is not open delta, because that line loses its supply.'; } },
    { draw: example, title: 'Worked Example: What Can Open Delta Carry?', about: function () { var s = supply(), open = ROOT3 * KVA, o = open.toFixed(1); return 'A closed delta bank has three ' + KVA + ' kVA units, so its capacity is ' + 3 * KVA + ' kVA. One fails. Open delta capacity is root 3 times ' + KVA + ', or ' + o + ' kVA. That is ' + num(100 / ROOT3) + ' percent of the closed delta and ' + num(50 * ROOT3) + ' percent of the ' + 2 * KVA + ' kVA fitted. Each remaining winding must carry the full line current, so shed load to suit. Separately, a star supply at ' + s.siteLine + ' volts line puts the full ' + s.siteLine + ' volts across each phase of a delta load. This is a teaching example with a balanced load and equal units, not a rating for a real bank. ' + s.line + ' volts is the nominal line voltage.'; } }
  ];

  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('AC-10 board index must be 0 to ' + (BOARDS.length - 1));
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

    // A winding set that can swing between star (0) and delta (1). Its name and volts follow it.
    function swing(key) {
      var q = p[key], line = supply().line;
      hide(key + 'coil'); hide(key + 'mid'); hide(key + 'Name'); hide(key + 'Volts');
      var g = under(key + 'coil'), coils = [0, 1, 2].map(function () { return path(g, 'M0 0', INK, 5); }), joint = dot(after(key + 'mid'), 8, HI.yellow, INK), over = top();
      place(joint, q.cx, q.cy);
      var name = live(over, q.name[0], q.name[1], q.name[2], { align: 'centre', bold: true }), volts = live(over, q.volts[0], q.volts[1], q.volts[2], { align: 'centre', bold: true, color: VOLTS });
      return function (k) {
        coils.forEach(function (el, i) { el.setAttribute('d', curve(winding(q.tip[i], between([q.cx, q.cy], q.tip[(i + 1) % 3], k), q.R * 0.11))); });
        show(joint, 1 - k * 5);
        var kind = k < 0.5 ? 'y' : 'd', still = k < 0.001 || k > 0.999;
        name(q.words[0] + (still ? WORD[kind] : 'changing')); volts(still ? q.words[1] + each(kind, line) : '-'); // no reading while links are moved
      };
    }
    // One current marker rocking along a span, as alternating current does. lead is in degrees.
    function rock(g, pts, lead) {
      var d = dot(g, 7, '#f2a65e', INK), len = [0], i;
      for (i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      frames.push(function (t) {
        var at = len[len.length - 1] * (0.5 + 0.38 * Math.sin((t * 100 + lead) * RAD)), n = 1;
        while (n < len.length - 1 && len[n] < at) n++;
        var q = between(pts[n - 1], pts[n], (at - len[n - 1]) / (len[n] - len[n - 1])); place(d, q[0], q[1]);
      });
    }

    /* ---------- 1. a tour of all four. Each row is read, then one set changes ---------- */
    function fourSketch() {
      var each4 = 3.2, T = each4 * 4, a = swing('sup'), b = swing('out');
      var bands = p.steps.map(function (q, i) { return path(under('step' + i), 'M0 0', HI.yellow, q.h * 0.85); });
      function is(i, n) { return TOUR[i % 4][n] === 'd' ? 1 : 0; }
      frames.push(function (t) {
        var u = wrap(t, T), i = Math.min(3, Math.floor(u / each4)), s = u - i * each4, k = ease((s - 2.2) / 1);
        a(mix(is(i, 0), is(i + 1, 0), k)); b(mix(is(i, 1), is(i + 1, 1), k));
        bands.forEach(function (el, n) {
          var q = p.steps[n], pad = q.h * 0.4, w = ease((s + 0.1) / 0.9);
          el.setAttribute('d', seg(q.x + pad, q.y, q.x + pad + Math.max(1, (q.w - pad * 2) * w), q.y)); show(el, n === i ? 1 - ease((s - 2.2) / 0.6) : 0);
        });
      });
    }

    /* ---------- 2. the load swings from delta to star and back. The supply and the lines stay as they are ---------- */
    function starDeltaSketch() {
      var b = swing('out'), T = 9;
      frames.push(function (t) { var u = wrap(t, T); b(1 - ease((u - 0.2) / 1.8) + ease((u - 4.8) / 1.8)); });
    }

    /* ---------- 3. current rocks in the lines, the star phases and the delta windings, each at its own time ---------- */
    function deltaStarSketch() {
      var g = [group(top()), group(top()), group(top())], a = p.sup.tip, b = p.out.tip, c = [p.out.cx, p.out.cy], reading = stepper(3);
      [0, 1, 2].forEach(function (k) {
        rock(g[0], p.runs[k], -120 * k);
        rock(g[1], [b[k], c], -120 * k);
        rock(g[2], [a[(k + 1) % 3], a[k]], -120 * k + 30); // winding current in a delta is 30 degrees from line current
      });
      frames.push(function (t) { var r = reading(t); g.forEach(function (el, i) { show(el, i === r.at ? 1 : 0.3); }); });
    }

    /* ---------- 4. winding 3 is turned end for end. The gap is read only when it is still ---------- */
    function cornerSketch() {
      var q = p.bad, T = 9;
      hide('badarm'); hide('badthree'); hide('gap'); hide('gapText');
      var g = after('badarm'), arm = path(g, 'M0 0', CORAL, 6), gap = path(g, 'M0 0', CORAL, 5), tag = group(g), say = live(top(), p.gapAt[0], p.gapAt[1], p.gapAt[2], { align: 'centre', bold: true, color: CORAL });
      live(tag, 0, 0, q.size, { align: 'centre', bold: true, color: CORAL })('3');
      function head(x, y, way, h) { return seg(x, y, x - way * h * Math.cos(0.5), y - h * Math.sin(0.5)) + seg(x, y, x - way * h * Math.cos(0.5), y + h * Math.sin(0.5)); }
      frames.push(function (t) {
        var u = wrap(t, T), k = 1 - 2 * (ease((u - 0.2) / 2) - ease((u - 6.6) / 2)), end = q.back[0] + q.L * k, open = q.x - end;
        arm.setAttribute('d', seg(q.back[0], q.y, end, q.y) + (Math.abs(k) > 0.1 ? head(end, q.y, k > 0 ? 1 : -1, 16 * Math.min(1, Math.abs(k) * 2)) : ''));
        place(tag, (q.back[0] + end) / 2, q.y - 14);
        gap.setAttribute('d', open > 1 ? seg(end, q.gapY, q.x, q.gapY) + (open > 40 ? head(end, q.gapY, -1, 13) + head(q.x, q.gapY, 1, 13) : '') : 'M0 0'); show(gap, open > 1 ? 1 : 0);
        say(k > 0.999 ? '0 V' : k < -0.999 ? 2 * supply().line + ' V' : '-');
      });
    }

    /* ---------- 5. unit 3 comes out and goes back. The capacity bar follows ---------- */
    function openDeltaSketch() {
      var T = 10, c = p.cap;
      hide('bar1'); hide('per1');
      var coil = group(after('gone')), bar = path(under('bar1'), 'M0 0', VOLTS, 4, PALE), tag = group(top()), say = live(tag, 0, 0, c.size, { bold: true });
      path(coil, curve(p.bank.coil), INK, 6);
      frames.push(function (t) {
        var u = wrap(t, T), k = ease((u - 0.2) / 2) - ease((u - 7.4) / 2), w = c.w * mix(1, 1 / ROOT3, k);
        place(coil, -40 * k, -23 * k); show(coil, 1 - k); fade('cross', k); // it leaves square to the triangle
        bar.setAttribute('d', 'M' + n1(c.x) + ' ' + n1(c.y) + 'h' + n1(w) + 'v' + n1(c.h) + 'h' + n1(-w) + 'Z');
        place(tag, c.x + w + 12, c.y + c.h / 2 + c.size * 0.45); say(k < 0.001 ? '100%' : k > 0.999 ? num(100 / ROOT3) + '%' : '-');
      });
    }

    /* ---------- 6. each line is read while its bar grows ---------- */
    function exampleSketch() {
      var reading = stepper(2.8), from = [0, 3, 1]; // the two-unit bar belongs to the fourth line
      var bars = p.bars.map(function (b, i) { hide('bar' + i); return path(under('bar' + i), 'M0 0', b.edge, 4, b.fill === PAPER ? '#eef1f4' : b.fill); });
      frames.push(function (t) {
        var r = reading(t);
        p.bars.forEach(function (b, i) {
          var k = r.at > from[i] ? 1 : r.at === from[i] ? ease(r.s / 1.2) : 0, w = Math.max(1, b.w * k * clamp(r.end / 0.6));
          bars[i].setAttribute('d', 'M' + n1(b.x) + ' ' + n1(b.y - b.h / 2) + 'h' + n1(w) + 'v' + n1(b.h) + 'h' + n1(-w) + 'Z'); show(bars[i], w > 1 ? 1 : 0);
          fade('kva' + i, k > 0.95 ? 1 : 0.2);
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
    try { [fourSketch, starDeltaSketch, deltaStarSketch, cornerSketch, openDeltaSketch, exampleSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     arr names the supply set then the load set. bank: out removes unit 3 and rev reverses it. The lab keeps a reversed delta isolated.
     The load stays at the lesson's own starting value, so the apprentice still finds what open delta can carry. */
  var POINTS = [
    { arr: 'tour' }, { arr: 'yd' }, { arr: 'dy' }, { arr: 'dd', bank: 'rev' }, { arr: 'dd', bank: 'out' },
    { arr: 'dd', site: true } // all three units in. Taking one out is left to the apprentice
  ];
  function preset(point) {
    var q = POINTS[point - 1], s = supply();
    if (!q) throw new RangeError('AC-10 preset point must be 1 to ' + POINTS.length);
    return { arr: q.arr, bank: q.bank || 'full', volts: q.site ? s.siteLine : s.line, kva: KVA, demand: 150, phase: 0, angle: 0, playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['ac-10'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
