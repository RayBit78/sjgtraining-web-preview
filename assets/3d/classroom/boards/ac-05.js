/* ENG-EMT-001 · Studio v1 rollout · boards/ac-05.js · LESSON-AC-05
   Parallel and series-parallel RLC circuits. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['ac-05'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet, pen and sketch harness are local copies of the shared ones in boards/mch-02.js.
   Needs shell/course.js for the supply values. Points 1 and 4 use the nominal supply, as the live 2D and 3D views do. Points 3, 5 and 6 are the checked syllabus examples, marked as site voltage.
   Same relations as labs/ac-05.js, with resistance and reactance triangles only. Ideal parts. Teaching sketches, not design data. */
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

  /* ---------- additions for this lesson ---------- */
  GLYPH['\u03a9'] = [70, '3,98 24,97! 10,72 5,38 17,8 36,0 55,8 66,38 61,72 47,97! 68,98'];
  GLYPH['\u00b2'] = [34, '4,12 14,0 26,4 26,18 4,44! 30,43'];
  GLYPH['\u207b'] = [26, '3,24 24,23'];
  GLYPH['\u00b9'] = [22, '3,12 13,0! 13,46'];
  GLYPH['\u03c6'] = [60, '22,42 6,54 5,82 24,98 46,92 55,70 46,46 34,46 28,64 26,134'];
  GLYPH['\u00b5'] = [54, '9,41 8,80 4,134|8,78 16,97 31,94 44,72|45,41 44,84 52,98'];
  var RAD = Math.PI / 180;
  // Mains values come only from the one country profile in shell/course.js. No voltage is repeated here.
  function supply() {
    var ecd = typeof window !== 'undefined' && window.ECD, au = ecd && ecd.course && ecd.course.countries && ecd.course.countries.AU;
    if (!au) throw new Error('Load shell/course.js before drawing this board');
    return { volts: au.phaseVolts, line: au.lineVolts, site: au.sitePhaseVolts, siteLine: au.siteLineVolts, hz: au.hertz };
  }
  function nominal(s) { return s.volts + '/' + s.line + ' V nominal at ' + s.hz + ' Hz'; }
  function onSite(s) { return s.site + '/' + s.siteLine + ' V still very standard on site'; }
  function num(v, places) { return String(Number(v.toFixed(places === undefined ? 2 : places)) + 0).replace('-', '\u2212'); }
  // A written step the moving sketch can highlight.
  function step(p, i, s, x, y, size, o) {
    p.part('step' + i, function () { p.text(s, x, y, size, o); });
    (p.steps || (p.steps = []))[i] = { x: x - 18, y: y - size * 0.35, w: measure(s, size) + 34, h: size * 1.35 };
  }
  // Circuit symbols, centred on x, y. half is half the length along the wire. flat lays the symbol on its side.
  pen.symbol = function (kind, x, y, half, flat, color) {
    function at(u, v, sharp) { return flat ? [x + u, y - v, sharp] : [x + v, y + u, sharp]; }
    var i, j, pts;
    if (kind === 'R') return flat ? this.box(x - half, y - 14, half * 2, 28, color, 5, PAPER, 3) : this.box(x - 14, y - half, 28, half * 2, color, 5, PAPER, 3);
    if (kind === 'L') {
      pts = [at(-half, 0, true)];
      for (i = 0; i < 4; i++) for (j = 1; j <= 4; j++) pts.push(at(-half + half * (i + (1 - Math.cos(j * Math.PI / 4)) / 2) / 2, 20 * Math.sin(j * Math.PI / 4), j === 4));
      return this.path(pts, color, 5);
    }
    [-1, 1].forEach(function (s) {
      var a = at(s * half, 0), b = at(s * 7, 0), c = at(s * 7, -20), d = at(s * 7, 20);
      this.line(a[0], a[1], b[0], b[1], color, 5); this.line(c[0], c[1], d[0], d[1], color, 6);
    }, this);
    return this;
  };
  pen.source = function (x, y, rad, color) {
    this.oval(x, y, rad, rad, INK, 5, PAPER);
    return this.path([[x - rad * 0.6, y], [x - rad * 0.3, y - rad * 0.4], [x, y], [x + rad * 0.3, y + rad * 0.4], [x + rad * 0.6, y]], color, 4);
  };
  pen.wire = function (pts) { return this.path(pts.map(function (q) { return [q[0], q[1], true]; }), INK, 4); };

  /* ---------- lesson colours and numbers ---------- */
  var VOLT = '#7a48c2', RES = '#c4551a', IND = BLUE, CAP = GREEN, PALE = { V: '#dccdf5', R: '#ffd3a6', L: HI.blue, C: HI.green };
  var OHMS = { R: 40, L: 30, C: 60 }, MIX = { r1: 20, x1: 15, r2: 50, x2: 40 };
  function branches(v, noCap) {
    var a = { R: v / OHMS.R, L: v / OHMS.L, C: noCap ? 0 : v / OHMS.C };
    a.net = a.L - a.C; a.I = Math.hypot(a.R, a.net); a.motor = Math.hypot(a.R, a.L);
    a.lag = Math.atan2(a.net, a.R) / RAD; a.motorLag = Math.atan2(a.L, a.R) / RAD;
    return a;
  }
  // Series R1 and XL1 feeding R2 beside XC2. Full precision is kept until the words are written.
  function stages(v) {
    var m = { root: Math.hypot(MIX.r2, MIX.x2) };
    m.zp = MIX.r2 * MIX.x2 / m.root; m.rp = m.zp * m.zp / MIX.r2; m.xp = m.zp * m.zp / MIX.x2;
    m.r = MIX.r1 + m.rp; m.x = m.xp - MIX.x1; m.z = Math.hypot(m.r, m.x); m.i = v / m.z; m.lead = Math.atan2(m.x, m.r) / RAD;
    m.vp = m.i * m.zp; m.ir = m.vp / MIX.r2; m.ic = m.vp / MIX.x2;
    return m;
  }

  /* ---------- 1. one voltage, three separate currents ---------- */
  function ladder(p, sx, xs, top, foot, size, v, a) {
    var mid = (top + foot) / 2, half = Math.min(46, (foot - top) * 0.24), rad = 30;
    p.wire([[sx, mid - rad], [sx, top], [xs[2], top], [xs[2], mid - half]]); p.wire([[sx, mid + rad], [sx, foot], [xs[2], foot], [xs[2], mid + half]]);
    [0, 1].forEach(function (i) { p.line(xs[i], top, xs[i], mid - half, INK, 4); p.line(xs[i], mid + half, xs[i], foot, INK, 4); });
    p.source(sx, mid, rad, VOLT);
    ['R', 'L', 'C'].forEach(function (k, i) {
      var c = [RES, IND, CAP][i];
      p.symbol(k, xs[i], mid, half, false, c);
      p.text(k === 'R' ? 'R' : 'X_' + k, xs[i] + 30, mid - 6, size, { color: c, bold: true });
      p.text(OHMS[k] + ' \u03a9', xs[i] + 30, mid + size * 1.25, size);
      p.text(num(a[k]) + ' A', xs[i], foot + size * 1.5, size + 2, { align: 'centre', color: c, bold: true });
    });
    p.text(v + ' V across every branch', (sx + xs[2]) / 2 + 14, top - 18, size + 1, { align: 'centre', color: VOLT, bold: true });
    p.ladder = { sx: sx, xs: xs, top: top, foot: foot, mid: mid, half: half, rad: rad, a: a };
  }
  function same(p, tall) {
    var s = supply(), a = branches(s.volts), b = branches(s.site), ohm = ['R', 'L', 'C'].map(function (k) { return 'I_' + k + ' = ' + s.volts + ' \u00f7 ' + OHMS[k] + ' = ' + num(a[k]) + ' A'; });
    var site = 'At ' + s.site + ' V on site: ' + num(b.R) + ', ' + num(b.L) + ' and ' + num(b.C) + ' A';
    if (tall) {
      p.title(['Same voltage,', 'separate currents'], 34, 58, 40, VOLT);
      ladder(p, 72, [190, 326, 462], 202, 392, 25, s.volts, a);
      p.text('Ohm\'s law, one branch at a time', 300, 486, 26, { align: 'centre' });
      ohm.forEach(function (w, i) { step(p, i, w, 110, 536 + i * 46, 29); });
      p.text(site, 300, 686, 25, { align: 'centre' });
      p.text(nominal(s), 300, 721, 22, { align: 'centre' }); p.text(onSite(s), 300, 752, 22, { align: 'centre' });
      p.text('Standard: AS/NZS TBC', 34, 788, 22, { color: GREY }); p.text('Standard: IEC TBC', 330, 788, 22, { color: GREY });
      return;
    }
    p.title(['Same voltage, separate currents'], 50, 74, 46, VOLT);
    ladder(p, 92, [238, 392, 546], 196, 452, 27, s.volts, a);
    p.text('Ohm\'s law, one branch at a time', 690, 172, 27);
    ohm.forEach(function (w, i) { step(p, i, w, 700, 234 + i * 58, 33); });
    p.text(site, 690, 432, 27);
    p.text(nominal(s), 690, 476, 25); p.text(onSite(s), 690, 512, 25);
    p.text('Standard: AS/NZS TBC', 690, 550, 24, { color: GREY }); p.text('Standard: IEC TBC', 690, 584, 24, { color: GREY });
  }

  /* ---------- 2. turning arrows and the waves they draw ---------- */
  var REACH = { V: 1, L: 0.8, C: 0.4 }, AHEAD = { V: 0, L: -90, C: 90 }, SHADE = { V: VOLT, L: IND, C: CAP }; // IL to IC is 8 to 4, as in point 3
  function turning(p, cx, cy, A, x, w, size) {
    p.path(round(cx, cy, A, A, 0, Math.PI * 2, 0), STEEL2, 3); p.line(cx - A - 8, cy, cx + A + 8, cy, GREY, 3);
    p.part('arrows', function () { ['V', 'L', 'C'].forEach(function (k) { var a = AHEAD[k] * RAD; p.arrow([[cx, cy], [cx + A * REACH[k] * Math.cos(a), cy - A * REACH[k] * Math.sin(a)]], SHADE[k], 7, 17); }); });
    p.part('names', function () {
      p.text('V', cx + A + 14, cy - 12, size, { color: VOLT, bold: true });
      p.text('I_L', cx + 14, cy + A * 0.8 + 6, size, { color: IND, bold: true }); p.text('I_C', cx + 14, cy - A * 0.4 - 4, size, { color: CAP, bold: true });
    });
    p.arrow(round(cx, cy, A * 1.16, A * 1.16, -2.0, -0.8), GREY, 4, 14);
    p.line(x, cy - A - 14, x, cy + A + 14, INK, 4); p.line(x, cy, x + w, cy, INK, 4);
    [90, 180, 270, 360].forEach(function (d) { p.line(x + w * d / 360, cy - 7, x + w * d / 360, cy + 7, INK, 4); p.text(d + '\u00b0', x + w * d / 360, cy + A + 18 + size, size - 2, { align: 'centre' }); });
    ['V', 'L', 'C'].forEach(function (k) {
      var q = [];
      for (var i = 0; i <= 32; i++) q.push([x + w * i / 32, cy - A * REACH[k] * Math.sin((360 * i / 32 + AHEAD[k]) * RAD)]);
      p.path(q, SHADE[k], 6);
    });
    p.spin = { cx: cx, cy: cy, A: A, x: x, w: w };
  }
  function timing(p, tall) {
    var notes = [['I_R is in step with V', RES], ['I_L is 90\u00b0 behind V', IND], ['I_C is 90\u00b0 ahead of V', CAP]];
    if (tall) {
      p.title(['Why I_L and I_C', 'pull opposite ways'], 34, 58, 40, IND);
      turning(p, 138, 298, 96, 292, 268, 25);
      notes.forEach(function (n, i) { p.text(n[0], 60, 488 + i * 50, 30, { color: n[1], bold: true }); });
      p.text('180\u00b0 apart, so subtract', 300, 662, 31, { align: 'centre', swipe: HI.yellow, bold: true });
      p.text('Left over = I_L \u2212 I_C', 300, 716, 30, { align: 'centre' });
      p.text('Turning shown slowed right down', 300, 768, 23, { align: 'centre' });
      return;
    }
    p.title(['Why I_L and I_C pull opposite ways'], 50, 74, 46, IND);
    turning(p, 196, 316, 128, 384, 380, 28);
    notes.forEach(function (n, i) { p.text(n[0], 836, 206 + i * 62, 31, { color: n[1], bold: true }); });
    p.text('180\u00b0 apart,', 836, 408, 31, { swipe: HI.yellow, bold: true }); p.text('so they subtract', 836, 454, 31, { swipe: HI.yellow, bold: true });
    p.text('Left over = I_L \u2212 I_C', 836, 516, 30);
    p.text('Turning shown slowed right down', 574, 562, 24, { align: 'centre' });
  }

  /* ---------- 3. current triangle, drawn to scale ---------- */
  function triangle(p, x, y, k, a, size) {
    var tx = x + a.R * k, low = y + a.L * k, end = y + a.net * k, gap = 24;
    p.arrow([[x, y - 62], [x + 104, y - 62]], VOLT, 4, 14); p.text('V', x + 118, y - 62 + size * 0.42, size, { color: VOLT, bold: true });
    p.part('grow', function () { p.arrow([[x, y], [tx, y]], RES, 7, 17); p.arrow([[tx, y], [tx, low]], IND, 7, 17); p.arrow([[tx + gap, low], [tx + gap, end]], CAP, 7, 17); });
    p.line(tx + 4, low, tx + gap, low, GREY, 3); p.line(tx + 6, end, tx + gap, end, GREY, 3);
    p.part('grow', function () { p.arrow([[x, y], [tx, end]], INK, 9, 20); });
    p.path(round(x, y, 62, 62, 0, a.lag * RAD, 0), INK, 3); p.text('\u03c6', x + 72, y + 34, size, { bold: true });
    p.text('I_R ' + num(a.R) + ' A', x + a.R * k * 0.56, y - 14, size, { align: 'centre', color: RES, bold: true });
    p.text('I_L ' + num(a.L) + ' A', tx + 14, y + a.net * k * 0.42 + size * 0.4, size, { color: IND, bold: true });
    p.text('I_C ' + num(a.C) + ' A', tx + gap + 16, (low + end) / 2 + size * 0.4, size, { color: CAP, bold: true });
    p.text('I', x + a.R * k * 0.46 - 26, y + a.net * k * 0.46 + 44, size + 8, { bold: true });
    p.tri = { x: x, y: y, tx: tx, low: low, end: end, gap: gap };
  }
  function add(p, tall) {
    var s = supply(), v = s.site, a = branches(v), head = 'Site example: ' + v + ' V', words = [
      'I = \u221a(' + num(a.R) + '\u00b2 + (' + num(a.L) + ' \u2212 ' + num(a.C) + ')\u00b2)', '= \u221a' + num(a.I * a.I) + ' = ' + num(a.I) + ' A',
      '\u03c6 = tan\u207b\u00b9(' + num(a.net) + ' \u00f7 ' + num(a.R) + ') = ' + num(a.lag, 1) + '\u00b0', 'I_L is bigger, so I lags V', 'Z = V \u00f7 I = ' + num(v / a.I, 1) + ' \u03a9'];
    var wrong = 'Not ' + num(a.R) + ' + ' + num(a.L) + ' + ' + num(a.C) + ' = ' + num(a.R + a.L + a.C) + ' A';
    if (tall) {
      p.title(['Add branch currents', 'with a triangle'], 34, 58, 40, RES);
      p.text(head, 34, 180, 26, { swipe: PALE.V });
      triangle(p, 96, 284, 188 / a.L, a, 27);
      p.text(wrong, 330, 514, 25, { align: 'centre', color: CORAL });
      words.forEach(function (w, i) { step(p, i, w, 60, 566 + i * 51, i === 1 ? 31 : 28, { bold: i === 1 }); });
      return;
    }
    p.title(['Add branch currents with a triangle'], 50, 74, 46, RES);
    triangle(p, 120, 226, 280 / a.L, a, 30);
    p.text(wrong, 70, 560, 27, { color: CORAL });
    p.text(head, 650, 168, 30, { swipe: PALE.V });
    words.forEach(function (w, i) { step(p, i, w, 660, 240 + i * 74, i === 1 ? 38 : 33, { bold: i === 1 }); });
  }

  /* ---------- 4. a workshop sub-board with three clamp readings ---------- */
  function reading(p, x, y, name, value, size, color, part) { // jaws round the cable, body hanging below
    p.oval(x, y, 15, 24, color, 5); p.line(x, y + 25, x, y + 38, color, 6);
    p.box(x - size * 2.1, y + 38, size * 4.2, size * 1.7, INK, 4, HI.green, 6);
    p.part(part, function () { p.text(value, x, y + 38 + size * 1.32, size, { align: 'centre', bold: true }); });
    if (name) p.text(name, x, y - 36, size - 1, { align: 'centre', color: color, bold: true });
    p[part] = [x, y + 38 + size * 1.32, size];
  }
  function board4(p, x0, bx, bw, xm, xl, y1, y2, size, a) {
    var mid = (y1 + y2) / 2, sw = xm + (xl - xm) * 0.45, cr = size * 1.7;
    p.line(x0, mid, bx, mid, INK, 5); p.line(bx + bw, y1, xl - cr, y1, INK, 5);
    p.line(bx + bw, y2, sw - 20, y2, INK, 5); p.line(sw + 20, y2, xl - 10, y2, INK, 5);
    p.box(bx, y1 - 56, bw, y2 - y1 + 112, INK, 5, STEEL, 10); p.text('Sub-', bx + bw / 2, mid - 4, size, { align: 'centre', bold: true }); p.text('board', bx + bw / 2, mid + size * 1.2, size, { align: 'centre', bold: true });
    p.part('blade', function () { p.line(sw - 20, y2, sw + 20, y2, CORAL, 7); });
    p.oval(sw - 20, y2, 5, 5, INK, 4, PAPER); p.oval(sw + 20, y2, 5, 5, INK, 4, PAPER);
    p.oval(xl, y1, cr, cr, INK, 5, HI.yellow); p.text('M', xl, y1 + size * 0.6, size * 1.2, { align: 'centre', bold: true });
    p.text('Motor', xl, y1 - cr - 12, size - 1, { align: 'centre' });
    p.box(xl - 14, y2 - 34, 36, 68, INK, 5, PALE.C, 8); p.text('Capacitor', xl, y2 + 34 + size * 1.3, size - 1, { align: 'centre' });
    reading(p, (x0 + bx) / 2, mid, 'Supply', num(a.I, 1) + ' A', size, VOLT, 'meterI');
    reading(p, xm, y1, '', num(a.motor, 1) + ' A', size, RES, 'meterM');
    reading(p, xm, y2, '', num(a.C, 1) + ' A', size, CAP, 'meterC');
    p.site = { x0: x0, bx: bx, out: bx + bw, xl: xl, cr: cr, y1: y1, y2: y2, mid: mid, sw: sw };
  }
  function job(p, tall) {
    var s = supply(), a = branches(s.volts), out = branches(s.volts, true);
    var lines = ['Not ' + num(a.motor, 1) + ' + ' + num(a.C, 1) + ' = ' + num(a.motor + a.C, 1) + ' A', 'Triangle gives ' + num(a.I, 1) + ' A', 'Capacitor out: ' + num(out.I, 1) + ' A'];
    if (tall) {
      p.title(['On the job:', 'three clamp readings'], 34, 58, 40, CAP);
      p.text('Nominal ' + s.volts + ' V supply', 34, 180, 26, { swipe: PALE.V });
      board4(p, 20, 164, 98, 336, 510, 288, 438, 25, a);
      p.text(lines[0], 300, 586, 29, { align: 'centre', color: CORAL, bold: true });
      p.part('inNote', function () { p.text(lines[1], 300, 632, 29, { align: 'centre', swipe: HI.yellow }); });
      p.part('outNote', function () { p.text(lines[2], 300, 678, 29, { align: 'centre', swipe: HI.coral }); });
      p.text('Note which conductor you clamped', 300, 724, 25, { align: 'centre' });
      p.text('Isolate and prove dead before changes', 300, 768, 24, { align: 'centre', color: CORAL });
      return;
    }
    p.title(['On the job: three clamp readings'], 50, 74, 46, CAP);
    board4(p, 40, 226, 118, 462, 680, 220, 400, 28, a);
    p.text('Nominal ' + s.volts + ' V supply', 806, 176, 29, { swipe: PALE.V });
    p.text(lines[0], 806, 254, 31, { color: CORAL, bold: true });
    p.part('inNote', function () { p.text(lines[1], 806, 322, 31, { swipe: HI.yellow }); });
    p.part('outNote', function () { p.text(lines[2], 806, 390, 31, { swipe: HI.coral }); });
    p.text('Supply amps go up', 806, 440, 27);
    p.text('Note which conductor you clamped', 50, 560, 26);
    p.text('Isolate and prove dead before changes', 630, 560, 26, { color: CORAL });
  }

  /* ---------- 5. the parallel pair becomes one impedance, then two sides ---------- */
  function network(p, sx, x1, x2, xa, xb, top, foot, size) {
    var mid = (top + foot) / 2, h = 34, v = 38, rad = 28;
    p.wire([[sx, mid - rad], [sx, top], [x1 - h, top]]); p.line(x1 + h, top, x2 - h, top, INK, 4); p.wire([[x2 + h, top], [xb, top], [xb, mid - v]]);
    p.wire([[sx, mid + rad], [sx, foot], [xb, foot], [xb, mid + v]]); p.line(xa, top, xa, mid - v, INK, 4); p.line(xa, mid + v, xa, foot, INK, 4);
    p.source(sx, mid, rad, VOLT);
    p.symbol('R', x1, top, h, true, RES); p.symbol('L', x2, top, h, true, IND); p.symbol('R', xa, mid, v, false, RES); p.symbol('C', xb, mid, v, false, CAP);
    p.text('R_1 ' + MIX.r1 + ' \u03a9', x1, top - 34, size, { align: 'centre', color: RES }); p.text('X_L_1 ' + MIX.x1 + ' \u03a9', x2 + 10, top - 34, size, { align: 'centre', color: IND });
    p.text('R_2', xa - 24, mid - 4, size, { align: 'right', color: RES }); p.text(MIX.r2 + ' \u03a9', xa - 24, mid + size * 1.2, size, { align: 'right' });
    p.text('X_C_2', xb - 32, mid - 4, size, { align: 'right', color: CAP }); p.text(MIX.x2 + ' \u03a9', xb - 32, mid + size * 1.2, size, { align: 'right' });
    p.part('loop', function () { p.path([[xa - 92, top + 16], [xb + 30, top + 14, true], [xb + 34, foot - 14, true], [xa - 92, foot - 16, true], [xa - 94, top + 12]], CORAL, 5); });
  }
  function pairSides(p, x, y, k, m, size) { // capacitor ohms point down
    var tx = x + m.rp * k, ty = y + m.xp * k;
    p.part('sides', function () { p.arrow([[x, y], [tx, ty]], INK, 7, 16); p.arrow([[x, y], [tx, y]], RES, 6, 15); p.arrow([[tx, y], [tx, ty]], CAP, 6, 15); });
    p.text('R_p ' + num(m.rp), x + m.rp * k / 2, y - 14, size, { align: 'centre', color: RES, bold: true }); p.text('X_p ' + num(m.xp), tx + 16, (y + ty) / 2 + size * 0.4, size, { color: CAP, bold: true });
    p.text('Z_p ' + num(m.zp), x + m.rp * k * 0.4 - 8, y + m.xp * k * 0.62 + size * 0.5, size, { align: 'right', bold: true });
    p.pair = { x: x, y: y, tx: tx, ty: ty };
  }
  function pairBoard(p, tall) {
    var m = stages(supply().site), words = ['Z_p = R_2 \u00d7 X_C_2 \u00f7 \u221a(R_2\u00b2 + X_C_2\u00b2)', '= ' + MIX.r2 * MIX.x2 + ' \u00f7 ' + num(m.root) + ' = ' + num(m.zp) + ' \u03a9',
      'R_p = Z_p\u00b2 \u00f7 R_2 = ' + num(m.rp) + ' \u03a9', 'X_p = Z_p\u00b2 \u00f7 X_C_2 = ' + num(m.xp) + ' \u03a9'];
    if (tall) {
      p.title(['Series-parallel:', 'the pair comes first'], 34, 58, 40, CORAL);
      network(p, 62, 172, 304, 420, 544, 210, 380, 24);
      words.forEach(function (w, i) { step(p, i, w, 44, 442 + i * 47, 27, { bold: i === 1 }); });
      pairSides(p, 270, 646, 4.6, m, 24);
      p.text('Capacitor ohms', 34, 664, 24); p.text('point down', 34, 694, 24);
      return;
    }
    p.title(['Series-parallel: the pair comes first'], 50, 74, 46, CORAL);
    network(p, 88, 222, 372, 506, 648, 206, 424, 26);
    words.forEach(function (w, i) { step(p, i, w, 716, 170 + i * 54, 29, { bold: i === 1 }); });
    pairSides(p, 870, 408, 5.6, m, 26);
    p.text('Turn the ringed pair into one resistance', 66, 500, 26); p.text('and one reactance. Then add the series parts.', 66, 540, 26);
    p.text('Capacitor ohms', 1010, 542, 23); p.text('point down', 1010, 572, 23);
  }

  /* ---------- 6. all the ohms tip to tail, then back to the pair ---------- */
  function chain(p, x, y, k, m, size) {
    var a = x + MIX.r1 * k, up = y - MIX.x1 * k, b = a + m.rp * k, end = up + m.xp * k;
    p.part('grow', function () {
      p.arrow([[x, y], [a, y]], RES, 6, 15); p.arrow([[a, y], [a, up]], IND, 6, 15); p.arrow([[a, up], [b, up]], RES, 6, 15); p.arrow([[b, up], [b, end]], CAP, 6, 15);
      p.arrow([[x, y], [b, end]], INK, 8, 19);
    });
    p.text('R_1 ' + MIX.r1, (x + a) / 2, y - 14, size, { align: 'centre', color: RES }); p.text('X_L_1 ' + MIX.x1, a + 14, (y + up) / 2 + size * 0.4, size, { color: IND });
    p.text('R_p ' + num(m.rp), (a + b) / 2, up - 14, size, { align: 'centre', color: RES }); p.text('X_p', b + 14, (up + end) / 2, size, { color: CAP }); p.text(num(m.xp), b + 14, (up + end) / 2 + size * 1.55, size, { color: CAP });
    p.text('Z', (x + b) / 2 - 20, (y + end) / 2 + size * 1.45, size + 6, { bold: true });
    p.chain = [[x, y], [a, y], [a, up], [b, up], [b, end]];
  }
  function finish(p, tall) {
    var s = supply(), v = s.site, m = stages(v), words = ['R = ' + MIX.r1 + ' + ' + num(m.rp) + ' = ' + num(m.r) + ' \u03a9', 'X = ' + num(m.xp) + ' \u2212 ' + MIX.x1 + ' = ' + num(m.x) + ' \u03a9',
      'Z = \u221a(' + num(m.r) + '\u00b2 + ' + num(m.x) + '\u00b2) = ' + num(m.z) + ' \u03a9', 'I = ' + v + ' \u00f7 ' + num(m.z) + ' = ' + num(m.i) + ' A', 'V_p = ' + num(m.i) + ' \u00d7 ' + num(m.zp) + ' = ' + num(m.vp, 1) + ' V',
      'I_R_2 = ' + num(m.ir) + ' A, I_C_2 = ' + num(m.ic) + ' A'];
    var lead = 'I leads V by ' + num(m.lead, 1) + '\u00b0';
    if (tall) {
      p.title(['One triangle,', 'then back to the pair'], 34, 58, 40, INK);
      p.text('Site example: ' + v + ' V', 34, 180, 26, { swipe: PALE.V });
      chain(p, 60, 378, 9.4, m, 25);
      p.text(lead + ': capacitive', 300, 506, 26, { align: 'centre', color: CAP });
      words.forEach(function (w, i) { step(p, i, w, 48, 552 + i * 45, 27, { bold: i === 3 }); });
      return;
    }
    p.title(['One triangle, then back to the pair'], 50, 74, 46, INK);
    chain(p, 72, 334, 11, m, 28);
    p.text('Site example: ' + v + ' V', 660, 164, 29, { swipe: PALE.V });
    words.forEach(function (w, i) { step(p, i, w, 660, 232 + i * 62, 31, { bold: i === 3 }); });
    p.text(lead + ', because the', 72, 520, 27); p.text('capacitor side is bigger', 72, 558, 27, { color: CAP });
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: same, title: 'Same Voltage, Separate Currents', about: function () { var s = supply(), a = branches(s.volts), b = branches(s.site); return 'A supply feeds three branches side by side: a ' + OHMS.R + ' ohm resistor, an inductor with X L of ' + OHMS.L + ' ohms and a capacitor with X C of ' + OHMS.C + ' ohms. Each branch connects across the same two conductors, so each has the full ' + s.volts + ' volts. Ohm\u2019s law gives each current: I R is ' + num(a.R) + ' amps, I L is ' + num(a.L) + ' amps and I C is ' + num(a.C) + ' amps. At ' + s.site + ' volts on site they are ' + num(b.R) + ', ' + num(b.L) + ' and ' + num(b.C) + ' amps. In the moving sketch the beads shuffle back and forth, and further where the current is larger. Australian nominal supply is ' + s.volts + '/' + s.line + ' volts at ' + s.hz + ' hertz. ' + s.site + '/' + s.siteLine + ' volts is still very standard on site. Standard: AS/NZS TBC. Standard: IEC TBC.'; } },
    { draw: timing, title: 'Why IL and IC Pull Opposite Ways', about: function () { return 'Arrows for the voltage, inductor current and capacitor current turn anticlockwise together and draw their waves. Resistor current I R is in step with the voltage. Inductor current I L is 90 degrees behind it. Capacitor current I C is 90 degrees ahead of it. I L and I C are therefore 180 degrees apart, so they subtract. What is left over is I L minus I C. Here I L is drawn twice as long as I C. The voltage arrow has its own scale.'; } },
    { draw: add, title: 'Add Branch Currents with a Triangle', about: function () { var v = supply().site, a = branches(v); return 'Site example at ' + v + ' volts, drawn to scale. I R of ' + num(a.R) + ' amps goes across, along the voltage. I L of ' + num(a.L) + ' amps goes down from its tip. I C of ' + num(a.C) + ' amps comes back up, drawn just beside I L. The arrow from start to finish is the supply current: root of ' + num(a.R) + ' squared plus ' + num(a.net) + ' squared, which is ' + num(a.I) + ' amps. It lags the voltage by ' + num(a.lag, 1) + ' degrees because I L is bigger than I C. The whole circuit has an impedance of ' + num(v / a.I, 1) + ' ohms. Plain adding would give ' + num(a.R + a.L + a.C) + ' amps, which is wrong.'; } },
    { draw: job, title: 'On the Job: Three Clamp Readings', about: function () { var v = supply().volts, a = branches(v), o = branches(v, true); return 'A workshop sub-board at a nominal ' + v + ' volts feeds a motor circuit and a capacitor. The motor is shown as ' + OHMS.R + ' ohms of resistance beside ' + OHMS.L + ' ohms of inductive reactance. Clamp meters read ' + num(a.motor, 1) + ' amps to the motor, ' + num(a.C, 1) + ' amps to the capacitor and ' + num(a.I, 1) + ' amps from the supply. All three are right, because the currents add as a triangle and not as plain amps. In the moving sketch a contact takes the capacitor out and the supply current rises to ' + num(o.I, 1) + ' amps. Write down which conductor each reading came from. On a real board, isolate and prove dead before adding or removing a branch. Illustrative values only.'; } },
    { draw: pairBoard, title: 'Series-Parallel: The Pair Comes First', about: function () { var m = stages(supply().site); return 'R 1 of ' + MIX.r1 + ' ohms and X L 1 of ' + MIX.x1 + ' ohms are in series and feed a parallel pair, R 2 of ' + MIX.r2 + ' ohms and X C 2 of ' + MIX.x2 + ' ohms. First turn the ringed pair into one impedance. Z p is ' + MIX.r2 * MIX.x2 + ' divided by ' + num(m.root) + ', which is ' + num(m.zp) + ' ohms. Then split it into two sides. R p is Z p squared divided by R 2, which is ' + num(m.rp) + ' ohms across. X p is Z p squared divided by X C 2, which is ' + num(m.xp) + ' ohms down, because it is capacitive. Figures shown are rounded. Keep the full value in the calculator.'; } },
    { draw: finish, title: 'One Triangle, Then Back to the Pair', about: function () { var v = supply().site, m = stages(v); return 'Site example at ' + v + ' volts, with the ohms drawn tip to tail to scale: R 1 across, X L 1 up, R p across and X p down. Total resistance is ' + num(m.r) + ' ohms. Total reactance is ' + num(m.x) + ' ohms, capacitive. Impedance Z is ' + num(m.z) + ' ohms, so the supply current is ' + num(m.i) + ' amps, leading by ' + num(m.lead, 1) + ' degrees. Work back to the pair: it has ' + num(m.vp, 1) + ' volts across it, giving ' + num(m.ir) + ' amps in R 2 and ' + num(m.ic) + ' amps in X C 2. A current triangle of those two gives the supply current again, apart from rounding.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('AC-05 board index must be 0 to ' + (BOARDS.length - 1));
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

    // Straight arrow that can grow, shrink or turn round.
    function pointer(g, color, width, size) {
      var el = path(g, 'M0 0', color, width);
      return function (x1, y1, x2, y2) {
        var len = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1), h = Math.min(size, len * 0.6);
        el.setAttribute('d', seg(x1, y1, x2, y2) + 'M' + n1(x2 - Math.cos(a - 0.5) * h) + ' ' + n1(y2 - Math.sin(a - 0.5) * h) + 'L' + n1(x2) + ' ' + n1(y2) + 'L' + n1(x2 - Math.cos(a + 0.5) * h) + ' ' + n1(y2 - Math.sin(a + 0.5) * h));
        show(el, len < 2 ? 0 : 1);
        return el;
      };
    }
    function route(pts) { return pts.map(function (q, i) { return (i ? 'L' : 'M') + n1(q[0]) + ' ' + n1(q[1]); }).join(''); }
    // Beads on a wire. set(distance, strength) slides them along it, so alternating current shuffles back and forth.
    function beads(g, pts, color) {
      var both = [[INK, 11], [color, 7]].map(function (c) { var el = path(g, route(pts), c[0], c[1]); el.style.strokeDasharray = '0.1 25.9'; return el; });
      return function (distance, strength) { both.forEach(function (el) { el.style.strokeDashoffset = String(n2(-wrap(distance + 13, 26))); show(el, strength === undefined ? 1 : strength); }); };
    }
    // Reads the written steps in order with a highlighter. The last one stays yellow until the end.
    function reader(each, rest) {
      var count = p.steps.length, T = each * count + rest;
      var marks = p.steps.map(function (q, i) { return path(under('step' + i), 'M0 0', i === count - 1 ? HI.yellow : HI.green, q.h * 0.85); });
      return { T: T, at: function (u) {
        marks.forEach(function (el, i) {
          var q = p.steps[i], k = ease((u - i * each) / 0.8), pad = q.h * 0.4;
          el.setAttribute('d', seg(q.x + pad, q.y, q.x + pad + Math.max(1, (q.w - pad * 2) * k), q.y));
          show(el, k ? (i === count - 1 ? (T - u) * 2 : 1 - (u - (i + 1) * each) / 0.5) : 0);
        });
      } };
    }

    // Slide of the beads for a current of so many amps, a set angle ahead of the voltage. They sit still at the ends of each swing.
    var CYCLE = 4;
    function swing(t, amps, ahead, scale) { return -Math.cos(t * TAU / CYCLE + ahead * RAD) * amps * scale; }

    /* ---------- 1. alternating current shuffles in each branch ---------- */
    function sameSketch() {
      var c = p.ladder, a = c.a, k = 24 / Math.max(a.R, a.L, a.C), g = top(), up = c.mid - c.half - 3, down = c.mid + c.half + 3, list = [];
      function put2(pts, amps, ahead, color) { var set = beads(g, pts, color); list.push(function (t) { set(swing(t, amps, ahead, k)); }); }
      put2([[c.sx, c.mid - c.rad - 3], [c.sx, c.top], [c.xs[0], c.top]], a.I, -a.lag, PAPER); put2([[c.xs[0], c.foot], [c.sx, c.foot], [c.sx, c.mid + c.rad + 3]], a.I, -a.lag, PAPER);
      put2([[c.xs[0], c.top], [c.xs[1], c.top]], a.net, -90, PAPER); put2([[c.xs[1], c.foot], [c.xs[0], c.foot]], a.net, -90, PAPER);
      put2([[c.xs[1], c.top], [c.xs[2], c.top]], a.C, 90, PAPER); put2([[c.xs[2], c.foot], [c.xs[1], c.foot]], a.C, 90, PAPER);
      [['R', 0, PALE.R], ['L', -90, PALE.L], ['C', 90, PALE.C]].forEach(function (b, i) {
        put2([[c.xs[i], c.top], [c.xs[i], up]], a[b[0]], b[1], b[2]); put2([[c.xs[i], down], [c.xs[i], c.foot]], a[b[0]], b[1], b[2]);
      });
      var read = reader(3, 1.5);
      frames.push(function (t) { list.forEach(function (f) { f(t); }); read.at(wrap(t, read.T)); });
    }

    /* ---------- 2. anticlockwise arrows, level with the dots on their waves ---------- */
    function timingSketch() {
      var c = p.spin, T = 9, g = top(), beam = path(g, seg(0, c.cy - c.A - 10, 0, c.cy + c.A + 10), GREY, 2.5), arms = {}, dots = {}, links = {};
      hide('arrows'); hide('names');
      ['V', 'L', 'C'].forEach(function (k) { links[k] = path(g, 'M0 0', SHADE[k], 2); links[k].style.strokeDasharray = '2 8'; });
      ['V', 'L', 'C'].forEach(function (k) { arms[k] = pointer(g, SHADE[k], 7, 17); dots[k] = dot(g, 9, SHADE[k]); });
      frames.push(function (t) {
        var d = 360 * wrap(t, T) / T, x = c.x + c.w * d / 360;
        place(beam, x, 0);
        ['V', 'L', 'C'].forEach(function (k) {
          var a = (d + AHEAD[k]) * RAD, r = c.A * REACH[k], ex = c.cx + r * Math.cos(a), ey = c.cy - r * Math.sin(a);
          arms[k](c.cx, c.cy, ex, ey); place(dots[k], x, ey); links[k].setAttribute('d', seg(ex, ey, x, ey));
        });
      });
    }

    /* ---------- 3. each branch current joins on, then start to finish ---------- */
    function grow(points, colors, widths, each, hold) { // points: pairs of ends in drawing order
      hide('grow');
      var g = after('grow'), pale = points.map(function (q, i) { var el = path(g, seg(q[0], q[1], q[2], q[3]), colors[i], 3); el.style.opacity = '0.25'; return el; });
      var arms = points.map(function (q, i) { return pointer(g, colors[i], widths[i], 19); }), T = each * points.length + hold;
      return { T: T, at: function (u) { points.forEach(function (q, i) { var k = ease((u - each * i) / (each * 0.8)); arms[i](q[0], q[1], mix(q[0], q[2], k), mix(q[1], q[3], k)); show(pale[i], 0.25); }); } };
    }
    function addSketch() {
      var c = p.tri, read = reader(2.4, 1), arms = grow([[c.x, c.y, c.tx, c.y], [c.tx, c.y, c.tx, c.low], [c.tx + c.gap, c.low, c.tx + c.gap, c.end], [c.x, c.y, c.tx, c.end]], [RES, IND, CAP, INK], [7, 7, 7, 9], 1.8, 0);
      frames.push(function (t) { var u = wrap(t, arms.T + read.T); arms.at(u); read.at(u - arms.T); });
    }

    /* ---------- 4. the capacitor drops out and the supply current rises ---------- */
    function jobSketch() {
      var c = p.site, v = supply().volts, a = branches(v), o = branches(v, true), T = 12, g = top(), k = 2.4;
      var says = ['I', 'M', 'C'].map(function (n) { hide('meter' + n); var m = p['meter' + n]; return live(after('meter' + n), m[0], m[1], m[2], { align: 'centre', bold: true }); });
      var feed = [beads(g, [[c.x0 + 6, c.mid], [c.bx - 6, c.mid]], PAPER), beads(g, [[c.out + 6, c.y1], [c.xl - c.cr - 6, c.y1]], PALE.R), beads(g, [[c.out + 6, c.y2], [c.sw - 30, c.y2]], PALE.C), beads(g, [[c.sw + 30, c.y2], [c.xl - 18, c.y2]], PALE.C)];
      frames.push(function (t) {
        var u = wrap(t, T), open = ease((u - 4.5) / 0.4) - ease((u - 10.5) / 0.4), isOut = open > 0.02, now = isOut ? o : a;
        turn('blade', -32 * open, c.sw - 20, c.y2);
        says[0](num(now.I, 1) + ' A'); says[1](num(a.motor, 1) + ' A'); says[2](num(now.C, 1) + ' A');
        feed[0](swing(t, now.I, -now.lag, k)); feed[1](swing(t, a.motor, -a.motorLag, k));
        [2, 3].forEach(function (i) { feed[i](swing(t, a.C, 90, k), isOut ? 0 : 1); });
        fade('inNote', isOut ? 0.25 : 1); fade('outNote', isOut ? 1 : 0.25);
      });
    }

    /* ---------- 5. ring the pair, then split Zp into its two sides ---------- */
    function pairSketch() {
      var c = p.pair, read = reader(2.6, 2), g = after('sides');
      hide('sides');
      var pale = path(g, seg(c.x, c.y, c.tx, c.ty), INK, 3), arms = [[INK, 7], [RES, 6], [CAP, 6]].map(function (q) { return pointer(g, q[0], q[1], 16); });
      show(pale, 0.25);
      frames.push(function (t) {
        var u = wrap(t, read.T), z = ease((u - 2.6) / 1.8), r = ease((u - 5.2) / 1.8), x = ease((u - 7.8) / 1.8);
        read.at(u);
        fade('loop', u < 2.6 ? 0.55 + 0.45 * Math.cos(u * TAU / 1.3) : 1);
        arms[0](c.x, c.y, mix(c.x, c.tx, z), mix(c.y, c.ty, z)); arms[1](c.x, c.y, mix(c.x, c.tx, r), c.y); arms[2](c.tx, c.y, c.tx, mix(c.y, c.ty, x));
      });
    }

    /* ---------- 6. the ohms join tip to tail, then the steps are read ---------- */
    function finishSketch() {
      var c = p.chain, ends = [0, 1, 2, 3].map(function (i) { return c[i].concat(c[i + 1]); }).concat([c[0].concat(c[4])]);
      var read = reader(2.2, 1.5), arms = grow(ends, [RES, IND, RES, CAP, INK], [6, 6, 6, 6, 8], 1.5, 0);
      frames.push(function (t) { var u = wrap(t, arms.T + read.T); arms.at(u); read.at(u - arms.T); });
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
    try { [sameSketch, timingSketch, addSketch, jobSketch, pairSketch, finishSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ---------- */
  var ALL = { circuit: 'parallel', supply: 'nominal', ohmsR: OHMS.R, ohmsL: OHMS.L, ohmsC: OHMS.C, inR: 'in', inL: 'in', inC: 'in', angle: 0 };
  // Points drawn at the site voltage open on it too, so the 3D figures match the board. The lesson itself still starts on the nominal supply.
  var POINTS = [
    { phase: 60 },                                   // all three branches with current showing, even when held still
    { inR: 'out', phase: 0 },                        // only IL and IC, at opposite peaks
    { supply: 'site', phase: 60 },                   // the current triangle at the site voltage
    { inC: 'out', phase: 60 },                       // capacitor out, supply current up
    { supply: 'site', circuit: 'pair', phase: 45 },  // the whole series-parallel circuit with R2 and XC2 ringed, and Zp split into Rp and Xp
    { supply: 'site', circuit: 'whole', phase: 90 }  // the same circuit with all the ohms tip to tail, then Vp, IR2 and IC2
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('AC-05 preset point must be 1 to ' + POINTS.length);
    return Object.assign({}, ALL, { serR: MIX.r1, serX: MIX.x1, pairR: MIX.r2, pairX: MIX.x2, playing: true }, q);
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['ac-05'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
