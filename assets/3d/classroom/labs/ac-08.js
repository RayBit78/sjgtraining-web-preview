/* LESSON-AC-08 · Power factor correction. */
(function () {
  'use strict';
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js
  var INK = '#163447', SOFT = '#4c5d66', GREY = '#8295a0', GREEN = '#1b7a37', BLUE = '#1f3f8f', AMBER = '#b45f00', RED = '#b3261e', PURPLE = '#7a2f73';
  var RAD = Math.PI / 180, VOLTS = AU.phaseVolts, LINE = AU.lineVolts, HERTZ = AU.hertz, STAGE = 5, MAX = 6, AIM = 0.95;
  // Illustrative loads for the 3D factory.
  var LOADS = {
    work: { name: 'Motors', why: 'Motor fields', p: 30, pf: 0.75, cause: 'The motors are working. They need reactive power to build their magnetic fields.' },
    idle: { name: 'Idling motors', why: 'Motors idling', p: 6, pf: 0.3, cause: 'The motors are idling. They still need reactive power for their fields but do little useful work, so power factor is very low.' },
    heat: { name: 'Heaters', why: 'None: resistive', p: 30, pf: 1, cause: 'Heaters are resistive and already at unity. A capacitor bank cannot help them.' }
  };

  /* ---------- the maths ---------- */
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fix(v, n) { var t = Number((v + (v < 0 ? -1e-9 : 1e-9)).toFixed(n)); return String(t === 0 ? 0 : t); }
  function reactive(p, pf) { return p * Math.sqrt(Math.max(0, 1 - pf * pf)) / pf; }
  function degrees(pf) { return Math.acos(clamp(pf, -1, 1)) / RAD; }
  function model(s) {
    var phase = s.phase || 0, target = Number(s.target);
    // Teach and Calc: one single phase load.
    // Rounded to whole var, as in the worked steps, so every sum shown adds up.
    var q1 = Math.round(reactive(s.watts, s.pf)), q2 = Math.round(reactive(s.watts, target)), qc = q1 - q2;
    var k = phase === 0 ? 1 : clamp((phase - 45) / 180, 0, 1), q = q1 - qc * k, va = Math.hypot(s.watts, q);
    // 3D: one three phase factory.
    var load = LOADS[s.load], on = s.job === 'before' || s.job === 'run', bank = s.job === 'run' ? s.stages * STAGE : 0;
    var lq = reactive(load.p, load.pf), net = lq - bank, kva = Math.hypot(load.p, net), per = 1000 / (Math.sqrt(3) * LINE);
    return {
      q1: q1, q2: q2, qc: qc, va1: s.watts / s.pf, va2: s.watts / target, amps1: s.watts / s.pf / VOLTS, amps2: s.watts / target / VOLTS,
      angle1: degrees(s.pf), angle2: degrees(target), farads: qc / (2 * Math.PI * HERTZ * VOLTS * VOLTS) * 1e6, target: target,
      k: k, q: q, qcNow: qc * k, va: va, pfNow: s.watts / va, angle: Math.atan2(q, s.watts) / RAD, amps: va / VOLTS,
      stage: k === 0 ? 'Before correction' : k < 1 ? 'Adding the capacitor' : 'Corrected to target',
      load: load, on: on, bank: bank, loadQ: lq, net: net, kva: kva, pf3: load.p / kva,
      side: Math.abs(net) < 0.005 ? 'unity' : net > 0 ? 'lagging' : 'leading',
      line: on ? kva * per : 0, was: load.p / load.pf * per, loadAmps: on ? load.p / load.pf * per : 0, bankAmps: bank * per,
      place: s.job === 'fit' && phase > 0 ? clamp((phase - 30) / 210, 0, 1) : 1,
      charge: s.job === 'off' ? (phase === 0 ? 1 : Math.exp(-phase / 75)) : 0
    };
  }

  /* ---------- small drawing kit, private to this lesson ---------- */
  var FONT = 'px system-ui, -apple-system, "Segoe UI", sans-serif';
  function widthOf(c, text, size) { c.font = '700 ' + size + FONT; return c.measureText(text).width; }
  // One line of text, made smaller if needed so that it stays inside its space.
  function line(c, g, text, x, y, room, size, colour, align) {
    while (size > 11 && widthOf(c, text, size) > room) size--;
    g.text(text, x, y, colour || INK, size, align || 'left', true);
  }
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map(function (v) {
      return Math.round(clamp(k > 1 ? v + (255 - v) * (k - 1) : v * k, 0, 255));
    }).join(',') + ')';
  }
  function blend(a, b, t) {
    var m = parseInt(a.slice(1), 16), n = parseInt(b.slice(1), 16);
    return '#' + [16, 8, 0].map(function (z) { var u = (m >> z) & 255, v = (n >> z) & 255; return ('0' + Math.round(u + (v - u) * t).toString(16)).slice(-2); }).join('');
  }
  function trace(c, pts) { c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); }
  function shape(c, pts, fill, stroke, width) {
    trace(c, pts); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width || 1; c.stroke(); }
  }
  function path(c, pts, colour, width, dash) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    if (dash) c.setLineDash(dash);
    trace(c, pts); c.strokeStyle = colour; c.lineWidth = width; c.stroke(); c.restore();
  }
  function bar(c, x, y, w, h, part, colour, mark) {
    c.fillStyle = '#dfe6e9'; c.fillRect(x, y, w, h);
    c.fillStyle = colour; c.fillRect(x, y, w * clamp(part, 0, 1), h);
    if (mark !== undefined) path(c, [[x + w * clamp(mark, 0, 1), y - 3], [x + w * clamp(mark, 0, 1), y + h + 3]], INK, 2);
  }
  // Name tags with leader lines. Each one takes the clearest free spot near its anchor.
  function tags(c, list, box, size, keep) {
    var used = (keep || []).slice();
    list.forEach(function (t) {
      var tw = widthOf(c, t.text, size) + 10, th = size + 7, best = null;
      [18, 30, 44, 60, 80, 104].forEach(function (r, ring) {
        for (var k = 0; k < 16; k++) {
          var a = t.dir + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
          var x = clamp(t.x + Math.cos(a) * (r + tw * 0.4), box[0] + tw / 2 + 2, box[2] - tw / 2 - 2);
          var y = clamp(t.y + Math.sin(a) * r, box[1] + th / 2 + 2, box[3] - th / 2 - 2), cost = ring * 3 + k;
          used.forEach(function (u) {
            var ox = (tw + u[2]) / 2 + 2 - Math.abs(x - u[0]), oy = (th + u[3]) / 2 + 2 - Math.abs(y - u[1]);
            if (ox > 0 && oy > 0) cost += 200 + ox * oy;
          });
          if (Math.abs(x - t.x) < tw / 2 && Math.abs(y - t.y) < th / 2) cost += 25;
          if (!best || cost < best[4]) best = [x, y, tw, th, cost];
        }
      });
      used.push(best); t.box = best;
      path(c, [[t.x, t.y], [best[0], best[1]]], t.colour, 1.25);
    });
    list.forEach(function (t) {
      var b = t.box;
      c.fillStyle = t.on ? t.colour : '#ffffff'; c.fillRect(b[0] - b[2] / 2, b[1] - b[3] / 2, b[2], b[3]);
      c.strokeStyle = t.colour; c.lineWidth = 1.25; c.strokeRect(b[0] - b[2] / 2, b[1] - b[3] / 2, b[2], b[3]);
      c.font = '700 ' + size + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = t.on ? '#ffffff' : t.colour; c.fillText(t.text, b[0], b[1] + 0.5);
    });
  }

  /* ---------- words ---------- */
  function read2(s, d) {
    return [['Step', d.stage], ['True power', s.watts + ' W'], ['Reactive power from supply', fix(d.q, 0) + ' var'], ['Capacitor supplies', fix(d.qcNow, 0) + ' var'],
      ['Power factor', d.pfNow.toFixed(2) + (d.q > 0.5 ? ' lagging' : ' unity')], ['Supply current', d.amps.toFixed(1) + ' A']];
  }
  function describe2(s, d) {
    return 'Power triangle. ' + d.stage + '. True power stays at ' + s.watts + ' W. The capacitor supplies ' + fix(d.qcNow, 0) + ' var, leaving ' + fix(d.q, 0) +
      ' var from the supply. The angle is ' + d.angle.toFixed(1) + '° and power factor is ' + d.pfNow.toFixed(2) + '. Supply current was ' + d.amps1.toFixed(1) + ' A and is now ' + d.amps.toFixed(1) + ' A.';
  }
  function pfWords(d) { return d.pf3.toFixed(d.pf3 >= 0.995 && d.side !== 'unity' ? 3 : 2) + (d.side === 'unity' ? '' : ' ' + d.side); }
  function charge(d) { return d.charge < 0.01 ? 'under 1%' : Math.round(d.charge * 100) + '%'; }
  function verdict(s, d) {
    if (s.job === 'before') return 'No bank fitted: pf ' + pfWords(d);
    if (s.job === 'fit') return 'Isolated and locked before fitting';
    if (s.job === 'off') return 'Switched off but still charged';
    if (d.net < -0.005) return 'Overcorrected: pf ' + pfWords(d);
    if (d.pf3 < AIM) return 'More correction needed: pf ' + pfWords(d);
    return 'Target reached: pf ' + pfWords(d);
  }
  function read3(s, d) {
    if (s.job === 'fit') return [['Isolator', 'Off and locked'], ['Bank', d.place < 1 ? 'Being fitted' : 'In place'], ['Supply current', '0 A'], ['Incoming side', 'Still live']];
    if (s.job === 'off') return [['Isolator', 'Off and locked'], ['Stored voltage', charge(d)], ['Supply current', '0 A'], ['Before touching', 'Discharge, then prove dead'], ['Job steps', 'End here. Restart is a new simulation']];
    return [['Clamp meter', d.line.toFixed(1) + ' A'], ['Load needs', d.load.p + ' kW, ' + fix(d.loadQ, 1) + ' kvar'], ['Bank supplies', d.bank + ' kvar'],
      ['Power factor', pfWords(d)], ['Load current', d.loadAmps.toFixed(1) + ' A'], ['Cause of low pf', d.load.why]];
  }
  function describe3(s, d) {
    if (s.job === 'fit') return 'The main isolator is off and locked, and the load side has been proved dead. The capacitor bank is ' + (d.place < 1 ? 'moving into place' : 'in place') + ' beside the switchboard. The clamp meter shows 0 A, but the incoming side is still live.';
    if (s.job === 'off') return 'The isolator is off and locked. The capacitors still hold ' + charge(d) + ' of their starting voltage, which is draining through the bleed resistors. They must be proved dead before anyone touches them. The job steps end here. Restart begins a new simulation with no bank and the supply on. It is not the next step on a real job.';
    return d.load.cause + ' ' + (s.job === 'before' ? 'No bank is fitted.' : s.stages + ' of ' + MAX + ' stages are in, supplying ' + d.bank + ' kvar.') + ' The clamp meter on one supply conductor shows ' + d.line.toFixed(1) +
      ' A. Without correction it would show ' + d.was.toFixed(1) + ' A. Load current stays at ' + d.loadAmps.toFixed(1) + ' A. Power factor is ' + pfWords(d) + '.';
  }

  /* ---------- 2D: the triangle closes ---------- */
  function circuit(c, g, x, y, w, h, s, d) {
    var top = y + 22, foot = y + h - 6, mid = (top + foot) / 2, xc = x + w * 0.52, xl = x + w - 16, swing = Math.sin(s.phase * 4 * RAD);
    line(c, g, 'Capacitor in parallel', x, y + 4, w, 13, INK);
    path(c, [[x + 6, top], [xl, top], [xl, mid - 22]], INK, 2); path(c, [[xl, mid + 22], [xl, foot], [x + 6, foot]], INK, 2);
    c.fillStyle = '#e4ecf6'; c.fillRect(xl - 12, mid - 22, 24, 44); c.strokeStyle = BLUE; c.lineWidth = 2; c.strokeRect(xl - 12, mid - 22, 24, 44);
    g.text('Load', xl - 18, mid, BLUE, 12, 'right', true);
    g.dot(x + 6, top, 4, INK); g.dot(x + 6, foot, 4, INK); g.text('Supply', x + 2, mid, SOFT, 12, 'left', true);
    var gap = d.k === 0 ? 9 : 0;
    path(c, [[xc, top], [xc, top + 7]], AMBER, 2); path(c, [[xc + gap, top + 8], [xc, top + 18], [xc, mid - 4]], AMBER, 2);
    path(c, [[xc - 12, mid - 4], [xc + 12, mid - 4]], AMBER, 4); path(c, [[xc - 12, mid + 4], [xc + 12, mid + 4]], AMBER, 4); path(c, [[xc, mid + 4], [xc, foot]], AMBER, 2);
    // Dots rock to and fro with the reactive current. The distance moved follows its size.
    function dots(a, b, part, colour) { [0.3, 0.7].forEach(function (u) { g.dot(a + (b - a) * (u + 0.22 * swing * part), top, 4, colour); }); }
    dots(x + 6, xc, d.q1 ? d.q / d.q1 : 0, BLUE); dots(xc, xl, 1, BLUE);
    if (d.k > 0) g.dot(xc, mid + 16 + 7 * swing * (d.q1 ? d.qcNow / d.q1 : 0), 4, AMBER);
  }
  function draw2(c, w, h, s, d, g) {
    var wide = w >= 560, low = wide ? 0 : 82, pw = wide ? w * 0.62 : w, ph = h - low, size = wide ? 14 : 12;
    var left = wide ? 54 : 26, right = wide ? 130 : 88, top = 44, foot = 40;
    var k = Math.min((pw - left - right) / s.watts, (ph - top - foot) / d.q1), base = s.watts * k;
    var ox = left + (pw - left - right - base) / 2, oy = ph - foot, rx = ox + base, y1 = oy - d.q1 * k, y = oy - d.q * k, y2 = oy - d.q2 * k;
    line(c, g, d.stage, 12, 17, pw - 24, wide ? 17 : 14, d.k === 1 ? GREEN : INK);

    shape(c, [[ox, oy], [rx, oy], [rx, y1]], 'rgba(179,38,30,0.07)');
    shape(c, [[ox, oy], [rx, oy], [rx, y]], 'rgba(27,122,55,0.16)');
    if (d.k > 0) path(c, [[ox, oy], [rx, y1]], GREY, 2.5, [7, 5]);
    path(c, [[rx - 8, y2], [rx + 26, y2]], GREEN, 2, [4, 4]);
    g.arrow(ox, oy, rx, oy, GREEN, 5);
    if (oy - y > 7) g.arrow(rx, oy, rx, y, BLUE, 5); else if (oy - y > 1) path(c, [[rx, oy], [rx, y]], BLUE, 5);
    if (y - y1 > 7) g.arrow(rx + 10, y1, rx + 10, y, AMBER, 5); else if (y - y1 > 1) path(c, [[rx + 10, y1], [rx + 10, y]], AMBER, 5);
    g.arrow(ox, oy, rx, y, d.k === 0 ? RED : INK, 5);
    var r = Math.min(46, base * 0.36), a = -d.angle * RAD;
    if (d.angle > 0.5) { c.beginPath(); c.arc(ox, oy, r, a, 0); c.strokeStyle = PURPLE; c.lineWidth = 3; c.stroke(); }

    function along(t, yy) { return { x: ox + base * t, y: oy + (yy - oy) * t }; }
    var list = [], m = along(0.6, y), o = along(0.88, y1);
    list.push({ text: 'P ' + s.watts + ' W', x: ox + base * 0.62, y: oy, colour: GREEN, dir: Math.PI / 2 });
    list.push({ text: 'Q ' + fix(d.q, 0) + ' var', x: rx, y: (oy + y) / 2, colour: BLUE, dir: 0 });
    if (d.k > 0) list.push({ text: 'Qc ' + fix(d.qcNow, 0) + ' var', x: rx + 10, y: (y1 + y) / 2, colour: AMBER, dir: 0, on: true });
    list.push({ text: 'S ' + fix(d.va, 0) + ' VA', x: m.x, y: m.y, colour: d.k === 0 ? RED : INK, dir: -Math.PI * 0.75 });
    if (d.k > 0) list.push({ text: 'was ' + fix(d.va1, 0) + ' VA', x: o.x, y: o.y, colour: SOFT, dir: -Math.PI * 0.8 });
    list.push({ text: d.angle.toFixed(1) + '°', x: ox + r * Math.cos(a / 2), y: oy + r * Math.sin(a / 2), colour: PURPLE, dir: Math.PI * 0.75 });
    tags(c, list, [0, 28, pw, ph], size);

    var bx = wide ? pw + 16 : 12, bw = w - bx - 12, gap = wide ? 44 : 23, by = wide ? 58 : ph + 16;
    path(c, wide ? [[pw + 2, 14], [pw + 2, h - 14]] : [[0, ph + 1], [w, ph + 1]], '#c2cdd2', 1.5);
    if (wide) line(c, g, 'Supply current', bx, 26, bw, 16, INK);
    [['Before', d.amps1.toFixed(1) + ' A', 1, RED], ['Now', d.amps.toFixed(1) + ' A', d.amps / d.amps1, d.k === 1 ? GREEN : AMBER], ['pf', d.pfNow.toFixed(2), d.pfNow, PURPLE]].forEach(function (row, i) {
      var yy = by + i * gap, tall = wide ? 20 : 13;
      g.text(row[0], bx, yy, INK, 13, 'left', true);
      bar(c, bx + 50, yy - tall / 2, bw - 108, tall, row[2], row[3], i === 2 ? d.target : undefined);
      g.text(row[1], w - 12, yy, INK, 14, 'right', true);
    });
    if (wide && h >= 330) circuit(c, g, bx, by + gap * 3 - 8, bw, h - by - gap * 3 - 4, s, d);
  }

  /* ---------- 3D: board, bank, load and clamp meter ---------- */
  function solids(c, g, cx, cy, S) {
    var yaw = -0.42, cs = Math.cos(yaw), sn = Math.sin(yaw);
    function P(x, y, z) { var q = g.project((x * cs + z * sn) * S, y * S, (z * cs - x * sn) * S); return [cx + q[0], cy + q[1], q[2]]; }
    var zero = P(0, 0, 0)[2], way = { x: P(1, 0, 0)[2] - zero, y: P(0, 1, 0)[2] - zero, z: P(0, 0, 1)[2] - zero };
    function box(x, y, z, w, h, d, colour) {
      var a = w / 2, b = h / 2, e = d / 2;
      function face(sign, axis, k, pts) {
        if (way[axis] * sign > 0) shape(c, pts.map(function (p) { return P(x + p[0], y + p[1], z + p[2]); }), shade(colour, k), 'rgba(22,52,71,0.55)', 1);
      }
      var u = way.x > 0 ? 1 : -1, v = way.y > 0 ? 1 : -1, t = way.z > 0 ? 1 : -1;
      face(u, 'x', 0.78, [[u * a, -b, -e], [u * a, b, -e], [u * a, b, e], [u * a, -b, e]]);
      face(v, 'y', 1.3, [[-a, v * b, -e], [a, v * b, -e], [a, v * b, e], [-a, v * b, e]]);
      face(t, 'z', 1, [[-a, -b, t * e], [a, -b, t * e], [a, b, t * e], [-a, b, t * e]]);
    }
    // A round body lying along x or standing along y.
    function drum(x, y, z, r, len, axis, colour, cap) {
      var n = 16, e = len / 2;
      function at(i, end) {
        var t = i / n * 2 * Math.PI, p = r * Math.cos(t), q = r * Math.sin(t);
        return axis === 'x' ? P(x + end, y + p, z + q) : P(x + p, y + end, z + q);
      }
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n * 2 * Math.PI, side = Math.cos(t) * (axis === 'x' ? way.y : way.x) + Math.sin(t) * way.z;
        if (side > 0) { var col = shade(colour, 0.68 + 0.5 * side / S); shape(c, [at(i, -e), at(i + 1, -e), at(i + 1, e), at(i, e)], col, col, 1); }
      }
      var end = way[axis] > 0 ? e : -e, ring = [];
      for (var j = 0; j < n; j++) ring.push(at(j, end));
      shape(c, ring, cap || shade(colour, 1.35), 'rgba(22,52,71,0.6)', 1);
    }
    function wire(pts, colour, width) {
      var q = pts.map(function (p) { return P(p[0], p[1], p[2]); });
      path(c, q, 'rgba(22,52,71,0.8)', width + 2); path(c, q, colour, width);
    }
    // Alternating current: beads rock to and fro about fixed points.
    function beads(a, b, count, swing) {
      for (var i = 0; i < count; i++) {
        var t = clamp((i + 0.5 + 0.45 * swing) / count, 0, 1), p = P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
        g.dot(p[0], p[1], 4, INK); g.dot(p[0], p[1], 2.7, '#ffd24a');
      }
    }
    function flat(pts, z, fill, stroke, width) { shape(c, pts.map(function (p) { return P(p[0], p[1], z); }), fill, stroke, width); }
    function stroke(pts, z, colour, width) { path(c, pts.map(function (p) { return P(p[0], p[1], z); }), colour, width); }
    return { P: P, way: way, box: box, drum: drum, wire: wire, beads: beads, flat: flat, stroke: stroke, front: way.z > 0 };
  }
  function rect(x, y, w, h) { return [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]; }

  function draw3(c, w, h, s, d, g) {
    var wide = w >= 700, hud = 78, area = h - hud, sw = wide ? w * 0.7 : w, S = Math.min(sw / 3.4, (area - 34) / 2.35);
    var o = solids(c, g, sw / 2, area / 2 + 12, S), P = o.P, thick = clamp(S * 0.04, 2.5, 5);
    var COLOURS = [BLUE, '#f4f6f7', '#c9302a'], fitted = s.job !== 'before', dx = (1 - d.place) * 0.42, on = d.on;
    // Red phase currents at this instant. Line current is always load current plus bank current.
    var t = s.phase * RAD, phi = Math.acos(d.load.pf), top = 70; // full scale of the supply meter, above the largest current here
    var iLoad = on ? d.loadAmps / top * Math.cos(t - phi) : 0, iBank = -d.bankAmps / top * Math.sin(t), iLine = iLoad + iBank;

    function floor() {
      shape(c, [P(-1.6, 0.9, -0.5), P(1.5, 0.9, -0.5), P(1.5, 0.9, 0.5), P(-1.6, 0.9, 0.5)], '#e6ecee', '#c2cdd2', 1);
    }
    function supply() {
      var cx = -1.08, cy = -0.1, r = 0.17, mid = P(cx, cy, 0), segs = [];
      for (var i = 0; i < 20; i++) (function (a, b) {
        var p = P(cx, cy + r * Math.cos(a), r * Math.sin(a)), q = P(cx, cy + r * Math.cos(b), r * Math.sin(b));
        segs.push([(p[2] + q[2]) / 2 - mid[2], p, q]);
      })(i / 20 * 2 * Math.PI, (i + 1) / 20 * 2 * Math.PI);
      function jaw(near) { segs.forEach(function (v) { if ((v[0] >= 0) === near) { path(c, [v[1], v[2]], '#7a2a12', S * 0.075 + 2); path(c, [v[1], v[2]], '#e2672f', S * 0.075); } }); }
      jaw(false);
      [-0.62, -0.4, cy].forEach(function (y, i) { o.wire([[-1.6, y, 0], [-0.55, y, 0]], COLOURS[i], thick); });
      if (on) o.beads([-1.6, cy, 0], [-0.55, cy, 0], 5, iLine);
      jaw(true);
      o.box(cx, 0.38, 0, 0.38, 0.6, 0.16, '#e2672f');
      if (o.front) {
        o.flat(rect(cx, 0.24, 0.32, 0.19), 0.081, '#d9e8c8', INK, 1);
        o.flat(rect(cx, 0.5, 0.16, 0.16), 0.081, '#39454c', INK, 1);
        o.stroke([[cx, 0.5], [cx + 0.05, 0.45]], 0.081, '#ffffff', 2);
        var q = P(cx, 0.24, 0.081); g.text(d.line.toFixed(1), q[0], q[1], INK, clamp(Math.round(S * 0.14), 11, 18), 'center', true);
      }
    }
    function board() {
      o.box(-0.2, 0.02, 0, 0.7, 1.6, 0.36, '#b9c6cd');
      if (!o.front) return;
      var z = 0.181, live = on ? '#c9302a' : GREY;
      o.flat(rect(-0.2, 0.02, 0.6, 1.48), z, '#d3dde1', '#77848b', 1.5);
      // Mimic diagram: incoming supply, isolator, busbar, then two parallel branches.
      o.stroke([[-0.5, -0.1], [-0.36, -0.1]], z, '#c9302a', 3);
      o.stroke(on ? [[-0.36, -0.1], [-0.16, -0.1]] : [[-0.36, -0.1], [-0.2, -0.26]], z, INK, 4);
      o.stroke([[-0.14, -0.1], [-0.02, -0.1]], z, live, 3);
      o.stroke([[-0.02, -0.34], [-0.02, 0.4]], z, live, 6);
      o.stroke([[-0.02, 0.38], [0.1, 0.38]], z, live, 3);
      if (fitted && d.place === 1) o.stroke([[-0.02, -0.32], [0.1, -0.32]], z, s.job === 'run' && s.stages ? AMBER : GREY, 3);
      if (!on) {
        o.stroke([[-0.32, 0.08], [-0.32, 0.01], [-0.2, 0.01], [-0.2, 0.08]], z, INK, 2.5);
        o.flat(rect(-0.26, 0.16, 0.2, 0.17), z, RED, INK, 1);
      }
    }
    function branches() {
      [-0.07, 0, 0.07].forEach(function (y, i) {
        o.wire([[0.15, 0.38 + y, 0], [0.88, 0.38 + y, 0]], COLOURS[i], thick * 0.8);
        if (fitted && d.place === 1) o.wire([[0.15, -0.32 + y, 0], [0.62, -0.32 + y, 0]], COLOURS[i], thick * 0.8);
      });
      if (on) o.beads([0.15, 0.45, 0], [0.8, 0.45, 0], 3, iLoad);
      if (s.job === 'run' && s.stages) o.beads([0.15, -0.25, 0], [0.62, -0.25, 0], 2, iBank);
    }
    function bank() {
      var x = 1.02 + dx;
      function back() { shape(c, [P(x - 0.42, -0.92, -0.17), P(x + 0.42, -0.92, -0.17), P(x + 0.42, 0.17, -0.17), P(x - 0.42, 0.17, -0.17)], o.front ? '#9eb0b9' : 'rgba(158,176,185,0.6)', '#77848b', 1); }
      if (o.front) back();
      // The view is always from above, so build from the bottom shelf up.
      [0, 1].forEach(function (row) {
        var y = 0.14 - row * 0.5, cans = [0, 1, 2].map(function (n) { return { n: row * 3 + n, x: x - 0.26 + n * 0.26 }; });
        o.box(x, y, 0, 0.84, 0.06, 0.34, '#8798a1');
        cans.sort(function (a, b) { return P(a.x, y, 0)[2] - P(b.x, y, 0)[2]; }).forEach(function (can) {
          var used = s.job === 'run' && can.n < s.stages, colour = s.job === 'off' ? blend('#aab7be', '#e08a1e', d.charge) : used ? '#e79a2f' : '#aab7be';
          o.drum(can.x, y - 0.18, 0, 0.1, 0.3, 'y', colour);
          o.box(can.x, y - 0.355, 0, 0.13, 0.04, 0.05, '#8a5a34');
          if (o.front) { var q = P(can.x, y - 0.16, 0.1); g.text(String(can.n + 1), q[0], q[1], INK, clamp(Math.round(S * 0.12), 11, 16), 'center', true); }
        });
      });
      if (!o.front) back();
    }
    function load() {
      var x = 1.05, y = 0.65;
      if (s.load === 'heat') {
        o.box(x, y - 0.03, 0, 0.62, 0.52, 0.32, '#c3ccd0');
        if (o.front) [-0.12, 0, 0.12].forEach(function (k) { o.stroke([[x - 0.23, y + k], [x + 0.23, y + k]], 0.161, on ? '#d9480f' : '#6b7880', 4); });
        return;
      }
      function shaft() {
        o.drum(x + 0.34, y, 0, 0.035, 0.18, 'x', '#c9d2d6'); o.drum(x + 0.42, y, 0, 0.1, 0.05, 'x', '#7d8b93');
        if (o.way.x > 0) { var a = on ? s.phase * RAD : 0; path(c, [P(x + 0.446, y, 0), P(x + 0.446, y + 0.08 * Math.cos(a), 0.08 * Math.sin(a))], '#ffd24a', 3); }
      }
      function body() {
        o.drum(x - 0.26, y, 0, 0.17, 0.08, 'x', '#3d6076'); o.drum(x, y, 0, 0.2, 0.46, 'x', '#4b7890');
        [-0.12, -0.04, 0.04, 0.12].forEach(function (n) {
          var pts = [];
          for (var i = 0; i <= 24; i++) { var a = i / 24 * 2 * Math.PI, near = Math.cos(a) * o.way.y + Math.sin(a) * o.way.z > 0; if (near) pts.push(P(x + n, y + 0.2 * Math.cos(a), 0.2 * Math.sin(a))); else if (pts.length) { if (pts.length > 1) path(c, pts, '#30566b', 1.5); pts = []; } }
          if (pts.length > 1) path(c, pts, '#30566b', 1.5);
        });
      }
      o.box(x, y + 0.22, 0, 0.36, 0.06, 0.36, '#30566b');
      if (o.way.x > 0) { body(); shaft(); } else { shaft(); body(); }
      o.box(x - 0.04, 0.4, 0, 0.26, 0.14, 0.2, '#5d8ba3');
    }
    floor();
    [[P(-1.08, 0, 0)[2], supply], [P(-0.2, 0, 0)[2], board], [P(0.4, 0, 0)[2], branches], [P(1.05, 0.65, 0)[2], load]]
      .concat(fitted ? [[P(1.05, -0.35, 0)[2], bank]] : [])
      .sort(function (a, b) { return a[0] - b[0]; }).forEach(function (part) { part[1](); });

    function tag(text, x, y, z, colour, dir, full) { var q = P(x, y, z); return { text: text, x: q[0], y: q[1], colour: colour, dir: dir, on: full }; }
    var up = -Math.PI / 2, screen = P(-1.08, 0.24, 0.08), list = [];
    list.push(tag('Clamp ' + d.line.toFixed(1) + ' A', -1.08, 0.62, 0.08, '#a33f12', Math.PI / 2, true));
    list.push(on ? tag('Supply', -1.4, -0.62, 0, SOFT, up) : tag('Still live', -1.4, -0.4, 0, RED, up, true));
    if (fitted) list.push(tag(s.job === 'off' ? 'Charge ' + charge(d) : s.job === 'run' ? 'Bank ' + d.bank + ' kvar' : 'Capacitor bank', 1.02 + dx, -0.74, 0, s.job === 'off' ? RED : AMBER, up, s.job !== 'fit'));
    list.push(on ? tag('Switchboard', -0.2, -0.76, 0.1, INK, up) : tag('Locked off', -0.26, 0.16, 0.18, RED, Math.PI / 2, true));
    if (s.job === 'off') list.push(tag('Bleed resistor', 0.76, -0.715, 0, '#7a4a26', Math.PI));
    list.push(tag(on ? d.load.name + ' ' + d.loadAmps.toFixed(1) + ' A' : d.load.name + ' off', 1.05, 0.72, 0.18, BLUE, Math.PI / 2));
    tags(c, list, [0, 26, sw, area], w < 420 ? 12 : 13, o.front ? [[screen[0], screen[1], S * 0.36, S * 0.22]] : []);
    var good = on && d.net > -0.005 && d.pf3 >= AIM;
    line(c, g, verdict(s, d), 10, 14, sw - 20, 15, good ? GREEN : s.job === 'before' ? INK : RED);

    // Meters along the bottom.
    c.fillStyle = '#ffffff'; c.fillRect(0, area, w, hud); path(c, [[0, area], [w, area]], '#c2cdd2', 1.5);
    var cells = on ? [
      ['Supply ' + d.line.toFixed(1) + ' A', d.line / top, d.line > d.was + 0.05 ? RED : GREEN, d.was / top, 'was ' + d.was.toFixed(1) + ' A'],
      ['pf ' + pfWords(d).split(' ')[0], d.pf3, good ? GREEN : AMBER, AIM, d.side === 'unity' ? 'unity' : d.side],
      ['Q ' + fix(Math.abs(d.net), 1) + ' kvar', Math.abs(d.net) / 30, d.net < -0.005 ? RED : BLUE, undefined, d.side === 'leading' ? 'leading' : 'from supply']
    ] : s.job === 'off' ? [
      ['Supply 0 A', 0, GREEN, undefined, 'isolated'], ['Charge ' + (d.charge < 0.01 ? '<1%' : charge(d)), d.charge, RED, undefined, 'draining'], ['Hands off', 1, RED, undefined, 'prove dead']
    ] : [
      ['Supply 0 A', 0, GREEN, undefined, 'not proof'], ['Locked off', 1, RED, undefined, 'padlock on'], ['Proved dead', 1, GREEN, undefined, 'load side']
    ];
    cells.forEach(function (cell, i) {
      var cw = w / 3, x = cw * i + 8, bw = cw - 16;
      line(c, g, cell[0], x, area + 17, bw, 15, INK); bar(c, x, area + 33, bw, 13, cell[1], cell[2], cell[3]); line(c, g, cell[4], x, area + 62, bw, 12, SOFT);
    });

    if (!wide) return;
    // Power triangle for the supply. A leading result drops below the base line.
    var tx = sw + 26, tw = w - tx - 26, my = 40, mh = area - 112;
    path(c, [[sw + 6, 14], [sw + 6, area - 12]], '#c2cdd2', 1.5); line(c, g, 'Seen by the supply', sw + 18, 20, w - sw - 28, 15, INK);
    if (!on) { line(c, g, 'Isolated: no current', sw + 18, 54, w - sw - 28, 14, SOFT); return; }
    var k = Math.min(tw / 30, mh / 58), by = my + 27 * k + 8, ex = tx + d.load.p * k, ey = by - d.net * k;
    if (d.loadQ > 0.01) path(c, [[tx, by], [ex, by - d.loadQ * k], [ex, by]], GREY, 2, [5, 4]);
    g.arrow(tx, by, ex, by, GREEN, 4); if (Math.abs(ey - by) > 7) g.arrow(ex, by, ex, ey, d.net < 0 ? RED : BLUE, 4);
    if (Math.abs(ey - by) > 2) g.arrow(tx, by, ex, ey, INK, 4);
    line(c, g, 'P ' + d.load.p + ' kW   S ' + fix(d.kva, 1) + ' kVA', sw + 18, area - 38, w - sw - 28, 14, INK);
    line(c, g, 'Q ' + fix(Math.abs(d.net), 1) + ' kvar ' + (d.side === 'unity' ? '' : d.side), sw + 18, area - 18, w - sw - 28, 14, d.net < -0.005 ? RED : BLUE);
  }

  var JOBS = ['before', 'fit', 'run', 'off'];
  // Each job step starts from the beginning, so a bank just switched off always shows its full charge.
  // The job ends at 'off'. The bank is still charged there, so no job step or tap leads on from it to a live board.
  function nextJob(s) { return s.job === 'off' ? {} : { job: JOBS[JOBS.indexOf(s.job) + 1], phase: 0 }; }
  // Only this button leaves 'off'. It starts a new simulation, not another step of the same job.
  function restart(s) { return ended(s) ? { job: 'before', phase: 0 } : {}; }
  function ended(s) { return s.job === 'off'; }
  function stepping(s) { return !ended(s); }
  function nextStage(s) { return { stages: (s.stages + 1) % (MAX + 1) }; }
  function running(s) { return s.job === 'run'; }

  ECD.lab({
    id: 'ac-08',
    outcome: 'The apprentice can find the cause of low power factor, calculate the kvar of correction needed to reach a target power factor, and name the safety and supply authority points to check.',
    term: 'Power factor correction means supplying some of a load’s reactive power close to the load, usually with capacitors, so less comes from the supply. One kvar is 1000 var.',
    topic: 'power factor correction',
    mapping: 'UEEEL0020 element 2, PC 2.5 (alter circuits to comply with power factor correction requirements) and PC 2.7 (improve low power factor by altering reactive power). Power factor improvement: requirements, methods, local supply authority and AS/NZS 3000 requirements, capacitor installation safety and manufacturer catalogues. Range: determining the cause of low power factor.',
    notes: [
      { title: 'Find the cause first', body: ['Low power factor on site usually comes from inductive loads such as motors, transformers and older magnetic ballasts. They draw lagging reactive current to build their magnetic fields.', 'A motor running with little load still needs most of its magnetising current. It does little useful work, so its power factor is poor. Look for idling or oversized motors before choosing a capacitor. Switching off a motor that is not needed also cuts the reactive power.'] },
      { title: 'What the capacitor does', body: ['Capacitor current leads the voltage. Inductive current lags it. The leading reactive current cancels part of the lagging reactive current, so less has to come from the supply.', 'The load still uses the same true power and draws the same current. Only the current upstream of the capacitor connection falls. The capacitor connects in parallel with the load.'] },
      { title: 'Do not add too much', body: ['Too much capacitance makes the power factor lead, and supply current starts to rise again. It can also push the voltage up. This is why larger sites switch a bank in stages as the load changes.', 'If harmonics are present, a plain capacitor bank may overload. Check the manufacturer’s catalogue and get design advice.'] },
      { title: 'On the job', body: ['Balance a factory: a workshop’s power bill includes a charge for poor power factor. The big saw and compressor often idle between jobs. Find the cause, work out the kvar, then check that the supply current falls.', 'Use the capacitor manufacturer’s catalogue for voltage rating, kvar at that voltage, temperature, ventilation and switching gear.'] },
      { title: 'Capacitor safety', body: ['A capacitor can hold a dangerous charge after the supply is off. Isolate and lock out. Let it discharge through its rated bleed resistor, or use a rated discharge tool. Then prove dead before touching. Never short the terminals with a screwdriver.', 'Prove your tester on a known source, test the capacitor, then prove the tester again. A clamp meter showing 0 A only shows that no current is flowing. It does not prove the circuit is dead.', 'Fitting or altering a bank is work for a licensed electrician, or an apprentice under proper supervision, with the supply isolated.'] },
      { title: 'Rules to check', body: ['Supply authority: check the local electricity distributor’s requirements for target power factor, bank switching and approval before work starts.', 'Check AS/NZS 3000 for power factor and capacitor requirements, clause TBC. Check IEC requirements separately, reference TBC. The 0.95 target here is a practice figure, not a quoted limit.'] },
      { title: 'Voltage and standards', body: [AU.note, 'The live views use ' + VOLTS + ' V single phase and ' + LINE + ' V three phase at ' + HERTZ + ' Hz. The worked example is a 240 V site case.', 'A capacitor’s kvar changes with the square of the voltage. A stage rated ' + STAGE + ' kvar at ' + LINE + ' V gives about ' + fix(STAGE * Math.pow(AU.siteLineVolts / LINE, 2), 1) + ' kvar at ' + AU.siteLineVolts + ' V. Use the rated voltage for real work.', AU.standard, AU.otherStandard] }
    ],
    state: { watts: 2400, pf: 0.6, target: '0.95', job: 'run', load: 'work', stages: 3 },
    controls: [
      { key: 'watts', label: 'True power', min: 600, max: 6000, step: 300, unit: 'W', parts: ['teach', 'calc'] },
      { key: 'pf', label: 'Starting power factor', min: 0.5, max: 0.85, step: 0.05, unit: '', parts: ['teach', 'calc'] },
      { key: 'target', label: 'Target power factor', options: [['0.9', '0.90'], ['0.95', '0.95'], ['1', '1.00']], parts: ['teach', 'calc'] },
      { label: 'Next job step', action: nextJob, parts: ['rig'], show: stepping },
      { label: 'Restart: new simulation, no bank, supply on', action: restart, parts: ['rig'], show: ended },
      { key: 'load', label: 'Factory load', options: [['work', 'Motors working'], ['idle', 'Motors idling'], ['heat', 'Heaters only']], parts: ['rig'] },
      { key: 'stages', label: 'Stages switched in', min: 0, max: MAX, step: 1, unit: '', parts: ['rig'], show: running },
      { label: 'Next stage', action: nextStage, parts: ['rig'], show: running }
    ],
    model: model, speed: 40, step: 30,
    teach: {
      lead: 'A capacitor supplies some of the reactive power. The Q side shortens, the angle closes and the supply current drops.',
      caption: 'Single phase, ' + VOLTS + ' V, ' + HERTZ + ' Hz. The true power P never changes. The orange arrow is the capacitor’s reactive power, Qc. The dashed line is where the triangle started. The picture zooms to fit the load.',
      hint: 'Press Play or Step to add the capacitor. Then try a target of 1.00 and see how many more var it needs.',
      draw: draw2, read: read2, describe: describe2
    },
    rig: {
      title: 'Balance a factory: fit a capacitor bank',
      lead: 'Step the bank in and watch the clamp meter. Then change the load and find out why the same bank can be too big.',
      caption: 'Model only. Three phase, ' + LINE + ' V line. Each stage is 5 kvar at ' + LINE + ' V. The bank and the load are in parallel, and the clamp is around one supply conductor, upstream of both. Beads rock because the current is AC. Load sizes and the discharge rate are illustrative. The discharge picture repeats while playing. An isolated bank does not recharge itself. Not to scale.',
      studio: { make: 'createFactory', hint: 'While running, tap the capacitor bank for the next stage. Tap the switchboard for the next job step. The steps end at switched off, with the bank still charged. Restart then begins a new simulation. Drag to look around.' },
      hint: 'Next job step goes through before, fit the bank, running and switched off, then stops because the bank is still charged. Restart begins a new simulation. While running, tap the picture to switch in the next stage. Swipe or use Turn to look around.',
      draw: draw3, read: read3, describe: describe3,
      tap: function (x, y, s) { return s.job === 'run' ? nextStage(s) : nextJob(s); }
    },
    calc: {
      title: 'Size the correction',
      intro: 'Site case: a 240 V, 50 Hz single phase load takes 2400 W at 0.6 lagging. Correct it to 0.95 lagging. Then use the same steps for a 30 kW three phase load.',
      basis: 'Illustrative example only, at the 240 V still very standard on site. The live sum uses the ' + VOLTS + ' V nominal supply, so its amps and µF are a little higher. It assumes steady sine wave voltage and current. No AS/NZS or IEC limit is applied. The 0.95 target is a practice figure. Check the supply authority, AS/NZS 3000 and the capacitor manufacturer for real work.',
      steps: [
        { title: 'Reactive power now', math: 'Q1 = P × tan(cos⁻¹ 0.6) = 2400 × 1.3333 = 3200 var', say: 'This is the reactive power the supply provides before correction. It matches the last lesson.' },
        { title: 'Find the target angle', math: 'cos⁻¹ 0.95 = 18.19°', say: 'Find the angle first. It is the angle of the corrected power triangle.' },
        { title: 'Reactive power allowed at the target', math: 'Q2 = 2400 × tan 18.19° = 2400 × 0.3287 = 789 var', say: 'The supply can still provide this much at 0.95.' },
        { title: 'The capacitor supplies the difference', math: 'Qc = 3200 − 789 = 2411 var', say: 'This is the correction needed.', answer: true },
        { title: 'Capacitor size', math: 'C = Qc ÷ (2π × f × V²) = 2411 ÷ (2π × 50 × 240²) = 133 µF', say: 'The formula gives farads. Multiply by 1 000 000 for microfarads.' },
        { title: 'Supply current before and after', math: 'Before: 2400 ÷ (240 × 0.6) = 16.7 A.  After: 2400 ÷ (240 × 0.95) = 10.5 A', say: 'The load does the same work with less current from the supply.' },
        { title: 'Three phase: reactive power now', math: 'Q1 = 30 × tan(cos⁻¹ 0.75) = 26.46 kvar', say: 'The steps are the same for 30 kW at 0.75 lagging. Working in kW gives kvar.' },
        { title: 'Three phase: allowed at 0.95', math: 'Q2 = 30 × tan 18.19° = 9.86 kvar', say: 'The target is the same, so the angle is the same.' },
        { title: 'Three phase: total correction', math: 'Qc = 26.46 − 9.86 = 16.60 kvar', say: 'This is the total for all three phases. In the 3D factory, three 5 kvar stages fall just short and four stages pass the target.', answer: true }
      ],
      sum: function (s, d) {
        return 'Qc = ' + fix(d.q1, 0) + ' − ' + fix(d.q2, 0) + ' = ' + fix(d.qc, 0) + ' var. At ' + VOLTS + ' V, C = ' + fix(d.farads, 0) + ' µF';
      },
      status: function (s, d) {
        return s.watts + ' W corrected from ' + s.pf.toFixed(2) + ' to ' + d.target.toFixed(2) + ' at ' + VOLTS + ' V. Supply current falls from ' + d.amps1.toFixed(1) + ' A to ' + d.amps2.toFixed(1) + ' A.';
      }
    },
    check: [
      { prompt: 'Why does adding capacitance reduce the supply current of an inductive load?', options: [['a', 'The capacitor lowers the true power that the load uses'], ['b', 'The capacitor supplies leading reactive current that cancels part of the load’s lagging reactive current'], ['c', 'The capacitor adds more lagging current to match the load']], answer: 'b',
        right: 'Correct. The capacitor supplies leading reactive current that cancels part of the lagging reactive current drawn by the inductive load, so less reactive current comes from the supply.',
        wrong: { a: 'The load still uses the same true power. The capacitor’s leading reactive current cancels part of the lagging reactive current, so less reactive current comes from the supply.', c: 'Capacitor current leads. It cancels part of the load’s lagging reactive current, so less reactive current comes from the supply.' } },
      { prompt: 'Which safety step is right before touching a capacitor in a correction bank?', options: [['a', 'Touch it as soon as the supply is off, because it cannot hold a charge'], ['b', 'Check that a clamp meter shows 0 A, then touch the terminals'], ['c', 'Isolate, let it discharge through its rated bleed resistor, then prove dead']], answer: 'c',
        right: 'Correct. A capacitor holds charge after switch-off, so discharge it through the rated bleed resistor and prove dead before touching. Two other points to name are using the correct voltage rating, and following supply authority and AS/NZS 3000 requirements.',
        wrong: { a: 'A capacitor can stay charged after the supply is off. Isolate, let it discharge through the rated bleed resistor, then prove dead before touching.', b: 'A clamp meter shows current, not stored voltage. Isolate, let the capacitor discharge through the rated bleed resistor, then prove dead before touching.' } },
      { prompt: 'A 10 kW load at 0.7 lagging is corrected to unity. Find Qc.', fields: [{ label: 'Capacitor reactive power, Qc', value: 10.2, unit: 'kvar', aliases: ['kvars', 'kilovar', 'kilovars'] }],
        right: 'Correct. Qc = 10 × tan(cos⁻¹ 0.7) = 10.2 kvar. At unity none of the reactive power comes from the supply.',
        wrong: 'At unity the supply provides no reactive power, so Qc equals all of Q1. Qc = 10 × tan(cos⁻¹ 0.7) = 10 × 1.02 = 10.2 kvar.' }
    ]
  });
  // Reset view must not touch the job: an isolated bank stays isolated at the same charge. Phase drives that charge.
  // Reset all still starts everything again.
  var JOB_STATE = ['job', 'load', 'stages', 'phase'], lesson = ECD.lessons['ac-08'];
  lesson.resets = lesson.resets.filter(function (key) { return JOB_STATE.indexOf(key) < 0; });
})();
