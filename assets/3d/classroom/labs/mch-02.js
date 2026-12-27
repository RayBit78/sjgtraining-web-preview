/* ENG-EMT-001 · labs/mch-02.js · LESSON-MCH-02 · Slip, rotor frequency and the speed–torque curve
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
  // Curved arrow. Canvas angles in degrees, clockwise positive.
  function curl(c, x, y, r, from, to, colour, width) {
    var sign = to < from ? -1 : 1, pts = [], n = 24, i, a;
    if (Math.abs(to - from) < 2) return;
    for (i = 0; i <= n; i++) { a = (from + (to - from) * i / n) * RAD; pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); }
    path(c, pts, colour, width);
    var e = pts[n], t = to * RAD, tx = -Math.sin(t) * sign, ty = Math.cos(t) * sign, h = width * 2 + 5;
    shape(c, [[e[0] + tx * h, e[1] + ty * h], [e[0] + ty * h * 0.55, e[1] - tx * h * 0.55], [e[0] - ty * h * 0.55, e[1] + tx * h * 0.55]], colour);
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
    K.at = at; K.pol = pol; K.face = face; K.job = job; K.unit = unit;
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
  // Squirrel-cage rotor with straight bars, so the painted bar lines up with its marker at both ends. glow(angle) gives 0..1 for how hard a bar is working. mark names one bar to paint.
  function cage(K, turn, glow, mark, extra) {
    var L = 1, r = 0.78, i, j;
    K.tube(-L, L, r, 0, 360, extra || [150, 163, 171], { n: 24, seg: 4 });
    for (i = 0; i < 12; i++) {
      var lit = glow ? glow(turn + i * 30) : 0, rgb = i === 0 && mark ? [255, 150, 10] : [Math.round(206 + 49 * lit), Math.round(214 - 18 * lit), Math.round(220 - 180 * lit)]; // aluminium, warming to gold with current
      for (j = 0; j < 4; j++) {
        var x0 = -L + j / 2 * L, x1 = x0 + L / 2, a0 = turn + i * 30 - 5, a1 = a0 + 10, m = K.pol(0, 1, turn + i * 30);
        K.face([K.pol(x0, r + 0.012, a0), K.pol(x1, r + 0.012, a0), K.pol(x1, r + 0.012, a1), K.pol(x0, r + 0.012, a1)], m, rgb, { bias: 0.16 });
      }
    }
    [-1, 1].forEach(function (e) {
      K.tube(e > 0 ? L : -L - 0.12, e > 0 ? L + 0.12 : -L, r + 0.02, 0, 360, [210, 218, 224], { n: 24 });
      K.ring(e * (L + 0.12), 0.5, r + 0.02, 0, 360, e, [222, 229, 234]);
      K.ring(e * (L + 0.12), 0.16, 0.5, 0, 360, e, [150, 163, 171]);
    });
  }
  // ---- Maths. Simplified steady model: T / Tpeak = 2 / (s / sPeak + sPeak / s), peak = 3 × full-load torque ----
  var HZ = 50, PEAK = 3, POWER = 7500, TURNS = 3;
  var PEAK_RATIO = PEAK - Math.sqrt(PEAK * PEAK - 1); // full-load slip ÷ slip at peak torque
  function syncSpeed(hz, poles) { return 120 * hz / poles; }
  function slipOf(ns, n) { return (ns - n) / ns; }
  function torqueShare(slip, slipPeak) { return slip <= 0 ? 0 : 2 * PEAK / (slip / slipPeak + slipPeak / slip); }
  function currentShare(slip, slipPeak, full) { return slip / Math.hypot(slip, slipPeak) / (full / Math.hypot(full, slipPeak)); }
  function slipAt(share, slipPeak) { var q = clamp(share / PEAK, 0, 1); return q === 0 ? 0 : slipPeak * (1 - Math.sqrt(1 - q * q)) / q; }
  function model(s) {
    var hz = HZ, poles = Number(s.poles), full = Number(s.slipModel) / 100, share = s.load / 100;
    var ns = syncSpeed(hz, poles), slipPeak = full / PEAK_RATIO, slip = slipAt(share, slipPeak), n = ns * (1 - slip);
    var fullTorque = POWER / (TAU * ns * (1 - full) / 60), torque = fullTorque * share, omega = TAU * n / 60, turned = s.phase / 360;
    return {
      hz: hz, poles: poles, ns: ns, full: full, share: share, slip: slip, slipPeak: slipPeak, speed: n, fr: slip * hz,
      fullTorque: fullTorque, torque: torque, omega: omega, power: torque * omega, current: currentShare(slip, slipPeak, full),
      field: turned * TURNS * 360, lag: turned * TURNS * 360 * slip, runTime: TURNS / (ns / 60), cycles: TURNS * poles / 2
    };
  }
  function rpm(v) { return fix(v, 1) + ' rpm'; }
  function pc(v) { return fix(v * 100, 2) + '%'; }
  function hertz(v) { return fix(v, 2) + ' Hz'; }
  function nm(v) { return v.toFixed(1) + ' N·m'; }
  function degrees(d, unit) { return d.lag > 0 && d.lag < 1 ? 'less than 1' + (unit === '°' ? unit : ' degree') : fix(d.lag, 0) + unit; }
  function supply(d) { return d.hz + ' Hz, ' + d.poles + ' poles'; }
  function zone(s) { return s.load === 0 ? 'No load, ideal model' : s.load <= 100 ? 'Within full load' : s.load < 300 ? 'Overload' : 'Peak torque. Any more load stalls it'; }
  function readout(s, d) {
    return [['Shaft speed', rpm(d.speed)], ['Slip', pc(d.slip)], ['Rotor frequency', hertz(d.fr)], ['Torque', nm(d.torque)], ['Rotor current', fix(d.current, 2) + ' × full load']];
  }

  // ---- 2D: speed–torque curve and the two frequencies ----
  function draw2(c, w, h, s, d) {
    var small = w < 420, f = small ? 11.5 : 13.5, x0 = small ? 34 : 54, x1 = w - 16, y0 = 32, low = small ? 74 : 92, y1 = h - low - 36, i;
    var from = s.zoom === 'run' ? 0.7 : 0, top = 3.5;
    function X(share) { return x0 + (share - from) / (1 - from) * (x1 - x0); }
    function Y(t) { return y1 - t / top * (y1 - y0); }
    card(c, x0, y0, x1 - x0, y1 - y0, '#ffffff', '#c2cdd2');
    var a = X(Math.max(from, 1 - d.full)), band = c.createLinearGradient(0, y0, 0, y1);
    band.addColorStop(0, 'rgba(28,107,60,0.06)'); band.addColorStop(1, 'rgba(28,107,60,0.26)');
    c.fillStyle = band; c.fillRect(a, y0, x1 - a, y1 - y0);
    for (i = 1; i <= 3; i++) { path(c, [[x0, Y(i)], [x1, Y(i)]], '#dbe3e7', 1); txt(c, i + '×', x0 - 5, Y(i), f, SOFT, 'right'); }
    txt(c, '0', x0 - 5, y1, f, SOFT, 'right');
    var ticks = from ? [0.7, 0.8, 0.9, 1] : [0, 0.25, 0.5, 0.75, 1];
    ticks.forEach(function (t, n) {
      path(c, [[X(t), y1], [X(t), y1 + 4]], INK, 1.2);
      txt(c, fix(t * d.ns, 1), X(t), y1 + 13, f, SOFT, n === ticks.length - 1 ? 'right' : n ? 'center' : 'left');
    });
    txt(c, small ? 'Torque × full load' : 'Torque, times full-load torque', 6, 12, f, INK, 'left', true, w * 0.5);
    txt(c, supply(d), w - 6, 12, f, TEAL, 'right', true, w * 0.46);
    txt(c, 'Shaft speed, rpm', (x0 + x1) / 2, y1 + 28, f, INK, 'center', true);

    c.save(); c.beginPath(); c.rect(x0, y0 - 6, x1 - x0 + 8, y1 - y0 + 10); c.clip();
    var pts = [], n = 160;
    for (i = 0; i <= n; i++) { var u = from + (1 - from) * i / n; pts.push([X(u), Y(torqueShare(1 - u, d.slipPeak))]); }
    path(c, pts, 'rgba(10,106,128,0.18)', 9); path(c, pts, TEAL, 3.2);
    c.restore();
    var px = X(Math.max(from, 1 - d.slip)), py = Y(d.share);
    path(c, [[x0, py], [px, py]], COPPER, 1.6, [6, 4]); path(c, [[px, py], [px, y1]], COPPER, 1.6, [6, 4]);
    // Peak, start and synchronous labels
    var kx = X(1 - d.slipPeak);
    disc(c, kx, Y(PEAK), 4.5, '#fff', TEAL, 2.4);
    txt(c, 'Peak torque', clamp(kx, x0 + 46, x1 - 46), Y(PEAK) - 15, f, TEAL, 'center', true);
    if (!from) txt(c, 'Start', X(0) + 6, Y(torqueShare(1, d.slipPeak)) - 22, f, TEAL, 'left', true);
    disc(c, X(1), Y(0), 4.5, TEAL, '#fff', 1.5);
    disc(c, px, py, 12, 'rgba(224,138,0,0.24)'); disc(c, px, py, 7, GOLD, INK, 1.8);
    // The space under the curve at the left is always free, so the values stay put there.
    var bw = small ? 126 : 164, bx = x0 + 5, by = y1 - 43;
    card(c, bx, by, bw, 38, 'rgba(255,255,255,0.95)', COPPER);
    txt(c, rpm(d.speed), bx + bw / 2, by + 11, f + 1, INK, 'center', true, bw - 8);
    txt(c, nm(d.torque) + ', slip ' + pc(d.slip), bx + bw / 2, by + 27, f, COPPER, 'center', true, bw - 8);

    // Same moment, two frequencies
    var sy = h - low, rh = (low - 18) / 2, lx = small ? 58 : 118, rx = w - 10, now = s.phase / 360;
    [['Supply', d.hz, d.cycles, TEAL, 0.8, 0], ['Rotor', d.fr, d.cycles * d.slip, COPPER, Math.min(1, 0.32 + d.current * 0.16), 1]].forEach(function (r) {
      var my = sy + rh * (r[5] + 0.5) + r[5] * 4, amp = rh * 0.42 * r[4], wave = [];
      if (r[5] && d.slip === 0) amp = 0;
      card(c, lx, my - rh / 2, rx - lx, rh, '#fff', '#d3dce0');
      for (var j = 0; j <= 240; j++) wave.push([lx + (rx - lx) * j / 240, my - amp * Math.sin(TAU * r[2] * j / 240)]);
      path(c, wave, r[3], 2);
      var cx = lx + (rx - lx) * now;
      path(c, [[cx, my - rh / 2], [cx, my + rh / 2]], INK, 1.2);
      disc(c, cx, my - amp * Math.sin(TAU * r[2] * now), 4, GOLD, INK, 1.3);
      txt(c, small ? r[0] : r[0] + ' ' + hertz(r[1]), lx - 6, small ? my - 7 : my, f, r[3], 'right', true, lx - 8);
      if (small) txt(c, hertz(r[1]), lx - 6, my + 7, f, r[3], 'right', true, lx - 8);
    });
    txt(c, 'Both waves over ' + fix(d.runTime * 1000, 0) + ' ms', w - 10, h - 6, small ? 10.5 : 12, SOFT, 'right');
  }

  // ---- 3D: Catch the field ----
  function draw3(c, w, h, s, d, g) {
    var small = w < 760, f = w < 420 ? 11.5 : 13.5, ride = s.view === 'ride', foot = small ? 92 : 24;
    var k = Math.min(w / (small ? 4.6 : 6.6), (h - foot - 30) / 3.3), ox = w * (small ? 0.5 : 0.4), oy = 34 + (h - foot - 34) * 0.5;
    var K = solid(c, g, ox, oy, k, -38), field = ride ? 0 : d.field, rotor = field - d.lag, pitch = 360 / d.poles, i;
    var near = K.at([1, 0, 0])[2] >= K.at([-1, 0, 0])[2] ? 1 : -1; // the shaft end facing the viewer
    shadow(c, ox, oy + k * 1.5, k * 1.9, k * 0.28);
    K.shaft(-1.45, 2.15, 0.17);
    K.coupling(1.65, 1.85, 0.34, rotor, [120, 138, 148]);
    cage(K, rotor, function (a) { return Math.min(1, d.current / 3) * Math.abs(Math.cos((a - field) * d.poles / 2 * RAD)); }, true);
    var e1 = near * 1.16, fp = K.at(K.pol(e1, 1.42, field)), fx = clamp(fp[0], 22, w - 24), fy = clamp(fp[1], 46, h - foot);
    // Pole letters sit beside the field mark, on whichever side is clearer of the word Field.
    function letter(angle) { return K.at(K.pol(near * 1.01, 1.15, angle)); }
    function gap(o) { var p = letter(field + o); return Math.hypot(p[0] - fx, p[1] - fy); }
    var side = gap(14) >= gap(-14) ? 14 : -14, placed = [[fx, fy, f * 2.1]];
    // Field poles: inside wall behind the rotor, plus the whole ring at the drive end.
    for (i = 0; i < d.poles; i++) {
      var mid = field + i * pitch, rgb = i % 2 ? [150, 205, 216] : [18, 124, 148], a0 = mid - pitch / 2 + 2, a1 = mid + pitch / 2 - 2;
      K.tube(-1, 1, 1.02, a0, a1, rgb, { inside: true, seg: 2, alpha: 0.85, bias: -0.15 });
      K.ring(1, 1.02, 1.28, a0, a1, 1, rgb, { bias: -0.02 });
      K.ring(-1, 1.02, 1.28, a0, a1, -1, rgb, { bias: -0.02 });
      (function (m, name) {
        var p = letter(m + side);
        // Colour still shows the pole when there is no room for its letter.
        if (placed.some(function (b) { return Math.abs(p[0] - b[0]) < b[2] && Math.abs(p[1] - b[1]) < f + 1; })) return;
        placed.push([p[0], p[1], f]);
        K.job(p[2], 0.1, function () { txt(c, name, p[0], p[1], f, INK, 'center', true); });
      })(mid, i % 2 ? 'S' : 'N');
    }
    // Lag wedge between the field mark and the painted bar
    var arc = [], steps = Math.max(1, Math.ceil(d.lag / 8));
    for (i = 0; i <= steps; i++) arc.push(K.pol(e1, 0.62, rotor + d.lag * i / steps));
    if (d.lag > 1) K.wire(arc, GOLD, 4, 0.12, '#fff');
    K.wire([K.pol(e1, 0.2, rotor), K.pol(e1, 0.79, rotor)], '#d96f00', 4.5, 0.14, INK);
    K.wire([K.pol(e1, 0.2, field), K.pol(e1, 1.36, field)], TEAL, 3.5, 0.13, '#fff');
    K.flush();
    txt(c, 'Field', fx, fy, f, TEAL, 'center', true);
    txt(c, ride ? 'Riding the field: it looks parked' : 'Standing on the floor: both turn forward', 8, 13, f + 0.5, INK, 'left', true, w - 16);
    txt(c, s.load === 0 ? 'Ideal limit: no slip, so no lag' : s.phase === 0 ? 'Lined up. Press Play or Step on' : 'Painted bar is ' + degrees(d, '°') + ' behind', 8, 31, f + 0.5, '#9a4a00', 'left', true, w - 16);

    // Load lever
    var ly = h - 28, lx = small ? 58 : 70, lr = small ? 44 : 58, la = (-52 + s.load / 300 * 104);
    c.beginPath(); c.arc(lx, ly, lr, (-90 - 52) * RAD, (-90 + 52) * RAD); c.strokeStyle = '#b8c5cb'; c.lineWidth = 7; c.stroke();
    if (s.load) { c.beginPath(); c.arc(lx, ly, lr, (-90 - 52) * RAD, (-90 + la) * RAD); c.strokeStyle = s.load > 100 ? RED : GREEN; c.stroke(); }
    var hx = lx + lr * 1.12 * Math.sin(la * RAD), hy = ly - lr * 1.12 * Math.cos(la * RAD);
    path(c, [[lx, ly], [hx, hy]], INK, 7); path(c, [[lx, ly], [hx, hy]], '#8fa0a9', 3.5);
    disc(c, hx, hy, 7, COPPER, INK, 1.4); disc(c, lx, ly, 7, '#8fa0a9', INK, 1.4);
    txt(c, 'Load ' + s.load + '%', lx, h - 7, f, INK, 'center', true);

    // Fixed-view inset: always seen from the floor at the shaft end
    var r = small ? 31 : Math.min(62, h * 0.17), ix = w - r - (small ? 14 : 34), iy = small ? h - 45 : h - r - 44;
    card(c, ix - r - 10, iy - r - 10, 2 * r + 20, 2 * r + (small ? 20 : 26), 'rgba(255,255,255,0.96)', INK);
    disc(c, ix, iy, r, '#e4f0f3', TEAL, 3); disc(c, ix, iy, r * 0.66, '#c7d2d8', INK, 1.2);
    [[d.field, r * 0.98, TEAL], [d.field - d.lag, r * 0.64, '#d96f00']].forEach(function (m) {
      path(c, [[ix, iy], [ix + m[1] * Math.sin(m[0] * RAD), iy - m[1] * Math.cos(m[0] * RAD)]], m[2], small ? 3.5 : 5);
    });
    disc(c, ix, iy, r * 0.15, INK);
    if (d.speed > 0) curl(c, ix, iy, r * 0.42, -60, 40, GREEN, small ? 2 : 3);
    if (small) {
      txt(c, 'Fixed view:', ix - r - 16, iy - 15, f, INK, 'right', true); txt(c, 'shaft turns', ix - r - 16, iy, f, GREEN, 'right', true); txt(c, 'forward', ix - r - 16, iy + 15, f, GREEN, 'right', true);
    } else {
      txt(c, 'Fixed view from the floor', w - 12, iy - r - 38, f, INK, 'right', true); txt(c, 'Shaft still turns forward', w - 12, iy - r - 21, f, GREEN, 'right', true);
      txt(c, rpm(d.speed), ix, iy + r + 7, f, INK, 'center', true);
    }
  }

  ECD.lab({
    id: 'mch-02',
    outcome: 'The apprentice can calculate synchronous speed, slip and rotor frequency, read a speed–torque curve, and explain why the rotor can never catch the field.',
    term: 'Slip: how far the rotor speed falls behind the field speed, given as a share of field speed.',
    topic: 'Slip, rotor frequency and the speed–torque curve',
    mapping: 'UEEEL0024 Element 2, PC 2.4; KE operating principles (relationship between rotor speed, slip and rotor frequency); characteristics (relationship between torque, speed and power; interpretation of speed/torque curves; conditions for maximum torque)',
    notes: [
      { title: 'Why the rotor cannot catch the field', body: ['The field turns at synchronous speed. The rotor bars only get current while the field is moving past them.', 'If the rotor caught the field there would be no relative motion, no rotor current and no torque. In the ideal model the rotor settles just below synchronous speed.', 'The rotor here has a typical die-cast cage: aluminium bars joined by aluminium end rings. The stator windings are copper. Some other designs use a copper cage.'] },
      { title: 'What happens as load goes up', body: ['More load slows the rotor a little. Slip rises, rotor frequency rises, rotor current rises and torque rises to match the load.', 'Rotor frequency is slip × supply frequency. At standstill slip is 1, so rotor frequency equals supply frequency.'] },
      { title: 'Reading the curve', body: ['Start is at the left, at zero speed. Normal running is the steep part at the right, close to synchronous speed.', 'Peak torque is reached when slip makes rotor reactance equal to rotor resistance. Past the peak the motor stalls. More rotor resistance moves the peak to a lower speed but does not raise it.', 'Shaft power is torque × speed in radians per second.'] },
      { title: 'The two slip models, and 60 Hz', body: ['Course default: 3% slip, 1455 rpm on 4 poles and 50 Hz. The 5%, 1425 rpm model is a higher-slip, small-motor teaching example only.', 'Reference point: a TECO 11 kW 4-pole motor is listed at 1465 rpm, about 2.33% slip. Both slip models are for teaching. Use the nameplate for a real motor.', 'This lesson works at 50 Hz. For comparison only, a 4-pole motor on a US 60 Hz supply has a field speed of 1800 rpm, so its shaft runs at 1746 rpm at 3% slip or 1710 rpm at 5%.'] },
      { title: 'Stay safe', body: ['The overload range here is a drawing, not a test to try. A stalled or overloaded motor draws high current and overheats quickly.', 'Keep guards on and hands, sleeves and hair clear of shafts. Isolate, lock off and prove dead before any work on a motor.'] }
    ],
    state: { load: 100, slipModel: '3', poles: '4', zoom: 'all', view: 'floor' },
    controls: [
      { key: 'load', label: 'Load', min: 0, max: 300, step: 10, unit: '% of full-load torque', parts: ['teach', 'calc'] },
      { key: 'load', label: 'Load lever', min: 0, max: 300, step: 10, unit: '% of full-load torque', parts: ['rig'] },
      { key: 'slipModel', label: 'Full-load slip', options: [['3', '3% course default'], ['5', '5% higher-slip example']], parts: ['teach', 'calc'] },
      { key: 'zoom', label: 'Curve', options: [['all', 'Start to full speed'], ['run', 'Running end']], parts: ['teach'] },
      { key: 'poles', label: 'Poles', options: [['2', '2'], ['4', '4'], ['6', '6'], ['8', '8']], parts: ['calc'] },
      { key: 'view', label: 'Where you stand', options: [['floor', 'On the floor'], ['ride', 'Ride the field']], parts: ['rig'] },
      { label: 'Add load', action: function (s) { return { load: Math.min(300, s.load + 50) }; }, parts: ['rig'] },
      { label: 'Take load off', action: function (s) { return { load: Math.max(0, s.load - 50) }; }, parts: ['rig'] }
    ],
    model: model,
    speed: 40, step: 10,
    teach: {
      lead: 'Move the load. The motor slides along its curve, and slip, current and rotor frequency follow.',
      caption: 'The green band is normal running, up to full load. The lower waves show the same moment in the supply and in the rotor. Simplified model: peak torque is set at 3 times full-load torque.',
      hint: 'Raise the load to 300% to find peak torque. Use Running end to see the small slip changes.',
      draw: draw2, read: readout,
      describe: function (s, d) {
        return supply(d) + '. Load is ' + s.load + '% of full-load torque. ' + zone(s) + '. The operating point is at ' + rpm(d.speed) + ' and ' + nm(d.torque) + '. Slip is ' + pc(d.slip) + ' and rotor frequency is ' + hertz(d.fr) + '. Rotor current is ' + fix(d.current, 2) + ' times its full-load value.' +
          (d.slip === 0 ? ' With no slip in the ideal model there is no rotor current and no torque.' : '');
      }
    },
    rig: {
      title: 'Catch the field',
      lead: 'Move the load lever, then ride the field and watch the painted bar drop behind.',
      caption: 'The cage is aluminium, with one bar painted orange so you can follow it. Each run starts lined up and lasts three field turns. The lag is to scale for the slip shown, slowed right down. The inset always looks from the floor, so the shaft is seen turning forward.',
      hint: 'Swipe to turn the motor. Use the load buttons to step the lever.',
      draw: draw3,
      // Riding the field hides the fixed parts, so there is nothing to explode or cut away.
      studio: { make: 'createCage', cutaway: true, idle: function (s) { return s.view === 'ride' ? ['exploded', 'cutaway'] : []; } },
      read: function (s, d) { return [['Field speed', rpm(d.ns)], ['Shaft speed', rpm(d.speed)], ['Slip', pc(d.slip)], ['Rotor frequency', hertz(d.fr)], ['Lag this run', degrees(d, '°')], ['Torque', nm(d.torque)]]; },
      describe: function (s, d) {
        var ride = s.view === 'ride', lag;
        if (d.slip === 0) lag = (ride ? 'The field looks still and the rotor stays lined up with it' : 'The field and rotor both turn forward and stay lined up') + ', because slip is zero. This is the ideal no-load limit, where torque is zero. A real rotor always runs a little slower than the field. ';
        else if (s.phase === 0) lag = 'The painted bar and the field are lined up at the start of the run. The rotor falls behind as soon as it moves. ';
        else lag = (ride ? 'The field looks still and the rotor drifts backwards past it. ' : 'The field and rotor both turn forward. ') + 'The painted bar is ' + degrees(d, Math.round(d.lag) === 1 ? ' degree' : ' degrees') + ' behind the field after ' + fix(d.field / 360, 2) + (d.field === 360 ? ' field turn. ' : ' field turns. ');
        return (ride ? 'Riding the field. ' : 'Standing on the floor. ') + 'Load is ' + s.load + '%. ' + zone(s) + '. ' + lag + 'The fixed-view inset shows the shaft turning forward at ' + rpm(d.speed) + '.';
      }
    },
    calc: {
      title: 'Slip, rotor frequency and torque',
      intro: 'A 4-pole motor on 50 Hz delivers 7.5 kW at the shaft and runs at 1455 rpm. Find its slip, rotor frequency and torque.',
      basis: 'Illustrative example only, using teaching slip models. Not a standards calculation.',
      steps: [
        { title: 'Find the field speed', math: 'Ns = 120 × f ÷ poles = 120 × 50 ÷ 4 = 1500 rpm', say: 'Ns is synchronous speed, the speed of the rotating field.' },
        { title: 'Find the slip', math: 's = (Ns − N) ÷ Ns = (1500 − 1455) ÷ 1500 = 0.03 = 3%', say: 'The rotor is 45 rpm behind the field.' },
        { title: 'Find the rotor frequency', math: 'fr = s × f = 0.03 × 50 = 1.5 Hz', say: 'The rotor sees the field pass slowly, so its frequency is low.' },
        { title: 'Change shaft speed to radians per second', math: 'ω = 2π × N ÷ 60 = 2π × 1455 ÷ 60 = 152.4 rad/s', say: 'ω is angular speed. The torque rule needs it in this unit.' },
        { title: 'Find the torque', math: 'T = P ÷ ω = 7500 ÷ 152.4 = 49.2 N·m', say: 'Use shaft output power in watts. 7.5 kW is 7500 W.', answer: true },
        { title: 'Compare the higher-slip example', math: '5% slip: N = 1425 rpm, fr = 2.5 Hz, T = 7500 ÷ (2π × 1425 ÷ 60) = 50.3 N·m', say: 'Same power at a lower speed needs a little more torque. This is a small-motor teaching example only.' },
        { title: 'Compare a US 60 Hz supply', math: '60 Hz, 4 poles: Ns = 1800 rpm. 3% slip = 1746 rpm. 5% slip = 1710 rpm', say: 'Fixed comparison only. Do not use these speeds for a 50 Hz motor. Every other value in this lesson is for 50 Hz.' }
      ],
      sum: function (s, d) {
        return 'Ns = 120 × ' + d.hz + ' ÷ ' + d.poles + ' = ' + rpm(d.ns) + '. Slip = (' + fix(d.ns, 1) + ' − ' + fix(d.speed, 1) + ') ÷ ' + fix(d.ns, 1) + ' = ' + pc(d.slip) + '. Rotor frequency = ' + pc(d.slip) + ' of ' + d.hz + ' = ' + hertz(d.fr) +
          '. T = ' + fix(d.power, 0) + ' W ÷ ' + d.omega.toFixed(1) + ' rad/s = ' + nm(d.torque) + '.';
      },
      status: function (s, d) { return supply(d) + '. ' + zone(s) + '. ' + (s.slipModel === '5' ? 'Higher-slip teaching example only.' : 'Course default, 3% slip at full load.') + ' Results are rounded.'; }
    },
    check: [
      { prompt: 'What happens to slip as load increases?', options: [['a', 'Slip increases'], ['b', 'Slip decreases'], ['c', 'Slip stays at zero']], answer: 'a',
        right: 'Correct. Slip increases. The rotor slows down a little more behind the field.', wrong: { b: 'More load slows the rotor, so it falls further behind the field. Slip increases.', c: 'A loaded rotor always runs behind the field. As load increases the rotor slows a little more and slip increases.' } },
      { prompt: 'Why is rotor torque zero at synchronous speed in the ideal model?', options: [['a', 'The supply switches itself off'], ['b', 'Friction becomes too high'], ['c', 'There is no relative motion between the rotor and the field']], answer: 'c',
        right: 'Correct. At synchronous speed there is no relative motion between the rotor and the field, so no rotor current is induced and no torque is produced.',
        wrong: { a: 'The supply is still on. With no relative motion between the rotor and the field, no rotor current is induced and no torque is produced.', b: 'The ideal model has no friction. With no relative motion between the rotor and the field, no rotor current is induced and no torque is produced.' } },
      { prompt: 'A 6-pole motor on 50 Hz runs at 960 rpm. Find the slip as a percentage.', fields: [{ label: 'Slip', value: 4, unit: '%', aliases: ['percent', 'per cent', 'pc'] }],
        right: 'Correct. Ns = 120 × 50 ÷ 6 = 1000 rpm. Slip = (1000 − 960) ÷ 1000 = 4%.', wrong: 'First find Ns = 120 × 50 ÷ 6 = 1000 rpm. Then slip = (1000 − 960) ÷ 1000 = 0.04, which is 4%.' }
    ]
  });
})();
