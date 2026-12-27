/* ENG-EMT-001 · math/model.js
   One pure calculation + state module. No DOM. Every readout, 2D scene, 3D rig,
   worked calc and mastery answer gets its numbers and directions from here.

   Axes used everywhere: x right, y up, z towards the viewer.
   dir = +1 : conductor current runs towards the viewer (dot).
              coil current runs anticlockwise when looking at End A (the +x end).
   dir = -1 : the reverse of both. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};

  var LIMITS = {
    turns: { min: 50, max: 500, step: 50 },
    amps: { min: 0, max: 5, step: 0.5 }
  };
  var STEP_DEG = 30;
  var COIL = { half: 1.2, radius: 0.75, coreHalf: 1.5, coreRadius: 0.48, drawnTurns: 9 };

  /* ---------- calculation ---------- */
  function mmf(turns, amps) { return turns * amps; }

  function tidy(n) { return String(Math.round(n * 100) / 100); }

  // The one written form of the live sum. The readouts and Calc both use it.
  function mmfSum(turns, amps) { return turns + ' × ' + tidy(amps) + ' = ' + tidy(mmf(turns, amps)) + ' At'; }

  /* ---------- directions (right-hand grip rule) ---------- */
  // +1 anticlockwise, -1 clockwise, 0 no current. Thumb = current, fingers = field.
  function circulation(signedAmps) { return signedAmps > 0 ? 1 : signedAmps < 0 ? -1 : 0; }

  function circulationName(c) { return c > 0 ? 'Anticlockwise' : c < 0 ? 'Clockwise' : 'None'; }

  // Looking at an end: anticlockwise current = north, clockwise = south.
  function poleFromEndView(c) { return c > 0 ? 'N' : c < 0 ? 'S' : ''; }

  function poles(signedAmps) {
    var c = circulation(signedAmps);
    return { A: poleFromEndView(c), B: poleFromEndView(-c) };
  }

  /* ---------- shared angle ---------- */
  function wrap(deg) { var d = deg % 360; return d < 0 ? d + 360 : d; }

  // Moves to the next or previous whole step, even from an in-between angle.
  function stepAngle(deg, way) {
    var k = wrap(deg) / STEP_DEG;
    var next = way > 0 ? Math.floor(k + 1e-6) + 1 : Math.ceil(k - 1e-6) - 1;
    return wrap(next * STEP_DEG);
  }

  // Point and heading on a unit field circle, y up.
  function ringPoint(deg, circ) {
    var a = deg * Math.PI / 180 * (circ || 1);
    var c = circ || 1;
    return { x: Math.cos(a), y: Math.sin(a), tx: -Math.sin(a) * c, ty: Math.cos(a) * c };
  }

  /* ---------- picture strength (illustrative, not to scale) ---------- */
  function ringLevel(amps) { return 6 * Math.pow(Math.min(1, Math.max(0, amps) / LIMITS.amps.max), 0.7); }
  function coilLevel(ampereTurns) {
    var top = mmf(LIMITS.turns.max, LIMITS.amps.max);
    return 6 * Math.sqrt(Math.min(1, Math.max(0, ampereTurns) / top));
  }

  /* ---------- field shapes ---------- */
  // The steel core carries nearly all the flux, so the field is worked out as if the current ran
  // around the core's own surface. Section view: top row out of the page, bottom row in.
  function coilField(x, y) {
    var n = 48, bx = 0, by = 0;
    for (var i = 0; i < n; i++) {
      var xi = -COIL.coreHalf + 2 * COIL.coreHalf * (i + 0.5) / n;
      for (var s = 1; s >= -1; s -= 2) {
        var dx = x - xi, dy = y - s * COIL.coreRadius, d2 = dx * dx + dy * dy + 1e-6;
        bx += -s * dy / d2;
        by += s * dx / d2;
      }
    }
    return [bx, by];
  }

  function chargeField(charges) {
    return function (x, y) {
      var bx = 0, by = 0;
      charges.forEach(function (c) {
        var dx = x - c.x, dy = y - c.y, d2 = dx * dx + dy * dy + 1e-6, d3 = d2 * Math.sqrt(d2);
        bx += c.q * dx / d3;
        by += c.q * dy / d3;
      });
      return [bx, by];
    };
  }

  function trace(field, x, y, ds, max, stop) {
    var pts = [[x, y]];
    function unit(px, py) {
      var b = field(px, py), m = Math.sqrt(b[0] * b[0] + b[1] * b[1]) || 1;
      return [b[0] / m, b[1] / m];
    }
    for (var i = 0; i < max; i++) {
      var k1 = unit(x, y);
      var k2 = unit(x + k1[0] * ds / 2, y + k1[1] * ds / 2);
      x += k2[0] * ds;
      y += k2[1] * ds;
      pts.push([x, y]);
      if (stop(x, y, i)) break;
    }
    return pts;
  }

  // Draws far-out field closer in so whole loops fit the picture. Shape and direction are kept.
  function squeeze(p) {
    function pull(v, edge, k) { var a = Math.abs(v); return a <= edge ? v : (v < 0 ? -1 : 1) * (edge + (a - edge) / (1 + (a - edge) * k)); }
    return [pull(p[0], COIL.coreHalf, 0.9), pull(p[1], COIL.radius, 0.6)];
  }

  var coilCache = null;
  // Closed loops for dir = +1 (north at End A), upper half only, tightest loop first.
  // Each loop starts where it leaves the north end.
  function coilLoops() {
    if (coilCache) return coilCache;
    coilCache = [0.5, 0.43, 0.36, 0.29, 0.22, 0.15].map(function (f) {
      var y0 = f * COIL.coreRadius;
      var pts = trace(coilField, 0, y0, 0.03, 1500, function (x, y, i) {
        return i > 30 && Math.abs(x) < 0.02 && Math.abs(y - y0) < 0.04;
      });
      var cut = 0;
      while (cut < pts.length - 1 && pts[cut][0] < COIL.coreHalf) cut++;
      var loop = pts.slice(cut).concat(pts.slice(1, cut + 1));
      var thin = loop.filter(function (p, i) { return i % 4 === 0; });
      thin.push(loop[loop.length - 1]);
      return thin.map(squeeze);
    });
    return coilCache;
  }

  var MAGNETS = {
    single: [{ x: 0, left: 'S', right: 'N' }],
    unlike: [{ x: -1.3, left: 'S', right: 'N' }, { x: 1.3, left: 'S', right: 'N' }],
    like: [{ x: -1.3, left: 'S', right: 'N' }, { x: 1.3, left: 'N', right: 'S' }]
  };
  var MAGNET_HALF = 0.8;
  var TRACE_LOOP = 2, traceEntry = 0;

  // The two inner faces decide the force: unlike attract, like repel.
  function magnetForce(kind) {
    var m = MAGNETS[kind];
    if (m.length < 2) return '';
    return m[0].right === m[1].left ? 'repel' : 'attract';
  }

  var magnetCache = {};
  function magnetLines(kind) {
    if (magnetCache[kind]) return magnetCache[kind];
    var charges = [];
    MAGNETS[kind].forEach(function (m) {
      charges.push({ x: m.x - MAGNET_HALF * 0.85, y: 0, q: m.left === 'N' ? 1 : -1 });
      charges.push({ x: m.x + MAGNET_HALF * 0.85, y: 0, q: m.right === 'N' ? 1 : -1 });
    });
    var field = chargeField(charges), out = [];
    function away(x, y) { return Math.abs(x) > 6 || Math.abs(y) > 4; }
    // Follow lines out of each north pole. Then follow lines back from each south pole,
    // keeping only those that arrive from outside the picture, so no line is drawn twice.
    charges.forEach(function (c) {
      function along(x, y) { var b = field(x, y); return [b[0] * c.q, b[1] * c.q]; }
      for (var k = 0; k < 16; k++) {
        var a = (k + 0.5) / 16 * 2 * Math.PI;
        var line = trace(along, c.x + 0.1 * Math.cos(a), 0.1 * Math.sin(a), 0.04, 420, function (x, y) {
          return away(x, y) || charges.some(function (o) { return o.q !== c.q && Math.abs(x - o.x) < 0.07 && Math.abs(y) < 0.07; });
        });
        if (c.q > 0) out.push(line);
        else if (away(line[line.length - 1][0], line[line.length - 1][1])) out.push(line.reverse());
      }
    });
    magnetCache[kind] = out;
    return out;
  }

  function inCore(p) { return Math.abs(p[0]) <= COIL.coreHalf && p[1] <= COIL.coreRadius; }

  // Follow one coil field line. percent 0 = leaving the north end.
  // core and along (0 to 1) give the place on the outside run or on the run back through the core.
  function coilTrace(percent, dir) {
    var loop = coilLoops()[TRACE_LOOP], share = Math.min(0.9999, Math.max(0, percent / 100));
    if (!traceEntry) traceEntry = loop.findIndex(inCore) / (loop.length - 1);
    var core = share >= traceEntry, f = share * (loop.length - 1);
    var i = Math.floor(f), t = f - i, a = loop[i], b = loop[i + 1];
    var m = dir < 0 ? -1 : 1; // reversing the current is the same loop mirrored end for end
    var x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    var len = Math.sqrt(Math.pow(b[0] - a[0], 2) + Math.pow(b[1] - a[1], 2)) || 1;
    return {
      x: m * x, y: y, tx: m * (b[0] - a[0]) / len, ty: (b[1] - a[1]) / len,
      inside: inCore([x, y]), core: core, along: core ? (share - traceEntry) / (1 - traceEntry) : share / traceEntry
    };
  }

  /* ---------- derived state ---------- */
  function derive(s) {
    // The current shown to one decimal place is the current. The sums, field, poles, compass and
    // pictures all use it, so a reading of zero always means no current, no field and no poles.
    var shown = Math.round(s.amps * s.ramp * 10) / 10;
    var signed = shown * s.dir;
    var c = circulation(signed);
    var p = poles(signed);
    var sin = Math.sin(s.angle * Math.PI / 180);
    var facing = sin > 0.2 ? 'A' : sin < -0.2 ? 'B' : '';
    return {
      ampsShown: shown, signed: signed, circ: c, poles: p, mmf: mmf(s.turns, shown),
      north: p.A === 'N' ? 'A' : p.B === 'N' ? 'B' : '', facing: facing,
      facingPole: facing ? p[facing] : ''
    };
  }

  // Replay lifts the current from zero to the set value. Say which value the live sum is using.
  // The clock only runs while a picture is on show, so a part-way Replay is always paused in Calc.
  function currentStatus(s) {
    var set = s.amps.toFixed(1) + ' A', now = derive(s).ampsShown.toFixed(1) + ' A';
    if (!s.amps) return 'The current is set to zero.';
    if (s.ramp >= 1) return 'Steady at the set current, ' + set + '.';
    return (s.playing && s.part !== 'calc' ? 'Replay is at ' : 'Paused at ') + now + '. Set current is ' + set + '.';
  }

  function poleWord(p) { return p === 'N' ? 'north' : p === 'S' ? 'south' : 'no'; }

  function readouts(s, view) {
    var d = derive(s), deg = Math.round(wrap(s.angle)) % 360 + '°', amps = d.ampsShown.toFixed(1) + ' A';
    if (view === 'magnets') {
      var force = magnetForce(s.magnets);
      return [
        ['Field outside', 'North to south'],
        ['Poles facing', force === 'attract' ? 'Unlike (N and S)' : force ? 'Like (N and N)' : 'One magnet only'],
        ['Force', force === 'attract' ? 'They attract' : force ? 'They repel' : 'None shown'],
        ['Angle step', deg]
      ];
    }
    if (view === 'conductor') {
      return [
        ['Current', d.circ ? amps + (d.circ > 0 ? ' towards you (dot)' : ' away from you (cross)') : '0 A'],
        ['Field direction', d.circ ? circulationName(d.circ) : 'No current, no field'],
        ['Thumb and fingers', d.circ ? 'Thumb ' + (d.circ > 0 ? 'to you' : 'away') + ', fingers ' + circulationName(d.circ).toLowerCase() : 'Nothing to grip'],
        ['Angle step', deg]
      ];
    }
    var rows = [
      ['mmf = N × I', mmfSum(s.turns, d.ampsShown)],
      ['Seen from End A', d.circ ? 'Current ' + circulationName(d.circ).toLowerCase() : 'No current'],
      ['North pole', d.north ? 'End ' + d.north : 'None']
    ];
    if (view === 'coil3d') {
      rows.push(['Facing you', d.facing ? 'End ' + d.facing + (d.facingPole ? ', ' + poleWord(d.facingPole) + ' pole' : '') : 'Side of the coil']);
      rows.push(['Compass', !d.circ ? 'No field to follow' : coilTrace(s.trace, s.dir).inside ? 'Inside, south to north' : 'Outside, north to south']);
    }
    rows.push(['Angle step', deg]);
    return rows;
  }

  // While the picture is moving the angle is left out, so the words change only when the meaning does.
  function describe(s, view) {
    return readouts(s, view).filter(function (r) { return !s.playing || r[0] !== 'Angle step'; }).map(function (r) { return r[0] + ': ' + r[1]; }).join('. ') + '.';
  }

  /* ---------- mastery answers ---------- */
  var UNIT = /^(k?)(?:a\s*[·.\-]?\s*t|amp(?:ere)?s?[\s\-]*turns?)$/;
  function parseMmf(text) {
    var t = String(text).trim().toLowerCase().replace(/^(?:f|mmf)?\s*=\s*/, '');
    var m = /^([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|[+-]?\.\d+)\s*(.*)$/.exec(t);
    if (!m) return { ok: false, reason: t ? 'format' : 'blank' };
    var value = Number(m[1].replace(/,/g, '')), unit = m[2].trim().replace(/\.$/, '');
    if (!unit) return { ok: true, value: value };
    var u = UNIT.exec(unit);
    if (!u) return { ok: false, reason: /^[a-zµ]+$/.test(unit) ? 'unit' : 'format', value: value };
    return { ok: true, value: u[1] ? value * 1000 : value };
  }

  function withinTolerance(value, expected, fraction) {
    return Math.abs(value - expected) <= Math.abs(expected) * fraction + 1e-9;
  }

  ECD.model = {
    LIMITS: LIMITS, STEP_DEG: STEP_DEG, COIL: COIL, MAGNETS: MAGNETS, MAGNET_HALF: MAGNET_HALF, TRACE_LOOP: TRACE_LOOP,
    mmf: mmf, tidy: tidy, mmfSum: mmfSum, inCore: inCore, currentStatus: currentStatus, circulation: circulation, circulationName: circulationName, poles: poles,
    poleFromEndView: poleFromEndView, wrap: wrap, stepAngle: stepAngle, ringPoint: ringPoint,
    ringLevel: ringLevel, coilLevel: coilLevel, coilField: coilField, coilLoops: coilLoops,
    coilTrace: coilTrace, magnetForce: magnetForce, magnetLines: magnetLines, derive: derive,
    readouts: readouts, describe: describe, parseMmf: parseMmf, withinTolerance: withinTolerance
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
