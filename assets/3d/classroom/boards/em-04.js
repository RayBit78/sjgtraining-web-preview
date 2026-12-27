/* ENG-EMT-001 · Studio v1 rollout · boards/em-04.js · LESSON-EM-04
   Three phase windings build a rotating magnetic field. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['em-04'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. L1 red, L2 white with a dark edge, L3 blue and teal total, as in labs/em-04.js.
   Bearings are clockwise from the top, seen from the front, and use the same sums as the lab. Teaching sketches, not design data. */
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
    '\u03c9': [68, '14,43 4,64 8,92 21,99 32,86 34,62|34,62 36,88 47,99 60,90 64,64 53,43'],
    '?': [48, '5,20 16,2 34,3 43,20 38,38 24,52 22,70|22,93 24,98'],
    '\u03c4': [50, '3,48 14,42 47,41|27,42 22,78 28,97 41,93'],
    '\u0394': [68, '34,2 4,99! 64,98! 35,3'],
    '\u03a9': [74, '4,99 26,98! 9,68 7,36 22,8 37,1 52,8 67,36 64,68 47,98! 70,99']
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
  // Named groups of strokes, so the moving sketch never has to guess which ink is which.
  pen.part = function (name, draw) {
    var from = this.strokes.length;
    draw.call(this);
    var list = this.parts[name] || (this.parts[name] = []);
    for (var i = from; i < this.strokes.length; i++) list.push(i);
    return this;
  };

  /* ---------- lesson colours and sums, the same as labs/em-04.js ---------- */
  var FIELD = '#0a6a80', PALE_FIELD = '#bfe3ea', EDGE = '#33464f', PAINT = '#ffb000', SPARE = '#dfe5e9';
  var PHASE = [{ name: 'L1', ink: '#c4262e' }, { name: 'L2', ink: PAPER }, { name: 'L3', ink: '#1f3f9b' }], WINDING = ['U', 'V', 'W'], HZ = 50, RAD = Math.PI / 180;
  function wave(k, deg) { return Math.sin((deg - 120 * k) * RAD); }
  function wordInk(k) { return k === 1 ? EDGE : PHASE[k].ink; }
  // The point r from the centre at a bearing, clockwise from the top.
  function polar(cx, cy, r, bearing) { return [cx + r * Math.sin(bearing * RAD), cy - r * Math.cos(bearing * RAD)]; }
  function arcBetween(cx, cy, r, from, to, fine) { var out = [], n = Math.max(3, Math.ceil(Math.abs(to - from) / (fine || 24))); for (var i = 0; i <= n; i++) out.push(polar(cx, cy, r, from + (to - from) * i / n)); return out; }
  // Tip-to-tail corners, from the centre, for a supply angle. Swapped leads give V the L3 current and W the L2 current.
  function chain(cx, cy, unit, deg, swapped) {
    var feed = swapped ? [0, 2, 1] : [0, 1, 2], out = [[cx, cy]];
    feed.forEach(function (f, i) { var b = i * 120 * RAD, v = wave(f, deg) * unit, a = out[i]; out.push([a[0] + v * Math.sin(b), a[1] - v * Math.cos(b)]); });
    return out;
  }
  function lineOf(p, k, pts, width) { // a supply line. White gets a dark edge so it shows on the board
    if (k === 1) p.path(pts, EDGE, width + 5);
    return p.path(pts, PHASE[k].ink, width);
  }
  function force(p, k, a, b, width) { // a winding field arrow in its supply colour
    var len = Math.hypot(b[0] - a[0], b[1] - a[1]), tip = Math.min(width * 2.4, len * 0.42);
    if (len < 8) return p;
    if (k === 1) p.arrow([a, b], EDGE, width + 5, tip);
    return p.arrow([a, b], PHASE[k].ink, width, tip);
  }
  function blockAt(cx, cy, bearing, r0, r1, half) { // a square block standing on the ring, pointing in
    var b = bearing * RAD, s = Math.sin(b), c = Math.cos(b);
    return [[r0, -half], [r1, -half], [r1, half], [r0, half]].map(function (q) { return [cx + q[0] * s + q[1] * c, cy - q[0] * c + q[1] * s]; });
  }
  // Stator from the front: a fixed ring, six poles, three windings. only: one winding in colour.
  function stator(p, cx, cy, R, size, only) {
    p.oval(cx, cy, R, R, INK, 5, STEEL); p.oval(cx, cy, R * 0.82, R * 0.82, INK, 4, PAPER);
    WINDING.forEach(function (name, k) {
      [0, 180].forEach(function (side) { p.poly(blockAt(cx, cy, k * 120 + side, R * 0.56, R * 0.84, R * 0.085), INK, 3, STEEL2); });
      p.part('wind' + k, function () { [0, 180].forEach(function (side) { p.poly(blockAt(cx, cy, k * 120 + side, R * 0.62, R * 0.78, R * 0.17), EDGE, 4, only === undefined || only === k ? PHASE[k].ink : SPARE); }); });
      var at = polar(cx, cy, R + size * (k ? 1 : 0.75), k * 120);
      p.text(name, at[0], at[1] + size * 0.46, size, { align: 'centre', bold: true });
    });
    p.stator = { cx: cx, cy: cy, R: R };
  }
  // Supply comes from the one country profile in shell/course.js.
  function supply() {
    var ecd = typeof window !== 'undefined' && window.ECD, au = ecd && ecd.course && ecd.course.countries && ecd.course.countries.AU || {};
    return { line: au.lineVolts || 400, phase: au.phaseVolts || 230, siteLine: au.siteLineVolts || 415, sitePhase: au.sitePhaseVolts || 240, hertz: au.hertz || 50 };
  }
  // Two separate labels, the same as boards/mch-01.js. Clause and edition stay TBC until checked.
  function standards(p, x, y, gap) {
    p.text('Standard: AS/NZS TBC', x, y, 23, { color: GREY });
    p.text('Standard: IEC TBC', x + gap, y, 23, { color: GREY });
  }
  // Small dial with the total field in teal.
  function dial(p, name, cx, cy, R, bearing, tags) {
    p.oval(cx, cy, R, R, INK, 4, '#fbfdfe');
    if (tags) WINDING.forEach(function (w, k) { var q = polar(cx, cy, R + tags * (k ? 1.1 : 0.8), k * 120); p.text(w, q[0], q[1] + tags * 0.46, tags, { align: 'centre', bold: true }); });
    p.part(name, function () { p.arrow([[cx, cy], polar(cx, cy, R * 0.82, bearing)], FIELD, 8, 20); });
    p.oval(cx, cy, 5, 5, INK, 4, INK);
    p.dials.push({ name: name, cx: cx, cy: cy, R: R, at: bearing });
  }

  /* ---------- 1. three fixed windings ---------- */
  function windings(p, tall) {
    var v = supply(), nominal = v.phase + '/' + v.line + ' V nominal at ' + v.hertz + ' Hz', site = v.sitePhase + '/' + v.siteLine + ' V still very standard on site';
    function spacing(size) {
      var s = p.stator;
      [0, 1, 2].forEach(function (k) {
        p.part('gap' + k, function () { p.arrow(arcBetween(s.cx, s.cy, s.R * 0.47, k * 120 + 10, k * 120 + 108), GREEN, 5, 14); });
        var q = polar(s.cx, s.cy, s.R * 0.26, k * 120 + 60);
        p.text('120\u00b0', q[0], q[1] + size * 0.4, size, { align: 'centre', color: GREEN, bold: true });
      });
    }
    function feeds(x, y, gap, size, len) {
      p.feeds = [];
      PHASE.forEach(function (f, k) {
        var at = y + gap * k;
        p.part('feed' + k, function () { lineOf(p, k, [[x, at], [x + len, at]], 10); });
        p.text(f.name + ' feeds ' + WINDING[k], x + len + 24, at + size * 0.42, size);
        p.feeds.push({ x: x, y: at, w: len });
      });
    }
    if (tall) {
      p.title(['Three fixed windings'], 34, 62, 42, FIELD);
      p.text('A look ahead: just watch for now', 300, 124, 26, { align: 'centre', swipe: HI.yellow });
      stator(p, 300, 338, 154, 30); spacing(24);
      p.text('Stator: the fixed outer part', 34, 548, 26);
      p.text('Each winding sits on two opposite poles', 34, 584, 24);
      feeds(40, 624, 36, 26, 90);
      p.text('They', 390, 634, 28, { bold: true }); p.text('never move', 390, 670, 28, { bold: true });
      p.text(nominal, 300, 736, 23, { align: 'centre' }); p.text(site, 300, 765, 23, { align: 'centre' });
      standards(p, 30, 795, 296);
      return;
    }
    p.title(['Three fixed windings, 120\u00b0 apart'], 50, 74, 46, FIELD);
    stator(p, 290, 362, 186, 34); spacing(29);
    p.text('A look ahead: just watch for now', 600, 158, 29, { swipe: HI.yellow });
    p.text('Stator: the fixed outer part', 600, 214, 29);
    p.text('Each winding sits on two opposite poles', 600, 258, 28);
    p.text('The windings never move', 600, 312, 32, { bold: true });
    feeds(606, 356, 46, 30, 120);
    p.text(nominal, 600, 508, 26); p.text(site, 600, 545, 26);
    standards(p, 600, 582, 300);
  }

  /* ---------- 2. three currents, one after another ---------- */
  var MARK = 90; // supply angle drawn on the board
  function wavePoints(g, k, from, to, n) { var out = []; for (var i = 0; i <= n; i++) { var d = from + (to - from) * i / n; out.push([g.x + g.w * d / 360, g.y - g.h * wave(k, d)]); } return out; }
  function waves(p, tall) {
    function graph(x, y, w, h, size) {
      var g = p.g = { x: x, y: y, w: w, h: h };
      p.line(x, y - h - 14, x, y + h + 10, INK, 4); p.line(x, y, x + w, y, GREY, 3);
      p.text('+', x - 14, y - h + size * 0.5, size, { align: 'right' }); p.text('0', x - 14, y + size * 0.45, size, { align: 'right' }); p.text('\u2212', x - 14, y + h + size * 0.5, size, { align: 'right' });
      PHASE.forEach(function (f, k) {
        p.part('wave' + k, function () { lineOf(p, k, wavePoints(g, k, 0, 360, 24), 5); });
        p.text(f.name, x + w * (90 + 120 * k) / 360, y - h - 16, size + 4, { align: 'centre', bold: true, color: wordInk(k) });
      });
      [90, 210, 330].forEach(function (d) { p.line(x + w * d / 360, y + h + 6, x + w * d / 360, y + h + 18, INK, 4); p.text(d + '\u00b0', x + w * d / 360, y + h + 24 + size, size, { align: 'centre' }); });
      p.part('cursor', function () { p.line(x + w * MARK / 360, y - h - 6, x + w * MARK / 360, y + h + 4, COPPER, 4); });
    }
    function bars(x, step, y, h, size) {
      p.bars = [];
      p.line(x - 52, y, x + step * 2 + 52, y, INK, 4);
      PHASE.forEach(function (f, k) {
        var v = wave(k, MARK), at = x + step * k, top = v > 0 ? y - h * v : y;
        p.part('bar' + k, function () { p.box(at - 27, top, 54, h * Math.abs(v), EDGE, 4, f.ink, 3); });
        p.part('value', function () { p.text(String(Math.round(v * 100)).replace('-', '\u2212') + '%', at, y + h + size * 1.5, size, { align: 'centre' }); });
        p.text(f.name, at, y + h + size * 2.85, size, { align: 'centre', bold: true, color: wordInk(k) });
        p.bars.push({ x: at, y: y, h: h, ty: y + h + size * 1.5, size: size });
      });
    }
    if (tall) {
      p.title(['Three currents take turns'], 34, 62, 38, COPPER);
      graph(76, 230, 484, 78, 24);
      p.text('Peaks are 120\u00b0 apart', 300, 398, 28, { align: 'centre', swipe: HI.yellow });
      p.text('One cycle is 360\u00b0', 300, 438, 25, { align: 'centre' });
      p.part('when', function () { p.text('At 90\u00b0', 34, 520, 29, { bold: true, color: COPPER }); }); p.part('peakNote', function () { p.text('L1 is at', 34, 560, 24); p.text('its peak', 34, 590, 24); });
      bars(262, 116, 552, 72, 25);
      p.text('Minus: the current flows the other way', 300, 738, 24, { align: 'centre' });
      p.text('Peak order: L1, then L2, then L3', 300, 778, 25, { align: 'centre', bold: true });
      return;
    }
    p.title(['Three currents take turns'], 50, 74, 46, COPPER);
    graph(100, 296, 620, 120, 28);
    bars(884, 116, 290, 106, 27);
    p.part('when', function () { p.text('At 90\u00b0', 1000, 150, 31, { align: 'centre', bold: true, color: COPPER }); });
    p.text('Peaks are 120\u00b0 apart: L1, then L2, then L3', 50, 526, 30, { swipe: HI.yellow });
    p.text('One cycle is 360\u00b0', 830, 526, 28);
    p.text('Minus: the current flows the other way', 50, 576, 27);
  }

  /* ---------- 3. winding U on its own ---------- */
  var FRAMES = [0, 90, 180, 270];
  function pulse(p, tall) {
    function big(cx, cy, R, size) {
      stator(p, cx, cy, R, size, 0);
      p.line(cx, cy - R * 0.5, cx, cy + R * 0.5, GREY, 3);
      p.part('push', function () { p.arrow([[cx, cy], [cx, cy - R * 0.5]], PHASE[0].ink, 11, 24); });
      p.oval(cx, cy, 6, 6, INK, 4, INK);
    }
    function strip(x, step, y, h, size, words) {
      p.cells = [];
      FRAMES.forEach(function (d, i) {
        var at = x + step * i, v = Math.round(wave(0, d));
        p.box(at - step * 0.42, y - h - 16, step * 0.84, h * 2 + 32, GREY, 3, '#fbfdfe', 6);
        p.line(at, y - h, at, y + h, SPARE, 4);
        if (v) p.arrow([[at, y], [at, y - h * v]], PHASE[0].ink, 8, 19); else p.oval(at, y, 6, 6, INK, 4, PHASE[0].ink);
        p.text(d + '\u00b0', at, y + h + 24 + size, size, { align: 'centre', bold: true });
        p.text(words[i], at, y + h + 28 + size * 2.2, size, { align: 'centre' });
        p.cells.push({ x: at - step * 0.42, y: y - h - 16, w: step * 0.84, h: h * 2 + 32, at: d });
      });
    }
    var words = ['zero', 'up', 'zero', 'down'];
    if (tall) {
      p.title(['One winding only pulses'], 34, 62, 40, PHASE[0].ink);
      big(180, 272, 126, 28);
      p.text('Only U is on', 356, 214, 28, { bold: true, color: PHASE[0].ink }); p.text('L1 feeds it', 356, 254, 26); p.part('drawn', function () { p.text('Drawn at 90\u00b0', 356, 294, 26); });
      strip(98, 134, 500, 52, 24, words);
      p.text('Grows, shrinks, then reverses', 300, 684, 27, { align: 'centre' });
      p.text('Always along the same line', 300, 724, 27, { align: 'centre' });
      p.text('On its own it does not turn', 300, 772, 30, { align: 'centre', bold: true, swipe: HI.yellow });
      return;
    }
    p.title(['One winding only pulses'], 50, 74, 46, PHASE[0].ink);
    big(260, 346, 172, 34);
    p.text('Only U is on, fed by L1', 260, 574, 27, { align: 'centre', color: PHASE[0].ink, bold: true });
    strip(630, 146, 234, 66, 27, words);
    p.text('Grows, shrinks, then reverses', 560, 448, 31);
    p.text('Always along the same line', 560, 500, 31);
    p.text('On its own it does not turn', 560, 562, 35, { bold: true, swipe: HI.yellow });
  }

  /* ---------- 4. the three fields added tip to tail ---------- */
  var SHOWN = 135; // a supply angle where all three arrows can be seen
  function adding(p, tall) {
    p.dials = [];
    function big(cx, cy, unit, size) {
      var c = chain(cx, cy, unit, SHOWN);
      p.oval(cx, cy, unit * 1.5, unit * 1.5, '#8fc3ce', 4, '#fbfdfe');
      WINDING.forEach(function (w, k) { var q = polar(cx, cy, unit * 1.5 + size * (k ? 1.05 : 0.8), k * 120); p.text(w, q[0], q[1] + size * 0.46, size, { align: 'centre', bold: true }); });
      p.part('total', function () { p.arrow([c[0], c[3]], FIELD, 12, 28); });
      [0, 1, 2].forEach(function (k) { p.part('add' + k, function () { force(p, k, c[k], c[k + 1], 6); }); });
      p.oval(cx, cy, 6, 6, INK, 4, INK);
      p.arrow(arcBetween(cx, cy, unit * 1.5 + 18, 32, 78), FIELD, 5, 17);
      p.sum = { cx: cx, cy: cy, unit: unit };
    }
    function row(x, step, y, R, size) {
      [0, 1, 2].forEach(function (k) {
        dial(p, 'peak' + k, x + step * k, y, R, k * 120, size);
        p.text(PHASE[k].name + ' peak', x + step * k, y + R + size * 2.5, size, { align: 'centre', bold: true, color: wordInk(k) });
      });
    }
    if (tall) {
      p.title(['Together, the field turns'], 34, 62, 39, FIELD);
      big(196, 290, 94, 28);
      p.text('Add them', 380, 176, 27); p.text('tip to tail', 380, 210, 27);
      p.text('Teal = total', 380, 270, 27, { bold: true, color: FIELD });
      p.text('Always 1.5\u00d7', 380, 330, 27, { bold: true, swipe: HI.yellow }); p.text('one peak', 380, 366, 27);
      row(112, 188, 542, 54, 24);
      p.text('Each peak pulls the total to a new place', 300, 706, 24, { align: 'centre' });
      p.text('2-pole field: one turn each cycle', 300, 754, 28, { align: 'centre', bold: true, swipe: HI.green });
      return;
    }
    p.title(['Together, the field turns'], 50, 74, 46, FIELD);
    big(276, 366, 118, 32);
    p.text('Add the three fields tip to tail', 560, 154, 29);
    p.text('Teal is the total: always 1.5\u00d7 one peak', 560, 202, 29, { swipe: HI.yellow });
    row(650, 200, 326, 60, 26);
    p.text('Each peak pulls the total to a new place', 560, 504, 28);
    p.text('2-pole field: one full turn each cycle', 560, 560, 30, { bold: true, swipe: HI.green });
  }

  /* ---------- 5. swap two leads ---------- */
  function swapping(p, tall) {
    p.dials = []; p.leads = [[], []];
    function panel(side, x, y, step, drop, size, cx, cy, R) { // posts from x, dial centre
      var feed = side ? [0, 2, 1] : [0, 1, 2];
      feed.forEach(function (f, k) {
        var pts = [[x + step * f, y + 20], [x + step * f, y + 32], [x + step * k, y + drop - 32], [x + step * k, y + drop - 20]];
        p.part('lead' + side, function () { lineOf(p, f, pts, 7); });
        p.leads[side].push(pts);
      });
      [0, 1, 2].forEach(function (k) {
        p.text(PHASE[k].name, x + step * k, y + size * 0.4, size, { align: 'centre', bold: true, color: wordInk(k) });
        p.text(WINDING[k], x + step * k, y + drop + size * 0.55, size, { align: 'centre', bold: true });
      });
      dial(p, 'way' + side, cx, cy, R, 0);
      p.arrow(arcBetween(cx, cy, R + 17, side ? -28 : 28, side ? -96 : 96), CORAL, 6, 18);
      p.text(side ? 'Anticlockwise' : 'Clockwise', cx, cy + R + 22 + size, size, { align: 'centre', bold: true });
    }
    if (tall) {
      p.title(['Swap two, it reverses'], 34, 62, 42, CORAL);
      p.text('In order', 34, 134, 28, { bold: true }); panel(0, 66, 178, 88, 138, 27, 438, 206, 62);
      p.text('L2 and L3 swapped', 34, 380, 28, { bold: true, swipe: HI.coral }); panel(1, 66, 428, 88, 138, 27, 438, 446, 62);
      p.text('Pump or fan running backwards?', 34, 622, 26, { bold: true });
      p.text('Two supply phases may be swapped', 34, 656, 25);
      p.text('Motor stopped, isolated, proved dead', 34, 704, 25, { color: CORAL, bold: true });
      p.text('Record the connections first', 34, 740, 25, { swipe: HI.yellow });
      p.text('Seen from the front. Same speed', 34, 780, 23);
      return;
    }
    p.title(['Swap two leads, the field reverses'], 50, 74, 46, CORAL);
    p.text('In order', 50, 152, 30, { bold: true }); panel(0, 90, 204, 100, 160, 29, 440, 238, 78);
    p.text('L2 and L3 swapped', 640, 152, 30, { bold: true, swipe: HI.coral }); panel(1, 680, 204, 100, 160, 29, 1040, 238, 78);
    p.text('Pump or fan running backwards?', 50, 448, 29, { bold: true }); p.text('Two supply phases may be swapped', 590, 448, 28);
    p.text('Motor stopped, supply isolated and proved dead first', 50, 498, 28, { color: CORAL, bold: true });
    p.text('Record the original connections before you disconnect', 50, 544, 27, { swipe: HI.yellow });
    p.text('Seen from the front. The speed stays the same', 50, 586, 24);
  }

  /* ---------- 6. synchronous speed ---------- */
  var SETS = [2, 4, 6], CYCLES = 6;
  function speeds(p, tall) {
    p.rings = [];
    function ring(k, cx, cy, R, size) {
      var poles = SETS[k], i, a, wide = 360 / poles, half = wide * [0.34, 0.27, 0.17][k];
      p.oval(cx, cy, R, R, INK, 5, STEEL);
      p.part('ring' + k, function () { for (i = 0; i < poles; i++) p.path(arcBetween(cx, cy, R * 0.75, wide * i - half, wide * i + half), i % 2 ? HI.blue : HI.coral, r(R * 0.34)); });
      p.oval(cx, cy, R * 0.5, R * 0.5, INK, 4, PAPER);
      for (i = 0; i < poles; i++) (function (i) { a = polar(cx, cy, R * 0.75, wide * i); p.part('pole' + k + i, function () { p.text(i % 2 ? 'S' : 'N', a[0], a[1] + size * 0.46, size, { align: 'centre', bold: true, color: i % 2 ? BLUE : CORAL }); }); }(i));
      p.part('hand' + k, function () { p.arrow([[cx, cy], polar(cx, cy, R * 0.42, 0)], FIELD, 7, 14); });
      p.oval(cx, cy, 5, 5, INK, 4, INK);
      p.rings.push({ cx: cx, cy: cy, R: R, poles: poles });
    }
    function turns(k, x, y, size, o) { p.part('turns', function () { p.text(CYCLES / (SETS[k] / 2) + ' turns', x, y, size, o); }); p.rings[k].say = [x, y, size, o]; }
    if (tall) {
      p.title(['How fast does it turn?'], 34, 62, 42, FIELD);
      p.text('N_s = 120 \u00d7 f \u00f7 p', 300, 150, 46, { align: 'centre', bold: true, swipe: HI.yellow });
      p.text('p = number of poles. At f = 50 Hz:', 300, 206, 25, { align: 'centre' });
      SETS.forEach(function (n, k) {
        var y = 296 + 138 * k;
        ring(k, 98, y, 60, 23);
        p.text(n + ' poles', 184, y - 22, 27, { bold: true });
        p.text('120 \u00d7 50 \u00f7 ' + n, 184, y + 18, 27); p.text('= ' + 6000 / n + ' rpm', 366, y + 18, 31, { bold: true });
        turns(k, 184, y + 54, 24, { color: FIELD });
      });
      p.text('Turns counted over the same 6 cycles', 34, 672, 24, { color: FIELD });
      p.text('120 = 60 seconds \u00d7 2 poles in a pair', 34, 712, 25); p.text('Not the 120\u00b0 between windings', 34, 748, 25, { color: CORAL });
      p.text('3D Machine shows the 2-pole field', 34, 784, 23);
      return;
    }
    p.title(['How fast does it turn?'], 50, 74, 46, FIELD);
    p.text('N_s = 120 \u00d7 f \u00f7 p', 620, 84, 46, { bold: true, swipe: HI.yellow });
    p.text('p = number of poles', 620, 136, 26); p.text('At f = 50 Hz', 940, 136, 26);
    SETS.forEach(function (n, k) {
      var x = 210 + 385 * k;
      ring(k, x - 68, 246, 84, 26);
      p.text(n + ' poles', x + 34, 226, 30, { bold: true });
      turns(k, x + 34, 272, 27, { color: FIELD });
      p.text('120 \u00d7 50 \u00f7 ' + n, x, 378, 29, { align: 'centre' }); p.text('= ' + 6000 / n + ' rpm', x, 426, 36, { align: 'centre', bold: true });
    });
    p.text('Turns counted over the same 6 cycles', 50, 486, 26, { color: FIELD }); p.text('More poles, slower field', 690, 486, 29, { bold: true, swipe: HI.green });
    p.text('120 = 60 seconds \u00d7 2 poles in a pair', 50, 532, 27); p.text('Not the 120\u00b0 between windings', 690, 532, 27, { color: CORAL });
    p.text('3D Machine shows the 2-pole field', 50, 576, 25);
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: windings, title: 'Three Fixed Windings', about: function () { var v = supply(); return 'A look ahead at where magnetism leads. The stator is the fixed outer part of a motor. Three windings, U, V and W, sit 120 degrees apart. Each one sits on two opposite poles. L1, drawn red, feeds U. L2, drawn white with a dark edge, feeds V. L3, drawn blue, feeds W. The windings never move. Australian supply: ' + v.phase + '/' + v.line + ' V nominal at ' + v.hertz + ' Hz, with ' + v.sitePhase + '/' + v.siteLine + ' V still very standard on site. Standard: AS/NZS TBC. Standard: IEC TBC.'; } },
    { draw: waves, title: 'Three Currents Take Turns', description: 'Three sine waves over one cycle of 360 degrees. L1 peaks at 90 degrees, L2 at 210 degrees and L3 at 330 degrees, so the peaks are 120 degrees apart. At 90 degrees L1 is at 100% of its peak, and L2 and L3 are each at minus 50%. Minus means the current flows the other way.' },
    { draw: pulse, title: 'One Winding Only Pulses', description: 'Only winding U is on, fed by L1. At 0 degrees its field is zero. At 90 degrees it points up at full strength. At 180 degrees it is zero again. At 270 degrees it points down at full strength. The field grows, shrinks and reverses along one line. On its own it does not turn.' },
    { draw: adding, title: 'Together, the Field Turns', description: 'The three winding fields are placed tip to tail, drawn at a supply angle of 135 degrees. The arrow from start to finish, in teal, is the total field. With balanced currents it always stays 1.5 times the peak of one winding. When L1 peaks the total points to U. When L2 peaks it points to V. When L3 peaks it points to W. In this 2-pole picture the field makes one full turn each cycle, clockwise seen from the front.' },
    { draw: swapping, title: 'Swap Two Leads, the Field Reverses', description: 'With L1, L2 and L3 feeding U, V and W in order, the field turns clockwise. With L2 and L3 swapped it turns anticlockwise at the same speed. Swapping any two of the three supply phases does this. Directions are seen from the front. A pump or fan that runs backwards after a changeover may have two supply phases swapped. On a real motor the change is made only with the motor stopped and the supply isolated and proved dead. Record the original connections before anything is disconnected. This is not an instruction to work on live equipment.' },
    { draw: speeds, title: 'Worked Example: Synchronous Speed', description: 'Synchronous speed N s equals 120 times frequency divided by the number of poles. At 50 hertz, 2 poles give 120 times 50 divided by 2, which is 3000 rpm. 4 poles give 1500 rpm. 6 poles give 1000 rpm. Over the same 6 cycles the fields make 6, 3 and 2 turns, so more poles give a slower field. The 120 comes from 60 seconds in a minute times 2 poles in a pair. It is not the 120 degrees between windings. The 3D Machine shows the 2-pole field. Illustrative example only.' }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('EM-04 board index must be 0 to ' + (BOARDS.length - 1));
    var p = new Pen(portrait ? 600 : 1200, portrait ? 800 : 600);
    p.parts = {};
    b.draw(p, !!portrait);
    return p;
  }
  function boards(index, portrait) {
    var p = draw(index, portrait), b = BOARDS[index];
    return { title: b.title, description: b.about ? b.about() : b.description, width: p.w, height: p.h, strokes: p.strokes };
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

    var SPEED = 45; // supply degrees a second, the same as the lesson clock
    function lines(pts) { return pts.map(function (q, i) { return (i ? 'L' : 'M') + n1(q[0]) + ' ' + n1(q[1]); }).join(''); }
    // An arrow that can point anywhere. Too short to see means nothing is drawn.
    function ray(g, color, width, edge) {
      var wide = edge ? path(g, 'M0 0', edge, width + 5) : null, main = path(g, 'M0 0', color, width);
      return function (a, b) {
        var len = Math.hypot(b[0] - a[0], b[1] - a[1]), on = len > 3, h = Math.min(width * 2.4, len * 0.6), n = Math.atan2(b[1] - a[1], b[0] - a[0]), d = 'M0 0';
        if (on) d = lines([a, b]) + lines([[b[0] - Math.cos(n - 0.5) * h, b[1] - Math.sin(n - 0.5) * h], b, [b[0] - Math.cos(n + 0.5) * h, b[1] - Math.sin(n + 0.5) * h]]);
        [wide, main].forEach(function (el) { if (el) { el.setAttribute('d', d); show(el, on ? 1 : 0); } });
      };
    }
    function phaseRay(g, k, width) { return ray(g, PHASE[k].ink, width, k === 1 ? EDGE : null); }
    function near(a, b, wide) { var d = Math.abs(wrap(a - b + 180, 360) - 180); return ease(1 - d / wide); } // 1 when two bearings meet

    /* ---------- 1. the windings stay put while their currents rise and fall ---------- */
    function windingSketch() {
      var s = p.stator, lit = [0, 1, 2].map(function (k) { // a glow behind each winding, as strong as its current
        var g = under('wind' + k);
        return [0, 180].map(function (side) { return path(g, lines(blockAt(s.cx, s.cy, k * 120 + side, s.R * 0.6, s.R * 0.8, s.R * 0.2)) + 'Z', PAINT, 9, PAINT); });
      });
      var runs = p.feeds.map(function (f, k) {
        var el = path(after('feed' + k), seg(f.x + 4, f.y, f.x + f.w - 4, f.y), k === 1 ? EDGE : PAPER, 3.5);
        el.style.strokeDasharray = '9 14';
        return el;
      });
      frames.push(function (t) {
        var deg = t * SPEED;
        [0, 1, 2].forEach(function (k) {
          var v = wave(k, deg);
          lit[k].forEach(function (el) { show(el, Math.abs(v)); });
          fade('wind' + k, 0.45 + 0.55 * Math.abs(v));
          runs[k].style.strokeDashoffset = String(n1(34 * (Math.cos((deg - 120 * k) * RAD) - Math.cos(-120 * k * RAD)))); // to and fro, as AC does
          fade('gap' + k, 0.3 + 0.7 * near(deg - 90, k * 120 + 60, 70)); // the next 120 degrees on the way round
        });
      });
    }

    /* ---------- 2. one moment on all three waves, and the same three currents as bars ---------- */
    function waveSketch() {
      var g = p.g;
      ['cursor', 'bar0', 'bar1', 'bar2', 'value', 'when'].forEach(hide);
      var over1 = after('cursor'), beam = path(over1, seg(0, g.y - g.h - 6, 0, g.y + g.h + 4), COPPER, 4);
      var dots = [0, 1, 2].map(function (k) { return dot(over1, 9, PHASE[k].ink, EDGE); });
      var tall = p.bars.map(function (b, k) { return { el: path(under('bar' + k), 'M0 0', EDGE, 4, PHASE[k].ink), say: live(after('bar' + k), b.x, b.ty, b.size, { align: 'centre' }) }; });
      var say = live(after('when'), portrait ? 34 : 1000, portrait ? 520 : 150, portrait ? 29 : 31, { align: portrait ? 'left' : 'centre', bold: true, color: COPPER });
      frames.push(function (t) {
        var deg = wrap(MARK + t * SPEED, 360), x = g.x + g.w * deg / 360;
        place(beam, x, 0);
        say('At ' + Math.floor(deg / 5 + 1e-6) * 5 + '\u00b0');
        if (p.parts.peakNote) fade('peakNote', near(deg, 90, 25));
        tall.forEach(function (b, k) {
          var v = wave(k, deg), q = p.bars[k], y = q.y - q.h * v, shown = Math.round(wave(k, Math.floor(deg / 5 + 1e-6) * 5) * 100);
          place(dots[k], x, g.y - g.h * v);
          b.el.setAttribute('d', lines([[q.x - 27, q.y], [q.x - 27, y], [q.x + 27, y], [q.x + 27, q.y]]) + 'Z');
          b.say((shown < 0 ? '\u2212' : '') + Math.abs(shown) + '%');
        });
      });
    }

    /* ---------- 3. winding U grows, shrinks and reverses on one line ---------- */
    function pulseSketch() {
      var s = p.stator, g = after('push'), up = ray(g, PHASE[0].ink, 11), marks = top();
      hide('push');
      if (p.parts.drawn) hide('drawn');
      var glow = [0, 180].map(function (side) { return path(under('wind0'), lines(blockAt(s.cx, s.cy, side, s.R * 0.6, s.R * 0.8, s.R * 0.2)) + 'Z', PAINT, 9, PAINT); });
      var boxes = p.cells.map(function (q) { return path(marks, lines([[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h]]) + 'Z', PAINT, 7); });
      frames.push(function (t) {
        var deg = MARK + t * SPEED, v = wave(0, deg);
        up([s.cx, s.cy], [s.cx, s.cy - s.R * 0.5 * v]);
        glow.forEach(function (el) { show(el, Math.abs(v)); });
        boxes.forEach(function (el, i) { show(el, near(deg, p.cells[i].at, 45)); });
      });
    }

    /* ---------- 4. the sum turns, and passes each winding as its current peaks ---------- */
    function sumSketch() {
      var s = p.sum;
      ['total', 'add0', 'add1', 'add2'].forEach(hide);
      var trail = path(under('total'), 'M0 0', PALE_FIELD, 12), g = after('add2'), whole = ray(g, FIELD, 12), adds = [0, 1, 2].map(function (k) { return phaseRay(g, k, 6); });
      var hubs = p.dials.map(function (d) { return path(under(d.name), 'M' + n1(d.cx - d.R) + ' ' + n1(d.cy) + 'A' + d.R + ' ' + d.R + ' 0 1 1 ' + n1(d.cx + d.R) + ' ' + n1(d.cy) + 'A' + d.R + ' ' + d.R + ' 0 1 1 ' + n1(d.cx - d.R) + ' ' + n1(d.cy) + 'Z', PAINT, 7, HI.yellow); });
      frames.push(function (t) {
        var deg = SHOWN + t * SPEED, c = chain(s.cx, s.cy, s.unit, deg), b = deg - 90, back = Math.min(100, t * SPEED + 0.1);
        whole(c[0], c[3]);
        adds.forEach(function (f, k) { f(c[k], c[k + 1]); });
        trail.setAttribute('d', lines(arcBetween(s.cx, s.cy, s.unit * 1.5, b - back, b, 4)));
        p.dials.forEach(function (d, k) { var n = near(b, d.at, 60); show(hubs[k], n); fade(d.name, 0.3 + 0.7 * n); });
      });
    }

    /* ---------- 5. the same start, two directions ---------- */
    function swapSketch() {
      var runs = p.leads.map(function (set, side) {
        var g = after('lead' + side);
        return set.map(function (pts, k) { var el = path(g, curve(pts), (side ? [0, 2, 1] : [0, 1, 2])[k] === 1 ? EDGE : PAPER, 2.8); el.style.strokeDasharray = '7 11'; return el; });
      });
      var trails = p.dials.map(function (d) { return path(under(d.name), 'M0 0', PALE_FIELD, 9); });
      frames.push(function (t) {
        var far = t * SPEED;
        p.dials.forEach(function (d, side) {
          var way = side ? -1 : 1, back = Math.min(90, far + 0.1);
          turn(d.name, wrap(way * far, 360), d.cx, d.cy);
          trails[side].setAttribute('d', lines(arcBetween(d.cx, d.cy, d.R * 0.82, way * (far - back), way * far, 4)));
          runs[side].forEach(function (el, k) { var f = side ? [0, 2, 1][k] : k, a = 90 - 120 * f; el.style.strokeDashoffset = String(n1(26 * (Math.cos((a + far) * RAD) - Math.cos(a * RAD)))); });
        });
      });
    }

    /* ---------- 6. the same 6 cycles for 2, 4 and 6 poles ---------- */
    function speedSketch() {
      var T = CYCLES * 4 + 2; // 4 seconds a cycle, then a short rest at the final count
      hide('turns');
      var says = p.rings.map(function (q) { return live(after('turns'), q.say[0], q.say[1], q.say[2], q.say[3]); });
      frames.push(function (t) {
        var cycles = Math.min(CYCLES, wrap(t, T) / 4);
        p.rings.forEach(function (q, k) {
          var n = cycles / (q.poles / 2), deg = n * 360;
          turn('ring' + k, wrap(deg, 360), q.cx, q.cy); turn('hand' + k, wrap(deg, 360), q.cx, q.cy);
          for (var i = 0; i < q.poles; i++) {
            var a = polar(0, 0, q.R * 0.75, i * 360 / q.poles), b = polar(0, 0, q.R * 0.75, i * 360 / q.poles + deg);
            move('pole' + k + i, 'translate(' + n2(b[0] - a[0]) + ' ' + n2(b[1] - a[1]) + ')');
          }
          says[k]((Math.floor(n * 10 + 1e-6) / 10).toFixed(1) + ' turns');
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
    try { [windingSketch, waveSketch, pulseSketch, sumSketch, swapSketch, speedSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work.
     phase is the supply angle drawn on the board. The 3D stator always shows a 2-pole field. ---------- */
  var POINTS = [
    { phase: 0 },                         // three fixed windings
    { phase: MARK },                      // L1 at its peak
    { phase: MARK, show: 'u' },           // winding U on its own
    { phase: SHOWN },                     // the tip-to-tail sum
    { phase: 90, leads: 'swapped' },      // both dials start at U. This one turns anticlockwise
    { phase: 90, poles: 2 }               // the 3000 rpm case, the one the 3D stator shows
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('EM-04 preset point must be 1 to ' + POINTS.length);
    return { leads: q.leads || 'normal', show: q.show || 'all', poles: q.poles || 4, hz: HZ, phase: q.phase, playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['em-04'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
