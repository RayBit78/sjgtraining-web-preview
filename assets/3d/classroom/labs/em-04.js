/* LESSON-EM-04 · Three phase windings build a rotating magnetic field.
   One model feeds both pictures. Windings never move. Swapping leads swaps two currents, not two windings. */
(function () {
  'use strict';
  var RAD = Math.PI / 180, TAU = Math.PI * 2;
  // The one country profile in shell/course.js holds the supply.
  var AU = (ECD.course && ECD.course.countries && ECD.course.countries.AU) || {}, HZ = AU.hertz || 50;
  var INK = '#14232b', SOFT = '#4c5d66', FIELD = '#0a6a80', PALE = '#f4f8f9';
  // Supply phases in Australian active colours. White is drawn with a dark edge so it shows on a light page.
  var SUPPLY = [
    { name: 'L1', fill: '#c4262e', edge: '#8d1820' },
    { name: 'L2', fill: '#ffffff', edge: '#33464f' },
    { name: 'L3', fill: '#1f3f9b', edge: '#122868' }
  ];
  // Bearing of each fixed winding, in degrees clockwise from the top, seen from the front.
  var WINDING = [{ name: 'U', at: 0 }, { name: 'V', at: 120 }, { name: 'W', at: 240 }];

  function num(v, places) { return String(Number(v.toFixed(places === undefined ? 2 : places)) + 0); }
  function wave(k, degrees) { return Math.sin((degrees - 120 * k) * RAD); }
  function turn(v) { return ((v % 360) + 360) % 360; }
  function vector(size, bearing) { return [size * Math.sin(bearing * RAD), size * Math.cos(bearing * RAD)]; } // right, up
  function sync(hz, poles) { return 120 * hz / poles; }

  function model(s) {
    var swapped = s.leads === 'swapped', feed = swapped ? [0, 2, 1] : [0, 1, 2];
    var parts = WINDING.map(function (wd, i) {
      var amps = wave(feed[i], s.phase);
      return { name: wd.name, at: wd.at, feed: feed[i], supply: SUPPLY[feed[i]].name, current: amps, field: vector(amps, wd.at) };
    });
    var x = parts.reduce(function (t, p) { return t + p.field[0]; }, 0), y = parts.reduce(function (t, p) { return t + p.field[1]; }, 0);
    var pick = { u: 0, v: 1, w: 2 }[s.show], one = pick === undefined ? null : parts[pick];
    return {
      swapped: swapped, parts: parts, x: x, y: y, strength: Math.sqrt(x * x + y * y), bearing: turn(Math.atan2(x, y) / RAD),
      direction: swapped ? 'anticlockwise' : 'clockwise', one: one,
      ns: sync(s.hz, s.poles), turnsPerCycle: 2 / s.poles
    };
  }

  // ---------- drawing helpers ----------
  function label(c, text, x, y, o) {
    o = o || {};
    var size = o.size || 13, align = o.align || 'center', max = o.max || 1e4, wide;
    function font() { c.font = (o.bold ? '700 ' : '600 ') + size + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; }
    font();
    while (size > 10 && c.measureText(text).width > max) { size -= 0.5; font(); }
    wide = c.measureText(text).width;
    if (o.back) {
      var left = align === 'center' ? x - wide / 2 : align === 'right' ? x - wide : x;
      c.fillStyle = o.back; c.fillRect(left - 4, y - size * 0.72, wide + 8, size * 1.44);
    }
    c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = o.colour || INK; c.fillText(text, x, y);
  }
  function path(c, pts, close) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    if (close) c.closePath();
  }
  function stroke(c, pts, colour, width, dash) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash(dash || []);
    path(c, pts); c.strokeStyle = colour; c.lineWidth = width; c.stroke(); c.restore();
  }
  function cased(c, pts, supply, width) { stroke(c, pts, supply.edge, width + 2.2); stroke(c, pts, supply.fill, width); }
  function arrow(c, a, b, fill, edge, width) {
    var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy);
    if (len < 3) return;
    var ux = dx / len, uy = dy / len, head = Math.min(len * 0.55, width * 2.8), nx = -uy, ny = ux, hw = width / 2, bx = b[0] - ux * head, by = b[1] - uy * head;
    path(c, [[a[0] + nx * hw, a[1] + ny * hw], [bx + nx * hw, by + ny * hw], [bx + nx * width * 1.35, by + ny * width * 1.35], b,
      [bx - nx * width * 1.35, by - ny * width * 1.35], [bx - nx * hw, by - ny * hw], [a[0] - nx * hw, a[1] - ny * hw]], true);
    c.lineJoin = 'round'; c.fillStyle = fill; c.fill(); c.strokeStyle = edge; c.lineWidth = 1.4; c.stroke();
  }
  function disc(c, x, y, r, fill, edge, width) {
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = width || 1.5; c.stroke(); }
  }
  // Curved arrow showing the way the field turns.
  function sweep(c, x, y, r, clockwise, from, to) {
    var pts = [], n = 24, i, a;
    for (i = 0; i <= n; i++) { a = (from + (to - from) * (clockwise ? i : n - i) / n) * RAD; pts.push([x + r * Math.sin(a), y - r * Math.cos(a)]); }
    stroke(c, pts.slice(0, n), FIELD, 2.5);
    arrow(c, pts[n - 5], pts[n], FIELD, FIELD, 3.4);
  }

  // ---------- 2D: three waves and the tip-to-tail sum ----------
  function drawWaves(c, x, y, w, h, s) {
    var left = x + 30, right = x + w - 10, top = y + 34, bottom = y + h - 24, mid = (top + bottom) / 2, amp = (bottom - top) / 2 - 4, k, i;
    function px(deg) { return left + (right - left) * deg / 360; }
    c.fillStyle = '#ffffff'; c.fillRect(x, y, w, h); c.strokeStyle = '#c2cdd2'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    for (i = 0; i <= 12; i++) stroke(c, [[px(i * 30), top], [px(i * 30), bottom]], i % 3 ? '#edf2f4' : '#d3dde1', 1);
    stroke(c, [[left, mid], [right, mid]], SOFT, 1.4);
    label(c, '+', left - 11, mid - amp, { size: 14 }); label(c, '0', left - 11, mid, { size: 12 }); label(c, '−', left - 11, mid + amp, { size: 14 });
    for (k = 0; k < 3; k++) {
      var pts = [];
      for (i = 0; i <= 90; i++) pts.push([px(i * 4), mid - amp * wave(k, i * 4)]);
      cased(c, pts, SUPPLY[k], 2.6);
      // Legend in peak order, each at its own peak.
      label(c, SUPPLY[k].name, px(90 + 120 * k), y + 20, { size: 13, bold: true, colour: SUPPLY[k].edge });
      stroke(c, [[px(90 + 120 * k), y + 28], [px(90 + 120 * k), mid - amp]], SUPPLY[k].edge, 1.2, [3, 3]);
    }
    var cur = px(s.phase);
    stroke(c, [[cur, top - 4], [cur, bottom]], '#a94b12', 2.4);
    for (k = 0; k < 3; k++) disc(c, cur, mid - amp * wave(k, s.phase), 5, SUPPLY[k].fill, SUPPLY[k].edge, 2);
    [0, 90, 180, 270, 360].forEach(function (deg) {
      label(c, deg + '°', px(deg), y + h - 12, { size: 11, colour: SOFT, align: deg === 360 ? 'right' : 'center' });
    });
  }

  function drawSum(c, x, y, w, h, s, d) {
    var cx = x + w / 2, foot = 20, r = Math.min(w / 2 - 26, (h - foot) / 2 - 18), cy = y + (h - foot) / 2, unit = r * 0.74 / 1.5, i;
    var ring = Math.max(8, r * 0.13), end = [cx + d.x * unit, cy - d.y * unit];
    var steel = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    steel.addColorStop(0, '#dfe7ea'); steel.addColorStop(1, '#8c9ca4');
    disc(c, cx, cy, r, steel, '#5f7079', 1.5); disc(c, cx, cy, r - ring, '#ffffff', '#5f7079', 1.5);
    // Fixed winding axes.
    d.parts.forEach(function (p) {
      var out = vector(r - ring, p.at), tag = vector(r - ring / 2, p.at), far = vector(r + 13, p.at);
      stroke(c, [[cx - out[0], cy + out[1]], [cx + out[0], cy - out[1]]], '#c2cdd2', 1.2, [4, 4]);
      [1, -1].forEach(function (side) { disc(c, cx + side * tag[0], cy - side * tag[1], ring * 0.62, SUPPLY[p.feed].fill, SUPPLY[p.feed].edge, 2); });
      label(c, p.name, cx + far[0], cy - far[1], { size: 14, bold: true });
    });
    // Circle that the tip of the total arrow follows.
    c.save(); c.setLineDash([3, 5]); disc(c, cx, cy, 1.5 * unit, null, FIELD, 1.2); c.restore();
    for (i = 3; i >= 1; i--) {
      var old = vector(1.5 * unit, d.bearing + (d.swapped ? 30 : -30) * i);
      c.globalAlpha = 0.30 - i * 0.07; arrow(c, [cx, cy], [cx + old[0], cy - old[1]], FIELD, FIELD, 5); c.globalAlpha = 1;
    }
    arrow(c, [cx, cy], end, FIELD, '#06404e', Math.max(6, r * 0.075));
    var tail = [cx, cy];
    d.parts.forEach(function (p) {
      var tip = [tail[0] + p.field[0] * unit, tail[1] - p.field[1] * unit];
      arrow(c, tail, tip, SUPPLY[p.feed].fill, SUPPLY[p.feed].edge, Math.max(3.4, r * 0.036));
      tail = tip;
    });
    disc(c, cx, cy, 3.5, INK);
    // Outside the ring, in a gap between two winding labels.
    sweep(c, cx, cy, r + 8, !d.swapped, 35, 85);
    label(c, 'Teal = total, turning ' + d.direction, cx, y + h - 9, { size: 12.5, bold: true, colour: FIELD, max: w - 8 });
  }

  function draw2(c, w, h, s, d) {
    c.save();
    if (w >= 560) {
      var gw = w * 0.55;
      label(c, 'Supply currents', 10, 14, { align: 'left', bold: true, max: gw - 20 });
      label(c, 'Three winding fields, tip to tail', gw + 8 + (w - gw - 8) / 2, 14, { bold: true, max: w - gw - 16 });
      drawWaves(c, 8, 28, gw - 8, h - 36, s);
      drawSum(c, gw + 8, 26, w - gw - 12, h - 30, s, d);
    } else {
      var top = Math.max(112, h * 0.37);
      drawWaves(c, 4, 4, w - 8, top, s);
      drawSum(c, 4, top + 8, w - 8, h - top - 10, s, d);
    }
    c.restore();
  }

  // ---------- 3D: stator with six wound poles ----------
  function shade(rgb, light) { return 'rgb(' + rgb.map(function (v) { return Math.round(Math.max(0, Math.min(255, v * light))); }).join(',') + ')'; }
  var COIL = [[204, 52, 58], [238, 242, 244], [52, 84, 176]];

  function draw3(c, w, h, s, d, g) {
    c.save();
    var strip = h >= 300 ? 74 : 62, sceneH = h - strip, cx = w / 2, cy = sceneH / 2 + 2, R = Math.min((w - 40) / 2.35, (sceneH - 14) / 2.62), DEEP = 0.42;
    var faces = [], i, STEPS = 48;
    function at(p) { var q = g.project(p[0] * R, p[1] * R, p[2] * R); return [cx + q[0], cy + q[1], q[2]]; }
    function polar(r, bearing, z) { return [r * Math.sin(bearing * RAD), -r * Math.cos(bearing * RAD), z]; }
    // across: sideways offset from a pole's centre line.
    function onPole(r, across, z, bearing) { var b = bearing * RAD; return [r * Math.sin(b) + across * Math.cos(b), -r * Math.cos(b) + across * Math.sin(b), z]; }
    function face(pts, fill, edge, nudge) {
      var q = pts.map(at);
      faces.push({ q: q, z: q.reduce(function (t, p) { return t + p[2]; }, 0) / q.length + (nudge || 0) * R, fill: fill, edge: edge });
    }
    c.fillStyle = PALE; c.fillRect(0, 0, w, sceneH);
    var floor = at([0, 1.12, 0]);
    c.save(); c.translate(floor[0], Math.min(floor[1], sceneH - 5)); c.scale(1, 0.13); disc(c, 0, 0, R * 1.02, 'rgba(20,35,43,0.13)'); c.restore();

    // Steel ring: front, back, outside and inside.
    for (i = 0; i < STEPS; i++) {
      var a = i * 360 / STEPS, b = a + 360 / STEPS + 0.4, m = (a + b) / 2, glow = 0.82 + 0.2 * Math.cos((m + 40) * RAD);
      [DEEP, -DEEP].forEach(function (z) { face([polar(0.84, a, z), polar(1.04, a, z), polar(1.04, b, z), polar(0.84, b, z)], shade([176, 190, 197], glow + 0.12)); });
      [-1, 0, 1].forEach(function (slice) {
        var z0 = DEEP * (slice * 2 - 1) / 3, z1 = DEEP * (slice * 2 + 1) / 3;
        face([polar(1.04, a, z0), polar(1.04, b, z0), polar(1.04, b, z1), polar(1.04, a, z1)], shade([138, 154, 163], glow));
        face([polar(0.84, a, z0), polar(0.84, b, z0), polar(0.84, b, z1), polar(0.84, a, z1)], shade([112, 128, 137], 1.55 - glow));
      });
    }
    function box(r0, r1, half, deep, bearing, rgb, edge) {
      function p(r, x, z) { return onPole(r, x, z, bearing); }
      [deep, -deep].forEach(function (z) { face([p(r0, -half, z), p(r1, -half, z), p(r1, half, z), p(r0, half, z)], shade(rgb, 1), edge, 0.02); });
      [half, -half].forEach(function (x) { face([p(r0, x, -deep), p(r1, x, -deep), p(r1, x, deep), p(r0, x, deep)], shade(rgb, 0.8), edge); });
      [r0, r1].forEach(function (r) { face([p(r, -half, -deep), p(r, half, -deep), p(r, half, deep), p(r, -half, deep)], shade(rgb, 0.9), edge); });
    }
    d.parts.forEach(function (p, k) {
      var live = !d.one || d.one.name === p.name, rgb = COIL[p.feed], level = live ? 0.74 + 0.3 * Math.abs(p.current) : 0.5;
      if (!live) rgb = [190, 200, 205];
      [0, 180].forEach(function (side) {
        var bearing = p.at + side, n;
        box(0.54, 0.86, 0.115, DEEP, bearing, [150, 165, 173], '#61727b');
        for (n = 0; n < 3; n++) box(0.61 + n * 0.077, 0.677 + n * 0.077, 0.2, DEEP + 0.07, bearing, rgb.map(function (v) { return v * level; }), live ? SUPPLY[p.feed].edge : '#7f929b');
      });
    });
    faces.sort(function (p, q) { return p.z - q.z; });
    faces.forEach(function (f) { path(c, f.q, true); c.fillStyle = f.fill; c.fill(); c.strokeStyle = f.edge || f.fill; c.lineWidth = f.edge ? 1 : 0.8; c.lineJoin = 'round'; c.stroke(); });

    // Field arrows sit in the middle of the bore and are drawn over the steel so they never disappear.
    var mid = at([0, 0, 0]), unit = 0.5 / 1.5;
    function tip(v) { return at([v[0] * unit, -v[1] * unit, 0]); }
    if (d.one) {
      var ends = [tip(vector(1, d.one.at)), tip(vector(-1, d.one.at))];
      stroke(c, ends, SUPPLY[d.one.feed].edge, 1.4, [4, 4]);
      // A tiny arrowhead keeps direction visible at low current. Leave zero blank.
      var tipPt = tip(d.one.field), dx = tipPt[0]-mid[0], dy = tipPt[1]-mid[1], len = Math.hypot(dx,dy);
      if (Math.abs(d.one.current) >= 0.005 && len > 1e-6) {
        if (len < 8) tipPt = [mid[0]+8*dx/len,mid[1]+8*dy/len];
        arrow(c, mid, tipPt, SUPPLY[d.one.feed].fill, SUPPLY[d.one.feed].edge, Math.min(Math.max(6, R*0.07),Math.max(2.5,len/3)));
      }
    } else {
      var circle = [];
      for (i = 0; i <= 36; i++) circle.push(tip(vector(1.5, i * 10)));
      stroke(c, circle, FIELD, 1.2, [3, 5]);
      for (i = 2; i >= 1; i--) { c.globalAlpha = 0.1 + 0.08 * (2 - i); arrow(c, mid, tip(vector(1.5, d.bearing + (d.swapped ? 30 : -30) * i)), FIELD, FIELD, 5); c.globalAlpha = 1; }
      arrow(c, mid, tip([d.x, d.y]), FIELD, '#06404e', Math.max(7, R * 0.085));
      d.parts.forEach(function (p) { arrow(c, mid, tip(p.field), SUPPLY[p.feed].fill, SUPPLY[p.feed].edge, Math.max(3.2, R * 0.032)); });
    }
    disc(c, mid[0], mid[1], 3.5, INK);
    d.parts.forEach(function (p) {
      var q = at(polar(1.17, p.at, DEEP)), x = Math.max(12, Math.min(w - 12, q[0])), y = Math.max(11, Math.min(sceneH - 10, q[1]));
      label(c, p.name, x, y, { size: 15, bold: true, back: 'rgba(255,255,255,0.88)' });
    });

    // Terminal strip: the leads cross when they are swapped.
    var top = sceneH, across = Math.min(w * 0.6, 330), x0 = w - across * 0.94;
    c.fillStyle = '#ffffff'; c.fillRect(0, top, w, strip); stroke(c, [[0, top], [w, top]], '#c2cdd2', 1);
    var yA = top + 14, yB = top + strip - 15;
    label(c, 'Supply', 8, yA, { align: 'left', size: 12, colour: SOFT, max: x0 - 38 });
    label(c, 'Winding', 8, yB, { align: 'left', size: 12, colour: SOFT, max: x0 - 38 });
    function post(n) { return x0 + across * 0.37 * n; }
    d.parts.forEach(function (p, n) {
      var a = post(p.feed), b = post(n);
      cased(c, [[a, yA + 11], [a, yA + 16], [b, yB - 16], [b, yB - 11]], SUPPLY[p.feed], 4);
    });
    for (i = 0; i < 3; i++) {
      disc(c, post(i), yA, 11, SUPPLY[i].fill, SUPPLY[i].edge, 2);
      label(c, SUPPLY[i].name, post(i), yA, { size: 11, bold: true, colour: i === 1 ? INK : '#ffffff' });
      disc(c, post(i), yB, 11, '#e6ecee', SOFT, 2);
      label(c, WINDING[i].name, post(i), yB, { size: 12, bold: true });
    }
    c.restore();
  }

  // ---------- words ----------
  function currents(d) { return d.parts.map(function (p) { return p.name + ' ' + num(p.current * 100, 0) + '%'; }).join(', '); }
  function readSum(s, d) {
    return [['Supply angle', num(s.phase, 0) + '°'], ['Currents', currents(d)], ['Total field', num(d.strength) + ' × one peak'], ['Points to', num(d.bearing, 0) + '° from top'], ['Turning', d.direction]];
  }
  function describeSum(s, d) {
    return 'Supply angle ' + num(s.phase, 0) + ' degrees. Winding currents as a share of their peak: ' + currents(d) + '. The three winding fields add to one arrow ' + num(d.strength) + ' times the peak of one winding, pointing ' + num(d.bearing, 0) + ' degrees clockwise from the top. It turns ' + d.direction + ', seen from the front. ' + (d.swapped ? 'L2 and L3 are swapped.' : 'L1, L2 and L3 feed U, V and W in order.');
  }
  function readRig(s, d) {
    if (!d.one) return readSum(s, d);
    return [['Supply angle', num(s.phase, 0) + '°'], ['Winding', d.one.name + ', fed by ' + d.one.supply], ['Current', num(d.one.current * 100, 0) + '% of peak'], ['Its field', Math.abs(d.one.current) < 0.005 ? 'zero now' : d.one.current > 0 ? 'towards ' + d.one.name : 'away from ' + d.one.name], ['Turning', 'no, one winding only pulses']];
  }
  function describeRig(s, d) {
    if (!d.one) return '3D stator with three windings. ' + describeSum(s, d);
    return '3D stator with only winding ' + d.one.name + ' shown working, fed by ' + d.one.supply + '. Supply angle ' + num(s.phase, 0) + ' degrees, current ' + num(d.one.current * 100, 0) + ' percent of peak. Its field grows, shrinks and reverses along one line. It does not turn.';
  }
  // The model always goes back to rest before leads change over.
  function swapLeads(s) { return { leads: s.leads === 'swapped' ? 'normal' : 'swapped', playing: false, phase: 0 }; }

  ECD.lab({
    id: 'em-04',
    outcome: 'The apprentice can explain how three currents 120° apart in three fixed windings add to one magnetic field that rotates, and calculate synchronous speed from frequency and poles.',
    term: 'The stator is the fixed outer part of a motor. Synchronous speed (Ns) is how fast its magnetic field turns, in revolutions per minute (rpm).',
    topic: 'three-phase magnetism',
    mapping: 'Course activity “Phase rhythm team: Build a rotating field as a team”. A look-ahead, with calculations kept light until LESSON-AC-09 and LESSON-MCH-01. Bridge from UEEEL0021 into UEEEL0020, three-phase systems (how three phase is generated; relationship between phase voltages) and UEEEL0024, operating principles (speed of rotation of a rotating magnetic field).',
    notes: [
      { title: 'A look ahead', body: ['This lesson shows where the magnetism from LESSON-EM-01 to LESSON-EM-03 leads. Just watch the three waves and the turning field for now.', 'Sine waves, period and frequency are taught properly in LESSON-AC-01. Three-phase systems come in LESSON-AC-09.'] },
      { title: 'Three currents take turns', body: ['The three windings are fixed in the stator, 120° apart. Their currents are also 120° apart, so L1 peaks, then L2, then L3.', 'Each winding makes a field along its own line only. That field grows, shrinks and reverses. On its own it does not turn.'] },
      { title: 'Added together, the field turns', body: ['Place the three winding fields tip to tail. The arrow from start to finish is the total field. As each current peaks in turn, the total points in a new direction.', 'With balanced currents the total stays the same size, 1.5 times the peak of one winding. In this 2-pole picture it goes around once per cycle.'] },
      { title: 'Reversing the field', body: ['Swap any two of the three supply phases and the currents peak in the opposite order around the stator. The field turns the other way.', 'On a real motor this change is made only with the supply isolated and proved dead, and the motor stopped. This model goes back to rest before the leads swap.'] },
      { title: 'On the job', body: ['A pump or fan that runs backwards after a changeover may have two supply phases swapped. The rotating field explains why.', 'Trade habit: record the original connections before anything is disconnected. This lesson is not an instruction to work on live equipment.'] },
      { title: 'Supply and standards', body: [AU.note, AU.standard, AU.otherStandard].filter(Boolean).concat('The voltage does not set the speed of the field. Frequency and poles do.') }
    ],
    state: { leads: 'normal', show: 'all', poles: 4, hz: HZ },
    controls: [
      { key: 'show', label: 'Show', options: [['u', 'U only'], ['v', 'V only'], ['w', 'W only'], ['all', 'All three']], parts: ['rig'] },
      { label: 'Stop and swap L2 and L3', action: swapLeads, parts: ['teach', 'rig'] },
      { key: 'poles', label: 'Poles', min: 2, max: 12, step: 2, unit: 'poles', parts: ['calc'] },
      { key: 'hz', label: 'Frequency', min: 10, max: 60, step: 5, unit: 'Hz', parts: ['calc'] }
    ],
    model: model, speed: 45, step: 30,
    teach: {
      lead: 'Three supply currents, and the three winding fields they make, added into one arrow.',
      caption: 'The copper line is the present moment. Coloured arrows are the three winding fields, tip to tail. Teal is their total. 2-pole stator seen from the front, slowed down, not to scale.',
      hint: 'Step moves 30° at a time. Watch the teal arrow turn by the same amount.',
      draw: draw2, read: readSum, describe: describeSum
    },
    rig: {
      title: 'Phase rhythm team',
      studio: { make: 'createStator' },
      lead: 'Look at one winding at a time, then let all three work together.',
      caption: 'Each winding sits on two opposite poles. Its colour shows which supply phase feeds it. The arrows are drawn over the steel so they stay in view. Directions are as seen from the front. 2-pole field, not to scale.',
      hint: 'Try U, V and W alone, then All three. Then swap two leads at rest and step again. Turning the picture to see the back makes the field appear to turn the other way.',
      draw: draw3, read: readRig, describe: describeRig
    },
    calc: {
      title: 'Calculate synchronous speed',
      intro: 'A stator is supplied at 50 Hz. Find the speed of its rotating field with 2, 4 and 6 poles.',
      basis: 'Illustrative example only. It does not use values from a standard.',
      steps: [
        { title: 'Write down what you know', math: 'f = 50 Hz,  p = 2, 4 or 6 poles', say: 'f is the supply frequency. p is the number of magnetic poles, not pairs of poles.' },
        { title: 'Choose the formula', math: 'Ns = 120 × f ÷ p', say: 'Ns is synchronous speed in rpm. The 120 comes from 60 seconds in a minute and 2 poles in a pair. It is not the 120° between phases.' },
        { title: 'Work out 2 poles', math: 'Ns = 120 × 50 ÷ 2 = 3000 rpm', say: 'The field goes around once per cycle.' },
        { title: 'Work out 4 poles', math: 'Ns = 120 × 50 ÷ 4 = 1500 rpm', say: 'Twice the poles gives half the speed.' },
        { title: 'Work out 6 poles', math: 'Ns = 120 × 50 ÷ 6 = 1000 rpm', say: 'So 2, 4 and 6 poles give 3000, 1500 and 1000 rpm. Swapping any two supply phases reverses the direction. It does not change the speed.', answer: true }
      ],
      sum: function (s, d) { return 'Ns = 120 × ' + s.hz + ' ÷ ' + s.poles + ' = ' + num(d.ns, 1) + ' rpm'; },
      status: function (s, d) { return 'With ' + s.poles + ' poles at ' + s.hz + ' Hz the field turns at ' + num(d.ns, 1) + ' rpm. It makes ' + (s.poles === 2 ? 'one full turn' : 'one turn every ' + s.poles / 2 + ' cycles') + '. Australian supply is ' + HZ + ' Hz.'; }
    },
    check: [
      {
        prompt: 'The stator windings are fixed. Why does the magnetic field still rotate?',
        options: [['steel', 'The stator steel slowly turns inside the frame'], ['peaks', 'The three currents peak one after another, 120° apart, so the combined field keeps pointing in a new direction'], ['same', 'All three currents peak at the same moment and push the field around']],
        answer: 'peaks',
        right: 'Correct. The three phase currents peak one after another, 120° apart. The combined magnetic field points in a new direction as each phase peaks, and sweeps around the stator.',
        wrong: { steel: 'Not quite. The stator and its windings stay still. The three currents peak one after another, 120° apart, so the direction of the combined field moves around.', same: 'Not quite. If all three peaked together in windings 120° apart, their fields would cancel. They peak one after another, 120° apart, so the combined field sweeps around.' }
      },
      {
        prompt: 'What reverses the direction of the rotating field?',
        options: [['two', 'Swapping any two of the three supply phases'], ['three', 'Moving all three supply phases along one place, in the same order'], ['volts', 'Lowering the supply voltage']],
        answer: 'two',
        right: 'Correct. Swapping any two of the three supply phases reverses the order of the peaks around the stator, so the field turns the other way.',
        wrong: { three: 'Not quite. Moving all three along keeps the same order, so the direction stays the same. Swap any two of the three supply phases.', volts: 'Not quite. Voltage changes the strength of the field, not its direction. Swap any two of the three supply phases.' }
      },
      {
        prompt: 'Find the synchronous speed (Ns) of an 8-pole stator at 50 Hz.',
        fields: [{ label: 'Synchronous speed', value: 750, unit: 'rpm', aliases: ['r/min', 'rev/min', 'revs per minute', 'revolutions per minute'] }],
        right: 'Correct. Ns = 120 × 50 ÷ 8 = 750 rpm.',
        wrong: 'Not quite. Use Ns = 120 × f ÷ p. Multiply 120 by the frequency, then divide by the number of poles.'
      }
    ]
  });
})();
