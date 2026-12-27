/* ENG-EMT-001 · labs/ac-04.js · LESSON-AC-04 · Series RL, RC and RLC
   Ideal parts in series on the supply in shell/course.js. Current is the reference. phi is in degrees: + means current lags. */
(function () {
  'use strict';
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js
  var VOLTS = AU.phaseVolts, ROOT2 = Math.SQRT2;
  var LIVE = 'Live supply ' + VOLTS + ' V. The worked example uses 240 V. ';
  var VR = '#5a3a9c', VL = '#96308c', VC = '#23559e', SUPPLY = '#14232b', ZED = '#1c6b3c';
  /* ---------- small private helpers ---------- */
  var RAD = Math.PI / 180, TAU = Math.PI * 2, FACE = 'px system-ui, -apple-system, "Segoe UI", sans-serif';
  var INK = '#14232b', SOFT = '#4c5d66', LINE = '#c2cdd2', AMP = '#a94b12', VOLT = '#5a3a9c';

  function num(v, places) {
    var t = v.toFixed(places === undefined ? 2 : places);
    if (t.indexOf('.') >= 0) t = t.replace(/0+$/, '').replace(/\.$/, '');
    return t === '-0' ? '0' : t;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function part(p, a, b) { var t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  function poly(c, pts, colour, wide, dash, closed) {
    c.save();
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    if (closed) c.closePath();
    c.lineCap = c.lineJoin = 'round';
    c.setLineDash(dash || []);
    c.strokeStyle = colour;
    c.lineWidth = wide || 2;
    c.stroke();
    c.restore();
  }
  function fill(c, pts, colour, edge) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.closePath();
    c.fillStyle = colour;
    c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1; c.stroke(); }
  }
  // Arrow with an optional dashed shaft. Very short arrows shrink their head so the tip stays true.
  function arrow(c, x1, y1, x2, y2, colour, wide, dash) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 1) return;
    var ux = dx / len, uy = dy / len, hd = Math.min(5 + wide * 2.2, len);
    poly(c, [[x1, y1], [x2 - ux * hd * 0.8, y2 - uy * hd * 0.8]], colour, wide, dash);
    fill(c, [[x2, y2], [x2 - ux * hd - uy * hd * 0.5, y2 - uy * hd + ux * hd * 0.5], [x2 - ux * hd + uy * hd * 0.5, y2 - uy * hd - ux * hd * 0.5]], colour);
  }
  function text(c, words, x, y, colour, size, align, bold, plain) {
    c.font = (bold ? '700 ' : '600 ') + size + FACE;
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    if (!plain) {
      c.lineJoin = 'round';
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(255,255,255,0.92)';
      c.strokeText(words, x, y);
    }
    c.fillStyle = colour;
    c.fillText(words, x, y);
  }
  function measure(c, words, size) { c.font = '700 ' + size + FACE; return c.measureText(words).width; }
  // Puts each label by its anchor, inside the box, in the spot that overlaps the others least.
  function tagger(c, bx, by, bw, bh) {
    var used = [], spots = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1], [1, -2], [-1, -2], [1, 2], [-1, 2], [0, -2.4], [0, 2.4]];
    function put(words, x, y, colour, size, first) {
      var tw = measure(c, words, size) + 4, th = size + 5, best = null, order = first ? [first].concat(spots) : spots;
      order.forEach(function (p, n) {
        var tx = clamp(x + p[0] * (tw / 2 + 9), bx + tw / 2 + 2, bx + bw - tw / 2 - 2);
        var ty = clamp(y + p[1] * (th / 2 + 7), by + th / 2, by + bh - th / 2);
        var cost = n * 6;
        used.forEach(function (u) {
          var ox = Math.min(tx + tw / 2, u[0] + u[2] / 2) - Math.max(tx - tw / 2, u[0] - u[2] / 2);
          var oy = Math.min(ty + th / 2, u[1] + u[3] / 2) - Math.max(ty - th / 2, u[1] - u[3] / 2);
          if (ox > 0 && oy > 0) cost += (u[4] ? 3000 : 200) + ox * oy;
        });
        if (Math.abs(tx - x) < tw / 2 && Math.abs(ty - y) < th / 2) cost += 60; // sitting on its own tip
        if (!best || cost < best[0]) best = [cost, tx, ty];
      });
      used.push([best[1], best[2], tw, th, true]);
      text(c, words, best[1], best[2], colour, size, 'center', true);
    }
    // Keep labels off a drawn line.
    put.avoid = function (x1, y1, x2, y2) {
      var n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 14));
      for (var i = 0; i <= n; i++) used.push([x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, 7, 7]);
    };
    return put;
  }
  /* ---------- painter's 3D on top of g.project ---------- */
  // Sizes are in scene units, u pixels each. y is positive down, so "up" is negative.
  function solid(c, g, cx, cy, u) {
    var jobs = [], ghost = 1, zero = g.project(0, 0, 0)[2];
    function P(x, y, z) { var p = g.project(x * u, y * u, z * u); return [cx + p[0], cy + p[1], p[2]]; }
    function lean(n) { return (g.project(n[0] * 40, n[1] * 40, n[2] * 40)[2] - zero) / 40; } // above 0 faces the viewer
    function job(z, f) { var a = ghost; jobs.push([z, jobs.length, function () { c.globalAlpha = a; f(); c.globalAlpha = 1; }]); }
    function tint(rgb, n) {
      var k = 0.74 - 0.24 * n[1] + 0.16 * Math.max(0, lean(n));
      return 'rgb(' + rgb.map(function (v) { return Math.round(clamp(v * k, 0, 255)); }).join(',') + ')';
    }
    function face(pts, n, rgb, edge) {
      if (lean(n) <= 0) return;
      var q = pts.map(function (p) { return P(p[0], p[1], p[2]); }), z = 0;
      q.forEach(function (p) { z += p[2] / q.length; });
      var shade = tint(rgb, n);
      job(z, function () { fill(c, q, shade, edge || shade); });
    }
    var api = {
      P: P, job: job, lean: lean,
      ghost: function (a) { ghost = a; },
      box: function (x0, y0, z0, x1, y1, z1, rgb, edge) {
        face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], rgb, edge);
        face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], rgb, edge);
        face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], rgb, edge);
        face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], rgb, edge);
        face([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], rgb, edge);
      },
      // axis is 'x', 'y' or 'z'. bands is an optional list of [from, to, rgb] along the axis.
      tube: function (axis, x, y, z, r, half, rgb, bands, sides) {
        function at(l, a, rr) {
          var p = rr * Math.cos(a), q = rr * Math.sin(a);
          return axis === 'x' ? [x + l, y + p, z + q] : axis === 'y' ? [x + p, y + l, z + q] : [x + p, y + q, z + l];
        }
        function way(l, a) {
          var p = Math.cos(a), q = Math.sin(a);
          return l ? (axis === 'x' ? [l, 0, 0] : axis === 'y' ? [0, l, 0] : [0, 0, l]) : axis === 'x' ? [0, p, q] : axis === 'y' ? [p, 0, q] : [p, q, 0];
        }
        var n = sides || 20, i;
        (bands || [[-half, half, rgb]]).forEach(function (b) {
          for (i = 0; i < n; i++) {
            var a = i / n * TAU, e = (i + 1) / n * TAU;
            face([at(b[0], a, r), at(b[1], a, r), at(b[1], e, r), at(b[0], e, r)], way(0, (a + e) / 2), b[2]);
          }
        });
        [-1, 1].forEach(function (s) {
          var ring = [];
          for (i = 0; i < n; i++) ring.push(at(s * half, i / n * TAU, r));
          face(ring, way(s, 0), rgb, 'rgba(20,35,43,0.35)');
        });
      },
      wire: function (pts, colour, wide) {
        for (var i = 1; i < pts.length; i++) (function (a, b) {
          job((a[2] + b[2]) / 2, function () { poly(c, [a, b], colour, wide); });
        })(P.apply(null, pts[i - 1]), P.apply(null, pts[i]));
      },
      flush: function () {
        jobs.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (j) { j[2](); });
        jobs = [];
      }
    };
    return api;
  }
  // How flat a level circle looks at this camera tilt, and how tall an upright does.
  function squash(g) {
    var up = clamp(Math.abs(g.project(0, 100, 0)[1] - g.project(0, 0, 0)[1]) / 100, 0, 1);
    return { up: up, flat: Math.sqrt(1 - up * up) };
  }

  function model(s) {
    var xl = s.kind === 'RC' ? 0 : s.xl, xc = s.kind === 'RL' ? 0 : s.xc, x = xl - xc;
    var z = Math.hypot(s.res, x), i = VOLTS / z, phi = Math.atan2(x, s.res) / RAD, sin = Math.sin(s.phase * RAD), cos = Math.cos(s.phase * RAD);
    var way = Math.abs(phi) < 0.05 ? 'in phase' : phi > 0 ? 'lagging' : 'leading';
    return {
      supplyVolts: VOLTS, supplyHz: AU.hertz, xl: xl, xc: xc, x: x, z: z, amps: i, phi: phi, way: way, angle: way === 'in phase' ? '0° in phase' : num(Math.abs(phi), 1) + '° ' + way,
      vr: i * s.res, vl: i * xl, vc: i * xc,
      // Instantaneous volts at this moment: current is the reference, so vR follows sine and vL and vC follow cosine.
      nowR: ROOT2 * i * s.res * sin, nowL: ROOT2 * i * xl * cos, nowC: -ROOT2 * i * xc * cos, now: ROOT2 * VOLTS * Math.sin((s.phase + phi) * RAD)
    };
  }
  function hasL(s) { return s.kind !== 'RC'; }
  function hasC(s) { return s.kind !== 'RL'; }

  function read(s, d) {
    var out = [['Impedance Z', num(d.z, 1) + ' Ω'], ['Current', num(d.amps) + ' A'], ['Current angle', d.angle], ['VR', num(d.vr, 1) + ' V']];
    if (hasL(s)) out.push(['VL', num(d.vl, 1) + ' V']);
    if (hasC(s)) out.push(['VC', num(d.vc, 1) + ' V']);
    return out;
  }
  function facts(s, d) {
    return 'Series ' + s.kind + ' circuit on ' + VOLTS + ' volts. Impedance ' + num(d.z, 1) + ' ohms, current ' + num(d.amps) + ' amps, ' +
      (d.way === 'in phase' ? 'in phase with the voltage' : num(Math.abs(d.phi), 1) + ' degrees ' + d.way) + '. VR ' + num(d.vr, 1) + ' volts along the current' +
      (hasL(s) ? ', VL ' + num(d.vl, 1) + ' volts a quarter turn ahead' : '') + (hasC(s) ? ', VC ' + num(d.vc, 1) + ' volts a quarter turn behind' : '') + '.';
  }

  /* ---------- triangles ---------- */
  // 1 = tip to tail, 0 = all from one point. Starts and ends on the finished triangle.
  function folded(phase) { return phase < 180 ? 1 - part(phase, 60, 120) : part(phase, 180, 300); }
  function stage(f) { return f > 0.999 ? 'tip to tail' : f < 0.001 ? 'all from one point' : 'moving'; }

  function voltages(c, x, y, w, h, s, d, size) {
    var f = folded(s.phase), up = d.vl, down = d.vc, above = up ? 10 : size + 14, below = down ? 10 : size + 14, room = h - above - below;
    var k = Math.min((w - 92) / d.vr, room / (up + down)), ox = x + (w - 40 - d.vr * k) / 2, oy = y + above + (room - (up + down) * k) / 2 + up * k;
    var put = tagger(c, x, y, w, h), rx = ox + d.vr * k, lx = ox + (rx - ox) * f, both = hasL(s) && hasC(s), ly = oy - d.vl * k;
    var side = both ? 11 * f : 0, cx = lx + side, cy = both ? oy + (ly - oy) * f : oy, end = oy - (d.vl - d.vc) * k;
    if (f > 0.02) { // shaded triangle and the supply phasor close it
      c.globalAlpha = f;
      fill(c, [[ox, oy], [rx, oy], [rx, end]], 'rgba(90,58,156,0.09)');
      c.globalAlpha = 1;
    }
    arrow(c, ox, oy, Math.min(rx + 34, x + w - 6), oy, AMP, 2);
    arrow(c, ox, oy, rx, oy, VR, 5);
    if (hasL(s)) arrow(c, lx, oy, lx, ly, VL, 4);
    if (hasC(s)) arrow(c, cx, cy, cx, cy + d.vc * k, VC, 4, [9, 5]);
    if (both && f > 0.5) poly(c, [[lx, ly], [cx, ly]], SOFT, 1.2, [2, 3]);
    if (both && f > 0.5) poly(c, [[cx, end], [rx, end]], SOFT, 1.2, [2, 3]);
    if (f > 0.02) {
      c.globalAlpha = f;
      arrow(c, ox, oy, rx, end, SUPPLY, 4);
      c.globalAlpha = 1;
    }
    if (f > 0.999) wedge(c, ox, oy, Math.min(26, d.vr * k * 0.45), d.phi);
    put.avoid(ox, oy, Math.min(rx + 34, x + w - 6), oy);
    if (hasL(s)) put.avoid(lx, oy, lx, ly);
    if (hasC(s)) put.avoid(cx, cy, cx, cy + d.vc * k);
    if (f > 0.02) put.avoid(ox, oy, rx, end);
    put('VR ' + num(d.vr, 1) + ' V', (ox + rx) / 2, oy, VR, size, d.x >= 0 ? [0, 1] : [0, -1]);
    if (hasL(s)) put('VL ' + num(d.vl, 1) + ' V', lx, both ? oy - d.vl * k * 0.8 : (oy + ly) / 2, VL, size, f > 0.5 ? [1, 0] : [-1, 0]);
    if (hasC(s)) put('VC ' + num(d.vc, 1) + ' V', cx, cy + d.vc * k * (both ? 0.72 : 0.5), VC, size, f > 0.5 ? [1, 0] : [-1, 0]);
    if (f > 0.5) put('Supply ' + VOLTS + ' V', (ox + rx) / 2, (oy + end) / 2, SUPPLY, size, [-1, d.x >= 0 ? -1 : 1]);
    put('I', Math.min(rx + 34, x + w - 6), oy, AMP, size, [0, d.x >= 0 ? 1 : -1]);
    if (f > 0.999 && Math.abs(d.phi) > 0.05 && Math.min(d.vr, Math.abs(d.vl - d.vc)) * k > 60) put('φ', ox + 32 * Math.cos(d.phi / 2 * RAD), oy - 32 * Math.sin(d.phi / 2 * RAD), INK, size, [1, 0]);
  }
  function wedge(c, x, y, r, phi) {
    var pts = [], n;
    if (Math.abs(phi) < 0.05) return;
    for (n = 0; n <= 14; n++) pts.push([x + r * Math.cos(phi * n / 14 * RAD), y - r * Math.sin(phi * n / 14 * RAD)]);
    poly(c, pts, INK, 1.8);
  }
  function impedance(c, x, y, w, h, s, d, size) {
    var pad = size + 14, tall = Math.abs(d.x), up = d.x >= 0, k = Math.min((w - 110) / s.res, (h - pad - 6) / Math.max(tall, 1));
    var ox = x + (w - s.res * k) / 2 - 14, rx = ox + s.res * k, oy = up ? y + (h - pad + 6 + tall * k) / 2 : y + (h + pad - 6 - tall * k) / 2, ey = oy - d.x * k, put = tagger(c, x, y, w, h);
    fill(c, [[ox, oy], [rx, oy], [rx, ey]], 'rgba(28,107,60,0.10)');
    poly(c, [[ox, oy], [rx, oy]], VR, 4);
    if (tall > 0) poly(c, [[rx, oy], [rx, ey]], up ? VL : VC, 4, up ? [] : [9, 5]);
    poly(c, [[ox, oy], [rx, ey]], ZED, 4);
    wedge(c, ox, oy, Math.min(26, s.res * k * 0.45), d.phi);
    put.avoid(ox, oy, rx, oy);
    put.avoid(rx, oy, rx, ey);
    put.avoid(ox, oy, rx, ey);
    put('R ' + num(s.res) + ' Ω', (ox + rx) / 2, oy, VR, size, [0, up ? 1 : -1]);
    put((s.kind === 'RLC' ? 'X ' : up ? 'XL ' : 'XC ') + num(tall) + ' Ω', rx, (oy + ey) / 2, up ? VL : VC, size, [1, 0]);
    put('Z ' + num(d.z, 1) + ' Ω', (ox + rx) / 2, (oy + ey) / 2, ZED, size, [-1, up ? -1 : 1]);
    if (Math.abs(d.phi) > 0.05 && Math.min(s.res, tall) * k > 60) put('φ', ox + 32 * Math.cos(d.phi / 2 * RAD), oy - 32 * Math.sin(d.phi / 2 * RAD), INK, size, [1, 0]);
  }
  function panel(c, x, y, w, h, title, size) {
    c.fillStyle = '#fff';
    c.fillRect(x, y, w, h);
    c.strokeStyle = LINE;
    c.lineWidth = 1;
    c.strokeRect(x, y, w, h);
    text(c, title, x + 8, y + 13, INK, size, 'left', true, true);
  }
  function draw2(c, w, h, s, d) {
    var wide = w >= 560, size = wide ? 15 : 13, vw = wide ? Math.round(w * 0.55) - 6 : w - 8, vh = wide ? h - 8 : Math.round(h * 0.58) - 6;
    var ix = wide ? vw + 10 : 4, iy = wide ? 4 : vh + 8, iw = w - ix - 4, ih = h - iy - 4, f = folded(s.phase), foot = size + 10;
    panel(c, 4, 4, vw, vh, 'Voltages: ' + stage(f), size);
    voltages(c, 4, 26, vw, vh - 24, s, d, size);
    panel(c, ix, iy, iw, ih, 'Impedance', size);
    text(c, 'φ ' + d.angle, ix + iw - 8, iy + 13, INK, size, 'right', true, true);
    if (s.kind === 'RLC') {
      impedance(c, ix, iy + 22, iw, ih - 22 - foot, s, d, size);
      text(c, 'X = ' + s.xl + ' − ' + s.xc + ' = ' + (d.x < 0 ? '−' : '') + num(Math.abs(d.x)) + ' Ω', ix + iw / 2, iy + ih - foot / 2 - 1, INK, size, 'center', true, true);
    } else impedance(c, ix, iy + 22, iw, ih - 24, s, d, size);
  }

  /* ---------- phasor clock ---------- */
  function draw3(c, w, h, s, d, g) {
    var size = w >= 520 ? 15 : 13, head = size + 12, strip = w >= 520 ? 66 : 58, room = h - head - strip - 6, lie = squash(g);
    var u = Math.min((w - 70) / 2.5, room / (2.72 * lie.up + 0.9 * lie.flat)), cx = w / 2, cy = head + room / 2 - 0.13 * u * lie.up;
    var kit = solid(c, g, cx, cy, u), front = kit.lean([0, 0, 1]), most = Math.max(VOLTS, d.vr, d.vl, d.vc), n;

    // Stand and case.
    kit.box(-0.62, 1.32, -0.38, 0.62, 1.42, 0.38, [96, 112, 122], 'rgba(20,35,43,0.4)');
    kit.flush();
    function post() { kit.box(-0.1, 1.0, -0.16, 0.1, 1.32, -0.06, [120, 136, 146], 'rgba(20,35,43,0.3)'); kit.flush(); }
    if (front >= 0) post(); // it stands behind the dial
    function rim(r, a, z) { return [r * Math.cos(a), r * Math.sin(a), z]; }
    function plate(z, r, colour, edge, bias) {
      var pts = [], a;
      for (a = 0; a < 48; a++) pts.push(kit.P.apply(null, rim(r, a / 48 * TAU, z)));
      kit.job(kit.P(0, 0, z)[2] + bias, function () { fill(c, pts, colour, edge); });
    }
    // The dial is a thin disc, so a whole-layer order is exact: far side first, whichever side that is.
    var near = front >= 0 ? 1 : -1;
    plate(-0.05 * near, 1.14, '#7f929b', '#4c5d66', -1000);
    for (n = 0; n < 48; n++) (function (a, b) {
      var m = (a + b) / 2, dir = [Math.cos(m), Math.sin(m), 0];
      if (kit.lean(dir) <= 0) return;
      var q = [rim(1.14, a, -0.05), rim(1.14, b, -0.05), rim(1.14, b, 0.05), rim(1.14, a, 0.05)].map(function (p) { return kit.P.apply(null, p); });
      kit.job(-900, function () { fill(c, q, '#94a5ad', '#94a5ad'); });
    })(n / 48 * TAU, (n + 1) / 48 * TAU);
    plate(0.05 * near, 1.14, '#c9d5da', '#4c5d66', -800);
    plate(0.05 * near, 1.05, front >= 0 ? '#ffffff' : '#edf2f4', LINE, -700);
    kit.job(-600, function () {
      for (var t = 0; t < 24; t++) {
        var a = t / 24 * TAU, long = t % 6 === 0 ? 0.13 : 0.06, z = 0.05 * near;
        poly(c, [kit.P.apply(null, rim(1.03, a, z)), kit.P.apply(null, rim(1.03 - long, a, z))], '#8a9aa2', t % 6 === 0 ? 2 : 1);
      }
    });

    // Hands lie on layers along the shaft. Clear dial: from behind they show through, turning the other way.
    var tips = [];
    function hand(name, volts, deg, z, colour, wide, dash) {
      var len = Math.max(0.02, volts / most * 0.98), a = deg * RAD, hd = Math.min(0.2, len), ca = Math.cos(a), sa = Math.sin(a), hw = wide * 2.3;
      function at(l, side, dz) { return kit.P(l * ca - side * sa, -(l * sa + side * ca), z + (dz || 0)); }
      var shape = [[0, wide], [len - hd, wide], [len - hd, hw], [len, 0], [len - hd, -hw], [len - hd, -wide], [0, -wide]];
      var order = z * near * 100;
      kit.job(order, function () {
        c.globalAlpha = front >= 0 ? 1 : 0.62;
        fill(c, shape.map(function (p) { return at(p[0], p[1], -0.035 * near); }), 'rgba(20,35,43,0.45)');
        fill(c, shape.map(function (p) { return at(p[0], p[1]); }), colour, colour);
        if (dash) for (var k = 0.12; k < len - hd - 0.04; k += 0.13) poly(c, [at(k, -wide * 0.9), at(k + 0.05, wide * 0.9)], '#fff', 2);
        c.globalAlpha = 1;
      });
      tips.push([name + ' ' + num(volts, volts >= 100 ? 0 : 1) + ' V', at(len, 0), colour, at(0, 0)]);
    }
    hand('VR', d.vr, s.phase, 0.12, VR, 0.032);
    if (hasL(s)) hand('VL', d.vl, s.phase + 90, 0.18, VL, 0.032);
    if (hasC(s)) hand('VC', d.vc, s.phase - 90, 0.24, VC, 0.032, true);
    hand('Supply', VOLTS, s.phase + d.phi, 0.3, SUPPLY, 0.024);
    // VR tip to V tip: what is left of VL against VC.
    var ra = s.phase * RAD, va = (s.phase + d.phi) * RAD, rl = d.vr / most * 0.98, vlen = VOLTS / most * 0.98;
    var link = [kit.P(rl * Math.cos(ra), -rl * Math.sin(ra), 0.21), kit.P(vlen * Math.cos(va), -vlen * Math.sin(va), 0.21)];
    kit.job(21 * near, function () { poly(c, link, SOFT, 1.8, [4, 4]); });
    var mark = kit.P(1.1 * Math.cos(ra), -1.1 * Math.sin(ra), 0.07), hub = kit.P(0, 0, 0.36);
    var root = kit.P(0, 0, 0.05);
    kit.job(0, function () { poly(c, [root, hub], '#8a6a2a', Math.max(4, u * 0.05)); });
    kit.job(40 * near, function () { c.beginPath(); c.arc(hub[0], hub[1], Math.max(4, u * 0.055), 0, TAU); c.fillStyle = '#d9a441'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); });
    kit.job(45, function () { c.beginPath(); c.arc(mark[0], mark[1], 6, 0, TAU); c.fillStyle = AMP; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); });
    kit.flush();
    if (front < 0) post();

    var put = tagger(c, 2, head - 2, w - 4, room + 4), mid = kit.P(0, 0, 0.2);
    tips.forEach(function (t) { put.avoid(t[3][0], t[3][1], t[1][0], t[1][1]); });
    var foot = kit.P(-0.6, 1.36, 0.38), toe = kit.P(0.6, 1.36, 0.38);
    put.avoid(foot[0], foot[1], toe[0], toe[1]);
    put.avoid(mark[0], mark[1], mark[0] + 1, mark[1]);
    put.avoid(hub[0], hub[1], hub[0] + 1, hub[1]);
    tips.forEach(function (t) {
      var dx = t[1][0] - mid[0], dy = t[1][1] - mid[1];
      put(t[0], t[1][0], t[1][1], t[2], size, Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? 1 : -1, 0] : [0, dy > 0 ? 1 : -1]);
    });
    put('I', mark[0], mark[1], AMP, size);
    var side = Math.abs(front) < 0.3 ? 'Side view: turn to see the dial' : front > 0 ? 'Front: hands turn anticlockwise' : 'Behind: hands look clockwise';
    text(c, side, w / 2, size * 0.5 + 5, INK, size, 'center', true);
    now(c, 4, h - strip, w - 8, strip - 4, s, d, w >= 520 ? 14 : 12);
  }
  // Volts at this instant. The parts always add to the supply, even when VL or VC is bigger than it.
  function now(c, x, y, w, h, s, d, size) {
    var cols = [['vR', d.nowR, VR]], big = ROOT2 * Math.max(VOLTS, d.vr, d.vl, d.vc);
    if (hasL(s)) cols.push(['vL', d.nowL, VL]);
    if (hasC(s)) cols.push(['vC', d.nowC, VC]);
    cols.push(['Supply', d.now, SUPPLY]);
    c.fillStyle = '#fff';
    c.fillRect(x, y, w, h);
    c.strokeStyle = LINE;
    c.lineWidth = 1;
    c.strokeRect(x, y, w, h);
    var each = w / cols.length;
    cols.forEach(function (q, n) {
      var mx = x + each * (n + 0.5), half = each / 2 - 12, v = Math.round(q[1]);
      text(c, q[0], mx, y + size * 0.5 + 5, q[2], size, 'center', true, true);
      poly(c, [[mx - half, y + h / 2 + 2], [mx + half, y + h / 2 + 2]], '#dde5e8', 6);
      poly(c, [[mx, y + h / 2 + 2], [mx + half * q[1] / big, y + h / 2 + 2]], q[2], 6);
      text(c, (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' V', mx, y + h - size * 0.5 - 4, INK, size, 'center', true, true);
      if (n) text(c, n === cols.length - 1 ? '=' : '+', x + each * n, y + h - size * 0.5 - 4, SOFT, size, 'center', true, true);
    });
  }

  // Fewest decimals that still give the printed current on a calculator.
  function divisor(ohms, amps) {
    for (var p = 1; p < 6; p++) if (num(VOLTS / Number(ohms.toFixed(p))) === num(amps)) return num(ohms, p);
    return num(ohms, 6);
  }
  function sum(s, d) {
    var z = divisor(d.z, d.amps);
    var x = s.kind === 'RLC' ? 'X = ' + s.xl + ' − ' + s.xc + ' = ' + (d.x < 0 ? '−' : '') + num(Math.abs(d.x)) + ' Ω;  ' : '';
    return x + 'Z = √(' + num(s.res) + '² + ' + num(Math.abs(d.x)) + '²) = ' + z + ' Ω;  I = ' + VOLTS + ' ÷ ' + z + ' = ' + num(d.amps) + ' A;  φ = ' + d.angle;
  }
  function status(s, d) {
    var why = d.way === 'in phase' ? 'XL and XC cancel, so the current is in phase.' : d.way === 'lagging' ? 'Inductive overall, so the current lags the voltage.' : 'Capacitive overall, so the current leads the voltage.';
    return LIVE + 'VR = ' + num(d.vr, 1) + ' V' + (hasL(s) ? ', VL = ' + num(d.vl, 1) + ' V' : '') + (hasC(s) ? ', VC = ' + num(d.vc, 1) + ' V' : '') + '. ' + why;
  }

  ECD.lab({
    id: 'ac-04',
    outcome: 'The apprentice can draw the impedance and voltage triangles for a series circuit, calculate impedance, current and phase angle, and say whether the circuit is lagging or leading.',
    term: 'Impedance (Z) is the total opposition of resistance and reactance together, in ohms. A phasor is an arrow. Its length is the size of a voltage or current and its angle shows its timing.',
    topic: 'general AC circuit theory',
    mapping: 'Course link: LESSON-PHASE-03, R/L/C lead-lag. Follows LESSON-AC-03 and leads to LESSON-AC-05. Unit mapping: UEE30820. UEEEL0020 Element 2, PC 2.4. Knowledge: RC and RL series a.c. circuits (impedance and impedance triangle, voltage triangle); RLC series. Performance: impedance triangle; phasor diagrams for series RC, RL and RLC; total impedance for series RLC.',
    notes: [
      { title: 'One current, several voltages', body: ['In a series circuit the same current flows through every part. That makes current the reference, drawn straight along.', 'VR lines up with the current. VL is a quarter turn ahead of it. VC is a quarter turn behind it. Phasors turn anticlockwise, so ahead is drawn up and behind is drawn down.'] },
      { title: 'Add them tip to tail', body: ['The voltages do not peak together, so plain addition gives the wrong total. Join the arrows tip to tail. The gap from start to finish is the supply voltage.', 'V = √(VR² + (VL − VC)²).'] },
      { title: 'The impedance triangle', body: ['Divide every side of the voltage triangle by the current. The shape and the angle stay the same, and the sides become ohms.', 'Z = √(R² + X²), where X = XL − XC. The angle is φ = tan⁻¹(X ÷ R).'] },
      { title: 'Lagging or leading', body: ['XL bigger than XC: the current lags the voltage. XC bigger than XL: the current leads the voltage.', 'VL and VC act in opposite directions and partly cancel. That is why VL or VC alone can be bigger than the supply voltage.'] },
      { title: 'On the job', body: ['A fluorescent or discharge-lamp ballast in series with its lamp is a series RL circuit. Resistance and reactance together set the current.', 'Trade habit: sketch the circuit and label every value with its unit before starting the sum. The voltage across a coil or capacitor can be higher than the supply, so check instrument ratings and follow isolation and discharge procedures.'] },
      { title: 'Voltage and standards', body: [AU.note, 'The live views use ' + AU.phaseVolts + ' V, ' + AU.hertz + ' Hz. The worked example is labelled 240 V. Use these figures for practice. They do not set limits for a real installation.', AU.standard, AU.otherStandard] }
    ],
    state: { kind: 'RL', res: 30, xl: 40, xc: 50 },
    controls: [
      { key: 'kind', label: 'Series circuit', options: [['RL', 'RL'], ['RC', 'RC'], ['RLC', 'RLC']] },
      { key: 'res', label: 'Resistance R', min: 20, max: 80, step: 2, unit: 'Ω' },
      { key: 'xl', label: 'Reactance XL', min: 10, max: 80, step: 2, unit: 'Ω', show: hasL },
      { key: 'xc', label: 'Reactance XC', min: 10, max: 80, step: 2, unit: 'Ω', show: hasC },
      { label: 'Load worked RL', action: function () { return { kind: 'RL', res: 30, xl: 40 }; }, parts: ['calc'] },
      { label: 'Load worked RLC', action: function () { return { kind: 'RLC', res: 24, xl: 18, xc: 50 }; }, parts: ['calc'] }
    ],
    model: model, speed: 45, step: 30,
    teach: {
      lead: 'The voltages in a series circuit, joined tip to tail. They fold into a triangle with the same angle as the impedance triangle.',
      caption: 'Copper arrow: current, the reference. The arrows separate, then fold back tip to tail. VL and VC are drawn slightly apart so both can be seen. Dashed blue: capacitor. Volts and ohms use separate scales.',
      hint: 'Pick RLC, then make XC bigger than XL. The triangle flips down and the current leads.',
      draw: draw2, read: read,
      describe: function (s, d) { return facts(s, d) + ' The voltage arrows are ' + { 'tip to tail': 'joined tip to tail and close on the ' + VOLTS + ' volt supply', 'all from one point': 'all drawn from one point', moving: 'moving between one point and tip to tail' }[stage(folded(s.phase))] + '. The impedance triangle has the same angle.'; }
    },
    rig: {
      title: 'Phasor clock',
      lead: 'The hands are the voltage drops. They are fixed to each other and turn together once per cycle.',
      caption: 'Hand length is RMS voltage. The copper dot marks the current. VL and VC always point opposite ways, and the dashed line is what is left after they cancel. The bars show the volts at this instant, rounded to whole volts. Slowed right down.',
      hint: 'Swipe to walk around the clock. Step jumps 30° at a time.',
      studio: { make: 'createPhasor' },
      draw: draw3, read: read,
      describe: function (s, d) {
        return facts(s, d) + (s.kind === 'RLC' ? ' VL and VC point in opposite directions.' : '') + ' The current hand position is ' + num(s.phase, 0) + ' degrees. At this instant the resistor has ' + Math.round(d.nowR) + ' volts' +
          (hasL(s) ? ', the inductor ' + Math.round(d.nowL) + ' volts' : '') + (hasC(s) ? ', the capacitor ' + Math.round(d.nowC) + ' volts' : '') + ' and the supply ' + Math.round(d.now) + ' volts.';
      }
    },
    calc: {
      title: 'Calculate impedance, current and angle',
      intro: 'Worked example: two series circuits on a 240 V site supply. First RL with R = 30 Ω and XL = 40 Ω. Then RLC with R = 24 Ω, XL = 18 Ω and XC = 50 Ω.',
      basis: 'Illustrative example only. Ideal parts at the 240 V still very standard on site. The live sum uses the ' + VOLTS + ' V nominal supply, so its amps are a little lower. The arithmetic is not a design limit or a standards value.',
      steps: [
        { title: 'RL: find the impedance', math: 'Z = √(R² + XL²) = √(30² + 40²) = 50 Ω', say: 'R and XL are the two short sides of a right-angled triangle. Z is the long side.' },
        { title: 'RL: find the current', math: 'I = V ÷ Z = 240 ÷ 50 = 4.8 A', say: 'The same current flows through both parts.' },
        { title: 'RL: find the angle', math: 'φ = tan⁻¹(XL ÷ R) = tan⁻¹(40 ÷ 30) = 53.1° lagging', say: 'The circuit is inductive, so the current lags the voltage.' },
        { title: 'RL: find the voltage drops', math: 'VR = 4.8 × 30 = 144 V;  VL = 4.8 × 40 = 192 V', say: 'Check: √(144² + 192²) = 240 V, the supply.', answer: true },
        { title: 'RLC: find the net reactance', math: 'X = XL − XC = 18 − 50 = −32 Ω', say: 'The minus sign means the capacitor part is bigger. Use 32 Ω for the size.' },
        { title: 'RLC: find the impedance', math: 'Z = √(R² + X²) = √(24² + 32²) = 40 Ω', say: 'Only the net reactance goes into the triangle.' },
        { title: 'RLC: find the current and angle', math: 'I = 240 ÷ 40 = 6 A;  φ = tan⁻¹(32 ÷ 24) = 53.1° leading', say: 'XC is bigger than XL, so the current leads the voltage.' },
        { title: 'RLC: find the voltage drops', math: 'VR = 6 × 24 = 144 V;  VL = 6 × 18 = 108 V;  VC = 6 × 50 = 300 V', say: 'VC is bigger than the supply. Check: √(144² + (108 − 300)²) = 240 V.', answer: true }
      ],
      sum: sum, status: status
    },
    check: [
      {
        prompt: 'In a series RLC circuit, why can VC be larger than the supply voltage?',
        options: [
          ['extra', 'The capacitor makes extra energy and adds it to the supply'],
          ['cancel', 'VL and VC act in opposite directions and partly cancel'],
          ['more', 'More current flows through the capacitor than through the resistor']
        ],
        answer: 'cancel',
        right: 'Correct. VL and VC act in opposite directions and partly cancel, so each can be bigger than the supply while the total of VR and (VL − VC) still equals the supply voltage.',
        wrong: { extra: 'A capacitor only stores energy and gives it back. Look at the directions of VL and VC.', more: 'In a series circuit the same current flows through every part. Look at the directions of VL and VC.' }
      },
      {
        prompt: 'How do you tell lagging from leading in a series RLC circuit?',
        options: [
          ['size', 'Compare XL with XC: XL bigger means the current lags, XC bigger means it leads'],
          ['swap', 'Compare XL with XC: XL bigger means the current leads, XC bigger means it lags'],
          ['res', 'Compare R with Z: a bigger R means the current leads']
        ],
        answer: 'size',
        right: 'Correct. If XL is bigger than XC the current lags the voltage (lagging). If XC is bigger than XL the current leads the voltage (leading).',
        wrong: { swap: 'That is the wrong way around. In an inductor the current lags. In a capacitor it leads.', res: 'R changes the size of the angle, not its direction. The larger reactance decides lagging or leading.' }
      },
      {
        prompt: 'A series RC circuit has R = 40 Ω and XC = 30 Ω on 240 V. Find Z and I.',
        fields: [
          { label: 'Impedance Z', value: 50, unit: 'Ω', aliases: ['ohm', 'ohms'] },
          { label: 'Current I', value: 4.8, unit: 'A', aliases: ['amp', 'amps'] }
        ],
        right: 'Correct. Z = √(40² + 30²) = 50 Ω. I = 240 ÷ 50 = 4.8 A, leading, because the circuit is capacitive.',
        wrong: 'Not quite. Use Z = √(R² + XC²), then I = 240 ÷ Z. R and XC do not add directly.'
      }
    ]
  });
})();
