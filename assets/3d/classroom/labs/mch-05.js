/* LESSON-MCH-05 · Split-phase and capacitor single-phase motors. Simulated only. */
(function () {
  'use strict';

  /* ---- drawing kit start ---- */
  const INK = '#163447', SOFT = '#4c5d66', COPPER = '#a94b12', TEAL = '#0a6a80', GOOD = '#1c6b3c', BAD = '#a3222c';
  const RAD = Math.PI / 180;
  function mix(hex, f) {
    const n = parseInt(hex.slice(1), 16), to = f < 0 ? 0 : 255, p = Math.min(1, Math.abs(f));
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (to - v) * p).toString(16).padStart(2, '0')).join('');
  }
  /* Text that shrinks to o.max, stays inside canvas width o.w and can sit on a white plate. */
  function put(c, str, x, y, o) {
    o = o || {};
    let size = o.size || 13, tw;
    c.save();
    do {
      c.font = (o.bold ? '700 ' : '500 ') + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      tw = c.measureText(str).width;
    } while (o.max && tw > o.max && --size >= 10);
    let left = o.align === 'left' ? x : o.align === 'right' ? x - tw : x - tw / 2;
    if (o.w) left = Math.max(5, Math.min(o.w - 5 - tw, left));
    if (o.plate) { c.fillStyle = 'rgba(255,255,255,.92)'; c.fillRect(left - 3, y - size / 2 - 2, tw + 6, size + 4); }
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = o.col || INK;
    c.fillText(str, left, y);
    c.restore();
  }
  function poly(c, pts, col, width, o) {
    o = o || {};
    c.save(); c.beginPath(); c.lineJoin = 'round'; c.lineCap = 'round';
    pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    if (o.close) c.closePath();
    if (o.dash) c.setLineDash(o.dash);
    if (o.fill) { c.fillStyle = o.fill; c.fill(); }
    if (col) { c.strokeStyle = col; c.lineWidth = width || 2; c.stroke(); }
    c.restore();
  }
  function panel(c, x, y, w, h, fill, edge, r) {
    r = Math.min(r === undefined ? 6 : r, w / 2, h / 2);
    c.save(); c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1.5; c.stroke(); }
    c.restore();
  }
  function disc(c, x, y, r, fill, edge, width) {
    c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = width || 1.5; c.stroke(); }
    c.restore();
  }
  function coil(c, x1, y1, x2, y2, col, bumps, size, width) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, pts = [[x1, y1]];
    for (let i = 0; i <= bumps * 10; i++) {
      const u = i / (bumps * 10), t = .18 + .64 * u, b = Math.abs(Math.sin(u * bumps * Math.PI)) * size;
      pts.push([x1 + dx * t + nx * b, y1 + dy * t + ny * b]);
    }
    pts.push([x2, y2]); poly(c, pts, col, width || 2.5);
  }
  function head(c, a, b, col, size) {
    const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    poly(c, [b, [b[0] - size * Math.cos(t - .5), b[1] - size * Math.sin(t - .5)], [b[0] - size * Math.cos(t + .5), b[1] - size * Math.sin(t + .5)]], col, 1, { close: true, fill: col });
  }
  /* Depth-sorted 3D scene on the shared projection. Units are scaled by k and centred on cx, cy. */
  function scene(c, g, cx, cy, k, yaw) {
    const q = [], ca = Math.cos(yaw * RAD), sa = Math.sin(yaw * RAD);
    const P = (x, y, z) => { const p = g.project((x * ca + z * sa) * k, y * k, (z * ca - x * sa) * k); return [cx + p[0], cy + p[1], p[2]]; };
    function aim(n) {
      const o = P(0, 0, 0), p = P(n[0] * 10, n[1] * 10, n[2] * 10), v = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], m = Math.hypot(v[0], v[1], v[2]) || 1;
      return v.map(e => e / m);
    }
    function face(pts, n, col, o) {
      o = o || {};
      const v = aim(n); if (v[2] < .01) return;
      const light = Math.max(0, Math.min(1, -.35 * v[0] - .6 * v[1] + .72 * v[2])), pp = pts.map(p => P(p[0], p[1], p[2]));
      const fill = mix(col, light < .55 ? (light - .55) * .8 : (light - .55) * .5);
      q.push([pp.reduce((a, p) => a + p[2], 0) / pp.length + (o.lift || 0), () => poly(c, pp, o.edge || fill, o.edge ? 1 : .8, { close: true, fill })]);
    }
    function box(x0, x1, y0, y1, z0, z1, col, o) {
      o = Object.assign({ edge: mix(col, -.4) }, o);
      face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], col, o);
      face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], col, o);
      face([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], col, o);
      face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], col, o);
      face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], col, o);
      face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], col, o);
    }
    /* Ring or solid bar along x (or z). Angle 0 is the top. r0 = 0 gives a solid bar. */
    function ring(u0, u1, r0, r1, a0, a1, col, o) {
      o = o || {};
      const off = o.at || [0, 0], z = o.axis === 'z', full = a1 - a0 >= 360, n = Math.max(2, Math.ceil((a1 - a0) / 15));
      const at = (u, r, a) => { const s = r * Math.sin(a * RAD), y = off[0] - r * Math.cos(a * RAD); return z ? [off[1] + s, y, u] : [u, y, off[1] + s]; };
      const out = (a, m) => z ? [m * Math.sin(a * RAD), -m * Math.cos(a * RAD), 0] : [0, -m * Math.cos(a * RAD), m * Math.sin(a * RAD)];
      const end = m => z ? [0, 0, m] : [m, 0, 0];
      for (let i = 0; i < n; i++) {
        const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, mid = (a + b) / 2, shade = o.stripe && i % 2 ? o.stripe : col;
        face([at(u0, r1, a), at(u1, r1, a), at(u1, r1, b), at(u0, r1, b)], out(mid, 1), shade, o);
        if (r0) {
          face([at(u0, r0, a), at(u1, r0, a), at(u1, r0, b), at(u0, r0, b)], out(mid, -1), col, o);
          face([at(u1, r0, a), at(u1, r1, a), at(u1, r1, b), at(u1, r0, b)], end(1), col, o);
          face([at(u0, r0, a), at(u0, r1, a), at(u0, r1, b), at(u0, r0, b)], end(-1), col, o);
        }
      }
      if (!r0) [[u1, 1], [u0, -1]].forEach(e => { const pts = []; for (let i = 0; i < 24; i++) pts.push(at(e[0], r1, i * 15)); face(pts, end(e[1]), o.cap || col, { edge: mix(col, -.35), lift: o.lift }); });
      else if (!full) [[a0, -1], [a1, 1]].forEach(e => {
        const t = out(e[0] + 90, e[1]);
        face([at(u0, r0, e[0]), at(u1, r0, e[0]), at(u1, r1, e[0]), at(u0, r1, e[0])], t, col, o);
      });
    }
    function path(pts, col, width, lift, arrow) {
      const pp = pts.map(p => P(p[0], p[1], p[2]));
      q.push([pp.reduce((a, p) => a + p[2], 0) / pp.length + (lift || 0), () => { poly(c, pp, col, width); if (arrow) head(c, pp[pp.length - 3], pp[pp.length - 1], col, 8); }]);
    }
    return { P, aim, face, box, ring, path, flush() { q.sort((a, b) => a[0] - b[0]).forEach(e => e[1]()); q.length = 0; } };
  }
  /* ---- drawing kit end ---- */

  /* Supply comes from the one country profile in shell/course.js. */
  const AU = (ECD.course && ECD.course.countries && ECD.course.countries.AU) || {};
  const HZ = AU.hertz || 50, VOLTS = AU.phaseVolts || 230, LINE = AU.lineVolts || 400;

  /* Illustrative winding values at standstill, in ohms at 50 Hz. They are chosen to teach the idea, not taken from a motor. */
  const RUN = { r: 6, x: 9 };
  const TYPES = {
    split: { name: 'Split-phase', r: 22, x: 11, start: false, stay: false, sw: true },
    cs: { name: 'Capacitor-start', r: 30, x: 11, start: true, stay: false, sw: true },
    cscr: { name: 'Capacitor-start/capacitor-run', r: 30, x: 11, start: true, stay: true, sw: true },
    psc: { name: 'PSC (permanently split capacitor)', r: 120, x: 60, start: false, stay: true, sw: false }
  };
  const PARTS = {
    run: ['1', 'Run winding', 'Run winding: carries current from start to stop.'],
    start: ['2', 'Start winding', 'Start winding: makes the second field that gets the rotor turning.'],
    sw: ['3', 'Switch', 'Centrifugal switch: opens as the motor comes up to speed.'],
    cap: ['4', 'Capacitor', 'Capacitor: shifts the start-winding current ahead.'],
    rotor: ['5', 'Rotor', 'Rotor: turned by the field. It has no supply connection.']
  };
  const FULL = 97, OPENS = 75, BEGIN = 20, RAMP = 220;
  const ohms = v => v.toFixed(1) + ' Ω';
  const reactance = uF => 1e6 / (2 * Math.PI * HZ * uF);

  /* Start path: total capacitance, net reactance, impedance, and how far its current leads the run current. */
  const RUNZ = Math.hypot(RUN.r, RUN.x), RUNLAG = Math.atan2(RUN.x, RUN.r) / RAD;
  function startPath(t, startCap, runCap) {
    const uF = (t.start ? startCap : 0) + (t.stay ? runCap : 0), xc = uF ? reactance(uF) : 0;
    const z = Math.hypot(t.r, t.x - xc), lead = Math.atan2(xc - t.x, t.r) / RAD, shift = RUNLAG + lead;
    /* Starting torque is in proportion to run amps x start amps x sin(shift). Equal winding constants and supply are assumed. */
    return { uF, xc, z, lead, shift, amps: VOLTS / z, product: (VOLTS / RUNZ) * (VOLTS / z) * Math.sin(shift * RAD) };
  }
  /* Fixed 100% reference for the torque guide: the capacitor-start/capacitor-run motor at its opening values. It never follows the sliders. */
  const REF = { type: 'cscr', startCap: 100, runCap: 20 };
  const REFPATH = startPath(TYPES[REF.type], REF.startCap, REF.runCap), REFTEXT = REF.startCap + ' + ' + REF.runCap + ' µF';
  const guideOf = p => 100 * p.product / REFPATH.product;
  const guideAt = (type, startCap, runCap) => guideOf(startPath(TYPES[type], startCap, runCap)).toFixed(0) + '%';

  function model(s) {
    const t = TYPES[s.type], path = startPath(t, s.startCap, s.runCap), { uF, xc, shift } = path, runLag = RUNLAG, startLead = path.lead;
    const dir = s.reversed ? -1 : 1, a = s.phase * RAD, open = s.fault === 'open';
    /* Run current is drawn at size 1. Start current is drawn against the reference motor's start current, so the area
       inside the field path is in proportion to the torque guide. An open start path carries nothing. */
    const startSize = open ? 0 : path.amps / REFPATH.amps;
    const iRun = Math.sin(a - runLag * RAD), iStart = startSize * Math.sin(a + startLead * RAD);
    /* Start sequence: 0 to 360 degrees of screen phase is one start. */
    const u = Math.max(0, (s.phase - BEGIN) / RAMP), stopped = open, stuck = s.fault === 'stuck' && t.sw;
    const speed = stopped ? 0 : u >= 1 ? FULL : FULL * u * u * (3 - 2 * u);
    const turned = stopped ? 0 : 1080 * (u >= 1 ? .5 + (u - 1) : u * u * u - u * u * u * u / 2);
    const closed = t.sw && (stuck || speed < OPENS);
    return {
      type: t, uF, xc, runLag, startLead, shift, dir, torque: open ? 0 : guideOf(path), open,
      runAmps: VOLTS / RUNZ, startAmps: open ? 0 : path.amps, startSize,
      iRun, iStart, fx: iRun, fy: dir * iStart,
      speed, rpm: speed / 100 * 120 * HZ / 4, turned, closed, stopped, stuck, atSpeed: speed >= FULL,
      startOn: !stopped && (t.stay || closed), startCapOn: !stopped && t.start && closed, runCapOn: !stopped && t.stay
    };
  }
  const turnText = d => d.dir > 0 ? 'Clockwise' : 'Anticlockwise';
  const fieldText = d => d.open ? 'Pulses, no rotation' : turnText(d);
  const amps = v => v.toFixed(1) + ' A';
  const capText = (s, d) => d.type.start && d.type.stay ? s.startCap + ' + ' + s.runCap + ' µF' : d.uF ? d.uF + ' µF' : 'None';
  const switchText = d => !d.type.sw ? 'None fitted' : d.closed ? d.stuck && d.speed >= OPENS ? 'Stuck closed' : 'Closed' : 'Open';
  const stepNow = s => Math.floor(s.phase / 45) % 8 + 1;
  function stage(s, d) {
    if (d.stopped) return 'Hums but does not start';
    if (s.phase <= BEGIN) return 'Supply on, rotor about to move';
    if (d.stuck && d.speed >= OPENS) return 'Fault: start winding still on';
    if (d.atSpeed) return 'Running at full speed';
    return d.type.sw && !d.closed ? (d.type.stay ? 'Switch open, start capacitor off' : 'Switch open, start winding path off') : 'Speeding up';
  }

  function drawTeach(c, w, h, s, d, g) {
    const wide = w >= 560, wx = 12, ww = wide ? w * .56 - 12 : w - 24, wy = 50, wh = wide ? h - 86 : h * .5 - 58, my = wy + wh / 2, amp = wh * .33; // room for a start current above the reference
    put(c, d.type.name + ' at start', w / 2, 14, { size: 15, bold: true, max: w - 12, w });
    put(c, 'Run current ' + amps(d.runAmps), wx, 35, { size: 12, bold: true, col: COPPER, align: 'left' });
    put(c, 'Start current ' + amps(d.startAmps), wx + ww, 35, { size: 12, bold: true, col: TEAL, align: 'right' });
    panel(c, wx, wy, ww, wh, '#ffffff', '#c2cdd2', 4);
    poly(c, [[wx, my], [wx + ww, my]], '#8b9aa2', 1);
    const wave = (shift, size) => { const pts = []; for (let i = 0; i <= 120; i++) pts.push([wx + ww * i / 120, my - amp * size * Math.sin((i * 3 + shift) * RAD)]); return pts; };
    poly(c, wave(-d.runLag, 1), COPPER, 3); poly(c, wave(d.startLead, d.startSize), TEAL, 3, { dash: [9, 5] });
    /* Peak-to-peak gap, drawn where both positive peaks are on the graph */
    const peakRun = (90 + d.runLag) % 360, peakStart = (90 - d.startLead + 360) % 360;
    if (!d.open && peakStart < peakRun) {
      const x1 = wx + ww * peakStart / 360, x2 = wx + ww * peakRun / 360, y = my + amp * .55;
      poly(c, [[x1, my - amp * d.startSize], [x1, y]], TEAL, 1.5, { dash: [3, 3] }); poly(c, [[x2, my - amp], [x2, y]], COPPER, 1.5, { dash: [3, 3] });
      poly(c, [[x1, y], [x2, y]], INK, 2); if (x2 - x1 > 18) head(c, [x2, y], [x1, y], INK, 7);
      put(c, d.shift.toFixed(0) + '°', (x1 + x2) / 2, y - 11, { size: 13, bold: true, plate: true });
    }
    const nx = wx + ww * s.phase / 360;
    poly(c, [[nx, wy], [nx, wy + wh]], INK, 1.5);
    disc(c, nx, my - amp * d.iRun, 5, COPPER, '#ffffff'); disc(c, nx, my - amp * d.iStart, 5, TEAL, '#ffffff');
    if (wide) put(c, 'One supply cycle (' + 1 / HZ + ' s at ' + HZ + ' Hz)', wx + ww / 2, wy + wh + 16, { size: 12, col: SOFT });

    /* Stator seen from the switch end. Run poles left and right, start poles top and bottom. */
    const cx = wide ? w * .79 : w * .27, cy = wide ? h * .4 : h * .755, R = wide ? Math.min(w * .17, h * .3) : Math.min(w * .22, h * .205);
    disc(c, cx, cy, R, '#dbe2e5', INK, 2); disc(c, cx, cy, R * .82, '#ffffff', '#9aa8af');
    [[0, -1, 'S'], [1, 0, 'R'], [0, 1, 'S'], [-1, 0, 'R']].forEach(p => {
      const isRun = p[2] === 'R', on = Math.min(1, Math.abs(isRun ? d.iRun : d.iStart)), x = cx + p[0] * R * .84, y = cy + p[1] * R * .84;
      disc(c, x, y, R * .17, mix(isRun ? COPPER : TEAL, .75 * (1 - on)), isRun ? COPPER : TEAL, 2);
      put(c, p[2], x, y, { size: 11, bold: true, col: on > .55 ? '#ffffff' : INK });
    });
    const F = R * .46, field = q => { const a = q * RAD; return [cx + F * Math.sin(a - d.runLag * RAD), cy - F * d.dir * d.startSize * Math.sin(a + d.startLead * RAD)]; };
    const trace = []; for (let i = 0; i <= 72; i++) trace.push(field(i * 5));
    poly(c, trace, '#9b83ad', 1.5, { dash: [4, 4] });
    for (let i = 0; i < 8; i++) { const p = field(i * 45); disc(c, p[0], p[1], i + 1 === stepNow(s) ? 5 : 3, i + 1 === stepNow(s) ? '#6a3d8a' : '#c3b3ce'); }
    const tip = field(s.phase); poly(c, [[cx, cy], tip], '#6a3d8a', 4);
    if (Math.hypot(tip[0] - cx, tip[1] - cy) > 9) head(c, [cx, cy], tip, '#6a3d8a', 9);

    const lines = d.open ? [
      ['Start path open', BAD, true], ['Field pulses only', '#6a3d8a', true], ['No start current', TEAL, true], ['Torque guide 0%', INK, false]
    ] : [
      ['Field step ' + stepNow(s) + ' of 8', INK, true], [turnText(d) + ' field', '#6a3d8a', true],
      ['Start leads by ' + d.shift.toFixed(0) + '°', TEAL, true], ['Torque guide ' + d.torque.toFixed(0) + '%', INK, false]
    ];
    if (wide) lines.forEach((l, i) => put(c, l[0], cx, cy + R + 22 + i * 19, { size: 13, col: l[1], bold: l[2], max: w * .38, w }));
    else { const tx = cx + R + 14; lines.forEach((l, i) => put(c, l[0], tx, cy - 36 + i * 24, { size: 13, col: l[1], bold: l[2], align: 'left', max: w - tx - 6 })); }
  }

  let hits = [], hitShape = 1;

  function drawRig(c, w, h, s, d, g) {
    const low = h - 112, k = Math.min(w / 226, (low - 46) / 204, 1.6), cx = w / 2, cy = 46 + (low - 46) * .54, r = scene(c, g, cx, cy, k, -34);
    const t = d.type, spin = -d.dir * d.turned, glow = (part, col, on) => s.pick === part ? mix(col, .25) : on ? col : mix(col, .5);
    const at = (x, rad, a) => [x, -rad * Math.cos(a * RAD), rad * Math.sin(a * RAD)];
    const cop = glow('run', '#c06a2c', true), teal = glow('start', '#17869d', d.startOn);
    /* Stator with the top front cut away */
    r.ring(-42, 42, 52, 68, 100, 375, '#7f929b');
    for (let i = 0; i < 6; i++) {
      const a0 = 104 + i * 45, isStart = i % 2 === 1, col = isStart ? teal : cop;
      r.ring(42, 54, 48, 62, a0, a0 + 38, col, { edge: mix(isStart ? TEAL : COPPER, -.3), lift: 3 });
      r.ring(-54, -42, 48, 62, a0, a0 + 38, col, { edge: mix(isStart ? TEAL : COPPER, -.3), lift: 3 });
    }
    r.box(-34, 34, 66, 76, -44, 44, '#55707b');
    /* Rotor and shaft */
    const steel = glow('rotor', '#a9b6bc', true);
    r.ring(-44, 44, 0, 42, spin, spin + 360, steel, { stripe: mix(steel, -.2) });
    r.ring(44, 48, 0, 40, 0, 360, '#d8dfe2', { lift: 2 }); r.ring(-48, -44, 0, 40, 0, 360, '#d8dfe2');
    r.ring(48, 66, 0, 7, 0, 360, '#c6d0d4', { lift: 3 }); r.ring(-100, -48, 0, 7, 0, 360, '#c6d0d4');
    const mark = []; for (let i = 0; i < 5; i++) mark.push(at(-44 + 22 * i, 43, spin + 40)); r.path(mark, BAD, 3, 6);
    /* Centrifugal switch: weights move out with speed and the contact opens */
    if (t.sw) {
      const fling = 11 * Math.min(1, d.speed / OPENS), col = glow('sw', '#d9a441', true);
      r.ring(66, 71, 0, 24, 0, 360, col, { lift: 12, cap: col });
      [0, 180].forEach(o => { const m = at(74, 13 + fling, spin + o); r.box(71, 78, m[1] - 5, m[1] + 5, m[2] - 5, m[2] + 5, '#6b4b10', { lift: 22 }); });
      const gap = d.closed ? 0 : 9;
      r.box(72, 78, -56, -42, -9, 9, '#33474f', { lift: 10 });
      r.path([[79, -48, -7], [79 + gap, -48 - gap / 2, 7]], d.closed ? GOOD : BAD, 4, 30);
    } else r.ring(66, 78, 0, 7, 0, 360, '#c6d0d4', { lift: 4 });
    /* Capacitors on top */
    const caps = [];
    if (t.start) caps.push([d.startCapOn, '#25404b']); if (t.stay) caps.push([d.runCapOn, '#5a6d2f']);
    caps.forEach((p, i) => {
      const z = caps.length === 2 ? (i ? 14 : -18) : -4, col = glow('cap', p[1], p[0]);
      r.ring(-34, 26, 0, 13, 0, 360, col, { at: [-84, z], lift: 8 }); r.ring(26, 33, 0, 4, 0, 360, '#d9a441', { at: [-84, z], lift: 9 });
    });
    if (caps.length) r.box(-30, 22, -72, -66, -16, 12, '#55707b', { lift: 2 });
    if (d.turned) { const pts = []; for (let i = 0; i <= 18; i++) pts.push(at(84, 33, -d.dir * (i * 13 - 117))); r.path(pts, '#6a3d8a', 3.5, 60, true); }
    r.flush();

    /* Numbered tags double as tap targets */
    const spots = { run: at(54, 55, 123), start: at(54, 55, 168), rotor: at(10, 42, 45) };
    if (t.sw) spots.sw = [78, -48, 0]; if (caps.length) spots.cap = [-20, -96, caps.length === 2 ? 14 : -4];
    hits = []; hitShape = h / w;
    const tags = Object.keys(spots).map(key => ({ key, p: r.P(spots[key][0], spots[key][1], spots[key][2]) }));
    for (let turn = 0; turn < 8; turn++) tags.forEach((a, i) => tags.slice(i + 1).forEach(b => {
      const dx = b.p[0] - a.p[0] || .1, dy = b.p[1] - a.p[1], gap = Math.hypot(dx, dy), push = (24 - gap) / 2;
      if (push > 0) { a.p[0] -= dx / gap * push; a.p[1] -= dy / gap * push; b.p[0] += dx / gap * push; b.p[1] += dy / gap * push; }
    }));
    tags.forEach(({ key, p }) => {
      const on = s.pick === key;
      disc(c, p[0], p[1], on ? 12 : 9, on ? '#6a3d8a' : '#ffffff', on ? '#ffffff' : INK, 2);
      put(c, PARTS[key][0], p[0], p[1], { size: on ? 14 : 12, bold: true, col: on ? '#ffffff' : INK });
      hits.push([p[0] / w, p[1] / h, key]);
    });
    const names = Object.keys(PARTS).filter(key => spots[key]).map(key => PARTS[key][0] + ' ' + PARTS[key][1]);
    put(c, names.slice(0, 3).join('   '), w / 2, 13, { size: 12, bold: true, max: w - 12, w });
    put(c, names.slice(3).join('   '), w / 2, 30, { size: 12, bold: true, max: w - 12, w });

    /* Matching circuit */
    const x0 = 26, x1 = w - 26, ya = h - 66, yb = h - 34, yc = h - 12, hot = '#c06a2c', off = '#9aa8af', st = d.startOn ? TEAL : off;
    c.save(); c.fillStyle = 'rgba(255,255,255,.94)'; c.fillRect(0, low, w, 112); c.restore();
    put(c, stage(s, d), 10, low + 12, { size: 14, bold: true, align: 'left', col: d.stopped || d.stuck && d.speed >= OPENS ? BAD : d.atSpeed ? GOOD : INK, max: w - 96 });
    put(c, d.rpm.toFixed(0) + ' rpm', w - 10, low + 12, { size: 14, bold: true, align: 'right' });
    const bottom = t.start && t.stay ? yc : yb;
    poly(c, [[x0, ya], [x0, bottom]], INK, 2); poly(c, [[x1, ya], [x1, yb]], INK, 2);
    put(c, 'A', 13, ya, { size: 13, bold: true }); put(c, 'N', w - 13, ya, { size: 13, bold: true });
    const mid = x0 + (x1 - x0) * .56;
    const loops = len => Math.max(4, Math.round(len / 34));
    coil(c, x0, ya, x1, ya, hot, loops(x1 - x0), -9, 2.5); put(c, 'Run', x0 + 22, ya - 9, { size: 12, bold: true, col: COPPER });
    coil(c, mid, yb, x1, yb, st, loops(x1 - mid), -9, 2.5); put(c, s.reversed ? 'Start (swapped)' : 'Start', (mid + x1) / 2, yb + 13, { size: 12, bold: true, col: TEAL });
    const cap = (x, y, col, text) => {
      c.save(); c.fillStyle = '#ffffff'; c.fillRect(x - 3, y - 8, 6, 16); c.restore();
      poly(c, [[x - 3, y - 8], [x - 3, y + 8]], col, 3); poly(c, [[x + 3, y - 8], [x + 3, y + 8]], col, 3);
      put(c, text, x + 9, y - 8, { size: 11, align: 'left', plate: true, max: mid - x - 4 });
    };
    const live = d.closed && !d.stopped ? TEAL : off, sx = x0 + (mid - x0) * .2;
    if (t.sw) {
      poly(c, [[x0, yb], [sx, yb]], live, 2.5); poly(c, [[sx + 22, yb], [mid, yb]], live, 2.5);
      poly(c, [[sx, yb], d.closed ? [sx + 22, yb] : [sx + 19, yb - 12]], d.closed ? GOOD : BAD, 3); disc(c, sx, yb, 3, INK); disc(c, sx + 22, yb, 3, INK);
      if (t.start) cap(x0 + (mid - x0) * .55, yb, live, s.startCap + ' µF');
      if (t.stay) { const on = d.runCapOn ? TEAL : off; poly(c, [[x0, yc], [mid, yc], [mid, yb]], on, 2.5); cap(x0 + (mid - x0) * .55, yc, on, s.runCap + ' µF'); }
    } else { poly(c, [[x0, yb], [mid, yb]], st, 2.5); cap(x0 + (mid - x0) * .5, yb, st, s.runCap + ' µF'); }
    if (d.stopped) { const q = mid + 3; poly(c, [[q - 6, yb - 7], [q + 6, yb + 7]], BAD, 3); poly(c, [[q + 6, yb - 7], [q - 6, yb + 7]], BAD, 3); }
  }
  ECD.lab({
    id: 'mch-05',
    outcome: 'The apprentice can identify split-phase, capacitor-start, capacitor-start/capacitor-run and PSC motors, explain how the start winding creates a starting field, and state how each is reversed.',
    term: 'PSC means permanently split capacitor. The run winding is the main winding. The start winding is a second winding set at a different position, with its current shifted in time. Capacitive reactance (XC) is a capacitor’s opposition to AC current, in ohms.',
    topic: 'single-phase motor starting',
    mapping: 'UEEEL0024 KE split phase: single phase motors (identification, principles, construction, characteristics, applications). KE single phase motors: capacitor and shaded pole types (capacitor start, capacitor start/capacitor run, PSC); reversing each type. PE connecting, running and reversing a single phase motor (#). The # evidence must be gathered in an authentic workplace. This classroom cannot provide it.',
    notes: [
      { title: 'Why a start winding is needed', body: ['One winding on a single-phase supply makes a field that grows, shrinks and reverses along one line. It gives a still rotor no turning force, so the motor hums.', 'The start winding sits at a different position around the stator. Its current peaks at a different time. Together the two fields step around the stator and start the rotor.'] },
      { title: 'Four types to identify', body: ['Split-phase: start winding with higher resistance, no capacitor and a centrifugal switch. The phase shift is small, so starting torque is modest. Used on light starting loads such as small fans and bench grinders.', 'Capacitor-start: a start capacitor and centrifugal switch in the start path. Starting torque is high. Used on compressors and other loads that are hard to start.', 'Capacitor-start/capacitor-run: a large start capacitor drops out, and a smaller run capacitor stays in circuit. It starts strongly and runs smoothly. Used on larger compressors and pumps.', 'PSC: one run-rated capacitor and the start winding stay in circuit. There is no centrifugal switch. Starting torque is low and running is quiet. Used on fans and some pumps.'] },
      { title: 'What the centrifugal switch does', body: ['The switch opens as the motor comes up to speed and disconnects the start winding. In this model it opens at 75% speed. The real setting comes from the motor maker.', 'If the switch stays open, the motor can hum and not start. If it sticks closed, the start winding stays on and can overheat.'] },
      { title: 'Reversing each type', body: ['For all four types, isolate the motor and let it stop. Then swap the start winding connections relative to the run winding. Swapping both windings together changes nothing.', 'Some motors do not bring out the start winding ends, so they cannot be reversed at the terminals. Check the maker’s diagram.'] },
      { title: 'On the job', body: ['A single-phase pool pump or air compressor hums but won’t start. Likely checks are the start capacitor and the centrifugal switch. Try Start path open in the 3D view to see this fault.'] },
      { title: 'How the start torque guide works', body: ['The guide multiplies run current × start current × the sine of the phase shift. A big shift alone is not enough. If the start current is small, the starting torque is small.', 'In this model 100% is one fixed reference: the ' + TYPES[REF.type].name.toLowerCase() + ' motor with ' + REFTEXT + '. It is not a percentage of rated torque. Some capacitor settings go above 100%.', 'On that scale the split-phase motor gives ' + guideAt('split', 0, 0) + ', capacitor-start with ' + REF.startCap + ' µF gives ' + guideAt('cs', REF.startCap, 0) + ', and PSC with ' + REF.runCap + ' µF gives ' + guideAt('psc', 0, REF.runCap) + '. An open start path gives 0%.', 'All four use the same run winding, supply voltage and winding strength. The winding values are illustrative. Real motors differ, so use the maker’s torque data.'] },
      { title: 'Supply and standards', body: [AU.note, AU.standard, AU.otherStandard].filter(Boolean).concat('The simulated single-phase supply here is ' + VOLTS + ' V, ' + HZ + ' Hz, from a ' + VOLTS + '/' + LINE + ' V system.') },
      { title: 'Safety', body: ['Isolate, lock off, tag and prove dead. Discharge start and run capacitors through a rated bleed resistor or rated discharge tool, then prove dead again before touching terminals. A capacitor can hold a dangerous charge after the supply is off.', 'Never short a capacitor with a screwdriver. Fit only the capacitance, voltage rating and duty type the maker specifies.', 'This lesson is a simulation. It is not an instruction to work on live equipment.'] }
    ],
    state: { type: 'cs', startCap: REF.startCap, runCap: REF.runCap, reversed: 0, fault: 'ok', pick: 'sw' },
    controls: [
      { key: 'type', label: 'Motor type', options: [['split', 'Split-phase'], ['cs', 'Capacitor-start'], ['cscr', 'Start and run capacitors'], ['psc', 'PSC']] },
      { key: 'startCap', label: 'Start capacitor', min: 20, max: 200, step: 10, unit: 'µF', parts: ['teach', 'calc'], show: s => TYPES[s.type].start },
      { key: 'runCap', label: 'Run capacitor', min: 5, max: 60, step: 5, unit: 'µF', parts: ['teach', 'calc'], show: s => TYPES[s.type].stay },
      { label: 'Swap start winding leads', action: s => ({ reversed: s.reversed ? 0 : 1 }), parts: ['teach', 'rig'] },
      { key: 'pick', label: 'Find a part', options: Object.keys(PARTS).map(key => [key, PARTS[key][1]]), parts: ['rig'] },
      { key: 'fault', label: 'Condition', options: [['ok', 'Healthy'], ['open', 'Start path open'], ['stuck', 'Switch stuck closed']], parts: ['rig'] }
    ],
    model,
    speed: 45, step: 15,
    teach: {
      lead: 'Two winding currents peak at different times. Watch their combined field step around the stator.',
      caption: 'Solid copper is run current. Dashed teal is start current. Purple is the combined field. Start current and its part of the field use their own scale, so compare one motor with another, not one winding with the other. The torque guide uses both currents and the phase shift. 100% is the capacitor-start/capacitor-run motor with ' + REFTEXT + ', not rated torque. Winding values are illustrative, at the moment of starting on ' + VOLTS + ' V, ' + HZ + ' Hz.',
      hint: 'Step through the cycle. Change the capacitor and compare the field. A path with more area inside means more starting torque. A thin path means little.',
      draw: drawTeach,
      read(s, d) {
        return [['Motor', d.type.name], ['Capacitor at start', capText(s, d)], ['Run and start current', amps(d.runAmps) + ' and ' + amps(d.startAmps)], ['Phase shift', d.open ? 'None: start path open' : d.shift.toFixed(0) + '°'], ['Field', d.open ? fieldText(d) : 'Step ' + stepNow(s) + ' of 8, ' + turnText(d).toLowerCase()], ['Start torque guide', d.torque.toFixed(0) + '% of reference']];
      },
      describe(s, d) {
        return d.type.name + ' motor at start. ' + (d.uF ? 'Capacitance is ' + capText(s, d) + '. ' : 'There is no capacitor. ') + 'Run-winding current is ' + d.runAmps.toFixed(1) + ' amps. ' + (d.open
          ? 'The start path is open, so the start winding carries no current. The field pulses along one line and does not rotate. '
          : 'Start-winding current is ' + d.startAmps.toFixed(1) + ' amps and leads run-winding current by ' + d.shift.toFixed(0) + ' degrees. The combined field is at step ' + stepNow(s) + ' of 8 and turns ' + turnText(d).toLowerCase() + '. ') +
          'Start torque guide is ' + d.torque.toFixed(0) + ' percent of the fixed reference, a capacitor-start/capacitor-run motor with ' + REFTEXT + '. It is not a percentage of rated torque.';
      }
    },
    rig: {
      studio: { make: 'createSingle', cutaway: true }, // starts cut away, as the drawn view does, so the switch and windings show
      title: 'Find the parts and start the motor',
      lead: 'Find each numbered part, then play the start and see whether the start winding drops out.',
      caption: 'Teaching cutaway with the matching circuit below. Rotation is viewed from the switch end. The 1455 rpm final speed uses the course’s 4-pole, 3% slip example. Shapes, run-up time and switch speed are illustrative.',
      hint: 'Tap a number or use Find a part. Step or Replay shows the start sequence. Try the faults.',
      draw: drawRig,
      tap(x, y) {
        let best = null, near = .12;
        hits.forEach(p => { const gap = Math.hypot(x - p[0], (y - p[1]) * hitShape); if (gap < near) { near = gap; best = p[2]; } });
        return best ? { pick: best } : {};
      },
      read(s, d) {
        const none = s.pick === 'sw' && !d.type.sw || s.pick === 'cap' && !d.uF;
        return [['Part', PARTS[s.pick][1] + (none ? ': none fitted' : '')], ['Speed', d.rpm.toFixed(0) + ' rpm'], ['Centrifugal switch', switchText(d)], ['Start winding', d.startOn ? 'Carrying current' : 'Off'], ['Direction', d.stopped ? 'Not turning' : turnText(d)], ['State', stage(s, d)]];
      },
      describe(s, d) {
        const none = s.pick === 'sw' && !d.type.sw || s.pick === 'cap' && !d.uF;
        const part = none ? 'This type has no ' + (s.pick === 'sw' ? 'centrifugal switch.' : 'capacitor.') : PARTS[s.pick][2];
        const tail = s.fault === 'stuck' && !d.type.sw ? ' This motor has no centrifugal switch, so that fault does not apply.' : '';
        return 'Three-dimensional ' + d.type.name + ' motor cutaway. ' + part + ' ' + stage(s, d) + ' at ' + d.rpm.toFixed(0) + ' rpm. ' + (d.type.sw ? 'The centrifugal switch is ' + switchText(d).toLowerCase() + '. ' : '') + 'The start winding is ' + (d.startOn ? 'carrying current.' : 'off.') + (d.stopped ? '' : ' Rotation is ' + turnText(d).toLowerCase() + ' viewed from the switch end.') + tail;
      }
    },
    calc: {
      title: 'Reactance of a start capacitor',
      intro: 'Site example: a capacitor-start motor uses a 100 µF start capacitor on 240 V, 50 Hz. Find its capacitive reactance, XC.',
      basis: 'Illustrative arithmetic only. 240 V is still very standard on Australian sites. XC does not depend on the voltage, so it is the same on the ' + VOLTS + ' V nominal supply. Use the motor maker’s capacitance, voltage rating and duty type for real work. No AS/NZS or IEC limit is applied.',
      steps: [
        { title: 'Write the formula', math: 'XC = 1 ÷ (2π × f × C)', say: 'f is frequency in hertz. C is capacitance in farads.' },
        { title: 'Change µF to farads', math: '100 µF = 100 × 10⁻⁶ F = 0.0001 F', say: 'One microfarad is one millionth of a farad.' },
        { title: 'Put in the numbers', math: 'XC = 1 ÷ (2π × 50 × 100 × 10⁻⁶) = 1 ÷ 0.0314', say: 'Keep the full value in the calculator until the last step.' },
        { title: 'Work out the answer', math: 'XC = 31.8 Ω', say: 'This is the capacitor alone, not the whole start winding path.', answer: true },
        { title: 'What it does', math: 'Start current moves ahead of run current', say: 'The capacitor shifts the start-winding current ahead of the run-winding current, giving the phase difference needed for starting torque.' }
      ],
      sum: (s, d) => !d.uF ? 'A split-phase motor has no capacitor, so there is no XC to find. Choose another motor type.'
        : (d.type.start && d.type.stay ? 'Capacitors in parallel at start: ' + s.startCap + ' + ' + s.runCap + ' = ' + d.uF + ' µF. ' : '') + 'XC = 1 ÷ (2π × ' + HZ + ' × ' + d.uF + ' × 10⁻⁶) = ' + ohms(d.xc) + '.',
      status: (s, d) => !d.uF ? 'Its phase shift comes from the different resistance and reactance of the two windings.'
        : d.type.start && d.type.stay ? 'At speed only the ' + s.runCap + ' µF run capacitor stays in circuit: XC = ' + ohms(reactance(s.runCap)) + '.' : 'More capacitance gives a lower XC. Less capacitance gives a higher XC.'
    },
    check: [
      {
        prompt: 'What disconnects the start winding in a split-phase motor?',
        options: [['cap', 'The start capacitor, when it is fully charged'], ['switch', 'The centrifugal switch, as the motor comes up to speed'], ['load', 'The overload relay, after the starting current drops']], answer: 'switch',
        right: 'The centrifugal switch, which opens as the motor comes up to speed.',
        wrong: { cap: 'A split-phase motor has no start capacitor. The centrifugal switch opens as the motor comes up to speed.', load: 'An overload protects the motor from too much current. The centrifugal switch opens as the motor comes up to speed.' }
      },
      {
        prompt: 'Which capacitor motors keep a capacitor in circuit while running?',
        options: [['start', 'Capacitor-start motors only'], ['both', 'Capacitor-start/capacitor-run motors and PSC motors'], ['split', 'Split-phase motors and capacitor-start motors']], answer: 'both',
        right: 'Capacitor-start/capacitor-run motors and PSC (permanently split capacitor) motors.',
        wrong: { start: 'A capacitor-start motor drops its capacitor out as it nears speed. Capacitor-start/capacitor-run motors and PSC (permanently split capacitor) motors keep one in.', split: 'A split-phase motor has no capacitor, and a capacitor-start motor drops its capacitor out. Capacitor-start/capacitor-run motors and PSC (permanently split capacitor) motors keep one in.' }
      },
      {
        prompt: 'Find XC of a 50 µF capacitor at 50 Hz.',
        fields: [{ label: 'Capacitive reactance, XC', value: 63.7, unit: 'Ω', aliases: ['ohm', 'ohms'] }],
        right: '1 ÷ (2π × 50 × 50 × 10⁻⁶) = 63.7 Ω.',
        wrong: 'Change 50 µF to 50 × 10⁻⁶ F first. Then 1 ÷ (2π × 50 × 50 × 10⁻⁶) = 63.7 Ω.'
      }
    ]
  });
})();
