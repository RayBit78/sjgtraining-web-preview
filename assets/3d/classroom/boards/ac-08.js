/* ENG-EMT-001 · Studio v1 rollout · boards/ac-08.js · LESSON-AC-08
   Power factor correction. Six original whiteboard points, their moving sketches and their 3D presets.
   Registers window.StudioBoards['ac-08'] = {boards, createSketch, preset}. No other globals.
   boards(index, portrait) and createSketch(svg, paths, index, portrait) use index 0 to 5. preset(point) uses 1 to 6.
   Marker alphabet, pen and sketch harness are local copies of the shared ones in boards/ac-06.js.
   Needs shell/course.js for the supply values. Same relations and colours as labs/ac-08.js. Teaching sketches, not design data. */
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
    '\u00b0': [28, '16,0 5,9 12,23 23,14 14,0'],
    '%': [70, '60,2 8,99|19,4 7,14 9,34 21,40 31,28 28,9 17,4|51,60 40,70 41,91 53,98 64,86 61,66 49,60'],
    '\u03c0': [60, '3,48 18,41 56,42|20,43 17,78 8,99|42,43 41,82 53,98'],
    '\u00b2': [34, '4,12 14,0 26,4 26,18 4,44! 30,43'],
    '\u207b': [26, '3,24 24,23'],
    '\u00b9': [22, '3,12 13,0! 13,46'],
    '\u00b5': [54, '9,41 8,80 4,134|8,78 16,97 31,94 44,72|45,41 44,84 52,98']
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
  // Round symbol with a letter in it: a motor.
  pen.disc = function (s, x, y, rad, fill) {
    this.oval(x, y, rad, rad, INK, 5, fill);
    return this.text(s, x, y + rad * 0.45, rad * 0.95, { align: 'centre', bold: true });
  };
  // Capacitor in an upright wire, centred on x, y. half is half its length along the wire.
  pen.capacitor = function (x, y, half, color) {
    this.line(x, y - half, x, y - 8, color, 5); this.line(x - 24, y - 8, x + 24, y - 8, color, 7);
    this.line(x - 24, y + 8, x + 24, y + 8, color, 7); return this.line(x, y + 8, x, y + half, color, 5);
  };

  /* ---------- numbers. Same relations as labs/ac-08.js ---------- */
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
  var REAL = '#1b7a37', QUAD = '#1f3f8f', CAP = '#b45f00', TURN = '#7a2f73'; // P, Q, capacitor and angle, as in 2D & Graphs
  var PALE_C = '#ffd08a', ROOT3 = Math.sqrt(3), RAD = Math.PI / 180;
  var WATTS = 2400, PF = 0.6, AIM = 0.95;
  function reactive(p, pf) { return p * Math.sqrt(Math.max(0, 1 - pf * pf)) / pf; }
  // Rounded to whole var, as in the worked steps, so every sum shown adds up.
  var Q1 = Math.round(reactive(WATTS, PF)), Q2 = Math.round(reactive(WATTS, AIM)), QC = Q1 - Q2;
  function micro(volts, hz) { return QC / (2 * Math.PI * hz * volts * volts) * 1e6; }
  function angle(pf) { return Math.acos(pf) / RAD; }
  var WORK = { p: 30, pf: 0.75 }, IDLE = { p: 6, pf: 0.3 }, HEAT = { p: 30, pf: 1 }; // kW, as in the 3D factory
  function lineAmps(load, bank, volts) { return Math.hypot(load.p, reactive(load.p, load.pf) - bank) * 1000 / (ROOT3 * volts); }

  // A written step the moving sketch can highlight.
  function step(p, i, s, x, y, size, o) {
    p.part('step' + i, function () { p.text(s, x, y, size, o); });
    p.steps[i] = { x: x - 18, y: y - size * 0.35, w: measure(s, size) + 34, h: size * 1.35 };
  }

  /* ---------- 1. three loads on one supply, each with its own triangle ---------- */
  function loads(p, x, w, y, drop, rad, base, k, size) {
    var at = [x + w * 0.16, x + w * 0.5, x + w * 0.84], my = y + drop + rad;
    p.line(x, y, x + w, y, INK, 9);
    p.loads = [];
    [[WORK, 'Working'], [IDLE, 'Idling'], [HEAT, 'Heater']].forEach(function (q, i) {
      var c = at[i], l = q[0], Q = reactive(l.p, l.pf), pw = l.p * k, left = c - pw / 2;
      p.line(c, y + 5, c, my - rad, INK, 4);
      if (i < 2) {
        p.disc('M', c, my, rad, HI.blue); p.line(c + rad + 2, my, c + rad + 18, my, INK, 7);
        if (!i) p.box(c + rad + 18, my - 16, 32, 32, INK, 4, HI.green, 5);
      } else {
        p.box(c - rad * 1.3, my - rad * 0.8, rad * 2.6, rad * 1.6, INK, 5, '#f7f1ec');
        p.part('coil', function () { p.path([0, 1, 2, 3, 4, 5, 6].map(function (n) { return [c - rad + rad * n / 3, my + (n % 2 ? -1 : 1) * rad * 0.35]; }), '#e0662a', 6); });
      }
      p.text(q[1], c, my + rad + 12 + size, size, { align: 'centre', bold: true });
      p.arrow(left, base, left + pw, base, REAL, 6, 15);
      if (Q) { p.arrow(left + pw, base, left + pw, base - Q * k, QUAD, 6, 15); p.arrow(left, base, left + pw, base - Q * k, INK, 5, 15); p.text('Q', left + pw + 10, base - Q * k * 0.5 + size * 0.4, size, { color: QUAD, bold: true }); }
      else p.text('No Q', c, base - 18, size, { align: 'centre', color: QUAD });
      p.text('pf ' + l.pf.toFixed(2), c, base + 16 + size, size, { align: 'centre', bold: true });
      p.loads.push({ x: c, y1: y + 5, y2: my - rad, my: my, rad: rad, p: l.p, q: Q });
    });
  }
  function cause(p, tall) {
    if (tall) {
      p.title(['Find the cause of', 'low power factor'], 34, 58, 40, QUAD);
      loads(p, 34, 532, 176, 54, 36, 474, 3.5, 26);
      p.text('Q builds magnetic fields in motors,', 34, 574, 27); p.text('transformers and older ballasts', 34, 612, 27);
      p.text('Idling: little P, but Q is still there', 34, 672, 27, { color: CORAL });
      p.text('Switch off idle motors first', 34, 740, 31, { bold: true, swipe: HI.yellow });
      return;
    }
    p.title(['Find the cause of low power factor'], 50, 74, 46, QUAD);
    loads(p, 50, 660, 150, 60, 42, 510, 4.4, 29);
    p.text('Q builds magnetic fields:', 780, 182, 29, { bold: true }); p.text('motors, transformers', 780, 228, 28); p.text('and older ballasts', 780, 266, 28);
    p.text('Idling: little P,', 780, 340, 29, { color: CORAL, bold: true }); p.text('but Q is still there', 780, 382, 29, { color: CORAL, bold: true });
    p.text('Switch off idle', 780, 468, 34, { bold: true, swipe: HI.yellow }); p.text('motors first', 780, 518, 34, { bold: true, swipe: HI.yellow });
  }

  /* ---------- 2. the capacitor sits beside the motor ---------- */
  function beside(p, sx, cx, mx, top, foot, rad, size) {
    var v = supply().volts, before = WATTS / PF / v, after = WATTS / AIM / v, mid = (top + foot) / 2, half = 42, gate = top + 40;
    p.wire([[sx, mid - rad * 0.75], [sx, top], [mx, top], [mx, mid - rad]]); p.wire([[sx, mid + rad * 0.75], [sx, foot], [mx, foot], [mx, mid + rad]]);
    p.source(sx, mid, rad * 0.75); p.disc('M', mx, mid, rad, HI.blue);
    p.line(cx, top, cx, top + 12, CAP, 5); p.part('switch', function () { p.line(cx, top + 12, cx, gate, CAP, 6); });
    p.line(cx, gate, cx, mid + 14 - half, CAP, 5); p.capacitor(cx, mid + 14, half, CAP); p.line(cx, mid + 14 + half, cx, foot, CAP, 5);
    p.text('Supply', (sx + cx) / 2, top - 20 - size * 1.3, size, { align: 'centre', bold: true }); p.part('supplyAmps', function () { p.text(num(after) + ' A', (sx + cx) / 2, top - 18, size + 2, { align: 'centre', color: CORAL, bold: true }); });
    p.text('Motor', (cx + mx) / 2 + 8, top - 20 - size * 1.3, size, { align: 'centre', bold: true }); p.text(num(before) + ' A', (cx + mx) / 2 + 8, top - 18, size + 2, { align: 'centre', color: QUAD, bold: true });
    p.beside = { sx: sx, cx: cx, mx: mx, top: top, foot: foot, mid: mid, rad: rad, gate: gate, half: half, before: before, after: after, bank: QC / v, amps: [(sx + cx) / 2, top - 18, size + 2] };
  }
  function parallel(p, tall) {
    var s = supply(), basis = WATTS + ' W on ' + s.volts + ' V, pf ' + PF.toFixed(2) + ' to ' + AIM;
    if (tall) {
      p.title(['Fit the capacitor', 'beside the load'], 34, 58, 40, CAP);
      beside(p, 72, 280, 510, 232, 414, 42, 27);
      p.text('Motor current lags', 34, 484, 30, { color: QUAD, bold: true }); p.text('Capacitor current leads', 34, 532, 30, { color: CAP, bold: true });
      p.text('Part of the two cancel', 34, 580, 29);
      p.text('Motor current stays the same', 34, 640, 29); p.text('Only the supply side falls', 34, 692, 31, { bold: true, swipe: HI.green });
      p.text(basis, 34, 760, 26);
      return;
    }
    p.title(['Fit the capacitor beside the load'], 50, 74, 46, CAP);
    beside(p, 90, 340, 590, 238, 456, 48, 30);
    p.text('Motor current lags', 730, 176, 32, { color: QUAD, bold: true }); p.text('Capacitor current leads', 730, 232, 32, { color: CAP, bold: true });
    p.text('Part of the two cancel', 730, 288, 30);
    p.text('Motor current stays the same', 730, 372, 29); p.text('Only the supply side falls', 730, 430, 31, { bold: true, swipe: HI.green });
    p.text(basis, 50, 548, 28);
  }

  /* ---------- 3. the Q side shortens and the angle closes ---------- */
  function arcPoints(x, y, rad, a) { var out = []; for (var i = 0; i <= 6; i++) out.push([x + rad * Math.cos(a * i / 6), y - rad * Math.sin(a * i / 6)]); return out; }
  function closing(p, x, y, k, size) {
    var x1 = x + WATTS * k, y1 = y - Q1 * k, y2 = y - Q2 * k, i, n = 11;
    p.part('old', function () { for (i = 0; i < n; i++) p.line(mix(x, x1, i / n), mix(y, y1, i / n), mix(x, x1, (i + 0.55) / n), mix(y, y1, (i + 0.55) / n), GREY, 4); });
    p.arrow(x, y, x1, y, REAL, 7);
    p.part('q', function () { p.arrow(x1, y, x1, y2, QUAD, 7, 15); });
    p.part('qc', function () { p.arrow(x1, y1, x1, y2 - 5, CAP, 7); });
    p.part('s', function () { p.arrow(x, y, x1, y2, INK, 6); });
    p.part('arc', function () { p.path(arcPoints(x, y, 66, angle(AIM) * RAD), TURN, 5); });
    p.text('P ' + WATTS + ' W', (x + x1) / 2, y + size * 1.4, size, { align: 'centre', color: REAL, bold: true });
    p.part('qTag', function () { p.text('Q ' + Q2 + ' var', x1 + 16, (y + y2) / 2 + size * 0.4, size, { color: QUAD, bold: true }); });
    p.part('qcTag', function () { p.text('Q_C ' + QC + ' var', x1 + 16, (y1 + y2) / 2 + size * 0.4, size, { color: CAP, bold: true }); });
    p.text('S before', (x + x1) / 2 - 18, (y + y1) / 2, size * 0.92, { align: 'right', color: GREY });
    p.closing = { x: x, y: y, x1: x1, y1: y1, y2: y2, k: k, size: size };
  }
  function closes(p, tall) {
    var words = ['P stays the same', 'Capacitor supplies Q_C', 'Supply Q: ' + Q1 + ' to ' + Q2 + ' var', 'S: ' + num(WATTS / PF, 0) + ' to ' + num(WATTS / AIM, 0) + ' VA', 'Angle: ' + num(angle(PF)) + '\u00b0 to ' + num(angle(AIM)) + '\u00b0'];
    var colors = [REAL, CAP, QUAD, INK, TURN], now = 'pf ' + AIM.toFixed(2);
    if (tall) {
      p.title(['The power triangle', 'closes'], 34, 58, 40, REAL);
      closing(p, 170, 470, 0.085, 27);
      p.part('now', function () { p.text(now, 34, 212, 34, { bold: true, swipe: HI.yellow }); }); p.now = [34, 212, 34];
      words.forEach(function (w, i) { step(p, i, w, 48, 566 + i * 50, 30, { color: colors[i], bold: i < 3 }); });
      return;
    }
    p.title(['The power triangle closes'], 50, 74, 46, REAL);
    closing(p, 180, 526, 0.108, 30);
    p.part('now', function () { p.text(now, 60, 190, 40, { bold: true, swipe: HI.yellow }); }); p.now = [60, 190, 40];
    words.forEach(function (w, i) { step(p, i, w, 710, 196 + i * 74, 33, { color: colors[i], bold: i < 3 }); });
  }

  /* ---------- 4. work out the capacitor, step by step ---------- */
  function share(p, x, y, w, h, size) { // one bar of Q1, split into what the capacitor and the supply give
    var cut = x + w * QC / Q1;
    p.part('qcBar', function () { p.box(x, y, cut - x, h, CAP, 5, PALE_C, 4); }); p.part('q2Bar', function () { p.box(cut, y, x + w - cut, h, QUAD, 5, HI.blue, 4); });
    p.text('Q_C ' + QC, (x + cut) / 2, y + h / 2 + size * 0.4, size, { align: 'centre', color: '#7d4200', bold: true }); p.text('Q_2', (cut + x + w) / 2, y + h / 2 + size * 0.4, size, { align: 'centre', color: QUAD, bold: true });
    p.share = { x: x, y: y, w: w, h: h, cut: cut };
  }
  function size(p, tall) {
    var s = supply(), t = Math.tan(angle(AIM) * RAD);
    var sums = ['Q_1 = ' + WATTS + ' \u00d7 tan ' + num(angle(PF), 2) + '\u00b0 = ' + Q1 + ' var', 'cos\u207b\u00b9 ' + AIM + ' = ' + num(angle(AIM), 2) + '\u00b0', 'Q_2 = ' + WATTS + ' \u00d7 ' + num(t, 4) + ' = ' + Q2 + ' var', 'Q_C = ' + Q1 + ' \u2212 ' + Q2 + ' = ' + QC + ' var', 'C = Q_C \u00f7 (2\u03c0 \u00d7 f \u00d7 V\u00b2)'];
    var a = 'On ' + s.volts + ' V: ' + num(micro(s.volts, s.hz), 0) + ' \u00b5F', b = 'On ' + s.site + ' V: ' + num(micro(s.site, s.hz), 0) + ' \u00b5F';
    var fall = s.site + ' V site: ' + num(WATTS / PF / s.site) + ' A falls to ' + num(WATTS / AIM / s.site) + ' A';
    if (tall) {
      p.title(['Work out the', 'capacitor size'], 34, 58, 40, CAP);
      sums.forEach(function (w, i) { step(p, i, w, 48, 190 + i * 50, 28, { bold: i > 2 }); });
      share(p, 48, 418, 504, 48, 26);
      p.text(a, 48, 526, 29, { bold: true }); p.text(b, 326, 526, 29, { bold: true });
      p.text('Use the rated voltage', 48, 576, 27, { swipe: HI.coral }); p.text(fall, 48, 630, 27);
      p.text(nominal(s), 34, 696, 25); p.text(onSite(s), 34, 734, 25);
      p.text(ASNZS, 34, 778, 23, { color: GREY }); p.text(IEC, 330, 778, 23, { color: GREY });
      return;
    }
    p.title(['Work out the capacitor size'], 50, 74, 46, CAP);
    sums.forEach(function (w, i) { step(p, i, w, 60, 172 + i * 64, 31, { bold: i > 2 }); });
    share(p, 730, 150, 410, 58, 29);
    p.text(a, 740, 280, 34, { bold: true }); p.text(b, 740, 336, 34, { bold: true });
    p.text('Use the rated voltage', 740, 392, 29, { swipe: HI.coral }); p.text(fall, 700, 456, 26);
    p.text(nominal(s), 50, 530, 27); p.text(onSite(s), 50, 570, 27);
    p.text(ASNZS, 740, 530, 24, { color: GREY }); p.text(IEC, 740, 570, 24, { color: GREY });
  }

  /* ---------- 5. a three-phase bank in stages. Too much is as bad as too little ---------- */
  function valley(p, x, y, w, h, size) { // supply amps for the idling motors against bank kvar
    var v = supply().line, most = 30, high = 30, Q = reactive(IDLE.p, IDLE.pf);
    function X(kvar) { return x + w * kvar / most; }
    function Y(a) { return y - h * a / high; }
    p.arrow(x, y, x, y - h - 22, INK, 5, 14); p.arrow(x, y, x + w + 24, y, INK, 5, 14);
    [10, 20, 30].forEach(function (n) {
      p.line(X(n), y - 7, X(n), y + 7, INK, 4); p.text(String(n), X(n), y + 14 + size, size, { align: 'centre' });
      p.line(x - 7, Y(n), x + 7, Y(n), INK, 4); p.text(String(n), x - 14, Y(n) + size * 0.42, size, { align: 'right' });
    });
    p.text('Supply amps, ' + v + ' V', x + 18, y - h - 8, size, { bold: true }); p.text('Bank kvar', x + w / 2, y + 22 + size * 2.3, size, { align: 'centre', bold: true });
    p.part('curve', function () { p.path([0, 4, 8, 12, 15, 17, 18, Q, 20.2, 21.2, 23, 26, 30].map(function (n) { return [X(n), Y(lineAmps(IDLE, n, v))]; }), QUAD, 7); });
    p.part('spot', function () { p.oval(X(Q), Y(lineAmps(IDLE, Q, v)), 9, 9, INK, 4, HI.yellow); });
    p.text('Lags', X(4), Y(9), size, { align: 'centre', color: QUAD, bold: true }); p.text('Leads', X(27.5), Y(6), size, { align: 'centre', color: CORAL, bold: true });
    p.valley = { X: X, Y: Y, v: v, size: size, say: [X(17.5), Y(24.5), size + 3] };
    p.part('best', function () { p.text('Lowest at unity', X(17.5), Y(24.5), size + 1, { align: 'centre', bold: true }); });
  }
  function stages(p, tall) {
    var a = reactive(WORK.p, WORK.pf), b = reactive(WORK.p, AIM), head = WORK.p + ' kW at ' + WORK.pf + ', target ' + AIM;
    var sums = ['Q_1 = ' + a.toFixed(2) + ' kvar', 'Q_2 = ' + b.toFixed(2) + ' kvar', 'Q_C = ' + (a - b).toFixed(2) + ' kvar in total'];
    if (tall) {
      p.title(['Big sites: switch', 'the bank in stages'], 34, 58, 40, QUAD);
      p.text(head, 34, 184, 28, { swipe: HI.green });
      sums.forEach(function (w, i) { step(p, i, w, 48, 236 + i * 44, 29, { bold: i === 2 }); });
      p.text('Same site, motors idling:', 34, 382, 27, { swipe: HI.blue });
      valley(p, 92, 624, 430, 190, 24);
      p.text('Too much: pf leads, amps rise again', 34, 738, 27, { color: CORAL, bold: true });
      p.text('Load falls: switch stages out', 34, 780, 27);
      return;
    }
    p.title(['Big sites: switch the bank in stages'], 50, 74, 46, QUAD);
    p.text('Same site, motors idling:', 50, 150, 27, { swipe: HI.blue });
    valley(p, 110, 490, 500, 280, 26);
    p.text(head, 720, 176, 29, { swipe: HI.green });
    sums.forEach(function (w, i) { step(p, i, w, 730, 236 + i * 54, 31, { bold: i === 2 }); });
    p.text('Load falls: switch stages out', 720, 422, 29);
    p.text('Too much: pf leads,', 720, 486, 29, { color: CORAL, bold: true }); p.text('amps rise again', 720, 528, 29, { color: CORAL, bold: true });
  }

  /* ---------- 6. a capacitor stays charged after switch-off ---------- */
  function bleed(p, x, w, top, foot, size) {
    var cx = x + w * 0.46, rx = x + w * 0.72, mid = (top + foot) / 2;
    p.line(x, top, x + w * 0.1, top, INK, 5); p.line(x + w * 0.1, top, x + w * 0.24, top - 30, INK, 5); p.oval(x + w * 0.1, top, 5, 5, INK, 4, INK);
    p.wire([[x + w * 0.26, top], [rx, top], [rx, mid - 34]]); p.wire([[x, foot], [rx, foot], [rx, mid + 34]]);
    p.line(cx, top, cx, mid - 38, INK, 4); p.line(cx, mid + 38, cx, foot, INK, 4); p.part('cap', function () { p.capacitor(cx, mid, 38, CAP); });
    p.box(rx - 14, mid - 34, 28, 68, COPPER, 5, PAPER, 3);
    p.text('Off and locked', x, top + 20 + size, size, { color: CORAL, bold: true });
    p.text('Bleed', rx + 26, mid - 4, size, { color: COPPER, bold: true }); p.text('resistor', rx + 26, mid + size + 2, size, { color: COPPER, bold: true });
    p.bleed = { cx: cx, rx: rx, top: top, foot: foot, mid: mid };
  }
  function decay(p, x, y, w, h, size) {
    p.arrow(x, y, x, y - h - 20, INK, 5, 13); p.arrow(x, y, x + w + 20, y, INK, 5, 13);
    p.part('fall', function () { p.path([0, 0.06, 0.13, 0.22, 0.34, 0.5, 0.7, 1].map(function (u) { return [x + w * u, y - h * Math.exp(-5 * u)]; }), CAP, 7); });
    p.text('Volts left in capacitor', x + w * 0.3, y - h * 0.95, size, { color: CAP, bold: true }); p.text('Time', x + w, y + 12 + size, size, { align: 'right' });
    p.decay = { x: x, y: y, w: w, h: h, size: size };
  }
  function safety(p, tall) {
    var words = ['Isolate and lock out', 'Wait: rated bleed resistor', 'Prove the tester works', 'Test the capacitor is dead', 'Prove the tester again'];
    if (tall) {
      p.title(['Before you touch', 'a capacitor'], 34, 58, 40, CORAL);
      bleed(p, 40, 510, 202, 326, 26); decay(p, 60, 462, 460, 88, 25);
      words.forEach(function (w, i) { step(p, i, (i + 1) + '. ' + w, 48, 536 + i * 41, 28, { bold: i === 3 }); });
      p.text('0 A on a clamp is not proof', 34, 744, 28, { bold: true, swipe: HI.coral }); p.text('Check supply authority rules', 34, 781, 24);
      return;
    }
    p.title(['Before you touch a capacitor'], 50, 74, 46, CORAL);
    bleed(p, 60, 530, 172, 326, 28); decay(p, 80, 528, 500, 130, 28);
    words.forEach(function (w, i) { step(p, i, (i + 1) + '. ' + w, 700, 170 + i * 58, 31, { bold: i === 3 }); });
    p.text('0 A on a clamp is not proof', 700, 476, 31, { bold: true, swipe: HI.coral });
    p.text('Never short the terminals', 700, 524, 28, { color: CORAL }); p.text('Check supply authority rules', 700, 564, 27);
  }

  /* ---------- lesson list ---------- */
  var BOARDS = [
    { draw: cause, title: 'Find the Cause of Low Power Factor', about: function () { return 'Three loads on one supply, each with its power triangle to the same scale. Working motors use ' + WORK.p + ' kilowatts at power factor ' + WORK.pf + '. Idling motors use ' + IDLE.p + ' kilowatts at ' + IDLE.pf + ', because they still need reactive power for their magnetic fields but do little useful work. Heaters are resistive, so they are at unity and need no correction. Low power factor on site usually comes from motors, transformers and older magnetic ballasts. Find idle or oversized motors and switch off any that are not needed before choosing a capacitor.'; } },
    { draw: parallel, title: 'Fit the Capacitor Beside the Load', about: function () { var s = supply(), v = s.volts; return 'A single-phase motor on ' + v + ' volts with a capacitor in parallel. Motor current lags the voltage and capacitor current leads it, so part of the two cancel. The motor still takes ' + num(WATTS / PF / v) + ' amps for the same ' + WATTS + ' watts. Only the current on the supply side of the capacitor falls, from ' + num(WATTS / PF / v) + ' to ' + num(WATTS / AIM / v) + ' amps, as power factor goes from ' + PF.toFixed(2) + ' to ' + AIM + '. In the moving sketch the capacitor switches out and back in.'; } },
    { draw: closes, title: 'The Power Triangle Closes', about: function () { return 'Power triangle before and after correction, to scale. True power P stays at ' + WATTS + ' watts. The capacitor supplies ' + QC + ' var close to the load, so the reactive power from the supply falls from ' + Q1 + ' to ' + Q2 + ' var. Apparent power S falls from ' + num(WATTS / PF, 0) + ' to ' + num(WATTS / AIM, 0) + ' volt-amperes. The angle closes from ' + num(angle(PF)) + ' to ' + num(angle(AIM)) + ' degrees and power factor rises from ' + PF.toFixed(2) + ' to ' + AIM + '.'; } },
    { draw: size, title: 'Work Out the Capacitor Size', about: function () { var s = supply(); return 'A ' + WATTS + ' watt single-phase load at ' + PF + ' lagging, corrected to ' + AIM + '. Step 1, reactive power now is ' + Q1 + ' var. Step 2, the target angle is ' + num(angle(AIM), 2) + ' degrees. Step 3, the supply may still give ' + Q2 + ' var. Step 4, the capacitor supplies the difference, ' + QC + ' var. Step 5, C is Q C divided by 2 pi f V squared. At ' + s.hz + ' hertz that is ' + num(micro(s.volts, s.hz), 0) + ' microfarads on ' + s.volts + ' volts, or ' + num(micro(s.site, s.hz), 0) + ' microfarads in the ' + s.site + ' volt site example, where supply current falls from ' + num(WATTS / PF / s.site) + ' to ' + num(WATTS / AIM / s.site) + ' amps. The ' + AIM + ' target is a practice figure. Australian supply is ' + nominal(s) + '. ' + onSite(s) + '. ' + ASNZS + '. This label is for Australia and New Zealand, with the exact reference to be confirmed. ' + IEC + '. This label is for international markets and is checked separately.'; } },
    { draw: stages, title: 'Big Sites: Switch the Bank in Stages', about: function () { var a = reactive(WORK.p, WORK.pf), b = reactive(WORK.p, AIM); return 'Three-phase example. ' + WORK.p + ' kilowatts at ' + WORK.pf + ' lagging, corrected to ' + AIM + ', needs ' + a.toFixed(2) + ' minus ' + b.toFixed(2) + ', which is ' + (a - b).toFixed(2) + ' kvar in total for all three phases. The graph shows supply current on ' + supply().line + ' volts against bank size when the same site is only idling, at ' + IDLE.p + ' kilowatts and power factor ' + IDLE.pf + '. Current falls to its lowest at unity and then rises again as the power factor leads. Too much correction can also push the voltage up, so larger sites switch a bank in stages as the load changes. Harmonics can overload a plain bank, so check the manufacturer\u2019s catalogue and get design advice. Illustrative values only.'; } },
    { draw: safety, title: 'Before You Touch a Capacitor', about: function () { return 'A capacitor can hold a dangerous charge after the supply is off. The drawing shows an open, locked isolator and a bleed resistor across the capacitor, with the stored voltage falling over time. Step 1, isolate and lock out. Step 2, let it discharge through its rated bleed resistor, or use a rated discharge tool. Step 3, prove the tester on a known source. Step 4, test that the capacitor is dead. Step 5, prove the tester again. A clamp meter showing 0 amps only shows that no current is flowing. Never short the terminals with a screwdriver. Fitting or altering a bank is work for a licensed electrician, or an apprentice under proper supervision. Before work starts, check the local supply authority\u2019s requirements and AS/NZS 3000, clause to be confirmed. IEC requirements are checked separately, reference to be confirmed.'; } }
  ];
  function draw(index, portrait) {
    var b = BOARDS[index];
    if (!b) throw new RangeError('AC-08 board index must be 0 to ' + (BOARDS.length - 1));
    var p = new Pen(portrait ? 600 : 1200, portrait ? 800 : 600);
    p.parts = {}; p.steps = [];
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
    function dot(g, rad, color, rim) { return path(g, 'M' + -rad + ' 0A' + rad + ' ' + rad + ' 0 1 1 ' + rad + ' 0A' + rad + ' ' + rad + ' 0 1 1 ' + -rad + ' 0Z', rim || PAPER, 2.5, color); }
    function place(el, x, y) { el.setAttribute('transform', 'translate(' + n2(x) + ' ' + n2(y) + ')'); }
    function show(el, k) { el.style.opacity = String(n2(clamp(k))); }
    function seg(x1, y1, x2, y2) { return 'M' + n1(x1) + ' ' + n1(y1) + 'L' + n1(x2) + ' ' + n1(y2); }
    function route(pts) { return pts.map(function (q, i) { return (i ? 'L' : 'M') + n1(q[0]) + ' ' + n1(q[1]); }).join(''); }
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

    /* ---------- 1. green P beads flow in. Blue Q beads swing in and out, except at the heater ---------- */
    function causeSketch() {
      var g = top(), warm = path(under('coil'), data[part('coil')[0]].d, HI.coral, 20);
      var sets = p.loads.map(function (l, i) {
        var a = l.y1 + 10, b = l.y2 - 8;
        return { l: l, p: beads(g, [[l.x - 9, a], [l.x - 9, b]], '#9fe0ae'), q: l.q ? beads(g, [[l.x + 9, a], [l.x + 9, b]], '#9db8f2') : null, spin: i < 2 ? dot(g, 6, INK) : null };
      });
      frames.push(function (t) {
        var k = (1 - Math.cos(t * TAU / 3)) / 2;
        sets.forEach(function (s) {
          var l = s.l;
          s.p(t * l.p * 0.9);
          if (s.q) s.q(l.q * k);
          if (s.spin) place(s.spin, l.x + (l.rad + 11) * Math.cos(t * 2.4 - 1.6), l.my + (l.rad + 11) * Math.sin(t * 2.4 - 1.6));
        });
        show(warm, 0.55 + 0.3 * Math.sin(t * 2));
      });
    }

    /* ---------- 2. supply current is always motor current plus capacitor current ---------- */
    function parallelSketch() {
      var c = p.beside, T = 16, g = top(), gap = c.rad * 0.75 + 5, up = c.mid - c.rad - 5, down = c.mid + c.rad + 5, lag = angle(PF) * RAD;
      hide('switch', 'supplyAmps');
      var blade = path(g, 'M0 0', CAP, 6);
      var feed = [beads(g, [[c.sx, c.mid - gap], [c.sx, c.top], [c.cx - 12, c.top]], HI.coral), beads(g, [[c.cx - 12, c.foot], [c.sx, c.foot], [c.sx, c.mid + gap]], HI.coral)];
      var load = [beads(g, [[c.cx + 14, c.top], [c.mx, c.top], [c.mx, up]], '#9db8f2'), beads(g, [[c.mx, down], [c.mx, c.foot], [c.cx + 14, c.foot]], '#9db8f2')];
      var bank = beads(g, [[c.cx, c.mid + 14 + 16], [c.cx, c.foot - 8]], PALE_C), amps = live(top(), c.amps[0], c.amps[1], c.amps[2], { align: 'centre', color: CORAL, bold: true });
      frames.push(function (t) {
        var u = wrap(t, T), open = ease((u - 6) / 0.7) - ease((u - 12) / 0.7), on = open < 0.02 ? 1 : 0, w = t * TAU / 4, k = 0.62;
        var motor = c.before * Math.sin(w - lag), cap = on * c.bank * Math.cos(w); // the capacitor leads the voltage by a quarter cycle
        blade.setAttribute('d', seg(c.cx, c.gate, c.cx + 24 * Math.sin(open * 0.9), c.gate - 28 * Math.cos(open * 0.9)));
        feed.forEach(function (f) { f((motor + cap) * k); }); load.forEach(function (f) { f(motor * k); }); bank(cap * k, on ? 1 : 0.35);
        amps(num(on ? c.after : c.before) + ' A');
      });
    }

    /* ---------- 3. the capacitor arrow comes down and takes the place of part of Q ---------- */
    function closesSketch() {
      var c = p.closing, T = 16, g = after('s'), read = reader(3, 1);
      hide('q', 'qc', 's', 'arc', 'qTag', 'qcTag', 'now');
      var up = pointer(g, QUAD, 7, 15), down = pointer(g, CAP, 7, 18), long = pointer(g, INK, 6, 18), arc = path(g, 'M0 0', TURN, 5), over = top();
      var band = path(under('now'), data[part('now')[0]].d, HI.yellow, data[part('now')[0]].width), now = live(over, p.now[0], p.now[1], p.now[2], { bold: true });
      var Q = rider(over, c.size, { color: QUAD, bold: true }), C = rider(over, c.size, { color: CAP, bold: true });
      frames.push(function (t) {
        var u = wrap(t, T), k = ease(u / 6) * (1 - ease((u - 13) / 2.5)), qc = QC * k, q = Q1 - qc, y = c.y - q * c.k, a = Math.atan2(q, WATTS);
        up(c.x1, c.y, c.x1, y); down(c.x1, c.y1, c.x1, y - 5 * k); long(c.x, c.y, c.x1, y);
        arc.setAttribute('d', route(arcPoints(c.x, c.y, 66, a)));
        now('pf ' + Math.cos(a).toFixed(2)); show(band, (k - 0.9) * 7.2);
        Q('Q ' + (k === 1 ? Q2 : Math.round(q / 50) * 50) + ' var', c.x1 + 16, (c.y + y) / 2 + c.size * 0.4);
        show(C('Q_C ' + (k === 1 ? QC : Math.round(qc / 50) * 50) + ' var', c.x1 + 16, (c.y1 + y) / 2 + c.size * 0.4), (k - 0.12) * 8);
        read(t);
      });
    }

    /* ---------- 4. each step lights its share of the bar ---------- */
    function sizeSketch() {
      var c = p.share, read = reader(3.4, 1.5), g = top();
      function frame(x1, x2) { return path(g, route([[x1, c.y], [x2, c.y], [x2, c.y + c.h], [x1, c.y + c.h], [x1, c.y]]), CORAL, 8); }
      var all = frame(c.x, c.x + c.w), rest = frame(c.cut, c.x + c.w), own = frame(c.x, c.cut);
      frames.push(function (t) {
        var now = read(t);
        show(all, now(0)); show(rest, Math.max(now(1), now(2))); show(own, Math.max(now(3), now(4)));
        fade('qcBar', 1 - 0.6 * Math.max(now(1), now(2))); fade('q2Bar', 1 - 0.6 * Math.max(now(3), now(4)));
      });
    }

    /* ---------- 5. stages switch in one at a time, past unity, then out again ---------- */
    function stagesSketch() {
      var c = p.valley, HOLD = 1.9, g = top(), read = reader(3.2, 1), Q = reactive(IDLE.p, IDLE.pf);
      hide('spot', 'best');
      var foot = dot(g, 9, CAP, INK), now = dot(g, 12, CAP, INK), say = live(g, c.say[0], c.say[1], c.say[2], { align: 'centre', bold: true });
      frames.push(function (t) {
        var u = wrap(t / HOLD, 12), n = Math.floor(u), move = ease((u - n) / 0.45), kvar = 5 * (n < 6 ? n + move : 12 - n - move), x = c.X(kvar), y = c.Y(lineAmps(IDLE, kvar, c.v)), left = Q - kvar;
        place(now, x, y); place(foot, x, c.Y(0)); // one dot reads the amps, the other the kvar
        say('pf ' + (IDLE.p / Math.hypot(IDLE.p, left)).toFixed(2) + (left > 0 ? ' lagging' : ' leading'));
        read(t);
      });
    }

    /* ---------- 6. the charge drains during step 2. The tests come after ---------- */
    function safetySketch() {
      var c = p.bleed, d = p.decay, EACH = 3.6, T = EACH * 5 + 1, read = reader(EACH, 1), g = top();
      var glow = path(under('cap'), seg(c.cx - 22, c.mid, c.cx + 22, c.mid), HI.coral, 44), now = dot(g, 11, CAP, INK), say = rider(g, d.size, { bold: true });
      var run = beads(g, [[c.cx + 10, c.top], [c.rx, c.top], [c.rx, c.mid - 40]], PALE_C);
      fade('fall', 0.3);
      var trail = path(after('fall'), 'M0 0', CAP, 7);
      frames.push(function (t) {
        var time = wrap(t, T), u = clamp((time - EACH) / (EACH - 0.3)), v = Math.exp(-5 * u), pts = [];
        for (var i = 0; i <= 30; i++) pts.push([d.x + d.w * u * i / 30, d.y - d.h * Math.exp(-5 * u * i / 30)]);
        trail.setAttribute('d', route(pts)); show(trail, u ? 1 : 0);
        place(now, d.x + d.w * u, d.y - d.h * v); show(glow, v * (0.75 + 0.25 * Math.sin(t * 4)));
        run(90 * (1 - v), u > 0 && u < 1 ? v * 3 : 0);
        say(v < 0.01 ? 'under 1%' : Math.round(v * 20) * 5 + '%', d.x + 26 + (d.w - 170) * u, d.y - d.h * v - 14);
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
    try { [causeSketch, parallelSketch, closesSketch, sizeSketch, stagesSketch, safetySketch][index](); render(0); }
    catch (e) { dispose(); throw e; }
    return { render: render, dispose: dispose };
  }

  /* ---------- 3D presets. Every one sets all lesson settings, so nothing is left over from earlier work ----------
     Points 3 and 4 open with too little correction, so finding the right number of stages is still the apprentice's job. */
  var VIEWS = [
    { job: 'before', load: 'idle', stages: 0 }, // the cause: motors running with little to do
    { job: 'fit', load: 'work', stages: 0 },    // the bank going in beside the load
    { job: 'run', load: 'work', stages: 1 },    // the first stage, the supply current starts to fall
    { job: 'run', load: 'work', stages: 0 },    // bank in place, nothing switched in yet
    { job: 'run', load: 'idle', stages: 6 },    // too much for idling motors
    { job: 'off', load: 'work', stages: 0 }     // isolated, but still charged
  ];
  function preset(point) {
    var q = VIEWS[point - 1];
    if (!q) throw new RangeError('AC-08 preset point must be 1 to ' + VIEWS.length);
    return { watts: WATTS, pf: PF, target: String(AIM), job: q.job, load: q.load, stages: q.stages, phase: 0, angle: 0, playing: true };
  }

  var api = { boards: boards, createSketch: createSketch, preset: preset };
  if (typeof window !== 'undefined') (window.StudioBoards || (window.StudioBoards = {}))['ac-08'] = api;
  // Node also gets the text boxes, for overlap checks.
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({ labels: function (i, t) { return draw(i, t).labels; } }, api);
})();
