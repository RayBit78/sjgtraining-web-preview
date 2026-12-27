/* LESSON-MCH-10 · Efficiency, MEPS and low efficiency.
   One energy balance drives the flow diagram, the 3D motor and every readout. */
(function () {
  'use strict';

  var INK = '#14232b', SOFT = '#4c5d66', LINE = '#c9d3d8', OUT = '#0a6a80', COPPER = '#c96f33', IRON = '#6f7f88', MECH = '#6a4bb0', HOT = '#b9202b';
  // The model motor is rated for the one supply profile in shell/course.js: 4 poles at 3% slip. The worked example keeps its own voltage.
  var AU = ECD.course.countries.AU, ROOT3 = Math.sqrt(3), RATED = { kw: 7.5, volts: AU.lineVolts, pf: 0.86, rpm: 120 * AU.hertz / 4 * 0.97, sync: 120 * AU.hertz / 4 };
  var FAULTS = {
    none: { name: 'No fault', find: 'Nothing wrong. These are the normal losses.' },
    vents: { name: 'Blocked cooling', find: 'Less air, hotter windings, more resistance. Copper loss grows.' },
    bearing: { name: 'Dragging bearing', find: 'The motor also has to turn the drag. Mechanical loss grows most.' },
    supply: { name: 'Low, unbalanced supply', find: 'Near full load, less voltage means more current, and unbalance adds heat. Copper loss grows.' },
    winding: { name: 'Shorted winding turns', find: 'Current circulates in the shorted turns. Copper loss grows quickly.' }
  };

  /* Worked example and own numbers. kW, V, A in; kW and % out. */
  function efficiency(kw, volts, amps, pf) {
    var pin = ROOT3 * volts * amps * pf / 1000;
    return { pin: pin, eta: kw / pin * 100, loss: pin - kw };
  }

  /* Simplified steady-state balance for a 7.5 kW, 4-pole motor on a constant-torque load.
     Healthy full load: 1455 rpm, 0.50 kW copper + 0.25 kW iron + 0.15 kW mechanical. */
  function balance(load, fault, x) {
    var ws = 2 * Math.PI * RATED.sync / 60, w0 = 2 * Math.PI * RATED.rpm / 60, slip0 = 1 - RATED.rpm / RATED.sync;
    var full = RATED.kw * 1000 / w0, friction = 150 / w0, torque0 = full + friction;
    var stator0 = 500 - torque0 * ws * slip0, pin0 = 7500 + 500 + 250 + 150;
    var active0 = pin0 / (ROOT3 * RATED.volts), amps0 = active0 / RATED.pf, magnet0 = Math.sqrt(amps0 * amps0 - active0 * active0);
    var v = fault === 'supply' ? 1 - 0.1 * x : 1, r = fault === 'vents' ? 1 + 1.6 * x : 1; // exaggerated so the change can be seen
    var drag = fault === 'bearing' ? 12 * x : 0;
    var extra = fault === 'supply' ? 600 * x : fault === 'winding' ? 2000 * x : 0;
    var magnet = magnet0 * v * (fault === 'winding' ? 1 + 0.3 * x : 1);
    var torque = full * load + friction + drag;
    var slip = slip0 * torque / torque0 * r / (v * v), w = ws * (1 - slip);
    var out = full * load * w, mech = (friction + drag) * w, rotor = torque * ws * slip, iron = 250 * v * v;
    var amps = amps0, copper = 0, pin = 0, active = 0;
    for (var i = 0; i < 40; i++) {
      copper = rotor + extra + stator0 * r * amps * amps / (amps0 * amps0);
      pin = out + mech + iron + copper;
      active = pin / (ROOT3 * RATED.volts * v);
      amps = Math.sqrt(active * active + magnet * magnet);
    }
    return { pin: pin / 1000, out: out / 1000, copper: copper / 1000, iron: iron / 1000, mech: mech / 1000, amps: amps, pf: active / amps, eta: out / pin * 100, rpm: RATED.sync * (1 - slip), volts: RATED.volts * v };
  }

  function model(s) {
    var x = s.fault === 'none' ? 0 : s.severity / 100, now = balance(s.load / 100, s.fault, x), ok = balance(s.load / 100, 'none', 0);
    var lost = now.pin - now.out;
    return { x: x, now: now, ok: ok, lost: lost, heat: Math.max(0, Math.min(1, (lost / (ok.pin - ok.out) - 1) / 2.5)), fault: FAULTS[s.fault], calc: efficiency(s.kw, s.volts, s.amps, s.pf) };
  }

  function f(n, p) { return n.toFixed(p); }
  function read(s, d) {
    return [['State', d.fault.name], ['Input power', f(d.now.pin, 2) + ' kW'], ['Shaft output', f(d.now.out, 2) + ' kW'], ['Total losses', f(d.lost, 2) + ' kW'], ['Efficiency', f(d.now.eta, 1) + '%'], ['Average line current', f(d.now.amps, 1) + ' A']];
  }
  function readRig(s, d) {
    return [['State', d.fault.name], ['Input current', f(d.now.amps, 1) + ' A (healthy ' + f(d.ok.amps, 1) + ' A)'], ['Shaft output', f(d.now.out, 2) + ' kW (healthy ' + f(d.ok.out, 2) + ' kW)'], ['Efficiency', f(d.now.eta, 1) + '% (healthy ' + f(d.ok.eta, 1) + '%)'], ['Speed', f(d.now.rpm, 0) + ' rpm'], ['Power factor', f(d.now.pf, 2)]];
  }
  function describe(s, d) {
    var n = d.now;
    return d.fault.name + (d.x ? ' at ' + s.severity + '% severity' : '') + ', load ' + s.load + '%. Input ' + f(n.pin, 2) + ' kW splits into ' + f(n.out, 2) + ' kW shaft output, ' + f(n.copper, 2) + ' kW copper loss, ' + f(n.iron, 2) + ' kW iron loss and ' + f(n.mech, 2) + ' kW mechanical loss. Efficiency ' + f(n.eta, 1) + '%. ' + d.fault.find;
  }
  function describeRig(s, d) {
    return 'Motor with fan and vents at one end and a shaft driving a load at the other. ' + d.fault.name + (d.x ? ' at ' + s.severity + '% severity' : '') + '. Input current ' + f(d.now.amps, 1) + ' A against ' + f(d.ok.amps, 1) + ' A healthy. Shaft output ' + f(d.now.out, 2) + ' kW against ' + f(d.ok.out, 2) + ' kW healthy. ' + d.fault.find;
  }

  /* ---------- drawing helpers ---------- */
  function mix(a, b, t) {
    var o = '#';
    for (var i = 1; i < 7; i += 2) {
      var p = parseInt(a.substr(i, 2), 16), q = parseInt(b.substr(i, 2), 16);
      o += ('0' + Math.round(p + (q - p) * Math.max(0, Math.min(1, t))).toString(16)).slice(-2);
    }
    return o;
  }
  function panel(c, x, y, w, h, fill, edge) {
    c.beginPath(); c.rect(x, y, w, h); c.fillStyle = fill; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1; c.stroke(); }
  }

  /* Small painter's-order solid renderer on top of g.project. */
  function scene(c, g, ox, oy, k, yaw) {
    var items = [], cy = Math.cos(yaw), sy = Math.sin(yaw), zero = g.project(0, 0, 0);
    function raw(x, y, z) { return g.project(x * cy + z * sy, y, z * cy - x * sy); }
    function P(x, y, z) { var r = raw(x * k, y * k, z * k); return [ox + r[0], oy + r[1], r[2]]; }
    function N(n) { var r = raw(n[0], n[1], n[2]); return [r[0] - zero[0], r[1] - zero[1], r[2] - zero[2]]; }
    function poly(pts, fill, edge) {
      c.beginPath();
      pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
      c.closePath(); c.fillStyle = fill; c.fill();
      c.strokeStyle = edge || fill; c.lineWidth = edge ? 1 : 0.7; c.stroke();
    }
    function solid(centre, faces) {
      items.push({ z: P(centre[0], centre[1], centre[2])[2], draw: function () {
        faces.map(function (a) {
          var n = N(a.n), pts = a.p.map(function (p) { return P(p[0], p[1], p[2]); });
          return { a: a, n: n, pts: pts, z: pts.reduce(function (t, p) { return t + p[2]; }, 0) / pts.length };
        }).filter(function (q) { return q.n[2] > 0.001; }).sort(function (m, n) { return m.z - n.z; }).forEach(function (q) {
          var light = -0.35 * q.n[0] - 0.7 * q.n[1] + 0.5 * q.n[2];
          poly(q.pts, light > 0.45 ? mix(q.a.col, '#ffffff', (light - 0.45) * 0.7) : mix(q.a.col, '#0d1a21', (0.45 - light) * 0.75), q.a.edge);
          if (q.a.after) q.a.after();
        });
      } });
    }
    return {
      P: P,
      /* The point nearest the viewer, so a leader never ends on a hidden side. */
      near: function (list) { return list.map(function (p) { return P(p[0], p[1], p[2]); }).sort(function (a, b) { return b[2] - a[2]; })[0]; },
      box: function (x, y, z, a, b, d, col, edge) {
        var X = a / 2, Y = b / 2, Z = d / 2;
        function v(i, j, l) { return [x + i * X, y + j * Y, z + l * Z]; }
        solid([x, y, z], [
          { n: [1, 0, 0], p: [v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), v(1, -1, 1)] }, { n: [-1, 0, 0], p: [v(-1, -1, -1), v(-1, 1, -1), v(-1, 1, 1), v(-1, -1, 1)] },
          { n: [0, 1, 0], p: [v(-1, 1, -1), v(1, 1, -1), v(1, 1, 1), v(-1, 1, 1)] }, { n: [0, -1, 0], p: [v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1)] },
          { n: [0, 0, 1], p: [v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)] }, { n: [0, 0, -1], p: [v(-1, -1, -1), v(1, -1, -1), v(1, 1, -1), v(-1, 1, -1)] }
        ].map(function (q) { q.col = col; q.edge = edge; return q; }));
      },
      /* Cylinder along x. o: ribs, turn (deg), stripe colour, cap colour, face(Q, sign) drawn on a visible end. */
      cyl: function (x0, x1, r, col, o) {
        o = o || {};
        var n = o.ribs ? 72 : 24, faces = [], turn = (o.turn || 0) * Math.PI / 180, caps = [[], []], i;
        function pt(j, x) {
          var a = turn + j / n * 2 * Math.PI, R = o.ribs && j % 4 > 1 ? r * 1.09 : r;
          return [x, R * Math.cos(a), R * Math.sin(a)];
        }
        for (i = 0; i < n; i++) {
          var m = turn + (i + 0.5) / n * 2 * Math.PI;
          faces.push({ n: [0, Math.cos(m), Math.sin(m)], p: [pt(i, x0), pt(i, x1), pt((i + 1) % n, x1), pt((i + 1) % n, x0)], col: o.stripe && i % 12 < 3 ? o.stripe : o.ribs && i % 4 !== 2 ? mix(col, '#0d1a21', 0.22) : col });
          caps[0].push(pt(i, x0)); caps[1].push(pt(i, x1));
        }
        [-1, 1].forEach(function (sign, e) {
          var x = e ? x1 : x0;
          faces.push({ n: [sign, 0, 0], p: caps[e], col: o.cap || col, edge: mix(o.cap || col, '#0d1a21', 0.4), after: o.face && function () {
            o.face(function (R, a) { return P(x, R * Math.cos(a), R * Math.sin(a)); }, sign, poly);
          } });
        });
        solid([(x0 + x1) / 2, 0, 0], faces);
      },
      wire: function (pts, col, width, dash, shift) {
        var q = pts.map(function (p) { return P(p[0], p[1], p[2]); });
        items.push({ z: q.reduce(function (t, p) { return t + p[2]; }, 0) / q.length, draw: function () {
          c.save(); c.lineCap = c.lineJoin = 'round'; c.beginPath();
          q.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
          c.strokeStyle = col; c.lineWidth = width; c.stroke();
          if (dash) { c.setLineDash([4, 14]); c.lineDashOffset = shift; c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, width * 0.45); c.stroke(); }
          c.restore();
        } });
      },
      flush: function () { items.sort(function (a, b) { return a.z - b.z; }).forEach(function (i) { i.draw(); }); items = []; }
    };
  }
  /* Two labels along a row, ordered by where their parts are, so leaders do not cross. */
  function labels(g, list, x, w, y, below) {
    list.sort(function (a, b) { return a.at[0] - b.at[0]; }).forEach(function (l, i) {
      var tx = x + w * (i + 0.5) / list.length;
      g.line(tx, y + (below ? -9 : 9), l.at[0], l.at[1], l.hot ? HOT : SOFT, 1.3);
      g.dot(l.at[0], l.at[1], 3, l.hot ? HOT : SOFT);
      g.text(l.text, tx, y, l.hot ? HOT : INK, 12, 'center', true);
    });
  }

  /* ---------- 2D: energy flow ---------- */
  function drawFlow(c, w, h, s, d, g) {
    var n = d.now, wide = w > 560, m = wide ? 28 : 12, font = wide ? 15 : 13;
    var kp = Math.min(h * 0.24, 105) / 11.5, top = wide ? 58 : 52, x0 = m, x1 = w - m - 24;
    var blocks = [['Copper', n.copper, d.ok.copper, COPPER], ['Iron', n.iron, d.ok.iron, IRON], ['Mechanical', n.mech, d.ok.mech, MECH]];
    var outH = n.out * kp, all = n.pin * kp, col = (w - 2 * m) / 3, shift = -s.phase / 360 * 80;

    g.text('Input ' + f(n.pin, 2) + ' kW', x0, 16, INK, font, 'left', true);
    g.text(f(n.amps, 1) + ' A average', x0, 35, SOFT, 12, 'left');
    g.text('Shaft output ' + f(n.out, 2) + ' kW', w - m, 16, OUT, font, 'right', true);
    g.text('Efficiency ' + f(n.eta, 1) + '%', w - m, 35, INK, 12, 'right', true);

    // Useful power runs straight through to the shaft.
    c.beginPath(); c.moveTo(x0, top); c.lineTo(x1, top); c.lineTo(x1, top - 5); c.lineTo(w - m, top + outH / 2); c.lineTo(x1, top + outH + 5); c.lineTo(x1, top + outH); c.lineTo(x0, top + outH); c.closePath();
    c.fillStyle = OUT; c.fill();
    c.save(); c.globalAlpha = 0.75; c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([12, 28]); c.lineDashOffset = shift;
    for (var q = 1; q < 4; q++) { c.beginPath(); c.moveTo(x0 + 4, top + outH * q / 4); c.lineTo(x1, top + outH * q / 4); c.stroke(); }
    c.restore();

    var base = h - 44, head = top + 11.5 * kp + 34, room = Math.max(30, base - head), kb = room / 3, under = top + all;
    blocks.forEach(function (b, i) {
      // The lowest strip leaves first, so the strips never cross.
      var t = b[1] * kp, y = under - t / 2, x = m + col * (i + 0.5), r = 16, bw = Math.min(col * 0.62, 120), bh = b[1] * kb;
      under -= t;
      c.save(); c.lineCap = 'butt'; c.strokeStyle = b[3]; c.lineWidth = Math.max(1.2, t);
      function path() { c.beginPath(); c.moveTo(x0, y); c.lineTo(x - r, y); c.quadraticCurveTo(x, y, x, y + r); c.lineTo(x, base - bh); }
      path(); c.stroke();
      c.strokeStyle = '#fff'; c.globalAlpha = 0.8; c.lineWidth = Math.max(1, Math.min(2.5, t * 0.35)); c.setLineDash([5, 15]); c.lineDashOffset = shift; path(); c.stroke();
      c.restore();
      panel(c, x - bw / 2, base - bh, bw, bh, b[3]);
      c.fillStyle = mix(b[3], '#ffffff', 0.35); c.fillRect(x - bw / 2, base - bh, bw, Math.min(4, bh));
      c.save(); c.setLineDash([5, 4]); c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(x - bw / 2 - 4, base - b[2] * kb, bw + 8, b[2] * kb); c.restore();
      g.text(b[0] + ' loss', x, h - 30, INK, wide ? 14 : 12, 'center', true);
      g.text(f(b[1], 2) + ' kW', x, h - 13, INK, wide ? 14 : 12);
    });
    g.line(m, base, w - m, base, SOFT, 1.5);
    if (wide) g.text('Dashed = healthy motor', w / 2, 35, SOFT, 12, 'center');
  }

  /* ---------- 3D: motor teaching states ---------- */
  function drawMotor(c, w, h, s, d, g) {
    var wide = w > 560, hudW = wide ? 224 : w, hudH = wide ? h : 98, sw = wide ? w - hudW : w, sh = wide ? h : h - hudH;
    var k = Math.min(sw / 330, (sh - 56) / 190), S = scene(c, g, sw * 0.5, sh * 0.5 + 6, k, 0.55);
    var x = d.x, vents = s.fault === 'vents', bearing = s.fault === 'bearing', winding = s.fault === 'winding', supply = s.fault === 'supply';
    var turn = 2 * s.phase, body = mix('#4f8296', '#c2452c', d.heat * 0.75), pulse = 0.6 + 0.4 * Math.cos(s.phase * Math.PI / 90);

    var floor = [[-150, 72, -70], [150, 72, -70], [150, 72, 70], [-150, 72, 70]].map(function (p) { return S.P(p[0], p[1], p[2]); });
    c.beginPath(); floor.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fillStyle = '#dfe7ea'; c.fill(); c.strokeStyle = LINE; c.lineWidth = 1; c.stroke();

    S.box(-25, 62, 0, 120, 14, 78, '#5e6f78');
    S.cyl(-78, 34, 46, body, { ribs: true });
    S.cyl(-88, -78, 49, mix('#7b8d96', '#c2452c', d.heat * 0.4));
    S.cyl(-118, -88, 50, '#8a9aa2', { cap: '#28363d', face: function (Q, sign, poly) {
      if (sign > 0) return;
      var i, a, step = Math.PI / 3;
      for (i = 0; i < 6; i++) { a = i * step + turn * Math.PI / 180; poly([Q(8, a), Q(40, a - 0.16), Q(42, a + 0.2), Q(8, a + 0.5)], '#9fb1ba'); }
      [14, 27, 40, 47].forEach(function (r) {
        c.beginPath(); for (i = 0; i <= 36; i++) { var p = Q(r, i * Math.PI / 18); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }
        c.strokeStyle = '#dbe4e8'; c.lineWidth = 1.4; c.stroke();
      });
      if (vents && x) {
        // Dirt closes over the grille as severity rises.
        var cells = Math.round(24 * x);
        for (i = 0; i < cells; i++) { a = (i * 7 % 24) * Math.PI / 12; var ro = i % 2 ? 47 : 40, ri = i % 2 ? 24 : 10; poly([Q(ri, a), Q(ro, a), Q(ro, a + 0.3), Q(ri, a + 0.3)], i % 3 ? '#8b6a45' : '#735433'); }
      }
      poly([0, 1, 2, 3, 4, 5, 6, 7].map(function (j) { return Q(8, j * Math.PI / 4); }), '#5e6f78');
    } });
    S.cyl(34, 46, 49, bearing ? mix('#7b8d96', '#d8321f', 0.25 + 0.6 * x) : '#7b8d96');
    S.cyl(46, 55, 19, bearing ? mix('#9aa8af', '#f04a1d', (0.4 + 0.6 * x) * pulse) : '#9aa8af');
    S.cyl(55, 82, 9, '#c4ced3', { turn: turn, stripe: '#2b3a42' });
    S.cyl(82, 100, 25, '#e0a63a', { turn: turn, stripe: '#8a5a10' });
    S.cyl(100, 138, 34, '#7c97a3', { turn: turn, stripe: '#33505c' });
    S.box(119, 58, 0, 30, 22, 50, '#5e6f78');
    S.box(-28, -60, 0, 46, 24, 40, supply || winding ? mix('#6b7d86', '#d8321f', 0.25 + 0.4 * x) : '#6b7d86', '#33434b');
    S.wire([[-28, -72, 0], [-28, -88, -8], [-62, -92, -48], [-120, -80, -66]], COPPER, Math.max(3, 3 + (d.now.amps - 6) * 0.45), true, -s.phase / 360 * 54);
    S.flush();

    // Cooling air: fewer, shorter streams as the vents block.
    var flow = vents ? 1 - 0.85 * x : 1;
    c.save(); c.lineCap = 'round'; c.setLineDash([9, 9]); c.lineDashOffset = -s.phase / 360 * 90; c.strokeStyle = '#2c8fb0'; c.globalAlpha = 0.25 + 0.65 * flow; c.lineWidth = 1 + 1.6 * flow;
    [-1, -0.65, 0.65, 1].forEach(function (z) {
      var y = -Math.sqrt(58 * 58 - z * z * 1600), p = S.P(-86, y, z * 40), e = S.P(-86 + 112 * flow, y, z * 40);
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(e[0], e[1]); c.stroke();
    });
    c.restore();
    // Mark the shorted turns on whichever side faces the viewer.
    var hot = S.near([[-20, -12, 50], [-20, -12, -50]]);
    if (winding && x) {
      var rad = (12 + 16 * x) * k * (0.85 + 0.15 * pulse);
      g.dot(hot[0], hot[1], rad, 'rgba(240,74,29,0.45)'); g.dot(hot[0], hot[1], rad * 0.5, 'rgba(255,214,120,0.85)');
    }

    labels(g, [{ text: vents ? 'Blocked vents' : 'Fan and vents', at: S.P(-118, 0, 0), hot: vents }, { text: supply ? 'Low supply' : 'Terminal box', at: S.P(-28, -72, 0), hot: supply }], 0, sw, 14);
    labels(g, [winding ? { text: 'Shorted turns inside', at: hot, hot: true } : { text: bearing ? 'Dragging bearing' : 'Drive-end bearing', at: S.near([[40, 0, 49], [40, 0, -49], [46, 0, 40], [46, 0, -40], [55, 0, 0]]), hot: bearing }, { text: 'Driven load', at: S.P(119, 20, 20) }], 0, sw, sh - 11, true);

    // Meters: marker shows the healthy value at this load.
    var hx = wide ? sw + 4 : 10, hw = wide ? hudW - 18 : w - 20;
    function meter(y, name, value, unit, ok, max, colour, places) {
      var diff = value - ok, tiny = Math.abs(diff) < Math.pow(10, -places) / 2, bar = y + 14;
      g.text(name, hx, y, INK, wide ? 14 : 12, 'left', true);
      g.text(f(value, places) + ' ' + unit + (tiny ? '' : diff > 0 ? ' ▲' : ' ▼'), hx + hw, y, colour, wide ? 16 : 13, 'right', true);
      panel(c, hx, bar, hw, 12, '#e3e9ec', '#8b9aa2'); panel(c, hx, bar, hw * Math.min(1, value / max), 12, colour);
      g.line(hx + hw * ok / max, bar - 4, hx + hw * ok / max, bar + 16, INK, 2.5);
      if (wide) g.text('Healthy marker: ' + f(ok, places) + ' ' + unit, hx, bar + 28, SOFT, 12, 'left');
    }
    if (wide) {
      panel(c, sw - 8, 14, hudW, h - 28, '#ffffff', LINE);
      meter(48, 'Input current', d.now.amps, 'A', d.ok.amps, 22, '#a94b12', 1);
      meter(150, 'Shaft output', d.now.out, 'kW', d.ok.out, 9, OUT, 2);
      meter(252, 'Efficiency', d.now.eta, '%', d.ok.eta, 100, '#5a3a9c', 1);
    } else {
      panel(c, 2, sh, w - 4, hudH - 2, '#ffffff', LINE);
      meter(sh + 14, 'Input current', d.now.amps, 'A', d.ok.amps, 22, '#a94b12', 1);
      meter(sh + 59, 'Shaft output', d.now.out, 'kW', d.ok.out, 9, OUT, 2);
    }
  }

  ECD.lab({
    id: 'mch-10',
    outcome: 'The apprentice can calculate motor efficiency from input and output power, explain MEPS (Minimum Energy Performance Standards) in plain terms, and list causes of low efficiency.',
    term: 'Efficiency is the output power divided by the input power, usually written as a percentage. The rest of the input is lost, mostly as heat.',
    topic: 'motor efficiency',
    mapping: 'UEEEL0024 KE characteristics: induction motor efficiency and minimum energy performance standards (MEPS), full load efficiency and power factor. PE: determining the cause of low efficiency in an existing machine. Sustainable energy principles.',
    notes: [
      { title: 'Where the power goes', body: ['Input power = shaft output + losses. Copper loss heats the windings and rotor bars. Iron loss heats the steel core. Mechanical loss goes into bearing friction and turning the fan.', 'A drop in efficiency means more heat inside the motor for the same job.'] },
      { title: 'What MEPS means', body: ['MEPS stands for Minimum Energy Performance Standards. In plain terms, a motor type covered by the rules must meet a minimum efficiency before it can be supplied. It keeps the worst energy wasters off the market.', 'MEPS is about the motor’s rated performance. It does not prove that an old or damaged motor is still efficient today.', 'Australian MEPS rules and IEC efficiency classes (IE) are separate references. This example gives no minimum efficiency limit. Use the current regulator and manufacturer information.'] },
      { title: 'Causes of low efficiency', body: ['Mechanical drag or worn bearings. Blocked cooling. Supply voltage problems or unbalance. Winding faults. Running well away from the rated load.', 'The symptoms overlap, so testing confirms the cause. High current alone does not name the fault.'] },
      { title: 'Load matters', body: ['Compare like with like: use the nameplate full-load efficiency and power factor only at or near full load.', 'At light load the iron and mechanical losses are still there, and power factor drops too. Efficiency can be low with nothing broken. A motor that is far too big for the job wastes energy every hour it runs.'] },
      { title: 'On the job', body: ['A motor is running hot and drawing high current at or near full load. Work out whether the efficiency is low, then find out why.', 'Safety: any live readings are only for authorised, competent people under WHS live-testing procedures. Before touching, cleaning or testing the motor: isolate, lock off and tag out, prove–test–prove, and let hot and moving parts settle. This screen is a simulation, not a work procedure.'] },
      { title: 'Supply and standards', body: [AU.note, AU.standard, AU.otherStandard, 'The model motor is rated for the ' + RATED.volts + ' V nominal supply at ' + AU.hertz + ' Hz. On a real motor, compare the measured voltage with its own nameplate.'] }
    ],
    state: { fault: 'none', severity: 60, load: 100, kw: 7.5, volts: RATED.volts, amps: 20, pf: 0.86 },
    controls: [
      { key: 'fault', label: 'Motor state', options: [['none', 'No fault'], ['vents', 'Blocked vents'], ['bearing', 'Dragging bearing'], ['supply', 'Low, unbalanced supply'], ['winding', 'Shorted turns']], parts: ['teach', 'rig'] },
      { key: 'severity', label: 'Fault severity', min: 20, max: 100, step: 20, unit: '%', parts: ['teach', 'rig'], show: function (s) { return s.fault !== 'none'; } },
      { key: 'load', label: 'Load on the shaft', min: 20, max: 110, step: 10, unit: '%', parts: ['teach', 'rig'] },
      { key: 'kw', label: 'Output power', min: 0.5, max: 15, step: 0.5, unit: 'kW', parts: ['calc'] },
      { key: 'volts', label: 'Line voltage', min: 380, max: 440, step: 5, unit: 'V', parts: ['calc'] },
      { key: 'amps', label: 'Line current', min: 2, max: 40, step: 1, unit: 'A', parts: ['calc'] },
      { key: 'pf', label: 'Power factor', min: 0.5, max: 0.95, step: 0.01, unit: '', parts: ['calc'] }
    ],
    model: model, speed: 60, step: 15,
    teach: {
      lead: 'Input power comes in on the left. Useful power leaves at the shaft. The rest drops out as three losses.',
      caption: 'Flow widths share one scale. The loss blocks use a larger scale so you can compare them. Dashed outlines show the healthy motor at the same load. Simplified model of a 7.5 kW, ' + RATED.volts + ' V, ' + AU.hertz + ' Hz, ' + f(RATED.rpm, 0) + ' rpm motor. Values are illustrative.',
      hint: 'Pick a fault and watch which block grows. Then set No fault and drop the load to 20%.',
      draw: drawFlow, read: read, describe: describe
    },
    rig: {
      title: 'Find what is wasting the power',
      lead: 'The same motor in 3D. Compare input current and shaft output with the healthy markers.',
      caption: 'Teaching view of a motor driving a load. Fault states are exaggerated and movement is slowed down. Blue dashes are cooling air. A redder frame means more heat. The upright mark on each meter is the healthy value at the same load.',
      hint: 'Tap each motor state. Turn the view to see the vents or the bearing.',
      // Starts cut away, so the windings and rotor show. Taps on the live rig return { fault } through its own tap(), so no actions are needed.
      studio: { make: 'createDiagnostic', cutaway: true },
      draw: drawMotor, read: readRig, describe: describeRig
    },
    calc: {
      title: 'Calculate motor efficiency',
      intro: 'Site example: a three-phase motor gives 7.5 kW output and draws 20 A at 415 V, with a power factor of 0.86. Find its efficiency. This is a separate, worse motor than the one in the pictures.',
      basis: 'Illustrative arithmetic only, at the 415 V still very standard on site. The live sum starts at the ' + RATED.volts + ' V nominal supply. Set the line voltage to 415 V to check the example. Check AS/NZS and IEC requirements separately. No MEPS limit is used here.',
      steps: [
        { title: 'Write down what you know', math: 'Pout = 7.5 kW,  V = 415 V,  I = 20 A,  pf = 0.86', say: 'V is the line voltage and I is the line current. Output is the mechanical power at the shaft.' },
        { title: 'Find the input power', math: 'Pin = √3 × V × I × pf = √3 × 415 × 20 × 0.86 = 12 363 W', say: 'Divide by 1000 to get 12.36 kW. This is the real power taken from the supply.' },
        { title: 'Find the efficiency', math: 'η = Pout ÷ Pin × 100 = 7.5 ÷ 12.36 × 100 = 60.7%', say: 'η (eta) is the symbol for efficiency. Both powers must be in the same unit.', answer: true },
        { title: 'Find the waste', math: 'Losses = 12.36 − 7.5 = 4.86 kW', say: 'Every hour at this load, 4.86 kWh is wasted, mostly as heat.' },
        { title: 'Decide what it means', math: '60.7% is well below a healthy efficiency at or near full load', say: 'The cause needs finding: for example mechanical drag, blocked cooling, supply problems or winding faults. Testing confirms which one.' }
      ],
      sum: function (s, d) {
        return 'Pin = √3 × ' + s.volts + ' × ' + s.amps + ' × ' + f(s.pf, 2) + ' ÷ 1000 = ' + f(d.calc.pin, 2) + ' kW. η = ' + s.kw + ' ÷ ' + f(d.calc.pin, 2) + ' × 100 = ' + f(d.calc.eta, 1) + '%';
      },
      status: function (s, d) {
        if (d.calc.eta >= 100) return 'Not possible. A motor cannot give out as much power as it takes in, or more. Check the readings.';
        return 'Losses are ' + f(d.calc.loss, 2) + ' kW, or ' + f(d.calc.loss, 2) + ' kWh wasted every hour. ' + (d.calc.eta < 75 ? 'That is a lot of waste. Check how loaded the motor is, then look for a cause.' : 'Compare this with the nameplate or datasheet at the same load.');
      }
    },
    check: [
      { prompt: 'What is efficiency?', options: [['a', 'Input power divided by output power'], ['b', 'Output power divided by input power, usually written as a percentage'], ['c', 'Line voltage multiplied by line current']], answer: 'b',
        right: 'Output power divided by input power, usually written as a percentage.',
        wrong: { a: 'That is upside down and would give more than 100%. It is output power divided by input power, usually written as a percentage.', c: 'Volts times amps does not compare what goes in with what comes out. Efficiency is output power divided by input power, usually written as a percentage.' } },
      { prompt: 'Name two causes of low efficiency.', options: [['a', 'Mechanical drag or worn bearings'], ['b', 'A clean fan cowl with clear vents'], ['c', 'Blocked cooling'], ['d', 'Supply voltage problems or unbalance'], ['e', 'Balanced supply voltage at the nameplate value'], ['f', 'Winding faults'], ['g', 'Running well away from the rated load']], answers: ['a', 'c', 'd', 'f', 'g'],
        right: 'Any two of these are correct: mechanical drag or worn bearings, blocked cooling, supply voltage problems or unbalance, winding faults, running well away from the rated load.',
        wrong: { b: 'Clear vents help the motor stay cool. Look for something that adds loss, such as blocked cooling or worn bearings.', e: 'That is what the motor needs. Low or unbalanced voltage is what causes extra loss.' } },
      { prompt: 'A motor takes 5 kW input and gives 4.3 kW output. Find its efficiency.', fields: [{ label: 'Efficiency', value: 86, unit: '%', aliases: ['percent', 'per cent'] }],
        right: '4.3 ÷ 5 × 100 = 86%.', wrong: 'Divide output by input, then multiply by 100: 4.3 ÷ 5 × 100 = 86%.' }
    ]
  });
})();
