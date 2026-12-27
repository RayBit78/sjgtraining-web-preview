/* ENG-EMT-001 · Studio v1 · practice-pages.js
   Turns a lesson's own Worked Calc and Questions into hand-written whiteboard pages. Needs window.ECD only.
   ECD.practicePages(lesson, section, portrait): lesson is ECD.lessons[id], section is 'calc' or 'check'.
   Returns an array of boards: {title, description, width, height, size, strokes: [{d, color, width, opacity?, fill?}]} plus
     section, kind ('problem', 'step' or 'question'), stepIndex or questionIndex (from 0), lastForItem, and
     targets: [{kind: 'option' or 'field', index, x, y, width, height}] in board units, so controls can sit on the ink.
   The problem pages come first and carry stepIndex 0 with lastForItem false.
   Page breaks are worked out once against both layouts, so landscape and portrait always have the same pages.
   All words come from the lesson. Question pages never read an answer, a marking note or an expected value.
   Lettering helpers are local copies from boards/mch-01.js, with more symbols. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};

  var INK = '#1b1d22', GREY = '#5f6771', BLUE = '#1c67c4', GREEN = '#1f8449', COPPER = '#a9591c';
  var YELLOW = '#ffe14a', SKY = '#a9d8ff', PAPER = '#ffffff';

  /* ---------- single-line alphabet: [width, strokes]. Cap top 0, baseline 100. ! makes a sharp corner ---------- */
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
    '.': [18, '8,95 10,99'], ',': [18, '10,94 5,114'],
    ':': [20, '9,52 10,57|9,93 10,98'], ';': [20, '9,52 10,57|11,92 6,113'],
    '(': [30, '26,-6 9,22 6,64 23,110'], ')': [30, '4,-6 22,22 24,64 7,110'],
    '[': [30, '26,-5 8,-4! 8,109! 26,108'], ']': [30, '4,-5 22,-4! 22,109! 4,108'],
    '{': [34, '30,-6 17,2 17,38 5,51! 17,64 17,100 30,109'], '}': [34, '4,-6 17,2 17,38 29,51! 17,64 17,100 4,109'],
    '/': [46, '42,-4 4,106'], '\\': [46, '4,-4 42,106'], '|': [20, '10,-6 10,110'],
    '+': [54, '27,28 27,82|3,56 51,54'], '-': [40, '4,58 36,56'],
    '\u2212': [54, '4,56 50,54'], '\u2013': [50, '4,57 46,55'], '\u2014': [84, '4,57 80,55'],
    '=': [54, '4,42 50,40|4,70 50,68'], '\u2260': [54, '4,42 50,40|4,70 50,68|40,22 14,90'],
    '\u00b1': [54, '27,18 27,66|3,42 51,40|4,88 50,86'],
    '\u00d7': [48, '6,34 42,78|42,33 6,79'], '\u00f7': [56, '4,56 52,54|27,26 29,31|27,79 29,84'],
    '<': [54, '48,26 6,52! 48,80'], '>': [54, '6,26 48,52! 6,80'],
    '\u2264': [54, '48,18 6,42! 48,68|6,90 48,88'], '\u2265': [54, '6,18 48,42! 6,68|6,90 48,88'],
    '\u221d': [72, '68,34 48,42 30,68 14,74 4,56 14,38 30,44 48,70 68,78'],
    '\u221e': [84, '42,55 26,38 9,42 5,57 13,73 28,71 42,55 57,38 73,40 79,55 71,72 56,71 42,55'],
    '\u221a': [62, '2,60 12,54! 26,98! 44,-8! 64,-9'],
    '\u2248': [56, '4,46 17,37 34,45 51,36|4,71 17,62 34,70 51,61'],
    '\u00b0': [28, '16,0 5,9 12,23 23,14 14,0'], '\u00b7': [20, '8,54 11,58'], '\u2022': [26, '10,52 16,58 10,60 10,53'],
    '\u2191': [44, '22,100 22,4|5,30 22,3! 40,31'], '\u2193': [44, '22,0 22,96|4,70 22,98! 40,69'],
    '\u2192': [66, '4,56 60,56|40,36 61,56! 40,76'], '\u2190': [66, '62,56 6,56|26,36 5,56! 26,76'],
    '&': [66, '62,98 22,40 16,14 31,1 43,16 30,40 8,62 9,90 28,100 48,86 60,58'],
    "'": [16, '9,0 7,20'], '"': [32, '9,0 7,20|24,0 22,20'], '`': [20, '6,0 14,16'],
    '\u201c': [36, '14,0 6,12 9,22|30,0 22,12 25,22'], '\u201d': [36, '10,0 13,10 5,23|26,0 29,10 21,23'],
    '!': [18, '9,0 8,70|8,94 10,99'], '?': [50, '5,18 20,1 42,10 42,32 25,52 24,72|24,93 26,99'],
    '%': [70, '60,2 8,99|19,4 7,14 9,34 21,40 31,28 28,9 17,4|51,60 40,70 41,91 53,98 64,86 61,66 49,60'],
    '#': [62, '22,8 14,94|46,8 38,94|5,36 58,34|3,68 56,66'], '*': [46, '23,10 23,52|5,20 41,42|41,20 5,42'],
    '$': [56, '50,18 32,8 11,17 12,36 32,48 49,62 47,84 28,93 4,83|29,-6 28,108'],
    '@': [88, '58,40 40,34 28,50 32,70 48,70 58,42! 58,66 70,70 80,46 66,14 38,8 12,30 6,62 22,92 52,99 72,90'],
    '^': [46, '6,30 23,4! 40,30'], '_': [54, '2,106 52,105'], '~': [56, '4,60 17,48 34,58 51,46'],
    '\u0394': [68, '34,1 5,98! 64,97! 34,1'],
    '\u03a6': [72, '36,20 9,31 5,55 17,77 40,80 63,68 65,42 53,24 31,20|36,-1 35,101'],
    '\u03a9': [74, '4,99 26,98! 9,68 7,36 22,8 37,1 52,8 67,36 64,68 47,98! 70,99'],
    '\u03a3': [58, '52,4 6,3! 32,49! 5,98! 54,96'],
    '\u03b1': [58, '54,42 40,78 22,99 6,84 6,56 22,40 38,60 54,99'],
    '\u03b2': [52, '6,134 9,24 24,0 42,10 40,34 20,46! 44,56 46,84 28,100 9,90'],
    '\u03b4': [52, '42,8 24,0 14,14 38,46 48,72 38,95 20,99 5,80 11,54 30,46'],
    '\u03b7': [52, '8,41 8,100|8,68 24,42 40,48 44,68 44,133'],
    '\u03b8': [52, '28,2 10,18 5,52 12,88 26,100 42,86 48,50 41,14 26,1|8,50 46,49'],
    '\u03bb': [52, '6,2 18,8 46,99|25,42 4,99'],
    '\u03c0': [60, '3,48 18,41 56,42|20,43 17,78 8,99|42,43 41,82 53,98'],
    '\u03c1': [52, '6,134 9,60 26,40 44,50 47,74 34,97 9,88'],
    '\u03c3': [58, '54,42 26,41 8,54 5,78 18,98 36,95 46,74 38,50 26,42'],
    '\u03c4': [50, '3,48 14,42 47,41|27,42 22,78 28,97 41,93'],
    '\u03c6': [60, '22,42 6,54 5,82 24,98 46,92 55,70 46,46 34,46 28,64 26,134'],
    '\u03c9': [68, '14,43 4,64 8,92 21,99 32,86 34,62|34,62 36,88 47,99 60,90 64,64 53,43'],
    '\u00b5': [56, '9,41 6,134|8,60 11,88 22,98 35,92 46,70|47,41 47,86 55,99']
  };
  var SPACE = 34, GAP = 11, SMALL = 0.64, LOW = '\ue001', HIGH = '\ue002'; // LOW and HIGH put the next character below or above the line
  var RAISED = { '\u2070': '0', '\u00b9': '1', '\u00b2': '2', '\u00b3': '3', '\u2074': '4', '\u2075': '5', '\u2076': '6', '\u2077': '7', '\u2078': '8', '\u2079': '9', '\u207a': '+', '\u207b': '\u2212', '\u207d': '(', '\u207e': ')', '\u207f': 'n' };
  var SAME = { '\u2126': '\u03a9', '\u03bc': '\u00b5', '\u2206': '\u0394', '\u03d5': '\u03c6', '\u2018': "'", '\u2019': "'", '\u2032': "'", '\u2033': '"', '\u2010': '-', '\u2011': '-', '\u2215': '/', '\u22c5': '\u00b7', '\u2715': '\u00d7', '\u202f': '\u00a0' };

  /* ---------- words ---------- */
  // Every character gets a glyph. One with no drawing is written as its code, so it shows up and is never dropped.
  function clean(text) {
    var out = '';
    Array.from(String(text === undefined || text === null ? '' : text)).forEach(function (c) {
      c = SAME[c] || c;
      if (RAISED[c]) { out += HIGH + RAISED[c]; return; }
      var low = c.codePointAt(0) - 0x2080;
      if (low >= 0 && low < 10) { out += LOW + low; return; }
      if (GLYPH[c] || c === ' ' || c === '\u00a0') { out += c; return; }
      if (/\s/.test(c)) { out += ' '; return; }
      var plain = Array.from(c.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''));
      out += plain.length && plain.every(function (p) { return GLYPH[p] || p === ' '; }) ? plain.join('') : '[U+' + c.codePointAt(0).toString(16).toUpperCase() + ']';
    });
    return out;
  }
  // Circuit symbols such as XL and Vrms get a proper subscript. Anything not listed is written as it stands.
  var SYMBOL = /(^|[^A-Za-z0-9])(X(?:L|C|p)\d?|V(?:rms|pp|ph|av|m|p|R|L|C)|I(?:ph|R|L|C|A|B|N)\d?|R(?:p|\d)|Z[sep]|N[sr]|Q[c12]|P(?:out|in(?= [=\u00d7]|$))|I[f](?= =)|fr)(?![A-Za-z0-9])/g;
  var UNIT = /(\d) (?=(?:rad\/s|N\u00b7m|k?VA|k?var|kvar|[kM]?W|[km]?V|[km]?A|At|Hz|Wb|rpm|ms|div|[kM]?\u03a9|\u00b5?F|H|T|N|s|m)(?![A-Za-z]))/g;
  function prepare(text, lesson) {
    var s = clean(text).replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(UNIT, '$1\u00a0');
    function sub(all, before, name) {
      if (lesson.id === 'mch-08' && /^IR/.test(name)) return all; // IR is insulation resistance there
      return before + name[0] + Array.from(name.slice(1)).map(function (c) { return LOW + c; }).join('');
    }
    s = s.replace(SYMBOL, sub).replace(/(\u00f7 )(Pin)(?![A-Za-z])/g, sub);
    return s;
  }

  /* ---------- curve helpers ---------- */
  function r(n) { return Math.round(n * 10) / 10; }
  function shake(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }
  function tangent(a, b, c) {
    var h1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    var x = (b[0] - a[0]) / h1 * h2 + (c[0] - b[0]) / h2 * h1, y = (b[1] - a[1]) / h1 * h2 + (c[1] - b[1]) / h2 * h1, n = Math.hypot(x, y) || 1;
    return [x / n, y / n];
  }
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
  var parsed = {};
  function glyph(ch) {
    return parsed[ch] || (parsed[ch] = { w: GLYPH[ch][0], strokes: GLYPH[ch][1].split('|').map(function (s) {
      return s.split(' ').map(function (q) { var n = q.replace('!', '').split(','); return [Number(n[0]), Number(n[1]), q.indexOf('!') > 0]; });
    }) });
  }
  function measure(s, size) {
    var w = 0, k = 1;
    for (var i = 0; i < s.length; i++) {
      if (s[i] === LOW || s[i] === HIGH) { k = SMALL; continue; }
      w += s[i] === ' ' || s[i] === '\u00a0' ? SPACE : (glyph(s[i]).w + GAP) * k; k = 1;
    }
    return Math.max(0, w - GAP) * size / 100;
  }

  /* ---------- pen ---------- */
  function Pen() { this.strokes = []; this.seed = 1; this.targets = []; }
  var pen = Pen.prototype;
  pen.path = function (pts, color, width, more) {
    var s = { d: curve(pts), color: color, width: width };
    if (more && more.opacity) s.opacity = more.opacity;
    if (more && more.fill) s.fill = more.fill;
    this.strokes.push(s);
  };
  pen.text = function (s, x, y, size, color, bold) { // y is the baseline
    var at = x, k = 1, shift = 0;
    for (var i = 0; i < s.length; i++) {
      if (s[i] === LOW) { k = SMALL; shift = size * 0.22; continue; }
      if (s[i] === HIGH) { k = SMALL; shift = -size * 0.5; continue; }
      if (s[i] === ' ' || s[i] === '\u00a0') { at += SPACE * size / 100; continue; }
      var g = glyph(s[i]), z = size * k / 100, n = ++this.seed, slant = shake(n) * 0.022, bob = shake(n + 50) * 1.7;
      for (var j = 0; j < g.strokes.length; j++) {
        this.path(g.strokes[j].map(function (p) {
          var up = p[1] - 100;
          return [at + (p[0] - up * slant) * z, y + shift + (up + (p[0] - g.w / 2) * slant + bob) * z, p[2]];
        }), color, r(size * (bold ? 0.16 : 0.13) * (k < 1 ? 0.86 : 1)));
      }
      at += (g.w + GAP) * z; k = 1; shift = 0;
    }
  };
  pen.swipe = function (x, cy, w, h, color) {
    var b = h * 0.6, e = h * 0.2, i = Math.min(b * 0.4, w / 4);
    this.path([[x + i, cy - e + 3], [x + w * 0.5, cy - e - 2], [x + w - i, cy - e + 1, true], [x + w - i - 3, cy + e, true], [x + w * 0.45, cy + e + 2], [x + i + 5, cy + e - 1]], color, r(b), { opacity: 0.6 });
  };
  pen.box = function (x, y, w, h, color, width, fill) {
    var c = 9;
    this.path([[x + c, y + 1], [x + w - c, y - 1, true], [x + w - 3, y + 3], [x + w, y + c, true], [x + w + 1, y + h - c, true], [x + w - 3, y + h - 3], [x + w - c, y + h, true],
      [x + c, y + h + 1, true], [x + 3, y + h - 3], [x, y + h - c, true], [x - 1, y + c, true], [x + 3, y + 3], [x + c + 3, y]], color, width, { fill: fill });
  };
  pen.oval = function (cx, cy, rad, color, width, fill) {
    var p = [];
    for (var i = 0; i <= 13; i++) { var a = -1.9 + (Math.PI * 2 + 0.12) * i / 13, k = 1 + 0.008 * shake(i + cx); p.push([cx + Math.cos(a) * rad * k, cy + Math.sin(a) * rad * k]); }
    this.path(p, color, width, { fill: fill });
  };
  pen.underline = function (x, y, w, color) {
    this.path([[x, y + 3], [x + w * 0.35, y - 3], [x + w, y - 1, true], [x + w * 0.55, y + 5], [x + w * 0.3, y + 10]], color, 5);
  };

  /* ---------- line breaking ---------- */
  function chop(words, size, width) { // a single word wider than the line is cut, never run off the board
    var out = [];
    words.forEach(function (w) {
      while (measure(w, size) > width) {
        var n = w.length - 1;
        while (n > 1 && (measure(w.slice(0, n), size) > width || w[n - 1] === LOW || w[n - 1] === HIGH)) n--;
        out.push(w.slice(0, n)); w = w.slice(n);
      }
      out.push(w);
    });
    return out;
  }
  function wrap(text, size, width) {
    var lines = [], line = '';
    chop(text.split(/ +/).filter(Boolean), size, width).forEach(function (w) {
      var next = line ? line + ' ' + w : w;
      if (line && measure(next, size) > width) { lines.push(line); line = w; } else line = next;
    });
    if (line) lines.push(line);
    return lines;
  }
  // One equation to a line. A comma starts a new line only when another equation or a wide gap follows it.
  function equations(text) {
    var out = [], depth = 0, from = 0;
    for (var i = 0; i < text.length; i++) {
      if (text[i] === '(') depth++; else if (text[i] === ')') depth--;
      if (depth || !/[,;:.]/.test(text[i]) || text[i + 1] !== ' ') continue;
      var rest = text.slice(i + 1), wide = /^ {2,}/.test(rest);
      if (wide || text[i] === ';' || (text[i] === ',' && /^ [^,;]*[=\u2248]/.test(rest))) { out.push(text.slice(from, i + 1)); from = i + 1; }
    }
    out.push(text.slice(from));
    return out.map(function (s) { return s.trim(); }).filter(Boolean);
  }
  // Long equations break before = first, then before another sign outside the brackets.
  function wrapMath(eq, size, width) {
    var indent = size * 0.9, words = chop(eq.split(/ +/).filter(Boolean), size, width - indent), lines = [], i = 0;
    while (i < words.length) {
      var room = lines.length ? width - indent : width, j = i + 1;
      while (j < words.length && measure(words.slice(i, j + 1).join(' '), size) <= room) j++;
      if (j < words.length) {
        var best = j, score = -1, depth = 0;
        for (var b = i; b <= j; b++) {
          if (b > i) {
            var share = measure(words.slice(i, b).join(' '), size) / room, w = words[b], rank = /^[=\u2248\u2192|]$/.test(w) && !depth ? 3 : /^[\u00d7\u00f7+\u2212]$/.test(w) ? (depth ? 1 : 2) : 0;
            if (share > 0.28 && rank * 0.35 + share > score) { score = rank * 0.35 + share; best = b; }
          }
          depth += (words[b].match(/\(/g) || []).length - (words[b].match(/\)/g) || []).length;
        }
        j = best;
      }
      lines.push({ text: words.slice(i, j).join(' '), x: lines.length ? indent : 0 }); i = j;
    }
    return lines;
  }

  /* ---------- page layout. Every size runs from smallest to largest with k from 0 to 1 ---------- */
  var LAND = { w: 1200, h: 600, side: 54, top: 30, foot: 26, size: 0.74, title: [32, 40], text: [25, 33], math: [29, 48], small: [24, 27], kick: 24 };
  var TALL = { w: 600, h: 800, side: 32, top: 28, foot: 28, size: 0.62, title: [28, 35], text: [23.5, 29], math: [24, 35], small: [23, 25], kick: 23 };

  // Each block gives its height, then draws itself with its top at y.
  function block(b, f, k) {
    function pick(range) { return range[0] + (range[1] - range[0]) * k; }
    var x = f.side, W = f.w - f.side * 2, size, lines, pad, lead, h;
    if (b.type === 'math') {
      size = pick(f.math); pad = size * 0.55; lines = [];
      b.text.forEach(function (eq) { lines = lines.concat(wrapMath(eq, size, W - pad * 2)); });
      lead = size * 1.68; h = pad * 2 + size * 1.12 + (lines.length - 1) * lead;
      return { h: h, draw: function (p, y) {
        var wide = Math.max.apply(null, lines.map(function (l) { return l.x + measure(l.text, size); }));
        p.box(x, y, Math.min(W, wide + pad * 2), h, b.answer ? GREEN : BLUE, b.answer ? 5 : 3.5, b.answer ? '#f0faf0' : '#f5f9fe');
        lines.forEach(function (l, i) {
          var base = y + pad + size + i * lead;
          if (b.answer && i === lines.length - 1) p.swipe(x + pad + l.x - 6, base - size * 0.45, measure(l.text, size) + 12, size * 1.2, YELLOW);
          p.text(l.text, x + pad + l.x, base, size, INK, b.answer);
        });
      } };
    }
    if (b.type === 'option') {
      size = pick(f.text); var badge = size * 0.92; pad = badge * 2 + size * 0.55;
      lines = wrap(b.text, size, W - pad - 6); lead = size * 1.5;
      h = Math.max(badge * 2, size * 1.3 + (lines.length - 1) * lead) + 8;
      return { h: h, draw: function (p, y) {
        var mid = y + 4 + badge, base = lines.length > 1 ? y + 4 + size * 1.02 : mid + size * 0.5;
        if (b.letter) {
          if (b.square) p.box(x + 2, mid - badge, badge * 2, badge * 2, BLUE, 3.5, PAPER); else p.oval(x + 2 + badge, mid, badge, BLUE, 3.5, PAPER);
          p.text(b.letter, x + 2 + badge - measure(b.letter, size * 0.85) / 2, mid + size * 0.425, size * 0.85, BLUE, true);
        }
        lines.forEach(function (l, i) { p.text(l, x + pad, base + i * lead, size, INK); });
        p.targets.push({ kind: 'option', index: b.index, x: r(x), y: r(y), width: r(W), height: r(h) });
      } };
    }
    if (b.type === 'field') {
      size = pick(f.text); lines = wrap(b.text, size, W); lead = size * 1.5;
      var labelH = size * 1.3 + (lines.length - 1) * lead, boxH = size * 2, boxW = Math.min(300, W * 0.55), gap = size * 0.5;
      // One short label sits beside its box when there is room.
      var side = lines.length === 1 && measure(b.text, size) + gap + boxW + measure(b.unit, size) + size <= W;
      h = side ? boxH + 6 : labelH + gap + boxH + 6;
      return { h: h, draw: function (p, y) {
        var bx = side ? x + measure(b.text, size) + gap : x + 3, by = side ? y + 3 : y + labelH + gap;
        lines.forEach(function (l, i) { p.text(l, x, side ? by + boxH / 2 + size / 2 : y + size + i * lead, size, INK); });
        p.box(bx, by, boxW, boxH, BLUE, 3.5, PAPER);
        if (b.unit) p.text(b.unit, bx + boxW + size * 0.6, by + boxH / 2 + size / 2, size, BLUE, true);
        p.targets.push({ kind: 'field', index: b.index, x: r(bx), y: r(by), width: r(boxW), height: r(boxH) });
      } };
    }
    // Plain words: 'text' is the teaching voice, 'ask' is a question, 'small' is a grey note. A tag is a short coloured heading.
    size = pick(b.type === 'small' ? f.small : f.text) * (b.type === 'ask' ? 1.1 : 1);
    lines = wrap(b.text, size, W); lead = size * 1.52;
    var head = b.tag ? size * 1.62 : 0;
    h = head + size * 1.32 + (lines.length - 1) * lead;
    return { h: h, draw: function (p, y) {
      if (b.tag) p.text(b.tag, x, y + size, size, b.color || COPPER, true);
      lines.forEach(function (l, i) { p.text(l, x, y + head + size + i * lead, size, b.type === 'small' ? GREY : INK, b.type === 'ask'); });
    } };
  }
  function header(page, f, k) {
    var x = f.side, W = f.w - f.side * 2, size = f.title[0] + (f.title[1] - f.title[0]) * k;
    var lines = page.head ? wrap(page.head, size, W) : [], h = f.kick * 1.35 + (lines.length ? size * 0.55 + size * 1.4 * lines.length + 14 : 8);
    return { h: h, draw: function (p) {
      p.text(page.kicker, x, f.top + f.kick, f.kick, page.section === 'calc' ? COPPER : BLUE, true);
      if (f === LAND && page.of > 1) for (var i = 0; i < page.of; i++) p.oval(f.w - f.side - (page.of - 1 - i) * 26 - 9, f.top + 13, 8, i <= page.at ? BLUE : GREY, 3, i <= page.at ? SKY : PAPER);
      var base = f.top + f.kick * 1.35 + size * 1.5;
      lines.forEach(function (l, i) { p.text(l, x, base + i * size * 1.4, size, INK, true); });
      if (lines.length) p.underline(x, base + (lines.length - 1) * size * 1.4 + size * 0.46, measure(lines[lines.length - 1], size), page.section === 'calc' ? COPPER : BLUE);
    } };
  }
  function layout(page, f, k) {
    var head = header(page, f, k), body = page.blocks.map(function (b) { return block(b, f, k); });
    var gap = f.text[0] * (0.62 + 0.3 * k), used = head.h + body.reduce(function (sum, b) { return sum + b.h + gap; }, 0);
    return { head: head, body: body, gap: gap, spare: f.h - f.top - f.foot - used };
  }
  function fits(page, k) { return layout(page, LAND, k).spare >= 0 && layout(page, TALL, k).spare >= 0; }

  /* ---------- page breaks, shared by both layouts ---------- */
  function halves(b) {
    if (b.type === 'math' && b.text.length > 1) {
      var m = Math.ceil(b.text.length / 2);
      return [Object.assign({}, b, { text: b.text.slice(0, m), answer: false }), Object.assign({}, b, { text: b.text.slice(m) })];
    }
    var words = (b.type === 'math' ? b.text[0] : b.text).split(' '), n = words.length, cut = Math.ceil(n / 2);
    if (n < 2) throw new Error('Practice page: one item is too long for a board');
    for (var d = 0; d < n / 4; d++) { // the end of a sentence near the middle reads best
      if (cut - d > 0 && /[.?!;]$/.test(words[cut - d - 1])) { cut -= d; break; }
      if (cut + d < n && /[.?!;]$/.test(words[cut + d - 1])) { cut += d; break; }
    }
    var a = words.slice(0, cut).join(' '), z = words.slice(cut).join(' '), wrapUp = b.type === 'math' ? function (s) { return [s]; } : function (s) { return s; };
    if (b.type === 'field') return [{ type: 'text', text: a }, Object.assign({}, b, { text: z })]; // the answer box stays with the end of its label
    return [Object.assign({}, b, { text: wrapUp(a), answer: false }), Object.assign({}, b, { text: wrapUp(z), tag: '', letter: '' })];
  }
  // base carries the page details. comfort is the smallest lettering, 0 to 1, that may be used before turning to a new page.
  function paginate(base, blocks, comfort) {
    var pages = [], queue = blocks.slice(), now = [];
    function page(list) {
      var more = pages.length > 0;
      return Object.assign({}, base, { blocks: list, kicker: base.kicker + (more ? ' (continued)' : '') });
    }
    while (queue.length) {
      if (fits(page(now.concat(queue[0])), comfort)) { now.push(queue.shift()); continue; }
      if (now.length) { pages.push(page(now)); now = []; continue; }
      if (comfort > 0 && fits(page([queue[0]]), 0)) { now.push(queue.shift()); continue; }
      Array.prototype.splice.apply(queue, [0, 1].concat(halves(queue[0])));
    }
    if (now.length) pages.push(page(now));
    pages.forEach(function (p, i) { p.lastForItem = i === pages.length - 1 && base.kind !== 'problem'; });
    return pages;
  }

  /* ---------- lesson words to blocks ---------- */
  function calcPages(lesson) {
    var calc = lesson.calc, total = calc.steps.length;
    function t(s) { return prepare(s, lesson); }
    var start = [{ type: 'text', tag: 'The problem', text: t(calc.intro) }];
    if (lesson.term) start.push({ type: 'text', tag: 'Key words', color: BLUE, text: t(lesson.term) });
    if (calc.basis) start.push({ type: 'small', tag: 'About this example', color: GREY, text: t(calc.basis) });
    var pages = paginate({
      section: 'calc', kind: 'problem', index: 0, at: -1, of: total, kicker: 'Worked calc', head: t(calc.title),
      title: 'Worked calc: ' + calc.title, words: [calc.title + '.', calc.intro, lesson.term || '', calc.basis || '']
    }, start, 0.3);
    calc.steps.forEach(function (s, i) {
      var base = {
        section: 'calc', kind: 'step', index: i, at: i, of: total, kicker: 'Worked calc: step ' + (i + 1) + ' of ' + total, head: t(s.title),
        title: 'Step ' + (i + 1) + ': ' + s.title, words: ['Step ' + (i + 1) + ' of ' + total + ': ' + s.title + '.', (s.answer ? 'Answer: ' : '') + s.math + '.', s.say]
      };
      var body = [], back = i ? { type: 'small', text: t('Last step: ' + calc.steps[i - 1].math.replace(/ {2,}/g, ' ')) } : null;
      if (s.math) body.push({ type: 'math', text: equations(t(s.math)), answer: !!s.answer });
      if (s.say) body.push({ type: 'text', tag: s.answer ? 'So' : 'What it means', color: s.answer ? GREEN : COPPER, text: t(s.say) });
      // The line before is a reminder only. It stays when both layouts have easy room for it.
      if (back && fits(Object.assign({ blocks: [back].concat(body) }, base), 0.45)) body.unshift(back);
      pages = pages.concat(paginate(base, body, 0));
    });
    return pages;
  }
  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', COUNTS = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
  function checkPages(lesson) {
    var items = lesson.check.items, pages = [];
    function t(s) { return prepare(s, lesson); }
    items.forEach(function (q, i) {
      var hint = q.type === 'pair' ? 'choose two' : q.type === 'choice' ? 'choose one' : q.type === 'fields' && q.fields.length > 1 ? COUNTS[q.fields.length] + ' answers' : 'work it out';
      var words = ['Question ' + (i + 1) + ' of ' + items.length + ', ' + hint + '.', q.ask], body = [{ type: 'ask', text: t(q.ask) }];
      if (q.options) q.options.forEach(function (o, n) {
        words.push(LETTERS[n] + ': ' + o[1] + '.');
        body.push({ type: 'option', index: n, letter: LETTERS[n], square: q.type === 'pair', text: t(o[1]) });
      });
      else (q.fields || [{ label: q.label || 'Your answer', unit: '' }]).forEach(function (f, n) {
        words.push('Write: ' + f.label + (f.unit ? ', in ' + f.unit : '') + '.');
        body.push({ type: 'field', index: n, text: t(f.label), unit: clean(f.unit || '') });
      });
      if (!i && lesson.check.intro) { words.push(lesson.check.intro); body.push({ type: 'small', text: t(lesson.check.intro) }); }
      pages = pages.concat(paginate({
        section: 'check', kind: 'question', index: i, at: i, of: items.length, kicker: 'Question ' + (i + 1) + ' of ' + items.length + ': ' + hint, head: '',
        title: 'Question ' + (i + 1) + ' of ' + items.length, words: words
      }, body, 0));
    });
    return pages;
  }

  /* ---------- draw one page as large as it will go ---------- */
  function draw(page, f) {
    var k = 1, plan = layout(page, f, k);
    while (plan.spare < 0 && k > 0) { k = Math.max(0, r(k - 0.1)); plan = layout(page, f, k); }
    var p = new Pen(), open = Math.min(f === TALL ? 40 : 30, plan.spare / (page.blocks.length + 1)), y = f.top + plan.head.h + plan.gap + open * 0.6;
    plan.head.draw(p);
    plan.body.forEach(function (b) { b.draw(p, y); y += b.h + plan.gap + open; });
    var out = {
      title: page.title, description: page.words.filter(Boolean).join(' ').replace(/\s+/g, ' ').replace(/([.?!])\./g, '$1'),
      width: f.w, height: f.h, size: f.size, strokes: p.strokes, section: page.section, kind: page.kind, lastForItem: page.lastForItem, targets: p.targets
    };
    out[page.section === 'calc' ? 'stepIndex' : 'questionIndex'] = page.index;
    return out;
  }

  ECD.practicePages = function (lesson, section, portrait) {
    if (section !== 'calc' && section !== 'check') throw new RangeError('Practice section must be calc or check');
    if (!lesson || !lesson.calc || !lesson.check) throw new TypeError('Practice pages need a loaded lesson');
    var f = portrait ? TALL : LAND;
    return (section === 'calc' ? calcPages(lesson) : checkPages(lesson)).map(function (page) { return draw(page, f); });
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
