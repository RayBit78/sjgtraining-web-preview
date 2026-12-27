/* LESSON-MCH-04 · Star and delta terminal connections and reversal. Simulated only. */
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
  /* Curved arrow. dir +1 is clockwise on screen. */
  function turnArrow(c, x, y, r, from, sweep, dir, col, width) {
    const pts = [];
    for (let i = 0; i <= 20; i++) { const a = (from + dir * sweep * i / 20) * RAD; pts.push([x + r * Math.sin(a), y - r * Math.cos(a)]); }
    poly(c, pts, col, width || 2.5); head(c, pts[17], pts[20], col, 7);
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

  /* LINE is the simulated supply, from the one country profile in shell/course.js. PLATE is the 415 V example nameplate. */
  const AU = (ECD.course && ECD.course.countries && ECD.course.countries.AU) || {};
  const ROOT3 = Math.sqrt(3), LINE = AU.lineVolts || 400, PHASE = AU.phaseVolts || 230, HZ = AU.hertz || 50, SITE = AU.siteLineVolts || 415, SITEPHASE = AU.sitePhaseVolts || 240, PLATE = 415;
  const LINKS = [
    { bit: 1, name: 'U1 to W2', a: 0, b: 3 }, { bit: 2, name: 'V1 to U2', a: 1, b: 4 }, { bit: 4, name: 'W1 to V2', a: 2, b: 5 },
    { bit: 8, name: 'W2 to U2', a: 3, b: 4 }, { bit: 16, name: 'U2 to V2', a: 4, b: 5 }
  ];
  const STUDS = ['U1', 'V1', 'W1', 'W2', 'U2', 'V2'];
  const LEAD = { R: ['Red', '#c22a2a'], W: ['White', '#ffffff'], B: ['Blue', '#1f3f96'] };
  const CLOCKWISE = ['RWB', 'WBR', 'BRW'];
  const round = v => String(Math.round(v));
  const amps = v => v.toFixed(1) + ' A';

  function connection(bits) {
    if (bits === 7) return 'delta';
    if (bits === 24) return 'star';
    const net = [0, 1, 2, 3, 4, 5];
    LINKS.forEach(l => { if (bits & l.bit) { const from = net[l.b], to = net[l.a]; net.forEach((v, i) => { if (v === from) net[i] = to; }); } });
    if (net[0] === net[1] || net[1] === net[2] || net[0] === net[2]) return 'short';
    return bits ? 'partial' : 'open';
  }
  /* Star-delta starter. The links stay out and three contactors make the connection. The stage follows the lesson clock,
     so pause, Step and Replay all work. Star and Delta are never closed together. */
  const inStarter = s => s.starter === 'on', onLinks = s => !inStarter(s);
  function starterStage(s) {
    if (s.nameplate !== 'd' || Number(s.bits) !== 0) return 'blocked';
    if (s.run !== 'jog') return 'off';
    return s.phase < 150 ? 'star' : s.phase < 180 ? 'open' : s.phase < 330 ? 'delta' : 'stop';
  }
  // Shaft angle over one start: run up, run, then slow to rest. A whole number of turns, so the repeat has no jump.
  function starterTurn(p) { return 2.4 * (p < 90 ? p * p / 180 : p < 330 ? p - 45 : 285 + (p - 330) - (p - 330) * (p - 330) / 60); }
  function starterModel(s) {
    const stage = starterStage(s), conn = stage === 'star' || stage === 'delta' ? stage : 'open', dir = CLOCKWISE.includes(s.order) ? 1 : -1, dol = s.mult * s.flc;
    const windingV = conn === 'delta' ? LINE : conn === 'star' ? LINE / ROOT3 : 0, going = stage !== 'off' && stage !== 'blocked', way = dir > 0 ? 'clockwise' : 'anticlockwise';
    return {
      bits: Number(s.bits), conn, rated: s.nameplate === 'd' ? PLATE : PLATE / ROOT3, windingV, linked: windingV > 0, over: false, low: conn === 'star', dir,
      match: conn === 'delta', canRun: stage !== 'blocked', running: windingV > 0, dol, starStart: dol / 3,
      deltaWindingI: s.flc / ROOT3, fullWindingI: s.nameplate === 'd' ? s.flc / ROOT3 : s.flc,
      starter: true, stage, main: stage === 'star' || stage === 'open' || stage === 'delta', star: stage === 'star', delta: stage === 'delta',
      turning: going, turn: going ? dir * starterTurn(s.phase) : 0,
      words: {
        blocked: ['Blocked: motor not suited to this start', 'Star-delta start needs a motor rated Δ for this supply'],
        off: ['Starter isolated: all contactors open', 'Links out. The starter makes the connection'],
        star: ['Star start: Main and Star closed', round(windingV) + ' V per winding · example start ' + round(dol / 3) + ' A, not ' + round(dol) + ' A DOL'],
        open: ['Changeover: Star open, Delta still open', 'Main stays closed, so terminals are still live'],
        delta: ['Delta run: Main and Delta closed', round(windingV) + ' V per winding · turns ' + way],
        stop: ['Stopping: all contactors open', 'Isolate and prove dead before opening the box']
      }[stage]
    };
  }
  function model(s) {
    if (inStarter(s)) return starterModel(s);
    const bits = Number(s.bits), conn = connection(bits), rated = s.nameplate === 'd' ? PLATE : PLATE / ROOT3;
    const windingV = conn === 'delta' ? LINE : conn === 'star' ? LINE / ROOT3 : 0;
    // Compare the connection with the nameplate, not exact volts: a 415 V plate suits both a 400 V nominal and a 415 V site supply.
    const linked = windingV > 0, over = conn === 'delta' && s.nameplate === 'y', low = conn === 'star' && s.nameplate === 'd';
    const dir = CLOCKWISE.includes(s.order) ? 1 : -1, dol = s.mult * s.flc, running = s.run === 'jog' && linked && !over;
    return {
      bits, conn, rated, windingV, linked, over, low, dir, match: linked && !over && !low,
      canRun: linked && !over, running, starter: false, turning: running, turn: running ? dir * s.phase * 2 : 0,
      dol, starStart: dol / 3, deltaWindingI: s.flc / ROOT3, fullWindingI: s.nameplate === 'd' ? s.flc / ROOT3 : s.flc
    };
  }
  const plateText = s => s.nameplate === 'd' ? '415 V Δ' : '240 V Δ / 415 V Y';
  const connText = d => ({ delta: 'Delta', star: 'Star', short: 'Phases joined', partial: 'Check links', open: 'No links' })[d.conn];
  const checkText = d => !d.linked ? 'Not ready' : d.over ? 'Wrong: too much voltage' : d.low ? 'Reduced voltage only' : 'Matches';
  const turnText = d => d.dir > 0 ? 'Clockwise' : 'Anticlockwise';
  const orderText = s => s.order.split('').map(k => LEAD[k][0]).join(', ');

  /* Teach can hold the apprentice's links or show the links travelling from star to delta and back. */
  function shown(s) {
    if (inStarter(s)) return { d: model(s), travel: 0, moving: false }; // no links to move
    if (s.demo !== 'move') { const d = model(s); return { d, travel: d.conn === 'delta' ? 1 : 0, moving: false }; }
    const p = s.phase, ease = u => u * u * (3 - 2 * u);
    const travel = p < 120 ? 0 : p < 180 ? ease((p - 120) / 60) : p < 300 ? 1 : ease((360 - p) / 60);
    const moving = travel > 0 && travel < 1;
    return { d: model(Object.assign({}, s, { bits: moving ? '0' : travel ? '7' : '24' })), travel, moving };
  }
  function swapLeads(s) {
    const o = s.order, n = s.swaps % 3;
    const order = n === 0 ? o[1] + o[0] + o[2] : n === 1 ? o[0] + o[2] + o[1] : o[2] + o[1] + o[0];
    return { order, swaps: s.swaps + 1, run: 'off' };
  }
  const toggle = (s, bit) => ({ bits: String(Number(s.bits) ^ Number(bit)), pos: String(bit), run: 'off' });

  function wire(c, pts, key, width) {
    if (key === 'W') { poly(c, pts, INK, width + 2.5); poly(c, pts, '#ffffff', width); } else poly(c, pts, LEAD[key][1], width + 1);
  }

  function drawTeach(c, w, h, s, base, g) {
    const v = shown(s), d = v.d, live = d.starter ? d.running : d.canRun && !v.moving;
    put(c, d.starter ? d.words[0] : v.moving ? 'Isolated: links moving' : d.linked ? connText(d) + ' connection' : connText(d), w / 2, 14, { bold: true, size: 15, w, max: w - 12 });

    /* Terminal board */
    const bx = 8, by = 27, bw = w * .46, bh = h * .62 - by, xs = [0, 1, 2].map(i => bx + bw * (.2 + .3 * i)), y1 = by + bh * .46, y2 = by + bh * .74;
    panel(c, bx, by, bw, bh, '#e9eef0', SOFT);
    s.order.split('').forEach((key, i) => {
      put(c, LEAD[key][0], xs[i], by + 11, { size: 12, bold: true, col: key === 'W' ? INK : LEAD[key][1] });
      wire(c, [[xs[i], by + 21], [xs[i], y1]], key, 3.5);
    });
    const at = i => [xs[i % 3], i < 3 ? y1 : y2];
    const bar = (x, y, a, len, faded) => {
      c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = faded ? .55 : 1;
      panel(c, -len / 2, -5, len, 10, '#d9a441', '#6f4d0c', 5); c.restore();
    };
    if (d.starter) { // links out: the contactors do the joining
      [['Main', d.main], ['Star', d.star], ['Delta', d.delta]].forEach((q, i) => {
        const cw = bw / 3 - 5, x = bx + 4 + i * (cw + 3.5), y = by + bh - 20;
        panel(c, x, y, cw, 17, q[1] ? '#f7d98c' : '#ffffff', INK, 4);
        put(c, q[0], x + cw / 2, y + 9, { size: 12, bold: q[1], max: cw - 4 });
      });
    } else if (s.demo === 'move') {
      const t = v.travel, gap = xs[1] - xs[0], rise = y2 - y1, spareY = by + bh - 11;
      [[(xs[0] + xs[1]) / 2, y2], [(xs[1] + xs[2]) / 2, y2], [xs[1], spareY]].forEach((p, i) => {
        bar(p[0] + (xs[i] - p[0]) * t, p[1] + ((y1 + y2) / 2 - p[1]) * t, t * Math.PI / 2, gap + 8 + (rise - gap) * t, i === 2 && t === 0);
      });
      if (t === 0) put(c, 'spare', xs[1], spareY, { size: 11 });
    } else LINKS.forEach(l => {
      if (!(d.bits & l.bit)) return;
      const a = at(l.a), b = at(l.b);
      bar((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]) + 8);
    });
    STUDS.forEach((name, i) => {
      const p = at(i);
      disc(c, p[0], p[1], 7, '#f4f7f8', INK, 2); disc(c, p[0], p[1], 2.5, INK);
      put(c, name, p[0] + 9, p[1] + (i < 3 ? -11 : 14), { size: 12, bold: true, align: 'left', plate: true });
    });

    /* Winding picture */
    const cx = w * .745, cy = h * .31, R = Math.min(w * .17, h * .2), corner = i => [cx + R * 1.1 * Math.sin(i * 120 * RAD), cy - R * Math.cos(i * 120 * RAD)];
    const names = ['U', 'V', 'W'], glow = i => live ? Math.abs(Math.cos((s.phase * 2 - i * 120 * d.dir) * RAD)) : 0;
    const tone = i => live ? mix(COPPER, (1 - glow(i)) * .4) : '#718087';
    names.forEach((n, i) => {
      const a = corner(i), b = corner((i + 1) % 3);
      if (d.conn === 'delta' && !v.moving) coil(c, a[0], a[1], b[0], b[1], tone(i), 4, R * .14);
      else if (d.conn === 'star' && !v.moving) coil(c, a[0], a[1], cx, cy, tone(i), 3, R * .14);
      else { const x = cx + (i - 1) * R * .95; coil(c, x, cy - R * .75, x, cy + R * .65, tone(i), 3, R * .14); put(c, n + '1', x, cy - R * .75 - 10, { size: 12, bold: true }); put(c, n + '2', x, cy + R * .65 + 10, { size: 12, bold: true }); }
    });
    if (d.linked && !v.moving) {
      names.forEach((n, i) => {
        const p = corner(i), mate = ['W2', 'U2', 'V2'][i];
        disc(c, p[0], p[1], 4, INK);
        put(c, d.conn === 'delta' ? n + '1 ' + mate : n + '1', p[0] + (i ? (i === 1 ? 4 : -4) : 0), p[1] + (i ? 13 : -12), { size: 12, bold: true, w });
      });
      if (d.conn === 'star') { disc(c, cx, cy, 5, INK); put(c, 'star point', cx + 8, cy - 9, { size: 11, align: 'left', w, plate: true }); }
    }
    const note = d.starter && !d.linked ? [d.stage === 'open' ? 'Windings open, still live' : 'No supply to the motor', 'Links out: starter fitted'] : v.moving ? ['No voltage applied', 'Each coil is separate'] : d.linked ? [round(d.windingV) + ' V per winding', LINE + ' V line to line'] : ['No simulated supply', d.conn === 'short' ? 'Phases are joined' : 'Finish the links'];
    put(c, note[0], cx, h * .62 - 22, { bold: true, size: 14, col: d.linked && !v.moving ? COPPER : INK, max: w * .47, w });
    put(c, note[1], cx, h * .62 - 5, { size: 12, max: w * .47, w });

    /* Phase order */
    const oy = h * .815, or = Math.min(h * .115, w * .13), ox = Math.max(or + 24, w * .2);
    disc(c, ox, oy, or, '#ffffff', '#c2cdd2', 2);
    names.forEach((n, i) => {
      const key = s.order[i], x = ox + or * Math.sin(i * 120 * RAD), y = oy - or * Math.cos(i * 120 * RAD);
      const peak = live ? Math.max(0, Math.cos((s.phase * 2 * d.dir - i * 120) * RAD)) : 0;
      if (peak) disc(c, x, y, 9 + 5 * peak, 'rgba(217,164,65,' + (.75 * peak).toFixed(2) + ')');
      disc(c, x, y, 9, LEAD[key][1], INK, 1.5); put(c, n, x, y, { size: 11, bold: true, col: key === 'W' ? INK : '#ffffff' });
    });
    turnArrow(c, ox, oy, or * .55, d.dir > 0 ? 20 : -20, 250, d.dir, live ? TEAL : SOFT, 3);
    const tx = ox + or + 24, tm = w - tx - 6;
    put(c, 'Phase order at U1, V1, W1', tx, oy - 27, { align: 'left', bold: true, size: 13, max: tm });
    put(c, orderText(s), tx, oy - 9, { align: 'left', size: 13, max: tm });
    put(c, 'Shaft: ' + turnText(d).toLowerCase(), tx, oy + 11, { align: 'left', bold: true, size: 13, col: TEAL, max: tm });
    put(c, d.over ? 'Do not run: over voltage' : 'Viewed from the shaft end', tx, oy + 29, { align: 'left', size: 12, col: d.over ? BAD : SOFT, max: tm });
  }

  /* Last drawn link positions, 0 to 1, so a tap lands on what is on screen. */
  let hits = [], hitShape = 1;
  const COLX = [-46, -4, 38], ROWY = [-44, 2], FRONT = 78;
  const stud = i => [COLX[i % 3], ROWY[i < 3 ? 0 : 1], FRONT];

  function drawRig(c, w, h, s, d, g) {
    // The starter stands to the left of the motor, so the picture is drawn a little smaller to fit both.
    const k = Math.min(w / (d.starter ? 345 : 238), (h - 118) / 176, 1.65), cx = w * (d.starter ? .63 : .48), cy = 62 + (h - 118) * .61, r = scene(c, g, cx, cy, k, -24);
    const spin = -d.turn;
    /* Motor body, fins, feet and shaft */
    r.ring(-84, 66, 0, 48, 0, 360, '#6f8791', { stripe: '#5d747e' });
    r.ring(66, 76, 0, 40, 0, 360, '#536a74');
    r.ring(-98, -84, 0, 44, 0, 360, '#465b64');
    r.ring(76, 110, 0, 10, 0, 360, '#c6d0d4', { lift: 6 });
    r.box(-66, -40, 46, 58, -36, 36, '#4d626b'); r.box(28, 54, 46, 58, -36, 36, '#4d626b');
    const sp = (rad, a, x) => [x, -rad * Math.cos(a * RAD), rad * Math.sin(a * RAD)];
    r.path([sp(10.5, spin, 78), sp(10.5, spin, 110), sp(0, 0, 110.5)], BAD, 4, 40);
    if (d.turning) { const pts = []; for (let i = 0; i <= 18; i++) pts.push(sp(22, -d.dir * (i * 14 - 126), 104)); r.path(pts, TEAL, 3.5, 60, true); }
    /* Terminal box with its cover off */
    r.box(-72, 64, -70, 26, 40, FRONT - 6, '#7d929b', { lift: 30 });
    const facing = r.aim([0, 0, 1])[2] > .12;
    hits = [];
    const contactors = d.starter ? [['Main', d.main, -56], ['Star', d.star, -14], ['Delta', d.delta, 28]] : [];
    if (d.starter) {
      r.box(-208, -124, -76, 58, 40, 50, '#c3ccd0', { lift: 20 });
      contactors.forEach(q => r.box(-198, -134, q[2] - 14, q[2] + 14, 50, 72, q[1] ? '#e0ad4b' : '#42505a', { lift: 40 }));
    }
    if (facing && d.starter) [0, 1, 2].forEach(i => { // second motor cable, from the Star and Delta contactors to W2, U2 and V2
      r.path([[-134, 10 + i * 5, 72], [-108 + i * 5, 10 + i * 5, FRONT], [-108 + i * 5, 34 + i * 5, FRONT], [COLX[i], 34 + i * 5, FRONT], stud(i + 3)], '#38474f', 3, 200);
    });
    if (facing) {
      r.face([[-68, -66, FRONT - 5], [60, -66, FRONT - 5], [60, 22, FRONT - 5], [-68, 22, FRONT - 5]], [0, 0, 1], '#eee6d3', { lift: 160, edge: '#5e543c' });
      s.order.split('').forEach((key, i) => {
        const p = d.starter ? [[-134, -60 + i * 5, 72], [-100 - i * 5, -60 + i * 5, FRONT], [-100 - i * 5, -90 + i * 5, FRONT], [COLX[i], -90 + i * 5, FRONT], stud(i)] : [[COLX[i], -96, FRONT - 10], [COLX[i], -70, FRONT], stud(i)];
        if (key === 'W') r.path(p, INK, 6.5, 200);
        r.path(p, LEAD[key][1], key === 'W' ? 4 : 5, 201);
      });
      LINKS.forEach(l => {
        const a = stud(l.a), b = stud(l.b), on = d.bits & l.bit, pick = !d.starter && Number(s.pos) === l.bit, m = r.P((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, FRONT);
        if (pick && on) r.path([a, b], '#0a6a80', 15, 210);
        if (on) { r.path([a, b], '#6f4d0c', 11, 220); r.path([a, b], '#e0ad4b', 8, 221); }
        else {
          // Open positions have a clear break. Never draw a continuous bridge here.
          const at = t => a.map((v,i) => v+(b[i]-v)*t);
          for (const t of [0.23,0.70]) r.path([at(t),at(t+0.07)],pick?'#0a6a80':'#b5aa8f',pick?6:3,215);
        }
        if (!d.starter) hits.push([m[0] / w, m[1] / h, l.bit]); // no links go on while the starter is fitted
      });
      hitShape = h / w;
    }
    r.flush();
    if (facing) {
      contactors.forEach(q => { const p = r.P(-166, q[2], 73); put(c, q[0], p[0], p[1], { size: 12, bold: true, col: q[1] ? INK : '#ffffff', max: 58 * k }); });
      STUDS.forEach((n, i) => {
        const p = r.P(stud(i)[0], stud(i)[1], FRONT + 3), q = r.P(stud(i)[0] + 11, stud(i)[1] + (i < 3 ? -12 : 13), FRONT + 3);
        disc(c, p[0], p[1], 5.5 * Math.min(k, 1.3), '#f7fafb', INK, 2);
        put(c, n, q[0], q[1], { size: 11, bold: true, plate: true });
      });
    } else put(c, 'Terminal box is behind. Turn the motor.', w / 2, h - 58, { size: 12, bold: true, plate: true, max: w - 16, w });

    /* Nameplate and shaft-end view */
    const nw = Math.min(158, w * .55);
    panel(c, 7, 7, nw, 46, '#dfe5e8', INK, 4);
    put(c, 'NAMEPLATE · ' + s.flc + ' A · ' + HZ + ' Hz', 14, 19, { size: 11, bold: true, align: 'left', max: nw - 14 });
    put(c, plateText(s), 14, 38, { size: 14, bold: true, align: 'left', max: nw - 14 });
    const ex = w - 34, ey = 33;
    disc(c, ex, ey, 26, '#ffffff', SOFT); disc(c, ex, ey, 11, '#c6d0d4', INK);
    const ka = d.turn * RAD;
    poly(c, [[ex + 4 * Math.sin(ka), ey - 4 * Math.cos(ka)], [ex + 11 * Math.sin(ka), ey - 11 * Math.cos(ka)]], BAD, 4);
    if (d.turning) turnArrow(c, ex, ey, 19, 0, 250, d.dir, TEAL, 3);
    put(c, 'shaft end', ex, 69, { size: 11, w, plate: true });

    const msg = d.starter ? d.words[0] : d.over ? 'Blocked: ' + LINE + ' V on a 240 V winding' : d.conn === 'short' ? 'Blocked: links join supply phases' : !d.linked ? connText(d) + ': cannot run' : d.running ? 'Bump test: turns ' + turnText(d).toLowerCase() : connText(d) + ' linked and isolated';
    const sub = d.starter ? d.words[1] : d.linked ? round(d.windingV) + ' V per winding · ' + checkText(d).toLowerCase() : 'Place links to suit the nameplate';
    put(c, msg, w / 2, h - 32, { size: 15, bold: true, col: d.over || d.conn === 'short' || d.stage === 'blocked' ? BAD : d.running ? GOOD : INK, max: w - 12, w, plate: true });
    put(c, sub, w / 2, h - 13, { size: 12, max: w - 12, w, plate: true });
  }

  const closedText = d => [['Main', d.main], ['Star', d.star], ['Delta', d.delta]].filter(q => q[1]).map(q => q[0]).join(' and ') || 'None';
  function readStarter(s, d) {
    return [['Contactors closed', closedText(d)], ['Winding voltage', d.linked ? round(d.windingV) + ' V' : 'No path'], ['Star start current', amps(d.starStart) + ' (DOL ' + amps(d.dol) + ')'],
      ['Star start torque', 'About 1/3 of DOL, 25% in practice'], ['Lead order', orderText(s)], ['Shaft', d.stage === 'stop' ? 'Slowing' : d.turning ? turnText(d) : d.stage === 'blocked' ? 'Blocked' : 'Stopped, isolated']];
  }
  function describeStarter(s, d) {
    return 'Motor with its links out and a star-delta starter fitted. ' + d.words[0] + '. ' + d.words[1] + '. Star and Delta are never closed together. Simulated supply ' + LINE + ' volts nominal. Example nameplate ' + plateText(s) + '. Example line starting current is ' + amps(d.starStart) + ' in star, one third of ' + amps(d.dol) + ' direct on line.';
  }

  ECD.lab({
    id: 'mch-04',
    outcome: 'The apprentice can link a six-terminal motor for star or delta to suit the nameplate and supply, and reverse rotation by swapping any two supply phases.',
    term: 'A link is a metal bar that joins two motor terminals. Delta (Δ) connects each winding between two supply phases. Star (Y) joins one end of all three windings at a star point. FLC is full-load current, the line current printed on the nameplate.',
    topic: 'three-phase motor connections',
    mapping: 'UEEEL0024 KE construction (connections for three phase induction motor in both star and delta). PE connecting three phase induction motor in both star and delta connections; connecting, running and reversing the direction of a three phase motor. This is practice, not formal assessment or workplace evidence.',
    notes: [
      { title: 'Six terminals, three windings', body: ['The windings are U1–U2, V1–V2 and W1–W2. The lower row is usually set out W2, U2, V2 so straight links can make either connection.', 'Delta uses three links: U1–W2, V1–U2 and W1–V2. Star joins W2, U2 and V2. The supply goes to U1, V1 and W1 both times.'] },
      { title: 'Read the nameplate first', body: ['The nameplate gives kW, volts, Δ or Y, FLC, rpm, power factor, IP rating and duty. Match the winding voltage to the supply. The two nameplates here are examples.', 'A motor marked 415 V Δ needs delta for normal running, on a ' + LINE + ' V nominal or a ' + SITE + ' V site supply. A motor marked 240 V Δ / 415 V Y needs star on the same supplies. Linking that second motor in delta would put ' + LINE + ' to ' + SITE + ' V on windings made for 240 V.'] },
      { title: 'Supply and standards', body: [AU.note, AU.standard, AU.otherStandard].filter(Boolean).concat('The simulated supply here is ' + LINE + ' V between phases. In star that is ' + LINE + ' ÷ √3 = ' + round(LINE / ROOT3) + ' V per winding, called ' + PHASE + ' V nominal. On a ' + SITE + ' V site supply it is ' + SITEPHASE + ' V.') },
      { title: 'Star-delta starting', body: ['Direct-on-line (DOL) means switching the motor straight onto full voltage. Starting current is typically about 6 to 8 times FLC. The TECO 11 kW, 2 to 8 pole datasheets named in the syllabus show 6.6 to 7.5 times.', 'Starting in star cuts line starting current to about one third. Starting torque also drops to about one third in theory, and about 25% in practice as quoted by makers.', 'It only suits a motor rated for delta on that supply, for example 415 V Δ, typically 4 kW and above, with a light starting load.'] },
      { title: 'Reversing', body: ['Swap any two of the three supply leads. This reverses the phase order, so the rotating field and shaft reverse. Moving all three leads along one place does not reverse the motor.', 'In this picture, red, white, blue at U1, V1, W1 gives clockwise rotation viewed from the shaft end. The real supply order must be checked.'] },
      { title: 'On the job', body: ['Replacing a three-phase motor means linking the terminal box to match the nameplate and supply, then bump-testing the direction before coupling the pump.', 'Trade habit: check supply phase rotation with a phase-rotation meter, then do an uncoupled bump (jog) test to confirm the motor turns the right way before coupling the load.'] },
      { title: 'Safety', body: ['Isolate, lock off, tag and prove dead (prove the tester, test, then prove the tester again) before opening a terminal box, moving a link or swapping a lead. This lesson is a simulation. It is not an instruction to work on live equipment.', 'Real work must follow the maker’s diagram, site procedure and current standards, by an authorised person or under the required supervision.'] }
    ],
    state: { demo: 'move', bits: '0', nameplate: 'd', order: 'RWB', swaps: 0, pos: '1', run: 'off', flc: 20, mult: 6, starter: 'off' },
    controls: [
      { key: 'demo', label: 'Links shown', options: [['move', 'Star to delta'], ['set', 'My links']], parts: ['teach'], show: onLinks },
      { label: 'Fit star links', action: () => ({bits:'24',run:'off'}), parts:['teach'], show:s=>s.demo==='set'&&onLinks(s) },
      { label: 'Fit delta links', action: () => ({bits:'7',run:'off'}), parts:['teach'], show:s=>s.demo==='set'&&onLinks(s) },
      { label: 'Remove starter, use links', action: () => ({ starter: 'off', run: 'off' }), parts: ['teach', 'rig'], show: inStarter },
      { key: 'nameplate', label: 'Example nameplate', options: [['d', '415 V Δ'], ['y', '240 V Δ / 415 V Y']], show: onLinks },
      // With the starter fitted, a new nameplate or a new start always begins again from star, never part-way through delta.
      { key: 'nameplate', fromRest: true, label: 'Example nameplate', options: [['d', '415 V Δ'], ['y', '240 V Δ / 415 V Y']], show: inStarter },
      { key: 'pos', label: 'Link position', options: LINKS.map(l => [String(l.bit), l.name]), parts: ['rig'], show: onLinks },
      { label: 'Fit or remove link', action: s => toggle(s, s.pos), parts: ['rig'], show: onLinks },
      { label: 'Swap two supply leads', action: swapLeads, parts: ['teach', 'rig'] },
      { key: 'run', label: 'Simulated supply', options: [['off', 'Isolated'], ['jog', 'Bump test']], parts: ['rig'], show: onLinks },
      { key: 'run', fromRest: true, label: 'Starter supply', options: [['off', 'Isolated'], ['jog', 'On']], parts: ['teach', 'rig'], show: inStarter },
      { key: 'flc', label: 'Full-load line current', min: 4, max: 40, step: 1, unit: 'A', parts: ['calc'] },
      { key: 'mult', label: 'DOL start multiple', min: 6, max: 8, step: .5, unit: '× FLC', parts: ['calc'] }
    ],
    model,
    speed: 45, step: 15,
    teach: {
      lead: 'Watch three links move from star to delta, then swap two supply leads and watch the phase order reverse.',
      caption: 'Gold bars are links. Coloured lines are the red, white and blue supply leads. The glow shows which phase is at its positive peak. Simulated supply: ' + PHASE + '/' + LINE + ' V nominal. The nameplate is a 415 V example. Slow motion, not to scale.',
      hint: 'Pause to compare star and delta. Choose My links to hold one connection.',
      draw: drawTeach,
      read(s) {
        const v = shown(s), d = v.d;
        if (d.starter) return readStarter(s, d);
        return [['Connection', v.moving ? 'Links moving' : connText(d)], ['Winding voltage', v.moving || !d.linked ? 'Not connected' : round(d.windingV) + ' V'], ['Nameplate check', v.moving ? 'Isolated' : checkText(d)], ['Phase order', orderText(s)], ['Direction', turnText(d)]];
      },
      describe(s) {
        const v = shown(s), d = v.d;
        if (d.starter) return describeStarter(s, d);
        return (v.moving ? 'The motor is isolated while the links move between star and delta.' : d.linked ? connText(d) + ' connection. Each winding gets ' + round(d.windingV) + ' volts from a ' + LINE + ' volt nominal supply. Example nameplate ' + plateText(s) + '. Result: ' + checkText(d).toLowerCase() + '.' : connText(d) + '. The motor cannot run.') + ' Supply order at U1, V1 and W1 is ' + orderText(s).toLowerCase() + ', giving ' + turnText(d).toLowerCase() + ' rotation viewed from the shaft end.';
      }
    },
    rig: {
      title: 'Link the terminal box',
      studio: { make: 'createTerminals', cutaway: false, idle: s => inStarter(s) ? ['exploded'] : [] }, // the starter stands where the fan end would pull out to
      lead: 'Fit the links to suit the nameplate, bump test the simulated motor, then swap two leads and test again. With the star-delta starter fitted, the links stay out: watch it start in star and change to delta.',
      caption: 'Gold links join terminals. A gap means no link. Teal marks the selected position. The simulated motor is uncoupled. Every link or lead change isolates it first. Simulated supply: ' + PHASE + '/' + LINE + ' V nominal. The nameplate is a 415 V example. Teaching shape, not to scale. Follow the maker’s diagram on a real motor. The star-delta starter, opened from the Whiteboard, takes the place of the links and shows power contactors only, in slow motion. ' + SITEPHASE + '/' + SITE + ' V is still very standard on site.' + [AU.standard, AU.otherStandard].filter(Boolean).map(t => ' ' + t).join(''),
      hint: 'Tap a link position to fit or remove it, or use Link position and the button. The red mark shows shaft rotation. With the starter fitted there are no links to tap. Use Starter supply.',
      draw: drawRig,
      tap(x, y, s) {
        let best = null, near = .11;
        hits.forEach(p => { const gap = Math.hypot(x - p[0], (y - p[1]) * hitShape); if (gap < near) { near = gap; best = p; } });
        return best ? toggle(s, best[2]) : {};
      },
      read(s, d) {
        if (d.starter) return readStarter(s, d);
        return [['Links', connText(d)], ['Winding voltage', d.linked ? round(d.windingV) + ' V when on' : 'Not connected'], ['Nameplate check', checkText(d)], ['Lead order', orderText(s)], ['Shaft', d.running ? turnText(d) : s.run === 'jog' ? 'Blocked' : 'Stopped, isolated']];
      },
      describe(s, d) {
        if (d.starter) return describeStarter(s, d);
        const fitted = LINKS.filter(l => d.bits & l.bit).map(l => l.name).join(', ') || 'none';
        return 'Three-dimensional motor terminal box. Links fitted: ' + fitted + '. Connection: ' + connText(d).toLowerCase() + '. Simulated supply ' + LINE + ' volts nominal. Example nameplate ' + plateText(s) + ': ' + checkText(d).toLowerCase() + '. Leads at U1, V1 and W1: ' + orderText(s).toLowerCase() + '. ' + (d.running ? 'The shaft turns ' + turnText(d).toLowerCase() + ' viewed from its end.' : s.run === 'jog' ? 'The bump test is blocked until the links suit the motor.' : 'The simulated supply is isolated and the shaft is stopped.');
      }
    },
    calc: {
      title: 'Star, delta and starting current',
      intro: 'Example: a motor nameplate reads 415 V Δ, FLC 20 A, and the site supply is 415 V. Find the voltage on each winding and compare the starting currents.',
      basis: 'Illustrative arithmetic only. The steps use a 415 V site example, still very standard on site. The live result below uses the ' + PHASE + '/' + LINE + ' V nominal supply. The 6 × FLC starting multiple is a generic example. Use the motor maker’s data for real work. No AS/NZS or IEC limit is applied.',
      steps: [
        { title: 'Winding voltage in delta', math: 'Winding voltage = line voltage = 415 V', say: 'Each winding sits directly between two supply phases. This matches the 415 V Δ nameplate.' },
        { title: 'Winding voltage in star', math: '415 ÷ √3 = 240 V', say: 'Each winding sits between one phase and the star point.' },
        { title: 'Winding current in delta at full load', math: '20 ÷ √3 = 11.5 A', say: 'In delta, line current is √3 times winding current.' },
        { title: 'DOL starting current', math: '6 × 20 = 120 A', say: 'This uses the generic multiple of 6. Typical motors are about 6 to 8 times FLC.' },
        { title: 'Star starting current', math: '120 ÷ 3 = 40 A', say: 'Line starting current in star is about one third of DOL.', answer: true },
        { title: 'Star starting torque', math: '(1 ÷ √3)² = 1/3', say: 'Starting torque is about one third of DOL in theory, but about 25% in practice as quoted by makers. Use this start only for light starting loads.', answer: true }
      ],
      sum: (s, d) => s.nameplate === 'd'
        ? 'Delta on ' + LINE + ' V nominal: ' + LINE + ' V per winding and ' + amps(s.flc) + ' ÷ √3 = ' + amps(d.deltaWindingI) + ' winding current. DOL start: ' + s.mult + ' × ' + s.flc + ' = ' + amps(d.dol) + '. Star start: ' + amps(d.dol) + ' ÷ 3 = ' + amps(d.starStart) + '.'
        : 'Star for normal running on ' + LINE + ' V nominal: ' + LINE + ' ÷ √3 = ' + round(LINE / ROOT3) + ' V per winding. Winding current equals line current, ' + amps(s.flc) + '. DOL start: ' + s.mult + ' × ' + s.flc + ' = ' + amps(d.dol) + '.',
      status: s => s.nameplate === 'd' ? 'This 415 V Δ example is made for delta on this supply, so a star-delta start can suit it if the starting load is light.' : 'Star-delta starting does not suit this motor on ' + LINE + ' V nominal or ' + SITE + ' V on site. Delta would put ' + LINE + ' V or more on 240 V windings.'
    },
    check: [
      {
        prompt: 'A 415 V Δ motor is run in star on 415 V. What voltage does each winding get?',
        options: [['same', '415 V'], ['star', '240 V'], ['third', '138 V'], ['more', '719 V']], answer: 'star',
        right: '415 ÷ √3 = 240 V. Each winding gets less than its 415 V rating, so the motor has much less torque.',
        wrong: { same: 'That is the winding voltage in delta. In star, use 415 ÷ √3 = 240 V.', third: 'You divided by 3. Winding voltage in star is 415 ÷ √3 = 240 V.', more: 'You multiplied by √3. In star, divide: 415 ÷ √3 = 240 V.' }
      },
      {
        prompt: 'How do you reverse a three-phase motor?',
        options: [['all', 'Isolate and lock off, then move all three supply leads along one terminal'], ['link', 'Isolate and lock off, then change the links from delta to star'], ['two', 'Isolate and lock off, then swap any two of the three supply leads']], answer: 'two',
        right: 'Isolate and lock off, then swap any two of the three supply leads. This reverses the phase order and the rotating field.',
        wrong: { all: 'Moving all three along one place keeps the same phase order. Isolate and lock off, then swap any two of the three supply leads.', link: 'Changing links changes the winding voltage, not the phase order. Isolate and lock off, then swap any two of the three supply leads.' }
      },
      {
        prompt: 'The line current is 14 A in delta. Find the winding current.',
        fields: [{ label: 'Winding current', value: 8.1, unit: 'A', aliases: ['amp', 'amps', 'ampere', 'amperes'] }],
        right: '14 ÷ √3 = 8.1 A.',
        wrong: 'In delta, divide the line current by √3: 14 ÷ √3 = 8.1 A.'
      }
    ]
  });
})();
