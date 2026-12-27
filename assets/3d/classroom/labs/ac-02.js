/* LESSON-AC-02 · Reading AC with instruments and the CRO.
   One signal, starting at 340 V peak to peak and 50 Hz, feeds the CRO screen and the instrument bench.
   Scope settings change the size of the picture. They never change the signal. */
(function () {
  'use strict';
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js
  var RAD = Math.PI / 180, TAU = Math.PI * 2;
  var INK = '#14232b', SOFT = '#4c5d66', TEAL = '#0a6a80', AMBER = '#8a4b00', LINE = '#c2cdd2', PALE = '#f4f8f9';
  var DC = 100, OHMS = 24, COLS = 10, ROWS = 8;
  var METERS = [['multi', 'Multimeter'], ['clamp', 'Clamp meter'], ['cro', 'CRO']];
  var PLACES = [['both', 'Both conductors', 'Both wires'], ['one', 'One conductor', 'One wire'], ['across', 'Terminals']];
  var hits = []; // tap areas from the last bench drawing, in 0..1 positions

  function num(v, places) { return String(Number(v.toFixed(places === undefined ? 1 : places)) + 0).replace('-', '−'); }
  function name(list, key) { return list.filter(function (p) { return p[0] === key; })[0][1]; }
  function rms(peak) { return peak / Math.SQRT2; }

  function model(s) {
    var vdiv = Number(s.vdiv), tdiv = Number(s.tdiv), dc = s.signal === 'dc', height = s.count === 'height';
    var tall = (dc ? DC : s.vpp) / vdiv, period = s.period, wide = period / tdiv;
    var total = height ? tall : dc ? 0 : wide, across = s.phase / 360 * COLS, ms = across * tdiv;
    var volts = dc ? DC : s.vpp / 2 * Math.sin(ms / period * TAU);
    // Position control: when counting height, the lowest point of the trace sits on a grid line.
    var zero = dc || !height ? 0 : tall / 2 - Math.ceil(tall / 2 - 1e-9);
    // Bench.
    var vrms = rms(s.vpp / 2), amps = vrms / OHMS, fits = s.meter === 'clamp' ? s.place !== 'across' : s.place === 'across';
    var on = Boolean(s.power && s.checked && fits), want = { volts: 'multi', amps: 'clamp', shape: 'cro' }[s.job];
    var reading = !s.checked ? 'Check it first' : !fits ? 'No valid reading' : !on ? 'Supply is off'
      : s.meter === 'multi' ? num(vrms) + ' V RMS' : s.meter === 'cro' ? s.vpp + ' V peak to peak' : s.place === 'one' ? amps.toFixed(1) + ' A RMS' : '0.0 A';
    var right = s.meter === want, home = s.meter === 'clamp' ? 'one' : 'across';
    var next = !s.checked ? 'Check instrument and leads' : !fits ? (s.meter === 'clamp' ? 'Clamp one conductor' : 'Move probes to terminals') : !on ? 'Turn simulated supply on' : 'Turn simulated supply off';
    var tip = !right ? { volts: 'Voltage job: pick the multimeter', amps: 'Current job: pick the clamp meter', shape: 'Wave shape job: pick the CRO' }[s.job]
      : !fits ? (s.meter === 'clamp' ? 'A clamp goes around one conductor' : 'Probes go across the two terminals')
        : s.meter === 'clamp' && s.place === 'both' ? 'Two opposite currents cancel. Clamp one'
          : !s.checked ? 'Right choice. Check it before use' : !on ? 'Checked and placed. Supply still off' : 'Right instrument, right place';
    return {
      dc: dc, vdiv: vdiv, tdiv: tdiv, height: height, tall: tall, wide: wide, period: period, total: total, across: across, ms: ms, volts: volts, zero: zero,
      counted: Math.min(total, Math.floor(s.phase / 36 + 1e-9) + 1), vrms: vrms, amps: amps, fits: fits, on: on, right: right, home: home,
      done: on && right && s.place === home, reading: reading, next: next, tip: tip,
      vpp: s.vpp, hz: 1000 / period
    };
  }

  // ---------- drawing helpers ----------
  function label(c, text, x, y, o) {
    o = o || {};
    var size = o.size || 13, align = o.align || 'center', max = o.max || 1e4, wide, left;
    function font() { c.font = (o.bold ? '700 ' : '600 ') + size + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; }
    font();
    while (size > 10 && c.measureText(text).width > max) { size -= 0.5; font(); }
    if (o.back) {
      wide = c.measureText(text).width; left = align === 'center' ? x - wide / 2 : align === 'right' ? x - wide : x;
      c.fillStyle = o.back; c.fillRect(left - 4, y - size * 0.72, wide + 8, size * 1.44);
    }
    c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = o.colour || INK; c.fillText(text, x, y);
  }
  // Left-aligned words over as many lines as they need.
  function wrapped(c, text, x, y, o) {
    var row = '';
    c.font = '700 ' + o.size + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
    var rows = text.split(' ').reduce(function (all, word) {
      var more = row ? row + ' ' + word : word;
      if (row && c.measureText(more).width > o.max) { all.push(row); row = word; } else row = more;
      return all;
    }, []).concat(row);
    rows.forEach(function (line, n) { label(c, line, x, y + n * o.size * 1.3, { align: 'left', size: o.size, bold: true, colour: o.colour, max: o.max }); });
  }
  function path(c, pts, close) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    if (close) c.closePath();
  }
  function stroke(c, pts, colour, width, dash, cap) {
    c.save(); c.lineCap = cap || 'round'; c.lineJoin = 'round'; c.setLineDash(dash || []);
    path(c, pts); c.strokeStyle = colour; c.lineWidth = width; c.stroke(); c.restore();
  }
  function fill(c, pts, colour, edge, width) {
    path(c, pts, true); c.fillStyle = colour; c.fill();
    if (edge) { c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = width || 1; c.stroke(); }
  }
  function disc(c, x, y, r, colour, edge, width) {
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = colour; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = width || 1.5; c.stroke(); }
  }
  function panel(c, x, y, w, h, r, colour, edge) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    c.fillStyle = colour; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = 1.5; c.stroke(); }
  }

  // ---------- 2D: the CRO screen ----------
  function working(s, d) {
    if (d.dc) return {
      high: [num(d.tall, 2) + ' div × ' + d.vdiv + ' V/div', '= ' + DC + ' V DC, above zero'],
      wide: ['Flat line, so no cycle', 'DC has no period to count']
    };
    return {
      high: [num(d.tall) + ' div × ' + d.vdiv + ' V/div', '= ' + d.vpp + ' V peak to peak'],
      wide: [num(d.wide) + ' div × ' + d.tdiv + ' ms/div', '= ' + num(d.period) + ' ms for one cycle']
    };
  }

  function drawScreen(c, x, y, cell, s, d) {
    var w = cell * COLS, h = cell * ROWS, mid = y + h / 2, i, n, pts = [], sum;
    function px(div) { return x + div * cell; }
    function py(div) { return mid - div * cell; } // divisions above the centre line
    function trace(div) { return d.zero + (d.dc ? d.tall : d.tall / 2 * Math.sin(div * d.tdiv / d.period * TAU)); }
    var glass = c.createLinearGradient(x, y, x + w, y + h);
    glass.addColorStop(0, '#12383a'); glass.addColorStop(1, '#061c20');
    c.fillStyle = glass; c.fillRect(x, y, w, h);

    var low = d.dc ? 0 : d.zero - d.tall / 2, high = low + d.tall, col = 4, row = -4;
    // Every counted division is tinted from the start. The bright ones are counted so far.
    function light(from, size, bright) {
      c.fillStyle = bright ? 'rgba(255,196,61,0.50)' : 'rgba(255,196,61,0.15)';
      if (d.height) c.fillRect(px(col), py(low + from + size), cell, size * cell);
      else c.fillRect(px(from), py(row + 1), size * cell, cell);
    }
    for (n = 0; n < d.total - 1e-9; n++) light(n, Math.min(1, d.total - n), n < d.counted - 1e-9);
    for (i = 0; i <= COLS; i++) stroke(c, [[px(i), y], [px(i), y + h]], i === 5 ? 'rgba(190,232,226,0.62)' : 'rgba(160,212,205,0.30)', 1, null, 'butt');
    for (i = -4; i <= 4; i++) stroke(c, [[x, py(i)], [x + w, py(i)]], i ? 'rgba(160,212,205,0.30)' : 'rgba(190,232,226,0.62)', 1, null, 'butt');
    // Five small steps in every division, 0.2 each.
    for (i = 0; i <= COLS * 5; i++) stroke(c, [[px(i / 5), mid - 2.5], [px(i / 5), mid + 2.5]], 'rgba(190,232,226,0.6)', 1, null, 'butt');
    for (i = -20; i <= 20; i++) stroke(c, [[px(5) - 2.5, py(i / 5)], [px(5) + 2.5, py(i / 5)]], 'rgba(190,232,226,0.6)', 1, null, 'butt');

    if (d.height) {
      stroke(c, [[x, py(high)], [x + w, py(high)]], '#ffc43d', 1.5, [6, 4]);
      stroke(c, [[x, py(low)], [x + w, py(low)]], '#ffc43d', 1.5, [6, 4]);
    } else if (!d.dc) {
      stroke(c, [[px(0) + 1, y], [px(0) + 1, y + h]], '#ffc43d', 1.8, [6, 4]);
      stroke(c, [[px(d.wide) - (d.wide === COLS ? 1 : 0), y], [px(d.wide) - (d.wide === COLS ? 1 : 0), y + h]], '#ffc43d', 1.8, [6, 4]);
    }

    for (i = 0; i <= 200; i++) pts.push([px(i / 20), py(trace(i / 20))]);
    stroke(c, pts, 'rgba(116,240,176,0.72)', 2.2);
    var drawn = pts.filter(function (p) { return p[0] <= px(d.across); });
    drawn.push([px(d.across), py(trace(d.across))]);
    stroke(c, drawn, '#a8ffd0', 3.2);
    disc(c, px(d.across), py(trace(d.across)), 9, 'rgba(190,255,220,0.28)'); disc(c, px(d.across), py(trace(d.across)), 4.5, '#ffffff');

    // Numbers go on after the trace so they stay readable.
    var size = Math.max(11, Math.min(15, cell * 0.4)), dark = 'rgba(6,28,32,0.82)';
    for (n = 0; n < Math.min(d.total, d.counted) - 1e-9; n++) {
      var part = Math.min(1, d.total - n), text = part > 0.999 ? String(n + 1) : '+' + num(part);
      if (d.height) label(c, text, px(col) + (part > 0.999 ? cell / 2 : -cell * 0.55), py(low + n + part / 2), { size: size, bold: true, colour: '#fff3cf', back: dark });
      else label(c, text, px(n + part / 2), py(row + 0.5), { size: size, bold: true, colour: '#fff3cf', back: dark });
    }
    // Zero marker moves with the trace, as it does on a real instrument.
    fill(c, [[x + 1, py(d.zero) - 5], [x + 9, py(d.zero)], [x + 1, py(d.zero) + 5]], '#ffffff');
    label(c, '0 V', x + 13, py(d.zero) - 9, { size: 11, align: 'left', colour: '#ffffff', back: dark });
    sum = d.height ? num(d.tall, 2) + ' div high' : d.dc ? 'No cycle' : num(d.wide) + ' div per cycle';
    label(c, sum, x + w - 7, y + 12, { size: Math.max(12, size), bold: true, align: 'right', colour: '#ffd978', back: dark });
    c.strokeStyle = '#02090b'; c.lineWidth = 2; c.strokeRect(x, y, w, h);
  }

  function draw2(c, w, h, s, d) {
    var lines = working(s, d), wide = w >= 560, cell, x, y, side, foot;
    c.save();
    if (wide) {
      cell = Math.max(12, Math.min((h - 32) / ROWS, w * 0.56 / COLS)); x = 16; y = (h - cell * ROWS) / 2;
      panel(c, 4, y - 12, cell * COLS + 24, cell * ROWS + 24, 12, '#33464f', '#14232b');
      drawScreen(c, x, y, cell, s, d);
      side = x + cell * COLS + 28; foot = w - side - 10;
      var top = Math.max(16, h / 2 - 150);
      label(c, d.dc ? 'DC signal' : 'AC signal', side, top, { align: 'left', size: 17, bold: true, max: foot });
      label(c, d.vdiv + ' V/div up,  ' + d.tdiv + ' ms/div across', side, top + 26, { align: 'left', size: 14, colour: SOFT, max: foot });
      [['Height', lines.high, d.height], ['Width', lines.wide, !d.height]].forEach(function (b, i) {
        var by = top + 48 + i * 92;
        panel(c, side - 6, by, foot + 6, 82, 8, b[2] ? '#fff3d6' : '#ffffff', b[2] ? '#b87900' : LINE);
        label(c, b[0], side + 6, by + 16, { align: 'left', size: 13, bold: true, max: foot - 14 });
        label(c, b[1][0], side + 6, by + 39, { align: 'left', size: 14, max: foot - 14 });
        label(c, b[1][1], side + 6, by + 62, { align: 'left', size: 15, bold: true, max: foot - 14 });
      });
      label(c, d.dc ? 'DC level: ' + DC + ' V' : 'RMS: ' + d.vpp / 2 + ' ÷ √2 = ' + num(d.vrms) + ' V', side, top + 250, { align: 'left', size: 15, bold: true, colour: TEAL, max: foot });
      label(c, 'Beam now: ' + num(d.volts) + ' V at ' + num(d.ms) + ' ms', side, top + 276, { align: 'left', size: 14, max: foot });
    } else {
      cell = Math.max(10, Math.min((w - 16) / COLS, (h - 100) / ROWS)); x = (w - cell * COLS) / 2;
      foot = 26 + cell * ROWS + 6; y = 26 + Math.max(0, (h - foot - 68) / 2);
      label(c, (d.dc ? 'DC' : 'AC') + ' signal,  ' + d.vdiv + ' V/div,  ' + d.tdiv + ' ms/div', w / 2, y - 14, { size: 13, bold: true, max: w - 12 });
      panel(c, x - 5, y - 4, cell * COLS + 10, cell * ROWS + 8, 6, '#33464f', '#14232b');
      drawScreen(c, x, y, cell, s, d);
      foot = y + cell * ROWS + 16;
      label(c, 'High: ' + lines.high.join(' ').replace(/ (peak to peak|DC, above zero)$/, ''), w / 2, foot, { size: 12.5, bold: d.height, max: w - 10 });
      label(c, d.dc ? lines.wide[0] : 'Wide: ' + lines.wide.join(' ').replace(' for one cycle', ''), w / 2, foot + 18, { size: 12.5, bold: !d.height, max: w - 10 });
      label(c, 'Beam now: ' + num(d.volts) + ' V at ' + num(d.ms) + ' ms', w / 2, foot + 36, { size: 12.5, colour: TEAL, bold: true, max: w - 10 });
    }
    c.restore();
  }

  // ---------- 3D: instrument bench. x runs along the conductors, y is down, z comes forward ----------
  var WIRE_Y = -0.3, NEAR = -0.2, FAR = -0.5, SPOT = { both: [-0.42, WIRE_Y, -0.35], one: [-0.05, WIRE_Y, NEAR], across: [0.38, WIRE_Y, -0.35] };
  function shade(rgb, light) { return 'rgb(' + rgb.map(function (v) { return Math.round(Math.max(0, Math.min(255, v * light))); }).join(',') + ')'; }
  function pick(meter) { return function (s) { return s.meter === meter ? {} : { meter: meter, checked: false, power: false }; }; }
  function put(place) { return function (s) { return s.place === place ? {} : { place: place, power: false }; }; }
  function after(list, key) { var at = list.map(function (p) { return p[0]; }).indexOf(key); return list[(at + 1) % list.length][0]; }
  function safeStep(s, d) {
    if (!s.checked) return { checked: true, power: false };
    if (!d.fits) return { place: d.home, power: false };
    return { power: !d.on };
  }
  function tap(x, y, s, d) {
    var i, t;
    for (i = 0; i < hits.length; i++) { t = hits[i]; if (x >= t.x0 && x <= t.x1 && y >= t.y0 && y <= t.y1) return t.act(s, d); }
    return {};
  }

  function draw3(c, w, h, s, d, g) {
    var wide = w >= 560, side = wide ? Math.min(250, w * 0.3) : 0, strip = wide ? 0 : 56, chip = 44;
    var sw = w - side, top = chip + 8, sh = h - strip - 2 * (chip + 8);
    // Read the camera tilt from the runtime so the bench always fits.
    var cos = Math.max(0.3, Math.min(1, Math.abs(g.project(0, 100, 0)[1]) / 100)), sin = Math.sqrt(1 - cos * cos);
    var R = Math.max(20, Math.min((sw - 14) / 2.68, sh / (2.62 * sin + 0.72 * cos))), cx = sw / 2;
    var cy = top + sh / 2 + 0.27 * cos * R, items = [], zones = [], i;
    var YAW = -32 * RAD, cosY = Math.cos(YAW), sinY = Math.sin(YAW);
    function at(p) {
      var q = g.project((p[0] * cosY + p[2] * sinY) * R, p[1] * R, (-p[0] * sinY + p[2] * cosY) * R);
      return [cx + q[0], cy + q[1], q[2]];
    }
    function mean(pts) { return pts.reduce(function (t, p) { return t + p[2]; }, 0) / pts.length; }
    function add(z, paint) { items.push({ z: z, paint: paint }); }
    function quad(x0, x1, z0, z1, y) { return [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]].map(at); }
    function upright(x0, x1, y0, y1, z) { return [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]].map(at); }
    // A box shows only the faces turned towards the viewer, so it can be sorted as one piece.
    function box(b, rgb, edge, more) {
      var x0 = b[0], x1 = b[1], y0 = b[2], y1 = b[3], z0 = b[4], z1 = b[5], mid = at([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2])[2];
      function wall(x) { return [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]].map(at); }
      var faces = [[wall(x0), 0.72], [wall(x1), 0.84], [upright(x0, x1, y0, y1, z0), 0.68], [upright(x0, x1, y0, y1, z1), 0.94], [quad(x0, x1, z0, z1, y0), 1.12]].filter(function (f) { return mean(f[0]) > mid; });
      var front = mean(upright(x0, x1, y0, y1, z1)) > mid;
      return { z: mid, paint: function () { faces.forEach(function (f) { fill(c, f[0], shade(rgb, f[1]), edge, 1); }); if (more) more(front); } };
    }
    function rope(pts, colour, edge, width) {
      pts.map(at).forEach(function (p, n, all) {
        if (!n) return;
        add((p[2] + all[n - 1][2]) / 2, function () { stroke(c, [all[n - 1], p], edge, width + 2, null, 'butt'); stroke(c, [all[n - 1], p], colour, width); });
      });
    }
    function shadow(x0, x1, z0, z1) { fill(c, quad(x0 + 0.03, x1 + 0.05, z0 + 0.02, z1 + 0.05, 0), 'rgba(20,35,43,0.20)'); }

    c.save();
    c.fillStyle = PALE; c.fillRect(0, 0, w, h);
    box([-1.1, 1.1, 0, 0.09, -0.75, 0.78], [206, 176, 137], '#8d6c43').paint();
    for (i = 1; i < 5; i++) stroke(c, [[-1.1, 0, -0.75 + i * 0.306], [1.1, 0, -0.75 + i * 0.306]].map(at), 'rgba(110,78,42,0.24)', 1);
    shadow(-1.02, -0.72, -0.58, -0.12); shadow(0.7, 1, -0.58, -0.12); shadow(0.3, 0.46, -0.58, -0.12);
    shadow(-0.84, -0.56, 0.28, 0.7); shadow(0.38, 0.92, 0.36, 0.68);

    // Training circuit: supply, two conductors, terminal block and load.
    items.push(box([-1.02, -0.72, -0.44, 0, -0.58, -0.12], [92, 116, 128], '#263a43', function () {
      var p = at([-0.87, -0.44, -0.25]); disc(c, p[0], p[1], Math.max(3.5, R * 0.03), d.on ? '#d63a2f' : '#dfe6e9', '#14232b', 1.5);
    }));
    items.push(box([0.7, 1, -0.44, 0, -0.58, -0.12], d.on ? [222, 128, 74] : [165, 174, 178], '#4c5d66', function () {
      for (var n = 0; n < 4; n++) stroke(c, [[0.75, -0.44, -0.5 + n * 0.1], [0.95, -0.44, -0.5 + n * 0.1]].map(at), d.on ? '#8d2f10' : '#5f7079', 2);
    }));
    items.push(box([0.3, 0.46, -0.25, 0, -0.58, -0.12], [232, 236, 232], '#61727b'));
    [[NEAR, '#c4262e', '#7c141b', 1], [FAR, '#2c3438', '#000000', -1]].forEach(function (wire) {
      var pts = [], n;
      for (n = 0; n <= 18; n++) pts.push([-0.72 + n * 0.08, WIRE_Y, wire[0]]);
      rope(pts, wire[1], wire[2], Math.max(4, R * 0.045));
      var screw = at([0.38, WIRE_Y - 0.02, wire[0]]);
      add(screw[2] + R * 0.03, function () { disc(c, screw[0], screw[1], Math.max(4, R * 0.036), '#e9d48c', '#5d4a12', 1.4); });
      if (d.on) for (n = 0; n < 9; n++) (function (p) {
        add(p[2] + R * 0.02, function () { disc(c, p[0], p[1], Math.max(1.8, R * 0.014), '#ffffff'); });
      })(at([-0.62 + n * 0.15 - wire[3] * 0.06 * Math.cos(s.phase * RAD), WIRE_Y, wire[0]]));
    });

    // Instruments. The chosen one works, the others wait on the bench.
    var using = s.meter, warn = !d.fits, screen = d.on ? '#c9f2b6' : '#8fa39a';
    items.push(box([-0.84, -0.56, -0.09, 0, 0.28, 0.7], [238, 178, 44], '#6d4a00', function () {
      fill(c, quad(-0.81, -0.59, 0.32, 0.43, -0.09), using === 'multi' ? screen : '#8fa39a', INK, 1);
      var ring = []; for (var n = 0; n < 20; n++) ring.push(at([-0.7 + 0.075 * Math.cos(n * TAU / 20), -0.09, 0.555 + 0.075 * Math.sin(n * TAU / 20)]));
      fill(c, ring, '#263a43', '#000000', 1); stroke(c, [at([-0.7, -0.09, 0.555]), at([-0.74, -0.09, 0.5])], '#ffffff', 2);
    }));
    items.push(box([0.38, 0.92, -0.38, 0, 0.36, 0.68], [128, 148, 158], '#263a43', function (front) {
      if (!front) return;
      fill(c, upright(0.41, 0.75, -0.35, -0.06, 0.68), '#0b2b2e', '#000000', 1.2);
      var pts = [], n, live = d.on && using === 'cro';
      for (n = 0; n <= 50; n++) pts.push(at([0.42 + 0.32 * n / 50, -0.205 - (live ? 0.105 * d.vpp / 340 * Math.sin(n / 50 * 50 / d.period * TAU) : 0), 0.68]));
      stroke(c, pts, live ? '#a8ffd0' : '#4f8a78', live ? 2 : 1.4);
      [-0.3, -0.2, -0.1].forEach(function (y) { var p = at([0.835, y, 0.68]); disc(c, p[0], p[1], Math.max(2, R * 0.024), '#263a43', '#e9eef0', 1); });
    }));
    // Clamp jaw: many short pieces, so it passes behind and in front of the conductor.
    function clampRing(mid, r, flat) {
      var pts = [], n, a;
      for (n = 0; n <= 28; n++) { a = n / 28 * TAU; pts.push(flat ? [mid[0] + r * Math.sin(a), mid[1], mid[2] + r * Math.cos(a)] : [mid[0], mid[1] - r * Math.sin(a), mid[2] + r * Math.cos(a)]); }
      rope(pts, warn && using === 'clamp' ? '#e08a1c' : '#e0592a', '#5b1d07', Math.max(5, R * 0.05));
    }
    function clampBody(x, y, z0) {
      items.push(box([x - 0.08, x + 0.08, y - 0.06, y + 0.06, z0, z0 + 0.38], [66, 82, 92], '#0c161b', function () {
        fill(c, quad(x - 0.06, x + 0.06, z0 + 0.18, z0 + 0.33, y - 0.06), using === 'clamp' ? screen : '#8fa39a', '#000000', 1);
      }));
    }
    if (using === 'clamp') {
      var spot = SPOT[s.place], mid = s.place === 'across' ? [0.38, -0.55, NEAR] : spot, r = s.place === 'both' ? 0.245 : 0.14;
      clampRing(mid, r, false); clampBody(mid[0], mid[1], mid[2] + r);
    } else { clampRing([-0.05, -0.04, 0.25], 0.12, true); clampBody(-0.05, -0.06, 0.38); }
    // Two leads with finger guards and shrouded tips.
    if (using !== 'clamp') {
      var tips = s.place === 'one' ? [[-0.12, WIRE_Y - 0.02, NEAR], [0.06, WIRE_Y - 0.02, NEAR]] : [[SPOT[s.place][0], WIRE_Y - 0.03, NEAR], [SPOT[s.place][0], WIRE_Y - 0.03, FAR]];
      tips.forEach(function (t, k) {
        var from = using === 'multi' ? [-0.56, -0.05, 0.6 - k * 0.1] : [0.38, -0.1, 0.6 - k * 0.12], out = using === 'multi' ? 0.3 : -0.2;
        var grip = [t[0] + 0.05, t[1] - 0.2, t[2] + 0.12], c1 = [from[0] + out, -0.03, from[2]], c2 = [grip[0] + 0.05, grip[1] - 0.1, grip[2] + 0.22], pts = [], n, u, v;
        function mix(a) { return v * v * v * from[a] + 3 * v * v * u * c1[a] + 3 * v * u * u * c2[a] + u * u * u * grip[a]; }
        for (n = 0; n <= 18; n++) { u = n / 18; v = 1 - u; pts.push([mix(0), mix(1), mix(2)]); }
        var colour = k ? '#39444a' : '#d23a3f', edge = k ? '#000000' : '#7c141b';
        rope(pts, colour, edge, Math.max(2.2, R * 0.018));
        function part(a) { return t.map(function (v, n) { return v + (grip[n] - v) * a; }); }
        rope([part(0.22), part(0.6), grip], colour, edge, Math.max(5, R * 0.045));
        rope([part(0), part(0.22)], '#e5eaec', '#33464f', Math.max(2, R * 0.016));
      });
    }
    items.sort(function (a, b) { return a.z - b.z; });
    items.forEach(function (it) { it.paint(); });

    // Labels, tap chips and leader lines stay flat on the screen at every camera angle.
    function near(p, r, act) { zones.push({ x0: (p[0] - r) / w, x1: (p[0] + r) / w, y0: (p[1] - r) / h, y1: (p[1] + r) / h, act: act }); }
    function tag(text, p) {
      var q = at(p); c.font = '700 12px system-ui, -apple-system, "Segoe UI", sans-serif';
      var half = c.measureText(text).width / 2 + 6;
      label(c, text, Math.max(half, Math.min(sw - half, q[0])), Math.max(top + 9, q[1] - 13), { size: 12, bold: true, back: 'rgba(255,255,255,0.90)' });
    }
    tag(d.on ? 'Supply on' : 'Supply off', [-0.87, -0.44, -0.35]); tag('Load ' + OHMS + ' Ω', [0.85, -0.44, -0.35]);
    function chips(list, y, chosen, bad, spotOf, act) {
      var gap = 6, cw = (sw - gap * (list.length + 1)) / list.length;
      list.forEach(function (it, n) {
        var x = gap + n * (cw + gap), hot = it[0] === chosen, p = at(spotOf(it[0])), edgeY = y < h / 2 ? y + chip : y;
        stroke(c, [[x + cw / 2, edgeY], [p[0], p[1]]], hot ? (bad ? AMBER : TEAL) : 'rgba(51,70,79,0.55)', hot ? 1.8 : 1.1, hot ? null : [3, 4]);
        disc(c, p[0], p[1], hot ? 4 : 3, hot ? (bad ? AMBER : TEAL) : '#ffffff', hot ? '#ffffff' : '#33464f', 1.3);
        panel(c, x, y, cw, chip, 7, hot ? (bad ? AMBER : TEAL) : '#ffffff', hot ? (bad ? AMBER : TEAL) : '#6b7d86');
        label(c, cw < 115 && it[2] || it[1], x + cw / 2, y + chip / 2, { size: 13, bold: true, colour: hot ? '#ffffff' : INK, max: cw - 8 });
        zones.unshift({ x0: x / w, x1: (x + cw) / w, y0: y / h, y1: (y + chip) / h, act: act(it[0]) });
        near(p, 22, act(it[0]));
      });
    }
    var parked = { multi: [-0.7, -0.09, 0.64], clamp: using === 'clamp' ? [mid[0], mid[1] - 0.06, mid[2] + r + 0.1] : [-0.05, -0.12, 0.7], cro: [0.65, -0.38, 0.5] };
    chips(PLACES, 4, s.place, warn, function (k) { return SPOT[k]; }, put);
    chips(METERS, h - strip - chip - 4, using, !d.right, function (k) { return parked[k]; }, pick);
    near(at([-0.87, -0.3, -0.35]), 22, safeStep);
    hits = zones;

    // Reading panel.
    var good = d.done ? '#1c6b3a' : d.right && d.fits ? TEAL : AMBER;
    if (wide) {
      c.fillStyle = '#ffffff'; c.fillRect(sw, 0, side, h); stroke(c, [[sw, 0], [sw, h]], LINE, 1.5);
      var lx = sw + 14, lw = side - 26, ly = Math.max(20, h / 2 - 150);
      label(c, name(METERS, using), lx, ly, { align: 'left', size: 16, bold: true, max: lw });
      panel(c, lx - 2, ly + 16, lw + 4, 58, 8, d.on ? '#e4f6da' : '#e6ecee', '#33464f');
      label(c, d.reading, lx + lw / 2, ly + 45, { size: 21, bold: true, max: lw - 10 });
      [[s.checked, 'Checked'], [d.fits, 'Suitable placement'], [d.on, 'Simulated supply on']].forEach(function (row, n) {
        var y = ly + 100 + n * 28;
        disc(c, lx + 8, y, 9, row[0] ? '#1c6b3a' : '#ffffff', row[0] ? '#1c6b3a' : '#6b7d86', 1.6);
        if (row[0]) stroke(c, [[lx + 4, y], [lx + 7, y + 4], [lx + 12.5, y - 4]], '#ffffff', 2);
        label(c, row[1], lx + 26, y, { align: 'left', size: 14, max: lw - 28 });
      });
      label(c, 'Next safe step', lx, ly + 192, { align: 'left', size: 12, colour: SOFT, max: lw });
      wrapped(c, d.next, lx, ly + 212, { size: 14, max: lw });
      wrapped(c, d.tip, lx, ly + 256, { size: 13, colour: good, max: lw });
    } else {
      var sy = h - strip;
      c.fillStyle = '#ffffff'; c.fillRect(0, sy, w, strip); stroke(c, [[0, sy], [w, sy]], LINE, 1.5);
      label(c, name(METERS, using), 8, sy + 17, { align: 'left', size: 13, bold: true, max: w * 0.36 });
      label(c, d.reading, w - 8, sy + 17, { align: 'right', size: 17, bold: true, max: w * 0.56 });
      label(c, d.tip, w / 2, sy + 40, { size: 13, bold: true, colour: good, max: w - 12 });
    }
    c.restore();
  }

  // ---------- words ----------
  function readScreen(s, d) {
    if (d.dc) return [['Line above zero', num(d.tall, 2) + ' div × ' + d.vdiv + ' V/div'], ['DC level', DC + ' V'], ['Cycle', 'none, the line is flat'], ['Beam now', num(d.volts) + ' V at ' + num(d.ms) + ' ms']];
    return [['Height', num(d.tall) + ' div × ' + d.vdiv + ' V/div'], ['Peak to peak', d.vpp + ' V'], ['RMS', num(d.vrms) + ' V'], ['One cycle', num(d.wide) + ' div × ' + d.tdiv + ' ms/div'], ['Period, frequency', num(d.period) + ' ms, ' + num(d.hz) + ' Hz'], ['Beam now', num(d.volts) + ' V at ' + num(d.ms) + ' ms']];
  }
  function describeScreen(s, d) {
    var set = 'CRO screen, 10 divisions wide and 8 high, set to ' + d.vdiv + ' volts per division and ' + d.tdiv + ' milliseconds per division. ';
    var beam = ' The beam is at ' + num(d.ms) + ' milliseconds, showing ' + num(d.volts) + ' volts.';
    if (d.dc) return set + 'A DC signal draws a flat line ' + num(d.tall, 2) + ' divisions above zero, which is ' + DC + ' volts DC. ' + (d.height ? num(d.counted, 2) + ' of ' + num(d.tall, 2) + ' divisions are lit.' : 'There is no cycle width to count.') + beam;
    return set + 'The trace is ' + num(d.tall) + ' divisions from lowest to highest point, which is ' + d.vpp + ' volts peak to peak. One cycle is ' + num(d.wide) + ' divisions wide, which is ' + num(d.period) + ' milliseconds. Counting ' + (d.height ? 'height' : 'cycle width') + ', ' + num(d.counted) + ' of ' + num(d.total) + ' divisions are lit.' + beam;
  }
  function readBench(s, d) {
    return [['Instrument', name(METERS, s.meter)], ['Placed at', name(PLACES, s.place)], ['Supply', d.on ? 'on (simulated)' : 'off'], ['Reading', d.reading], ['Next safe step', d.next], ['Check', d.tip]];
  }
  function describeBench(s, d) {
    var job = { volts: 'measure voltage', amps: 'measure current', shape: 'see the wave shape' }[s.job], where = { across: 'at the two terminals', one: 'at one conductor', both: 'at both conductors together' }[s.place];
    return 'Simulated instrument bench. The job is to ' + job + '. The ' + (s.meter === 'cro' ? 'CRO' : name(METERS, s.meter).toLowerCase()) + ' is ' + where + '. It has ' + (s.checked ? '' : 'not ') + 'been checked. The supply is ' + (d.on ? 'on' : 'off') + '. Reading: ' + d.reading + '. ' + d.tip + '. Next safe step: ' + d.next.toLowerCase() + '.';
  }

  ECD.lab({
    id: 'ac-02',
    outcome: 'The apprentice can choose a suitable instrument (multimeter, clamp meter or CRO), set it up safely, and read peak-to-peak voltage and period from a CRO screen.',
    term: 'CRO means cathode-ray oscilloscope. It draws voltage against time on a grid. Modern digital scopes show the same grid squares. One square is a division, or div.',
    topic: 'reading AC with instruments',
    mapping: 'UEEEL0020 Element 1, PC 1.7 (testing devices checked for correct operation) and Element 2, PC 2.2 (live measurement only under WHS procedures). Range: single-phase and three-phase, choosing correct instruments and taking measurements correctly and accurately. Knowledge: use of a CRO to measure DC and AC voltage levels. Performance: measuring instantaneous, peak, peak-to-peak and period. Links to the virtual instruments in the classroom experiments.',
    notes: [
      { title: 'Pick the instrument for the job', body: ['A multimeter reads voltage with one probe on each of two points. A clamp meter reads current from around one conductor, without breaking into the circuit. A CRO shows the shape of the voltage, its height and its timing.', 'Put a clamp around the supply and return conductors together and their opposite currents cancel. It reads about zero even though current is flowing.', 'On three-phase, voltage is read between two lines or from line to neutral. Current is read one line conductor at a time.'] },
      { title: 'Count the squares', body: ['Up and down is voltage. Count the divisions from the lowest point to the highest, then multiply by the volts per division (V/div). That is peak to peak.', 'Left to right is time. Count the divisions in one full cycle, then multiply by the milliseconds per division (ms/div). That is the period.', 'Each division has five small steps of 0.2. Moving the trace so its lowest point sits on a grid line makes counting easier and does not change its height.'] },
      { title: 'Peak to peak is not the meter reading', body: ['The starting trace is 340 V peak to peak. Its peak is half of that, 170 V, and its RMS value is 120.2 V. A true-RMS multimeter shows 120.2 V.', 'This is a training signal, not mains. A ' + AU.phaseVolts + ' V RMS nominal supply peaks at about ' + num(AU.phaseVolts * Math.SQRT2, 0) + ' V and is about ' + num(2 * AU.phaseVolts * Math.SQRT2, 0) + ' V peak to peak.', AU.note, 'DC draws a flat line. Its distance from the zero line gives the DC voltage. It has no cycle, so it has no period.'] },
      { title: 'Set up safely', body: ['Live conductors can cause electric shock or arc flash. Isolate and prove dead wherever the job allows. Live measurement is done only by authorised people, under WHS (work health and safety) procedures.', 'The earth clip on an ordinary CRO probe may be connected to earth through the instrument. Clipping it to a live point can cause a short circuit. Mains work needs suitably rated isolated or differential measuring equipment.', 'Set the function and range before connecting. Never put a multimeter set to measure current across a supply.'] },
      { title: 'On the job', body: ['On a service call, a workshop power circuit or motor supply is checked with a properly rated meter and scope before any reading is trusted.', 'Trade habit: check the instrument and leads, confirm ratings, and follow isolation and live-testing procedures before measuring. CAT III and CAT IV are measurement categories for different parts of an installation. Use a meter and probes with the right category and voltage rating, with shrouded probes, and follow safe working practice under AS/NZS 4836:2023.', 'This lesson is a simulation. It is not an instruction to work on live equipment.'] }
    ],
    state: { vdiv: '100', tdiv: '5', count: 'height', signal: 'ac', job: 'volts', meter: 'multi', place: 'across', checked: false, power: false, vpp: 340, period: 1000 / AU.hertz },
    controls: [
      { key: 'vdiv', label: 'Volts per division', options: [['50', '50 V'], ['100', '100 V'], ['200', '200 V']], parts: ['teach', 'calc'] },
      { key: 'tdiv', label: 'Time per division', options: [['2', '2 ms'], ['5', '5 ms'], ['10', '10 ms']], parts: ['teach', 'calc'] },
      { key: 'count', label: 'Count', options: [['height', 'Height'], ['width', 'Cycle width']], parts: ['teach'] },
      { key: 'signal', label: 'Signal', options: [['ac', 'AC'], ['dc', 'DC']], parts: ['teach'] },
      { key: 'job', label: 'Job', options: [['volts', 'Voltage'], ['amps', 'Current'], ['shape', 'Wave shape']], parts: ['rig'] },
      { label: 'Next instrument', action: function (s) { return pick(after(METERS, s.meter))(s); }, parts: ['rig'] },
      { label: 'Next placement', action: function (s) { return put(after(PLACES, s.place))(s); }, parts: ['rig'] },
      { label: 'Do next safe step', action: function (s, d) { return safeStep(s, d); }, parts: ['rig'] },
      { key: 'vpp', label: 'Signal, peak to peak', min: 40, max: 400, step: 20, unit: 'V', parts: ['calc'] },
      { key: 'period', label: 'Signal, one cycle', min: 10, max: 20, step: 2, unit: 'ms', parts: ['calc'] }
    ],
    model: model, speed: 45, step: 36,
    teach: {
      lead: 'Count the squares, then multiply by the setting. The settings change the picture, not the voltage.',
      caption: 'The beam draws from left to right, slowed down. Yellow squares light up as they are counted. When counting height, the trace is moved so its lowest point sits on a grid line.',
      hint: 'Step moves the beam one division. Change V/div or ms/div and check that the answer stays the same.',
      draw: draw2, read: readScreen, describe: describeScreen
    },
    rig: {
      title: 'Instrument bench',
      lead: 'Choose a job. Pick the instrument, place it, then follow the safe steps to a reading.',
      caption: 'A simulated, isolated training supply, starting at 120.2 V RMS, feeds an illustrative 24 Ω load. That gives about 5.0 A RMS. White dots show the current changing direction. Not to scale.',
      hint: 'Tap an instrument or a placement, or use the buttons. Changing either one turns the simulated supply off. Try the clamp around both conductors, then around one.',
      studio: { make: 'createBench', idle: function () { return ['exploded']; } }, // nothing on this bench pulls apart
      draw: draw3, read: readBench, describe: describeBench, tap: tap
    },
    calc: {
      title: 'Read a CRO screen',
      intro: 'A CRO is set to 100 V/div and 5 ms/div. The trace is 3.4 divisions from lowest to highest point, and one cycle spans 4 divisions. Find the RMS voltage and the frequency.',
      basis: 'Illustrative arithmetic for a sine wave only, not a safety limit. No standard clause is quoted.',
      steps: [
        { title: 'Write down what you see', math: '3.4 div high at 100 V/div,  4 div per cycle at 5 ms/div', say: 'Read the settings as well as the squares. A count means nothing without its setting.' },
        { title: 'Peak-to-peak voltage', math: 'Vpp = 3.4 × 100 = 340 V', say: 'Vpp is the full height, from the lowest point to the highest.' },
        { title: 'Peak voltage', math: 'Vm = 340 ÷ 2 = 170 V', say: 'Vm is the peak, measured from the zero line. It is half of peak to peak.' },
        { title: 'RMS voltage', math: 'Vrms = 170 ÷ √2 = 120.2 V', say: 'This is what a true-RMS multimeter shows. Dividing by √2 works for a sine wave.' },
        { title: 'Period', math: 'T = 4 × 5 = 20 ms', say: 'T is the time for one full cycle. 20 ms is 0.02 s.' },
        { title: 'Frequency', math: 'f = 1 ÷ 0.02 = 50 Hz', say: 'So the trace shows 120.2 V RMS at 50 Hz. Change milliseconds to seconds before dividing.', answer: true }
      ],
      sum: function (s, d) { return 'Vrms = ' + num(s.vpp / d.vdiv) + ' × ' + d.vdiv + ' ÷ 2 ÷ √2 = ' + num(d.vrms) + ' V,  f = 1000 ÷ (' + num(d.wide) + ' × ' + d.tdiv + ') = ' + num(d.hz) + ' Hz'; },
      status: function (s, d) { return 'This AC trace is ' + num(s.vpp / d.vdiv) + ' divisions high and ' + num(d.wide) + ' divisions per cycle. That is ' + s.vpp + ' V peak to peak, ' + s.vpp / 2 + ' V peak and ' + num(d.vrms) + ' V RMS. One cycle takes ' + s.period + ' ms, so the frequency is ' + num(d.hz) + ' Hz. V/div and ms/div change the squares you count, not the signal.'; }
    },
    check: [
      {
        prompt: 'Which instrument measures current without breaking into the circuit?',
        options: [['multi', 'A multimeter with its probes across the terminals'], ['clamp', 'A clamp meter, clamped around one conductor'], ['pair', 'A clamp meter, clamped around the supply and return conductors together']],
        answer: 'clamp',
        right: 'Correct. A clamp meter, clamped around one conductor, measures current without breaking into the circuit.',
        wrong: { multi: 'Not quite. Probes across the terminals measure voltage. Use a clamp meter, clamped around one conductor.', pair: 'Not quite. The two opposite currents cancel, so it reads about zero. Clamp around one conductor only.' }
      },
      {
        prompt: 'Why must live measurement follow WHS procedures?',
        options: [['accuracy', 'Only to make the reading more accurate'], ['rated', 'A CAT III or CAT IV meter removes all the risk, so the procedure is just paperwork'], ['risk', 'Live conductors can cause electric shock or arc flash. WHS procedures, rated CAT III/IV instruments and shrouded probes control the risk']],
        answer: 'risk',
        right: 'Correct. Live conductors can cause electric shock or arc flash. WHS procedures, rated CAT III/IV instruments and shrouded probes control the risk.',
        wrong: { accuracy: 'Not quite. The main reason is harm to people. Live conductors can cause electric shock or arc flash. WHS procedures, rated CAT III/IV instruments and shrouded probes control the risk.', rated: 'Not quite. A rated meter is only one control. Live conductors can still cause electric shock or arc flash, so WHS procedures, rated CAT III/IV instruments and shrouded probes are used together.' }
      },
      {
        prompt: 'A CRO is set to 50 V/div. A sine wave trace is 6.8 divisions peak to peak. Find Vrms.',
        fields: [{ label: 'RMS voltage', value: 120.2, unit: 'V', aliases: ['volt', 'volts', 'V RMS', 'Vrms'] }],
        right: 'Correct. 6.8 × 50 = 340 V peak to peak. 340 ÷ 2 = 170 V peak. 170 ÷ √2 = 120.2 V RMS.',
        wrong: 'Not quite. Multiply the divisions by the volts per division to get peak to peak. Halve that to get the peak. Then divide by √2 to get RMS.'
      }
    ]
  });
})();
