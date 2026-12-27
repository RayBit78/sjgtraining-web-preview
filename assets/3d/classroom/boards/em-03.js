/* ENG-EMT-001 · Studio v1 rollout · boards/em-03.js · LESSON-EM-03
   Inductance and back-EMF. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['em-03'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. Copper is current, purple is back-EMF, teal is field, as in the lesson.
   Values use the same practice coil as math/inductance.js. Teaching sketches, not design data. */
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

  /* ---------- lesson colours and numbers, the same meanings and sums as math/inductance.js ---------- */
  var AMP = COPPER, PALE_AMP = '#ffd3a6', EMF = '#7a48c2', PALE_EMF = '#dccdf5', FIELD = '#14808f', PALE_FIELD = '#bfe6ea', IRON = '#c3ccd4', FORMER = '#f6f9fb';
  var OHMS = 25, AMPS = 5, VOLTS = AMPS * OHMS, H_IRON = 0.5, H_AIR = 0.1, SPAN = 0.1; // 200 turns. Iron gives 5 times the air value
  var TAU_IRON = H_IRON / OHMS, TAU_AIR = H_AIR / OHMS, HOLD = 0.005, FALL = 0.01, FALL_SPAN = 0.03;
  function risen(t, tau) { return t > 0 ? 1 - Math.exp(-t / tau) : 0; }

  /* ---------- a coil seen from the side. Current goes in low on the left and leaves high on the right ---------- */
  function turnPoints(x, y, r, pitch, i) {
    var c = x + pitch * (i + 0.5), lean = Math.min(pitch * 0.5, 17); // the front half of a turn moves half a pitch along
    return [[c - lean / 2, y + r], [c - lean * 0.25, y + r * 0.7], [c + lean * 0.25, y - r * 0.7], [c + lean / 2, y - r]];
  }
  // Core only, so the live sketch can use the same shape.
  function corePoints(o) { return o.iron ? { x: o.x - 20, y: o.y - o.r * 0.62, w: o.w + 40, h: o.r * 1.24 } : { x: o.x - 5, y: o.y - o.r * 0.82, w: o.w + 10, h: o.r * 1.64 }; }
  function coil(p, name, o) { // o: x, y, w, r, n, iron, lead, ink
    var pitch = o.w / o.n, c = corePoints(o), i, a, b;
    p.part(name + 'Core', function () {
      p.box(c.x, c.y, c.w, c.h, o.iron ? INK : GREY, o.iron ? 4 : 3, o.iron ? IRON : FORMER, 5);
      if (o.iron) for (i = 1; i < 3; i++) p.line(c.x + 5, c.y + c.h * i / 3, c.x + c.w - 5, c.y + c.h * i / 3, GREY, 2);
    });
    a = turnPoints(o.x, o.y, o.r, pitch, 0)[0]; b = turnPoints(o.x, o.y, o.r, pitch, o.n - 1)[3];
    if (o.lead) p.part(name + 'In', function () { p.line(o.x - o.lead, a[1], a[0], a[1], AMP, o.ink || 6); });
    p.part(name, function () { for (i = 0; i < o.n; i++) p.path(turnPoints(o.x, o.y, o.r, pitch, i), AMP, o.ink || 6); });
    if (o.lead) p.part(name + 'Out', function () { p.line(b[0], b[1], o.x + o.w + o.lead, b[1], AMP, o.ink || 6); });
  }
  // Field loops above and below a coil. More loops, stronger field.
  function loopPoints(o, i, side) {
    var out = [], rx = o.w / 2 + 10 + i * 8, ry = o.r * 0.6 + 8 + i * 8, n;
    for (n = 0; n <= 10; n++) out.push([o.x + o.w / 2 - Math.cos(Math.PI * n / 10) * rx, o.y + side * (o.r * 0.5 + Math.sin(Math.PI * n / 10) * ry)]);
    return out;
  }
  function field(p, name, o, loops) {
    p.part(name, function () { [-1, 1].forEach(function (side) { for (var i = 0; i < loops; i++) p.path(loopPoints(o, i, side), FIELD, 3); }); });
  }
  function axes(p, x, y, w, h) { p.line(x, y - h - 12, x, y, INK, 4); p.line(x, y, x + w + 14, y, INK, 4); }

  /* ---------- 1. rising, steady and falling current ---------- */
  var CASES = [{ name: 'Current rising', way: -1 }, { name: 'Current steady', way: 0 }, { name: 'Current falling', way: 1 }];
  function fights(p, tall) {
    var say = [['Back-EMF pushes', 'against the current'], ['No change,', 'so no back-EMF'], ['Back-EMF tries to', 'keep it going']];
    p.cases = [];
    function one(k, gx, gy, gw, gh, cx, cy, r, w, size) { // graph corner and size, coil centre
      var c = CASES[k], lift = [[0, 1], [0.8, 0.8], [1, 0]][k];
      p.line(gx, gy - gh, gx, gy, INK, 4); p.line(gx, gy, gx + gw, gy, INK, 4);
      p.part('slope' + k, function () { p.line(gx + 5, gy - 5 - (gh - 12) * lift[0], gx + gw - 6, gy - 5 - (gh - 12) * lift[1], AMP, 7); });
      var o = { x: cx - w / 2, y: cy, w: w, r: r, n: 6, iron: true, lead: 46 }, top = cy - r - 30, low = cy + r + 32;
      coil(p, 'coil' + k, o);
      p.text('Current', cx - 146, top + size * 0.4, size, { color: AMP, bold: true });
      p.part('amp' + k, function () { p.arrow([[cx - 28, top], [cx + 142, top]], AMP, 6, 17); });
      p.text('Back-EMF', cx - 146, low + size * 0.4, size, { color: EMF, bold: true });
      p.part('emf' + k, function () {
        if (c.way) p.arrow(c.way < 0 ? [[cx + 142, low], [cx - 2, low]] : [[cx - 2, low], [cx + 142, low]], EMF, 7, 18);
        else p.text('none', cx + 22, low + size * 0.4, size, { color: EMF });
      });
      p.cases.push({ gx: gx + 5, gy: gy - 5, gw: gw - 11, gh: gh - 12, from: lift[0], to: lift[1], o: o });
    }
    if (tall) {
      p.title(['A coil fights change'], 34, 62, 42, EMF);
      CASES.forEach(function (c, k) {
        var y = 112 + 194 * k;
        p.text(c.name, 34, y + 28, 28, { bold: true });
        one(k, 44, y + 112, 176, 64, 420, y + 66, 27, 130, 24);
        p.text(say[k][0], 34, y + 144, 23); p.text(say[k][1], 34, y + 172, 23);
      });
      p.text('It opposes the change, not the current', 300, 722, 24, { align: 'centre', swipe: HI.yellow });
      p.text('Same coil: self-induction', 300, 757, 23, { align: 'centre' });
      p.text('Second coil nearby: mutual inductance', 300, 788, 23, { align: 'centre' });
      return;
    }
    p.title(['A coil fights change'], 50, 72, 46, EMF);
    CASES.forEach(function (c, k) {
      var x = 215 + 385 * k;
      p.text(c.name, x, 150, 31, { align: 'centre', bold: true });
      one(k, x - 100, 234, 200, 62, x, 330, 32, 150, 25);
      p.text(say[k][0], x, 446, 26, { align: 'centre' }); p.text(say[k][1], x, 480, 26, { align: 'centre' });
    });
    p.text('It opposes the change, not the current itself', 600, 535, 30, { align: 'centre', swipe: HI.yellow, bold: true });
    p.text('Same coil: self-induction. A second coil nearby: mutual inductance', 600, 582, 25, { align: 'centre' });
  }

  /* ---------- 2. the RL rise: 5 A final, 125 V DC practice supply ---------- */
  function circuit(p, x, y, w, h, size) {
    var sx = x + w * 0.18, rx = x + w * 0.52, rw = w * 0.26, mid = y + h / 2, cx = x + w * 0.4, cw = w * 0.32, i, pts = [];
    p.line(x, mid - 9, x, y, INK, 5); p.line(x, y, sx, y, INK, 5);
    p.part('blade', function () { p.line(sx, y, sx + 62, y, INK, 6); });
    p.oval(sx, y, 5, 5, INK, 4, PAPER); p.oval(sx + 62, y, 5, 5, INK, 4, PAPER);
    p.line(sx + 67, y, rx, y, INK, 5); p.box(rx, y - 14, rw, 28, INK, 5, PALE_AMP, 3);
    p.line(rx + rw, y, x + w, y, INK, 5); p.line(x + w, y, x + w, y + h, INK, 5); p.line(x + w, y + h, cx + cw, y + h, INK, 5);
    for (i = 0; i <= 32; i++) pts.push([cx + cw - cw * i / 32, y + h - Math.abs(Math.sin(Math.PI * i / 8)) * 20, i % 8 === 0]);
    p.path(pts, AMP, 6);
    p.line(cx, y + h, x, y + h, INK, 5); p.line(x, y + h, x, mid + 9, INK, 5);
    p.line(x - 24, mid - 9, x + 24, mid - 9, INK, 5); p.line(x - 12, mid + 9, x + 12, mid + 9, INK, 8);
    p.text('125 V DC', x + 36, mid + size * 0.42, size);
    p.text('25 \u03a9', rx + rw / 2, y + 20 + size, size, { align: 'centre' });
    p.text('0.5 H', cx + cw + 14, y + h - 12, size);
    p.loop = { sx: sx, y: y, runs: [[[x, mid - 9], [x, y], [sx - 6, y]], [[sx, y], [sx + 62, y]], [[sx + 68, y], [rx - 4, y]], [[rx + rw + 4, y], [x + w, y], [x + w, y + h], [cx + cw, y + h]], [[cx, y + h], [x, y + h], [x, mid + 9]]] };
  }
  function curvePoints(g, value, to, n) { // closer together at the start, where the curve bends most
    var out = [];
    for (var i = 0; i <= n; i++) { var t = to * i * i / (n * n); out.push([g.x + g.w * t / SPAN, g.y - g.h * value(t)]); }
    return out;
  }
  function riseGraphs(p, a, b, size) {
    var x = a.x + a.w * TAU_IRON / SPAN, up = a.y - a.h * risen(1, 1);
    axes(p, a.x, a.y, a.w, a.h); axes(p, b.x, b.y, b.w, b.h);
    p.line(a.x, a.y - a.h, a.x + a.w, a.y - a.h, GREY, 2.5);
    p.line(a.x, up, x, up, CORAL, 3); p.line(x, up, x, b.y + 8, CORAL, 3);
    p.text('5 A', a.x - 12, a.y - a.h + size * 0.35, size, { align: 'right' }); p.text('63%', a.x - 12, up + size * 0.6, size, { align: 'right', color: CORAL, bold: true });
    p.text('0', a.x - 12, a.y + size * 0.3, size, { align: 'right' });
    p.text('125 V', b.x - 12, b.y - b.h + size * 0.45, size, { align: 'right' }); p.text('0', b.x - 12, b.y + size * 0.3, size, { align: 'right' });
    p.part('ampCurve', function () { p.path(curvePoints(a, function (t) { return risen(t, TAU_IRON); }, SPAN, 18), AMP, 7); });
    p.part('emfCurve', function () { p.path(curvePoints(b, function (t) { return 1 - risen(t, TAU_IRON); }, SPAN, 18), EMF, 7); });
    p.text('Current', a.x + a.w, a.y - a.h * 0.38, size + 2, { align: 'right', color: AMP, bold: true });
    p.text('Back-EMF size', b.x + b.w, b.y - b.h * 0.58, size + 2, { align: 'right', color: EMF, bold: true });
    p.text('\u03c4', x, b.y + size * 1.45, size + 5, { align: 'centre', color: CORAL, bold: true }); p.text('5\u03c4', b.x + b.w, b.y + size * 1.45, size, { align: 'centre' });
    p.text('Time', b.x + b.w * 0.6, b.y + size * 1.45, size, { align: 'centre' });
    p.graph = { a: a, b: b };
  }
  function shareBar(p, x, y, w, h, size) {
    var cut = w * risen(1, 1);
    p.part('share', function () {
      p.box(x, y, cut, h, AMP, 4, PALE_AMP, 3); p.box(x + cut, y, w - cut, h, EMF, 4, PALE_EMF, 3);
      p.text('79 V', x + cut / 2, y + h / 2 + size * 0.46, size, { align: 'centre' }); p.text('46 V', x + cut + (w - cut) / 2, y + h / 2 + size * 0.46, size, { align: 'centre' });
    });
    p.share = { x: x, y: y, w: w, h: h, size: size };
  }
  function rise(p, tall) {
    if (tall) {
      p.title(['Why the current curves up'], 34, 60, 38, AMP);
      circuit(p, 64, 124, 480, 92, 24);
      riseGraphs(p, { x: 118, y: 366, w: 430, h: 112 }, { x: 118, y: 496, w: 430, h: 96 }, 24);
      p.text('Supply = resistor + back-EMF', 34, 582, 26, { bold: true });
      shareBar(p, 34, 600, 532, 40, 26);
      p.part('atTau', function () { p.text('At \u03c4: 79 V + 46 V = 125 V', 34, 676, 26); });
      p.text('At switch-on: back-EMF = supply', 34, 716, 26, { swipe: PALE_EMF });
      p.text('\u03c4 = L \u00f7 R', 34, 766, 34, { bold: true, swipe: HI.yellow }); p.text('5\u03c4: almost steady', 266, 764, 26);
      return;
    }
    p.title(['Why the current curves up'], 50, 72, 46, AMP);
    circuit(p, 80, 160, 420, 126, 26);
    p.text('Supply = resistor + back-EMF', 50, 366, 28, { bold: true });
    shareBar(p, 50, 386, 470, 44, 28);
    p.part('atTau', function () { p.text('At \u03c4: 79 V + 46 V = 125 V', 50, 470, 27); });
    p.text('At switch-on: back-EMF = supply', 50, 520, 28, { swipe: PALE_EMF });
    riseGraphs(p, { x: 680, y: 310, w: 450, h: 160 }, { x: 680, y: 480, w: 450, h: 130 }, 26);
    p.text('\u03c4 = L \u00f7 R', 50, 578, 36, { bold: true, swipe: HI.yellow }); p.text('After about 5\u03c4 the current is almost steady', 300, 576, 27);
  }

  /* ---------- 3. same turns, two cores ---------- */
  function cores(p, tall) {
    function graph(x, y, w, h, size) {
      var g = p.g = { x: x, y: y, w: w, h: h };
      axes(p, x, y, w, h); p.line(x, y - h, x + w, y - h, GREY, 2.5);
      p.text('5 A', x - 12, y - h + size * 0.45, size, { align: 'right' }); p.text('0', x - 12, y + size * 0.3, size, { align: 'right' });
      p.part('airCurve', function () { p.path(curvePoints(g, function (t) { return risen(t, TAU_AIR); }, SPAN, 22), GREEN, 6); });
      p.part('ironCurve', function () { p.path(curvePoints(g, function (t) { return risen(t, TAU_IRON); }, SPAN, 18), AMP, 7); });
      p.text('Air: fast rise', x + w * 0.1, y - h - size * 0.7, size, { color: GREEN, bold: true });
      p.text('Iron: slow rise', x + w * 0.34, y - h * 0.5, size, { color: AMP, bold: true });
      p.text('Time', x + w / 2, y + size * 1.4, size, { align: 'centre' }); p.text('0.1 s', x + w, y + size * 1.4, size, { align: 'centre' });
    }
    function pair(x, y1, y2, w, r, tx, size) {
      p.air = { x: x, y: y1, w: w, r: r, n: 10, iron: false, lead: 40, ink: 5 }; p.iron = { x: x, y: y2, w: w, r: r, n: 10, iron: true, lead: 40, ink: 5 };
      field(p, 'airField', p.air, 1); coil(p, 'airCoil', p.air); field(p, 'ironField', p.iron, 5); coil(p, 'ironCoil', p.iron);
      p.text('Air core', tx, y1 - 6, size, { bold: true, color: GREEN }); p.text('L = 0.1 H', tx, y1 + size * 1.15, size);
      p.text('Iron core', tx, y2 - 6, size, { bold: true, color: AMP }); p.text('L = 0.5 H', tx, y2 + size * 1.15, size, { swipe: HI.yellow });
    }
    if (tall) {
      p.title(['Air core or iron core?'], 34, 62, 42, FIELD);
      pair(94, 164, 304, 190, 28, 386, 28);
      graph(100, 580, 440, 130, 24);
      p.text('Same 200 turns: iron gives 5\u00d7 the L', 34, 664, 26, { swipe: HI.yellow });
      p.text('More L: slower rise, longer back-EMF', 34, 704, 25);
      p.text('Back-EMF starts no higher', 34, 742, 25);
      p.text('Teaching model. Real iron varies', 34, 780, 24, { color: CORAL });
      return;
    }
    p.title(['Air core or iron core?'], 50, 74, 46, FIELD);
    pair(120, 186, 354, 220, 34, 450, 31);
    graph(740, 400, 390, 210, 26);
    p.text('Same 200 turns: iron gives 5\u00d7 the inductance', 50, 502, 28, { swipe: HI.yellow });
    p.text('More inductance: slower rise', 720, 502, 28);
    p.text('Back-EMF lasts longer, but starts no higher', 50, 560, 27);
    p.text('Teaching model. Real iron varies', 720, 560, 26, { color: CORAL });
  }

  /* ---------- 4. four changes that raise inductance ---------- */
  var WAYS = [
    { name: 'More turns', from: { w: 150, r: 32, n: 5 }, to: { w: 150, r: 32, n: 10 } },
    { name: 'Iron core, not air', from: { w: 130, r: 32, n: 6 }, to: { w: 130, r: 32, n: 6, iron: true } },
    { name: 'Larger core area', from: { w: 130, r: 20, n: 6 }, to: { w: 130, r: 40, n: 6 } },
    { name: 'Same turns, closer', from: { w: 154, r: 32, n: 6 }, to: { w: 84, r: 32, n: 6 } }
  ];
  function ways(p, tall) {
    function card(k, x, y, size) { // left edge and coil centre height
      var a = WAYS[k].from, b = WAYS[k].to;
      p.text((k + 1) + '. ' + WAYS[k].name, x, y - 54, size, { bold: true });
      coil(p, 'from' + k, { x: x + 100 - a.w / 2, y: y, w: a.w, r: a.r, n: a.n, ink: 5 });
      p.arrow([[x + 200, y], [x + 244, y]], INK, 5, 14);
      p.spots.push({ cx: x + 348, y: y });
      coil(p, 'to' + k, { x: x + 348 - b.w / 2, y: y, w: b.w, r: b.r, n: b.n, iron: b.iron, ink: 5 });
      p.part('more' + k, function () { p.text('L \u2191', x + 458, y + 14, 38, { bold: true, color: GREEN }); });
    }
    p.spots = [];
    if (tall) {
      p.title(['Four ways to more', 'inductance'], 34, 52, 36, GREEN);
      [0, 1, 2, 3].forEach(function (k) { card(k, 40, 216 + 140 * k, 26); });
      p.text('Same size coil: 2\u00d7 the turns = 4\u00d7 the L', 300, 726, 25, { align: 'centre', swipe: HI.yellow });
      p.text('Teaching model, not a real coil', 300, 772, 24, { align: 'centre' });
      return;
    }
    p.title(['Four ways to more inductance'], 50, 74, 46, GREEN);
    [0, 1, 2, 3].forEach(function (k) { card(k, k % 2 ? 640 : 50, k < 2 ? 222 : 398, 30); });
    p.text('Same size coil: 2\u00d7 the turns gives 4\u00d7 the inductance', 50, 510, 30, { swipe: HI.yellow });
    p.text('L is inductance, in henries (H). Teaching model, not a real coil', 50, 566, 26);
  }

  /* ---------- 5. the 250 V example and the time constant, kept apart ---------- */
  function example(p, tall) {
    function graphs(x, w, y1, h1, y2, h2, size) {
      var X = function (t) { return x + w * t / FALL_SPAN; }, a = X(HOLD), b = X(HOLD + FALL);
      axes(p, x, y1, w, h1); axes(p, x, y2, w, h2);
      p.part('fallLine', function () { p.path([[x + 3, y1 - h1, true], [a, y1 - h1, true], [b, y1 - 4, true], [x + w, y1 - 4]], AMP, 7); });
      p.part('block', function () { p.poly([[a, y2 - 3], [a, y2 - h2], [b, y2 - h2], [b, y2 - 3]], EMF, 5, PALE_EMF); });
      p.text('5 A', x - 12, y1 - h1 + size * 0.45, size, { align: 'right' }); p.text('0', x - 12, y1 + size * 0.3, size, { align: 'right' });
      p.text('250 V', x - 12, y2 - h2 + size * 0.45, size, { align: 'right' }); p.text('0', x - 12, y2 + size * 0.3, size, { align: 'right' });
      p.text('Current', b + 16, y1 - h1 * 0.55, size + 1, { color: AMP, bold: true }); p.text('Back-EMF', b + 16, y2 - h2 * 0.5, size + 1, { color: EMF, bold: true });
      p.line(a, y2 + 16, a, y2 + 32, INK, 4); p.line(a, y2 + 24, b, y2 + 24, INK, 4); p.line(b, y2 + 16, b, y2 + 32, INK, 4);
      p.text('0.01 s', b + 16, y2 + 24 + size * 0.45, size);
      p.fall = { x: x, w: w, y1: y1, h1: h1, y2: y2, h2: h2 };
    }
    function step(s, x, y, size, o) {
      var i = p.steps.length;
      p.part('step' + i, function () { p.text(s, x, y, size, o); });
      p.steps.push({ x: x - 10, y: y - size * 0.4, w: measure(s, size) + 20, h: size * 1.25 });
    }
    p.steps = [];
    if (tall) {
      p.title(['Work out the back-EMF'], 34, 62, 42, EMF);
      graphs(122, 420, 196, 76, 330, 84, 24);
      step('L = 0.5 H,  \u0394I = 5 A,  \u0394t = 0.01 s', 40, 426, 27);
      step('e = L \u00d7 \u0394I \u00f7 \u0394t', 40, 482, 38, { bold: true });
      step('e = 0.5 \u00d7 5 \u00f7 0.01', 40, 536, 32);
      step('= 250 V average', 40, 592, 38, { bold: true }); p.part('ring', function () { p.ring(218, 580, 200, 36, CORAL, 5); });
      p.text('It tries to keep the current going', 40, 646, 25);
      p.line(40, 668, 560, 667, GREY, 3);
      step('\u03c4 = L \u00f7 R = 0.5 \u00f7 25 = 0.02 s', 40, 710, 30);
      p.text('A different job: speed of the curved rise', 40, 748, 24, { color: BLUE });
      p.text('Practice values only', 40, 784, 23);
      return;
    }
    p.title(['Work out the back-EMF'], 50, 74, 46, EMF);
    graphs(150, 400, 290, 126, 480, 136, 26);
    step('L = 0.5 H,  \u0394I = 5 A,  \u0394t = 0.01 s', 630, 154, 29);
    step('e = L \u00d7 \u0394I \u00f7 \u0394t', 630, 220, 42, { bold: true });
    step('e = 0.5 \u00d7 5 \u00f7 0.01', 630, 280, 34);
    step('= 250 V average', 630, 346, 42, { bold: true }); p.part('ring', function () { p.ring(806, 330, 212, 42, CORAL, 5); });
    p.text('It tries to keep the current going', 630, 408, 27);
    p.line(630, 434, 1140, 433, GREY, 3);
    step('\u03c4 = L \u00f7 R = 0.5 \u00f7 25 = 0.02 s', 630, 486, 32);
    p.text('A different job: speed of the curved rise', 630, 530, 26, { color: BLUE });
    p.text('Practice values only', 630, 574, 25);
  }

  /* ---------- 6. the arc when a contactor coil is switched off ---------- */
  function arcPoints(x1, y1, x2, y2, seed) {
    var out = [], n = 6, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    for (var i = 0; i <= n; i++) { var k = i && i < n ? shake(seed + i * 3) * 8 : 0; out.push([x1 + dx * i / n - dy / len * k, y1 + dy * i / n + dx / len * k, true]); }
    return out;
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
  function contactor(p, x, y, w, h, size) { // loop corner and size. The coil sits on the right
    var px = x + w * 0.24, reach = 88, a = 27 * Math.PI / 180, fx = px + reach, tip = [px + Math.cos(a) * reach, y - Math.sin(a) * reach];
    var o = { x: x + w - 150, y: y + h - 34, w: 120, r: 34, n: 7, iron: true, lead: 0 }, first = turnPoints(o.x, o.y, o.r, o.w / o.n, 0)[0], last = turnPoints(o.x, o.y, o.r, o.w / o.n, o.n - 1)[3];
    p.box(x - 32, y + h * 0.3, 64, h * 0.44, INK, 5, HI.blue, 6);
    p.line(x, y + h * 0.3, x, y, INK, 5); p.line(x, y, px, y, INK, 5);
    p.line(fx, y, x + w, y, INK, 5); p.line(x + w, y, x + w, last[1], INK, 5); p.line(x + w, last[1], last[0], last[1], AMP, 6);
    p.line(first[0], first[1], x, first[1], INK, 5); p.line(x, first[1], x, y + h * 0.74, INK, 5);
    coil(p, 'cCoil', o);
    p.part('arm', function () { p.box(o.x - 20, o.y - o.r - 34, o.w + 26, 18, INK, 4, STEEL2, 3); });
    p.part('lever', function () { p.line(px, y, tip[0], tip[1], INK, 8); });
    p.oval(px, y, 7, 7, INK, 4, PAPER); p.oval(fx, y, 7, 7, INK, 4, COPPER);
    p.part('arc', function () { p.path(arcPoints(tip[0], tip[1], fx, y, 3), PAINT, 9); p.path(arcPoints(tip[0], tip[1], fx, y, 3), CORAL, 3.5); });
    p.text('Arc', fx + 20, y - 18, size, { color: CORAL, bold: true });
    p.text('Contact opens', px - 34, y + size * 1.5, size);
    p.text('Supply', x + 46, y + h * 0.58, size); p.text('Contactor coil', o.x + o.w + 10, o.y + o.r + size * 1.65, size, { align: 'right' });
    p.relay = { px: px, y: y, reach: reach, a: a, fx: fx, o: o, d: 'M' + [[x, y + h * 0.3], [x, y], [x + w, y], [x + w, last[1]], last].map(function (q) { return r(q[0]) + ' ' + r(q[1]); }).join('L'), back: 'M' + [first, [x, first[1]], [x, y + h * 0.74]].map(function (q) { return r(q[0]) + ' ' + r(q[1]); }).join('L') };
  }
  var PAINT = '#ffb000', TIMES = [0.02, 0.01, 0.005];
  function sudden(p, x, step, y, size, unit) { // bars drawn to scale from the lesson sum
    p.bars = [];
    TIMES.forEach(function (t, i) {
      var v = H_IRON * AMPS / t, at = x + step * i;
      p.text(t + ' s', at, y + size * 1.35, size, { align: 'centre' });
      p.part('bar', function () { p.box(at - 32, y - v * unit, 64, v * unit, EMF, 4, PALE_EMF, 3); });
      p.text(v + ' V', at, y - v * unit - 12, size, { align: 'centre', bold: true });
      p.bars.push({ x: at - 32, y: y, w: 64, h: v * unit });
    });
    p.line(x - 60, y, x + step * 2 + 60, y, INK, 4);
  }
  function arcing(p, tall) {
    var v = supply(), nominal = v.phase + '/' + v.line + ' V nominal at ' + v.hertz + ' Hz', site = v.sitePhase + '/' + v.siteLine + ' V still very standard on site';
    var steps = ['Contact opens', 'Coil current must stop suddenly', 'Back-EMF tries to keep it going', 'Gap voltage can rise: small arc'];
    function list(x, y, gap, size) { steps.forEach(function (s, i) { p.part('say' + i, function () { p.text((i + 1) + '. ' + s, x, y + gap * i, size); }); }); }
    if (tall) {
      p.title(['Why a contact can arc'], 34, 62, 42, CORAL);
      contactor(p, 74, 168, 470, 158, 24);
      list(34, 402, 37, 25);
      p.text('Faster fall, bigger back-EMF', 34, 555, 26, { bold: true, swipe: PALE_EMF });
      sudden(p, 96, 120, 677, 23, 0.15);
      p.text('Practice coil', 422, 605, 23); p.text('0.5 H', 422, 637, 23); p.text('5 A to 0 A', 422, 669, 23);
      p.text(nominal, 34, 737, 23); p.text('Not a live test', 400, 737, 23, { color: CORAL });
      p.text(site, 34, 765, 23);
      standards(p, 34, 795, 296);
      return;
    }
    p.title(['Why a contact can arc'], 50, 74, 46, CORAL);
    contactor(p, 92, 190, 450, 190, 26);
    list(630, 160, 45, 28);
    p.text('Faster fall, bigger back-EMF', 630, 352, 28, { bold: true, swipe: PALE_EMF });
    sudden(p, 690, 130, 526, 25, 0.21);
    p.text('Practice coil', 1030, 440, 25); p.text('0.5 H', 1030, 476, 25); p.text('5 A to 0 A', 1030, 512, 25);
    p.text(nominal, 50, 458, 25); p.text(site, 50, 492, 25);
    standards(p, 50, 528, 290);
    p.text('Explains what you see. Not a live test', 50, 570, 26, { color: CORAL });
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: fights, title: 'A Coil Fights Change', description: 'Three cases of the same coil. Current rising: the back-EMF pushes against the current. Current steady: there is no change, so there is no back-EMF. Current falling: the back-EMF acts with the current and tries to keep it going. Back-EMF opposes the change in current, not the current itself. A changing current changes the field and induces a voltage in the same coil. This is self-induction. When it induces a voltage in a second coil nearby, that is mutual inductance, as in a transformer.' },
    { draw: rise, title: 'Why the Current Curves Up', description: 'A 125 volt DC practice supply, a switch, 25 ohms and a 0.5 henry coil in one loop. At switch-on there is no current, so the back-EMF equals the supply. Supply equals the resistor voltage plus the back-EMF size. After one time constant, tau, the current is at 63% of its final 5 amps. The resistor then has about 79 volts and the back-EMF is about 46 volts, which add to 125 volts. Tau equals L divided by R. After about five time constants the current is almost steady.' },
    { draw: cores, title: 'Air Core or Iron Core', description: 'Two coils of the same size, each with 200 turns. With an air core the inductance is 0.1 henry. With an iron core it is 0.5 henry, 5 times as much in this teaching model. Iron has more field lines. On the graph both currents reach 5 amps, but the iron core current rises more slowly. More inductance makes the back-EMF last longer, but it does not start any higher. Real iron varies with its type, its shape and the current.' },
    { draw: ways, title: 'Four Ways to More Inductance', description: 'Four pairs of coils. One, more turns. Two, an iron core in place of air. Three, a larger core area. Four, the same turns wound closer together. Each change gives more inductance, L, measured in henries. In this teaching model a coil kept the same size with twice the turns has four times the inductance. A real coil will differ.' },
    { draw: example, title: 'Worked Example: Work Out the Back-EMF', description: 'A 0.5 henry coil carries 5 amps. The current is forced down evenly to 0 amps in 0.01 second. The average self-induced EMF is L times the change in current divided by the time: 0.5 times 5 divided by 0.01, which is 250 volts. It opposes the fall, so it tries to keep the current going. The time constant is a different job. With 25 ohms, tau is 0.5 divided by 25, which is 0.02 second. It sets how fast the curved rise happens. The 250 volts does not come from that curve. Practice values only.' },
    { draw: arcing, title: 'On the Job: Why a Contact Can Arc', about: function () { var v = supply(); return 'A contact opens to switch off a contactor coil. The coil current must stop suddenly. The coil opposes that change, and its back-EMF tries to keep the current going. The voltage across the opening gap can rise high enough to make a small arc. Bars show the lesson practice coil, 0.5 henry, with 5 amps falling evenly to 0. In 0.02 second the average is 125 volts, in 0.01 second 250 volts and in 0.005 second 500 volts. These are not values for the contact gap. Australian supply: ' + v.phase + '/' + v.line + ' V nominal at ' + v.hertz + ' Hz, with ' + v.sitePhase + '/' + v.siteLine + ' V still very standard on site. Standard: AS/NZS TBC. Standard: IEC TBC. This explains what you may see. It is not an instruction to work on or test live equipment.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('EM-03 board index must be 0 to ' + (BOARDS.length - 1));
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

    function closed(q) { return 'M' + n1(q.x) + ' ' + n1(q.y) + 'L' + n1(q.x + q.w) + ' ' + n1(q.y) + 'L' + n1(q.x + q.w) + ' ' + n1(q.y + q.h) + 'L' + n1(q.x) + ' ' + n1(q.y + q.h) + 'Z'; }
    function lines(pts) { return pts.map(function (q, i) { return (i ? 'L' : 'M') + n1(q[0]) + ' ' + n1(q[1]); }).join(''); }
    // White dashes that run along the copper. The distance is given each frame, so they can speed up, slow down and stop.
    function runner(g, d, width) {
      var el = path(g, d, PAPER, width), on = n1(width * 2.2), span = on + n1(width * 3.6);
      el.style.strokeDasharray = on + ' ' + n1(width * 3.6);
      return function (far, k) { el.style.strokeDashoffset = String(n1(-wrap(far, span))); show(el, k); };
    }

    /* ---------- 1. the three cases side by side ---------- */
    function fightSketch() {
      var T = 5, GO = 0.8;
      p.cases.forEach(function (c, k) {
        var under1 = under('coil' + k + 'Core'), loops = [-1, 1].map(function (side) { return path(under1, curve(loopPoints(c.o, 0, side)), FIELD, 4); });
        var rush = after('coil' + k), pitch = c.o.w / c.o.n, runs = [];
        for (var i = 0; i < c.o.n; i++) runs.push(runner(rush, curve(turnPoints(c.o.x, c.o.y, c.o.r, pitch, i)), 2.4));
        var spot = dot(after('slope' + k), 9, PAINT, INK);
        frames.push(function (t) {
          var s = wrap(t, T) / T, u = clamp(s / GO), level = mix(c.from, c.to, u), done = Math.floor(t / T), each = (c.from + c.to) / 2 * GO + c.to * (1 - GO);
          var far = done * each + Math.min(s, GO) * (c.from + level) / 2 + Math.max(0, s - GO) * c.to; // distance is the running total of current
          place(spot, c.gx + c.gw * u, c.gy - c.gh * level); show(spot, Math.min(1, (1 - s) / 0.06));
          loops.forEach(function (el) { show(el, level); });
          runs.forEach(function (f) { f(far * 260, level > 0.03 ? 1 : 0); });
          fade('amp' + k, 0.15 + 0.85 * level);
          if (k !== 1) { fade('emf' + k, 1 - 0.88 * ease((s - GO) / 0.04)); move('emf' + k, 'translate(' + n2((k ? 1 : -1) * (3 - 3 * Math.cos(t * TAU))) + ' 0)'); }
        });
      });
    }

    /* ---------- 2. close the switch, then follow both curves and the shared supply ---------- */
    function riseSketch() {
      var T = 12, SHUT = 0.7, RUN = 9.3, a = p.graph.a, b = p.graph.b, v = p.share;
      ['ampCurve', 'emfCurve', 'share'].forEach(hide);
      fade('atTau', 0.35);
      var g = after('emfCurve'), ghosts = [[a, AMP, 1], [b, EMF, 0]].map(function (e) {
        path(g, curve(curvePoints(e[0], function (t) { return e[2] ? risen(t, TAU_IRON) : 1 - risen(t, TAU_IRON); }, SPAN, 18)), e[1], 3).style.opacity = '0.3';
        return { g: e[0], up: e[2], line: path(g, 'M0 0', e[1], 7), dot: dot(g, 9, e[1]) };
      });
      var beam = path(g, seg(0, a.y - a.h, 0, b.y), GREY, 2.5), g2 = top(), run = p.loop.runs.map(function (q) { return runner(g2, lines(q), 2.4); }), bar = after('share');
      var left = path(bar, 'M0 0', AMP, 4, PALE_AMP), right = path(bar, 'M0 0', EMF, 4, PALE_EMF);
      var sayL = live(bar, v.x + 14, v.y + v.h / 2 + v.size * 0.46, v.size, {}), sayR = live(bar, v.x + v.w - 14, v.y + v.h / 2 + v.size * 0.46, v.size, { align: 'right' });
      frames.push(function (t) {
        var s = wrap(t, T), at = SPAN * clamp((s - SHUT) / RUN), on = s >= SHUT, k = risen(at, TAU_IRON), x = a.x + a.w * at / SPAN;
        turn('blade', -32 * (1 - ease(s / SHUT)), p.loop.sx, p.loop.y);
        ghosts.forEach(function (e) {
          var y = e.g.y - e.g.h * (e.up ? k : on ? 1 - k : 0), n = e.g;
          e.line.setAttribute('d', at > 0 ? lines(curvePoints(n, function (q) { return e.up ? risen(q, TAU_IRON) : 1 - risen(q, TAU_IRON); }, at, 40)) : 'M0 0');
          show(e.line, at > 0 ? 1 : 0); place(e.dot, x, y);
        });
        place(beam, x, 0);
        run.forEach(function (f) { f((at / SPAN * RUN - TAU_IRON / SPAN * RUN * k) * 90, k > 0.02 ? 1 : 0); }); // running total of the current
        left.setAttribute('d', closed({ x: v.x, y: v.y, w: Math.max(1, v.w * k), h: v.h })); right.setAttribute('d', closed({ x: v.x + v.w * k, y: v.y, w: Math.max(1, v.w * (1 - k)), h: v.h }));
        show(left, on && k > 0.005 ? 1 : 0); show(right, on && k < 0.995 ? 1 : 0);
        sayL(on && k > 0.25 ? Math.round(VOLTS * k) + ' V' : ''); sayR(on && k < 0.75 ? VOLTS - Math.round(VOLTS * k) + ' V' : '');
        fade('atTau', 0.35 + 0.65 * clamp(1 - Math.abs(at - TAU_IRON) / 0.006));
      });
    }

    /* ---------- 3. both coils switched on together ---------- */
    function coreSketch() {
      var T = 10, RUN = 8, g = p.g;
      hide('airCurve'); hide('ironCurve');
      var top1 = after('ironCurve'), sets = [['air', p.air, TAU_AIR, GREEN], ['iron', p.iron, TAU_IRON, AMP]].map(function (e) {
        var how = function (t) { return risen(t, e[2]); }, rush = after(e[0] + 'Coil'), runs = [];
        path(top1, curve(curvePoints(g, how, SPAN, 22)), e[3], 3).style.opacity = '0.28';
        for (var i = 0; i < e[1].n; i++) runs.push(runner(rush, curve(turnPoints(e[1].x, e[1].y, e[1].r, e[1].w / e[1].n, i)), 2));
        return { name: e[0], tau: e[2], how: how, runs: runs, line: path(top1, 'M0 0', e[3], 7), dot: dot(top1, 9, e[3]) };
      });
      frames.push(function (t) {
        var s = wrap(t, T), at = SPAN * clamp(s / RUN), out = 1 - ease((s - T + 0.6) / 0.6);
        sets.forEach(function (e) {
          var k = e.how(at);
          e.line.setAttribute('d', at > 0 ? lines(curvePoints(g, e.how, at, 40)) : 'M0 0'); show(e.line, at > 0 ? out : 0);
          place(e.dot, g.x + g.w * at / SPAN, g.y - g.h * k); show(e.dot, out);
          fade(e.name + 'Field', k * out);
          e.runs.forEach(function (f) { f((at - e.tau * k) / SPAN * RUN * 55, k > 0.03 ? out : 0); });
        });
      });
    }

    /* ---------- 4. each coil changes into the better one ---------- */
    function waysSketch() {
      var T = 8;
      WAYS.forEach(function (way, k) {
        var a = way.from, b = way.to, spot = p.spots[k], most = Math.max(a.n, b.n), wires = [];
        ['to' + k + 'Core', 'to' + k].forEach(hide);
        var g = after('to' + k), former = path(g, 'M0 0', GREY, 3, FORMER), rod = b.iron ? path(g, 'M0 0', INK, 4, IRON) : null;
        for (var i = 0; i < most; i++) wires.push(path(g, 'M0 0', AMP, 5));
        frames.push(function (t) {
          var s = wrap(t - k * 0.6, T), m = ease(s / 2.6) - ease((s - 6.4) / 1.4), n = mix(a.n, b.n, m), w = mix(a.w, b.w, m), q = mix(a.r, b.r, m), x = spot.cx - w / 2;
          former.setAttribute('d', closed(corePoints({ x: x, y: spot.y, w: w, r: q })));
          if (rod) { var c = corePoints({ x: x, y: spot.y, w: w, r: q, iron: true }); c.x += 70 * (1 - m); rod.setAttribute('d', closed(c)); show(rod, m * 3); }
          wires.forEach(function (el, j) { el.setAttribute('d', curve(turnPoints(x, spot.y, q, w / n, Math.min(j, n - 0.5)))); show(el, n - j); });
          fade('more' + k, 0.15 + 0.85 * m);
        });
      });
    }

    /* ---------- 5. the even fall, with the steps read in order ---------- */
    function exampleSketch() {
      var f = p.fall, T = 15, RUN = 6, g = after('block'), beam = path(g, seg(0, f.y1 - f.h1 - 6, 0, f.y2), GREY, 2.5), spot = dot(g, 9, AMP), high = dot(g, 9, EMF);
      hide('block');
      var fill = path(under('block'), 'M0 0', EMF, 5, PALE_EMF);
      var swipes = p.steps.map(function (q, i) { return path(under('step' + i), 'M0 0', i === 3 ? HI.yellow : i === 4 ? HI.blue : HI.green, q.h * 0.85); });
      frames.push(function (t) {
        var s = wrap(t, RUN + 1.5), at = FALL_SPAN * clamp(s / RUN), gone = clamp((at - HOLD) / FALL), x = f.x + f.w * at / FALL_SPAN, a = f.x + f.w * HOLD / FALL_SPAN, busy = at >= HOLD && at < HOLD + FALL, u = wrap(t, T);
        place(beam, x, 0); place(spot, x, f.y1 - 4 - (f.h1 - 4) * (1 - gone)); place(high, x, f.y2 - 3 - (busy ? f.h2 - 3 : 0));
        fill.setAttribute('d', closed({ x: a, y: f.y2 - f.h2, w: Math.max(1, f.w * FALL / FALL_SPAN * gone), h: f.h2 - 3 })); show(fill, gone ? 1 : 0);
        swipes.forEach(function (el, i) {
          var q = p.steps[i], k = ease((u - i * 2.8) / 0.8), pad = q.h * 0.4;
          el.setAttribute('d', seg(q.x + pad, q.y, q.x + pad + Math.max(1, (q.w - pad * 2) * k), q.y));
          show(el, k ? (i > 2 ? T - u : 1 - (u - (i + 1) * 2.8) / 0.5) : 0);
        });
        fade('ring', 0.25 + 0.75 * ease((u - 9) / 0.5));
      });
    }

    /* ---------- 6. closed, opening with an arc, then dropped out. Slowed down ---------- */
    function arcSketch() {
      var c = p.relay, T = 8, OPEN = 2.4, OUT = 4.4, SHUT = 6.8;
      hide('arc');
      var deg = c.a * 180 / Math.PI, loops = under('cCoilCore'), rings = [0].map(function (i) { return path(loops, curve(loopPoints(c.o, i, 1)), FIELD, 3.5); });
      var wire = under('lever'), go = runner(wire, c.d, 2.4), back = runner(wire, c.back, 2.4), g = after('arc'), hot = path(g, 'M0 0', PAINT, 9), core = path(g, 'M0 0', CORAL, 3.5);
      var level = path(top(), 'M0 0', CORAL, 5);
      function amps(s) { return s < OPEN ? 1 : s < OUT ? 1 - (s - OPEN) / (OUT - OPEN) : s < SHUT + 0.4 ? 0 : clamp((s - SHUT - 0.4) / (T - SHUT - 0.4)); }
      function total(s) { // running total of the current
        var a = OUT - OPEN, b = T - SHUT - 0.4, q = clamp((s - OPEN) / a), z = clamp((s - SHUT - 0.4) / b);
        return Math.min(s, OPEN) + a * (q - q * q / 2) + b * z * z / 2;
      }
      frames.push(function (t) {
        var s = wrap(t, T), i = amps(s), far = (Math.floor(t / T) * total(T) + total(s)) * 70, open = ease((s - OPEN) / 1.6) - ease((s - SHUT) / 0.4), a = c.a * open, x = c.px + Math.cos(a) * c.reach, y = c.y - Math.sin(a) * c.reach;
        turn('lever', deg * (1 - open), c.px, c.y);
        go(far, i > 0.02 ? 1 : 0); back(far, i > 0.02 ? 1 : 0);
        var arcing = s > OPEN + 0.05 && s < OUT, d = arcing ? lines(arcPoints(x, y, c.fx, c.y, Math.floor(t * 14))) : 'M0 0';
        hot.setAttribute('d', d); core.setAttribute('d', d); show(hot, arcing ? 0.4 + 0.6 * i : 0); show(core, arcing ? 1 : 0);
        rings.forEach(function (el) { show(el, i); });
        move('arm', 'translate(0 ' + n2(-16 * (ease((s - OUT) / 0.4) - ease((s - T + 0.3) / 0.3))) + ')');
        var stage = [clamp((s - OPEN) / 0.2), clamp((s - OPEN - 0.3) / 0.2), clamp((s - OPEN - 0.7) / 0.2), clamp((s - OPEN - 1.1) / 0.2)];
        stage.forEach(function (k, n) { fade('say' + n, 0.35 + 0.65 * k * (1 - ease((s - SHUT) / 0.4))); });
        var n = Math.min(2, Math.floor(wrap(t, 6) / 2)), q = p.bars[n], k = ease(wrap(t, 2) / 0.8); // same coil, faster and faster falls
        level.setAttribute('d', seg(q.x + 8, q.y - q.h * k, q.x + q.w - 8, q.y - q.h * k));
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
    try { [fightSketch, riseSketch, coreSketch, waysSketch, exampleSketch, arcSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work.
     Each run starts from its first moment. started tells the lesson clock that this is a run, not the opening pose. ---------- */
  var POINTS = [
    { core: 'iron', turns: 200, time: 0.01, mode: 'rise' },   // back-EMF against a rising current
    { core: 'iron', turns: 200, time: 0.01, mode: 'rise' },   // 0.5 H, 25 ohms: the drawn curve
    { core: 'air', turns: 200, time: 0.01, mode: 'rise' },    // the 0.1 H coil. The dashed curve is iron
    { core: 'iron', turns: 240, time: 0.01, mode: 'rise' },   // the most turns, on iron
    { core: 'iron', turns: 200, time: 0.01, mode: 'fall' },   // the 250 V example
    { core: 'iron', turns: 200, time: 0.005, mode: 'fall' }   // the fastest fall on the board
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('EM-03 preset point must be 1 to ' + POINTS.length);
    return { core: q.core, turns: q.turns, amps: 5, time: q.time, mode: q.mode, t: 0, started: true, swap: 1, angle: 30, playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['em-03'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
