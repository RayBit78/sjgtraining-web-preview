/* LESSON-AC-05 · Parallel and series-parallel RLC circuits.
   One model feeds both pictures and the worked calculation. Ideal parts on the supply in shell/course.js.
   Lead is in degrees: + means the current leads the voltage. Arrow lengths are RMS amps. */
(function () {
  'use strict';
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js
  var NOMINAL = AU.phaseVolts, SITE = AU.sitePhaseVolts, RAD = Math.PI / 180, TAU = Math.PI * 2, FACE = 'px system-ui, -apple-system, "Segoe UI", sans-serif';
  var INK = '#14232b', SOFT = '#4c5d66', LINE = '#c2cdd2', VOLT = '#5a3a9c';
  // Currents stay copper. Each branch has its own shade and always its own label.
  var TINT = { R: '#a94b12', L: '#6d2f0c', C: '#b8561a' };
  function onSite(s) { return s.supply === 'site'; }
  function isMixed(s) { return s.circuit === 'pair' || s.circuit === 'whole'; }
  function live(s) { return onSite(s) ? 'Site example supply ' + SITE + ' V, not the ' + NOMINAL + ' V nominal supply. ' : 'Live supply ' + NOMINAL + ' V. The worked example uses 240 V. '; }
  var STATE_KEY = { R: 'inR', L: 'inL', C: 'inC' };
  var hits = []; // where each branch was last drawn, so a tap can find it

  // ---------- numbers ----------
  function num(v, places) {
    var t = v.toFixed(places === undefined ? 2 : places);
    if (t.indexOf('.') >= 0) t = t.replace(/0+$/, '').replace(/\.$/, '');
    return t === '-0' ? '0' : t;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function timing(net, across) {
    // net: + is inductive. across: the in-phase part.
    var size = Math.hypot(net, across), none = size < 1e-9, flat = Math.abs(net) < 1e-9;
    var angle = none || flat ? 0 : Math.atan2(Math.abs(net), across) / RAD;
    return { size: none ? 0 : size, angle: angle, lead: net > 0 ? -angle : angle, word: none ? 'none' : flat ? 'in phase' : net > 0 ? 'lagging' : 'leading' };
  }
  function parallel(volts, r, xl, xc, inR, inL, inC) {
    var a = { R: inR ? volts / r : 0, L: inL ? volts / xl : 0, C: inC ? volts / xc : 0 };
    var t = timing(a.L - a.C, a.R);
    return { R: a.R, L: a.L, C: a.C, net: a.L - a.C, total: t.size, angle: t.angle, lead: t.lead, word: t.word };
  }
  // Series branch R1 + XL1 feeding R2 beside XC2, worked with resistance and reactance triangles only.
  function mixed(volts, r1, x1, r2, xc2) {
    var zp = r2 * xc2 / Math.hypot(r2, xc2), rp = zp * zp / r2, xp = zp * zp / xc2, rt = r1 + rp, x = x1 - xp, t = timing(x, rt), amps = volts / t.size;
    return { zp: zp, rp: rp, xp: xp, rt: rt, x: x, z: t.size, angle: t.angle, word: t.word, amps: amps, vp: amps * zp, ir: amps * zp / r2, ic: amps * zp / xc2 };
  }
  // The same circuit as moving currents. The pair voltage trails the supply current, IR2 follows that voltage and IC2 is 90° ahead of it.
  function network(s, m, now) {
    var lead = m.word === 'lagging' ? -m.angle : m.angle, vpLead = lead - Math.atan2(m.xp, m.rp) / RAD;
    function part(key, sign, ohms, kind, amps, ahead) { return { key: key, sign: sign, ohms: ohms, kind: kind, amps: amps, lead: ahead, now: now(amps, ahead) }; }
    return {
      lead: lead, vpLead: vpLead, now: now(m.amps, lead),
      parts: [part('R1', 'I', s.serR, 'R', m.amps, lead), part('L1', 'I', s.serX, 'L', m.amps, lead), part('R2', 'IR2', s.pairR, 'R', m.ir, vpLead), part('C2', 'IC2', s.pairX, 'C', m.ic, vpLead + 90)]
    };
  }
  // The Teach picture is finished at 0°, then draws itself again in four 80° stages and holds.
  function stages(phase) {
    if (phase <= 0 || phase >= 320) return { at: 'done', R: 1, L: 1, C: 1, I: 1 };
    function part(n) { var t = clamp(phase / 80 - n, 0, 1); return t * t * (3 - 2 * t); }
    return { at: ['R', 'L', 'C', 'I'][Math.min(3, Math.ceil(phase / 80) - 1)], R: part(0), L: part(1), C: part(2), I: part(3) };
  }
  function model(s) {
    var on = { R: s.inR === 'in', L: s.inL === 'in', C: s.inC === 'in' }, site = onSite(s), volts = site ? SITE : NOMINAL, m = mixed(volts, s.serR, s.serX, s.pairR, s.pairX);
    var p = parallel(volts, s.ohmsR, s.ohmsL, s.ohmsC, on.R, on.L, on.C), full = parallel(volts, s.ohmsR, s.ohmsL, s.ohmsC, true, true, true);
    function now(amps, lead) { var v = amps * Math.SQRT2 * Math.sin((s.phase + lead) * RAD); return Math.abs(v) < 1e-6 ? 0 : v; }
    var branches = [
      { key: 'R', name: 'Resistor', sign: 'IR', ohms: s.ohmsR, lead: 0 },
      { key: 'L', name: 'Inductor', sign: 'IL', ohms: s.ohmsL, lead: -90 },
      { key: 'C', name: 'Capacitor', sign: 'IC', ohms: s.ohmsC, lead: 90 }
    ].map(function (b) { b.on = on[b.key]; b.amps = p[b.key]; b.now = now(b.amps, b.lead); return b; });
    var change = p.total - full.total, all = on.R && on.L && on.C;
    var compare = all ? 'All three are in' : Math.abs(change) < 0.005 ? 'Same amps' + (p.word === full.word ? '' : ', but now ' + p.word) : num(Math.abs(change)) + ' A ' + (change > 0 ? 'more' : 'less');
    return {
      scene: isMixed(s) ? 'mixed' : 'parallel', focus: s.circuit, flagged: site, source: (site ? 'Site example: ' + volts + ' V, ' + AU.hertz + ' Hz' : volts + ' V, ' + AU.hertz + ' Hz supply'),
      network: network(s, m, now), supplyVolts: volts, supplyHz: AU.hertz, branches: branches, net: p.net, total: p.total, angle: p.angle, lead: p.lead, word: p.word, full: full, all: all, any: on.R || on.L || on.C, compare: compare,
      now: branches[0].now + branches[1].now + branches[2].now, grow: stages(s.phase), mixed: m
    };
  }

  // ---------- words ----------
  function when(d) { return d.word === 'none' ? 'no supply current' : d.word === 'in phase' ? 'in phase with voltage' : d.word + ' ' + num(d.angle, 1) + '°'; }
  function amps(b) { return b.on ? num(b.amps) + ' A' : 'Out, 0 A'; }
  function rows(d) { return d.branches.map(function (b) { return [b.name + ' ' + b.sign, amps(b)]; }).concat([['Supply current I', num(d.total) + ' A'], ['Timing', when(d)]]); }
  function supplyWords(d) { return d.supplyVolts + ' V' + (d.flagged ? ', site example' : ''); }
  // Series-parallel, in the order the whiteboard works it: the pair first, then the whole circuit.
  function mixedRows(d) {
    var m = d.mixed, pairAmps = num(m.ir) + ' A, ' + num(m.ic) + ' A';
    if (d.focus === 'pair') return [['Supply', supplyWords(d)], ['Pair impedance Zp', num(m.zp) + ' Ω'], ['Across, Rp', num(m.rp) + ' Ω'], ['Down, Xp', num(m.xp) + ' Ω'], ['Pair voltage Vp', num(m.vp, 1) + ' V'], ['IR2, IC2', pairAmps]];
    return [['Total R, total X', num(m.rt) + ' Ω, ' + num(Math.abs(m.x)) + ' Ω'], ['Impedance Z', num(m.z) + ' Ω'], ['Supply current I', num(m.amps) + ' A on ' + supplyWords(d)], ['Timing', when(m)], ['Pair voltage Vp', num(m.vp, 1) + ' V'], ['IR2, IC2', pairAmps]];
  }
  function describeMixed(s, d) {
    var m = d.mixed;
    return 'Series-parallel circuit on ' + supplyWords(d) + '. R1 of ' + s.serR + ' ohms and XL1 of ' + s.serX + ' ohms are in series and feed R2 of ' + s.pairR + ' ohms beside XC2 of ' + s.pairX + ' ohms. The pair works as one impedance Zp of ' + num(m.zp) + ' ohms, split into Rp ' + num(m.rp) + ' ohms and Xp ' + num(m.xp) + ' ohms, capacitive. ' +
      (d.focus === 'pair' ? '' : 'Total resistance is ' + num(m.rt) + ' ohms, total reactance is ' + num(Math.abs(m.x)) + ' ohms and Z is ' + num(m.z) + ' ohms. ') +
      'Supply current is ' + num(m.amps) + ' amps, ' + when(m).replace('°', ' degrees') + '. The pair has ' + num(m.vp, 1) + ' volts across it, giving ' + num(m.ir) + ' amps in R2 and ' + num(m.ic) + ' amps in XC2.';
  }
  function readTeach(s, d) { return isMixed(s) ? mixedRows(d) : [['Every branch', supplyWords(d)]].concat(rows(d)); }
  function readRig(s, d) { return isMixed(s) ? mixedRows(d) : rows(d).concat([['Against all three in', d.compare]]); }
  var STAGE = {
    R: 'IR lies along the voltage line', L: 'Add IL, pointing down (90° behind)', C: 'Add IC, pointing up (90° ahead)',
    I: 'Join start to finish: supply current', done: 'Current triangle, tip to tail'
  };
  // Never announce an arrow that is not there.
  function stageText(d) {
    var at = d.grow.at, b = d.branches.filter(function (q) { return q.key === at; })[0];
    if (!d.any) return 'Nothing is connected';
    if (b && !b.on) return b.sign + ' is zero: that branch is out';
    if (d.word === 'none' && !b) return 'IL and IC cancel completely';
    return STAGE[at];
  }
  function facts(d) {
    var list = d.branches.map(function (b) { return b.name + (b.on ? ' ' + num(b.amps) + ' amps' : ' branch is out'); }).join(', ');
    var end = !d.any ? 'No branch is connected, so there is no supply current.' : d.word === 'none' ? 'The inductor and capacitor currents cancel completely, so there is no supply current. The two branch currents still flow.' :
      'Supply current ' + num(d.total) + ' amps, ' + when(d).replace('°', ' degrees') + '.';
    return list + '. ' + end;
  }
  function describeTeach(s, d) { return isMixed(s) ? describeMixed(s, d) : 'Three parallel branches on ' + d.supplyVolts + ' volts' + (d.flagged ? ', site example' : '') + '. ' + facts(d) + ' Drawing stage: ' + stageText(d).replace(/°/g, ' degrees') + '.'; }
  function way(v) { return Math.abs(v) < 0.02 ? 'zero' : v > 0 ? 'towards neutral' : 'towards active'; }
  function describeRig(s, d) {
    if (isMixed(s)) return '3D circuit board. ' + describeMixed(s, d);
    var live = d.branches.filter(function (b) { return b.on; }).map(function (b) { return b.name.toLowerCase() + ' ' + way(b.now); });
    return '3D circuit board with three branch positions on ' + d.supplyVolts + ' volts' + (d.flagged ? ', site example' : '') + '. ' + facts(d) + ' Compared with all three branches: ' + d.compare + '.' + (live.length ? ' Current direction at ' + num(s.phase, 0) + ' degrees: ' + live.join(', ') + '.' : '');
  }

  // ---------- drawing helpers ----------
  function trail(c, pts, closed) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    if (closed) c.closePath();
  }
  function poly(c, pts, colour, wide, dash) {
    c.save(); trail(c, pts); c.lineCap = c.lineJoin = 'round'; c.setLineDash(dash || []); c.strokeStyle = colour; c.lineWidth = wide; c.stroke(); c.restore();
  }
  function fill(c, pts, colour, edge) {
    trail(c, pts, true); c.fillStyle = colour; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1; c.stroke(); }
  }
  function disc(c, x, y, r, colour, edge, wide) {
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = colour; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = wide || 1.5; c.stroke(); }
  }
  function arrow(c, x1, y1, x2, y2, colour, wide, cased) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 1.5) return;
    var ux = dx / len, uy = dy / len, hd = Math.min(5 + wide * 2.1, len * 0.62), hw = hd * 0.5, bx = x2 - ux * hd, by = y2 - uy * hd;
    var head = [[x2, y2], [bx - uy * hw, by + ux * hw], [bx + uy * hw, by - ux * hw]], shaft = [[x1, y1], [bx + ux * hd * 0.2, by + uy * hd * 0.2]];
    if (cased) { poly(c, shaft, '#fff', wide + 3.5); poly(c, head.concat([head[0]]), '#fff', 3.5); }
    poly(c, shaft, colour, wide); fill(c, head, colour);
  }
  // o: size, align, bold, max (shrinks to fit), plain (no white edge)
  function text(c, words, x, y, colour, o) {
    var size = o.size || 13;
    function font() { c.font = (o.bold ? '700 ' : '600 ') + size + FACE; }
    font();
    while (o.max && size > 9.5 && c.measureText(words).width > o.max) { size -= 0.5; font(); }
    c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
    if (!o.plain) { c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,0.92)'; c.strokeText(words, x, y); }
    c.fillStyle = colour; c.fillText(words, x, y);
  }
  function panel(c, x, y, w, h) { c.fillStyle = '#fff'; c.fillRect(x, y, w, h); c.strokeStyle = LINE; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }

  // ---------- 2D: circuit with a phasor growing from each branch ----------
  function symbol(c, key, x, y, half, colour) {
    var i, pts;
    if (key === 'R') { c.fillStyle = '#fff'; c.fillRect(x - 7, y - half, 14, half * 2); c.strokeStyle = colour; c.lineWidth = 2.4; c.strokeRect(x - 7, y - half, 14, half * 2); return; }
    if (key === 'L') {
      pts = [];
      for (i = 0; i <= 48; i++) pts.push([x + 9 * Math.abs(Math.sin(i / 48 * Math.PI * 4)), y - half + half * 2 * i / 48]);
      poly(c, pts, colour, 2.6); return;
    }
    poly(c, [[x, y - half], [x, y - 4]], colour, 2.2); poly(c, [[x, y + 4], [x, y + half]], colour, 2.2);
    poly(c, [[x - 11, y - 4], [x + 11, y - 4]], colour, 3); poly(c, [[x - 11, y + 4], [x + 11, y + 4]], colour, 3);
  }
  function circuit(c, x, y, w, h, d) {
    var top = y + 24, foot = y + h - 25, mid = (top + foot) / 2, left = x + 20, each = (w - 46) / 3, start = x + 42, half = Math.min(28, (foot - top) * 0.3);
    var most = Math.max(d.full.R, d.full.L, d.full.C), k = Math.min(each * 0.44, (foot - top) * 0.72, 120) / most;
    function wire(n) { return start + each * n + 13; }
    panel(c, x, y, w, h);
    text(c, (d.flagged ? 'Site example: ' : '') + d.supplyVolts + ' V across every branch', x + w / 2, y + 11, VOLT, { size: 12.5, bold: true, max: w - 12, plain: true });
    poly(c, [[left, mid - 13], [left, top], [wire(2), top]], INK, 2.2);
    poly(c, [[left, mid + 13], [left, foot], [wire(2), foot]], INK, 2.2);
    disc(c, left, mid, 13, '#fff', INK, 2);
    var sine = [], i;
    for (i = 0; i <= 16; i++) sine.push([left - 8 + i, mid - 5 * Math.sin(i / 16 * TAU)]);
    poly(c, sine, VOLT, 2);
    d.branches.forEach(function (b, n) {
      var bx = wire(n), ax = bx + 14 + (each - 30) / 2, colour = b.on ? TINT[b.key] : '#87979f', len = b.amps * k * d.grow[b.key], full = b.amps * k;
      if (b.on) {
        poly(c, [[bx, top], [bx, mid - half]], INK, 2.2); poly(c, [[bx, mid + half], [bx, foot]], INK, 2.2);
        disc(c, bx, top, 3, INK); disc(c, bx, foot, 3, INK);
        symbol(c, b.key, bx, mid, half, INK);
        // Finished length stays as a pale line while the arrow grows.
        c.save(); c.globalAlpha = 0.28;
        if (b.key === 'R') poly(c, [[ax - full / 2, mid], [ax + full / 2, mid]], colour, 3);
        else poly(c, [[ax, mid - full / 2], [ax, mid + full / 2]], colour, 3);
        c.restore();
        if (b.key === 'R') arrow(c, ax - full / 2, mid, ax - full / 2 + len, mid, colour, 3.2);
        else if (b.key === 'L') arrow(c, ax, mid - full / 2, ax, mid - full / 2 + len, colour, 3.2);
        else arrow(c, ax, mid + full / 2, ax, mid + full / 2 - len, colour, 3.2);
      } else {
        poly(c, [[bx, top], [bx, top + 9]], '#87979f', 2); poly(c, [[bx, foot], [bx, foot - 9]], '#87979f', 2);
        c.save(); c.globalAlpha = 0.35; symbol(c, b.key, bx, mid, half * 0.8, '#87979f'); c.restore();
      }
      text(c, b.sign + (b.on ? ' ' + num(b.amps) + ' A' : ' out'), start + each * (n + 0.5) - 2, y + h - 11, b.on ? colour : SOFT, { size: 13, bold: true, max: each - 3, plain: true });
    });
  }

  function triangle(c, x, y, w, h, d) {
    var R = d.branches[0], L = d.branches[1], C = d.branches[2], gr = d.grow, top = y + 62, foot = y + h - 40, low = Math.min(0, d.net), high = Math.max(L.amps, 0), GAP = 14, side = 72;
    panel(c, x, y, w, h);
    text(c, stageText(d), x + w / 2, y + 12, INK, { size: 13, bold: true, max: w - 12, plain: true });
    var result = !d.any ? 'Every branch is out. No current.' : d.word === 'none' ? 'IL and IC cancel. No supply current.' :
      'I = √(' + num(R.amps) + '² + ' + num(Math.abs(d.net)) + '²) = ' + num(d.total) + ' A, ' + (d.word === 'in phase' ? 'in phase' : when(d));
    text(c, result, x + w / 2, y + h - 12, INK, { size: 13, bold: true, max: w - 12, plain: true });
    if (!d.any) { text(c, 'Reconnect a branch to draw it', x + w / 2, (top + foot) / 2, SOFT, { size: 13, max: w - 16, plain: true }); return; }

    var scale = Math.min(R.amps ? (w - 38 - GAP * 2 - side) / R.amps : 1e9, high - low > 0 ? (foot - top) / (high - low) : 1e9);
    var wide = R.amps * scale, ox = Math.max(x + 36, x + (w - wide - GAP * 2 - side) / 2), used = (high - low) * scale, oy = top + (foot - top - used) / 2 - low * scale, tip = ox + wide;
    function Y(a) { return oy + a * scale; }
    // Grid, only where there is room to say what a square is worth.
    if (w >= 400) {
      var each = [0.5, 1, 2, 5].filter(function (n) { return n * scale >= 24; })[0] || 10, q;
      c.save(); c.beginPath(); c.rect(x + 6, top - 12, w - 12, foot - top + 24); c.clip();
      for (q = -30; q <= 30; q++) { poly(c, [[ox + q * each * scale, top - 12], [ox + q * each * scale, foot + 12]], '#e8eef0', 1); poly(c, [[x + 6, Y(q * each)], [x + w - 6, Y(q * each)]], '#e8eef0', 1); }
      c.restore();
      text(c, '1 square = ' + each + ' A', x + w - 10, y + 32, SOFT, { size: 12, align: 'right', plain: true });
    }
    // Voltage is the reference direction for every branch.
    var vEnd = ox + Math.min(74, w * 0.27);
    arrow(c, ox, y + 32, vEnd, y + 32, VOLT, 2.6);
    text(c, 'Voltage V', vEnd + 7, y + 32, VOLT, { size: 12, bold: true, align: 'left', plain: true });
    poly(c, [[ox, y + 38], [ox, oy]], '#b9a9d8', 1, [2, 4]);

    // Labels down the right side. Each points to the part of its arrow that nothing covers.
    var list = [], short = wide < 66;
    if (L.on) list.push({ b: L, x: tip, y: Y(d.net > 0 ? d.net / 2 : L.amps / 2) });
    if (C.on) list.push({ b: C, x: tip + GAP, y: Y(d.net > 0 ? (d.net + L.amps) / 2 : d.net + (0 - d.net) / 2 - (d.net === 0 ? -L.amps * 0.8 : 0)) });
    if (R.on && short) list.push({ b: R, x: tip, y: oy });
    list.sort(function (a, b) { return a.y - b.y; });
    list.forEach(function (q, i) { q.at = Math.max(q.y, i ? list[i - 1].at + 17 : top - 4); });
    for (var i = list.length - 1, lim = foot + 6; i >= 0; i--) { list[i].at = Math.min(list[i].at, lim); lim = list[i].at - 17; }
    var labelX = tip + GAP * 2;
    list.forEach(function (q) { poly(c, [[q.x + 2, q.y], [labelX - 2, q.at]], '#9aa9b0', 1); });

    // Pale finished picture first, then the arrows as they grow.
    var end = [tip, Y(d.net)], solo = !R.on, back = solo ? -12 : 0;
    if (gr.at !== 'done') {
      c.save(); c.globalAlpha = 0.22;
      poly(c, [[ox, oy], [tip, oy], [tip, Y(L.amps)]], TINT.R, 2);
      poly(c, [[tip + GAP, Y(L.amps)], [tip + GAP, Y(d.net)]], TINT.C, 2);
      poly(c, [[ox + back, oy], [end[0] + back, end[1]]], INK, 3); c.restore();
    }
    arrow(c, ox + back, oy, ox + back + wide * gr.I, oy + d.net * scale * gr.I, INK, 5.5);
    if (R.on) arrow(c, ox, oy, ox + wide * gr.R, oy, TINT.R, 3);
    if (L.on) arrow(c, tip, oy, tip, Y(L.amps * gr.L), TINT.L, 3.4);
    if (C.on && gr.C > 0) {
      poly(c, [[tip, Y(L.amps)], [tip + GAP, Y(L.amps)]], TINT.C, 1.4, [3, 3]);
      arrow(c, tip + GAP, Y(L.amps), tip + GAP, Y(L.amps - C.amps * gr.C), TINT.C, 3.4);
      if (gr.C === 1) poly(c, [[tip + back, end[1]], [tip + GAP, end[1]]], TINT.C, 1.4, [3, 3]);
    }
    disc(c, ox, oy, 3.5, INK);
    var down = d.net >= 0 ? 1 : -1, tall = Math.abs(d.net) * scale;
    list.forEach(function (q) { text(c, q.b.sign + ' ' + num(q.b.amps) + ' A', labelX, q.at, TINT[q.b.key], { size: 13, bold: true, align: 'left', max: x + w - labelX - 3 }); });
    if (R.on && !short) text(c, 'IR ' + num(R.amps) + ' A', ox + wide / 2, oy - 13 * down, TINT.R, { size: 13, bold: true, max: wide });
    if (gr.I > 0 && d.total) {
      var len = Math.hypot(wide, tall), px = ox + back + wide * 0.5, py = oy + down * tall * 0.5;
      text(c, 'I', px - 14 * (solo ? 1 : tall / len), py + 14 * (solo ? 0 : down * wide / len), INK, { size: 16, bold: true });
      if (R.on && tall > 1) {
        var r = Math.min(34, wide * 0.32), bend = [], turn = d.angle * RAD, half = turn / 2;
        for (i = 0; i <= 12; i++) bend.push([ox + r * Math.cos(turn * i / 12), oy + down * r * Math.sin(turn * i / 12)]);
        poly(c, bend, INK, 1.4);
        if (d.angle >= 24 && wide > 80) text(c, 'φ', ox + (r + 10) * Math.cos(half), oy + down * (r + 10) * Math.sin(half), INK, { size: 13, bold: true });
      }
      if (L.on && C.on && wide > 120 && tall > 34) text(c, 'IL − IC', tip - 8, oy + down * tall * 0.36, SOFT, { size: 12, align: 'right' });
    }
  }
  // ---------- 2D: series-parallel. The circuit, then the ohms tip to tail. Capacitor ohms point down, inductor ohms point up ----------
  function lying(c, key, x, y, half, colour) { c.save(); c.translate(x, y); c.rotate(-Math.PI / 2); symbol(c, key, 0, 0, half, colour); c.restore(); }
  function mixedCircuit(c, x, y, w, h, s, d) {
    var m = d.mixed, top = y + 48, foot = y + h - 28, mid = (top + foot) / 2, sx = x + 22, x1 = x + w * 0.24, x2 = x + w * 0.45, xa = x + w * 0.66, xb = x + w * 0.88, lie = Math.min(20, w * 0.055), half = Math.min(26, (foot - top) * 0.28), each = w * 0.2;
    panel(c, x, y, w, h);
    text(c, d.source, x + w / 2, y + 12, VOLT, { size: 12.5, bold: true, max: w - 12, plain: true });
    if (d.focus === 'pair') { c.fillStyle = '#ffe9e1'; c.fillRect(xa - w * 0.085, top - 12, xb - xa + w * 0.17, foot - top + 22); c.strokeStyle = '#c23a22'; c.lineWidth = 2; c.strokeRect(xa - w * 0.085, top - 12, xb - xa + w * 0.17, foot - top + 22); }
    poly(c, [[sx, mid - 13], [sx, top], [x1 - lie, top]], INK, 2.2); poly(c, [[x1 + lie, top], [x2 - lie, top]], INK, 2.2); poly(c, [[x2 + lie, top], [xb, top], [xb, mid - half]], INK, 2.2);
    poly(c, [[sx, mid + 13], [sx, foot], [xb, foot], [xb, mid + half]], INK, 2.2); poly(c, [[xa, top], [xa, mid - half]], INK, 2.2); poly(c, [[xa, mid + half], [xa, foot]], INK, 2.2);
    disc(c, sx, mid, 13, '#fff', INK, 2); text(c, '~', sx, mid, VOLT, { size: 20, bold: true, plain: true });
    lying(c, 'R', x1, top, lie, TINT.R); lying(c, 'L', x2, top, lie, TINT.L); symbol(c, 'R', xa, mid, half, TINT.R); symbol(c, 'C', xb, mid, half, TINT.C);
    text(c, 'R1 ' + s.serR + ' Ω', x1, top - 18, TINT.R, { size: 12, bold: true, max: each }); text(c, 'XL1 ' + s.serX + ' Ω', x2, top - 18, TINT.L, { size: 12, bold: true, max: each });
    text(c, 'R2 ' + s.pairR + ' Ω', xa - 4, foot + 15, TINT.R, { size: 12, bold: true, max: each }); text(c, 'XC2 ' + s.pairX + ' Ω', xb - 6, foot + 15, TINT.C, { size: 12, bold: true, max: each });
    text(c, 'I ' + num(m.amps) + ' A', (x1 + x2) / 2, mid, INK, { size: 13, bold: true, max: w * 0.3 });
    text(c, num(m.ir) + ' A', xa - 11, mid, TINT.R, { size: 12, bold: true, align: 'right', max: w * 0.13 }); text(c, num(m.ic) + ' A', xb - 13, mid, TINT.C, { size: 12, bold: true, align: 'right', max: w * 0.13 });
  }
  function ohmsChain(c, x, y, w, h, s, d) {
    var m = d.mixed, pair = d.focus === 'pair', r1 = pair ? 0 : s.serR, x1 = pair ? 0 : s.serX, pts = [[0, 0], [r1, 0], [r1, -x1], [r1 + m.rp, -x1], [r1 + m.rp, m.xp - x1]], end = pts[4];
    var low = Math.max(0, end[1]), high = -x1, k = Math.min((w - 124) / end[0], (h - 92) / (low - high)), ox = x + 30, oy = y + 42 + x1 * k, grow = d.grow, parts = [grow.R, grow.R, grow.L, grow.C];
    function at(p) { return [ox + p[0] * k, oy + p[1] * k]; }
    panel(c, x, y, w, h);
    text(c, pair ? 'Turn the pair into one impedance' : 'Add the ohms tip to tail', x + w / 2, y + 12, INK, { size: 13, bold: true, max: w - 12, plain: true });
    pts.slice(1).forEach(function (p, i) { var a = at(pts[i]), b = at(p), g = parts[i], tint = [TINT.R, TINT.L, TINT.R, TINT.C][i]; c.save(); c.globalAlpha = 0.25; poly(c, [a, b], tint, 2.5); c.restore(); arrow(c, a[0], a[1], a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g, tint, 3.2); });
    var z = at(end), top = at(pts[3]);
    arrow(c, ox, oy, ox + (z[0] - ox) * grow.I, oy + (z[1] - oy) * grow.I, INK, 5);
    if (!pair) { text(c, 'R1 ' + r1, ox + r1 * k / 2, oy + (end[1] > 0 ? -11 : 13), TINT.R, { size: 12, bold: true }); text(c, 'XL1 ' + x1, ox + r1 * k - 6, oy - x1 * k - 9, TINT.L, { size: 12, bold: true, align: 'right' }); }
    text(c, 'Rp ' + num(m.rp), (at(pts[2])[0] + top[0]) / 2 + (pair ? 0 : 14), top[1] - 10, TINT.R, { size: 12, bold: true });
    text(c, 'Xp ' + num(m.xp), top[0] + 9, (top[1] + z[1]) / 2, TINT.C, { size: 12, bold: true, align: 'left', max: x + w - top[0] - 12 });
    text(c, pair ? 'Zp' : 'Z', (ox + z[0]) / 2 - 10, (oy + z[1]) / 2 + 15, INK, { size: 15, bold: true });
    text(c, pair ? 'Zp = ' + num(m.zp) + ' Ω: Rp ' + num(m.rp) + ' across, Xp ' + num(m.xp) + ' down' : 'Z = ' + num(m.z) + ' Ω, I = ' + num(m.amps) + ' A, ' + when(m), x + w / 2, y + h - 28, INK, { size: 13, bold: true, max: w - 12, plain: true });
    text(c, pair ? 'Zp = R2 × XC2 ÷ √(R2² + XC2²)' : 'Back to the pair: Vp = ' + num(m.vp, 1) + ' V, IR2 = ' + num(m.ir) + ' A, IC2 = ' + num(m.ic) + ' A', x + w / 2, y + h - 11, SOFT, { size: 12.5, max: w - 12, plain: true });
  }
  function drawMixed(c, w, h, s, d) {
    c.save();
    if (w >= 560) { var a = Math.round(w * 0.5); mixedCircuit(c, 6, 6, a - 9, h - 12, s, d); ohmsChain(c, a + 3, 6, w - a - 9, h - 12, s, d); }
    else { var t = clamp(h * 0.42, 118, 190); mixedCircuit(c, 3, 3, w - 6, t, s, d); ohmsChain(c, 3, t + 8, w - 6, h - t - 11, s, d); }
    c.restore();
  }
  function draw2(c, w, h, s, d) {
    if (isMixed(s)) { drawMixed(c, w, h, s, d); return; }
    c.save();
    if (w >= 560) {
      var a = Math.round(w * 0.44);
      circuit(c, 6, 6, a - 9, h - 12, d); triangle(c, a + 3, 6, w - a - 9, h - 12, d);
    } else {
      var t = clamp(h * 0.33, 100, 170);
      circuit(c, 3, 3, w - 6, t, d); triangle(c, 3, t + 8, w - 6, h - t - 11, d);
    }
    c.restore();
  }

  // ---------- 3D: painter's solids on g.project, with a fixed quarter turn so all branches show ----------
  var YAW = -28 * RAD, COSY = Math.cos(YAW), SINY = Math.sin(YAW);
  function solid(c, g, cx, cy, u) {
    var jobs = [], ghost = 1, zero = g.project(0, 0, 0)[2];
    function spin(x, z) { return [x * COSY + z * SINY, z * COSY - x * SINY]; }
    function P(x, y, z) { var q = spin(x, z), p = g.project(q[0] * u, y * u, q[1] * u); return [cx + p[0], cy + p[1], p[2]]; }
    function lean(n) { var q = spin(n[0], n[2]); return (g.project(q[0] * 40, n[1] * 40, q[1] * 40)[2] - zero) / 40; }
    function job(z, f) { var a = ghost; jobs.push([z, jobs.length, function () { c.globalAlpha = a; f(); c.globalAlpha = 1; }]); }
    function face(pts, n, rgb, edge, nudge) {
      if (lean(n) <= 0) return;
      var q = pts.map(function (p) { return P(p[0], p[1], p[2]); }), z = q.reduce(function (t, p) { return t + p[2]; }, 0) / q.length + (nudge || 0);
      var k = 0.76 - 0.24 * n[1] + 0.16 * Math.max(0, lean(n)), shade = 'rgb(' + rgb.map(function (v) { return Math.round(clamp(v * k, 0, 255)); }).join(',') + ')';
      job(z, function () { fill(c, q, shade, edge || shade); });
    }
    return {
      P: P, job: job, ghost: function (a) { ghost = a; },
      box: function (x0, y0, z0, x1, y1, z1, rgb, edge, nudge) {
        face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], rgb, edge, nudge);
        face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], rgb, edge, nudge);
        face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], rgb, edge, nudge);
        face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], rgb, edge, nudge);
        face([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], rgb, edge, nudge);
      },
      tube: function (axis, x, y, z, r, half, bands) {
        var n = 20, i, last = bands[bands.length - 1][2];
        function at(l, a) { var p = r * Math.cos(a), q = r * Math.sin(a); return axis === 'y' ? [x + p, y + l, z + q] : [x + p, y + q, z + l]; }
        function out(a) { return axis === 'y' ? [Math.cos(a), 0, Math.sin(a)] : [Math.cos(a), Math.sin(a), 0]; }
        bands.forEach(function (b) {
          for (i = 0; i < n; i++) { var a = i / n * TAU, e = (i + 1) / n * TAU; face([at(b[0], a), at(b[1], a), at(b[1], e), at(b[0], e)], out((a + e) / 2), b[2]); }
        });
        [-1, 1].forEach(function (t) {
          var ring = [];
          for (i = 0; i < n; i++) ring.push(at(t * half, i / n * TAU));
          face(ring, axis === 'y' ? [0, t, 0] : [0, 0, t], last, 'rgba(20,35,43,0.4)');
        });
      },
      wire: function (pts, colour, wide) {
        for (var i = 1; i < pts.length; i++) (function (a, b) { job((a[2] + b[2]) / 2 + 1, function () { poly(c, [a, b], colour, wide); }); })(P.apply(null, pts[i - 1]), P.apply(null, pts[i]));
      },
      flush: function () { jobs.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (j) { j[2](); }); jobs = []; }
    };
  }
  // Charge only shuffles back and forth. Its shift trails its own current by a quarter cycle.
  function shuffle(kit, c, pts, size, lead, phase, r) {
    if (size < 0.005) return;
    var lens = [0], i, k;
    for (i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
    var all = lens[lens.length - 1], count = Math.max(1, Math.round(all / 0.3)), gap = all / count, shift = -Math.cos((phase + lead) * RAD) * (0.04 + 0.2 * size / (size + 6));
    for (k = 0; k < count; k++) {
      var t = (((k + 0.5) * gap + shift) % all + all) % all, n = 1;
      while (n < lens.length - 1 && lens[n] < t) n++;
      var f = (t - lens[n - 1]) / (lens[n] - lens[n - 1] || 1), a = pts[n - 1], b = pts[n];
      (function (p) { kit.job(p[2] + 3, function () { disc(c, p[0], p[1], r, '#fff', TINT.R, 1.8); }); })(kit.P(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f));
    }
  }

  var SPOT = { R: -0.45, L: 0.42, C: 1.28 }, HOME = -1.3, BAR = 0.86, RISE = -0.1;
  function instant(c, x, y, w, h, d) {
    panel(c, x, y, w, h);
    var tall = h > 180, each = w / 4, top = y + (tall ? 50 : 24), foot = y + h - (tall ? 66 : 37), mid = (top + foot) / 2;
    var most = Math.max(tall ? Math.max(d.full.R, d.full.L, d.full.C, d.full.total) : 0, d.branches[0].amps, d.branches[1].amps, d.branches[2].amps, d.total, 0.1) * Math.SQRT2, k = (foot - top) / 2 / most;
    text(c, tall ? 'Currents at this instant' : 'This instant. Up = towards neutral', x + w / 2, y + 12, INK, { size: 12.5, bold: true, max: w - 10, plain: true });
    if (tall) text(c, 'Up = towards neutral', x + w / 2, y + 30, SOFT, { size: 12, max: w - 10, plain: true });
    poly(c, [[x + 8, mid], [x + w - 8, mid]], '#87979f', 1.2);
    d.branches.concat([{ key: 'I', sign: 'I', on: true, now: d.now }]).forEach(function (b, n) {
      var bx = x + each * (n + 0.5);
      if (b.on && Math.abs(b.now) * k >= 1.5) arrow(c, bx, mid, bx, mid - b.now * k, TINT[b.key] || INK, (b.key === 'I' ? 5.5 : 4) * (tall ? 1.25 : 0.8));
      else disc(c, bx, mid, 3, b.on ? TINT[b.key] || INK : '#9aa9b0');
      text(c, b.on ? b.sign : b.sign + ' out', bx, foot + 9, b.on ? TINT[b.key] || INK : SOFT, { size: 12.5, bold: true, max: each - 4, plain: true });
    });
    var total = (d.flagged ? 'Site ' + d.supplyVolts + ' V: ' : '') + 'I = ' + num(d.total) + ' A', note = d.word === 'none' ? 'no supply current' : when(d);
    if (tall) { text(c, total, x + w / 2, y + h - 32, INK, { size: 15, bold: true, max: w - 10, plain: true }); text(c, note, x + w / 2, y + h - 13, INK, { size: 13, bold: true, max: w - 10, plain: true }); }
    else text(c, (d.flagged ? '' : 'Supply ') + total + ', ' + note, x + w / 2, y + h - 11, INK, { size: 13, bold: true, max: w - 10, plain: true });
  }

  var END = { R: 0.42, L: 0.4, C: 0.12 }, HIGH = { R: -0.29, L: -0.29, C: -0.05 }; // half length of each part, and the height of its ends
  function body(kit, key, x) {
    var y = HIGH[key], i, bands = [];
    if (key === 'R') kit.tube('z', x, y, 0, 0.17, 0.42, [[-0.42, -0.34, [150, 163, 170]], [-0.34, 0.34, [226, 203, 160]], [0.34, 0.42, [150, 163, 170]]]);
    if (key === 'L') {
      for (i = 0; i < 10; i++) bands.push([-0.34 + i * 0.068, -0.34 + (i + 1) * 0.068, i % 2 ? [150, 78, 36] : [216, 128, 70]]);
      kit.tube('z', x, y, 0, 0.25, 0.34, bands);
      kit.tube('z', x, y, -0.39, 0.13, 0.05, [[-0.05, 0.05, [150, 163, 170]]]); kit.tube('z', x, y, 0.39, 0.13, 0.05, [[-0.05, 0.05, [150, 163, 170]]]);
    }
    if (key === 'C') kit.tube('y', x, -0.36, 0, 0.25, 0.36, [[-0.36, -0.28, [205, 214, 219]], [-0.28, 0.3, [70, 92, 112]], [0.3, 0.36, [205, 214, 219]]]);
  }
  // Series-parallel board: active, R1, XL1, then R2 beside XC2, and back along the neutral bar.
  var PLACE = { R1: -0.8, L1: -0.12, R2: 0.62, C2: 1.32 };
  function drawMixed3(c, w, h, s, d, g) {
    c.save();
    var beside = w >= 600, pw = Math.min(300, w * 0.4), ph = h >= 300 ? 178 : 150, sw = beside ? w - pw - 6 : w, sh = beside ? h : h - ph - 4, head = 40;
    var up = clamp(Math.abs(g.project(0, 100, 0)[1] - g.project(0, 0, 0)[1]) / 100, 0, 1), flat = Math.sqrt(1 - up * up);
    var u = Math.min((sw - 14) / 4.05, (sh - head - 32) / (4 * flat + 0.62 * up)), cy = head + 4 + (sh - head - 26) / 2 + 0.3 * up * u, kit = solid(c, g, sw / 2, cy, u);
    var lead = Math.max(2.4, u * 0.045), bead = Math.max(2.6, u * 0.042), COPPER = [214, 132, 74], EDGE = 'rgba(20,35,43,0.3)', by = {}, y = RISE - 0.02;
    d.network.parts.forEach(function (p) { by[p.key] = p; });
    kit.box(-1.65, 0, -1.12, 1.65, 0.12, 1.12, [82, 128, 112], '#35594d'); kit.flush();
    kit.box(HOME - 0.03, RISE, -BAR - 0.05, PLACE.R1 + 0.1, 0, -BAR + 0.05, COPPER, EDGE);
    kit.box(PLACE.L1 - 0.1, RISE, -BAR - 0.05, PLACE.C2 + 0.1, 0, -BAR + 0.05, COPPER, EDGE);
    kit.box(HOME - 0.03, RISE, BAR - 0.05, PLACE.C2 + 0.1, 0, BAR + 0.05, COPPER, EDGE); kit.flush();
    if (d.focus === 'pair') { poly(c, [[0.28, -1.0], [1.62, -1.0], [1.62, 1.0], [0.28, 1.0], [0.28, -1.0]].map(function (p) { return kit.P(p[0], -0.01, p[1]); }), '#c23a22', 3); }
    kit.box(HOME - 0.17, -0.34, -BAR - 0.2, HOME + 0.17, 0, -BAR + 0.2, [200, 48, 54], '#7d151b');
    kit.box(HOME - 0.17, -0.34, BAR - 0.2, HOME + 0.17, 0, BAR + 0.2, [62, 70, 75], '#14232b');
    function rear(x, k) { return [[x, y, -BAR], [x, HIGH[k], -END[k] - 0.12], [x, HIGH[k], -END[k]]]; }
    function front(x, k) { return [[x, HIGH[k], END[k]], [x, HIGH[k], END[k] + 0.12], [x, y, BAR]]; }
    function run(pts, p, bare) { if (!bare) kit.wire(pts, '#a65a28', lead); shuffle(kit, c, pts, p.amps, p.lead, s.phase, bead); }
    d.network.parts.forEach(function (p) { body(kit, p.kind, PLACE[p.key]); });
    // Every path runs from active towards neutral, so the movement adds up at each joint.
    run([[HOME + 0.2, y, -BAR], [PLACE.R1, y, -BAR]], by.R1, true); run(rear(PLACE.R1, 'R'), by.R1);
    run([[PLACE.R1, HIGH.R, END.R], [PLACE.R1, HIGH.R, 0.6], [PLACE.L1, HIGH.L, 0.6], [PLACE.L1, HIGH.L, END.L]], by.R1);
    run(rear(PLACE.L1, 'L').reverse(), by.R1); run([[PLACE.L1, y, -BAR], [PLACE.R2, y, -BAR]], by.R1, true); run([[PLACE.R2, y, -BAR], [PLACE.C2, y, -BAR]], by.C2, true);
    run(rear(PLACE.R2, 'R'), by.R2); run(front(PLACE.R2, 'R'), by.R2); run(rear(PLACE.C2, 'C'), by.C2); run(front(PLACE.C2, 'C'), by.C2);
    run([[PLACE.C2, y, BAR], [PLACE.R2, y, BAR]], by.C2, true); run([[PLACE.R2, y, BAR], [HOME + 0.2, y, BAR]], by.R1, true);
    kit.flush();
    var tags = d.network.parts.map(function (p) { return { p: p, at: kit.P(PLACE[p.key], p.kind === 'C' ? -0.72 : p.kind === 'R' ? -0.46 : -0.54, p.kind === 'R' ? -0.36 : 0) }; }), each = sw / 4;
    tags.sort(function (a, b) { return a.at[0] - b.at[0]; });
    tags.forEach(function (t, n) {
      var x = each * (n + 0.5), p = t.p, name = { R1: 'R1', L1: 'XL1', R2: 'R2', C2: 'XC2' }[p.key];
      poly(c, [[x, head - 4], t.at], INK, 1.3); disc(c, t.at[0], t.at[1], 2.6, INK);
      text(c, name + ' ' + p.ohms + ' Ω', x, 11, INK, { size: 13, bold: true, max: each - 4 }); text(c, p.sign + ' ' + num(p.amps) + ' A', x, 27, TINT[p.kind], { size: 13, bold: true, max: each - 4 });
    });
    [['A', -BAR], ['N', BAR]].forEach(function (q) { var p = kit.P(HOME, -0.34, q[1]); text(c, q[0], p[0], p[1], '#fff', { size: clamp(u * 0.2, 12, 18), bold: true, plain: true }); });
    text(c, d.source, sw / 2, sh - 10, VOLT, { size: 12.5, bold: true, max: sw - 12 });
    if (beside) ohmsChain(c, w - pw - 4, 6, pw, h - 12, s, d); else ohmsChain(c, 3, h - ph - 3, w - 6, ph, s, d);
    c.restore();
  }
  function draw3(c, w, h, s, d, g) {
    hits = [];
    if (isMixed(s)) { drawMixed3(c, w, h, s, d, g); return; }
    c.save();
    var beside = w >= 600, pw = 196, ph = h >= 300 ? 118 : 96, sw = beside ? w - pw - 6 : w, sh = beside ? h : h - ph - 4, head = 40;
    var up = clamp(Math.abs(g.project(0, 100, 0)[1] - g.project(0, 0, 0)[1]) / 100, 0, 1), flat = Math.sqrt(1 - up * up);
    var u = Math.min((sw - 14) / 4.05, (sh - head - 14) / (4 * flat + 0.62 * up)), cy = head + 4 + (sh - head - 8) / 2 + 0.3 * up * u, kit = solid(c, g, sw / 2, cy, u);
    var lead = Math.max(2.4, u * 0.045), bead = Math.max(2.6, u * 0.042), COPPER = [214, 132, 74], EDGE = 'rgba(20,35,43,0.3)';

    // Board first. It lies under everything, so it never needs sorting against the parts.
    kit.box(-1.65, 0, -1.12, 1.65, 0.12, 1.12, [82, 128, 112], '#35594d'); kit.flush();
    kit.box(HOME - 0.03, RISE, -BAR - 0.05, SPOT.C + 0.12, 0, -BAR + 0.05, COPPER, EDGE);
    kit.box(HOME - 0.03, RISE, BAR - 0.05, SPOT.C + 0.12, 0, BAR + 0.05, COPPER, EDGE); kit.flush();
    d.branches.forEach(function (b) { // fixed terminal posts for each branch
      [-1, 1].forEach(function (t) { kit.box(SPOT[b.key] - 0.07, -0.2, t * BAR - 0.07, SPOT[b.key] + 0.07, RISE, t * BAR + 0.07, [206, 214, 218], EDGE); });
    });
    kit.box(HOME - 0.17, -0.34, -BAR - 0.2, HOME + 0.17, 0, -BAR + 0.2, [200, 48, 54], '#7d151b');
    kit.box(HOME - 0.17, -0.34, BAR - 0.2, HOME + 0.17, 0, BAR + 0.2, [62, 70, 75], '#14232b');

    d.branches.forEach(function (b) {
      var x = SPOT[b.key], end = END[b.key], y = HIGH[b.key];
      kit.ghost(b.on ? 1 : 0.24);
      if (b.on) [-1, 1].forEach(function (t) { kit.wire([[x, -0.2, t * BAR], [x, y, t * (end + 0.12)], [x, y, t * end]], '#a65a28', lead); });
      body(kit, b.key, x);
      kit.ghost(1);
      if (b.on) {
        shuffle(kit, c, [[x, -0.21, -BAR], [x, y, -end - 0.12], [x, y, -end]], b.amps, b.lead, s.phase, bead);
        shuffle(kit, c, [[x, y, end], [x, y, end + 0.12], [x, -0.21, BAR]], b.amps, b.lead, s.phase, bead);
      }
    });
    // Each length of bar carries only what the branches beyond it draw.
    var last = d.branches[2], pair = Math.abs(d.net), pairLead = d.net > 0 ? -90 : 90;
    [[HOME + 0.2, SPOT.R, d.total, d.lead], [SPOT.R, SPOT.L, pair, pairLead], [SPOT.L, SPOT.C, last.amps, 90]].forEach(function (q) {
      shuffle(kit, c, [[q[0], RISE - 0.02, -BAR], [q[1], RISE - 0.02, -BAR]], q[2], q[3], s.phase, bead);
      shuffle(kit, c, [[q[1], RISE - 0.02, BAR], [q[0], RISE - 0.02, BAR]], q[2], q[3], s.phase, bead);
    });
    kit.flush();

    // Top labels keep the same left to right order as the parts, so the leader lines do not cross.
    var tags = d.branches.map(function (b) { return { b: b, p: kit.P(SPOT[b.key], b.key === 'C' ? -0.72 : b.key === 'R' ? -0.46 : -0.54, b.key === 'R' ? -0.36 : 0) }; }), each = sw / 3;
    tags.sort(function (a, b) { return a.p[0] - b.p[0]; });
    hits = tags.map(function (t, n) {
      var x = each * (n + 0.5), b = t.b, body = kit.P(SPOT[b.key], -0.28, 0);
      poly(c, [[x, head - 4], [t.p[0], t.p[1]]], b.on ? INK : '#87979f', 1.3); disc(c, t.p[0], t.p[1], 2.6, b.on ? INK : '#87979f');
      text(c, b.name, x, 11, b.on ? INK : SOFT, { size: 13, bold: true, max: each - 6 });
      text(c, b.on ? b.sign + ' ' + num(b.amps) + ' A' : 'out, tap to add', x, 27, b.on ? TINT[b.key] : SOFT, { size: 13, bold: b.on, max: each - 4 });
      return { key: b.key, spots: [[x / w, 19 / h], [body[0] / w, body[1] / h]] };
    });
    [['A', -BAR], ['N', BAR]].forEach(function (q) { var p = kit.P(HOME, -0.34, q[1]); text(c, q[0], p[0], p[1], '#fff', { size: clamp(u * 0.2, 12, 18), bold: true, plain: true }); });
    // Arrow above each part: direction and size of its current at this instant.
    d.branches.forEach(function (b) {
      if (!b.on) return;
      var y = b.key === 'C' ? -0.86 : -0.68, reach = 0.72 * b.now / (Math.SQRT2 * Math.max(d.full.R, d.full.L, d.full.C)), a = kit.P(SPOT[b.key], y, -reach), e = kit.P(SPOT[b.key], y, reach);
      if (Math.hypot(e[0] - a[0], e[1] - a[1]) < 3) disc(c, a[0], a[1], 3.2, TINT[b.key], '#fff', 1.5);
      else arrow(c, a[0], a[1], e[0], e[1], TINT[b.key], Math.max(3.4, u * 0.05), true);
    });
    if (beside) instant(c, w - pw - 4, 6, pw, h - 12, d); else instant(c, 3, h - ph - 3, w - 6, ph, d);
    c.restore();
  }

  function tap(x, y, s) {
    var best = null, far = 0.16, patch = {};
    if (isMixed(s)) return patch;
    hits.forEach(function (q) { q.spots.forEach(function (p) { var gap = Math.hypot(p[0] - x, p[1] - y); if (gap < far) { far = gap; best = q.key; } }); });
    if (best) patch[STATE_KEY[best]] = s[STATE_KEY[best]] === 'in' ? 'out' : 'in';
    return patch;
  }

  // ---------- calculation with the apprentice's own numbers ----------
  // Two decimals with a half rounded up, as on paper. The tiny nudge clears computer rounding noise at an exact half.
  function twoDp(v) { return num(Math.round(v * 100 + 1e-7) / 100); }
  // The fewest decimal places, from least up, that still give the printed amps when the apprentice divides the printed figure.
  function enough(v, least, agrees) {
    var places = least;
    while (places < 8 && !agrees(Number(v.toFixed(places)))) places++;
    return num(v, places);
  }
  function sum(s, d) {
    var m = d.mixed, z = enough(m.z, 2, function (ohms) { return twoDp(d.supplyVolts / ohms) === twoDp(m.amps); });
    return 'Z = √((' + s.serR + ' + ' + num(m.rp) + ')² + (' + s.serX + ' − ' + num(m.xp) + ')²) = ' + z + ' Ω, so I = ' + d.supplyVolts + ' ÷ ' + z + ' = ' + twoDp(m.amps) + ' A';
  }
  function status(s, d) {
    var m = d.mixed, vp = enough(m.vp, 1, function (volts) { return twoDp(volts / s.pairR) === twoDp(m.ir) && twoDp(volts / s.pairX) === twoDp(m.ic); });
    return live(s) + 'Pair as one impedance: Zp = ' + num(m.zp) + ' Ω, split into Rp = ' + num(m.rp) + ' Ω and Xp = ' + num(m.xp) + ' Ω capacitive. The supply current is ' +
      (m.word === 'in phase' ? 'in phase with the voltage' : m.word + ' by ' + num(m.angle, 1) + '°') + '. The pair has ' + vp + ' V across it, giving ' + twoDp(m.ir) + ' A in R2 and ' + twoDp(m.ic) + ' A in XC2. Figures shown are rounded, with extra decimals where a division needs them. Each result is worked out from the full values, so your last digit may differ a little.';
  }
  function branch(key, name) { return { key: STATE_KEY[key], label: name, options: [['in', 'In'], ['out', 'Out']], parts: ['rig'], show: sideBySide }; }
  function sideBySide(s) { return !isMixed(s); }
  function pairOnShow(s) { return s.part === 'calc' || isMixed(s); }

  ECD.lab({
    id: 'ac-05',
    outcome: 'The apprentice can find branch currents in a parallel circuit, add them with a current triangle, and solve a simple series-parallel circuit in stages.',
    term: 'A branch is one path between the two supply conductors. A current triangle adds branch currents that peak at different times: the current in step with the voltage goes across, and the inductor and capacitor currents go down and up.',
    topic: 'parallel and series-parallel circuits',
    mapping: 'UEEEL0020 Element 2, PC 2.4. Knowledge: RLC series and parallel a.c. circuits (practical examples; voltage and current triangle; relationship between R, C and L in RLC parallel circuits). Performance: branch currents and voltages with phasor diagram; total impedance for parallel RLC.',
    notes: [
      { title: 'Same voltage, separate currents', body: ['In a parallel circuit every branch connects across the same two conductors, so every branch has the same voltage. Find each branch current with its own Ohm’s law sum.', 'IR = V ÷ R, IL = V ÷ XL and IC = V ÷ XC. XL and XC are the reactances from LESSON-AC-03.'] },
      { title: 'Add with a triangle, not plain amps', body: ['IR is in phase with the voltage. IL lags the voltage by 90° and IC leads it by 90°. That puts IL and IC 180° apart, so they subtract.', 'The supply current is I = √(IR² + (IL − IC)²). It can be smaller than one of the branch currents. For the whole parallel circuit, Z = V ÷ I.'] },
      { title: 'Which triangle?', body: ['In a series circuit the current is common, so the voltages make the triangle. In a parallel circuit the voltage is common, so the currents make the triangle.', 'If IL is bigger than IC the supply current lags. If IC is bigger it leads.'] },
      { title: 'Series-parallel in stages', body: ['Turn the parallel pair into one impedance. Split it into a resistance part and a reactance part. Add the series parts to those, resistance to resistance and reactance to reactance. Then use one impedance triangle.', 'Finish by working back to the voltage and currents in the parallel pair.'] },
      { title: 'On the job', body: ['Picture a workshop sub-board feeding a motor circuit and a capacitor in parallel. The branch currents add as a triangle, not as plain amps, so three correct readings may not add up to the reading at the supply.', 'Trade habit: write down which conductor each reading came from. Adding or removing a branch on a real board is done only with the supply isolated and proved dead. The board in this lesson is a model, not an instruction to work on live equipment.'] },
      { title: 'Voltage and standards', body: [AU.note, 'The live views start on ' + AU.phaseVolts + ' V, ' + AU.hertz + ' Hz. The worked example is labelled 240 V. Use these figures for practice. They do not set limits for a real installation.', AU.standard, AU.otherStandard] }
    ],
    state: { circuit: 'parallel', supply: 'nominal', ohmsR: 40, ohmsL: 30, ohmsC: 60, inR: 'in', inL: 'in', inC: 'in', serR: 20, serX: 15, pairR: 50, pairX: 40 },
    controls: [
      { key: 'circuit', label: 'Circuit', options: [['parallel', 'Parallel'], ['pair', 'Series-parallel: the pair'], ['whole', 'Series-parallel: whole circuit']], parts: ['teach', 'rig'] },
      { key: 'supply', label: 'Supply', options: [['nominal', NOMINAL + ' V nominal'], ['site', SITE + ' V site example']] },
      { key: 'ohmsR', label: 'Resistor R', min: 20, max: 120, step: 5, unit: 'Ω', parts: ['teach'], show: sideBySide },
      { key: 'ohmsL', label: 'Inductor XL', min: 20, max: 120, step: 5, unit: 'Ω', parts: ['teach'], show: sideBySide },
      { key: 'ohmsC', label: 'Capacitor XC', min: 20, max: 120, step: 5, unit: 'Ω', parts: ['teach'], show: sideBySide },
      branch('R', 'Resistor branch'), branch('L', 'Inductor branch'), branch('C', 'Capacitor branch'),
      { label: 'Reconnect all branches', action: function () { return { inR: 'in', inL: 'in', inC: 'in' }; }, parts: ['teach', 'rig'], show: function (s, d) { return sideBySide(s) && !d.all; } },
      { key: 'serR', label: 'Series R1', min: 5, max: 60, step: 5, unit: 'Ω', show: pairOnShow },
      { key: 'serX', label: 'Series XL1', min: 5, max: 60, step: 5, unit: 'Ω', show: pairOnShow },
      { key: 'pairR', label: 'Parallel R2', min: 10, max: 100, step: 5, unit: 'Ω', show: pairOnShow },
      { key: 'pairX', label: 'Parallel XC2', min: 10, max: 100, step: 5, unit: 'Ω', show: pairOnShow }
    ],
    model: model, speed: 45, step: 30,
    teach: {
      lead: 'In parallel, put the branch currents tip to tail and the gap from start to finish is the supply current. In series-parallel, turn the pair into one impedance first, then add the ohms.',
      caption: 'Current arrows: length is RMS amps, down means lagging and up means leading. Impedance arrows: length is ohms, inductor ohms point up and capacitor ohms point down. Ideal parts.',
      hint: 'Step through the arrows one at a time. In Parallel, set XL equal to XC and see what is left.',
      draw: draw2, read: readTeach, describe: describeTeach
    },
    rig: {
      title: 'Build the circuit board',
      lead: 'In Parallel, take a branch out or put it back and watch every current. In Series-parallel, follow the supply current through R1 and XL1 into the pair, where it splits.',
      caption: 'A is active and N is neutral. Arrows show each current at this instant, slowed right down. The amps shown are RMS. Model only, not to scale.',
      hint: 'In Parallel, tap a part or use the In and Out buttons. Take the capacitor out first: the supply current rises. Put it back, then take the inductor out and check the timing as well as the amps.',
      studio: { make: 'createCircuit', cutaway: false },
      draw: draw3, read: readRig, describe: describeRig, tap: tap
    },
    calc: {
      title: 'Solve a parallel circuit, then a series-parallel circuit',
      intro: 'Worked example on a 240 V, 50 Hz site supply. First, R = 40 Ω, XL = 30 Ω and XC = 60 Ω are in parallel. Second, a series branch of R1 = 20 Ω and XL1 = 15 Ω feeds a parallel pair of R2 = 50 Ω and XC2 = 40 Ω on the same supply.',
      basis: 'Illustrative example only, at the 240 V still very standard on site. The live sum starts on the ' + NOMINAL + ' V nominal supply, so its amps are a little lower. Choose the site example to match the steps. No values come from a standard.',
      steps: [
        { title: 'Parallel circuit: find each branch current', math: 'IR = 240 ÷ 40 = 6 A,  IL = 240 ÷ 30 = 8 A,  IC = 240 ÷ 60 = 4 A', say: 'Every branch has the full 240 V across it.' },
        { title: 'Parallel circuit: use the current triangle', math: 'I = √(6² + (8 − 4)²) = √52 = 7.21 A', say: 'IL and IC pull opposite ways, so take one from the other first. Plain adding would give 18, which is wrong.' },
        { title: 'Parallel circuit: find the angle', math: 'φ = tan⁻¹(4 ÷ 6) = 33.7° lagging', say: 'It lags because IL is bigger than IC. This finishes the parallel circuit.', answer: true },
        { title: 'Series-parallel step 1: make the pair one impedance', math: 'Zp = R2 × XC2 ÷ √(R2² + XC2²) = 50 × 40 ÷ √(2500 + 1600) = 2000 ÷ 64.03 = 31.23 Ω', say: 'Zp is the impedance of R2 and XC2 together. Figures shown are rounded. Keep the full value in the calculator for the next steps.' },
        { title: 'Step 2: split Zp into two parts', math: 'Rp = Zp² ÷ R2 = 975.61 ÷ 50 = 19.51 Ω,  Xp = Zp² ÷ XC2 = 975.61 ÷ 40 = 24.39 Ω', say: 'Rp is the horizontal (resistance) side. Xp is the vertical (reactance) side, and it is capacitive.' },
        { title: 'Step 3: add the series branch', math: 'Total R = 20 + 19.51 = 39.51 Ω,  total X = 24.39 − 15 = 9.39 Ω', say: 'Add resistance to resistance. The two reactances oppose, so subtract. The result is capacitive because the capacitor part is bigger.' },
        { title: 'Step 4: use the impedance triangle', math: 'Z = √(39.51² + 9.39²) = 40.61 Ω,  I = 240 ÷ 40.61 = 5.91 A,  φ = tan⁻¹(9.39 ÷ 39.51) = 13.4° leading', say: 'The circuit is capacitive overall, so the supply current leads the voltage.' },
        { title: 'Step 5: check the parallel pair', math: 'Vp = I × Zp ≈ 184.58 V,  IR2 = 184.58 ÷ 50 ≈ 3.69 A,  IC2 = 184.58 ÷ 40 ≈ 4.61 A', say: 'Keep full precision until the final step. Check with a current triangle: √(3.69² + 4.61²) = 5.90 A. That matches the 5.91 A supply current apart from rounding.', answer: true }
      ],
      sum: sum, status: status
    },
    check: [
      {
        prompt: 'In a parallel circuit, which quantity is the same across every branch?',
        options: [['amps', 'The current'], ['volts', 'The voltage'], ['ohms', 'The impedance']],
        answer: 'volts',
        right: 'Correct. The voltage is the same across every branch, because every branch connects to the same two conductors.',
        wrong: { amps: 'Not quite. Each branch draws its own current, set by its own ohms. The voltage is the same across every branch.', ohms: 'Not quite. Each branch can have different ohms. The voltage is the same across every branch.' }
      },
      {
        prompt: 'Why do IL and IC partly cancel?',
        options: [
          ['step', 'IL and IC both peak at the same moment as the voltage'],
          ['apart', 'IL lags the voltage by 90° and IC leads it by 90°, so they are 180° apart and subtract from each other'],
          ['share', 'The inductor and capacitor share the voltage, so each one gets less current']
        ],
        answer: 'apart',
        right: 'Correct. IL lags the voltage by 90° and IC leads it by 90°. They are 180° apart, so they subtract from each other.',
        wrong: { step: 'Not quite. Only the resistor current is in phase with the voltage. IL lags by 90° and IC leads by 90°, so they are 180° apart and subtract.', share: 'Not quite. In parallel each branch gets the full voltage. IL lags by 90° and IC leads by 90°, so they are 180° apart and subtract.' }
      },
      {
        prompt: 'R = 30 Ω and XL = 40 Ω are in parallel on 240 V. Find IR, IL and the supply current I.',
        fields: [
          { label: 'Resistor current IR', value: 8, unit: 'A', aliases: ['amp', 'amps', 'ampere', 'amperes'] },
          { label: 'Inductor current IL', value: 6, unit: 'A', aliases: ['amp', 'amps', 'ampere', 'amperes'] },
          { label: 'Supply current I', value: 10, unit: 'A', aliases: ['amp', 'amps', 'ampere', 'amperes'] }
        ],
        right: 'Correct. IR = 240 ÷ 30 = 8 A. IL = 240 ÷ 40 = 6 A. I = √(8² + 6²) = 10 A, lagging.',
        wrong: 'Not quite. Divide 240 V by the ohms of each branch to get IR and IL. Then use I = √(IR² + IL²). Do not just add the two currents.'
      }
    ]
  });
})();
