/* ENG-EMT-001 · viz2d/magnet-coil.js
   LESSON-EM-02 Teach picture: bar magnet, coil, voltmeter, load and switch, with flux and voltage graphs.
   Also holds the meter, branch, graph and arrow drawing shared with viz3d/generator-rig.js (ECD.scope). */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};
  var M = ECD.model, I = ECD.induction, V = ECD.viz, P = ECD.palette, TAU = Math.PI * 2;
  var FADE = 0.5; // arrows and poles from the last step, after it has stopped

  function path(ctx, pts, colour, width) {
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function fill(ctx, pts, colour, edge) {
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.stroke(); }
  }
  function blend(ctx, x0, y0, x1, y1, stops) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (c, i) { g.addColorStop(i / (stops.length - 1), c); });
    return g;
  }
  function disc(ctx, x, y, r, colour, edge) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = colour;
    ctx.fill();
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  // Copper wire: dark edge, then body.
  function wire(ctx, pts, width) {
    path(ctx, pts, P.copperDark, width + 2);
    path(ctx, pts, P.copper, width);
  }
  function arrow(ctx, x0, y, x1, colour, dashed) {
    var way = Math.sign(x1 - x0);
    path(ctx, [[x0, y], [x1 - way * 7, y]], '#fff', 8);
    V.head(ctx, x1, y, way, 0, 11, '#fff');
    if (dashed) ctx.setLineDash([7, 4]);
    path(ctx, [[x0, y], [x1 - way * 7, y]], colour, 3.5);
    ctx.setLineDash([]);
    V.head(ctx, x1, y, way, 0, 8.5, colour);
  }

  /* ---------- voltmeter ---------- */
  function gauge(ctx, x, y, w, h, limit, d) {
    var cx = x + w / 2, cy = y + h - 15, r = Math.min(w * 0.43, h - 38), spread = 1.15, small = w < 150;
    function at(share, k) { var a = Math.max(-1, Math.min(1, share)) * spread; return [cx + Math.sin(a) * r * k, cy - Math.cos(a) * r * k]; }
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.fillStyle = blend(ctx, 0, y, 0, y + h, ['#51626c', '#2a3a43', '#1c2930']);
    ctx.fill();
    ctx.beginPath();
    ctx.rect(x + 5, y + 5, w - 10, h - 10);
    ctx.fillStyle = blend(ctx, 0, y, 0, y + h, ['#ffffff', '#f1f4ee']);
    ctx.fill();
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2 - spread, -Math.PI / 2 + spread);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    for (var i = -10; i <= 10; i++) path(ctx, [at(i / 10, 1), at(i / 10, i % 5 ? 0.93 : 0.85)], P.ink, i % 5 ? 1 : 2);
    var size = small ? 12 : 13, zero = at(0, 1);
    V.label(ctx, '0', zero[0], zero[1] - 9, { size: size, halo: false });
    V.label(ctx, '−' + limit, x + 9, cy + 1, { size: size, halo: false, align: 'left' });
    V.label(ctx, '+' + limit, x + w - 9, cy + 1, { size: size, halo: false, align: 'right' });
    ctx.lineCap = 'round';
    if (d.ghost !== null) { // where the needle pointed during the last step
      ctx.setLineDash([4, 5]);
      path(ctx, [[cx, cy], at(d.ghost / limit, 0.95)], P.volts, 2);
      ctx.setLineDash([]);
    }
    path(ctx, [[cx + 1.5, cy + 2], at(d.emf / limit, 0.93)], 'rgba(20,35,43,0.2)', 4);
    path(ctx, [[cx, cy], at(d.emf / limit, 0.95)], P.volts, 3);
    V.label(ctx, 'V', cx, cy - r * 0.42, { size: small ? 14 : 18, weight: 800, colour: P.volts });
    disc(ctx, cx, cy, small ? 5 : 7, P.ink);
  }

  /* ---------- load and switch in one run of wire, x0 to x1 ---------- */
  function branch(ctx, x0, x1, y, closed, flow, past) {
    var len = x1 - x0, a = x0 + len * 0.12, b = x0 + len * 0.44, c = x0 + len * 0.6, e = x0 + len * 0.88;
    wire(ctx, [[x0, y], [a, y]], 3);
    wire(ctx, [[b, y], [c, y]], 3);
    wire(ctx, [[e, y], [x1, y]], 3);
    ctx.beginPath();
    ctx.rect(a, y - 7, b - a, 14);
    ctx.fillStyle = blend(ctx, 0, y - 7, 0, y + 7, ['#f7e6cf', '#d8b98e', '#a8865a']);
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    path(ctx, [[c, y], closed ? [e, y] : [e - 3, y - (e - c) * 0.55]], P.ink, 3.5);
    disc(ctx, c, y, 3.5, '#fff', P.ink);
    disc(ctx, e, y, 3.5, '#fff', P.ink);
    if (flow) {
      ctx.globalAlpha = past ? FADE : 1;
      V.head(ctx, (b + c) / 2, y, flow, 0, 8, P.copperDark);
      ctx.globalAlpha = 1;
    }
    V.label(ctx, 'Load', (a + b) / 2, y + (len < 100 ? -14 : 18), { size: 12 });
    V.label(ctx, closed ? 'Closed' : 'Open', e + 5, y + 18, { size: 12, align: 'right' });
  }

  /* ---------- flux and voltage against time ---------- */
  function graphs(ctx, x, y, w, h, s, k, d) {
    var span = Math.max(0.1, 4.5 * s.time), from = Math.max(0, k.t - span), limit = I.range(s), each = h / 2;
    var left = x + 50, wide = w - 60, both = k.kind === 'coil';
    [{ name: 'Flux, Wb', colour: P.field, top: s.flux, low: both ? -s.flux : 0, get: function (p) { return s.flux * p[1]; }, note: '1 s shown = ' + I.SCALE + ' s' },
      { name: 'Voltage, V', colour: P.volts, top: limit, low: -limit, get: function (p) { return I.volts(s, p[2]); }, note: I.signedText(d.emf) }].forEach(function (g, row) {
      var t = y + row * each + 20, b = y + (row + 1) * each - 9;
      function X(time) { return left + (time - from) / span * wide; }
      function Y(v) { return b - (Math.max(g.low, Math.min(g.top, v)) - g.low) / (g.top - g.low) * (b - t); }
      function num(v) { return (v < 0 ? '−' : v > 0 && row ? '+' : '') + I.plain(Math.abs(v)); }
      ctx.fillStyle = '#fff';
      ctx.fillRect(left, t, wide, b - t);
      [g.top, 0, g.low].forEach(function (v, i) {
        if (i === 2 && v === 0) return; // no minus side on this graph
        path(ctx, [[left, Y(v)], [left + wide, Y(v)]], v ? '#d5dee2' : '#7d8d95', v ? 1 : 1.5);
        if (v === 0 && g.low && b - t < 34) return; // too tight for three numbers
        V.label(ctx, num(v), left - 6, Y(v), { size: 12, align: 'right', weight: 500 });
      });
      V.label(ctx, g.name, left, t - 11, { size: 13, weight: 700, align: 'left', colour: g.colour });
      V.label(ctx, g.note, left + wide, t - 11, { size: 13, weight: row ? 700 : 500, align: 'right', colour: row ? g.colour : P.soft });
      ctx.save();
      ctx.beginPath();
      ctx.rect(left - 1, t - 3, wide + 8, b - t + 6);
      ctx.clip();
      ctx.lineJoin = 'round';
      var pts = [];
      k.points.forEach(function (p, i) {
        var next = k.points[i + 1];
        if (next && next[0] < from) return;
        pts.push([Math.max(left - 1, X(p[0])), Y(g.get(p))]);
      });
      if (row && pts.length > 1) fill(ctx, [[pts[0][0], Y(0)]].concat(pts, [[pts[pts.length - 1][0], Y(0)]]), 'rgba(90,58,156,0.14)');
      path(ctx, pts, g.colour, 2.5);
      var end = pts[pts.length - 1];
      disc(ctx, end[0], end[1], 4, g.colour, '#fff');
      ctx.restore();
    });
  }

  ECD.scope = { FADE: FADE, path: path, fill: fill, blend: blend, disc: disc, wire: wire, gauge: gauge, branch: branch, graphs: graphs };

  /* ---------- the magnet and coil ---------- */
  var TURNS = 9, lines = null;

  // Where everything sits for a stage size.
  function plan(w, h) {
    var wide = w >= 560, sw = wide ? w * 0.62 : w, sh = wide ? h * 0.56 : h * 0.37;
    var u = Math.min(sw / 5, sh / (wide ? 2.6 : 2.45));
    var off = (sw - 5 * u) / 2, coil = off + 3.55 * u, start = off + 0.95 * u;
    return { wide: wide, sw: sw, sh: sh, u: u, coil: coil, start: start, travel: coil - start, y: wide ? sh * 0.44 : sh * 0.53 };
  }

  function bar(ctx, x, y, u) {
    var hw = 0.8 * u, hh = 0.28 * u, dx = -0.12 * u, dy = -0.13 * u;
    [[-1, ['#5f86cc', '#1f4b9c', '#14336d'], '#7f9fd8', 'S'], [0, ['#e0626b', '#b9202b', '#7f121b'], '#ee8f95', 'N']].forEach(function (p) {
      var l = x + p[0] * hw, r = l + hw;
      fill(ctx, [[l, y - hh], [r, y - hh], [r + dx, y - hh + dy], [l + dx, y - hh + dy]], p[2], 'rgba(20,35,43,0.5)');
      fill(ctx, [[l, y - hh], [r, y - hh], [r, y + hh], [l, y + hh]], blend(ctx, 0, y - hh, 0, y + hh, p[1]), 'rgba(20,35,43,0.7)');
      V.label(ctx, p[3], (l + r) / 2, y + 1, { size: Math.round(u * 0.36), weight: 800, colour: '#fff', halo: false });
    });
    fill(ctx, [[x - hw, y - hh], [x - hw + dx, y - hh + dy], [x - hw + dx, y + hh + dy], [x - hw, y + hh]], '#14336d', 'rgba(20,35,43,0.7)');
  }

  function scene(ctx, s, k, d, g) {
    var u = g.u, cx = g.coil, cy = g.y, half = 0.72 * u, ry = 0.7 * u, rx = 0.13 * u, thick = Math.max(4, u * 0.075), mx = g.start + g.travel * k.place, i;
    function turn(n) { return cx - half + 2 * half * (n + 0.5) / TURNS; }
    // The viewer is slightly to the left, so the near side of each turn sits to the right.
    function halfTurn(x, near, colour, width) {
      ctx.beginPath();
      ctx.ellipse(x, cy, rx, ry, 0, -Math.PI / 2, Math.PI / 2, !near);
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
    }

    // The magnet's field travels with it.
    if (!lines) lines = M.magnetLines('single').map(function (l) { return l.filter(function (p, n) { return n % 6 === 0; }); }).filter(function (l) { return l.length > 3; });
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, g.sw, g.sh * (g.wide ? 0.8 : 1));
    ctx.clip();
    ctx.globalAlpha = 0.38;
    lines.forEach(function (l, n) {
      var pts = l.map(function (p) { return [mx + p[0] * u, cy - p[1] * u]; }), m = Math.floor(pts.length / 2);
      path(ctx, pts, P.field, 1.4);
      if (n % 2) V.head(ctx, pts[m][0], pts[m][1], pts[m][0] - pts[m - 1][0], pts[m][1] - pts[m - 1][1], 6, P.field);
    });
    ctx.restore();

    // Far half of the coil, on a clear tube.
    ctx.fillStyle = 'rgba(214,224,229,0.75)';
    ctx.beginPath();
    ctx.ellipse(cx - half - thick, cy, rx, ry - thick / 2, 0, Math.PI / 2, -Math.PI / 2);
    ctx.ellipse(cx + half + thick, cy, rx, ry - thick / 2, 0, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fill();
    for (i = 0; i < TURNS; i++) { halfTurn(turn(i), false, '#4d2008', thick + 1.5); halfTurn(turn(i), false, '#8d4a20', thick - 0.5); }
    // The deeper the teal, the more flux links the coil.
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry - thick, 0, 0, TAU);
    ctx.fillStyle = 'rgba(10,106,128,' + (0.05 + 0.5 * k.f).toFixed(3) + ')';
    ctx.fill();

    bar(ctx, mx, cy, u);

    ctx.fillStyle = 'rgba(232,240,243,0.28)';
    ctx.fillRect(cx - half, cy - ry + thick / 2, 2 * half, 2 * ry - thick);
    var shine = blend(ctx, 0, cy - ry, 0, cy + ry, ['#8f4a1f', '#e59a62', '#d07a3d', '#b5602a', '#7c3a14']);
    for (i = 0; i < TURNS; i++) { halfTurn(turn(i), true, P.copperDark, thick + 2); halfTurn(turn(i), true, shine, thick); }
    ctx.globalAlpha = d.past ? FADE : 1;
    if (d.show) {
      [1, 4, 7].forEach(function (n) { // plus runs down the near side
        V.head(ctx, turn(n) + rx, cy + ry * 0.15, 0, d.show, 9, '#fff');
        V.head(ctx, turn(n) + rx, cy + ry * 0.15, 0, d.show, 6.5, P.copperDark);
      });
    }

    // What the coil does back.
    var top = Math.max(12, cy - ry - 16);
    if (d.show) {
      arrow(ctx, cx - d.show * half * 0.8, top, cx + d.show * half * 0.8, P.field, true);
      [[d.poles.B, -1], [d.poles.A, 1]].forEach(function (p) {
        var x = cx + p[1] * (half + 8);
        ctx.fillStyle = V.poleColour(p[0]);
        ctx.fillRect(x - 10, top - 10, 20, 20);
        V.label(ctx, p[0], x, top + 1, { size: 14, weight: 800, colour: '#fff', halo: false });
      });
      ctx.globalAlpha = 1;
      V.label(ctx, d.past ? 'Last step' : "Coil's field", cx - half - 24, top, { size: 13, weight: 700, colour: P.field, align: 'right' });
    } else {
      V.label(ctx, !s.closed ? 'Open: no current' : 'No current', cx, top, { size: 13, colour: P.soft });
    }
    if (k.move) {
      var ay = cy + 0.28 * u + 13;
      arrow(ctx, mx - k.move * u * 0.5, ay, mx + k.move * u * 0.5, P.ink);
    }
  }

  function draw(ctx, w, h, s) {
    var k = s.magnet, d = I.derive(s, 'magnet'), g = plan(w, h), limit = I.range(s);
    var xl = g.coil - 0.64 * g.u, xr = g.coil + 0.64 * g.u, foot = g.y + 0.68 * g.u;
    ctx.lineCap = ctx.lineJoin = 'round';
    if (g.wide) {
      var m0 = g.sw + 8, mw = w - m0 - 14, mx = m0 + mw / 2, t1 = m0 + 6, t2 = m0 + mw - 6, gw = Math.min(mw * 0.8, 230), gy = g.sh * 0.6;
      var join = g.sh * 0.67, side = g.sh * 0.79, ya = g.sh * 0.89, yb = g.sh * 0.97;
      wire(ctx, [[xr, foot], [xr, ya], [t1, ya], [t1, join], [mx - gw * 0.3, join], [mx - gw * 0.3, gy]], 3);
      wire(ctx, [[xl, foot], [xl, yb], [t2, yb], [t2, join], [mx + gw * 0.3, join], [mx + gw * 0.3, gy]], 3);
      branch(ctx, t1, t2, side, s.closed, d.show, d.past);
      gauge(ctx, mx - gw / 2, 8, gw, gy - 8, limit, d);
    } else {
      var top = g.sh, gx = Math.max(96, Math.min(126, xl - 34)) + 8;
      wire(ctx, [[xl, foot], [xl, top + 46], [gx, top + 46]], 3);
      wire(ctx, [[xr, foot], [xr, top + 70], [gx, top + 70]], 3);
      branch(ctx, xl, xr, top + 14, s.closed, -d.show, d.past);
      gauge(ctx, 8, top + 2, gx - 8, 82, limit, d);
    }
    scene(ctx, s, k, d, g);
    var gt = g.wide ? g.sh + 8 : g.sh + 90;
    graphs(ctx, 0, gt, w, h - gt, s, k, d);
  }

  /* ---------- labelled still ---------- */
  function polyline(s, k) {
    var span = Math.max(0.1, 4.5 * s.time), from = Math.max(0, k.t - span), limit = I.range(s);
    return k.points.filter(function (p) { return p[0] >= from; }).map(function (p) {
      return (100 + (p[0] - from) / span * 290).toFixed(1) + ',' + (252 - Math.max(-1, Math.min(1, I.volts(s, p[2]) / limit)) * 32).toFixed(1);
    }).join(' ');
  }
  // Text and graph that both stills share.
  ECD.scope.still = function (box, set, s, k, d) {
    set('now', I.signedText(d.emf));
    set('circuit', !s.closed && !d.past ? 'Open: no current' : d.current ? 'Closed: current flows' : d.past ? 'Last step: current flowed' : 'Closed: no current');
    set('top', '+' + I.range(s) + ' V');
    set('low', '−' + I.range(s) + ' V');
    box.querySelector('[data-graph]').setAttribute('points', polyline(s, k));
  };
  function still(box, s) {
    var set = ECD.stills.use(box, 'still-magnet-coil'), k = s.magnet, d = I.derive(s, 'magnet');
    ECD.scope.still(box, set, s, k, d);
    box.querySelector('[data-magnet]').setAttribute('transform', 'translate(' + (65 + 220 * k.place).toFixed(1) + ' 0)');
    set('near', d.show !== 0);
    set('a', d.poles.A);
    set('b', d.poles.B);
    set('in', k.move > 0);
    set('out', k.move < 0);
  }

  function mount(el, config) {
    var store = config.store, travel = 200;
    var hand = ECD.dragToMove(store, 'magnet', function () { return 1 / travel; });
    var view = V.viewport(el, {
      draw: function (ctx, w, h) { travel = plan(w, h).travel; draw(ctx, w, h, store.get()); },
      still: function (box) { still(box, store.get()); },
      grab: hand.grab, drag: hand.drag
    });
    var off = store.subscribe(view.request);
    return { viewport: view, dispose: function () { off(); view.dispose(); } };
  }
  ECD.magnetCoil = { draw: draw, plan: plan };
  V.register('magnet-coil', mount);
})(typeof globalThis !== 'undefined' ? globalThis : this);
