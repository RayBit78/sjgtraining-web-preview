/* ENG-EMT-001 · Studio v1 rollout · boards/ac-03.js · LESSON-AC-03
   Pure R, L and C in AC circuits. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['ac-03'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. Supply comes from ECD.course.countries.AU.
   Voltage and current colours match labs/ac-03.js. The 240 V syllabus figures are kept as labelled site examples. Ideal parts, teaching sketches only. */
(function () {
  'use strict';

  /* ---------- marker colours for a white board ---------- */
  var INK = '#1b1d22', GREY = '#6c747e', BLUE = '#23559e', GREEN = '#1f8449', CORAL = '#d2452f', COPPER = '#bd6a26', TEAL = '#0a6a80';
  var V_INK = '#5a3a9c', I_INK = '#a94b12'; // voltage and current, as in the 3D bench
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

  /* ---------- lesson numbers. Same relations as labs/ac-03.js. lead is in degrees: + means current leads voltage ---------- */
  var OHMS = 24, HENRY = 0.25, MICRO = 40, LEAD = { R: 0, L: -90, C: 90 }, NAME = { R: 'Resistor', L: 'Inductor', C: 'Capacitor' };
  function xl(f) { return 2 * Math.PI * f * HENRY; }
  function xc(f) { return 1e6 / (2 * Math.PI * f * MICRO); }
  function ohms(kind, f) { return kind === 'R' ? OHMS : kind === 'L' ? xl(f) : xc(f); }
  function sin(deg) { return Math.sin(deg * RAD); }

  /* ---------- 1 to 3. one part on the supply, with its two waves ---------- */
  // Source on the left, part on the right. Clockwise current is positive.
  function circuit(p, kind, x, y, w, h, size, lines) {
    var m = y + h / 2, L = 104, end = kind === 'C' ? 8 : L / 2, s = 34;
    p.wire([[x, m - s], [x, y], [x + w, y], [x + w, m - end]]);
    p.wire([[x + w, m + end], [x + w, y + h], [x, y + h], [x, m + s]]);
    p.source(x, m, s);
    p.part('body', function () { p.symbol(kind, x + w, m, kind === 'C' ? 124 : L, true, kind === 'C' ? BLUE : kind === 'L' ? COPPER : INK); });
    if (kind === 'C') {
      p.part('signs', function () { p.text('+', x + w + 56, m - 22, 34, { color: CORAL, bold: true }); p.text('\u2212', x + w + 56, m + 50, 34, { color: BLUE, bold: true }); });
      p.plates = { x: x + w + 56, top: m - 22, low: m + 50 };
    }
    p.part('flow', function () { p.arrow([[x + w * 0.3, y - 22], [x + w * 0.7, y - 22]], I_INK, 6, 17); });
    p.text('I', x + w * 0.3 - 36, y - 10, size, { color: I_INK, bold: true });
    lines.forEach(function (s, i) { p.text(s, x + 54, m + size * (0.35 + (i - (lines.length - 1) / 2) * 1.45), size, i ? null : { bold: true }); });
    p.loop = { x: x, y: y, w: w, h: h, m: m, s: s, end: end, mid: x + w * 0.5, L: L,
      runs: kind === 'C' ? [[[x, m - s], [x, y], [x + w, y], [x + w, m - end]], [[x + w, m + end], [x + w, y + h], [x, y + h], [x, m + s]]] : [[[x, m - s], [x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, m + s]]] };
  }
  // One full cycle of voltage and current. The bracket spans the two peaks.
  function waves(p, kind, x, y, w, av, ai, size, hz) {
    var lead = LEAD[kind], ms = 1000 / hz, X = function (deg) { return x + w * deg / 360; }, i, low = y + av + size * 2.45;
    function wave(amp, shift, color, width) { var pts = []; for (i = 0; i <= 24; i++) pts.push([X(i * 15), y - amp * sin(i * 15 + shift)]); p.path(pts, color, width); }
    p.line(x, y - av - 12, x, y + av + 12, INK, 5);
    p.line(x, y, x + w, y, GREY, 3);
    p.part('vWave', function () { wave(av, 0, V_INK, 6); });
    p.part('iWave', function () { wave(ai, lead, I_INK, 6); });
    p.text('V', X(270), y + av + size + 11, size, { color: V_INK, bold: true, align: 'centre' });
    if (lead < 0) p.text('I', X(180) + 26, y - ai - 6, size, { color: I_INK, bold: true });
    else p.text('I', X(lead ? 180 : 270), y + ai + (lead ? size + 10 : -14), size, { color: I_INK, bold: true, align: 'centre' });
    for (i = 0; i <= 4; i += 2) { p.line(X(i * 90), y - 7, X(i * 90), y + 7, INK, 4); p.text(num(ms * i / 4, 1) + (i ? ' ms' : ''), X(i * 90), low, 23, { align: 'centre' }); }
    p.part('gap', function () {
      var top = y - av - 24, to = X(90 - lead);
      if (lead) {
        p.arrow([[X(90), top], [to, top]], GREEN, 5, 15);
        p.line(X(90), top - 11, X(90), top + 11, GREEN, 5);
        p.line(to, top + 10, to, y - ai - 5, GREEN, 3);
        p.text('90\u00b0 = ' + num(ms / 4, 1) + ' ms', (X(90) + to) / 2 + (lead > 0 ? 20 : 0), top - 18, size, { align: 'centre', color: GREEN, bold: true });
      } else p.text('Peaks together', X(90), top + 8, size, { align: 'centre', color: GREEN, bold: true });
    });
    p.wave = { x: x, y: y, w: w, av: av, ai: ai, lead: lead };
  }
  function resistor(p, tall) {
    var s = supply(), about = [num(s.volts) + ' V', num(s.hertz) + ' Hz'], say = 'I = V \u00f7 R', sum = '= ' + num(s.volts) + ' \u00f7 ' + OHMS + ' = ' + num(s.volts / OHMS) + ' A';
    if (tall) {
      p.title(['Resistor: current', 'keeps in step'], 34, 62, 42, I_INK);
      circuit(p, 'R', 76, 200, 250, 170, 27, about);
      p.text('R = ' + OHMS + ' \u03a9', 366, 262, 30, { bold: true });
      p.text('V pushes', 366, 306, 25); p.text('I follows at once', 366, 340, 25);
      waves(p, 'R', 60, 496, 480, 66, 42, 26, s.hertz);
      p.text(say, 40, 670, 34, { bold: true, swipe: HI.yellow }); p.text(sum, 266, 668, 28);
      p.text(num(s.volts) + '/' + num(s.line) + ' V nominal at ' + num(s.hertz) + ' Hz', 300, 712, 24, { align: 'centre' });
      p.text(siteNote(s), 300, 746, 23, { align: 'centre' });
      standards(p, 20, 784, 306);
      return;
    }
    p.title(['Resistor: current keeps in step'], 50, 74, 46, I_INK);
    circuit(p, 'R', 90, 168, 290, 220, 30, about);
    p.text('R = ' + OHMS + ' \u03a9', 420, 288, 30, { bold: true });
    waves(p, 'R', 620, 250, 520, 88, 56, 28, s.hertz);
    p.text(say, 60, 468, 38, { bold: true, swipe: HI.yellow }); p.text(sum, 310, 466, 32);
    p.text('Heights not to scale', 880, 446, 23, { align: 'centre' });
    p.text(num(s.volts) + '/' + num(s.line) + ' V nominal at ' + num(s.hertz) + ' Hz', 50, 530, 25);
    p.text(siteNote(s), 540, 530, 25);
    standards(p, 50, 576, 490);
  }
  function inductor(p, tall) {
    var s = supply(), about = [num(s.volts) + ' V', num(s.hertz) + ' Hz'];
    if (tall) {
      p.title(['Inductor: current', 'comes late'], 34, 62, 42, COPPER);
      circuit(p, 'L', 76, 200, 230, 170, 27, about);
      p.text('L = ' + HENRY + ' H', 392, 240, 28, { bold: true });
      p.text('Field', 412, 300, 26, { color: TEAL, bold: true });
      p.text('Back-EMF', 412, 344, 26); p.text('fights change', 392, 378, 26);
      waves(p, 'L', 60, 520, 480, 66, 42, 26, s.hertz);
      p.text('I lags V by 90\u00b0', 300, 706, 40, { align: 'centre', bold: true, swipe: HI.yellow });
      p.text('A quarter cycle behind', 300, 752, 27, { align: 'centre' });
      p.text('Ideal coil. Heights not to scale', 300, 786, 23, { align: 'centre' });
      return;
    }
    p.title(['Inductor: current comes late'], 50, 74, 46, COPPER);
    circuit(p, 'L', 90, 168, 270, 220, 30, about);
    p.text('L = ' + HENRY + ' H', 440, 226, 29, { bold: true });
    p.text('Field', 466, 288, 27, { color: TEAL, bold: true });
    waves(p, 'L', 640, 270, 500, 88, 56, 28, s.hertz);
    p.text('Back-EMF fights every change', 60, 466, 31); p.text('so the current builds up late', 60, 510, 31);
    p.text('I lags V by 90\u00b0', 890, 500, 44, { align: 'centre', bold: true, swipe: HI.yellow });
    p.text('Ideal coil. Heights not to scale', 60, 570, 25);
    p.text('A quarter cycle behind', 890, 566, 28, { align: 'centre' });
  }
  function capacitor(p, tall) {
    var s = supply(), about = [num(s.volts) + ' V', num(s.hertz) + ' Hz'];
    if (tall) {
      p.title(['Capacitor: current', 'goes first'], 34, 62, 42, BLUE);
      circuit(p, 'C', 76, 200, 230, 170, 27, about);
      p.text('C = ' + MICRO + ' \u00b5F', 392, 222, 28, { bold: true });
      p.text('Charge flows', 414, 272, 25); p.text('then V builds', 414, 306, 25);
      p.text('No charge', 396, 364, 23); p.text('crosses the gap', 366, 394, 23);
      waves(p, 'C', 60, 520, 480, 66, 42, 26, s.hertz);
      p.text('I leads V by 90\u00b0', 300, 706, 40, { align: 'centre', bold: true, swipe: HI.yellow });
      p.text('A quarter cycle ahead', 300, 752, 27, { align: 'centre' });
      p.text('Ideal part. Heights not to scale', 300, 786, 23, { align: 'centre' });
      return;
    }
    p.title(['Capacitor: current goes first'], 50, 74, 46, BLUE);
    circuit(p, 'C', 90, 168, 270, 220, 30, about);
    p.text('C = ' + MICRO + ' \u00b5F', 402, 206, 29, { bold: true });
    p.text('No charge', 420, 356, 24); p.text('crosses the gap', 390, 388, 24);
    waves(p, 'C', 640, 270, 500, 88, 56, 28, s.hertz);
    p.text('Charge must flow onto the plates', 60, 466, 31); p.text('before their voltage can build', 60, 510, 31);
    p.text('I leads V by 90\u00b0', 890, 500, 44, { align: 'centre', bold: true, swipe: HI.yellow });
    p.text('Ideal part. Heights not to scale', 60, 570, 25);
    p.text('A quarter cycle ahead', 890, 566, 28, { align: 'centre' });
  }

  /* ---------- 4. ohms against frequency, to scale ---------- */
  var F_MAX = 100, X_MAX = 200;
  function graph(p, x, y, w, h, size, hz) { // x, y is the origin
    var X = function (f) { return x + w * f / F_MAX; }, Y = function (v) { return y - h * v / X_MAX; }, pts = [], f;
    p.line(x, y + 4, x, y - h - 14, INK, 5); p.line(x - 4, y, x + w + 14, y, INK, 5);
    [0, 25, 50, 75, 100].forEach(function (f) { p.line(X(f), y - 6, X(f), y + 7, INK, 4); p.text(String(f), X(f), y + 36, 23, { align: 'centre' }); });
    [100, 200].forEach(function (v) { p.line(x - 7, Y(v), x + 7, Y(v), INK, 4); p.text(String(v), x - 14, Y(v) + 9, 23, { align: 'right' }); });
    p.text('\u03a9', x - 18, Y(150) + 10, 27, { align: 'right', bold: true });
    p.text('Frequency (Hz)', x + w / 2, y + 74, 24, { align: 'centre' });
    p.line(X(0), Y(OHMS), X(100), Y(OHMS), INK, 5);
    p.line(X(0), Y(0), X(100), Y(xl(100)), COPPER, 6);
    for (f = 20; f <= 100; f += 5) pts.push([X(f), Y(xc(f))]);
    p.path(pts, BLUE, 6);
    p.text('X_L', X(84), Y(xl(84)) - 16, size, { align: 'right', color: COPPER, bold: true });
    p.text('X_C', X(31), Y(xc(29)) - 6, size, { color: BLUE, bold: true });
    p.text('R', X(3), Y(OHMS) - 12, size, { bold: true });
    p.part('mark', function () { for (var i = 0; i < 5; i++) p.line(X(hz), Y(6 + i * 17), X(hz), Y(14 + i * 17), GREEN, 4); });
    p.plot = { X: X, Y: Y, x: x, y: y };
  }
  function reactance(p, tall) {
    var s = supply(), f = s.hertz, l = 'X_L = ' + num(xl(f), 1) + ' \u03a9', c = 'X_C = ' + num(xc(f), 1) + ' \u03a9';
    if (tall) {
      p.title(['Reactance changes', 'with frequency'], 34, 62, 42, GREEN);
      graph(p, 82, 416, 480, 250, 30, f);
      p.text('X_L = 2\u03c0fL', 34, 556, 36, { bold: true, swipe: '#ffd9b8' });
      p.fraction('X_C =', '1', '2\u03c0fC', 318, 544, 33, HI.blue);
      p.text('f up: X_L goes up', 34, 632, 26); p.text('f up: X_C goes down', 312, 632, 25);
      p.part('at', function () { p.text('f = ' + num(f) + ' Hz', 34, 686, 28, { bold: true, color: GREEN }); });
      p.part('values', function () { p.text(l, 34, 730, 28, { color: COPPER }); p.text(c, 318, 730, 28, { color: BLUE }); });
      p.live = [[34, 686, 28], [34, 730, 28], [318, 730, 28]];
      p.text('R stays ' + OHMS + ' \u03a9', 318, 686, 28);
      p.text(HENRY + ' H and ' + MICRO + ' \u00b5F, ideal parts', 300, 780, 24, { align: 'centre' });
      return;
    }
    p.title(['Reactance changes with frequency'], 50, 74, 46, GREEN);
    graph(p, 110, 484, 520, 330, 32, f);
    p.text('X_L = 2\u03c0fL', 720, 180, 42, { bold: true, swipe: '#ffd9b8' }); p.text('f up: X_L up', 976, 176, 28);
    p.fraction('X_C =', '1', '2\u03c0fC', 720, 276, 40, HI.blue); p.text('f up: X_C down', 966, 288, 28);
    p.part('at', function () { p.text('f = ' + num(f) + ' Hz', 720, 398, 33, { bold: true, color: GREEN }); });
    p.part('values', function () { p.text(l, 720, 450, 33, { color: COPPER }); p.text(c, 720, 502, 33, { color: BLUE }); });
    p.live = [[720, 398, 33], [720, 450, 33], [720, 502, 33]];
    p.text('R = ' + OHMS + ' \u03a9', 990, 450, 30); p.text('at any f', 990, 494, 26);
    p.text(HENRY + ' H and ' + MICRO + ' \u00b5F, ideal parts', 720, 566, 26);
  }

  /* ---------- 5. motor winding against power factor capacitor ---------- */
  function opposite(p, cx, cy, V, I, size, hz) {
    p.path(round(cx, cy, V, V, 0, 6.28, 0), '#dfe4ea', 3);
    p.phasor('pV', cx, cy, V, 0, V_INK, 7);
    p.phasor('pL', cx, cy, 0, I, COPPER, 7);
    p.phasor('pC', cx, cy, 0, -I * xl(hz) / xc(hz), BLUE, 7);
    p.oval(cx, cy, 6, 6, INK, 4, STEEL2);
    p.turn = { cx: cx, cy: cy, V: V, L: I, C: I * xl(hz) / xc(hz), size: size };
    p.part('nV', function () { p.text('V', cx + V + 8, cy + size * 0.5, size, { color: V_INK, bold: true }); });
    p.part('nL', function () { p.text('I_L', cx, cy + I + size + 14, size, { color: COPPER, bold: true, align: 'centre' }); });
    p.part('nC', function () { p.text('I_C', cx, cy - p.turn.C - 18, size, { color: BLUE, bold: true, align: 'centre' }); });
  }
  function pair(p, x, y, w, amp, size, hz) {
    var i, a = [], b = [], X = function (d) { return x + w * d / 360; }, k = xl(hz) / xc(hz);
    p.line(x, y - amp - 10, x, y + amp + 10, INK, 5); p.line(x, y, x + w, y, GREY, 3);
    for (i = 0; i <= 24; i++) { a.push([X(i * 15), y - amp * sin(i * 15 - 90)]); b.push([X(i * 15), y - amp * k * sin(i * 15 + 90)]); }
    p.path(a, COPPER, 6); p.path(b, BLUE, 6);
    p.text('I_L', X(180), y - amp - 12, size, { color: COPPER, bold: true, align: 'centre' });
    p.text('I_C', X(180), y + amp + size + 6, size, { color: BLUE, bold: true, align: 'centre' });
    p.wave = { x: x, y: y, w: w, amp: amp, k: k };
  }
  function job(p, tall) {
    var s = supply();
    if (tall) {
      p.title(['Motor winding meets', 'capacitor'], 34, 62, 40, CORAL);
      opposite(p, 170, 312, 116, 92, 27, s.hertz);
      p.text('Motor winding', 330, 196, 25, { swipe: '#ffd9b8' }); p.text('I_L lags', 330, 234, 27);
      p.text('PF capacitor', 330, 290, 25, { swipe: HI.blue }); p.text('I_C leads', 330, 328, 27);
      p.text('Phasors turn', 330, 388, 24); p.text('anticlockwise', 330, 420, 24);
      pair(p, 60, 532, 480, 44, 26, s.hertz);
      p.text('Same supply, opposite push', 300, 654, 28, { align: 'centre', bold: true });
      p.text('Real winding has R: lags less than 90\u00b0', 300, 694, 24, { align: 'centre' });
      p.text('Isolate, lock off, prove isolated', 300, 738, 25, { align: 'centre', color: CORAL });
      p.text('Discharge by site procedure first', 300, 776, 25, { align: 'centre', color: CORAL });
      return;
    }
    p.title(['Motor winding meets capacitor'], 50, 74, 46, CORAL);
    opposite(p, 236, 336, 174, 138, 32, s.hertz);
    p.text('Phasors turn anticlockwise', 60, 570, 25);
    p.text('Motor winding', 560, 152, 28, { swipe: '#ffd9b8' }); p.text('I_L lags', 560, 196, 30);
    p.text('PF capacitor', 560, 268, 28, { swipe: HI.blue }); p.text('I_C leads', 560, 312, 30);
    pair(p, 820, 226, 320, 68, 28, s.hertz);
    p.text('Same supply, opposite push', 540, 392, 34, { bold: true });
    p.text('A real winding has some R: it lags by less than 90\u00b0', 540, 442, 24);
    p.text('Isolate, lock off, prove isolated', 540, 506, 28, { color: CORAL });
    p.text('A capacitor can hold charge. Discharge it', 540, 546, 26, { color: CORAL });
    p.text('by the workplace procedure before you touch it', 540, 582, 25, { color: CORAL });
  }

  /* ---------- 6. nominal answers beside the site example ---------- */
  function worked(p, tall) {
    var s = supply(), f = s.hertz, rows = ['L', 'C', 'R'], cols, ys, size, top, part;
    var sums = ['X_L = 2\u03c0 \u00d7 ' + num(f) + ' \u00d7 ' + HENRY + ' = ' + num(xl(f), 1) + ' \u03a9', 'X_C = 1 \u00f7 (2\u03c0 \u00d7 ' + num(f) + ' \u00d7 ' + MICRO + ' \u00d7 10^\u2212^6) = ' + num(xc(f), 1) + ' \u03a9'];
    p.dials = []; p.rows = [];
    function steps(x, y, gap, size) { sums.forEach(function (t, i) { p.part('sum' + i, function () { p.text(t, x, y + gap * i, size); }); p.rows.push([x - 6, y + gap * i - size * 0.4, measure(t, size) + 12, size * 1.2]); }); }
    if (tall) {
      p.title(['Worked example'], 34, 62, 44, GREEN);
      steps(34, 142, 48, 25);
      p.text('Current I = V \u00f7 ohms', 34, 246, 29, { bold: true });
      cols = [34, 206, 330, 452]; top = 312; ys = [404, 496, 588]; size = 27; part = 540;
      p.text('Ohms', cols[1], top, 24, { align: 'centre', bold: true });
      p.text(num(s.volts) + ' V', cols[2], top, 26, { align: 'centre', bold: true }); p.text('nominal', cols[2], top + 32, 23, { align: 'centre' });
      p.text(num(s.site) + ' V', cols[3], top, 26, { align: 'centre', bold: true }); p.text('site', cols[3], top + 32, 23, { align: 'centre' });
      p.line(30, top + 46, 572, top + 45, INK, 4);
    } else {
      p.title(['Worked example: three parts, one supply'], 50, 74, 44, GREEN);
      steps(50, 150, 52, 30);
      p.text('I = V \u00f7 ohms', 850, 176, 36, { bold: true, swipe: HI.yellow });
      cols = [60, 380, 566, 776]; top = 276; ys = [352, 422, 492]; size = 32; part = 1120;
      p.text('Ohms', cols[1], top, 27, { align: 'centre', bold: true });
      p.text(num(s.volts) + ' V nominal', cols[2], top, 26, { align: 'centre', bold: true });
      p.text(num(s.site) + ' V site', cols[3], top, 26, { align: 'centre', bold: true });
      p.line(50, top + 20, 1150, top + 19, INK, 4);
    }
    rows.forEach(function (k, i) {
      var y = ys[i], z = ohms(k, f), hue = k === 'L' ? COPPER : k === 'C' ? BLUE : INK, r = tall ? 24 : 27, cy = y - size * 0.4, n = LEAD[k];
      var how = n ? 'I ' + (n < 0 ? 'lags' : 'leads') + ' 90\u00b0' : 'I in step';
      p.part('row' + i, function () {
        var val = k === 'L' ? HENRY + ' H' : k === 'C' ? MICRO + ' \u00b5F' : OHMS + ' \u03a9';
        if (tall) { p.text(k + ' ' + val, cols[0], y, 25, { color: hue, bold: true }); p.text(how, cols[0], y + 32, 23); }
        else { p.text(NAME[k], cols[0], y, 28, { color: hue, bold: true }); p.text(val, 226, y, 24); p.text(how, 910, y, 27); }
        p.text(num(z, 1), cols[1], y, size, { align: 'centre' });
        p.text(num(s.volts / z) + ' A', cols[2], y, size, { align: 'centre', bold: true });
        p.text(num(s.site / z) + ' A', cols[3], y, size, { align: 'centre' });
      });
      p.rows.push(tall ? [28, y + 4, 480, 62] : [52, cy, 1028, size * 1.5]);
      p.oval(part, cy, r, r, INK, 3, '#fbfcfe');
      p.phasor('dv' + i, part, cy, r * 0.86, 0, V_INK, 4);
      p.phasor('di' + i, part, cy, r * 0.68 * Math.cos(n * RAD), -r * 0.68 * sin(n), I_INK, 5);
      p.dials.push([part, cy]);
    });
    if (tall) {
      p.text('Dials: V long, I short', 300, 664, 24, { align: 'centre' });
      p.text('More volts, more current. Same timing', 300, 704, 25, { align: 'centre', bold: true });
      p.text(num(s.site) + ' V is a site example', 300, 744, 24, { align: 'centre' });
      p.text('Ideal parts, teaching example only', 300, 780, 23, { align: 'centre' });
      return;
    }
    p.text('More volts, more current. Same timing', 60, 550, 28, { bold: true });
    p.text('Dials: V long, I short', 836, 550, 25);
    p.text(num(s.site) + ' V column is a site example. Ideal parts, teaching only', 60, 586, 24);
  }

  /* ---------- lesson list. Descriptions use the same live supply figures as the drawing ---------- */
  var BOARDS = [
    { draw: resistor, title: 'Resistor: Current Keeps in Step', about: function (s) { return 'A ' + OHMS + ' ohm resistor on a ' + num(s.volts) + ' volt, ' + num(s.hertz) + ' hertz supply, with one cycle of voltage and current. Both waves cross zero together and peak together, so the current is in phase. I equals V divided by R: ' + num(s.volts) + ' divided by ' + OHMS + ' is ' + num(s.volts / OHMS) + ' amps. Wave heights are not to scale. The Australian nominal supply is ' + num(s.volts) + '/' + num(s.line) + ' V at ' + num(s.hertz) + ' Hz. ' + siteNote(s) + ' Standard: AS/NZS reference TBC. Standard: IEC reference TBC.'; } },
    { draw: inductor, title: 'Inductor: Current Comes Late', about: function (s) { return 'A ' + HENRY + ' henry ideal inductor on ' + num(s.volts) + ' volts, ' + num(s.hertz) + ' hertz. Back-EMF opposes every change in current. The current peaks a quarter cycle after the voltage, which is ' + num(250 / s.hertz, 1) + ' milliseconds. The current lags the voltage by 90 degrees. In the moving sketch the magnetic field is strongest when the current is at its peak. Wave heights are not to scale.'; } },
    { draw: capacitor, title: 'Capacitor: Current Goes First', about: function (s) { return 'A ' + MICRO + ' microfarad ideal capacitor on ' + num(s.volts) + ' volts, ' + num(s.hertz) + ' hertz. Charge must flow onto the plates before their voltage can build. The current peaks a quarter cycle before the voltage, which is ' + num(250 / s.hertz, 1) + ' milliseconds. The current leads the voltage by 90 degrees. Charge shuffles back and forth in the wires but none crosses the gap. Wave heights are not to scale.'; } },
    { draw: reactance, title: 'Reactance Changes with Frequency', about: function (s) { return 'Ohms against frequency from 0 to 100 hertz, to scale. Inductive reactance X L equals 2 pi f L and climbs in a straight line. Capacitive reactance X C equals 1 divided by 2 pi f C and falls in a curve. An ideal ' + OHMS + ' ohm resistor stays flat. For ' + HENRY + ' henry and ' + MICRO + ' microfarads at ' + num(s.hertz) + ' hertz, X L is ' + num(xl(s.hertz), 1) + ' ohms and X C is ' + num(xc(s.hertz), 1) + ' ohms.'; } },
    { draw: job, title: 'Motor Winding Meets Capacitor', about: function () { return 'Phasors that turn anticlockwise. Voltage points right. Motor winding current I L points down, behind the voltage. Power factor capacitor current I C points up, ahead of the voltage. The two current waves are opposite at every moment. A real winding has some resistance, so its current lags by less than 90 degrees. On the job, isolate, lock off and prove it is isolated. A capacitor can hold charge, so discharge it by the workplace procedure before touching it.'; } },
    { draw: worked, title: 'Worked Example: Reactance and Current', about: function (s) { var f = s.hertz; return 'X L is 2 pi times ' + num(f) + ' times ' + HENRY + ', which is ' + num(xl(f), 1) + ' ohms. X C is 1 divided by 2 pi times ' + num(f) + ' times ' + MICRO + ' millionths, which is ' + num(xc(f), 1) + ' ohms. Current is voltage divided by ohms. ' + ['L', 'C', 'R'].map(function (k) { return NAME[k] + ': ' + num(s.volts / ohms(k, f)) + ' amps at ' + num(s.volts) + ' volts nominal, or ' + num(s.site / ohms(k, f)) + ' amps in the ' + num(s.site) + ' volt site example, ' + (LEAD[k] ? (LEAD[k] < 0 ? 'lagging' : 'leading') + ' by 90 degrees' : 'in phase') + '.'; }).join(' ') + ' Ideal parts. Illustrative teaching example only.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('AC-03 board index must be 0 to ' + (BOARDS.length - 1));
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


    /* ---------- 1 to 3. one time cursor on both waves, and the same moment in the circuit ---------- */
    var TURN = 72; // degrees a second. One cycle takes five seconds on the board
    function partSketch(kind) {
      var c = p.loop, w = p.wave, lead = LEAD[kind], behind = under('body'), g = top(), i;
      var glow = kind === 'R' ? path(after('body'), seg(c.x + c.w, c.m - c.L * 0.33, c.x + c.w, c.m + c.L * 0.33), '#ff8a3c', 28) : null, rings = [];
      if (kind === 'L') for (i = 0; i < 3; i++) [-1, 1].forEach(function (side) {
        var a = 14 + i * 9, b = 40 + i * 13;
        rings.push(path(behind, curve(round(c.x + c.w + side * (a + 6), c.m, a, b, 0, TAU, 0)), TEAL, 3.5));
      });
      var runs = c.runs.map(function (pts) { return charges(g, pts, kind === 'C' ? 6 : 13, 20); });
      var beam = path(g, seg(0, w.y - w.av - 6, 0, w.y + w.av + 6), INK, 2.5), dv = dot(g, 9, V_INK), di = dot(g, 9, I_INK), signs = null;
      if (kind === 'C') {
        hide('signs');
        signs = ['+', '\u2212'].map(function (q, n) {
          var face = group(g), up = q === '+' ? CORAL : BLUE, down = q === '+' ? BLUE : CORAL, a = group(face), b = group(face), z = p.plates, y = n ? z.low : z.top;
          live(a, z.x, y, 34, { color: up, bold: true })(q); live(b, z.x, y, 34, { color: down, bold: true })(n ? '+' : '\u2212');
          return [a, b];
        });
      }
      frames.push(function (t) {
        var deg = wrap(t * TURN, 360), v = sin(deg), now = sin(deg + lead), x = w.x + w.w * deg / 360;
        place(beam, x, 0); place(dv, x, w.y - w.av * v); place(di, x, w.y - w.ai * now);
        runs.forEach(function (at) { at(-Math.cos((deg + lead) * RAD)); }); // the shift is the build-up of the current
        stretch('flow', c.mid, now);
        if (glow) show(glow, now * now * 0.85);
        rings.forEach(function (el) { show(el, Math.abs(now)); });
        if (signs) signs.forEach(function (q) { show(q[0], v * 1.4); show(q[1], -v * 1.4); });
        var from = Math.min(90, 90 - lead), span = lead ? 90 : 0; // light the bracket while the cursor is between the peaks
        fade('gap', 0.4 + 0.6 * clamp(1 - Math.max(from - deg, deg - from - span, 0) / 20));
      });
    }

    /* ---------- 4. sweep the frequency and read all three lines ---------- */
    function sweepSketch() {
      var q = p.plot, hz = supply().hertz, g = top(), T = 14;
      hide('mark'); hide('at'); hide('values');
      var beam = path(under('mark'), 'M0 0', GREEN, 4), dots = [INK, COPPER, BLUE].map(function (c) { return dot(g, 10, c); });
      var say = p.live.map(function (a, i) { return live(g, a[0], a[1], a[2], { color: [GREEN, COPPER, BLUE][i], bold: !i }); });
      function at(t) { t = wrap(t, T); return hz + (100 - hz) * (ease(t / 3) - ease((t - 4) / 3)) - (hz - 25) * (ease((t - 7.5) / 2.5) - ease((t - 11) / 2.5)); }
      frames.push(function (t) {
        var f = at(t), v = [OHMS, xl(f), xc(f)], shown = Math.round(f);
        beam.setAttribute('d', seg(q.X(f), q.y - 4, q.X(f), q.Y(Math.max(v[1], v[2]))));
        dots.forEach(function (el, i) { place(el, q.X(f), q.Y(v[i])); });
        say[0]('f = ' + shown + ' Hz'); say[1]('X_L = ' + num(xl(shown), 1) + ' \u03a9'); say[2]('X_C = ' + num(xc(shown), 1) + ' \u03a9');
      });
    }

    /* ---------- 5. the phasors turn anticlockwise while the cursor reads both waves ---------- */
    function oppositeSketch() {
      var q = p.turn, w = p.wave, g = top(), beam = path(g, seg(0, w.y - w.amp - 8, 0, w.y + w.amp + 8), INK, 2.5), a = dot(g, 9, COPPER), b = dot(g, 9, BLUE);
      frames.push(function (t) {
        var deg = wrap(t * 50, 360), x = w.x + w.w * deg / 360;
        [['pV', 'nV', q.V + 22, 0], ['pL', 'nL', q.L + 28, -90], ['pC', 'nC', q.C + 28, 90]].forEach(function (e, i) {
          turn(e[0], -deg, q.cx, q.cy);
          var r0 = e[3] * RAD, r1 = (e[3] + deg) * RAD;
          slide(e[1], e[2] * (Math.cos(r1) - Math.cos(r0)), -e[2] * (Math.sin(r1) - Math.sin(r0)));
        });
        place(beam, x, 0); place(a, x, w.y - w.amp * sin(deg - 90)); place(b, x, w.y - w.amp * w.k * sin(deg + 90));
      });
    }

    /* ---------- 6. read the sums in order while every dial turns at the same rate ---------- */
    function workedSketch() {
      var EACH = 2.6, T = EACH * 5 + 0.8, names = ['sum0', 'sum1', 'row0', 'row1', 'row2'], order = [0, 1, 2, 3, 4];
      var swipes = order.map(function (n) { return path(under(names[n]), 'M0 0', n < 2 ? HI.green : HI.yellow, p.rows[n][3] * 0.9); });
      frames.push(function (t) {
        var u = wrap(t, T), deg = wrap(t * TURN, 360);
        p.dials.forEach(function (d, i) { turn('dv' + i, -deg, d[0], d[1]); turn('di' + i, -deg, d[0], d[1]); });
        swipes.forEach(function (el, i) {
          var q = p.rows[i], k = ease((u - i * EACH) / 0.8), pad = q[3] * 0.45;
          el.setAttribute('d', seg(q[0] + pad, q[1], q[0] + pad + Math.max(1, (q[2] - pad * 2) * k), q[1]));
          show(el, k ? (u < (i + 1) * EACH ? 0.8 : 0.8 - (u - (i + 1) * EACH) / 0.5) : 0);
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
    try { [function () { partSketch('R'); }, function () { partSketch('L'); }, function () { partSketch('C'); }, sweepSketch, oppositeSketch, workedSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ---------- */
  var POINTS = [
    { comp: 'R' }, { comp: 'L' }, { comp: 'C' },
    { comp: 'L' },            // opens at the supply frequency, matching the still board
    { comp: 'C' },            // the power factor capacitor beside the winding
    { comp: 'L' }             // the first line of the worked example
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('AC-03 preset point must be 1 to ' + POINTS.length);
    return { comp: q.comp, freq: supply().hertz, ohms: OHMS, henry: HENRY, micro: MICRO, phase: 0, playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['ac-03'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
