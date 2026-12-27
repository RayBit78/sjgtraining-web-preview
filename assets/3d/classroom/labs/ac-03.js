/* ENG-EMT-001 · labs/ac-03.js · LESSON-AC-03 · Pure R, L and C in AC circuits
   Ideal single parts on the supply in shell/course.js. lead is in degrees: + means current leads voltage. */
(function () {
  'use strict';
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js
  var VOLTS = AU.phaseVolts;
  var LIVE = 'Live supply ' + VOLTS + ' V. The worked example uses 240 V. ';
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
  // Charge in a wire shuffles back and forth. Its shift is the build-up of the current, so it trails the current by a quarter cycle.
  function shuffle(kit, c, pts, amps, lead, phase, r, space) {
    var lens = [0], i;
    for (i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
    var all = lens[lens.length - 1], count = Math.max(1, Math.round(all / (space || 0.3))), gap = all / count;
    var shift = amps < 0.005 ? 0 : -Math.cos((phase + lead) * RAD) * (0.05 + 0.2 * amps / (amps + 6));
    for (var k = 0; k < count; k++) {
      var t = (((k + 0.5) * gap + shift) % all + all) % all, n = 1;
      while (n < lens.length - 1 && lens[n] < t) n++;
      var f = (t - lens[n - 1]) / (lens[n] - lens[n - 1] || 1), a = pts[n - 1], b = pts[n];
      (function (p) {
        kit.job(p[2] + 1.5, function () {
          c.beginPath();
          c.arc(p[0], p[1], r, 0, TAU);
          c.fillStyle = '#fff';
          c.fill();
          c.strokeStyle = AMP;
          c.lineWidth = 2;
          c.stroke();
        });
      })(kit.P(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f));
    }
  }
  // Three labels share the width in the same left to right order as the parts, so they never sit on each other.
  function slots(c, w, y, items, size) {
    var each = w / items.length, out = [];
    items.map(function (q, n) { return [q, n]; }).sort(function (a, b) { return Math.round(a[0].x / 3) - Math.round(b[0].x / 3) || a[1] - b[1]; }).forEach(function (r, n) {
      var q = r[0], x = each * (n + 0.5);
      poly(c, [[x, y + size * 1.5 + 9], [q.x, q.y]], q.on ? INK : '#8a9aa2', q.on ? 1.6 : 1.1);
      c.beginPath();
      c.arc(q.x, q.y, 2.6, 0, TAU);
      c.fillStyle = q.on ? INK : '#8a9aa2';
      c.fill();
      text(c, q.name, x, y, q.on ? INK : SOFT, size, 'center', true);
      text(c, q.note, x, y + size + 4, q.on ? q.colour || AMP : SOFT, size, 'center', q.on);
      out.push({ key: q.key, spots: [[q.x / w, q.y], [x / w, y + size / 2]] });
    });
    return out;
  }
  function nearest(hits, x, y) {
    var best = null, far = 0.17;
    hits.forEach(function (q) { q.spots.forEach(function (p) { var d = Math.hypot(p[0] - x, p[1] - y); if (d < far) { far = d; best = q.key; } }); });
    return best;
  }

  function model(s) {
    var w = TAU * s.freq, xl = w * s.henry, xc = 1e6 / (w * s.micro);
    function make(key, name, sign, size, ohms, lead) {
      var i = Math.sin((s.phase + lead) * RAD);
      return {
        key: key, name: name, sign: sign, size: size, ohms: ohms, amps: VOLTS / ohms, lead: lead, now: Math.abs(i) < 1e-9 ? 0 : i,
        timing: lead ? (lead < 0 ? 'lags' : 'leads') + ' 90°' : 'in phase'
      };
    }
    var items = [
      make('R', 'Resistor', 'R', num(s.ohms) + ' Ω', s.ohms, 0),
      make('L', 'Inductor', 'XL', num(s.henry) + ' H', xl, -90),
      make('C', 'Capacitor', 'XC', num(s.micro) + ' µF', xc, 90)
    ];
    var v = Math.sin(s.phase * RAD);
    return { supplyVolts: VOLTS, supplyHz: s.freq, items: items, pick: items.filter(function (q) { return q.key === s.comp; })[0], xl: xl, xc: xc, period: 1000 / s.freq, now: Math.abs(v) < 1e-9 ? 0 : v };
  }

  var SAY = {
    R: 'Current rises and falls in step with the voltage.',
    L: 'Current peaks a quarter cycle after the voltage.',
    C: 'Current peaks a quarter cycle before the voltage.'
  };
  function read(s, d) {
    var q = d.pick;
    return [
      ['Supply', VOLTS + ' V, ' + s.freq + ' Hz'], [q.name, q.size],
      [q.key === 'R' ? 'Resistance' : 'Reactance ' + q.sign, num(q.ohms, 1) + ' Ω'],
      ['Current (RMS)', num(q.amps) + ' A'],
      ['Current timing', q.lead ? (q.lead < 0 ? 'Lags' : 'Leads') + ' voltage by 90°' : 'In phase with voltage'],
      ['One cycle', num(d.period, 1) + ' ms']
    ];
  }
  function way(v) { return Math.abs(v) < 0.02 ? 'zero' : (v > 0 ? 'positive' : 'negative') + (Math.abs(v) > 0.98 ? ' and at its peak' : ''); }
  function describe(s, d) {
    return d.items.map(function (q) { return q.name + ' ' + q.size + ', ' + num(q.ohms, 1) + ' ohms, ' + num(q.amps) + ' amps, ' + (q.lead ? 'current ' + q.timing.replace('°', ' degrees') : 'current in phase') + '.'; }).join(' ') +
      ' Supply ' + VOLTS + ' volts at ' + s.freq + ' hertz. At ' + num(s.phase, 0) + ' degrees the voltage is ' + way(d.now) + ' and the ' + d.pick.name.toLowerCase() + ' current is ' + way(d.pick.now) + '.';
  }

  /* ---------- voltage and current over one cycle ---------- */
  function height(amps) { return 0.32 + 0.46 * amps / (amps + 6); } // always below the voltage wave, so both stay visible
  function trace(c, x, y, w, h, s, d, q) {
    var mid = y + h / 2, top = h / 2 - 3, tall = height(q.amps), pts = { v: [], i: [] }, a;
    function X(deg) { return x + w * deg / 360; }
    [90, 180, 270].forEach(function (t) { poly(c, [[X(t), y], [X(t), y + h]], '#dde5e8', 1); });
    poly(c, [[x, mid], [x + w, mid]], '#8a9aa2', 1);
    for (a = 0; a <= 360; a += 4) {
      pts.v.push([X(a), mid - Math.sin(a * RAD) * top]);
      pts.i.push([X(a), mid - Math.sin((a + q.lead) * RAD) * top * tall]);
    }
    poly(c, pts.v, VOLT, 2.4);
    poly(c, pts.i, AMP, 3, [9, 5]);
    // Quarter-cycle marker between the two positive peaks.
    if (q.lead) {
      var peak = 90 - q.lead, py = mid + top * 0.62;
      poly(c, [[X(90), mid - top], [X(90), py]], VOLT, 1, [2, 3]);
      poly(c, [[X(peak), mid - top * tall], [X(peak), py]], AMP, 1, [2, 3]);
      arrow(c, X(90), py, X(peak), py, INK, 1.6);
      text(c, '¼ cycle', X((90 + peak) / 2), py - 9, INK, 12, 'center', true);
    } else text(c, 'peaks together', X(90), mid + top * 0.55, INK, 12, 'center', true);
    poly(c, [[X(s.phase), y], [X(s.phase), y + h]], INK, 1.4);
    [[d.now * top, VOLT], [q.now * top * tall, AMP]].forEach(function (p) {
      c.beginPath();
      c.arc(X(s.phase), mid - p[0], 4.5, 0, TAU);
      c.fillStyle = p[1];
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 1.5;
      c.stroke();
    });
  }
  function dial(c, x, y, r, s, q) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = '#fff';
    c.fill();
    c.strokeStyle = LINE;
    c.lineWidth = 1.5;
    c.stroke();
    function hand(deg, len, colour, wide, dash) { arrow(c, x, y, x + Math.cos(deg * RAD) * len, y - Math.sin(deg * RAD) * len, colour, wide, dash); }
    hand(s.phase, r - 3, VOLT, 2.6);
    hand(s.phase + q.lead, (r - 3) * height(q.amps), AMP, 3.2);
  }
  function key(c, w, y) {
    var x = w >= 520 ? 14 : 8;
    poly(c, [[x, y], [x + 24, y]], VOLT, 2.4);
    text(c, 'V voltage', x + 30, y, VOLT, 13, 'left', true);
    poly(c, [[x + 108, y], [x + 134, y]], AMP, 3, [9, 5]);
    text(c, 'I current', x + 140, y, AMP, 13, 'left', true);
  }
  function draw2(c, w, h, s, d) {
    var wide = w >= 520, top = 24, foot = 18, each = (h - top - foot) / 3, side = wide ? Math.min(130, each) : 0, pad = wide ? 14 : 8;
    key(c, w, 13);
    if (wide) text(c, 'Arrows and dots show the same moment', w - 8, 13, SOFT, 12, 'right', false);
    d.items.forEach(function (q, n) {
      var y = top + n * each, on = q.key === s.comp, gw = w - pad * 2 - side;
      c.fillStyle = on ? '#fff6ee' : '#ffffff';
      c.fillRect(3, y + 1, w - 6, each - 3);
      c.strokeStyle = on ? AMP : LINE;
      c.lineWidth = on ? 2 : 1;
      c.strokeRect(3, y + 1, w - 6, each - 3);
      text(c, q.key + '  ' + q.size + (q.lead && wide ? '   ' + q.sign + ' = ' + num(q.ohms, 1) + ' Ω' : ''), pad, y + 13, INK, wide ? 14 : 13, 'left', true, true);
      text(c, 'I = ' + num(q.amps) + ' A, ' + q.timing, pad + gw, y + 13, AMP, wide ? 14 : 13, 'right', true, true);
      trace(c, pad, y + 24, gw, each - 32, s, d, q);
      if (wide) dial(c, w - side / 2 - 6, y + each / 2, Math.min(side, each) / 2 - 9, s, q);
    });
    [[0, '0'], [0.5, num(d.period / 2, 1)], [1, num(d.period, 1) + ' ms']].forEach(function (t) {
      text(c, t[1], pad + (w - pad * 2 - side) * t[0], h - 9, SOFT, 12, t[0] === 0 ? 'left' : t[0] === 1 ? 'right' : 'center', false, true);
    });
  }

  /* ---------- the bench ---------- */
  var hits = [], SPOT = { R: [-1.12, 0.42], L: [0, -0.98], C: [1.12, 0.42] };
  function draw3(c, w, h, s, d, g) {
    var size = w >= 520 ? 14 : 12, head = size * 2 + 18, strip = clamp(h * 0.23, 70, 104), room = h - head - strip - 8, lie = squash(g);
    var u = Math.min((w - 12) / 3.7, room / (3.6 * lie.flat + 1.0 * lie.up)), cx = w / 2, cy = head + room / 2 + 0.36 * lie.up * u;
    var kit = solid(c, g, cx, cy, u), COPPER = '#b8622a', on = s.comp;

    kit.tube('y', 0, 0.1, 0, 1.78, 0.08, [214, 222, 226], null, 44);
    kit.flush();
    d.items.forEach(function (q) { // ring under the chosen part
      var p = SPOT[q.key], ring = [], a;
      for (a = 0; a <= 360; a += 12) ring.push(kit.P(p[0] + 0.62 * Math.cos(a * RAD), 0.015, p[1] + 0.62 * Math.sin(a * RAD)));
      fill(c, ring, q.key === on ? '#ffe3cb' : '#e8eef0', q.key === on ? AMP : LINE);
    });

    var turns = Math.round(5 + s.henry * 10), coil = [], t;
    for (t = 0; t <= turns * 15; t++) { // one round wire from the left end of the winding to the right
      var spin = t * 24 * RAD;
      coil.push([SPOT.L[0] - 0.4 + 0.8 * t / (turns * 15), -0.27 + 0.21 * Math.cos(spin), SPOT.L[1] + 0.21 * Math.sin(spin)]);
    }
    // Leads on the bench, one pair per part. The chosen pair carries the moving charge.
    d.items.forEach(function (q) {
      var p = SPOT[q.key], live = q.key === on, half = q.key === 'C' ? 0.13 : q.key === 'L' ? 0.4 : 0.5, y = q.key === 'C' ? -0.05 : q.key === 'L' ? -0.06 : -0.22;
      var len = Math.hypot(p[0], p[1]), nx = -p[1] / len * 0.1, nz = p[0] / len * 0.1;
      var flip = nx < 0 ? 1 : -1; // keeps the two leads from crossing
      var from = [flip * nx, -0.02, flip * nz], to = [-flip * nx, -0.02, -flip * nz];
      var path = [from, [p[0] - half, -0.02, p[1]], [p[0] - half, y, p[1]]].concat(q.key === 'L' ? coil : [], [[p[0] + half, y, p[1]], [p[0] + half, -0.02, p[1]], to]);
      if (!live) kit.ghost(0.45);
      kit.wire(path.slice(0, 3), live ? COPPER : '#8a9aa2', live ? Math.max(3, u * 0.045) : 2);
      kit.wire(path.slice(-3), live ? COPPER : '#8a9aa2', live ? Math.max(3, u * 0.045) : 2);
      kit.ghost(1);
      if (live) shuffle(kit, c, path, q.amps, q.lead, s.phase, Math.max(2.6, u * 0.035), q.key === 'L' ? 0.62 : 0.3);
    });
    kit.box(-0.24, -0.3, -0.24, 0.24, 0.02, 0.24, [70, 92, 104], 'rgba(20,35,43,0.4)');

    var r = d.items[0], hot = on === 'R' ? r.now * r.now * r.amps / (r.amps + 6) : 0, body = [214 + 36 * hot, 186 - 70 * hot, 140 - 90 * hot];
    var B = [[-0.4, -0.27, [120, 132, 140]], [-0.27, 0.27, body], [0.27, 0.4, [120, 132, 140]]]; // plain body, metal ends
    kit.tube('x', SPOT.R[0], -0.22, SPOT.R[1], 0.17, 0.4, [120, 132, 140], B, 18);

    // Inductor: iron bar with round turns of copper on it.
    var p = SPOT.L, L = d.items[1];
    kit.tube('x', p[0], -0.27, p[1], 0.15, 0.56, [150, 162, 170], null, 18);
    kit.wire(coil, on === 'L' ? '#c96f33' : '#b98b6c', Math.max(2.2, u * 0.05));
    if (on === 'L' && Math.abs(L.now) > 0.04) { // magnetic field follows the current
      [-1, 1].forEach(function (side) {
        [0.3, 0.46].forEach(function (k) {
          var f = [], b;
          for (b = 0; b <= 360; b += 15) f.push([p[0] + (0.55 + k * 0.5) * Math.cos(b * RAD), -0.27 + side * (0.1 + k * 0.5) + (0.02 + k * 0.42) * Math.sin(b * RAD), p[1]]);
          kit.ghost(Math.abs(L.now) * 0.85);
          kit.wire(f, '#0a6a80', 1.8);
          kit.ghost(1);
        });
      });
    }

    // Capacitor can: its size follows the capacitance, its charge follows the voltage.
    p = SPOT.C;
    var C0 = d.items[2], tall = 0.24 + 0.14 * s.micro / 100, rad = 0.24;
    kit.tube('y', p[0], -0.06 - tall, p[1], rad, tall, [120, 156, 190], [[-tall, tall - 0.1, [120, 156, 190]], [tall - 0.1, tall, [60, 76, 90]]], 24);

    var lifted = kit.P(p[0], -0.14 - tall * 2, p[1]);
    kit.flush();
    if (on === 'C' && Math.abs(d.now) > 0.04) {
      c.globalAlpha = 0.25 + 0.75 * Math.abs(d.now);
      [-1, 1].forEach(function (side) {
        var t = kit.P(p[0] + side * 0.36, -0.3, p[1]), plus = side * d.now < 0;
        c.beginPath();
        c.arc(t[0], t[1], 8, 0, TAU);
        c.fillStyle = plus ? '#8c2131' : '#1f4b9c';
        c.fill();
        text(c, plus ? '+' : '−', t[0], t[1], '#fff', 14, 'center', true, true);
      });
      c.globalAlpha = 1;
    }
    var mains = kit.P(0, -0.3, 0);
    text(c, 'AC', mains[0], mains[1], '#fff', Math.round(clamp(u * 0.2, 11, 16)), 'center', true, true);
    var tops = { R: kit.P(SPOT.R[0], -0.4, SPOT.R[1]), L: kit.P(SPOT.L[0], -0.5, SPOT.L[1]), C: lifted };
    hits = slots(c, w, size * 0.5 + 4, d.items.map(function (q) {
      return { key: q.key, name: q.name, note: num(q.ohms, 1) + ' Ω', on: q.key === on, x: tops[q.key][0], y: tops[q.key][1] };
    }), size);
    hits.forEach(function (q) { q.spots.forEach(function (t) { t[1] /= h; }); });

    var y = h - strip, q = d.pick;
    c.fillStyle = '#fff';
    c.fillRect(3, y, w - 6, strip - 3);
    c.strokeStyle = LINE;
    c.lineWidth = 1;
    c.strokeRect(3, y, w - 6, strip - 3);
    text(c, 'V', 10, y + 12, VOLT, 13, 'left', true, true);
    text(c, 'I = ' + num(q.amps) + ' A, ' + q.timing, 26, y + 12, AMP, 13, 'left', true, true);
    text(c, s.freq + ' Hz', w - 10, y + 12, INK, 13, 'right', true, true);
    trace(c, 9, y + 22, w - 18, strip - 29, s, d, q);
  }
  function tap(x, y) { var k = nearest(hits, x, y); return k ? { comp: k } : {}; }

  function only(k) { return function (s) { return s.comp === k; }; }
  // Fewest decimals that still give the printed current on a calculator.
  function divisor(ohms, amps) {
    for (var p = 1; p < 6; p++) if (num(VOLTS / Number(ohms.toFixed(p))) === num(amps)) return num(ohms, p);
    return num(ohms, 6);
  }
  function sum(s, d) {
    var q = d.pick, ohms = divisor(q.ohms, q.amps), top = q.key === 'R' ? '' : q.key === 'L' ? 'XL = 2π × ' + s.freq + ' × ' + num(s.henry) + ' = ' + ohms + ' Ω;  ' : 'XC = 1 ÷ (2π × ' + s.freq + ' × ' + num(s.micro) + ' × 10⁻⁶) = ' + ohms + ' Ω;  ';
    return top + 'I = ' + VOLTS + ' ÷ ' + ohms + ' = ' + num(q.amps) + ' A';
  }

  ECD.lab({
    id: 'ac-03',
    outcome: 'The apprentice can calculate inductive and capacitive reactance at 50 Hz, find current from voltage and reactance, and state the phase relationship for R, L and C.',
    term: 'Reactance is the opposition an inductor or capacitor gives to AC. It is measured in ohms (Ω) and it changes with frequency. XL is for an inductor, XC is for a capacitor.',
    topic: 'general AC circuit theory',
    mapping: 'Course link: LESSON-PHASE-03, R/L/C lead-lag. Follows inductance in LESSON-EM-03 and leads to LESSON-AC-04. Unit mapping: UEE30820. UEEEL0020 Element 2, PC 2.4. Knowledge: single element a.c. circuits (applications, inductive and capacitive reactance, voltage drops and current in resistive circuits). Performance: relationship between reactance and frequency; Ohm’s law in purely inductive and capacitive circuits.',
    notes: [
      { title: 'Resistor: in phase', body: ['A resistor turns electrical energy into heat. Its current rises and falls in step with the voltage, so the two are in phase.', 'Ohm’s law works directly: I = V ÷ R. The whole supply voltage drops across a resistor on its own. An ideal resistor gives the same opposition at any frequency. Heating elements behave this way.'] },
      { title: 'Inductor: current lags', body: ['An inductor is a coil. Its back-EMF opposes any change in current, so the current peaks a quarter cycle (90°) after the voltage.', 'XL = 2πfL. A higher frequency means faster change and more opposition. Double the frequency and XL doubles.'] },
      { title: 'Capacitor: current leads', body: ['A capacitor stores charge. Current must flow before its voltage can build, so the current peaks a quarter cycle (90°) before the voltage.', 'XC = 1 ÷ (2πfC). A higher frequency moves the charge back and forth more often, so more current flows. Double the frequency and XC halves.'] },
      { title: 'Ohm’s law still works', body: ['Put reactance where resistance would go: I = V ÷ XL for a pure inductor, or I = V ÷ XC for a pure capacitor. Use RMS values.', 'These are ideal parts. A real coil also has some wire resistance, so its current lags by less than 90°.'] },
      { title: 'On the job', body: ['A motor winding behaves like the inductor and a power factor capacitor like the capacitor. On the same 50 Hz supply they push current the opposite way.', 'Trade habit: isolate first and prove it is isolated. A capacitor can hold a charge after the supply is off, so follow the workplace discharge procedure before touching it. Record what was measured and calculated.'] },
      { title: 'Voltage and standards', body: [AU.note, 'The live views use ' + AU.phaseVolts + ' V, ' + AU.hertz + ' Hz. The worked example is labelled 240 V. Use these figures for practice. They do not set limits for a real installation.', AU.standard, AU.otherStandard] }
    ],
    state: { comp: 'L', freq: AU.hertz, ohms: 24, henry: 0.25, micro: 40 },
    controls: [
      { key: 'comp', label: 'Part', options: [['R', 'Resistor'], ['L', 'Inductor'], ['C', 'Capacitor']] },
      { key: 'freq', label: 'Frequency', min: 25, max: 100, step: 5, unit: 'Hz' },
      { key: 'ohms', label: 'Resistance', min: 8, max: 100, step: 4, unit: 'Ω', show: only('R') },
      { key: 'henry', label: 'Inductance', min: 0.05, max: 0.5, step: 0.05, unit: 'H', show: only('L') },
      { key: 'micro', label: 'Capacitance', min: 10, max: 100, step: 5, unit: 'µF', show: only('C') }
    ],
    model: model, speed: 60, step: 15,
    teach: {
      lead: 'The same ' + VOLTS + ' V supply across a resistor, an inductor and a capacitor. Watch where each current peaks.',
      caption: 'Purple solid line: voltage. Copper dashed line: current. Each panel shows one cycle, slowed right down. Wave heights are not to scale: a taller current wave means more current, and the amps are printed.',
      hint: 'Pick a part, then change the frequency. R stays put, XL goes up and XC comes down.',
      draw: draw2, read: read, describe: describe
    },
    rig: {
      title: 'Component bench',
      lead: 'Three parts around one AC supply. Tap a part to connect it, then change the frequency.',
      caption: 'White dots show charge shuffling back and forth in the wire. The resistor glows with current, the teal field around the coil follows its current, and the + and − on the capacitor follow its voltage. Ideal parts, not to scale.',
      hint: 'Tap a part or use the Part buttons. Swipe sideways to walk around the bench.',
      studio: { make: 'createBench' },
      draw: draw3, read: read, describe: function (s, d) { return 'Bench with a resistor, an inductor and a capacitor around an AC supply. The ' + d.pick.name.toLowerCase() + ' is connected. ' + describe(s, d); },
      tap: tap
    },
    calc: {
      title: 'Calculate reactance and current',
      intro: 'Worked example: a 0.25 H inductor, a 40 µF capacitor and a 24 Ω resistor are each connected on their own to a 240 V, 50 Hz site supply. Find each current and its timing.',
      basis: 'Illustrative example only. Ideal parts at the 240 V still very standard on site. The live sum uses the ' + VOLTS + ' V nominal supply, so its amps are a little lower. The arithmetic is not a design limit or a standards value.',
      steps: [
        { title: 'Inductor: find the reactance', math: 'XL = 2πfL = 2π × 50 × 0.25 = 78.5 Ω', say: 'f is frequency in hertz and L is inductance in henries.' },
        { title: 'Inductor: find the current', math: 'I = V ÷ XL = 240 ÷ 78.5 = 3.06 A', say: 'The current lags the voltage by 90°.', answer: true },
        { title: 'Capacitor: change the units', math: 'C = 40 µF = 40 × 10⁻⁶ F', say: 'µ (micro) means one millionth. The formula needs farads.' },
        { title: 'Capacitor: find the reactance', math: 'XC = 1 ÷ (2πfC) = 1 ÷ (2π × 50 × 40 × 10⁻⁶) = 79.6 Ω', say: 'Work out the bottom line first, then divide 1 by it.' },
        { title: 'Capacitor: find the current', math: 'I = V ÷ XC = 240 ÷ 79.6 = 3.02 A', say: 'The current leads the voltage by 90°.', answer: true },
        { title: 'Resistor: find the current', math: 'I = V ÷ R = 240 ÷ 24 = 10 A', say: 'The current is in phase with the voltage.', answer: true }
      ],
      sum: sum,
      status: function (s, d) { return LIVE + d.pick.name + ' ' + d.pick.size + ' at ' + s.freq + ' Hz. ' + SAY[s.comp]; }
    },
    check: [
      {
        prompt: 'What happens to XL if the frequency doubles?',
        options: [['half', 'XL halves'], ['same', 'XL stays the same'], ['double', 'XL doubles']], answer: 'double',
        right: 'Correct. XL doubles. XL = 2πfL, so XL is proportional to frequency.',
        wrong: { half: 'Halving is what a capacitor’s reactance does. In XL = 2πfL, frequency is multiplied.', same: 'Only an ideal resistor stays the same. XL = 2πfL contains the frequency.' }
      },
      {
        prompt: 'What happens to XC if the frequency doubles?',
        options: [['half', 'XC halves'], ['double', 'XC doubles'], ['same', 'XC stays the same']], answer: 'half',
        right: 'Correct. XC halves. XC = 1 ÷ (2πfC), so XC is inversely proportional to frequency.',
        wrong: { double: 'Doubling is what an inductor’s reactance does. In XC = 1 ÷ (2πfC), frequency is on the bottom line.', same: 'Only an ideal resistor stays the same. XC = 1 ÷ (2πfC) contains the frequency.' }
      },
      {
        prompt: 'Find XL of a 0.1 H inductor at 50 Hz.',
        fields: [{ label: 'Inductive reactance XL', value: TAU * 50 * 0.1, unit: 'Ω', aliases: ['ohm', 'ohms'] }],
        right: 'Correct. XL = 2π × 50 × 0.1 = 31.4 Ω.',
        wrong: 'Not quite. Use XL = 2πfL with f = 50 Hz and L = 0.1 H.'
      }
    ]
  });
})();
