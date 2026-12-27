/* ENG-EMT-001 · labs/mch-03.js · LESSON-MCH-03 · Wound-rotor induction motors
   Self-contained: maths, words, 2D view and 3D view. Native Canvas, no dependencies. */
(function () {
  'use strict';
  var TAU = Math.PI * 2, RAD = Math.PI / 180;
  var INK = '#163447', SOFT = '#4c5d66', TEAL = '#0a6a80', COPPER = '#a94b12', GOLD = '#e08a00', GREEN = '#1c6b3c', RED = '#a3222c';

  // ---- Drawing helpers, native Canvas only ----
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fix(v, n) { var t = (Math.abs(v) < 1e-9 ? 0 : v).toFixed(n); return n ? t.replace(/\.?0+$/, '') : t; }
  function font(size, bold) { return (bold ? '700 ' : '500 ') + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'; }
  // Text shrinks to stay inside maxWidth, down to 10 px.
  function txt(c, t, x, y, size, colour, align, bold, maxWidth) {
    c.save();
    c.font = font(size, bold);
    if (maxWidth) while (size > 10 && c.measureText(t).width > maxWidth) c.font = font(size -= 0.5, bold);
    c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(255,255,255,0.92)'; c.lineWidth = 3.5; c.strokeText(t, x, y);
    c.fillStyle = colour || INK; c.fillText(t, x, y);
    c.restore();
  }
  function path(c, pts, colour, width, dash) {
    c.save(); c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = colour; c.lineWidth = width;
    if (dash) { c.lineCap = 'butt'; c.setLineDash(dash); }
    c.stroke(); c.restore();
  }
  function shape(c, pts, fill, stroke, width) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width || 1; c.lineJoin = 'round'; c.stroke(); }
  }
  function disc(c, x, y, r, fill, stroke, width) {
    c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width || 1; c.stroke(); }
  }
  function card(c, x, y, w, h, fill, stroke) {
    var r = Math.min(8, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    c.fillStyle = fill; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.2; c.stroke(); }
  }
  // ---- Small solid modeller. x runs along the shaft towards the drive end. y is down.
  // Angles are degrees around the shaft from the top, clockwise seen from the drive end. ----
  function solid(c, g, ox, oy, k, yaw) {
    var cy = Math.cos(yaw * RAD), sy = Math.sin(yaw * RAD), jobs = [];
    var o = g.project(0, 0, 0)[2], unit = Math.hypot(g.project(k, 0, 0)[2] - o, g.project(0, k, 0)[2] - o, g.project(0, 0, k)[2] - o) || 1;
    var K = {};
    function at(p) {
      var q = g.project((p[0] * cy + p[2] * sy) * k, p[1] * k, (p[2] * cy - p[0] * sy) * k);
      return [ox + q[0], oy + q[1], q[2]];
    }
    function pol(x, r, a) { return [x, -r * Math.cos(a * RAD), -r * Math.sin(a * RAD)]; }
    function mid(pts) {
      var m = [0, 0, 0];
      pts.forEach(function (p) { m[0] += p[0]; m[1] += p[1]; m[2] += p[2]; });
      return m.map(function (v) { return v / pts.length; });
    }
    function tint(rgb, n) {
      var l = 0.62 + 0.46 * Math.max(0, 0.42 * n[0] - 0.72 * n[1] + 0.55 * n[2]);
      return 'rgb(' + rgb.map(function (v) { return Math.round(clamp(v * l, 0, 255)); }).join(',') + ')';
    }
    function job(depth, bias, f) { jobs.push([depth + (bias || 0) * unit, jobs.length, f]); }
    function face(pts, n, rgb, o2) {
      o2 = o2 || {};
      var m = mid(pts), a = at(m), b = at([m[0] + n[0] * 0.05, m[1] + n[1] * 0.05, m[2] + n[2] * 0.05]);
      if (b[2] <= a[2]) return;
      var col = tint(rgb, n), q = pts.map(at);
      job(a[2], o2.bias, function () {
        c.save(); c.globalAlpha = o2.alpha || 1;
        shape(c, q, col, o2.edge || (o2.alpha ? null : col), o2.edge ? 1.1 : 0.7);
        c.restore();
      });
    }
    K.at = at; K.pol = pol; K.face = face;
    // Curved wall between two angles. r2 lets it taper.
    K.tube = function (x0, x1, r, a0, a1, rgb, o2) {
      o2 = o2 || {};
      var n = o2.n || Math.max(1, Math.round((a1 - a0) / 15)), seg = o2.seg || 1, r2 = o2.r2 == null ? r : o2.r2, s = o2.inside ? -1 : 1;
      for (var j = 0; j < seg; j++) for (var i = 0; i < n; i++) {
        var a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, xa = x0 + (x1 - x0) * j / seg, xb = x0 + (x1 - x0) * (j + 1) / seg;
        var ra = r + (r2 - r) * j / seg, rb = r + (r2 - r) * (j + 1) / seg, u = pol(0, s, (a + b) / 2), t = (r - r2) / Math.max(0.01, x1 - x0) * s;
        var len = Math.hypot(1, t);
        face([pol(xa, ra, a), pol(xb, rb, a), pol(xb, rb, b), pol(xa, ra, b)], [t / len, u[1] / len, u[2] / len], rgb, o2);
      }
    };
    // Flat ring or disc across the shaft. way is 1 for the drive end side.
    K.ring = function (x, r0, r1, a0, a1, way, rgb, o2) {
      var n = Math.max(1, Math.round((a1 - a0) / 15));
      for (var i = 0; i < n; i++) {
        var a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n;
        face(r0 ? [pol(x, r0, a), pol(x, r1, a), pol(x, r1, b), pol(x, r0, b)] : [[x, 0, 0], pol(x, r1, a), pol(x, r1, b)], [way, 0, 0], rgb, o2);
      }
    };
    K.box = function (x0, x1, y0, y1, z0, z1, rgb, o2) {
      face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], rgb, o2);
      face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], rgb, o2);
      face([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], rgb, o2);
      face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], rgb, o2);
      face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], rgb, o2);
      face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], rgb, o2);
    };
    // Wire drawn piece by piece so solids can pass in front of it.
    K.wire = function (pts, colour, width, bias, edge) {
      for (var i = 1; i < pts.length; i++) (function (a, b) {
        var z = (a[2] + b[2]) / 2;
        if (edge) job(z, (bias || 0) - 0.02, function () { path(c, [a, b], edge, width + 2); });
        job(z, bias, function () { path(c, [a, b], colour, width); });
      })(at(pts[i - 1]), at(pts[i]));
    };
    K.shaft = function (x0, x1, r) {
      K.tube(x0, x1, r, 0, 360, [186, 197, 203], { n: 14, seg: Math.max(1, Math.round((x1 - x0) / 0.35)) });
      K.ring(x1, 0, r, 0, 360, 1, [205, 214, 219]); K.ring(x0, 0, r, 0, 360, -1, [205, 214, 219]);
    };
    // Twelve matching holes, so one bar pitch of turn looks the same.
    K.coupling = function (x0, x1, r, turn, rgb) {
      K.tube(x0, x1, r, 0, 360, rgb, { n: 24 });
      K.ring(x1, 0.12, r, 0, 360, 1, rgb); K.ring(x0, 0.12, r, 0, 360, -1, rgb);
      for (var i = 0; i < 12; i++) [[x1, 1], [x0, -1]].forEach(function (e) {
        var m = pol(e[0], r * 0.76, turn + i * 30), a = at(m), b = at([m[0] + e[1] * 0.05, m[1], m[2]]);
        if (b[2] > a[2]) job(a[2], 0.05, function () { disc(c, a[0], a[1], Math.max(1.3, k * 0.035), INK); });
      });
    };
    K.flush = function () {
      jobs.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      jobs.forEach(function (j) { j[2](); });
      jobs = [];
    };
    return K;
  }
  function shadow(c, x, y, rx, ry) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = 'rgba(20,35,43,0.10)'; c.fill();
  }
  // Name with a leader line to a point on the model. The line starts at the edge of the words, never under them.
  function tag(c, label, x, y, tx, ty, size, colour, align) {
    c.save(); c.font = font(size, true); var wide = c.measureText(label).width; c.restore();
    var left = align === 'right' ? x - wide : align === 'center' ? x - wide / 2 : x;
    var sx = clamp(tx, left - 4, left + wide + 4), sy = clamp(ty, y - size * 0.8, y + size * 0.8);
    path(c, [[sx, sy], [tx, ty]], '#fff', 4); path(c, [[sx, sy], [tx, ty]], colour, 1.5);
    disc(c, tx, ty, 3, colour, '#fff', 1);
    txt(c, label, x, y, size, colour, align, true);
  }
  // Left-aligned words over as many lines as they need. y is the last line. Returns the first line.
  function stack(c, t, x, y, size, colour, maxWidth) {
    var row = '', out = [], gap = size + 4;
    c.save(); c.font = font(size, true);
    t.split(' ').forEach(function (word) {
      if (row && c.measureText(row + ' ' + word).width > maxWidth) { out.push(row); row = word; } else row += (row ? ' ' : '') + word;
    });
    c.restore(); out.push(row);
    out.forEach(function (r, i) { txt(c, r, x, y - (out.length - 1 - i) * gap, size, colour, 'left', true, maxWidth); });
    return y - (out.length - 1) * gap;
  }
  // ---- Maths. Same simplified curve as the slip lesson, peak = 2.5 × full-load torque.
  // Adding rotor resistance moves the slip at peak torque in proportion and leaves the peak alone. ----
  // Supply frequency comes from the one country profile in shell/course.js.
  var AU = (ECD.course && ECD.course.countries && ECD.course.countries.AU) || {};
  var HZ = AU.hertz || 50, FULL = 0.04, PEAK = 2.5, RUN = 300, TURNS = 4;
  var BASE = FULL / (PEAK - Math.sqrt(PEAK * PEAK - 1)); // slip at peak torque with the rings shorted
  var ADDED = [0, 1, 2, 4]; // outside resistance, times the rotor winding's own
  var COLOURS = ['#163447', '#1c6b3c', '#0a6a80', '#a94b12'];
  function slipPeak(step) { return BASE * (1 + ADDED[step]); }
  function torqueShare(slip, step) { var p = slipPeak(step); return slip <= 0 ? 0 : 2 * PEAK / (slip / p + p / slip); }
  function currentShare(slip, step) { return slip / Math.hypot(slip, slipPeak(step)) / (FULL / Math.hypot(FULL, BASE)); }
  function settleSlip(load, step) { var q = clamp(load / PEAK, 0, 1); return q === 0 ? 0 : slipPeak(step) * (1 - Math.sqrt(1 - q * q)) / q; }
  // Cut the next step out where its curve gives at least as much torque.
  function autoStep(slip) {
    for (var i = 3; i > 0; i--) if (slip > Math.sqrt(slipPeak(i) * slipPeak(i - 1))) return i;
    return 0;
  }
  // Run-up: time to cover each bit of speed is speed change ÷ spare torque. Scaled to a fixed length.
  function runUp(load, auto, step) {
    var end = settleSlip(load, auto ? 0 : step), n = 240, t = 0, turn = 0, list = [[0, 1, 0]], i;
    if (torqueShare(1, auto ? 3 : step) <= load + 1e-9) return null;
    var last = end + (1 - end) * 0.004, ds = (1 - last) / n;
    for (i = 0; i < n; i++) {
      var m = 1 - ds * (i + 0.5), dt = ds / Math.max(1e-6, torqueShare(m, auto ? autoStep(m) : step) - load);
      t += dt; turn += dt * (1 - m); list.push([t, m - ds / 2, turn]);
    }
    return { list: list, time: t, end: end };
  }
  function model(s) {
    var ns = 120 * HZ / Number(s.poles), auto = s.mode === 'auto', held = Number(s.rstep), load = s.load / 100, run = runUp(load, auto, held), slip = 1, turn = 0, settled = false, i;
    if (run) {
      var t = Math.min(1, s.phase / RUN) * run.time, a, b, u;
      for (i = 1; i < run.list.length - 1 && run.list[i][0] < t; i++);
      a = run.list[i - 1]; b = run.list[i]; u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
      slip = a[1] + (b[1] - a[1]) * u; turn = (a[2] + (b[2] - a[2]) * u) / run.time;
      settled = s.phase >= RUN - 1e-9;
      if (settled) { slip = run.end; turn += (1 - slip) * (s.phase - RUN) / RUN; }
    }
    var step = auto ? autoStep(slip) : held;
    return {
      auto: auto, step: step, slip: slip, ns: ns, speed: ns * (1 - slip), fr: slip * HZ, stuck: !run, settled: settled, load: load,
      torque: torqueShare(slip, step), current: currentShare(slip, step), startTorque: torqueShare(1, auto ? 3 : held), startCurrent: currentShare(1, auto ? 3 : held),
      turn: turn * TURNS * 360
    };
  }
  function times(v) { return v.toFixed(2) + '×'; }
  function rpm(v) { return fix(v, 0) + ' rpm'; }
  function hertz(v) { return fix(v, 2) + ' Hz'; }
  function stepName(i) { return i ? i + (i === 1 ? ' step in' : ' steps in') : 'Rings shorted'; }
  function mood(d) { return d.stuck ? 'Will not start: not enough starting torque' : d.settled ? 'Settled at ' + rpm(d.speed) : d.slip === 1 ? 'At standstill, ready to start' : 'Speeding up'; }
  // Full-speed numbers with the rings shorted. Speed is rounded first so the printed sum agrees with itself.
  function ownNumbers(s, d) {
    var n = Math.round(d.ns * (1 - settleSlip(d.load, 0)) * 100) / 100, behind = d.ns - n, slip = behind / d.ns;
    return { n: n, behind: behind, slip: slip, fr: slip * HZ };
  }

  // ---- 2D: a family of speed–torque curves ----
  function draw2(c, w, h, s, d) {
    var small = w < 420, f = small ? 11.5 : 13.5, x0 = small ? 34 : 54, x1 = w - 14, y0 = 28, y1 = h - 58, top = 3.05, i, j;
    function X(slip) { return x0 + (1 - slip) * (x1 - x0); }
    function Y(t) { return y1 - t / top * (y1 - y0); }
    function curve(step, a, b) { var out = []; for (j = 0; j <= 160; j++) { var v = a + (b - a) * j / 160; out.push([X(v), Y(torqueShare(v, step === 'auto' ? autoStep(v) : step))]); } return out; }
    card(c, x0, y0, x1 - x0, y1 - y0, '#ffffff', '#c2cdd2');
    for (i = 1; i <= 2; i++) { path(c, [[x0, Y(i)], [x1, Y(i)]], '#dbe3e7', 1); txt(c, i + '×', x0 - 5, Y(i), f, SOFT, 'right'); }
    txt(c, '0', x0 - 5, y1, f, SOFT, 'right');
    for (i = 0; i <= 4; i++) {
      path(c, [[X(1 - i / 4), y1], [X(1 - i / 4), y1 + 4]], INK, 1.2);
      txt(c, fix(d.ns * i / 4, 0), X(1 - i / 4), y1 + 13, f, SOFT, i === 4 ? 'right' : i ? 'center' : 'left');
    }
    txt(c, 'Torque × full load', 6, 12, f, INK, 'left', true, w * 0.46);
    txt(c, (d.auto ? 'Full start: ' : 'Held: ') + stepName(d.step), w - 6, 12, f, COLOURS[d.step], 'right', true, w * 0.5);
    txt(c, 'Shaft speed in rpm, ' + s.poles + '-pole motor', (x0 + x1) / 2, y1 + 29, f, INK, 'center', true, x1 - x0);
    for (i = 3; i >= 0; i--) {
      c.save(); c.globalAlpha = i === d.step ? 1 : 0.5;
      if (i === d.step) path(c, curve(i, 1, 0), 'rgba(224,138,0,0.28)', 10);
      path(c, curve(i, 1, 0), COLOURS[i], i === d.step ? 3.4 : 2, i === d.step ? null : [7, 4]);
      c.restore();
    }
    // Load line. Its name keeps clear of the operating point's drop line.
    var px = X(d.slip), py = Y(d.torque), lx = x0 + (x1 - x0) * 0.44;
    if (Math.abs(px - lx) < (small ? 46 : 60)) lx = x0 + (x1 - x0) * (px > lx ? 0.24 : 0.66);
    path(c, [[x0, Y(d.load)], [x1, Y(d.load)]], RED, 1.8, [3, 4]);
    // Path taken so far
    if (d.slip < 1) path(c, curve(d.auto ? 'auto' : d.step, 1, d.slip), GOLD, 5);
    for (i = 3; i >= 0; i--) disc(c, X(slipPeak(i)), Y(PEAK), i === d.step ? 5 : 3.5, i === d.step ? COLOURS[i] : '#fff', COLOURS[i], 2);
    txt(c, small ? '← Added resistance moves the peak' : '← Added rotor resistance moves the peak towards standstill', X(slipPeak(3)) - 4, y0 + 12, f, SOFT, 'left', false, x1 - X(slipPeak(3)) - 4);
    for (i = 0; i < 4; i++) {
      var ny = Y(torqueShare(1, i)) + 13;
      if (Math.abs(ny - Y(d.load)) < f * 0.8) ny = Y(d.load) + f * 0.9; // keep the load line off the words
      txt(c, i ? i + ' in' : 'Shorted', x0 + 7, ny, f, COLOURS[i], 'left', true);
    }
    path(c, [[px, py], [px, y1]], INK, 1.2, [4, 4]);
    txt(c, 'Load ' + s.load + '%', lx, Y(d.load) + (d.load < 0.4 ? -11 : 12), f, RED, 'center', true);
    disc(c, px, py, 12, 'rgba(224,138,0,0.25)'); disc(c, px, py, 7, GOLD, INK, 1.8);
    txt(c, mood(d) + (d.stuck ? '' : '. Torque ' + times(d.torque)), w / 2, h - 10, f + 0.5, d.stuck ? RED : INK, 'center', true, w - 10);
  }

  // ---- 3D: wound rotor, slip rings, brushes and the resistor bank ----
  var RINGS = [1.62, 1.92, 2.22];
  function woundRotor(K, turn, heat, k) {
    var i, j;
    K.tube(-1, 1, 0.86, 0, 360, [152, 166, 174], { n: 24, seg: 4 });
    [-1, 1].forEach(function (e) { K.ring(e, 0.7, 0.86, 0, 360, e, [152, 166, 174]); });
    for (i = 0; i < 18; i++) for (j = 0; j < 4; j++) {
      var a = turn + i * 20, x = -1 + j / 2, m = K.pol(0, 1, a);
      K.face([K.pol(x, 0.872, a - 3.4), K.pol(x + 0.5, 0.872, a - 3.4), K.pol(x + 0.5, 0.872, a + 3.4), K.pol(x, 0.872, a + 3.4)], m, i === 0 ? [255, 190, 40] : [186 + 50 * heat, 104, 52], { bias: 0.16 });
    }
    // Coil ends
    [-1, 1].forEach(function (e) {
      K.tube(e > 0 ? 1 : -1.3, e > 0 ? 1.3 : -1, 0.76, 0, 360, [196, 116, 66], { n: 24 });
      K.ring(e * 1.3, 0.2, 0.76, 0, 360, e, [176, 100, 54]);
      for (i = 0; i < 18; i++) {
        var b = turn + i * 20, p = K.pol(0, 1, b + 10), o = K.at([0, 0, 0]), q = K.at([0, p[1], p[2]]);
        if (q[2] > o[2]) K.wire([K.pol(e, 0.775, b), K.pol(e * 1.3, 0.775, b + 20)], 'rgb(112,52,18)', Math.max(1.5, k * 0.03), 0.05);
      }
    });
    // Slip rings on an insulating sleeve, each with one mark so turning can be seen
    K.tube(1.3, 2.4, 0.27, 0, 360, [70, 82, 90], { n: 18, seg: 4 });
    K.ring(2.4, 0.17, 0.27, 0, 360, 1, [70, 82, 90]);
    RINGS.forEach(function (x) {
      K.tube(x - 0.08, x + 0.08, 0.42, 0, 360, [226, 178, 74], { n: 24 });
      K.ring(x + 0.08, 0.27, 0.42, 0, 360, 1, [236, 192, 96]); K.ring(x - 0.08, 0.27, 0.42, 0, 360, -1, [236, 192, 96]);
      var m = K.pol(0, 1, turn), y = K.pol(x - 0.08, 0.43, turn - 9), z = K.pol(x + 0.08, 0.43, turn - 9);
      K.face([y, z, K.pol(x + 0.08, 0.43, turn + 9), K.pol(x - 0.08, 0.43, turn + 9)], m, [120, 78, 10], { bias: 0.05 });
    });
  }
  // Fixed stator core, cut away on the side nearest the viewer so the rotor always shows.
  function statorShell(K) {
    var far = K.at(K.pol(0, 1, 90))[2] <= K.at(K.pol(0, 1, -90))[2], a0 = far ? 20 : 140, a1 = far ? 220 : 340, rgb = [160, 178, 187];
    K.tube(-1, 1, 1.0, a0, a1, rgb, { seg: 4, inside: true });
    [1, -1].forEach(function (e) { K.ring(e, 1.0, 1.28, a0, a1, e, rgb); });
    [[a0, -1], [a1, 1]].forEach(function (e) {
      var u = K.pol(0, 1, e[0] + 90);
      K.face([K.pol(-1, 1.0, e[0]), K.pol(1, 1.0, e[0]), K.pol(1, 1.28, e[0]), K.pol(-1, 1.28, e[0])], [0, u[1] * e[1], u[2] * e[1]], [228, 190, 120], { edge: '#8a6a2a' });
    });
    return K.pol(0, 1.28, far ? a0 : a1);
  }
  // Three resistor legs meeting at a star point. Shorting contacts close from the star end.
  function bank(c, x, y, w, h, d, f) {
    var topY = y + 18, botY = y + h - f * 2 - 20, seg = (botY - topY) / 4, taps = [topY, topY + seg, topY + seg * 2, botY], amp = Math.min(9, w * 0.05), legs, i, j, n;
    shape(c, [[x + w, y + 6], [x + w + 7, y], [x + w + 7, y + h - 6], [x + w, y + h]], '#93a4ad'); shape(c, [[x, y], [x + 7, y - 6], [x + w + 7, y - 6], [x + w, y]], '#c5d0d6');
    card(c, x, y, w, h, '#fbfcfc', INK);
    legs = [0.2, 0.5, 0.8].map(function (v) { return [x + w * v, y + 8]; });
    legs.forEach(function (l) {
      path(c, [l, [l[0], topY]], INK, 2.4);
      // The section nearest the star point is cut out first and is twice as large.
      for (n = 0; n < 3; n++) {
        var a = taps[n] + 3, b = taps[n + 1] - 3, zig = n === 2 ? 8 : 4, live = d.step > n, pts = [[l[0], taps[n]], [l[0], a]];
        for (j = 0; j < zig; j++) pts.push([l[0] + (j % 2 ? amp : -amp), a + (b - a) * (j + 0.5) / zig]);
        pts.push([l[0], b], [l[0], taps[n + 1]]);
        path(c, pts, live ? 'rgb(' + Math.round(169 + 60 * Math.min(1, d.current / 4)) + ',75,18)' : '#b4c0c6', live ? 3 : 1.8);
      }
    });
    path(c, [[legs[0][0], botY], [legs[2][0], botY]], INK, 2.6);
    for (n = 0; n < 3; n++) for (i = 0; i < 2; i++) {
      var p = legs[i][0], q = legs[i + 1][0], cy = taps[n], shut = d.step <= n;
      if (shut) path(c, [[p, cy], [q, cy]], GREEN, 4);
      else { path(c, [[p, cy], [p + amp + 1, cy], [q - amp - 3, cy - 7]], SOFT, 1.8); path(c, [[q - amp - 1, cy], [q, cy]], SOFT, 1.8); }
      [p, q].forEach(function (v) { disc(c, v, cy, shut ? 3.6 : 2.4, shut ? GREEN : SOFT, '#fff', 1); });
    }
    txt(c, 'Outside resistance', x + w / 2, botY + f * 0.9 + 3, f, INK, 'center', true, w - 10);
    txt(c, stepName(d.step), x + w / 2, botY + f * 2.1 + 6, f + 0.5, d.step ? COPPER : GREEN, 'center', true, w - 10);
    return legs;
  }
  function draw3(c, w, h, s, d, g) {
    var small = w < 520, f = w < 420 ? 11.5 : 13.5, YAW = -34, i;
    var pw = small ? Math.min(150, w * 0.47) : Math.min(210, w * 0.27), ph = small ? h * 0.4 : h * 0.62;
    var bx = w - pw - (small ? 14 : 20), by = small ? h - ph - 8 : h * 0.24;
    // Space for the model, then scale it so every part fits at any view angle.
    var L = 10, R = small ? w - 26 : bx - 24, T = small ? 42 : 82, B = small ? by - 38 : h - 72, low = small ? by - 28 : h - 58;
    var box = [1e9, 1e9, -1e9, -1e9], flat = solid(c, g, 0, 0, 1, YAW), pts = [[2.62, 0, 0], [2.22, -0.88, 0], [1.62, -0.88, 0]];
    for (i = 0; i < 360; i += 30) pts.push(flat.pol(-1, 1.28, i), flat.pol(1, 1.28, i), flat.pol(-1.9, 0.5, i), flat.pol(2.3, 0.42, i));
    pts.forEach(function (p) { var q = flat.at(p); box = [Math.min(box[0], q[0]), Math.min(box[1], q[1]), Math.max(box[2], q[0]), Math.max(box[3], q[1])]; });
    var k = Math.min((R - L) / (box[2] - box[0]), (B - T) / (box[3] - box[1])), ox = (L + R - k * (box[0] + box[2])) / 2, oy = (T + B - k * (box[1] + box[3])) / 2;
    var K = solid(c, g, ox, oy, k, YAW), base = oy + k * box[3];
    shadow(c, (L + R) / 2, base + 2, k * (box[2] - box[0]) * 0.42, k * 0.2);
    var lip = statorShell(K);
    K.shaft(-1.95, -1.3, 0.17); K.shaft(2.4, 2.62, 0.17); // the rest is inside the rotor and sleeve
    K.coupling(-1.9, -1.7, 0.5, d.turn, [120, 138, 148]);
    woundRotor(K, d.turn, Math.min(1, d.current / 4), k);
    // Brushes ride on top of the rings
    var tops = RINGS.map(function (x) {
      K.box(x - 0.07, x + 0.07, -0.62, -0.42, -0.09, 0.09, [52, 60, 66], { bias: 0.2 });
      K.box(x - 0.1, x + 0.1, -0.86, -0.58, -0.13, 0.13, [150, 116, 60], { bias: 0.25, edge: INK });
      return K.at([x, -0.86, 0]);
    });
    K.flush();
    var legs = bank(c, bx, by, pw, ph, d, f);
    // Leads nest without crossing: the left brush takes the outside track to the right-hand leg.
    tops.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (t, n) {
      var l = legs[2 - n], lane = (small ? 8 : 40) + n * 6, side = w - 5 - n * 6, turn = by - 8 - n * 4.5;
      var run = small ? [[t[0], t[1]], [t[0], lane], [side, lane], [side, turn], [l[0], turn], l] : [[t[0], t[1]], [t[0], lane], [l[0], lane], l];
      path(c, run, '#fff', 4.5); path(c, run, INK, 2);
      disc(c, t[0], t[1], 2.6, INK); disc(c, l[0], l[1], 3, INK);
    });
    // Names sit outside the model on the slip-ring side or above the core.
    function near(x, r, list) { return list.map(function (a) { return K.at(K.pol(x, r, a)); }).sort(function (a, b) { return b[2] - a[2]; })[0]; }
    var mid = K.at([0, 0, 0]), ring = K.at([RINGS[1], 0.42, 0]);
    // With the slip rings turned to the back, point at their outer edge, which the rotor never hides.
    if (K.at([2, 0, 0])[2] < mid[2] - 1.3 * k) for (i = 0; i < 360; i += 15) { var e = K.at(K.pol(RINGS[2], 0.4, i)); if (Math.hypot(e[0] - mid[0], e[1] - mid[1]) > Math.hypot(ring[0] - mid[0], ring[1] - mid[1])) ring = e; }
    var brush = K.at([RINGS[1], -0.72, 0]), core = near(-0.3, 0.88, [-120, -90, -60, -30, 0, 30, 60, 90, 120]), rim = K.at(lip);
    var way = K.at([2.62, 0, 0])[0] >= K.at([-1.9, 0, 0])[0] ? 1 : -1, edge = way > 0 ? R + 2 : L - 2, hug = way > 0 ? 'right' : 'left', other = way > 0 ? L - 2 : R + 2, turned = way > 0 ? 'left' : 'right';
    // Beside the brushes where there is room, otherwise above the core, clear of the leads.
    var out = way > 0 ? Math.max(tops[0][0], tops[2][0]) : Math.min(tops[0][0], tops[2][0]), back = way > 0 ? Math.min(tops[0][0], tops[2][0]) : Math.max(tops[0][0], tops[2][0]);
    if ((edge - out) * way > f * 4.6 + 8) tag(c, 'Brushes', edge, clamp(brush[1] - k * 0.75, T - 8, B), brush[0], brush[1], f, INK, hug);
    else tag(c, 'Brushes', back - way * 9, T - 10, back, tops[1][1] + k * 0.1, f, INK, hug);
    tag(c, 'Slip rings', edge, Math.min(low, ring[1] + k * 0.7), ring[0], ring[1], f, '#7a5200', hug);
    tag(c, 'Wound rotor', other, low, core[0], core[1], f, COPPER, turned);
    tag(c, small ? 'Stator, cut' : 'Stator, cut away', other, T - 10, rim[0], rim[1], f, SOFT, turned);
    if (small) {
      var words = bx - 14, y = stack(c, mood(d), 8, h - 14, f, d.stuck ? RED : INK, words) - f - 6;
      txt(c, 'Rotor current ' + times(d.current), 8, y, f, COPPER, 'left', true, words);
      txt(c, 'Torque ' + times(d.torque), 8, y - f - 5, f, TEAL, 'left', true, words);
      txt(c, rpm(d.speed), 8, y - f * 2 - 13, f + 4, INK, 'left', true, words);
    } else {
      txt(c, (d.auto ? 'Full start' : 'Step held') + ': ' + rpm(d.speed), 10, 16, f + 2, INK, 'left', true, w - 20);
      txt(c, 'Now: torque ' + times(d.torque) + ' and rotor current ' + times(d.current) + ' full load', 10, h - 32, f, TEAL, 'left', true, bx - 20);
      txt(c, mood(d), 10, h - 13, f, d.stuck ? RED : INK, 'left', true, w - 20);
    }
  }

  ECD.lab({
    id: 'mch-03',
    outcome: 'The apprentice can identify a wound-rotor motor by its slip rings, explain how external rotor resistance changes starting torque and current, and read the change on the speed–torque curve.',
    term: 'Slip rings: metal rings on the shaft. Brushes press on them to join the turning rotor winding to resistors outside the motor.',
    topic: 'Wound-rotor induction motors',
    mapping: 'UEEEL0024 KE construction (types of rotors: standard and wound); characteristics (speed/torque curves); range: three phase wound rotor motor',
    notes: [
      { title: 'Standard rotor and wound rotor', body: ['A standard squirrel-cage rotor has bars joined by end rings. Nothing outside can change its resistance.', 'A wound rotor has a three-phase winding. Its three ends go to three slip rings. Brushes connect them to outside resistors.'] },
      { title: 'What added resistance does', body: ['At standstill, rotor frequency is the full supply frequency. The rotor winding’s reactance is high, so a shorted rotor draws high current but makes poor use of it for torque.', 'Adding resistance limits the current and lets more of it make torque. Peak torque stays the same size but moves towards standstill. Too much resistance would lower the starting torque again.'] },
      { title: 'Cut the steps out as it speeds up', body: ['Resistance is cut out in steps as the motor speeds up. At full speed the rings are shorted. This keeps slip and wasted heat low.', 'If a step is left in, the motor runs slower under load and the resistors keep getting hot.'] },
      { title: 'On the job', body: ['A conveyor or crusher may use a wound-rotor motor, started with rotor resistance steps for high starting torque.'] },
      { title: 'Stay safe', body: ['Slip rings, brushes and resistors can be live whenever the stator is energised, even though the supply is wired only to the stator. The resistors can also be hot.', 'Before any work, isolate, lock off and tag out, let it stop and cool, and prove dead on both the stator and rotor circuits. Prove the tester before and after. This view is for learning, not strip-down.'] },
      { title: 'Supply and standards', body: [AU.note, AU.standard, AU.otherStandard].filter(Boolean).concat('That is the stator supply. The rotor circuit has its own voltage, so read both on the nameplate.') }
    ],
    state: { mode: 'auto', rstep: '3', load: 100, poles: '6' },
    controls: [
      { key: 'mode', fromRest: true, label: 'Start', options: [['auto', 'Full start'], ['hold', 'Start on one step']], parts: ['teach', 'rig'] },
      { key: 'rstep', fromRest: true, label: 'Resistance steps', options: [['3', '3 in'], ['2', '2 in'], ['1', '1 in'], ['0', 'Shorted']], show: function (s) { return s.mode === 'hold'; }, parts: ['teach', 'rig'] },
      { key: 'load', label: 'Load torque', min: 20, max: 150, step: 10, unit: '% of full load' },
      { key: 'poles', label: 'Poles', options: [['4', '4'], ['6', '6'], ['8', '8']], parts: ['calc'] }
    ],
    model: model,
    speed: 36, step: 15,
    teach: {
      lead: 'Run a full start and watch each resistance step cut out. Then start on one step and compare.',
      caption: 'Each curve is one resistance setting. The peak keeps its size and shifts towards standstill as resistance is added. Start on one step always begins from rest. Simplified ' + HZ + ' Hz model with peak torque set at 2.5 times full load. Run-up time is not to scale.',
      hint: 'Choose Start on one step, then Shorted, at 100% load. The motor in this model cannot start from rest. Then put resistance in.',
      draw: draw2,
      read: function (s, d) { return [['Speed', rpm(d.speed)], ['Resistance', stepName(d.step)], ['Torque', times(d.torque) + ' full load'], ['Rotor current', times(d.current) + ' full load'], ['Rotor frequency', hertz(d.fr)]]; },
      describe: function (s, d) {
        return (d.auto ? 'Full start in progress. ' : 'Started from rest on one resistance setting. ') + stepName(d.step) + '. Speed is ' + rpm(d.speed) + ' with torque ' + times(d.torque) + ' and rotor current ' + times(d.current) + ' full-load value. ' + mood(d) + '. Added rotor resistance moves peak torque towards standstill without changing its size.';
      }
    },
    rig: {
      title: 'Start a wound-rotor motor',
      studio: { make: 'createStator', cutaway: true }, // starts cut away, as the drawn view does, so the wound rotor shows
      lead: 'Switch the outside resistance and watch how the motor starts.',
      caption: 'Teaching view, not a strip-down guide. The stator stays still and is drawn cut away on your side. Three brushes join the slip rings to the resistor bank. Green links show the points shorted together. Start on one step always begins from rest. Resistor sizes are relative to the rotor winding, not real values.',
      hint: 'Tap to try the next resistance step from standstill. Choose Full start to see the steps cut out as it speeds up. Swipe to turn it.',
      draw: draw3,
      // Each held step is its own start from rest, so a tap goes back to standstill.
      tap: function (x, y, s, d) { return { mode: 'hold', rstep: String((d.step + 3) % 4), phase: 0, playing: true }; },
      read: function (s, d) { return [['Resistance', stepName(d.step)], ['Starting torque', times(d.startTorque) + ' full load'], ['Starting rotor current', times(d.startCurrent) + ' full load'], ['Speed', rpm(d.speed)], ['Rotor frequency', hertz(d.fr)]]; },
      describe: function (s, d) {
        return 'Wound rotor with three slip rings and brushes connected to three resistor legs. ' + stepName(d.step) + '. ' + mood(d) + '. Starting torque is ' + times(d.startTorque) + ' and starting rotor current is ' + times(d.startCurrent) + ' full-load value. Speed is ' + rpm(d.speed) + '.';
      }
    },
    calc: {
      title: 'Rotor frequency at start and at speed',
      intro: 'A 6-pole wound-rotor motor on 50 Hz runs at 960 rpm. Find its field speed, then its rotor frequency at standstill and when running.',
      basis: 'Illustrative example only. Not a standards calculation.',
      steps: [
        { title: 'Find the field speed', math: 'Ns = 120 × f ÷ poles = 120 × 50 ÷ 6 = 1000 rpm', say: 'Ns is synchronous speed, the speed of the rotating field.' },
        { title: 'Rotor frequency at standstill', math: 'slip = (1000 − 0) ÷ 1000 = 1, so fr = 1 × 50 = 50 Hz', say: 'The rotor is still, so it sees the full supply frequency.' },
        { title: 'Find the running slip', math: 'slip = (1000 − 960) ÷ 1000 = 0.04 = 4%', say: 'The rotor is 40 rpm behind the field.' },
        { title: 'Rotor frequency when running', math: 'fr = 0.04 × 50 = 2 Hz', say: 'Rotor frequency falls from 50 Hz at start to 2 Hz at this speed.', answer: true }
      ],
      sum: function (s, d) {
        var o = ownNumbers(s, d);
        return 'Ns = 120 × ' + HZ + ' ÷ ' + s.poles + ' = ' + rpm(d.ns) + '. At standstill, fr = 1 × ' + HZ + ' = ' + hertz(HZ) + '. After a full start with ' + s.load + '% load, the rings are shorted and this model settles at ' + fix(o.n, 2) + ' rpm. Slip = (' + fix(d.ns, 0) + ' − ' + fix(o.n, 2) + ') ÷ ' + fix(d.ns, 0) + ' = ' + fix(o.slip, 5) + ' = ' + fix(o.slip * 100, 2) + '%. fr = ' + fix(o.slip, 5) + ' × ' + HZ + ' = ' + hertz(o.fr) + '.';
      },
      status: function (s, d) { return 'Rotor frequency drops from ' + hertz(HZ) + ' to ' + hertz(ownNumbers(s, d).fr) + ' as this motor runs up. Results are rounded.'; }
    },
    check: [
      { prompt: 'How do you recognise a wound-rotor motor from outside?', options: [['a', 'By its cooling fins'], ['b', 'By its slip rings and brushes'], ['c', 'By its run capacitor']], answer: 'b',
        right: 'Correct. Look for slip rings and brushes, usually three rings, connecting the rotor to external resistance.',
        wrong: { a: 'Many motors have cooling fins. Look for slip rings and brushes, usually three rings, connecting the rotor to external resistance.', c: 'Run capacitors belong to some single-phase motors. Look for slip rings and brushes, usually three rings, connecting the rotor to external resistance.' } },
      { prompt: 'Why add rotor resistance at start?', options: [['a', 'To raise the synchronous speed'], ['b', 'To keep the resistors warm at full speed'], ['c', 'To increase starting torque and reduce starting current']], answer: 'c',
        right: 'Correct. It increases starting torque and reduces starting current. The resistance is cut out in steps as the motor speeds up.',
        wrong: { a: 'Supply frequency and poles set synchronous speed. Rotor resistance increases starting torque and reduces starting current, then is cut out in steps as the motor speeds up.', b: 'Heat in the resistors is wasted energy. They are there to increase starting torque and reduce starting current, then are cut out in steps as the motor speeds up.' } },
      { prompt: 'Find the rotor frequency at 4% slip on a 50 Hz supply.', fields: [{ label: 'Rotor frequency', value: 2, unit: 'Hz', aliases: ['hertz'] }],
        right: 'Correct. fr = 0.04 × 50 = 2 Hz.', wrong: 'Change 4% to 0.04, then multiply by supply frequency. 0.04 × 50 = 2 Hz.' }
    ]
  });
})();
