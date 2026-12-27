/* ENG-EMT-001 · labs/mch-09.js · Motor protection
   Source: Syllabus Rev02 section 03.09. Illustrative current and heating model, not a trip curve or a selection tool. */
(function () {
  'use strict';
  var INK = '#163447', SOFT = '#4c5d66', TEAL = '#0a6a80', COPPER = '#c96f33', VOLT = '#5a3a9c';
  var RED = '#b9202b', BLUE = '#1f4b9c', GOOD = '#1d6b3a', BAD = '#a61b1b', STEEL = '#aab6bc';
  var RAD = Math.PI / 180;
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* ---------- drawing kit: text that stays inside the canvas, panels and a small solid renderer ---------- */
  function writer(c, w) {
    return function (text, x, y, o) {
      o = o || {};
      var size = o.size || 13, room = Math.min(o.max || w - 8, w - 8), align = o.align || 'center', wide;
      do {
        c.font = (o.bold ? '700 ' : '600 ') + size + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
        wide = c.measureText(text).width;
      } while (wide > room && --size >= 10);
      var left = clamp(align === 'left' ? x : align === 'right' ? x - wide : x - wide / 2, 4, Math.max(4, w - wide - 4));
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      if (!o.plain) {
        c.lineJoin = 'round';
        c.lineWidth = 4;
        c.strokeStyle = 'rgba(255,255,255,0.94)';
        c.strokeText(text, left, y);
      }
      c.fillStyle = o.colour || INK;
      c.fillText(text, left, y);
    };
  }
  function panel(c, x, y, w, h, fill) {
    c.fillStyle = fill || '#ffffff';
    c.strokeStyle = '#c3ced3';
    c.lineWidth = 1;
    c.beginPath();
    c.rect(x, y, w, h);
    c.fill();
    c.stroke();
  }
  function trace(c, points, colour, width, casing) {
    if (points.length < 2) return;
    c.lineJoin = 'round';
    c.beginPath();
    points.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    if (casing) { c.strokeStyle = casing; c.lineWidth = width + 2; c.stroke(); }
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke();
  }
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(clamp(v * k, 0, 255)); }).join(',') + ')';
  }
  // Solid view. World: x right, y up, z toward the viewer. Yaw turns about the vertical, tilt looks down from above.
  function solid(cx, cy, k, yaw, tilt) {
    var ca = Math.cos(yaw * RAD), sa = Math.sin(yaw * RAD), cb = Math.cos(tilt * RAD), sb = Math.sin(tilt * RAD), D = 16, items = [];
    function turn(p) {
      var x = p[0] * ca + p[2] * sa, z = p[2] * ca - p[0] * sa;
      return [x, p[1] * cb - z * sb, p[1] * sb + z * cb];
    }
    function at(p) { var v = turn(p), f = D / (D - v[2]); return [cx + v[0] * k * f, cy - v[1] * k * f, v[2]]; }
    function mid(points) { return [0, 1, 2].map(function (i) { return points.reduce(function (t, p) { return t + p[i]; }, 0) / points.length; }); }
    function facing(point, normal) { var v = turn(point), n = turn(normal); return (D - v[2]) * n[2] - v[0] * n[0] - v[1] * n[1]; }
    function face(points, normal, colour, near) {
      var m = mid(points);
      if (facing(m, normal) <= 0) return;
      var n = turn(normal), light = Math.max(0, n[1] * 0.72 + n[2] * 0.6 - n[0] * 0.34), fill = shade(colour, 0.62 + 0.5 * light);
      items.push([turn(m)[2] + (near || 0), function (c) {
        c.beginPath();
        points.forEach(function (p, i) { var q = at(p); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
        c.closePath();
        c.fillStyle = fill;
        c.strokeStyle = shade(colour, 0.5 + 0.35 * light);
        c.lineWidth = 0.7;
        c.fill();
        c.stroke();
      }]);
    }
    function add(a, b, t) { return [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t]; }
    function box(centre, half, colour, axes, near) {
      axes = axes || [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      [0, 1, 2].forEach(function (i) {
        var j = (i + 1) % 3, l = (i + 2) % 3;
        [1, -1].forEach(function (side) {
          var m = add(centre, axes[i], half[i] * side);
          face([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function (q) {
            return add(add(m, axes[j], half[j] * q[0]), axes[l], half[l] * q[1]);
          }), axes[i].map(function (v) { return v * side; }), colour, near);
        });
      });
    }
    function rod(a, b, r, colour, sides, near) {
      var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(d[0], d[1], d[2]);
      d = d.map(function (v) { return v / long; });
      var up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      function cross(p, q) { return [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; }
      var u = cross(up, d), size = Math.hypot(u[0], u[1], u[2]);
      u = u.map(function (v) { return v / size; });
      var v2 = cross(d, u), n = sides || 14, ends = [[], []];
      function way(i) { var t = i / n * 2 * Math.PI; return add(u.map(function (v) { return v * Math.cos(t); }), v2, Math.sin(t)); }
      for (var i = 0; i < n; i++) {
        var p = way(i), q = way(i + 1);
        ends[0].push(add(a, p, r));
        ends[1].push(add(b, p, r));
        face([add(a, p, r), add(a, q, r), add(b, q, r), add(b, p, r)], way(i + 0.5), colour, near);
      }
      face(ends[0], d.map(function (v) { return -v; }), colour, near);
      face(ends[1], d, colour, near);
    }
    function wire(points, colour, width) {
      points.slice(1).forEach(function (b, i) {
        var a = points[i];
        items.push([turn(mid([a, b]))[2], function (c) {
          var p = at(a), q = at(b);
          c.lineCap = 'round';
          [[shade(colour === '#ffffff' ? '#8c989e' : colour, 0.55), width + 2], [colour, width]].forEach(function (pass) {
            c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]);
            c.strokeStyle = pass[0]; c.lineWidth = pass[1]; c.stroke();
          });
          c.lineCap = 'butt';
        }]);
      });
    }
    function dot(point, r, colour) { // sorted with the solids, so parts in front hide it
      var q = at(point);
      items.push([q[2] + 0.3, function (c) { c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.fillStyle = colour; c.fill(); }]);
    }
    function paint(c) {
      items.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (item) { item[1](c); });
      items = [];
    }
    return { at: at, face: face, box: box, rod: rod, wire: wire, dot: dot, paint: paint, facing: facing };
  }

  /* ---------- model ---------- */
  var AU = ECD.course.countries.AU, VOLTS = AU.lineVolts; // the one supply profile, kept in shell/course.js. The worked nameplate keeps its own voltage.
  var DIAL_LOW = 3, DIAL_HIGH = 42; // reaches every motor the Calc sliders allow on the nominal supply
  var ROOT3 = Math.sqrt(3), SPAN = 100, DT = 0.5, EVENT = 35, WARM = 120, TRIP = 1.1, LIMIT = 1.25, START = 6.5;
  function fullLoad(kw, pf, eff) { return kw * 1000 / (ROOT3 * VOLTS * pf * eff / 100); }
  function tenth(amps) { return Math.round(amps * 10) / 10; }
  // One run across the screen. Ratios are to the motor full-load line current or rated winding current.
  function run(s, flc) {
    var inside = s.place === 'delta', full = inside ? flc / ROOT3 : flc, relay = 0, winding = 0, out = [], off = '', offAt = null, overheated = null;
    for (var i = 0; i <= SPAN / DT; i++) {
      var t = i * DT, begin = s.event === 'starts' ? t % 20 : t, kick = Math.exp(-Math.pow(begin / 2.5, 2));
      // A star-delta start draws one third of the line current. Its windings then carry 1/√3 of the direct-start winding current.
      var line = 1 + ((inside ? START / 3 : START) - 1) * kick, coil = 1 + ((inside ? START / ROOT3 : START) - 1) * kick;
      var lines = [line, line, line], poles = [coil, coil, coil], worst = coil, lost = false, rest = s.event === 'starts' && begin >= 16;
      if (rest) { lines = [0, 0, 0]; poles = lines; worst = 0; } // a short stop before the next start
      if (s.event === 'over' && t >= EVENT) { lines = [1.5, 1.5, 1.5]; poles = lines; worst = 1.5; }
      if (s.event === 'phase' && t >= EVENT) {
        // Same shaft power from one phase pair: line current rises by √3. In a delta motor one winding then carries twice its rated current.
        lost = true; lines = [0, ROOT3, ROOT3]; poles = inside ? [2, 1, 1] : lines; worst = 2;
      }
      if (s.event === 'short' && t >= EVENT && !off) lines = [12, 12, 0];
      if (off) { lines = [0, 0, 0]; poles = lines; worst = 0; }
      var high = Math.max.apply(null, poles), step = Math.exp(-DT / WARM);
      if (i && !(s.event === 'short' && t >= EVENT)) {
        var drive = high * full / s.dial;
        relay = drive * drive + (relay - drive * drive) * step;
        winding = worst * worst + (winding - worst * worst) * step;
      }
      if (overheated === null && winding >= LIMIT) overheated = t;
      out.push({ t: t, lines: lines.map(function (r) { return r * flc; }), sensed: high * full, relay: relay / TRIP, winding: winding / LIMIT, off: off, rest: rest && !off });
      if (!off) {
        if (s.event === 'short' && t >= EVENT) off = 'fuse';
        else if (lost && s.guard === 'on' && t >= EVENT + 2) off = 'phase';
        else if (relay >= TRIP) off = 'overload';
        if (off) offAt = t;
      }
    }
    return { points: out, off: off, offAt: offAt, overheated: overheated };
  }
  function model(s) {
    var flc = fullLoad(s.kw, s.pf, s.eff), set = s.place === 'delta' ? flc / ROOT3 : flc, result = run(s, flc);
    // At rest the whole run is shown. Playing or stepping draws it from the start.
    var time = s.phase < 0.001 ? SPAN : s.phase / 360 * SPAN, now = result.points[Math.min(result.points.length - 1, Math.floor(time / DT + 1e-6))];
    return { flc: flc, set: set, wanted: tenth(set), dialLow: DIAL_LOW, dialHigh: DIAL_HIGH, points: result.points, off: result.off, offAt: result.offAt, overheated: result.overheated, time: time, now: now, event: time >= EVENT, hot: result.overheated !== null && time >= result.overheated };
  }
  var REASON = { fuse: 'Fuses cleared the fault', phase: 'Phase failure trip', overload: 'Overload tripped' };
  // Example band only: within 5% of the calculated setting counts as suited to this motor.
  function fit(s, d) { return s.dial < d.set * 0.95 ? 'low' : s.dial > d.set * 1.05 ? 'high' : 'suits'; }
  function verdict(s, d) {
    if (d.now.off) {
      if (d.now.off === 'overload') {
        if (s.event === 'starts' ? fit(s, d) === 'low' : s.event === 'run' || d.offAt < EVENT) return 'Nuisance trip: dial too low';
        return d.hot ? 'Late trip: winding hot' : s.event === 'starts' ? 'Tripped: repeat starts' : 'Overload tripped in time';
      }
      return REASON[d.now.off];
    }
    if (d.hot) return 'Winding too hot and no trip';
    if (d.now.rest) return 'Stopped briefly';
    if (s.event === 'short' && d.event) return 'Short circuit!';
    if (s.event === 'over' && d.event) return 'Overloaded, heat rising';
    if (s.event === 'phase' && d.event) return 'L1 lost, L2 and L3 rising';
    if (s.event === 'starts') return 'Each start adds heat';
    return d.time < 7 ? 'Starting current' : 'Running normally';
  }
  function alarm(s, d) { return !!d.now.off || d.hot || d.event && (s.event === 'over' || s.event === 'phase' || s.event === 'short'); }

  /* ---------- shared pictures ---------- */
  var LINE = [['L1', RED, null], ['L2', '#ffffff', '#33454e'], ['L3', BLUE, null]];
  function heatName(part, d) { return (d.now.off || d.now.rest ? part + ' cools' : part + ' heat'); }
  function heatBar(c, x, y, w, h, name, share, colour, write) {
    var full = w * 0.8;
    c.fillStyle = '#e3e9ec'; c.fillRect(x, y, w, h);
    c.fillStyle = share >= 1 ? BAD : colour; c.fillRect(x, y, clamp(full * share, 0, w), h);
    c.strokeStyle = '#5b6b73'; c.lineWidth = 1; c.strokeRect(x, y, w, h);
    c.fillStyle = INK; c.fillRect(x + full - 1, y - 3, 2.5, h + 6);
    write(name, x, y - 9, { align: 'left', size: 12, bold: true, max: w * 0.76 });
    write(Math.round(share * 100) + '%', x + w, y - 9, { align: 'right', size: 12, bold: true });
  }

  /* ---------- 2D: current against time, with heating bars ---------- */
  function draw2(c, w, h, s, d, g) {
    var write = writer(c, w), low = h - 74, left = 44, right = w - 10, top = 34;
    panel(c, 2, 2, w - 4, low + 14);
    // The scale is squeezed above twice full-load current so the start still fits.
    function py(amps) { var r = amps / d.flc; return low - 8 - (low - 8 - top) * (r <= 2 ? r * 0.35 : Math.min(1, 0.7 + (r - 2) / 5 * 0.3)); }
    function px(t) { return left + (right - left) * t / SPAN; }
    write('Line current', 10, 14, { align: 'left', size: 13, bold: true, max: w * 0.36 });
    write(verdict(s, d), w - 10, 14, { align: 'right', size: 13, bold: true, colour: alarm(s, d) ? BAD : GOOD, max: w * 0.6 });
    [0, 1, 2, 6.5].forEach(function (r) {
      g.line(left, py(r * d.flc), right, py(r * d.flc), r ? '#dbe3e6' : '#8b999f', 1);
      write(r ? (r * d.flc).toFixed(r > 5 ? 0 : 1) + ' A' : '0', left - 4, py(r * d.flc), { align: 'right', size: 11, colour: SOFT, plain: true, max: 40 });
    });
    if (s.event !== 'run' && s.event !== 'starts') {
      c.setLineDash([3, 3]); g.line(px(EVENT), top, px(EVENT), low - 8, BAD, 1.2); c.setLineDash([]);
      write({ over: 'Overload 1.5×', phase: 'L1 lost', short: 'Short circuit' }[s.event], px(EVENT) + 5, top + 5, { align: 'left', size: 12, colour: BAD, bold: true });
    }
    var dialLine = s.place === 'delta' ? s.dial * ROOT3 : s.dial;
    c.setLineDash([8, 4]); g.line(left, py(dialLine), right, py(dialLine), GOOD, 2); c.setLineDash([]);
    [2, 1, 0].forEach(function (i) {
      var points = [];
      d.points.forEach(function (p) { if (p.t <= d.time + 1e-6) points.push([px(p.t), py(p.lines[i])]); });
      trace(c, points, LINE[i][1], [2, 3.4, 6][i], LINE[i][2]);
    });
    if (d.offAt !== null && d.time >= d.offAt) {
      c.beginPath(); c.arc(px(d.offAt), low - 8, 6, 0, 7); c.fillStyle = BAD; c.fill();
      write('Off', px(d.offAt), low - 23, { size: 12, bold: true, colour: BAD });
    }
    if (s.phase > 0) g.line(px(d.time), top, px(d.time), low - 8, INK, 1);
    write('Set ' + s.dial.toFixed(1) + ' A' + (s.place === 'delta' ? ' in delta loop' : ''), right, py(dialLine) - 11, { align: 'right', size: 12, bold: true, colour: GOOD });
    write('Screen time', left, low + 4, { align: 'left', size: 11, colour: SOFT, plain: true });
    LINE.forEach(function (l, i) {
      var x = right - 32 * (3 - i) + 6;
      trace(c, [[x - 8, low + 4], [x + 2, low + 4]], l[1], 3, l[2]);
      write(l[0], x + 5, low + 4, { align: 'left', size: 11, bold: true, plain: true });
    });
    var bw = (w - 30) / 2;
    heatBar(c, 10, h - 28, bw, 14, heatName('Overload', d), d.now.relay, '#d9912b', write);
    heatBar(c, 20 + bw, h - 28, bw, 14, heatName('Winding', d), d.now.winding, COPPER, write);
    write('Trip mark', 10 + bw * 0.8, h - 6, { size: 11, colour: SOFT });
    write('Limit mark', 20 + bw * 1.8, h - 6, { size: 11, colour: SOFT });
  }

  /* ---------- 3D: starter, cables and motor ---------- */
  // Corners of everything drawn. One scale fits every turn of the view, so nothing is cut off or changes size.
  var EDGES = [[-2.9, 1.95, 0.4], [-1, 1.95, 0.4], [-2.9, 1.6, -0.3], [-1, 1.6, -0.3], [-2.9, -1.4, 0.3], [-2.4, -1.45, 0.6], [-2.9, -1.4, -0.3], [-1, -1.4, -0.3], [0.65, -1.45, 1.55], [0.35, -1.45, 1.2],
    [0.9, -1.3, 0.9], [0.9, -1.3, -0.9], [2.9, -1.3, 0.9], [2.9, -1.3, -0.9], [2.85, 0.3, 0.7], [2.85, 0.3, -0.7], [1.3, 0.8, 0.4], [2.12, 0.8, -0.4]];
  function extent(yaw) {
    var v = solid(0, 0, 1, yaw, 20), e = [1e9, 1e9, -1e9, -1e9];
    EDGES.forEach(function (p) { var q = v.at(p); e = [Math.min(e[0], q[0]), Math.min(e[1], q[1]), Math.max(e[2], q[0]), Math.max(e[3], q[1])]; });
    return e;
  }
  function framed(w, h, yaw) {
    var wide = 0, tall = 0, top = 26, e = extent(yaw);
    for (var a = 0; a < 360; a += 15) { var x = extent(a); wide = Math.max(wide, x[2] - x[0]); tall = Math.max(tall, x[3] - x[1]); }
    var k = Math.min((w - 12) / wide, (h - top - 6) / tall), v = solid(w / 2 - k * (e[0] + e[2]) / 2, top + (h - top - 4) / 2 - k * (e[1] + e[3]) / 2, k, yaw, 20);
    v.k = k;
    return v;
  }
  var DIAL = [-1.95, -0.3, 0.79], spots = []; // last drawn tap targets as shares of the canvas
  function draw3(c, w, h, s, d, g) {
    var write = writer(c, w), low = 92, vh = h - low, v = framed(w, vh, s.angle - 18), k = v.k, i;
    var off = !!d.now.off, blown = d.now.off === 'fuse', open = off && !blown || d.now.rest, live = d.now.lines, turnBy = off || d.now.rest ? 40 : s.phase * 8;
    v.box([-1.95, 0.1, 0], [0.95, 1.5, 0.3], '#d6dee1');
    v.box([-1.95, 1.32, 0.42], [0.62, 0.2, 0.12], '#7b8a91');
    v.box([-1.95, 0.64, 0.42], [0.62, 0.34, 0.12], '#46565e');
    v.box([-1.95, -0.3, 0.52], [0.62, 0.45, 0.22], '#2f3d44');
    for (i = 0; i < 3; i++) {
      var x = -2.35 + 0.4 * i;
      // Fuse links. The short is between L1 and L2, so those two blow.
      v.box([x, 1.32, 0.58], [0.09, 0.14, 0.05], blown && i < 2 ? '#3a2a26' : '#f3efe2', null, 0.2);
      v.box([x, open ? 0.78 : 0.64, 0.58], [0.1, 0.13, 0.05], open ? '#8c989e' : '#d7a04a', null, 0.2);
      v.wire([[x, 1.95, 0.4], [x, 1.52, 0.48]], live[i] || !(s.event === 'phase' && i === 0 && d.event) ? LINE[i][1] : '#b4bfc4', 4);
    }
    v.box([-1.48, -0.62, 0.77], [0.09, 0.06, 0.04], off && !blown ? '#ffd23f' : '#6b7b83', null, 0.2);
    // Dial face, DIAL_LOW to DIAL_HIGH over 270 degrees.
    var ring = [], n = 24;
    for (i = 0; i < n; i++) ring.push([DIAL[0] + 0.27 * Math.cos(i / n * 2 * Math.PI), DIAL[1] + 0.27 * Math.sin(i / n * 2 * Math.PI), DIAL[2]]);
    v.face(ring, [0, 0, 1], '#f0c94c', 0.4);
    // Motor
    v.rod([0.75, -0.35, 0], [2.65, -0.35, 0], 0.85, d.hot ? '#c4623c' : '#6f95a3', 22);
    v.rod([2.65, -0.35, 0], [2.85, -0.35, 0], 0.72, '#4d6b77', 22);
    v.rod([0.1, -0.35, 0], [0.75, -0.35, 0], 0.13, '#98a5ab', 10);
    v.box([1.7, 0.62, 0], [0.42, 0.18, 0.36], '#53717d', null, 0.3);
    [[1.05], [2.35]].forEach(function (foot) { v.box([foot[0], -1.22, 0], [0.16, 0.08, 0.85], '#4d6b77'); });
    for (i = 0; i < 4; i++) { // coupling spokes show the shaft turning
      var a = (turnBy + i * 90) * RAD;
      v.box([0.12, -0.35 + 0.24 * Math.sin(a), 0.24 * Math.cos(a)], [0.05, 0.22, 0.06], i ? '#c3ccd0' : '#e05a2b', [[1, 0, 0], [0, Math.sin(a), Math.cos(a)], [0, Math.cos(a), -Math.sin(a)]], 0.1);
    }
    var paths = [0, 1, 2].map(function (j) {
      var x0 = -2.35 + 0.4 * j, z = 0.55 + 0.18 * j, y = -1.4;
      return [[x0, -0.75, 0.5], [x0, y, z], [0.35 + 0.12 * j, y, z + 0.6], [0.5 + 0.1 * j, 0.62, 0.95], [1.3, 0.62, 0.24 - 0.2 * j]];
    });
    paths.forEach(function (path, j) { v.wire(path, live[j] > 0 ? LINE[j][1] : '#b4bfc4', live[j] > d.flc * 1.2 ? 5 : 3.4); });
    // Current markers move along each live cable. More current gives bigger markers.
    paths.forEach(function (path, j) {
      if (!(live[j] > 0)) return;
      for (var m = 0; m < 4; m++) {
        var along = ((s.phase / 60 + m / 4 + 0.12) % 1) * 4, leg = Math.min(3, Math.floor(along)), f = along - leg, p = path[leg], q = path[leg + 1];
        v.dot([0, 1, 2].map(function (e) { return p[e] + (q[e] - p[e]) * f; }), clamp(2 + 1.4 * live[j] / d.flc, 2, 7), '#f4a62a');
      }
    });
    v.paint(c);
    var dial = v.at(DIAL), seen = v.facing(DIAL, [0, 0, 1]) > 2.5, motor = v.at([1.7, -0.35, 0.8]), cable = v.at([-0.7, -1.4, 0.9]);
    if (seen) {
      var turnTo = (225 - 270 * clamp((s.dial - DIAL_LOW) / (DIAL_HIGH - DIAL_LOW), 0, 1)) * RAD, tip = v.at([DIAL[0] + 0.24 * Math.cos(turnTo), DIAL[1] + 0.24 * Math.sin(turnTo), DIAL[2] + 0.01]);
      g.line(dial[0], dial[1], tip[0], tip[1], INK, 3);
      g.dot(dial[0], dial[1], 2.5, INK);
    }
    spots = [['motor', motor[0] / w, motor[1] / h], ['cable', cable[0] / w, cable[1] / h]];
    if (seen) spots.push(['dial', dial[0] / w, dial[1] / h]);
    // Part names sit on their blocks when the front of the starter faces the viewer.
    if (seen) [['Fuses', 1.32], ['Contactor', 0.64]].forEach(function (n) {
      var q = v.at([-1.3, n[1], 0.54]);
      write(n[0], q[0] + 4, q[1], { align: 'left', size: 12, bold: true });
    });
    write(verdict(s, d), w / 2, 12, { size: 14, bold: true, colour: alarm(s, d) ? BAD : GOOD });
    write(seen ? 'Dial ' + s.dial.toFixed(1) + ' A' : 'Turn to see the dial', dial[0], dial[1] + (seen ? k * 0.42 + 6 : 0), { size: 12, bold: true });
    write('Motor FLC ' + d.flc.toFixed(1) + ' A', motor[0], motor[1], { size: 12, bold: true, max: w * 0.4 });
    // Live line currents and overload heating
    var py = vh + 2, half = (w - 24) / 2;
    panel(c, 2, py, w - 4, low - 4);
    LINE.forEach(function (l, j) {
      var y = py + 18 + j * 24, room = half - 80, share = clamp(live[j] / d.flc / 2, 0, 1);
      write(l[0], 10, y, { align: 'left', size: 12, bold: true, plain: true });
      c.fillStyle = '#e3e9ec'; c.fillRect(32, y - 6, room, 12);
      c.fillStyle = l[1]; c.fillRect(32, y - 6, room * share, 12);
      c.strokeStyle = '#5b6b73'; c.lineWidth = 1; c.strokeRect(32, y - 6, room, 12);
      write(live[j].toFixed(1) + ' A', 38 + room, y, { align: 'left', size: 12, bold: true, plain: true, max: 52 });
    });
    heatBar(c, half + 20, py + 22, half - 8, 12, heatName('Overload', d), d.now.relay, '#d9912b', write);
    heatBar(c, half + 20, py + 62, half - 8, 12, heatName('Winding', d), d.now.winding, COPPER, write);
  }
  function tap(x, y, s, d) {
    if (!spots.length) return {};
    var best = spots.slice().sort(function (a, b) { return Math.hypot(a[1] - x, a[2] - y) - Math.hypot(b[1] - x, b[2] - y); })[0];
    if (Math.hypot(best[1] - x, best[2] - y) > 0.2) return {};
    return best[0] === 'dial' ? { dial: d.wanted } : trigger(best[0] === 'motor' ? 'over' : 'phase', s);
  }
  // Start just before the event, or just after it in Step mode, so the change is seen straight away.
  function trigger(event, s) { return { event: event, phase: s.stepMode ? 135 : 120, playing: !s.stepMode }; }
  // The same jobs for the live rig. dial takes amps, or nothing to suit the motor.
  var ACTIONS = {
    dial: function (value, s, d) { return { dial: Number.isFinite(value) ? value : d.wanted }; },
    motor: function (value, s) { return trigger('over', s); },
    cable: function (value, s) { return trigger('phase', s); }
  };

  /* ---------- words ---------- */
  function sensed(s, d) { return d.now.sensed.toFixed(1) + ' A'; }
  function read(s, d) {
    return [['Full-load current', d.flc.toFixed(1) + ' A'], ['Overload set to', s.dial.toFixed(1) + ' A, ' + { low: 'too low', high: 'too high', suits: 'suits motor' }[fit(s, d)]], ['Overload sees', sensed(s, d)],
      ['L1 / L2 / L3', d.now.lines.map(function (a) { return a.toFixed(1); }).join(' / ') + ' A'], ['Overload heat', Math.round(d.now.relay * 100) + '% of trip'], ['State', verdict(s, d)]];
  }
  function say(s, d) {
    var l = d.now.lines;
    return verdict(s, d) + '. Line currents: L1 ' + l[0].toFixed(1) + ', L2 ' + l[1].toFixed(1) + ' and L3 ' + l[2].toFixed(1) + ' amps. Full-load current is ' + d.flc.toFixed(1) + ' amps. The overload is set to ' + s.dial.toFixed(1) +
      ' amps ' + (s.place === 'delta' ? 'inside the delta loop' : 'in the supply line') + '. Overload heating is ' + Math.round(d.now.relay * 100) + ' percent of its trip level and winding heating is ' + Math.round(d.now.winding * 100) + ' percent of the example limit.' +
      (d.now.off ? ' The motor is off.' : '');
  }

  ECD.lab({
    id: 'mch-09',
    outcome: 'The apprentice can explain why motors need overload and short-circuit protection, describe phase failure protection, and select a suitable overload setting from the nameplate current.',
    term: 'Full-load current (FLC) is the line current a motor draws at rated output. An overload relay trips when too much current for too long would overheat the windings.',
    topic: 'motor overload, short-circuit and phase failure protection with example values',
    mapping: 'UEEEL0024 KE motor protection: reasons, overload types, thermal and magnetic devices, HRC fuses, voltage effects, repetitive starting, phase failure and device selection.',
    notes: [
      { title: 'Two different jobs', body: ['Overload protection handles current that is somewhat too high for too long. It is slow enough to ride through a normal start.', 'Short-circuit protection handles very high fault current. HRC fuses or a circuit breaker with a magnetic trip clear it fast. A thermal overload is not made to break a short circuit.', 'HRC means high rupturing capacity. A thermal overload bends a heated metal strip to trip. An electronic overload measures current. A magnetic trip acts almost at once on very high current.'] },
      { title: 'Phase failure', body: ['If one supply phase is lost, the running motor single-phases. Current rises in the other two phases and the windings can overheat and burn out.', 'Phase failure protection sees the missing phase and trips without waiting for the overload to heat up.'] },
      { title: 'Heat adds up', body: ['Starting current is high. Repeated starts or reversals leave no time to cool, so heat builds in the windings.', 'Undervoltage can make a loaded motor draw more current. Overvoltage can overheat the iron and stress insulation. Hot, dusty, wet or hazardous areas may need special motors and protection.', 'A thermal cut-out or thermistor in the winding senses temperature directly.'] },
      { title: 'On the job: pump or fan starter', body: ['Read the full-load current from the motor nameplate and set the overload to suit. In a star-delta starter with the overload inside the delta loop, each pole sees winding current. That is about 0.58 of the line current.', 'Check the setting and device selection against the manufacturer data and the current AS/NZS 3000. IEC requirements are a separate check for international work.', 'Find the cause before resetting a trip. Setting work is for trained and authorised people on isolated equipment.'] },
      { title: 'About this model', body: ['The motor is delta connected and keeps the same shaft load after a phase is lost. Screen time is compressed. The heating curve, trip level and 6.5 times starting current are teaching values, not a manufacturer trip curve.', 'With the overload inside the delta loop, the model uses a star-delta start. Its starting line current is one third of the direct start. The dial counts as suited when it is within 5% of the calculated value. That band is only for this model.'] },
      { title: 'Supply and standards', body: [AU.note, AU.standard, AU.otherStandard, 'The model motor is rated for the ' + VOLTS + ' V nominal supply at ' + AU.hertz + ' Hz. The same output on a ' + AU.siteLineVolts + ' V nameplate has a slightly lower full-load current. Always set the overload from the nameplate in front of you.'] }
    ],
    state: { event: 'over', dial: tenth(fullLoad(11, 0.85, 88)), place: 'line', guard: 'off', kw: 11, pf: 0.85, eff: 88 },
    controls: [
      { key: 'event', label: 'What happens', options: [['run', 'Normal run'], ['over', 'Overload'], ['phase', 'Lose a phase'], ['starts', 'Repeat starts'], ['short', 'Short circuit']], parts: ['teach', 'rig'] },
      { key: 'dial', label: 'Overload dial', min: DIAL_LOW, max: DIAL_HIGH, step: 0.1, unit: 'A', parts: ['teach', 'rig'] },
      { key: 'guard', label: 'Phase failure protection', options: [['off', 'Off'], ['on', 'On']], parts: ['teach', 'rig'], show: function (s) { return s.event === 'phase'; } },
      { key: 'place', label: 'Overload position', options: [['line', 'Supply line'], ['delta', 'Inside delta loop']], parts: ['rig', 'calc'] },
      { label: 'Set dial to suit motor', action: function (s) { return { dial: model(s).wanted }; }, parts: ['rig'] },
      { key: 'kw', label: 'Motor output', min: 4, max: 15, step: 0.5, unit: 'kW', parts: ['calc'] },
      { key: 'pf', label: 'Power factor', min: 0.7, max: 0.95, step: 0.01, unit: '', parts: ['calc'] },
      { key: 'eff', label: 'Efficiency', min: 75, max: 95, step: 1, unit: '%', parts: ['calc'] }
    ],
    model: model, speed: 36, step: 15,
    teach: {
      lead: 'Watch the current during a start, an overload or a lost phase. The overload heats up and trips when its bar reaches the mark. The bar then falls as it cools.',
      caption: 'The green dashed line is the overload setting. The current scale is squeezed above twice full-load current so the starting peak fits.',
      hint: 'Set the dial too high, then too low. Compare which bar reaches its mark first.',
      draw: draw2, read: read, describe: say
    },
    rig: {
      title: 'Set the starter and test the trip',
      lead: 'Set the overload dial to suit the motor nameplate. Then trigger an overload or lose a phase and watch the starter respond.',
      caption: 'Bigger orange markers mean more current. A grey cable has none. The contacts lift on an overload or phase failure trip. Blown fuses turn dark.',
      hint: 'Tap the dial to set it. Tap the motor for an overload or a cable to lose a phase. The controls do the same jobs.',
      studio: { make: 'createTesting', actions: ACTIONS },
      draw: draw3, read: read, describe: say, tap: tap
    },
    calc: {
      title: 'Full-load current and overload setting',
      intro: 'Nameplate example: a generic 11 kW, 415 V motor has a power factor of 0.85 and an efficiency of 88%. Find its full-load current and the overload setting. For comparison, a TECO 11 kW 4-pole motor datasheet gives 91.5% efficiency and 19.8 A.',
      basis: 'Illustrative example only, on a 415 V nameplate, still very standard on site. The live sum uses a motor rated at the ' + VOLTS + ' V nominal supply, so its current is a little higher. Use the real nameplate current for a real motor. Check the setting rule against manufacturer data and current AS/NZS 3000. Treat IEC requirements separately.',
      steps: [
        { title: 'Write the formula', math: 'I = P ÷ (√3 × VL × pf × efficiency)', say: 'Output power is in watts. Efficiency is a decimal, so 88% is 0.88.' },
        { title: 'Put in the numbers', math: 'I = 11 000 ÷ (√3 × 415 × 0.85 × 0.88) = 20.5 A', say: 'This is the full-load line current.', answer: true },
        { title: 'Overload in the supply line', math: 'Setting = 20.5 A', say: 'The overload sees line current, so use the nameplate full-load current.', answer: true },
        { title: 'Overload inside the delta loop', math: '20.5 ÷ √3 = 11.8 A', say: 'Each overload pole sees winding current. Using the rounded 0.58 gives 0.58 × 20.5 = 11.9 A.', answer: true }
      ],
      sum: function (s, d) {
        return 'I = ' + s.kw * 1000 + ' ÷ (√3 × ' + VOLTS + ' × ' + s.pf.toFixed(2) + ' × ' + (s.eff / 100).toFixed(2) + ') = ' + d.flc.toFixed(1) + ' A.' + (s.place === 'delta' ? ' Inside the delta loop: ' + d.flc.toFixed(1) + ' ÷ √3 = ' + d.set.toFixed(1) + ' A.' : '');
      },
      status: function (s, d) { return 'Full-load current is ' + d.flc.toFixed(1) + ' A. The example overload setting is ' + d.set.toFixed(1) + ' A ' + (s.place === 'delta' ? 'inside the delta loop.' : 'in the supply line.'); }
    },
    check: [
      { prompt: 'Why is phase failure protection important for three-phase motors?', options: [['a', 'It makes the motor start faster'], ['b', 'If one phase is lost, current rises in the other two and the windings can burn out'], ['c', 'It lets the motor keep running safely on two phases']], answer: 'b',
        right: 'Correct. If one supply phase is lost the motor single-phases. Current rises in the other two phases and the windings can overheat and burn out.',
        wrong: { a: 'It does not change the start. If one supply phase is lost the motor single-phases. Current rises in the other two phases and the windings can overheat and burn out.', c: 'It stops the motor. If one supply phase is lost the motor single-phases. Current rises in the other two phases and the windings can overheat and burn out.' } },
      { prompt: 'Which is an effect of repeated starting?', options: [['a', 'The windings heat up, which can damage insulation or trip the overload'], ['b', 'The windings cool down because the motor keeps stopping'], ['c', 'The full-load current on the nameplate goes up']], answer: 'a',
        right: 'Correct. The windings heat up from repeated high starting current, which can damage insulation or trip the overload.',
        wrong: { b: 'Short stops do not give enough time to cool. The windings heat up from repeated high starting current, which can damage insulation or trip the overload.', c: 'The nameplate rating does not change. The windings heat up from repeated high starting current, which can damage insulation or trip the overload.' } },
      { prompt: 'A motor is 7.5 kW, 415 V, power factor 0.83 and efficiency 87%. Find the full-load current.', fields: [{ label: 'Full-load current', value: 14.5, unit: 'A', aliases: ['amp', 'amps', 'ampere', 'amperes'] }],
        right: 'Correct. I = 7500 ÷ (√3 × 415 × 0.83 × 0.87) ≈ 14.4496 A. Round the original result to 14.4 A for one decimal place or 14.45 A for two. This check also accepts 14.5 A.', wrong: 'I = P ÷ (√3 × VL × pf × efficiency) = 7500 ÷ (√3 × 415 × 0.83 × 0.87) ≈ 14.4496 A. Round the original result to 14.4 A for one decimal place or 14.45 A for two. This check also accepts 14.5 A.' }
    ]
  });
})();
