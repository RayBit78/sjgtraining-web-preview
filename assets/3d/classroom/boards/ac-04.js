/* ENG-EMT-001 · Studio v1 rollout · boards/ac-04.js · LESSON-AC-04
   Series RL, RC and RLC: impedance and phasor triangles. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['ac-04'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. Supply comes from ECD.course.countries.AU.
   Phasor colours match labs/ac-04.js. The 240 V syllabus figures are kept as labelled site examples. Ideal parts, teaching sketches only. */
(function () {
  'use strict';

  /* ---------- marker colours for a white board ---------- */
  var INK = '#1b1d22', GREY = '#6c747e', GREEN = '#1c6b3c', CORAL = '#d2452f';
  var V_INK = '#1b1d22', I_INK = '#a94b12', VR = '#5a3a9c', VL = '#96308c', VC = '#23559e'; // as on the 3D phasor clock
  var HI = { yellow: '#ffe14a', blue: '#a9d8ff', green: '#b4ebb2', coral: '#ffb9a8' };
  var STEEL2 = '#d3dbe3', PAPER = '#ffffff';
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
    '?': [50, '5,18 20,1 42,10 42,32 25,52 24,72|24,93 26,99'],
    '\u03a9': [74, '4,100 26,98! 11,74 6,42 18,10 38,0 58,10 69,42 64,74 49,98! 71,100'],
    '\u00b5': [56, '9,41 6,134|8,60 11,88 22,98 35,92 46,70|47,41 47,86 55,99'],
    '\u03c6': [60, '20,43 6,56 5,78 16,96 34,98 51,84 53,60 42,43 32,48 30,66 26,134']
  };
  var SPACE = 30, GAP = 11, SUB = 0.66, SUP = 0.6;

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
  // An underscore sets the next character as a subscript, a caret as a superscript.
  function measure(s, size) {
    var w = 0, k = 1;
    for (var i = 0; i < s.length; i++) {
      if (s[i] === '_' || s[i] === '^') { k = s[i] === '_' ? SUB : SUP; continue; }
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
    var w = measure(s, size), left = o.align === 'centre' ? x - w / 2 : o.align === 'right' ? x - w : x, k = 1, drop = 0, at = left;
    if (o.swipe) this.swipe(left - size * 0.1, y - size * 0.45, w + size * 0.2, size * 1.22, o.swipe);
    for (var i = 0; i < s.length; i++) {
      if (s[i] === '_') { k = SUB; drop = size * 0.2; continue; }
      if (s[i] === '^') { k = SUP; drop = -size * 0.44; continue; }
      if (s[i] === ' ') { at += SPACE * size / 100; continue; }
      var g = glyph(s[i]), z = size * k / 100, n = ++this.seed, lean = shake(n) * 0.022, bob = shake(n + 50) * 1.7, base = y + drop;
      for (var j = 0; j < g.strokes.length; j++) {
        this.path(g.strokes[j].map(function (p) {
          var up = p[1] - 100;
          return [at + (p[0] - up * lean) * z, base + (up + (p[0] - g.w / 2) * lean + bob) * z, p[2]];
        }), o.color, r(size * (o.bold ? 0.165 : 0.135) * (k < 1 ? 0.86 : 1)));
      }
      at += (g.w + GAP) * z; k = 1; drop = 0;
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
  // Fraction with its left side, x is the left edge, y the bar height.
  pen.fraction = function (lead, top, bottom, x, y, size, swipe) {
    var a = measure(lead, size) + size * 0.4, w = Math.max(measure(top, size), measure(bottom, size)) + size * 0.4;
    if (swipe) this.swipe(x - size * 0.25, y, a + w + size * 0.5, size * 2.75, swipe);
    this.text(lead, x, y + size * 0.5, size, { bold: true });
    this.text(top, x + a + w / 2, y - size * 0.52, size, { bold: true, align: 'centre' });
    this.line(x + a, y, x + a + w, y, INK, 5);
    return this.text(bottom, x + a + w / 2, y + size * (bottom === 'p' ? 1.16 : 1.4), size, { bold: true, align: 'centre' });
  };

  // Named groups of strokes, so the moving sketch never has to guess which ink is which.
  pen.part = function (name, draw) {
    var from = this.strokes.length;
    draw.call(this);
    var list = this.parts[name] || (this.parts[name] = []);
    for (var i = from; i < this.strokes.length; i++) list.push(i);
    return this;
  };

  /* ---------- supply and numbers. One country profile in shell/course.js holds the supply ---------- */
  var RAD = Math.PI / 180;
  function supply() {
    var ecd = typeof window !== 'undefined' && window.ECD, au = ecd && ecd.course && ecd.course.countries && ecd.course.countries.AU || {};
    return { line: au.lineVolts || 400, volts: au.phaseVolts || 230, hertz: au.hertz || 50, siteLine: au.siteLineVolts || 415, site: au.sitePhaseVolts || 240 };
  }
  // Rounded, with no trailing zeros. The board and the lesson readouts round the same way.
  function num(v, places) {
    var t = v.toFixed(places === undefined ? 2 : places);
    if (t.indexOf('.') >= 0) t = t.replace(/0+$/, '').replace(/\.$/, '');
    return (t === '-0' ? '0' : t).replace('-', '\u2212');
  }
  function siteNote(s) { return num(s.site) + '/' + num(s.siteLine) + ' V is still very standard on site.'; }

  /* ---------- circuit parts ---------- */
  pen.wire = function (pts, width) {
    for (var i = 1; i < pts.length; i++) this.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], INK, width || 5);
    return this;
  };
  pen.source = function (x, y, rad) {
    this.oval(x, y, rad, rad, INK, 5, '#fbfcfe');
    var pts = [];
    for (var i = 0; i <= 12; i++) pts.push([x - rad * 0.56 + rad * 1.12 * i / 12, y - rad * 0.36 * Math.sin(i / 12 * 2 * Math.PI)]);
    return this.path(pts, V_INK, 4);
  };
  // Part symbol centred on x, y. It runs along the wire, across the page or up and down.
  pen.symbol = function (kind, x, y, len, up, color) {
    var q = function (a, b, c) { return up ? [x - b, y + a, c] : [x + a, y + b, c]; }, i, j, pts = [];
    if (kind === 'R') {
      var h = len * 0.21;
      return this.poly([q(-len / 2, -h), q(len / 2, -h), q(len / 2, h), q(-len / 2, h)], color, 5, '#fff3e6');
    }
    if (kind === 'L') {
      for (i = 0; i < 4; i++) for (j = i ? 1 : 0; j <= 5; j++) {
        var a = Math.PI * j / 5, d = len / 4;
        pts.push(q(-len / 2 + d * (i + 0.5) - Math.cos(a) * d * 0.5, -Math.sin(a) * d * 0.85, j === 5 && i < 3));
      }
      return this.path(pts, color, 6);
    }
    [-8, 8].forEach(function (a) { var m = q(a, -len * 0.34), n = q(a, len * 0.34); this.line(m[0], m[1], n[0], n[1], color, 8); }, this);
    return this;
  };
  // Shaft and head of one phasor, kept as one part so it can turn as a unit.
  pen.phasor = function (name, x, y, dx, dy, color, width) {
    return this.part(name, function () { this.arrow([[x, y], [x + dx, y + dy]], color, width, Math.min(20, Math.hypot(dx, dy) * 0.4)); });
  };
  pen.angle = function (x, y, rad, from, to, color) { return this.path(round(x, y, rad, rad, -from * RAD, -(to - from) * RAD), color, 4); };
  function standards(p, x, y, gap, drop) {
    p.text('Standard: AS/NZS TBC', x, y, 23, { color: GREY });
    p.text('Standard: IEC TBC', x + gap, y + (drop || 0), 23, { color: GREY });
  }

  /* ---------- lesson numbers. Same relations as labs/ac-04.js. phi is in degrees: + means current lags ---------- */
  var RL = { kind: 'RL', res: 30, xl: 40, xc: 0 }, RC = { kind: 'RC', res: 30, xl: 0, xc: 40 }, RLC = { kind: 'RLC', res: 24, xl: 18, xc: 50 };
  function solve(c, volts) {
    var x = c.xl - c.xc, z = Math.hypot(c.res, x), i = volts / z;
    return { x: x, z: z, amps: i, phi: Math.atan2(x, c.res) / RAD, vr: i * c.res, vl: i * c.xl, vc: i * c.xc };
  }
  function way(d) { return Math.abs(d.phi) < 0.05 ? 'in phase' : d.phi > 0 ? 'lagging' : 'leading'; }
  function angle(d) { return num(Math.abs(d.phi), 1) + '\u00b0'; }

  /* ---------- 1. one current, three voltages ---------- */
  // Series circuit with the parts along the top wire. Clockwise current is positive.
  function series(p, kinds, x, y, w, h, size) {
    var m = y + h / 2, s = 32, len = 78, step = w / kinds.length, at = x, runs = [], run = [[x, m - s], [x, y]];
    kinds.forEach(function (k, i) {
      var cx = x + step * (i + 0.5), half = k === 'C' ? 8 : len / 2;
      p.line(at, y, cx - half, y, INK, 5); at = cx + half;
      p.part('body' + k, function () { p.symbol(k, cx, y, k === 'C' ? 100 : len, false, { R: VR, L: VL, C: VC }[k]); });
      p.text(k, cx, y - 44, size, { align: 'centre', bold: true, color: { R: VR, L: VL, C: VC }[k] });
      if (k === 'C') { run.push([cx - 8, y]); runs.push(run); run = [[cx + 8, y]]; }
    });
    p.line(at, y, x + w, y, INK, 5);
    p.wire([[x + w, y], [x + w, y + h], [x, y + h], [x, m + s]]); p.wire([[x, m - s], [x, y]]);
    p.source(x, m, s);
    run.push([x + w, y], [x + w, y + h], [x, y + h], [x, m + s]); runs.push(run);
    p.part('flow', function () { p.arrow([[x + w * 0.68, y + h - 24], [x + w * 0.38, y + h - 24]], I_INK, 6, 17); });
    p.text('I', x + w * 0.76, y + h - 12, size, { color: I_INK, bold: true });
    p.loop = { x: x, y: y, w: w, h: h, mid: x + w * 0.53, runs: runs };
  }
  function star(p, cx, cy, k, size) { // k is board units for each volt
    var d = solve(RLC, supply().volts), long = d.vr * k + 56;
    p.phasor('pI', cx, cy, long, 0, I_INK, 5);
    p.phasor('pR', cx, cy, d.vr * k, 0, VR, 9);
    p.phasor('pL', cx, cy, 0, -d.vl * k, VL, 8);
    p.phasor('pC', cx, cy, 0, d.vc * k, VC, 8);
    p.oval(cx, cy, 6, 6, INK, 4, STEEL2);
    p.star = { cx: cx, cy: cy, tips: [] };
    [['I', I_INK, long + 22, 0], ['V_R', VR, d.vr * k * 0.62, 0], ['V_L', VL, d.vl * k + 28, 90], ['V_C', VC, d.vc * k + 28, -90]].forEach(function (e, i) {
      var a = e[3] * RAD, low = i === 1 ? size * 1.2 : 0; // V R sits beside its arrow, the others past their tips
      p.part('n' + i, function () { p.text(e[0], cx + e[2] * Math.cos(a), cy - e[2] * Math.sin(a) + size * 0.48 + low, size, { align: 'centre', bold: true, color: e[1] }); });
      p.star.tips.push([Math.hypot(e[2], low), i === 1 ? -Math.atan2(low, e[2]) / RAD : e[3]]);
    });
  }
  function one(p, tall) {
    var s = supply(), about = [num(s.volts) + ' V', num(s.hertz) + ' Hz'];
    if (tall) {
      p.title(['One current,', 'three voltages'], 34, 62, 42, I_INK);
      series(p, ['R', 'L', 'C'], 66, 226, 488, 144, 28);
      p.text(about.join('  '), 122, 306, 26, { bold: true });
      star(p, 150, 540, 0.34, 25);
      p.text('Same I in every part', 312, 420, 26, { bold: true });
      p.text('V_R in step with I', 324, 468, 25, { color: VR });
      p.text('V_L 90\u00b0 ahead', 324, 510, 25, { color: VL });
      p.text('V_C 90\u00b0 behind', 324, 552, 25, { color: VC });
      p.text('Phasors turn', 324, 600, 24); p.text('anticlockwise', 324, 630, 24);
      p.text(num(s.volts) + '/' + num(s.line) + ' V nominal at ' + num(s.hertz) + ' Hz', 300, 712, 24, { align: 'centre' });
      p.text(siteNote(s), 300, 746, 23, { align: 'centre' });
      standards(p, 20, 784, 306);
      return;
    }
    p.title(['One current, three voltages'], 50, 74, 46, I_INK);
    series(p, ['R', 'L', 'C'], 90, 206, 440, 190, 31);
    p.text(about[0], 142, 296, 29, { bold: true }); p.text(about[1], 142, 338, 29);
    star(p, 710, 262, 0.42, 29);
    p.text('Same I in every part', 912, 146, 26, { bold: true });
    p.text('V_R in step with I', 930, 196, 28, { color: VR });
    p.text('V_L 90\u00b0 ahead', 930, 242, 28, { color: VL });
    p.text('V_C 90\u00b0 behind', 930, 288, 28, { color: VC });
    p.text('Phasors turn', 930, 350, 26); p.text('anticlockwise', 930, 386, 26);
    p.text('So I is the reference, drawn straight along', 50, 476, 30, { swipe: HI.yellow });
    p.text(num(s.volts) + '/' + num(s.line) + ' V nominal at ' + num(s.hertz) + ' Hz', 50, 534, 25);
    p.text(siteNote(s), 540, 534, 25);
    standards(p, 50, 578, 490);
  }

  /* ---------- 2. RL voltage triangle, to scale ---------- */
  function sides(p, x, y, k, d, size, names) { // x, y is the corner with the angle
    var rx = x + d.vr * k, ty = y - d.vl * k;
    p.phasor('vR', x, y, rx - x, 0, VR, 8);
    p.phasor('vL', rx, y, 0, ty - y, VL, 8);
    p.phasor('vS', x, y, rx - x, ty - y, INK, 8);
    p.part('phi', function () { p.angle(x, y, 44, 0, d.phi, GREEN); });
    if (names) {
      p.part('nR', function () { p.text('V_R = ' + num(d.vr) + ' V', (x + rx) / 2, y + size + 16, size, { align: 'centre', color: VR, bold: true }); });
      p.part('nL', function () { p.text('V_L = ' + num(d.vl) + ' V', rx + 20, (y + ty) / 2 + 10, size, { color: VL, bold: true }); });
      p.part('nS', function () { p.text('V = ' + num(supply().volts) + ' V', (x + rx) / 2 - 26, (y + ty) / 2 - 14, size, { align: 'right', bold: true }); });
    }
    p.tri = { x: x, y: y, dx: rx - x, dy: ty - y };
  }
  function tail(p, tall) {
    var v = supply().volts, d = solve(RL, v), a = num(d.vr), b = num(d.vl), i = num(d.amps);
    if (tall) {
      p.title(['Add the voltages', 'tip to tail'], 34, 62, 42, VR);
      p.text('RL: R = ' + RL.res + ' \u03a9, X_L = ' + RL.xl + ' \u03a9, I = ' + i + ' A', 34, 190, 26);
      sides(p, 196, 464, 1.3, d, 27, true);
      p.text('V_R = ' + i + ' \u00d7 ' + RL.res, 34, 556, 28, { color: VR }); p.text('V_L = ' + i + ' \u00d7 ' + RL.xl, 318, 556, 28, { color: VL });
      p.part('wrong', function () { p.text('Plain adding: ' + a + ' + ' + b + ' = ' + num(d.vr + d.vl) + ' wrong', 300, 612, 25, { align: 'centre', color: CORAL }); });
      p.part('right', function () { p.text('V = \u221a(V_R^2 + V_L^2)', 300, 680, 36, { align: 'centre', bold: true, swipe: HI.yellow }); });
      p.text('= \u221a(' + a + '^2 + ' + b + '^2) = ' + num(v) + ' V', 300, 738, 29, { align: 'centre' });
      p.text('They do not peak together', 300, 782, 24, { align: 'centre' });
      return;
    }
    p.title(['Add the voltages tip to tail'], 50, 74, 46, VR);
    sides(p, 180, 462, 1.62, d, 30, true);
    p.text('Series RL: R = ' + RL.res + ' \u03a9, X_L = ' + RL.xl + ' \u03a9, I = ' + i + ' A', 640, 150, 27);
    p.text('V_R = ' + i + ' \u00d7 ' + RL.res + ' = ' + a + ' V', 640, 212, 32, { color: VR });
    p.text('V_L = ' + i + ' \u00d7 ' + RL.xl + ' = ' + b + ' V', 640, 266, 32, { color: VL });
    p.part('wrong', function () { p.text('Plain adding: ' + a + ' + ' + b + ' = ' + num(d.vr + d.vl) + ' V, wrong', 640, 330, 27, { color: CORAL }); });
    p.part('right', function () { p.text('V = \u221a(V_R^2 + V_L^2)', 650, 408, 42, { bold: true, swipe: HI.yellow }); });
    p.text('= \u221a(' + a + '^2 + ' + b + '^2) = ' + num(v) + ' V', 650, 470, 34);
    p.text('They do not peak together, so join the arrows', 560, 566, 26);
  }

  /* ---------- 3. divide every side by the current ---------- */
  function divide(p, tall) {
    var v = supply().volts, d = solve(RL, v), i = num(d.amps);
    function ohms(x, y, k, size) {
      var rx = x + RL.res * k, ty = y - RL.xl * k;
      p.line(x, y, rx, y, VR, 8); p.line(rx, y, rx, ty, VL, 8); p.line(x, y, rx, ty, GREEN, 8);
      p.angle(x, y, 44, 0, d.phi, GREEN);
      p.text('R = ' + RL.res + ' \u03a9', (x + rx) / 2, y + size + 14, size, { align: 'centre', color: VR, bold: true });
      p.text('X_L = ' + RL.xl + ' \u03a9', rx + 16, (y + ty) / 2 + 10, size, { color: VL, bold: true });
      p.text('Z = ' + num(d.z) + ' \u03a9', (x + rx) / 2 - 24, (y + ty) / 2 - 12, size, { align: 'right', color: GREEN, bold: true });
      p.ohm = { x: x, y: y, k: k * RL.res / (p.tri.dx) };
    }
    if (tall) {
      p.title(['The impedance triangle'], 34, 62, 42, GREEN);
      sides(p, 48, 330, 0.86, d, 24, false);
      p.text('Volts', 48, 134, 28, { bold: true });
      p.text(num(d.vr) + ' V', 108, 370, 25, { align: 'centre', color: VR }); p.text(num(d.vl) + ' V', 182, 262, 25, { color: VL }); p.text(num(v) + ' V', 82, 226, 25, { align: 'right' });
      p.part('over', function () { p.arrow([[176, 176], [232, 166], [290, 188]], I_INK, 6, 17); p.text('\u00f7 ' + i + ' A', 238, 146, 25, { align: 'centre', color: I_INK, bold: true }); });
      p.text('Ohms', 484, 134, 28, { bold: true });
      ohms(350, 330, 3.1, 25);
      p.text('Same shape, same angle', 300, 440, 31, { align: 'centre', bold: true });
      p.text('Z = \u221a(R^2 + X_L^2)', 300, 512, 38, { align: 'centre', bold: true, swipe: HI.yellow });
      p.text('= \u221a(' + RL.res + '^2 + ' + RL.xl + '^2) = ' + num(d.z) + ' \u03a9', 300, 568, 29, { align: 'centre' });
      p.text('\u03c6 = tan^\u2212^1 (X_L \u00f7 R)', 300, 640, 36, { align: 'centre', bold: true, swipe: HI.green });
      p.text('= tan^\u2212^1 (' + RL.xl + ' \u00f7 ' + RL.res + ') = ' + angle(d), 300, 696, 29, { align: 'centre' });
      p.text('Z is total opposition, in ohms', 300, 742, 25, { align: 'centre' });
      p.text('Each triangle has its own scale', 300, 780, 24, { align: 'centre' });
      return;
    }
    p.title(['The impedance triangle'], 50, 74, 46, GREEN);
    sides(p, 84, 398, 1.2, d, 28, false);
    p.text('Volts', 60, 144, 30, { bold: true });
    p.text(num(d.vr) + ' V', 167, 440, 28, { align: 'centre', color: VR }); p.text(num(d.vl) + ' V', 264, 300, 28, { color: VL }); p.text(num(v) + ' V', 140, 272, 28, { align: 'right' });
    p.part('over', function () { p.arrow([[290, 196], [350, 178], [410, 194]], I_INK, 6, 18); p.text('\u00f7 ' + i + ' A', 350, 158, 29, { align: 'centre', color: I_INK, bold: true }); });
    p.text('Ohms', 428, 144, 30, { bold: true });
    ohms(488, 398, 4.7, 27);
    p.text('Same shape, same angle', 60, 512, 34, { bold: true });
    p.text('Each triangle has its own scale', 60, 566, 25);
    p.text('Z = \u221a(R^2 + X_L^2)', 810, 190, 40, { bold: true, swipe: HI.yellow });
    p.text('= \u221a(' + RL.res + '^2 + ' + RL.xl + '^2) = ' + num(d.z) + ' \u03a9', 810, 248, 30);
    p.text('\u03c6 = tan^\u2212^1 (X_L \u00f7 R)', 810, 348, 36, { bold: true, swipe: HI.green });
    p.text('= tan^\u2212^1 (' + RL.xl + ' \u00f7 ' + RL.res + ') = ' + angle(d), 810, 404, 30);
    p.text('Z is the total opposition, in ohms', 700, 512, 28);
    p.text('I = V \u00f7 Z = ' + num(v) + ' \u00f7 ' + num(d.z) + ' = ' + i + ' A', 700, 566, 28);
  }

  /* ---------- 4. net reactance up or down ---------- */
  function flip(p, x, y, k, size) { // both triangles share the side R
    var up = solve(RL, 1), down = solve(RC, 1), rx = x + RL.res * k, h = RL.xl * k;
    p.line(x, y, rx, y, VR, 8);
    p.part('nR', function () { p.text('R', x + (rx - x) * 0.66, y - 12, size, { align: 'centre', color: VR, bold: true }); });
    p.part('upX', function () { p.line(rx, y, rx, y - h, VL, 8); });
    p.part('downX', function () { p.line(rx, y, rx, y + h, VC, 8); });
    p.part('upZ', function () { p.line(x, y, rx, y - h, GREEN, 7); });
    p.part('downZ', function () { p.line(x, y, rx, y + h, GREEN, 7); });
    p.part('upN', function () { p.text('X_L', rx + 16, y - h * 0.5 + 10, size, { color: VL, bold: true }); });
    p.part('downN', function () { p.text('X_C', rx + 16, y + h * 0.5 + 10, size, { color: VC, bold: true }); });
    p.part('upN', function () { p.text('Z', x + (rx - x) * 0.4 - 22, y - h * 0.5, size, { align: 'centre', color: GREEN, bold: true }); });
    p.part('downN', function () { p.text('Z', x + (rx - x) * 0.4 - 22, y + h * 0.5 + size, size, { align: 'centre', color: GREEN, bold: true }); });
    p.flip = { size: size, x: x, y: y, rx: rx, h: h, most: up.phi, least: down.phi };
  }
  function late(p, x, y, w, amp, small, size) { // supply voltage with the lagging and the leading current
    var X = function (deg) { return x + w * deg / 360; };
    function wave(a, shift, color, width) { var pts = []; for (var i = 0; i <= 24; i++) pts.push([X(i * 15), y - a * Math.sin((i * 15 + shift) * RAD)]); p.path(pts, color, width); }
    var phi = p.flip.most;
    p.line(x, y - amp - 12, x, y + amp + 12, INK, 5); p.line(x, y, x + w, y, GREY, 3);
    wave(amp, 0, INK, 6);
    p.part('iLag', function () { wave(small, -phi, VL, 5); });
    p.part('iLead', function () { wave(small, phi, VC, 5); });
    p.text('V', X(90), y - amp - 12, size, { align: 'centre', bold: true });
    p.part('iLag', function () { p.text('I late', X(90 + phi) + 34, y - small - 16, size, { color: VL, bold: true }); });
    p.part('iLead', function () { p.text('I early', X(176), y + small + size + 10, size, { align: 'centre', color: VC, bold: true }); });
    p.wave = { x: x, y: y, w: w, small: small };
  }
  function which(p, tall) {
    if (tall) {
      p.title(['Lagging or leading?'], 34, 62, 44, VL);
      flip(p, 50, 284, 3.5, 28);
      p.text('X_L bigger', 256, 162, 30, { swipe: '#f3c9ee', bold: true }); p.text('current lags', 256, 208, 30);
      p.text('X = X_L \u2212 X_C', 256, 292, 33, { bold: true, swipe: HI.yellow });
      p.text('X_C bigger', 256, 378, 30, { swipe: HI.blue, bold: true }); p.text('current leads', 256, 424, 30);
      late(p, 60, 566, 480, 62, 42, 26);
      p.say = [300, 700, 29];
      p.part('verdict', function () { p.text('Compare I with V', 300, 700, 29, { align: 'centre', bold: true }); });
      p.text('Equal X_L and X_C cancel: in phase', 300, 744, 25, { align: 'centre' });
      p.text('Heights not to scale', 300, 782, 23, { align: 'centre' });
      return;
    }
    p.title(['Lagging or leading?'], 50, 74, 46, VL);
    flip(p, 80, 330, 4.5, 31);
    p.text('X_L bigger', 330, 186, 33, { swipe: '#f3c9ee', bold: true }); p.text('current lags', 330, 236, 32);
    p.text('X = X_L \u2212 X_C', 330, 338, 36, { bold: true, swipe: HI.yellow });
    p.text('X_C bigger', 330, 440, 33, { swipe: HI.blue, bold: true }); p.text('current leads', 330, 490, 32);
    late(p, 680, 268, 460, 96, 64, 29);
    p.say = [910, 456, 34];
    p.part('verdict', function () { p.text('Compare I with V', 910, 456, 34, { align: 'centre', bold: true }); });
    p.text('Equal X_L and X_C cancel: in phase', 910, 514, 27, { align: 'centre' });
    p.text('Heights not to scale', 910, 570, 24, { align: 'centre' });
  }

  /* ---------- 5. RLC. VL and VC share a line and pull opposite ways ---------- */
  var ASIDE = 26; // VC is drawn this far beside VL, so both can be seen
  function chain(p, x, y, k, d, size) { // x, y is the start. y is the current line
    var rx = x + d.vr * k, top = y - d.vl * k, end = top + d.vc * k;
    p.phasor('vR', x, y, rx - x, 0, VR, 8);
    p.phasor('vL', rx, y, 0, top - y, VL, 8);
    p.phasor('vC', rx + ASIDE, top, 0, end - top, VC, 8);
    p.part('link', function () { p.line(rx + 5, top, rx + ASIDE - 5, top, GREY, 3); p.line(rx + 5, end, rx + ASIDE - 5, end, GREY, 3); });
    p.phasor('vS', x, y, rx - x, end - y, INK, 8);
    p.part('nR', function () { p.text('V_R ' + num(d.vr) + ' V', x + (rx - x) * 0.45, y - 16, size, { align: 'centre', color: VR, bold: true }); });
    p.part('nL', function () { p.text('V_L ' + num(d.vl) + ' V', rx - 12, top - 14, size, { align: 'centre', color: VL, bold: true }); });
    p.part('nC', function () { p.text('V_C', rx + ASIDE + 18, (top + end) / 2 - 8, size, { color: VC, bold: true }); p.text(num(d.vc) + ' V', rx + ASIDE + 18, (top + end) / 2 + size * 1.1, size, { color: VC, bold: true }); });
    p.part('nS', function () { p.text(num(supply().volts) + ' V', (x + rx) / 2 - 24, (y + end) / 2 + size * 1.1, size, { align: 'right', bold: true }); });
    p.rlc = { x: x, y: y, rx: rx, top: top, end: end };
  }
  function cancel(p, tall) {
    var v = supply().volts, d = solve(RLC, v), i = num(d.amps), x = num(d.x), mag = num(Math.abs(d.x));
    if (tall) {
      p.title(['RLC: opposite', 'voltages cancel'], 34, 62, 42, VC);
      chain(p, 96, 282, 0.8, d, 26);
      p.text('R ' + RLC.res + ' \u03a9', 420, 206, 27, { color: VR }); p.text('X_L ' + RLC.xl + ' \u03a9', 420, 250, 27, { color: VL }); p.text('X_C ' + RLC.xc + ' \u03a9', 420, 294, 27, { color: VC });
      p.text('V_L up', 420, 380, 27); p.text('V_C down', 420, 418, 27);
      p.text('X = ' + RLC.xl + ' \u2212 ' + RLC.xc + ' = ' + x + ' \u03a9', 40, 548, 30);
      p.text('Z = \u221a(' + RLC.res + '^2 + ' + mag + '^2) = ' + num(d.z) + ' \u03a9', 40, 596, 30);
      p.text('I = ' + num(v) + ' \u00f7 ' + num(d.z) + ' = ' + i + ' A', 40, 644, 30, { bold: true });
      p.text(angle(d) + ' ' + way(d), 372, 548, 28, { color: VC, bold: true });
      p.part('bigger', function () { p.text('V_C is bigger than the supply', 300, 706, 30, { align: 'centre', bold: true, swipe: HI.yellow }); });
      p.text('V_L and V_C drawn side by side to see both', 300, 754, 23, { align: 'centre' });
      p.text('Ideal parts, one volts scale', 300, 786, 23, { align: 'centre' });
      return;
    }
    p.title(['RLC: opposite voltages cancel'], 50, 74, 46, VC);
    chain(p, 130, 274, 1.04, d, 28);
    p.text('R = ' + RLC.res + ' \u03a9', 560, 154, 29, { color: VR }); p.text('X_L = ' + RLC.xl + ' \u03a9', 760, 154, 29, { color: VL }); p.text('X_C = ' + RLC.xc + ' \u03a9', 974, 154, 29, { color: VC });
    p.text('X = ' + RLC.xl + ' \u2212 ' + RLC.xc + ' = ' + x + ' \u03a9', 560, 222, 33);
    p.text('Z = \u221a(' + RLC.res + '^2 + ' + mag + '^2) = ' + num(d.z) + ' \u03a9', 560, 280, 33);
    p.text('I = ' + num(v) + ' \u00f7 ' + num(d.z) + ' = ' + i + ' A', 560, 338, 33, { bold: true });
    p.text('Current ' + angle(d) + ' ' + way(d), 560, 396, 31, { color: VC, bold: true });
    p.part('bigger', function () { p.text('V_C is bigger than the supply', 570, 470, 36, { bold: true, swipe: HI.yellow }); });
    p.text('V_L and V_C pull opposite ways, so part of each cancels', 500, 530, 25);
    p.text('Drawn side by side to see both. Ideal parts, one volts scale', 420, 574, 24);
  }

  /* ---------- 6. ballast circuit and the site voltage ---------- */
  function lampLoop(p, x, y, w, h, size) {
    var m = y + h / 2, s = 30, cx = x + w * 0.5, R = 36;
    p.wire([[x, m - s], [x, y], [cx - 48, y]]); p.wire([[cx + 48, y], [x + w, y], [x + w, m - R]]);
    p.wire([[x + w, m + R], [x + w, y + h], [x, y + h], [x, m + s]]);
    p.symbol('L', cx, y, 96, false, VL);
    p.source(x, m, s);
    p.part('lamp', function () { p.oval(x + w, m, R, R, INK, 5, '#fffbe6'); });
    p.line(x + w - 24, m - 24, x + w + 24, m + 24, INK, 4); p.line(x + w - 24, m + 24, x + w + 24, m - 24, INK, 4);
    p.text('Ballast', cx, y + size * 1.5, size, { align: 'centre', color: VL, bold: true });
    p.text('Lamp', x + w - 50, m + size * 0.4, size, { align: 'right', bold: true });
    p.loop = { runs: [[[x, m - s], [x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, m + s]]], lamp: [x + w, m, R] };
  }
  // Both circuits in one table. Each has the nominal supply first and the site example beside it.
  function table(p, x, xs, top, step, size) {
    var s = supply(), sets = [RL, RLC], all = [];
    sets.forEach(function (c, n) {
      var mid = (xs[n * 2] + xs[n * 2 + 1]) / 2, d = solve(c, s.volts);
      p.text(c.kind + ' ' + [c.res, c.xl, c.xc].filter(Boolean).join(', ') + ' \u03a9', mid, top, size, { align: 'centre', bold: true, swipe: n ? HI.blue : '#f3c9ee' });
      p.text(num(s.volts) + ' V', xs[n * 2], top + step, size, { align: 'centre', bold: true }); p.text(num(s.site) + ' V site', xs[n * 2 + 1], top + step, size - 1, { align: 'centre', bold: true });
      p.text('Z ' + num(d.z) + ' \u03a9, ' + angle(d) + ' ' + way(d), mid, top + step * 6.15, 23, { align: 'centre' });
      all.push(d, solve(c, s.site));
    });
    p.line(x - 6, top + step + 15, xs[3] + 60, top + step + 14, INK, 4);
    [['I', 'amps', ' A', I_INK], ['V_R', 'vr', ' V', VR], ['V_L', 'vl', ' V', VL], ['V_C', 'vc', ' V', VC]].forEach(function (q, i) {
      var y = top + step * (i + 2) + 8;
      p.part('row' + i, function () {
        p.text(q[0], x, y, size + 1, { bold: true, color: q[3] });
        all.forEach(function (d, n) { p.text(d[q[1]] ? num(d[q[1]]) + q[2] : 'none', xs[n], y, size, { align: 'centre' }); });
      });
      p.rows.push([x - 8, y - size * 0.4, xs[3] - x + 62, size * 1.3]);
    });
  }
  function site(p, tall) {
    p.rows = [];
    if (tall) {
      p.title(['On site: lamp and ballast'], 34, 62, 40, CORAL);
      lampLoop(p, 70, 144, 232, 140, 26);
      p.text('Series RL', 372, 158, 29, { bold: true, swipe: '#f3c9ee' });
      p.text('R and X_L set', 372, 206, 25); p.text('the current', 372, 238, 25); p.text('Lamp drawn', 372, 282, 24); p.text('as plain R', 372, 312, 24);
      table(p, 30, [126, 246, 386, 516], 358, 46, 24);
      p.text('More volts, more current', 300, 688, 26, { align: 'centre', bold: true });
      p.text('Z and the angle stay put', 300, 722, 25, { align: 'centre' });
      p.text('Coil or capacitor volts can beat the supply', 300, 758, 23, { align: 'centre', color: CORAL });
      p.text('Isolate, discharge, check meter ratings', 300, 788, 23, { align: 'centre', color: CORAL });
      return;
    }
    p.title(['On site: lamp and ballast'], 50, 74, 46, CORAL);
    lampLoop(p, 90, 170, 290, 180, 29);
    p.text('Series RL', 60, 424, 32, { bold: true, swipe: '#f3c9ee' });
    p.text('R and X_L set the current', 60, 474, 27);
    p.text('Lamp drawn as plain R', 60, 514, 24);
    table(p, 480, [620, 758, 934, 1076], 140, 47, 26);
    p.text('More volts, more current. Z and the angle stay put', 474, 482, 27, { bold: true });
    p.text('Coil or capacitor volts can be higher than the supply', 474, 530, 26, { color: CORAL });
    p.text('Isolate, discharge by procedure, check meter ratings', 474, 572, 26, { color: CORAL });
  }

  /* ---------- lesson list. Descriptions use the same live supply figures as the drawing ---------- */
  function drops(c, volts) { var d = solve(c, volts); return num(d.amps) + ' amps, V R ' + num(d.vr) + (c.xl ? ', V L ' + num(d.vl) : '') + (c.xc ? ', V C ' + num(d.vc) : '') + ' volts'; }
  var BOARDS = [
    { draw: one, title: 'One Current, Three Voltages', about: function (s) { return 'A resistor, an inductor and a capacitor in series on ' + num(s.volts) + ' volts, ' + num(s.hertz) + ' hertz. The same current flows through every part, so current is the reference and points right. V R lines up with the current. V L points up, 90 degrees ahead. V C points down, 90 degrees behind. Phasors turn anticlockwise. The voltage arrows share one scale. The current arrow has its own. The Australian nominal supply is ' + num(s.volts) + '/' + num(s.line) + ' V at ' + num(s.hertz) + ' Hz. ' + siteNote(s) + ' Standard: AS/NZS reference TBC. Standard: IEC reference TBC.'; } },
    { draw: tail, title: 'Add the Voltages Tip to Tail', about: function (s) { var d = solve(RL, s.volts); return 'Series RL with R ' + RL.res + ' ohms and X L ' + RL.xl + ' ohms. The current is ' + num(d.amps) + ' amps. V R is ' + num(d.vr) + ' volts along the current. V L is ' + num(d.vl) + ' volts straight up from its tip. The gap from start to finish is the ' + num(s.volts) + ' volt supply. Plain adding gives ' + num(d.vr + d.vl) + ' volts, which is wrong because the voltages do not peak together. The triangle is to scale.'; } },
    { draw: divide, title: 'The Impedance Triangle', about: function (s) { var d = solve(RL, s.volts); return 'The voltage triangle divided by the current, ' + num(d.amps) + ' amps, gives the impedance triangle: R ' + RL.res + ' ohms, X L ' + RL.xl + ' ohms and Z ' + num(d.z) + ' ohms. The shape and the angle stay the same. Z equals the square root of R squared plus X L squared. The angle phi is ' + num(d.phi, 1) + ' degrees. Volts and ohms use separate scales.'; } },
    { draw: which, title: 'Lagging or Leading?', about: function () { return 'Two impedance triangles share the side R. X L goes up and X C goes down. Net reactance X equals X L minus X C. If X L is bigger the triangle points up and the current lags the voltage. If X C is bigger it points down and the current leads. If they are equal they cancel and the current is in phase. The waves show a late current and an early current against the supply voltage. Heights are not to scale.'; } },
    { draw: cancel, title: 'RLC: Opposite Voltages Cancel', about: function (s) { var d = solve(RLC, s.volts); return 'Series RLC with R ' + RLC.res + ', X L ' + RLC.xl + ' and X C ' + RLC.xc + ' ohms on ' + num(s.volts) + ' volts. X is ' + num(d.x) + ' ohms and Z is ' + num(d.z) + ' ohms. The result is ' + drops(RLC, s.volts) + '. V L goes up and V C goes down, so they partly cancel. V C alone is bigger than the supply. The current is ' + angle(d) + ' ' + way(d) + '. V L and V C are drawn side by side so both can be seen.'; } },
    { draw: site, title: 'On Site: Lamp and Ballast', about: function (s) { return 'A ballast in series with its lamp is a series RL circuit, with the lamp drawn as a plain resistance. Two worked circuits, separate from the lamp. RL with R ' + RL.res + ' and X L ' + RL.xl + ' ohms: at ' + num(s.volts) + ' volts nominal, ' + drops(RL, s.volts) + '. In the ' + num(s.site) + ' volt site example, ' + drops(RL, s.site) + '. RLC with R ' + RLC.res + ', X L ' + RLC.xl + ' and X C ' + RLC.xc + ' ohms: at ' + num(s.volts) + ' volts, ' + drops(RLC, s.volts) + '. In the ' + num(s.site) + ' volt site example, ' + drops(RLC, s.site) + '. Impedance and angle do not change with the volts. Coil or capacitor voltage can be higher than the supply, so isolate, discharge by the workplace procedure and check meter ratings. Illustrative teaching example only.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('AC-04 board index must be 0 to ' + (BOARDS.length - 1));
    var p = new Pen(portrait ? 600 : 1200, portrait ? 800 : 600);
    p.parts = {};
    b.draw(p, !!portrait);
    return p;
  }
  function boards(index, portrait) {
    var p = draw(index, portrait), b = BOARDS[index];
    return { title: b.title, description: b.about(supply()), width: p.w, height: p.h, strokes: p.strokes };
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

    // White charge dots on a wire. They shuffle back and forth and never travel round. at(-1 to 1) sets the shift.
    function charges(g, pts, count, reach) {
      var lens = [0], dots = [], i;
      for (i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      var room = lens[lens.length - 1] - reach * 2 - 16;
      for (i = 0; i < count; i++) dots.push(dot(g, 6.5, PAPER, I_INK));
      return function (shift) {
        dots.forEach(function (el, n) {
          var s = reach + 8 + room * (n + 0.5) / count + shift * reach, k = 1;
          while (k < lens.length - 1 && lens[k] < s) k++;
          var u = (s - lens[k - 1]) / (lens[k] - lens[k - 1]);
          place(el, mix(pts[k - 1][0], pts[k][0], u), mix(pts[k - 1][1], pts[k][1], u));
        });
      };
    }
    // Flat arrow part that grows, shrinks and flips with a value from -1 to 1.
    function stretch(name, x, k) { if (Math.abs(k) < 0.02) k = 0.02; move(name, 'translate(' + n1(x) + ' 0) scale(' + n2(k) + ' 1) translate(' + n1(-x) + ' 0)'); }
    function slide(name, dx, dy) { move(name, 'translate(' + n2(dx) + ' ' + n2(dy) + ')'); }


    /* ---------- 1. the star turns and the same charge shuffle runs through every part ---------- */
    function oneSketch() {
      var c = p.loop, q = p.star, g = top(), runs = c.runs.map(function (pts) { return charges(g, pts, Math.round(length(pts) / 58), 18); });
      frames.push(function (t) {
        var deg = wrap(t * 50, 360), now = Math.sin(deg * RAD);
        ['pI', 'pR', 'pL', 'pC'].forEach(function (n) { turn(n, -deg, q.cx, q.cy); });
        q.tips.forEach(function (e, i) { var a = e[1] * RAD, b = (e[1] + deg) * RAD; slide('n' + i, e[0] * (Math.cos(b) - Math.cos(a)), -e[0] * (Math.sin(b) - Math.sin(a))); });
        runs.forEach(function (at) { at(-Math.cos(deg * RAD)); });
        stretch('flow', c.mid, now);
      });
    }
    function length(pts) { return pts.reduce(function (sum, a, i) { return i ? sum + Math.hypot(a[0] - pts[i - 1][0], a[1] - pts[i - 1][1]) : 0; }, 0); }
    // 1 is tip to tail, 0 is all from one point. It opens at once, waits, then folds shut.
    function fold(t, T) { t = wrap(t, T); return 1 - ease(t / 1.6) + ease((t - 3) / 2.4); }

    /* ---------- 2. the arrows open to one point, then fold tip to tail and close on the supply ---------- */
    function tailSketch() {
      var q = p.tri, area = path(under('vR'), 'M' + n1(q.x) + ' ' + n1(q.y) + 'L' + n1(q.x + q.dx) + ' ' + n1(q.y) + 'L' + n1(q.x + q.dx) + ' ' + n1(q.y + q.dy) + 'Z', null, 0, HI.yellow);
      frames.push(function (t) {
        var f = fold(t, 10), closed = ease((f - 0.9) / 0.1);
        slide('vL', -q.dx * (1 - f), 0); slide('nL', -q.dx * (1 - f), 0);
        fade('vS', closed); fade('phi', closed); fade('nS', closed); show(area, closed * 0.45);
        fade('wrong', 1 - 0.7 * closed); fade('right', 0.35 + 0.65 * closed);
      });
    }

    /* ---------- 3. a copy of the voltage triangle shrinks or grows onto the ohms triangle ---------- */
    function divideSketch() {
      var q = p.tri, o = p.ohm, g = top(), ghost = group(g);
      path(ghost, 'M' + n1(q.x) + ' ' + n1(q.y) + 'L' + n1(q.x + q.dx) + ' ' + n1(q.y) + 'L' + n1(q.x + q.dx) + ' ' + n1(q.y + q.dy) + 'Z', null, 0, HI.yellow);
      ['vR', 'vL', 'vS'].forEach(function (n) { part(n).forEach(function (i) { path(ghost, data[i].d, data[i].color, 6); }); });
      frames.push(function (t) {
        var u = wrap(t, 7), k = ease(u / 3.6), z = mix(1, o.k, k);
        ghost.setAttribute('transform', 'translate(' + n2(mix(q.x, o.x, k)) + ' ' + n2(mix(q.y, o.y, k)) + ') scale(' + z.toFixed(4) + ') translate(' + n1(-q.x) + ' ' + n1(-q.y) + ')');
        show(ghost, 0.75 * Math.min(1, u / 0.4) * (1 - ease((u - 5.4) / 1)));
        fade('over', 0.4 + 0.6 * ease(u / 0.8) * (1 - ease((u - 4) / 1)));
      });
    }

    /* ---------- 4. net reactance slides from inductive to capacitive and the current slides with it ---------- */
    function whichSketch() {
      var q = p.flip, w = p.wave, low = under('upX'), g = after('downZ');
      ['upX', 'downX', 'upZ', 'downZ', 'iLag', 'iLead', 'verdict'].forEach(hide);
      var area = path(low, 'M0 0', null, 0, HI.yellow), xs = [VL, VC].map(function (c) { return path(g, 'M0 0', c, 8); }), z = path(g, 'M0 0', GREEN, 7), tip = dot(g, 9, GREEN);
      var h = after('iLead'), waves = [VL, VC, INK].map(function (c) { return path(h, 'M0 0', c, 6); }), peak = dot(h, 9, I_INK), say = live(top(), p.say[0], p.say[1], p.say[2], { align: 'centre', bold: true });
      frames.push(function (t) {
        var x = Math.cos(t * TAU / 12), y = q.y - q.h * x, phi = Math.atan2(q.y - y, q.rx - q.x), d = '', hue = Math.abs(x) < 0.035 ? 2 : x > 0 ? 0 : 1, i;
        area.setAttribute('d', 'M' + n1(q.x) + ' ' + n1(q.y) + 'L' + n1(q.rx) + ' ' + n1(q.y) + 'L' + n1(q.rx) + ' ' + n1(y) + 'Z'); show(area, 0.4);
        xs.forEach(function (el, n) { el.setAttribute('d', seg(q.rx, q.y, q.rx, y)); show(el, n === hue ? 1 : 0); });
        z.setAttribute('d', seg(q.x, q.y, q.rx, y)); place(tip, q.rx, y);
        fade('upN', clamp(x * 3)); fade('downN', clamp(-x * 3));
        slide('upN', 0, q.h * 0.5 * (1 - Math.max(0, x))); slide('downN', 0, -q.h * 0.5 * (1 - Math.max(0, -x))); // names ride beside the sides they mark
        slide('nR', 0, (q.size + 26) * ease((x + 0.12) / 0.24)); // R steps to the empty side of the base
        for (i = 0; i <= 36; i++) d += (i ? 'L' : 'M') + n1(w.x + w.w * i / 36) + ' ' + n1(w.y - w.small * Math.sin(i * 10 * RAD - phi));
        waves.forEach(function (el, n) { el.setAttribute('d', d); show(el, n === hue ? 1 : 0); });
        place(peak, w.x + w.w * (90 + phi / RAD) / 360, w.y - w.small);
        say(hue === 2 ? 'Current in phase' : 'Current ' + (hue ? 'leads ' : 'lags ') + Math.round(Math.abs(phi) / RAD) + '\u00b0');
      });
    }

    /* ---------- 5. three arrows from one point fold into the chain. What is left of VL and VC lights up ---------- */
    function cancelSketch() {
      var q = p.rlc, low = under('vR'), net = path(low, seg(q.rx, q.y, q.rx, q.end), HI.yellow, 26), swap = path(low, seg(q.rx + ASIDE / 2, q.y, q.rx + ASIDE / 2, q.top), HI.coral, 44);
      frames.push(function (t) {
        var f = fold(t, 12), u = wrap(t, 12), closed = ease((f - 0.9) / 0.1), back = -(q.rx - q.x) * (1 - f);
        slide('vL', back, 0); slide('nL', back, 0);
        slide('vC', back - ASIDE * (1 - f), (q.y - q.top) * (1 - f)); slide('nC', back - ASIDE * (1 - f), (q.y - q.top) * (1 - f));
        ['vS', 'nS', 'link'].forEach(function (n) { fade(n, closed); });
        fade('nR', f < 0.999 ? 0.25 + 0.75 * closed : 1);
        show(swap, u > 5 ? 0.7 * ease((u - 5.6) / 0.5) * (1 - ease((u - 7.6) / 0.5)) : 0);
        show(net, u > 5 ? 0.9 * ease((u - 7.8) / 0.6) * (1 - ease((u - 11.2) / 0.7)) : 0);
        fade('bigger', 0.4 + 0.6 * closed);
      });
    }

    /* ---------- 6. charge shuffles through ballast and lamp while the table is read line by line ---------- */
    function siteSketch() {
      var c = p.loop, EACH = 2, T = EACH * p.rows.length + 0.8, lamp = c.lamp, glow = after('lamp'), g = top();
      var light = dot(glow, lamp[2] - 4, '#ffd84a', '#ffd84a'), run = charges(g, c.runs[0], 13, 18);
      place(light, lamp[0], lamp[1]);
      var swipes = p.rows.map(function (q, i) { return path(under('row' + i), 'M0 0', HI.yellow, q[3] * 0.9); });
      frames.push(function (t) {
        var a = t * TAU / 4, now = Math.sin(a), u = wrap(t, T);
        run(-Math.cos(a)); show(light, 0.15 + 0.85 * now * now);
        swipes.forEach(function (el, i) {
          var q = p.rows[i], k = ease((u - i * EACH) / 0.6), pad = q[3] * 0.45;
          el.setAttribute('d', seg(q[0] + pad, q[1], q[0] + pad + Math.max(1, (q[2] - pad * 2) * k), q[1]));
          show(el, k ? (u < (i + 1) * EACH ? 0.85 : 0.85 - (u - (i + 1) * EACH) / 0.4) : 0);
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
    try { [oneSketch, tailSketch, divideSketch, whichSketch, cancelSketch, siteSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ---------- */
  var POINTS = [
    RLC, // all three hands on one clock
    RL,  // the tip to tail triangle
    RL,  // the same circuit read as ohms
    RC,  // the triangle that points down: current leads
    RLC, // VC longer than the supply hand
    RL   // ballast and lamp as series RL
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('AC-04 preset point must be 1 to ' + POINTS.length);
    return { kind: q.kind, res: q.res, xl: q.xl || 40, xc: q.xc || 50, phase: 0, playing: true }; // an unused reactance keeps the lesson's first setting
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['ac-04'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
