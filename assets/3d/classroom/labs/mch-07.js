/* ENG-EMT-001 · labs/mch-07.js · Synchronous machines and alternators
   Source: Syllabus Rev02 section 03.07. Illustrative teaching model, not machine design data. */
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
    function paint(c) {
      items.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (item) { item[1](c); });
      items = [];
    }
    return { at: at, face: face, box: box, rod: rod, wire: wire, paint: paint, facing: facing };
  }

  /* ---------- model ---------- */
  // Teaching assumptions: 100% field gives the chosen line voltage at 50 Hz with no load. Reactance is 0.4 of rated impedance at 50 Hz.
  // Line voltage, full-load current and power factor come from the Calc sliders, so every part uses the same machine.
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js
  var REACT = 0.4, BEND = 0.3, FIELD_TOP = 150;
  function sine(s, pf) { return pf === 'one' ? 0 : (pf === 'lag' ? 1 : -1) * Math.sqrt(Math.max(0, 1 - s.power * s.power)); }
  function pfName(s) { return s.pf === 'one' || s.power > 0.999 ? 'unity' : s.power.toFixed(2) + (s.pf === 'lag' ? ' lagging' : ' leading'); }
  function hertz(rpm, poles) { return rpm * poles / 120; }
  function syncSpeed(f, poles) { return 120 * f / poles; }
  function open(field) { var x = field / 100; return x * (1 + BEND) / (1 + BEND * x); } // magnetising curve, 1 at 100% field
  function fieldFor(e) { return e >= (1 + BEND) / BEND ? Infinity : 100 * e / (1 + BEND - BEND * e); }
  function drop(s, load, pf, f) { var x = load / 100 * REACT * f / 50; return Math.sqrt(1 + 2 * x * sine(s, pf) + x * x); }
  function terminal(s, field, load, pf, f) { return s.lineV * open(field) * f / 50 / drop(s, load, pf, f); }
  function heldField(s, load, pf, f) { return Math.min(FIELD_TOP, fieldFor(drop(s, load, pf, f) * 50 / f)); }
  function model(s) {
    var poles = Number(s.poles), f = hertz(s.rpm, poles), on = s.avr === 'on';
    var field = on ? heldField(s, s.load, s.pf, f) : s.excite, volts = terminal(s, field, s.load, s.pf, f);
    // Motor on a fixed 50 Hz supply. Load angle: rotor lag behind the field in electrical degrees.
    var pull = open(s.excite), need = s.shaft / 100 * 0.5, held = pull > 0 && need <= pull * 0.985;
    var amps = s.load / 100 * s.amps * volts / s.lineV, kva = Math.sqrt(3) * s.lineV * s.amps / 1000;
    return {
      poles: poles, hertz: f, field: field, volts: volts, amps: amps, avrOn: on, limit: on && field >= FIELD_TOP - 1e-9 && volts < s.lineV - 0.5,
      shaftTurn: (s.phase + s.turn) % 360, motorSpeed: syncSpeed(50, poles), pull: pull, need: need, held: held,
      lag: held ? Math.asin(need / pull) / RAD : 0, kva: kva, kw: kva * s.power, calcSpeed: syncSpeed(50, poles)
    };
  }
  // Coil voltage as a share of its peak. A pole passing the coil side gives the peak.
  function coilShare(d, coil, back) { return Math.sin((d.shaftTurn * d.poles / 2 - 120 * coil - (back || 0)) * RAD); }

  /* ---------- shared pictures ---------- */
  var COILS = [['U', RED, null], ['V', '#ffffff', '#33454e'], ['W', BLUE, null]];
  function waves(c, x, y, w, h, s, d, write) {
    var peak = d.volts * Math.SQRT2 / Math.sqrt(3), top = [400, 600, 900, 1200, 1600, 2600].find(function (v) { return v >= peak * 1.02; }) || Math.ceil(peak * 1.02 / 1000) * 1000;
    var left = x + 8, right = x + w - 22, mid = y + h / 2 + 8, tall = h / 2 - 22;
    panel(c, x, y, w, h);
    write('Coil voltages, last 40 ms', x + 8, y + 12, { align: 'left', size: 12, bold: true, max: w - 90 });
    write('±' + top + ' V', x + w - 6, y + 12, { align: 'right', size: 11, colour: VOLT });
    c.strokeStyle = '#c3ced3'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(left, mid); c.lineTo(right, mid);
    c.moveTo(left, mid - tall); c.lineTo(left, mid + tall); c.stroke();
    COILS.forEach(function (coil, j) {
      var points = [], n = 140;
      for (var i = 0; i <= n; i++) {
        points.push([left + (right - left) * i / n, mid - tall * peak / top * coilShare(d, j, 360 * d.hertz * 0.04 * (1 - i / n))]);
      }
      trace(c, points, coil[1], 2.2, coil[2]);
    });
    // Live coils at the right edge. Letters are spread so they never sit on each other.
    var tags = COILS.map(function (coil, j) { return { name: coil[0], real: mid - tall * peak / top * coilShare(d, j), colour: j === 1 ? '#33454e' : coil[1] }; })
      .sort(function (a, b) { return a.real - b.real; });
    var gap = Math.min(14, tall * 0.9);
    tags.forEach(function (t, i) { t.y = i ? Math.max(t.real, tags[i - 1].y + gap) : Math.max(t.real, mid - tall); });
    var over = Math.max(0, tags[2].y - (mid + tall));
    tags.forEach(function (t) {
      c.beginPath(); c.arc(right, t.real, 3.5, 0, 7); c.fillStyle = t.colour; c.fill();
      write(t.name, x + w - 6, t.y - over, { align: 'right', size: 12, bold: true, colour: t.colour });
    });
  }
  function loadCurve(c, x, y, w, h, s, d, write) {
    panel(c, x, y, w, h);
    var left = x + 10, right = x + w - 12, low = y + h - 20, high = y + 34;
    function volts(load, pf) { return terminal(s, d.avrOn ? heldField(s, load, pf, d.hertz) : s.excite, load, pf, d.hertz); }
    var most = Math.max(s.lineV, volts(0, 'one'), volts(100, 'lead')), top = [600, 1000, 1500].find(function (v) { return v >= most; }) || 3000;
    function py(v) { return low - (low - high) * clamp(v / top, 0, 1); }
    function px(load) { return left + (right - left) * load / 100; }
    write('0–' + top + ' V against load', x + 8, y + 12, { align: 'left', size: 12, bold: true, max: w - 14 });
    c.strokeStyle = '#8b999f'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(left, high); c.lineTo(left, low); c.lineTo(right, low); c.stroke();
    c.setLineDash([5, 4]); c.strokeStyle = GOOD; c.beginPath(); c.moveTo(left, py(s.lineV)); c.lineTo(right, py(s.lineV)); c.stroke(); c.setLineDash([]);
    ['lag', 'one', 'lead'].forEach(function (pf) {
      var points = [];
      for (var load = 0; load <= 100; load += 5) {
        points.push([px(load), py(volts(load, pf))]);
      }
      trace(c, points, pf === s.pf ? VOLT : '#c9c2dc', pf === s.pf ? 3 : 1.5);
    });
    c.beginPath(); c.arc(px(s.load), py(d.volts), 6, 0, 7); c.fillStyle = VOLT; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke();
    write(s.lineV + ' V target', right, py(s.lineV) + (py(s.lineV) + 26 > low ? -10 : 11), { align: 'right', size: 11, colour: GOOD, max: w - 24 });
    write('0%', left, low + 10, { align: 'left', size: 11, colour: SOFT });
    write('Load 100%', right, low + 10, { align: 'right', size: 11, colour: SOFT });
  }

  /* ---------- 2D: end view, waves and the load curve ---------- */
  function draw2(c, w, h, s, d, g) {
    var write = writer(c, w), wide = w >= 560, topH = wide ? h : h * 0.53, ax = wide ? w * 0.4 : w * 0.52;
    var r = Math.min(ax / 2 - 10, topH / 2 - (wide ? 34 : 25)), cx = ax / 2, cy = topH / 2 + 2;
    c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = STEEL; c.fill();
    c.strokeStyle = '#6b7b83'; c.lineWidth = 1.5; c.stroke();
    c.beginPath(); c.arc(cx, cy, r * 0.74, 0, 7); c.fillStyle = '#f6f9fa'; c.fill(); c.stroke();
    var pairs = d.poles / 2, i;
    // Coil sides in slots. Dot is out of the page, cross is into the page.
    for (i = 0; i < d.poles * 3; i++) {
      var elec = 30 + 60 * i, mech = elec / pairs * RAD, which = [1, 0, 2][i % 3], share = Math.cos((d.shaftTurn * pairs - elec) * RAD) * Math.min(1, d.volts / s.lineV);
      var sx = cx + r * 0.84 * Math.cos(mech), sy = cy - r * 0.84 * Math.sin(mech), size = clamp(r * (d.poles === 6 ? 0.075 : 0.1), 5, 14);
      c.beginPath(); c.arc(sx, sy, size + 4 * Math.abs(share), 0, 7); c.fillStyle = 'rgba(90,58,156,' + (0.4 * Math.abs(share)).toFixed(3) + ')'; c.fill();
      c.beginPath(); c.arc(sx, sy, size, 0, 7); c.fillStyle = COILS[which][1]; c.fill(); c.strokeStyle = '#33454e'; c.lineWidth = 1; c.stroke();
      var mark = which === 1 ? '#163447' : '#ffffff';
      if (share > 0.08) { c.beginPath(); c.arc(sx, sy, size * 0.32, 0, 7); c.fillStyle = mark; c.fill(); }
      else if (share < -0.08) { var q = size * 0.45; g.line(sx - q, sy - q, sx + q, sy + q, mark, 1.6); g.line(sx - q, sy + q, sx + q, sy - q, mark, 1.6); }
      if (d.poles < 6 || r > 90) write(COILS[which][0], cx + r * 1.0 * Math.cos(mech), cy - r * 1.0 * Math.sin(mech), { size: 11, bold: true });
    }
    // Rotor. The field arrows grow with the field current.
    for (i = 0; i < d.poles; i++) {
      var a = d.shaftTurn * RAD + i * 2 * Math.PI / d.poles, half = Math.min(0.5, 0.36 * Math.PI / d.poles * 1.7), north = i % 2 === 0;
      c.beginPath();
      c.moveTo(cx + r * 0.2 * Math.cos(a - half), cy - r * 0.2 * Math.sin(a - half));
      c.arc(cx, cy, r * 0.62, -(a - half), -(a + half), true);
      c.lineTo(cx + r * 0.2 * Math.cos(a + half), cy - r * 0.2 * Math.sin(a + half));
      c.closePath(); c.fillStyle = north ? RED : BLUE; c.fill();
      var reach = r * (0.1 * clamp(d.field / 100, 0, 1.4));
      if (reach > 2) {
        var inner = [cx + r * 0.63 * Math.cos(a), cy - r * 0.63 * Math.sin(a)], outer = [cx + (r * 0.63 + reach) * Math.cos(a), cy - (r * 0.63 + reach) * Math.sin(a)];
        if (north) g.arrow(inner[0], inner[1], outer[0], outer[1], TEAL, 3); else g.arrow(outer[0], outer[1], inner[0], inner[1], TEAL, 3);
      }
      write(north ? 'N' : 'S', cx + r * 0.46 * Math.cos(a), cy - r * 0.46 * Math.sin(a), { size: clamp(r * 0.18, 11, 18), bold: true, colour: '#ffffff', plain: true });
    }
    c.beginPath(); c.arc(cx, cy, r * 0.2, 0, 7); c.fillStyle = '#52636c'; c.fill();
    write('Turning rotor, fixed coils', cx, 11, { size: 12, bold: true, max: ax - 6 });
    write(Math.round(s.rpm) + ' rpm · ' + d.hertz.toFixed(1) + ' Hz', cx, topH - (wide ? 12 : 8), { size: 12, max: ax - 6 });
    if (wide) {
      waves(c, ax + 6, 8, w - ax - 14, h * 0.5 - 12, s, d, write);
      loadCurve(c, ax + 6, h * 0.5 + 4, w - ax - 14, h * 0.5 - 12, s, d, write);
    } else {
      loadCurve(c, ax + 2, 4, w - ax - 6, topH - 8, s, d, write);
      waves(c, 4, topH + 4, w - 8, h - topH - 8, s, d, write);
    }
  }

  /* ---------- 3D: cutaway machine ---------- */
  function round(r, deg, x) { return [x, r * Math.sin(deg * RAD), -r * Math.cos(deg * RAD)]; } // anticlockwise seen from the slip-ring end
  function draw3(c, w, h, s, d, g) {
    var write = writer(c, w), motor = s.machine === 'motor', wide = w >= 560, low = wide ? 0 : h * 0.36;
    var vw = wide ? w * 0.6 : w, vh = h - low, k = Math.min(vw / 6, vh / 4.9);
    var v = solid(vw / 2, vh / 2 + 6, k, s.angle - 50, 24), pairs = d.poles / 2, i;
    var fieldAt = s.phase, rotorAt = motor ? (d.held ? fieldAt - d.lag / pairs : 0) : d.shaftTurn;
    // Stator ring with the top front quarter cut away.
    var from = 190, to = 440, n = 25;
    for (i = 0; i < n; i++) {
      var a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n, m = (a + b) / 2;
      v.face([round(1.7, a, -1), round(1.7, b, -1), round(1.7, b, 1), round(1.7, a, 1)], round(1, m, 0), '#7f929b');
      v.face([round(1.28, a, -1), round(1.28, b, -1), round(1.28, b, 1), round(1.28, a, 1)], round(-1, m, 0), '#b9c6cc');
      [-1, 1].forEach(function (x) { v.face([round(1.28, a, x), round(1.28, b, x), round(1.7, b, x), round(1.7, a, x)], [x, 0, 0], '#9fb0b8'); });
    }
    [[from, -1], [to, 1]].forEach(function (cut) {
      var normal = [0, Math.cos(cut[0] * RAD) * cut[1], Math.sin(cut[0] * RAD) * cut[1]];
      v.face([round(1.28, cut[0], -1), round(1.7, cut[0], -1), round(1.7, cut[0], 1), round(1.28, cut[0], 1)], normal, '#d8a27d');
    });
    var letters = [];
    for (i = 0; i < d.poles * 3; i++) {
      var elec = 30 + 60 * i, mech = elec / pairs;
      if ((mech + 360 - from) % 360 > to - from) continue;
      var which = [1, 0, 2][i % 3], p = round(1.24, mech, 0);
      v.rod([-1.18, p[1], p[2]], [1.18, p[1], p[2]], 0.085, which === 1 ? '#f4f4f0' : COILS[which][1], 8, 0.05);
      letters.push([COILS[which][0], round(1.5, mech, 1.02), which]);
    }
    // Rotor: shaft, hub, field poles and the two slip rings.
    v.rod([-2.2, 0, 0], [2.05, 0, 0], 0.16, '#8a979d', 10);
    v.rod([-0.85, 0, 0], [0.85, 0, 0], 0.42, '#5e707a', 16);
    v.rod([1.3, 0, 0], [1.42, 0, 0], 0.27, COPPER, 14, 0.05);
    v.rod([1.6, 0, 0], [1.72, 0, 0], 0.27, COPPER, 14, 0.05);
    for (i = 0; i < d.poles; i++) {
      var out = rotorAt + i * 360 / d.poles, side = d.poles === 2 ? 0.44 : d.poles === 4 ? 0.36 : 0.27;
      v.box(round(0.78, out, 0), [0.85, 0.34, side], i % 2 ? BLUE : RED, [[1, 0, 0], round(1, out, 0), round(1, out + 90, 0)]);
    }
    v.paint(c);
    var ring = v.at([1.55, -0.3, 0]), ringTag = [ring[0], Math.min(vh - 24, ring[1] + k * 1.15)];
    if (v.facing([1.02, 0, 0], [1, 0, 0]) > 4) {
      for (i = 0; i < d.poles; i++) {
        var q = v.at(round(0.8, rotorAt + i * 360 / d.poles, 0.87));
        write(i % 2 ? 'S' : 'N', q[0], q[1], { size: clamp(k * 0.32, 11, 20), bold: true, colour: '#ffffff', plain: true });
      }
      if (d.poles === 2 || k > 55) letters.forEach(function (l) {
        var t = v.at(l[1]);
        if (Math.abs(t[1] - ringTag[1]) > 15 || Math.abs(t[0] - ringTag[0]) > 80) write(l[0], t[0], t[1], { size: 12, bold: true });
      });
    }
    var hub = v.at([1.1, 0, 0]);
    if (motor) {
      for (i = 0; i < pairs; i++) {
        var tip = v.at(round(1.22, fieldAt + i * 360 / pairs, 1.1));
        g.arrow(hub[0], hub[1], tip[0], tip[1], TEAL, 4);
      }
    }
    g.line(ring[0], ring[1], ringTag[0], ringTag[1] - 8, INK, 1);
    write('Slip rings feed DC in', ringTag[0], ringTag[1], { size: 12 });
    write(motor ? 'Synchronous motor' : 'Alternator', 8, 12, { align: 'left', size: 13, bold: true });
    write(motor ? 'Teal arrow: stator field' : 'Drag to turn the rotor', 8, 29, { align: 'left', size: 12, colour: TEAL });
    var bx = wide ? vw + 4 : 4, by = wide ? 34 : vh + 2, bw = wide ? w - vw - 12 : w - 8, bh = wide ? h - 68 : low - 6;
    if (motor) torque(c, bx, by, bw, bh, d, write);
    else {
      waves(c, bx, by, bw, bh, s, d, write);
      write(Math.round(d.volts) + ' V line · ' + d.hertz.toFixed(1) + ' Hz', bx + bw / 2, wide ? 18 : by - 9, { size: 14, bold: true, colour: VOLT });
    }
  }
  function torque(c, x, y, w, h, d, write) {
    panel(c, x, y, w, h);
    var left = x + 12, right = x + w - 12, low = y + h - 20, high = y + 32, top = 1.4;
    function px(deg) { return left + (right - left) * deg / 180; }
    function py(t) { return low - (low - high) * t / top; }
    var points = [];
    for (var deg = 0; deg <= 180; deg += 5) points.push([px(deg), py(d.pull * Math.sin(deg * RAD))]);
    write('Pull available against rotor lag', x + 8, y + 12, { align: 'left', size: 12, bold: true, max: w - 14 });
    c.strokeStyle = '#8b999f'; c.lineWidth = 1; c.beginPath(); c.moveTo(left, low); c.lineTo(right, low); c.stroke();
    trace(c, points, TEAL, 3);
    c.setLineDash([5, 4]); c.strokeStyle = COPPER; c.lineWidth = 2; c.beginPath(); c.moveTo(left, py(d.need)); c.lineTo(right, py(d.need)); c.stroke(); c.setLineDash([]);
    write('Shaft load', right, py(d.need) + (d.need > 0.2 ? 11 : -10), { align: 'right', size: 11, colour: '#8a3f12' });
    if (d.held) {
      c.beginPath(); c.arc(px(d.lag), py(d.need), 6, 0, 7); c.fillStyle = INK; c.fill();
      write('Lag ' + d.lag.toFixed(0) + '°', clamp(px(d.lag), left + 26, right), y + h - 9, { size: 11, bold: true });
    } else write('Lost step', x + w / 2, (low + high) / 2, { size: 16, bold: true, colour: BAD });
    write('180°', right, y + h - 9, { align: 'right', size: 11, colour: SOFT });
  }

  /* ---------- words ---------- */
  function fieldText(d) { return Math.round(d.field) + '%' + (d.avrOn ? (d.limit ? ' (AVR at limit)' : ' (AVR)') : ''); }
  function readTeach(s, d) {
    return [['Speed', s.rpm + ' rpm'], ['Frequency', d.hertz.toFixed(1) + ' Hz'], ['Field current', fieldText(d)],
      ['Output line voltage', Math.round(d.volts) + ' V'], ['Load current', d.amps.toFixed(1) + ' A'], ['Load power factor', pfName(s)]];
  }
  function readRig(s, d) {
    if (s.machine === 'motor') {
      return [['Supply', s.lineV + ' V, 50 Hz'], ['Locked-in speed', d.motorSpeed + ' rpm'], ['Rotor', d.held ? 'In step' : 'Lost step'],
        ['Rotor lag', d.held ? d.lag.toFixed(0) + '° electrical' : 'Not held'], ['Field current', s.excite + '%']];
    }
    return [['Speed', s.rpm + ' rpm'], ['Frequency', d.hertz.toFixed(1) + ' Hz'], ['Field current', fieldText(d)],
      ['Output line voltage', Math.round(d.volts) + ' V'], ['Load', s.load + '%'], ['Rotor position', Math.round(d.shaftTurn) + '°']];
  }
  function sayTeach(s, d) {
    return 'End view of a ' + d.poles + '-pole alternator with the rotor at ' + Math.round(d.shaftTurn) + ' degrees. At ' + s.rpm + ' rpm it makes ' + d.hertz.toFixed(1) +
      ' hertz. Field current is ' + Math.round(d.field) + ' percent and output is ' + Math.round(d.volts) + ' volts line at ' + s.load + ' percent load, power factor ' + pfName(s) + '. ' +
      (d.limit ? 'The AVR has reached its field limit and cannot hold ' + s.lineV + ' volts.' : d.avrOn ? 'The AVR is holding the output at ' + Math.round(d.volts) + ' volts.' : 'The AVR is off, so the voltage moves when the load changes.');
  }
  function motorStatus(d) {
    if (!d.pull) return 'With no excitation the rotor has no field to lock in step.';
    if (!d.held) return 'The rotor has lost step. In this model the shaft load must stay at or below 98.5% of peak pull.';
    return 'The rotor turns at ' + d.motorSpeed + ' rpm, in step with the stator field, lagging it by ' + d.lag.toFixed(0) + ' electrical degrees.';
  }
  function sayRig(s, d) {
    if (s.machine === 'motor') return 'Cutaway ' + d.poles + '-pole synchronous motor on a 50 hertz supply. ' + motorStatus(d);
    return 'Cutaway ' + d.poles + '-pole alternator, rotor at ' + Math.round(d.shaftTurn) + ' degrees. Three coil voltages 120 electrical degrees apart. Output ' + Math.round(d.volts) + ' volts line at ' + d.hertz.toFixed(1) + ' hertz, field current ' + Math.round(d.field) + ' percent.';
  }
  function alternator(s) { return s.machine === 'alternator'; }

  ECD.lab({
    id: 'mch-07',
    outcome: 'The apprentice can explain how a synchronous alternator generates voltage, how excitation and load affect it, and how a synchronous motor runs at synchronous speed.',
    term: 'Excitation is the DC current fed into the rotor to make its magnetic field. An AVR (automatic voltage regulator) adjusts it to hold the output voltage steady.',
    topic: 'synchronous alternators, synchronous motors and standby generators at Cert III essentials level',
    mapping: 'UEEEL0024 KE three-phase synchronous machines; alternators and generators. Range: synchronous machines, portable and standby generators.',
    notes: [
      { title: 'How the voltage is made', body: ['The prime mover (the engine or turbine) turns the rotor. DC in the rotor winding makes north and south poles. The field sweeps past the fixed stator coils and generates a voltage in each one.', 'The three coils are spaced 120 electrical degrees apart, so the machine puts out three sine waves, one after the other.'] },
      { title: 'Speed sets frequency, excitation sets voltage', body: ['Frequency depends on speed and the number of poles: f = N × p ÷ 120.', 'At constant speed, more excitation gives more output voltage. The gain tapers off as the iron fills with magnetism.', 'Load moves the voltage too. A lagging load pulls it down the most. A leading load can push it up. The AVR senses the output and changes the excitation to correct it.'] },
      { title: 'Synchronous motor', body: ['The rotor locks onto the rotating stator field and runs at synchronous speed, Ns = 120 × f ÷ p. Load makes the rotor lag by an angle. It does not make it run slower.', 'It is brought up to speed first, then the rotor field locks it in step. Built-in cage bars, a small pony motor or a variable frequency supply can bring it up to speed. Too much load or too little excitation can make it lose step.'] },
      { title: 'On the job: standby generator', body: ['Engine speed sets the 50 Hz. Excitation sets the voltage.', 'A standby generator must be connected through a changeover switch or interlocked switching so it can never back-feed the grid and endanger supply workers. Neutral and MEN arrangements must be checked against the current AS/NZS 3000 for that installation.', 'IEC rules are a separate check for international work. This lesson does not quote a clause from either set.'] },
      { title: 'Good to know', body: ['Alternators can share load in parallel. Voltage, frequency, phase sequence and phase angle must all match before they are joined. Prime-mover power then sets the kW share and excitation sets the reactive share.', 'An induction machine driven above synchronous speed can also generate, but it needs a source of magnetising current.', 'Common generator faults include no output from a failed field supply or AVR, low frequency from a slow engine, and overload. Stay inside the nameplate kVA, kW and duty rating.'] },
      { title: 'About this model', body: ['The voltage curves use simple teaching values, not data from a real machine. The picture runs in slow motion. Changing the poles means choosing a different machine with the same rated voltage at 50 Hz. Calc sets the line voltage and full-load current. Choose Lagging or Leading to apply the power factor from Calc. Unity always means a power factor of 1.'] },
      { title: 'Supply and standards', body: [AU.note, 'To work with the site figure, set the line voltage slider on Calc to ' + AU.siteLineVolts + ' V.', AU.standard, AU.otherStandard, 'Check AS/NZS and IEC requirements separately. Nothing here shows that a machine or installation complies with a standard.'] }
    ],
    state: { poles: '4', rpm: 1500, excite: 100, load: 0, pf: 'lag', avr: 'off', machine: 'alternator', turn: 0, shaft: 50, amps: 15, lineV: AU.lineVolts, power: 0.9 },
    controls: [
      { key: 'excite', label: 'Excitation', min: 0, max: 150, step: 5, unit: '%', parts: ['teach', 'rig'], show: function (s) { return s.avr === 'off'; } },
      { key: 'load', label: 'Load', min: 0, max: 100, step: 10, unit: '%', parts: ['teach'] },
      { key: 'pf', label: 'Load power factor', options: [['lag', 'Lagging'], ['one', 'Unity'], ['lead', 'Leading']], parts: ['teach'] },
      { label: 'AVR on / off', action: function (s) { return { avr: s.avr === 'on' ? 'off' : 'on', machine: 'alternator' }; }, parts: ['teach'] },
      { label: 'AVR off, set field by hand', action: function () { return { avr: 'off' }; }, parts: ['rig'], show: function (s) { return s.avr === 'on'; } },
      { label: 'Swap alternator / motor', action: function (s) { return { machine: alternator(s) ? 'motor' : 'alternator', avr: 'off' }; }, parts: ['rig'] },
      { key: 'rpm', label: 'Engine speed', min: 500, max: 3000, step: 50, unit: 'rpm', parts: ['rig'], show: alternator },
      { key: 'shaft', label: 'Shaft load', min: 0, max: 100, step: 10, unit: '%', parts: ['rig'], show: function (s) { return !alternator(s); } },
      { key: 'poles', label: 'Poles', options: [['2', '2'], ['4', '4'], ['6', '6']], parts: ['rig', 'calc'] },
      { key: 'amps', label: 'Full-load current', min: 1, max: 50, step: 1, unit: 'A', parts: ['calc'] },
      { key: 'lineV', label: 'Line voltage', min: 380, max: 440, step: 5, unit: 'V', parts: ['calc'] },
      { key: 'power', label: 'Power factor', min: 0.5, max: 1, step: 0.05, unit: '', parts: ['calc'] }
    ],
    model: model, speed: 60, step: 15,
    teach: {
      lead: 'A magnet on the rotor sweeps past fixed coils and makes three sine waves. Change the excitation, then add load, and watch the output voltage.',
      caption: 'A dot means voltage out of the page and a cross means into the page. Each coil peaks as a pole passes it. The bold curve is the chosen power factor and the pale curves are the other two.',
      hint: 'Set the load to 100% with a lagging power factor. Then turn the AVR on and see what it does to the field current.',
      draw: draw2, read: readTeach, describe: sayTeach
    },
    rig: {
      title: 'Turn the alternator',
      lead: 'Turn the rotor, change the speed, poles and excitation, and watch the three waves. Then swap to a synchronous motor and load it up.',
      caption: 'The front of the stator is cut away. In motor view the rotor stays in step with the stator field arrow and drops further behind it as load is added.',
      hint: 'Drag across the machine to turn the rotor, or use Step on and Step back. Use Turn view to walk around it.',
      // Starts cut away, as the drawn view does. On the live machine a drag moves the camera, so its hint differs.
      studio: { make: 'createAlternator', cutaway: true, hint: 'Drag to look around the machine. Use Step on and Step back to turn the rotor.' },
      draw: draw3, read: readRig, describe: sayRig,
      drag: function (x, y, s) { return alternator(s) ? { turn: ((Math.round((clamp(x, 0, 1) * 360 - s.phase) / 5) * 5) % 360 + 360) % 360 } : {}; }
    },
    calc: {
      title: 'Speed and output of an alternator',
      intro: 'A 4-pole alternator must give 50 Hz. It delivers 15 A at 400 V with a power factor of 0.9. Find its speed, apparent power and real power.',
      basis: 'Illustrative example only. The figures show the arithmetic. They are not limits from AS/NZS or IEC standards.',
      steps: [
        { title: 'Write the speed formula', math: 'N = 120 × f ÷ p', say: 'N is speed in rpm, f is frequency in Hz and p is the number of poles.' },
        { title: 'Put in the numbers', math: 'N = 120 × 50 ÷ 4 = 1500 rpm', say: 'The engine must hold 1500 rpm to give 50 Hz.', answer: true },
        { title: 'Find the apparent power', math: 'S = √3 × 400 × 15 = 10 392 VA = 10.39 kVA', say: 'Use line voltage and line current for a balanced three-phase load.', answer: true },
        { title: 'Find the real power', math: 'P = 10.39 × 0.9 = 9.35 kW', say: 'Multiply the apparent power by the power factor.', answer: true }
      ],
      sum: function (s, d) {
        return 'N = 120 × 50 ÷ ' + d.poles + ' = ' + d.calcSpeed + ' rpm. S = √3 × ' + s.lineV + ' × ' + s.amps + ' = ' + d.kva.toFixed(2) + ' kVA. P = ' + d.kva.toFixed(2) + ' × ' + s.power.toFixed(2) + ' = ' + d.kw.toFixed(2) + ' kW.';
      },
      status: function (s, d) { return 'A ' + d.poles + '-pole machine needs ' + d.calcSpeed + ' rpm for 50 Hz. This load takes ' + d.kva.toFixed(2) + ' kVA and ' + d.kw.toFixed(2) + ' kW.'; }
    },
    check: [
      { prompt: "What sets an alternator's frequency?", options: [['a', 'Its excitation current'], ['b', 'Its speed and number of poles'], ['c', 'The size of the load']], answer: 'b',
        right: 'Correct. Speed and number of poles set the frequency: f = N × p ÷ 120.',
        wrong: { a: 'Excitation sets the voltage. Speed and number of poles set the frequency: f = N × p ÷ 120.', c: 'Load can slow a poorly governed engine, but the frequency itself comes from speed and number of poles: f = N × p ÷ 120.' } },
      { prompt: 'What happens to output voltage if excitation is reduced at constant speed?', options: [['a', "It falls, because the rotor's magnetic field is weaker"], ['b', 'It rises, because the rotor is easier to turn'], ['c', 'It stays the same, because the speed has not changed']], answer: 'a',
        right: "Correct. The output voltage falls, because the rotor's magnetic field is weaker.",
        wrong: { b: "The output voltage falls, because the rotor's magnetic field is weaker. A weaker field cannot make more voltage.", c: "Constant speed keeps the frequency the same. The output voltage falls, because the rotor's magnetic field is weaker." } },
      { prompt: 'Calculate the speed of a 6-pole alternator for 50 Hz.', fields: [{ label: 'Speed', value: 1000, unit: 'rpm', aliases: ['r/min', 'rev/min'] }],
        right: 'Correct. N = 120 × 50 ÷ 6 = 1000 rpm.', wrong: 'Use N = 120 × f ÷ p. N = 120 × 50 ÷ 6 = 1000 rpm.' }
    ]
  });
})();
