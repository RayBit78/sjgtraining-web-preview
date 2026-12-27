/* LESSON-AC-11 · Neutral current, unbalanced loads and the MEN system. */
(function () {
  'use strict';
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js
  var RED = '#b3261e', WHITE = '#6b7880', BLUE = '#1f3f8f', BLACK = '#20282d', EARTH = '#1b7a37', AMBER = '#b45f00';
  var PHASES = [['A', 'a', RED, 0], ['B', 'b', WHITE, -120], ['C', 'c', BLUE, 120]];
  var JOINT = { good: 0, r5: 5, r50: 50, open: Infinity };
  var JOINT_NAME = { good: 'good', r5: '5 Ω', r50: '50 Ω', open: 'open' };
  var VP = AU.phaseVolts, VL = AU.lineVolts, RAD = Math.PI / 180;
/* ---------- small drawing kit, private to this lesson ---------- */
  var INK = '#163447', SOFT = '#4c5d66', FONT = 'px system-ui, -apple-system, "Segoe UI", sans-serif';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fix(v, n) { return String(Number((v + 1e-9).toFixed(n))); }
  function widthOf(c, text, size) { c.font = '700 ' + size + FONT; return c.measureText(text).width; }
  // One line of text, made smaller if needed so that it stays inside its space.
  function line(c, g, text, x, y, room, size, colour, align, bold) {
    while (size > 11 && widthOf(c, text, size) > room) size--;
    g.text(text, x, y, colour || INK, size, align || 'left', bold !== false);
  }
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16), out = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) {
      return Math.round(clamp(k > 1 ? v + (255 - v) * (k - 1) : v * k, 0, 255));
    });
    return 'rgb(' + out.join(',') + ')';
  }
  function shape(c, pts, fill, stroke, width) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width || 1; c.stroke(); }
  }
  function path(c, pts, colour, width, dash) {
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (dash) c.setLineDash(dash);
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.strokeStyle = colour; c.lineWidth = width; c.stroke();
    c.restore();
  }
  // Name tags with leader lines. Each one takes the clearest free spot near its anchor.
  function tags(c, list, box, size) {
    var used = [];
    list.forEach(function (t) {
      var tw = widthOf(c, t.text, size) + 10, th = size + 7, best = null;
      [20, 32, 46, 62, 80, 100].forEach(function (r, ring) {
        for (var k = 0; k < 16; k++) {
          var a = (t.dir || 0) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
          var x = clamp(t.x + Math.cos(a) * (r + tw * 0.35), box[0] + tw / 2 + 2, box[2] - tw / 2 - 2);
          var y = clamp(t.y + Math.sin(a) * r, box[1] + th / 2 + 2, box[3] - th / 2 - 2), cost = ring * 3 + k;
          used.forEach(function (u) {
            var ox = (tw + u[2]) / 2 + 2 - Math.abs(x - u[0]), oy = (th + u[3]) / 2 + 2 - Math.abs(y - u[1]);
            if (ox > 0 && oy > 0) cost += 200 + ox * oy;
          });
          if (Math.abs(x - t.x) < tw / 2 && Math.abs(y - t.y) < th / 2) cost += 25;
          if (!best || cost < best[4]) best = [x, y, tw, th, cost];
        }
      });
      used.push(best);
      path(c, [[t.x, t.y], [best[0], best[1]]], t.colour || INK, 1.25);
      t.box = best;
    });
    list.forEach(function (t) {
      var b = t.box;
      c.fillStyle = t.on ? (t.colour || INK) : '#ffffff';
      c.fillRect(b[0] - b[2] / 2, b[1] - b[3] / 2, b[2], b[3]);
      c.strokeStyle = t.colour || INK; c.lineWidth = 1.25;
      c.strokeRect(b[0] - b[2] / 2, b[1] - b[3] / 2, b[2], b[3]);
      c.font = '700 ' + size + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = t.on ? '#ffffff' : (t.colour || INK);
      c.fillText(t.text, b[0], b[1] + 0.5);
    });
  }
  // A tiny solid-object scene: faces and wires are sorted by depth, far to near.
  function scene(c, g, cx, cy, S, yaw) {
    var items = [], cs = Math.cos(yaw), sn = Math.sin(yaw);
    function P(p) {
      var q = g.project((p[0] * cs + p[2] * sn) * S, p[1] * S, (p[2] * cs - p[0] * sn) * S);
      return [cx + q[0], cy + q[1], q[2]];
    }
    function mean(pts) { return pts.reduce(function (t, p) { return t + p[2]; }, 0) / pts.length; }
    function add(z, draw) { items.push([z, draw]); }
    return {
      P: P,
      panel: function (pts, fill, stroke) { shape(c, pts.map(P), fill, stroke, 1.5); },
      box: function (x, y, z, w, h, d, colour) {
        var mid = P([x, y, z])[2];
        [[0, 1, 0.92], [0, -1, 0.92], [1, 1, 0.65], [1, -1, 1.22], [2, 1, 1.05], [2, -1, 0.8]].forEach(function (f) {
          var half = [w / 2, h / 2, d / 2], u = (f[0] + 1) % 3, v = (f[0] + 2) % 3;
          var pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (k) {
            var o = [0, 0, 0];
            o[f[0]] = f[1] * half[f[0]]; o[u] = k[0] * half[u]; o[v] = k[1] * half[v];
            return P([x + o[0], y + o[1], z + o[2]]);
          });
          if (mean(pts) > mid + 0.01) add(mean(pts), function () { shape(c, pts, shade(colour, f[2]), 'rgba(22,52,71,0.55)', 1); });
        });
      },
      wire: function (pts, colour, width, stripe) {
        for (var i = 1; i < pts.length; i++) for (var k = 0; k < 6; k++) (function (a, b, k) {
          function at(t) { return P([0, 1, 2].map(function (n) { return a[n] + (b[n] - a[n]) * t; })); }
          var p = at(k / 6), q = at((k + 1) / 6);
          add((p[2] + q[2]) / 2, function () {
            path(c, [p, q], 'rgba(22,52,71,0.75)', width + 2);
            path(c, [p, q], colour, width);
            if (stripe) path(c, [p, q], stripe, Math.max(1.5, width * 0.35), [4, 6]);
          });
        })(pts[i - 1], pts[i], k);
      },
      // Alternating current: the beads rock to and fro. They do not travel around.
      beads: function (pts, gap, swing, colour) {
        var lens = [], total = 0;
        for (var i = 1; i < pts.length; i++) { lens.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])); total += lens[i - 1]; }
        for (var u = gap / 2; u < total; u += gap) {
          var left = clamp(u + swing * gap * 0.45, 0, total), n = 0;
          while (n < lens.length - 1 && left > lens[n]) left -= lens[n++];
          (function (a, b, t) {
            var p = P([0, 1, 2].map(function (k) { return a[k] + (b[k] - a[k]) * t; }));
            add(p[2] + 6, function () { g.dot(p[0], p[1], 3.6, INK); g.dot(p[0], p[1], 2.4, colour); });
          })(pts[n], pts[n + 1], lens[n] ? left / lens[n] : 0);
        }
      },
      mark: function (p, draw, lift) { var q = P(p); add(q[2] + (lift || 8), function () { draw(q[0], q[1]); }); },
      flush: function () { items.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (i) { i[1](); }); }
    };
  }
  function burst(c, x, y, r, colour) {
    var pts = [];
    for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8, k = i % 2 ? r * 0.45 : r; pts.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); }
    shape(c, pts, colour, INK, 1);
  }

  /* ---------- the maths ---------- */
  function neutral(a, b, c) { return Math.sqrt(Math.max(0, a * a + b * b + c * c - a * b - b * c - c * a)); }
  // Loads are fixed resistances sized to draw the slider current at the nominal phase voltage, VP. Source voltages stay fixed.
  function network(amps, rn) {
    var G = 0, sx = 0, sy = 0, y = rn > 0 ? 1 / rn : 0;
    amps.forEach(function (i, n) { var k = PHASES[n][3] * RAD; G += i / VP; sx += i * Math.cos(k); sy += i * Math.sin(k); });
    var nx = rn === 0 || G + y === 0 ? 0 : sx / (G + y), ny = rn === 0 || G + y === 0 ? 0 : sy / (G + y);
    var volts = PHASES.map(function (p) { return Math.hypot(VP * Math.cos(p[3] * RAD) - nx, VP * Math.sin(p[3] * RAD) - ny); });
    var ix = sx - nx * G, iy = sy - ny * G, open = rn === Infinity;
    return { volts: volts, shift: Math.hypot(nx, ny), amps: open ? 0 : Math.hypot(ix, iy), turn: open ? 0 : Math.atan2(iy, ix) / RAD };
  }
  function model(s) {
    var amps = [s.a, s.b, s.c], net = network(amps, JOINT[s.joint]), p = s.phase || 0;
    var hi = net.volts.indexOf(Math.max.apply(null, net.volts)), lo = net.volts.indexOf(Math.min.apply(null, net.volts));
    var even = Math.abs(net.volts[hi] - net.volts[lo]) < 0.5, done = p === 0 || p >= 300;
    return {
      amps: amps, neutral: neutral(s.a, s.b, s.c), balanced: s.a === s.b && s.b === s.c,
      volts: net.volts, shift: net.shift, neutralNow: net.amps, turn: net.turn, hi: hi, lo: lo, even: even,
      metal: s.where === 'up' ? net.shift : 0,
      slideB: done ? 1 : clamp((p - 60) / 90, 0, 1), slideC: done ? 1 : clamp((p - 150) / 90, 0, 1), gap: done ? 1 : clamp((p - 240) / 60, 0, 1),
      stage: done ? 'Chain complete' : p < 60 ? 'All from one point' : p < 150 ? 'Moving B onto A' : p < 240 ? 'Moving C onto B' : 'Closing the gap'
    };
  }

  /* ---------- words ---------- */
  function volts(v) { return fix(v, 0) + ' V'; }
  function gapWords(d) { return d.neutral < 0.005 ? 'The arrows close up, so there is no neutral current.' : 'The gap back to the start is the neutral current, ' + fix(d.neutral, 2) + ' A.'; }
  function read2(s, d) {
    return [['Phase A', s.a + ' A'], ['Phase B', s.b + ' A'], ['Phase C', s.c + ' A'], ['Neutral current', fix(d.neutral, 2) + ' A'], ['Load', d.balanced ? 'Balanced' : 'Unbalanced'], ['Diagram', d.stage]];
  }
  function describe2(s, d) {
    return 'Current arrows 120 degrees apart: A ' + s.a + ' A, B ' + s.b + ' A, C ' + s.c + ' A. ' + d.stage + '. ' + (d.gap === 1 ? gapWords(d) : 'The arrows are being joined tip to tail.');
  }
  function jointWords(s) { return s.joint === 'good' ? 'Neutral joint good' : (s.joint === 'open' ? 'Neutral open' : 'Neutral joint ' + JOINT_NAME[s.joint]) + (s.where === 'up' ? ', supply side of MEN' : ', load side of MEN'); }
  function read3(s, d) {
    return PHASES.map(function (p, i) { return ['Load ' + p[0], volts(d.volts[i])]; }).concat([
      ['Star point shift', volts(d.shift)], ['Neutral current', fix(d.neutralNow, 2) + ' A'], ['Earthed metal', volts(d.metal)]]);
  }
  function describe3(s, d) {
    return 'Switchboard feeding three loads. ' + jointWords(s) + '. Load A ' + volts(d.volts[0]) + ', load B ' + volts(d.volts[1]) + ', load C ' + volts(d.volts[2]) + '. ' +
      (d.even ? 'All three loads see the same voltage.' : 'Load ' + PHASES[d.hi][0] + ' is highest and load ' + PHASES[d.lo][0] + ' is lowest.') +
      ' Neutral current ' + fix(d.neutralNow, 2) + ' A. Earthed metal is ' + volts(d.metal) + ' from the supply star point in this model.';
  }

  /* ---------- 2D: arrows tip to tail ---------- */
  function draw2(c, w, h, s, d, g) {
    var wide = w >= 560, barH = wide ? 0 : 92, pw = wide ? w * 0.64 : w, ph = h - barH;
    var k = Math.cos(30 * RAD), A = [0, -s.a], B = [s.b * k, s.b / 2], C = [-s.c * k, s.c / 2];
    var ab = [A[0] + B[0], A[1] + B[1]], abc = [ab[0] + C[0], ab[1] + C[1]];
    var all = [[0, 0], A, B, C, ab, abc], xs = all.map(function (p) { return p[0]; }), ys = all.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var top = 34, foot = 30, k2 = Math.min((pw - 96) / Math.max(1, x1 - x0), (ph - top - foot - 48) / Math.max(1, y1 - y0));
    var ox = pw / 2 - (x0 + x1) / 2 * k2, oy = top + (ph - top - foot) / 2 - (y0 + y1) / 2 * k2;
    function at(p, q) { return [ox + (p[0] + (q ? q[0] : 0)) * k2, oy + (p[1] + (q ? q[1] : 0)) * k2]; }
    function part(p, t) { return [p[0] * t, p[1] * t]; }
    function arrow(from, to, colour, width) {
      if (Math.hypot(to[0] - from[0], to[1] - from[1]) > 3) g.arrow(from[0], from[1], to[0], to[1], colour, width);
    }
    line(c, g, d.stage, 12, 18, pw - 24, 15, INK, 'left');
    // Faint finished chain, so the target can always be seen.
    path(c, [at([0, 0]), at(A), at(ab), at(abc)], '#cdd7dc', 7);
    var sb = part(A, d.slideB), sc = part(ab, d.slideC), start = at([0, 0]), end = at(abc);
    arrow(start, at(A), RED, 5);
    arrow(at(sb), at(sb, B), WHITE, 5);
    arrow(at(sc), at(sc, C), BLUE, 5);
    var names = [
      { text: 'A ' + s.a + ' A', x: ox, y: (start[1] + at(A)[1]) / 2, colour: RED, dir: Math.PI },
      { text: 'B ' + s.b + ' A', x: at(sb, part(B, 0.5))[0], y: at(sb, part(B, 0.5))[1], colour: '#4c5d66', dir: -Math.PI / 4 },
      { text: 'C ' + s.c + ' A', x: at(sc, part(C, 0.5))[0], y: at(sc, part(C, 0.5))[1], colour: BLUE, dir: Math.PI / 3 }];
    if (d.neutral < 0.005) {
      if (d.gap === 1) names.push({ text: 'No gap: N 0 A', x: start[0], y: start[1], colour: BLACK, on: true, dir: Math.PI * 0.75 });
    } else if (d.gap > 0) {
      var tip = [end[0] + (start[0] - end[0]) * d.gap, end[1] + (start[1] - end[1]) * d.gap];
      c.save(); c.setLineDash([9, 5]); g.line(end[0], end[1], tip[0], tip[1], BLACK, 5); c.restore();
      if (d.gap === 1) {
        arrow([start[0] + (end[0] - start[0]) * 0.02, start[1] + (end[1] - start[1]) * 0.02], start, BLACK, 5);
        var len = Math.hypot(start[0] - end[0], start[1] - end[1]), head = Math.min(18, len * 0.6);
        arrow([start[0] + (end[0] - start[0]) * head / len, start[1] + (end[1] - start[1]) * head / len], start, BLACK, 5);
        names.push({ text: 'N ' + fix(d.neutral, 2) + ' A', x: (start[0] + end[0]) / 2, y: (start[1] + end[1]) / 2, colour: BLACK, on: true, dir: Math.PI * 0.18 });
      }
    }
    g.dot(start[0], start[1], 6, AMBER);
    names.push({ text: 'Start', x: start[0], y: start[1], colour: AMBER, dir: Math.PI / 2 });
    tags(c, names, [0, 30, pw, ph - 24], wide ? 14 : 12);
    // Scale bar, because the picture zooms to fit the loads.
    var unit = [1, 2, 5, 10].filter(function (u) { return u * k2 <= pw * 0.3; }).pop() || 1;
    path(c, [[14, ph - 18], [14, ph - 10], [14 + unit * k2, ph - 10], [14 + unit * k2, ph - 18]], SOFT, 2);
    g.text('Scale: ' + unit + ' A', 22 + unit * k2, ph - 12, SOFT, 12, 'left', true);
    // The same four currents as bars.
    var bx = wide ? pw + 14 : 12, bw = w - bx - 12, rowH = wide ? Math.min(66, (h - 70) / 4) : 21, by = wide ? 54 : ph + 14;
    if (wide) { path(c, [[pw, 16], [pw, h - 16]], '#c2cdd2', 1.5); line(c, g, 'Current in each wire', bx, 24, bw, 15, INK, 'left'); }
    PHASES.map(function (p, i) { return [p[0], d.amps[i], p[2]]; }).concat([['N', d.neutral, BLACK]]).forEach(function (r, i) {
      var y = by + i * rowH, tall = wide ? 20 : 13, full = bw - 86;
      g.text(r[0], bx + 6, y, r[2] === WHITE ? SOFT : r[2], 14, 'center', true);
      c.fillStyle = '#e3e9ec'; c.fillRect(bx + 20, y - tall / 2, full, tall);
      c.fillStyle = r[2]; c.fillRect(bx + 20, y - tall / 2, full * r[1] / 20, tall);
      g.text(fix(r[1], 2) + ' A', w - 12, y, INK, 14, 'right', true);
    });
    if (wide) line(c, g, d.balanced ? 'Balanced: N is 0 A' : 'Unbalanced: N is the gap', bx, h - 20, bw, 13, SOFT, 'left');
  }

  /* ---------- 3D: board, MEN link and three loads ---------- */
  function draw3(c, w, h, s, d, g) {
    var hud = 76, area = h - hud, S = Math.min(w / 3.35, (area - 20) / 2.75), sc = scene(c, g, w / 2, area / 2 + 6, S, -0.42);
    var ys = [-0.72, -0.26, 0.2], live = d.metal > 0.5, open = s.joint === 'open', bad = s.joint !== 'good', wire = clamp(S * 0.045, 3, 6);
    var cable = [RED, '#f4f6f7', BLUE], plate = [[-1.3, -1, -0.24], [0.35, -1, -0.24], [0.35, 1.02, -0.24], [-1.3, 1.02, -0.24]];
    var front = sc.P([-0.5, 0, 0])[2] > sc.P([-0.5, 0, -0.24])[2];
    if (front) sc.panel(plate, '#dbe4e8', '#8295a0');

    ys.forEach(function (y, i) {
      var v = d.volts[i], hot = v > VP + 0.5, cold = v < VP - 0.5, body = hot ? '#e8a39b' : cold ? '#a9bfd4' : '#b9cfc0';
      sc.box(-0.85, y, -0.08, 0.36, 0.26, 0.28, '#53656f');
      sc.box(-0.85, y - 0.02, 0.09, 0.09, 0.13, 0.07, cable[i]);
      sc.box(1, y, 0.05, 0.42, 0.31, 0.5, body);
      var line3 = [[-1.45, y, -0.02], [-1.04, y, -0.02]], out = [[-0.66, y, -0.02], [0.78, y, -0.02]], back = [[1.22, y, -0.02], [1.42, y, -0.02], [1.42, 0.5, -0.02]];
      var swing = Math.cos((s.phase + PHASES[i][3]) * RAD) * clamp(s[PHASES[i][1]] * v / VP / 20, 0.12, 1);
      sc.wire(line3, cable[i], wire); sc.wire(out, cable[i], wire); sc.wire(back, BLACK, wire * 0.8);
      sc.beads(out, 0.24, swing, '#ffd24a');
      // Heater bars glow with the load's voltage.
      [-0.09, 0, 0.09].forEach(function (o) {
        sc.mark([1, y + o, 0.31], function (x, yy) { path(c, [[x - S * 0.13, yy], [x + S * 0.13, yy]], hot ? '#d1200f' : cold ? '#6d5a52' : '#c8641a', hot ? 4 : 2.5); }, 10);
      });
      sc.wire([[1, y + 0.15, -0.24], [1, i < 2 ? ys[i + 1] - 0.15 : 0.82, -0.24]], live ? '#8a1c7c' : EARTH, wire * 0.8, live ? '' : '#ffe14d');
    });

    // Neutral path. The gap at each joint shows where the good or bad connection sits.
    var path1 = [[1.42, 0.5, -0.02], [0.02, 0.5, -0.02]], path2 = [[-0.18, 0.5, -0.02], [-0.42, 0.5, -0.02]], path3 = [[-0.88, 0.5, -0.02], [-0.98, 0.5, -0.02]], path4 = [[-1.18, 0.5, -0.02], [-1.5, 0.5, -0.02]];
    [path1, path2, path3, path4].forEach(function (p) { sc.wire(p, BLACK, wire); });
    if (d.neutralNow > 0.005) {
      var swingN = Math.cos((s.phase + d.turn) * RAD) * clamp(d.neutralNow / 20, 0.12, 1);
      sc.beads(path1, 0.24, swingN, '#ffd24a'); sc.beads(path4, 0.24, swingN, '#ffd24a');
    }
    sc.box(-0.65, 0.5, -0.05, 0.46, 0.13, 0.16, '#77848b');
    sc.box(-0.65, 0.84, -0.05, 0.46, 0.11, 0.16, live ? '#8a1c7c' : '#4f9a63');
    sc.box(-0.65, 0.67, 0.04, 0.1, 0.36, 0.06, '#c98a3a');
    sc.wire([[-0.42, 0.84, -0.05], [1, 0.84, -0.24]], live ? '#8a1c7c' : EARTH, wire * 0.8, live ? '' : '#ffe14d');
    sc.wire([[-0.8, 0.9, -0.05], [-0.8, 1.22, -0.05]], '#8b6a42', wire * 1.4);
    [['down', -0.08], ['up', -1.08]].forEach(function (j) {
      var here = bad && s.where === j[0];
      if (!(here && open)) sc.box(j[1], 0.5, -0.02, 0.22, 0.12, 0.12, here ? '#f0a02c' : '#9aa7ad');
      if (here) sc.mark([j[1], 0.5, 0.06], function (x, y) {
        if (open) { path(c, [[x - 6, y - 6], [x + 6, y + 6]], RED, 4); path(c, [[x + 6, y - 6], [x - 6, y + 6]], RED, 4); } else burst(c, x, y, 9, '#ffcf4a');
      }, 14);
    });
    sc.flush();
    if (!front) sc.panel(plate, 'rgba(203,215,221,0.55)', '#8295a0');

    function tag(text, p, colour, dir, on) { var q = sc.P(p); return { text: text, x: q[0], y: q[1], colour: colour, dir: dir, on: on }; }
    var jx = s.where === 'up' ? -1.08 : -0.08, list = [
      tag('A', [1, ys[0], 0.3], RED, -Math.PI / 2), tag('B', [1, ys[1], 0.3], SOFT, -Math.PI / 2), tag('C', [1, ys[2], 0.3], BLUE, -Math.PI / 2),
      tag('MEN link', [-0.65, 0.7, 0.07], AMBER, Math.PI * 0.6),
      tag('Neutral ' + (bad ? JOINT_NAME[s.joint] : 'good'), [jx, 0.5, 0.05], bad ? RED : BLACK, Math.PI / 2, bad),
      tag(live ? 'Metal ' + volts(d.metal) : 'Earth wire', [0.55, 0.84, -0.2], live ? '#8a1c7c' : EARTH, Math.PI / 2, live)];
    tags(c, list, [0, 24, w, area], w < 420 ? 12 : 14);
    line(c, g, jointWords(s), 10, 13, w - 20, 14, bad ? RED : INK, 'left');

    // Three voltmeters along the bottom.
    c.fillStyle = '#ffffff'; c.fillRect(0, area, w, hud); path(c, [[0, area], [w, area]], '#c2cdd2', 1.5);
    d.volts.forEach(function (v, i) {
      var cw = w / 3, x = cw * i + 10, bw = cw - 20, hot = v > VP + 0.5, cold = v < VP - 0.5, colour = hot ? RED : cold ? BLUE : EARTH, by = area + 34;
      line(c, g, PHASES[i][0] + '  ' + volts(v), x, area + 17, bw, 16, INK, 'left');
      c.fillStyle = '#e3e9ec'; c.fillRect(x, by, bw, 13);
      c.fillStyle = colour; c.fillRect(x, by, bw * clamp(v / VL, 0, 1), 13);
      path(c, [[x + bw * VP / VL, by - 4], [x + bw * VP / VL, by + 17]], INK, 2);
      line(c, g, (hot ? 'Above ' : cold ? 'Below ' : 'At ') + VP + ' V', x, area + 62, bw, 12, colour, 'left');
    });
  }

  ECD.lab({
    id: 'ac-11',
    outcome: 'The apprentice can explain the job of the neutral, calculate neutral current for an unbalanced load, and explain why a high-impedance neutral in an MEN system is dangerous.',
    term: 'MEN means Multiple Earthed Neutral. The neutral is connected to earth at the installation through the MEN link. A high-impedance neutral is one with too much opposition to current, such as a loose or corroded joint.',
    topic: 'neutral current and MEN',
    mapping: 'UEEEL0020 elements 1 and 2. Three phase four wire systems: purpose of the neutral, neutral conductor requirements in AS/NZS 3000, voltage drop in unbalanced three phase circuits in AS/NZS 3008.1.1, neutral current in an unbalanced system, and the effects of a high impedance neutral with MEN earthing.',
    notes: [
      { title: 'What the neutral does', body: ['The neutral carries the current left over when the three phase loads do not match. It also holds the centre of the star, called the star point, close to 0 V so every load gets its proper phase voltage.', 'Phase currents peak at different times, 120° apart. When all three are equal they cancel and the neutral carries nothing. You cannot simply add 10 A, 6 A and 4 A to get the neutral current.'] },
      { title: 'When the neutral goes bad', body: ['With an open or high-resistance neutral, nothing holds the star point in place and it shifts. A lightly loaded phase can rise well above ' + VP + ' V, towards ' + VL + ' V. A heavily loaded phase sags. On a 240/415 V site supply, that is above 240 V, towards 415 V.', 'The three loads can be perfectly good. The fault is in the shared path, so appliances on one phase may burn out while lights on another go dim.'] },
      { title: 'Danger on earthed metal', body: ['If the break is upstream, on the supply side of the MEN link, the neutral and any metalwork bonded to it through that link can rise in voltage. Touching that metalwork can give an electric shock.', 'If the break is on the load side of the MEN link, loads still see wrong voltages. In this simple model the bonded metal stays with the supply neutral. Real installations must never be judged safe from a model.'] },
      { title: 'On the job', body: ['A customer’s appliances fried after a neutral joint came loose or corroded. The clue is one phase high while another is low.', 'This explains what may have happened. It is not an instruction to open, test or repair live equipment. A suspected neutral fault is urgent: keep people clear of metalwork and get it to the supervisor and the electricity distributor under workplace procedures.'] },
      { title: 'Voltage drop when loads do not match', body: ['Unbalanced current also flows through the neutral conductor, so voltage drop has to allow for the neutral as well as the active. AS/NZS 3008.1.1 is the reference named in the unit for this work, edition and clause TBC.'] },
      { title: 'Voltage and standards', body: [AU.note, 'The live views use ' + VP + '/' + VL + ' V. The worked example and the broken neutral question are 240/415 V site cases.', AU.standard, AU.otherStandard, 'Check AS/NZS 3000 for neutral and MEN requirements, clause TBC. Nothing here shows that an installation complies with AS/NZS or IEC rules.'] }
    ],
    state: { a: 10, b: 6, c: 4, joint: 'good', where: 'up' },
    controls: [
      { key: 'a', label: 'Phase A load', min: 1, max: 20, step: 1, unit: 'A' },
      { key: 'b', label: 'Phase B load', min: 1, max: 20, step: 1, unit: 'A' },
      { key: 'c', label: 'Phase C load', min: 1, max: 20, step: 1, unit: 'A' },
      { label: 'Balance at 10 A', action: function () { return { a: 10, b: 10, c: 10 }; }, parts: ['teach', 'calc'] },
      { key: 'joint', label: 'Neutral joint', options: [['good', 'Good'], ['r5', '5 Ω'], ['r50', '50 Ω'], ['open', 'Open']], parts: ['rig'] },
      { key: 'where', label: 'Fault position', options: [['up', 'Supply side'], ['down', 'Load side']], parts: ['rig'] }
    ],
    model: model, speed: 45, step: 30,
    teach: {
      lead: 'Three current arrows, 120° apart, are joined tip to tail. The gap left over is the neutral current.',
      caption: 'The neutral is good and all loads have unity power factor. The dashed black arrow runs from the last tip back to the start. White phase B is drawn grey so it shows up. The picture zooms to fit, so use the scale mark.',
      hint: 'Press Play or Step to build the chain. Then even up the loads and watch the gap close.',
      draw: draw2, read: read2, describe: describe2
    },
    rig: {
      title: 'Switchboard with an MEN link',
      lead: 'Unbalance the loads, then make the neutral joint worse. Watch which phase rises and which one sags.',
      caption: 'Model only. Each load is a fixed resistance that draws its slider current at ' + VP + ' V. Earthed metal is measured from the supply star point. Current returning through the ground is left out, so real voltages will differ. Beads rock to and fro because the current is AC. Not to scale.',
      studio: { make: 'createDistribution' },
      hint: 'Tap the picture to step the neutral joint through good, 5 Ω, 50 Ω and open. Swipe or use Turn to look around. For the biggest rise, try A at 20 A with B and C at 1 A.',
      draw: draw3, read: read3, describe: describe3,
      tap: function (x, y, s) { var order = ['good', 'r5', 'r50', 'open']; return { joint: order[(order.indexOf(s.joint) + 1) % 4] }; }
    },
    calc: {
      title: 'Calculate neutral current',
      intro: 'Site case: a three phase four wire supply has 240 V phase voltage. Unity power factor loads draw A = 10 A, B = 6 A and C = 4 A. Find the neutral current.',
      basis: 'Illustrative example only, at the 240 V still very standard on site. The amps are given, so the answer is the same on the ' + VP + ' V nominal supply. No AS/NZS or IEC limit is applied. The neutral is good and all three loads have the same power factor, here unity. The formula does not work if the power factors differ.',
      steps: [
        { title: 'Picture it first', math: 'A = 10 A,  B = 6 A,  C = 4 A', say: 'Join the three arrows tip to tail, 120° apart. The gap from the last tip back to the start is the neutral current.' },
        { title: 'Choose the formula', math: 'IN = √(IA² + IB² + IC² − IA × IB − IB × IC − IC × IA)', say: 'This gives the length of the same gap.' },
        { title: 'Square each current', math: '100 + 36 + 16 = 152', say: '10 × 10, 6 × 6 and 4 × 4.' },
        { title: 'Multiply the currents in pairs', math: '60 + 24 + 40 = 124', say: '10 × 6, 6 × 4 and 4 × 10.' },
        { title: 'Take the pairs away', math: '152 − 124 = 28', say: 'This is the neutral current squared.' },
        { title: 'Take the square root', math: 'IN = √28 = 5.29 A', say: 'The neutral carries 5.29 A, not 20 A.', answer: true },
        { title: 'Check the balanced case', math: '10 A, 10 A, 10 A:  IN = √(300 − 300) = 0 A', say: 'With equal loads the arrows close up and the neutral current is zero.' }
      ],
      sum: function (s, d) {
        var sq = s.a * s.a + s.b * s.b + s.c * s.c, pr = s.a * s.b + s.b * s.c + s.c * s.a;
        return 'IN = √(' + s.a * s.a + ' + ' + s.b * s.b + ' + ' + s.c * s.c + ' − ' + s.a * s.b + ' − ' + s.b * s.c + ' − ' + s.c * s.a + ') = √' + (sq - pr) + ' = ' + fix(d.neutral, 2) + ' A';
      },
      status: function (s, d) { return d.balanced ? 'Balanced load. The three currents cancel in a good neutral.' : 'Unbalanced load. A good neutral carries ' + fix(d.neutral, 2) + ' A.'; }
    },
    check: [
      { prompt: 'What is the neutral current of a balanced three phase load?', options: [['a', 'Three times the phase current'], ['b', 'Zero (0 A)'], ['c', 'The same as one phase current']], answer: 'b',
        right: 'Correct. It is zero (0 A). The three phase currents cancel.',
        wrong: { a: 'That adds the currents as if they peaked together. They are 120° apart, so equal currents cancel. The answer is 0 A.', c: 'One phase current would be left only if the other two did not cancel it. Three equal currents, 120° apart, add to 0 A.' } },
      { prompt: 'Site case, 240/415 V supply: why can a broken neutral cause over-voltage on one phase?', options: [['a', 'The star point shifts, so a lightly loaded phase rises towards 415 V and heavily loaded phases sag'], ['b', 'The supply transformer raises all three phase voltages by the same amount'], ['c', 'The heavily loaded phase takes the highest voltage because it draws the most current']], answer: 'a',
        right: 'Correct. With no neutral to hold it, the star point of the loads shifts. The lightly loaded phase can rise well above 240 V, towards 415 V, while heavily loaded phases sag. On the ' + VP + '/' + VL + ' V nominal supply, it rises above ' + VP + ' V, towards ' + VL + ' V.',
        wrong: { b: 'The supply voltages have not changed. The star point of the loads has shifted, so a lightly loaded phase rises and heavily loaded phases sag.', c: 'It is the other way around. The star point shifts towards the heavily loaded phase, so that phase sags and a lightly loaded phase rises towards 415 V.' } },
      { prompt: 'Unity power factor loads draw A = 12 A, B = 12 A and C = 6 A. Find the neutral current with a good neutral.', fields: [{ label: 'Neutral current', value: 6, unit: 'A', aliases: ['amp', 'amps', 'ampere', 'amperes'] }],
        right: 'Correct. √(144 + 144 + 36 − 144 − 72 − 72) = √36 = 6 A.',
        wrong: 'Square each current and add them, then take away the three pairs: √(144 + 144 + 36 − 144 − 72 − 72) = √36 = 6 A.' }
    ]
  });
})();
