/* ENG-EMT-001 · boards/mch-01.js · LESSON-MCH-01 Studio v1 whiteboard
   Three-phase induction motor: parts and principle. Six original boards and their in-place moving sketches.
   Registers window.StudioBoards['mch-01'] = {boards, createSketch, preset}. No other global, asset, font or dependency.
   boards(index, portrait): index 0 to 5, returns {title, description, width, height, strokes: [{d, color, width, opacity?, fill?}]}.
   createSketch(svg, paths, index, portrait): returns {render(seconds), dispose()}. Every frame depends only on seconds.
   preset(point): point 1 to 6, returns a plain patch for the MCH-01 lesson state. It never touches a prediction or an answer.
   Lettering and pen helpers are local copies from the locked MCH-07 template (build 7517d70a17e7).
   Angles are degrees clockwise from the top, seen from the shaft end, as in labs/mch-01.js.
   Illustrative teaching sketches, not design data. */
(function () {
  'use strict';

  /* ---------- marker colours for a white board ---------- */
  var INK = '#1b1d22', GREY = '#6c747e', BLUE = '#1c67c4', GREEN = '#1f8449', CORAL = '#d2452f', COPPER = '#bd6a26';
  var PHASE = ['#c07a00', BLUE, GREEN]; // L1 amber, matching the studio scope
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
    '!': [18, '9,0 8,70|8,94 10,99']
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

  /* ---------- additions for this lesson ---------- */
  GLYPH['\u0394'] = [68, '34,1 5,98! 64,97! 34,1'];
  GLYPH['?'] = [50, '5,18 20,1 42,10 42,32 25,52 24,72|24,93 26,99'];
  var FLUX = '#7a48c2'; // only used for magnetic field
  var BAR = '#f3cfae';  // copper fill, stator windings only
  // Aluminium cage: bars and end rings. studio/whiteboard.css already has a Graphite colour for each of these.
  var ALU = '#66717d', ALU_FAR = '#aab3bc', ALU_FILL = '#c3ccd4';
  // The air gap lines have colours of their own, one step from the highlighter yellow #ffd21f and the cage glow #ffb400, so Graphite can recolour
  // them alone, in studio/motor-views.css. AIR_GAP_INK is the drawn line and GAP_LIT is the moving glow over it.
  var AIR_GAP_INK = '#ffd220', GAP_LIT = '#ffb401';
  var RAD = Math.PI / 180, TAU = Math.PI * 2;
  var SLOW = 11 / 12;   // rotor speed over field speed, same enlarged lag as labs/mch-01.js

  // Name the strokes drawn inside fn, so the moving sketch can find them. Names stay private to this file.
  pen.mark = function (name, fn) {
    var from = this.strokes.length, list = this.tags[name] = this.tags[name] || [];
    fn(this);
    for (var i = from; i < this.strokes.length; i++) list.push(i);
    return this;
  };
  // Supply comes from the one country profile in shell/course.js.
  function supply() {
    var ecd = typeof window !== 'undefined' && window.ECD, au = ecd && ecd.course && ecd.course.countries && ecd.course.countries.AU || {};
    return { line: au.lineVolts || 400, phase: au.phaseVolts || 230, hertz: au.hertz || 50 };
  }
  function polar(cx, cy, rad, deg) { return [cx + rad * Math.sin(deg * RAD), cy - rad * Math.cos(deg * RAD)]; }
  function arc(cx, cy, rad, from, sweep) {
    var n = Math.max(4, Math.ceil(Math.abs(sweep) / 20)), out = [];
    for (var i = 0; i <= n; i++) out.push(polar(cx, cy, rad, from + sweep * i / n));
    return out;
  }
  // Current into the board is a cross, out of the board is a dot. Zero is an empty circle.
  pen.current = function (x, y, rad, value, color, ring) {
    this.oval(x, y, rad, rad, color, ring, PAPER);
    if (Math.abs(value) < 0.05) return this;
    var q = rad * 0.5;
    if (value < 0) return this.oval(x, y, rad * 0.2, rad * 0.2, INK, 4, INK);
    this.line(x - q, y - q, x + q, y + q, INK, 4);
    return this.line(x + q, y - q, x - q, y + q, INK, 4);
  };
  // Peak share of rotor bar current. Positive is into the board. Same relation as labs/mch-01.js.
  function barCurrent(bar, field) { return Math.cos((bar - field) * RAD); }
  function standards(p, x, y, gap) {
    p.text('Standard: AS/NZS TBC', x, y, 23, { color: GREY });
    p.text('Standard: IEC TBC', x + gap, y, 23, { color: GREY });
  }

  /* ---------- 1. parts. Section through the shaft, rotor drawn out of the stator ---------- */
  var PULL = 480; // how far the rotor is drawn out
  function parts(p, tall) {
    var x0 = tall ? 190 : 70, y0 = tall ? 732 : 345, k = tall ? 0.58 : 1;
    // a runs along the shaft, b runs across it.
    function q(a, b) { return tall ? [x0 + b * k, y0 - a * k] : [x0 + a * k, y0 + b * k]; }
    function rect(a0, a1, b0, b1, color, width, fill) { p.poly([q(a0, b0), q(a1, b0), q(a1, b1), q(a0, b1)], color, width, fill); }
    function rule(a0, b0, a1, b1, color, width) { var s = q(a0, b0), e = q(a1, b1); p.line(s[0], s[1], e[0], e[1], color, width); }
    p.at = { q: q, k: k, tall: tall };
    p.title(tall ? ['Inside a cage motor'] : ['Inside a three-phase cage motor'], tall ? 34 : 50, tall ? 62 : 76, tall ? 42 : 46, COPPER);
    p.poly([q(440, -172), q(0, -172), q(0, 172), q(440, 172), q(440, 146), q(24, 146), q(24, -146), q(440, -146)], INK, 5, STEEL);
    rect(40, 170, 172, 214, INK, 4, PAPER);
    rule(54, 186, 154, 186, GREY, 3); rule(54, 200, 128, 200, GREY, 3);
    [-1, 1].forEach(function (s) {
      rect(62, 100, s * 86, s * 136, COPPER, 5, BAR); rect(360, 398, s * 86, s * 136, COPPER, 5, BAR);
      rect(100, 360, s * 76, s * 146, INK, 5, STEEL2);
      [150, 200, 250, 300].forEach(function (a) { rule(a, s * 84, a, s * 138, GREY, 3); });
    });
    p.mark('gap', function () { [-1, 1].forEach(function (s) { rule(104, s * 70, 356, s * 70, AIR_GAP_INK, tall ? 5 : 7); }); });
    p.mark('mover', function () {
      rect(925, 950, -172, 172, INK, 5, STEEL);
      rect(506, 1040, -14, 14, INK, 4, STEEL2);
      rect(566, 580, -64, 64, ALU, 5, ALU_FILL); rect(840, 854, -64, 64, ALU, 5, ALU_FILL);
      rect(580, 840, -64, 64, INK, 5, STEEL2);
      [-48, -26, -4, 18, 40].forEach(function (b) { rule(584, b, 836, b + 9, ALU, tall ? 5 : 8); });
    });
    if (tall) {
      p.mark('away', function () {
        p.text('Shaft', 218, 156, 28, { bold: true });
        p.text('End shield', 312, 194, 26);
        p.text('Rotor', 330, 268, 32, { bold: true, swipe: HI.coral });
        p.text('Bars', 330, 330, 27, { color: ALU });
        p.arrow([[322, 320], [280, 318], [222, 314]], ALU, 4, 14);
        p.text('End ring', 330, 384, 27, { color: ALU });
        p.arrow([[322, 374], [280, 380], [222, 396]], ALU, 4, 14);
        p.text('Aluminium cage', 330, 424, 25, { color: ALU, bold: true });
      });
      p.text('Housing', 344, 470, 27, { bold: true }); p.arrow([[336, 462], [316, 468], [292, 484]], INK, 4, 14);
      p.text('Copper windings', 344, 516, 27, { color: COPPER, bold: true }); p.arrow([[336, 508], [300, 508], [258, 511]], COPPER, 4, 14);
      p.text('Stator core', 344, 562, 27, { color: GREEN, bold: true }); p.arrow([[336, 554], [300, 552], [262, 553]], GREEN, 4, 14);
      p.text('Air gap', 344, 610, 27, { swipe: HI.yellow, bold: true }); p.arrow([[332, 600], [290, 602], [235, 606]], INK, 4, 14);
      p.text('Nameplate', 344, 684, 27); p.arrow([[336, 674], [328, 674], [318, 674]], INK, 4, 10);
      p.text('Predict: which parts turn?', 300, 778, 30, { align: 'centre', swipe: HI.blue, bold: true });
      return;
    }
    p.text('Housing', 72, 158, 28, { bold: true });
    p.text('Stator core', 424, 150, 28, { color: GREEN, bold: true }); p.arrow([[440, 158], [420, 188], [398, 232]], GREEN, 5, 16);
    p.text('Nameplate', 252, 552, 26);
    p.text('Copper windings', 410, 572, 26, { color: COPPER, bold: true }); p.arrow([[474, 540], [470, 508], [454, 470]], COPPER, 5, 16);
    p.text('Air gap', 556, 478, 28, { swipe: HI.yellow, bold: true }); p.arrow([[552, 452], [500, 426], [430, 416]], INK, 4, 14);
    p.mark('away', function () {
      p.text('Rotor', 780, 254, 36, { align: 'centre', swipe: HI.coral, bold: true });
      p.text('Bars', 706, 470, 28, { align: 'centre', color: ALU }); p.arrow([[706, 442], [712, 422], [722, 392]], ALU, 5, 15);
      p.text('End ring', 876, 470, 28, { align: 'centre', color: ALU }); p.arrow([[892, 442], [908, 430], [916, 414]], ALU, 5, 15);
      p.text('Aluminium cage', 800, 512, 26, { align: 'centre', color: ALU, bold: true });
      p.text('End shield', 1007, 158, 27, { align: 'centre' });
      p.text('Shaft', 1074, 318, 28, { align: 'centre', bold: true });
    });
    p.text('Predict: which parts turn?', 890, 566, 34, { align: 'centre', swipe: HI.blue, bold: true });
  }

  /* ---------- 2. three currents, one turning field ---------- */
  var COILS = [['U', 0], ['V', 120], ['W', 240]];
  function hollow(p, cx, cy, R) {
    p.at = { cx: cx, cy: cy, R: R };
    p.oval(cx, cy, R, R, INK, 6, STEEL);
    p.oval(cx, cy, R * 0.65, R * 0.65, INK, 5, PAPER);
    COILS.forEach(function (c, i) {
      var amount = Math.cos(c[1] * RAD); // field starts straight up, on the axis of U
      [90, -90].forEach(function (side, j) {
        var at = polar(cx, cy, R * 0.825, c[1] + side), l = polar(cx, cy, R * 0.825, c[1] + side + 21), s = Math.max(23, R * 0.15);
        p.oval(at[0], at[1], R * 0.105, R * 0.105, PHASE[i], 6, PAPER);
        p.mark('mark' + i + j, function () {
          var v = side > 0 ? amount : -amount, z = R * 0.05;
          if (v > 0) { p.line(at[0] - z, at[1] - z, at[0] + z, at[1] + z, INK, 4); p.line(at[0] + z, at[1] - z, at[0] - z, at[1] + z, INK, 4); }
          else p.oval(at[0], at[1], R * 0.022, R * 0.022, INK, 4, INK);
        });
        p.text(c[0], l[0], l[1] + s * 0.5, s, { align: 'centre', color: PHASE[i], bold: true });
      });
    });
    p.mark('field', function () {
      p.arrow([[cx, cy + R * 0.38], [cx, cy - R * 0.4]], FLUX, 9, R * 0.15);
      [-1, 1].forEach(function (s) { p.arrow([[cx + s * R * 0.27, cy + R * 0.24], [cx + s * R * 0.21, cy], [cx + s * R * 0.27, cy - R * 0.26]], FLUX, 4, R * 0.08); });
    });
    p.mark('north', function () { p.text('N', cx, cy + R * 0.505 + R * 0.08, R * 0.16, { align: 'centre', color: CORAL, bold: true }); });
    p.mark('south', function () { p.text('S', cx, cy - R * 0.515 + R * 0.08, R * 0.16, { align: 'centre', color: BLUE, bold: true }); });
  }
  function traces(p, x, y, w, amp, size, width) {
    p.trace = { x: x, y: y, w: w, amp: amp, width: width };
    p.arrow([[x, y], [x + w + 22, y]], INK, 4, 14);
    COILS.forEach(function (c, i) {
      p.sine(x, y, w, amp, c[1] - 90, 1, PHASE[i], width); // a cosine, so U peaks when the field lies on its axis
      p.text(c[0], x + w * i / 3 + (i ? 0 : size * 0.7), y - amp - size * 0.42, size, { align: 'centre', color: PHASE[i], bold: true });
    });
    p.mark('cursor', function () { p.line(x, y - amp - 10, x, y + amp + 10, INK, 3); });
    COILS.forEach(function (c, i) {
      p.mark('pen' + i, function () { p.oval(x, y - amp * Math.cos(c[1] * RAD), 8 - i, 8 - i, PAPER, 2.5, PHASE[i]); });
    });
  }
  function field(p, tall) {
    var v = supply(), speed = 'N_s = 120 \u00d7 ' + v.hertz + ' \u00f7 2 = ' + 120 * v.hertz / 2 + ' rpm';
    var nominal = v.phase + ' V phase / ' + v.line + ' V line, ' + v.hertz + ' Hz';
    if (tall) {
      p.title(['Three currents make', 'a turning field'], 34, 62, 38, FLUX);
      hollow(p, 384, 296, 144);
      p.text('Stator', 34, 192, 28, { bold: true, swipe: HI.green });
      p.text('2-pole sketch', 34, 236, 23); p.text('rotor out', 34, 270, 23);
      p.current(48, 330, 13, 1, INK, 4); p.text('away', 74, 340, 23);
      p.current(48, 374, 13, -1, INK, 4); p.text('towards', 74, 384, 23);
      traces(p, 50, 524, 484, 38, 26, 6);
      p.text('1 cycle = 1 field turn', 300, 600, 28, { align: 'centre', swipe: HI.yellow, bold: true });
      p.text(speed, 300, 648, 28, { align: 'centre' });
      p.text(nominal, 300, 698, 28, { align: 'centre', swipe: HI.blue, bold: true });
      p.text('240 / 415 V is still very standard on site', 300, 740, 23, { align: 'centre' });
      standards(p, 30, 780, 296);
      return;
    }
    p.title(['Three currents make a turning field'], 50, 76, 46, FLUX);
    hollow(p, 340, 352, 212);
    p.text('Stator', 44, 156, 30, { bold: true, swipe: HI.green });
    p.text('2-pole', 44, 200, 23); p.text('sketch', 44, 230, 23);
    p.current(48, 498, 14, 1, INK, 4); p.text('away', 76, 508, 23);
    p.current(48, 546, 14, -1, INK, 4); p.text('towards', 76, 556, 23);
    traces(p, 620, 232, 500, 72, 28, 7);
    p.text('1 cycle = 1 field turn', 620, 372, 32, { swipe: HI.yellow, bold: true });
    p.text(speed, 620, 428, 29);
    p.text(nominal, 620, 488, 30, { swipe: HI.blue, bold: true });
    p.text('240 / 415 V is still very standard on site', 620, 534, 23);
    standards(p, 620, 576, 300);
  }

  /* ---------- 3. cage and induced current ---------- */
  var BARS = 8, START = 67.5; // bars around the cage, and where the N patch sits first, in degrees along the cage
  // Cage unrolled flat, seen from outside and moving with the rotor. Field into the board under N slips to the right.
  // Bar current is positive downwards. Top ring current is positive to the right, and the bottom ring carries it back.
  function sheet(deg, at) { return Math.cos((deg - at) * RAD); }
  function ringShare(deg, at) { return -Math.sin((deg - at) * RAD); }
  function ladder(p, x, y, w, h) {
    var ring = h * 0.13, top = y + h * 0.19, low = y + h - h * 0.06 - ring, pitch = w / BARS, i, mid = (top + ring + low) / 2, reach = (low - top - ring) * 0.4;
    p.at.ladder = { x: x, y: y, w: w, h: h, ring: ring, top: top, low: low, pitch: pitch, mid: mid, reach: reach };
    p.mark('patch', function () { p.box(x, y, w / 2, h, HI.coral, 3, '#ffe3db', 6); p.box(x + w / 2, y, w / 2, h, HI.blue, 3, '#dcefff', 6); });
    p.mark('letterN', function () { p.text('N', x + w * 0.1875, y + h * 0.15, h * 0.125, { align: 'centre', color: CORAL, bold: true }); });
    p.mark('letterS', function () { p.text('S', x + w * 0.6875, y + h * 0.15, h * 0.125, { align: 'centre', color: BLUE, bold: true }); });
    for (i = 0; i < BARS; i++) p.box(x + pitch * (i + 0.5) - 11, top + ring - 2, 22, low - top - ring + 4, ALU, 4, ALU_FILL, 2);
    p.box(x + 6, top, w - 12, ring, ALU, 5, ALU_FILL, 4); p.box(x + 6, low, w - 12, ring, ALU, 5, ALU_FILL, 4);
    p.mark('flow', function () {
      for (i = 0; i < BARS; i++) {
        var k = sheet(i * 45, START), bx = x + pitch * (i + 0.5);
        p.arrow([[bx, mid - reach * k], [bx, mid + reach * k]], INK, 4, 11);
      }
      for (i = 0; i < BARS - 1; i++) {
        var s = ringShare(i * 45 + 22.5, START), rx = x + pitch * (i + 1);
        if (Math.abs(s) < 0.3) continue;
        [[top, s], [low, -s]].forEach(function (e) { p.arrow([[rx - pitch * 0.3 * e[1], e[0] + ring / 2], [rx + pitch * 0.3 * e[1], e[0] + ring / 2]], INK, 4, 10); });
      }
    });
  }
  function basket(p, x, cy, len, ry) {
    var rx = ry * 0.32, at = function (end, deg) { return [x + (end ? len : 0) + rx * Math.sin(deg * RAD), cy - ry * Math.cos(deg * RAD)]; }, i, back = [], front = [];
    p.at = { basket: [] };
    for (i = 0; i < BARS; i++) { var d = i * 45 + 22.5; (d > 180 ? back : front).push(d); p.at.basket.push([at(0, d), at(1, d), d < 180]); }
    p.oval(x, cy, rx, ry, ALU, 11);
    back.forEach(function (d) { var a = at(0, d), b = at(1, d); p.line(a[0], a[1], b[0], b[1], ALU_FAR, 5); });
    front.forEach(function (d) { var a = at(0, d), b = at(1, d); p.line(a[0], a[1], b[0], b[1], ALU, 9); });
    p.mark('basket', function () { p.oval(x + len, cy, rx, ry, ALU, 11); });
  }
  function induce(p, tall) {
    if (tall) {
      p.title(['How current gets', 'into the cage'], 34, 62, 38, BLUE);
      basket(p, 84, 226, 190, 62);
      p.text('Squirrel cage', 346, 192, 28, { bold: true, swipe: HI.yellow });
      p.text('End ring', 366, 238, 25, { color: ALU }); p.arrow([[358, 230], [334, 232], [306, 236]], ALU, 4, 13);
      p.text('Bars', 366, 282, 25, { color: ALU }); p.arrow([[358, 274], [300, 292], [232, 288]], ALU, 4, 13);
      p.text('Typically aluminium', 330, 316, 23, { color: ALU, bold: true });
      p.text('Field slips past', 40, 342, 25, { color: FLUX }); p.arrow([[274, 334], [330, 332], [390, 334]], FLUX, 6, 19);
      ladder(p, 34, 360, 532, 216);
      p.text('Unrolled, seen from outside', 300, 612, 24, { align: 'centre' });
      p.text('1  Field slips past the bars', 40, 660, 26);
      p.text('2  Flux change makes voltage', 40, 700, 26);
      p.text('3  End rings close the path', 40, 740, 26);
      p.text('4  Current flows', 40, 780, 26);
      return;
    }
    p.title(['How current gets into the cage'], 50, 76, 46, BLUE);
    basket(p, 104, 252, 260, 84);
    p.text('Squirrel cage', 66, 402, 30, { bold: true, swipe: HI.yellow });
    p.text('End ring', 392, 176, 25, { color: ALU }); p.arrow([[430, 186], [420, 202], [398, 220]], ALU, 4, 14);
    p.text('Bars', 330, 402, 25, { color: ALU }); p.arrow([[346, 374], [316, 354], [292, 338]], ALU, 4, 14);
    p.text('Typically aluminium', 66, 444, 25, { color: ALU, bold: true });
    p.text('Field slips past', 560, 144, 26, { color: FLUX }); p.arrow([[806, 136], [900, 133], [990, 136]], FLUX, 7, 22);
    ladder(p, 560, 164, 584, 240);
    p.text('Unrolled, seen from outside', 852, 442, 24, { align: 'centre' });
    p.text('1  Field slips past the bars', 60, 506, 28);
    p.text('2  Flux change makes voltage', 60, 560, 28);
    p.text('3  End rings close the path', 640, 506, 28);
    p.text('4  Current flows', 640, 560, 28);
  }

  /* ---------- 4. force and torque ---------- */
  var SLOTS = 12;
  function push(cur) { return cur * cur; } // bar current and field both follow the same shape around the gap
  function pushArrow(o, bar, strength) { // tangent, the way the field turns
    var at = polar(o.cx, o.cy, o.R * 0.5, bar), t = [Math.cos(bar * RAD), Math.sin(bar * RAD)], a = o.R * 0.075, b = o.R * (0.075 + 0.15 * strength);
    return [[at[0] + t[0] * a, at[1] + t[1] * a], [at[0] + t[0] * b, at[1] + t[1] * b]];
  }
  function rotor(p, cx, cy, R) {
    var o = p.at = { cx: cx, cy: cy, R: R }, i;
    p.oval(cx, cy, R, R, INK, 6, STEEL);
    p.oval(cx, cy, R * 0.68, R * 0.68, INK, 4, PAPER);
    p.oval(cx, cy, R * 0.62, R * 0.62, INK, 5, STEEL2);
    [['north', 180, 'N', HI.coral, CORAL], ['south', 0, 'S', HI.blue, BLUE]].forEach(function (e) {
      var at = polar(cx, cy, R * 0.84, e[1]);
      p.mark(e[0], function () { p.oval(at[0], at[1], R * 0.12, R * 0.12, e[4], 4, e[3]); p.text(e[2], at[0], at[1] + R * 0.078, R * 0.156, { align: 'centre', color: e[4], bold: true }); });
    });
    p.mark('field', function () { p.arrow([[cx, cy + R * 0.37], [cx, cy - R * 0.38]], FLUX, 9, R * 0.13); });
    p.oval(cx, cy, R * 0.12, R * 0.12, INK, 5, STEEL);
    p.mark('key', function () { p.line(cx, cy - R * 0.03, cx, cy - R * 0.1, INK, 5); });
    for (i = 0; i < SLOTS; i++) (function (deg) {
      var at = polar(cx, cy, R * 0.5, deg), v = barCurrent(deg, 0), z = R * 0.032;
      p.mark('bar' + i, function () { p.oval(at[0], at[1], R * 0.062, R * 0.062, ALU, 4, PAPER); });
      p.mark('sign', function () {
        if (v > 0.05) { p.line(at[0] - z, at[1] - z, at[0] + z, at[1] + z, INK, 3.5); p.line(at[0] + z, at[1] - z, at[0] - z, at[1] + z, INK, 3.5); }
        else if (v < -0.05) p.oval(at[0], at[1], R * 0.014, R * 0.014, INK, 3.5, INK);
      });
    }(i * 360 / SLOTS));
    for (i = 0; i < SLOTS; i++) {
      var s = push(barCurrent(i * 30, 0));
      if (s > 0.3) p.mark('push', function () { p.arrow(pushArrow(o, i * 30, s), CORAL, 5, R * 0.075); });
    }
    p.arrow(arc(cx, cy, R * 1.12, 20, 48), CORAL, 6, R * 0.1);
  }
  function torque(p, tall) {
    if (tall) {
      p.title(['Opposite pushes', 'make torque'], 34, 62, 38, CORAL);
      rotor(p, 372, 300, 150);
      p.text('Shaft-end', 34, 186, 23); p.text('view', 34, 218, 23);
      p.current(48, 300, 14, 1, ALU, 4); p.text('away', 76, 310, 23);
      p.current(48, 346, 14, -1, ALU, 4); p.text('towards', 76, 356, 23);
      p.text('Field', 34, 414, 25, { color: FLUX, bold: true }); p.text('Push', 34, 456, 25, { color: CORAL, bold: true });
      p.text('Motor action', 34, 520, 32, { swipe: HI.green, bold: true });
      p.text('Current in a field gets pushed', 34, 566, 27);
      p.text('Turning pair = torque', 300, 636, 36, { align: 'centre', swipe: HI.yellow, bold: true });
      p.text('Field leads, rotor lags', 34, 700, 26); p.text('(lag enlarged)', 390, 700, 23, { color: GREY });
      p.text('Think: stator coils feel changing flux too', 34, 758, 23, { color: BLUE });
      return;
    }
    p.title(['Opposite pushes make torque'], 50, 76, 46, CORAL);
    rotor(p, 330, 356, 200);
    p.text('Shaft-end', 44, 150, 23); p.text('view', 44, 180, 23);
    p.current(52, 498, 14, 1, ALU, 4); p.text('away', 80, 508, 23);
    p.current(52, 546, 14, -1, ALU, 4); p.text('towards', 80, 556, 23);
    p.text('Motor action', 640, 158, 36, { swipe: HI.green, bold: true });
    p.text('Current in a field gets pushed', 640, 212, 28);
    p.text('Field', 640, 268, 27, { color: FLUX, bold: true }); p.arrow([[728, 258], [770, 257], [808, 258]], FLUX, 7, 20);
    p.text('Push', 868, 268, 27, { color: CORAL, bold: true }); p.arrow([[950, 258], [990, 257], [1028, 258]], CORAL, 5, 16);
    p.text('Turning pair = torque', 640, 352, 40, { swipe: HI.yellow, bold: true });
    p.text('Field leads, rotor lags', 640, 430, 27); p.text('(lag enlarged)', 1000, 430, 23, { color: GREY });
    p.line(640, 474, 1130, 472, GREY, 3);
    p.text('Think: stator coils feel', 640, 526, 26, { color: BLUE }); p.text('changing flux too', 640, 566, 26, { color: BLUE });
  }

  /* ---------- 5. force on one bar ---------- */
  function force(p, tall) {
    var x = tall ? 300 : 310, y = tall ? 246 : 296, k = tall ? 0.94 : 1.08, bx = x - 34 * k, by = y + 26 * k, ex = bx + 104 * k, ey = by - 92 * k, rad = 25 * k, i;
    p.title(['Force on one rotor bar'], tall ? 34 : 50, tall ? 62 : 76, tall ? 40 : 46, CORAL);
    p.at = { x: bx, y: by, ex: ex, ey: ey, rad: rad, long: 84 * k };
    p.box(x - 250 * k, y - 118 * k, 84 * k, 236 * k, INK, 5, HI.coral, 6); p.text('N', x - 208 * k, y + 20, 52 * k, { align: 'centre', color: CORAL, bold: true });
    p.box(x + 166 * k, y - 118 * k, 84 * k, 236 * k, INK, 5, HI.blue, 6); p.text('S', x + 208 * k, y + 20, 52 * k, { align: 'centre', color: BLUE, bold: true });
    for (i = 0; i < 4; i++) p.arrow([[x - 156 * k, y + (-84 + 56 * i) * k], [x, y + (-85 + 56 * i) * k], [x + 156 * k, y + (-84 + 56 * i) * k]], FLUX, 5, 17);
    p.text('B', x - 130 * k, y - 94 * k, 30, { color: FLUX, bold: true });
    var n = Math.hypot(ex - bx, ey - by), nx = -(ey - by) / n * rad, ny = (ex - bx) / n * rad;
    p.mark('rod', function () {
      p.path([[bx - nx, by - ny], [ex - nx, ey - ny, true], [ex + (ex - bx) / n * rad * 0.8, ey + (ey - by) / n * rad * 0.8], [ex + nx, ey + ny, true], [bx + nx, by + ny]], INK, 5, { fill: ALU_FILL });
      p.oval(bx, by, rad, rad, INK, 5, PAPER);
    });
    p.mark('cross', function () { var z = rad * 0.5; p.line(bx - z, by - z, bx + z, by + z, INK, 5); p.line(bx + z, by - z, bx - z, by + z, INK, 5); });
    p.mark('tags', function () {
      p.text('I', bx - rad - 22, by + 11, 28, { color: INK, bold: true });
      p.line(bx + nx * 1.55, by + ny * 1.55, ex + nx * 1.55, ey + ny * 1.55, GREY, 4);
      p.text('l', (bx + ex) / 2 + nx * 2.5, (by + ey) / 2 + ny * 2.5 + 8, 30, { align: 'centre', bold: true });
    });
    p.mark('push', function () { p.arrow([[bx, by + rad + 5], [bx, by + rad + 5 + 84 * k]], CORAL, 9, 24); });
    p.mark('pushName', function () { p.text('F', bx - 42, by + rad + 80 * k, 34, { color: CORAL, bold: true }); });
    if (tall) {
      p.text('Bar at 90\u00b0 to the field', 300, 428, 26, { align: 'centre' });
      p.text('F = B \u00d7 I \u00d7 l', 300, 492, 48, { align: 'centre', swipe: HI.yellow, bold: true });
      p.text('F newtons (N)', 34, 546, 24); p.text('B tesla (T)', 330, 546, 24);
      p.text('I amps (A)', 34, 584, 24); p.text('l metres (m)', 330, 584, 24);
      p.text('B = 0.6 T    I = 50 A    l = 0.12 m', 300, 634, 25, { align: 'centre' });
      p.text('F = 0.6 \u00d7 50 \u00d7 0.12', 34, 694, 28);
      p.text('= 3.6 N', 466, 696, 38, { align: 'centre', bold: true }); p.ring(466, 678, 106, 38, CORAL, 5);
      p.text('Opposite bar: equal, other way', 300, 746, 25, { align: 'centre', swipe: HI.green });
      p.text('General physics. No standard applied', 300, 784, 23, { align: 'centre', color: GREY });
      return;
    }
    p.text('Bar at 90\u00b0 to the field', 310, 482, 27, { align: 'centre' });
    p.text('Opposite bar: equal, other way', 310, 532, 26, { align: 'centre', swipe: HI.green });
    p.text('F = B \u00d7 I \u00d7 l', 660, 176, 58, { swipe: HI.yellow, bold: true });
    p.text('F = force, newtons (N)', 660, 236, 25);
    p.text('B = field, tesla (T)', 660, 274, 25);
    p.text('I = current, amps (A)', 660, 312, 25);
    p.text('l = length, metres (m)', 660, 350, 25);
    p.text('B = 0.6 T    I = 50 A    l = 0.12 m', 660, 408, 25);
    p.text('F = 0.6 \u00d7 50 \u00d7 0.12', 660, 476, 30);
    p.text('= 3.6 N', 1056, 480, 40, { align: 'centre', bold: true }); p.ring(1056, 462, 98, 44, CORAL, 6);
    p.text('General physics. No standard applied', 660, 566, 23, { color: GREY });
  }

  /* ---------- 6. nameplate ---------- */
  var PLATE = [['7.5 kW', 'shaft output'], ['415 V \u0394', ''], ['14.5 A', 'FLC, full load'], ['1455 rpm', ''], ['pf 0.83', 'power factor'], ['IP55', 'dust, water'], ['S1', 'non-stop duty']];
  function delta(p, cx, cy, side, size) {
    var h = side * 0.866, top = [cx, cy - h * 0.55], right = [cx + side / 2, cy + h * 0.45], left = [cx - side / 2, cy + h * 0.45], ends = [[top, right], [right, left], [left, top]];
    p.at.delta = [];
    ends.forEach(function (e, i) { // lead, five loops, lead, all in one stroke
      var a = e[0], b = e[1], ux = (b[0] - a[0]) / side, uy = (b[1] - a[1]) / side, pts = [a], n = 40, big = side * 0.055;
      for (var j = 0; j <= n; j++) {
        var v = j / n, w = v * TAU * 5, along = side * (0.24 + 0.52 * v) - Math.sin(w) * big * 0.9, out = (1 - Math.cos(w)) * big;
        pts.push([a[0] + ux * along + uy * out, a[1] + uy * along - ux * out]);
      }
      pts.push(b);
      p.mark('coil' + i, function () { p.path(pts, COPPER, 5); });
    });
    p.at.leads = [];
    [[top, [cx, top[1] - side * 0.2]], [right, [right[0] + side * 0.2, right[1]]], [left, [left[0] - side * 0.2, left[1]]]].forEach(function (e, i) {
      p.line(e[1][0], e[1][1], e[0][0], e[0][1], PHASE[i], 6);
      p.oval(e[0][0], e[0][1], 6, 6, INK, 3, INK);
      var n = 'L' + (i + 1);
      if (i) p.text(n, e[1][0] + (i > 1 ? -8 : 8), e[1][1] + size * 0.45, size, { align: i > 1 ? 'right' : 'left', color: PHASE[i], bold: true });
      else p.text(n, e[1][0] + 14, e[1][1] + size * 0.6, size, { color: PHASE[i], bold: true });
    });
  }
  function plate(p, tall) {
    var v = supply(), x = tall ? 34 : 56, y = tall ? 99 : 122, w = tall ? 222 : 256, step = tall ? 41 : 52, s = tall ? 25 : 30, i;
    var nominal = 'Nominal ' + v.phase + '/' + v.line + ' V', site = '240/415 V still very standard on site';
    p.at = { rows: [], w: w };
    p.title(['Read the nameplate first'], tall ? 34 : 50, tall ? 58 : 76, tall ? 37 : 46, GREEN);
    p.box(x, y, w, step * 7 + 58, INK, 6, STEEL, 12);
    p.text('Training plate', x + w / 2, y + 33, 23, { align: 'centre', color: GREY });
    for (i = 0; i < 7; i++) {
      var base = y + 40 + step * (i + 0.94);
      p.at.rows.push([x + 14, base - s * 0.45, w - 28, s * 1.25]);
      p.text(PLATE[i][0], x + 22, base, s, { bold: true });
      if (PLATE[i][1]) p.text(PLATE[i][1], x + w + 22, base - 1, tall ? 24 : 26);
    }
    if (tall) {
      delta(p, 154, 550, 130, 24);
      p.text('Delta (\u0394)', 330, 556, 30, { swipe: HI.yellow, bold: true });
      p.text(nominal, 300, 660, 28, { align: 'centre', swipe: HI.blue, bold: true });
      p.text(site, 300, 700, 24, { align: 'centre' });
      standards(p, 30, 738, 296);
      p.text('Isolate, lock, tag, prove dead first', 300, 780, 26, { align: 'centre', color: CORAL, bold: true });
      return;
    }
    delta(p, 910, 236, 174, 27);
    p.text('Delta (\u0394)', 910, 372, 27, { align: 'centre' });
    p.text(nominal, 700, 428, 30, { swipe: HI.blue, bold: true });
    p.text(site, 700, 476, 23);
    p.text('Standard: AS/NZS TBC', 700, 512, 23, { color: GREY }); p.text('Standard: IEC TBC', 700, 544, 23, { color: GREY });
    p.text('Isolate, lock, tag, prove dead first', 600, 588, 27, { align: 'centre', color: CORAL, bold: true });
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: parts, title: 'Inside a Cage Motor', about: function () { return 'Simplified section through a three-phase squirrel-cage motor with its rotor drawn out of the stator. The housing holds the stator core and copper windings. A small air gap is left between the stator and the rotor. The rotor has a typical die-cast aluminium cage, with bars joined by an aluminium end ring at each end, and sits on the shaft. An end shield closes the housing. The nameplate is on the housing. The apprentice predicts which parts turn.'; } },
    { draw: field, title: 'Three Currents Make a Turning Field', about: function () { var v = supply(); return 'End view of a simplified 2-pole stator with the rotor out. Windings U, V and W sit 120 degrees apart. Their three currents peak one after another, so the magnetic field turns once for each cycle. A cross is current away from you and a dot is current towards you. For 2 poles at ' + v.hertz + ' hertz, synchronous speed N s is 120 times ' + v.hertz + ' divided by 2, which is ' + 120 * v.hertz / 2 + ' rpm. The nominal supply is ' + v.phase + ' V phase and ' + v.line + ' V line at ' + v.hertz + ' hertz. 240 and 415 V is still very standard on site. AS/NZS and IEC references are to be confirmed.'; } },
    { draw: induce, title: 'How Current Gets Into the Cage', about: function () { return 'A squirrel cage has bars joined by end rings. Both are aluminium in a typical die-cast cage. Some other designs use copper. A second drawing shows the cage unrolled flat, seen from outside. The field slips past the bars. The changing flux makes a voltage in them, the end rings close the path and current flows. Current under the N pole runs one way and current under the S pole runs the other way.'; } },
    { draw: torque, title: 'Opposite Pushes Make Torque', about: function () { return 'End view from the shaft end with the field turning clockwise. Rotor bars near the poles carry the most current. A cross is current away from you and a dot is current towards you. Current in a field gets pushed, which is motor action. Bars on opposite sides are pushed opposite ways, so the pair twists the shaft. That twist is torque. The field leads and the rotor lags. The lag is drawn larger than in a real motor. The stator coils feel changing flux too.'; } },
    { draw: force, title: 'Force on One Rotor Bar', about: function () { return 'A rotor bar lies at right angles to a magnetic field running from N to S. Its current flows away from you, so it is pushed down. Force F in newtons equals field B in tesla, times current I in amps, times length l in metres. Worked example: 0.6 tesla times 50 amps times 0.12 metres is 3.6 newtons. The opposite bar gets the same size push the other way. This is general physics, with no standard applied.'; } },
    { draw: plate, title: 'Read the Nameplate First', about: function () { var v = supply(); return 'A training nameplate, not a real motor. It reads 7.5 kW shaft output, 415 V delta, 14.5 A full-load current, 1455 rpm full-load speed, power factor 0.83, IP55 dust and water rating and S1 continuous duty. In delta, each winding sits across two lines. The nominal supply is ' + v.phase + '/' + v.line + ' V, and 240/415 V is still very standard on site. AS/NZS and IEC references are to be confirmed. Isolate, lock, tag and prove dead first.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('MCH-01 board index must be 0 to ' + (BOARDS.length - 1));
    var p = new Pen(portrait ? 600 : 1200, portrait ? 800 : 600);
    p.tags = {};
    b.draw(p, !!portrait);
    return { board: b, pen: p };
  }
  function boards(index, portrait) {
    var o = draw(index, portrait);
    return { title: o.board.title, description: o.board.about(), width: o.pen.w, height: o.pen.h, strokes: o.pen.strokes };
  }

  /* ---------- moving sketches ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function n1(v) { return Math.round(v * 10) / 10; }
  function n2(v) { return Math.round(v * 100) / 100; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { v = clamp(v); return v * v * (3 - 2 * v); }
  function wrap(v, m) { return ((v % m) + m) % m; }

  function createSketch(svg, paths, index, portrait) {
    var pen0 = draw(index, portrait).pen, strokes = pen0.strokes, tags = pen0.tags, o = pen0.at;
    if (!paths || paths.length !== strokes.length) throw new Error('createSketch needs one path for each board stroke');
    var saved = [], held = {}, layers = [], frames = [], over = false;

    /* the drawn strokes, borrowed and always returned */
    function ids(name) { if (!tags[name] || !tags[name].length) throw new Error('Board ' + (index + 1) + ' has no ' + name); return tags[name]; }
    function borrow(i) {
      var el = paths[i];
      if (!held[i]) { held[i] = { base: el.getAttribute('transform') || '' }; saved.push([el, el.getAttribute('style'), el.getAttribute('transform')]); }
      return el;
    }
    function move(name, how) { ids(name).forEach(function (i) { borrow(i).setAttribute('transform', how + (held[i].base ? ' ' + held[i].base : '')); }); }
    function hide(name) { ids(name).forEach(function (i) { borrow(i).style.setProperty('visibility', 'hidden', 'important'); }); }
    function fade(name, k) { ids(name).forEach(function (i) { borrow(i).style.setProperty('opacity', String(n2(clamp(k) * (strokes[i].opacity || 1))), 'important'); }); }
    function putBack() {
      layers.forEach(function (g) { if (g.parentNode) g.parentNode.removeChild(g); });
      saved.forEach(function (s) {
        [['style', s[1]], ['transform', s[2]]].forEach(function (a) { if (a[1] === null) s[0].removeAttribute(a[0]); else s[0].setAttribute(a[0], a[1]); });
      });
      layers = []; saved = []; held = {}; frames = [];
    }

    /* new ink. A layer sits straight after one stroke, so later strokes stay on top */
    function set(el, attrs) { for (var k in attrs) el.setAttribute(k, attrs[k]); return el; }
    function layer(i) {
      var g = set(document.createElementNS(NS, 'g'), { 'aria-hidden': 'true', 'data-sketch': '', 'pointer-events': 'none' }), el = paths[i];
      el.parentNode.insertBefore(g, el.nextSibling);
      layers.push(g);
      return g;
    }
    function after(name) { var l = ids(name); return layer(l[l.length - 1]); }
    function top() { return layer(paths.length - 1); }
    function group(g) { return g.appendChild(document.createElementNS(NS, 'g')); }
    function line(g, d, color, width, fill) {
      var el = set(document.createElementNS(NS, 'path'), { d: d });
      el.style.cssText = 'fill:' + (fill || 'none') + ';stroke:' + (color || 'none') + ';stroke-width:' + (width || 0) + ';stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:none;stroke-dashoffset:0;opacity:1;visibility:visible;transition:none;animation:none';
      return g.appendChild(el);
    }
    function disc(g, r, color, rim) { return line(g, 'M' + -r + ' 0A' + r + ' ' + r + ' 0 1 1 ' + r + ' 0A' + r + ' ' + r + ' 0 1 1 ' + -r + ' 0Z', rim || PAPER, 2.5, color); }
    function place(el, x, y) { el.setAttribute('transform', 'translate(' + n2(x) + ' ' + n2(y) + ')'); }
    function show(el, k) { el.style.opacity = String(n2(clamp(k))); }
    function join(pts) { return 'M' + pts.map(function (p) { return n1(p[0]) + ' ' + n1(p[1]); }).join('L'); }
    // An arrow that can change length and direction. It vanishes when too short to read.
    function vector(g, color, width, size) {
      var el = line(g, 'M0 0', color, width);
      return function (a, b) {
        var len = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]), s = Math.min(size, len * 0.7);
        show(el, (len - 8) / 6);
        el.setAttribute('d', join([a, b]) + join([[b[0] - Math.cos(t - 0.5) * s, b[1] - Math.sin(t - 0.5) * s], b, [b[0] - Math.cos(t + 0.5) * s, b[1] - Math.sin(t + 0.5) * s]]));
      };
    }
    // Cross for current into the board, dot for current out. Fades as the current passes through zero.
    function sign(g, z, width) {
      var at = group(g), cross = line(at, 'M' + -z + ' ' + -z + 'L' + z + ' ' + z + 'M' + z + ' ' + -z + 'L' + -z + ' ' + z, INK, width), dot = disc(at, z * 0.44, INK, INK);
      dot.style.strokeWidth = String(width);
      return function (x, y, v) { place(at, x, y); show(cross, v * 2.2); show(dot, -v * 2.2); };
    }
    function spin(deg, x, y) { return 'rotate(' + n2(wrap(deg, 360)) + ' ' + n1(x) + ' ' + n1(y) + ')'; }
    function shift(from, to) { return 'translate(' + n2(to[0] - from[0]) + ' ' + n2(to[1] - from[1]) + ')'; }

    /* ---------- 1. the rotor slides home, leaving the air gap, then comes out again ---------- */
    function build() {
      var T = 13, k = o.tall ? 1.6 : 2.4, inside = function (t) { t = wrap(t, T); return ease((t - 0.8) / 3.4) - ease((t - 8.4) / 3.4); };
      var from = o.q(0, 0), glow = after('gap'), runs = [-1, 1].map(function (s) { return line(glow, join([o.q(104, s * 70), o.q(356, s * 70)]), GAP_LIT, 7 * o.k); });
      frames.push(function (t) {
        var v = inside(t), home = ease((v - 0.92) / 0.08), beat = 0.5 - 0.5 * Math.cos(wrap(t, T) * k);
        move('mover', shift(from, o.q(-PULL * v, 0)));
        fade('away', 1 - v * 6);
        runs.forEach(function (r) { show(r, home * (0.35 + 0.65 * beat)); r.style.strokeWidth = String(n1((7 + 3 * beat) * o.k)); });
      });
    }

    /* ---------- 2. one clock drives the three currents and the field ---------- */
    function turning() {
      var tr = pen0.trace, host = top(), T = 8;
      var coils = COILS.map(function (c, i) {
        return [90, -90].map(function (side, j) {
          var at = polar(o.cx, o.cy, o.R * 0.825, c[1] + side), put = sign(after('mark' + i + j), n1(o.R * 0.05), 4);
          hide('mark' + i + j);
          return function (v) { put(at[0], at[1], side > 0 ? v : -v); };
        });
      });
      var trail = COILS.map(function (c, i) { return line(host, 'M0 0', PHASE[i], tr.width + 3); }); // the part of this cycle already drawn
      ['pen0', 'pen1', 'pen2'].forEach(hide);
      var dots = COILS.map(function (c, i) { return disc(host, 8 - i, PHASE[i]); });
      frames.push(function (t) {
        var u = wrap(t / T, 1), a = u * 360;
        move('field', spin(a, o.cx, o.cy));
        [['north', 180, 0.505], ['south', 0, 0.515]].forEach(function (e) { move(e[0], shift(polar(o.cx, o.cy, o.R * e[2], e[1]), polar(o.cx, o.cy, o.R * e[2], e[1] + a))); });
        move('cursor', 'translate(' + n2(u * tr.w) + ' 0)');
        COILS.forEach(function (c, i) {
          var pts = [], n = Math.max(1, Math.ceil(u * 48));
          for (var j = 0; j <= n; j++) pts.push([tr.x + tr.w * u * j / n, tr.y - tr.amp * Math.cos((a * j / n - c[1]) * RAD)]);
          trail[i].setAttribute('d', join(pts));
          show(trail[i], u * 30);
          var v = Math.cos((a - c[1]) * RAD);
          place(dots[i], tr.x + tr.w * u, tr.y - tr.amp * v);
          coils[i][0](v); coils[i][1](v);
        });
      });
    }

    /* ---------- 3. field slips past the cage. Bars and end rings share one current pattern ---------- */
    function cage() {
      var L = o.ladder, under = after('patch'), g = after('flow'), tiles = [], bars = [], tops = [], lows = [], i;
      hide('patch'); hide('flow');
      for (i = 0; i < 3; i++) tiles.push({ n: line(under, 'M0 0', HI.coral, 3, '#ffe3db'), s: line(under, 'M0 0', HI.blue, 3, '#dcefff') });
      for (i = 0; i < BARS; i++) bars.push(vector(g, INK, 4, 11));
      for (i = 0; i < BARS - 1; i++) { tops.push(vector(g, INK, 4, 10)); lows.push(vector(g, INK, 4, 10)); }
      var lit = after('basket'), glow = o.basket.map(function (b) { return line(lit, join([b[0], b[1]]), '#ffb400', b[2] ? 7 : 3); });
      function tile(el, from) { // one pole patch, trimmed to the ends of the cage
        var a = Math.max(L.x, from), b = Math.min(L.x + L.w, from + L.w / 2);
        el.setAttribute('d', b - a > 1 ? join([[a, L.y], [b, L.y], [b, L.y + L.h], [a, L.y + L.h]]) + 'Z' : 'M' + n1(L.x) + ' ' + n1(L.y));
        show(el, (b - a) / 8);
      }
      frames.push(function (t) {
        var slip = t * 40, at = START + slip, go = wrap(slip, 360) / 360 * L.w;
        tiles.forEach(function (p, k) { tile(p.n, L.x + go + (k - 1) * L.w); tile(p.s, L.x + go + (k - 0.5) * L.w - L.w); });
        [['letterN', 0.1875], ['letterS', 0.6875]].forEach(function (e) {
          var x = wrap(e[1] * L.w + go, L.w);
          move(e[0], 'translate(' + n2(x - e[1] * L.w) + ' 0)');
          fade(e[0], Math.min(x - 10, L.w - 10 - x) / 24);
        });
        bars.forEach(function (put, k) { var x = L.x + L.pitch * (k + 0.5), v = sheet(k * 45, at) * L.reach; put([x, L.mid - v], [x, L.mid + v]); });
        tops.forEach(function (put, k) {
          var x = L.x + L.pitch * (k + 1), v = ringShare(k * 45 + 22.5, at), z = Math.abs(v) < 0.3 ? 0 : L.pitch * 0.3 * v;
          put([x - z, L.top + L.ring / 2], [x + z, L.top + L.ring / 2]);
          lows[k]([x + z, L.low + L.ring / 2], [x - z, L.low + L.ring / 2]);
        });
        glow.forEach(function (el, k) { show(el, Math.abs(sheet(k * 45, at)) * ease(t / 0.5)); }); // the same bar lights in both drawings
      });
    }

    /* ---------- 4. field leads, rotor lags, pushes stay with the poles ---------- */
    function twist() {
      var R = o.R, marks = after('sign'), pushes = after('push'), bars = [], i;
      hide('sign'); hide('push');
      for (i = 0; i < SLOTS; i++) bars.push({ deg: i * 360 / SLOTS, sign: sign(marks, n1(R * 0.032), 3.5), push: vector(pushes, CORAL, 5, R * 0.075) });
      frames.push(function (t) {
        var a = t * 40, r = a * SLOW;
        move('field', spin(a, o.cx, o.cy));
        move('key', spin(r, o.cx, o.cy));
        [['north', 180], ['south', 0]].forEach(function (e) { move(e[0], shift(polar(o.cx, o.cy, R * 0.84, e[1]), polar(o.cx, o.cy, R * 0.84, e[1] + a))); });
        bars.forEach(function (b, k) {
          var deg = b.deg + r, at = polar(o.cx, o.cy, R * 0.5, deg), v = barCurrent(deg, a), s = push(v);
          move('bar' + k, shift(polar(o.cx, o.cy, R * 0.5, b.deg), at));
          b.sign(at[0], at[1], v);
          var line2 = pushArrow(o, deg, s > 0.3 ? s : 0);
          b.push(line2[0], line2[1]);
        });
      });
    }

    /* ---------- 5. more current, more push ---------- */
    function pushBar() {
      var g = after('push'), len = o.long, arrow = vector(g, CORAL, 9, 24), rod = after('rod');
      var n = Math.hypot(o.ex - o.x, o.ey - o.y), ux = (o.ex - o.x) / n, uy = (o.ey - o.y) / n;
      hide('push');
      // Current runs away from you along the bar.
      var run = [0, 1, 2].map(function () { return line(rod, join([[-ux * 7 + uy * 7, -uy * 7 - ux * 7], [0, 0], [-ux * 7 - uy * 7, -uy * 7 + ux * 7]]), INK, 5); });
      frames.push(function (t) {
        var amps = 0.5 + 0.5 * Math.cos(t * TAU / 7), drop = 16 * (amps - 1), start = o.y + o.rad + 5 + drop;
        ['rod', 'cross', 'tags'].forEach(function (name) { move(name, 'translate(0 ' + n2(drop) + ')'); });
        move('pushName', 'translate(0 ' + n2(drop - (1 - amps) * len * 0.5) + ')');
        fade('cross', amps * 3); fade('pushName', amps * 4);
        arrow([o.x, start], [o.x, start + len * amps]);
        // Distance travelled is the running total of the current, so the marks slow down as the current falls.
        var gone = 26 * (t / 2 + Math.sin(t * TAU / 7) * 7 / TAU / 2), span = n - o.rad;
        run.forEach(function (el, k) {
          var d = wrap(gone + k * span / 3, span);
          place(el, o.x + ux * (o.rad + d), o.y + uy * (o.rad + d) + drop);
          show(el, Math.min(d / 10, (span - d) / 10, 1) * amps * 2 * ease(t / 0.4));
        });
      });
    }

    /* ---------- 6. a highlighter reads each line while the delta windings share the three currents ---------- */
    function read() {
      var step = 2.2, T = 5;
      // The highlighter must lie on the plate and under its lettering.
      var first = strokes.map(function (s) { return s.fill; }).indexOf(STEEL);
      var under = layer(first), marker = o.rows.map(function (r) { return line(under, join([[r[0] + r[3] / 2 - 4, r[1]], [r[0] + r[2] - r[3] / 2 + 4, r[1]]]), HI.yellow, n1(r[3])); });
      var coils = [0, 1, 2].map(function (i) {
        var g = after('coil' + i), d = strokes[ids('coil' + i)[0]].d, el = line(g, d, PAPER, 2.6);
        el.style.strokeDasharray = '5 11';
        return { glow: line(under, d, '#ffd21f', 12), dash: el };
      });
      frames.push(function (t) {
        var at = t / step, row = Math.floor(at) % o.rows.length, part = at - Math.floor(at);
        marker.forEach(function (m, i) { show(m, i === row ? Math.min(ease(part / 0.14), ease((1 - part) / 0.1)) : 0); });
        coils.forEach(function (c, i) {
          var w = t * TAU / T - i * TAU / 3; // each winding current follows the last by a third of a cycle
          c.dash.style.strokeDashoffset = String(n1(Math.cos(w) * 34));
          show(c.glow, Math.abs(Math.sin(w)) * 0.9 * ease(t / 0.4)); show(c.dash, ease(t / 0.4));
        });
      });
    }

    function render(seconds) {
      if (over) return;
      var t = Number(seconds);
      if (!isFinite(t) || t < 0) t = 0;
      for (var i = 0; i < frames.length; i++) frames[i](t);
    }
    function dispose() { if (!over) { over = true; putBack(); } }

    try { [build, turning, cage, twist, pushBar, read][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- linked 3D views ---------- */
  // Each view shows the idea just sketched. Boards turn clockwise, so every view does too.
  var VIEWS = [
    { peel: 'cut', piece: 'stator', phase: 0, playing: false },
    { peel: 'frame', piece: 'stator', phase: 0, playing: true },
    { peel: 'rotor', piece: 'rotor', tesla: 0.6, amps: 50, phase: 0, playing: true },
    { peel: 'cut', piece: 'rotor', tesla: 0.6, amps: 50, phase: 0, playing: true },
    { peel: 'rotor', piece: 'rotor', tesla: 0.6, amps: 50, metres: 0.12, phase: 0, playing: false },
    { peel: 'cover', piece: 'plate', phase: 0, playing: false }
  ];
  function preset(point) {
    var v = VIEWS[point - 1], out = { dir: 'cw' };
    if (!v) throw new RangeError('MCH-01 preset point must be 1 to ' + VIEWS.length);
    for (var k in v) out[k] = v[k];
    return out;
  }

  // Node also gets the text boxes and stroke names, for checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = { boards: boards, createSketch: createSketch, preset: preset, count: BOARDS.length, labels: function (i, t) { return draw(i, t).pen.labels; }, tags: function (i, t) { return draw(i, t).pen.tags; } };
  if (typeof window !== 'undefined') (window.StudioBoards = window.StudioBoards || {})['mch-01'] = { boards: boards, createSketch: createSketch, preset: preset };
})();
