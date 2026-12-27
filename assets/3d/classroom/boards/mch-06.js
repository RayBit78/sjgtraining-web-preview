/* ENG-EMT-001 · Studio v1 rollout · boards/mch-06.js · LESSON-MCH-06
   Shaded-pole and universal motors. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['mch-06'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. The 50 degree delay and weaker shaded field match
   labs/mch-06.js. They are picture settings only. Teaching sketches, not design data. */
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
    '=': [54, '4,42 50,40|4,70 50,68'],
    '\u00d7': [48, '6,34 42,78|42,33 6,79'],
    '\u00f7': [56, '4,56 52,54|27,26 29,31|27,79 29,84'],
    '\u00b0': [28, '16,0 5,9 12,23 23,14 14,0'],
    '%': [70, '60,2 8,99|19,4 7,14 9,34 21,40 31,28 28,9 17,4|51,60 40,70 41,91 53,98 64,86 61,66 49,60']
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
  function Pen(w, h) { this.w = w; this.h = h; this.strokes = []; this.labels = []; this.parts = {}; this.seed = 1; }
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

  /* ---------- lesson colours and numbers ---------- */
  var FIELD = '#7a48c2', PALE_FIELD = '#dccdf5', PALE_COPPER = '#ffd3a6', PAINT = '#ffb000', CARBON = '#59616b', RAD = Math.PI / 180;
  var LAG = 50, WEAK = 0.3; // picture settings only, as in labs/mch-06.js
  // Flux across the pole face: x is 0 at the far unshaded edge and 1 inside the shading ring.
  function fluxAt(x, deg) { return (1 - WEAK * x) * Math.cos((deg - LAG * x) * RAD); }
  function strongest(deg) { var best = 0, spot = 0; for (var i = 0; i <= 50; i++) { var v = Math.abs(fluxAt(i / 50, deg)); if (v > best + 1e-9) { best = v; spot = i / 50; } } return spot; }
  // Supply wording for boards 1 and 6 and their descriptions. Volts and hertz come from the one country profile in shell/course.js.
  function supply() {
    var au = window.ECD.course.countries.AU;
    return {
      phase: au.phaseVolts,
      nominal: au.phaseVolts + '/' + au.lineVolts + ' V nominal at ' + au.hertz + ' Hz',
      site: au.sitePhaseVolts + '/' + au.siteLineVolts + ' V still very standard on site',
      asnzs: 'Standard: AS/NZS TBC', iec: 'Standard: IEC TBC'
    };
  }
  // The syllabus exercises keep their own 240 V figures.
  var EX = { volts: 240, watts: 800, upf: 0.9, amps: 0.2, fpf: 0.5 };

  /* ---------- shared shapes ---------- */
  // Radius and clockwise angle from the top, seen from the front.
  function polar(cx, cy, rad, a) { return [cx + rad * Math.sin(a), cy - rad * Math.cos(a)]; }
  function poles(p, cx, cy, R, fills) {
    p.oval(cx, cy, R, R, INK, 6, STEEL); p.oval(cx, cy, R * 0.9, R * 0.9, INK, 3, PAPER);
    [0, Math.PI].forEach(function (base, n) {
      p.part('pole' + n, function () {
        p.poly([[0.9, -0.26], [0.9, 0.26], [0.7, 0.34], [0.7, 0.8], [0.54, 0.8], [0.54, 0.4], [0.54, 0], [0.54, -0.4], [0.54, -0.8], [0.7, -0.8], [0.7, -0.34]].map(function (q) { return polar(cx, cy, q[0] * R, base + q[1]); }), INK, 4, fills ? fills[n] : STEEL2);
      });
      [-0.44, 0.44].forEach(function (a) { var q = polar(cx, cy, R * 0.8, base + a); p.oval(q[0], q[1], R * 0.075, R * 0.06, INK, 3, COPPER); });
    });
  }
  // side 1 puts the top ring on the right, so the shaft turns clockwise from the front. side -1 is the other build.
  function shadedPole(p, key, cx, cy, R, side) {
    var i, a;
    poles(p, cx, cy, R);
    [0, Math.PI].forEach(function (base) {
      p.part(key + 'ring', function () { p.poly([[0.73, 0.46], [0.73, 0.88], [0.52, 0.88], [0.52, 0.46]].map(function (q) { return polar(cx, cy, q[0] * R, base + side * q[1]); }), '#e08a2e', r(R * 0.055)); });
    });
    p.part(key + 'rotor', function () {
      p.oval(cx, cy, R * 0.46, R * 0.46, INK, 5, STEEL2);
      for (i = 0; i < 8; i++) { a = polar(cx, cy, R * 0.36, i * Math.PI / 4); p.oval(a[0], a[1], R * 0.05, R * 0.05, INK, 3, i ? COPPER : PAINT); }
      p.oval(cx, cy, R * 0.1, R * 0.1, INK, 4, STEEL);
    });
    (p.spots || (p.spots = {}))[key] = { cx: cx, cy: cy, R: R, side: side };
  }
  function universal(p, key, cx, cy, R, fills) {
    var i, a, b;
    poles(p, cx, cy, R, fills);
    p.part(key + 'rotor', function () {
      p.oval(cx, cy, R * 0.46, R * 0.46, INK, 5, STEEL2);
      for (i = 0; i < 8; i++) { a = polar(cx, cy, R * 0.39, (i + 0.5) * Math.PI / 4); p.oval(a[0], a[1], R * 0.045, R * 0.045, INK, 3, i ? PALE_COPPER : PAINT); }
      p.oval(cx, cy, R * 0.21, R * 0.21, INK, 4, PALE_COPPER);
      for (i = 0; i < 8; i++) { a = polar(cx, cy, R * 0.1, i * Math.PI / 4); b = polar(cx, cy, R * 0.2, i * Math.PI / 4); p.line(a[0], a[1], b[0], b[1], COPPER, 3); }
      p.oval(cx, cy, R * 0.08, R * 0.08, INK, 3, STEEL);
    });
    p.box(cx + R * 0.215, cy - R * 0.05, R * 0.11, R * 0.1, INK, 3, CARBON, 3); p.box(cx - R * 0.325, cy - R * 0.05, R * 0.11, R * 0.1, INK, 3, CARBON, 3);
    (p.spots || (p.spots = {}))[key] = { cx: cx, cy: cy, R: R, side: 1 };
  }
  function turning(p, cx, cy, R, side, color) { p.arrow(round(cx, cy, R * 1.12, R * 1.12, -Math.PI / 2 - side * 0.5, side), color, 6, 20); }
  function coilPoints(x1, y1, x2, y2, n, amp) {
    var len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, lead = len * 0.16, step = (len - lead * 2) / n, pts = [[x1, y1]], i, j, u, v;
    for (i = 0; i < n; i++) for (j = i ? 1 : 0; j <= 4; j++) { u = lead + step * (i + j / 4); v = amp * Math.sin(Math.PI * j / 4); pts.push([x1 + ux * u + uy * v, y1 + uy * u - ux * v, j % 4 === 0]); }
    pts.push([x2, y2]);
    return pts;
  }

  /* ---------- 1. two motors to tell apart ---------- */
  function spot(p, tall) {
    var v = supply(), SH = ['Copper shading rings', 'Plain cage rotor', 'One coil, no brushes', 'Low starting torque'], UN = ['Commutator, brushes', 'Wound armature', 'Can run very fast', 'High starting torque'];
    function facts(name, list, job, x, y, size, gap, color) {
      p.text(name, x, y, size + 5, { bold: true, swipe: color });
      list.forEach(function (s, i) { p.text(s, x, y + gap * (i + 1) + 6, size); });
      p.text(job, x, y + gap * 5 + 8, size, { color: GREEN, bold: true });
    }
    if (tall) {
      p.title(['Two motors to tell apart'], 34, 62, 40, COPPER);
      shadedPole(p, 'a', 150, 232, 114, 1); turning(p, 150, 232, 114, 1, GREEN);
      facts('Shaded pole', SH, 'Bathroom exhaust fan', 292, 142, 25, 36, PALE_COPPER);
      universal(p, 'b', 150, 500, 114); turning(p, 150, 500, 114, 1, GREEN);
      facts('Universal', UN, 'Drill, angle grinder', 292, 410, 25, 36, HI.blue);
      p.text(v.nominal, 300, 658, 23, { align: 'centre' }); p.text(v.site, 300, 690, 23, { align: 'centre' });
      p.text(v.asnzs, 34, 726, 22, { color: GREY }); p.text(v.iec, 566, 726, 22, { color: GREY, align: 'right' });
      p.text('Isolate, lock off, prove dead to inspect', 300, 772, 24, { align: 'centre', color: CORAL });
      return;
    }
    p.title(['Two motors to tell apart'], 50, 74, 46, COPPER);
    shadedPole(p, 'a', 190, 306, 140, 1); turning(p, 190, 306, 140, 1, GREEN);
    facts('Shaded pole', SH, 'Bathroom exhaust fan', 356, 196, 24, 43, PALE_COPPER);
    universal(p, 'b', 752, 306, 140); turning(p, 752, 306, 140, 1, GREEN);
    facts('Universal', UN, 'Drill, angle grinder', 912, 196, 24, 43, HI.blue);
    p.text(v.nominal, 50, 496, 25); p.text(v.site, 560, 496, 25);
    p.text(v.asnzs, 50, 538, 23, { color: GREY }); p.text(v.iec, 560, 538, 23, { color: GREY });
    p.text('Before any inspection: isolate, lock off, tag and prove dead', 50, 582, 26, { color: CORAL });
  }

  /* ---------- 2. the ring makes its part of the pole peak later ---------- */
  function delay(p, tall) {
    function pole(x, y, w, h, size) {
      var foot = y + h, face = y + h * 0.45, slot = x + w * 0.66, i;
      p.poly([[x + w * 0.3, y], [x + w * 0.7, y], [x + w * 0.7, face], [x + w, face], [x + w, foot], [slot + 5, foot], [slot + 5, foot - h * 0.36], [slot - 5, foot - h * 0.36], [slot - 5, foot], [x, foot], [x, face], [x + w * 0.3, face]], INK, 5, STEEL);
      for (i = 0; i < 3; i++) p.line(x + w * 0.27, y + h * (0.1 + 0.12 * i), x + w * 0.73, y + h * (0.13 + 0.12 * i), COPPER, 9);
      p.part('ring', function () { p.box(slot - 1, foot - h * 0.26, x + w - slot + 10, h * 0.13, INK, 3, '#e08a2e', 4); });
      p.text('Coil', x + w * 0.24, y + h * 0.3, size, { align: 'right' }); p.text('Copper ring', x + w * 0.77, y + h * 0.3, size, {});
      p.part('shift', function () { p.arrow([[x + w * 0.18, foot + 14], [x + w * 0.88, foot + 14]], PAINT, 7, 18); });
      p.box(x - 16, foot + 30, w + 32, 38, INK, 4, STEEL2, 6);
      p.part('bars', function () { for (i = 0; i < 8; i++) p.oval(x + w * (i + 0.5) / 8, foot + 49, 9, 9, INK, 3, COPPER); });
      p.face = { x: x, w: w, foot: foot, top: foot - h * 0.1, bar: foot + 49 };
    }
    function wave(x, y, w, amp, at, color) { var q = [], i; for (i = 0; i <= 32; i++) q.push([x + w * i / 32, y - amp * fluxAt(at, i * 360 / 32)]); p.path(q, color, 6); }
    function waves(x, y, w, amp) {
      p.line(x, y, x + w, y, GREY, 3); wave(x, y, w, amp, 0, BLUE); wave(x, y, w, amp, 1, CORAL);
      p.wave = { x: x, y: y, w: w, amp: amp };
    }
    if (tall) {
      p.title(['The shading ring delays', 'part of the field'], 34, 56, 38, COPPER);
      pole(70, 150, 460, 160, 24);
      p.text('Unshaded part', 60, 414, 25, { color: BLUE, bold: true }); p.text('Shaded part', 540, 414, 25, { color: CORAL, bold: true, align: 'right' });
      waves(60, 492, 480, 56);
      p.text('Ring current opposes the change', 40, 592, 27); p.text('So the shaded part peaks later', 40, 634, 27);
      p.part('sweep', function () { p.text('Strongest spot moves to the ring', 40, 684, 28, { swipe: HI.yellow, bold: true }); });
      p.text('The rotor is pulled the same way', 40, 730, 27);
      p.text('Delay and sizes: picture only', 300, 778, 23, { align: 'centre', color: GREY });
      return;
    }
    p.title(['The shading ring delays part of the field'], 50, 72, 43, COPPER);
    pole(86, 142, 440, 224, 26);
    p.text('Unshaded part', 70, 482, 27, { color: BLUE, bold: true }); p.text('Shaded part', 542, 482, 27, { color: CORAL, bold: true, align: 'right' });
    p.text('The rotor is pulled the same way', 70, 538, 28);
    p.text('Unshaded field', 640, 148, 27, { color: BLUE, bold: true }); p.text('Shaded field', 960, 148, 27, { color: CORAL, bold: true });
    waves(640, 256, 500, 80);
    p.text('Ring current opposes the change', 640, 392, 29); p.text('So the shaded part peaks later', 640, 440, 29);
    p.part('sweep', function () { p.text('Strongest spot moves to the ring', 640, 498, 30, { swipe: HI.yellow, bold: true }); });
    p.text('Delay and sizes: picture only', 640, 566, 24, { color: GREY });
  }

  /* ---------- 3. the rings fix the direction. Two different builds ---------- */
  function fixed(p, tall) {
    function pair(x1, x2, y, R, size, gap) {
      shadedPole(p, 'a', x1, y, R, 1); turning(p, x1, y, R, 1, GREEN);
      shadedPole(p, 'b', x2, y, R, -1); turning(p, x2, y, R, -1, CORAL);
      p.text('Top ring on right', x1, y + R + gap, size, { align: 'centre' }); p.text('Clockwise', x1, y + R + gap * 2, size + 2, { align: 'centre', bold: true, color: GREEN });
      p.text('Top ring on left', x2, y + R + gap, size, { align: 'centre' }); p.text('Anticlockwise', x2, y + R + gap * 2, size + 2, { align: 'centre', bold: true, color: CORAL });
    }
    if (tall) {
      p.title(['Shading rings fix the', 'direction'], 34, 58, 42, GREEN);
      pair(158, 442, 304, 124, 25, 38);
      p.part('rule', function () { p.text('Unshaded part to shaded part', 40, 566, 31, { swipe: HI.yellow, bold: true }); });
      p.part('swap', function () { p.text('Swap supply leads: no change', 40, 622, 29); });
      p.text('Two builds, not a wiring change', 40, 670, 29);
      p.text('On DC the field is steady: no start', 40, 718, 27);
      p.text('Seen from the front', 300, 772, 24, { align: 'centre', color: GREY });
      return;
    }
    p.title(['Shading rings fix the direction'], 50, 74, 46, GREEN);
    pair(206, 560, 302, 144, 27, 40);
    p.text('Seen from the front', 383, 580, 24, { align: 'centre', color: GREY });
    p.part('rule', function () { p.text('Always from the', 780, 180, 31, { swipe: HI.yellow, bold: true }); p.text('unshaded part to', 780, 226, 31, { swipe: HI.yellow, bold: true }); p.text('the shaded part', 780, 272, 31, { swipe: HI.yellow, bold: true }); });
    p.part('swap', function () { p.text('Swap the supply leads:', 780, 342, 29); p.text('no change', 780, 382, 29, { bold: true }); });
    p.text('These are two builds,', 780, 444, 29); p.text('not a wiring change', 780, 484, 29);
    p.text('DC field is steady: no start', 780, 552, 27);
  }

  /* ---------- 4. universal motor: field and armature reverse together ---------- */
  function together(p, tall) {
    function rows(x, ys, w, amp, size) {
      var names = [['Field', 'current'], ['Armature', 'current'], ['Torque', 'one way']], colors = [BLUE, COPPER, GREEN];
      ys.forEach(function (y, k) {
        var q = [], i, n = 40;
        for (i = 0; i <= n; i++) { var c = Math.cos(4 * Math.PI * i / n); q.push([x + w * i / n, k === 2 ? y - amp * 1.5 * c * c : y - amp * c]); }
        p.line(x, y, x + w, y, GREY, 3); p.path(q, colors[k], 6);
        p.text(names[k][0], x - 18, y - (k === 2 ? amp * 0.9 : 8), size, { align: 'right', bold: true, color: colors[k] }); p.text(names[k][1], x - 18, y - (k === 2 ? amp * 0.9 : 8) + size * 1.35, size, { align: 'right' });
      });
      p.rows = { x: x, ys: ys, w: w, amp: amp };
    }
    if (tall) {
      p.title(['Both reverse together,', 'torque does not'], 34, 58, 40, BLUE);
      rows(166, [194, 298, 422], 390, 38, 25);
      universal(p, 'b', 150, 556, 98, [HI.coral, HI.blue]); turning(p, 150, 556, 98, 1, GREEN);
      p.text('Dot: towards you', 292, 500, 25); p.text('Cross: away', 292, 536, 25);
      p.part('same', function () { p.text('Push stays', 292, 594, 30, { swipe: HI.yellow, bold: true }); p.text('the same way', 292, 636, 30, { swipe: HI.yellow, bold: true }); });
      p.text('So it runs on AC or DC', 40, 706, 30, { bold: true });
      p.text('Use only the supply on the nameplate', 40, 758, 26, { color: CORAL });
      return;
    }
    p.title(['Both reverse together, torque does not'], 50, 72, 44, BLUE);
    rows(196, [178, 306, 458], 440, 48, 27);
    p.text('Two cycles of AC. On DC all three stay steady', 60, 516, 25);
    universal(p, 'b', 836, 288, 150, [HI.coral, HI.blue]); turning(p, 836, 288, 150, 1, GREEN);
    p.text('Dot:', 1016, 190, 26, { bold: true }); p.text('towards you', 1016, 226, 26); p.text('Cross:', 1016, 284, 26, { bold: true }); p.text('away', 1016, 320, 26);
    p.part('same', function () { p.text('Push stays the same way', 690, 500, 33, { swipe: HI.yellow, bold: true }); });
    p.text('So it runs on AC or DC', 60, 572, 31, { bold: true });
    p.text('Use only the supply on the nameplate', 600, 572, 27, { color: CORAL });
  }

  /* ---------- 5. one series circuit, and how it is reversed ---------- */
  function series(p, tall) {
    function circuit(x, y, k, size) {
      var q = function (a, b) { return [x + a * k, y + b * k]; }, L = function (list, color, width) { p.path(list.map(function (z) { var e = q(z[0], z[1]); return [e[0], e[1], true]; }), color || INK, width || 5); };
      var c = q(250, 150), R = 66 * k, i, a, b;
      p.part('wire', function () { L([[0, 0], [90, 0]]); });
      p.part('wire', function () { var f = q(90, 0), g = q(400, 0); p.path(coilPoints(f[0], f[1], g[0], g[1], 5, 20 * k), BLUE, 6); });
      p.part('wire', function () { L([[400, 0], [450, 0], [450, 150]]); });
      p.part('straight', function () { L([[450, 150], [336, 150]], COPPER); L([[164, 150], [50, 150]], COPPER); });
      p.part('wire', function () { L([[50, 150], [50, 290], [0, 290]]); });
      p.part('rotor', function () {
        p.oval(c[0], c[1], R, R, INK, 5, PALE_COPPER);
        for (i = 0; i < 6; i++) { a = polar(c[0], c[1], R * 0.35, i * Math.PI / 3); b = polar(c[0], c[1], R * 0.86, i * Math.PI / 3); p.line(a[0], a[1], b[0], b[1], i ? COPPER : PAINT, 6); }
        p.oval(c[0], c[1], R * 0.16, R * 0.16, INK, 4, STEEL);
      });
      a = q(318, 137); b = q(162, 137);
      p.box(a[0], a[1], 20 * k, 26 * k, INK, 4, CARBON, 3); p.box(b[0], b[1], 20 * k, 26 * k, INK, 4, CARBON, 3);
      a = q(0, 0); b = q(0, 290); p.oval(a[0], a[1], 6, 6, INK, 4, PAPER); p.oval(b[0], b[1], 6, 6, INK, 4, PAPER);
      a = q(244, 48); p.text('Field coils', a[0], a[1], size, { align: 'centre', color: BLUE, bold: true });
      a = q(250, 260); p.text('Armature', a[0], a[1], size, { align: 'centre', color: COPPER, bold: true });
      a = q(366, 194); p.text('Brush', a[0], a[1], size); a = q(-8, 146); p.text('AC', a[0], a[1], size);
      p.circuit = { q: q, k: k, c: c, R: R };
    }
    if (tall) {
      p.title(['One current, one path'], 34, 62, 42, COPPER);
      circuit(74, 142, 1, 25);
      p.text('Same current in field and armature', 40, 492, 27);
      p.part('swapArm', function () { p.text('Swap armature leads: it reverses', 40, 546, 29, { swipe: HI.yellow, bold: true }); });
      p.text('Swap supply leads: no change', 40, 596, 28); p.text('Some are built for one way only', 40, 642, 27);
      p.text('Isolate and prove dead before a change', 40, 700, 26, { color: CORAL });
      p.text('Never run it unloaded: it can overspeed', 40, 746, 26, { color: CORAL });
      return;
    }
    p.title(['One current, one path'], 50, 74, 46, COPPER);
    circuit(80, 160, 1.08, 27);
    p.text('Same current in field and armature', 620, 168, 29);
    p.part('swapArm', function () { p.text('Swap the armature leads: it reverses', 620, 238, 29, { swipe: HI.yellow, bold: true }); });
    p.text('Swap the supply leads: no change', 620, 300, 29); p.text('A drill has a built-in reversing switch', 620, 352, 28); p.text('Some motors are built for one way only', 620, 404, 28);
    p.text('Isolate and prove dead before a change', 620, 466, 27, { color: CORAL });
    p.text('Never run it without its normal load: it can reach a dangerous speed', 50, 566, 30, { color: CORAL });
  }

  /* ---------- 6. two short sums on the 240 V site examples ---------- */
  function example(p, tall) {
    var bottom = EX.volts * EX.upf, i = (EX.watts / bottom).toFixed(2), va = EX.volts * EX.amps, w = va * EX.fpf;
    p.steps = [];
    function drill(cx, cy, k) {
      var q = function (a, b) { return [cx + a * k, cy + b * k]; };
      p.poly([q(-52, 18), q(-14, 18), q(-22, 84), q(-66, 84)], INK, 4, HI.blue);
      p.box(cx - 76 * k, cy - 28 * k, 112 * k, 50 * k, INK, 5, HI.blue, 9);
      p.poly([q(37, -17), q(60, -9), q(60, 7), q(37, 15)], INK, 4, STEEL2);
      p.part('bit', function () { p.line(cx + 62 * k, cy - 1, cx + 108 * k, cy - 1, GREY, 8); });
      p.bit = [cx + 62 * k, cx + 108 * k, cy - 1];
    }
    function fan(cx, cy, R) {
      p.oval(cx, cy, R, R, INK, 5, STEEL);
      p.part('blades', function () { for (var n = 0; n < 5; n++) { var a = n * TAU / 5; p.path([polar(cx, cy, R * 0.16, a), polar(cx, cy, R * 0.6, a - 0.28), polar(cx, cy, R * 0.86, a + 0.05), polar(cx, cy, R * 0.66, a + 0.42), polar(cx, cy, R * 0.16, a + 0.5)], INK, 4, { fill: PALE_COPPER }); } });
      p.oval(cx, cy, R * 0.17, R * 0.17, INK, 4, COPPER);
      p.fan = [cx, cy];
    }
    function sums(list, x, ys, size, big) {
      list.forEach(function (s, n) {
        var z = n === list.length - 1 ? big : size, k = p.steps.length, at = x + (n ? size * 0.6 : 0);
        p.part('step' + k, function () { p.text(s, at, ys[n], z, { bold: n === 0 || z === big }); });
        p.steps.push({ x: at - 14, y: ys[n] - z * 0.35, w: measure(s, z) + 28, h: z * 1.35, last: z === big });
      });
      var end = p.steps[p.steps.length - 1];
      p.ring(end.x + end.w / 2, end.y, end.w / 2 + 14, big * 0.95, CORAL, 5);
    }
    var A = ['I = P \u00f7 (V \u00d7 pf)', '= ' + EX.watts + ' \u00f7 (' + EX.volts + ' \u00d7 ' + EX.upf + ')', '= ' + EX.watts + ' \u00f7 ' + bottom, '= ' + i + ' A'];
    var B = ['P = V \u00d7 I \u00d7 pf', '= ' + EX.volts + ' \u00d7 ' + EX.amps + ' \u00d7 ' + EX.fpf, '= ' + va + ' VA \u00d7 ' + EX.fpf, '= ' + w + ' W'];
    var note = 'Site examples at ' + EX.volts + ' V. Nominal is ' + supply().phase + ' V';
    if (tall) {
      p.title(['Worked example: I and P'], 34, 58, 40, CORAL);
      drill(116, 158, 0.82);
      p.text('Universal motor', 240, 138, 27, { bold: true, swipe: HI.blue }); p.text(EX.watts + ' W input, ' + EX.volts + ' V', 240, 178, 26); p.text('Power factor ' + EX.upf, 240, 214, 26);
      sums(A, 60, [268, 312, 356, 410], 29, 38);
      fan(116, 508, 62);
      p.text('Shaded-pole fan', 240, 480, 27, { bold: true, swipe: PALE_COPPER }); p.text(EX.amps + ' A at ' + EX.volts + ' V', 240, 520, 26); p.text('Power factor ' + EX.fpf, 240, 556, 26);
      sums(B, 60, [602, 638, 674, 734], 27, 36);
      p.text(note, 300, 785, 23, { align: 'centre' });
      return;
    }
    p.title(['Worked example: current and power'], 50, 74, 46, CORAL);
    drill(150, 176, 0.92);
    p.text('Universal motor', 290, 154, 29, { bold: true, swipe: HI.blue }); p.text(EX.watts + ' W input, ' + EX.volts + ' V', 290, 196, 27); p.text('Power factor ' + EX.upf, 290, 234, 27);
    sums(A, 80, [306, 358, 410, 476], 34, 46);
    p.line(596, 130, 598, 500, STEEL2, 4);
    fan(728, 188, 74);
    p.text('Shaded-pole fan', 830, 154, 29, { bold: true, swipe: PALE_COPPER }); p.text(EX.amps + ' A at ' + EX.volts + ' V', 830, 196, 27); p.text('Power factor ' + EX.fpf, 830, 234, 27);
    sums(B, 660, [306, 358, 410, 476], 34, 46);
    p.text(note, 60, 552, 26); p.text('P is input power, not shaft power', 660, 552, 26);
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: spot, title: 'Two Motors to Tell Apart', about: function () { var v = supply(); return 'Two motors seen from the front. The shaded-pole motor has a copper shading ring on part of each pole, one main coil and a plain cage rotor. It has no brushes and low starting torque. A bathroom exhaust fan often uses one. The universal motor has a wound armature, a commutator and brushes. It has high starting torque and can run very fast. A drill or angle grinder commonly uses one. Some newer fans and cordless tools use other motor types, so check the nameplate. Before any inspection, isolate, lock off, tag and prove dead. Australian supply: ' + v.nominal + '. ' + v.site + '. ' + v.asnzs + '. ' + v.iec + '.'; } },
    { draw: delay, title: 'The Shading Ring Delays Part of the Field', about: function () { return 'One pole face with a rotor surface below it. A copper ring goes round the right-hand part of the pole. The changing field induces current in the ring, and that current opposes the change. So the field in the shaded part peaks later than the field in the unshaded part. The strongest spot moves across the pole face towards the ring, and the rotor is pulled the same way. A graph shows the shaded field smaller and later. The delay and sizes are for the picture only, not motor data.'; } },
    { draw: fixed, title: 'Shading Rings Fix the Direction', about: function () { return 'Two shaded-pole motors built differently, seen from the front. With the top ring on the right the rotor turns clockwise. With the top ring on the left it turns anticlockwise. The field always moves from the unshaded part of each pole to the shaded part. Swapping the supply leads does not change the direction. On DC the field is steady, so the motor does not start.'; } },
    { draw: together, title: 'Both Reverse Together, Torque Does Not', about: function () { return 'Three graphs over two cycles of AC. In a universal motor the field coils and armature are in series, so their currents rise, fall and reverse together. Two reversals leave the push in the same direction, so torque pulses but never reverses. An end view shows the poles and the armature current. A dot is current towards you and a cross is current away. On DC all three stay steady. The motor can run on AC or DC, but use only the supply marked on the nameplate, because its switch and speed control may be made for AC only.'; } },
    { draw: series, title: 'One Current, One Path', about: function () { return 'A series circuit. Current goes through the field coils, one brush, the armature, the other brush and back. Swapping the supply leads reverses both field and armature, so the direction does not change. To reverse the motor, swap the armature leads or the field leads, but not both. A drill does this with its built-in reversing switch. Some motors are built for one direction only. Isolate and prove dead before a change. Never run a universal motor without its normal load or gearing, because it can reach a dangerous speed.'; } },
    { draw: example, title: 'Worked Example: Current and Power', about: function () { var bottom = EX.volts * EX.upf, v = supply(); return 'Two site examples at 240 V. A universal motor takes 800 W input at power factor 0.9. Current is 800 divided by 240 times 0.9. That is 800 divided by ' + bottom + ', which is ' + (EX.watts / bottom).toFixed(2) + ' amps. A shaded-pole fan draws 0.2 amps at power factor 0.5. Power is 240 times 0.2 times 0.5. That is 48 volt-amps times 0.5, which is 24 W. Both sums use input power from the supply, not shaft power. The nominal supply is ' + v.phase + ' V. Illustrative examples only.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('MCH-06 board index must be 0 to ' + (BOARDS.length - 1));
    var p = new Pen(portrait ? 600 : 1200, portrait ? 800 : 600);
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
    // Dashes that swing back and forth, because this is AC.
    function sway(g, d, width) {
      var el = path(g, d, PAPER, width);
      el.style.strokeDasharray = '5 11';
      frames.push(function (t) { el.style.strokeDashoffset = String(n1(15 * Math.sin(t * TAU / 1.8))); });
      return el;
    }
    // Yellow glow that crosses each pole face from the unshaded part to the ring, twice each supply cycle.
    function faceGlow(key) {
      var v = p.spots[key], g = after(key + 'ring'), glows = [0, Math.PI].map(function (base) { return { base: base, el: dot(g, v.R * 0.075, HI.yellow, PAINT) }; }), rings = part(key + 'ring').map(function (i) { return path(g, data[i].d, HI.yellow, r(v.R * 0.025)); });
      return function (deg) {
        var x = strongest(deg);
        glows.forEach(function (q) { var at = polar(v.cx, v.cy, v.R * 0.62, q.base + v.side * (-0.68 + 1.36 * x)); place(q.el, at[0], at[1]); show(q.el, Math.abs(fluxAt(x, deg)) * 1.3); });
        rings.forEach(function (el) { show(el, Math.abs(Math.sin((deg - LAG) * RAD))); });
      };
    }

    /* ---------- 1. both rotors turn. The ring glows on one, the brushes spark on the other ---------- */
    function spotSketch() {
      var a = p.spots.a, b = p.spots.b, glow = faceGlow('a'), g = top();
      var sparks = [-1, 1].map(function (s) { return { s: s, el: dot(g, b.R * 0.035, HI.yellow, PAINT) }; });
      frames.push(function (t) {
        glow(wrap(t * 100, 360));
        turn('arotor', wrap(t * 42, 360), a.cx, a.cy); turn('brotor', wrap(t * 126, 360), b.cx, b.cy);
        sparks.forEach(function (q) { place(q.el, b.cx + q.s * b.R * 0.215, b.cy + b.R * 0.07); show(q.el, Math.sin(t * 17 + q.s) * 1.4 - 0.4); });
      });
    }

    /* ---------- 2. flux strength across the pole face, with its two graphs ---------- */
    function delaySketch() {
      var f = p.face, w = p.wave, COLS = 11, g = after('ring'), bars = [], i;
      hide('shift'); hide('bars');
      for (i = 0; i < COLS; i++) { var x = f.x + f.w * (i + 0.5) / COLS, d = seg(x, f.top, x, f.foot + 26); bars.push({ at: Math.min(1, i / (COLS - 2)), n: path(g, d, CORAL, 9), s: path(g, d, BLUE, 9) }); }
      var ring = part('ring').map(function (n) { return path(g, data[n].d, PAINT, 7); });
      var low = after('bars'), rotor = [], pitch = f.w / 8;
      for (i = 0; i < 9; i++) rotor.push(dot(low, 9, COPPER, INK));
      var over2 = top(), mark = path(over2, 'M-13 -9L13 -9L0 9Z', INK, 3, HI.yellow), beam = path(over2, seg(0, -w.amp - 6, 0, w.amp + 6), INK, 2.5), plain = dot(over2, 9, BLUE, INK), shaded = dot(over2, 9, CORAL, INK);
      frames.push(function (t) {
        var deg = wrap(t * 60, 360), u = deg / 360, spotX = strongest(deg), go = wrap(t * 26, pitch), x = w.x + w.w * u;
        bars.forEach(function (q) { var v = fluxAt(q.at, deg); show(q.n, v); show(q.s, -v); });
        ring.forEach(function (el) { show(el, Math.abs(Math.sin((deg - LAG) * RAD))); });
        rotor.forEach(function (el, n) { var at = (n - 0.5) * pitch + go; place(el, f.x + at, f.bar); show(el, Math.min((at + 12) / 14, (f.w + 12 - at) / 14)); });
        place(mark, f.x + f.w * (0.05 + 0.9 * spotX), f.foot + 16); show(mark, Math.abs(fluxAt(spotX, deg)) * 1.4);
        place(beam, x, w.y); place(plain, x, w.y - w.amp * fluxAt(0, deg)); place(shaded, x, w.y - w.amp * fluxAt(1, deg));
        fade('sweep', 0.5 + 0.5 * ease(spotX));
      });
    }

    /* ---------- 3. two builds, each led towards its own rings ---------- */
    function fixedSketch() {
      var T = 12, sides = ['a', 'b'].map(function (k) { return { k: k, v: p.spots[k], glow: faceGlow(k) }; });
      frames.push(function (t) {
        var s = wrap(t, T), swapped = ease((s - 6) / 0.4) - ease((s - 11.4) / 0.4);
        sides.forEach(function (q) { q.glow(wrap(t * 80, 360)); turn(q.k + 'rotor', wrap(q.v.side * t * 40, 360), q.v.cx, q.v.cy); });
        fade('rule', 1 - 0.5 * swapped); fade('swap', 0.5 + 0.5 * swapped);
      });
    }

    /* ---------- 4. poles and armature current change sign together. The rotor never turns back ---------- */
    function togetherSketch() {
      var v = p.spots.b, w = p.rows, T = 12, colors = [BLUE, COPPER, GREEN], i;
      hide('pole0'); hide('pole1');
      var tints = [0, 1].map(function (n) { var d = data[part('pole' + n)[0]].d, g = after('pole' + n); path(g, d, INK, 4, STEEL2); return { n: path(g, d, INK, 4, HI.coral), s: path(g, d, INK, 4, HI.blue), way: n ? -1 : 1 }; });
      var ink = top(), marks = [], q = v.R * 0.032;
      for (i = 0; i < 8; i++) marks.push([0, 1].map(function (into) { // dot is towards you, cross is away
        var b = group(ink);
        dot(b, v.R * 0.065, PALE_COPPER, INK);
        if (into) { path(b, seg(-q, -q, q, q), INK, 3); path(b, seg(-q, q, q, -q), INK, 3); } else dot(b, v.R * 0.022, INK, INK);
        return b;
      }));
      var beam = path(ink, seg(0, w.ys[0] - w.amp - 6, 0, w.ys[2] + 6), INK, 2.5), balls = colors.map(function (c) { return dot(ink, 9, c, INK); });
      frames.push(function (t) {
        var u = wrap(t / T, 1), c = Math.cos(4 * Math.PI * u), x = w.x + w.w * u, deg = wrap(t * 54, 360);
        place(beam, x, 0);
        balls.forEach(function (el, k) { place(el, x, w.ys[k] - w.amp * (k === 2 ? 1.5 * c * c : c)); });
        tints.forEach(function (e) { show(e.n, c * e.way); show(e.s, -c * e.way); });
        turn('brotor', deg, v.cx, v.cy);
        marks.forEach(function (pair, n) { // the commutator keeps each half of the armature on one sign
          var a = (deg + (n + 0.5) * 45) * RAD, at = polar(v.cx, v.cy, v.R * 0.39, a), half = clamp(Math.abs(Math.cos(a)) * 5) * (Math.cos(a) > 0 ? 1 : -1) * c;
          pair.forEach(function (el, into) { place(el, at[0], at[1]); show(el, (into ? -half : half) * 1.6); });
        });
        fade('same', 0.4 + 0.6 * c * c);
      });
    }

    /* ---------- 5. run, stop with the power off, swap the armature leads, run the other way ---------- */
    function seriesSketch() {
      var c = p.circuit, T = 20, q = c.q, moving = [];
      function line(list) { return list.map(function (e, i) { var z = q(e[0], e[1]); return (i ? 'L' : 'M') + n1(z[0]) + ' ' + n1(z[1]); }).join(''); }
      var g = after('straight'), up = line([[450, 150], [450, 76], [146, 76], [146, 150], [162, 150]]), low = line([[50, 150], [50, 224], [354, 224], [354, 150], [338, 150]]);
      var crossed = [up, low].map(function (d) { return path(g, d, CORAL, 5); });
      part('wire').forEach(function (i) { moving.push([sway(after('wire'), data[i].d, 2.4), 0]); });
      part('straight').forEach(function (i) { moving.push([sway(g, data[i].d, 2.4), 1]); });
      [up, low].forEach(function (d) { moving.push([sway(g, d, 2.4), -1]); });
      // Degrees turned in one pass: forward to rest, then the same amount back.
      function turned(t) { function hump(x) { x = Math.min(8.5, Math.max(0, x)); return 80 * (x - 8.5 / TAU * Math.sin(x * TAU / 8.5)); } return hump(t) - hump(t - 10); }
      frames.push(function (t) {
        var s = wrap(t, T), h = wrap(s, 10), on = Math.min(ease(h / 0.4), 1 - ease((h - 7.6) / 0.5)), swapped = ease((s - 9) / 0.5) - ease((s - 19) / 0.5);
        crossed.forEach(function (el) { show(el, swapped); });
        fade('straight', 1 - swapped);
        moving.forEach(function (m) { show(m[0], on * (m[1] === 0 ? 1 : m[1] > 0 ? 1 - swapped : swapped)); });
        turn('rotor', turned(s), c.c[0], c.c[1]);
        fade('swapArm', 0.4 + 0.6 * swapped);
      });
    }

    /* ---------- 6. drill and fan run while the steps are read in order ---------- */
    function exampleSketch() {
      var EACH = 2.6, T = EACH * p.steps.length + 1, half = p.steps.length / 2, b = p.bit, twist = after('bit'), marks = [0, 1, 2, 3].map(function () { return path(twist, seg(-3, -4, 3, 4), INK, 2.5); });
      var swipes = p.steps.map(function (q, i) { return path(under('step' + i), 'M0 0', q.last ? HI.yellow : HI.green, q.h * 0.85); });
      frames.push(function (t) {
        var u = wrap(t, T), long = b[1] - b[0] - 8;
        marks.forEach(function (el, i) { place(el, b[0] + 4 + wrap(t * 30 + i * long / 4, long), b[2]); });
        turn('blades', wrap(t * 100, 360), p.fan[0], p.fan[1]);
        swipes.forEach(function (el, i) {
          var q = p.steps[i], k = ease((u - i * EACH) / 0.8), pad = q.h * 0.4, until = i < half ? half * EACH : T;
          el.setAttribute('d', seg(q.x + pad, q.y, q.x + pad + Math.max(1, (q.w - pad * 2) * k), q.y));
          show(el, k ? (q.last ? until - u : u < (i + 1) * EACH ? 1 : 1 - (u - (i + 1) * EACH) / 0.5) : 0);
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
    try { [spotSketch, delaySketch, fixedSketch, togetherSketch, seriesSketch, exampleSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     spotlight for shaded: 0 rings, 1 coil, 2 cage, 3 poles. For universal: 0 commutator, 1 brushes, 2 field coils, 3 armature. */
  var POINTS = [
    { motor: 'shaded', ring: 'right', leads: 'normal', spotlight: 2 },     // plain cage rotor, no brushes
    { motor: 'shaded', ring: 'right', leads: 'normal', spotlight: 0 },     // the rings
    { motor: 'shaded', ring: 'left', leads: 'normal', spotlight: 0 },      // the other build
    { motor: 'universal', ring: 'right', leads: 'normal', spotlight: 3 },  // same current in the armature
    { motor: 'universal', ring: 'right', leads: 'arm', spotlight: 1 },     // armature leads swapped at the brushes
    { motor: 'universal', ring: 'right', leads: 'normal', spotlight: 0 }   // the universal motor in the worked example
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('MCH-06 preset point must be 1 to ' + POINTS.length);
    return { motor: q.motor, supply: 'ac', ring: q.ring, leads: q.leads, spotlight: q.spotlight, watts: EX.watts, upf: EX.upf, famps: EX.amps, fpf: EX.fpf, phase: 0, playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['mch-06'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
