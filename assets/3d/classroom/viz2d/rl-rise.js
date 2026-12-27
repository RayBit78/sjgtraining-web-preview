/* ENG-EMT-001 · viz2d/rl-rise.js
   LESSON-EM-03 Teach picture: supply, resistance and coil in one loop, with current and back-EMF graphs.
   Also holds the graphs, arrow strip and still updates shared with viz3d/core-rig.js (ECD.rl).
   Copper = current, purple = back-EMF, teal = field. Every value comes from math/inductance.js. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};
  var L = ECD.inductance, V = ECD.viz, S = ECD.scope, P = ECD.palette, plain = ECD.induction.plain, TAU = Math.PI * 2;

  function dashed(ctx, pts, colour, width, dash) {
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.setLineDash(dash || [5, 4]);
    S.path(ctx, pts, colour, width);
    ctx.restore();
  }
  function arrow(ctx, x0, x1, y, colour, thick) {
    var way = Math.sign(x1 - x0), size = thick * 2.1;
    S.path(ctx, [[x0, y], [x1 - way * size * 1.1, y]], colour, thick);
    V.head(ctx, x1 - way * size, y, way, 0, size, colour);
  }

  /* ---------- current and back-EMF against time ----------
     Pale line = the whole graph for this coil. Strong line = up to the time picked. */
  function graphs(ctx, x, y, w, h, s, ghost) {
    var d = L.derive(s), m = L.MODES[s.mode], fall = s.mode === 'fall', limit = L.range(s.mode), most = L.LIMITS.amps.max;
    var left = x + 50, wide = w - 62, foot = 18, each = (h - foot) / 2, all = L.trace(s), so = L.trace(s, s.core, s.t);
    var other = ghost ? L.trace(s, s.core === 'iron' ? 'air' : 'iron') : null, small = each < 95;
    function X(t) { return left + t / m.span * wide; }
    [
      { name: 'Current, A', note: fall ? '' : 'Final ' + plain(s.amps) + ' A', colour: P.current, tint: 'rgba(169,75,18,0.10)', at: 1, low: 0, top: most, now: d.amps },
      { name: 'Back-EMF, V', note: ECD.induction.signedText(d.emf), colour: P.volts, tint: 'rgba(90,58,156,0.13)', at: 2, low: fall ? 0 : -limit, top: fall ? limit : 0, now: d.emf }
    ].forEach(function (g, row) {
      var t = y + row * each + 21, b = y + (row + 1) * each - 7, used = [];
      function Y(v) { return b - (v - g.low) / (g.top - g.low) * (b - t); }
      function line(pts) { return pts.map(function (p) { return [X(p[0]), Y(p[g.at])]; }); }
      function tick(v, colour) {
        var at = Y(v);
        if (used.some(function (u) { return Math.abs(u - at) < 13; })) return;
        used.push(at);
        V.label(ctx, (v < 0 ? '−' : v > 0 && row ? '+' : '') + plain(Math.abs(v), 2), left - 6, at, { size: 12, align: 'right', weight: colour ? 700 : 500, colour: colour });
      }
      ctx.fillStyle = '#fff';
      ctx.fillRect(left, t, wide, b - t);
      for (var n = 1; n < 5; n++) S.path(ctx, [[left + wide * n / 5, t], [left + wide * n / 5, b]], '#eaf0f2', 1);
      [g.low, g.top].forEach(function (v) { S.path(ctx, [[left, Y(v)], [left + wide, Y(v)]], v ? '#d5dee2' : '#7d8d95', v ? 1 : 1.5); tick(v); });
      S.path(ctx, [[left, t], [left, b]], '#7d8d95', 1.5);
      V.label(ctx, g.name, left, t - 11, { size: 13, weight: 700, align: 'left', colour: g.colour });
      if (g.note) V.label(ctx, g.note, left + wide, t - 11, { size: 13, weight: 700, align: 'right', colour: row ? g.colour : P.soft });

      ctx.save();
      ctx.beginPath();
      ctx.rect(left - 1, t - 3, wide + 8, b - t + 6);
      ctx.clip();
      ctx.lineJoin = 'round';
      if (!row && !fall) dashed(ctx, [[left, Y(s.amps)], [left + wide, Y(s.amps)]], P.soft, 1.2, [2, 4]);
      if (other) dashed(ctx, line(other), P.soft, 1.8, [6, 5]);
      var done = line(so);
      S.fill(ctx, [[left, Y(0)]].concat(done, [[X(s.t), Y(0)]]), g.tint);
      ctx.globalAlpha = 0.38;
      S.path(ctx, line(all), g.colour, 2.5);
      ctx.globalAlpha = 1;
      S.path(ctx, done, g.colour, 3);
      ctx.restore();

      if (!row && !fall) { // one time constant: 63% of the final current
        var share = s.amps * L.risen(d.tau, d.tau), tx = X(d.tau), ty = Y(share);
        dashed(ctx, [[left, ty], [tx, ty], [tx, b]], P.ink, 1.6);
        S.disc(ctx, tx, ty, 5, '#fff', P.ink);
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        tick(share, P.ink);
        // In the clear space under the curve, or above the line when the curve sits low.
        V.label(ctx, '63% at τ' + (small && w < 330 ? '' : ' = ' + plain(d.tau, 5) + ' s'), tx + 10, b - ty > 22 ? Math.min(ty + 15, (ty + b) / 2) : Y(s.amps) - 13, { size: 13, weight: 700, align: 'left' });
      }
      dashed(ctx, [[X(s.t), t], [X(s.t), b]], 'rgba(20,35,43,0.35)', 1, [2, 3]);
      if (row && s.t > 0 && !d.live) S.disc(ctx, X(s.t), Y(0), 4.5, g.colour, '#fff');
      else S.disc(ctx, X(s.t), Y(g.now), 4.5, g.colour, '#fff');
      if (row && other) V.label(ctx, 'Dashed: ' + (s.core === 'iron' ? 'air' : 'iron') + ' core', left + wide - 6, fall ? t + 13 : b - 12, { size: 12, align: 'right', colour: P.soft });
    });
    var base = y + h - 9;
    V.label(ctx, '0 s', left, base, { size: 12, weight: 500 });
    V.label(ctx, plain(m.span / 2, 4) + ' s', X(m.span / 2), base, { size: 12, weight: 500 });
    V.label(ctx, plain(m.span, 4) + ' s', left + wide, base, { size: 12, weight: 500, align: 'right' });
  }

  /* ---------- two arrows along the wire: current, and the push against or along with it ---------- */
  function strip(ctx, x, y, w, h, s, d) {
    var row = h / 2, names = w > 270 ? 112 : 104, x0 = x + names, mid = (x0 + x + w - 8) / 2, reach = (x + w - 8 - x0), limit = L.range(s.mode);
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = P.line;
    ctx.lineWidth = 1;
    ctx.stroke();
    [['Current' + (d.trend > 0 ? ' rising' : d.trend < 0 ? ' falling' : ''), P.current, d.amps >= 0.005 ? 1 : 0, d.amps / L.LIMITS.amps.max],
      ['Back-EMF', P.volts, d.push, Math.abs(d.emf) / limit]].forEach(function (r, i) {
      var cy = y + row * (i + 0.5), half = Math.max(14, reach * Math.min(1, r[3]) / 2 * 0.98);
      V.label(ctx, r[0], x + 8, cy, { size: 13, weight: 700, align: 'left', colour: r[1], halo: false });
      if (r[2]) arrow(ctx, mid - r[2] * half, mid + r[2] * half, cy, r[1], row > 19 ? 5 : 4);
      else V.label(ctx, 'None', mid, cy, { size: 13, weight: 500, colour: P.soft, halo: false });
    });
  }

  /* ---------- circuit ---------- */
  function resistor(ctx, x, y, w) {
    ctx.beginPath();
    ctx.rect(x - w / 2, y - 9, w, 18);
    ctx.fillStyle = S.blend(ctx, 0, y - 9, 0, y + 9, ['#f7e6cf', '#d8b98e', '#a8865a']);
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    V.label(ctx, L.OHMS + ' Ω', x, y + 1, { size: 13, weight: 700, halo: false });
  }
  function supply(ctx, x, y, s, d) {
    ctx.fillStyle = '#f8fafb';
    if (s.mode === 'fall') { // the supply is being turned down, so it is not drawn as a battery
      S.disc(ctx, x, y, 15, '#fff', P.ink);
      S.path(ctx, [[x, y + 8], [x, y - 2]], P.ink, 2.5);
      V.head(ctx, x, y - 5, 0, -1, 6, P.ink);
      V.label(ctx, 'Current', x - 21, y - 8, { size: 13, align: 'right' });
      V.label(ctx, 'control', x - 21, y + 8, { size: 13, align: 'right' });
      return;
    }
    ctx.fillRect(x - 3, y - 11, 6, 22);
    ctx.lineCap = 'butt';
    S.path(ctx, [[x - 15, y - 11], [x + 15, y - 11]], P.ink, 2.5);
    S.path(ctx, [[x - 8, y - 4], [x + 8, y - 4]], P.ink, 5);
    S.path(ctx, [[x - 15, y + 4], [x + 15, y + 4]], P.ink, 2.5);
    S.path(ctx, [[x - 8, y + 11], [x + 8, y + 11]], P.ink, 5);
    ctx.lineCap = 'round';
    V.label(ctx, '+', x + 11, y - 22, { size: 16, weight: 700 });
    V.label(ctx, plain(d.supply) + ' V DC', x - 21, y, { size: 13, weight: 700, align: 'right' });
  }

  // Teal loops through the core and back round the outside. More show as the flux grows.
  function field(ctx, cx, cy, half, r, up, down, level) {
    var gap = r * 0.6;
    for (var k = 1; k <= 4; k++) {
      var show = Math.max(0, Math.min(1, level - k + 1));
      if (!show) continue;
      [-1, 1].forEach(function (side) {
        var room = side < 0 ? up : down, lift = r + 6 + (room - 10) * k / 4, inner = side * gap * (1 - k / 5), ex = half * (0.24 + 0.09 * k);
        ctx.globalAlpha = show * 0.85;
        ctx.beginPath();
        ctx.moveTo(cx + half, cy + inner);
        ctx.bezierCurveTo(cx + half + ex, cy + inner, cx + half + ex * 0.6, cy + side * lift, cx, cy + side * lift);
        ctx.bezierCurveTo(cx - half - ex * 0.6, cy + side * lift, cx - half - ex, cy + inner, cx - half, cy + inner);
        ctx.strokeStyle = P.field;
        ctx.lineWidth = 1.7;
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
  }

  function coil(ctx, cx, cy, half, r, s, d) {
    var loops = s.turns / L.PER_LOOP, rx = r * 0.24, thick = Math.max(4, Math.min(8, half / loops * 0.85)), iron = s.core === 'iron', rod = r * 0.6, out = half + r * 0.4, i;
    function at(n) { return cx - half + thick + (2 * half - 2 * thick) * n / (loops - 1); }
    function bow(x, near, colour, width) {
      ctx.beginPath();
      ctx.ellipse(x, cy, rx, r, 0, -Math.PI / 2, Math.PI / 2, !near);
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    for (i = 0; i < loops; i++) { bow(at(i), false, '#4d2008', thick + 1.5); bow(at(i), false, '#8d4a20', thick - 0.5); }
    ctx.beginPath();
    ctx.ellipse(cx - out, cy, rx * 0.6, rod, 0, Math.PI / 2, -Math.PI / 2);
    ctx.ellipse(cx + out, cy, rx * 0.6, rod, 0, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fillStyle = iron ? S.blend(ctx, 0, cy - rod, 0, cy + rod, ['#7d8a91', '#d5dde1', '#a3b0b6', '#5b6870']) : 'rgba(214,226,232,0.45)';
    ctx.fill();
    ctx.strokeStyle = iron ? '#3f4c54' : '#8fa0a9';
    ctx.lineWidth = 1.3;
    if (!iron) ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (iron) for (i = -2; i <= 2; i++) S.path(ctx, [[cx - out, cy + rod * i / 3], [cx + out, cy + rod * i / 3]], 'rgba(40,52,60,0.28)', 1);
    ctx.beginPath();
    ctx.ellipse(cx + out, cy, rx * 0.6, rod, 0, 0, TAU);
    ctx.fillStyle = iron ? '#c3cdd2' : '#f3f7f8';
    ctx.fill();
    ctx.stroke();
    var level = d.level;
    if (level > 0.05) { // the same field on its way through the core
      ctx.globalAlpha = Math.min(1, level);
      S.path(ctx, [[cx - half * 0.86, cy], [cx + half * 0.86, cy]], P.field, 2.4);
      ctx.globalAlpha = 1;
    }
    var shine = S.blend(ctx, 0, cy - r, 0, cy + r, ['#8f4a1f', '#e59a62', '#d07a3d', '#b5602a', '#7c3a14']);
    for (i = 0; i < loops; i++) { bow(at(i), true, P.copperDark, thick + 2); bow(at(i), true, shine, thick); }
    if (level > 0.05) {
      ctx.globalAlpha = Math.min(1, level);
      V.head(ctx, cx + out - 3, cy, 1, 0, 8, '#fff');
      V.head(ctx, cx + out - 3, cy, 1, 0, 6.5, P.field);
      ctx.globalAlpha = 1;
    }
    if (d.amps >= 0.005) { // current down the near side gives a field to the right (right-hand rule)
      for (i = 1; i < loops; i += 3) { V.head(ctx, at(i) + rx, cy + r * 0.3, 0, 1, Math.max(6, thick), '#fff'); V.head(ctx, at(i) + rx, cy + r * 0.3, 0, 1, Math.max(4.4, thick * 0.72), P.copperDark); }
    }
    return { a: at(0), b: at(loops - 1) };
  }

  function circuit(ctx, x, y, w, h, s, d, wide) {
    var bar = wide ? 56 : 38, xl = x + 20, xr = x + w - 26, top = y + (wide ? 34 : 15), low = y + h - bar - (wide ? 22 : 6), room = low - top;
    var r = Math.min(room * (wide ? 0.2 : 0.28), 56), half = w * (wide ? 0.24 : 0.2), cx = x + w * (wide ? 0.43 : 0.38), cy = low - r - (wide ? room * 0.12 : 0), foot = cy + r;
    d.level = 4 * Math.sqrt(L.fluxShare(s, d.amps));
    field(ctx, cx, cy, half + r * 0.4, r, cy - r - top - (wide ? 34 : 4), wide ? low - foot + 4 : 8, d.level);
    var loops = s.turns / L.PER_LOOP, thick = Math.max(4, Math.min(8, half / loops * 0.85)), a = cx - half + thick, b = cx + half - thick;
    S.wire(ctx, [[b, foot], [xr, foot], [xr, top], [xl, top], [xl, foot], [a, foot]], 3.5);
    if (d.level > 1) [1, 2, 3, 4].forEach(function (k) { // outside, the field runs back to the left
      var show = Math.max(0, Math.min(1, d.level - k + 1)), up = cy - r - 6 - (cy - r - top - (wide ? 34 : 4) - 10) * k / 4;
      if (!show || !wide && k % 2) return;
      ctx.globalAlpha = show;
      V.head(ctx, cx, up, -1, 0, 6.5, P.field);
      ctx.globalAlpha = 1;
    });
    coil(ctx, cx, cy, half, r, s, d);
    var sx = xl + (xr - xl) * (wide ? 0.72 : 0.78), rxx = xl + (xr - xl) * (wide ? 0.3 : 0.3);
    // Switch, already closed at 0 s.
    ctx.fillStyle = '#f8fafb';
    ctx.fillRect(sx - 18, top - 4, 36, 8);
    S.path(ctx, [[sx - 18, top], [sx + 18, top]], P.ink, 3.5);
    S.disc(ctx, sx - 18, top, 4, '#fff', P.ink);
    S.disc(ctx, sx + 18, top, 4, '#fff', P.ink);
    if (wide) V.label(ctx, 'Switch closed', sx, top - 17, { size: 13 });
    resistor(ctx, rxx, top, wide ? 64 : 46);
    supply(ctx, xr, (top + foot) / 2 + (wide ? 0 : 2), s, d);
    if (d.amps >= 0.005) [[(sx + rxx) / 2, top, -1, 0], [xl, (top + foot) / 2, 0, 1]].forEach(function (p) {
      V.head(ctx, p[0], p[1], p[2], p[3], 10, '#fff');
      V.head(ctx, p[0], p[1], p[2], p[3], 7.5, P.copperDark);
    });
    if (wide) V.label(ctx, s.turns + ' turns, ' + L.coreName(s), cx, low + 9, { size: 13, weight: 700 });
    strip(ctx, x + 6, y + h - bar, w - 12, bar - 2, s, d);
  }

  function draw(ctx, w, h, s) {
    var d = L.derive(s), wide = w >= 660;
    ctx.lineCap = ctx.lineJoin = 'round';
    if (wide) {
      circuit(ctx, 0, 6, w * 0.45, h - 14, s, d, true);
      graphs(ctx, w * 0.45 + 4, 6, w * 0.55 - 4, h - 10, s, false);
    } else {
      var tall = h * 0.46;
      circuit(ctx, 0, 0, w, tall, s, d, false);
      graphs(ctx, 0, tall + 2, w, h - tall - 3, s, false);
    }
  }

  /* ---------- labelled stills ---------- */
  // Same numbers as the drawn graphs, fitted to the boxes in index.html.
  function still(box, id, s) {
    var set = ECD.stills.use(box, id), d = L.derive(s), fall = s.mode === 'fall', span = L.MODES[s.mode].span, limit = L.range(s.mode);
    function X(t) { return 60 + t / span * 330; }
    function YA(a) { return 212 - a / L.LIMITS.amps.max * 42; }
    function YE(e) { return fall ? 280 - e / limit * 40 : 240 - e / limit * 40; }
    function pts(k, Y) { return L.trace(s).map(function (p) { return X(p[0]).toFixed(1) + ',' + Y(p[k]).toFixed(1); }).join(' '); }
    function put(name, more) { Object.keys(more).forEach(function (k) { box.querySelector('[data-' + name + ']').setAttribute(k, more[k]); }); }
    put('amps', { points: pts(1, YA) });
    put('volts', { points: pts(2, YE) });
    put('dot-a', { cx: X(s.t), cy: YA(d.amps) });
    put('dot-e', { cx: X(s.t), cy: YE(d.live ? d.emf : 0) });
    put('zero', { d: 'M60 ' + YE(0) + 'H390' });
    var share = s.amps * L.risen(d.tau, d.tau);
    put('mark', { d: 'M60 ' + YA(share).toFixed(1) + 'H' + X(d.tau).toFixed(1) + 'V212' });
    set('mark', !fall);
    set('sixty', !fall);
    set('now-a', L.ampsText(d.amps));
    set('now-e', ECD.induction.signedText(d.emf));
    set('ends', '0 to ' + plain(span) + ' s');
    set('rise', !fall); set('fall', fall);
    set('supply', plain(d.supply) + ' V');
    set('coil', s.turns + ' turns, ' + L.coreName(s));
    set('henries', plain(d.henries) + ' H');
    set('iron', s.core === 'iron'); set('air', s.core !== 'iron');
    set('with', d.push > 0); set('against', d.push < 0); set('none', !d.push);
    set('flow', d.amps >= 0.005);
    var loops = s.turns / L.PER_LOOP;
    box.querySelectorAll('[data-loop]').forEach(function (n, i) {
      n.style.display = i < loops ? '' : 'none';
      n.setAttribute('transform', 'translate(' + (i * 150 / (loops - 1)).toFixed(1) + ' 0)');
    });
  }

  function mount(el, config) {
    var store = config.store;
    var view = V.viewport(el, {
      draw: function (ctx, w, h) { draw(ctx, w, h, store.get()); },
      still: function (box) { still(box, 'still-rise', store.get()); }
    });
    var off = store.subscribe(view.request);
    return { viewport: view, dispose: function () { off(); view.dispose(); } };
  }
  ECD.rl = { graphs: graphs, strip: strip, still: still, draw: draw };
  V.register('rl-rise', mount);
})(typeof globalThis !== 'undefined' ? globalThis : this);
