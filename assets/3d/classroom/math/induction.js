/* ENG-EMT-001 · math/induction.js
   LESSON-EM-02 calculation and movement state. No DOM. The pictures, readouts, worked calc and
   marking all use emf() below, and the graphs are built from the movement that was really shown.

   Axes as in model.js: x right, y up, z towards the viewer. Flux is positive when it runs to the right.
   e = -N × change in flux ÷ time. Positive e drives current whose own field runs to the right.
   magnet: moves in from the left, north end first. place 0 = right out, 1 = fully in.
   coil:   turns on an upright shaft between a north pole (left) and a south pole (right).
           place is in quarter turns, anticlockwise seen from above. 0 = facing the poles, most flux. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};
  var M = ECD.model;

  var LIMITS = {
    turns: { min: 50, max: 300, step: 50 },
    flux: { min: 0.001, max: 0.02, step: 0.001 },
    time: { min: 0.01, max: 0.05, step: 0.005 }
  };
  var SCALE = 0.02;       // slow motion: one second on screen is this many seconds in the lesson
  var STEPS = 3;          // steps in one full push, or in one quarter turn (30 degrees each)
  var SLICES = 18;        // graph points in one quarter turn, or one full push, of a finished move (5 degrees each)
  var SHOWN = 0.05;       // volts. Anything smaller reads as 0 V, so no picture or words may claim more
  var REST = 0.004;       // flat piece added to the graph after a stop
  var KEEP = 0.24;        // seconds of graph kept
  var FASTEST = 1 / LIMITS.time.min;

  /* ---------- calculation ---------- */
  // Signed average over the time given. Over one short frame it is the voltage at that moment.
  function emf(turns, change, time) { return time > 0 && change ? -turns * change / time : 0; }
  function size(turns, change, time) { return Math.abs(emf(turns, change, time)); }

  function plain(n, places) { return String(Number(n.toFixed(places === undefined ? 4 : places))); }
  function sum(turns, change, time) {
    var e = size(turns, change, time), text = plain(e, 2);
    return turns + ' × ' + plain(change) + ' ÷ ' + plain(time) + (Math.abs(Number(text) - e) > 1e-9 ? ' ≈ ' : ' = ') + text + ' V';
  }
  function sizeText(v) { return Math.abs(v) < SHOWN ? '0 V' : (Math.round(Math.abs(v) * 10 + 1e-6) / 10).toFixed(1) + ' V'; }
  function signedText(v) { return Math.abs(v) < SHOWN ? '0 V' : (v < 0 ? '−' : '+') + sizeText(v); }

  // Share of the full flux that links the coil. Illustrative for the magnet, exact for the turning coil.
  function share(kind, place) {
    var f = kind === 'magnet' ? (1 - Math.cos(Math.PI * place)) / 2 : Math.cos(Math.PI / 2 * place);
    return Math.abs(f) < 1e-12 ? 0 : f;
  }
  // Highest voltage at a steady speed. Both pictures follow the same sine shape.
  function peak(s) { return size(s.turns, s.flux, s.time) * Math.PI / 2; }

  // Meter and graph limit: covers the most turns at the fastest setting. Only the flux slider can change
  // it, so more turns or a faster move always looks bigger.
  function range(s) {
    var top = size(LIMITS.turns.max, s.flux, LIMITS.time.min) * Math.PI / 2, ten = Math.pow(10, Math.floor(Math.log10(top)));
    return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(function (n) { return n * ten >= top; }) * ten;
  }

  /* ---------- movement ----------
     A track holds one picture's place and its graph. Points are [time, share of flux, rate].
     rate = turns at that moment × change of share per second, so a later turn setting never rewrites the graph.
     Every function takes a track and returns a new one. */
  function track(kind, place, way) {
    var f = share(kind, place);
    return { kind: kind, turns: 0, closed: true, place: place, f: f, t: 0, rate: 0, move: 0, way: way || 1, hold: 0, goal: null, part: null, average: null, stepRate: null, stepLegs: [], stepClosed: false, points: [[0, f, 0]] };
  }
  function copy(k) { return Object.assign({}, k, { points: k.points.filter(function (p) { return p[0] >= k.t - KEEP; }) }); }

  function finish(k) {
    if (k.part && k.t > k.part.t) k.average = k.part.turns * (k.f - k.part.f) / (k.t - k.part.t);
    k.part = null;
  }
  function sample(k, place, time) {
    var f = share(k.kind, place), rate = k.turns * (f - k.f) / time, move = Math.sign(place - k.place);
    if (k.part && (k.part.move !== move || k.part.turns !== k.turns)) finish(k);
    if (!k.part) k.part = { move: move, turns: k.turns, t: k.t, f: k.f };
    if (!k.rate || k.rate * rate < 0) k.points.push([k.t, k.f, rate]); // a start or a turn is a jump, not a slope
    k.t += time;
    k.points.push([k.t, f, rate]);
    k.place = place; k.f = f; k.rate = rate; k.move = move;
    if (move) k.way = move;
  }
  // Stopped: the flux is steady, so the voltage is exactly zero.
  function rest(k) {
    finish(k);
    if (k.rate || k.move) {
      k.points.push([k.t, k.f, 0]);
      k.t += REST;
      k.points.push([k.t, k.f, 0]);
    }
    k.rate = k.move = k.hold = 0;
    k.goal = null;
  }
  function stop(old) {
    if (!old.rate && !old.move && old.goal === null && !old.part) return old;
    var k = copy(old);
    rest(k);
    return k;
  }

  // Playing. Splits the time at each end or quarter turn, so averages come out exact.
  function run(old, time, full) {
    var k = copy(old), done = false;
    k.goal = null; k.stepRate = null;
    while (time > 1e-9 && !done) {
      if (k.kind === 'magnet' && k.way < 0 && k.place <= 0) { rest(k); k.way = 1; done = true; break; }
      var use, next;
      if (k.kind === 'magnet' && k.way > 0 && k.place >= 1) { // hold the magnet still inside the coil
        use = Math.max(0, Math.min(time, full - k.hold)); // a shorter time setting can end the hold at once
        finish(k);
        if (use > 1e-9) {
          k.points.push([k.t, k.f, 0], [k.t + use, k.f, 0]);
          k.t += use;
        }
        k.rate = k.move = 0;
        k.hold += use;
        if (k.hold >= full - 1e-9) { k.hold = 0; k.way = -1; }
      } else {
        next = k.kind === 'magnet' ? (k.way > 0 ? 1 : 0) : k.way > 0 ? Math.floor(k.place + 1e-9) + 1 : Math.ceil(k.place - 1e-9) - 1;
        use = Math.min(time, Math.abs(next - k.place) * full);
        var there = use >= Math.abs(next - k.place) * full - 1e-9;
        sample(k, there ? next : k.place + k.way * use / full, use);
        if (there) finish(k);
      }
      time -= use;
    }
    return { track: k, done: done };
  }

  // Following the hand. A short smooth lag, and never faster than the fastest setting.
  function follow(old, seconds) {
    var k = copy(old), time = seconds * SCALE, gap = k.goal - k.place;
    var go = gap * (1 - Math.exp(-seconds / 0.06)), most = time * FASTEST;
    k.stepRate = null;
    go = Math.max(-most, Math.min(most, go));
    var near = Math.abs(gap - go) < 0.004;
    if (near && Math.abs(gap) <= most) go = gap;
    if (go) { var goal = k.goal; sample(k, k.place + go, time); k.goal = goal; }
    if (Math.abs(k.goal - k.place) < 1e-9) rest(k);
    return k;
  }

  function fit(kind, place) { return kind === 'magnet' ? Math.max(0, Math.min(1, place)) : place; }

  // Tidy a place that is a rounding error away from a graph point, so no sliver of a move is left over.
  function snap(place) {
    var n = Math.round(place * SLICES);
    return Math.abs(place * SLICES - n) < 1e-6 ? (n ? n / SLICES : 0) : place;
  }
  // One finished move with a stop at the end. Used by the steps and whenever motion is off.
  // Drawn in slices, so the graph shows the peaks and both signs of a long turn.
  // Legs: the coil's flux turns round at 0 and 180 degrees, and the voltage changes sign there.
  function jump(old, place, full, way) {
    var k = copy(stop(old)), to = snap(fit(k.kind, place)), legs = [], from = { t: k.t, f: k.f };
    if (Math.abs(to - k.place) < 1e-9) to = k.place; // already there, give or take rounding
    var dir = Math.sign(to - k.place);
    if (!dir) sample(k, to, full / STEPS);
    while (k.place !== to) {
      var at = k.place * SLICES, next = (dir > 0 ? Math.floor(at + 1e-6) + 1 : Math.ceil(at - 1e-6) - 1) / SLICES;
      if ((to - next) * dir <= 0) next = to;
      sample(k, next, Math.abs(next - k.place) * full);
      if (next === to || (k.kind === 'coil' && next % 2 === 0)) {
        legs.push({ change: Math.abs(k.f - from.f), rate: k.turns * (k.f - from.f) / (k.t - from.t) });
        from = { t: k.t, f: k.f };
      }
    }
    k.move = way || k.move || 1; // keeps the flat piece when an end stop blocks the step
    k.way = k.move;
    rest(k);
    k.stepRate = k.average; // signed, over the whole move
    k.stepLegs = legs;
    k.stepClosed = k.closed;
    return k;
  }
  // The magnet steps to the next third of its push. The coil turns 30 degrees from wherever it is.
  function step(old, way, full) {
    var at = old.place * STEPS;
    if (old.kind === 'coil') return jump(old, old.place + (way > 0 ? 1 : -1) / STEPS, full, way);
    return jump(old, (way > 0 ? Math.floor(at + 1e-6) + 1 : Math.ceil(at - 1e-6) - 1) / STEPS, full, way);
  }

  /* ---------- what the clock and the buttons use ---------- */
  function key(s) { return s.part === 'rig' ? 'coil' : 'magnet'; }
  // The track with today's settings on it.
  function now(s, kind) { return Object.assign({}, s[kind || key(s)], { turns: s.turns, closed: s.closed }); }
  function put(k, more) { var o = Object.assign({}, more); o[k.kind] = k; return o; }
  var motion = {
    moving: function (s) { return s.playing || s[key(s)].goal !== null; },
    tick: function (s, seconds) {
      var k = now(s), other = s[k.kind === 'magnet' ? 'coil' : 'magnet'], out = {}, r;
      out[other.kind] = stop(other);
      if (!s.playing) return put(follow(k, seconds), out);
      r = run(k, seconds * SCALE, s.time);
      if (r.done) out.playing = false;
      return put(r.track, out);
    },
    // Whenever the clock stops for any reason, the voltage goes to zero with it.
    halt: function (s) {
      var m = stop(s.magnet), c = stop(s.coil);
      return m === s.magnet && c === s.coil ? null : { magnet: m, coil: c };
    },
    start: function (s) {
      var k = copy(now(s));
      if (k.kind === 'magnet' && k.place <= 0) k.way = 1;
      return put(k, { playing: true });
    },
    replay: function (s) { return put(track(key(s), 0), { playing: true }); },
    // The other way from the last move. Moving: turns round at once. Step mode: one step.
    reverse: function (s) {
      var k = copy(now(s)), way = -k.way;
      if (k.kind === 'magnet' && (k.place <= 0 || k.place >= 1)) way = k.place <= 0 ? 1 : -1;
      if (s.stepMode) return put(step(k, way, s.time), { playing: false });
      k.goal = null; k.hold = 0; k.way = way;
      return put(k, { playing: true });
    },
    step: function (s, way) { return put(step(now(s), way, s.time), { playing: false }); },
    // Send the magnet or coil to a place. live = the clock can run, so it glides there.
    send: function (s, place, live) {
      var k = now(s);
      if (!live) return put(jump(k, place, s.time), { playing: false });
      k = copy(k);
      k.goal = fit(k.kind, place);
      return put(k, { playing: false });
    },
    // A new flux setting is a new set-up, so both graphs start again where things are.
    setFlux: function (s, flux) {
      return { flux: flux, magnet: track('magnet', s.magnet.place, s.magnet.way), coil: track('coil', s.coil.place, s.coil.way) };
    },
    aim: function (k) { return k.goal === null ? k.place : k.goal; }
  };

  /* ---------- derived values and words ---------- */
  function volts(s, rate) { return emf(1, s.flux * rate, 1); } // the rate already holds the turns
  function degrees(k) { return Math.round(M.wrap(k.place * 90)) % 360; }
  // What to show for the last step: the sign of its biggest leg (the later one if equal), and whether the voltage reversed.
  function lastStep(s, k) {
    var big = null, plus = false, minus = false;
    if (k.move || k.stepRate === null) return { sign: 0, reversed: false };
    k.stepLegs.forEach(function (leg) {
      var e = volts(s, leg.rate);
      if (Math.abs(e) < SHOWN) return;
      if (e > 0) plus = true; else minus = true;
      if (!big || leg.change > big.change - 1e-9) big = { change: leg.change, sign: Math.sign(e) };
    });
    return { sign: big ? big.sign : 0, reversed: plus && minus };
  }
  function derive(s, kind) {
    var k = s[kind], e = volts(s, k.rate), live = Math.abs(e) >= SHOWN;
    var current = s.closed && live ? Math.sign(e) : 0; // +1 = its own field runs to the right (magnet) or out of the marked face (coil)
    var before = k.stepClosed ? lastStep(s, k).sign : 0; // during the last step
    return {
      emf: e, flux: s.flux * k.f, live: live, current: current,
      show: current || before, past: !current && before !== 0, // what the pictures draw, faded when past
      poles: M.poles(current || before),            // A = right end, B = left end, next to the magnet
      average: k.average === null ? null : volts(s, k.average),
      ghost: k.stepRate === null ? null : volts(s, k.stepRate)
    };
  }
  function place(k) {
    if (k.kind === 'coil') return degrees(k) + '°';
    return k.place >= 1 ? 'fully in' : k.place <= 0 ? 'right out' : Math.round(k.place * 100) + '% in';
  }
  function readouts(s, kind) {
    var k = s[kind], d = derive(s, kind), flux = plain(d.flux, 5).replace('-', '−') + ' Wb', still = !k.move;
    var now = still ? 'Still, ' + place(k) : kind === 'magnet' ? (k.move > 0 ? 'Moving in' : 'Moving out') : 'Turning, ' + place(k);
    var current = !s.closed ? 'None, circuit open' : !d.live ? (still ? 'None, no voltage' : 'Too small to show')
      : kind === 'coil' ? 'Resists the turning' : 'Near end ' + d.poles.B + ', ' + (d.poles.B === 'N' ? 'repels' : 'attracts');
    return [
      [kind === 'magnet' ? 'Magnet' : 'Coil angle', now],
      ['Flux through each turn', flux],
      ['Voltage now, with sign', signedText(d.emf)],
      ['Voltage now, size only', sizeText(d.emf)],
      ['Average, last move', d.average === null ? 'No move yet' : signedText(d.average)],
      ['Current in the coil', current]
    ];
  }
  // One short line under the readout.
  function status(s, kind) {
    var k = s[kind], thing = kind === 'magnet' ? 'Magnet' : 'Coil';
    if (!k.move) {
      if (k.stepRate === null || !k.stepLegs.length) return thing + ' still. Flux steady, so no voltage.';
      var last = lastStep(s, k);
      if (!last.sign) return 'The voltage during that step rounds to zero.';
      if (last.reversed) return k.stepClosed ? 'Voltage and current reversed during that step.' : 'The voltage reversed during that step, but no current.';
      if (!k.stepClosed) return 'During that step: voltage, but no current.';
      if (kind === 'coil') return 'During that step the current resisted the turning.';
      var near = derive(s, kind).poles.B;
      return 'During that step the near end was ' + near + ' and ' + (near === 'N' ? 'pushed' : 'pulled') + ' back.';
    }
    var flux = kind === 'coil' ? 'Flux is changing' : 'Flux is ' + (k.move > 0 ? 'rising' : 'falling');
    if (!derive(s, kind).live) return flux + '. The voltage now rounds to zero.';
    if (!s.closed) return flux + '. Voltage, but no current.';
    if (kind === 'coil') return 'The current resists the turning.';
    return flux + (k.move > 0 ? '. The coil pushes back.' : '. The coil pulls back.');
  }
  // While moving, the numbers are left out so the words change only when the meaning does.
  function describe(s, kind) {
    if (!s[kind].move) return readouts(s, kind).map(function (r) { return r[0] + ': ' + r[1]; }).join('. ') + '. ' + status(s, kind);
    return (kind === 'coil' ? 'Coil turning ' + (s.coil.move > 0 ? 'on' : 'back') : 'Magnet moving ' + (s.magnet.move > 0 ? 'in' : 'out')) + '. ' + status(s, kind);
  }

  /* ---------- mastery answer in volts ---------- */
  function parseVolts(text) {
    var t = String(text).trim().replace(/^(?:e|emf)?\s*=\s*/i, '').replace(/^−/, '-');
    var m = /^([+-]?)((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)\s*(.*)$/.exec(t);
    if (!m) return { ok: false, reason: t ? 'format' : 'blank' };
    var value = Number(m[2].replace(/,/g, '')), unit = m[3].trim().replace(/\.$/, '');
    // Unit names ignore case. An uppercase M symbol means mega, never milli.
    var u = /^M[vV]/.test(unit) ? null : /^(|k|m|kilo|milli)(?:v|volts?)$/.exec(unit.toLowerCase());
    if (unit && !u) return { ok: false, reason: /^[a-zµ]+$/i.test(unit) ? 'unit' : 'format' };
    if (m[1] === '-') return { ok: false, reason: 'sign' };
    return { ok: true, value: value * (!u || !u[1] ? 1 : u[1][0] === 'k' ? 1000 : 0.001) };
  }

  ECD.induction = {
    LIMITS: LIMITS, SCALE: SCALE, STEPS: STEPS, emf: emf, size: size, sum: sum, plain: plain, signedText: signedText, sizeText: sizeText,
    share: share, peak: peak, range: range, track: track, run: run, follow: follow, step: step, jump: jump, stop: stop,
    motion: motion, volts: volts, derive: derive, degrees: degrees, readouts: readouts, status: status, describe: describe, parseVolts: parseVolts
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
