/* ENG-EMT-001 · Studio v1 rollout · boards/ac-07.js · LESSON-AC-07
   Power, the power triangle and power factor. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['ac-07'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet, pen and sketch harness are local copies of the shared ones in boards/ac-06.js.
   Needs shell/course.js for the supply values. Same relations and colours as labs/ac-07.js. Teaching sketches, not design data. */
(function () {
  'use strict';

  /* ---------- marker colours for a white board ---------- */
  var INK = '#1b1d22', GREY = '#6c747e', CORAL = '#d2452f', COPPER = '#bd6a26';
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
    '\u221a': [62, '2,60 12,54! 26,98! 44,-8! 64,-9'],
    '\u00b0': [28, '16,0 5,9 12,23 23,14 14,0'],
    '\u00b2': [34, '4,12 14,0 26,4 26,18 4,44! 30,43'],
    '%': [70, '60,2 8,99|19,4 7,14 9,34 21,40 31,28 28,9 17,4|51,60 40,70 41,91 53,98 64,86 61,66 49,60'],
    '\u03c6': [60, '22,42 6,54 5,82 24,98 46,92 55,70 46,46 34,46 28,64 26,134']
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
  // Straight arrow. The head shrinks on a short one.
  pen.arrow = function (x1, y1, x2, y2, color, width, size) {
    this.line(x1, y1, x2, y2, color, width);
    return this.head(x2, y2, Math.atan2(y2 - y1, x2 - x1), Math.min(size || 18, Math.hypot(x2 - x1, y2 - y1) * 0.6), color, width);
  };
  // Measuring arrow with a head at both ends.
  pen.dim = function (x1, y1, x2, y2, color, width, size) {
    var a = Math.atan2(y2 - y1, x2 - x1);
    this.line(x1, y1, x2, y2, color, width);
    this.head(x1, y1, a + Math.PI, size || 13, color, width);
    return this.head(x2, y2, a, size || 13, color, width);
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
  pen.wire = function (pts, color, width) { return this.path(pts.map(function (q) { return [q[0], q[1], true]; }), color || INK, width || 4); };
  pen.source = function (x, y, rad) {
    this.oval(x, y, rad, rad, INK, 5, PAPER);
    return this.path([[x - rad * 0.6, y], [x - rad * 0.3, y - rad * 0.4], [x, y], [x + rad * 0.3, y + rad * 0.4], [x + rad * 0.6, y]], INK, 4);
  };
  // Round symbol with a letter in it: a motor or a meter.
  pen.disc = function (s, x, y, rad, fill) {
    this.oval(x, y, rad, rad, INK, 5, fill);
    return this.text(s, x, y + rad * 0.45, rad * 0.95, { align: 'centre', bold: true });
  };

  /* ---------- numbers. Same relations as labs/ac-07.js ---------- */
  // Mains values come only from the one country profile in shell/course.js. No voltage is repeated here.
  function supply() {
    var ecd = typeof window !== 'undefined' && window.ECD, au = ecd && ecd.course && ecd.course.countries && ecd.course.countries.AU;
    if (!au) throw new Error('Load shell/course.js before drawing this board');
    return { volts: au.phaseVolts, line: au.lineVolts, site: au.sitePhaseVolts, siteLine: au.siteLineVolts, hz: au.hertz };
  }
  function nominal(s) { return s.volts + '/' + s.line + ' V nominal at ' + s.hz + ' Hz'; }
  function onSite(s) { return s.site + '/' + s.siteLine + ' V still very standard on site'; }
  var ASNZS = 'Standard: AS/NZS TBC', IEC = 'Standard: IEC TBC';
  function num(v, places) { return String(Number(v.toFixed(places === undefined ? 1 : places)) + 0).replace('-', '\u2212'); }
  // Whole number, with a space in five figures and up, as the lesson shows it.
  function big(v) { var t = String(Math.round(v)); return t.length > 4 ? t.replace(/\B(?=(\d{3})+$)/g, ' ') : t; }
  var REAL = '#b3541e', QUAD = '#6a3fb0', TOTAL = '#0a6a80'; // P, Q and S, as in 2D & Graphs
  var PALE_P = '#ffc79f', PALE_Q = '#d6c6f4', ROOT3 = Math.sqrt(3);
  var WATTS = 2400, PF = 0.6, LINE_AMPS = 20, PF3 = 0.8;
  function load(watts, pf) { var va = watts / pf; return { p: watts, pf: pf, va: va, q: Math.sqrt(Math.max(0, va * va - watts * watts)), lag: Math.acos(Math.min(1, pf)) }; }
  function three(volts) { var va = ROOT3 * volts * LINE_AMPS; return { va: va, p: va * PF3, q: va * 0.6 }; }
  // The teaching motor from the 3D view. Part is 0 for no load and 1 for full load.
  function motor(part) {
    var working = 1 + 15 * part, reactive = 9.4 - 0.4 * part + 3 * part * part, amps = Math.hypot(working, reactive), k = ROOT3 * supply().siteLine;
    return { p: k * working, q: k * reactive, va: k * amps, amps: amps, pf: working / amps };
  }

  // A written step the moving sketch can highlight.
  function step(p, i, s, x, y, size, o) {
    p.part('step' + i, function () { p.text(s, x, y, size, o); });
    p.steps[i] = { x: x - 18, y: y - size * 0.35, w: measure(s, size) + 34, h: size * 1.35 };
  }
  // Power triangle to scale. x, y is the corner between P and S. k is board units for each watt, var or VA.
  function triangle(p, name, x, y, k, t, width) {
    var x1 = x + t.p * k, y1 = y - t.q * k, w = width || 7;
    p.part(name + 'P', function () { p.arrow(x, y, x1, y, REAL, w); });
    p.part(name + 'Q', function () { p.arrow(x1, y, x1, y1, QUAD, w); });
    p.part(name + 'S', function () { p.arrow(x, y, x1, y1, TOTAL, w); });
    p.tri[name] = { x: x, y: y, x1: x1, y1: y1, k: k, w: w };
  }
  function arcPoints(x, y, rad, angle) { var out = []; for (var i = 0; i <= 6; i++) out.push([x + rad * Math.cos(angle * i / 6), y - rad * Math.sin(angle * i / 6)]); return out; }

  /* ---------- 1. P goes one way, Q swings both ways, the cable carries both ---------- */
  function lanes(p, x, y, w, h, size) { // x, y is the top left of the supply box, w the whole width
    var bw = size * 3.6, rad = h * 0.4, mx = x + w - rad, a = x + bw, b = mx - rad, y1 = y + h * 0.3, y2 = y + h * 0.7;
    p.box(x, y, bw, h, INK, 5, STEEL2); p.text('Supply', x + bw / 2, y + h / 2 + size * 0.4, size * 0.92, { align: 'centre', bold: true });
    p.line(a + 4, y + 8, b + 14, y + 8, TOTAL, 5); p.line(a + 4, y + h - 8, b + 14, y + h - 8, TOTAL, 5);
    p.disc('M', mx, y + h / 2, rad, HI.blue);
    p.text('P', a + 14, y1 + size * 0.42, size, { color: REAL, bold: true }); p.text('Q', a + 14, y2 + size * 0.42, size, { color: QUAD, bold: true });
    var from = a + 26 + size * 0.8, to = b - 14;
    p.part('lanes', function () { p.arrow(from, y1, to, y1, REAL, 6); p.dim(from, y2, to, y2, QUAD, 6, 18); });
    p.text('S: the cable carries it all', (a + b) / 2, y - 14, size * 0.92, { align: 'centre', color: TOTAL, bold: true });
    p.lanes = { from: from, to: to, y1: y1, y2: y2, mx: mx, my: y + h / 2, rad: rad };
  }
  function kinds(p, tall) {
    if (tall) {
      p.title(['One supply,', 'three kinds of power'], 34, 58, 40, TOTAL);
      lanes(p, 34, 200, 532, 170, 28);
      p.text('P: true power, watts (W)', 34, 448, 30, { color: REAL, bold: true }); p.text('Does the useful work', 66, 488, 27);
      p.text('Q: reactive power, var', 34, 550, 30, { color: QUAD, bold: true }); p.text('Builds the magnetic field, then', 66, 590, 27); p.text('swings back to the supply', 66, 626, 27);
      p.text('S: apparent power, VA', 34, 688, 30, { color: TOTAL, bold: true }); p.text('Supply volts \u00d7 current', 66, 728, 27);
      return;
    }
    p.title(['One supply, three kinds of power'], 50, 74, 46, TOTAL);
    lanes(p, 50, 210, 620, 230, 32);
    p.text('P: true power, watts (W)', 730, 176, 30, { color: REAL, bold: true }); p.text('Does the useful work', 764, 220, 28);
    p.text('Q: reactive power, var', 730, 292, 30, { color: QUAD, bold: true }); p.text('Builds the magnetic field,', 764, 336, 28); p.text('then swings back', 764, 374, 28);
    p.text('S: apparent power, VA', 730, 446, 30, { color: TOTAL, bold: true }); p.text('Supply volts \u00d7 current', 764, 490, 28);
    p.text('Cables are sized for S, not just P', 360, 550, 30, { align: 'centre', swipe: HI.yellow });
  }

  /* ---------- 2. draw and label the triangle ---------- */
  function drawing(p, x, y, k, size) {
    var t = load(WATTS, PF);
    triangle(p, 'main', x, y, k, t);
    var g = p.tri.main;
    p.part('arc', function () { p.path(arcPoints(x, y, 48, t.lag), INK, 4); });
    p.part('phi', function () { p.text('\u03c6', x + 58, y - 24, size, { bold: true }); });
    p.wire([[g.x1 - 18, y - 4], [g.x1 - 18, y - 20], [g.x1 - 5, y - 20]], GREY, 3);
    p.text('P ' + WATTS + ' W', (x + g.x1) / 2, y + size * 1.4, size, { align: 'centre', color: REAL, bold: true });
    p.part('qTag', function () { p.text('Q ' + num(t.q, 0) + ' var', g.x1 + 16, (y + g.y1) / 2 + size * 0.4, size, { color: QUAD, bold: true }); });
    p.part('sTag', function () { p.text('S ' + num(t.va, 0) + ' VA', (x + g.x1) / 2 - 20, (y + g.y1) / 2 - 2, size, { align: 'right', color: TOTAL, bold: true }); });
    p.drawing = { size: size };
  }
  function label(p, tall) {
    var t = load(WATTS, PF), sum = ['1. P flat along the bottom', '2. Q straight up for a motor', '3. S = \u221a(P\u00b2 + Q\u00b2)', 'pf = P \u00f7 S = cos \u03c6'];
    var now = 'pf ' + PF.toFixed(2);
    if (tall) {
      p.title(['Draw and label', 'the power triangle'], 34, 58, 40, REAL);
      drawing(p, 190, 456, 0.085, 27);
      p.part('now', function () { p.text(now, 34, 200, 32, { bold: true }); }); p.now = [34, 200, 32];
      sum.forEach(function (w, i) { step(p, i, w, 48, 552 + i * 48, i === 3 ? 34 : 29, { bold: i === 3 }); });
      p.text('Unity: pf 1.0, no Q, S = P', 48, 752, 28, { swipe: HI.blue });
      return;
    }
    p.title(['Draw and label the power triangle'], 50, 74, 46, REAL);
    drawing(p, 190, 526, 0.108, 30);
    p.part('now', function () { p.text(now, 60, 190, 38, { bold: true }); }); p.now = [60, 190, 38];
    sum.forEach(function (w, i) { step(p, i, w, 690, 178 + i * 66, i === 3 ? 38 : 32, { bold: i === 3 }); });
    p.text(WATTS + ' \u00f7 ' + num(t.va, 0) + ' = ' + PF, 736, 432, 31);
    p.text('Unity: pf 1.0, no Q, S = P', 690, 502, 29, { swipe: HI.blue });
    p.text('Never just add P and Q', 690, 554, 29, { color: CORAL });
  }

  /* ---------- 3. same work, more current ---------- */
  function cable(p, i, x, y, w, pf, volts, size) {
    var amps = WATTS / pf / volts, bw = size * 4.6, bh = size * 2.1, a = x + size * 4, b = x + w - bw;
    p.part('pf' + i, function () { p.text('pf ' + pf.toFixed(2), x, y + size * 0.4, size, { bold: true }); });
    p.part('cable' + i, function () { p.line(a, y, b - 4, y, COPPER, 10 / pf); });
    p.box(b, y - bh / 2, bw, bh, INK, 5, HI.blue); p.text(WATTS + ' W', b + bw / 2, y + size * 0.4, size, { align: 'centre', color: REAL, bold: true });
    p.part('amps' + i, function () { p.text(num(amps) + ' A', (a + b) / 2, y - 20, size + 3, { align: 'centre', color: TOTAL, bold: true }); });
    p.rows[i] = { x: x, y: y, a: a, b: b, size: size };
  }
  function lowFactor(p, tall) {
    var s = supply(), heat = 'Same cable: ' + num(1 / (PF * PF), 2) + ' times the heat', costs = ['Bigger cables and switchgear', 'More voltage drop', 'Higher losses', 'Maybe extra charges'];
    p.rows = [];
    if (tall) {
      p.title(['Low power factor:', 'more amps, same work'], 34, 58, 40, CORAL);
      cable(p, 0, 34, 220, 532, 1, s.volts, 28); cable(p, 1, 34, 320, 532, PF, s.volts, 28);
      p.part('heat', function () { p.text(heat, 34, 412, 29, { bold: true, swipe: HI.coral }); });
      p.text('I = S \u00f7 V', 34, 466, 32, { bold: true });
      costs.forEach(function (w, i) { step(p, i, w, 60, 518 + i * 42, 27); });
      p.text(nominal(s), 34, 700, 25); p.text(onSite(s), 34, 736, 25);
      p.text(ASNZS, 34, 778, 23, { color: GREY }); p.text(IEC, 330, 778, 23, { color: GREY });
      return;
    }
    p.title(['Low power factor: more amps, same work'], 50, 74, 44, CORAL);
    cable(p, 0, 50, 206, 600, 1, s.volts, 32); cable(p, 1, 50, 330, 600, PF, s.volts, 32);
    p.part('heat', function () { p.text(heat, 50, 444, 32, { bold: true, swipe: HI.coral }); });
    p.text('I = S \u00f7 V', 730, 186, 38, { bold: true });
    costs.forEach(function (w, i) { step(p, i, w, 730, 256 + i * 56, 29); });
    p.text(nominal(s), 50, 530, 27); p.text(onSite(s), 50, 570, 27);
    p.text(ASNZS, 740, 530, 24, { color: GREY }); p.text(IEC, 740, 570, 24, { color: GREY });
  }

  /* ---------- 4. single-phase site example from three meter readings ---------- */
  function meters(p, x, w, top, foot, rad, v, amps, size) {
    var mid = (top + foot) / 2, ax = x + w * 0.24, wx = x + w * 0.47, vx = x + w * 0.76, lx = x + w;
    p.wire([[x, mid - rad], [x, top], [lx, top], [lx, mid - 40]]); p.wire([[x, mid + rad], [x, foot], [lx, foot], [lx, mid + 40]]);
    p.line(wx, top + rad, wx, foot, INK, 4); p.line(vx, top, vx, mid - rad, INK, 4); p.line(vx, mid + rad, vx, foot, INK, 4);
    p.source(x, mid, rad);
    p.disc('A', ax, top, rad, HI.yellow); p.disc('W', wx, top, rad, PALE_P); p.disc('V', vx, mid, rad, HI.green);
    p.box(lx - 46, mid - 40, 92, 80, INK, 5, HI.blue); p.text('Load', lx, mid + size * 0.36, size, { align: 'centre', bold: true });
    p.text(num(amps) + ' A', ax, top - rad - 14, size, { align: 'centre', color: TOTAL, bold: true }); p.text(WATTS + ' W', wx + 10, top - rad - 14, size, { align: 'centre', color: REAL, bold: true });
    p.text(v + ' V', vx - rad - 10, mid + size * 0.4, size, { align: 'right', bold: true });
    p.meters = { x: x, lx: lx, top: top, foot: foot, mid: mid, rad: rad, A: [ax, top], W: [wx, top], V: [vx, mid] };
  }
  function measured(p, tall) {
    var v = supply().site, t = load(WATTS, PF), a = t.va / v, S = num(t.va, 0);
    var sums = ['S = ' + v + ' \u00d7 ' + num(a, 2) + ' = ' + S + ' VA', 'pf = ' + WATTS + ' \u00f7 ' + S + ' = ' + PF, 'Q = \u221a(' + S + '\u00b2 \u2212 ' + WATTS + '\u00b2) = ' + num(t.q, 0) + ' var', 'At unity: ' + WATTS + ' \u00f7 ' + v + ' = ' + num(WATTS / v) + ' A'];
    if (tall) {
      p.title(['Power factor from', 'three readings'], 34, 58, 40, TOTAL);
      meters(p, 66, 452, 226, 392, 27, v, a, 26);
      p.text('Site example: ' + v + ' V, single phase', 34, 454, 27, { swipe: HI.green });
      sums.forEach(function (w, i) { step(p, i, w, 48, 514 + i * 50, 29, { bold: i === 1 }); });
      p.text('Energy: 2.4 kW \u00d7 5 h = 12 kWh', 48, 724, 27);
      p.text('Rated meters, authorised people', 48, 772, 27, { color: CORAL, bold: true });
      return;
    }
    p.title(['Power factor from three readings'], 50, 74, 46, TOTAL);
    meters(p, 90, 490, 210, 430, 32, v, a, 29);
    p.text('Site example: ' + v + ' V, single phase', 50, 508, 29, { swipe: HI.green });
    p.text('Rated meters, authorised people', 50, 562, 28, { color: CORAL, bold: true });
    sums.forEach(function (w, i) { step(p, i, w, 670, 186 + i * 68, 28, { bold: i === 1 }); });
    p.text('Energy = power \u00d7 time', 670, 486, 28); p.text('2.4 kW \u00d7 5 h = 12 kWh', 670, 526, 28);
  }

  /* ---------- 5. balanced three-phase site example ---------- */
  var ACTIVE = ['#c8242f', '#77808a', '#1b3a8f']; // the white active is drawn grey so it shows on a white board
  function phases(p, x, w, y, gap, rad, v, size) {
    var mx = x + w - rad, my = y + gap;
    ACTIVE.forEach(function (c, i) {
      var ly = y + gap * i, end = mx - Math.sqrt(rad * rad - (ly - my) * (ly - my));
      p.text('L' + (i + 1), x, ly + size * 0.38, size * 0.9, { color: c, bold: true }); p.line(x + size * 1.6, ly, end, ly, c, 6);
    });
    p.disc('M', mx, my, rad, HI.blue);
    var dx = x + w * 0.24, cx = x + w * 0.5, cy = y + gap * 2;
    p.dim(dx, y + 6, dx, y + gap - 6, INK, 4, 10); p.text(v + ' V', dx + 14, y + gap * 0.5 + size * 0.4, size * 0.95, { bold: true });
    p.oval(cx, cy, 12, 22, COPPER, 6); p.text(LINE_AMPS + ' A in each line', cx, cy + 30 + size, size * 0.95, { align: 'centre', bold: true });
    p.phases = { x: x + size * 1.6, y: y, gap: gap, mx: mx, my: my, rad: rad };
  }
  function letters(p, size) { // names only, the values are in the working
    var g = p.tri.main;
    p.text('P', (g.x + g.x1) / 2, g.y + size * 1.35, size, { align: 'centre', color: REAL, bold: true }); p.text('Q', g.x1 + 14, (g.y + g.y1) / 2 + size * 0.4, size, { color: QUAD, bold: true });
    p.text('S', (g.x + g.x1) / 2 - 16, (g.y + g.y1) / 2 - 4, size, { align: 'right', color: TOTAL, bold: true });
    p.text('\u03c6', g.x + 56, g.y - 10, size * 0.85, { bold: true });
  }
  function threePhase(p, tall) {
    var s = supply(), t = three(s.siteLine), va = big(t.va), rule = 'S = \u221a3 \u00d7 V \u00d7 I';
    var sums = ['= \u221a3 \u00d7 ' + s.siteLine + ' \u00d7 ' + LINE_AMPS + ' = ' + va + ' VA', 'P = ' + va + ' \u00d7 ' + PF3 + ' = ' + big(t.p) + ' W', 'sin \u03c6 = \u221a(1 \u2212 ' + PF3 + '\u00b2) = 0.6', 'Q = ' + va + ' \u00d7 0.6 = ' + big(t.q) + ' var'];
    var note = 'On ' + s.line + ' V nominal: S = ' + big(three(s.line).va) + ' VA';
    if (tall) {
      p.title(['Three phase:', s.siteLine + ' V site example'], 34, 58, 40, REAL);
      phases(p, 34, 440, 180, 42, 58, s.siteLine, 27);
      p.text('pf ' + PF3, 500, 230, 28, { bold: true });
      triangle(p, 'main', 60, 494, 0.0158, t); letters(p, 27);
      p.text(rule, 318, 416, 32, { bold: true, swipe: HI.yellow }); p.text('Line volts, line amps', 318, 462, 23);
      sums.forEach(function (w, i) { step(p, i, w, 48, 578 + i * 48, 29, { bold: i !== 2 }); });
      p.text(note, 48, 774, 26);
      return;
    }
    p.title(['Three phase: ' + s.siteLine + ' V site example'], 50, 74, 46, REAL);
    phases(p, 50, 520, 156, 48, 66, s.siteLine, 30);
    p.text('pf ' + PF3, 590, 214, 30, { bold: true });
    triangle(p, 'main', 110, 536, 0.0185, t); letters(p, 29);
    p.text(rule, 720, 178, 42, { bold: true, swipe: HI.yellow }); p.text('V and I are line values', 720, 226, 27);
    sums.forEach(function (w, i) { step(p, i, w, 700, 296 + i * 62, 31, { bold: i !== 2 }); });
    p.text(note, 700, 556, 27);
  }

  /* ---------- 6. the idling motor. Little P, but still most of the Q ---------- */
  function pair(p, x1, x2, y, k, size) {
    [['idle', x1, 0, 'No load'], ['full', x2, 1, 'Full load']].forEach(function (q) {
      var m = motor(q[2]), mid = q[2] ? q[1] + m.p * k * 0.5 : q[1] + 34;
      triangle(p, q[0], q[1], y, k, m, q[2] ? 7 : 6);
      p.part(q[0] + 'Tag', function () {
        p.text(q[3], mid, y + size * 1.5, size, { align: 'centre', bold: true });
        p.text('pf ' + m.pf.toFixed(2), mid, y + size * 2.9, size, { align: 'centre' }); p.text(num(m.amps) + ' A', mid, y + size * 4.3, size, { align: 'centre', color: TOTAL, bold: true });
      });
      p.pair[q[0]] = { mid: mid, size: size };
    });
    var g = p.tri.full, i = p.tri.idle;
    p.text('Q', i.x1 + 14, (i.y + i.y1) / 2 + size * 0.4, size, { color: QUAD, bold: true });
    p.part('fullNames', function () { p.text('P', (g.x + g.x1) / 2, y - 16, size, { align: 'centre', color: REAL, bold: true }); p.text('Q', g.x1 + 14, (g.y + g.y1) / 2 + size * 0.4, size, { color: QUAD, bold: true }); });
  }
  function idle(p, tall) {
    var words = ['Conveyor empty, motor running', 'Little P, but still most of the Q', 'Fix: switch off idle motors', 'Fix: match motor to the job'], note = 'Teaching motor, ' + supply().siteLine + ' V, not a nameplate';
    p.pair = {};
    if (tall) {
      p.title(['On the job:', 'motors left idling'], 34, 58, 40, CORAL);
      pair(p, 70, 236, 386, 0.0225, 28);
      words.forEach(function (w, i) { step(p, i, w, 48, 572 + i * 48, 29, { bold: i > 1 }); });
      p.text(note, 48, 772, 24, { color: GREY });
      return;
    }
    p.title(['On the job: motors left idling'], 50, 74, 46, CORAL);
    pair(p, 110, 316, 412, 0.0285, 32);
    words.forEach(function (w, i) { step(p, i, w, 690, 194 + i * 70, 29, { bold: i > 1 }); });
    p.text('Capacitors: next lesson', 690, 488, 28); p.text(note, 690, 552, 24, { color: GREY });
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: kinds, title: 'One Supply, Three Kinds of Power', about: function () { return 'A supply feeds a motor through a cable. True power P, in watts, goes one way and does the useful work, with a little lost as heat. Reactive power Q, in var, builds the magnetic field and then swings back to the supply, twice in every cycle. Apparent power S, in volt-amperes, is the supply voltage times the current. The supply and cables have to carry it all, so cables are sized for S and not just for P. P and Q do not add like ordinary numbers.'; } },
    { draw: label, title: 'Draw and Label the Power Triangle', about: function () { var t = load(WATTS, PF); return 'Power triangle drawn to scale. P is flat along the bottom, ' + WATTS + ' watts. For a motor or other lagging load, Q goes straight up from the end of P, ' + num(t.q, 0) + ' var. S joins the start of P to the top of Q, ' + num(t.va, 0) + ' volt-amperes. S equals the square root of P squared plus Q squared. The angle between P and S is the phase angle phi. For smooth sine waves, power factor is P divided by S, which is cos phi, here ' + PF + '. In the moving sketch P stays the same while power factor rises to unity, 1.0. There Q is zero and all the apparent power is true power.'; } },
    { draw: lowFactor, title: 'Low Power Factor: More Amps, Same Work', about: function () { var s = supply(); return 'Two single-phase loads each use ' + WATTS + ' watts on ' + s.volts + ' volts. At power factor 1.0 the current is ' + num(WATTS / s.volts) + ' amps. At ' + PF + ' it is ' + num(WATTS / PF / s.volts) + ' amps. Heating follows current squared, so the same cable makes ' + num(1 / (PF * PF), 2) + ' times the heat. Low power factor can mean bigger cables and switchgear, more voltage drop, higher losses and extra charges. Australian supply is ' + nominal(s) + '. ' + onSite(s) + '. ' + ASNZS + '. This label is for Australia and New Zealand, with the exact reference to be confirmed. ' + IEC + '. This label is for international markets and is checked separately.'; } },
    { draw: measured, title: 'Power Factor from Three Readings', about: function () { var v = supply().site, t = load(WATTS, PF); return 'Site example at ' + v + ' volts, single phase. An ammeter in the line reads ' + num(t.va / v) + ' amps, a wattmeter reads ' + WATTS + ' watts and a voltmeter across the supply reads ' + v + ' volts. Step 1, S is volts times amps, ' + num(t.va, 0) + ' volt-amperes. Step 2, power factor is watts divided by volt-amperes, ' + PF + '. Step 3, Q is ' + num(t.q, 0) + ' var. Step 4, at unity power factor the same load would need only ' + num(WATTS / v) + ' amps. Energy is power times time, so 2.4 kilowatts for 5 hours is 12 kilowatt-hours. Demand is the average power over a set period, such as a metering interval. Readings are taken only by authorised people using suitable rated meters. This is a model, not an instruction to work live.'; } },
    { draw: threePhase, title: 'Three Phase: Site Example', about: function () { var s = supply(), t = three(s.siteLine); return 'Site example. A balanced ' + s.siteLine + ' volt three-phase motor draws ' + LINE_AMPS + ' amps in each line at power factor ' + PF3 + ' lagging. Use line voltage and line current. The white active is drawn grey here. Step 1, S is root 3 times ' + s.siteLine + ' times ' + LINE_AMPS + ', which is ' + big(t.va) + ' volt-amperes. Step 2, P is S times ' + PF3 + ', which is ' + big(t.p) + ' watts. Step 3, sin phi is 0.6. Step 4, Q is S times 0.6, which is ' + big(t.q) + ' var. On the ' + s.line + ' volt nominal supply the same current gives ' + big(three(s.line).va) + ' volt-amperes.'; } },
    { draw: idle, title: 'On the Job: Motors Left Idling', about: function () { var a = motor(0), b = motor(1); return 'Two power triangles for the same teaching motor on ' + supply().siteLine + ' volts, drawn to one scale. With no load P is small but the motor still needs reactive power for its magnetic field, so the power factor is only ' + a.pf.toFixed(2) + ' and it still draws ' + num(a.amps) + ' amps. At full load P is much bigger, the power factor is ' + b.pf.toFixed(2) + ' and the current is ' + num(b.amps) + ' amps. Switch off idle motors and match the motor to the job. Adding capacitors is the next lesson. This is not a real nameplate.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('AC-07 board index must be 0 to ' + (BOARDS.length - 1));
    var p = new Pen(portrait ? 600 : 1200, portrait ? 800 : 600);
    p.parts = {}; p.steps = []; p.tri = {};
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
  function sway(t, T) { return (1 - Math.cos(TAU * t / T)) / 2; } // 0 to 1 and back, smooth at both ends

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
    function hide() { [].forEach.call(arguments, function (name) { part(name).forEach(function (i) { borrow(i)[0].style.setProperty('visibility', 'hidden', 'important'); }); }); }
    function fade(name, k) { part(name).forEach(function (i) { borrow(i)[0].style.setProperty('opacity', String(n2(k * (data[i].opacity || 1))), 'important'); }); }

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
    function place(el, x, y) { el.setAttribute('transform', 'translate(' + n2(x) + ' ' + n2(y) + ')'); }
    function show(el, k) { el.style.opacity = String(n2(clamp(k))); }
    function seg(x1, y1, x2, y2) { return 'M' + n1(x1) + ' ' + n1(y1) + 'L' + n1(x2) + ' ' + n1(y2); }
    function route(pts) { return pts.map(function (q, i) { return (i ? 'L' : 'M') + n1(q[0]) + ' ' + n1(q[1]); }).join(''); }
    function hoop(x, y, rad) { return route(round(x, y, rad, rad, 0, TAU, 0)); }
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
    // A live value in its own group, so it can also move.
    function rider(g, size, options) { var box = group(g), say = live(box, 0, 0, size, options); return function (s, x, y) { say(s); place(box, x, y); return box; }; }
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
    // Beads on a wire. set(distance, strength) slides them along it, so alternating current shuffles back and forth.
    function beads(g, pts, color) {
      var both = [[INK, 11], [color, 7]].map(function (c) { var el = path(g, route(pts), c[0], c[1]); el.style.strokeDasharray = '0.1 25.9'; return el; });
      return function (distance, strength) { both.forEach(function (el) { el.style.strokeDashoffset = String(n2(-wrap(distance + 13, 26))); show(el, strength === undefined ? 1 : strength); }); };
    }
    // Reads the written steps in order with a highlighter. The last one stays yellow until the end.
    function reader(each, rest) {
      var count = p.steps.length, T = each * count + rest;
      var marks = p.steps.map(function (q, i) { return path(under('step' + i), 'M0 0', i === count - 1 ? HI.yellow : HI.green, q.h * 0.85); });
      return function (t) {
        var u = wrap(t, T);
        marks.forEach(function (el, i) {
          var q = p.steps[i], k = ease((u - i * each) / 0.8), pad = q.h * 0.4;
          el.setAttribute('d', seg(q.x + pad, q.y, q.x + pad + Math.max(1, (q.w - pad * 2) * k), q.y));
          show(el, k ? (i === count - 1 ? (T - u) * 2 : 1 - (u - (i + 1) * each) / 0.5) : 0);
        });
        var at = Math.min(count - 1, Math.floor(u / each));
        // now(i) is 1 while step i is being read, with soft edges.
        return function (i) { return i === at ? Math.min((u - i * each) / 0.4, ((i === count - 1 ? T : (i + 1) * each) - u) / 0.4, 1) : 0; };
      };
    }

    /* ---------- 1. P beads keep going. Q beads go in as the field builds and come back as it falls ---------- */
    function kindsSketch() {
      var c = p.lanes, g = after('lanes');
      var field = path(g, hoop(c.mx, c.my, c.rad + 11), QUAD, 8), one = beads(g, [[c.from, c.y1], [c.to, c.y1]], PALE_P), two = beads(g, [[c.from + 13, c.y2], [c.to - 13, c.y2]], PALE_Q);
      fade('lanes', 0.3);
      frames.push(function (t) { var k = sway(t, 3); one(t * 40); two(24 * k); show(field, 0.75 * k); });
    }

    /* ---------- 2. P holds still while power factor rises to unity and falls back ---------- */
    function labelSketch() {
      var q = p.tri.main, size = p.drawing.size, tall = !!portrait, g = after('mainS'), arc = path(after('arc'), 'M0 0', INK, 4), read = reader(3, 1);
      hide('mainQ', 'mainS', 'arc', 'phi', 'qTag', 'sTag', 'now');
      var up = pointer(g, QUAD, q.w, 18), long = pointer(g, TOTAL, q.w, 18), over = top(), now = live(over, p.now[0], p.now[1], p.now[2], { bold: true });
      var Q = rider(over, size, { color: QUAD, bold: true }), S = rider(over, size, { color: TOTAL, bold: true, align: 'right' }), phi = live(over, q.x + 58, q.y - 24, size, { bold: true }), box = over.lastChild;
      phi('\u03c6');
      frames.push(function (t) {
        var pf = mix(PF, 1, sway(t, 14)), v = load(WATTS, pf), y1 = q.y - v.q * q.k, angle = v.lag;
        up(q.x1, q.y, q.x1, y1); long(q.x, q.y, q.x1, y1); now('pf ' + pf.toFixed(2));
        arc.setAttribute('d', route(arcPoints(q.x, q.y, 48, angle))); show(arc, angle * 5); show(box, (angle - 0.62) * 6);
        Q('Q ' + Math.round(v.q / 50) * 50 + ' var', q.x1 + 16, Math.min(q.y - 6, (q.y + y1) / 2 + size * 0.4));
        S('S ' + Math.round(v.va / 50) * 50 + ' VA', (q.x + q.x1) / 2 - 20, Math.min(q.y - (tall ? 20 : 22), (q.y + y1) / 2 - 2));
        read(t);
      });
    }

    /* ---------- 3. the lower cable swells and warms as power factor falls. The work stays the same ---------- */
    function lowSketch() {
      var a = p.rows[0], b = p.rows[1], volts = supply().volts, g = after('cable1'), warm = path(g, seg(b.a, b.y, b.b - 4, b.y), HI.coral, 36), wire = path(g, seg(b.a, b.y, b.b - 4, b.y), COPPER, 17), read = reader(3, 1);
      hide('cable1', 'pf1', 'amps1');
      var run = [a, b].map(function (q, i) { return beads(after('cable' + i), [[q.a + 8, q.y], [q.b - 14, q.y]], PALE_P); }), over = top();
      var name = live(over, b.x, b.y + b.size * 0.4, b.size, { bold: true }), amps = live(over, (b.a + b.b) / 2, b.y - 20, b.size + 3, { align: 'centre', color: TOTAL, bold: true });
      frames.push(function (t) {
        var pf = mix(PF, 1, sway(t, 14)), k = 1 / pf, w = Math.sin(t * TAU / 2.4) * 7;
        wire.style.strokeWidth = String(n1(10 * k)); show(warm, (k * k - 1) / (1 / (PF * PF) - 1) * 0.9);
        name('pf ' + pf.toFixed(2)); amps(num(WATTS * k / volts) + ' A'); run[0](w); run[1](w * k);
        fade('heat', 0.3 + 0.7 * clamp((0.68 - pf) / 0.06));
        read(t);
      });
    }

    /* ---------- 4. each step lights up the meters it uses ---------- */
    function measuredSketch() {
      var c = p.meters, g = top(), read = reader(3.4, 1), gap = c.rad + 5;
      var rings = {}, run = beads(g, [[c.x, c.mid - gap], [c.x, c.top], [c.A[0] - gap, c.top]], PALE_P), more = beads(g, [[c.W[0] + gap, c.top], [c.lx, c.top], [c.lx, c.mid - 46]], PALE_P), back = beads(g, [[c.lx, c.mid + 46], [c.lx, c.foot], [c.x, c.foot], [c.x, c.mid + gap]], PALE_P);
      ['A', 'V', 'W'].forEach(function (k) { rings[k] = path(g, hoop(c[k][0], c[k][1], c.rad + 5), CORAL, 6); });
      frames.push(function (t) {
        var now = read(t), w = 11 * Math.sin(t * TAU / 2.4);
        [run, more, back].forEach(function (f) { f(w); });
        show(rings.V, Math.max(now(0), now(3))); show(rings.A, now(0)); show(rings.W, Math.max(now(1), now(3)));
      });
    }

    /* ---------- 5. three currents a third of a cycle apart. Each step lights its side of the triangle ---------- */
    function threeSketch() {
      var c = p.phases, q = p.tri.main, g = top(), read = reader(3.4, 1), low = under('mainP');
      var run = ACTIVE.map(function (a, i) { var y = c.y + c.gap * i; return beads(g, [[c.x + 6, y], [c.mx - Math.sqrt(c.rad * c.rad - (y - c.my) * (y - c.my)) - 8, y]], '#ffffff'); });
      var lit = [[q.x, q.y, q.x1, q.y1], [q.x, q.y, q.x1, q.y], null, [q.x1, q.y, q.x1, q.y1]].map(function (s) { return path(low, s ? seg(s[0], s[1], s[2], s[3]) : route(arcPoints(q.x, q.y, 40, Math.acos(PF3))), HI.yellow, s ? 24 : 14); });
      path(g, route(arcPoints(q.x, q.y, 40, Math.acos(PF3))), INK, 4);
      frames.push(function (t) {
        var now = read(t);
        run.forEach(function (f, i) { f(11 * Math.sin(t * TAU / 3 - i * TAU / 3)); });
        lit.forEach(function (el, i) { show(el, now(i)); });
      });
    }

    /* ---------- 6. unload the motor. P shrinks away, most of Q stays ---------- */
    function idleSketch() {
      var q = p.tri.full, c = p.pair.full, g = after('fullS'), read = reader(3.4, 1);
      ['fullP', 'fullQ', 'fullS'].forEach(function (n) { fade(n, 0.16); });
      hide('fullTag', 'fullNames');
      var flat = pointer(g, REAL, q.w, 18), up = pointer(g, QUAD, q.w, 18), long = pointer(g, TOTAL, q.w, 18), over = top();
      var P = rider(over, c.size, { align: 'centre', color: REAL, bold: true }), Q = rider(over, c.size, { color: QUAD, bold: true });
      var says = [1.5, 2.9, 4.3].map(function (k, i) { return live(over, c.mid, q.y + c.size * k, c.size, { align: 'centre', bold: i !== 1, color: i === 2 ? TOTAL : INK }); });
      frames.push(function (t) {
        var part = 1 - sway(t, 14), m = motor(part), x1 = q.x + m.p * q.k, y1 = q.y - m.q * q.k;
        flat(q.x, q.y, x1, q.y); up(x1, q.y, x1, y1); long(q.x, q.y, x1, y1);
        show(P('P', (q.x + x1) / 2, q.y - 16), (part - 0.45) * 5); Q('Q', x1 + 14, (q.y + y1) / 2 + c.size * 0.4);
        says[0](part > 0.995 ? 'Full load' : part < 0.005 ? 'No load' : 'Load ' + Math.round(part * 20) * 5 + '%'); says[1]('pf ' + m.pf.toFixed(2)); says[2](num(m.amps) + ' A');
        read(t);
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
    try { [kindsSketch, labelSketch, lowSketch, measuredSketch, threeSketch, idleSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     The 3D machine is the factory motor, so its load is what changes. The practice numbers go back to the start of the lesson. */
  var LOADS = [
    75,  // P and Q beads both clear on the supply cable
    50,  // a triangle with all three sides easy to see
    25,  // light load, poor power factor
    75,  // current and power readings together
    100, // the three-phase motor on the board
    0    // motor running with nothing on the conveyor
  ];
  function preset(point) {
    var part = LOADS[point - 1];
    if (part === undefined) throw new RangeError('AC-07 preset point must be 1 to ' + LOADS.length);
    return { supply: point === 5 ? 'three' : 'single', watts: WATTS, pf: PF, load: part, phase: 0, angle: 0, playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['ac-07'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
