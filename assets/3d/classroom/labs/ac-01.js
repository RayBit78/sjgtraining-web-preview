/* LESSON-AC-01 · The AC waveform: peak, RMS, average, period.
   One model feeds the heaters, the turning coil and the sums. The coil angle is s.phase; s.angle only turns the camera. */
(function () {
  'use strict';
  var RAD = Math.PI / 180, TAU = Math.PI * 2;
  var INK = '#14232b', SOFT = '#4c5d66', AC = '#a94b12', DC = '#0a6a80', RMS = '#6a3d9a', PALE = '#f4f8f9';
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js
  var OHMS = 57.6;        // practice heater: 1000 W at 240 V, about 918 W at 230 V
  var AVERAGE = 0.637;    // 2 ÷ π, rounded as in the worked example
  var HOTTEST = 600 * 600 / OHMS;
  var rigShape = null;    // last drawn layout, used only to turn a finger position into a coil angle

  function num(v, places) { return String(Number(v.toFixed(places === undefined ? 1 : places)) + 0); }
  // The whiteboard point that opened the 3D machine, kept by shell/app.js. Points 4 and 5 add their own parts beside the coil.
  function linked() { return typeof document === 'undefined' ? 0 : Number(document.documentElement.dataset.linked) || 0; }
  function model(s) {
    var peak = s.volts * Math.SQRT2, acHeat = s.volts * s.volts / OHMS, dcHeat = s.dc * s.dc / OHMS, turned = Math.max(0.001, s.phase * RAD);
    return {
      soFar: AVERAGE * peak * Math.PI / 2 * (1 - Math.cos(turned)) / turned, // running average from 0°: 0.637 × peak at 180°, then back to zero
      peak: peak, pkpk: 2 * peak, average: AVERAGE * peak, period: 1000 / s.hz, now: peak * Math.sin(s.phase * RAD),
      time: 1000 / s.hz * s.phase / 360, acHeat: acHeat, dcHeat: dcHeat, ratio: dcHeat / acHeat, matched: Math.abs(s.dc - s.volts) < 0.001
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
      c.fillStyle = o.back; c.fillRect(left - 3, y - size * 0.68, wide + 6, size * 1.36);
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
  function disc(c, x, y, r, fill, edge, width) {
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = width || 1.5; c.stroke(); }
  }
  function sine(x0, x1, mid, amp) {
    var pts = [], i;
    for (i = 0; i <= 90; i++) pts.push([x0 + (x1 - x0) * i / 90, mid - amp * Math.sin(i * 4 * RAD)]);
    return pts;
  }

  // ---------- 2D: Match the heat ----------
  // Same colour scale for both heaters, set by heat only.
  function hot(watts) {
    var k = Math.min(1, Math.sqrt(watts / HOTTEST)), stops = [[70, 62, 62], [176, 40, 26], [240, 112, 28], [255, 214, 110]], p = k * 3, i = Math.min(2, Math.floor(p)), f = p - i;
    return { k: k, colour: 'rgb(' + stops[i].map(function (v, n) { return Math.round(v + (stops[i + 1][n] - v) * f); }).join(',') + ')' };
  }
  function heater(c, x, y, w, h, watts, name, colour) {
    var glow = hot(watts), bars = 3, i, k, top = y + 25, foot = y + h - 25, gap = (foot - top) / bars;
    c.fillStyle = '#ffffff'; c.fillRect(x, y, w, h); c.strokeStyle = colour; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, h - 2);
    label(c, name, x + w / 2, y + 14, { size: 13, bold: true, colour: colour, max: w - 10 });
    c.fillStyle = '#26343c'; c.fillRect(x + 9, top, w - 18, foot - top);
    var halo = c.createRadialGradient(x + w / 2, (top + foot) / 2, 2, x + w / 2, (top + foot) / 2, w * 0.55);
    halo.addColorStop(0, 'rgba(255,130,40,' + (0.62 * glow.k).toFixed(3) + ')'); halo.addColorStop(1, 'rgba(255,130,40,0)');
    c.fillStyle = halo; c.fillRect(x + 9, top, w - 18, foot - top);
    for (i = 0; i < bars; i++) {
      var pts = [], cy = top + gap * (i + 0.5), swing = Math.min(5, gap * 0.26);
      for (k = 0; k <= 48; k++) pts.push([x + 17 + (w - 34) * k / 48, cy + swing * Math.sin(k * 1.05)]);
      stroke(c, pts, 'rgba(0,0,0,0.5)', Math.min(6, Math.max(4, gap * 0.26)) + 2); stroke(c, pts, glow.colour, Math.min(6, Math.max(4, gap * 0.26)));
    }
    label(c, num(watts, 0) + ' W of heat', x + w / 2, y + h - 12, { size: 13, bold: true, max: w - 10 });
  }
  function draw2(c, w, h, s, d) {
    c.save();
    var wide = w >= 560, gx = 6, gy = 6, gw = wide ? w * 0.6 : w - 12, gh = wide ? h - 12 : Math.max(150, h * 0.55);
    var left = gx + 12, right = gx + gw - (wide ? 104 : 88), top = gy + 26, foot = gy + gh - 24, mid = (top + foot) / 2;
    var most = Math.max(d.peak, s.dc, 1), amp = (foot - top) / 2 - 3;
    function yy(v) { return mid - amp * v / most; }
    c.fillStyle = '#ffffff'; c.fillRect(gx, gy, gw, gh); c.strokeStyle = '#c2cdd2'; c.lineWidth = 1; c.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
    label(c, 'One cycle: ' + num(d.period, 2) + ' ms at ' + s.hz + ' Hz', gx + 10, gy + 13, { align: 'left', size: 12.5, max: gw - 20 });
    var cycle = sine(left, right, mid, amp * d.peak / most);
    c.save(); path(c, cycle.concat([[right, mid], [left, mid]]), true); c.fillStyle = 'rgba(169,75,18,0.09)'; c.fill(); c.restore();
    stroke(c, [[left, mid], [right, mid]], SOFT, 1.3);
    stroke(c, [[left, top - 4], [left, foot + 2]], SOFT, 1.3);
    stroke(c, [[left, yy(d.peak)], [right, yy(d.peak)]], AC, 1.6, [7, 4]);
    stroke(c, [[left, yy(-d.peak)], [right, yy(-d.peak)]], AC, 1.6, [7, 4]);
    // The average belongs to one half cycle, so its line stops there.
    stroke(c, [[left, yy(d.average)], [(left + right) / 2, yy(d.average)]], SOFT, 1.6, [2, 4]);
    stroke(c, cycle, AC, 3);
    stroke(c, [[left, yy(s.dc)], [right, yy(s.dc)]], DC, 3.2);
    if (d.matched) stroke(c, [[left, yy(s.volts)], [right, yy(s.volts)]], '#ffffff', 1.2, [6, 6]);
    var nx = left + (right - left) * s.phase / 360;
    stroke(c, [[nx, mid], [nx, yy(d.now)]], INK, 1.2); disc(c, nx, yy(d.now), 5.5, AC, '#ffffff', 2);
    // Right-hand labels are spread apart so they never sit on each other.
    var tags = [
      { y: yy(d.peak), text: 'Peak ' + num(d.peak) + ' V', colour: AC },
      { y: yy(s.dc), text: 'DC ' + num(s.dc, 0) + ' V', colour: DC },
      { y: yy(-d.peak), text: '−' + num(d.peak) + ' V', colour: AC }
    ];
    if (d.matched) tags.push({ y: yy(s.volts) + 0.01, text: '= RMS value', colour: RMS });
    tags.sort(function (a, b) { return a.y - b.y; });
    var i, lane = 16;
    tags.forEach(function (t) { t.at = t.y; });
    for (i = 1; i < tags.length; i++) if (tags[i].at < tags[i - 1].at + lane) tags[i].at = tags[i - 1].at + lane;
    for (i = tags.length - 1; i >= 0; i--) { var limit = i === tags.length - 1 ? foot : tags[i + 1].at - lane; if (tags[i].at > limit) tags[i].at = limit; }
    tags.forEach(function (t) {
      stroke(c, [[right + 1, t.y], [right + 9, t.at]], t.colour, 1.2);
      label(c, t.text, right + 12, t.at, { align: 'left', size: 12, bold: true, colour: t.colour, max: gx + gw - right - 15 });
    });
    label(c, 'Average ' + num(d.average) + ' V', left + 5, yy(-d.peak * 0.32), { align: 'left', size: 11.5, colour: SOFT, back: 'rgba(255,255,255,0.9)', max: (right - left) * 0.48 });
    label(c, 'over the half cycle', left + 5, yy(-d.peak * 0.32) + 14, { align: 'left', size: 11, colour: SOFT, back: 'rgba(255,255,255,0.9)', max: (right - left) * 0.48 });
    [0, 90, 180, 270, 360].forEach(function (deg) { label(c, deg + '°', left + (right - left) * deg / 360, gy + gh - 11, { size: 11, colour: SOFT }); });

    var hx = wide ? gx + gw + 10 : 6, hy = wide ? 6 : gy + gh + 6, area = wide ? w - hx - 6 : w - 12, tall = wide ? h - 12 : h - hy - 5, foothold = 28;
    var bw = (area - 8) / 2;
    heater(c, hx, hy, bw, tall - foothold, d.acHeat, 'AC ' + num(s.volts, 0) + ' V RMS', AC);
    heater(c, hx + bw + 8, hy, bw, tall - foothold, d.dcHeat, 'DC ' + num(s.dc, 0) + ' V', DC);
    c.fillStyle = d.matched ? '#1c6b3c' : '#e6ecee'; c.fillRect(hx, hy + tall - foothold + 5, area, foothold - 5);
    label(c, d.matched ? 'Same heat. DC equals the RMS value.' : d.ratio < 1 ? 'DC heater is cooler. Raise the DC.' : 'DC heater is hotter. Lower the DC.', hx + area / 2, hy + tall - foothold / 2 + 3, { size: 13, bold: true, colour: d.matched ? '#ffffff' : INK, max: area - 12 });
    c.restore();
  }

  // ---------- 3D: a single-turn coil between two poles ----------
  function draw3(c, w, h, s, d, g) {
    c.save();
    var split = w * (w >= 560 ? 0.48 : 0.5), cx = split / 2, R = Math.min(split / 3.5, h / 4.5), cy = h * 0.49, faces = [], i;
    var LONG = 0.95, th = s.phase * RAD, turned = s.angle * RAD;
    function at(p) { var q = g.project(p[0] * R, p[1] * R, p[2] * R); return [cx + q[0], cy + q[1], q[2]]; }
    function add(pts, fill, edge) { var q = pts.map(at); faces.push({ z: q.reduce(function (t, p) { return t + p[2]; }, 0) / q.length, f: function () { path(c, q, true); c.fillStyle = fill; c.fill(); c.strokeStyle = edge || fill; c.lineWidth = 1; c.lineJoin = 'round'; c.stroke(); } }); }
    function rod(a, b, colour, width, bits) {
      var n, k = bits || 8;
      function on(t) { return a.map(function (v, j) { return v + (b[j] - v) * t; }); }
      for (n = 0; n < k; n++) (function (p, q) { faces.push({ z: (p[2] + q[2]) / 2, f: function () { stroke(c, [p, q], '#26343c', width + 2); stroke(c, [p, q], colour, width); } }); })(at(on(n / k)), at(on((n + 1) / k)));
    }
    c.fillStyle = PALE; c.fillRect(0, 0, w, h);

    // Pole blocks with faces curved around the coil. N above, S below, so the field points down.
    [-1, 1].forEach(function (side) {
      var rgb = side < 0 ? [192, 52, 58] : [44, 92, 168], n, N = 10, HW = 0.95, BACK = 1.72;
      function tint(k) { return 'rgb(' + rgb.map(function (v) { return Math.round(Math.min(255, v * k)); }).join(',') + ')'; }
      function edgeY(x) { return side * Math.sqrt(1.32 * 1.32 - x * x); }
      for (n = 0; n < N; n++) {
        var x0 = -HW + 2 * HW * n / N, x1 = -HW + 2 * HW * (n + 1) / N;
        [LONG, -LONG].forEach(function (z) { add([[x0, edgeY(x0), z], [x1, edgeY(x1), z], [x1, side * BACK, z], [x0, side * BACK, z]], tint(1)); });
        for (i = 0; i < 4; i++) {
          var z0 = -LONG + LONG * i / 2, z1 = z0 + LONG / 2;
          add([[x0, edgeY(x0), z0], [x1, edgeY(x1), z0], [x1, edgeY(x1), z1], [x0, edgeY(x0), z1]], tint(0.72));
          add([[x0, side * BACK, z0], [x1, side * BACK, z0], [x1, side * BACK, z1], [x0, side * BACK, z1]], tint(1.18));
        }
      }
      [-HW, HW].forEach(function (x) { add([[x, edgeY(x), -LONG], [x, side * BACK, -LONG], [x, side * BACK, LONG], [x, edgeY(x), LONG]], tint(0.85)); });
    });
    // Field lines, top to bottom.
    [-0.6, 0, 0.6].forEach(function (x) {
      [-0.55, 0.55].forEach(function (z) {
        var a = at([x, -Math.sqrt(1.7424 - x * x) + 0.05, z]), b = at([x, Math.sqrt(1.7424 - x * x) - 0.05, z]), m = [(a[0] + b[0]) / 2, a[1] + (b[1] - a[1]) * 0.6];
        faces.push({ z: (a[2] + b[2]) / 2 - R * 0.3, f: function () { stroke(c, [a, b], 'rgba(10,106,128,0.45)', 1.3); path(c, [[m[0] - 4, m[1] - 6], [m[0] + 4, m[1] - 6], [m[0], m[1] + 3]], true); c.fillStyle = 'rgba(10,106,128,0.75)'; c.fill(); } });
      });
    });
    // Coil. Side A starts at the right and rises: at 0° it moves along the field, so no voltage.
    var ax = Math.cos(th), ay = -Math.sin(th), wire = Math.max(3.5, R * 0.085), SHAFT = 1.62;
    var A = '#d97a2b', B = '#8a4a1c';
    rod([0, 0, -1.25], [0, 0, SHAFT], '#b8c6cc', Math.max(3, R * 0.06), 12);
    rod([ax, ay, -LONG], [ax, ay, LONG], A, wire, 8); rod([-ax, -ay, -LONG], [-ax, -ay, LONG], B, wire, 8);
    rod([ax, ay, -LONG], [0, 0, -LONG], A, wire, 3); rod([0, 0, -LONG], [-ax, -ay, -LONG], B, wire, 3);
    rod([ax, ay, LONG], [ax * 0.16, ay * 0.16, LONG + 0.1], A, wire, 3); rod([-ax, -ay, LONG], [-ax * 0.16, -ay * 0.16, LONG + 0.1], B, wire, 3);
    // Two slip rings, one for each end of the coil. No commutator.
    [[1.2, A], [1.46, B]].forEach(function (ringed) {
      var pts = [], k;
      for (k = 0; k <= 24; k++) pts.push(at([0.2 * Math.cos(k * 15 * RAD), 0.2 * Math.sin(k * 15 * RAD), ringed[0]]));
      faces.push({ z: at([0, 0, ringed[0]])[2] + R * 0.12, f: function () { path(c, pts, true); c.fillStyle = 'rgba(230,200,120,0.55)'; c.fill(); stroke(c, pts, '#5d4313', 5); stroke(c, pts, ringed[1], 3); } });
      rod([0.2, 0, ringed[0]], [0.5, 0, ringed[0]], '#26343c', Math.max(3, R * 0.07), 2);
    });
    faces.sort(function (a, b) { return a.z - b.z; });
    faces.forEach(function (f) { f.f(); });

    // Handle on side A. A dot in a circle means towards you; a cross means away.
    var front = at([ax, ay, LONG]), rear = at([-ax, -ay, LONG]), size = Math.max(9, R * 0.17), sign = Math.abs(d.now) < d.peak * 0.005 ? 0 : d.now > 0 ? 1 : -1, facing = Math.cos(turned) < 0 ? -1 : 1;
    [[front, sign * facing, A], [rear, -sign * facing, '#ffffff']].forEach(function (q) {
      disc(c, q[0][0], q[0][1], size, q[2], INK, 2);
      if (q[1] > 0) disc(c, q[0][0], q[0][1], size * 0.32, INK);
      if (q[1] < 0) { var k = size * 0.5; stroke(c, [[q[0][0] - k, q[0][1] - k], [q[0][0] + k, q[0][1] + k]], INK, 2.2); stroke(c, [[q[0][0] - k, q[0][1] + k], [q[0][0] + k, q[0][1] - k]], INK, 2.2); }
    });
    var north = at([0.62 * facing, -1.53, LONG * facing]), south = at([0.62 * facing, 1.53, LONG * facing]);
    label(c, 'N', north[0], north[1], { size: 15, bold: true, colour: '#ffffff' }); label(c, 'S', south[0], south[1], { size: 15, bold: true, colour: '#ffffff' });
    label(c, 'Coil at ' + num(s.phase, 0) + '°', cx, 13, { size: 13, bold: true, max: split - 10 });
    label(c, 'Slip rings and brushes', cx, h - 12, { size: 12, colour: SOFT, max: split - 10 });

    // The wave uses the height of side A, so the dashed line shows the link.
    var x0 = split + (w >= 560 ? 34 : 14), x1 = w - 14, base = at([0, 0, LONG])[1], amp = Math.max(20, Math.abs(at([0, -1, LONG])[1] - base));
    c.fillStyle = 'rgba(255,255,255,0.96)'; c.fillRect(split + 4, 4, w - split - 8, h - 8); c.strokeStyle = '#c2cdd2'; c.lineWidth = 1; c.strokeRect(split + 4.5, 4.5, w - split - 9, h - 9);
    label(c, 'Voltage from the coil', (split + w) / 2, 18, { size: 13, bold: true, max: w - split - 18 });
    for (i = 0; i <= 4; i++) { stroke(c, [[x0 + (x1 - x0) * i / 4, base - amp - 6], [x0 + (x1 - x0) * i / 4, base + amp + 6]], '#e3eaed', 1); }
    [0, 180, 360].forEach(function (deg) { label(c, deg + '°', x0 + (x1 - x0) * deg / 360, base + amp + 18, { size: 11, colour: SOFT, align: deg === 360 ? 'right' : 'center' }); });
    stroke(c, [[x0, base], [x1, base]], SOFT, 1.3);
    var full = sine(x0, x1, base, amp), dotX = x0 + (x1 - x0) * s.phase / 360, dotY = base - amp * Math.sin(th);
    stroke(c, full, '#dcb79f', 2.4);
    stroke(c, full.filter(function (p) { return p[0] <= dotX; }).concat([[dotX, dotY]]), AC, 3.4);
    label(c, '+' + num(d.peak) + ' V peak', x0 + (x1 - x0) * 0.25, base - amp - 14, { size: 11.5, bold: true, colour: AC, max: (x1 - x0) * 0.62, align: w >= 560 ? 'center' : 'left' });
    label(c, 'Time for one cycle ' + num(d.period, 2) + ' ms', (x0 + x1) / 2, base + amp + 36, { size: 12, colour: SOFT, max: x1 - x0 });
    label(c, 'Now ' + num(d.now) + ' V', (x0 + x1) / 2, base + amp + 56, { size: 14, bold: true, colour: AC, max: x1 - x0 });
    stroke(c, [[front[0], front[1]], [dotX, dotY]], INK, 1.4, [5, 4]);
    disc(c, dotX, dotY, 6.5, AC, '#ffffff', 2);
    label(c, 'A', Math.max(8, front[0] - size - 8), front[1], { size: 13, bold: true, back: 'rgba(255,255,255,0.85)' });
    rigShape = { w: w, h: h, split: split, origin: at([0,0,LONG]), cosPoint: at([1,0,LONG]), sinPoint: at([0,-1,LONG]), x0: x0, x1: x1, turn: Math.cos(turned) };
    c.restore();
  }
  // Drag round the coil, or along the wave. Side-on, the coil is too thin to read, so it scrubs left to right.
  function dragCoil(x, y) {
    var r = rigShape, deg;
    if (!r) deg = x * 360;
    else if (x * r.w > r.split) deg = (x * r.w - r.x0) / (r.x1 - r.x0) * 360;
    else if (Math.abs(r.turn) < 0.4) deg = x * r.w / r.split * 360;
    else {
      // Invert the two projected axes of the front face where A is drawn.
      var o=r.origin, u=r.cosPoint, v=r.sinPoint, px=x*r.w-o[0], py=y*r.h-o[1];
      var ux=u[0]-o[0], uy=u[1]-o[1], vx=v[0]-o[0], vy=v[1]-o[1], det=ux*vy-uy*vx;
      deg = Math.atan2((ux*py-uy*px)/det, (px*vy-py*vx)/det) / RAD;
      if (deg < 0) deg += 360;
    }
    deg = Math.round(Math.max(0, deg) / 5) * 5;
    return { phase: x * (r ? r.w : 1) > (r ? r.split : 2) ? Math.min(355, deg) : deg % 360, playing: false };
  }

  // ---------- words ----------
  function readHeat(s, d) {
    return [['AC supply', num(s.volts, 0) + ' V RMS'], ['AC peak', num(d.peak) + ' V'], ['DC supply', num(s.dc, 0) + ' V'], ['AC heat', num(d.acHeat, 0) + ' W'], ['DC heat', num(d.dcHeat, 0) + ' W'], ['Result', d.matched ? 'same heat' : d.ratio < 1 ? 'DC cooler' : 'DC hotter']];
  }
  function describeHeat(s, d) {
    return 'Two equal heaters. The AC supply is ' + num(s.volts, 0) + ' volts RMS with a peak of ' + num(d.peak) + ' volts, giving ' + num(d.acHeat, 0) + ' watts. The DC supply is ' + num(s.dc, 0) + ' volts, giving ' + num(d.dcHeat, 0) + ' watts. ' + (d.matched ? 'Both heaters glow the same, so the DC voltage equals the RMS value. The peak is still higher.' : d.ratio < 1 ? 'The DC heater is cooler.' : 'The DC heater is hotter.');
  }
  function moving(s) {
    var a = s.phase % 180;
    return a === 0 ? 'along the field' : a === 90 ? 'straight across the field' : 'partly across the field';
  }
  function readCoil(s, d) {
    var rows = [['Coil angle', num(s.phase, 0) + '°'], ['Voltage now', num(d.now) + ' V'], ['Peak', num(d.peak) + ' V'], ['Time', num(d.time, 2) + ' ms of ' + num(d.period, 2) + ' ms'], ['Coil side moves', moving(s)]], point = linked();
    if (point === 4) rows.push(['Heat, AC / DC', num(d.acHeat, 0) + ' / ' + num(d.dcHeat, 0) + ' W']);
    if (point === 5) rows.push(['Average so far', num(d.soFar) + ' V']);
    return rows;
  }
  function describeCoil(s, d) {
    return 'A single-turn coil between a north pole above and a south pole below, joined to two slip rings. The coil has turned ' + num(s.phase, 0) + ' degrees and its sides move ' + moving(s) + '. The voltage now is ' + num(d.now) + ' volts out of a peak of ' + num(d.peak) + ' volts, ' + num(d.time, 2) + ' milliseconds into a cycle of ' + num(d.period, 2) + ' milliseconds. A dashed line joins coil side A to the same point on the sine wave.' +
      (linked() === 4 ? ' ' + describeHeat(s, d) : linked() === 5 ? ' The average voltage since the start of the cycle is ' + num(d.soFar) + ' volts. It is ' + num(d.average) + ' volts after one half cycle and zero after the full cycle.' : '');
  }

  ECD.lab({
    id: 'ac-01',
    outcome: 'The apprentice can label a sine wave, convert between peak, peak-to-peak, RMS and average values, and explain why RMS is the value that gives the same heating as DC.',
    term: 'RMS (root mean square) is the AC value that gives the same heating in a resistor as DC of the same voltage. The period is the time for one full cycle.',
    topic: 'AC theory',
    mapping: 'Course activity “Match the heat: Match a DC heater to AC (RMS)”. UEEEL0020, Element 2, PC 2.4. Knowledge evidence: AC quantities (period, maximum, peak-to-peak, instantaneous, average, RMS; sinusoidal voltage from a single-turn coil). Performance evidence: calculating RMS from maximum value, and waveform terms.',
    notes: [
      { title: 'Name the parts of the wave', body: ['Peak, or maximum, is the highest voltage from zero. Peak-to-peak is from the lowest point to the highest, so it is twice the peak. The instantaneous value is the voltage at one moment.', 'The lesson rounds only the value it shows. At ' + AU.phaseVolts + ' V RMS the peak shows as ' + num(AU.phaseVolts * Math.SQRT2) + ' V and peak-to-peak as ' + num(2 * AU.phaseVolts * Math.SQRT2) + ' V, because the unrounded peak is doubled.','The period is the time for one cycle. Frequency is how many cycles happen each second, in hertz (Hz).'] },
      { title: 'Why RMS is used', body: ['An AC voltage keeps changing, but a heater gives a steady average heat. RMS is the DC voltage that would give the same heat in the same resistor.', 'For a sine wave, RMS = peak ÷ √2, or about 0.707 × peak. This rule is only for a sine wave.'] },
      { title: 'Average is a different value', body: ['Over one half cycle, the average of a sine wave is about 0.637 × peak. Over a full cycle it is zero, because the two halves cancel.', 'Heating depends on voltage squared, so the average is not the heating value.'] },
      { title: 'Which mains voltage?', body: [AU.note, 'These are RMS values. The peaks are higher. The lesson starts at ' + AU.phaseVolts + ' V. The worked example is a 240 V site supply.', AU.standard, AU.otherStandard] },
      { title: 'On the job', body: ['A true-RMS multimeter shows the RMS value, not the peak. Insulation and electronic parts still have to withstand the peak.', 'Trade habit: isolate, prove dead and record values with their units. This lesson is not an instruction to measure live equipment.'] }
    ],
    state: { volts: AU.phaseVolts, dc: 120, hz: AU.hertz },
    controls: [
      { key: 'dc', label: 'DC voltage', min: 0, max: 600, step: 10, unit: 'V', parts: ['teach'] },
      { key: 'volts', label: 'AC supply (RMS)', min: 100, max: 420, step: 10, unit: 'V' },
      { label: 'Try DC near the AC peak', action: function (s, d) { return { dc: Math.round(d.peak / 10) * 10 }; }, parts: ['teach'] },
      { key: 'phase', label: 'Coil angle', min: 0, max: 345, step: 15, unit: '°', parts: ['rig', 'calc'] },
      { key: 'hz', label: 'Frequency', min: 10, max: 100, step: 10, unit: 'Hz', parts: ['rig', 'calc'] },
      { key: 'dc', label: 'DC voltage', min: 0, max: 600, step: 10, unit: 'V', parts: ['rig'], show: function () { return linked() === 4; } } // only with the two heaters
    ],
    model: model, speed: 60, step: 15,
    teach: {
      lead: 'Two equal heaters, one on AC and one on DC. Find the DC voltage that gives the same heat.',
      caption: 'Orange is AC, teal is DC. Both heaters are 57.6 Ω and share one colour scale for heat. The glow shows average heat, so it stays steady while the wave moves. Teaching model, slowed down.',
      hint: 'Move the DC voltage until both heaters match. Then compare that DC line with the AC peak.',
      draw: draw2, read: readHeat, describe: describeHeat
    },
    rig: {
      title: 'Turn the coil, draw the wave',
      lead: 'One coil turning between two poles. Its angle sets the point on the sine wave.',
      caption: 'The dashed line joins coil side A to the wave. A dot in a circle means the induced voltage acts towards you, and a cross means away. At 0° the coil sides move along the field, so the voltage is zero. The peak is set by the supply slider. Not to scale.',
      hint: 'Drag coil side A or the wave, or use the coil angle slider in 15° steps.',
      studio: {
        make: 'createCoil', actions: { phase: function (value) { return { phase: value, playing: false }; }, dc: function (value) { return { dc: value }; } },
        get hint() {
          return linked() === 4 ? 'Drag the DC heater sideways, or use the DC voltage slider, until both heaters match. The coil and wave still drag.'
            : linked() === 5 ? 'Drag the columns, the coil or the wave. Stop at 180° for the half-cycle average, then go on and watch it fall.'
              : 'Drag the coil or the wave to turn the coil, or use the slider in 15° steps. Drag the space around the coil to turn the view. With Explode on, use the wave or the slider.';
        }
      },
      draw: draw3, drag: dragCoil, read: readCoil, describe: describeCoil
    },
    calc: {
      title: 'Work out the values of a sine wave',
      intro: 'Worked example: a 240 V RMS site supply at 50 Hz. Find its period, peak, peak-to-peak and half-cycle average, and its voltage at 30°.',
      basis: 'Illustrative example only, at the 240 V still very standard on site. The live sum starts at the ' + AU.phaseVolts + ' V nominal supply. Set the AC supply to 240 V and the coil angle to 30° to check the example.',
      steps: [
        { title: 'Find the period', math: 'T = 1 ÷ f = 1 ÷ 50 = 0.02 s = 20 ms', say: 'T is the time for one full cycle.' },
        { title: 'Find the peak', math: 'Vm = 240 × √2 = 339.4 V', say: 'Vm is the maximum voltage. √2 is about 1.414.' },
        { title: 'Find peak-to-peak', math: 'Vpp = 2 × 339.4 = 678.8 V', say: 'This is from the lowest point to the highest.' },
        { title: 'Find the half-cycle average', math: 'Vav = 0.637 × 339.4 = 216.2 V', say: '0.637 is 2 ÷ π, rounded to three places. Over a full cycle the average is zero.' },
        { title: 'Find the voltage at 30°', math: 'v = 339.4 × sin 30° = 339.4 × 0.5 = 169.7 V', say: 'So T = 20 ms, peak = 339.4 V, peak-to-peak = 678.8 V, average = 216.2 V and the voltage at 30° is 169.7 V.', answer: true }
      ],
      sum: function (s, d) { return 'Vm = ' + num(s.volts, 0) + ' × √2 = ' + num(d.peak) + ' V.  At ' + num(s.phase, 0) + '°: v = ' + num(d.peak) + ' × sin ' + num(s.phase, 0) + '° = ' + num(d.now) + ' V'; },
      status: function (s, d) { return 'Peak-to-peak ' + num(d.pkpk) + ' V, from the unrounded peak. Half-cycle average ' + num(d.average) + ' V. Period 1 ÷ ' + s.hz + ' = ' + num(d.period, 2) + ' ms.'; }
    },
    check: [
      {
        prompt: 'Which value does a true-RMS multimeter show on a sine wave?',
        options: [['peak', 'The peak value'], ['rms', 'The RMS value'], ['average', 'The full-cycle average']],
        answer: 'rms',
        right: 'Correct. It shows the RMS value, for example 240 V on a supply that peaks at about 339 V.',
        wrong: { peak: 'Not quite. A 240 V supply peaks at about 339 V, but the meter shows 240 V. That is the RMS value.', average: 'Not quite. The average over a full cycle of a sine wave is zero. The meter shows the RMS value, for example 240 V.' }
      },
      {
        prompt: 'Why is RMS used for heating and power?',
        options: [['high', 'It is the highest voltage the heater ever sees'], ['steady', 'It shows that the AC voltage never changes'], ['heat', 'It gives the same heating in a resistor as a DC supply of the same voltage']],
        answer: 'heat',
        right: 'Correct. The RMS value of an AC supply gives the same heating effect in a resistor as a DC supply of the same voltage.',
        wrong: { high: 'Not quite. The highest value is the peak. RMS is used because it gives the same heating in a resistor as DC of the same voltage.', steady: 'Not quite. AC voltage changes all the time. RMS is used because it gives the same heating in a resistor as DC of the same voltage.' }
      },
      {
        prompt: 'A sine wave peaks at 587 V. Find its RMS value.',
        fields: [{ label: 'RMS voltage', value: 415, unit: 'V', aliases: ['volt', 'volts', 'V RMS', 'Vrms'] }],
        right: 'Correct. RMS = 587 ÷ √2 = 415 V.',
        wrong: 'Not quite. For a sine wave, divide the peak by √2, which is about 1.414.'
      }
    ]
  });
})();
