/* LESSON-AC-09 · Three-phase generation, phase sequence, star and delta.
   One private model feeds the 2D view, the 3D terminal block, the worked example and the readouts. */
(function () {
  'use strict';
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js

  /* ---------- pure maths ---------- */
  var RAD = Math.PI / 180, ROOT3 = Math.sqrt(3);
  // Five link positions on the block. Terminals: 0 U1, 1 V1, 2 W1, 3 U2, 4 V2, 5 W2.
  var SLOTS = [[5, 3], [3, 4], [0, 5], [1, 3], [2, 4]];
  var SLOT_NAMES = ['W2 to U2', 'U2 to V2', 'U1 to W2', 'V1 to U2', 'W1 to V2'];
  var STAR = '11000', DELTA = '00111';
  var QUANTITIES = ['vl', 'vp', 'il', 'ip'];

  function polar(size, degrees) { return [size * Math.cos(degrees * RAD), size * Math.sin(degrees * RAD)]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function scale(a, k) { return [a[0] * k, a[1] * k]; }
  function mag(a) { return Math.hypot(a[0], a[1]); }

  // Solves any mix of links, right or wrong, for three equal elements U1-U2, V1-V2 and W1-W2.
  function solve(links, line, ohms, lags) {
    var phaseVolts = line / ROOT3, group = [0, 1, 2, 3, 4, 5], k;
    var top = lags.map(function (lag) { return polar(phaseVolts, -lag); });
    SLOTS.forEach(function (slot, i) {
      if (links[i] !== '1') return;
      var from = group[slot[0]], to = group[slot[1]];
      group = group.map(function (g) { return g === from ? to : g; });
    });
    var short = group[0] === group[1] || group[1] === group[2] || group[0] === group[2];
    var volts = [], amps = [], lineAmps = [[0, 0], [0, 0], [0, 0]];
    for (k = 0; k < 3; k++) {
      var held = [0, 1, 2].filter(function (t) { return group[t] === group[3 + k]; }), end;
      if (short) end = top[k];
      else if (held.length) end = top[held[0]];
      else { // a floating joint settles at the average of the equal elements tied to it
        var tied = [0, 1, 2].filter(function (t) { return group[3 + t] === group[3 + k]; });
        end = tied.reduce(function (sum, t) { return [sum[0] + top[t][0] / tied.length, sum[1] + top[t][1] / tied.length]; }, [0, 0]);
      }
      volts[k] = sub(top[k], end);
      amps[k] = scale(volts[k], 1 / ohms);
    }
    if (!short) for (k = 0; k < 3; k++) {
      lineAmps[k] = [lineAmps[k][0] + amps[k][0], lineAmps[k][1] + amps[k][1]];
      for (var t = 0; t < 3; t++) if (group[t] === group[3 + k]) lineAmps[t] = sub(lineAmps[t], amps[k]);
    }
    return { short: short, volts: volts, amps: amps, lineAmps: lineAmps };
  }

  function model(s) {
    var right = s.order === '132' ? [0, 240, 120] : [0, 120, 240];
    // source: 'block' is the terminal block. 'rev' and 'ok' show the star supply windings with winding 3 reversed or correct.
    var windings = s.source === 'rev' || s.source === 'ok', reversed = s.source === 'rev';
    var lags = reversed ? [right[0], right[1], right[2] + 180] : right; // swapped ends turn that phase voltage round by half a cycle
    var tips = lags.map(function (lag) { return polar(s.volts / ROOT3, -lag); });
    var net = solve(s.links, s.volts, s.ohms, lags);
    var kind = s.links === STAR ? 'star' : s.links === DELTA ? 'delta' : net.short ? 'short' : 'part';
    var starVolts = s.volts / ROOT3, starAmps = starVolts / s.ohms, deltaAmps = s.volts / s.ohms;
    var clean = kind === 'star' || kind === 'delta';
    return {
      kind: kind, clean: clean, short: net.short, lags: lags,
      starVolts: starVolts, starAmps: starAmps, deltaAmps: deltaAmps, deltaLine: ROOT3 * deltaAmps,
      vl: s.volts, vp: kind === 'delta' ? s.volts : starVolts,
      ip: kind === 'delta' ? deltaAmps : starAmps, il: kind === 'delta' ? ROOT3 * deltaAmps : starAmps,
      volts: net.volts, amps: net.amps, lineAmps: net.lineAmps,
      elementVolts: net.volts.map(mag), elementAmps: net.amps.map(mag), lineSizes: net.lineAmps.map(mag),
      now: lags.map(function (lag) { return Math.sin((s.phase - lag) * RAD); }),
      lit: QUANTITIES[Math.floor((((s.phase % 360) + 360) % 360) / 90)],
      windings: windings, reversed: reversed, rightLags: right,
      supplyVolts: [0, 1, 2].map(function (k) { return mag(sub(tips[k], tips[(k + 1) % 3])); }), // L1 to L2, L2 to L3, L3 to L1
      // The load stays isolated for as long as the supply windings are on show.
      powered: !windings && s.live === 'on' && !net.short, tripped: !windings && s.live === 'on' && net.short
    };
  }

  /* ---------- wording ---------- */
  function v0(x) { return Math.round(x) + ' V'; }
  function a1(x) { return x.toFixed(1) + ' A'; }
  function orderText(s) { return s.order === '132' ? 'L1, L3, L2' : 'L1, L2, L3'; }
  function each(list, show) {
    var shown = list.map(show);
    return shown[0] === shown[1] && shown[1] === shown[2] ? shown[0] + ' each' : shown.join(', ');
  }
  function kindText(d) {
    return { star: 'Star', delta: 'Delta', short: 'Wrong: lines joined', part: 'Not star or delta' }[d.kind];
  }
  var LIT_WORDS = {
    vl: 'Line voltage: between any two lines', vp: 'Phase voltage: across one element',
    il: 'Line current: in a supply conductor', ip: 'Phase current: through one element'
  };
  function linksText(s) {
    var fitted = SLOT_NAMES.filter(function (n, i) { return s.links[i] === '1'; });
    return fitted.length ? fitted.join(', ') : 'none';
  }

  /* ---------- link actions. Any change by hand isolates the supply first. ---------- */
  function toggle(s, i) {
    var next = s.links.split('');
    next[i] = next[i] === '1' ? '0' : '1';
    return { links: next.join(''), slot: String(i), live: 'off' };
  }

  /* ---------- drawing tools ---------- */
  var INK = '#14232b', SOFT = '#4c5d66', VOLTS = '#5a3a9c', AMPS = '#a94b12', WARN = '#a3222c', GOOD = '#1c6b3c';
  var PHASE = ['#c22a2f', '#ffffff', '#24418f'], PHASE_TEXT = ['#a81f26', INK, '#24418f'];

  function fit(g, text, x, y, room, colour, size, align, bold) {
    g.text(text, x, y, colour, Math.max(9, Math.min(size, room / (text.length * (bold ? 0.57 : 0.53)))), align, bold);
  }
  function stroke(c, pts, colour, width) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.strokeStyle = colour; c.lineWidth = width; c.lineJoin = c.lineCap = 'round'; c.stroke();
  }
  // White conductors get a dark edge so they show on a light page.
  function wire(c, pts, k, width) {
    if (k === 1) stroke(c, pts, '#4c5d66', width + 2.4);
    stroke(c, pts, PHASE[k], width);
  }
  function panel(c, x, y, w, h, fill, edge) {
    c.beginPath(); c.rect(x, y, w, h);
    c.fillStyle = fill; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1.2; c.stroke(); }
  }
  function mixPoint(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function zigzag(c, a, b, colour, width) {
    var len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, size = Math.min(7, len * 0.09);
    var pts = [a, mixPoint(a, b, 0.24)];
    for (var i = 0; i < 6; i++) {
      var m = mixPoint(a, b, 0.24 + (i + 0.5) * 0.52 / 6), side = i % 2 ? -size : size;
      pts.push([m[0] + nx * side, m[1] + ny * side]);
    }
    pts.push(mixPoint(a, b, 0.76), b);
    stroke(c, pts, colour, width);
  }

  /* ---------- 2D: alternator, waves, connection diagram ---------- */
  function alternator(c, g, cx, cy, r, s) {
    var way = s.order === '132' ? -1 : 1, turn = way * s.phase * RAD, i;
    var shade = c.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.1, cx, cy, r);
    shade.addColorStop(0, '#dfe7ea'); shade.addColorStop(1, '#93a4ad');
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = shade; c.fill();
    c.strokeStyle = '#5c6e77'; c.lineWidth = 1.5; c.stroke();
    c.beginPath(); c.arc(cx, cy, r * 0.62, 0, Math.PI * 2); c.fillStyle = '#f7fafb'; c.fill(); c.stroke();
    // Magnet rotor. Its N pole passes the three windings in turn, 120 degrees apart.
    var ux = Math.sin(turn), uy = -Math.cos(turn), half = r * 0.16, long = r * 0.52;
    [[1, '#b9202b'], [-1, '#1f4b9c']].forEach(function (pole) {
      var ex = cx + ux * long * pole[0], ey = cy + uy * long * pole[0];
      c.beginPath();
      c.moveTo(cx - uy * half, cy + ux * half); c.lineTo(ex - uy * half, ey + ux * half);
      c.lineTo(ex + uy * half, ey - ux * half); c.lineTo(cx + uy * half, cy - ux * half); c.closePath();
      c.fillStyle = pole[1]; c.fill();
      if (r > 27) g.text(pole[0] > 0 ? 'N' : 'S', cx + ux * long * 0.68 * pole[0], cy + uy * long * 0.68 * pole[0], '#ffffff', Math.max(10, r * 0.2), 'center', true);
    });
    g.dot(cx, cy, Math.max(2, r * 0.06), INK);
    for (i = 0; i < 3; i++) {
      var a = i * 120 * RAD, x = cx + Math.sin(a) * r * 0.86, y = cy - Math.cos(a) * r * 0.86, box = Math.max(16, r * 0.36);
      panel(c, x - box / 2, y - box / 2, box, box, PHASE[i], '#4c5d66');
      g.text('L' + (i + 1), x, y, i === 1 ? INK : '#ffffff', Math.max(10, box * 0.52), 'center', true);
    }
  }

  function waves(c, g, x, y, w, h, s, d) {
    var top = y + 30, base = y + h - 16, mid = (top + base) / 2, amp = (base - top) / 2 - 2, k, i;
    function px(deg) { return x + w * deg / 360; }
    fit(g, d.reversed ? 'Winding 3 reversed: L3 wave is upside down' : 'Phase order ' + orderText(s), x + w / 2, y + 8, w, d.reversed ? WARN : INK, 14, 'center', true);
    panel(c, x, top - 2, w, base - top + 4, '#ffffff', '#c9d3d8');
    g.line(x, mid, x + w, mid, '#9fb0b8', 1);
    for (k = 0; k < 3; k++) {
      var pts = [];
      for (i = 0; i <= 72; i++) pts.push([px(i * 5), mid - amp * Math.sin((i * 5 - d.lags[k]) * RAD)]);
      wire(c, pts, k, 2.4);
      g.text('L' + (k + 1), px((90 + d.lags[k]) % 360), top - 9, PHASE_TEXT[k], 12, 'center', true);
    }
    if (!d.reversed) g.text('120°', px(150), top - 9, SOFT, 11);
    if (w > 260 && !d.reversed) { g.line(px(104), top - 9, px(150) - 17, top - 9, SOFT, 1); g.arrow(px(150) + 17, top - 9, px(196), top - 9, SOFT, 1); }
    var now = px(((s.phase % 360) + 360) % 360);
    g.line(now, top, now, base, INK, 1.5);
    for (k = 0; k < 3; k++) { g.dot(now, mid - amp * d.now[k], 5, INK); g.dot(now, mid - amp * d.now[k], 3.4, PHASE[k]); }
    g.text('0', x + 3, y + h - 6, SOFT, 11, 'left');
    g.text('10 ms', x + w / 2, y + h - 6, SOFT, 11);
    g.text('20 ms', x + w, y + h - 6, SOFT, 11, 'right');
  }

  /* The star supply windings as arrows, correct beside winding 3 as it is now. Tip to tip is the line voltage. */
  function siteVolts(d, s) { return d.supplyVolts.map(function (v) { return Math.round(v / s.volts * AU.siteLineVolts); }); }
  function fans(c, g, x, y, w, h, s, d) {
    var row = Math.max(15, Math.min(24, h * 0.085)), foot = row * 5 + 4, room = h - 22 - foot;
    var R = Math.max(18, Math.min(w * 0.19, (room - 34) / (d.reversed ? 1.62 : 1.55))), cy = y + 40 + R;
    fit(g, d.reversed ? 'Supply winding 3 is reversed' : 'Supply winding 3 is correct', x + w / 2, y + 10, w - 8, d.reversed ? WARN : INK, 16, 'center', true);
    [d.rightLags, d.lags].forEach(function (lags, side) {
      var cx = x + w * (side ? 0.75 : 0.25), k;
      var tip = lags.map(function (lag) { return [cx + R * Math.sin(lag * RAD), cy - R * Math.cos(lag * RAD)]; });
      for (k = 0; k < 3; k++) stroke(c, [tip[k], tip[(k + 1) % 3]], VOLTS, 2.4);
      for (k = 0; k < 3; k++) {
        if (k === 1) g.line(cx, cy, tip[k][0], tip[k][1], '#4c5d66', 6.5);
        g.arrow(cx, cy, tip[k][0], tip[k][1], k === 1 ? '#aab3bc' : PHASE[k], 4);
        g.text('L' + (k + 1), tip[k][0] + (tip[k][0] - cx) / R * 11, tip[k][1] + (tip[k][1] - cy) / R * 11, PHASE_TEXT[k], 13, 'center', true);
      }
      g.dot(cx, cy, 4, INK);
    });
    var top = y + h - foot + row / 2, names = ['L1 to L2', 'L2 to L3', 'L3 to L1'], site = siteVolts(d, s);
    fit(g, 'Correct', x + w * 0.52, top, w * 0.26, INK, 14, 'center', true); fit(g, 'Now', x + w * 0.8, top, w * 0.26, d.reversed ? WARN : GOOD, 14, 'center', true);
    names.forEach(function (n, i) {
      var at = top + row * (i + 1), low = d.supplyVolts[i] < s.volts - 1;
      fit(g, n, x + w * 0.08, at, w * 0.3, INK, 14, 'left');
      fit(g, v0(s.volts), x + w * 0.52, at, w * 0.26, INK, 14, 'center', true); fit(g, v0(d.supplyVolts[i]), x + w * 0.8, at, w * 0.26, low ? WARN : INK, 14, 'center', true);
    });
    fit(g, 'On a ' + AU.siteLineVolts + ' V site: ' + site.join(', ') + ' V. Load isolated.', x + w / 2, top + row * 4, w - 8, INK, 13);
  }

  function diagram(c, g, x, y, w, h, s, d) {
    if (d.windings) { fans(c, g, x, y, w, h, s, d); return; }
    if (!d.clean) {
      panel(c, x + 4, y + 6, w - 8, h - 12, '#fbf3ee', AMPS);
      fit(g, 'The 3D links are part fitted', x + w / 2, y + h / 2 - 14, w - 24, INK, 16, 'center', true);
      fit(g, 'Choose Star or Delta to see its diagram', x + w / 2, y + h / 2 + 12, w - 24, INK, 14);
      return;
    }
    var star = d.kind === 'star', chips = Math.max(108, Math.min(190, w * 0.36)), dw = w - chips - 6;
    fit(g, star ? 'Star: three ends joined' : 'Delta: joined end to end', x + dw / 2, y + 10, dw, INK, 15, 'center', true);
    var bottom = y + h - 26, R = Math.min((dw - 24) / 2.56, (bottom - y - 36) / 2.2);
    var cx = x + dw / 2, cy = y + 32 + R * 1.45 + Math.max(0, (bottom - y - 36 - 2.2 * R) / 2), k;
    var dir = [[0, -1], [0.866, 0.5], [-0.866, 0.5]];
    var tip = dir.map(function (u) { return [cx + u[0] * R, cy + u[1] * R]; });
    var far = dir.map(function (u) { return [cx + u[0] * R * 1.42, cy + u[1] * R * 1.42]; });
    function shifted(a, b, by) { // the same span moved sideways away from the centre
      var m = mixPoint(a, b, 0.5), out = [m[0] - cx, m[1] - cy], len = Math.hypot(out[0], out[1]) || 1;
      return [[a[0] + out[0] / len * by, a[1] + out[1] / len * by], [b[0] + out[0] / len * by, b[1] + out[1] / len * by]];
    }
    function span(a, b, colour) { g.arrow(a[0], a[1], b[0], b[1], colour, 2.6); g.arrow(b[0], b[1], a[0], a[1], colour, 2.6); }
    for (k = 0; k < 3; k++) {
      var next = (k + 1) % 3, end = star ? [cx, cy] : tip[next];
      wire(c, [far[k], tip[k]], k, 4);
      zigzag(c, tip[k], end, (d.lit === 'vp' || d.lit === 'ip') ? INK : '#6d7f88', 3);
      var lx = far[k][0] + dir[k][0] * 10, ly = far[k][1] + dir[k][1] * 10;
      g.text('L' + (k + 1), k ? lx : lx + 14, k ? ly + 4 : ly + 12, PHASE_TEXT[k], 13, 'center', true);
    }
    for (k = 0; k < 3; k++) {
      var other = tip[(k + 1) % 3], line, u = dir[k], n = [-u[1] * 11, u[0] * 11];
      if (d.lit === 'vl' || (d.lit === 'vp' && !star)) { line = shifted(tip[k], other, star ? 0 : d.lit === 'vl' ? 13 : -13); span(mixPoint(line[0], line[1], 0.08), mixPoint(line[0], line[1], 0.92), VOLTS); }
      if (d.lit === 'vp' && star) span([tip[k][0] + n[0], tip[k][1] + n[1]], [cx + n[0] + u[0] * 6, cy + n[1] + u[1] * 6], VOLTS);
      if (d.lit === 'il') g.arrow(far[k][0], far[k][1], tip[k][0], tip[k][1], AMPS, 4.5);
      if (d.lit === 'ip') {
        if (star) line = [[tip[k][0] + n[0], tip[k][1] + n[1]], [cx + n[0], cy + n[1]]]; else line = shifted(tip[k], other, 13);
        var a = mixPoint(line[0], line[1], 0.2), b = mixPoint(line[0], line[1], 0.8);
        g.arrow(a[0], a[1], b[0], b[1], AMPS, 4);
      }
    }
    if (star) g.dot(cx, cy, 5, INK); else tip.forEach(function (p) { g.dot(p[0], p[1], 5, INK); });
    // The four quantities take turns.
    var rows = [['vl', 'VL', v0(d.vl)], ['vp', 'Vph', v0(d.vp)], ['il', 'IL', a1(d.il)], ['ip', 'Iph', a1(d.ip)]];
    var rh = Math.min(42, (h - 34) / 4), ry = y + Math.max(2, (h - 28 - rh * 4) / 2);
    rows.forEach(function (row, i) {
      var on = d.lit === row[0], colour = i < 2 ? VOLTS : AMPS, left = x + w - chips;
      panel(c, left, ry + i * rh + 2, chips - 2, rh - 4, on ? colour : '#ffffff', colour);
      g.text(row[1], left + 8, ry + (i + 0.5) * rh, on ? '#ffffff' : colour, 14, 'left', true);
      g.text(row[2], left + chips - 10, ry + (i + 0.5) * rh, on ? '#ffffff' : INK, 14, 'right', true);
    });
    fit(g, LIT_WORDS[d.lit], x + w / 2, y + h - 11, w - 8, d.lit[0] === 'v' ? VOLTS : AMPS, 14, 'center', true);
  }

  function draw2(c, w, h, s, d, g) {
    if (w >= 600) {
      var left = w * 0.5, split = h * 0.56;
      waves(c, g, 14, 8, left - 28, split - 8, s, d);
      var r = Math.min((h - split - 24) / 2, left * 0.17), cx = 24 + r;
      alternator(c, g, cx, split + 10 + r, r, s);
      var tx = cx + r + 20, room = left - tx - 8;
      ['One alternator', 'Three windings 120° apart', 'N passes each in turn,', 'so peaks come in turn'].forEach(function (t, i) {
        fit(g, t, tx, split + 10 + r + (i - 1.5) * 20, room, INK, 14, 'left', i === 0);
      });
      g.line(left, 14, left, h - 14, '#c9d3d8', 1);
      diagram(c, g, left + 10, 8, w - left - 20, h - 16, s, d);
    } else {
      var topH = Math.max(108, h * 0.37), small = Math.min(w * 0.13, topH * 0.38);
      alternator(c, g, 5 + small, topH * 0.54, small, s);
      waves(c, g, small * 2 + 16, 3, w - small * 2 - 24, topH - 5, s, d);
      g.line(6, topH + 3, w - 6, topH + 3, '#c9d3d8', 1);
      diagram(c, g, 5, topH + 7, w - 10, h - topH - 9, s, d);
    }
  }

  /* ---------- small 3D kit: x right, y up, z towards the viewer ---------- */
  var FAR = 15;
  function camera(area, angle, tilt, bounds) {
    var a = angle * RAD, b = tilt * RAD, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    var eye = [-sa * cb, sb, ca * cb];
    function flat(p) {
      var z = -p[0] * sa + p[2] * ca, depth = p[0] * eye[0] + p[1] * eye[1] + p[2] * eye[2], k = FAR / (FAR - depth);
      return [(p[0] * ca + p[2] * sa) * k, -(p[1] * cb - z * sb) * k, depth];
    }
    var pts = bounds.map(flat), xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var k = Math.min(area.w / (x1 - x0), area.h / (y1 - y0));
    function at(p) { var q = flat(p); return [area.x + area.w / 2 + (q[0] - (x0 + x1) / 2) * k, area.y + area.h / 2 + (q[1] - (y0 + y1) / 2) * k, q[2]]; }
    at.k = k;
    at.sees = function (p, n) { return (eye[0] * FAR - p[0]) * n[0] + (eye[1] * FAR - p[1]) * n[1] + (eye[2] * FAR - p[2]) * n[2] > 0; };
    at.light = function (n) { return 0.62 + 0.36 * Math.max(0, n[1]) + 0.2 * Math.max(0, n[0] * ca + n[2] * sa) * 0.6 + 0.16 * Math.max(0, n[0] * eye[0] + n[2] * eye[2]); };
    return at;
  }
  function tone(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { return Math.max(0, Math.min(255, Math.round(v * f))); }).join(',') + ')';
  }
  function blend(a, b, t) {
    var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16);
    return '#' + [16, 8, 0].map(function (sh) { var u = (p >> sh) & 255, v = (q >> sh) & 255; return ('0' + Math.round(u + (v - u) * t).toString(16)).slice(-2); }).join('');
  }
  function stage(c, at) {
    var jobs = [];
    function add(p, bias, f) { jobs.push([at(p)[2] + (bias || 0), f]); }
    function face(q, colour) {
      c.beginPath();
      q.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
      c.closePath(); c.fillStyle = colour; c.fill(); c.strokeStyle = colour; c.lineWidth = 0.7; c.stroke();
    }
    return {
      box: function (x, y, z, sx, sy, sz, colour, bias) { // x, y, z is the middle
        add([x, y, z], bias, function () {
          [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (n) {
            var m = [x + n[0] * sx / 2, y + n[1] * sy / 2, z + n[2] * sz / 2];
            if (!at.sees(m, n)) return;
            var u = n[0] ? [0, sy / 2, 0] : [sx / 2, 0, 0], v = n[2] ? [0, sy / 2, 0] : [0, 0, sz / 2];
            face([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function (e) {
              return at([m[0] + u[0] * e[0] + v[0] * e[1], m[1] + u[1] * e[0] + v[1] * e[1], m[2] + u[2] * e[0] + v[2] * e[1]]);
            }), tone(colour, at.light(n)));
          });
        });
      },
      post: function (x, y0, y1, z, r, colour, bias) {
        add([x, (y0 + y1) / 2, z], bias, function () {
          var N = 12, i, topFace = [];
          for (i = 0; i < N; i++) {
            var a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, m = (a + b) / 2, n = [Math.cos(m), 0, Math.sin(m)];
            var p = [x + r * Math.cos(a), z + r * Math.sin(a)], q = [x + r * Math.cos(b), z + r * Math.sin(b)];
            topFace.push(at([p[0], y1, p[1]]));
            if (at.sees([x + r * n[0], (y0 + y1) / 2, z + r * n[2]], n)) face([at([p[0], y0, p[1]]), at([p[0], y1, p[1]]), at([q[0], y1, q[1]]), at([q[0], y0, q[1]])], tone(colour, at.light(n)));
          }
          face(topFace, tone(colour, 1));
        });
      },
      add: add,
      paint: function () { jobs.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (j) { j[1](); }); }
    };
  }

  /* ---------- 3D: the terminal block ---------- */
  var X = [-2, 0, 2], BACK = -0.95, FRONT = 0.95, DECK = 0.5;
  // Where each terminal sits: U1 V1 W1 at the back, W2 U2 V2 at the front.
  var POST = [[-2, BACK], [0, BACK], [2, BACK], [0, FRONT], [2, FRONT], [-2, FRONT]];
  var NAMES = ['U1', 'V1', 'W1', 'U2', 'V2', 'W2'];
  var hits = []; // where the last drawing put each link position, so a tap lands on what is on screen

  function badge(c, g, text, p, size, fill, colour) {
    var w = text.length * size * 0.62 + 8;
    panel(c, p[0] - w / 2, p[1] - size * 0.72, w, size * 1.44, fill, '#6d7f88');
    g.text(text, p[0], p[1], colour, size, 'center', true);
  }

  function block(c, g, area, s, d) {
    var bounds = [];
    [-3, 3].forEach(function (x) { [-2.75, 3.35].forEach(function (z) { bounds.push([x, 0, z], [x, 0.9, z]); }); });
    var at = camera(area, s.angle - 16, 50, bounds), st = stage(c, at), i, big = at.k > 40, size = big ? 14 : 11;
    var swing = Math.sin(2 * s.phase * RAD), most = Math.max(1e-9, s.volts / s.ohms);
    st.box(0, -0.06, 0.3, 6.1, 0.12, 6.1, '#cfd9dd', -60);
    st.box(0, DECK / 2, 0, 5.6, DECK, 3.3, '#42555f', -40);
    for (i = 0; i < 3; i++) (function (k) {
      // Supply lead with a dot that rocks back and forth, as AC does.
      st.add([X[k], 0.4, -1.9], -30, function () {
        wire(c, [at([X[k], DECK + 0.12, BACK]), at([X[k], DECK + 0.1, -1.75]), at([X[k], 0.12, -2.5])], k, big ? 7 : 4.5);
        if (d.powered && d.lineSizes[k] > 0.01) {
          var p = mixPoint(at([X[k], DECK + 0.1, -1.72]), at([X[k], 0.12, -2.45]), 0.5 + 0.42 * Math.sin((2 * s.phase - d.lags[k]) * RAD));
          g.dot(p[0], p[1], big ? 6 : 4, INK); g.dot(p[0], p[1], big ? 4 : 2.6, '#f2a65e');
        }
      });
      // Heating element in front, glowing with the power it takes.
      var share = d.powered ? Math.pow(d.elementAmps[k] / most, 2) : 0, colour = blend('#8b9aa2', '#ef5a1c', Math.sqrt(share));
      [-0.45, 0.45].forEach(function (dx) {
        st.add([X[k] + dx, 0.2, 2], -20, function () { stroke(c, [at([X[k] + dx, 0.22, 1.65]), at([X[k] + dx, 0.22, 2.45])], '#38474f', big ? 4 : 2.6); });
      });
      st.box(X[k], 0.24, 2.6, 1.5, 0.44, 0.5, colour);
      [-0.45, -0.15, 0.15, 0.45].forEach(function (dx) { st.box(X[k] + dx, 0.25, 2.6, 0.06, 0.5, 0.56, tone2(colour), 0.02); });
    })(i);
    POST.forEach(function (p) {
      st.post(p[0], DECK, DECK + 0.1, p[1], 0.36, '#d9b45b', -10);
      st.post(p[0], DECK + 0.1, DECK + 0.42, p[1], 0.17, '#b98f35', 6);
    });
    SLOTS.forEach(function (slot, n) {
      var a = POST[slot[0]], b = POST[slot[1]], flat = a[1] === b[1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, on = s.links[n] === '1';
      if (on) st.box(mx, DECK + 0.17, mz, flat ? 2.5 : 0.46, 0.12, flat ? 0.46 : 2.4, d.tripped ? '#d8404a' : '#d57c3c', 2 + n * 0.01);
      else st.add([mx, DECK, mz], -9, function () {
        var hx = flat ? 0.62 : 0.17, hz = flat ? 0.17 : 0.55, q = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], [-hx, -hz]].map(function (e) { return at([mx + e[0], DECK, mz + e[1]]); });
        c.setLineDash([4, 3]); stroke(c, q, '#c5d2d8', 1.4); c.setLineDash([]);
      });
    });
    st.paint();
    // Labels go on last so nothing hides them.
    NAMES.forEach(function (n, k) { var p = POST[k]; badge(c, g, n, at([p[0], DECK, p[1] + (k < 3 ? -0.5 : 0.52)]), size, '#ffffff', INK); });
    hits = SLOTS.map(function (slot, n) {
      var a = POST[slot[0]], b = POST[slot[1]], p = at([(a[0] + b[0]) / 2, DECK + 0.25, (a[1] + b[1]) / 2]), chosen = s.slot === String(n), r = big ? 12 : 9;
      if (chosen) g.dot(p[0], p[1], r + 3, '#f2b632');
      g.dot(p[0], p[1], r, s.links[n] === '1' ? INK : '#ffffff');
      g.text(String(n + 1), p[0], p[1], s.links[n] === '1' ? '#ffffff' : INK, big ? 14 : 12, 'center', true);
      return p;
    });
    for (i = 0; i < 3; i++) {
      var lead = at([X[i], 0.12, -2.6]), terminal = at([X[i], DECK, BACK - 0.5]);
      if (Math.abs(lead[0] - terminal[0]) < size * 2.1 && Math.abs(lead[1] - terminal[1]) < size * 1.65) {
        lead[1] = terminal[1] + (lead[1] < terminal[1] ? -1 : 1) * size * 1.65;
      }
      badge(c, g, 'L' + (i + 1), lead, size, i === 1 ? '#ffffff' : PHASE[i], i === 1 ? INK : '#ffffff');
      var spot = at([X[i], 0.3, 2.6]), outer = spot[1] < at([0, 0.3, 0])[1] - size * 3 ? -1 : 1, low = spot[1] + outer * size * 1.5; // the current sits on the side away from the block
      badge(c, g, 'E' + (i + 1), spot, size, '#ffffff', INK);
      badge(c, g, d.powered ? a1(d.elementAmps[i]) : '0 A', [spot[0], low], size, '#fbf3ee', AMPS);
    }
  }
  function tone2(hex) { return blend(hex, '#14232b', 0.35); }

  function phasors(c, g, x, y, w, h, s, d, wide) {
    var r = wide ? Math.min(w / 2 - 22, h * 0.3) : Math.min(h / 2 - 10, w * 0.2), cx = wide ? x + w / 2 : x + r + 14, cy = wide ? y + 26 + r + 10 : y + h / 2;
    var tx = wide ? x + 8 : cx + r + 20, room = x + w - tx - 6, ty = wide ? cy + r + 28 : y + 14, step = wide ? 22 : Math.min(20, (h - 18) / 5);
    if (wide) fit(g, 'Size and angle now', x + w / 2, y + 10, w - 8, INK, 14, 'center', true);
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#c9d3d8'; c.lineWidth = 1.2; c.stroke();
    g.line(cx - r, cy, cx + r, cy, '#dbe3e6', 1); g.line(cx, cy - r, cx, cy + r, '#dbe3e6', 1);
    if (d.powered) {
      var turn = s.phase * RAD, ct = Math.cos(turn), sn = Math.sin(turn);
      var spin = function (p, k) { return [cx + (p[0] * ct - p[1] * sn) * k, cy - (p[0] * sn + p[1] * ct) * k]; };
      d.volts.forEach(function (p, k) {
        if (d.elementVolts[k] < 1) return;
        var q = spin(p, r * 0.92 / s.volts), t = spin(p, r * 0.92 / s.volts * (1 + 11 / (r * 0.92 * d.elementVolts[k] / s.volts)));
        if (k === 1) g.line(cx, cy, q[0], q[1], '#4c5d66', 5);
        g.arrow(cx, cy, q[0], q[1], k === 1 ? '#8798a1' : PHASE[k], 3);
        g.text('E' + (k + 1), t[0], t[1], PHASE_TEXT[k], 11, 'center', true);
      });
      d.lineAmps.forEach(function (p, k) {
        if (d.lineSizes[k] < 0.01) return;
        var q = spin(p, r * 0.8 * s.ohms / (ROOT3 * s.volts));
        g.arrow(cx, cy, q[0], q[1], AMPS, 2);
      });
    } else g.text(d.tripped ? 'TRIPPED' : 'OFF', cx, cy, d.tripped ? WARN : SOFT, Math.max(11, r * 0.26), 'center', true);
    var lines = [[kindText(d), d.clean ? GOOD : WARN, true]];
    if (d.tripped) lines.push(['Protection opened the', WARN], ['supply. Isolate and fix', WARN], ['the links.', WARN]);
    else if (!d.powered) lines.push(['Supply isolated.', INK], [d.short ? 'Two lines are joined.' : 'Check the links,', d.short ? WARN : INK], [d.short ? 'Do not switch on.' : 'then switch it on.', d.short ? WARN : INK]);
    else {
      lines.push(['Element volts', VOLTS, true], [each(d.elementVolts, v0), INK], ['Line amps (copper)', AMPS, true], [each(d.lineSizes, a1), INK]);
    }
    lines.forEach(function (l, i) { fit(g, l[0], tx, ty + i * step, room, l[1], 14, 'left', l[2]); });
  }

  var last = { w: 1, h: 1 };
  function draw3(c, w, h, s, d, g) {
    last = { w: w, h: h };
    if (d.windings) { hits = []; fans(c, g, 10, 10, w - 20, h - 20, s, d); return; } // no links here to tap
    if (w >= 560) {
      block(c, g, { x: 22, y: 22, w: w * 0.66 - 44, h: h - 44 }, s, d);
      g.line(w * 0.66, 14, w * 0.66, h - 14, '#c9d3d8', 1);
      phasors(c, g, w * 0.66 + 8, 10, w * 0.34 - 16, h - 20, s, d, true);
    } else {
      var split = h * 0.63;
      block(c, g, { x: 14, y: 14, w: w - 28, h: split - 26 }, s, d);
      g.line(8, split + 2, w - 8, split + 2, '#c9d3d8', 1);
      phasors(c, g, 4, split + 4, w - 8, h - split - 6, s, d, false);
    }
  }
  function tap(x, y, s) {
    var best = -1, near = 26;
    hits.forEach(function (p, i) { var far = Math.hypot(p[0] - x * last.w, p[1] - y * last.h); if (far < near) { near = far; best = i; } });
    return best < 0 ? {} : toggle(s, best);
  }

  /* ---------- live words ---------- */
  function readWindings(s, d) {
    return [['Supply winding 3', d.reversed ? 'Reversed' : 'Correct'], ['L1 to L2', v0(d.supplyVolts[0])], ['L2 to L3', v0(d.supplyVolts[1])], ['L3 to L1', v0(d.supplyVolts[2])],
      ['On a ' + AU.siteLineVolts + ' V site', siteVolts(d, s).join(', ') + ' V'], ['Load', 'Isolated']];
  }
  function describeWindings(s, d) {
    return 'Star supply windings drawn as arrows from the star point, a correct set beside the present set. Winding 3 is ' + (d.reversed ? 'reversed, so L3 points the opposite way' : 'correct') + '. L1 to L2 is ' + v0(d.supplyVolts[0]) + ', L2 to L3 is ' + v0(d.supplyVolts[1]) + ' and L3 to L1 is ' + v0(d.supplyVolts[2]) + '. ' +
      (d.reversed ? 'Two line voltages have dropped to the phase voltage. ' : 'All three line voltages are equal. ') + 'The load is isolated. Isolate the supply and prove dead before the winding ends are changed.';
  }
  function read2(s, d) {
    if (d.windings) return readWindings(s, d);
    if (!d.clean) return [['Phase order', orderText(s)], ['Connection', kindText(d)], ['Next step', 'Choose Star or Delta']];
    return [['Phase order', orderText(s)], ['Connection', kindText(d)], ['Line voltage (VL)', v0(d.vl)], ['Phase voltage (Vph)', v0(d.vp)], ['Line current (IL)', a1(d.il)], ['Phase current (Iph)', a1(d.ip)]];
  }
  function describe2(s, d) {
    if (d.windings) return describeWindings(s, d);
    var gen = 'One alternator makes three equal waves, 120 degrees apart. Phase order is ' + orderText(s) + '. ';
    if (!d.clean) return gen + 'The links are part fitted, so there is no star or delta diagram. Choose Star or Delta.';
    return gen + kindText(d) + ' load, ' + s.ohms + ' ohms per phase. Line voltage ' + v0(d.vl) + ', phase voltage ' + v0(d.vp) + ', line current ' + a1(d.il) + ', phase current ' + a1(d.ip) + '. Now lit: ' + LIT_WORDS[d.lit] + '.';
  }
  function supplyText(d) { return d.tripped ? 'Tripped: short circuit' : d.powered ? 'On' : 'Isolated'; }
  function read3(s, d) {
    if (d.windings) return readWindings(s, d);
    return [['Links make', kindText(d)], ['Supply', supplyText(d)], ['Element volts', d.powered ? each(d.elementVolts, v0) : '0 V'],
      ['Element amps', d.powered ? each(d.elementAmps, a1) : '0 A'], ['Line amps', d.powered ? each(d.lineSizes, a1) : '0 A'], ['Phase order', orderText(s)]];
  }
  function describe3(s, d) {
    if (d.windings) return describeWindings(s, d);
    var text = 'Terminal block with U1, V1, W1 at the back and W2, U2, V2 at the front. Links fitted: ' + linksText(s) + '. Selected position ' + (Number(s.slot) + 1) + ', ' + SLOT_NAMES[s.slot] + '. Result: ' + kindText(d) + '. ';
    if (d.tripped) return text + 'Protection has opened the supply because two lines are joined.';
    if (!d.powered) return text + 'The supply is isolated.' + (d.short ? ' Two lines are joined, so do not switch on.' : '');
    return text + 'The supply is on. Element voltages ' + each(d.elementVolts, v0) + '. Line currents ' + each(d.lineSizes, a1) + '.';
  }
  function sum(s, d) {
    if (d.kind === 'star') return 'Star: Vph = ' + s.volts + ' ÷ √3 = ' + v0(d.vp) + '. Iph = ' + d.vp.toFixed(1) + ' ÷ ' + s.ohms + ' = ' + a1(d.ip) + '. IL = Iph = ' + a1(d.il) + '.';
    if (d.kind === 'delta') return 'Delta: Vph = VL = ' + v0(d.vp) + '. Iph = ' + s.volts + ' ÷ ' + s.ohms + ' = ' + a1(d.ip) + '. IL = √3 × (' + s.volts + ' ÷ ' + s.ohms + ') ≈ ' + a1(d.il) + '.';
    return 'The 3D links are part fitted. Choose Star or Delta above to work out the currents.';
  }

  /* ---------- lesson ---------- */
  function atWindings(s) { return s.source !== 'block'; }
  function atBlock(s) { return s.source === 'block'; }
  var LINE = AU.lineVolts, STAR_V = v0(LINE / ROOT3);
  ECD.lab({
    id: 'ac-09',
    outcome: 'The apprentice can explain phase sequence, use the star and delta line and phase relationships, and connect a balanced star or delta load correctly.',
    term: 'Line voltage (VL) is between two lines. Phase voltage (Vph) is across one element. Line current (IL) is in a supply conductor. Phase current (Iph) is through one element.',
    topic: 'three-phase supplies and loads',
    mapping: 'UEEEL0020 Element 2, PC 2.4. Knowledge evidence: three-phase systems, star connections, delta connections, and line and phase relationships. Performance evidence: RMS line and phase values, and connecting a three-phase star and delta load.',
    notes: [
      { title: 'One alternator, three phases', body: ['Three windings sit 120° apart around one alternator. The turning magnet passes each in turn, so each voltage peaks one third of a cycle after the last. At 50 Hz that is 6.67 ms.', 'Three-phase power is steady for a balanced load, needs less conductor for the same power, and can make a rotating field for motors.'] },
      { title: 'Phase sequence', body: ['Phase sequence is the order the phases peak: L1, L2, L3 or L1, L3, L2. Swapping any two supply lines reverses it, and a three-phase motor then turns the other way.', 'Check it with a phase sequence (phase rotation) meter, or by the supply’s phase identification. Conductor colours alone are not proof.'] },
      { title: 'Star and delta', body: ['Star joins one end of each element at the star point. VL = √3 × Vph and IL = Iph.', 'Delta joins the elements end to end, so each sits across two lines. VL = Vph and, for a balanced load, IL = √3 × Iph.', 'The same load in delta takes three times the line current and three times the power it takes in star. Check the rating of the load before choosing.'] },
      { title: 'Unbalanced loads and a reversed winding', body: ['In an unbalanced star, the neutral carries the leftover current and holds each phase voltage steady. Lose the neutral and the phase voltages shift. LESSON-AC-11 covers this.', 'If one winding of a star supply is reversed, two of the three line voltages drop to the phase voltage. On a ' + AU.phaseVolts + '/' + LINE + ' V supply you would find about ' + STAR_V + ', ' + STAR_V + ' and ' + LINE + ' V between lines instead of ' + LINE + ' V three times. On a ' + AU.sitePhaseVolts + '/' + AU.siteLineVolts + ' V site supply, still very standard, it is ' + AU.sitePhaseVolts + ' V, ' + AU.sitePhaseVolts + ' V and ' + AU.siteLineVolts + ' V. Isolate and prove dead before the winding ends are corrected.'] },
      { title: 'Colours and terminals', body: ['Australian actives are red, white and dark blue. Older installations may show red, yellow and blue. Neutral is black or light blue. Earth is green/yellow. Check the current AS/NZS 3000 for colour requirements, clause TBC.', 'Motor terminals are marked U1, V1, W1 and U2, V2, W2 (AS 60034.8, edition TBC). Check IEC terminal markings separately, reference TBC.'] },
      { title: '400 V or 415 V?', body: [AU.note, 'The live views start at ' + LINE + ' V between lines. In star that is ' + LINE + ' ÷ √3 = ' + STAR_V + ' across each element, called ' + AU.phaseVolts + ' V nominal. The worked example is a 415 V site case. Set the line voltage in Calc to 415 V to check it.', AU.standard, AU.otherStandard] },
      { title: 'Trade habit', body: ['Links are only moved on isolated equipment. On site that means isolate, lock and tag, then prove the tester, test for dead and prove the tester again. This is a drawing to practise on, not a work procedure. Practical work needs supervision.', 'Related class activity: Phase rhythm team.'] }
    ],
    state: { links: STAR, slot: '0', live: 'on', order: '123', volts: LINE, ohms: 24, source: 'block' },
    controls: [
      { key: 'source', label: 'Supply winding 3', options: [['rev', 'Reversed'], ['ok', 'Correct']], parts: ['teach', 'rig'], show: atWindings },
      { label: 'Back to the load terminals', action: function () { return { source: 'block', live: 'off' }; }, parts: ['teach', 'rig'], show: atWindings },
      { key: 'links', label: 'Connection', options: [[STAR, 'Star'], [DELTA, 'Delta']], parts: ['teach'], show: atBlock },
      { key: 'links', label: 'Connection', options: [[STAR, 'Star'], [DELTA, 'Delta']], parts: ['calc'] },
      { key: 'order', label: 'Phase order', options: [['123', 'L1, L2, L3'], ['132', 'L1, L3, L2']], parts: ['teach'] },
      { key: 'volts', label: 'Line voltage', min: 380, max: 440, step: 5, unit: 'V', parts: ['calc'] },
      { key: 'ohms', label: 'Resistance per phase', min: 10, max: 60, step: 1, unit: 'Ω', parts: ['teach'], show: atBlock },
      { key: 'ohms', label: 'Resistance per phase', min: 10, max: 60, step: 1, unit: 'Ω', parts: ['calc'] },
      { key: 'slot', label: 'Link position', options: [['0', '1'], ['1', '2'], ['2', '3'], ['3', '4'], ['4', '5']], parts: ['rig'], show: atBlock },
      { label: 'Fit or remove link', action: function (s) { return toggle(s, Number(s.slot)); }, parts: ['rig'], show: atBlock },
      { label: 'Swap star and delta links', action: function (s) { return { links: s.links === STAR ? DELTA : STAR, live: 'off' }; }, parts: ['rig'], show: atBlock },
      { key: 'live', label: 'Supply', options: [['off', 'Isolated'], ['on', 'On']], parts: ['rig'], show: atBlock }
    ],
    model: model,
    speed: 40, step: 30,
    teach: {
      lead: 'An alternator makes three waves, one after another. Below, a star or delta load shows its line and phase values in turn.',
      caption: 'One wave cycle at 50 Hz is 20 ms, shown here in slow motion. The supply starts at ' + LINE + ' V between lines. Purple marks voltage. Copper marks current. The white conductor has a dark outline so it can be seen.',
      hint: 'Swap Star for Delta and compare the four values. Then change the phase order and watch the rotor turn the other way.',
      draw: draw2, read: read2, describe: describe2
    },
    rig: {
      title: 'Fit the links',
      lead: 'Three equal elements join to six terminals. Fit the links for star or delta, then switch on and compare the readings. In the supply winding view, compare a correct star supply with winding 3 reversed.',
      caption: 'E1 is between U1 and U2, E2 between V1 and V2, E3 between W1 and W2, joined inside the block. Moving a link isolates the supply first. Phasor arrows for the elements use the phase colours. Copper arrows are line currents. The supply winding view, opened from the Whiteboard, uses arrows for voltage size and angle, not for where the windings sit. On a real machine, isolate the supply and prove dead before winding ends are changed. Not to scale. Starting supply: ' + AU.phaseVolts + '/' + LINE + ' V nominal. ' + AU.sitePhaseVolts + '/' + AU.siteLineVolts + ' V is still very standard on site. ' + AU.standard + ' ' + AU.otherStandard,
      studio: { make: 'createTerminals', cutaway: false, idle: function (s) { return atWindings(s) ? ['exploded', 'cutaway'] : []; } }, // the supply winding view does not open up
      hint: 'Tap a numbered position to fit or remove its link. Star needs 1 and 2. Delta needs 3, 4 and 5. Swipe to turn the block. In the supply winding view there are no links to tap. Use Supply winding 3.',
      draw: draw3, read: read3, describe: describe3, tap: tap
    },
    calc: {
      title: 'The same load in star and delta',
      intro: 'Site case: a balanced load has 24 Ω per phase on a 415 V, 50 Hz supply. Find the line current in star, then in delta.',
      basis: 'Illustrative example only, at the 415 V still very standard on site. The live sum starts at the ' + LINE + ' V nominal supply, so its amps are a little lower. Set the line voltage to 415 V to check the example. Not a rating, and no AS/NZS or IEC limit is applied.',
      steps: [
        { title: 'Star phase voltage', math: 'Vph = VL ÷ √3 = 415 ÷ 1.732 = 240 V', say: 'In star each element sits between a line and the star point. 239.6 V rounds to 240 V.' },
        { title: 'Star phase current', math: 'Iph = Vph ÷ R = 240 ÷ 24 = 10 A', say: 'Use the voltage across one element and the resistance of that element.' },
        { title: 'Star line current', math: 'IL = Iph = 10 A', say: 'The line feeds one element and nothing else, so the current is the same.', answer: true },
        { title: 'Delta phase voltage', math: 'Vph = VL = 415 V', say: 'In delta each element sits straight across two lines.' },
        { title: 'Delta phase current', math: 'Iph = Vph ÷ R = 415 ÷ 24 = 17.29 A, or 17.3 A', say: 'Same element, higher voltage, so more current. Keep the extra decimal place for the next step.' },
        { title: 'Delta line current', math: 'IL = √3 × Iph = √3 × (415 ÷ 24) ≈ 30.0 A', say: 'Each line feeds two elements. Their currents peak at different times, so multiply by √3, not 2. The result is three times the star line current.', answer: true }
      ],
      sum: sum,
      status: function (s, d) {
        return (d.windings ? 'These sums are for a correct, balanced supply. ' : '') + 'Same elements: star takes ' + a1(d.starAmps) + ' per line and delta takes ' + a1(d.deltaLine) + ' per line, three times as much.';
      }
    },
    check: [
      {
        prompt: 'In star, how are line current and phase current related?',
        options: [['root', 'Line current is √3 times phase current'], ['same', 'They are equal'], ['third', 'Line current is one third of phase current']], answer: 'same',
        right: 'Correct. They are equal: IL = Iph. In star it is the line voltage that is √3 times the phase voltage.',
        wrong: { root: 'Not quite. That is the delta rule. In star the line feeds one element, so IL = Iph. The line voltage is √3 times the phase voltage.', third: 'Not quite. One third compares the star line current with the delta line current of the same load. Within star, IL = Iph. The line voltage is √3 times the phase voltage.' }
      },
      {
        prompt: 'How do you check phase sequence?',
        options: [['colour', 'Go by the conductor colours'], ['volts', 'Check that all three line voltages are equal'], ['meter', 'Use a phase sequence (phase rotation) meter on the three phases, or the supply’s phase identification']], answer: 'meter',
        right: 'Correct. Use a phase sequence (phase rotation) meter connected to the three phases, or the supply’s phase identification. Conductor colours alone are not proof.',
        wrong: { colour: 'Not quite. Conductor colours alone are not proof, because leads may have been swapped. Use a phase sequence (phase rotation) meter connected to the three phases, or the supply’s phase identification.', volts: 'Not quite. The line voltages are equal in either order. Use a phase sequence (phase rotation) meter connected to the three phases, or the supply’s phase identification.' }
      },
      {
        prompt: 'A balanced star load takes 12 A per phase. Find the line current.',
        fields: [{ label: 'Line current', value: 12, unit: 'A', aliases: ['amp', 'amps'] }],
        right: 'Correct. In star IL = Iph, so the line current is 12 A.',
        wrong: 'Not quite. In star each line feeds one element, so IL = Iph. No √3 is needed for the current.'
      }
    ]
  });
})();
