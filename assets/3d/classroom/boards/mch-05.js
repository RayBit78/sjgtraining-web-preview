/* ENG-EMT-001 · Studio v1 rollout · boards/mch-05.js · LESSON-MCH-05
   Split-phase and capacitor single-phase motors. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['mch-05'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet and pen come from the locked MCH-07 template. Winding values and the torque guide match labs/mch-05.js:
   100% is one fixed reference, the capacitor-start/capacitor-run motor at 100 + 20 µF. It is never rated torque.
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
    '?': [50, '5,18 20,1 42,10 42,32 25,52 24,72|24,93 26,99'],
    '+': [54, '27,28 27,82|3,56 51,54'],
    '-': [40, '4,58 36,56'],
    '=': [54, '4,42 50,40|4,70 50,68'],
    '\u00d7': [48, '6,34 42,78|42,33 6,79'],
    '\u00f7': [56, '4,56 52,54|27,26 29,31|27,79 29,84'],
    '\u221d': [72, '68,34 48,42 30,68 14,74 4,56 14,38 30,44 48,70 68,78'],
    '\u00b0': [28, '16,0 5,9 12,23 23,14 14,0'],
    '%': [70, '60,2 8,99|19,4 7,14 9,34 21,40 31,28 28,9 17,4|51,60 40,70 41,91 53,98 64,86 61,66 49,60'],
    '\u03c0': [60, '3,48 18,41 56,42|20,43 17,78 8,99|42,43 41,82 53,98'],
    '\u03a9': [74, '4,100 26,98! 11,74 6,42 18,10 38,0 58,10 69,42 64,74 49,98! 71,100'],
    '\u00b5': [56, '9,41 6,134|8,60 11,88 22,98 35,92 46,70|47,41 47,86 55,99']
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

  /* ---------- lesson colours and numbers ---------- */
  var FIELD = '#7a48c2', PALE_FIELD = '#dccdf5', RUNS = COPPER, STARTS = BLUE, PALE_RUN = '#ffd3a6', RAD = Math.PI / 180;
  // Supply wording for board 1 and its description. Volts and hertz come from the one country profile in shell/course.js.
  function supply() {
    var au = window.ECD.course.countries.AU;
    return {
      hertz: au.hertz,
      nominal: au.phaseVolts + '/' + au.lineVolts + ' V nominal at ' + au.hertz + ' Hz',
      site: au.sitePhaseVolts + '/' + au.siteLineVolts + ' V still very standard on site',
      asnzs: 'Standard: AS/NZS TBC', iec: 'Standard: IEC TBC'
    };
  }
  /* Same illustrative winding values and the same relation as labs/mch-05.js. Starting torque follows
     run amps x start amps x sin(shift). Supply volts are common to every motor here, so they cancel. */
  var RUN = { r: 6, x: 9 }, RUNLAG = Math.atan2(RUN.x, RUN.r) / RAD, FULL = 0.97, OPENS = 0.75, POLES = 4;
  var TYPES = [
    { kind: 'split', name: 'Split-phase', short: 'Split-phase', r: 22, x: 11, uF: 0, cap: 'No capacitor' },
    { kind: 'cs', name: 'Capacitor-start', short: 'Capacitor-start', r: 30, x: 11, uF: 100, cap: '100 \u00b5F' },
    { kind: 'cscr', name: 'Start and run caps', short: 'Start and run caps', r: 30, x: 11, uF: 120, cap: '100 + 20 \u00b5F' },
    { kind: 'psc', name: 'PSC', short: 'PSC', r: 120, x: 60, uF: 20, cap: '20 \u00b5F' }
  ];
  function reactance(uF, hz) { return 1e6 / (2 * Math.PI * hz * uF); }
  function startPath(t) {
    var net = (t.uF ? reactance(t.uF, supply().hertz) : 0) - t.x, lead = Math.atan2(net, t.r) / RAD, shift = RUNLAG + lead, z = Math.hypot(t.r, net);
    return { lead: lead, shift: shift, z: z, pull: Math.sin(shift * RAD) / z };
  }
  function sizeOf(t) { return startPath(TYPES[2]).z / startPath(t).z; }                // start current beside the reference motor
  function guide(t) { return 100 * startPath(t).pull / startPath(TYPES[2]).pull; }     // percent of the fixed reference
  function whole(v) { return String(Math.round(v)); }
  function speedAt(u) { u = Math.min(1, Math.max(0, u / 0.8)); return FULL * u * u * (3 - 2 * u); } // run-up, as in the lesson
  var OPEN_AT = (function () { var a = 0, b = 0.8, m; for (var i = 0; i < 40; i++) { m = (a + b) / 2; if (speedAt(m) < OPENS) a = m; else b = m; } return a; }());

  /* ---------- shared shapes ---------- */
  function coilPoints(x1, y1, x2, y2, n, amp) {
    var len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, lead = len * 0.16, step = (len - lead * 2) / n, pts = [[x1, y1]], i, j, u, v;
    for (i = 0; i < n; i++) for (j = i ? 1 : 0; j <= 4; j++) { u = lead + step * (i + j / 4); v = amp * Math.sin(Math.PI * j / 4); pts.push([x1 + ux * u + uy * v, y1 + uy * u - ux * v, j % 4 === 0]); }
    pts.push([x2, y2]);
    return pts;
  }
  // Stator from the switch end: run poles left and right, start poles top and bottom, cage rotor in the middle.
  function stator(p, cx, cy, R, size, both) {
    var i, a;
    p.oval(cx, cy, R, R, INK, 6, STEEL);
    p.oval(cx, cy, R * 0.66, R * 0.66, INK, 4, PAPER);
    for (i = 0; i < 4; i++) {
      a = i * Math.PI / 2;
      if (i % 2 && !both) continue;
      p.oval(cx + Math.cos(a) * R * 0.83, cy + Math.sin(a) * R * 0.83, R * 0.145, R * 0.145, i % 2 ? STARTS : RUNS, 4, i % 2 ? HI.blue : PALE_RUN);
      p.text(i % 2 ? 'S' : 'R', cx + Math.cos(a) * R * 0.83, cy + Math.sin(a) * R * 0.83 + size * 0.5, size, { align: 'centre', bold: true });
    }
    p.part('rotor', function () {
      p.oval(cx, cy, R * 0.57, R * 0.57, INK, 5, STEEL2);
      for (i = 0; i < 8; i++) { a = (i + 0.5) * Math.PI / 4; p.oval(cx + Math.cos(a) * R * 0.49, cy + Math.sin(a) * R * 0.49, R * 0.045, R * 0.045, INK, 3, COPPER); }
    });
    p.spot = { cx: cx, cy: cy, R: R, F: R * 0.4 };
  }
  // Point on the field path. The run winding works across, the start winding works up and down.
  function fieldAt(cx, cy, F, t, deg, dir) {
    return [cx + F * Math.sin((deg - RUNLAG) * RAD), cy - F * (dir || 1) * sizeOf(t) * Math.sin((deg + startPath(t).lead) * RAD)];
  }
  function fieldLoop(cx, cy, F, t) { var out = []; for (var i = 0; i <= 28; i++) out.push(fieldAt(cx, cy, F, t, i * 360 / 28)); return out; }

  // One motor circuit between A and N. Switches are drawn closed, as they are at the start.
  function circuit(p, x, y, w, h, kind, k, size) {
    var rx = x + w * 0.2, sx = x + w * 0.62, mid = y + h * 0.56, two = kind === 'cscr', end = two ? x + w * 0.8 : sx;
    p.line(x, y, end, y, INK, 4); p.line(x, y + h, sx, y + h, INK, 4);
    p.text('A', x - 8, y + size * 0.45, size, { align: 'right' }); p.text('N', x - 8, y + h + size * 0.45, size, { align: 'right' });
    p.part('run' + k, function () { p.path(coilPoints(rx, y, rx, y + h, 4, w * 0.055), RUNS, 5); });
    p.part('coil' + k, function () { p.path(coilPoints(sx, mid, sx, y + h, 3, w * 0.055), STARTS, 5); });
    p.text('Run', rx + w * 0.09, y + h * 0.78, size, { color: RUNS, bold: true });
    p.text('Start', sx + w * 0.09, y + h * 0.8, size, { color: STARTS, bold: true });
    function plates(cx, cy) { p.part('plates' + k, function () { p.line(cx - w * 0.07, cy - 6, cx + w * 0.07, cy - 6, INK, 5); p.line(cx - w * 0.07, cy + 6, cx + w * 0.07, cy + 6, INK, 5); }); }
    function wire(name, cx, y1, y2) { p.part(name + k, function () { p.line(cx, y1, cx, y2, STARTS, 4); }); }
    function contact(cx, y1, y2) {
      p.part('blade' + k, function () { p.line(cx, y2, cx, y1 + 3, GREEN, 6); });
      p.oval(cx, y1, 5, 5, INK, 3, PAPER); p.oval(cx, y2, 5, 5, INK, 3, INK);
      (p.pivots || (p.pivots = {}))[k] = [cx, y2];
    }
    var c = two ? x + w * 0.46 : sx;
    if (kind === 'split') { wire('drop', c, y, y + h * 0.16); contact(c, y + h * 0.18, y + h * 0.42); wire('drop', c, y + h * 0.44, mid); }
    if (kind === 'cs' || two) {
      wire('drop', c, y, y + h * 0.13 - 6); plates(c, y + h * 0.13); wire('drop', c, y + h * 0.13 + 6, y + h * 0.24);
      contact(c, y + h * 0.26, y + h * 0.46); wire('drop', c, y + h * 0.48, mid);
    }
    if (kind === 'psc' || two) { wire('stay', end, y, y + h * 0.28 - 6); plates(end, y + h * 0.28); wire('stay', end, y + h * 0.28 + 6, mid); }
    if (two) { p.line(c, mid, sx, mid, STARTS, 4); p.part('stay' + k, function () { p.line(end, mid, sx, mid, STARTS, 4); }); }
  }

  /* ---------- 1. one winding on its own only hums ---------- */
  function hum(p, tall) {
    var v = supply();
    function view(cx, cy, R, size) {
      stator(p, cx, cy, R, size, false);
      p.part('field', function () { p.arrow([[cx, cy], [cx + p.spot.F, cy]], FIELD, 7, 18); p.arrow([[cx, cy], [cx - p.spot.F, cy]], FIELD, 7, 18); });
    }
    function wave(x, y, w, amp) {
      p.line(x, y, x + w, y, GREY, 3);
      p.sine(x, y, w, amp, 0, 1, RUNS, 6);
      p.wave = { x: x, y: y, w: w, amp: amp };
    }
    if (tall) {
      p.title(['One winding only hums'], 34, 64, 42, COPPER);
      view(170, 262, 134, 26);
      p.text('Run current', 340, 142, 26, { color: RUNS, bold: true }); wave(340, 214, 220, 48);
      p.text('Run winding only', 340, 312, 27, { swipe: PALE_RUN, bold: true }); p.text('Rotor still', 340, 356, 27);
      p.text('Field grows, shrinks and flips', 40, 446, 29); p.text('It stays on one line', 40, 494, 29); p.text('Still rotor: no turning force', 40, 542, 29);
      p.part('stuck', function () { p.text('It hums but will not start', 40, 608, 32, { swipe: HI.yellow, bold: true }); });
      p.text(v.nominal, 300, 686, 24, { align: 'centre' });
      p.text(v.site, 300, 720, 24, { align: 'centre' });
      p.text(v.asnzs, 34, 772, 22, { color: GREY }); p.text(v.iec, 566, 772, 22, { color: GREY, align: 'right' });
      return;
    }
    p.title(['One winding only hums'], 50, 74, 46, COPPER);
    view(260, 338, 178, 32);
    p.text('Seen from the switch end', 260, 566, 23, { align: 'centre' });
    p.text('Run winding only', 540, 166, 32, { swipe: PALE_RUN, bold: true }); p.text('Rotor still', 540, 214, 30);
    p.text('Run current', 885, 118, 26, { color: RUNS, bold: true }); wave(885, 190, 260, 50);
    p.text('Field grows, shrinks and flips', 540, 288, 31); p.text('It stays on one line', 540, 338, 31); p.text('Still rotor: no turning force', 540, 388, 31);
    p.part('stuck', function () { p.text('It hums but will not start', 540, 454, 34, { swipe: HI.yellow, bold: true }); });
    p.text(v.nominal, 540, 515, 25);
    p.text(v.site, 540, 549, 25);
    p.text(v.asnzs, 540, 588, 23, { color: GREY }); p.text(v.iec, 850, 588, 23, { color: GREY });
  }

  /* ---------- 2. two currents out of step, so the field goes round ---------- */
  function step(p, tall) {
    var t = TYPES[1], s = startPath(t), a = (90 - s.lead) / 360, b = (90 + RUNLAG) / 360;
    function waves(x, y, w, amp, size) {
      var top = y - amp - 18;
      p.line(x, y, x + w, y, GREY, 3);
      p.sine(x, y, w, amp, RUNLAG, 1, RUNS, 6);
      p.sine(x, y, w, amp * sizeOf(t), -s.lead, 1, STARTS, 6);
      p.line(x + w * a, y - amp * sizeOf(t) - 5, x + w * a, top - 6, GREY, 3); p.line(x + w * b, y - amp - 5, x + w * b, top - 6, GREY, 3);
      p.line(x + w * a, top, x + w * b, top, INK, 4);
      p.text(whole(s.shift) + '\u00b0 apart', x + w * (a + b) / 2, top - 14, size, { align: 'centre', bold: true });
      p.wave = { x: x, y: y, w: w, amp: amp };
    }
    function view(cx, cy, R, size) {
      stator(p, cx, cy, R, size, true);
      p.path(fieldLoop(cx, cy, p.spot.F, t), FIELD, 4);
      p.part('field', function () { p.arrow([[cx, cy], fieldAt(cx, cy, p.spot.F, t, 100)], FIELD, 7, 18); });
      p.part('forward', function () { p.arrow(round(cx, cy, R * 1.12, R * 1.12, -1.2, 0.9), GREEN, 6, 20); });
    }
    if (tall) {
      p.title(['Add a start winding:', 'the field goes round'], 34, 58, 40, FIELD);
      waves(50, 266, 250, 66, 26);
      p.text('Run current', 50, 374, 25, { color: RUNS, bold: true }); p.text('Start current', 50, 410, 25, { color: STARTS, bold: true });
      view(448, 306, 116, 24);
      p.text('Example: capacitor-start, 100 \u00b5F', 300, 476, 24, { align: 'centre', color: GREY });
      p.text('The currents peak at different times', 40, 530, 27); p.text('The field steps round the stator', 40, 574, 27); p.text('The rotor is pulled round with it', 40, 618, 27);
      p.part('reverse', function () { p.text('Reverse: swap start leads only', 40, 678, 30, { swipe: HI.coral, bold: true }); });
      p.text('Same rule for all four types', 40, 722, 26);
      p.text('Stopped, isolated and proved dead first', 40, 766, 25, { color: CORAL });
      return;
    }
    p.title(['Add a start winding: the field goes round'], 50, 72, 43, FIELD);
    waves(60, 284, 500, 92, 28);
    p.text('Run current', 60, 424, 28, { color: RUNS, bold: true }); p.text('Start current', 330, 424, 28, { color: STARTS, bold: true });
    p.text('Example: capacitor-start, 100 \u00b5F', 60, 464, 24, { color: GREY });
    view(780, 290, 148, 28);
    p.text('Different', 965, 200, 28); p.text('peak times', 965, 238, 28); p.text('make the field', 965, 276, 28); p.text('step round', 965, 314, 28); p.text('Rotor follows', 965, 372, 28, { bold: true });
    p.part('reverse', function () { p.text('To reverse: swap the start winding leads only', 50, 526, 30, { swipe: HI.coral, bold: true }); });
    p.text('Same for all four types', 820, 526, 28);
    p.text('Stop it, isolate, lock off and prove dead first', 50, 578, 27, { color: CORAL });
  }

  /* ---------- 3. the four types side by side ---------- */
  var FACTS = [
    ['No capacitor', 'Switch drops out', 'Fans, bench grinders'],
    ['Start cap drops out', 'Strong start', 'Compressors'],
    ['Run cap stays in', 'Strong and smooth', 'Larger pumps'],
    ['Cap stays in', 'No switch, quiet', 'Fans, some pumps']
  ];
  function kinds(p, tall) {
    if (tall) p.title(['Four types to spot'], 34, 58, 42, GREEN); else p.title(['Four types to spot'], 50, 74, 46, GREEN);
    TYPES.forEach(function (t, k) {
      var x = tall ? 44 + 282 * (k % 2) : 72 + 286 * k, y = tall ? 146 + 300 * Math.floor(k / 2) : 156, h = tall ? 136 : 190, size = tall ? 23 : 24, at = y + h;
      circuit(p, x, y, 214, h, t.kind, k, 22);
      p.text(t.name, x - 14, at + (tall ? 40 : 52), size + 2, { bold: true, swipe: [HI.yellow, HI.green, HI.blue, HI.coral][k] });
      FACTS[k].forEach(function (s, i) { p.text(s, x - 14, at + (tall ? 70 : 92) + i * (tall ? 28 : 36), tall ? 22 : 24); });
    });
    p.say = tall ? [34, 112, 25] : [640, 74, 30];
    if (tall) { p.text('PSC = permanently split capacitor', 300, 754, 24, { align: 'centre' }); p.text('Switches drawn closed, as at start', 300, 786, 23, { align: 'centre', color: GREY }); return; }
    p.text('PSC = permanently split capacitor', 58, 566, 26); p.text('Switches drawn closed, as at start', 650, 566, 26, { color: GREY });
  }

  /* ---------- 4. the centrifugal switch and its two faults ---------- */
  function switching(p, tall) {
    var rpm = whole(120 * supply().hertz / POLES * FULL) + ' rpm';
    function graph(x, y, w, h, size) {
      var pts = [], i, cut = x + w * OPEN_AT, cy = y - h * OPENS;
      p.arrow([[x, y], [x, y - h * 1.1]], INK, 5, 15); p.arrow([[x, y], [x + w + 18, y]], INK, 5, 15);
      p.text('Speed', x + 16, y - h * 1.02, size, { bold: true }); p.text('Time', x + w, y + size * 1.5, size, { align: 'right', bold: true });
      p.text('75%', x - 14, cy + size * 0.45, size, { align: 'right' }); p.text('0', x - 14, y + size * 0.45, size, { align: 'right' });
      p.line(x - 7, cy, cut - 14, cy, GREY, 3); p.line(cut, cy + 14, cut, y, GREY, 3);
      p.part('curve', function () { for (i = 0; i <= 26; i++) pts.push([x + w * i / 26, y - h * speedAt(i / 26)]); p.path(pts, GREEN, 7); });
      p.part('dot', function () { p.oval(cut, cy, 10, 10, INK, 4, HI.yellow); });
      p.part('opens', function () { p.text('Switch opens', cut + 22, cy + size * 1.2, size, { bold: true }); });
      p.text(rpm, x + w, y - h * FULL - 16, size, { align: 'right' });
      p.graph = { x: x, y: y, w: w, h: h };
    }
    if (tall) {
      p.title(['The centrifugal switch'], 34, 62, 42, GREEN);
      graph(104, 362, 440, 222, 25);
      circuit(p, 66, 432, 214, 176, 'cs', 0, 23);
      p.part('atStart', function () { p.text('At start', 320, 462, 28, { bold: true, swipe: HI.green }); }); p.text('Switch closed', 320, 500, 26);
      p.part('atSpeed', function () { p.text('Near full speed', 320, 556, 28, { bold: true, swipe: HI.yellow }); }); p.text('Start winding off', 320, 594, 26);
      p.text('Stays open: hums, will not start', 40, 664, 26); p.text('Sticks closed: winding overheats', 40, 702, 26);
      p.text('Isolate, lock off, prove dead first', 40, 742, 26, { color: CORAL });
      p.text('75% is this model. Use maker data', 300, 782, 23, { align: 'centre', color: GREY });
      return;
    }
    p.title(['The centrifugal switch'], 50, 74, 46, GREEN);
    graph(126, 480, 440, 300, 27);
    p.text('75% is this model. Use maker data', 60, 570, 24, { color: GREY });
    circuit(p, 676, 150, 232, 220, 'cs', 0, 25);
    p.part('atStart', function () { p.text('At start', 940, 178, 29, { bold: true, swipe: HI.green }); }); p.text('Switch closed', 940, 220, 27);
    p.part('atSpeed', function () { p.text('Near full speed', 940, 296, 29, { bold: true, swipe: HI.yellow }); }); p.text('Start winding off', 940, 338, 27);
    p.text('Stays open: hums, will not start', 640, 438, 28); p.text('Sticks closed: winding overheats', 640, 486, 28);
    p.text('Pool pump hums? Check cap and switch', 640, 534, 26); p.text('Isolate, lock off, prove dead first', 640, 578, 27, { color: CORAL });
  }

  /* ---------- 5. starting torque guide. The area inside each field path is in proportion to the percentage ---------- */
  function pull(p, tall) {
    var F = tall ? 58 : 70;
    p.loops = [];
    if (tall) p.title(['Starting torque guide'], 34, 58, 42, BLUE); else p.title(['Starting torque guide'], 50, 72, 46, BLUE);
    if (tall) p.text('More area in the field path, more pull', 34, 118, 25); else p.text('More area in the field path, more pull', 620, 72, 28);
    TYPES.forEach(function (t, k) {
      var cx = tall ? 160 + 280 * (k % 2) : 165 + 290 * k, cy = tall ? (k < 2 ? 214 : 470) : 226, under = cy + (tall ? (k < 2 ? 118 : 102) : 140), size = tall ? 24 : 26;
      p.line(cx - F - 16, cy, cx + F + 16, cy, STEEL2, 3); p.line(cx, cy - F - 10, cx, cy + F + 10, STEEL2, 3);
      p.part('loop' + k, function () { p.path(fieldLoop(cx, cy, F, t), FIELD, 5); });
      p.part('value' + k, function () { p.text(whole(guide(t)) + '%', cx, under + 6, tall ? 36 : 42, { align: 'centre', bold: true, swipe: k === 2 ? HI.yellow : null }); });
      p.text(t.short, cx, under + (tall ? 38 : 46), size, { align: 'centre', bold: true });
      p.text(t.cap, cx, under + (tall ? 68 : 80), size, { align: 'centre' });
      p.loops.push({ cx: cx, cy: cy, F: F });
    });
    if (tall) {
      p.text('Torque \u221d run A \u00d7 start A \u00d7 sin shift', 300, 684, 26, { align: 'centre', bold: true });
      p.text('100% = fixed reference, 100 + 20 \u00b5F', 300, 718, 23, { align: 'centre' });
      p.text('Not rated torque. Can pass 100%', 300, 750, 23, { align: 'centre', color: CORAL });
      p.text('Start path open: 0%. Teaching model', 300, 782, 23, { align: 'centre' });
      return;
    }
    p.text('Torque \u221d run current \u00d7 start current \u00d7 sin (phase shift)', 600, 500, 30, { align: 'centre', bold: true });
    p.text('100% is one fixed reference: 100 + 20 \u00b5F', 50, 545, 26); p.text('Not a percentage of rated torque', 690, 545, 26, { color: CORAL });
    p.text('Other capacitor values can pass 100%', 50, 585, 25); p.text('Start path open: 0%. Teaching model', 690, 585, 25);
  }

  /* ---------- 6. reactance of a start capacitor. The syllabus exercise keeps its own 240 V, 50 Hz figures ---------- */
  var EX = { volts: 240, hertz: 50, uF: 100 };
  function example(p, tall) {
    var ohms = reactance(EX.uF, EX.hertz).toFixed(1);
    function start(x, y, w, h, size) {
      var cx = x + w * 0.42, right = x + w, mid = y + h / 2;
      p.part('lead', function () { p.line(x, y, cx - 11, y, INK, 5); p.line(cx + 11, y, right, y, INK, 5); });
      p.part('plateA', function () { p.line(cx - 10, y - 38, cx - 10, y + 38, INK, 8); }); p.part('plateB', function () { p.line(cx + 10, y - 38, cx + 10, y + 38, INK, 8); });
      p.part('lead', function () { p.path(coilPoints(right, y, right, y + h, 4, -15), STARTS, 6); p.line(right, y + h, x, y + h, INK, 5); });
      p.oval(x, y, 6, 6, INK, 4, PAPER); p.oval(x, y + h, 6, 6, INK, 4, PAPER);
      p.text(EX.volts + ' V', x - 6, mid + 2, size, { bold: true }); p.text(EX.hertz + ' Hz', x - 6, mid + size * 1.3, size);
      p.text(EX.uF + ' \u00b5F', cx + 26, y + size * 1.7, size, { bold: true });
      p.text('Start', right - 34, mid + 4, size, { align: 'right', color: STARTS }); p.text('winding', right - 34, mid + size * 1.3, size, { align: 'right', color: STARTS });
      p.cap = { x: cx, y: y };
    }
    p.steps = [];
    function line(i, s, x, y, size, more) {
      p.part('step' + i, function () { p.text(s, x, y, size, more); });
      p.steps.push({ x: x - 14, y: y - size * 0.35, w: measure(s, size) + 28, h: size * 1.35 });
    }
    var sums = ['X_C = 1 \u00f7 (2\u03c0 \u00d7 f \u00d7 C)', EX.uF + ' \u00b5F = 0.0001 F', 'X_C = 1 \u00f7 (2\u03c0 \u00d7 ' + EX.hertz + ' \u00d7 0.0001)', '= 1 \u00f7 0.0314', '= ' + ohms + ' \u03a9'];
    if (tall) {
      p.title(['Worked example: find X_C'], 34, 60, 40, CORAL);
      start(56, 150, 470, 116, 25);
      p.text('Site example: ' + EX.volts + ' V, ' + EX.hertz + ' Hz', 40, 322, 25, { swipe: HI.green });
      [380, 432, 484, 536, 598].forEach(function (y, i) { line(i, sums[i], i > 2 ? 104 : 40, y, i === 4 ? 42 : 30, { bold: i === 0 || i === 4 }); });
      p.ring(210, 583, 128, 40, CORAL, 5);
      p.text('Start current moves ahead of run current', 40, 660, 25);
      p.text('Isolate, lock off, prove dead', 40, 706, 25, { color: CORAL }); p.text('Discharge through a rated resistor', 40, 742, 25, { color: CORAL }); p.text('Prove dead again before touching', 40, 778, 25, { color: CORAL });
      return;
    }
    p.title(['Worked example: find X_C'], 50, 74, 46, CORAL);
    start(70, 168, 420, 160, 28);
    p.text('Site example: ' + EX.volts + ' V, ' + EX.hertz + ' Hz', 60, 396, 27, { swipe: HI.green });
    [160, 222, 284, 342, 416].forEach(function (y, i) { line(i, sums[i], i > 2 ? 654 : 580, y, i === 4 ? 48 : 34, { bold: i === 0 || i === 4 }); });
    p.ring(776, 398, 152, 47, CORAL, 6);
    p.text('Start current moves ahead of run current', 580, 482, 27);
    p.text('Isolate, lock off, prove dead', 60, 470, 27, { color: CORAL });
    p.text('Discharge start and run capacitors through a rated bleed resistor', 60, 528, 27, { color: CORAL }); p.text('Then prove dead again before touching terminals', 60, 574, 27, { color: CORAL });
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: hum, title: 'One Winding Only Hums', about: function () { var v = supply(); return 'A single-phase stator seen from the switch end, with only its run winding connected. The run poles are left and right. The current is a sine wave, so the field grows, shrinks and flips along one line. It gives a still rotor no turning force. The motor hums but will not start. Australian supply: ' + v.nominal + '. ' + v.site + '. ' + v.asnzs + '. ' + v.iec + '.'; } },
    { draw: step, title: 'Add a Start Winding: The Field Goes Round', about: function () { var s = startPath(TYPES[1]); return 'Two current waves for an example capacitor-start motor with 100 microfarads. The start current peaks ' + whole(s.shift) + ' degrees ahead of the run current. The start poles sit at right angles to the run poles. Because the currents peak at different times, the combined field steps round the stator and pulls the rotor round. The two waves use their own scales. To reverse any of the four types, stop, isolate, lock off and prove dead, then swap the start winding leads relative to the run winding. Swapping both windings together changes nothing. Winding values are illustrative.'; } },
    { draw: kinds, title: 'Four Types to Spot', about: function () { return 'Four circuits, each with a run winding straight across the supply and a start winding beside it. Split-phase has a centrifugal switch and no capacitor. It suits light starting loads such as small fans and bench grinders. Capacitor-start has a start capacitor and a switch that both drop out. It starts strongly and suits compressors. Capacitor-start, capacitor-run drops out the large start capacitor and keeps the smaller run capacitor in. It suits larger compressors and pumps. PSC means permanently split capacitor. Its run capacitor and start winding stay in and there is no switch. It is quiet with low starting torque and suits fans and some pumps. Switches are drawn closed, as they are at the start.'; } },
    { draw: switching, title: 'The Centrifugal Switch', about: function () { return 'A graph of speed against time beside a capacitor-start circuit. The switch is closed at the start. In this model it opens at 75% speed and the start winding goes off. The run winding carries on up to ' + whole(120 * supply().hertz / POLES * FULL) + ' rpm. The real switch speed comes from the motor maker. If the switch stays open, the motor can hum and not start. If it sticks closed, the start winding stays on and can overheat. For a pool pump that hums, likely checks are the start capacitor and the switch. Isolate, lock off and prove dead first.'; } },
    { draw: pull, title: 'Starting Torque Guide', about: function () { return 'Four field paths drawn to one scale. Starting torque is in proportion to run current times start current times the sine of the phase shift, so more area inside the path means more pull. ' + TYPES.map(function (t) { return t.name + ', ' + t.cap.replace('\u00b5F', 'microfarads').toLowerCase() + ': ' + whole(guide(t)) + '%'; }).join('. ') + '. 100% is one fixed reference, the capacitor-start, capacitor-run motor with 100 plus 20 microfarads. It is not a percentage of rated torque. Other capacitor values can go above 100%. An open start path gives 0%. Winding values are illustrative, so use the torque data from the maker for a real motor.'; } },
    { draw: example, title: 'Worked Example: Capacitive Reactance', about: function () { return 'A site example with 100 microfarads in the start path on 240 V, 50 Hz. X C equals 1 divided by 2 pi times f times C. 100 microfarads is 0.0001 farads. 1 divided by 2 pi times 50 times 0.0001 is 1 divided by 0.0314, which is ' + reactance(EX.uF, EX.hertz).toFixed(1) + ' ohms. The voltage does not change X C, so it is the same on the nominal supply. The capacitor moves the start current ahead of the run current, which gives the phase difference needed for starting torque. Safety: isolate, lock off and prove dead. Discharge start and run capacitors through a rated bleed resistor or rated discharge tool, then prove dead again before touching terminals. Illustrative example only.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('MCH-05 board index must be 0 to ' + (BOARDS.length - 1));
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
    // Arrow from a to b. Its head shrinks with a short arrow, so a zero field shows nothing.
    function arrow(a, b, size) {
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), h = Math.min(size, len * 0.6);
      return seg(a[0], a[1], b[0], b[1]) + 'M' + n1(b[0] - Math.cos(ang - 0.5) * h) + ' ' + n1(b[1] - Math.sin(ang - 0.5) * h) + 'L' + n1(b[0]) + ' ' + n1(b[1]) + 'L' + n1(b[0] - Math.cos(ang + 0.5) * h) + ' ' + n1(b[1] - Math.sin(ang + 0.5) * h);
    }
    // Dashes that swing back and forth, because this is AC.
    function sway(g, d, width, late) {
      var el = path(g, d, PAPER, width);
      el.style.strokeDasharray = '5 11';
      frames.push(function (t) { el.style.strokeDashoffset = String(n1(15 * Math.sin(t * TAU / 1.8 - (late || 0) * RAD))); });
      return el;
    }
    function flows(name, late) { return part(name).map(function (i) { return sway(after(name), data[i].d, 2.4, late); }); }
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

    /* ---------- 1. the field swings along one line and the rotor only shivers ---------- */
    function humSketch() {
      var v = p.spot, w = p.wave, field = path(after('field'), 'M0 0', FIELD, 8), g = top(), beam = path(g, seg(0, -w.amp - 6, 0, w.amp + 6), INK, 2.5), ball = dot(g, 9, RUNS, INK);
      hide('field');
      frames.push(function (t) {
        var u = wrap(t / 4, 1), i = Math.sin(u * TAU);
        field.setAttribute('d', arrow([v.cx, v.cy], [v.cx + v.F * i, v.cy], 20)); show(field, Math.abs(i) * 6);
        place(beam, w.x + w.w * u, w.y); place(ball, w.x + w.w * u, w.y - w.amp * i);
        turn('rotor', 0.7 * Math.sin(t * TAU * 5), v.cx, v.cy);
        fade('stuck', 0.7 + 0.3 * Math.cos(t * TAU / 4));
      });
    }

    /* ---------- 2. two dots, one field arrow, then the start leads swapped with the power off ---------- */
    function stepSketch() {
      var v = p.spot, w = p.wave, kind = TYPES[1], s = startPath(kind), T = 20, RATE = 72;
      hide('field'); hide('forward');
      var g = top(), field = path(after('field'), 'M0 0', FIELD, 8), tip = dot(g, 7, HI.yellow, INK);
      var beam = path(g, seg(0, -w.amp - 6, 0, w.amp + 6), INK, 2.5), run = dot(g, 9, RUNS, INK), start = dot(g, 9, STARTS, INK);
      var arcs = [1, -1].map(function (dir) {
        var q = new Pen(p.w, p.h), box = group(g);
        q.arrow(round(v.cx, v.cy, v.R * 1.12, v.R * 1.12, dir > 0 ? -1.2 : -0.3, dir * 0.9), GREEN, 6, 20);
        q.strokes.forEach(function (k) { path(box, k.d, dir > 0 ? GREEN : CORAL, 6); });
        return box;
      });
      // Rotor degrees turned so far in one pass: up to speed, down to rest, then the same the other way.
      function turned(t) { function hump(x) { x = Math.min(9, Math.max(0, x)); return 60 * (x - 9 / TAU * Math.sin(x * TAU / 9)); } return hump(t) - hump(t - 10); }
      frames.push(function (t) {
        var c = wrap(t, T), dir = c < 10 ? 1 : -1, q = wrap(c, 10), on = Math.min(ease(q / 0.6), 1 - ease((q - 8.4) / 0.6)), deg = wrap(q * RATE, 360), u = deg / 360;
        var end = fieldAt(v.cx, v.cy, v.F, kind, deg, dir);
        field.setAttribute('d', arrow([v.cx, v.cy], end, 20)); place(tip, end[0], end[1]);
        place(beam, w.x + w.w * u, w.y);
        place(run, w.x + w.w * u, w.y - w.amp * Math.sin((deg - RUNLAG) * RAD)); place(start, w.x + w.w * u, w.y - w.amp * sizeOf(kind) * Math.sin((deg + s.lead) * RAD));
        [field, tip, beam, run, start].forEach(function (el) { show(el, on); });
        show(arcs[0], dir > 0 ? on : 0); show(arcs[1], dir < 0 ? on : 0);
        turn('rotor', turned(c), v.cx, v.cy);
        fade('reverse', dir < 0 || q > 8.8 ? 1 : 0.4);
      });
    }

    /* ---------- 3. all four start together, then the switched paths drop out ---------- */
    function kindsSketch() {
      var T = 13, gone = [], say = live(top(), p.say[0], p.say[1], p.say[2], { color: GREEN, bold: true });
      TYPES.forEach(function (t, k) {
        var late = RUNLAG, lead = -startPath(t).lead;
        flows('run' + k, late);
        var coil = flows('coil' + k, lead);
        if (p.parts['stay' + k]) flows('stay' + k, lead); else gone = gone.concat(coil);
        if (p.parts['drop' + k]) gone = gone.concat(flows('drop' + k, lead));
      });
      frames.push(function (t) {
        var s = wrap(t, T), open = ease((s - 5) / 0.6) - ease((s - 12.2) / 0.6);
        Object.keys(p.pivots).forEach(function (k) { turn('blade' + k, -34 * open, p.pivots[k][0], p.pivots[k][1]); });
        gone.forEach(function (el) { show(el, 1 - open * 3); });
        [0, 1, 2].forEach(function (k) { fade('drop' + k, 1 - 0.7 * open); });
        [0, 1].forEach(function (k) { fade('coil' + k, 1 - 0.7 * open); });
        say(s < 5 || s > 12.5 ? 'At start: switches closed' : 'At speed: switches open');
      });
    }

    /* ---------- 4. run-up, switch opens at 75% speed, start winding goes off ---------- */
    function switchSketch() {
      var c = p.graph, T = 12, piv = p.pivots[0], trail = path(under('curve'), 'M0 0', HI.yellow, 17), ball = dot(after('dot'), 12, HI.green, INK);
      hide('dot');
      flows('run0', RUNLAG);
      var gone = flows('coil0', -startPath(TYPES[1]).lead).concat(flows('drop0', -startPath(TYPES[1]).lead));
      frames.push(function (t) {
        var s = wrap(t, T), u = clamp((s - 0.6) / 8.5), open = clamp((u - OPEN_AT) / 0.03) * (1 - ease((s - 11.4) / 0.5)), d = '';
        for (var i = 0; i <= 30; i++) d += (i ? 'L' : 'M') + n1(c.x + c.w * u * i / 30) + ' ' + n1(c.y - c.h * speedAt(u * i / 30));
        trail.setAttribute('d', d); show(trail, u ? 1 - ease((s - 11.2) / 0.7) : 0);
        place(ball, c.x + c.w * u, c.y - c.h * speedAt(u));
        turn('blade0', -34 * open, piv[0], piv[1]);
        gone.forEach(function (el) { show(el, 1 - open * 3); });
        fade('drop0', 1 - 0.7 * open); fade('coil0', 1 - 0.7 * open);
        fade('atStart', 1 - 0.6 * open); fade('atSpeed', 0.4 + 0.6 * open); fade('opens', 0.4 + 0.6 * open);
      });
    }

    /* ---------- 5. each field sweeps out its own area, all at the same rate ---------- */
    function pullSketch() {
      var T = 11, SWEEP = 7, sets = TYPES.map(function (t, k) {
        return { t: t, area: path(under('loop' + k), 'M0 0', null, 0, PALE_FIELD), arrow: path(after('loop' + k), 'M0 0', FIELD, 6), at: p.loops[k] };
      });
      frames.push(function (t) {
        var s = wrap(t, T), done = 360 * clamp(s / SWEEP), away = 1 - ease((s - 10.3) / 0.6);
        sets.forEach(function (q, k) {
          var d = 'M' + n1(q.at.cx) + ' ' + n1(q.at.cy);
          for (var i = 0; i <= 48; i++) { var e = fieldAt(q.at.cx, q.at.cy, q.at.F, q.t, done * i / 48); d += 'L' + n1(e[0]) + ' ' + n1(e[1]); }
          q.area.setAttribute('d', d + 'Z'); show(q.area, away);
          q.arrow.setAttribute('d', arrow([q.at.cx, q.at.cy], fieldAt(q.at.cx, q.at.cy, q.at.F, q.t, s * 360 / SWEEP), 15));
          fade('value' + k, 0.35 + 0.65 * clamp(s / SWEEP) * away);
        });
      });
    }

    /* ---------- 6. the capacitor charges each way while the steps are read in order ---------- */
    function exampleSketch() {
      var EACH = 3, T = EACH * 5 + 1, c = p.cap;
      flows('lead', 0);
      var g = top(), tint = [-1, 1].map(function (side) { return path(g, seg(c.x + side * 10, c.y - 38, c.x + side * 10, c.y + 38), CORAL, 8); }), other = [-1, 1].map(function (side) { return path(g, seg(c.x + side * 10, c.y - 38, c.x + side * 10, c.y + 38), BLUE, 8); });
      var swipes = p.steps.map(function (q, i) { return path(under('step' + i), 'M0 0', i === 4 ? HI.yellow : HI.green, q.h * 0.85); });
      frames.push(function (t) {
        var q = -Math.sin(t * TAU / 1.8), u = wrap(t, T); // charge follows how far the dashes have moved. A falling offset moves them forward
        show(tint[0], q); show(other[1], q); show(tint[1], -q); show(other[0], -q);
        swipes.forEach(function (el, i) {
          var s = p.steps[i], k = ease((u - i * EACH) / 0.8), pad = s.h * 0.4;
          el.setAttribute('d', seg(s.x + pad, s.y, s.x + pad + Math.max(1, (s.w - pad * 2) * k), s.y));
          show(el, k ? (i === 4 ? T - u : u < (i + 1) * EACH ? 1 : 1 - (u - (i + 1) * EACH) / 0.5) : 0);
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
    try { [humSketch, stepSketch, kindsSketch, switchSketch, pullSketch, exampleSketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ---------- */
  var POINTS = [
    { type: 'cs', fault: 'open', pick: 'run' },   // start path open: it hums and does not start
    { type: 'cs', fault: 'ok', pick: 'start' },   // the second winding gets it turning
    { type: 'cscr', fault: 'ok', pick: 'cap' },   // both capacitors, one drops out
    { type: 'cs', fault: 'ok', pick: 'sw' },      // watch the switch open
    { type: 'psc', fault: 'ok', pick: 'cap' },    // the low end of the torque guide
    { type: 'cs', fault: 'ok', pick: 'cap' }      // the capacitor in the worked example
  ];
  function preset(point) {
    var q = POINTS[point - 1];
    if (!q) throw new RangeError('MCH-05 preset point must be 1 to ' + POINTS.length);
    return { type: q.type, startCap: 100, runCap: 20, reversed: 0, fault: q.fault, pick: q.pick, phase: 0, playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['mch-05'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
