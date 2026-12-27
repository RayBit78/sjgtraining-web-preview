/* LESSON-AC-12 · Fault-loop impedance and fault protection. */
(function () {
  'use strict';
  var AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js
  var RED = '#b3261e', BLACK = '#20282d', EARTH = '#1b7a37', AMBER = '#b45f00', BLUE = '#1f3f8f', PURPLE = '#7a2a8c';
  var VOLTS = AU.phaseVolts, SITE = AU.sitePhaseVolts;
  var PER_METRE = 0.015, FAST = 0.02, SLOW = 8; // made-up teaching values, not from any table or device
  var LOOP = [
    ['Supply', 'Supply transformer winding', AMBER], ['Active', 'Active conductor to the fault', RED], ['Fault', 'Fault to the earthed metal', PURPLE],
    ['Earth wire', 'Protective earthing conductor', EARTH], ['MEN', 'MEN connection', '#8a5a12'], ['Neutral', 'Neutral return to the supply', BLACK]];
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
  function model(s) {
    var cable = s.metres * PER_METRE, zs = s.ze + cable, amps = s.volts / zs, fast = amps >= s.trip - 1e-9;
    var time = fast ? FAST : SLOW * Math.pow(s.trip / amps, 2), p = s.phase || 0;
    // Log time scale, 0.01 s to 1000 s, swept over the second half of the animation.
    var elapsed = p <= 180 ? 0 : Math.pow(10, -2 + 5 * Math.min(1, (p - 180) / 150)), tripped = elapsed >= time;
    return {
      cable: cable, zs: zs, amps: amps, fast: fast, time: time, frame: amps * cable / 2, elapsed: elapsed, tripped: tripped,
      currentNow: tripped || (p>0 && p<180) ? 0 : amps, frameNow: tripped || (p>0 && p<180) ? 0 : amps*cable/2,
      trace: p === 0 || p >= 180 ? 1 : p / 180,
      stage: p === 0 ? 'Whole loop shown' : p < 180 ? 'Tracing the loop' : tripped ? 'Breaker has tripped' : 'Fault current flowing'
    };
  }

  /* ---------- words ---------- */
  function ohms(v) { return v.toFixed(2) + ' Ω'; }
  function ohms3(v) { return fix(v, 3) + ' Ω'; }
  function seconds(t) { return t < 1 ? fix(t, 2) + ' s' : fix(t, t < 10 ? 1 : 0) + ' s'; }
  function tripWords(d) { return (d.fast ? 'Fast, ' : 'Slow, ') + seconds(d.time); }
  function read2(s, d) {
    return [['Loop impedance Zs', ohms3(d.zs)], ['Current now', fix(d.currentNow, 1) + ' A'], ['Fast-trip setting', s.trip + ' A'], ['Model trip', tripWords(d)], ['Frame now', fix(d.frameNow, 0) + ' V'], ['Animation', d.stage]];
  }
  function describe2(s, d) {
    return 'Earth fault loop from the supply, along the active, through the fault to the metal frame, back by the earth wire, MEN connection and neutral. ' + d.stage + '. Zs is ' + ohms3(d.zs) + ' and prospective fault current is ' + fix(d.amps, 1) + ' A. Current now is ' + fix(d.currentNow, 1) + ' A. Frame voltage now is ' + fix(d.frameNow, 0) + ' V. The model breaker takes ' + seconds(d.time) + (d.fast ? ', its fast trip.' : ', its slow trip. The metal frame stays live for longer.');
  }
  function read3(s, d) {
    return [['Loop part', s.seg ? s.seg + ' of 6: ' + LOOP[s.seg - 1][1] : 'Whole loop'], ['Cable run', s.metres + ' m'], ['Cable R1 + R2', ohms3(d.cable)], ['Loop impedance Zs', ohms3(d.zs)], ['Fault current', fix(d.amps, 1) + ' A'], ['Frame voltage', fix(d.frame, 0) + ' V']];
  }
  function describe3(s, d) {
    return 'Cutaway installation with an appliance ' + s.metres + ' m from the switchboard. ' + (s.seg ? 'Part ' + s.seg + ' of 6 is highlighted: ' + LOOP[s.seg - 1][1] + '. ' : 'The whole fault loop is shown. ') + 'Cable R1 plus R2 is ' + ohms3(d.cable) + ', Zs is ' + ohms3(d.zs) + ', fault current is ' + fix(d.amps, 1) + ' A and the frame is at about ' + fix(d.frame, 0) + ' V in this model.';
  }

  /* ---------- shared pieces ---------- */
  function cut(pts, from, to) { // the part of a polyline between two fractions of its length
    var lens = [], total = 0, out = [], run = 0;
    for (var i = 1; i < pts.length; i++) { lens.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); total += lens[i - 1]; }
    function at(n, dist) { var t = lens[n] ? clamp(dist / lens[n], 0, 1) : 0; return [pts[n][0] + (pts[n + 1][0] - pts[n][0]) * t, pts[n][1] + (pts[n + 1][1] - pts[n][1]) * t]; }
    for (var n = 0; n < lens.length; n++) {
      if (run + lens[n] >= from * total && run <= to * total) { if (!out.length) out.push(at(n, from * total - run)); out.push(at(n, to * total - run)); }
      run += lens[n];
    }
    return out;
  }
  function currentBar(c, g, s, d, x, y, room, amps, text) {
    var top = Math.max(500, Math.ceil(Math.max(d.amps, s.trip) / 500) * 500), mark = x + room * s.trip / top;
    line(c, g, text, x, y, room, 13, INK, 'left');
    c.fillStyle = '#e3e9ec'; c.fillRect(x, y + 11, room, 13);
    c.fillStyle = d.fast ? EARTH : RED; c.fillRect(x, y + 11, room * clamp(amps / top, 0, 1), 13);
    path(c, [[mark, y + 7], [mark, y + 28]], INK, 2.5);
  }

  /* ---------- 2D: trace the loop, then time the breaker ---------- */
  function draw2(c, w, h, s, d, g) {
    var bars = h < 370 ? 112 : 124, area = h - bars, wide = w >= 560, size = wide ? 14 : 12;
    var xs = w * 0.12, xb = w * 0.45, xa = w * 0.84, yt = 48, yb = area - 24, ye = yt + (yb - yt) * 0.62, yf = yt + (yb - yt) * 0.3;
    var parts = [
      [[xs, yb], [xs, yt]], [[xs, yt], [xa, yt], [xa, yf]], [[xa, yf], [xa, yf + 18]],
      [[xa, yf + 18], [xa, ye], [xb, ye]], [[xb, ye], [xb, yb]], [[xb, yb], [xs, yb]]];
    var off = d.tripped, bx = xb, aw = Math.min(110, w * 0.26), ah = Math.max(44, ye - yf + 14);
    line(c, g, d.stage, 10, 15, w - 20, 15, off ? EARTH : RED, 'left');
    // Switchboard, appliance and transformer outlines sit behind the wires.
    c.fillStyle = '#e4ebee'; c.fillRect(bx - 34, 30, 68, area - 38); c.strokeStyle = '#8295a0'; c.lineWidth = 1.5; c.strokeRect(bx - 34, 30, 68, area - 38);
    var glow = off ? 0 : clamp(d.frame / (VOLTS / 2), 0, 1);
    shape(c, [[xa - aw / 2, yf - 10], [xa + aw / 2, yf - 10], [xa + aw / 2, yf - 10 + ah], [xa - aw / 2, yf - 10 + ah]], 'rgb(' + Math.round(222 + 26 * glow) + ',' + Math.round(229 - 50 * glow) + ',' + Math.round(233 - 70 * glow) + ')', INK, 3);
    [-0.22, 0.22].forEach(function (k) { path(c, [[xa + aw * k - 9, yf - 3], [xa + aw * k + 9, yf - 3]], SOFT, 3); });
    // Dull loop first, then the traced part in colour.
    parts.forEach(function (p) { path(c, p, '#b4c0c6', 5); });
    var each = 1 / 6;
    parts.forEach(function (p, i) {
      var t = clamp((d.trace - i * each) / each, 0, 1);
      if (t > 0 && !off) {
        path(c, cut(p, 0, t), LOOP[i][2], 6);
        if (i === 3) path(c, cut(p, 0, t), '#ffe14d', 2, [6, 7]);
      }
      if (i !== 2 && !off && d.trace === 1) {
        var a = cut(p, 0.36, 0.52), e = a[a.length - 1], b = a[a.length - 2] || a[0];
        if (Math.hypot(e[0] - b[0], e[1] - b[1]) > 4) g.arrow(b[0], b[1], e[0], e[1], LOOP[i][2], 5);
      }
    });
    if (d.trace < 1) {
      var n = Math.min(5, Math.floor(d.trace / each)), q = cut(parts[n], 0, clamp((d.trace - n * each) / each, 0, 1)), z = q[q.length - 1];
      if (z) { g.dot(z[0], z[1], 9, INK); g.dot(z[0], z[1], 6, '#ffd24a'); }
    }
    // Supply winding
    for (var k = 0; k < 5; k++) {
      c.beginPath(); c.arc(xs, yt + (yb - yt) * (0.28 + k * 0.11), (yb - yt) * 0.06, -Math.PI / 2, Math.PI / 2); c.strokeStyle = AMBER; c.lineWidth = 4; c.stroke();
    }
    // Breaker, seen as a switch
    c.fillStyle = '#ffffff'; c.fillRect(bx - 20, yt - 12, 40, 24); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(bx - 20, yt - 12, 40, 24);
    g.dot(bx - 12, yt, 3, INK); g.dot(bx + 12, yt, 3, INK);
    path(c, [[bx - 12, yt], off ? [bx + 8, yt - 11] : [bx + 12, yt]], off ? EARTH : RED, 3.5);
    if (!off) burst(c, xa, yf + 8, 11, '#ffd24a');
    var at = [[xs, (yt + yb) / 2, 0], [(xb + xa) / 2 - 10, yt, Math.PI / 2], [xa, yf + 8, Math.PI], [(xb + xa) / 2 + 10, ye, Math.PI / 2], [xb, (ye + yb) / 2, 0], [(xs + xb) / 2, yb, -Math.PI / 2]];
    var list = at.map(function (p, i) { return { text: (i + 1) + ' ' + LOOP[i][0], x: p[0], y: p[1], colour: LOOP[i][2], dir: p[2] }; });
    list.push({ text: off ? 'Breaker open' : 'Breaker', x: bx, y: yt + 12, colour: off ? EARTH : INK, on: off, dir: Math.PI / 2 });
    tags(c, list, [0, 24, w, area], size);

    // Bars: how much current, and how long it lasts.
    var x = 12, room = w - 24, y = area + 12, now = d.currentNow;
    path(c, [[0, area], [w, area]], '#c2cdd2', 1.5);
    currentBar(c, g, s, d, x, y, room, now, 'Current ' + fix(now, 1) + ' A   mark: fast trip ' + s.trip + ' A');
    var ty = y + 45, tx = function (t) { return x + room * clamp((Math.log(t) / Math.LN10 + 2) / 5, 0, 1); };
    line(c, g, 'Fault time   mark: model trip ' + seconds(d.time), x, ty, room, 13, INK, 'left');
    c.fillStyle = '#e3e9ec'; c.fillRect(x, ty + 11, room, 13);
    var shown = d.elapsed ? Math.min(d.elapsed, d.time) : s.phase === 0 ? d.time : 0;
    if (shown) { c.fillStyle = d.fast ? EARTH : RED; c.fillRect(x, ty + 11, tx(shown) - x, 13); }
    path(c, [[tx(d.time), ty + 7], [tx(d.time), ty + 28]], INK, 2.5);
    [[0.01, '0.01 s', 'left'], [1, '1 s', 'center'], [1000, '1000 s', 'right']].forEach(function (k) { g.text(k[1], tx(k[0]), ty + 35, SOFT, 11, k[2], true); });
  }

  /* ---------- 3D: follow the fault through the building ---------- */
  var spots = []; // where each part was last drawn, so a tap can find it
  function draw3(c, w, h, s, d, g) {
    var hud = 92, area = h - hud, S = Math.min(w / 3.6, (area - 16) / 2.55), sc = scene(c, g, w / 2, area / 2 + 2, S, -0.36);
    var ax = 0.35 + 1.0 * (s.metres - 5) / 145, wire = clamp(S * 0.05, 3.5, 7), z = 0.1, glow = clamp(d.frame / (VOLTS / 2), 0, 1);
    var front = sc.P([-0.45, 0, 0])[2] > sc.P([-0.45, 0, -0.2])[2];
    var slab = [[-1.65, 0.8, -0.5], [1.65, 0.8, -0.5], [1.65, 0.8, 0.5], [-1.65, 0.8, 0.5]];
    var wall = [[-0.9, -0.85, -0.3], [1.65, -0.85, -0.3], [1.65, 0.8, -0.3], [-0.9, 0.8, -0.3]];
    var board = [[-0.8, -0.72, -0.18], [-0.1, -0.72, -0.18], [-0.1, 0.74, -0.18], [-0.8, 0.74, -0.18]];
    sc.panel(slab, '#e3ddd2', '#b3a78f');
    if (front) { sc.panel(wall, '#eef3f5', '#c2cdd2'); sc.panel(board, '#d3dde2', '#8295a0'); }

    var parts = [
      [[-1.42, 0.2, z], [-1.42, -0.45, z]],
      [[-1.42, -0.45, z], [-0.45, -0.45, z], [ax, -0.45, z], [ax, 0.36, z]],
      [[ax, 0.36, z], [ax, 0.56, z]],
      [[ax, 0.56, z], [ax, 0.68, z], [-0.05, 0.68, z], [-0.05, 0.5, z], [-0.3, 0.5, z]],
      [[-0.6, 0.5, z], [-0.6, 0.2, z]],
      [[-0.6, 0.2, z], [-1.42, 0.2, z]]];
    var swing = Math.sin(s.phase * Math.PI / 180) * clamp(d.amps / 500, 0.12, 1);
    parts.forEach(function (p, i) {
      var on = !s.seg || s.seg === i + 1, colour = on ? LOOP[i][2] : '#b4c0c6';
      sc.wire(p, colour, wire * (s.seg === i + 1 ? 1.7 : 1), i === 3 && on ? '#ffe14d' : '');
      if (on && i !== 2) sc.beads(p, 0.2, swing, '#ffd24a');
    });
    // Supply transformer: a core with its winding
    sc.box(-1.42, -0.12, -0.14, 0.34, 0.86, 0.2, '#8c9aa2');
    [-0.34, -0.23, -0.12, -0.01, 0.1].forEach(function (y) {
      sc.wire([[-1.55, y, z], [-1.29, y + 0.04, z]], !s.seg || s.seg === 1 ? '#c98a3a' : '#b4c0c6', wire * 0.8);
    });
    // Board: breaker, neutral bar, earth bar, electrode
    sc.box(-0.45, -0.45, 0, 0.3, 0.34, 0.26, '#53656f');
    sc.box(-0.45, -0.47, 0.17, 0.09, 0.16, 0.08, '#f4f6f7');
    sc.box(-0.45, 0.2, -0.04, 0.44, 0.1, 0.14, '#5a666d');
    sc.box(-0.45, 0.5, -0.04, 0.44, 0.1, 0.14, '#4f9a63');
    sc.wire([[-0.72, 0.5, -0.06], [-0.72, 1.12, -0.06]], '#8b6a42', wire);
    // Appliance: the front is cut away so the fault can be seen
    sc.box(ax, 0.46, -0.1, 0.44, 0.36, 0.26, glow > 0.5 ? '#e79b8f' : glow > 0.2 ? '#edc1a6' : '#d9e0e3');
    sc.box(ax, 0.66, 0.02, 0.48, 0.05, 0.42, '#aeb9be');
    [-0.1, 0.1].forEach(function (o) { sc.mark([ax + o, 0.28, -0.1], function (x, y) { path(c, [[x - S * 0.06, y], [x + S * 0.06, y]], '#3a464c', 3); }, 12); });
    sc.mark([ax, 0.46, z], function (x, y) { burst(c, x, y, s.seg === 3 ? 15 : 11, !s.seg || s.seg === 3 ? '#ffd24a' : '#d6dde0'); }, 16);
    sc.flush();
    if (!front) { sc.panel(board, 'rgba(203,215,221,0.5)', '#8295a0'); sc.panel(wall, 'rgba(238,243,245,0.35)', '#c2cdd2'); }

    var points = [[-1.42, -0.12, z], [(ax - 0.3) / 2, -0.45, z], [ax, 0.46, z], [(ax - 0.05) / 2, 0.68, z], [-0.6, 0.35, z], [-1.05, 0.2, z]];
    var dirs = [Math.PI, -Math.PI / 2, 0, Math.PI / 2, -Math.PI / 4, Math.PI / 2];
    spots = points.map(function (p) { var q = sc.P(p); return [q[0], q[1]]; });
    var list = spots.map(function (q, i) { return { text: (i + 1) + ' ' + LOOP[i][0], x: q[0], y: q[1], colour: LOOP[i][2], dir: dirs[i], on: s.seg === i + 1 }; });
    tags(c, list, [0, 22, w, area], w < 420 ? 12 : 14);
    spots = list.map(function (t) { return [[t.x / w, t.y / h], [t.box[0] / w, t.box[1] / h]]; });
    line(c, g, s.seg ? s.seg + ' of 6: ' + LOOP[s.seg - 1][1] : 'Whole fault loop, ' + s.metres + ' m cable run', 10, 12, w - 20, 14, s.seg ? LOOP[s.seg - 1][2] : INK, 'left');

    // Where the impedance comes from, and the current that results.
    c.fillStyle = '#ffffff'; c.fillRect(0, area, w, hud); path(c, [[0, area], [w, area]], '#c2cdd2', 1.5);
    var x = 12, room = w - 24, y = area + 13, k = room / 4;
    line(c, g, 'Zs ' + ohms3(d.zs) + ' = Ze ' + ohms(s.ze) + ' + cable ' + ohms3(d.cable), x, y, room, 13, INK, 'left');
    c.fillStyle = '#e3e9ec'; c.fillRect(x, y + 11, room, 13);
    c.fillStyle = AMBER; c.fillRect(x, y + 11, s.ze * k, 13);
    c.fillStyle = BLUE; c.fillRect(x + s.ze * k, y + 11, d.cable * k, 13);
    currentBar(c, g, s, d, x, y + 40, room, d.amps, 'Fault current ' + fix(d.amps, 1) + ' A   Fast trip: ' + s.trip + ' A');
  }
  function tap(x, y) {
    var best = 0, near = 0.12;
    spots.forEach(function (pair, i) { pair.forEach(function (p) { var r = Math.hypot(p[0] - x, p[1] - y); if (r < near) { near = r; best = i + 1; } }); });
    return { seg: best };
  }

  ECD.lab({
    id: 'ac-12',
    outcome: 'The apprentice can describe the fault loop, calculate prospective fault current from fault-loop impedance, and explain why a low fault-loop impedance lets protection operate quickly.',
    term: 'Fault-loop impedance (Zs) is the total opposition, in ohms, around the path an earth fault current takes. Prospective fault current is the current that would flow if the fault occurred.',
    topic: 'fault-loop impedance',
    mapping: 'UEEEL0020 element 2, PC 2.4. Range: conditions that make an existing circuit unsafe, including electric shock from indirect contact with conductive parts. Knowledge: fault-loop impedance, term and testing procedures. Performance: measuring and determining fault-loop impedance using resistance and reactance values from relevant industry standards.',
    notes: [
      { title: 'Follow the fault loop', body: ['If an active touches the metal frame of an earthed appliance, current runs around a loop. In order: the supply transformer winding, the active conductor, the fault to the earthed metal, the earth wire (protective earthing conductor), the MEN connection, and the neutral back to the supply.', 'The current flows in the whole loop at once. The animation only traces the order of the parts.'] },
      { title: 'Why low is good', body: ['Low impedance lets a large fault current flow. A large current trips the protective device quickly.', 'High impedance keeps the fault current small. The device may be slow, so a dangerous touch voltage can stay on earthed metalwork. A longer cable, a smaller conductor or a poor joint all raise the impedance.'] },
      { title: 'Checking the result', body: ['Compare the prospective fault current with the protective device’s own time–current curve to see how fast it trips. The breaker in this lesson is made up for teaching. It is not a real curve.', 'Conductor resistance rises with temperature, so a cold reading is lower than the value in service. The 80% rule is commonly used in checks to allow for this. The figure and the limit it applies to are TBC against the current AS/NZS 3000.'] },
      { title: 'Resistance and reactance', body: ['In small final subcircuit cables, resistance does most of the opposing, so adding the ohms directly is close. In larger cables, reactance matters too, and resistance and reactance must be totalled separately before finding the impedance.', 'For real work, both values come from the relevant industry standards.'] },
      { title: 'On the job', body: ['Will the breaker trip fast enough to save a life if the toaster frame goes live? That is the question behind checking the fault loop on a final subcircuit.', 'Testing is done by authorised people with suitable instruments under workplace procedures. On a circuit protected by a residual current device (RCD), the tester’s no-trip mode is used so the RCD does not operate. This lesson is a model, not an instruction to test or work live.'] },
      { title: 'Voltage and standards', body: [AU.note, VOLTS + ' V is the usual base for these calculations because it is the nominal voltage to earth.', AU.standard, AU.otherStandard, 'Check AS/NZS 3000 and AS/NZS 3017 for the applicable voltage, tolerance, impedance limits and disconnection times, all TBC here. Nothing here shows that a circuit complies with AS/NZS or IEC rules.'] }
    ],
    state: { ze: 0.35, metres: 30, trip: 150, volts: VOLTS, seg: 0 },
    controls: [
      { key: 'metres', label: 'Cable run', min: 5, max: 150, step: 5, unit: 'm' },
      { key: 'ze', label: 'External Ze', min: 0.05, max: 1.5, step: 0.05, unit: 'Ω' },
      { key: 'trip', label: 'Fast-trip current', min: 50, max: 400, step: 10, unit: 'A', parts: ['teach', 'rig'] },
      { key: 'volts', label: 'Voltage to earth', options: [[VOLTS, VOLTS + ' V'], [SITE, SITE + ' V site']], parts: ['teach', 'calc'] },
      { label: 'Next loop part', action: function (s) { return { seg: (s.seg + 1) % 7 }; }, parts: ['rig'] }
    ],
    model: model, speed: 45, step: 15,
    teach: {
      lead: 'Trace an earth fault around its loop. Then see whether the current is big enough for a fast trip.',
      caption: 'Model only. The breaker trips in 0.02 s at or above its fast-trip current. Below that, the model takes 8 s or more. These are made-up values, not a real device or a limit. The time bar is stretched, so each equal length is ten times longer. The appliance’s normal neutral wire is left out.',
      hint: 'Press Play or Step to trace the loop. Then try a 150 m cable run and play it again.',
      draw: draw2, read: read2, describe: describe2
    },
    rig: {
      title: 'Fault path through an installation',
      lead: 'Follow the fault through the switchboard, cable and appliance frame. Make the cable longer and watch Zs rise and the fault current fall.',
      caption: 'Model only, held at the moment before the breaker trips. The cable uses 0.015 Ω per metre of run for the active and earth wire together, a teaching value. Frame voltage is measured to the main earth bar and assumes both wires have equal resistance. Beads rock to and fro because the current is AC. Not to scale.',
      studio: { make: 'createDistribution' },
      hint: 'Tap the numbered parts in order, or use Next loop part. Swipe or use Turn to look around.',
      draw: draw3, read: read3, describe: describe3, tap: tap
    },
    calc: {
      title: 'Calculate prospective fault current',
      intro: 'A circuit has an external impedance Ze of 0.35 Ω. Its active and earth conductors, R1 + R2, total 0.45 Ω. Find Zs and the prospective fault current at 230 V to earth.',
      basis: 'Illustrative example only. The impedances are added directly, which suits small cables where resistance does most of the opposing. No AS/NZS or IEC limit or disconnection time is used.',
      steps: [
        { title: 'Write down what you know', math: 'Ze = 0.35 Ω,  R1 + R2 = 0.45 Ω,  U = 230 V', say: 'Ze is everything outside the circuit. R1 is the active and R2 is the earth wire.' },
        { title: 'Add up the loop', math: 'Zs = Ze + (R1 + R2) = 0.35 + 0.45 = 0.80 Ω', say: 'Zs is the total fault-loop impedance.' },
        { title: 'Choose the formula', math: 'If = U ÷ Zs', say: 'This is Ohm’s law around the fault loop.' },
        { title: 'Work it out', math: 'If = 230 ÷ 0.80 = 287.5 A', say: 'This much current would flow if the fault occurred.', answer: true },
        { title: 'Site case: compare 240 V', math: '240 ÷ 0.80 = 300 A', say: '240 V is still very standard on site. 230 V is the usual base for this calculation and gives the lower, more cautious current of the two.' },
        { title: 'Ask the trade question', math: 'Is 287.5 A enough for a fast trip?', say: 'Check it against the actual device’s time–current curve. The calculation alone does not prove the circuit is safe.' }
      ],
      sum: function (s, d) { return 'Zs = ' + ohms(s.ze) + ' + (' + s.metres + ' m × 0.015 Ω/m) = ' + ohms3(d.zs) + '.  If = ' + s.volts + ' ÷ ' + fix(d.zs, 3) + ' = ' + fix(d.amps, 1) + ' A'; },
      status: function (s, d) { return 'With these settings the prospective fault current is ' + fix(d.amps, 1) + ' A. A higher Zs gives a smaller current.'; }
    },
    check: [
      { prompt: 'Which list names all the parts of the earth fault loop?', options: [
        ['a', 'Supply winding, active, fault to earthed metal, earth wire, MEN connection, neutral return'],
        ['b', 'Supply winding, active, appliance element, appliance neutral wire'],
        ['c', 'Active, fault to earthed metal, earth wire, with the loop ending at the earth electrode']], answer: 'a',
        right: 'Correct. The loop is the supply (transformer winding), the active conductor to the fault, the fault to the earthed metal, the earth wire (protective earthing conductor), the MEN connection and the neutral return path to the supply.',
        wrong: { b: 'That is the normal load circuit. In an earth fault the current goes to the earthed metal, then back by the earth wire, MEN connection and neutral to the supply winding.', c: 'Current needs a complete loop back to its source. After the earth wire it goes through the MEN connection and the neutral return to the supply winding.' } },
      { prompt: 'Why is a high fault-loop impedance a problem?', options: [
        ['a', 'The fault current may be so large that the device trips too soon'],
        ['b', 'The fault current may be too small to trip the device quickly, so touch voltage can stay on earthed metalwork'],
        ['c', 'It stops all fault current, so the metalwork is safe to touch']], answer: 'b',
        right: 'Correct. The fault current may be too small to trip the protective device quickly, so dangerous touch voltage can stay on earthed metalwork.',
        wrong: { a: 'High impedance makes the fault current smaller, not larger. The device may be too slow, leaving dangerous touch voltage on earthed metalwork.', c: 'Some current still flows and the metalwork can be live. It may be too little to trip the protective device quickly.' } },
      { prompt: 'Zs = 1.0 Ω and the voltage to earth is 230 V. Find the prospective fault current.', fields: [{ label: 'Fault current', value: 230, unit: 'A', aliases: ['amp', 'amps', 'ampere', 'amperes'] }],
        right: 'Correct. If = 230 ÷ 1.0 = 230 A.', wrong: 'Divide the voltage by the loop impedance: 230 ÷ 1.0 = 230 A.' }
    ]
  });
})();
