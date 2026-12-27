/* ENG-EMT-001 · labs/mch-01.js · LESSON-MCH-01 · Three-phase induction motor: parts and principle
   Self-contained: maths, words, 2D view and 3D view. Native Canvas, no dependencies. */
(function () {
  'use strict';
  var TAU = Math.PI * 2, RAD = Math.PI / 180;
  var INK = '#163447', SOFT = '#4c5d66', TEAL = '#0a6a80', COPPER = '#a94b12', GOLD = '#e08a00', GREEN = '#1c6b3c', RED = '#a3222c';

  // ---- Drawing helpers, native Canvas only ----
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fix(v, n) { var t = (Math.abs(v) < 1e-9 ? 0 : v).toFixed(n); return n ? t.replace(/\.?0+$/, '') : t; }
  function font(size, bold) { return (bold ? '700 ' : '500 ') + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'; }
  // Text shrinks to stay inside maxWidth, down to 10 px.
  function txt(c, t, x, y, size, colour, align, bold, maxWidth) {
    c.save();
    c.font = font(size, bold);
    if (maxWidth) while (size > 10 && c.measureText(t).width > maxWidth) c.font = font(size -= 0.5, bold);
    c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(255,255,255,0.92)'; c.lineWidth = 3.5; c.strokeText(t, x, y);
    c.fillStyle = colour || INK; c.fillText(t, x, y);
    c.restore();
  }
  function path(c, pts, colour, width, dash) {
    c.save(); c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = colour; c.lineWidth = width;
    if (dash) { c.lineCap = 'butt'; c.setLineDash(dash); }
    c.stroke(); c.restore();
  }
  function shape(c, pts, fill, stroke, width) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width || 1; c.lineJoin = 'round'; c.stroke(); }
  }
  function disc(c, x, y, r, fill, stroke, width) {
    c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width || 1; c.stroke(); }
  }
  function card(c, x, y, w, h, fill, stroke) {
    var r = Math.min(8, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    c.fillStyle = fill; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.2; c.stroke(); }
  }
  function arrow(c, x1, y1, x2, y2, colour, width) {
    var len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 1) return;
    var ux = (x2 - x1) / len, uy = (y2 - y1) / len, head = Math.min(len * 0.6, width * 2.2 + 5), half = head * 0.55;
    path(c, [[x1, y1], [x2 - ux * head * 0.8, y2 - uy * head * 0.8]], colour, width);
    shape(c, [[x2, y2], [x2 - ux * head - uy * half, y2 - uy * head + ux * half], [x2 - ux * head + uy * half, y2 - uy * head - ux * half]], colour);
  }
  // Curved arrow. Canvas angles in degrees, clockwise positive.
  function curl(c, x, y, r, from, to, colour, width) {
    var sign = to < from ? -1 : 1, pts = [], n = 24, i, a;
    if (Math.abs(to - from) < 2) return;
    for (i = 0; i <= n; i++) { a = (from + (to - from) * i / n) * RAD; pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); }
    path(c, pts, colour, width);
    var e = pts[n], t = to * RAD, tx = -Math.sin(t) * sign, ty = Math.cos(t) * sign, h = width * 2 + 5;
    shape(c, [[e[0] + tx * h, e[1] + ty * h], [e[0] + ty * h * 0.55, e[1] - tx * h * 0.55], [e[0] - ty * h * 0.55, e[1] + tx * h * 0.55]], colour);
  }
  // Current into the page is a cross, out of the page is a dot.
  function current(c, x, y, r, into, strength, fill) {
    disc(c, x, y, r, fill || '#fff', INK, 1.3);
    if (strength < 0.08) return;
    c.save(); c.globalAlpha = clamp(0.35 + strength * 0.65, 0, 1);
    if (into) {
      var q = r * 0.55;
      path(c, [[x - q, y - q], [x + q, y + q]], INK, Math.max(1.4, r * 0.24));
      path(c, [[x + q, y - q], [x - q, y + q]], INK, Math.max(1.4, r * 0.24));
    } else disc(c, x, y, r * 0.36, INK);
    c.restore();
  }

  // ---- Small solid modeller. x runs along the shaft towards the drive end. y is down.
  // Angles are degrees around the shaft from the top, clockwise seen from the drive end. ----
  function solid(c, g, ox, oy, k, yaw) {
    var cy = Math.cos(yaw * RAD), sy = Math.sin(yaw * RAD), jobs = [];
    var o = g.project(0, 0, 0)[2], unit = Math.hypot(g.project(k, 0, 0)[2] - o, g.project(0, k, 0)[2] - o, g.project(0, 0, k)[2] - o) || 1;
    var K = {};
    function at(p) {
      var q = g.project((p[0] * cy + p[2] * sy) * k, p[1] * k, (p[2] * cy - p[0] * sy) * k);
      return [ox + q[0], oy + q[1], q[2]];
    }
    function pol(x, r, a) { return [x, -r * Math.cos(a * RAD), -r * Math.sin(a * RAD)]; }
    function mid(pts) {
      var m = [0, 0, 0];
      pts.forEach(function (p) { m[0] += p[0]; m[1] += p[1]; m[2] += p[2]; });
      return m.map(function (v) { return v / pts.length; });
    }
    function tint(rgb, n) {
      var l = 0.62 + 0.46 * Math.max(0, 0.42 * n[0] - 0.72 * n[1] + 0.55 * n[2]);
      return 'rgb(' + rgb.map(function (v) { return Math.round(clamp(v * l, 0, 255)); }).join(',') + ')';
    }
    function job(depth, bias, f) { jobs.push([depth + (bias || 0) * unit, jobs.length, f]); }
    function face(pts, n, rgb, o2) {
      o2 = o2 || {};
      var m = mid(pts), a = at(m), b = at([m[0] + n[0] * 0.05, m[1] + n[1] * 0.05, m[2] + n[2] * 0.05]);
      if (b[2] <= a[2]) return;
      var col = tint(rgb, n), q = pts.map(at);
      job(a[2], o2.bias, function () {
        c.save(); c.globalAlpha = o2.alpha || 1;
        shape(c, q, col, o2.edge || (o2.alpha ? null : col), o2.edge ? 1.1 : 0.7);
        c.restore();
      });
    }
    K.at = at; K.pol = pol; K.face = face; K.job = job; K.unit = unit;
    // Curved wall between two angles. r2 lets it taper.
    K.tube = function (x0, x1, r, a0, a1, rgb, o2) {
      o2 = o2 || {};
      var n = o2.n || Math.max(1, Math.round((a1 - a0) / 15)), seg = o2.seg || 1, r2 = o2.r2 == null ? r : o2.r2, s = o2.inside ? -1 : 1;
      for (var j = 0; j < seg; j++) for (var i = 0; i < n; i++) {
        var a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, xa = x0 + (x1 - x0) * j / seg, xb = x0 + (x1 - x0) * (j + 1) / seg;
        var ra = r + (r2 - r) * j / seg, rb = r + (r2 - r) * (j + 1) / seg, u = pol(0, s, (a + b) / 2), t = (r - r2) / Math.max(0.01, x1 - x0) * s;
        var len = Math.hypot(1, t);
        face([pol(xa, ra, a), pol(xb, rb, a), pol(xb, rb, b), pol(xa, ra, b)], [t / len, u[1] / len, u[2] / len], rgb, o2);
      }
    };
    // Flat ring or disc across the shaft. way is 1 for the drive end side.
    K.ring = function (x, r0, r1, a0, a1, way, rgb, o2) {
      var n = Math.max(1, Math.round((a1 - a0) / 15));
      for (var i = 0; i < n; i++) {
        var a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n;
        face(r0 ? [pol(x, r0, a), pol(x, r1, a), pol(x, r1, b), pol(x, r0, b)] : [[x, 0, 0], pol(x, r1, a), pol(x, r1, b)], [way, 0, 0], rgb, o2);
      }
    };
    K.box = function (x0, x1, y0, y1, z0, z1, rgb, o2) {
      face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], rgb, o2);
      face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], rgb, o2);
      face([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], rgb, o2);
      face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], rgb, o2);
      face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], rgb, o2);
      face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], rgb, o2);
    };
    // Wire drawn piece by piece so solids can pass in front of it.
    K.wire = function (pts, colour, width, bias, edge) {
      for (var i = 1; i < pts.length; i++) (function (a, b) {
        var z = (a[2] + b[2]) / 2;
        if (edge) job(z, (bias || 0) - 0.02, function () { path(c, [a, b], edge, width + 2); });
        job(z, bias, function () { path(c, [a, b], colour, width); });
      })(at(pts[i - 1]), at(pts[i]));
    };
    K.arrow = function (p, q, colour, width, bias) {
      var a = at(p), b = at(q);
      job((a[2] + b[2]) / 2, bias, function () { arrow(c, a[0], a[1], b[0], b[1], colour, width); });
    };
    K.shaft = function (x0, x1, r) {
      K.tube(x0, x1, r, 0, 360, [186, 197, 203], { n: 14, seg: Math.max(1, Math.round((x1 - x0) / 0.35)) });
      K.ring(x1, 0, r, 0, 360, 1, [205, 214, 219]); K.ring(x0, 0, r, 0, 360, -1, [205, 214, 219]);
    };
    // Twelve matching holes, so one bar pitch of turn looks the same.
    K.coupling = function (x0, x1, r, turn, rgb) {
      K.tube(x0, x1, r, 0, 360, rgb, { n: 24 });
      K.ring(x1, 0.12, r, 0, 360, 1, rgb); K.ring(x0, 0.12, r, 0, 360, -1, rgb);
      for (var i = 0; i < 12; i++) [[x1, 1], [x0, -1]].forEach(function (e) {
        var m = pol(e[0], r * 0.76, turn + i * 30), a = at(m), b = at([m[0] + e[1] * 0.05, m[1], m[2]]);
        if (b[2] > a[2]) job(a[2], 0.05, function () { disc(c, a[0], a[1], Math.max(1.3, k * 0.035), INK); });
      });
    };
    K.flush = function () {
      jobs.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      jobs.forEach(function (j) { j[2](); });
      jobs = [];
    };
    return K;
  }
  function shadow(c, x, y, rx, ry) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = 'rgba(20,35,43,0.10)'; c.fill();
  }
  // Centred words over as many lines as they need. y is the first line.
  function lines(c, t, x, y, size, colour, maxWidth, gap) {
    c.save(); c.font = font(size);
    var row = '', out = [];
    t.split(' ').forEach(function (word) {
      if (row && c.measureText(row + ' ' + word).width > maxWidth) { out.push(row); row = word; } else row += (row ? ' ' : '') + word;
    });
    c.restore();
    out.concat(row).forEach(function (r, i) { txt(c, r, x, y + i * gap, size, colour, 'center', false, maxWidth); });
  }
  // Name with a leader line to a point on the model.
  function tag(c, label, x, y, tx, ty, size, colour, align, maxWidth) {
    path(c, [[x, y], [tx, ty]], '#fff', 4); path(c, [[x, y], [tx, ty]], colour, 1.5);
    disc(c, tx, ty, 3, colour, '#fff', 1);
    txt(c, label, x, y, size, colour, align, true, maxWidth);
  }
  // Aluminium cage bar. With current it warms from bare metal to gold, never to a copper colour. lit runs from 0 to 1.
  function barColour(lit) { return [Math.round(206 + 49 * lit), Math.round(214 - 18 * lit), Math.round(220 - 180 * lit)]; }
  // Squirrel-cage rotor. glow(angle) gives 0..1 for how hard a bar is working. mark names one bar to paint.
  function cage(K, turn, glow, mark, extra) {
    var L = 1, r = 0.78, i, j;
    K.tube(-L, L, r, 0, 360, extra || [150, 163, 171], { n: 24, seg: 4 });
    for (i = 0; i < 12; i++) {
      var lit = glow ? glow(turn + i * 30) : 0, rgb = i === 0 && mark ? [255, 150, 10] : barColour(lit);
      for (j = 0; j < 4; j++) {
        var x0 = -L + j / 2 * L, x1 = x0 + L / 2, a0 = turn + i * 30 + x0 * 5 - 5, a1 = a0 + L * 2.5, m = K.pol(0, 1, (a0 + a1) / 2 + 5);
        K.face([K.pol(x0, r + 0.012, a0), K.pol(x1, r + 0.012, a1), K.pol(x1, r + 0.012, a1 + 10), K.pol(x0, r + 0.012, a0 + 10)], m, rgb, { bias: 0.16 });
      }
    }
    [-1, 1].forEach(function (e) {
      K.tube(e > 0 ? L : -L - 0.12, e > 0 ? L + 0.12 : -L, r + 0.02, 0, 360, [210, 218, 224], { n: 24 });
      K.ring(e * (L + 0.12), 0.5, r + 0.02, 0, 360, e, [222, 229, 234]);
      K.ring(e * (L + 0.12), 0.16, 0.5, 0, 360, e, [150, 163, 171]);
    });
  }
  // ---- Maths ----
  var LAYERS = { cover: 0, frame: 1, cut: 2, rotor: 3 };
  var PARTS = {
    housing: { name: 'Housing', from: 0, to: 0, turns: false, why: 'The housing stays still. It holds the stator and carries heat away through its fins.' },
    stator: { name: 'Stator windings', from: 1, to: 2, turns: false, why: 'The windings stay still. Only their magnetic field turns.' },
    gap: { name: 'Air gap', from: 2, to: 2, turns: false, why: 'The air gap is a space, not a part, so nothing there turns. The field crosses it to reach the rotor.' },
    rotor: { name: 'Rotor bars', from: 2, to: 3, turns: true, why: 'The rotor turns. The field induces current in the bars, and the forces on them drag the rotor around.',
      rest: 'At 0 A there is no push, so the rotor does not start from rest here. The field still turns.' },
    shaft: { name: 'Shaft', from: 0, to: 3, turns: true, why: 'The shaft turns. It is fixed to the rotor and carries the torque to the load.',
      rest: 'At 0 A there is no push on the rotor, so the shaft does not start from rest here.' },
    plate: { name: 'Nameplate', from: 0, to: 0, turns: false, why: 'The nameplate stays still. Read it before connecting. This is a separate four-pole example.' }
  };
  function barForce(tesla, amps, metres) { return tesla * amps * metres; }
  // The rotor falls one bar gap (30 degrees) behind for each turn of the field. Drawn larger than real slip.
  // The demonstration starts from rest with nothing else driving the shaft. No bar force means no start, while the field keeps turning.
  function model(s) {
    var way = s.dir === 'acw' ? -1 : 1, field = way * s.phase, part = PARTS[s.piece] || PARTS.rotor, layer = LAYERS[s.peel];
    var force = barForce(s.tesla, s.amps, s.metres), driven = force > 0, asked = part.turns ? (driven ? 'driven' : 'rest') : '';
    if (asked === 'rest') part = Object.assign({}, part, { turns: false, why: part.rest });
    // A prediction made with bar current is not marked against 0 A, or the other way round. The learner predicts again.
    var guessed = s.guessFor === s.piece && s.guess !== '' && (!asked || !s.guessAt || s.guessAt === asked), shown = guessed && s.shownFor === s.piece;
    return {
      force: force, way: way, field: field, rotor: driven ? way * s.phase * 11 / 12 : 0, asked: asked,
      layer: layer, part: part, inView: layer >= part.from && layer <= part.to,
      guessed: guessed, shown: shown, right: guessed && (s.guess === 'turns') === part.turns
    };
  }
  // Share of peak bar current. Positive is into the page, seen from the drive end.
  function barCurrent(angle, d) { return d.way * Math.cos((angle - d.field) * RAD); }

  var PHASES = [['U', '#c62f2b', 0], ['V', '#f7f9fa', 120], ['W', '#24479c', 240]];
  function newtons(v) { return fix(v, 2) + ' N'; }
  // The one country profile in shell/course.js holds the supply. The training plate below is a separate 415 V example.
  var AU = ECD.course && ECD.course.countries && ECD.course.countries.AU;
  var SUPPLY = AU ? 'Course supply: ' + AU.phaseVolts + '/' + AU.lineVolts + ' V nominal at ' + AU.hertz + ' Hz. ' + (AU.siteLineVolts ? AU.sitePhaseVolts + '/' + AU.siteLineVolts + ' V is still very standard on Australian sites. This training plate is a 415 V example. ' : '') : '';

  // ---- 2D: end view from the drive end ----
  function draw2(c, w, h, s, d) {
    var wide = w >= 560, f = w < 420 ? 11.5 : 13.5, strip = wide ? 0 : 52;
    var R = Math.min(wide ? w * 0.3 : w / 2 - 8, (h - strip - 34) / 2), x = wide ? w * 0.32 : w / 2, y = 26 + R, i;
    function pt(r, a) { return [x + r * R * Math.sin(a * RAD), y - r * R * Math.cos(a * RAD)]; }
    var steel = c.createRadialGradient(x - R * 0.3, y - R * 0.4, R * 0.2, x, y, R);
    steel.addColorStop(0, '#dfe7eb'); steel.addColorStop(1, '#a9b8c0');
    disc(c, x, y, R, steel, '#5d717c', 1.5);
    disc(c, x, y, R * 0.76, '#fff', '#5d717c', 1.2);
    // Pole shading on the inside of the stator. The field leaves N and enters S.
    [[d.field + 180, '#0a6a80'], [d.field, '#6fb3c2']].forEach(function (p) {
      c.beginPath(); c.arc(x, y, R * 0.79, (p[0] - 90 - 48) * RAD, (p[0] - 90 + 48) * RAD);
      c.strokeStyle = p[1]; c.lineWidth = R * 0.06; c.stroke();
    });
    PHASES.forEach(function (p) {
      var amount = Math.cos((d.field - p[2]) * RAD);
      [90, -90].forEach(function (side) {
        var q = pt(0.89, p[2] + side), into = (side > 0) === (amount > 0), r = R * 0.077;
        disc(c, q[0], q[1], r + 2.5, p[1], INK, 1.2);
        current(c, q[0], q[1], r * 0.78, into, Math.abs(amount), '#f3cfae'); // copper wire inside its phase colour
      });
      var l = pt(0.89, p[2] + 106);
      txt(c, p[0], l[0], l[1], f, INK, 'center', true);
    });
    [['N', 180], ['S', 0]].forEach(function (p) { var q = pt(0.725, d.field + p[1]); disc(c, q[0], q[1], f * 0.72, '#fff', TEAL, 1.5); txt(c, p[0], q[0], q[1], f - 1, TEAL, 'center', true); });
    // Rotor
    var iron = c.createRadialGradient(x - R * 0.2, y - R * 0.25, R * 0.05, x, y, R * 0.7);
    iron.addColorStop(0, '#eef2f4'); iron.addColorStop(1, '#bcc9cf');
    disc(c, x, y, R * 0.69, iron, '#5d717c', 1.2);
    var a = pt(0.46, d.field + 180), b = pt(0.5, d.field);
    c.save(); c.globalAlpha = 0.9;
    arrow(c, a[0], a[1], b[0], b[1], TEAL, R * (0.035 + 0.05 * s.tesla));
    c.restore();
    disc(c, x, y, R * 0.11, '#8b9ba4', INK, 1.2);
    var push = Math.sqrt(d.force / barForce(1.2, 100, 0.3));
    for (i = 0; i < 12; i++) {
      var ang = d.rotor + i * 30, k = barCurrent(ang, d), live = s.amps > 0 ? Math.abs(k) : 0, q = pt(0.605, ang);
      if (d.force > 0 && k * k > 0.3) {
        var len = R * (0.12 + 0.24 * push) * k * k, tx = Math.cos(ang * RAD) * d.way, ty = Math.sin(ang * RAD) * d.way;
        arrow(c, q[0], q[1], q[0] + tx * (len + R * 0.06), q[1] + ty * (len + R * 0.06), COPPER, Math.max(2.4, R * 0.026));
      }
      current(c, q[0], q[1], R * 0.058, k > 0, live, 'rgb(' + barColour(live * Math.sqrt(s.amps / 100)).join(',') + ')');
    }
    // Turning direction around the outside
    curl(c, x, y, R + 6, d.way > 0 ? -72 : -108, d.way > 0 ? -44 : -136, TEAL, 3);
    txt(c, 'Two-pole sketch from the shaft end', wide ? x : 6, 11, f, SOFT, wide ? 'center' : 'left', false, w * 0.62);

    if (!wide) {
      txt(c, d.force > 0 ? 'Teal: field. Orange: push on the bars.' : 'Teal: field. At 0 A, no push and no start.', w / 2, h - 38, f, INK, 'center', false, w - 12);
      txt(c, 'Peak bar: ' + fix(s.tesla, 1) + ' × ' + s.amps + ' × ' + fix(s.metres, 2) + ' = ' + newtons(d.force), w / 2, h - 18, f + 2, COPPER, 'center', true, w - 12);
      return;
    }
    // One bar up close
    var px = w * 0.655, pw = w - px - 10, bx = px + pw * 0.44, by = h * 0.4, r0 = Math.min(30, h * 0.075), reach = 0.35 + s.metres * 2.1;
    var ex = bx + pw * 0.4 * reach, ey = by - h * 0.17 * reach;
    card(c, px, 10, pw, h - 20, '#ffffff', '#c2cdd2');
    txt(c, 'Peak bar up close', px + pw / 2, 30, f + 1, INK, 'center', true, pw - 16);
    for (i = -1; i <= 1; i++) arrow(c, px + 14, by + i * r0 * 1.5, bx - r0 - 6, by + i * r0 * 1.5, TEAL, 1.5 + s.tesla * 2.5);
    txt(c, 'Field ' + fix(s.tesla, 1) + ' T', px + 14, by - r0 * 1.5 - 18, f, TEAL, 'left', true);
    var n = Math.hypot(ex - bx, ey - by), nx = -(ey - by) / n * r0, ny = (ex - bx) / n * r0, bar = c.createLinearGradient(bx - nx, by - ny, bx + nx, by + ny);
    bar.addColorStop(0, '#dde3e7'); bar.addColorStop(0.5, '#b7c1c8'); bar.addColorStop(1, '#6f7b84'); // aluminium
    disc(c, ex, ey, r0, '#6f7b84');
    shape(c, [[bx - nx, by - ny], [ex - nx, ey - ny], [ex + nx, ey + ny], [bx + nx, by + ny]], bar, '#5d6b74', 1.2);
    current(c, bx, by, r0, d.way > 0, s.amps ? 1 : 0, '#e6ebee');
    txt(c, fix(s.metres, 2) + ' m', (bx + ex) / 2 + r0 + 8, (by + ey) / 2 + r0 + 8, f, INK, 'left', true);
    if (d.force > 0) {
      var fl = Math.min(h * (0.07 + 0.14 * push), by - r0 - 50);
      txt(c, 'Push', bx - 12, by + d.way * (r0 + 8 + fl * 0.6), f, COPPER, 'right', true);
      arrow(c, bx, by + d.way * (r0 + 3), bx, by + d.way * (r0 + 3 + fl), COPPER, 6);
    }
    txt(c, s.amps ? 'Bar current ' + s.amps + ' A' : 'No bar current', px + pw / 2, h - 112, f, INK, 'center', true, pw - 16);
    txt(c, s.amps ? (d.way > 0 ? 'flows away from you' : 'flows towards you') : 'no push, so no start from rest', px + pw / 2, h - 93, f, INK, 'center', false, pw - 16);
    txt(c, 'Force = field × current × length', px + pw / 2, h - 68, f, SOFT, 'center', false, pw - 16);
    txt(c, newtons(d.force), px + pw / 2, h - 40, f + 7, COPPER, 'center', true);
  }

  // ---- 3D: Build a motor ----
  var KEEP = [20, 240]; // stator left in place when cut away
  var WIRE = '#c9713f'; // the same copper as the live model. The phase colours sit on it as sleeves, never in place of it
  function windings(K, a0, a1, bright) {
    PHASES.forEach(function (p, n) {
      [1, -1].forEach(function (e) {
        var run = [], a;
        function end() { if (run.length > 1) K.wire(run, WIRE, bright ? 7 : 5, 0.05, INK); run = []; }
        function turn(v) { return K.pol(e * (1.1 + n * 0.09), 0.99 + n * 0.1, v); }
        for (a = p[2] - 90; a <= p[2] + 90; a += 15) {
          var m = ((a - a0) % 360 + 360) % 360 + a0;
          if (m <= a1 + 0.1) {
            var foot = K.pol(e, 0.95, a);
            if (a === p[2] - 90) run.push(foot);
            run.push(turn(a));
            if (a === p[2] + 90) run.push(foot);
          } else end();
        }
        end();
        // A short sleeve in the middle of every second piece of wire. The copper shows on both sides of it.
        for (a = p[2] - 75; a < p[2] + 90; a += 30) {
          if (((a - a0) % 360 + 360) % 360 + a0 + 15 > a1 + 0.1) continue;
          var from = turn(a), to = turn(a + 15);
          K.wire([0.4, 0.6].map(function (u) { return from.map(function (v, i) { return v + (to[i] - v) * u; }); }), p[1], bright ? 8 : 6, 0.06, INK);
        }
      });
      [90, -90].forEach(function (side) {
        var a = ((p[2] + side - a0) % 360 + 360) % 360 + a0;
        if (a > a1) return;
        // Copper along the slot, with a short phase band near each end.
        var cuts = [-1, -0.85, -0.6, 0, 0.6, 0.85, 1], m = K.pol(0, 1, a), band = n === 1 ? [240, 243, 245] : n ? [58, 92, 180] : [214, 66, 60];
        for (var j = 0; j < 6; j++) {
          var x0 = cuts[j], x1 = cuts[j + 1];
          K.face([K.pol(x0, 0.93, a - 8), K.pol(x1, 0.93, a - 8), K.pol(x1, 0.93, a + 8), K.pol(x0, 0.93, a + 8)], [0, -m[1], -m[2]], j === 1 || j === 4 ? band : [201, 113, 63], { bias: 0.14, edge: INK });
        }
      });
    });
  }
  function stator(K, a0, a1, rgb) {
    K.tube(-1, 1, 1.32, a0, a1, rgb, { seg: 4 });
    K.tube(-1, 1, 0.94, a0, a1, [168, 180, 187], { seg: 4, inside: true });
    [1, -1].forEach(function (e) { K.ring(e, 0.94, 1.32, a0, a1, e, rgb); });
    if (a1 - a0 < 360) [[a0, -1], [a1, 1]].forEach(function (e) {
      var u = K.pol(0, 1, e[0] + 90);
      K.face([K.pol(-1, 0.94, e[0]), K.pol(1, 0.94, e[0]), K.pol(1, 1.32, e[0]), K.pol(-1, 1.32, e[0])], [0, u[1] * e[1], u[2] * e[1]], [228, 190, 120], { edge: '#8a6a2a' });
    });
    for (var i = 1; i < 8; i++) {
      var ring = [];
      for (var a = a0; a <= a1 + 0.1; a += 15) ring.push(a);
      ring.forEach(function (v, n) {
        if (!n) return;
        var m = K.pol(0, 1, v - 7.5), p = K.at([0, 0, 0]), q = K.at([0, m[1], m[2]]);
        if (q[2] > p[2]) K.wire([K.pol(-1 + i / 4, 1.325, ring[n - 1]), K.pol(-1 + i / 4, 1.325, v)], 'rgba(40,58,68,0.35)', 1, 0.05);
      });
    }
  }
  function housing(K, rgb, plate) {
    var i;
    K.tube(-1.35, 1.3, 1.5, 0, 360, rgb, { n: 36, seg: 3 });
    for (i = 0; i < 24; i++) {
      var a = i * 15 + 7.5, side = ((a % 360) + 360) % 360;
      if (side > 250 && side < 290) continue;
      var m = K.pol(0, 1, a), p = K.at([0, 0, 0]), q = K.at([0, m[1], m[2]]);
      if (q[2] > p[2]) K.wire([K.pol(-1.25, 1.55, a), K.pol(-0.4, 1.55, a), K.pol(0.4, 1.55, a), K.pol(1.2, 1.55, a)], 'rgb(' + rgb.map(function (v) { return Math.round(v * 0.72); }).join(',') + ')', 3.2, 0.06);
    }
    K.tube(1.3, 1.55, 1.5, 0, 360, rgb, { n: 36, r2: 0.62 });
    K.ring(1.55, 0.17, 0.62, 0, 360, 1, rgb);
    K.tube(-1.9, -1.35, 1.42, 0, 360, rgb, { n: 36 });
    K.ring(-1.9, 0, 1.42, 0, 360, -1, rgb);
    K.box(-0.95, 0.95, 1.4, 1.62, -1.15, 1.15, rgb, { bias: -0.5 });
    K.box(-0.45, 0.45, -2, -1.42, -0.5, 0.5, rgb, { bias: 0.5, edge: '#35505e' });
    var lift = 1.56, mk = plate ? [255, 214, 120] : [232, 236, 238];
    K.face([[-0.5, -0.24, lift], [0.5, -0.24, lift], [0.5, 0.24, lift], [-0.5, 0.24, lift]], [0, 0, 1], mk, { bias: 0.3, edge: INK });
    var see = K.at([0, 0, lift + 0.1])[2] > K.at([0, 0, lift])[2];
    if (see) [-0.12, 0, 0.12].forEach(function (y, n) { K.wire([[-0.4, y, lift + 0.01], [n === 1 ? 0.2 : 0.38, y, lift + 0.01]], INK, 1.5, 0.4); });
  }
  function plateCard(c, x, y, w, h, f) {
    var rows = [['Output', '7.5 kW'], ['Volts', '415 V Δ'], ['Full load', '14.5 A'], ['Speed', '1455 rpm'], ['Supply', '3 ph, 50 Hz'], ['Power factor', '0.83'], ['Sealing', 'IP55'], ['Duty', 'S1']];
    card(c, x, y, w, h, '#f3f6f7', INK);
    txt(c, 'SJG training nameplate', x + w / 2, y + 14, f, INK, 'center', true, w - 10);
    var step = (h - 26) / rows.length;
    rows.forEach(function (r, i) {
      var ty = y + 25 + step * (i + 0.45);
      txt(c, r[0], x + 8, ty, f, SOFT, 'left', false, w * 0.45); txt(c, r[1], x + w - 8, ty, f, INK, 'right', true, w * 0.5);
    });
  }
  function draw3(c, w, h, s, d, g) {
    var f = w < 420 ? 11.5 : 13.5, foot = w < 420 ? 78 : 62, k = Math.min(w / 5.3, (h - foot - 26) / 4.15) * (s.peel === 'cover' ? 1 : 1.14), ox = w * 0.48, oy = 26 + (h - foot - 26) * 0.52;
    var K = solid(c, g, ox, oy, k, -35), turn = d.shown ? d.rotor : 0, hot = s.piece, amber = [255, 190, 80];
    shadow(c, ox, oy + k * 1.95, k * 2.1, k * 0.34);
    K.shaft(-1.65, 2.25, 0.17);
    K.coupling(2.0, 2.25, 0.42, turn, hot === 'shaft' ? amber : [120, 138, 148]);
    if (d.layer === 0) housing(K, hot === 'housing' ? [240, 178, 84] : [104, 146, 166], hot === 'plate');
    else {
      cage(K, turn, d.shown && s.amps > 0 ? function (a) { return Math.abs(barCurrent(a, d)); } : null, false, hot === 'rotor' ? [132, 172, 204] : null); // chosen core turns cool blue, so it is not read as copper
      if (d.layer < 3) {
        var a0 = d.layer === 2 ? KEEP[0] : 0, a1 = d.layer === 2 ? KEEP[1] : 360;
        stator(K, a0, a1, hot === 'stator' ? [236, 196, 120] : [146, 164, 174]);
        windings(K, a0, a1, hot === 'stator');
        if (hot === 'gap') [1, -1].forEach(function (e) { K.ring(e * 1.02, 0.81, 0.93, 0, 360, e, [0, 190, 215], { bias: 0.12 }); });
      }
      // Sweeping field at the drive end
      var fa = d.field;
      K.arrow(K.pol(1.16, 0.74, fa + 180), K.pol(1.16, 0.2, fa + 180), TEAL, Math.max(3, k * 0.07), 0.12);
      K.arrow(K.pol(1.16, 0.2, fa), K.pol(1.16, 0.9, fa), TEAL, Math.max(3, k * 0.07), 0.12);
    }
    K.flush();
    // Leader to the chosen part
    function near(x, r, list) { return list.map(function (a) { return K.pol(x, r, a); }).sort(function (a, b) { return K.at(b)[2] - K.at(a)[2]; })[0]; }
    var all = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150, 180], end = K.at([1, 0, 0])[2] > K.at([0, 0, 0])[2] ? 1 : -1;
    var target = { housing: [0.9, -1.0, 1.1], stator: near(0.4, 1.32, d.layer === 2 ? [30, 60, 90, 120, 150, 180, 210, 230] : all.slice(2, 7)), gap: K.pol(end * 1.02, 0.87, -20), rotor: near(0.2, 0.8, d.layer === 2 ? [-90, -60, -30, 0] : all), shaft: [1.75, -0.17, 0], plate: [0.45, -0.1, 1.57] }[s.piece];
    var p = K.at(target), away = p[2] < K.at([target[0], 0, 0])[2] - 1e-6;
    if (d.inView) tag(c, d.part.name + (away ? ', far side' : ''), clamp(p[0], 74, w - 74), 14, p[0], p[1], f + 1, INK, 'center', 140);
    else txt(c, d.part.name + ': ' + (d.layer < d.part.from ? (d.part.from === 1 ? 'take the housing off to see it' : 'choose Cut away to see it') : d.part.to === 0 ? 'put the housing back on to see it' : 'choose Cut away to see it'), w / 2, 14, f, RED, 'center', true, w - 12);
    if (d.layer > 0) {
      var t = K.at(K.pol(1.16, 0.9, d.field));
      txt(c, 'Field', clamp(t[0], 22, w - 22), clamp(t[1] - 12, 34, h - foot - 10), f, TEAL, 'center', true);
    }
    if (s.piece === 'plate' && d.layer === 0) {
      var cw = Math.min(190, w * 0.54), ch = Math.min(178, h * 0.5);
      plateCard(c, w - cw - 6, h - foot - ch - 4, cw, ch, w < 420 ? 10.5 : 12.5);
    }
    var first = !d.guessed ? (d.asked === 'rest' ? 'At 0 A, will it turn or stay still? Predict first.' : 'Will it turn or stay still? Predict first.') : !d.shown ? 'You said: ' + (s.guess === 'turns' ? 'turns' : 'stays still') + '. Now reveal the answer.' : (d.right ? 'Correct. ' : 'Not this time. ') + d.part.name + (d.part.turns ? ': turns.' : ': stays still.');
    txt(c, first, w / 2, h - foot + 14, f + 1, d.shown ? (d.right ? GREEN : RED) : INK, 'center', true, w - 12);
    lines(c, d.shown ? d.part.why : 'Parts are held still until you reveal.', w / 2, h - foot + 33, f, d.shown ? INK : SOFT, w - 16, f + 3.5);
  }

  ECD.lab({
    id: 'mch-01',
    outcome: 'The apprentice can name the main parts of a three-phase squirrel-cage motor and explain how the rotating stator field induces current in the rotor bars and produces torque.',
    term: 'Squirrel-cage rotor: bars joined by a ring at each end, set in an iron core. The bars and rings are typically die-cast aluminium. Nothing is wired to it.',
    topic: 'Three-phase induction motor: parts and principle',
    mapping: 'UEEEL0024 Element 1, PC 1.1 and 1.5; KE operating principles (basic principle of operation; motor action in a generator and generator action in a motor); construction (basic component parts; types of rotors)',
    notes: [
      { title: 'How the rotor gets its push', body: ['Three-phase current in the fixed stator windings makes a magnetic field that turns.', 'The field sweeps past the rotor bars and induces a voltage in them. The end rings complete the path, so current flows.', 'Each bar now carries current in a magnetic field, so it is pushed sideways. Bars on opposite sides are pushed opposite ways. That turning pair twists the shaft. The twist is called torque.', 'Set the bar current to 0 A for a what-if test. In a real cage motor at rest, the turning field would induce bar current. With none there is no torque, so this rotor does not start from rest, even though the field turns. A rotor that is already spinning can coast for a while without a push.'] },
      { title: 'Main parts', body: ['Housing: holds the motor together and sheds heat. Stator: the fixed iron core and its three windings. Air gap: the small space the field crosses. Rotor: iron core, bars and end rings. Shaft: carries torque to the load.', 'Two metals carry the current in the motor shown here. The stator windings are insulated copper wire. The cage is die-cast aluminium. That means molten aluminium is forced into the slots of the rotor core under pressure, then sets as the bars and end rings in one piece. This is typical. Some other motors use a copper cage, and some use aluminium stator windings.', 'A squirrel-cage rotor has no slip rings or brushes. A wound rotor does.'] },
      { title: 'Generator action in a motor', body: ['As the motor runs, the changing field also induces a voltage in the stator windings. This is back-EMF, a voltage that pushes back against the supply. A generator makes its voltage by the same induction effect.'] },
      { title: 'Read the nameplate before connecting', body: ['Read the output in kW, the voltage, the star or delta (Y or Δ) connection, the full-load current (FLC), the speed in rpm, the power factor (pf), the IP rating and the duty.', 'The IP rating tells how well the motor is sealed against dust and water. Duty S1 means continuous running at a steady load.', SUPPLY + 'The moving drawings use a two-pole field. The nameplate is a separate four-pole, 50 Hz example, so its 1455 rpm does not belong to the drawing.', 'Training example: 7.5 kW, 415 V Δ, 14.5 A, 1455 rpm, pf 0.83, IP55, S1. These are example values, not a real product. Always go by the plate on the motor in front of you.'] },
      { title: 'Stay safe', body: ['This lesson is a drawing. Do not open or connect a motor from it.', 'On the job, isolate, lock off and tag out. Prove the tester, test the circuit dead, then prove the tester again. Keep guards on and hands clear of shafts.'] }
    ],
    state: { tesla: 0.6, amps: 50, metres: 0.12, dir: 'cw', peel: 'cut', piece: 'rotor', guess: '', guessFor: '', guessAt: '', shownFor: '' },
    controls: [
      { key: 'tesla', label: 'Field strength', min: 0.1, max: 1.2, step: 0.1, unit: 'T', parts: ['teach', 'calc'] },
      { key: 'amps', label: 'Peak bar current', min: 0, max: 100, step: 5, unit: 'A', parts: ['teach', 'calc'] },
      { key: 'metres', label: 'Bar length in the field', min: 0.05, max: 0.3, step: 0.01, unit: 'm', parts: ['teach', 'calc'] },
      { key: 'dir', label: 'Field turns', options: [['cw', 'Clockwise'], ['acw', 'Anticlockwise']], parts: ['teach'] },
      { key: 'peel', label: 'Peel back', options: [['cover', 'Complete'], ['frame', 'Housing off'], ['cut', 'Cut away'], ['rotor', 'Rotor only']], parts: ['rig'] },
      { key: 'piece', label: 'Choose a part', options: [['housing', 'Housing'], ['stator', 'Windings'], ['gap', 'Air gap'], ['rotor', 'Rotor'], ['shaft', 'Shaft'], ['plate', 'Nameplate']], parts: ['rig'] },
      { label: 'Predict: it turns', action: function (s, d) { return { guess: 'turns', guessFor: s.piece, guessAt: d.asked, shownFor: '' }; }, show: function (s, d) { return !d.guessed || d.shown; }, parts: ['rig'] },
      { label: 'Predict: it stays still', action: function (s, d) { return { guess: 'still', guessFor: s.piece, guessAt: d.asked, shownFor: '' }; }, show: function (s, d) { return !d.guessed || d.shown; }, parts: ['rig'] },
      { label: 'Reveal the answer', action: function (s) { return { shownFor: s.piece }; }, show: function (s, d) { return d.guessed && !d.shown; }, parts: ['rig'] }
    ],
    model: model,
    speed: 45, step: 15,
    teach: {
      lead: 'The stator field turns. It induces current in the rotor bars, and the current makes the bars push.',
      caption: 'Two-pole teaching sketch seen from the shaft end. The 1455 rpm nameplate is a separate four-pole example. A cross is current away from you, a dot is current towards you. U, V and W are the copper windings, each ringed in its phase colour. The rotor bars are aluminium and glow gold as they carry current. With bar current, the rotor falls one bar gap behind on each turn, which is more slip than a real motor, so you can see it.',
      hint: 'Step the field around and watch the strongest push follow it. Then set the bar current to 0: the field turns but the rotor stays at rest.',
      draw: draw2,
      read: function (s, d) { return [['Field', fix(s.tesla, 1) + ' T'], ['Peak bar current', s.amps + ' A'], ['Bar length', fix(s.metres, 2) + ' m'], ['Peak bar force', newtons(d.force)]]; },
      describe: function (s, d) {
        return 'End view of the motor. The field arrow has turned ' + Math.round(s.phase) + ' degrees ' + (d.way > 0 ? 'clockwise' : 'anticlockwise') + '. ' +
          (d.force > 0 ? 'Bars near the poles carry the most current, up to ' + s.amps + ' A, and push the rotor the same way as the field. The peak bar force is ' + newtons(d.force) + '.' : 'There is no bar current, so there is no force on the rotor. It does not start from rest here, while the field keeps turning.');
      }
    },
    rig: {
      title: 'Build a motor',
      lead: 'Peel back the housing, choose a part, predict its motion, then reveal the answer.',
      caption: 'Two-pole teaching cutaway, not a strip-down guide. The 1455 rpm nameplate is a separate four-pole example. The air gap is a real space, drawn wider than it is. Slip is also exaggerated. A part stays named even when a layer hides it.',
      hint: 'Tap the motor to peel the next layer. Swipe to turn it.',
      draw: draw3,
      studio: { make: 'createCage' }, // Peel back does the cutting away here, so there is no Cutaway button
      tap: function (x, y, s) { var order = ['cover', 'frame', 'cut', 'rotor']; return { peel: order[(order.indexOf(s.peel) + 1) % 4] }; },
      read: function (s, d) {
        return [['View', ['Complete', 'Housing off', 'Cut away', 'Rotor only'][d.layer]], ['Part', d.part.name + (d.asked === 'rest' ? ', 0 A' : '')], ['Prediction', d.guessed ? (s.guess === 'turns' ? 'Turns' : 'Stays still') : 'Not made yet'], ['Answer', d.shown ? (d.part.turns ? 'Turns' : 'Stays still') : 'Hidden'],
          ['Field turned', Math.round(s.phase) + '°'], ['Rotor turned', d.shown ? Math.round(Math.abs(d.rotor)) + '°' : 'Held still']];
      },
      describe: function (s, d) {
        return ['Complete motor with its housing on. ', 'Housing removed, showing the whole stator. ', 'Cutaway showing windings, air gap and rotor. ', 'Rotor and shaft only. '][d.layer] + 'Chosen part: ' + d.part.name + (d.inView ? '. ' : ', not in view at this layer. ') + (d.asked === 'rest' ? 'Bar current is 0 A, starting from rest. ' : '') +
          (d.shown ? (d.right ? 'Prediction correct. ' : 'Prediction not correct. ') + d.part.why : d.guessed ? 'Prediction made. Reveal the answer next.' : 'Predict whether it turns or stays still.');
      }
    },
    calc: {
      title: 'Force on a rotor bar',
      intro: 'A rotor bar sits at right angles to the field. The field is 0.6 T, the bar carries 50 A and 0.12 m of it is in the field.',
      basis: 'Illustrative example only. General physics, not a standards calculation.',
      steps: [
        { title: 'Write the rule', math: 'F = B × I × l', say: 'Force in newtons (N) = field in tesla (T) × current in amps (A) × length in metres (m). Use it this way only when the bar is at right angles to the field.' },
        { title: 'Put the numbers in', math: 'F = 0.6 T × 50 A × 0.12 m', say: 'Check that the length is in metres. 120 mm is 0.12 m.' },
        { title: 'Work it out', math: '0.6 × 50 = 30, then 30 × 0.12 = 3.6 N', say: 'The force on this bar is 3.6 N.', answer: true },
        { title: 'Find the turning pair', math: '3.6 N one way + 3.6 N the other way', say: 'The bar on the opposite side is pushed the opposite way. The two pushes twist the shaft.' },
        { title: 'Read the example nameplate', math: '7.5 kW | 415 V Δ | FLC 14.5 A | 1455 rpm | pf 0.83 | IP55 | S1', say: 'Training example plate for a separate four-pole motor, not the two-pole sketch. Output 7.5 kW. Connect in delta on 415 V. Full-load line current 14.5 A. Full-load speed 1455 rpm. Power factor 0.83. IP55 sealing. S1 continuous duty. Read these before connecting the motor.' }
      ],
      sum: function (s, d) { return 'F = ' + fix(s.tesla, 1) + ' T × ' + s.amps + ' A × ' + fix(s.metres, 2) + ' m = ' + newtons(d.force); },
      status: function (s, d) { return d.force > 0 ? 'Two opposite bars push ' + newtons(d.force) + ' each, in opposite directions.' : 'No bar current means no force, so no start from rest.'; }
    },
    check: [
      { prompt: 'Why is there no electrical connection to a squirrel-cage rotor?', options: [['a', 'The shaft carries supply current to the bars'], ['b', 'The rotating stator field induces current in the rotor bars'], ['c', 'The rotor bars are permanent magnets']], answer: 'b',
        right: 'Correct. The rotating stator field induces current in the rotor bars by induction, so no supply connection, slip rings or brushes are needed.',
        wrong: { a: 'The shaft only carries torque. The rotating stator field induces current in the bars, so no supply connection, slip rings or brushes are needed.', c: 'The bars are plain metal conductors. The rotating stator field induces current in them, so no supply connection, slip rings or brushes are needed.' } },
      { prompt: 'What does “generator action in a motor” mean?', options: [['a', 'The changing field induces a back-EMF in the stator windings as the rotor turns'], ['b', 'The motor makes more power than it takes in'], ['c', 'The motor runs only when an engine turns it']], answer: 'a',
        right: 'Correct. As the rotor turns, the changing field induces a back-EMF in the stator windings. A generator uses the same induction effect.',
        wrong: { b: 'A motor always gives out less power than it takes in. Generator action means the changing field induces a back-EMF in the stator windings, the same effect a generator uses.', c: 'No engine is needed. Generator action means the changing field induces a back-EMF in the stator windings as the rotor turns, the same effect a generator uses.' } },
      { prompt: 'A rotor bar is at right angles to a 0.5 T field. It carries 40 A and 0.15 m of it is in the field. Find the force.', fields: [{ label: 'Force', value: 3, unit: 'N', aliases: ['newton', 'newtons'] }],
        right: 'Correct. F = 0.5 × 40 × 0.15 = 3.0 N, with the bar at right angles to the field.', wrong: 'Use F = B × I × l. 0.5 × 40 × 0.15 = 3.0 N, with the bar at right angles to the field.' }
    ]
  });
  // The complete and exploded motor pictures. Without studio/motor-views.js the lesson opens with the live model only.
  if (ECD.motorViews) ECD.motorViews.attach('mch-01');
})();
