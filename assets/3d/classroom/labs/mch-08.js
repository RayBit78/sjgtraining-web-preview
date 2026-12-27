/* ENG-EMT-001 · labs/mch-08.js · Tests before connection: IR, continuity, winding ID
   Source: Syllabus Rev02 section 03.08. Simulated readings only. Not a test procedure for real equipment. */
(function () {
  'use strict';
  var INK = '#163447', SOFT = '#4c5d66', TEAL = '#0a6a80', COPPER = '#c96f33', VOLT = '#5a3a9c';
  var RED = '#b9202b', BLUE = '#1f4b9c', GOOD = '#1d6b3a', BAD = '#a61b1b', STEEL = '#aab6bc';
  var RAD = Math.PI / 180, AU = ECD.course.countries.AU; // the one supply profile, kept in shell/course.js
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
  var PHASES = ['U', 'V', 'W'], TINT = [RED, '#e8ecee', BLUE], EDGE = [RED, '#33454e', BLUE];
  // Winding resistances in ohms, null for open circuit. earthed is the winding with low resistance to frame, suspect the winding whose ohms stand out.
  var MOTORS = {
    a: { name: 'Motor A', ohms: [2.4, 2.4, 2.5], earthed: -1, suspect: -1, verdict: 'No fault shown. Check IR against current limits', fault: false },
    b: { name: 'Motor B', ohms: [3.1, 3.1, 4.6], earthed: -1, suspect: 2, verdict: 'Do not connect. W is suspect, about 48% high. Investigate', fault: true },
    c: { name: 'Motor C', ohms: [2.4, 2.4, 2.5], earthed: 1, suspect: -1, verdict: 'Do not connect. V has low IR to frame. Investigate', fault: true },
    d: { name: 'Motor D', ohms: [2.4, 2.4, null], earthed: -1, suspect: 2, verdict: 'Do not connect. W is open circuit. Investigate', fault: true }
  };
  // Terminal board: 1 2 3 are the starts U1 V1 W1. 4 5 6 are the finishes W2 U2 V2.
  var POINTS = ['1', '2', '3', '4', '5', '6', 'E', 'F'], WINDING = { 1: 0, 2: 1, 3: 2, 4: 2, 5: 0, 6: 1 };
  var TESTS = 13, SAFETY = ['Isolated, locked off, tagged out', 'Proved dead: prove, test, prove', 'Links, variable speed drive (VSD) and soft starter disconnected'];
  function spread(list) {
    var low = Math.min.apply(null, list), high = Math.max.apply(null, list);
    return { low: low, high: high, percent: (high - low) / low * 100 };
  }
  function has(done, bit) { return (done >> bit & 1) === 1; }
  function count(done) { var n = 0; for (var i = 0; i < TESTS; i++) if (has(done, i)) n++; return n; }
  // Tests by number: 0-2 winding ohms, 3-5 starts and finishes, 6-8 IR to frame, 9-11 IR between windings, 12 earth continuity.
  function measure(motor, meter, red, black, done) {
    var a = WINDING[red], b = WINDING[black], coil = a !== undefined && b !== undefined, pair = coil && a === b, body = !coil && a === undefined && b === undefined;
    var known = (done & 7) === 7, w = pair ? a : -1, names = pair ? PHASES[w] : '';
    if (red === black || POINTS.indexOf(red) < 0 || POINTS.indexOf(black) < 0) return { text: '---', bit: -1, say: 'Test held. Put the leads on two different points.' };
    if (meter === 'ohm') {
      if (body) return { text: '0.1 Ω', bit: 12, say: 'Earth terminal to frame is continuous.' };
      if (!pair) return { text: 'OL', bit: -1, say: coil ? 'Over limit. Not a pair, so nothing to record.' : 'Over limit. Use the IR test to check insulation.' };
      if (motor.ohms[w] === null) {
        return has(done, 0) && has(done, 1) ? { text: 'OL', bit: 2, say: 'The last two ends, but no path: open winding.' } : { text: 'OL', bit: -1, say: 'Over limit. Find the other pairs first.' };
      }
      return { text: motor.ohms[w].toFixed(1) + ' Ω', bit: w, say: 'A pair. This is the ' + names + ' winding.' };
    }
    if (!known) return { text: '---', bit: -1, say: 'Test held. Find all three pairs with the ohmmeter first.' };
    if (meter === 'polarity') {
      if (!pair) return { text: '---', bit: -1, say: 'Put both leads on one winding pair.' };
      if (motor.ohms[w] === null) return { text: 'None', bit: 3 + w, say: 'Open winding. Ends cannot be confirmed.' };
      return { text: Number(red) <= 3 ? '+' : '−', bit: 3 + w, say: Number(red) <= 3 ? 'Red is on the start, black is on the finish.' : 'Red is on the finish, black is on the start.' };
    }
    if (body) return { text: '---', bit: -1, say: 'IR test held. Both leads are on joined metal. Move one.' };
    if (pair && motor.ohms[w] === null) return { text: '---', bit: -1, held: true, say: 'IR held. W is open between terminals 3 and 4.' };
    if (pair) return { text: '---', bit: -1, say: 'IR test held. Both leads are on one winding. Move one.' };
    // An open winding is two separate parts. This model tests it from terminal 3 only, so one end never stands in for the other.
    var broken = [red, black].filter(function (p) { return WINDING[p] !== undefined && motor.ohms[WINDING[p]] === null; })[0], partial = broken !== undefined;
    if (partial && Number(broken) > 3) return { text: '---', bit: -1, held: true, say: 'IR held. This model tests W from terminal 3 only.' };
    if (coil) {
      var bit = 9 + ({ '01': 0, '12': 1, '02': 2 })[Math.min(a, b) + '' + Math.max(a, b)];
      var route = PHASES[Math.min(a, b)] + ' to ' + PHASES[Math.max(a, b)];
      return { text: '>500 MΩ', bit: bit, partial: partial, say: route + (partial ? ': partial, terminal 3 only. Terminal 4 not tested.' : ' insulation reading.') };
    }
    w = a === undefined ? b : a;
    if (partial) return { text: '>500 MΩ', bit: 6 + w, partial: true, say: PHASES[w] + ' to frame: partial, terminal 3 only. Terminal 4 not tested.' };
    return { text: motor.earthed === w ? '0.2 MΩ' : '>500 MΩ', bit: 6 + w, say: PHASES[w] + ' to frame' + (motor.earthed === w ? ' is low. Investigate.' : ' insulation reading.') };
  }
  function sheet(motor) {
    var ohms = motor.ohms.map(function (r) { return r === null ? 'OL, open' : r.toFixed(1) + ' Ω'; }), open = motor.ohms.indexOf(null) >= 0;
    var rows = [0, 1, 2].map(function (i) { return [motor.ohms[i] === null ? 'W, terminals 3–4' : PHASES[i] + '1–' + PHASES[i] + '2 winding', ohms[i], motor.suspect !== i]; });
    rows.push(['Starts and finishes', open ? 'W not confirmed' : 'Confirmed', !open]);
    [0, 1, 2].forEach(function (i) { rows.push([PHASES[i] + ' to frame, IR', motor.earthed === i ? '0.2 MΩ' : motor.ohms[i] === null ? '>500 MΩ, partial' : '>500 MΩ', motor.ohms[i] === null ? null : motor.earthed !== i]); });
    ['U to V, IR', 'V to W, IR', 'W to U, IR'].forEach(function (name) { var part = open && name.indexOf('W') >= 0; rows.push([name, part ? '>500 MΩ, partial' : '>500 MΩ', part ? null : true]); });
    rows.push(['Earth to frame', '0.1 Ω', true]);
    rows.push(['Decision', motor.fault ? 'Do not connect' : 'Check limits', motor.fault ? false : null]);
    return rows;
  }
  /* The interlock. safe, done, charged and doneFor are plain settings, so a whiteboard preset or a saved comment can write them.
     interlock holds the same progress and only the actions in this file write it. The stricter of the two always wins: nothing
     outside can confirm a safety step, record a reading or discharge a winding. Setting everything back to the start still works.
     A preset must never set interlock. A saved comment opens at the safety steps unless the review code keeps interlock as well. */
  function sealOf(unit, safe, done, charged) { return [unit, safe, done, charged].join('.'); }
  function progress(unit, safe, done, charged) {
    return { doneFor: unit, safe: safe, done: done, charged: charged, interlock: sealOf(unit, safe, done, charged) };
  }
  // Drop any reading that could not have been taken yet. The ends and insulation tests need all three pairs first,
  // and the open winding on Motor D is only found once the other two pairs are known.
  function possible(motor, done) {
    done &= (1 << TESTS) - 1;
    if (motor.ohms[2] === null && (done & 3) !== 3) done &= ~4;
    return (done & 7) === 7 ? done : done & (7 | 1 << 12);
  }
  function held(s) {
    var m = /^([a-d])\.([0-3])\.(\d{1,4})\.([01])$/.exec(s.interlock), unit = Object.hasOwn(MOTORS, s.unit) ? s.unit : 'a';
    var mine = m ? { unit: m[1], safe: Number(m[2]), done: Number(m[3]), charged: m[4] === '1' } : { unit: '', safe: 0, done: 0, charged: false };
    var charged = mine.charged || s.charged === 1;
    // A charged motor stays on the bench until it is discharged, whichever motor is asked for.
    if (charged) unit = mine.charged ? mine.unit : Object.hasOwn(MOTORS, s.doneFor) ? s.doneFor : unit;
    var same = mine.unit === unit && s.doneFor === unit, safe = same ? Math.max(0, Math.min(mine.safe, Math.floor(Number(s.safe)) || 0)) : 0;
    return { unit: unit, same: same, charged: charged, safe: safe, done: safe >= 3 ? possible(MOTORS[unit], mine.done & s.done) : 0 };
  }
  function model(s) {
    var lock = held(s), unit = lock.unit, motor = MOTORS[unit], done = lock.done, safe = lock.safe;
    var charged = lock.charged, ready = safe >= 3, rows = sheet(motor);
    // No reading of any kind until all three safety steps are confirmed. A charged winding keeps only the reading that charged it.
    var reading = ready ? measure(motor, s.meter, s.red, s.black, done) : { text: '---', bit: -1, say: charged ? 'Test held.' : 'Confirm the safety steps first.' };
    if (ready && charged && (s.meter !== 'ir' || !has(done, reading.bit))) reading = { text: '---', bit: -1, say: 'Test held.' };
    // Only the three insulation tests involving the broken winding are partial.
    var partials = motor.ohms[2] === null ? count(done & ((1 << 8) | (1 << 10) | (1 << 11))) : 0;
    var kept = reading.bit >= 0 && has(done, reading.bit), live = s.meter !== 'ir' || charged || kept || reading.bit < 0;
    // At rest the sheet is complete. Playing or stepping fills it one line per 30 degree step, with the decision showing before the wrap.
    return {
      unit: unit, same: lock.same, motor: motor, done: done, safe: safe, ready: ready, charged: charged, reading: reading, total: count(done), partials: partials, finished: count(done) === TESTS,
      shown: s.phase < 0.001 ? rows.length : Math.min(rows.length, Math.floor(s.phase * 13 / 360 + 1e-6)), rows: rows, live: live, kept: kept,
      own: spread([s.ru, s.rv, s.rw])
    };
  }
  // Every lead, meter and motor action checks the interlock itself. Hiding the button is not the safeguard.
  function locked(d) { return !d.ready || d.charged; }
  function fresh(id) { return Object.assign({ unit: id, meter: 'ohm', red: '1', black: '2', next: 'red' }, progress(id, 0, 0, 0)); }
  function confirm(s, d) {
    if (d.charged || d.ready) return {};
    return Object.assign(d.same ? {} : fresh(d.unit), progress(d.unit, d.safe + 1, 0, 0));
  }
  function nextMotor(s, d) {
    if (d.charged || d.ready && !d.finished) return {};
    var ids = ['a', 'b', 'c', 'd'];
    return fresh(ids[(ids.indexOf(d.unit) + 1) % 4]);
  }
  function discharge(s, d) { return d.charged ? progress(d.unit, d.safe, d.done, 0) : {}; }
  function nextTest(s, d) {
    if (locked(d)) return {};
    for (var i = 0; i < TESTS && has(d.done, i); i++);
    var plan = [['ohm', '1', '5'], ['ohm', '2', '6'], ['ohm', '3', '4'], ['polarity', '1', '5'], ['polarity', '2', '6'], ['polarity', '3', '4'],
      ['ir', '1', 'F'], ['ir', '2', 'F'], ['ir', '3', 'F'], ['ir', '1', '2'], ['ir', '2', '3'], ['ir', '3', '1'], ['ohm', 'E', 'F']][i];
    return plan ? { meter: plan[0], red: plan[1], black: plan[2], next: 'red' } : {};
  }
  function shift(s, d, lead) {
    if (locked(d)) return {};
    var other = lead === 'red' ? s.black : s.red, i = POINTS.indexOf(s[lead]), patch = {};
    do i = (i + 1) % POINTS.length; while (POINTS[i] === other);
    patch[lead] = POINTS[i];
    return patch;
  }
  function record(s, d) {
    if (locked(d) || d.reading.bit < 0) return {};
    return progress(d.unit, d.safe, d.done | 1 << d.reading.bit, s.meter === 'ir' ? 1 : 0);
  }
  function notice(s, d) {
    if (d.charged) return d.reading.say + ' Windings charged. Discharge now.';
    if (d.finished) return (d.reading.held ? (WINDING[s.red] === WINDING[s.black] ? d.reading.say + ' ' : 'IR held. Terminal 3 only. ') :
      d.reading.partial ? 'Partial IR from terminal 3. ' : '') + d.motor.verdict + '.';
    if (!d.live) return 'Leads placed. Keep off thermistors. Test and record applies the IR test.';
    return d.reading.say + (d.kept ? ' Recorded.' : '');
  }
  function pointName(d, p) {
    if (p === 'E') return 'Earth';
    if (p === 'F') return 'Frame';
    var w = WINDING[p];
    if (has(d.done, 3 + w) && d.motor.ohms[w] !== null) return PHASES[w] + (Number(p) <= 3 ? '1' : '2');
    return has(d.done, w) ? PHASES[w] + ' (' + p + ')' : p;
  }

  /* ---------- 2D: windings and the test sheet ---------- */
  function draw2(c, w, h, s, d, g) {
    var write = writer(c, w), wide = w >= 560, ww = wide ? w * 0.4 : w, wh = wide ? h : h * 0.3;
    write(d.motor.name + ', links off', wide ? ww / 2 : 8, 12, { align: wide ? 'center' : 'left', size: 13, bold: true });
    var top = wide ? 62 : 40, bottom = wh - (wide ? 62 : 16);
    PHASES.forEach(function (name, i) {
      var x = ww * (i + 0.5) / 3, seen = d.shown > i, open = d.motor.ohms[i] === null, colour = seen ? TINT[i] : '#b4bfc4', edge = seen ? EDGE[i] : '#87949a';
      var loops = 4, thick = wide ? 4 : 2.4, tall = bottom - top, r = Math.min(ww * 0.045, tall / 9), points = [[x, top]];
      for (var t = 0; t <= 60; t++) points.push([x + r * 1.7 * Math.sin(t / 60 * loops * 2 * Math.PI), top + tall * (0.16 + 0.68 * t / 60)]);
      points.push([x, bottom]);
      if (open && seen) { trace(c, points.slice(0, 27), colour, thick, edge); trace(c, points.slice(37), colour, thick, edge); } else trace(c, points, colour, thick, edge);
      [top, bottom].forEach(function (y) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fillStyle = COPPER; c.fill(); c.strokeStyle = '#6d2f0c'; c.lineWidth = 1; c.stroke(); });
      write(seen ? open ? 'W (3)' : name + '1' : '?', x + 9, top - 3, { align: 'left', size: 13, bold: true });
      write(seen ? open ? 'W (4)' : name + '2' : '?', x + 9, bottom + 3, { align: 'left', size: 13, bold: true });
      if (d.motor.earthed === i && d.shown > 4 + i) {
        var from = x + r * 1.9, y2 = (top + bottom) / 2;
        g.line(from, y2, from + 16, y2, BAD, 3);
        write('to frame', wide ? from : from + 20, wide ? y2 - 11 : y2, { align: 'left', size: 12, colour: BAD, bold: true });
      }
      if (open && seen) write('open', wide ? x - 15 : x + r * 2 + 4, (top + bottom) / 2, { align: 'left', size: 12, colour: BAD, bold: true });
    });
    if (wide) write(d.shown === 12 ? d.motor.verdict : d.shown < 3 ? 'Colours appear as pairs are found' : 'Pairs checked. Keep testing', ww / 2, h - 18, { size: 12, colour: d.motor.fault && d.shown === 12 ? BAD : SOFT, max: ww - 10 });
    var x0 = wide ? ww + 4 : 4, y0 = wide ? 8 : wh + 6, sw = w - x0 - 6, sh = h - y0 - 6, line = sh / 13, size = clamp(line * 0.75, 11, 15);
    panel(c, x0, y0, sw, sh);
    c.fillStyle = '#e6eef1'; c.fillRect(x0 + 1, y0 + 1, sw - 2, line - 1);
    write('Test sheet', x0 + 8, y0 + line / 2, { align: 'left', size: size, bold: true, plain: true });
    write(d.shown + ' of 12', x0 + sw - 8, y0 + line / 2, { align: 'right', size: size, bold: true, plain: true });
    d.rows.forEach(function (row, i) {
      var y = y0 + line * (i + 1.5), on = i < d.shown;
      if (i === d.shown - 1 && s.phase > 0) { c.fillStyle = '#fff3cf'; c.fillRect(x0 + 1, y - line / 2, sw - 2, line); }
      g.line(x0, y - line / 2, x0 + sw, y - line / 2, '#dde4e7', 1);
      write(row[0], x0 + 8, y, { align: 'left', size: size, bold: i === 11, plain: true, max: sw * 0.55 });
      write(on ? row[1] : '—', x0 + sw - 8, y, { align: 'right', size: size, bold: true, plain: true, colour: !on ? SOFT : row[2] === null ? INK : row[2] ? GOOD : BAD, max: sw * 0.42 });
    });
  }

  /* ---------- 3D: motor, terminal box and test leads ---------- */
  var SPOT = { 1: [-1.25, 0.28, 0.6], 2: [-0.25, 0.28, 0.6], 3: [0.75, 0.28, 0.6], 4: [-1.25, 0.28, -0.6], 5: [-0.25, 0.28, -0.6], 6: [0.75, 0.28, -0.6], E: [1.6, 0.18, 0], F: [-2.6, -0.12, 0.1] };
  var spots = []; // where the last drawing put each test point, as shares of the canvas, so a tap can find it
  function draw3(c, w, h, s, d, g) {
    var write = writer(c, w), mx = w < 480 ? 62 : 110, tx = mx * 2 + 2, room = w - tx - 10;
    // Size the panel before drawing the motor. Leave a full row between the
    // last notice baseline and the count, including on the narrowest display.
    var rows = d.ready ? wrapNotice(c, d.charged ? d.reading.say : notice(s, d), room) : [];
    if (d.charged) rows = ['Windings charged.', 'Discharge now.'].concat(rows);
    var low = Math.max(clamp(h * 0.35, 112, 132), 62 + 15 * (rows.length - 1));
    var vh = h - low, k = Math.min(w / 7.4, vh / 5.2);
    var v = solid(w / 2, vh / 2 - k * 0.3, k, s.angle - 14, 54), i;
    c.save();
    c.beginPath(); c.rect(0, 0, w, vh); c.clip(); // the picture never runs under the meter or its words
    // Motor body first. The terminal box always sits above it.
    v.rod([-2.9, -1.95, 0], [2.7, -1.95, 0], 1.6, '#6f95a3', 26);
    v.rod([2.7, -1.95, 0], [3.4, -1.95, 0], 0.26, '#9aa7ad', 12);
    for (i = -2; i <= 2; i++) v.box([i * 1.1, -1.95, 1.62], [0.05, 0.75, 0.1], '#5b7f8d');
    v.paint(c);
    v.rod([-2.6, -0.4, 0.1], [-2.6, -0.14, 0.1], 0.14, '#d7b46a', 10);
    v.paint(c);
    v.face([[-1.95, -0.2, -1.2], [1.95, -0.2, -1.2], [1.95, -0.2, 1.2], [-1.95, -0.2, 1.2]], [0, 1, 0], '#dfe6e8', -5);
    v.box([0, 0, -1.25], [2, 0.25, 0.05], '#53717d');
    v.box([-1.97, 0, 0], [0.05, 0.25, 1.2], '#53717d');
    v.box([1.97, 0, 0], [0.05, 0.25, 1.2], '#53717d');
    v.box([0, 0, 1.25], [2, 0.25, 0.05], '#53717d');
    v.box([-0.25, -0.1, 0], [1.42, 0.08, 0.98], '#3d4a50');
    v.paint(c); // the box and board go down first, so the far terminals keep their colours
    POINTS.slice(0, 6).forEach(function (p) {
      var q = SPOT[p], phase = WINDING[p], found = has(d.done, phase);
      v.rod([q[0], -0.02, q[2]], [q[0], 0.08, q[2]], 0.26, found ? TINT[phase] : '#b4bfc4', 6, 0.1);
      v.rod([q[0], 0.08, q[2]], [q[0], 0.28, q[2]], 0.12, '#d7a04a', 10, 0.2);
    });
    v.rod([1.6, -0.2, 0], [1.6, 0.18, 0], 0.16, '#3c9a4c', 10, 0.1);
    if (!d.ready) v.box([-0.25, 0.2, -0.6], [1.25, 0.04, 0.13], '#c8963e', null, 0.4); // star links across W2, U2 and V2
    v.paint(c);
    spots = POINTS.map(function (p) { var q = v.at(SPOT[p]); return [p, q[0], q[1], w, h]; });
    function names() { // drawn after the leads, so a probe never hides a name
      var up = Math.max(14, k * 0.36), used = [];
      function clash(x, y, wide) { // how much this place runs into names already down, or off the picture
        return used.reduce(function (t, u) { return t + Math.max(0, (u[2] + wide) / 2 + 2 - Math.abs(u[0] - x)) * Math.max(0, 14 - Math.abs(u[1] - y)); }, 0) +
          100 * (Math.max(0, 9 - y) + Math.max(0, y + 9 - vh) + Math.max(0, wide / 2 + 4 - x) + Math.max(0, x + wide / 2 + 4 - w));
      }
      POINTS.forEach(function (p) {
        var q = v.at(SPOT[p]), body = p === 'E' || p === 'F', wide = body ? 38 : 24, spot = [q[0], q[1] - up];
        if (body) { // Earth and Frame take the first clear side
          var sides = [[q[0], q[1] - up], [q[0], q[1] + up], [q[0] - 32, q[1]], [q[0] + 32, q[1]]];
          if (p === 'F') sides.push(sides.shift());
          spot = sides.reduce(function (a, b) { return clash(b[0], b[1], wide) < clash(a[0], a[1], wide) ? b : a; });
        }
        used.push([spot[0], spot[1], wide]);
        write(pointName(d, p), spot[0], spot[1], { size: body ? 12 : 13, bold: true });
      });
      c.restore();
    }
    var py = vh + 2, ph = low - 6;
    if (!d.ready) {
      names();
      panel(c, 4, py, w - 8, ph);
      write(d.charged ? 'Windings charged. Discharge now' : 'Before any resistance test', 12, py + ph * 0.14, { align: 'left', size: 13, bold: true, plain: true, colour: d.charged ? BAD : INK });
      SAFETY.forEach(function (text, n) {
        var y = py + ph * (0.38 + 0.24 * n), ok = d.safe > n;
        c.beginPath(); c.arc(20, y, 8, 0, 7); c.fillStyle = ok ? GOOD : '#ffffff'; c.fill(); c.strokeStyle = ok ? GOOD : '#7a888e'; c.lineWidth = 1.5; c.stroke();
        if (ok) { g.line(16, y, 19, y + 3.5, '#ffffff', 2); g.line(19, y + 3.5, 24.5, y - 3.5, '#ffffff', 2); }
        // Keep the full name and the action clear of the tick and the panel edge.
        var rows = n === 2 && w < 560 ? ['Links, variable speed drive (VSD)', 'and soft starter disconnected'] : [text];
        rows.forEach(function (label, i) {
          write(label, 34, y + (i - (rows.length - 1) / 2) * 14,
            { align: 'left', size: rows.length > 1 ? 12 : 13, plain: true, max: w - 46 });
        });
      });
      return;
    }
    // Leads run from the meter to the chosen points.
    var jack = [[mx - 22, vh], [mx + 22, vh]], bob = Math.sin(s.phase * RAD) * 2;
    [['black', '#20282c', 1], ['red', '#c8202c', 0]].forEach(function (lead) {
      var q = v.at(SPOT[s[lead[0]]]), j = jack[lead[2]], tip = [q[0] + 12, q[1] - 6];
      [['#ffffff', 6], [lead[1], 3.6]].forEach(function (pass) {
        c.beginPath(); c.moveTo(j[0], j[1]);
        c.bezierCurveTo(j[0], j[1] - 40, tip[0] + 34, tip[1] + 46 + bob, tip[0] + 9, tip[1] - 14);
        c.strokeStyle = pass[0]; c.lineWidth = pass[1]; c.stroke();
      });
      g.line(tip[0] + 9, tip[1] - 14, q[0] + 2, q[1] - 3, lead[1], 6);
      g.line(q[0] + 2, q[1] - 3, q[0], q[1], '#d7dde0', 3);
      if (s.next === lead[0] && !d.charged) { c.beginPath(); c.arc(q[0], q[1], 10 + bob, 0, 7); c.strokeStyle = lead[1]; c.lineWidth = 2; c.stroke(); }
    });
    names();
    panel(c, 4, py, w - 8, ph);
    c.fillStyle = '#e8b530'; c.strokeStyle = '#7d5c08'; c.lineWidth = 1.5; c.beginPath(); c.rect(6, py, mx * 2 - 12, ph); c.fill(); c.stroke();
    c.fillStyle = '#1c2a30'; c.fillRect(14, py + 14, mx * 2 - 28, ph * 0.42);
    write(d.live ? d.reading.text : 'READY', mx, py + 14 + ph * 0.21, { size: w < 480 ? 19 : 26, bold: true, colour: '#c8f5d0', plain: true, max: mx * 2 - 36 });
    write({ ohm: 'Ohmmeter', ir: 'IR, 500 V DC max', polarity: 'Start / finish' }[s.meter], mx, py + ph * 0.8, { size: 12, bold: true, plain: true, max: mx * 2 - 22 });
    write('Red ' + pointName(d, s.red) + ', black ' + pointName(d, s.black), tx, py + 12, { align: 'left', size: 12, bold: true, plain: true, max: room });
    rows.forEach(function (text, i) {
      write(text, tx, py + 29 + i * 15, { align: 'left', size: 12, max: room, plain: true,
        bold: d.charged && i < 2, colour: d.charged || d.finished && d.motor.fault ? BAD : INK });
    });
    write(d.total + ' of ' + TESTS + (d.partials ? ', ' + d.partials + ' partial' : ' recorded'), tx, py + ph - 10, { align: 'left', max: room, size: 12, colour: d.partials ? INK : TEAL, bold: true, plain: true });
  }
  function wrapNotice(c, text, room) {
    c.font = '600 12px system-ui, -apple-system, "Segoe UI", sans-serif';
    var row = '', rows = [];
    text.split(' ').forEach(function (word) {
      if (row && c.measureText(row + ' ' + word).width > room) { rows.push(row); row = word; } else row = row ? row + ' ' + word : word;
    });
    rows.push(row);
    return rows;
  }
  function tap(x, y, s, d) {
    if (locked(d) || !spots.length) return {};
    function far(p) { return Math.hypot(p[1] - x * p[3], p[2] - y * p[4]); }
    var best = spots.slice().sort(function (a, b) { return far(a) - far(b); })[0];
    if (far(best) > 30) return {}; // a tap has to land on a terminal, in screen pixels
    return place(best[0], s, d);
  }
  // Put the ringed lead on one test point. The drawn view and the live rig both come through here, so both meet the interlock.
  function place(point, s, d) {
    if (locked(d) || POINTS.indexOf(point) < 0) return {};
    var lead = s.next === 'black' ? 'black' : 'red', other = lead === 'red' ? 'black' : 'red', patch = { next: other };
    if (point === s[other]) patch[other] = s[lead]; // the leads swap places, never share a point
    patch[lead] = point;
    return patch;
  }

  /* ---------- words ---------- */
  var METER = { ohm: 'Ohmmeter', ir: 'IR, maximum 500 V DC', polarity: 'Start and finish check' };
  function readTeach(s, d) {
    var ohms = d.motor.ohms.map(function (r, i) { return d.shown > i ? (r === null ? 'OL' : r.toFixed(1) + ' Ω') : 'Not taken'; });
    return [['U1–U2', ohms[0]], ['V1–V2', ohms[1]], [d.motor.ohms[2] === null ? 'W, terminals 3–4' : 'W1–W2', ohms[2]], ['IR to frame', d.shown > 6 ? (d.motor.ohms[2] === null ? 'U and V >500 MΩ. W >500 MΩ, partial: terminal 3 only' : d.motor.earthed < 0 ? 'All >500 MΩ' : 'V is 0.2 MΩ') : 'Not complete'], ['Decision', d.shown === 12 ? d.rows[11][1] : 'Keep testing']]
      .concat(d.charged ? [['Windings on 3D motor', 'Charged. Discharge first']] : []);
  }
  function readRig(s, d) {
    if (!d.ready) return [['Motor', d.motor.name], ['Safety steps', d.safe + ' of 3'], ['Next', d.charged ? 'Discharge windings' : SAFETY[d.safe]]];
    return [['Meter', METER[s.meter]], ['Red lead', pointName(d, s.red)], ['Black lead', pointName(d, s.black)], ['Reading', !d.live ? 'Not applied yet' : d.reading.text === '---' ? 'None' : d.reading.text + (d.reading.partial ? ', partial: terminal 3 only' : '')], ['Recorded', d.total + ' of ' + TESTS + (d.partials ? ', ' + d.partials + ' partial' : '')], ['Decision', d.charged ? 'Discharge windings' : d.finished ? (d.motor.fault ? 'Do not connect' : 'Check against limits') : 'Keep testing']];
  }
  function sayTeach(s, d) {
    return d.motor.name + ' test sheet with ' + d.shown + ' of 12 lines filled. ' + (d.shown ? d.rows.slice(0, d.shown).map(function (r) { return r[0] + ': ' + r[1]; }).join('. ') + '.' : 'The motor is isolated and proved dead. No readings yet.') + (d.shown > 6 && d.motor.ohms[2] === null ? ' Partial means the open W winding was tested from terminal 3 only. Terminal 4 is not tested.' : '') + (d.shown === 12 ? ' ' + d.motor.verdict + '.' : '') +
      (d.charged ? ' The windings on the 3D motor are charged. Discharge them before changing motor.' : '');
  }
  function sayRig(s, d) {
    if (!d.ready) return d.motor.name + ' terminal box. ' + d.safe + ' of 3 safety steps confirmed. ' + (d.charged ? 'Windings charged. Discharge now.' : 'Next: ' + SAFETY[d.safe] + '.');
    return d.motor.name + ' terminal box with links removed. ' + METER[s.meter] + ', red lead on ' + pointName(d, s.red) + ', black lead on ' + pointName(d, s.black) + '. ' +
      (d.live && d.reading.text !== '---' ? 'Reading ' + d.reading.text + (d.reading.partial ? ', partial' : '') + '. ' : 'No reading. ') + notice(s, d) + ' ' + d.total + ' of ' + TESTS + ' readings recorded' + (d.partials ? ', including ' + d.partials + ' partial' : '') + '.';
  }
  function testing(s) { var d = model(s); return d.ready && !d.charged; }

  ECD.lab({
    id: 'mch-08',
    outcome: 'The apprentice can carry out insulation resistance, continuity and winding resistance tests on an isolated motor, identify winding pairs and ends, and decide whether it is safe to connect.',
    term: 'IR (insulation resistance) shows how well the insulation keeps the windings apart from each other and from the frame. It is read in megohms (MΩ).',
    topic: 'simulated motor tests before connection, for practice only',
    mapping: 'UEEEL0024 Element 1 PC 1.5; Element 2 PC 2.3 and 2.5; PE insulation resistance, continuity and winding identification tests before connection.',
    notes: [
      { title: 'Safety comes first', body: ['Isolate, lock off and tag out. Then prove, test, prove. On site, use the current AS/NZS 4836:2023 and the site procedure. Only trained and authorised people test real equipment. This simulation does not show that any work meets a standard.', 'Never use an IR tester on thermistors. Disconnect variable speed drives (VSDs) and soft starters before IR testing. The 500 V DC maximum used here is manufacturer guidance. Discharge the windings after every IR test.'] },
      { title: 'What each test tells you', body: ['Continuity finds the two ends of each winding. Winding resistance lets you compare the three windings.', 'IR checks each winding to the frame, then winding to winding. The earth continuity test checks the path between the earth terminal and the motor frame.', 'Finding a pair is only half the job. The start and finish of each winding must also be identified, because one reversed winding upsets the motor field.'] },
      { title: 'Make a decision', body: ['Compare the readings with each other, the nameplate, the manufacturer data and the current AS/NZS 3000. The example IR reading of more than 500 MΩ is not a minimum limit. This lesson does not give a pass limit.', 'IEC requirements are a separate check for international work. Do not mix the two sets of rules.', 'If a reading does not make sense, do not connect the motor. Record it and report it. One high resistance reading marks a winding as suspect. It does not tell you the cause.'] },
      { title: 'On the job: replacement pump motor', body: ['A new motor can be damaged in transport or storage. IR, continuity, winding ID and earth continuity are checked and recorded before it is connected.'] },
      { title: 'About this model', body: ['All four motors and their readings are made up for practice. A low-resistance winding test on a real motor may need lead-resistance correction and a suitable instrument. The start and finish check is simplified to a plus or minus sign. The safety steps, test holds and discharge step are simulated too.', 'On Motor D, the W winding is open, so its two ends are separate. This model tests W insulation from terminal 3 only and marks it partial. Terminal 4 is not tested. One end does not prove the other.'] },
      { title: 'Supply and standards', body: [AU.note, AU.standard, AU.otherStandard, 'That is the supply the motor will connect to later. No supply is connected during these tests. The 500 V DC maximum is the IR tester setting, not a supply voltage.'] }
    ],
    state: { unit: 'a', doneFor: 'a', safe: 0, done: 0, charged: 0, meter: 'ohm', red: '1', black: '2', next: 'red', interlock: sealOf('a', 0, 0, 0), ru: 2.4, rv: 2.4, rw: 2.5 },
    controls: [
      { key: 'unit', label: 'Motor to test', options: [['a', 'Motor A'], ['b', 'Motor B'], ['c', 'Motor C'], ['d', 'Motor D']], parts: ['teach'], show: function (s) { return !model(s).charged; } },
      { label: 'Next motor', action: nextMotor, parts: ['rig'], show: function (s) { var d = model(s); return !d.charged && (!d.ready || d.finished); } },
      { label: 'Confirm next safety step', action: confirm, parts: ['rig'], show: function (s) { var d = model(s); return !d.ready && !d.charged; } },
      { key: 'meter', label: 'Meter', options: [['ohm', 'Ohms'], ['polarity', 'Start / finish'], ['ir', 'IR']], parts: ['rig'], show: testing },
      { label: 'Move red lead', action: function (s, d) { return shift(s, d, 'red'); }, parts: ['rig'], show: testing },
      { label: 'Move black lead', action: function (s, d) { return shift(s, d, 'black'); }, parts: ['rig'], show: testing },
      { label: 'Set up next test', action: nextTest, parts: ['rig'], show: function (s) { return testing(s) && !model(s).finished; } },
      { label: 'Test and record', action: record, parts: ['rig'], show: testing },
      { label: 'Discharge windings', action: discharge, parts: ['teach', 'rig'], show: function (s) { return model(s).charged; } },
      { key: 'ru', label: 'U1–U2', min: 1, max: 6, step: 0.1, unit: 'Ω', parts: ['calc'] },
      { key: 'rv', label: 'V1–V2', min: 1, max: 6, step: 0.1, unit: 'Ω', parts: ['calc'] },
      { key: 'rw', label: 'W1–W2', min: 1, max: 6, step: 0.1, unit: 'Ω', parts: ['calc'] }
    ],
    model: model, speed: 24, step: 30,
    teach: {
      lead: 'The motor is isolated, locked off, tagged out and proved dead, with its links removed. Fill in the test sheet one reading at a time.',
      caption: 'Each winding takes its colour when its pair is found. Green readings show no fault in this example. Red readings need investigation. Dark readings are partial or still need checking.',
      hint: 'Press Play or Step to fill in the sheet. Then compare Motors A, B, C and D.',
      draw: draw2, read: readTeach, describe: sayTeach
    },
    rig: {
      title: 'Test the motor terminals',
      lead: 'Confirm the three safety steps. Then place the leads, find the pairs, check the ends and record the insulation readings.',
      caption: 'Terminals start with numbers only. Names appear as you prove them. This is a simulation, not permission to test a real motor.',
      hint: 'Tap a terminal to place the ringed lead. The other lead goes next. The Move buttons do the same job.',
      // The live rig places a lead with the 'terminal' action, value one of POINTS. It has no way to confirm, record or discharge.
      studio: { make: 'createTesting', actions: { terminal: place } },
      draw: draw3, read: readRig, describe: sayRig, tap: tap
    },
    calc: {
      title: 'Compare the winding readings',
      intro: 'A six-terminal motor is isolated and its links are disconnected. The pairs read U1–U2 = 2.4 Ω, V1–V2 = 2.4 Ω and W1–W2 = 2.5 Ω. Each winding to frame reads more than 500 MΩ.',
      basis: 'Illustrative example only. The 4% spread is a comparison, not a pass limit. The IR figure is an example reading, not a minimum. Check current AS/NZS 3000 and manufacturer data. Treat IEC requirements separately.',
      steps: [
        { title: 'Find the pairs', math: 'U1–U2 = 2.4 Ω, V1–V2 = 2.4 Ω, W1–W2 = 2.5 Ω', say: 'Only the two ends of the same winding show continuity.' },
        { title: 'Find the difference', math: '2.5 − 2.4 = 0.1 Ω', say: 'Take the lowest reading from the highest.' },
        { title: 'Turn it into a percentage', math: '0.1 ÷ 2.4 × 100 = 4.2%, about 4%', say: 'The windings are balanced within about 4%.', answer: true },
        { title: 'Look at the insulation', math: 'Each winding to frame > 500 MΩ, at 500 V DC maximum', say: 'Also test winding to winding. Compare every result with current limits before deciding.' }
      ],
      sum: function (s, d) {
        var o = d.own;
        return '(' + o.high.toFixed(1) + ' − ' + o.low.toFixed(1) + ') ÷ ' + o.low.toFixed(1) + ' × 100 = ' + o.percent.toFixed(1) + '%.';
      },
      status: function (s, d) { return 'The highest winding reading is ' + d.own.percent.toFixed(1) + '% above the lowest. This is a comparison, not a pass or fail limit.'; }
    },
    check: [
      { prompt: 'Why remove the terminal links before identifying windings?', options: [['a', 'So each winding can be tested on its own and its two ends identified'], ['b', 'So the motor can run while it is tested'], ['c', 'So the IR tester can use a higher voltage']], answer: 'a',
        right: 'Correct. Each winding can be tested on its own and its pair of ends, start and finish, identified.',
        wrong: { b: 'The motor must stay isolated. The links come off so each winding can be tested on its own and its pair of ends, start and finish, identified.', c: 'The links do not change the test voltage limit. They come off so each winding can be tested on its own and its pair of ends, start and finish, identified.' } },
      { prompt: 'What must be confirmed before any resistance test?', options: [['a', 'The motor has cooled and the starter is switched off'], ['b', 'The motor is isolated, locked off and tagged out, and proved dead by prove, test, prove'], ['c', 'The motor has been disconnected from its load']], answer: 'b',
        right: 'Correct. The motor is isolated, locked off and tagged out, and proved dead (prove, test, prove).',
        wrong: { a: 'Switching off a starter is not isolation. The motor must be isolated, locked off and tagged out, and proved dead (prove, test, prove).', c: 'Uncoupling the load does not remove the supply. The motor must be isolated, locked off and tagged out, and proved dead (prove, test, prove).' } },
      { prompt: 'The windings read 3.1 Ω, 3.1 Ω and 4.6 Ω. What does this suggest?', options: [['a', 'The 4.6 Ω winding is about 4% higher, so the windings are balanced'], ['b', 'The 4.6 Ω winding is about 48% higher, but it has continuity, so connect the motor'], ['c', 'The 4.6 Ω winding is about 48% higher and may have a fault, so investigate before connecting']], answer: 'c',
        right: 'Correct. (4.6 − 3.1) ÷ 3.1 × 100 is about 48%. The 4.6 Ω winding is suspect and may have a fault, such as a poor connection. A high reading alone does not prove shorted turns, which usually lower the resistance. Investigate before connecting.',
        wrong: { a: '(4.6 − 3.1) ÷ 3.1 × 100 is about 48%, not 4%. The 4.6 Ω winding is suspect. Investigate before connecting.', b: 'The 48% is right, but continuity alone does not clear the motor. A reading that far from the others makes the winding suspect. Investigate before connecting.' } }
    ]
  });
})();
