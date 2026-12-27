/* ENG-EMT-001 · Studio v1 rollout · boards/ac-06.js · LESSON-AC-06
   Resonance and harmonics. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['ac-06'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet, pen and sketch harness are local copies of the shared ones in boards/mch-02.js.
   Needs shell/course.js for the supply values. Points 2 and 4 use the nominal supply. Point 3 is the checked syllabus example, marked as site voltage.
   Same relations as labs/ac-06.js: R 4 ohms, L 0.1 H, C 100 microfarads, and 10 A with 30% third harmonic. Teaching sketches, not design data. */
(function () {
  'use strict';

  /* ---------- marker colours for a white board ---------- */
  var INK = '#1b1d22', GREY = '#6c747e', BLUE = '#1c67c4', GREEN = '#1f8449', CORAL = '#d2452f', COPPER = '#bd6a26';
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
  // Fraction with its left side, x is the left edge, y the bar height.
  pen.fraction = function (lead, top, bottom, x, y, size, swipe) {
    var a = measure(lead, size) + size * 0.4, w = Math.max(measure(top, size), measure(bottom, size)) + size * 0.4;
    if (swipe) this.swipe(x - size * 0.25, y, a + w + size * 0.5, size * 2.75, swipe);
    this.text(lead, x, y + size * 0.5, size, { bold: true });
    this.text(top, x + a + w / 2, y - size * 0.52, size, { bold: true, align: 'centre' });
    this.line(x + a, y, x + a + w, y, INK, 5);
    return this.text(bottom, x + a + w / 2, y + size * (bottom === 'p' ? 1.16 : 1.4), size, { bold: true, align: 'centre' });
  };

  /* ---------- additions for this lesson ---------- */
  GLYPH['\u03a9'] = [70, '3,98 24,97! 10,72 5,38 17,8 36,0 55,8 66,38 61,72 47,97! 68,98'];
  GLYPH['\u00b2'] = [34, '4,12 14,0 26,4 26,18 4,44! 30,43'];
  GLYPH['\u207b'] = [26, '3,24 24,23'];
  GLYPH['\u00b9'] = [22, '3,12 13,0! 13,46'];
  GLYPH['\u03c6'] = [60, '22,42 6,54 5,82 24,98 46,92 55,70 46,46 34,46 28,64 26,134'];
  GLYPH['\u00b5'] = [54, '9,41 8,80 4,134|8,78 16,97 31,94 44,72|45,41 44,84 52,98'];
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
  var XL = BLUE, XC = GREEN, AMP = '#c4551a', VOLT = '#7a48c2', PALE_V = '#dccdf5', PAINT = '#ffb000', TURN = Math.PI * 2;
  var R = 4, HENRY = 0.1, FARAD = 100e-6, FROM = 20, TO = 100, FR = 1 / (TURN * Math.sqrt(HENRY * FARAD));
  var LOSS = 100; // ohms beside the coil and capacitor in point 4, so the supply current is small but not zero
  var CLEAN = 10, SHARE = 0.3, THIRD = CLEAN * SHARE; // amps RMS in each active, as in the lesson
  function ohmsL(f) { return TURN * f * HENRY; }
  function ohmsC(f) { return 1 / (TURN * f * FARAD); }
  function series(v, f, r) { var l = ohmsL(f), c = ohmsC(f), z = Math.hypot(r || R, l - c), i = v / z; return { z: z, i: i, vl: i * l, vc: i * c, vr: i * (r || R) }; }
  function tank(v, f) { var l = v / ohmsL(f), c = v / ohmsC(f); return { l: l, c: c, i: Math.hypot(v / LOSS, l - c) }; }

  // Frequency graph from 20 to 100 Hz. most is the value at the top of the scale.
  function graph(p, x, y, w, h, most, marks, unit, size) {
    var i;
    p.arrow([[x, y], [x, y - h - 26]], INK, 5, 15); p.arrow([[x, y], [x + w + 26, y]], INK, 5, 15);
    marks.forEach(function (m) { p.line(x - 8, y - h * m / most, x + 8, y - h * m / most, INK, 4); p.text(String(m), x - 15, y - h * m / most + size * 0.45, size, { align: 'right' }); });
    for (i = FROM; i <= TO; i += 20) { p.line(x + w * (i - FROM) / (TO - FROM), y - 7, x + w * (i - FROM) / (TO - FROM), y + 7, INK, 4); p.text(String(i), x + w * (i - FROM) / (TO - FROM), y + 14 + size, size, { align: 'centre' }); }
    p.text('Hz', x + w + 58, y + 14 + size, size, { align: 'centre' });
    p.text(unit, x + 16, y - h - 10, size, { bold: true });
    p.graph = { x: x, y: y, w: w, h: h, most: most, X: function (f) { return x + w * (f - FROM) / (TO - FROM); }, Y: function (v) { return y - h * v / most; } };
  }
  pen.plot = function (f, from, to, count, color, width) { // points bunch up near resonance, where the curve bends
    var g = this.graph, pts = [], list = [], i;
    for (i = 0; i <= count; i++) list.push(from + (to - from) * i / count);
    [-6, -4, -2.5, -1.5, -0.7, 0, 0.7, 1.5, 2.5, 4, 6].forEach(function (d) { if (FR + d > from && FR + d < to) { list = list.filter(function (q) { return Math.abs(q - FR - d) > 0.5; }); list.push(FR + d); } });
    list.sort(function (a, b) { return a - b; }).forEach(function (q) { pts.push([g.X(q), g.Y(f(q))]); });
    return this.path(pts, color, width);
  };
  // Dashed upright drawn as separate strokes, the way a teacher does it.
  pen.dashes = function (x, y1, y2, color, width) { for (var y = y1; Math.abs(y2 - y) > 6; y += (y2 > y1 ? 1 : -1) * Math.min(24, Math.abs(y2 - y))) this.line(x, y, x, y + (y2 > y1 ? 1 : -1) * Math.min(12, Math.abs(y2 - y)), color, width); return this; };

  /* ---------- 1. where the two reactances cross ---------- */
  function cross(p, x, y, w, h, size) {
    graph(p, x, y, w, h, 80, [20, 40, 60, 80], 'Ohms', size);
    var g = p.graph;
    p.plot(ohmsL, FROM, TO, 6, XL, 7); p.plot(ohmsC, FROM, TO, 14, XC, 7);
    p.text('X_L', g.X(TO) + 10, g.Y(ohmsL(TO)) + 6, size + 5, { color: XL, bold: true }); p.text('X_C', g.X(TO) + 10, g.Y(ohmsC(TO)) + 6, size + 5, { color: XC, bold: true });
    p.dashes(g.X(FR), g.Y(ohmsL(FR)) + 14, y - 6, VOLT, 4); p.oval(g.X(FR), g.Y(ohmsL(FR)), 11, 11, INK, 4, HI.yellow);
    p.text('f_r', g.X(FR) + 14, y - 16, size + 3, { color: VOLT, bold: true });
  }
  function meet(p, tall) {
    var up = 'X_L = 2\u03c0 \u00d7 f \u00d7 L rises', down = 'X_C = 1 \u00f7 (2\u03c0 \u00d7 f \u00d7 C) falls', parts = 'L = ' + num(HENRY) + ' H, C = ' + num(FARAD * 1e6) + ' \u00b5F', ans = '= ' + num(FR) + ' Hz';
    if (tall) {
      p.title(['Resonance: where', 'X_L equals X_C'], 34, 58, 40, VOLT);
      cross(p, 82, 436, 400, 234, 25);
      p.text(up, 48, 528, 29, { color: XL, bold: true }); p.text(down, 48, 578, 29, { color: XC, bold: true });
      p.fraction('f_r =', '1', '2\u03c0 \u00d7 \u221a(L \u00d7 C)', 52, 668, 33, HI.yellow);
      p.part('answer', function () { p.text(ans, 388, 684, 34, { bold: true }); });
      p.text(parts, 300, 772, 26, { align: 'centre' });
      return;
    }
    p.title(['Resonance: where X_L equals X_C'], 50, 74, 46, VOLT);
    cross(p, 104, 508, 460, 330, 27);
    p.text(up, 700, 186, 32, { color: XL, bold: true }); p.text(down, 700, 246, 32, { color: XC, bold: true });
    p.fraction('f_r =', '1', '2\u03c0 \u00d7 \u221a(L \u00d7 C)', 716, 358, 40, HI.yellow);
    p.text(parts, 700, 460, 29);
    p.part('answer', function () { p.text(ans, 716, 550, 42, { bold: true }); }); p.ring(824, 531, 146, 42, CORAL, 5);
  }

  /* ---------- 2. series circuit: current climbs to a sharp peak ---------- */
  function peakGraph(p, x, y, w, h, v, size) {
    var hi = v / R, top = Math.ceil(hi / 20) * 20, soft = R * 2;
    graph(p, x, y, w, h, top, [20, 40, 60], 'Amps', size);
    var g = p.graph;
    p.part('soft', function () { p.plot(function (f) { return series(v, f, soft).i; }, FROM, TO, 14, '#e0a27f', 4); });
    p.part('curve', function () { p.plot(function (f) { return series(v, f).i; }, FROM, TO, 16, AMP, 7); });
    p.part('spot', function () { p.oval(g.X(FR), g.Y(hi), 10, 10, INK, 4, HI.yellow); });
    p.text('R = ' + R, g.X(FR) + 22, g.Y(hi) + size * 0.8, size, { color: AMP, bold: true }); p.text('R = ' + soft, g.X(FR) + 50, g.Y(v / soft) + 6, size, { color: AMP });
    p.text('I leads', g.X(31), g.Y(21), size, { align: 'centre', color: XC }); p.text('I lags', g.X(86), g.Y(21), size, { align: 'centre', color: XL });
  }
  function peak(p, tall) {
    var s = supply();
    var lines = ['X_L and X_C cancel', 'Only R is left: Z = R', 'I = ' + s.volts + ' \u00f7 ' + R + ' = ' + num(s.volts / R) + ' A'], site = 'At ' + s.site + ' V on site: ' + num(s.site / R) + ' A';
    if (tall) {
      p.title(['Series resonance:', 'current peaks'], 34, 58, 40, AMP);
      peakGraph(p, 82, 432, 410, 226, s.volts, 25);
      step(p, 0, lines[0], 62, 526, 29); step(p, 1, lines[1], 62, 572, 29); step(p, 2, lines[2], 62, 622, 33, { bold: true });
      p.text(site, 62, 670, 26); p.text('More R: a lower, wider peak', 62, 708, 26);
      p.text(nominal(s), 300, 740, 21, { align: 'centre' }); p.text(onSite(s), 300, 768, 21, { align: 'centre' });
      p.text('Standard: AS/NZS TBC', 34, 795, 21, { color: GREY }); p.text('Standard: IEC TBC', 330, 795, 21, { color: GREY });
      return;
    }
    p.title(['Series resonance: current peaks'], 50, 74, 46, AMP);
    peakGraph(p, 104, 508, 480, 330, s.volts, 27);
    step(p, 0, lines[0], 700, 176, 32); step(p, 1, lines[1], 700, 234, 32); step(p, 2, lines[2], 700, 300, 38, { bold: true });
    p.text(site, 700, 366, 28); p.text('More R: a lower, wider peak', 700, 418, 28);
    p.text(nominal(s), 690, 476, 25); p.text(onSite(s), 690, 512, 25);
    p.text('Standard: AS/NZS TBC', 690, 550, 24, { color: GREY }); p.text('Standard: IEC TBC', 690, 584, 24, { color: GREY });
  }

  /* ---------- 3. coil and capacitor voltages far above the supply ---------- */
  function towers(p, x, y, w, k, v, size) { // y is the zero line. k is board units a volt
    var a = series(v, FR), wide = w * 0.2, cols = [x + w * 0.2, x + w * 0.52, x + w * 0.84];
    p.line(x, y, x + w, y, INK, 5);
    p.part('bars', function () {
      p.box(cols[0] - wide / 2, y - a.vl * k, wide, a.vl * k, XL, 5, HI.blue, 3); p.box(cols[1] - wide / 2, y, wide, a.vc * k, XC, 5, HI.green, 3); p.box(cols[2] - wide / 2, y - v * k, wide, v * k, VOLT, 5, PALE_V, 3);
      p.text(num(a.vl, 0) + ' V', cols[0], y - a.vl * k - 14, size, { align: 'centre', bold: true }); p.text(num(a.vc, 0) + ' V', cols[1], y + a.vc * k + size * 1.3, size, { align: 'centre', bold: true });
    });
    p.text('V_L', cols[0], y + size * 1.4, size + 2, { align: 'centre', color: XL, bold: true }); p.text('V_C', cols[1], y - 16, size + 2, { align: 'centre', color: XC, bold: true });
    p.text('Supply', cols[2], y + size * 1.4, size, { align: 'centre', color: VOLT, bold: true }); p.text(v + ' V', cols[2], y - v * k - 14, size, { align: 'centre', bold: true });
    p.towers = { y: y, k: k, cols: cols, wide: wide, size: size };
  }
  function danger(p, tall) {
    var s = supply(), v = s.site, a = series(v, FR), b = series(v, s.hz), x = num(ohmsL(FR));
    var words = ['At ' + num(FR) + ' Hz: I = ' + v + ' \u00f7 ' + R + ' = ' + num(a.i) + ' A', 'V_L = V_C = ' + num(a.i) + ' \u00d7 ' + x + ' = ' + num(a.vl, 0) + ' V', 'At ' + s.hz + ' Hz: I = ' + num(b.i, 1) + ' A', 'V_L = ' + num(b.vl, 0) + ' V, V_C = ' + num(b.vc, 0) + ' V'];
    var times = 'Nearly ' + Math.ceil(a.vl / v) + ' times the supply';
    if (tall) {
      p.title(['Danger: volts far', 'above the supply'], 34, 58, 40, CORAL);
      p.text('Site example: ' + v + ' V', 34, 180, 26, { swipe: PALE_V });
      towers(p, 60, 368, 480, 0.06, v, 26);
      words.forEach(function (w, i) { step(p, i, w, 44, 558 + i * 45, 27, { bold: i === 1 }); });
      p.text(times, 300, 736, 26, { align: 'centre', swipe: HI.coral });
      p.text('Isolate, discharge, prove dead', 300, 780, 26, { align: 'centre', color: CORAL, bold: true });
      return;
    }
    p.title(['Danger: volts far above the supply'], 50, 74, 46, CORAL);
    towers(p, 50, 346, 520, 0.092, v, 29);
    p.text('Site example: ' + v + ' V', 630, 164, 29, { swipe: PALE_V });
    words.forEach(function (w, i) { step(p, i, w, 640, 228 + i * 60, 31, { bold: i === 1 }); });
    p.text(times, 640, 480, 31, { swipe: HI.coral });
    p.text('Isolate, discharge, prove dead', 640, 548, 31, { color: CORAL, bold: true });
  }

  /* ---------- 4. parallel resonance: small supply current, big loop current ---------- */
  function loop(p, sx, xr, xl, xc, top, foot, size, t) {
    var mid = (top + foot) / 2, half = 44, rad = 28;
    p.wire([[sx, mid - rad], [sx, top], [xc, top], [xc, mid - half]]); p.wire([[sx, mid + rad], [sx, foot], [xc, foot], [xc, mid + half]]);
    p.line(xl, top, xl, mid - half, INK, 4); p.line(xl, mid + half, xl, foot, INK, 4);
    p.line(xr, top, xr, mid - half, INK, 4); p.line(xr, mid + half, xr, foot, INK, 4); p.symbol('R', xr, mid, half, false, AMP);
    p.text('Losses', xr + 24, mid - 4, size - 2, { color: AMP }); p.text(LOSS + ' \u03a9', xr + 24, mid + size * 1.15, size - 2);
    p.source(sx, mid, rad, VOLT); p.symbol('L', xl, mid, half, false, XL); p.symbol('C', xc, mid, half, false, XC);
    p.text('L', xl + 32, mid + size * 0.45, size + 3, { color: XL, bold: true }); p.text('C', xc + 30, mid + size * 0.45, size + 3, { color: XC, bold: true });
    p.text('Supply ' + num(t.i) + ' A', (sx + xr) / 2 + 8, top - 16, size, { align: 'centre', color: VOLT, bold: true });
    p.text('Loop ' + num(t.l) + ' A', (xl + xc) / 2 + 24, top - 16, size, { align: 'centre', color: AMP, bold: true });
    p.loop = { sx: sx, xr: xr, xl: xl, xc: xc, top: top, foot: foot, mid: mid, half: half, rad: rad, t: t };
  }
  function dip(p, x, y, w, h, v, size) {
    graph(p, x, y, w, h, 16, [5, 10, 15], 'Supply amps', size);
    p.plot(function (f) { return tank(v, f).i; }, FROM, TO, 14, VOLT, 6);
    p.oval(p.graph.X(FR), p.graph.Y(tank(v, FR).i), 10, 10, INK, 4, HI.yellow);
    p.text('Lowest at f_r', p.graph.X(FR) + 4, p.graph.Y(7.2), size, { align: 'centre', bold: true });
  }
  function parallel(p, tall) {
    var s = supply(), t = tank(s.volts, FR), basis = s.volts + ' V drawing, same L and C';
    if (tall) {
      p.title(['Parallel resonance:', 'supply current dips'], 34, 58, 40, VOLT);
      loop(p, 62, 180, 340, 480, 206, 370, 26, t);
      dip(p, 92, 588, 390, 148, s.volts, 24);
      p.text('L and C swap current in the loop', 300, 682, 26, { align: 'centre', swipe: HI.yellow });
      p.text('Low supply amps can hide it', 300, 728, 26, { align: 'centre', color: CORAL });
      p.text(basis, 300, 772, 24, { align: 'centre' });
      return;
    }
    p.title(['Parallel resonance: supply current dips'], 50, 74, 46, VOLT);
    loop(p, 90, 220, 390, 544, 204, 420, 28, t);
    dip(p, 724, 424, 370, 214, s.volts, 26);
    p.text('L and C swap current in the loop', 50, 508, 30, { swipe: HI.yellow });
    p.text('Low supply amps can hide a high loop current', 50, 562, 28, { color: CORAL });
    p.text(basis, 760, 538, 25);
  }

  /* ---------- 5. three actives share one neutral ---------- */
  var ACTIVE = ['#c8242f', '#77808a', '#1b3a8f'], NEUTRAL = '#2b93c4'; // the white active is drawn grey so it shows on a white board
  function parts(p, x, w, y1, y2, a1, a2, size) {
    var pts = function (y, a, times, shift) { var q = [], n = times === 1 ? 24 : 48; for (var i = 0; i <= n; i++) q.push([x + w * i / n, y - a * Math.sin(times * TURN * i / n - shift)]); return q; };
    [[y1, a1], [y2, a2 * 3]].forEach(function (g) { p.line(x, g[0] - g[1] - 6, x, g[0] + g[1] + 6, INK, 4); p.line(x, g[0], x + w, g[0], INK, 4); });
    p.text(supply().hz + ' Hz parts: 120\u00b0 apart', x, y1 - a1 - 18, size, { bold: true }); p.text(3 * supply().hz + ' Hz parts: all in step', x, y2 - a2 * 3 - 18, size, { bold: true });
    ACTIVE.forEach(function (c, n) { p.path(pts(y1, a1, 1, n * TURN / 3), c, 5); });
    p.path(pts(y2, a2, 3, 0), ACTIVE[0], 4);
    p.part('sum', function () { p.path(pts(y2, a2 * 3, 3, 0), NEUTRAL, 6); });
    p.parts3 = { x: x, w: w, y1: y1, y2: y2, a1: a1, a2: a2 };
  }
  function harmonics(p, tall) {
    var words = ['Each active: ' + CLEAN + ' A clean', '+ ' + THIRD + ' A of 3rd harmonic', '= \u221a(' + CLEAN + '\u00b2 + ' + THIRD + '\u00b2) = ' + num(Math.hypot(CLEAN, THIRD)) + ' A', 'Neutral: 3 \u00d7 ' + THIRD + ' = ' + 3 * THIRD + ' A'];
    if (tall) {
      p.title(['3rd harmonics add', 'in the neutral'], 34, 58, 40, NEUTRAL);
      parts(p, 50, 380, 258, 442, 50, 19, 26);
      p.text('Sum = 0', 450, 266, 27, { bold: true }); p.text('Sum = 3\u00d7', 450, 450, 27, { bold: true, color: NEUTRAL });
      words.forEach(function (w, i) { step(p, i, w, 60, 550 + i * 46, i === 3 ? 31 : 28, { bold: i === 3 }); });
      p.text('Can overheat cables and neutrals', 300, 734, 26, { align: 'centre', color: CORAL });
      p.text('Balanced load. 9th and 15th add too', 300, 776, 25, { align: 'centre' });
      return;
    }
    p.title(['3rd harmonics add in the neutral'], 50, 74, 46, NEUTRAL);
    parts(p, 60, 450, 240, 460, 64, 26, 28);
    p.text('Sum = 0', 528, 250, 28, { bold: true }); p.text('Sum = 3\u00d7', 528, 470, 28, { bold: true, color: NEUTRAL });
    words.forEach(function (w, i) { step(p, i, w, 730, 186 + i * 68, i === 3 ? 36 : 31, { bold: i === 3 }); });
    p.text('at ' + 3 * supply().hz + ' Hz', 730, 442, 28); p.text('Balanced load.', 730, 508, 27); p.text('9th and 15th add too', 730, 548, 27);
  }

  /* ---------- 6. drives and LED lights overload a capacitor bank ---------- */
  function bank(p, x, y, w, drop, size) { // x, y is the left end of the supply bar
    var at = [x + w * 0.17, x + w * 0.47, x + w * 0.82], low = y + drop, bw = size * 3.6, bh = size * 2.2;
    p.line(x, y, x + w, y, INK, 9); p.text('Supply bars', x, y - 32, size, { bold: true });
    ['VSD', 'LEDs'].forEach(function (n, i) { p.line(at[i], y + 5, at[i], low, INK, 5); p.box(at[i] - bw / 2, low, bw, bh, INK, 5, i ? HI.yellow : HI.blue, 8); p.text(n, at[i], low + bh / 2 + size * 0.5, size, { align: 'centre', bold: true }); });
    var fy = y + drop * 0.3, fh = drop * 0.36, cx = at[2];
    p.line(cx, y + 5, cx, fy, INK, 5); p.box(cx - 15, fy, 30, fh, INK, 5, PAPER, 5);
    p.part('link', function () { p.line(cx, fy + 5, cx, fy + fh - 5, COPPER, 5); });
    p.line(cx, fy + fh, cx, low - 4, INK, 5); p.line(cx - 48, low - 4, cx + 48, low - 4, INK, 5);
    [-48, 0, 48].forEach(function (d) { p.line(cx + d, low - 4, cx + d, low + 14, INK, 4); p.box(cx + d - 18, low + 14, 36, bh - 6, XC, 5, HI.green, 7); });
    p.text('Fuse', cx + 28, fy + fh * 0.5 + size * 0.4, size, { color: CORAL, bold: true }); p.text('Capacitor bank', cx, low + bh + size * 1.55, size, { align: 'centre', bold: true });
    p.bank = { x: x, y: y, at: at, low: low, fy: fy, fh: fh };
  }
  function job(p, tall) {
    var hz = supply().hz, times = 'At ' + 5 * hz + ' Hz, X_C is only 1/5', find = 'Find it: true-RMS clamp meter', fix = 'Fix it: reactors, filters', hides = 'A bigger fuse hides the cause', safe = 'Isolate, discharge, prove dead';
    if (tall) {
      p.title(['On the job:', 'the fuses keep blowing'], 34, 58, 40, CORAL);
      bank(p, 40, 214, 520, 150, 26);
      step(p, 0, 'Harmonics flow into the bank', 44, 516, 28); step(p, 1, times, 44, 564, 28); step(p, 2, find, 44, 612, 28); step(p, 3, fix, 44, 660, 28);
      p.text(hides, 300, 720, 28, { align: 'centre', swipe: HI.coral }); p.text(safe, 300, 770, 27, { align: 'centre', color: CORAL, bold: true });
      return;
    }
    p.title(['On the job: the fuses keep blowing'], 50, 74, 46, CORAL);
    bank(p, 50, 188, 560, 196, 28);
    step(p, 0, 'Harmonics flow into the bank', 700, 176, 30); step(p, 1, times, 700, 236, 30); step(p, 2, find, 700, 296, 30); step(p, 3, fix, 700, 356, 30);
    p.text(hides, 700, 474, 30, { swipe: HI.coral }); p.text(safe, 700, 544, 30, { color: CORAL, bold: true });
    p.text('Harmonics also overheat cables and neutrals', 50, 560, 26);
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: meet, title: 'Resonance: Where XL Equals XC', about: function () { return 'Reactance against frequency from ' + FROM + ' to ' + TO + ' hertz for a ' + num(HENRY) + ' henry coil and a ' + num(FARAD * 1e6) + ' microfarad capacitor. X L equals 2 pi f L and rises. X C equals 1 divided by 2 pi f C and falls. They cross at the resonant frequency f r, where both are ' + num(ohmsL(FR)) + ' ohms. f r equals 1 divided by 2 pi times the square root of L times C, which is ' + num(FR) + ' hertz.'; } },
    { draw: peak, title: 'Series Resonance: Current Peaks', about: function () { var s = supply(); return 'Supply current against frequency for a series circuit with R of ' + R + ' ohms on ' + s.volts + ' volts. Below resonance X C is bigger and the current leads. Above it X L is bigger and the current lags. At resonance they cancel, so only R is left, and the current peaks at ' + s.volts + ' divided by ' + R + ', which is ' + num(s.volts / R) + ' amps. At ' + s.site + ' volts on site it is ' + num(s.site / R) + ' amps. A paler curve for ' + R * 2 + ' ohms has a lower, wider peak. Australian nominal supply is ' + s.volts + '/' + s.line + ' volts at ' + s.hz + ' hertz. ' + s.site + '/' + s.siteLine + ' volts is still very standard on site. Standard: AS/NZS TBC. Standard: IEC TBC.'; } },
    { draw: danger, title: 'Danger: Volts Far Above the Supply', about: function () { var s = supply(), v = s.site, a = series(v, FR), b = series(v, s.hz); return 'Site example at ' + v + ' volts with ' + R + ' ohms, drawn to scale. At ' + num(FR) + ' hertz the current is ' + num(a.i) + ' amps, so the coil and the capacitor each have ' + num(a.vl, 0) + ' volts across them. They pull opposite ways and cancel, so the supply never shows them. At exactly ' + s.hz + ' hertz the current is ' + num(b.i, 1) + ' amps, V L is ' + num(b.vl, 0) + ' volts and V C is ' + num(b.vc, 0) + ' volts. That can break down insulation, damage components and give a serious shock. A capacitor can stay charged after switch-off. Isolate, discharge it through its rated bleed resistor or a rated discharge tool, and prove dead before touching it. Illustrative example only.'; } },
    { draw: parallel, title: 'Parallel Resonance: Supply Current Dips', about: function () { var s = supply(), t = tank(s.volts, FR); return 'The same coil and capacitor side by side on ' + s.volts + ' volts. At resonance they swap current with each other, ' + num(t.l) + ' amps round the loop, while the supply gives only ' + num(t.i) + ' amps. The graph of supply current falls to its lowest at f r. This is the opposite of a series circuit, where the current peaks. A ' + LOSS + ' ohm resistor beside the loop stands for the losses, and ' + s.volts + ' divided by ' + LOSS + ' is ' + num(t.i) + ' amps. With no losses at all the supply current would be zero. Illustrative values only.'; } },
    { draw: harmonics, title: 'Third Harmonics Add in the Neutral', about: function () { var hz = supply().hz; return 'Harmonics are extra ripples at whole multiples of ' + hz + ' hertz. Each of three active currents has a ' + hz + ' hertz part of ' + CLEAN + ' amps and a third harmonic of ' + THIRD + ' amps at ' + 3 * hz + ' hertz. The actives are red, white and dark blue, with white drawn grey here. The ' + hz + ' hertz parts are 120 degrees apart and add to zero. The third harmonics are all in step, so they add. The neutral, light blue, carries ' + 3 * THIRD + ' amps at ' + 3 * hz + ' hertz. Each active carries ' + num(Math.hypot(CLEAN, THIRD)) + ' amps true RMS. The upper and lower waves have different scales. The load is balanced. The 9th and 15th harmonics add in the same way. The extra current can overheat cables and neutrals.'; } },
    { draw: job, title: 'On the Job: The Fuses Keep Blowing', about: function () { var hz = supply().hz; return 'Variable speed drives, VSDs, and LED lights share supply bars with a power factor correction capacitor bank. They take current in gulps, which makes harmonics. X C falls as frequency rises, to one fifth at ' + 5 * hz + ' hertz, so harmonic current flows easily into the bank. The bank can also resonate with the supply. The bank overloads and its fuses blow. A bigger fuse only hides the cause. A true-RMS clamp meter reads the distorted current properly, and a power quality analyser shows each harmonic. Line reactors, harmonic filters and low-harmonic drives reduce it. Isolate, discharge and prove dead before work. For Australia and New Zealand, harmonic current limits are in AS/NZS IEC 61000.3.2:2023, clauses to be confirmed. Check the international IEC edition separately.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('AC-06 board index must be 0 to ' + (BOARDS.length - 1));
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

    // Frequency for the sweeps: up from 20 to 100 Hz, slowing near resonance, then back.
    var SWEEP = 16;
    function sweep(t) {
      var u = wrap(t, SWEEP) / SWEEP, k = u < 0.5 ? u * 2 : 2 - u * 2; // 0 to 1 and back
      return k < 0.35 ? mix(FROM, FR - 5, k / 0.35) : k < 0.65 ? mix(FR - 5, FR + 5, (k - 0.35) / 0.3) : mix(FR + 5, TO, (k - 0.65) / 0.35);
    }

    /* ---------- 1. the gap between the two curves closes at resonance ---------- */
    function meetSketch() {
      var q = p.graph, g = top(), gap = path(g, 'M0 0', CORAL, 5), a = dot(g, 11, XL, INK), b = dot(g, 11, XC, INK);
      frames.push(function (t) {
        var f = sweep(t), x = q.X(f), y1 = q.Y(ohmsL(f)), y2 = q.Y(ohmsC(f));
        gap.setAttribute('d', seg(x, y1, x, y2)); place(a, x, y1); place(b, x, y2);
        fade('answer', 0.3 + 0.7 * clamp(1 - (Math.abs(f - FR) - 1) / 4));
      });
    }

    /* ---------- 2. the current runs up the peak and down the other side ---------- */
    function peakSketch() {
      var q = p.graph, v = supply().volts, g = top(), drop = path(g, 'M0 0', GREY, 3), rule = path(g, 'M0 0', GREY, 3), trail = path(under('curve'), 'M0 0', HI.yellow, 17), now = dot(g, 12, AMP, INK), read = reader(3.2, 1.5);
      drop.style.strokeDasharray = rule.style.strokeDasharray = '2 9';
      hide('spot');
      frames.push(function (t) {
        var f = sweep(t), x = q.X(f), y = q.Y(series(v, f).i), d = '';
        for (var i = 0; i <= 60; i++) { var h = mix(FROM, f, i / 60); d += (i ? 'L' : 'M') + n1(q.X(h)) + ' ' + n1(q.Y(series(v, h).i)); }
        trail.setAttribute('d', d); drop.setAttribute('d', seg(x, y, x, q.y)); rule.setAttribute('d', seg(q.x, y, x, y)); place(now, x, y);
        read.at(wrap(t, read.T));
      });
    }

    /* ---------- 3. both voltages climb together as the frequency nears resonance ---------- */
    function dangerSketch() {
      var c = p.towers, v = supply().site, g = after('bars'), low = under('bars');
      hide('bars');
      var bars = [[XL, HI.blue], [XC, HI.green], [VOLT, PALE_V]].map(function (q) { return path(g, 'M0 0', q[0], 5, q[1]); }), glow = [0, 1].map(function () { return path(low, 'M0 0', HI.coral, 16); });
      // Each live number sits in its own group, so it can ride on the end of its bar.
      var says = [0, 1].map(function (i) { var box = group(g); return { box: box, say: live(box, c.cols[i], 0, c.size, { align: 'centre', bold: true }) }; });
      function slab(i, high) { var x = c.cols[i] - c.wide / 2; return seg(x, c.y, x, c.y - high) + 'L' + n1(x + c.wide) + ' ' + n1(c.y - high) + 'L' + n1(x + c.wide) + ' ' + n1(c.y) + 'Z'; }
      bars[2].setAttribute('d', slab(2, v * c.k));
      frames.push(function (t) {
        var f = sweep(t + 1.5), a = series(v, f), over = [a.vl, a.vc].map(function (q) { return clamp((q - v) / v); });
        [a.vl, -a.vc].forEach(function (q, i) {
          bars[i].setAttribute('d', slab(i, q * c.k)); glow[i].setAttribute('d', slab(i, q * c.k)); show(glow[i], over[i] * (0.6 + 0.4 * Math.sin(t * 5)));
          place(says[i].box, 0, i ? Math.max(c.y + 4, c.y - q * c.k) + c.size * 1.3 : c.y - q * c.k - 14); says[i].say(num(Math.abs(q), 0) + ' V');
        });
      });
    }

    /* ---------- 4. beads swing hard round the loop and barely move in the supply ---------- */
    function parallelSketch() {
      var c = p.loop, g = top(), k = 22 / c.t.l, q = p.graph, halo = path(g, 'M0 0', CORAL, 4), up = c.mid - c.half - 3, down = c.mid + c.half + 3;
      var ring = [beads(g, [[c.xl, up], [c.xl, c.top], [c.xc, c.top], [c.xc, up]], '#ffd3a6'), beads(g, [[c.xc, down], [c.xc, c.foot], [c.xl, c.foot], [c.xl, down]], '#ffd3a6')];
      var feed = [beads(g, [[c.sx, c.mid - c.rad - 3], [c.sx, c.top], [c.xr, c.top], [c.xr, up]], PALE_V), beads(g, [[c.xr, down], [c.xr, c.foot], [c.sx, c.foot], [c.sx, c.mid + c.rad + 3]], PALE_V)];
      // At resonance the supply feeds only the losses, so no net current flows along the wires between R and L.
      frames.push(function (t) { // loop current is a quarter cycle away from the supply current
        var w = t * TAU / 4, r = 15 + 9 * (0.5 - 0.5 * Math.cos(t * TAU / 2)), x = q.X(FR), y = q.Y(c.t.i);
        ring.forEach(function (f) { f(Math.sin(w) * c.t.l * k); }); feed.forEach(function (f) { f(-Math.cos(w) * c.t.i * k); });
        halo.setAttribute('d', route(round(x, y, r, r, 0, TAU, 0))); show(halo, 1 - (r - 15) / 12);
      });
    }

    /* ---------- 5. three arrows cancel above, and stack up below ---------- */
    function harmonicsSketch() {
      var c = p.parts3, T = 12, g = top(), beam = path(g, seg(0, c.y1 - c.a1 - 6, 0, c.y2 + c.a2 * 3 + 6), GREY, 2.5), dots = ACTIVE.map(function (a) { return dot(g, 8, a); }), zero = dot(g, 9, NEUTRAL, INK);
      var stack = ACTIVE.map(function (a) { return path(g, 'M0 0', a, 9); }), total = dot(g, 10, NEUTRAL, INK), read = reader(3, 1.5);
      stack.forEach(function (el) { el.style.strokeLinecap = 'butt'; });
      frames.push(function (t) {
        var u = wrap(t, T) / T, x = c.x + c.w * u, one = c.a2 * Math.sin(3 * TAU * u);
        place(beam, x, 0); place(zero, x, c.y1); place(total, x, c.y2 - 3 * one);
        dots.forEach(function (d, n) { place(d, x, c.y1 - c.a1 * Math.sin(TAU * u - n * TAU / 3)); stack[n].setAttribute('d', seg(x, c.y2 - n * one, x, c.y2 - (n + 1) * one)); });
        read.at(wrap(t, read.T));
      });
    }

    /* ---------- 6. ripples run along the bars into the bank until the fuse link melts ---------- */
    function jobSketch() {
      var c = p.bank, T = 13, BLOW = 8, g = top(), read = reader(3, 1), mid = c.fy + c.fh / 2, x = c.at[2];
      hide('link');
      var hot = path(after('link'), seg(x, c.fy + 6, x, c.fy + c.fh - 6), CORAL, 5), cold = path(after('link'), seg(x, c.fy + 6, x, c.fy + c.fh - 6), COPPER, 5);
      var ends = path(after('link'), seg(x, c.fy + 5, x, c.fy + 13) + seg(x, c.fy + c.fh - 13, x, c.fy + c.fh - 5), COPPER, 6), flash = path(g, [0, 1, 2, 3, 4, 5].map(function (i) { var a = i * TAU / 6 + 0.3; return seg(x + Math.cos(a) * 24, mid + Math.sin(a) * 24, x + Math.cos(a) * 40, mid + Math.sin(a) * 40); }).join(''), PAINT, 6);
      function ripple(from, to, y1, y2, shift) { // small quick wave travelling from a load up to the bars and across to the bank
        var pts = [], up = y1 - c.y, all = up + (to - from), i, n = 90;
        for (i = 0; i <= n; i++) { var s = all * i / n, w = 6 * Math.sin(s * TAU / 26 - shift) * Math.min(1, i / 6, (n - i) / 6); pts.push(s < up ? [from + w, y1 - s] : [from + s - up, y2 + w]); }
        return route(pts);
      }
      var waves = [0, 1].map(function (i) { return path(g, 'M0 0', i ? '#d98a00' : BLUE, 4); });
      frames.push(function (t) {
        var u = wrap(t, T), heat = ease(u / BLOW), blown = u > BLOW ? 1 : 0, on = blown ? 1 - ease((u - BLOW) / 0.4) : 1;
        waves.forEach(function (el, i) { el.setAttribute('d', ripple(c.at[i], x, c.low, c.y + (i ? 13 : -13), t * 9)); show(el, on); });
        show(cold, blown ? 0 : 1 - heat); show(hot, blown ? 0 : heat); hot.style.strokeWidth = String(n1(5 + 5 * heat)); show(ends, blown);
        show(flash, blown ? 1 - (u - BLOW) / 1.2 : 0);
        read.at(wrap(t, read.T));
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
    try { [meetSketch, peakSketch, dangerSketch, parallelSketch, harmonicsSketch, jobSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     Points 1 to 4 are worked at the resonant frequency, so they open on a test supply set to it. Its label says so.
     The lesson itself still starts on the nominal supply at the mains frequency. */
  var POINTS = [
    { freq: 'fr' },                                      // XL equals XC
    { freq: 'fr' },                                      // on the peak, nominal supply
    { freq: 'fr', supply: 'site' },                      // the two tall voltages, at the site voltage
    { freq: 'fr', scene: 'parallel', phase: 45 },        // coil and capacitors side by side: low supply current, high loop current
    { scene: 'harmonics', phase: 30 },                   // third harmonic at its peak in the neutral
    { scene: 'bank', phase: 90 }                         // drives, LED lights and a fused capacitor bank
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('AC-06 preset point must be 1 to ' + POINTS.length);
    return {
      scene: q.scene || 'sweep', supply: q.supply || 'nominal', freq: q.freq || 'mains', fuse: 'whole',
      ohms: R, milli: Math.round(HENRY * 1000), micro: Math.round(FARAD * 1e6), third: SHARE * 100, angle: 0, playing: true,
      phase: q.phase === undefined ? (FR - FROM) / (TO - FROM) * 360 : q.phase // where the resonant frequency sits in the 2D & Graphs sweep
    };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['ac-06'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
