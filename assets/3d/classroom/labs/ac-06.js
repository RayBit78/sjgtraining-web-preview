/* ENG-EMT-001 · labs/ac-06.js · Resonance and harmonics */
(function () {
  'use strict';
  /* ---------- drawing kit, private to this lesson ---------- */
  var INK = '#163447', SOFT = '#465862', GRID = '#dbe4e8', EDGE = '#8c9ea7', VOLTS = '#5a3a9c', AMPS = '#a94b12', GOOD = '#1c6b3c', FIELD = '#0a6a80', WARN = '#a3222c';
  var TAU = Math.PI * 2, W = 0, H = 0;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fmt(v, dp) {
    var t = Math.abs(v).toFixed(dp || 0), bits = t.split('.');
    if (bits[0].length > 4) bits[0] = bits[0].replace(/\B(?=(\d{3})+$)/g, '\u00a0');
    return (v < 0 && Number(t) !== 0 ? '−' : '') + bits.join('.');
  }
  function font(c, size, weight) { c.font = (weight || 600) + ' ' + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'; }
  // Shrinks to fit o.max, then keeps the words inside the canvas.
  function label(c, words, x, y, o) {
    o = o || {};
    var size = o.size || 13, align = o.align || 'center', wide;
    font(c, size, o.weight);
    wide = c.measureText(words).width;
    while (o.max && wide > o.max && size > 11) { size -= 0.5; font(c, size, o.weight); wide = c.measureText(words).width; }
    var left = align === 'left' ? x : align === 'right' ? x - wide : x - wide / 2;
    left = clamp(left, 3, Math.max(3, W - 3 - wide));
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    if (o.halo) {
      var room = size + 1;
      c.fillStyle = '#fff';
      c.fillRect(left - 2, clamp(y, 8, H - 8) - room / 2, wide + 4, room);
    }
    c.fillStyle = o.colour || INK;
    c.fillText(words, left, clamp(y, 8, H - 8));
    return wide;
  }
  function rounded(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function tagWidth(c, words, size) { font(c, size, 700); return c.measureText(words).width + 12; }
  function tag(c, words, x, y, o) {
    o = o || {};
    var size = o.size || 12, wide = tagWidth(c, words, size), tall = size + 7;
    x = clamp(x, wide / 2 + 2, Math.max(wide / 2 + 2, W - 2 - wide / 2));
    y = clamp(y, tall / 2 + 1, H - tall / 2 - 1);
    rounded(c, x - wide / 2, y - tall / 2, wide, tall, 5);
    c.fillStyle = o.solid ? o.colour : 'rgba(255,255,255,0.94)';
    c.fill();
    c.strokeStyle = o.colour || EDGE;
    c.lineWidth = 1.5;
    c.stroke();
    label(c, words, x, y + 0.5, { size: size, weight: 700, colour: o.solid ? '#fff' : o.colour || INK });
  }
  function path(c, pts, colour, width, dash) {
    c.save();
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.lineJoin = 'round';
    c.strokeStyle = colour;
    c.lineWidth = width || 2;
    if (dash) c.setLineDash(dash);
    c.stroke();
    c.restore();
  }
  function area(c, pts, colour) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.closePath();
    c.fillStyle = colour;
    c.fill();
  }
  function panel(c, x, y, w, h) {
    rounded(c, x, y, w, h, 7);
    c.fillStyle = '#fff';
    c.fill();
    c.strokeStyle = '#c2cdd2';
    c.lineWidth = 1;
    c.stroke();
  }
  function begin(c, w, h) {
    W = w;
    H = h;
    var sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#fbfdfd');
    sky.addColorStop(1, '#edf3f5');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
  }

  /* ---------- small 3D kit: solids and wires, sorted far to near ----------
     x right, y up, z towards the viewer. The scale is found from a ring round the whole scene,
     so nothing leaves its frame at any turn and the size never pulses. */
  function tint(hex, by) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(clamp(v * by, 0, 255)); }).join(',') + ')';
  }
  function world(c, x, y, w, h, reach, top, angle) {
    var CAMERA = 11, yaw = (angle - 24) * Math.PI / 180, tilt = 25 * Math.PI / 180;
    var cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), jobs = [];
    function turn(p) { var z = -p[0] * sy + p[2] * cy; return [p[0] * cy + p[2] * sy, p[1] * ct - z * st, p[1] * st + z * ct]; }
    function flat(v) { var k = CAMERA / (CAMERA - v[2]); return [v[0] * k, -v[1] * k, v[2]]; }
    var x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    for (var i = 0; i < 48; i++) [0, top].forEach(function (up) {
      var a = i / 48 * TAU, q = flat(turn([reach * Math.cos(a), up, reach * Math.sin(a)]));
      x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
    });
    var scale = Math.min(w / (x1 - x0), h / (y1 - y0)), ox = x + w / 2, oy = y + h / 2 - (y0 + y1) / 2 * scale;
    function at(p) { var q = flat(turn(p)); return [ox + q[0] * scale, oy + q[1] * scale, q[2]]; }
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function middle(pts) { return [0, 1, 2].map(function (k) { return pts.reduce(function (t, p) { return t + p[k]; }, 0) / pts.length; }); }
    function job(depth, f) { jobs.push([depth, f]); }
    // One flat face. It is skipped when it looks away from the viewer.
    function face(pts, from, colour, alpha, edge) {
      var a = sub(pts[1], pts[0]), b = sub(pts[2], pts[0]), m = middle(pts);
      var n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], size = Math.sqrt(dot3(n, n)) || 1;
      if (dot3(n, sub(m, from)) < 0) size = -size;
      var v = turn([n[0] / size, n[1] / size, n[2] / size]), e = turn(m);
      if (-v[0] * e[0] - v[1] * e[1] + v[2] * (CAMERA - e[2]) <= 0) return;
      var shade = tint(colour, 0.66 + 0.46 * Math.max(0, -0.35 * v[0] + 0.72 * v[1] + 0.6 * v[2]));
      c.globalAlpha = alpha;
      area(c, pts.map(at), shade);
      path(c, pts.concat([pts[0]]).map(at), edge ? 'rgba(20,35,43,0.32)' : shade, edge ? 1 : 0.7);
      c.globalAlpha = 1;
    }
    // Convex solid. Marks are extra faces lying on its surface.
    function solid(faces, colour, o) {
      o = o || {};
      var from = middle([].concat.apply([], faces));
      job(turn(from)[2] + (o.lift || 0), function () {
        faces.forEach(function (f) { face(f, from, colour, o.alpha || 1, o.edge !== false); });
        (o.marks || []).forEach(function (m) { face(m[0], from, m[1], 1, false); });
      });
    }
    function box(a, b, colour, o) {
      function p(i, j, k) { return [i ? b[0] : a[0], j ? b[1] : a[1], k ? b[2] : a[2]]; }
      solid([
        [p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0)], [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)],
        [p(0, 0, 0), p(0, 1, 0), p(0, 1, 1), p(0, 0, 1)], [p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)],
        [p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)], [p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)]
      ], colour, o);
    }
    // Round bar starting at a, running along axis 0 (x), 1 (y) or 2 (z).
    function round(a, axis, length, r, colour, o) {
      var n = 18, u = (axis + 1) % 3, v = (axis + 2) % 3, ends = [0, length].map(function (l) {
        var ring = [];
        for (var i = 0; i < n; i++) { var p = a.slice(); p[axis] += l; p[u] += r * Math.cos(i / n * TAU); p[v] += r * Math.sin(i / n * TAU); ring.push(p); }
        return ring;
      }), faces = [ends[0], ends[1]];
      for (var i = 0; i < n; i++) { var j = (i + 1) % n; faces.push([ends[0][i], ends[0][j], ends[1][j], ends[1][i]]); }
      solid(faces, colour, Object.assign({ edge: false }, o));
    }
    function between(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function gap(a, b) { var d = sub(b, a); return Math.sqrt(dot3(d, d)); }
    // Wire through a list of points, cut short so it sorts correctly.
    function wire(pts, colour, width, o) {
      o = o || {};
      for (var i = 1; i < pts.length; i++) {
        var cuts = Math.max(1, Math.ceil(gap(pts[i - 1], pts[i]) / 0.22));
        for (var k = 0; k < cuts; k++) (function (a, b) {
          job(turn(between(a, b, 0.5))[2] + (o.lift || 0), function () {
            var line = [at(a), at(b)];
            path(c, line, o.rim || 'rgba(20,35,43,0.55)', width + 2);
            c.lineCap = 'round';
            path(c, line, colour, width);
            c.lineCap = 'butt';
          });
        })(between(pts[i - 1], pts[i], k / cuts), between(pts[i - 1], pts[i], (k + 1) / cuts));
      }
    }
    // Beads along a wire, moved by shift (world units).
    function beads(pts, shift, colour, r) {
      var total = 0, i, step = 0.36;
      for (i = 1; i < pts.length; i++) total += gap(pts[i - 1], pts[i]);
      for (var s = ((shift % step) + step) % step; s < total; s += step) {
        var left = s;
        for (i = 1; i < pts.length; i++) {
          var l = gap(pts[i - 1], pts[i]);
          if (left <= l) { bead(between(pts[i - 1], pts[i], left / l), colour, r); break; }
          left -= l;
        }
      }
    }
    function bead(p, colour, r) {
      job(turn(p)[2] + 0.12, function () {
        var q = at(p);
        c.beginPath();
        c.arc(q[0], q[1], r, 0, TAU);
        c.fillStyle = colour;
        c.fill();
        c.strokeStyle = '#fff';
        c.lineWidth = 1;
        c.stroke();
      });
    }
    function glow(p, r, rgb, strength) {
      if (strength < 0.02) return;
      job(turn(p)[2] + 0.5, function () {
        var q = at(p), size = r * scale, wash = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], size);
        wash.addColorStop(0, 'rgba(' + rgb + ',' + (0.6 * strength).toFixed(3) + ')');
        wash.addColorStop(1, 'rgba(' + rgb + ',0)');
        c.fillStyle = wash;
        c.beginPath();
        c.arc(q[0], q[1], size, 0, TAU);
        c.fill();
      });
    }
    function bench(colour) {
      var rim = [], shadow = [];
      for (var i = 0; i < 48; i++) {
        var a = i / 48 * TAU, p = [reach * 0.98 * Math.cos(a), 0, reach * 0.98 * Math.sin(a)];
        rim.push(at(p));
        shadow.push(at([p[0], 0, p[2]]).map(function (v, k) { return k === 1 ? v + Math.max(3, scale * 0.07) : v; }));
      }
      area(c, shadow, '#9fb0b8');
      area(c, rim, colour || '#dfe8eb');
      path(c, rim.concat([rim[0]]), '#f8fbfc', 1.5);
    }
    return {
      at: at, scale: scale, box: box, round: round, solid: solid, wire: wire, beads: beads, glow: glow, bench: bench,
      draw: function () { jobs.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (j) { j[1](); }); jobs = []; }
    };
  }
  // A row of named tags with leader lines, kept in left-to-right order so the lines never cross.
  function callouts(c, items, y, x0, x1) {
    var size = 12, gap = 5, total;
    items = items.slice().sort(function (a, b) { return a.p[0] - b.p[0]; });
    do {
      total = items.reduce(function (t, i) { i.w = tagWidth(c, i.text, size); return t + i.w + gap; }, -gap);
      if (total <= x1 - x0) break;
      size -= 0.5;
    } while (size >= 11);
    var edge = x0;
    items.forEach(function (i) { i.x = Math.max(edge, i.p[0] - i.w / 2); edge = i.x + i.w + gap; });
    edge = x1;
    items.slice().reverse().forEach(function (i) { i.x = Math.min(i.x, edge - i.w); edge = i.x - gap; });
    items.forEach(function (i) {
      var from = [clamp(i.p[0], i.x + 6, i.x + i.w - 6), y];
      path(c, [from, i.p], '#fff', 3.5);
      path(c, [from, i.p], i.colour || INK, 1.5, i.behind ? [4, 3] : null);
      c.beginPath();
      c.arc(i.p[0], i.p[1], 3, 0, TAU);
      c.fillStyle = i.behind ? '#fff' : i.colour || INK;
      c.fill();
      if (i.behind) { c.strokeStyle = i.colour || INK; c.lineWidth = 1.5; c.stroke(); }
    });
    items.forEach(function (i) { tag(c, i.text, i.x + i.w / 2, y, { size: size, colour: i.colour, solid: i.solid }); });
  }

  /* ---------- the sums ---------- */
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js
  var NOMINAL = AU.phaseVolts, SITE = AU.sitePhaseVolts, MAINS = AU.hertz, FROM = 20, TO = 100, CLEAN = 10;
  var LOSS = 100; // ohms beside the coil and capacitors in the parallel circuit, the same as on the whiteboard
  function onSite(s) { return s.supply === 'site'; }
  function volts(s) { return onSite(s) ? SITE : NOMINAL; }
  function plain(v, dp) { return String(Number(v.toFixed(dp === undefined ? 2 : dp))); } // no trailing zeros, as on the whiteboard
  function series(supply, ohms, henry, farad, hertz) {
    var xl = TAU * hertz * henry, xc = 1 / (TAU * hertz * farad), z = Math.sqrt(ohms * ohms + (xl - xc) * (xl - xc)), amps = supply / z;
    return { hertz: hertz, xl: xl, xc: xc, z: z, amps: amps, vr: amps * ohms, vl: amps * xl, vc: amps * xc };
  }
  // The same coil and capacitors side by side, with the losses as a third branch. + net is inductive.
  function parallel(supply, henry, farad, hertz) {
    var xl = TAU * hertz * henry, xc = 1 / (TAU * hertz * farad), r = supply / LOSS, l = supply / xl, k = supply / xc, net = l - k, flat = Math.abs(net) < 1e-9, angle = flat ? 0 : Math.atan2(Math.abs(net), r) * 180 / Math.PI;
    return { hertz: hertz, xl: xl, xc: xc, R: r, L: l, C: k, net: flat ? 0 : net, total: flat ? r : Math.hypot(r, net), loop: Math.min(l, k), angle: angle, lead: net > 0 ? -angle : angle, word: flat ? 'in phase' : net > 0 ? 'lagging' : 'leading' };
  }
  function resonance(henry, farad) { return 1 / (TAU * Math.sqrt(henry * farad)); }
  // The tank in the shape the three-branch board uses, so the rig can show it on the same parts as LESSON-AC-05.
  function tankBoard(t, supply, phase, source, flagged) {
    var branches = [['R', 'Losses', LOSS, 0], ['L', 'Coil', t.xl, -90], ['C', 'Capacitors', t.xc, 90]].map(function (b) {
      return { key: b[0], name: b[1], sign: 'I' + b[0], ohms: b[2], lead: b[3], on: true, amps: t[b[0]], now: t[b[0]] * Math.SQRT2 * Math.sin((phase + b[3]) * Math.PI / 180) };
    });
    return Object.assign({}, t, {
      scene: 'parallel', tank: true, source: source, flagged: flagged, supplyVolts: supply, supplyHz: t.hertz, branches: branches, full: { R: t.R, L: t.L, C: t.C, total: t.total }, all: true, any: true, compare: '',
      now: branches[0].now + branches[1].now + branches[2].now
    });
  }
  function model(s) {
    var henry = s.milli / 1000, farad = s.micro / 1e6, fr = resonance(henry, farad), third = CLEAN * s.third / 100, supply = volts(s);
    var hertz = s.freq === 'fr' ? fr : MAINS, sweepHz = FROM + (TO - FROM) * s.phase / 360, bench = series(supply, s.ohms, henry, farad, hertz);
    var source = (onSite(s) ? 'Site example: ' : s.freq === 'fr' ? 'Test supply: ' : '') + supply + ' V, ' + plain(hertz) + ' Hz' + (onSite(s) || s.freq === 'fr' ? '' : ' supply'), flagged = onSite(s) || s.freq === 'fr';
    if (s.scene === 'harmonics' || s.scene === 'bank') { // three actives on the mains, so both voltages are named and a test frequency left from the bench does not apply
      flagged = onSite(s); source = flagged ? 'Site example: ' + supply + '/' + AU.siteLineVolts + ' V, ' + MAINS + ' Hz' : supply + '/' + AU.lineVolts + ' V, ' + MAINS + ' Hz supply';
    }
    function active(n) { var t = (s.phase - 120 * n) * Math.PI / 180; return Math.SQRT2 * (CLEAN * Math.sin(t) + third * Math.sin(3 * t)); }
    var actives = [active(0), active(1), active(2)];
    return {
      supplyVolts: supply, supplyHz: MAINS, fr: fr,
      swept: series(supply, s.ohms, henry, farad, sweepHz),
      mains: series(supply, s.ohms, henry, farad, MAINS),
      peak: series(supply, s.ohms, henry, farad, fr),
      third: third, activeRms: Math.sqrt(CLEAN * CLEAN + third * third), neutralRms: 3 * third,
      scene: { parallel: 'parallel', harmonics: 'neutral', bank: 'bank' }[s.scene] || 'bench', source: source, flagged: flagged, bench: bench,
      sweptTank: parallel(supply, henry, farad, sweepHz), tank: tankBoard(parallel(supply, henry, farad, hertz), supply, s.phase, source, flagged),
      clean: CLEAN, actives: actives, neutral: 3 * Math.SQRT2 * third * Math.sin(3 * s.phase * Math.PI / 180),
      bankOhms: [1, 3, 5].map(function (n) { return { hertz: n * MAINS, xc: 1 / (TAU * n * MAINS * farad) }; }), blown: s.fuse === 'blown'
    };
  }
  function curve(s) {
    var henry = s.milli / 1000, farad = s.micro / 1e6, fr = resonance(henry, farad), out = [], supply = volts(s);
    for (var f = FROM; f <= TO; f += 1) out.push(f);
    for (var k = -8; k <= 8; k++) if (fr + k / 4 > FROM && fr + k / 4 < TO) out.push(fr + k / 4);
    return out.sort(function (a, b) { return a - b; }).map(function (f) { return s.scene === 'parallel' ? parallel(supply, henry, farad, f) : series(supply, s.ohms, henry, farad, f); });
  }
  // How the supply on the bench sits against the tuned frequency.
  function tuning(d) {
    var hertz = d.bench.hertz, off = d.fr - hertz;
    if (Math.abs(off) < 1e-9) return 'At resonance';
    if (Math.abs(off) < 1) return 'At or very near resonance';
    return off > 0 ? 'Resonance is above ' + MAINS + ' Hz' : 'Resonance is below ' + MAINS + ' Hz';
  }
  function balance(x) { return Math.abs(x.xl - x.xc) < 0.5 ? 'nearly equal' : x.xl > x.xc ? 'XL is bigger, so the current lags' : 'XC is bigger, so the current leads'; }
  function high(x, supply) { return x.vl > supply + 1e-9 || x.vc > supply + 1e-9; }

  /* ---------- 2D: frequency sweep, with the two voltages pulling against each other ---------- */
  function ceiling(v) {
    var ten = Math.pow(10, Math.floor(Math.log10(v))), pick = [1, 1.5, 2, 3, 4, 5, 6, 8, 10].filter(function (n) { return n * ten >= v * 0.999; })[0];
    return pick * ten;
  }
  function sweepGraph(c, x, y, w, h, s, d) {
    var tank = s.scene === 'parallel', key = tank ? 'total' : 'amps', at = tank ? d.sweptTank : d.swept, pts = curve(s), most = ceiling(tank ? pts.reduce(function (m, p) { return Math.max(m, p.total); }, 0) : d.peak.amps), left = x + 40, right = x + w - 12, top = y + 42, base = y + h - 24;
    function X(f) { return left + (f - FROM) / (TO - FROM) * (right - left); }
    function Y(a) { return base - a / most * (base - top); }
    panel(c, x, y, w, h);
    label(c, (tank ? 'Parallel: supply current dips' : 'Supply current as frequency changes') + (onSite(s) ? ', ' + SITE + ' V site' : ''), x + 10, y + 13, { align: 'left', weight: 700, max: w - 20 });
    [0, 0.5, 1].forEach(function (n) {
      path(c, [[left, Y(most * n)], [right, Y(most * n)]], n ? GRID : EDGE, n ? 1 : 1.5);
      label(c, fmt(most * n, most * n % 1 ? 1 : 0) + (n === 1 ? ' A' : ''), left - 5, Y(most * n), { size: 12, align: 'right', colour: SOFT, weight: 500 });
    });
    [20, 40, 60, 80, 100].forEach(function (f) {
      path(c, [[X(f), base], [X(f), base + 4]], EDGE, 1.5);
      label(c, f + (f === 100 ? ' Hz' : ''), f === 100 ? right + 8 : X(f), base + 13, { size: 12, align: f === 100 ? 'right' : 'center', colour: SOFT, weight: 500 });
    });
    var line = pts.map(function (p) { return [X(p.hertz), Y(p[key])]; }), now = [X(at.hertz), Y(at[key])];
    var done = pts.filter(function (p) { return p.hertz < at.hertz; }).map(function (p) { return [X(p.hertz), Y(p[key])]; }).concat([now]);
    area(c, [[left, base]].concat(done, [[now[0], base]]), 'rgba(169,75,18,0.14)');
    path(c, line, '#d3a183', 2.5);
    path(c, done, AMPS, 3.5);
    path(c, [[X(d.fr), top - 5], [X(d.fr), base]], FIELD, 1.8, [5, 4]);
    label(c, 'fr = ' + fmt(d.fr, 1) + ' Hz', clamp(X(d.fr), left + 34, right - 34), top - 13, { size: 12, weight: 700, colour: FIELD });
    path(c, [now, [now[0], base]], AMPS, 1.5, [2, 3]);
    c.beginPath();
    c.arc(now[0], now[1], 6, 0, TAU);
    c.fillStyle = AMPS;
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.stroke();
    // Tag sits on the emptier side of the marker.
    var words = fmt(at.hertz, 1) + ' Hz: ' + fmt(at[key], 1) + ' A', wide = tagWidth(c, words, 12), side = now[0] + wide + 14 < right ? 1 : -1;
    tag(c, words, clamp(now[0] + side * (wide / 2 + 12), left + wide / 2 + 2, right - wide / 2), clamp(now[1], top + 10, base - 13), { colour: AMPS });
  }
  function voltBars(c, x, y, w, h, s, d) {
    var SUPPLY = d.supplyVolts, most = curve(s).reduce(function (m, p) { return Math.max(m, p.vl, p.vc); }, SUPPLY), v = d.swept;
    var top = y + 40, bottom = y + h - 20, mid = (top + bottom) / 2, k = (bottom - top) / 2 / most, left = x + 44, col = (w - 50) / 4;
    panel(c, x, y, w, h);
    label(c, 'VL and VC pull opposite ways', x + 10, y + 13, { align: 'left', weight: 700, max: w - 20 });
    [1, -1].forEach(function (up) { path(c, [[left, mid - up * SUPPLY * k], [x + w - 6, mid - up * SUPPLY * k]], WARN, 1.3, [4, 3]); });
    path(c, [[left, mid], [x + w - 6, mid]], EDGE, 1.5);
    label(c, SUPPLY + ' V', left - 4, mid - Math.max(8, SUPPLY * k), { size: 11.5, align: 'right', colour: WARN, weight: 700 });
    label(c, '0', left - 4, mid + 5, { size: 11.5, align: 'right', colour: SOFT });
    [['VL', v.vl, FIELD], ['VC', -v.vc, VOLTS], ['VL − VC', v.vl - v.vc, SOFT], ['VR', v.vr, AMPS]].forEach(function (b, i) {
      var cx = left + col * (i + 0.5), wide = Math.min(38, col * 0.58), tall = Math.abs(b[1]) * k, up = b[1] >= 0 ? 1 : -1;
      c.fillStyle = b[2];
      c.fillRect(cx - wide / 2, up > 0 ? mid - tall : mid, wide, tall);
      label(c, b[0], cx, mid + up * 10, { size: 12, weight: 700, colour: b[2], max: col - 2, halo: true });
      label(c, fmt(i === 2 ? b[1] : Math.abs(b[1])) + ' V', cx, mid - up * (tall + 9), { size: 12, weight: 700, max: col - 2, halo: true });
    });
  }

  // Parallel circuit: coil and capacitor currents pull opposite ways, so the supply carries little more than the losses.
  function ampBars(c, x, y, w, h, t, title) {
    var most = Math.max(t.L, t.C, t.total), top = y + 40, bottom = y + h - 40, mid = (top + bottom) / 2, k = (bottom - top) / 2 / most, left = x + 14, col = (w - 22) / 4;
    panel(c, x, y, w, h);
    label(c, title, x + 10, y + 13, { align: 'left', weight: 700, max: w - 20 });
    path(c, [[left, mid], [x + w - 6, mid]], EDGE, 1.5);
    [['IL', t.L, FIELD], ['IC', -t.C, VOLTS], ['Losses', t.R, SOFT], ['Supply', t.total, AMPS]].forEach(function (b, i) {
      var cx = left + col * (i + 0.5), wide = Math.min(38, col * 0.58), tall = Math.abs(b[1]) * k, up = b[1] >= 0 ? 1 : -1;
      c.fillStyle = b[2]; c.fillRect(cx - wide / 2, up > 0 ? mid - tall : mid, wide, tall);
      label(c, b[0], cx, mid + up * 10, { size: 12, weight: 700, colour: b[2], max: col - 2, halo: true });
      label(c, plain(Math.abs(b[1])) + ' A', cx, mid - up * (tall + 9), { size: 12, weight: 700, max: col - 2, halo: true });
    });
    label(c, 'Low supply amps can hide a high loop current', x + w / 2, y + h - 11, { size: 12, weight: 700, colour: WARN, max: w - 14 });
  }
  /* ---------- 2D: a capacitor bank on supply bars with electronic loads. Only the reactance has numbers: the real currents depend on the site ---------- */
  function oneLine(c, x, y, w, h, s, d) {
    var bar = y + 42, low = y + h - 78, at = [x + w * 0.18, x + w * 0.46, x + w * 0.8], bw = Math.min(82, w * 0.22), hot = d.blown ? '#6d777d' : WARN, fuse = bar + (low - bar) * 0.45;
    panel(c, x, y, w, h);
    label(c, 'Harmonics flow into the bank', x + 10, y + 13, { align: 'left', weight: 700, max: w - 20 });
    path(c, [[x + 12, bar], [x + w - 12, bar]], INK, 5);
    at.forEach(function (px, i) {
      path(c, [[px, bar], [px, i === 2 ? fuse - 17 : low]], INK, 2.5);
      if (i < 2) { rounded(c, px - bw / 2, low, bw, 34, 5); c.fillStyle = i ? '#fff0b8' : '#d7ebfb'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); label(c, i ? 'LEDs' : 'VSD', px, low + 17, { weight: 700 }); }
    });
    path(c, [[at[2], fuse + 17], [at[2], low]], INK, 2.5);
    rounded(c, at[2] - 9, fuse - 17, 18, 34, 4); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    if (d.blown) { path(c, [[at[2], fuse - 15], [at[2], fuse - 6]], hot, 3); path(c, [[at[2], fuse + 6], [at[2], fuse + 15]], hot, 3); } else path(c, [[at[2], fuse - 15], [at[2], fuse + 15]], hot, 3);
    label(c, d.blown ? 'Fuse blown' : 'Fuse', at[2] - 15, fuse, { size: 12, align: 'right', weight: 700, colour: WARN, halo: true });
    path(c, [[at[2] - 26, low], [at[2] + 26, low]], VOLTS, 4); path(c, [[at[2] - 26, low + 10], [at[2] + 26, low + 10]], VOLTS, 4);
    label(c, 'Bank', at[2], low + 25, { size: 12, weight: 700, colour: VOLTS });
    if (!d.blown) at.slice(0, 2).forEach(function (px, i) {
      var q = [], y0 = bar + 13 + i * 9, n;
      for (n = 0; n <= 60; n++) q.push([px + (at[2] - px) * n / 60, y0 + 3.5 * Math.sin((n / 60 * (at[2] - px)) / 4.5 - s.phase * Math.PI / 180 * 5)]);
      path(c, q, i ? '#b57600' : '#1c67c4', 2);
    });
    label(c, d.blown ? 'A bigger fuse hides the cause' : 'Isolate, discharge, prove dead', x + w / 2, y + h - 12, { size: 12.5, weight: 700, colour: WARN, max: w - 14 });
  }
  function ohmBars(c, x, y, w, h, d) {
    var top = y + 42, base = y + h - 42, each = (w - 20) / 3, most = d.bankOhms[0].xc;
    panel(c, x, y, w, h);
    label(c, 'XC falls as frequency rises', x + 10, y + 13, { align: 'left', weight: 700, max: w - 20 });
    path(c, [[x + 10, base], [x + w - 10, base]], EDGE, 1.5);
    d.bankOhms.forEach(function (b, i) {
      var cx = x + 10 + each * (i + 0.5), tall = (base - top) * b.xc / most, wide = Math.min(54, each * 0.55);
      c.fillStyle = VOLTS; c.fillRect(cx - wide / 2, base - tall, wide, tall);
      label(c, plain(b.xc) + ' Ω', cx, base - tall - 9, { size: 12, weight: 700, max: each - 2, halo: true }); label(c, b.hertz + ' Hz', cx, base + 12, { size: 12, weight: 700, colour: SOFT, max: each - 2 });
    });
    label(c, 'At ' + d.bankOhms[2].hertz + ' Hz, XC is only 1/5', x + w / 2, y + h - 11, { size: 12.5, weight: 700, colour: WARN, max: w - 14 });
  }
  /* ---------- 2D: third harmonic, three actives and the neutral ---------- */
  function waves(c, x, y, w, h, s, d) {
    var share = s.third / 100, peak = Math.SQRT2 * CLEAN, left = x + 12, right = x + w - 12, topMost = peak * 1.6, each = (h - 8) / 2;
    function X(a) { return left + a / 360 * (right - left); }
    function active(a, n) { var t = (a - 120 * n) * Math.PI / 180; return peak * (Math.sin(t) + share * Math.sin(3 * t)); }
    function neutral(a) { return active(a, 0) + active(a, 1) + active(a, 2); }
    function trace(f, mid, k, until) { var out = []; for (var a = 0; a <= until; a += 3) out.push([X(a), mid - f(a) * k]); return out; }
    [
      ['Three actives: ' + fmt(d.activeRms, 1) + ' A each, true RMS', topMost],
      ['Neutral: ' + fmt(d.neutralRms, 1) + ' A at ' + 3 * MAINS + ' Hz', topMost * 1.62]
    ].forEach(function (g, row) {
      var t = y + row * (each + 8), mid = t + 24 + (each - 30) / 2, k = (each - 32) / 2 / g[1], a = s.phase;
      panel(c, x, t, w, each);
      label(c, g[0], left, t + 13, { align: 'left', weight: 700, max: w - 24, colour: row ? FIELD : INK });
      path(c, [[left, mid], [right, mid]], EDGE, 1.2);
      if (row) {
        path(c, trace(neutral, mid, k, 360), INK, 4);
        path(c, trace(neutral, mid, k, 360), '#5fb1d6', 2);
      } else {
        [0, 1, 2].forEach(function (n) {
          var f = function (v) { return active(v, n); };
          path(c, trace(f, mid, k, 360), n === 1 ? '#596a73' : ['#c8242f', '', '#1b3a8f'][n], n === 1 ? 4.5 : 2.8);
          if (n === 1) path(c, trace(f, mid, k, 360), '#ffffff', 2.2);
        });
      }
      path(c, [[X(a), t + 26], [X(a), t + each - 6]], 'rgba(22,52,71,0.55)', 1.3, [3, 3]);
      (row ? [neutral] : [0, 1, 2].map(function (n) { return function (v) { return active(v, n); }; })).forEach(function (f, n) {
        c.beginPath();
        c.arc(X(a), mid - f(a) * k, 4.5, 0, TAU);
        c.fillStyle = row ? '#5fb1d6' : ['#c8242f', '#ffffff', '#1b3a8f'][n];
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 1.3;
        c.stroke();
      });
    });
  }
  function draw2(c, w, h, s, d) {
    begin(c, w, h);
    if (s.scene === 'harmonics') { waves(c, 5, 5, w - 10, h - 10, s, d); return; }
    function first(x, y, a, b) { if (s.scene === 'bank') oneLine(c, x, y, a, b, s, d); else sweepGraph(c, x, y, a, b, s, d); }
    function second(x, y, a, b) {
      if (s.scene === 'bank') ohmBars(c, x, y, a, b, d);
      else if (s.scene === 'parallel') ampBars(c, x, y, a, b, d.sweptTank, 'IL and IC pull opposite ways');
      else voltBars(c, x, y, a, b, s, d);
    }
    if (w >= 560) {
      var cut = Math.round(w * 0.6);
      first(6, 6, cut - 10, h - 12);
      second(cut + 2, 6, w - cut - 8, h - 12);
    } else {
      var split = Math.round(h * 0.52);
      first(5, 4, w - 10, split - 8);
      second(5, split, w - 10, h - split - 4);
    }
  }

  /* ---------- 3D: tuning bench ---------- */
  function meters(c, x, y, w, h, d) {
    var SUPPLY = d.supplyVolts, v = d.bench, loud = high(v, SUPPLY), rows = [['Supply', SUPPLY, INK], ['VL coil', v.vl, FIELD], ['VC caps', v.vc, VOLTS], ['VR', v.vr, AMPS]];
    var most = Math.max(SUPPLY * 1.5, v.vl, v.vc), foot = 38, tall = (h - foot - 6) / 4, x0 = x + 62, room = w - 62 - 62;
    panel(c, x, y, w, h);
    rows.forEach(function (r, i) {
      var cy = y + 5 + tall * (i + 0.5), over = i && r[1] > SUPPLY * 1.001 && r[0] !== 'VR', thick = Math.min(18, tall * 0.62);
      label(c, r[0], x + 8, cy, { size: 12, align: 'left', weight: 700, colour: r[2], max: 52 });
      c.fillStyle = '#e8eef1';
      c.fillRect(x0, cy - thick / 2, room, thick);
      c.fillStyle = over ? WARN : r[2];
      c.fillRect(x0, cy - thick / 2, room * r[1] / most, thick);
      label(c, fmt(r[1]) + ' V', x + w - 7, cy, { size: 12, align: 'right', weight: 700, colour: over ? WARN : INK });
    });
    path(c, [[x0 + room * SUPPLY / most, y + 5], [x0 + room * SUPPLY / most, y + h - foot]], INK, 1.3, [3, 3]);
    label(c, tuning(d) + ' (' + (d.bench.hertz === d.fr ? fmt(d.fr, 2) : fmt(d.fr, 1)) + ' Hz)', x + w / 2, y + h - foot + 9, { size: 12, weight: 700, colour: FIELD, max: w - 14 });
    label(c, loud ? 'WARNING: above the supply voltage' : 'VL and VC are not above the supply', x + w / 2, y + h - 11, { size: 12, weight: 700, colour: loud ? WARN : GOOD, max: w - 14 });
  }
  /* ---------- 3D: supply bars, for the shared neutral and for the capacitor bank ---------- */
  function drawBars(c, w, h, s, d) {
    begin(c, w, h);
    var bank = s.scene === 'bank', side = w >= 560, pw = side ? Math.min(300, w * 0.36) : w - 10, ph = side ? Math.min(240, h - 20) : clamp(h * 0.37, 112, 150);
    var sw = side ? w - pw - 14 : w, sh = side ? h : h - ph - 8, k = world(c, 6, 32, sw - 12, sh - 64, 2.15, 1.2, s.angle), zs = [-1.1, -0.72, -0.34], ZN = 1.2, xs = [-0.45, 0.45, 1.35], paint = ['#c8242f', '#f4f6f7', '#1b3a8f'], t = s.phase * Math.PI / 180;
    k.bench();
    k.box([-1.75, 0, -1.2], [-1.4, 0.7, 1.3], '#6f8592');
    zs.forEach(function (z, n) { k.box([-1.4, 0.3, z - 0.05], [1.5, 0.38, z + 0.05], paint[n]); });
    k.box([-1.4, 0.3, ZN - 0.05], [1.5, 0.38, ZN + 0.05], '#5fb1d6');
    xs.forEach(function (x, n) {
      var wire = [[x, 0.38, zs[n]], [x, 0.62, zs[n] + 0.1], [x, 0.62, 0], [x, 0.4, 0.18]], shift = -(Math.cos(t - n * TAU / 3) + s.third / 300 * Math.cos(3 * t)) * 0.15;
      k.wire(wire, paint[n], 3);
      if (!bank) {
        k.box([x - 0.3, 0, 0.2], [x + 0.3, 0.45, 0.8], '#8d9ba3'); k.wire([[x, 0.35, 0.8], [x, 0.38, ZN]], '#5fb1d6', 3); k.beads(wire, shift, '#ffcf5a', 3.2); k.beads([[-1.35, 0.4, zs[n]], [x, 0.4, zs[n]]], shift, '#ffcf5a', 3.2);
      }
    });
    if (!bank) k.beads([[xs[2], 0.4, ZN], [-1.35, 0.4, ZN]], -s.third / 100 * Math.cos(3 * t) * 0.15, '#ffcf5a', 3.4);
    else {
      k.box([-0.95, 0, 0.2], [-0.1, 0.75, 0.75], '#4f7ea6'); k.box([0.1, 0, 0.2], [0.65, 0.4, 0.75], '#e0bf4d');
      [0.95, 1.2, 1.45].forEach(function (x, n) {
        k.box([x - 0.07, 0.32, -0.02], [x + 0.07, 0.46, 0.34], d.blown ? '#5b6166' : '#f1ece0'); k.round([x, 0, 0.62], 1, 0.6, 0.12, '#7a5fc0'); k.wire([[x, 0.4, 0.34], [x, 0.62, 0.62]], '#a65a28', 2.5);
        if (!d.blown) k.beads([[-0.5, 0.4, zs[n]], [x, 0.4, zs[n]]], -Math.cos(5 * t) * 0.08, '#ffcf5a', 3.2);
      });
    }
    k.draw();
    if (bank) callouts(c, [{ text: 'VSD', p: k.at([-0.5, 0.75, 0.45]), colour: FIELD }, { text: 'LEDs', p: k.at([0.38, 0.4, 0.45]), colour: INK }, { text: d.blown ? 'Fuses blown' : 'Fuses', p: k.at([1.2, 0.46, 0.15]), colour: WARN, solid: d.blown }, { text: 'Bank', p: k.at([1.45, 0.6, 0.62]), colour: VOLTS }], 15, 4, sw - 4);
    else {
      callouts(c, [0, 1, 2].map(function (n) { return { text: 'L' + (n + 1) + ' ' + plain(d.activeRms) + ' A', p: k.at([-1 + n * 0.3, 0.38, zs[n]]), colour: ['#a3222c', INK, '#1b3a8f'][n] }; }), 15, 4, sw - 4);
      callouts(c, [{ text: 'Neutral ' + plain(d.neutralRms) + ' A at ' + 3 * MAINS + ' Hz', p: k.at([-0.9, 0.38, ZN]), colour: FIELD, solid: true }], sh - 14, 4, sw - 4);
    }
    var x = side ? w - pw - 6 : 5, y = side ? (h - ph) / 2 : h - ph - 4;
    if (bank) { ohmBars(c, x, y, pw, ph, d); return; }
    panel(c, x, y, pw, ph);
    [[CLEAN + ' A clean + ' + plain(d.third) + ' A of 3rd harmonic', INK], ['Each active ' + plain(d.activeRms) + ' A true RMS', INK], ['Neutral 3 × ' + plain(d.third) + ' = ' + plain(d.neutralRms) + ' A', FIELD], ['The ' + MAINS + ' Hz parts cancel. The 3rds add.', SOFT]].forEach(function (r, i) { label(c, r[0], x + pw / 2, y + ph * (i + 0.5) / 4, { size: 13, weight: 700, colour: r[1], max: pw - 14 }); });
  }
  function draw3(c, w, h, s, d) {
    if (s.scene === 'harmonics' || s.scene === 'bank') { drawBars(c, w, h, s, d); return; }
    begin(c, w, h);
    var tank = s.scene === 'parallel', SUPPLY = d.supplyVolts, side = w >= 560, pw = side ? Math.min(300, w * 0.36) : w - 10, ph = side ? Math.min(240, h - 20) : clamp(h * 0.37, 112, 150);
    var sw = side ? w - pw - 14 : w, sh = side ? h : h - ph - 8, k = world(c, 6, 32, sw - 12, sh - 64, 2.15, 1.3, s.angle);
    var a = s.phase * Math.PI / 180, flow = tank ? -Math.cos(a) : Math.sin(a), store = tank ? Math.sin(a) : Math.cos(a), size = tank ? 1 : d.bench.amps / (SUPPLY / 2), beat = -0.17 * Math.cos(a) * (0.35 + 0.65 * Math.min(1, size));
    var coil = { x: -1.45, end: 0.45, y: 0.74, z: -0.72, r: 0.42 }, turns = 11, pull = 1.35 * (1 - (s.milli - 60) / 140), cans = s.micro / 25, i;
    k.bench();

    // Supply box and resistor on the left.
    k.box([-1.75, 0, 0.45], [-1.05, 0.62, 1.1], '#6f8592', { marks: [[[[-1.62, 0.2, 1.1], [-1.18, 0.2, 1.1], [-1.18, 0.48, 1.1], [-1.62, 0.48, 1.1]], '#d9f0dc']] });
    k.round([-1.6, 0.2, -0.38], 2, 0.6, 0.12, '#c99a63');
    [-0.24, -0.05, 0.1].forEach(function (z, n) { k.round([-1.6, 0.2, z], 2, 0.06, 0.128, ['#8b3a20', '#2b2b2b', '#c9a227'][n], { lift: 0.06 }); });

    // Coil stands, core and winding. Core further in means more inductance.
    [coil.x + 0.08, coil.end - 0.08].forEach(function (x) { k.box([x - 0.04, 0, coil.z - 0.3], [x + 0.04, 0.3, coil.z + 0.3], '#b9956a'); });
    for (i = 0; i < 9; i++) k.round([-1.5 + pull + i * 0.222, coil.y, coil.z], 0, 0.222, 0.26, i % 2 ? '#8d9ba3' : '#97a5ad');
    var turn = [];
    for (i = 0; i <= turns * 16; i++) turn.push([coil.x + (coil.end - coil.x) * i / (turns * 16), coil.y - coil.r * Math.cos(i / 16 * TAU), coil.z - coil.r * Math.sin(i / 16 * TAU)]);
    k.wire(turn, '#c8713a', Math.max(2.2, k.scale * 0.06), { rim: 'rgba(90,40,10,0.7)' });
    k.glow([-0.5, coil.y, coil.z], 1.05, '10,140,170', Math.abs(flow) * Math.min(1, size + 0.15));

    // Capacitor bank: eight places of 25 microfarads each.
    k.box([0.02, 0, 0.32], [1.62, 0.1, 1.24], '#50636e', { lift: -1.2 });
    for (i = 0; i < 8; i++) {
      var cx = 0.23 + (i % 4) * 0.39, cz = i < 4 ? 0.55 : 1.0;
      if (i < cans) {
        k.round([cx, 0.1, cz], 1, 0.6, 0.155, '#7a5fc0');
        k.round([cx, 0.7, cz], 1, 0.05, 0.05, '#d9dde0', { lift: 0.1 });
      } else k.round([cx, 0.1, cz], 1, 0.02, 0.155, '#8fa0aa', { lift: -0.4 });
    }
    k.glow([0.8, 0.5, 0.78], 1, '120,80,220', Math.abs(store) * Math.min(1, size + 0.15));

    var ways = [
      [[-1.6, 0.2, 0.45], [-1.6, 0.2, 0.22]],
      [[-1.6, 0.2, -0.38], [-1.6, 0.2, coil.z], [coil.x, coil.y - coil.r, coil.z]],
      [[coil.end, coil.y - coil.r, coil.z], [coil.end, 0.05, -0.1], [0.45, 0.05, 0.32]],
      [[0.02, 0.05, 0.9], [-1.05, 0.05, 0.9]]
    ];
    // Side by side: each part joins the active at one end and the neutral at the other. Movement follows each part's own amps.
    if (tank) {
      var most = Math.max(d.tank.L, d.tank.C, d.tank.R), slip = function (amps, lead) { return -Math.cos(a + lead * Math.PI / 180) * 0.17 * amps / most; }, L = d.tank.L, C = d.tank.C;
      ways = [
        [[-1.6, 0.2, 0.45], [-1.6, 0.2, 0.22]], [[-1.6, 0.2, 0.22], [-1.72, 0.1, -0.3], [-1.5, 0.25, -0.6], [coil.x, coil.y - coil.r, coil.z]], [[-1.6, 0.2, 0.22], [-0.6, 0.05, 0.1], [0.3, 0.05, 0.32]],
        [[coil.end, coil.y - coil.r, coil.z], [0.75, 0.05, -0.2], [1.75, 0.05, 0.1], [1.75, 0.05, 1.32], [0.9, 0.05, 1.32]], [[0.9, 0.05, 1.32], [-0.6, 0.05, 1.32], [-1.05, 0.05, 0.9]], [[-1.6, 0.2, -0.38], [-1.2, 0.05, -0.2], [-0.85, 0.05, 0.6], [-1.05, 0.05, 0.9]]
      ];
      var slips = [slip(d.tank.total, d.tank.lead), slip(L, -90), slip(C, 90), slip(L, -90), slip(Math.abs(d.tank.net), d.tank.net > 0 ? -90 : 90), slip(d.tank.R, 0)];
      ways.forEach(function (p, n) { k.wire(p, n > 2 ? '#5fb1d6' : '#c62f38', 3); k.beads(p, slips[n], '#ffcf5a', 3.4); });
    } else ways.forEach(function (p, n) { k.wire(p, n === 3 ? '#5fb1d6' : '#c62f38', 3); k.beads(p, beat, '#ffcf5a', 3.4); });
    k.draw();

    // Is this point covered by the coil? Compare it with the nearest spot on the coil's centre line.
    function behind(p) {
      var q = k.at(p), m = k.at([coil.x, coil.y, coil.z]), n = k.at([coil.end, coil.y, coil.z]), dx = n[0] - m[0], dy = n[1] - m[1];
      var t = clamp(((q[0] - m[0]) * dx + (q[1] - m[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return q[2] < m[2] + (n[2] - m[2]) * t && Math.hypot(q[0] - m[0] - dx * t, q[1] - m[1] - dy * t) < coil.r * k.scale * 1.3;
    }
    var canTop = [0.23, 0.72, 0.55], boxTop = [-1.4, 0.62, 0.78];
    var hotL = !tank && d.bench.vl > SUPPLY, hotC = !tank && d.bench.vc > SUPPLY;
    callouts(c, [
      { text: tank ? 'Coil ' + plain(d.tank.L) + ' A' : (hotL ? '! ' : '') + 'Coil ' + fmt(d.bench.vl) + ' V', p: k.at([-0.7, coil.y + coil.r, coil.z]), colour: hotL ? WARN : FIELD, solid: hotL },
      { text: 'L = ' + s.milli + ' mH', p: k.at([0.38 + pull * 0.9, coil.y + 0.2, coil.z]), colour: SOFT }
    ], 15, 4, sw - 4);
    callouts(c, [
      { text: d.flagged ? d.source : SUPPLY + ' V, ' + MAINS + ' Hz', p: k.at(boxTop), behind: behind(boxTop), colour: INK },
      { text: tank ? 'Caps ' + plain(d.tank.C) + ' A' : (hotC ? '! ' : '') + 'Caps ' + fmt(d.bench.vc) + ' V', p: k.at(canTop), behind: behind(canTop), colour: hotC ? WARN : VOLTS, solid: hotC }
    ], sh - 14, 4, sw - 4);
    if (tank) ampBars(c, side ? w - pw - 6 : 5, side ? (h - ph) / 2 : h - ph - 4, pw, ph, d.tank, 'Loop ' + plain(d.tank.loop) + ' A, supply ' + plain(d.tank.total) + ' A');
    else if (side) meters(c, w - pw - 6, (h - ph) / 2, pw, ph, d);
    else meters(c, 5, h - ph - 4, pw, ph, d);
  }

  /* ---------- words ---------- */
  function tankRows(t) { return [['Frequency', plain(t.hertz) + ' Hz'], ['Supply current', plain(t.total) + ' A'], ['Loop current', plain(t.loop) + ' A'], ['Coil IL', plain(t.L) + ' A'], ['Capacitors IC', plain(t.C) + ' A'], ['Losses, ' + LOSS + ' Ω', plain(t.R) + ' A']]; }
  function harmonicRows(d) { return [['Clean current', '10.0 A at ' + MAINS + ' Hz'], ['3rd harmonic', fmt(d.third, 1) + ' A at ' + 3 * MAINS + ' Hz'], ['Each active', plain(d.activeRms) + ' A true RMS'], ['Neutral', fmt(d.neutralRms, 1) + ' A at ' + 3 * MAINS + ' Hz']]; }
  function bankRows(d) { return d.bankOhms.map(function (b) { return ['XC at ' + b.hertz + ' Hz', plain(b.xc) + ' Ω']; }).concat([['Fuses', d.blown ? 'Blown' : 'Whole']]); }
  function tellHarmonics(d) { return 'Three active currents each carry 10 amps at ' + MAINS + ' hertz plus ' + fmt(d.third, 1) + ' amps of third harmonic, ' + plain(d.activeRms) + ' amps true RMS. The ' + MAINS + ' hertz parts cancel in the neutral. The third harmonic parts add, so the neutral carries ' + fmt(d.neutralRms, 1) + ' amps at ' + 3 * MAINS + ' hertz.'; }
  function tellBank(d) { return 'A variable speed drive and LED lights share supply bars with a fused capacitor bank. XC is ' + plain(d.bankOhms[0].xc) + ' ohms at ' + MAINS + ' hertz and only one fifth of that, ' + plain(d.bankOhms[2].xc) + ' ohms, at ' + d.bankOhms[2].hertz + ' hertz, so harmonic current flows easily into the bank. ' + (d.blown ? 'The fuses have blown. A bigger fuse hides the cause.' : 'The fuses are whole.') + ' Isolate, discharge and prove dead before work.'; }
  function tellTank(t, supply) { return 'Coil, capacitors and ' + LOSS + ' ohms of losses side by side on ' + supply + ' volts at ' + plain(t.hertz) + ' hertz. The coil carries ' + plain(t.L) + ' amps and the capacitors ' + plain(t.C) + ' amps, pulling opposite ways, so ' + plain(t.loop) + ' amps goes round the loop while the supply gives ' + plain(t.total) + ' amps.'; }
  function readSweep(s, d) {
    if (s.scene === 'harmonics') return harmonicRows(d);
    if (s.scene === 'bank') return bankRows(d);
    if (s.scene === 'parallel') return tankRows(d.sweptTank);
    var v = d.swept;
    return [['Frequency', fmt(v.hertz, 1) + ' Hz'], ['Current', fmt(v.amps, 1) + ' A'], ['XL', fmt(v.xl, 1) + ' Ω'], ['XC', fmt(v.xc, 1) + ' Ω'], ['VL', fmt(v.vl) + ' V'], ['VC', fmt(v.vc) + ' V']];
  }
  function describeSweep(s, d) {
    if (s.scene === 'harmonics') return tellHarmonics(d);
    if (s.scene === 'bank') return tellBank(d);
    if (s.scene === 'parallel') return tellTank(d.sweptTank, d.supplyVolts) + ' The supply current is lowest at ' + fmt(d.fr, 1) + ' hertz.';
    var v = d.swept;
    return 'At ' + fmt(v.hertz, 1) + ' hertz the current is ' + fmt(v.amps, 1) + ' amps. VL is ' + fmt(v.vl) + ' volts and VC is ' + fmt(v.vc) + ' volts, pulling in opposite directions. XL is ' + fmt(v.xl, 1) + ' ohms and XC is ' + fmt(v.xc, 1) + ' ohms: ' + balance(v) + '. Resonance is at ' + fmt(d.fr, 1) + ' hertz.';
  }
  function readBench(s, d) {
    if (s.scene === 'parallel') return tankRows(d.tank);
    if (s.scene === 'harmonics') return harmonicRows(d);
    if (s.scene === 'bank') return bankRows(d);
    var v = d.bench, dp = s.freq === 'fr' ? 2 : 1; // the board works fr to two places
    return [['Resonance fr', fmt(d.fr, dp) + ' Hz'], ['Current', fmt(v.amps, 1) + ' A'], ['XL', fmt(v.xl, dp) + ' Ω'], ['XC', fmt(v.xc, dp) + ' Ω'], ['VL', fmt(v.vl) + ' V'], ['VC', fmt(v.vc) + ' V']];
  }
  function describeBench(s, d) {
    var v = d.bench, dp = s.freq === 'fr' ? 2 : 1;
    if (s.scene === 'parallel') return (d.flagged ? d.source + '. ' : '') + tellTank(d.tank, d.supplyVolts);
    if (s.scene === 'harmonics') return tellHarmonics(d);
    if (s.scene === 'bank') return tellBank(d);
    return (onSite(s) ? 'Site example. ' : '') + 'Bench on ' + d.supplyVolts + ' volts, ' + plain(v.hertz) + ' hertz. The core sets ' + s.milli + ' millihenries and ' + s.micro / 25 + ' capacitor units give ' + s.micro + ' microfarads. ' + tuning(d) + ', at ' + fmt(d.fr, dp) + ' hertz. The current is ' + fmt(v.amps, 1) + ' amps. The coil has ' + fmt(v.vl) + ' volts across it and the capacitors have ' + fmt(v.vc) + ' volts. ' + (high(v, d.supplyVolts) ? 'Warning: component voltage is above the supply voltage.' : 'Neither is above the supply voltage.');
  }
  function seriesScene(s) { return s.part === 'calc' || s.scene === 'sweep'; } // R belongs to the series circuit. The parallel one has its own fixed losses
  function tuned(s) { return seriesScene(s) || s.scene === 'parallel'; }
  function hasCans(s) { return tuned(s) || s.scene === 'bank'; }

  ECD.lab({
    id: 'ac-06',
    outcome: 'The apprentice can state the condition for resonance (XL = XC), calculate resonant frequency, and explain why series resonance can cause high voltages and why harmonics matter.',
    term: 'Resonance is the frequency where XL and XC are equal and cancel. Harmonics are extra high-frequency ripples on the 50 Hz supply.',
    topic: 'AC circuits',
    mapping: 'UEEEL0020 Element 2, PC 2.4. Knowledge: harmonics and resonance effect in a.c. systems, with the dangers, sources, problems, reduction and test equipment.',
    notes: [
      { title: 'What resonance does', body: ['XL rises with frequency. XC falls. At one frequency they match, so XL = XC.', 'In a series circuit they cancel. Only R is left to hold the current back, so the current peaks. That big current then sets up very high voltages across the coil and the capacitor.', 'In a parallel circuit at resonance the coil and capacitor swap current between themselves. The supply current drops to its lowest, but the current inside the loop can be high.'] },
      { title: 'Danger', body: ['The coil and capacitor can each sit far above the supply voltage. That can break down insulation, damage components and give a serious shock. The high current can overheat parts too.', 'A capacitor can stay charged after switch-off. It must discharge through its rated bleed resistor, or be discharged with a rated discharge tool, and then be proved dead before anyone touches it.'] },
      { title: 'Harmonics: where they come from', body: ['Variable speed drives (VSDs), LED drivers, computers and other electronics take current in gulps, not a smooth wave. The extra ripples run at whole multiples of 50 Hz. The 3rd is 150 Hz and the 5th is 250 Hz.', 'The 3rd, 9th and 15th are called triplen harmonics. In a three-phase four-wire supply they add up in the neutral when the 50 Hz parts cancel.'] },
      { title: 'Harmonics: trouble and fixes', body: ['They can overheat cables, neutrals, motors and transformers, and cause nuisance tripping.', 'Common ways to reduce them are line reactors, harmonic filters, low-harmonic drives and keeping heavy electronic loads on their own circuits. The neutral has to suit the current it really carries.', 'A true-RMS clamp meter reads a distorted current properly. An average-reading meter can read low. A power quality analyser shows each harmonic.'] },
      { title: 'On the job', body: ['A site has a power factor correction capacitor bank. VSDs and LED lighting are added later. Capacitors take harmonic current easily, and the bank can resonate with the supply. The bank overloads and blows its fuses. Fitting bigger fuses hides the cause.'] },
      { title: 'Trade habit', body: ['Follow the site WHS steps, isolate, lock and tag, and prove dead before working on the circuit. Record the readings and what was found.', 'For harmonic current limits, check AS/NZS IEC 61000.3.2:2023. Check the international IEC edition separately.'] },
      { title: 'Voltage and standards', body: [AU.note, 'The live views start on ' + AU.phaseVolts + ' V, ' + AU.hertz + ' Hz. The worked example is labelled 240 V. Use these figures for practice. They do not set limits for a real installation.', AU.standard, AU.otherStandard] }
    ],
    state: { scene: 'sweep', supply: 'nominal', freq: 'mains', ohms: 4, milli: 100, micro: 100, third: 30, fuse: 'whole' },
    controls: [
      { key: 'scene', label: 'Show', options: [['sweep', 'Series resonance'], ['parallel', 'Parallel resonance'], ['harmonics', 'Harmonics'], ['bank', 'Capacitor bank']], parts: ['teach', 'rig'] },
      { key: 'supply', label: 'Supply', options: [['nominal', NOMINAL + ' V nominal'], ['site', SITE + ' V site example']], show: tuned },
      { key: 'freq', label: 'Supply frequency', options: [['mains', MAINS + ' Hz mains'], ['fr', 'Test supply at fr']], parts: ['rig'], show: tuned },
      { key: 'ohms', label: 'Resistance R', min: 2, max: 20, step: 1, unit: 'Ω', show: seriesScene },
      { key: 'milli', label: 'Inductance L (core in = more)', min: 60, max: 200, step: 10, unit: 'mH', show: tuned },
      { key: 'micro', label: 'Capacitance C (25 µF a unit)', min: 50, max: 200, step: 25, unit: 'µF', show: hasCans },
      { key: 'third', label: '3rd harmonic in each active', min: 0, max: 60, step: 5, unit: '%', parts: ['teach', 'rig'], show: function (s) { return s.scene === 'harmonics'; } },
      { key: 'fuse', label: 'Bank fuses', options: [['whole', 'Whole'], ['blown', 'Blown']], parts: ['teach', 'rig'], show: function (s) { return s.scene === 'bank'; } }
    ],
    model: model,
    speed: 30,
    step: 15,
    teach: {
      lead: 'Sweep the frequency from 20 Hz to 100 Hz. In series the current climbs to a sharp peak where XL = XC. In parallel the supply current dips there instead.',
      caption: 'The dashed teal line marks the resonant frequency fr. In series, VL and VC rise together but point opposite ways, and the red dashes mark the supply voltage. In Harmonics, the actives are red, white and dark blue and the neutral is light blue. The capacitor bank is one line drawn for all phases.',
      hint: 'Step moves the frequency about 3.3 Hz at a time. In series, raise R and the peak gets lower and wider. Choose Harmonics to see the neutral fill up.',
      draw: draw2, read: readSweep, describe: describeSweep
    },
    rig: {
      title: 'Tune the circuit',
      lead: 'Change the coil or the capacitors until the circuit reaches resonance. Series puts high volts on the parts. Parallel hides a high loop current. Harmonics load the neutral and the capacitor bank.',
      caption: 'Core further in means more inductance. More cans mean more capacitance. A red label with ! means that part is above the supply voltage. Light blue is the neutral. Teal glow is energy in the coil and purple glow is energy in the capacitors. Moving charge is slowed right down.',
      hint: 'In series, start at 100 mH and 100 µF, then move one slider away and back. Turn the view with the rig buttons or a swipe. Simplified model with fixed R and no core losses.',
      studio: { make: 'createCircuit', cutaway: false },
      draw: draw3, read: readBench, describe: describeBench
    },
    calc: {
      title: 'Find the resonant frequency, then the voltages',
      intro: 'Worked example: a series circuit has R = 4 Ω, L = 0.1 H and C = 100 µF on a 240 V site supply. Find where it resonates and what happens there, then compare it with exactly 50 Hz.',
      basis: 'Illustrative example only, at the 240 V still very standard on site. The live results start on the ' + NOMINAL + ' V nominal supply, so they are a little lower. Choose the site example to match the steps. Not a safety limit.',
      steps: [
        { title: 'Write the resonance formula', math: 'fr = 1 ÷ (2π × √(L × C))', say: 'This is the frequency where XL = XC. L is in henries and C is in farads.' },
        { title: 'Multiply L and C', math: 'L × C = 0.1 × 0.0001 = 0.00001', say: '100 µF is 0.0001 F.' },
        { title: 'Take the square root, then multiply by 2π', math: '√0.00001 = 0.003162, and 2π × 0.003162 = 0.01987', say: 'Keep four figures so the answer stays accurate.' },
        { title: 'Find fr', math: 'fr = 1 ÷ 0.01987 = 50.33 Hz', say: 'That is very close to the 50 Hz supply.', answer: true },
        { title: 'Reactances at 50.33 Hz', math: 'XL = 2π × 50.33 × 0.1 = 31.62 Ω, and XC = 31.62 Ω', say: 'They are equal, so they cancel. The impedance is just R: Z = 4 Ω.' },
        { title: 'Current at resonance', math: 'I = V ÷ Z = 240 ÷ 4 = 60 A', say: 'Only the 4 Ω resistance is holding the current back.', answer: true },
        { title: 'Voltage across the coil and the capacitor', math: 'VL = VC = 60 × 31.62 = 1897 V', say: 'Each one is nearly eight times the 240 V supply.', answer: true },
        { title: 'Now at exactly 50 Hz: impedance', math: 'XL = 31.42 Ω, XC = 31.83 Ω, Z = √(4² + 0.41²) = 4.02 Ω', say: 'Just off resonance, a small 0.41 Ω difference is left over.' },
        { title: 'Current and voltages at exactly 50 Hz', math: 'I = 240 ÷ 4.02 = 59.7 A, VL = 1875 V, VC = 1900 V', say: 'A little off resonance is still dangerous.', answer: true }
      ],
      sum: function (s, d) { return 'fr = 1 ÷ (2π × √(' + fmt(s.milli / 1000, 2) + ' × ' + (s.micro / 1e6).toFixed(6) + ')) = ' + fmt(d.fr, 2) + ' Hz'; },
      status: function (s, d) {
        var p = d.peak, m = d.mains;
        return (onSite(s) ? 'Site example supply ' + SITE + ' V, not the ' + NOMINAL + ' V nominal supply. At ' : 'Live supply ' + NOMINAL + ' V. The worked example uses 240 V. At ') + fmt(d.fr, 1) + ' Hz: Z = ' + s.ohms + ' Ω, I = ' + fmt(p.amps, 1) + ' A, VL = VC = ' + fmt(p.vl) + ' V. At ' + MAINS + ' Hz: Z = ' + fmt(m.z, 2) + ' Ω, I = ' + fmt(m.amps, 1) + ' A, VL = ' + fmt(m.vl) + ' V, VC = ' + fmt(m.vc) + ' V.';
      }
    },
    check: [
      { prompt: 'What is the relationship between XL and XC at resonance in a series circuit?', options: [['more', 'XL is much bigger than XC'], ['same', 'XL = XC, so they cancel and the impedance equals R'], ['none', 'XL and XC are both zero']], answer: 'same',
        right: 'Correct. XL = XC, so they cancel and the impedance equals R.',
        wrong: { more: 'Not quite. If XL is bigger, the circuit is above resonance and the current lags. At resonance XL = XC, so the impedance equals R.', none: 'Not quite. Both still have ohms. They are equal and opposite, so they cancel and the impedance equals R.' } },
      { prompt: 'Which one is a danger of series resonance?', options: [['low', 'The current falls to nearly zero'], ['volts', 'Very high voltages across the inductor and capacitor, far above the supply'], ['freq', 'The supply frequency climbs out of control']], answer: 'volts',
        right: 'Correct. Very high voltages appear across the inductor and capacitor, far above the supply. They can break down insulation or damage components. The current is high as well.',
        wrong: { low: 'Not quite. In a series circuit the current peaks at resonance. That high current sets up very high voltages across the inductor and capacitor, which can break down insulation or damage components.', freq: 'Not quite. The supply sets the frequency. The danger is very high voltage across the inductor and capacitor, which can break down insulation or damage components, along with high current.' } },
      { prompt: 'Find the resonant frequency fr for L = 0.2 H and C = 50 µF. Answer in hertz.', fields: [{ label: 'Resonant frequency', value: 50.329, unit: 'Hz', aliases: ['hertz'] }],
        right: 'Correct. fr = 1 ÷ (2π × √(0.2 × 0.00005)) = 50.3 Hz.',
        wrong: 'Not quite. Change 50 µF to 0.00005 F. L × C = 0.00001 and its square root is 0.003162. fr = 1 ÷ (2π × 0.003162) = 50.3 Hz.' }
    ]
  });
})();
