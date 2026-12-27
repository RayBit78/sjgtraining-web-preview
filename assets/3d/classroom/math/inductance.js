/* ENG-EMT-001 · math/inductance.js
   LESSON-EM-03 calculation and time state. No DOM. The pictures, readouts, worked calc and marking all
   use emf() below. Loads after math/induction.js, which supplies the number format and the volt reader.

   e = -L × change in current ÷ time. Plus current runs from lead 1 to lead 2 of the coil.
   Minus e pushes against that current, plus e pushes along with it.

   mode 'rise': a fixed DC supply is switched on at t = 0. i = I × (1 - e^(-t ÷ τ)), τ = L ÷ R.
   mode 'fall': the worked example. The current is held at I, then taken evenly down to zero in `time`.
   These are two different cases. The straight fall is not the natural decay of the same circuit.

   Teaching assumptions, not data for a real coil: 200 turns on the iron core is 0.5 H, the coil stays the
   same size so L follows turns squared, and the iron core gives IRON times the air value at any current. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};
  var I = ECD.induction, plain = I.plain;

  var LIMITS = {
    turns: { min: 100, max: 240, step: 20 },
    amps: { min: 1, max: 5, step: 0.5 },
    time: { min: 0.005, max: 0.02, step: 0.005 }
  };
  var OHMS = 25, REF = { turns: 200, henries: 0.5 }, IRON = 5;
  var PER_LOOP = 20;      // turns that each drawn loop stands for
  var LEAD = 0.005;       // seconds of steady current drawn before the worked fall
  // Per mode: seconds on the graph, seconds in one step, and lesson seconds in one second on screen.
  var MODES = { rise: { span: 0.1, step: 0.01, scale: 0.02 }, fall: { span: 0.03, step: 0.0025, scale: 0.005 } };
  var SHOWN = 0.05;       // volts. Anything smaller reads as 0 V, so no picture or words may claim more
  var SWAP = 0.45;        // seconds on screen for the core to slide across
  var TINY = 1e-9;

  /* ---------- calculation ---------- */
  function inductance(turns, core) {
    var ratio = turns / REF.turns, henries = REF.henries * ratio * ratio / (core === 'iron' ? 1 : IRON);
    return Number(henries.toFixed(6)); // every setting is a whole number of millihenries
  }
  // Signed average over the time given. With a rate of change and a time of 1 it is the value at that moment.
  function emf(henries, change, time) { return time > 0 && change ? -henries * change / time : 0; }
  function size(henries, change, time) { return Math.abs(emf(henries, change, time)); }
  function timeConstant(henries, ohms) { return henries / ohms; }
  function risen(t, tau) { return t > 0 ? 1 - Math.exp(-t / tau) : 0; } // share of the final current
  function equals(value, places) { return (Math.abs(Number(plain(value, places)) - value) > 1e-9 ? ' ≈ ' : ' = ') + plain(value, places); }
  function sum(henries, change, time) {
    return plain(henries) + ' × ' + plain(change) + ' ÷ ' + plain(time) + equals(size(henries, change, time), 2) + ' V';
  }
  function tauSum(henries, ohms) { return plain(henries) + ' ÷ ' + ohms + equals(timeConstant(henries, ohms), 5) + ' s'; }

  function coil(s, core) {
    var henries = inductance(s.turns, core || s.core);
    return { henries: henries, tau: timeConstant(henries, OHMS) };
  }
  // Current and back-EMF at any moment. Everything drawn or read comes through here.
  function at(s, t, core) {
    var c = coil(s, core), amps, rate, volts = s.amps * OHMS;
    if (s.mode === 'fall') {
      var gone = Math.max(0, Math.min(1, (t - LEAD) / s.time)), falling = t >= LEAD - TINY && t < LEAD + s.time - TINY;
      if (gone > 1 - TINY) gone = 1;
      amps = s.amps * (1 - gone);
      return { amps: amps, emf: falling ? emf(c.henries, -s.amps, s.time) : 0 };
    }
    amps = s.amps * risen(t, c.tau);
    rate = (volts - amps * OHMS) / c.henries; // what is left of the supply drives the change
    return { amps: amps, emf: emf(c.henries, rate, 1) };
  }
  // Points [time, amps, volts] across the whole graph. Close together at the start, where a small coil is quick.
  function trace(s, core, upTo) {
    var end = upTo === undefined ? MODES[s.mode].span : upTo, out = [], n = 120, i;
    function add(t) { var p = at(s, t, core); out.push([t, p.amps, p.emf]); }
    if (s.mode === 'rise') {
      for (i = 0; i <= n; i++) add(end * i * i / (n * n));
      return out;
    }
    var e = emf(coil(s, core).henries, -s.amps, s.time), stop = LEAD + s.time;
    out.push([0, s.amps, 0]);
    if (end < LEAD - TINY) { out.push([end, s.amps, 0]); return out; }
    out.push([LEAD, s.amps, 0], [LEAD, s.amps, e]);
    if (end < stop - TINY) { out.push([end, at(s, end, core).amps, e]); return out; }
    out.push([stop, 0, e], [stop, 0, 0], [Math.max(end, stop), 0, 0]);
    return out;
  }
  // Voltage axis limit. The same for every coil, current and time in a mode, so more always looks like more.
  function range(mode) {
    var top = mode === 'fall' ? size(inductance(LIMITS.turns.max, 'iron'), LIMITS.amps.max, LIMITS.time.min) : LIMITS.amps.max * OHMS;
    return [100, 125, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000].find(function (n) { return n >= top - TINY; });
  }
  // Flux through each turn, L × i ÷ N, as a share of the most this lesson can show.
  function fluxShare(s, amps) {
    var most = inductance(LIMITS.turns.max, 'iron') * LIMITS.amps.max / LIMITS.turns.max;
    return coil(s).henries * amps / s.turns / most;
  }

  /* ---------- time ---------- */
  function tidyTime(t) { return Number(t.toFixed(9)); }
  function fit(s, t) { return tidyTime(Math.max(0, Math.min(MODES[s.mode].span, t))); }
  // The still frame each mode opens on: one time constant into the rise, or halfway down the fall.
  function pose(s) { return tidyTime(s.mode === 'fall' ? LEAD + s.time / 2 : coil(s).tau); }
  function to(s, t) { return { t: fit(s, t), started: true, playing: false }; }

  // A new coil or current setting. While playing, the run starts again, so the current on show never jumps.
  // When stopped, the time stays put, so two coils can be compared at the same moment.
  function change(s, patch) { return s.playing ? Object.assign({ t: 0 }, patch) : patch; }

  var motion = {
    change: change,
    moving: function (s) { return s.playing || s.swap < 1; },
    tick: function (s, seconds) {
      var out = {}, m = MODES[s.mode];
      if (s.swap < 1) out.swap = Math.min(1, s.swap + seconds / SWAP);
      if (s.playing) {
        out.t = fit(s, s.t + seconds * m.scale);
        if (out.t >= m.span) out.playing = false;
      }
      return out;
    },
    halt: function (s) { return s.swap < 1 ? { swap: 1 } : null; }, // the core never stops part-way
    // The opening frame is a pose, so the first Play still runs from the beginning.
    start: function (s) { return { t: s.started && s.t < MODES[s.mode].span ? s.t : 0, started: true, playing: true }; },
    replay: function () { return { t: 0, started: true, playing: true }; },
    step: function (s, way) {
      var size = MODES[s.mode].step, n = s.t / size;
      return to(s, (way > 0 ? Math.floor(n + 1e-6) + 1 : Math.ceil(n - 1e-6) - 1) * size);
    },
    to: to,
    toTau: function (s) { return to(s, coil(s).tau); },
    setMode: function (s, mode) {
      if (mode === s.mode) return {};
      return { mode: mode, t: pose(Object.assign({}, s, { mode: mode })), started: false, playing: false };
    },
    // live = the clock can run, so the bar slides. The readings are always for the core fully in place.
    setCore: function (s, core, live) { return core === s.core ? {} : change(s, { core: core, swap: live ? 0 : 1 }); },
    addTurns: function (s, way) { return change(s, { turns: Math.max(LIMITS.turns.min, Math.min(LIMITS.turns.max, s.turns + way * LIMITS.turns.step)) }); },
    // A new fall time keeps the same share of the fall, so the reading does not skip off the slope.
    setTime: function (s, time) {
      if (s.mode !== 'fall' || s.t <= LEAD) return { time: time };
      var part = (s.t - LEAD) / s.time;
      return { time: time, t: fit(s, part < 1 ? LEAD + part * time : Math.max(s.t, LEAD + time)) };
    }
  };

  /* ---------- derived values and words ---------- */
  function derive(s) {
    var c = coil(s), now = at(s, s.t), live = Math.abs(now.emf) >= SHOWN;
    return {
      henries: c.henries, ohms: OHMS, tau: c.tau, supply: s.amps * OHMS, amps: now.amps, share: now.amps / s.amps,
      emf: now.emf, live: live, trend: live ? (s.mode === 'fall' ? -1 : 1) : 0, // +1 current rising, -1 falling
      push: live ? Math.sign(now.emf) : 0,         // -1 against the current, +1 along with it
      average: emf(c.henries, -s.amps, s.time)     // worked fall, over the whole change
    };
  }
  function ampsText(a) { return a < 0.005 ? '0 A' : a.toFixed(2) + ' A'; }
  function percent(d) {
    if (!d.live) return '100%';
    return d.share > 0.99 ? 'over 99%' : Math.round(d.share * 100) + '%';
  }
  function coreName(s) { return s.core === 'iron' ? 'iron core' : 'air core'; }
  function timeText(s) { return plain(s.t, !s.playing ? 5 : s.mode === 'fall' ? 4 : 3) + ' s'; }
  function readouts(s) {
    var d = derive(s), fall = s.mode === 'fall';
    return [
      ['Coil', s.turns + ' turns, ' + coreName(s)],
      ['Inductance (L)', plain(d.henries) + ' H'],
      ['Time constant (τ)', plain(d.tau, 5) + ' s'],
      ['Current now', ampsText(d.amps) + (fall ? '' : ', ' + percent(d) + ' of final')],
      ['Back-EMF now, with sign', I.signedText(d.emf)],
      fall ? ['Average, whole fall', I.signedText(d.average)]
        : ['Supply ' + plain(d.supply) + ' V = R + coil', I.sizeText(d.amps * OHMS) + ' + ' + I.sizeText(d.emf)]
    ];
  }
  function status(s) {
    var d = derive(s);
    if (s.swap < 1) return 'Swapping to the ' + coreName(s) + '. Readings are for it fully in place.';
    if (s.mode === 'rise') {
      if (!s.t) return 'Just switched on. No current yet, so the back-EMF equals the supply.';
      return d.live ? 'Current rising. The back-EMF pushes against it.' : 'Current steady. No change, so no back-EMF.';
    }
    if (d.live) return 'Current falling. The back-EMF tries to keep it going.';
    return s.t < LEAD ? 'Current steady before the fall, so no back-EMF.' : 'Current stopped. No change, so no back-EMF.';
  }
  // While moving, the numbers are left out so the words change only when the meaning does.
  function describe(s) {
    var rows = readouts(s);
    if (s.playing || s.swap < 1) return rows.slice(0, 2).map(function (r) { return r.join(': '); }).join('. ') + '. ' + status(s);
    return rows.map(function (r) { return r.join(': '); }).join('. ') + '. Time shown: ' + timeText(s) + '. ' + status(s);
  }

  ECD.inductance = {
    LIMITS: LIMITS, OHMS: OHMS, REF: REF, IRON: IRON, PER_LOOP: PER_LOOP, LEAD: LEAD, MODES: MODES, SHOWN: SHOWN,
    inductance: inductance, emf: emf, size: size, timeConstant: timeConstant, risen: risen, sum: sum, tauSum: tauSum,
    coil: coil, at: at, trace: trace, range: range, fluxShare: fluxShare, pose: pose, motion: motion,
    derive: derive, ampsText: ampsText, timeText: timeText, coreName: coreName,
    readouts: readouts, status: status, describe: describe, parseVolts: I.parseVolts
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
