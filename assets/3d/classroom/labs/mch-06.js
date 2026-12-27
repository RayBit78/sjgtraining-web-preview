/* LESSON-MCH-06 · Shaded-pole and universal motors. */
(function () {
  'use strict';
  var INK = '#163447', SOFT = '#4c5d66', STEEL = '#aebbc2', COPPER = '#c96f33', RING = '#e08a2e', TEAL = '#0a6a80',
    PLUM = '#7a2f78', AMBER = '#b45f00', RED = '#b3261e', NAVY = '#1f4b9c', ALLOY = '#d5dde1', DARK = '#39464e', GLOW = '#ffd24a';
  var RAD = Math.PI / 180, TAU = Math.PI * 2, FONT = 'px system-ui, -apple-system, "Segoe UI", sans-serif';
  var AU = ECD.course.countries.AU, VOLTS = AU.phaseVolts; // the one supply profile, kept in shell/course.js. Worked examples keep their own site voltage.
  var LAG = 50, WEAK = 0.3; // LAG and WEAK are picture settings only, not motor data.
  // Rotor movement per supply cycle: a whole number of bar, slot, segment and blade spaces, so the loop has no jump.
  var TURN = 300;

  /* ---------- the maths ---------- */
  function currentFor(watts, volts, pf) { return watts / (volts * pf); }
  function powerFor(volts, amps, pf) { return volts * amps * pf; }
  // Flux at a point across the pole face: 0 is the far unshaded edge, 1 is inside the shading ring.
  function fluxAt(x, phase, dc) { return dc ? 1 : (1 - WEAK * x) * Math.cos((phase - LAG * x) * RAD); }
  function shadedModel(s) {
    var p = s.phase || 0, dc = s.supply === 'dc', best = 0, spot = 0;
    for (var i = 0; i <= 50; i++) { var v = Math.abs(fluxAt(i / 50, p, dc)); if (v > best + 1e-9) { best = v; spot = i / 50; } }
    var dir = dc ? 0 : s.ring === 'right' ? 1 : -1;
    return {
      dir: dir, plain: fluxAt(0, p, dc), shaded: fluxAt(1, p, dc), spot: spot, best: best,
      ringNow: dc ? 0 : Math.abs(Math.sin((p - LAG) * RAD)), turn: dir * TURN * p / 360,
      stage: dc ? 'Steady field, no shift' : spot < 0.1 ? 'Strongest in the unshaded part' : spot > 0.9 ? 'Strongest in the shaded part' : 'Shifting towards the ring'
    };
  }
  function universalModel(s) {
    var p = s.phase || 0, dc = s.supply === 'dc', wave = dc ? 1 : Math.cos(p * RAD);
    if (Math.abs(wave) < 1e-9) wave = 0;
    var field = wave * (s.leads === 'supply' ? -1 : 1), arm = field * (s.leads === 'arm' ? -1 : 1), dir = s.leads === 'arm' ? -1 : 1;
    return {
      dir: dir, field: field, arm: arm, torque: field * arm, turn: dir * TURN * p / 360,
      stage: Math.abs(wave) < 0.05 ? 'Current crossing zero' : dc ? 'Steady current, steady torque' : Math.abs(wave) > 0.9 ? 'Current near its peak' : 'Current changing'
    };
  }
  function model(s) {
    var sh = shadedModel(s), un = universalModel(s), uni = s.motor === 'universal';
    return {
      uni: uni, sh: sh, un: un, now: uni ? un : sh,
      amps: currentFor(s.watts, VOLTS, s.upf), va: s.watts / s.upf,
      power: powerFor(VOLTS, s.famps, s.fpf), fva: VOLTS * s.famps
    };
  }

  /* ---------- words ---------- */
  function fix(v, n) { return String(Number((v + (v < 0 ? -1e-9 : 1e-9)).toFixed(n))); }
  function dirWord(v) { return v > 0 ? 'Clockwise' : v < 0 ? 'Anticlockwise' : 'Does not start'; }
  function flow(v) { return Math.abs(v) < 0.05 ? 'About zero' : (v > 0 ? 'Forward' : 'Reverse') + ' ' + fix(Math.abs(v) * 100, 0) + '%'; }
  function supplyWord(s) { return s.supply === 'dc' ? 'DC' : 'AC'; }
  var LEADS = { normal: 'As built', supply: 'Supply leads swapped', arm: 'Armature leads swapped' };
  var PARTS = {
    shaded: [
      ['Shading rings', 'Closed copper loops. Each one delays the field in its part of the pole.'],
      ['Main coil', 'The only winding fed from the supply. It makes the main field.'],
      ['Cage rotor', 'No wires, brushes or commutator. Its current is induced.'],
      ['Laminated poles', 'Thin steel sheets that guide the field. Each pole has a slot for its ring.']
    ],
    universal: [
      ['Commutator', 'Copper segments that switch the armature coils as they turn.'],
      ['Brushes', 'Carbon blocks that carry current into the spinning commutator.'],
      ['Field coils', 'Coils on the fixed poles, in series with the armature.'],
      ['Armature', 'The wound rotor. Its wires carry the same current as the field coils.']
    ]
  };
  function looking(s) { return PARTS[s.motor][s.spotlight]; }
  function read2(s, d) {
    if (d.uni) return [['Motor', 'Universal, on ' + supplyWord(s)], ['Field current', flow(d.un.field)], ['Armature current', flow(d.un.arm)],
      ['Torque now', fix(Math.abs(d.un.torque) * 100, 0) + '% of peak'], ['Rotor turns', dirWord(d.un.dir)]];
    return [['Motor', 'Shaded pole, on ' + supplyWord(s)], ['Unshaded field', flow(d.sh.plain)], ['Shaded field', flow(d.sh.shaded)],
      ['Field shift', d.sh.dir ? 'Towards the ring' : 'None'], ['Rotor turns', dirWord(d.sh.dir)]];
  }
  function describe2(s, d) {
    if (d.uni) return 'Universal motor on ' + supplyWord(s) + ', ' + LEADS[s.leads].toLowerCase() + '. Field current: ' + flow(d.un.field).toLowerCase() + '. Armature current: ' + flow(d.un.arm).toLowerCase() +
      '. ' + (Math.abs(d.un.torque) < 0.003 ? 'Torque is zero for a moment and the rotor coasts ' : 'Torque is ' + fix(Math.abs(d.un.torque) * 100, 0) + '% of peak and pushes the rotor ') + dirWord(d.un.dir).toLowerCase() + '.';
    if (!d.sh.dir) return 'Shaded-pole motor on DC. The field is steady across the whole pole, the ring has no induced current, and the rotor does not start.';
    return 'One pole of a shaded-pole motor on AC, with the shading ring on the ' + s.ring + '. ' + d.sh.stage + '. Unshaded field: ' + flow(d.sh.plain).toLowerCase() + '. Shaded field: ' + flow(d.sh.shaded).toLowerCase() +
      '. The rotor turns ' + dirWord(d.sh.dir).toLowerCase() + ', towards the ring.';
  }
  function read3(s, d) {
    return [['Motor', d.uni ? 'Universal' : 'Shaded pole'], ['Supply', supplyWord(s)], ['Rotor turns', dirWord(d.now.dir)],
      ['Rotor type', d.uni ? 'Wound armature' : 'Cage, no brushes'], ['Looking at', looking(s)[0]]];
  }
  function describe3(s, d) {
    return (d.uni ? 'Universal motor with a commutator, brushes, field coils and a wound armature. ' + LEADS[s.leads] + '. '
      : 'Shaded-pole motor with a copper shading ring on each pole, one main coil and a cage rotor. Top ring on the ' + s.ring + '. ') +
      (d.now.dir ? 'On ' + supplyWord(s) + ' the rotor turns ' + dirWord(d.now.dir).toLowerCase() + ', seen from the front. ' : 'On DC the rotor does not start. ') +
      'Looking at: ' + looking(s)[0] + '. ' + looking(s)[1];
  }

  /* ---------- drawing kit ---------- */
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function widthOf(c, text, size) { c.font = '700 ' + size + FONT; return c.measureText(text).width; }
  function line(c, g, text, x, y, room, size, colour, align) {
    while (size > 11 && widthOf(c, text, size) > room) size--;
    g.text(text, x, y, colour || INK, size, align || 'left', true);
  }
  function wrap(c, g, text, x, y, room, size, colour) {
    var row = '', n = 0;
    text.split(' ').forEach(function (word) {
      var next = row ? row + ' ' + word : word;
      if (row && widthOf(c, next, size) > room) { g.text(row, x, y + n++ * (size + 4), colour, size, 'left', true); row = word; } else row = next;
    });
    g.text(row, x, y + n * (size + 4), colour, size, 'left', true);
  }
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map(function (v) {
      return Math.round(clamp(k > 1 ? v + (255 - v) * (k - 1) : v * k, 0, 255));
    }).join(',') + ')';
  }
  function mix(a, b, t) {
    var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), out = '#';
    [16, 8, 0].forEach(function (sh) {
      var u = (p >> sh) & 255, v = (q >> sh) & 255, hex = Math.round(u + (v - u) * t).toString(16);
      out += hex.length < 2 ? '0' + hex : hex;
    });
    return out;
  }
  function trail(c, pts) { c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); }
  function shape(c, pts, fill, stroke, width) {
    trail(c, pts); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineJoin = 'round'; c.strokeStyle = stroke; c.lineWidth = width || 1; c.stroke(); }
  }
  function path(c, pts, colour, width, dash) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    if (dash) c.setLineDash(dash);
    trail(c, pts); c.strokeStyle = colour; c.lineWidth = width; c.stroke(); c.restore();
  }
  function box(c, x, y, w, h, fill, stroke, width) { shape(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, stroke, width); }
  // Angles run clockwise on screen because y points down.
  function arc(cx, cy, r, from, to, n) {
    var out = [];
    for (var i = 0; i <= n; i++) { var a = (from + (to - from) * i / n) * RAD; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return out;
  }
  function circle(cx, cy, r, n) { return arc(cx, cy, r, 0, 360, n).slice(0, n); }
  function curl(c, pts, colour, width) {
    var n = pts.length - 1, a = pts[Math.max(0, n - 2)], b = pts[n], k = Math.atan2(b[1] - a[1], b[0] - a[0]), z = width * 2.6;
    path(c, pts, '#ffffff', width + 4); path(c, pts, colour, width);
    shape(c, [[b[0] + z * Math.cos(k), b[1] + z * Math.sin(k)], [b[0] + z * Math.cos(k + 2.3), b[1] + z * Math.sin(k + 2.3)], [b[0] + z * Math.cos(k - 2.3), b[1] + z * Math.sin(k - 2.3)]], colour, '#ffffff', 1);
  }
  // Name tags with leader lines. Each tag takes the clearest free spot near its part.
  function tags(c, list, area, size, taken) {
    var used = (taken || []).slice();
    list.forEach(function (t) {
      var tw = widthOf(c, t.text, size) + 10, th = size + 7, best = null;
      [24, 38, 54, 72, 92, 116].forEach(function (r, ring) {
        for (var k = 0; k < 16; k++) {
          var a = t.dir + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
          var x = clamp(t.x + Math.cos(a) * (r + tw * 0.35), area[0] + tw / 2 + 2, area[2] - tw / 2 - 2);
          var y = clamp(t.y + Math.sin(a) * r, area[1] + th / 2 + 2, area[3] - th / 2 - 2), cost = ring * 3 + k;
          used.forEach(function (u) {
            var ox = (tw + u[2]) / 2 + 3 - Math.abs(x - u[0]), oy = (th + u[3]) / 2 + 3 - Math.abs(y - u[1]);
            if (ox > 0 && oy > 0) cost += 200 + ox * oy;
          });
          list.forEach(function (o) { if (Math.abs(x - o.x) < tw / 2 + 3 && Math.abs(y - o.y) < th / 2 + 3) cost += 30; });
          if (!best || cost < best[4]) best = [x, y, tw, th, cost];
        }
      });
      used.push(best); t.at = best;
      path(c, [[t.x, t.y], [best[0], best[1]]], '#ffffff', 3.5); path(c, [[t.x, t.y], [best[0], best[1]]], t.colour, 1.5);
      c.beginPath(); c.arc(t.x, t.y, 3, 0, TAU); c.fillStyle = t.colour; c.fill();
    });
    list.forEach(function (t) {
      var b = t.at;
      box(c, b[0] - b[2] / 2, b[1] - b[3] / 2, b[2], b[3], t.on ? t.colour : '#ffffff', t.colour, 1.25);
      c.font = '700 ' + size + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = t.on ? '#ffffff' : t.colour; c.fillText(t.text, b[0], b[1] + 0.5);
    });
  }
  // One supply cycle. Each trace is [function of phase, colour, dash, fill].
  function plot(c, x, y, w, h, traces, phase, lo) {
    var span = 1 - lo;
    function at(p, v) { return [x + w * p / 360, y + h * (1 - (v - lo) / span)]; }
    box(c, x, y, w, h, '#ffffff', '#c2cdd2', 1);
    path(c, [at(0, 0), at(360, 0)], '#8295a0', 1);
    traces.forEach(function (t) {
      var pts = [];
      for (var p = 0; p <= 360; p += 6) pts.push(at(p, t[0](p)));
      if (t[3]) shape(c, [at(0, 0)].concat(pts, [at(360, 0)]), t[3]);
      path(c, pts, t[1], 2.75, t[2]);
    });
    path(c, [[x + w * phase / 360, y], [x + w * phase / 360, y + h]], INK, 1.25);
    traces.forEach(function (t) { var q = at(phase, t[0](phase)); c.beginPath(); c.arc(q[0], q[1], 4.5, 0, TAU); c.fillStyle = t[1]; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.stroke(); });
  }

  /* ---------- 2D ---------- */
  function draw2(c, w, h, s, d, g) {
    var wide = w >= 560, pw = wide ? w * 0.57 : w, ph = wide ? h : Math.round(h * (d.uni ? 0.54 : 0.63));
    var room = wide ? [pw + 14, 14, w - pw - 28, h - 28] : [12, ph + 4, w - 24, h - ph - 8];
    if (wide) path(c, [[pw, 14], [pw, h - 14]], '#c2cdd2', 1.5);
    if (d.uni) { universal2(c, g, pw, ph, s, d.un, wide); universalGraph(c, g, room, s, d.un, wide); }
    else { shaded2(c, g, pw, ph, s, d.sh, wide); shadedGraph(c, g, room, s, d.sh, wide); }
  }
  function shaded2(c, g, w, h, s, m, wide) {
    var size = wide ? 14 : 12, side = s.ring === 'right' ? 1 : -1, cx = w / 2, bw = Math.min(w * 0.68, 340), half = bw / 2;
    var foot = wide ? 34 : 20, rh = wide ? 34 : 20, gap = clamp(h * 0.18, 30, 74), sh = wide ? 54 : 40, fy = h - foot - rh - gap, ry = fy + gap;
    function X(t) { return cx + side * (t - 0.5) * bw; } // 0 is the unshaded edge, 1 is the ring edge.
    line(c, g, m.stage, 12, 15, w - 24, wide ? 16 : 14, m.dir ? INK : RED);
    // Yoke, neck, main coil and pole shoe.
    var neck = bw * 0.24, top = 30;
    box(c, cx - half - 16, top, bw + 32, wide ? 18 : 9, shade(STEEL, 0.88), INK, 1);
    box(c, cx - neck, top + (wide ? 18 : 9), neck * 2, fy - sh - top - (wide ? 18 : 9), STEEL, INK, 1);
    var cy0 = top + (wide ? 24 : 12), cy1 = fy - sh - 4, rows = Math.max(3, Math.round((cy1 - cy0) / 8));
    for (var i = 0; i < rows; i++) {
      var yy = cy0 + (cy1 - cy0) * (i + 0.5) / rows, t = (cy1 - cy0) / rows * 0.42;
      box(c, cx - neck - bw * 0.13, yy - t, neck * 2 + bw * 0.26, t * 2, i % 2 ? shade(COPPER, 1.12) : COPPER, 'rgba(90,40,10,0.55)', 0.75);
    }
    var slot = 0.64;
    shape(c, [[X(0), fy - sh], [X(1), fy - sh], [X(1), fy], [X(slot) + side * 3, fy], [X(slot) + side * 3, fy - (wide ? 38 : 28)], [X(slot) - side * 3, fy - (wide ? 38 : 28)], [X(slot) - side * 3, fy], [X(0), fy]], shade(STEEL, 1.25), INK, 1.5);
    g.text('Unshaded', X(slot / 2), fy - sh / 2, INK, wide ? 15 : 12, 'center', true);
    g.text('Shaded', X((slot + 1) / 2), fy - (wide ? 16 : 10), INK, wide ? 14 : 12, 'center', true);
    // Flux in the gap, one arrow per strip.
    for (var k = 0; k < 9; k++) {
      var u = (k + 0.5) / 9, v = fluxAt(u, s.phase, s.supply === 'dc'), len = Math.abs(v) * (gap - 12), mid = fy + gap / 2, x = X(u), col = u > slot ? PLUM : TEAL;
      if (Math.abs(u - slot) < 0.03) x -= side * bw * 0.02;
      if (len > 7) g.arrow(x, mid - (v > 0 ? 1 : -1) * len / 2, x, mid + (v > 0 ? 1 : -1) * len / 2, col, 2 + Math.abs(v) * 2);
      else g.dot(x, mid, 2, col);
    }
    if (m.dir) {
      var sx = X(m.spot);
      c.save(); c.globalAlpha = clamp(m.best, 0.35, 1);
      box(c, clamp(sx - 13, cx - half, cx + half - 26), fy - 3, 26, 7, GLOW, INK, 1.25);
      c.restore();
    }
    // The ring wraps the tip: an outside end and a strap across the front.
    var hot = mix('#a9572a', '#ff9d2e', m.ringNow), ringX = Math.min(X(slot), X(1)) - (side < 0 ? 7 : 4), ringW = bw * (1 - slot) + 11, ringY = fy - (wide ? 42 : 30);
    box(c, ringX, ringY, ringW, wide ? 12 : 9, hot, '#5a280a', 1.5);
    // Rotor surface, opened out flat.
    var rx = cx - half - 16, rw = bw + 32, pitch = rw / 7, off = ((m.dir * s.phase / 360 * 10) % 1 + 1) % 1;
    box(c, rx, ry, rw, rh, shade(STEEL, 0.82), INK, 1.25);
    c.save(); c.beginPath(); c.rect(rx, ry, rw, rh); c.clip();
    for (var b = -1; b < 8; b++) box(c, rx + (b + off + 0.3) * pitch, ry + 3, pitch * 0.4, rh - 6, ALLOY, INK, 1);
    c.restore();
    var ty = h - foot / 2;
    if (m.dir) {
      var words = 'Rotor moves towards the ring', tw = Math.min(widthOf(c, words, size), w - 90);
      line(c, g, words, cx, ty, w - 90, size, AMBER, 'center');
      var ax = cx + side * (tw / 2 + 8);
      g.arrow(ax, ty, ax + side * 26, ty, AMBER, 4);
    } else line(c, g, 'No shift, so no starting torque', cx, ty, w - 20, size, RED, 'center');
    tags(c, [
      { text: 'Main coil', x: cx - side * (neck + bw * 0.1), y: (cy0 + cy1) / 2, colour: '#8a4212', dir: side > 0 ? Math.PI : 0 },
      { text: 'Shading ring', x: X(0.9), y: ringY + 3, colour: '#8a4212', dir: -Math.PI / 2 }
    ], [0, top + (wide ? 20 : 8), w, fy - sh + 2], size, [[cx, (cy0 + cy1) / 2, neck * 2, cy1 - cy0]]);
  }
  function key(c, g, x, y, colour, dash, text, room) {
    path(c, [[x, y], [x + 22, y]], colour, 3, dash); line(c, g, text, x + 28, y, room - 28, 13, INK);
  }
  function shadedGraph(c, g, r, s, m, wide) {
    var dc = s.supply === 'dc', x = r[0], y = r[1], w = r[2], hh = r[3];
    if (wide) line(c, g, dc ? 'DC supply: no change to delay' : 'One pole, two peak times', x, y + 10, w, 16, INK);
    var ky = wide ? y + 38 : y + 7;
    if (wide) { key(c, g, x, ky, TEAL, null, 'Unshaded part', w); key(c, g, x, ky + 21, PLUM, [6, 5], dc ? 'Shaded part (the same)' : 'Shaded part (peaks later)', w); }
    else { key(c, g, x, ky, TEAL, null, 'Unshaded', w / 2); key(c, g, x + w * 0.46, ky, PLUM, [6, 5], dc ? 'Shaded, same' : 'Shaded, later', w * 0.54); }
    var py = ky + (wide ? 40 : 14), end = wide ? 66 : 16, tall = y + hh - py - end;
    plot(c, x, py, w, tall, [[function (p) { return fluxAt(0, p, dc); }, TEAL], [function (p) { return fluxAt(1, p, dc); }, PLUM, [7, 5]]], s.phase, -1);
    line(c, g, 'One supply cycle', x, py + tall + 10, w, 12, SOFT);
    if (wide) wrap(c, g, dc ? 'Steady flux induces nothing in the ring or the rotor.' : 'The ring current opposes the change, so its side of the pole peaks later.', x, py + tall + 32, w, 14, INK);
  }
  function universal2(c, g, w, h, s, m, wide) {
    var size = wide ? 14 : 12, foot = wide ? 34 : 20, R = Math.min((h - 30 - foot - 4) / 3, (w - 24) / 4.9), cx = w / 2, cy = 28 + (h - 28 - foot) / 2, k;
    function P(x, y) { return [cx + x * R, cy + y * R]; }
    function poly(pts, fill, stroke, width) { shape(c, pts.map(function (p) { return P(p[0], p[1]); }), fill, stroke, width); }
    line(c, g, m.stage, 12, 15, w - 24, wide ? 16 : 14, INK);
    poly([[-2.4, -1.46], [2.4, -1.46], [2.4, 1.46], [-2.4, 1.46]], shade(STEEL, 0.92), INK, 1.25);
    poly([[-2.16, -1.24], [2.16, -1.24], [2.16, 1.24], [-2.16, 1.24]], '#f3f6f7', INK, 1);
    [-1, 1].forEach(function (q) {
      var face = arc(0, 0, 1.1, q < 0 ? 228 : -48, q < 0 ? 132 : 48, 14);
      var north = m.field * -q > 0, live = Math.abs(m.field) > 0.05, tint = live ? mix(STEEL, north ? RED : NAVY, 0.3 + 0.6 * Math.abs(m.field)) : STEEL;
      [-1, 1].forEach(function (u) {
        for (k = 0; k < 4; k++) poly([[q * 1.42, u * (0.5 + k * 0.17)], [q * 2.08, u * (0.5 + k * 0.17)], [q * 2.08, u * (0.64 + k * 0.17)], [q * 1.42, u * (0.64 + k * 0.17)]], k % 2 ? shade(COPPER, 1.12) : COPPER, 'rgba(90,40,10,0.6)', 0.75);
      });
      poly([[q * 2.16, -0.46], [q * 1.36, -0.46], [q * 1.05, -1.02]].concat(face, [[q * 1.05, 1.02], [q * 1.36, 0.46], [q * 2.16, 0.46]]), tint, INK, 1.25);
      var n = P(q * 1.56, 0);
      g.text(live ? (north ? 'N' : 'S') : '0', n[0], n[1], live && Math.abs(m.field) > 0.4 ? '#ffffff' : INK, wide ? 24 : 18, 'center', true);
    });
    var disc = P(0, 0);
    shape(c, circle(disc[0], disc[1], R, 48), shade(STEEL, 1.35), INK, 1.5);
    // Field crosses from N to S. Arrow width follows its strength.
    if (Math.abs(m.field) > 0.05) [-0.56, 0.56].forEach(function (y) {
      var a = P(-0.46 * Math.sign(m.field), y), b = P(0.46 * Math.sign(m.field), y);
      g.arrow(a[0], a[1], b[0], b[1], TEAL, 1.5 + 2 * Math.abs(m.field));
    });
    // Left-hand wires carry current towards the viewer when arm is positive.
    var dotR = R * 0.125;
    for (k = 0; k < 12; k++) {
      var a = (k * 30 + 15 + m.turn) * RAD, vx = Math.cos(a), q = P(vx * 0.84, Math.sin(a) * 0.84), on = Math.abs(vx) > 0.24 && Math.abs(m.arm) > 0.05, out = -vx * m.arm > 0;
      c.beginPath(); c.arc(q[0], q[1], dotR, 0, TAU); c.fillStyle = on ? (out ? '#ffe2b8' : '#ffd0a6') : '#ffffff'; c.fill(); c.strokeStyle = '#8a4212'; c.lineWidth = 1.5; c.stroke();
      if (on && out) g.dot(q[0], q[1], dotR * 0.4, INK);
      if (on && !out) { var e = dotR * 0.55; path(c, [[q[0] - e, q[1] - e], [q[0] + e, q[1] + e]], INK, 1.5); path(c, [[q[0] + e, q[1] - e], [q[0] - e, q[1] + e]], INK, 1.5); }
    }
    for (k = 0; k < 12; k++) shape(c, arc(disc[0], disc[1], R * 0.36, k * 30 + 2 + m.turn, k * 30 + 28 + m.turn, 4).concat(arc(disc[0], disc[1], R * 0.17, k * 30 + 28 + m.turn, k * 30 + 2 + m.turn, 3)), COPPER, '#5a280a', 0.75);
    shape(c, circle(disc[0], disc[1], R * 0.13, 20), '#77848b', INK, 1);
    [-1, 1].forEach(function (u) { poly([[-0.1, u * 0.37], [0.1, u * 0.37], [0.1, u * 0.64], [-0.1, u * 0.64]], DARK, INK, 1); });
    curl(c, m.dir > 0 ? arc(disc[0], disc[1], R * 1.12, 238, 296, 12) : arc(disc[0], disc[1], R * 1.12, 302, 244, 12), AMBER, wide ? 5 : 3.5);
    line(c, g, 'Turns ' + dirWord(m.dir).toLowerCase() + (Math.abs(m.torque) < 0.003 ? ', coasting' : ''), cx, h - foot / 2, w - 20, size, AMBER, 'center');
    var br = P(0.06, 0.6), com = P(-0.26, 0.05), fc = P(-1.75, -0.8), ar = P(0.84 * Math.cos(0.9), 0.84 * Math.sin(0.9));
    tags(c, [
      { text: 'Brush', x: br[0], y: br[1], colour: INK, dir: Math.PI / 2 },
      { text: 'Commutator', x: com[0], y: com[1], colour: '#8a4212', dir: Math.PI * 0.72 },
      { text: 'Field coil', x: fc[0], y: fc[1], colour: '#8a4212', dir: -Math.PI / 2 },
      { text: 'Armature', x: ar[0], y: ar[1], colour: INK, dir: Math.PI / 4 }
    ], [0, 26, w, h - foot + 2], size, [[cx, cy, R * 1.9, R * 1.9], [cx, cy - R * 1.15, R * 1.2, 12], [cx - 1.56 * R, cy, 22, 24], [cx + 1.56 * R, cy, 22, 24]]);
  }
  function universalGraph(c, g, r, s, m, wide) {
    var x = r[0], y = r[1], w = r[2], hh = r[3], head = wide ? 34 : 0, row = (hh - head) / 3, th = wide ? 24 : 15;
    if (wide) line(c, g, 'One current through both windings', x, y + 10, w, 16, INK);
    function at(p, k) { return universalModel({ phase: p, supply: s.supply, leads: s.leads })[k]; }
    [['Field current', 'field', TEAL], ['Armature current', 'arm', '#a94b12'], ['Torque, ' + (m.dir > 0 ? 'always clockwise' : 'always anticlockwise'), 'torque', AMBER]].forEach(function (t, i) {
      var ty = y + head + i * row, torque = t[1] === 'torque';
      line(c, g, t[0], x, ty + th / 2 - 1, w, wide ? 14 : 12, t[2]);
      // Torque is drawn as size only. Its direction is in the heading and does not change during the cycle.
      plot(c, x, ty + th, w, row - th - 5, [[function (p) { return torque ? Math.abs(at(p, 'torque')) : at(p, t[1]); }, t[2], null, torque ? 'rgba(240,160,44,0.35)' : null]], s.phase, torque ? 0 : -1);
    });
  }

  /* ---------- 3D ----------
     Every part is a flat shape pushed along the shaft (z). Parts are kept in slices that do not overlap in z,
     so drawing the slices from far to near, sides first and end faces last, always hides the right things. */
  function slab(pts, colour, opt) { return { pts: pts, colour: colour, o: opt || {} }; }
  function block(x0, y0, x1, y1, n) {
    var pts = [], i;
    for (i = 0; i <= n; i++) pts.push([x1, y0 + (y1 - y0) * i / n]);
    for (i = n; i >= 0; i--) pts.push([x0, y0 + (y1 - y0) * i / n]);
    return pts;
  }
  function render(c, g, cx, cy, S, slices) {
    var yaw = -0.5, cs = Math.cos(yaw), sn = Math.sin(yaw);
    function P(x, y, z) { var q = g.project((x * cs + z * sn) * S, y * S, (z * cs - x * sn) * S); return [cx + q[0], cy + q[1], q[2]]; }
    var zero = P(0, 0, 0), front = P(0, 0, 1)[2] > zero[2];
    var depthX = P(1, 0, 0)[2] - zero[2], depthY = P(0, 1, 0)[2] - zero[2];
    slices.slice().sort(function (a, b) { return (a[0] - b[0]) * (front ? 1 : -1); }).forEach(function (sl) {
      var sides = [], zf = front ? sl[1] : sl[0];
      sl[2].forEach(function (b) {
        var area = 0, n = b.pts.length;
        b.pts.forEach(function (p, i) { var q = b.pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
        b.pts.forEach(function (p, i) {
          var q = b.pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1, k = area > 0 ? 1 : -1, nx = k * dy / len, ny = -k * dx / len;
          if (nx * depthX + ny * depthY <= 0.001 * S) return;
          var pts = [P(p[0], p[1], sl[0]), P(q[0], q[1], sl[0]), P(q[0], q[1], sl[1]), P(p[0], p[1], sl[1])];
          var fill = shade(b.colour, clamp(0.78 - ny * 0.32 - nx * 0.06, 0.45, 1.2));
          sides.push([(pts[0][2] + pts[1][2] + pts[2][2] + pts[3][2]) / 4, pts, fill, b.o.smooth ? fill : 'rgba(22,52,71,0.5)']);
        });
      });
      sides.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (q) { shape(c, q[1], q[2], q[3], 0.8); });
      sl[2].forEach(function (b) {
        shape(c, b.pts.map(function (p) { return P(p[0], p[1], zf); }), b.colour, b.o.glow ? '#0b57c2' : INK, b.o.glow ? 2.5 : 1);
        if (b.o.detail) b.o.detail(function (x, y) { return P(x, y, zf); }, front);
      });
    });
    return { P: P, front: front };
  }
  function laminate(slices, from, to, n, make) {
    // Reuse the same cross-section across the stack. The comparison motor is smaller.
    var section = make();
    for (var i = 0; i < n; i++) slices.push([from + (to - from) * i / n, from + (to - from) * (i + 1) / n, section]);
  }
  function fan(x, r, turn) {
    var out = [slab(circle(x, 0, r * 0.26, 20), '#8fa3ad', { smooth: true })];
    for (var i = 0; i < 6; i++) out.push(slab(arc(x, 0, r, i * 60 + turn, i * 60 + 38 + turn, 6).concat(arc(x, 0, r * 0.26, i * 60 + 26 + turn, i * 60 + 4 + turn, 2)), '#bcd0d8'));
    return out;
  }
  function tint(colour, on) { return on ? mix(colour, GLOW, 0.5) : colour; }

  // Returns the slices and the points where labels attach. x is shifted so that the motor sits near the turning axis.
  function buildShaded(c, s, m, pick) {
    var side = s.ring === 'right' ? 1 : -1, X = 0.4, R = 0.47, slices = [], lit = function (i) { return pick === i; };
    var steel = tint(STEEL, lit(3)), coil = tint(COPPER, lit(1)), cage = tint('#93a3ac', lit(2)), ring = tint(mix('#b8642c', '#ffa53a', m.ringNow), lit(0));
    function poleShape(q) { // q is -1 for the top pole and 1 for the bottom one.
      var a = Math.asin(0.1 / R) / RAD;
      return [[-1, q * 0.95], [1, q * 0.95], [1, q * 0.1]].concat(arc(X, 0, R, q * a, q * (180 - a), 18), [[-0.17, q * 0.1], [-0.17, q * 0.62], [-1, q * 0.62]]);
    }
    function strap(q) { // The ring sits on opposite tips so that both poles push the rotor the same way around.
      var way = side * -q, x0 = X + way * 0.24, x1 = X + way * 0.66;
      return rectAt(x0, q * 0.4, x1, q * 0.53);
    }
    function bar(q) { var way = side * -q; return rectAt(X + way * 0.6, q * 0.4, X + way * 0.66, q * 0.53); }
    function rectAt(x0, y0, x1, y1) { return [[Math.min(x0, x1), Math.min(y0, y1)], [Math.max(x0, x1), Math.min(y0, y1)], [Math.max(x0, x1), Math.max(y0, y1)], [Math.min(x0, x1), Math.max(y0, y1)]]; }
    var coilPts = block(-1.16, -0.52, -0.42, 0.52, 9), shaft = circle(X, 0, 0.075, 16), body = circle(X, 0, 0.425, 36);
    function turns(at) { for (var i = 1; i < 9; i++) path(c, [at(-1.16, -0.52 + 1.04 * i / 9), at(-0.42, -0.52 + 1.04 * i / 9)], 'rgba(90,40,10,0.55)', 1); }
    function bars(at) {
      for (var i = 0; i < 12; i++) { var a = (i * 30 + m.turn) * RAD; shape(c, circle(X + 0.3 * Math.cos(a), 0.3 * Math.sin(a), 0.045, 10).map(function (p) { return at(p[0], p[1]); }), '#ffffff', INK, 0.8); }
    }
    slices.push([-0.95, -0.9, fan(X, 0.64, m.turn)], [-0.9, -0.46, [slab(shaft, '#77848b', { smooth: true })]]);
    slices.push([-0.46, -0.36, [slab(coilPts, coil, { detail: turns, glow: lit(1) }), slab(shaft, '#77848b', { smooth: true })]]);
    var endRing = slab(circle(X, 0, 0.38, 30), tint(ALLOY, lit(2)), { smooth: true, detail: bars, glow: lit(2) });
    var straps = [slab(strap(-1), ring, { glow: lit(0) }), slab(strap(1), ring, { glow: lit(0) })];
    slices.push([-0.36, -0.28, [slab(coilPts, coil, { detail: turns }), endRing].concat(straps)]);
    laminate(slices, -0.28, 0.28, pick < 0 ? 2 : 3, function () {
      return [slab(poleShape(-1), steel, { glow: lit(3) }), slab(poleShape(1), steel, { glow: lit(3) }), slab([[-1, -0.62], [-0.66, -0.62], [-0.66, 0.62], [-1, 0.62]], steel),
        slab(body, cage, { smooth: true }), slab(bar(-1), ring), slab(bar(1), ring),
        slab(block(-1.16, -0.52, -1.0, 0.52, 9), coil), slab(block(-0.66, -0.52, -0.42, 0.52, 9), coil)];
    });
    slices.push([0.28, 0.36, [slab(coilPts, coil, { detail: turns }), endRing].concat(straps)]);
    slices.push([0.36, 0.46, [slab(coilPts, coil, { detail: turns, glow: lit(1) }), slab(shaft, '#77848b', { smooth: true })]], [0.46, 0.7, [slab(shaft, '#77848b', { smooth: true })]]);
    var strapX = X + side * 0.45;
    return {
      slices: slices, axis: X, tip: 0.72, back: -0.97,
      marks: [[strapX, -0.465, 0.37], [-0.8, 0.1, 0.47], [X - 0.12, 0.3, 0.37], [-0.3, -0.8, 0.29]],
      rear: [[strapX, -0.465, -0.37], [-0.8, 0.1, -0.47], [X - 0.12, 0.3, -0.37], [-0.3, -0.8, -0.29]]
    };
  }
  function buildUniversal(c, s, m, pick) {
    var slices = [], lit = function (i) { return pick === i; }, steel = STEEL, copper = tint(COPPER, lit(2)), arm = tint('#9fadb5', lit(3));
    var yokeTop = arc(0, 0, 1, 180, 360, 28).concat(arc(0, 0, 0.82, 360, 180, 28)), yokeLow = arc(0, 0, 1, 0, 180, 28).concat(arc(0, 0, 0.82, 180, 0, 28));
    var shaft = circle(0, 0, 0.075, 16), hub = circle(0, 0, 0.32, 28), body = circle(0, 0, 0.45, 36);
    function flip(pts, q) { return pts.map(function (p) { return [p[0] * q, p[1]]; }); }
    var pole = [[-0.82, -0.2], [-0.62, -0.2], [-0.45, -0.47]].concat(arc(0, 0, 0.5, 232, 128, 14), [[-0.45, 0.47], [-0.62, 0.2], [-0.82, 0.2]]);
    var legs = [[[-0.77, -0.22], [-0.64, -0.22], [-0.5, -0.46], [-0.62, -0.52]], [[-0.77, 0.22], [-0.64, 0.22], [-0.5, 0.46], [-0.62, 0.52]]];
    var bend = [[-0.62, -0.52], [-0.5, -0.46], [-0.6, -0.2], [-0.6, 0.2], [-0.5, 0.46], [-0.62, 0.52], [-0.77, 0.22], [-0.77, -0.22]];
    var bends = [slab(bend, copper, { glow: lit(2) }), slab(flip(bend, -1), copper, { glow: lit(2) })];
    function slots(at) {
      for (var i = 0; i < 12; i++) {
        var a = (i * 30 + 15 + m.turn) * RAD;
        shape(c, circle(0.39 * Math.cos(a), 0.39 * Math.sin(a), 0.042, 10).map(function (p) { return at(p[0], p[1]); }), COPPER, INK, 0.8);
      }
    }
    function winding(at) {
      for (var i = 0; i < 12; i++) { var a = (i * 30 + 15 + m.turn) * RAD, b = a + 0.9; path(c, [at(0.31 * Math.cos(a), 0.31 * Math.sin(a)), at(0.14 * Math.cos(b), 0.14 * Math.sin(b))], '#7a3c12', 1.5); }
    }
    slices.push([-0.97, -0.92, fan(0, 0.62, m.turn)], [-0.92, -0.48, [slab(shaft, '#77848b', { smooth: true })]]);
    slices.push([-0.48, -0.36, bends.concat(slab(hub, tint(COPPER, lit(3)), { smooth: true, detail: winding }))]);
    laminate(slices, -0.36, 0.36, pick < 0 ? 2 : 3, function () {
      return [slab(yokeTop, steel, { smooth: true }), slab(yokeLow, steel, { smooth: true }), slab(pole, steel), slab(flip(pole, -1), steel),
        slab(legs[0], copper), slab(legs[1], copper), slab(flip(legs[0], -1), copper), slab(flip(legs[1], -1), copper),
        slab(body, arm, { smooth: true, detail: slots, glow: lit(3) })];
    });
    slices.push([0.36, 0.48, bends.concat(slab(hub, tint(COPPER, lit(3)), { smooth: true, detail: winding }))], [0.48, 0.56, [slab(shaft, '#77848b', { smooth: true })]]);
    var segs = [slab(circle(0, 0, 0.13, 16), '#5d6a71', { smooth: true })];
    for (var i = 0; i < 12; i++) segs.push(slab(arc(0, 0, 0.24, i * 30 + 2 + m.turn, i * 30 + 28 + m.turn, 3).concat(arc(0, 0, 0.13, i * 30 + 28 + m.turn, i * 30 + 2 + m.turn, 2)), tint('#d98645', lit(0)), { glow: lit(0) }));
    [-1, 1].forEach(function (q) {
      var y0 = q < 0 ? -0.5 : 0.245, y1 = q < 0 ? -0.245 : 0.5, a = [[-0.08, y0], [0.08, y0], [0.08, y1], [-0.08, y1]];
      segs.push(slab(a, tint(DARK, lit(1)), { glow: lit(1) }));
      segs.push(slab([[-0.045, q < 0 ? -0.62 : 0.5], [0.045, q < 0 ? -0.62 : 0.5], [0.045, q < 0 ? -0.5 : 0.62], [-0.045, q < 0 ? -0.5 : 0.62]], '#c9b06a'));
    });
    slices.push([0.56, 0.8, segs], [0.8, 1, [slab(shaft, '#77848b', { smooth: true })]]);
    return {
      slices: slices, axis: 0, tip: 1.02, back: -0.99,
      marks: [[0.17, 0.08, 0.81], [0, -0.42, 0.81], [-0.68, 0.1, 0.49], [0.28, 0.3, 0.37]],
      rear: [[0.24, 0, 0.7], [0, -0.45, 0.6], [-0.68, 0.1, -0.49], [0.2, 0.2, -0.49]]
    };
  }
  function motor3(c, g, area, s, m, uni, pick, names, size) {
    var w = area[2] - area[0], h = area[3] - area[1], S = Math.min(w / 2.85, h / 2.68), cx = (area[0] + area[2]) / 2, cy = (area[1] + area[3]) / 2;
    // Soft shadow under the motor.
    c.save(); c.translate(cx, cy + S * 1.17); c.scale(1, 0.13); c.beginPath(); c.arc(0, 0, S * 1.12, 0, TAU); c.fillStyle = 'rgba(22,52,71,0.13)'; c.fill(); c.restore();
    var part = (uni ? buildUniversal : buildShaded)(c, s, m, pick), v = render(c, g, cx, cy, S, part.slices);
    var end = v.front ? part.tip : part.back, r = v.front ? 0.27 : 0.4, taken = [], far = v.P(0, 0, 1)[2] - v.P(0, 0, 0)[2] < -0.6 * S;
    if (m.dir) {
      curl(c, (m.dir > 0 ? arc(part.axis, 0, r, 150, 390, 24) : arc(part.axis, 0, r, 390, 150, 24)).map(function (p) { return v.P(p[0], p[1], end); }), AMBER, clamp(S * 0.035, 2.5, 5));
      var mid = v.P(part.axis, 0, end); taken.push([mid[0], mid[1], S * 0.5, S * 0.5]);
    }
    if (names.length) tags(c, names.map(function (text, i) {
      if (!text) return null;
      var p = (v.front ? part.marks : part.rear)[i], q = v.P(p[0], p[1], p[2]);
      if (uni && far && i < 2) text += ' (far side)';
      return { text: text, x: q[0], y: q[1], on: pick === i, colour: pick === i ? '#0b57c2' : INK, dir: Math.atan2(q[1] - cy, q[0] - cx) };
    }).filter(Boolean), area, size, taken);
    return v.front;
  }
  function draw3(c, w, h, s, d, g) {
    var wide = w >= 640, mw = wide ? w * 0.67 : w, foot = wide ? 50 : 58, size = wide ? 14 : 12, spot = looking(s);
    var front = motor3(c, g, [0, 26, mw, h - foot], s, d.now, d.uni, s.spotlight, PARTS[s.motor].map(function (p) { return p[0]; }), size);
    var way = d.now.dir ? 'turns ' + dirWord(d.now.dir).toLowerCase() : 'does not start';
    line(c, g, front || !d.now.dir ? (d.uni ? 'Universal' : 'Shaded pole') + ' on ' + supplyWord(s) + ': ' + way : 'Rear view: ' + dirWord(d.now.dir).toLowerCase() + ' seen from front', 10, 14, mw - 20, wide ? 16 : 14, d.now.dir ? INK : RED);
    if (wide) {
      var other = d.uni ? 'shaded' : 'universal', om = d.uni ? d.sh : d.un, x = mw + 6;
      box(c, x, 8, w - x - 8, h - foot - 12, 'rgba(255,255,255,0.65)', '#c2cdd2', 1.25);
      line(c, g, 'Compare: ' + (d.uni ? 'shaded pole' : 'universal'), x + 10, 24, w - x - 28, 14, INK);
      motor3(c, g, [x + 4, 36, w - 12, h - foot - 30], s, om, !d.uni, -1, PARTS[other].map(function (p, i) { return i < (d.uni ? 1 : 2) ? p[0] : ''; }), 12);
      line(c, g, om.dir ? 'Turns ' + dirWord(om.dir).toLowerCase() : 'Does not start on DC', (x + w - 8) / 2, h - foot - 18, w - x - 24, 13, om.dir ? SOFT : RED, 'center');
    }
    c.fillStyle = '#ffffff'; c.fillRect(0, h - foot, w, foot); path(c, [[0, h - foot], [w, h - foot]], '#c2cdd2', 1.5);
    wrap(c, g, spot[0] + ': ' + spot[1], 10, h - foot + (wide ? 25 : 13), w - 20, wide ? 15 : 12, INK);
  }

  /* ---------- the lesson ---------- */
  function isUni(s) { return s.motor === 'universal'; }
  function isShaded(s) { return s.motor === 'shaded'; }
  ECD.lab({
    id: 'mch-06',
    outcome: 'The apprentice can identify shaded-pole and universal motors, explain how each produces torque, and explain why a shaded-pole motor’s direction is fixed by its shading rings while a universal motor runs on AC or DC.',
    term: 'A shading ring is a closed copper loop around part of a pole. A commutator is a set of copper segments on the shaft. Carbon brushes rub on it to feed the armature, which is the wound rotor.',
    topic: 'shaded-pole and universal motors',
    mapping: 'UEEEL0024 knowledge evidence. Single phase motors, shaded pole: identification, principles, characteristics, applications and reversing. Single phase motors, series universal: principles, identification and function of basic parts, characteristics and uses.',
    notes: [
      { title: 'How a shaded-pole motor turns', body: ['One coil feeds the poles with AC. Part of each pole has a copper shading ring around it. The changing field induces a current in the ring, and that current opposes the change.', 'So the field in the shaded part peaks later than the field in the unshaded part. The strongest spot moves across the pole face towards the ring. Rotor currents are induced and the rotor is pulled the same way.'] },
      { title: 'How a universal motor turns', body: ['The field coils and the armature are in series, so the same current flows through both. The field pushes on the current in the armature wires and makes torque.', 'When AC reverses, the field and the armature current reverse together. Two reversals leave the push in the same direction. That is why the motor runs on AC or DC. Use only the supply marked on the nameplate, because the switch and speed control may be made for AC only.'] },
      { title: 'Spot the difference', body: ['Shaded pole: a plain cage rotor, one main coil and thick copper loops on the pole tips. No brushes, capacitor or starting switch. It is cheap, simple and quiet, but has low starting torque and low efficiency. It suits small fans.', 'Universal: a wound armature, commutator and brushes. It is small for its power, has high starting torque and can run much faster than an induction motor. Speed falls as load rises. It is noisy, and the brushes wear and spark.'] },
      { title: 'Changing direction', body: ['Swapping the supply leads does not reverse either motor.', 'Shaded pole: the shading rings fix the direction. The field always moves from the unshaded part to the shaded part. The Ring position control here compares two motors built differently. It is not a wiring change.', 'Universal: reverse the armature or the field, but not both. A drill does this with its built-in reversing switch. Some motors are set up for one direction only.'] },
      { title: 'On the job', body: ['A bathroom exhaust fan is often a shaded-pole motor. A power drill or angle grinder is commonly a universal motor. Look for brush caps, a commutator seen through the vents, and the harsher sound.', 'Newer fans and cordless tools may use other motor types, so check the nameplate as well.'] },
      { title: 'Work safely', body: ['This lesson is for identification only. Before any inspection, isolate the supply, lock and tag it, and prove it dead. For a plug-in tool, switch off, unplug it and keep control of the plug. Let it stop and cool down.', 'Do not open or test a motor while it is energised. A stalled fan motor can get hot. Do not run a universal motor without its normal load or gearing, because it can reach a dangerous speed. Keep guards fitted.'] },
      { title: 'Supply and standards', body: [AU.note, AU.standard, AU.otherStandard, 'The live sums use the ' + VOLTS + ' V nominal single-phase supply at ' + AU.hertz + ' Hz. Check AS/NZS and IEC requirements separately. Nothing here shows that a motor or installation complies with a standard.'] }
    ],
    state: { motor: 'shaded', supply: 'ac', ring: 'right', leads: 'normal', spotlight: 0, watts: 800, upf: 0.9, famps: 0.2, fpf: 0.5 },
    controls: [
      { key: 'motor', label: 'Motor', options: [['shaded', 'Shaded pole'], ['universal', 'Universal']] },
      { key: 'supply', label: 'Supply', options: [['ac', 'AC'], ['dc', 'DC']], parts: ['teach', 'rig'] },
      { key: 'ring', label: 'Ring position (top pole)', options: [['right', 'Right'], ['left', 'Left']], parts: ['teach', 'rig'], show: isShaded },
      { key: 'leads', label: 'Connections', options: [['normal', 'As built'], ['supply', 'Swap supply'], ['arm', 'Swap armature']], parts: ['teach', 'rig'], show: isUni },
      { label: 'Next part', action: function (s) { return { spotlight: (s.spotlight + 1) % 4 }; }, parts: ['rig'] },
      { key: 'watts', label: 'Input power', min: 100, max: 2400, step: 50, unit: 'W', parts: ['calc'], show: isUni },
      { key: 'upf', label: 'Power factor', min: 0.5, max: 1, step: 0.05, unit: '', parts: ['calc'], show: isUni },
      { key: 'famps', label: 'Fan current', min: 0.1, max: 1, step: 0.05, unit: 'A', parts: ['calc'], show: isShaded },
      { key: 'fpf', label: 'Fan power factor', min: 0.3, max: 0.8, step: 0.05, unit: '', parts: ['calc'], show: isShaded }
    ],
    model: model, speed: 60, step: 15,
    teach: {
      lead: 'See how each motor makes its push. Start with the shading ring, then switch to the universal motor.',
      caption: 'Shaded pole: one pole with the rotor surface drawn flat below it. The yellow marker shows where the field is strongest. Universal: a dot means current towards you and a cross means away. The 50° delay, field sizes and rotor speed are for the picture only, not motor data.',
      hint: 'Step through half a cycle and watch the yellow marker on the pole face move towards the ring. Then try DC on both motors, and swap the leads on the universal motor.',
      draw: draw2, read: read2, describe: describe2
    },
    rig: {
      title: 'Shaded-pole and universal motors, side by side',
      lead: 'Turn each motor around and find the parts that give it away: copper shading rings, or a commutator and brushes.',
      caption: 'Teaching cutaway with the covers left off. Direction is as seen from the front, the end away from the fan. A brighter ring means more induced current in it. Parts and speeds are not to scale. On a narrow screen, use the Motor buttons to compare the two.',
      hint: 'Swipe or use Turn to look around. Tap the picture or press Next part to pick out each part and see what it does.',
      // Starts cut away, as the drawn view does. A rig can pick a part itself with the 'part' action, value 0 to 3 in the order of PARTS.
      studio: { make: 'createSingle', cutaway: true, actions: { part: function (value) { return [0, 1, 2, 3].indexOf(value) >= 0 ? { spotlight: value } : {}; } } },
      draw: draw3, read: read3, describe: describe3,
      tap: function (x, y, s) { return { spotlight: (s.spotlight + 1) % 4 }; }
    },
    calc: {
      title: 'Motor current and power',
      intro: 'Site example: a universal motor is rated 800 W input at 240 V with a power factor (pf) of 0.9. Find its current. Then find the power taken by a shaded-pole fan motor that draws 0.2 A at 240 V with a pf of 0.5.',
      basis: 'Illustrative example only, at the 240 V still very standard on site. The live sum uses the ' + VOLTS + ' V nominal supply, so its answers differ a little. Both sums use input power, which is what the motor takes from the supply. Shaft power is lower because of losses. Use nameplate values for a real motor.',
      steps: [
        { title: 'Universal motor: choose the formula', math: 'I = P ÷ (V × pf)', say: 'P is input power in watts, V is volts and pf is power factor.' },
        { title: 'Multiply volts by power factor', math: '240 × 0.9 = 216', say: 'Work out the bottom line first.' },
        { title: 'Find the current', math: 'I = 800 ÷ 216 = 3.70 A', say: 'The universal motor draws 3.70 A.', answer: true },
        { title: 'Shaded-pole fan: choose the formula', math: 'P = V × I × pf', say: 'It is the same formula, turned around to find power.' },
        { title: 'Multiply volts by amps', math: '240 × 0.2 = 48 VA', say: 'This is apparent power, in volt-amps.' },
        { title: 'Find the power', math: 'P = 48 × 0.5 = 24 W', say: 'The fan motor takes 24 W from the supply.', answer: true }
      ],
      sum: function (s, d) {
        return d.uni ? 'I = ' + s.watts + ' ÷ (' + VOLTS + ' × ' + fix(s.upf, 2) + ') = ' + d.amps.toFixed(2) + ' A'
          : 'P = ' + VOLTS + ' × ' + fix(s.famps, 2) + ' × ' + fix(s.fpf, 2) + ' = ' + fix(d.power, 1) + ' W';
      },
      status: function (s, d) {
        return d.uni ? 'Universal motor: ' + s.watts + ' W input at ' + VOLTS + ' V. Apparent power is ' + fix(d.va, 0) + ' VA.'
          : 'Shaded-pole fan at ' + VOLTS + ' V: ' + fix(d.fva, 1) + ' VA of apparent power, of which ' + fix(d.power, 1) + ' W is true power.';
      }
    },
    check: [
      { prompt: 'Which way does a shaded-pole motor turn?',
        options: [['a', 'From the shaded part of each pole towards the unshaded part'], ['b', 'From the unshaded part of each pole towards the shaded part'], ['c', 'Either way, depending on which supply lead is active']], answer: 'b',
        right: 'Correct. It turns from the unshaded part of each pole towards the shaded part, towards the shading ring. The shading rings fix the direction.',
        wrong: { a: 'That is backwards. The ring delays the field, so the shaded part peaks last. The motor turns from the unshaded part towards the shaded part, and the shading rings fix that direction.', c: 'Swapping the supply leads changes nothing here. The shading rings fix the direction: from the unshaded part of each pole towards the shaded part.' } },
      { prompt: 'Which two parts does a universal motor have that a cage induction motor does not?',
        options: [['a', 'A stator and a rotor'], ['b', 'A cage rotor and shading rings'], ['c', 'A commutator and brushes']], answer: 'c',
        right: 'Correct. The commutator and brushes carry current into the spinning armature.',
        wrong: { a: 'Both motors have a stator and a rotor. The parts to look for on a universal motor are a commutator and brushes.', b: 'Those belong to a shaded-pole motor, which is an induction motor. A universal motor has a commutator and brushes.' } },
      { prompt: 'A universal motor takes 600 W input at 240 V with a power factor of 0.85. Find the current.',
        fields: [{ label: 'Current', value: 2.94, unit: 'A', aliases: ['amp', 'amps', 'ampere', 'amperes'] }],
        right: 'Correct. I = 600 ÷ (240 × 0.85) = 2.94 A.',
        wrong: 'Multiply volts by power factor first: 240 × 0.85 = 204. Then I = 600 ÷ 204 = 2.94 A.' }
    ]
  });
})();
