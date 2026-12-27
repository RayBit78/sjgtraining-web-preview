/* LESSON-MCH-11 · Fault finding in AC rotating machines.
   Case records drive the 3D "Mystery motor". The 2D clue chart and waveforms reuse their readings, in words that name no mystery equipment.
   Nothing shown before a clue is revealed may give the diagnosis away. */
(function () {
  'use strict';

  var INK = '#14232b', SOFT = '#4c5d66', LINE = '#c9d3d8', COPPER = '#c96f33', TEAL = '#0a6a80', HOT = '#b9202b', GOOD = '#1c6b3a';
  var PHASES = [['L1', '#c5232e'], ['L2', '#ffffff'], ['L3', '#1f3f94']];
  var STEPS = ['Report', 'Readings', 'Isolate', 'Mechanical', 'Windings', 'Parts'];
  var HEADS = ['Report', 'Amps', 'Isolate', 'Shaft', 'Winding', 'Parts']; // short names for the chart
  var ISOLATED = 'The motor is isolated, locked off and tagged out. Prove–test–prove is done and isolation is verified.';

  /* Diagnoses offered to a solo apprentice. */
  var FAULTS = {
    supply: 'Lost supply phase (single-phasing)', winding: 'Open-circuit winding', earth: 'Winding fault to frame', bearing: 'Worn bearing',
    jam: 'Jammed driven load', overload: 'Driven load too heavy', coupling: 'Coupling out of line', sw: 'Start switch stuck open', cap: 'Failed start capacitor', control: 'Contactor coil open circuit'
  };
  /* Solo diagnosis is picked in two short steps: the area, then the fault. */
  var AREAS = [
    ['feed', 'Supply or controls', ['supply', 'control']], ['wind', 'Motor windings', ['winding', 'earth']], ['mech', 'Bearing or coupling', ['bearing', 'coupling']],
    ['load', 'Driven load', ['jam', 'overload']], ['start', 'Single-phase start parts', ['cap', 'sw']]
  ];
  function pickOf(s) {
    var a = AREAS.filter(function (q) { return q[0] === s.area; })[0];
    return a && a[2].indexOf(s.guess) >= 0 ? s.guess : 'none';
  }

  /* Supply comes from the one country profile in shell/course.js. */
  var AU = (ECD.course && ECD.course.countries && ECD.course.countries.AU) || {};
  var LINE_V = AU.lineVolts || 400, PHASE_V = AU.phaseVolts || 230, HZ = AU.hertz || 50;

  /* The syllabus exercise gives these readings. They are supplied figures, not worked out from the stall model below. */
  var EXERCISE = { l1: 0, l2: 38, l3: 37, full: 20 };

  /* Stall model: a star motor held at standstill with equal winding impedances and no neutral. Six times full load is an
     illustrative locked-rotor figure, not maker's data. With one line or one winding open, the other two windings are in
     series across two lines, so both lines carry the same current. */
  function stallOf(full, multiple) {
    var balanced = full * multiple, z = LINE_V / (Math.sqrt(3) * balanced);
    return { full: full, multiple: multiple, line: LINE_V, balanced: balanced, z: z, single: LINE_V / (2 * z) };
  }
  var STALL = stallOf(20, 6), LEG = Math.round(STALL.single);
  /* One clue for both stalled cases with a dead line, so the reading cannot tell them apart. */
  var STALLED = ['Simulated readings at standstill: L1 0 A, L2 ' + LEG + ' A, L3 ' + LEG + ' A.', 'meter', ['L1 0 A', 'L2 ' + LEG + ' A', 'L3 ' + LEG + ' A']];

  /* Each clue: text, place in the scene, short meter lines. proof = clues that justify the diagnosis. */
  /* Winding resistance in the 20 A cases is an illustrative 0.4 Ω. It must sit below the stall model's 1.92 Ω impedance,
     so the 2.0 Ω used in check question 3 would contradict these currents. That question is a separate example. */
  var CASES = [
    { fault: 'supply', kind: 'Three-phase conveyor motor, star connected, full load 20 A', run: 'hum', amps: [0, LEG, LEG], turn: 'free', proof: [6], clues: [
      ['The conveyor motor hums but will not start.', 'motor', ['Hums', 'No start']],
      STALLED,
      [ISOLATED, 'starter', ['ISOLATED', 'LOCKED', 'PROVED']],
      ['The shaft turns freely by hand. The coupling and conveyor are clear.', 'motor', ['Shaft', 'turns free']],
      ['The windings read 0.4 Ω, 0.4 Ω and 0.4 Ω. Each is over 500 MΩ to the frame.', 'meter', ['0.4 Ω', '0.4 Ω', '0.4 Ω']],
      ['The L1 fuse reads open circuit. The L1 contactor pole is good.', 'starter', ['L1 fuse', 'OPEN']]],
      why: 'L1 carried no current while L2 and L3 ran high. The windings are balanced and the L1 fuse is open, so the supply phase was lost before the motor. Find out why the fuse opened.' },
    { fault: 'bearing', kind: 'Three-phase fan motor, star connected, full load 20 A', run: 'run', amps: [20.6, 20.5, 20.7], turn: 'rough', proof: [4], clues: [
      ['The fan motor runs, but it rumbles and vibrates. The drive-end housing was reported hot.', 'motor', ['Rumble', 'Hot end']],
      ['Simulated readings: L1 20.6 A, L2 20.5 A, L3 20.7 A.', 'meter', ['L1 20.6 A', 'L2 20.5 A', 'L3 20.7 A']],
      [ISOLATED, 'starter', ['ISOLATED', 'LOCKED', 'PROVED']],
      ['With the coupling apart, the motor shaft feels rough and stiff by hand. The fan turns smoothly.', 'motor', ['Shaft', 'rough']],
      ['The windings read 0.4 Ω, 0.4 Ω and 0.4 Ω. Each is over 500 MΩ to the frame.', 'meter', ['0.4 Ω', '0.4 Ω', '0.4 Ω']],
      ['The fuses, contactor and overload relay all check good.', 'starter', ['Starter', 'good']]],
      why: 'The noise, vibration and hot housing point to the drive end. The shaft stays rough with the load uncoupled, and the electrical tests are good, so the bearing is worn.' },
    { fault: 'winding', kind: 'Three-phase mixer motor, star connected, full load 20 A', run: 'hum', amps: [0, LEG, LEG], turn: 'free', proof: [5], clues: [
      ['The mixer motor hums but will not start.', 'motor', ['Hums', 'No start']],
      STALLED,
      [ISOLATED, 'starter', ['ISOLATED', 'LOCKED', 'PROVED']],
      ['The shaft turns freely by hand. The mixer is clear.', 'motor', ['Shaft', 'turns free']],
      ['Links off, the windings read U open circuit, V 0.4 Ω and W 0.4 Ω.', 'meter', ['U OPEN', 'V 0.4 Ω', 'W 0.4 Ω']],
      ['All three fuses and contactor poles check good. The cable to the motor is good.', 'starter', ['Starter', 'good']]],
      why: 'It looks like a lost supply phase, but the fuses, contactor and cable are good. Winding U reads open circuit, so the break is inside the motor.' },
    { fault: 'jam', kind: 'Three-phase crusher motor, star connected, full load 20 A', run: 'hum', amps: [119, 120, 118], turn: 'jam', proof: [4], clues: [
      ['The crusher motor growls, does not turn, and the overload trips.', 'motor', ['Growls', 'No turn']],
      ['Simulated readings before the trip: L1 119 A, L2 120 A, L3 118 A.', 'meter', ['L1 119 A', 'L2 120 A', 'L3 118 A']],
      [ISOLATED, 'starter', ['ISOLATED', 'LOCKED', 'PROVED']],
      ['The coupled shaft will not turn. With the coupling apart, the motor turns freely but the crusher does not.', 'load', ['Motor free', 'Load stuck']],
      ['The windings read 0.4 Ω, 0.4 Ω and 0.4 Ω. Each is over 500 MΩ to the frame.', 'meter', ['0.4 Ω', '0.4 Ω', '0.4 Ω']],
      ['The fuses and contactor are good. The overload relay had tripped as it should.', 'starter', ['Overload', 'tripped']]],
      why: 'All three currents were high and nearly equal, about six times full load, as in a locked rotor. Uncoupled, the motor turns freely and the crusher does not, so the load is jammed.' },
    { fault: 'cap', kind: 'Single-phase capacitor-start compressor motor, full load 9 A', run: 'hum', amps: [32], turn: 'free', proof: [6], clues: [
      ['The compressor motor hums but will not start by itself.', 'motor', ['Hums', 'No start']],
      ['Simulated reading: 32 A in the active. Full load is 9 A.', 'meter', ['Active', '32 A']],
      [ISOLATED + ' The capacitor is confirmed discharged.', 'starter', ['ISOLATED', 'PROVED', 'CAP SAFE']],
      ['The shaft turns freely by hand. The compressor is not jammed.', 'motor', ['Shaft', 'turns free']],
      ['The run winding reads 1.8 Ω and the start winding 5.2 Ω. Both are over 500 MΩ to the frame.', 'meter', ['Run 1.8 Ω', 'Start 5.2 Ω']],
      ['The centrifugal switch is closed at rest, as it should be. The capacitor reads 4 µF. Its label says 60 µF.', 'motor', ['60 µF part', 'reads 4 µF']]],
      why: 'The shaft, windings and centrifugal switch are good. The capacitor reads 4 µF instead of 60 µF, so the start winding gets too little current to start the motor.' },
    { fault: 'sw', kind: 'Single-phase capacitor-start saw motor, full load 9 A', run: 'hum', amps: [31], turn: 'free', proof: [6], clues: [
      ['The saw motor hums but will not start by itself.', 'motor', ['Hums', 'No start']],
      ['Simulated reading: 31 A in the active. Full load is 9 A.', 'meter', ['Active', '31 A']],
      [ISOLATED + ' The capacitor is confirmed discharged.', 'starter', ['ISOLATED', 'PROVED', 'CAP SAFE']],
      ['The shaft turns freely by hand. The saw is not jammed.', 'motor', ['Shaft', 'turns free']],
      ['The run winding reads 1.8 Ω and the start winding 5.2 Ω. Both are over 500 MΩ to the frame.', 'meter', ['Run 1.8 Ω', 'Start 5.2 Ω']],
      ['The capacitor reads 59 µF. Its label says 60 µF. The centrifugal switch reads open circuit at rest.', 'motor', ['59 µF good', 'Switch OPEN']]],
      why: 'The shaft, windings and capacitor are good. The centrifugal switch should be closed at rest but reads open, so the start winding is never connected.' },
    { fault: 'overload', kind: 'Three-phase pump motor, star connected, full load 20 A', run: 'run', amps: [27.1, 27.0, 26.8], turn: 'free', proof: [6], clues: [
      ['The pump motor starts and runs, then the overload trips after about ten minutes.', 'starter', ['Trips after', '10 min']],
      ['Simulated readings: L1 27.1 A, L2 27.0 A, L3 26.8 A.', 'meter', ['L1 27.1 A', 'L2 27.0 A', 'L3 26.8 A']],
      [ISOLATED, 'starter', ['ISOLATED', 'LOCKED', 'PROVED']],
      ['The shaft turns freely by hand. The bearings feel smooth.', 'motor', ['Shaft', 'turns free']],
      ['The windings read 0.4 Ω, 0.4 Ω and 0.4 Ω. Each is over 500 MΩ to the frame.', 'meter', ['0.4 Ω', '0.4 Ω', '0.4 Ω']],
      ['The overload is set to 20 A and tests good. The pump now runs at a higher flow than the motor was sized for.', 'load', ['Relay good', 'Flow high']]],
      why: 'All three currents were balanced but about 35% over full load. The motor, bearings and overload relay are good, and the pump duty has gone up. Do not wind the overload up to hide it.' },
    { fault: 'earth', kind: 'Three-phase washdown motor, star connected, full load 20 A', run: 'off', amps: null, turn: 'free', proof: [5], clues: [
      ['The protection trips the moment the washdown motor is switched on.', 'starter', ['Trips', 'at once']],
      ['No running readings were taken. The motor was not switched on again.', 'meter', ['No', 'readings']],
      [ISOLATED, 'starter', ['ISOLATED', 'LOCKED', 'PROVED']],
      ['The shaft turns freely by hand. There is water in the terminal box.', 'motor', ['Shaft free', 'Box wet']],
      ['Insulation resistance to the frame: U 0.02 MΩ, V over 500 MΩ, W over 500 MΩ.', 'meter', ['U 0.02 MΩ', 'V >500 MΩ', 'W >500 MΩ']],
      ['The fuses, contactor and motor cable check good with the motor disconnected.', 'starter', ['Starter', 'good']]],
      why: 'Winding U reads only 0.02 MΩ to the frame while V and W read over 500 MΩ. The starter and cable are good, so the insulation fault is in the motor.' },
    { fault: 'coupling', kind: 'Three-phase blower motor, star connected, full load 20 A', run: 'run', amps: [19.6, 19.7, 19.5], turn: 'free', proof: [4], clues: [
      ['The blower set vibrates since the motor was replaced. There is rubber dust under the guard.', 'load', ['Vibrates', 'Dust']],
      ['Simulated readings: L1 19.6 A, L2 19.7 A, L3 19.5 A.', 'meter', ['L1 19.6 A', 'L2 19.7 A', 'L3 19.5 A']],
      [ISOLATED, 'starter', ['ISOLATED', 'LOCKED', 'PROVED']],
      ['With the coupling apart, both shafts turn smoothly. The two coupling halves do not line up.', 'load', ['Shafts good', 'Not in line']],
      ['The windings read 0.4 Ω, 0.4 Ω and 0.4 Ω. Each is over 500 MΩ to the frame.', 'meter', ['0.4 Ω', '0.4 Ω', '0.4 Ω']],
      ['The fuses, contactor and overload relay all check good.', 'starter', ['Starter', 'good']]],
      why: 'Both shafts are smooth, so the bearings are not the cause. The coupling halves do not line up, which explains the vibration and worn rubber.' },
    { fault: 'control', kind: 'Three-phase hoist motor, star connected, full load 20 A', run: 'off', amps: [0, 0, 0], turn: 'free', proof: [6], clues: [
      ['Start is pressed and nothing happens. No hum and no click.', 'motor', ['Silent', 'No start']],
      ['Simulated readings: L1 0 A, L2 0 A, L3 0 A.', 'meter', ['L1 0 A', 'L2 0 A', 'L3 0 A']],
      [ISOLATED, 'starter', ['ISOLATED', 'LOCKED', 'PROVED']],
      ['The shaft turns freely by hand with the brake released by the maker’s method.', 'motor', ['Shaft', 'turns free']],
      ['The windings read 0.4 Ω, 0.4 Ω and 0.4 Ω. Each is over 500 MΩ to the frame.', 'meter', ['0.4 Ω', '0.4 Ω', '0.4 Ω']],
      ['The fuses, overload contact and stop button are good. The contactor coil reads open circuit.', 'starter', ['Coil', 'OPEN']]],
      why: 'With no current in any line and no click, the contactor never closed. The motor tests good and the contactor coil is open circuit, so the fault is in the controls.' }
  ];
  function byFault(id) { return CASES.filter(function (k) { return k.fault === id; })[0]; }

  /* 2D practice wording. The 3D cases name their equipment, so a 2D example that named it too would give the answer away.
     Only the clues that name equipment are reworded. Every reading and result still comes from the case record. */
  var HUMS = ['The motor hums but will not start.', 'The shaft turns freely by hand. The coupling and driven load are clear.']; // the same words for both, so only the later tests separate them
  var PRACTICE = {
    supply: HUMS, winding: HUMS,
    jam: ['The motor growls, does not turn, and the overload trips.', 'The coupled shaft will not turn. With the coupling apart, the motor turns freely but the driven load does not.'],
    bearing: ['The motor runs, but it rumbles and vibrates. The drive-end housing was reported hot.', 'With the coupling apart, the motor shaft feels rough and stiff by hand. The driven load turns smoothly.']
  };
  function practice(id) {
    var k = byFault(id), text = PRACTICE[id];
    return { amps: k.amps, clues: k.clues.map(function (q, i) { return i === 0 ? [text[0]] : i === 3 ? [text[1]] : [q[0]]; }) };
  }

  /* Symptom-to-cause chart. For each case, five causes by six steps. y fits, m possible, n ruled out, . no evidence */
  var CAUSES = ['Lost supply phase', 'Open winding', 'Jammed load', 'Worn bearing', 'Winding to frame'];
  var CHART = {
    supply: ['yy.yyy', 'yy.yn.', 'yn.n..', 'mn.n..', 'mm.mn.'],
    winding: ['yy.ymn', 'yy.yy.', 'yn.n..', 'mn.n..', 'mm.mn.'],
    jam: ['yn....', 'yn..n.', 'yy.y..', 'mm.n..', 'mm.mn.'],
    bearing: ['mn....', 'mn..n.', 'nn.n..', 'yy.y..', 'nn..n.']
  };

  /* What three supplied line currents point to. Bands are teaching guides, not standards limits. */
  function pattern(a, b, c, full) {
    var i = [a, b, c], max = Math.max(a, b, c), min = Math.min(a, b, c), avg = (a + b + c) / 3;
    var none = i.filter(function (v) { return v < 0.1 * full; }).length;
    var spread = avg ? Math.max(max - avg, avg - min) / avg * 100 : 0, at = i.indexOf(min) + 1, text, kind;
    if (none === 3) { kind = 'none'; text = 'Little or no current in any line. Points to the supply, protection or controls, not a stalled motor.'; }
    else if (none === 2) { kind = 'odd'; text = 'Current in one line only does not make sense for a healthy three-wire motor. Suspect the readings or an earth fault.'; }
    else if (none === 1) {
      kind = 'single'; text = 'L' + at + ' has little or no current and the other two still carry current. Points to single-phasing: a lost supply phase, or an open winding in a star motor.';
      var two = i.filter(function (v, n) { return n !== at - 1; });
      if (Math.abs(two[0] - two[1]) > 0.1 * Math.max(two[0], two[1])) text += ' The other two should be nearly equal, so check the readings too.';
    } else if (spread > 10) { kind = 'unbalanced'; text = 'The currents are unbalanced. Points to a supply voltage or winding problem. Compare the supply and the winding resistances.'; }
    else if (avg >= 4 * full) { kind = 'locked'; text = 'All three are very high and nearly equal. Points to a locked rotor or a jammed load, unless the motor was just starting.'; }
    else if (avg > 1.05 * full) { kind = 'over'; text = 'All three are over full load and nearly equal. Points to too much load or drag.'; }
    else { kind = 'normal'; text = 'The currents are balanced and not above full load. Look for mechanical clues such as noise, vibration or heat.'; }
    return { avg: avg, max: max, min: min, spread: spread, ratio: max / full, none: none, kind: kind, text: text };
  }

  /* Progress is stored with its case and mode, so changing either one starts again at clue 1. */
  function tag(s) { return s.mode + s.mystery; }
  function clueOf(s) { return s.clueFor === tag(s) ? s.clue : 1; }
  function markTag(s) { return tag(s) + pickOf(s) + s.proof; }

  function model(s) {
    var k = CASES[+s.mystery - 1], clue = clueOf(s), all = clue >= 6;
    var open = all && s.mode === 'projector' && s.answerFor === tag(s);
    var marked = all && s.mode === 'solo' && s.markFor === markTag(s) && pickOf(s) !== 'none' && s.proof !== '0';
    var rightFault = pickOf(s) === k.fault, rightProof = k.proof.indexOf(+s.proof) >= 0;
    // Which revealed clues are on the board. Solo at the end shows the clue picked as evidence.
    var weighing = all && s.mode === 'solo', here = weighing ? 'latest' : s.inspect, at = -1, words = [];
    k.clues.slice(0, clue).forEach(function (q, i) {
      if (here !== 'latest' && q[1] !== here) return;
      at = i; words.push('Clue ' + (i + 1) + ' · ' + STEPS[i] + '. ' + q[0]);
    });
    if (weighing && s.proof !== '0') { at = +s.proof - 1; words = [words[at]]; }
    if (here === 'latest') words = words.slice(-1);
    var teach = practice(s.trace), verdict = '';
    if (open) verdict = FAULTS[k.fault] + '. ' + k.why;
    else if (marked && rightFault && rightProof) verdict = 'Correct, and clue ' + s.proof + ' backs it up. ' + FAULTS[k.fault] + '. ' + k.why;
    else if (marked && rightFault) verdict = 'Right fault, but clue ' + s.proof + ' does not prove it on its own. Pick the clue that separates this fault from the others.';
    else if (marked) verdict = 'Not this one. Compare your choice with every clue, then try again.';
    return {
      // d.shown is the only case content the pictures may use.
      number: +s.mystery, kind: k.kind, clue: clue, all: all, shown: k.clues.slice(0, clue), at: at, place: at < 0 ? s.inspect : k.clues[at][1], board: words.join(' ') || 'No clue at this part yet. Reveal the next clue or inspect another part.', run: clue < 3 ? k.run : 'off', turn: clue === 4 ? k.turn : 'none',
      amps: clue > 1 ? k.amps : null, solved: open || (marked && rightFault && rightProof), marked: marked, verdict: verdict,
      teach: teach, chart: CHART[s.trace], step: s.step, p: pattern(s.l1, s.l2, s.l3, s.full), full: STALL.full, stall: STALL
    };
  }

  function f(n, p) { return n.toFixed(p); }
  function reveal(s) { return { clue: Math.min(6, clueOf(s) + 1), clueFor: tag(s), inspect: 'latest', answerFor: '', markFor: '' }; }
  function next(s) { var n = '' + (+s.mystery % CASES.length + 1); return { mystery: n, clue: 1, clueFor: s.mode + n, inspect: 'latest', area: 'none', guess: 'none', proof: '0', markFor: '', answerFor: '' }; }

  /* ---------- words ---------- */
  function left(d) {
    return CAUSES.filter(function (name, i) { return d.chart[i].slice(0, d.step).indexOf('n') < 0; });
  }
  function readChart(s, d) {
    var clue = d.teach.clues[d.step - 1];
    return [['Step', d.step + ' of 6 · ' + STEPS[d.step - 1]], ['Line currents', d.step < 2 ? 'Not read yet' : d.teach.amps.join(', ') + ' A' + (d.step > 2 ? ' (before isolation)' : '')], ['Latest clue', clue[0]], ['Still possible', left(d).join(', ')]];
  }
  function describeChart(s, d) {
    var amps = d.teach.amps, one = amps[0] === 0;
    return 'Step ' + d.step + ' of 6, ' + STEPS[d.step - 1] + '. ' + d.teach.clues[d.step - 1][0] + ' Causes still possible: ' + left(d).join(', ') + '. ' +
      (d.step < 2 ? 'No current waveforms yet.' : 'Current waveforms' + (d.step > 2 ? ' recorded before isolation' : '') + ': ' + (one ? 'L1 is a flat line at 0 A. L2 and L3 are equal and opposite at ' + amps[1] + ' A.' : 'three nearly equal waves, 120 degrees apart, at about ' + amps[1] + ' A.') + ' Dashed lines mark ' + d.full + ' A full load.');
  }
  function readCase(s, d) {
    var list = [['Case', d.number + ' of ' + CASES.length], ['Motor', d.kind], ['Clues shown', d.clue + ' of 6'], ['On the board', d.board]];
    if (d.verdict) list.push([d.solved ? 'Diagnosis' : 'Feedback', d.verdict]);
    else if (d.all) list.push(['Now', s.mode === 'solo' ? 'Pick the fault area, the fault and the clue that best proves it' : 'Present your diagnosis and the evidence for it']);
    return list;
  }
  function describeCase(s, d) {
    return 'Mystery motor case ' + d.number + '. ' + d.kind + '. A motor drives a load, with a starter behind it and a meter in front. ' + d.shown.map(function (q, i) { return 'Clue ' + (i + 1) + ': ' + q[0]; }).join(' ') + (d.verdict ? ' ' + d.verdict : '');
  }

  /* ---------- drawing helpers ---------- */
  function mix(a, b, t) {
    var o = '#';
    for (var i = 1; i < 7; i += 2) {
      var p = parseInt(a.substr(i, 2), 16), q = parseInt(b.substr(i, 2), 16);
      o += ('0' + Math.round(p + (q - p) * Math.max(0, Math.min(1, t))).toString(16)).slice(-2);
    }
    return o;
  }
  function panel(c, x, y, w, h, fill, edge) {
    c.beginPath(); c.rect(x, y, w, h); c.fillStyle = fill; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1; c.stroke(); }
  }

  /* Small painter's-order solid renderer on top of g.project. */
  function scene(c, g, ox, oy, k, yaw) {
    var items = [], cy = Math.cos(yaw), sy = Math.sin(yaw), zero = g.project(0, 0, 0);
    function raw(x, y, z) { return g.project(x * cy + z * sy, y, z * cy - x * sy); }
    function P(x, y, z) { var r = raw(x * k, y * k, z * k); return [ox + r[0], oy + r[1], r[2]]; }
    function N(n) { var r = raw(n[0], n[1], n[2]); return [r[0] - zero[0], r[1] - zero[1], r[2] - zero[2]]; }
    function poly(pts, fill, edge) {
      c.beginPath();
      pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
      c.closePath(); c.fillStyle = fill; c.fill();
      c.strokeStyle = edge || fill; c.lineWidth = edge ? 1 : 0.7; c.stroke();
    }
    function solid(centre, faces) {
      items.push({ z: P(centre[0], centre[1], centre[2])[2], draw: function () {
        faces.map(function (a) {
          var n = N(a.n), pts = a.p.map(function (p) { return P(p[0], p[1], p[2]); });
          return { a: a, n: n, pts: pts, z: pts.reduce(function (t, p) { return t + p[2]; }, 0) / pts.length };
        }).filter(function (q) { return q.n[2] > 0.001; }).sort(function (m, n) { return m.z - n.z; }).forEach(function (q) {
          var light = -0.35 * q.n[0] - 0.7 * q.n[1] + 0.5 * q.n[2];
          poly(q.pts, light > 0.45 ? mix(q.a.col, '#ffffff', (light - 0.45) * 0.7) : mix(q.a.col, '#0d1a21', (0.45 - light) * 0.75), q.a.edge);
          if (q.a.after) q.a.after();
        });
      } });
    }
    return {
      P: P,
      /* The point nearest the viewer, so a leader never ends on a hidden side. */
      near: function (list) { return list.map(function (p) { return P(p[0], p[1], p[2]); }).sort(function (a, b) { return b[2] - a[2]; })[0]; },
      box: function (x, y, z, a, b, d, col, edge) {
        var X = a / 2, Y = b / 2, Z = d / 2;
        function v(i, j, l) { return [x + i * X, y + j * Y, z + l * Z]; }
        solid([x, y, z], [
          { n: [1, 0, 0], p: [v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), v(1, -1, 1)] }, { n: [-1, 0, 0], p: [v(-1, -1, -1), v(-1, 1, -1), v(-1, 1, 1), v(-1, -1, 1)] },
          { n: [0, 1, 0], p: [v(-1, 1, -1), v(1, 1, -1), v(1, 1, 1), v(-1, 1, 1)] }, { n: [0, -1, 0], p: [v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1)] },
          { n: [0, 0, 1], p: [v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)] }, { n: [0, 0, -1], p: [v(-1, -1, -1), v(1, -1, -1), v(1, 1, -1), v(-1, 1, -1)] }
        ].map(function (q) { q.col = col; q.edge = edge; return q; }));
      },
      /* Cylinder along x. o: ribs, turn (deg), stripe colour, cap colour, face(Q, sign) drawn on a visible end. */
      cyl: function (x0, x1, r, col, o) {
        o = o || {};
        var n = o.ribs ? 72 : 24, faces = [], turn = (o.turn || 0) * Math.PI / 180, caps = [[], []], i;
        function pt(j, x) {
          var a = turn + j / n * 2 * Math.PI, R = o.ribs && j % 4 > 1 ? r * 1.09 : r;
          return [x, R * Math.cos(a), R * Math.sin(a)];
        }
        for (i = 0; i < n; i++) {
          var m = turn + (i + 0.5) / n * 2 * Math.PI;
          faces.push({ n: [0, Math.cos(m), Math.sin(m)], p: [pt(i, x0), pt(i, x1), pt((i + 1) % n, x1), pt((i + 1) % n, x0)], col: o.stripe && i % 12 < 3 ? o.stripe : o.ribs && i % 4 !== 2 ? mix(col, '#0d1a21', 0.22) : col });
          caps[0].push(pt(i, x0)); caps[1].push(pt(i, x1));
        }
        [-1, 1].forEach(function (sign, e) {
          var x = e ? x1 : x0;
          faces.push({ n: [sign, 0, 0], p: caps[e], col: o.cap || col, edge: mix(o.cap || col, '#0d1a21', 0.4), after: o.face && function () {
            o.face(function (R, a) { return P(x, R * Math.cos(a), R * Math.sin(a)); }, sign, poly);
          } });
        });
        solid([(x0 + x1) / 2, 0, 0], faces);
      },
      wire: function (pts, col, width, dash, shift) {
        var q = pts.map(function (p) { return P(p[0], p[1], p[2]); });
        items.push({ z: q.reduce(function (t, p) { return t + p[2]; }, 0) / q.length, draw: function () {
          c.save(); c.lineCap = c.lineJoin = 'round'; c.beginPath();
          q.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
          c.strokeStyle = col; c.lineWidth = width; c.stroke();
          if (dash) { c.setLineDash([4, 14]); c.lineDashOffset = shift; c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, width * 0.45); c.stroke(); }
          c.restore();
        } });
      },
      flush: function () { items.sort(function (a, b) { return a.z - b.z; }).forEach(function (i) { i.draw(); }); items = []; }
    };
  }
  function wrap(c, text, width, size, bold) {
    c.font = (bold ? '700 ' : '500 ') + size + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
    var lines = [], line = '';
    text.split(' ').forEach(function (word) {
      var t = line ? line + ' ' + word : word;
      if (line && c.measureText(t).width > width * 0.94) { lines.push(line); line = word; } else line = t;
    });
    lines.push(line);
    return lines;
  }
  function para(c, g, text, x, y, width, size, colour, bold) {
    var lines = wrap(c, text, width, size, bold);
    lines.forEach(function (t, i) { g.text(t, x, y + i * size * 1.3, colour, size, 'left', bold); });
    return y + lines.length * size * 1.3;
  }
  /* Largest size that fits the box. */
  function fit(c, text, width, height, max, min) {
    var size = max;
    while (size > min && wrap(c, text, width, size, false).length * size * 1.3 > height) size -= 1;
    return size;
  }

  /* ---------- 2D: waveforms and symptom-to-cause chart ---------- */
  function drawChart(c, w, h, s, d, g) {
    var wide = w > 560, m = wide ? 16 : 6, amps = d.teach.amps, known = d.step > 1, one = amps[0] === 0;
    var waveW = wide ? w * 0.36 : w - 2 * m, waveH = wide ? h - 20 : h * 0.4, peak = Math.max.apply(null, amps);
    var cx = wide ? m + waveW + 20 : m, cw = w - cx - m, cy = wide ? 10 : waveH + 12, ch = h - cy - 6;

    // One axis per phase, so a missing phase is obvious.
    panel(c, m, 6, waveW, waveH, '#ffffff', LINE);
    g.text('Line currents', m + 8, 20, INK, wide ? 14 : 12, 'left', true);
    g.text(!known ? 'not read yet' : d.step > 2 ? 'before isolation' : 'simulated', m + waveW - 8, 20, SOFT, 12, 'right');
    var rowH = (waveH - 34) / 3, gx = m + 34, gw = waveW - 34 - (wide ? 70 : 62);
    PHASES.forEach(function (ph, i) {
      var y = 34 + rowH * (i + 0.5), a = known ? rowH * 0.4 * amps[i] / peak : 0;
      var shift = one ? (i === 2 ? 180 : 0) : i * 120;
      g.text(ph[0], m + 17, y, INK, 13, 'center', true);
      g.line(gx, y, gx + gw, y, '#b7c3c9', 1);
      function wave(size, off, colour, width, dash) {
        c.save(); c.beginPath(); if (dash) c.setLineDash([4, 5]);
        for (var j = 0; j <= 80; j++) { var yy = y - size * Math.sin((j / 80 * 720 - off) * Math.PI / 180); if (j) c.lineTo(gx + gw * j / 80, yy); else c.moveTo(gx, yy); }
        c.strokeStyle = colour; c.lineWidth = width; c.stroke(); c.restore();
      }
      if (!known) return;
      // Heights are scaled within each example, so full load is marked to show the real size.
      var mark = rowH * 0.4 * d.full / peak;
      c.save(); c.setLineDash([2, 4]); g.line(gx, y - mark, gx + gw, y - mark, SOFT, 1); g.line(gx, y + mark, gx + gw, y + mark, SOFT, 1); c.restore();
      if (!amps[i]) wave(rowH * 0.36, 0, '#8fa0a9', 1.3, true);
      wave(a, shift, INK, i === 1 ? 5 : 3.6); wave(a, shift, ph[1], i === 1 ? 2.6 : 2.6);
      var px = gx + gw * s.phase / 360, py = y - a * Math.sin((2 * s.phase - shift) * Math.PI / 180);
      g.dot(px, py, 5, INK); g.dot(px, py, 3, ph[1]);
      g.text(amps[i] + ' A', m + waveW - 8, y - (amps[i] ? 0 : 7), amps[i] ? INK : HOT, wide ? 15 : 13, 'right', true);
      if (!amps[i]) g.text('missing', m + waveW - 8, y + 9, HOT, 12, 'right', true);
    });

    // Chart: causes down the side, evidence steps across the top.
    var nameW = wide ? 146 : 112, headH = wide ? 40 : 22, noteH = wide ? 72 : 0, cell = (cw - nameW) / 6, rh = (ch - headH - noteH) / 5;
    if (wide) g.text('Cause', cx + 4, cy + headH / 2, INK, 14, 'left', true);
    else g.text('Cause / step', cx + 2, cy + headH / 2, INK, 12, 'left', true);
    for (var j = 0; j < 6; j++) {
      var hx = cx + nameW + cell * (j + 0.5), on = j < d.step;
      if (j === d.step - 1) panel(c, hx - cell / 2 + 1, cy, cell - 2, headH + rh * 5, '#fbeee5', COPPER);
      g.text('' + (j + 1), hx, cy + (wide ? 12 : headH / 2), on ? INK : '#5b6a72', wide ? 15 : 13, 'center', true);
      if (wide && cell >= 48) g.text(HEADS[j], hx, cy + 29, on ? INK : '#5b6a72', 12);
    }
    CAUSES.forEach(function (name, i) {
      var y = cy + headH + rh * (i + 0.5), row = d.chart[i], out = row.slice(0, d.step).indexOf('n') >= 0;
      g.line(cx, y - rh / 2, cx + cw, y - rh / 2, LINE, 1);
      g.text(name, cx + 4, y, out ? '#66757d' : INK, wide ? 14 : 12, 'left', !out);
      if (out) g.line(cx + 4, y, cx + Math.min(nameW - 6, name.length * (wide ? 7.2 : 6.2)), y, '#66757d', 1.2);
      for (var q = 0; q < d.step; q++) {
        var x = cx + nameW + cell * (q + 0.5), v = row.charAt(q), r = Math.min(cell, rh) * 0.24;
        if (v === 'y') { g.line(x - r, y, x - r * 0.25, y + r * 0.8, GOOD, 3); g.line(x - r * 0.25, y + r * 0.8, x + r, y - r * 0.8, GOOD, 3); }
        else if (v === 'n') { g.line(x - r * 0.8, y - r * 0.8, x + r * 0.8, y + r * 0.8, HOT, 3); g.line(x + r * 0.8, y - r * 0.8, x - r * 0.8, y + r * 0.8, HOT, 3); }
        else if (v === 'm') g.text('?', x, y, SOFT, 16, 'center', true);
        else if (q !== 2) g.dot(x, y, 2, '#9aa8af');
      }
    });
    if (d.step > 2) {
      // Isolation is a gate, not evidence for a cause.
      var lx = cx + nameW + cell * 2.5, ly = cy + headH + rh * 2.5, u = Math.min(cell * 0.32, 13);
      c.beginPath(); c.arc(lx, ly - u * 0.5, u * 0.62, Math.PI, 0); c.strokeStyle = HOT; c.lineWidth = 3; c.stroke();
      panel(c, lx - u, ly - u * 0.5, u * 2, u * 1.6, HOT); g.dot(lx, ly + u * 0.25, u * 0.24, '#fff');
    }
    if (wide) {
      g.line(cx, cy + ch - noteH, cx + cw, cy + ch - noteH, LINE, 1);
      var note = 'Step ' + d.step + '. ' + d.teach.clues[d.step - 1][0];
      para(c, g, note, cx + 4, cy + ch - noteH + 16, cw - 8, fit(c, note, cw - 8, noteH - 8, 16, 12), INK, false);
    }
  }

  /* ---------- 3D: Mystery motor ---------- */
  var spots = []; // centres of the parts last drawn, for taps
  function drawCase(c, w, h, s, d, g) {
    var wide = w > 560, big = s.mode === 'projector', pw = wide ? Math.min(w * 0.42, 460) : w, ph = wide ? h : Math.max(116, h * 0.39);
    var sw = wide ? w - pw : w, sh = wide ? h : h - ph, k = Math.min(sw / 400, (sh - 50) / 215), S = scene(c, g, sw * 0.5, sh * 0.5 + 4, k, 0.5);
    var place = d.place, live = d.run !== 'off', hum = d.run === 'hum' ? 3 * Math.sin(s.phase * Math.PI / 15) : 0;
    var hand = Math.sin(s.phase * Math.PI / 180), turn = d.run === 'run' ? 2 * s.phase : hum;
    if (d.turn === 'free' || d.turn === 'jam') turn = 50 * hand;
    if (d.turn === 'rough') turn = Math.round(hand * 4) * 9;
    var loadTurn = d.turn === 'none' ? turn : d.turn === 'free' ? turn : d.turn === 'jam' ? 0 : -turn * 0.6;
    function lit(id, col) { return place === id ? mix(col, '#f0b23c', 0.42) : col; }

    var floor = [[-170, 60, -95], [170, 60, -95], [170, 60, 95], [-170, 60, 95]].map(function (p) { return S.P(p[0], p[1], p[2]); });
    c.beginPath(); floor.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fillStyle = '#dfe7ea'; c.fill(); c.strokeStyle = LINE; c.lineWidth = 1; c.stroke();

    // Motor
    S.box(-50, 52, 0, 90, 14, 66, '#5e6f78');
    S.cyl(-92, -8, 38, lit('motor', '#4f8296'), { ribs: true });
    S.cyl(-120, -92, 41, lit('motor', '#8a9aa2'), { cap: '#28363d', face: function (Q, sign, poly) {
      if (sign > 0) return;
      for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3 + turn * Math.PI / 180; poly([Q(6, a), Q(33, a - 0.16), Q(34, a + 0.2), Q(6, a + 0.5)], '#9fb1ba'); }
      [16, 29, 38].forEach(function (r) {
        c.beginPath(); for (i = 0; i <= 30; i++) { var p = Q(r, i * Math.PI / 15); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }
        c.strokeStyle = '#dbe4e8'; c.lineWidth = 1.2; c.stroke();
      });
    } });
    S.cyl(-8, 4, 40, lit('motor', '#7b8d96'));
    S.box(-52, -48, 0, 38, 20, 32, '#6b7d86', '#33434b');
    // Shaft, coupling, load. A coupling gap opens only when a revealed clue says it is apart.
    var apart = d.clue === 4 && /coupling apart/.test(d.shown[3][0]) ? 9 : 0;
    S.cyl(4, 34 - apart, 8, '#c4ced3', { turn: turn, stripe: '#2b3a42' });
    S.cyl(34 - apart, 44 - apart, 20, '#e0a63a', { turn: turn, stripe: '#8a5a10' });
    S.cyl(45 + apart, 55 + apart, 20, '#d0963a', { turn: loadTurn, stripe: '#7a4f0c' });
    S.cyl(55 + apart, 84, 8, '#c4ced3', { turn: loadTurn, stripe: '#2b3a42' });
    S.box(118, 12, 0, 68, 94, 74, lit('load', '#7c97a3'), '#33505c');
    // Starter on its stand
    S.box(-30, 40, -84, 12, 40, 12, '#5e6f78');
    S.box(-30, -30, -84, 74, 100, 26, lit('starter', '#d3dbdf'), '#71828b');
    S.wire([[-52, -58, 0], [-52, -78, -20], [-40, -78, -62], [-34, -60, -70]], COPPER, 4, live, -s.phase / 360 * 54);
    // Meter in front
    S.box(-30, 40, 84, 84, 40, 16, lit('meter', '#e8b93a'), '#7a5a0c');
    S.flush();

    var st = S.P(-30, -30, -70), mt = S.P(-30, 40, 93), mo = S.near([[-104, -38, 14], [-104, -38, -14]]), ld = S.P(118, -20, 0);
    spots = [['starter', st], ['meter', mt], ['motor', mo], ['load', ld]].map(function (q) { return [q[0], q[1][0] / w, q[1][1] / h]; });
    var lamp = S.P(-30, -66, -70);
    g.dot(lamp[0], lamp[1], 6 * k + 2, INK); g.dot(lamp[0], lamp[1], 5 * k + 1, live ? '#39b36a' : '#8b9aa2');
    if (d.clue > 2) {
      var u = 9 * k + 4;
      c.beginPath(); c.arc(st[0], st[1] - u * 0.4, u * 0.6, Math.PI, 0); c.strokeStyle = HOT; c.lineWidth = 3; c.stroke();
      panel(c, st[0] - u, st[1] - u * 0.4, u * 2, u * 1.5, HOT); g.dot(st[0], st[1] + u * 0.3, u * 0.25, '#fff');
    }
    if (d.turn !== 'none') {
      var a0 = S.P(20, -30, -14), a1 = S.P(20, -34, 0), a2 = S.P(20, -26, 20);
      c.beginPath(); c.moveTo(a0[0], a0[1]); c.quadraticCurveTo(a1[0], a1[1] - 8 * k, a2[0], a2[1]); c.strokeStyle = TEAL; c.lineWidth = 3; c.stroke();
      g.arrow(a1[0], a1[1], a2[0], a2[1], TEAL, 3);
    }
    if (d.run === 'hum') [1, 2].forEach(function (n) {
      var q = S.P(-52, -4, 40), r = (14 + n * 9 + 2 * Math.sin(s.phase * Math.PI / 30)) * k;
      c.beginPath(); c.arc(q[0], q[1], r, -0.7, 0.7); c.strokeStyle = COPPER; c.lineWidth = 2.5; c.stroke();
      c.beginPath(); c.arc(q[0], q[1], r, Math.PI - 0.7, Math.PI + 0.7); c.stroke();
    });

    // Labels, then the meter display as a readable tag that shows revealed clues only.
    var top = [{ id: 'starter', text: d.clue > 2 ? 'Starter: locked off' : 'Starter', at: S.P(-30, -80, -84) }, { id: 'load', text: 'Driven load', at: S.P(118, -35, 0) }];
    top.sort(function (a, b) { return a.at[0] - b.at[0]; }).forEach(function (l, i) {
      var x = sw * (i + 0.5) / 2; g.line(x, 22, l.at[0], l.at[1], SOFT, 1.3); g.dot(l.at[0], l.at[1], 3, SOFT); g.text(l.text, x, 13, place === l.id ? COPPER : INK, 12, 'center', true);
    });
    var latest = null, i;
    for (i = 0; i < d.clue; i++) if (d.shown[i][1] === 'meter') latest = d.shown[i];
    var low = [{ id: 'motor', text: 'Motor', at: mo }, { id: 'meter', text: 'Meter: ' + (!latest ? 'blank' : (7 + latest[2].join(' · ').length) * 7 < sw * 0.66 ? latest[2].join(' · ') : 'see clue ' + (latest === d.shown[1] ? 2 : 5)), at: mt }];
    low.sort(function (a, b) { return a.at[0] - b.at[0]; }).forEach(function (l, i) {
      // The meter tag needs the wider share of the row.
      var share = low[0].id === 'meter' ? 0.68 : 0.32, x = i ? sw * (share + 1) / 2 : sw * share / 2;
      g.line(x, sh - 19, l.at[0], l.at[1], SOFT, 1.3); g.dot(l.at[0], l.at[1], 3, SOFT); g.text(l.text, x, sh - 10, place === l.id ? COPPER : INK, 12, 'center', true);
    });

    // Clue board
    var bx = wide ? sw : 2, by = wide ? 6 : sh + 2, bw = wide ? pw - 8 : w - 4, bh = wide ? h - 12 : ph - 4, x = bx + 10, tw = bw - 20;
    panel(c, bx, by, bw, bh, '#ffffff', d.solved ? GOOD : LINE);
    g.text('Case ' + d.number, x, by + 15, INK, wide ? 18 : 13, 'left', true);
    var chip = wide ? 26 : 22, cx0 = bx + bw - 8 - chip * 6;
    for (i = 0; i < 6; i++) {
      var on = i < d.clue, X = cx0 + chip * i;
      panel(c, X + 1, by + 5, chip - 3, chip - 3, i === d.at ? COPPER : on ? INK : '#eef2f4', on ? INK : '#8b9aa2');
      g.text('' + (i + 1), X + chip / 2 - 0.5, by + 5 + (chip - 3) / 2, i === d.at ? '#14232b' : on ? '#ffffff' : SOFT, 12, 'center', true);
    }
    var y0 = by + chip + 16, body = d.verdict || d.board;
    if (!wide) {
      var space = by + bh - y0 + 2, fits = function (t) { return wrap(c, t, tw, 12, false).length * 15.6 <= space; };
      if (!d.verdict && d.at >= 0 && !fits(body)) body = 'Clue ' + (d.at + 1) + ' · ' + STEPS[d.at] + '. ' + d.shown[d.at][0]; // earlier ones stay in the readout
      var size = fit(c, body, tw, space, big ? 18 : 15, 12);
      // A long reason does not fit a phone board. The readout below carries it in full.
      if (d.verdict && wrap(c, body, tw, size, false).length * size * 1.3 > by + bh - y0 + 2) {
        body = d.solved ? FAULTS[CASES[d.number - 1].fault] + '. The reason is in the readout.' : 'Not proved yet. See the feedback in the readout.';
        size = big ? 18 : 15;
      }
      para(c, g, body, x, y0, tw, size, d.solved ? GOOD : INK, false);
      return;
    }
    // Wide board: large latest clue, then the earlier evidence as short notes.
    y0 = para(c, g, d.kind, x, y0 + 4, tw, 13, SOFT, false) + 10;
    var listH = d.clue * 21 + 4, room = by + bh - y0 - listH - 6;
    para(c, g, body, x, y0, tw, fit(c, body, tw, room, big ? 24 : 18, 12), d.solved ? GOOD : INK, false);
    var ly = by + bh - listH;
    g.line(x, ly - 4, x + tw, ly - 4, LINE, 1);
    for (i = 0; i < d.clue; i++) {
      g.text((i + 1) + '  ' + STEPS[i], x, ly + 8 + i * 21, i === d.at ? '#8a3f0f' : INK, 13, 'left', true);
      if (tw > 300) g.text(d.shown[i][2].join(' · '), x + tw, ly + 8 + i * 21, SOFT, 12, 'right');
    }
  }
  function tapCase(x, y) {
    var best = null, near = 0.02;
    spots.forEach(function (p) { var e = (p[1] - x) * (p[1] - x) + (p[2] - y) * (p[2] - y); if (e < near) { near = e; best = p[0]; } });
    return { inspect: best || 'latest' };
  }

  function solo(s) { return s.mode === 'solo'; }
  function done(s) { return clueOf(s) >= 6; }
  ECD.lab({
    id: 'mch-11',
    outcome: 'The apprentice can follow a methodical fault-finding path, match symptoms and test readings to likely mechanical or electrical faults, and justify the diagnosis.',
    term: 'Single-phasing means a three-phase motor has lost one supply phase. A diagnosis is the fault you name, backed by evidence.',
    topic: 'motor fault finding',
    mapping: 'UEEEL0024 Element 2, PC 2.2, 2.3, 2.4 and 2.6. Element 3, PC 3.3 (justification documented). KE: safe testing methods, mechanical faults and symptoms, driven load and coupling faults, electrical faults and symptoms. PE: identifying faults and faulty components in single and three phase motors. Course activity: “Mystery motor — Find the mystery fault”.',
    notes: [
      { title: 'Follow a path, do not guess', body: ['Get the report. Look at the readings already supplied. Isolate and prove dead. Check the mechanical side. Test the windings. Then check the parts that feed the motor.', 'Each clue should rule something out. Stop when the evidence supports one fault, then write down why.'] },
      { title: 'Safety comes before testing', body: ['Isolate, lock off and tag out, prove–test–prove, and verify isolation before resistance tests, insulation tests or touching the shaft. Confirm capacitors are discharged where fitted.', 'Any live clamp-meter readings are taken only under WHS live-testing procedures and AS/NZS 4836:2023, by authorised, competent people. Readings here are supplied by the simulation. This is not a live-work procedure.'] },
      { title: 'Mechanical faults and symptoms', body: ['Worn bearing: rumbling or grinding, vibration, a hot housing, rough or stiff rotation. Coupling out of line: vibration and worn coupling rubber. Jammed load: the shaft will not turn and current is very high.', 'With the set isolated and the coupling apart, you can tell a motor problem from a load problem.'] },
      { title: 'Electrical faults and symptoms', body: ['Lost supply phase: one line at 0 A, high current in the other two, a hum and no start. Open winding: in a star motor it can look the same, so test the windings and the supply path. Winding to frame: low insulation resistance and tripping protection.', 'Single-phase motors: a failed start capacitor or an open centrifugal switch can both leave the motor humming. Machine controls: if the contactor never closes, the motor may be fine. A thermal overload that trips is a clue, not the fault itself.'] },
      { title: 'Supplied readings and the stall model', body: ['The Calc exercise gives 0 A, 38 A and 37 A as supplied readings. Use them to practise spotting the pattern. They are not worked out from a motor model, and the exercise gives no locked-rotor data to check them against.', 'The simulated cases use a simple standstill model on ' + LINE_V + ' V. A ' + STALL.full + ' A star motor is assumed to draw ' + STALL.multiple + ' × ' + STALL.full + ' = ' + STALL.balanced + ' A in each line when stalled on all three phases. With one line dead, two windings are in series across the other two lines. Each of those lines carries √3 ÷ 2 × ' + STALL.balanced + ' = ' + f(STALL.single, 2) + ' A, shown as ' + LEG + ' A.', 'An open winding in a star motor with no neutral leaves the same series path, so it gives the same currents. The six times figure is illustrative. Use the maker’s locked-rotor data for a real motor.'] },
      { title: 'Supply and standards', body: [AU.note, AU.standard, AU.otherStandard].filter(Boolean).concat('The three-phase stall model uses the ' + PHASE_V + '/' + LINE_V + ' V nominal supply at ' + HZ + ' Hz.') },
      { title: 'On the job', body: ['Record the readings, what each test ruled out, the fault you found and the reason. The next person should be able to follow your thinking.', 'A blown fuse or tripped overload has a cause. Replacing or resetting it without finding out why is not a diagnosis.'] }
    ],
    state: { trace: 'supply', step: 2, mode: 'projector', mystery: '1', clue: 1, clueFor: 'projector1', inspect: 'latest', area: 'none', guess: 'none', proof: '0', markFor: '', answerFor: '', l1: EXERCISE.l1, l2: EXERCISE.l2, l3: EXERCISE.l3, full: EXERCISE.full },
    controls: [
      { key: 'trace', label: 'Example', options: [['supply', 'Lost supply phase'], ['winding', 'Open winding'], ['jam', 'Jammed load'], ['bearing', 'Worn bearing']], parts: ['teach'] },
      { label: 'Next clue', action: function (s) { return { step: Math.min(6, s.step + 1) }; }, parts: ['teach'] },
      { label: 'Back one clue', action: function (s) { return { step: Math.max(1, s.step - 1) }; }, parts: ['teach'] },

      { key: 'mode', label: 'Who is using it', options: [['projector', 'Class on projector'], ['solo', 'Solo practice']], parts: ['rig'] },
      { key: 'mystery', label: 'Case', options: CASES.map(function (k, i) { return ['' + (i + 1), '' + (i + 1)]; }), parts: ['rig'], show: function (s) { return !solo(s); } },
      { key: 'inspect', label: 'Inspect', options: [['latest', 'Latest clue'], ['motor', 'Motor'], ['starter', 'Starter'], ['meter', 'Meter'], ['load', 'Load']], parts: ['rig'], show: function (s) { return !(solo(s) && done(s)); } },
      { label: 'Reveal next clue', action: reveal, parts: ['rig'], show: function (s) { return !done(s); } },
      { label: 'Show or hide diagnosis', action: function (s) { return { answerFor: s.answerFor === tag(s) ? '' : tag(s) }; }, parts: ['rig'], show: function (s) { return !solo(s) && done(s); } },
      { key: 'area', label: 'Fault area', options: AREAS.map(function (a) { return [a[0], a[1]]; }), parts: ['rig'], show: function (s) { return solo(s) && done(s); } }
    ].concat(AREAS.map(function (a) {
      return { key: 'guess', label: 'Your diagnosis', options: a[2].map(function (id) { return [id, FAULTS[id]]; }), parts: ['rig'], show: function (s) { return solo(s) && done(s) && s.area === a[0]; } };
    }), [
      { key: 'proof', label: 'Best clue', options: STEPS.map(function (n, i) { return ['' + (i + 1), '' + (i + 1)]; }), parts: ['rig'], show: function (s) { return solo(s) && done(s); } },
      { label: 'Check my diagnosis', action: function (s) { return { markFor: markTag(s) }; }, parts: ['rig'], show: function (s) { return solo(s) && done(s) && pickOf(s) !== 'none' && s.proof !== '0' && !model(s).solved; } },
      { label: 'Next mystery', action: next, parts: ['rig'], show: function (s) { return solo(s) && (!done(s) || model(s).solved); } },

      { key: 'l1', label: 'L1 reading', min: 0, max: 140, step: 1, unit: 'A', parts: ['calc'] },
      { key: 'l2', label: 'L2 reading', min: 0, max: 140, step: 1, unit: 'A', parts: ['calc'] },
      { key: 'l3', label: 'L3 reading', min: 0, max: 140, step: 1, unit: 'A', parts: ['calc'] },
      { key: 'full', label: 'Full-load current', min: 5, max: 60, step: 1, unit: 'A', parts: ['calc'] }
    ]),
    model: model, speed: 60, step: 15,
    teach: {
      lead: 'Build the case one clue at a time. The chart rules causes out while the waveforms show what each line was doing.',
      caption: 'Tick = fits. Question mark = still possible. Cross = ruled out. Padlock = isolated and proved dead. L1 red, L2 white, L3 dark blue. With L1 missing, L2 and L3 are equal and opposite. Dashed lines mark ' + STALL.full + ' A full load. Wave heights are scaled within each example, so compare the numbers between examples. Readings are simulated and illustrative.',
      hint: 'Compare Lost supply phase with Open winding. They look the same until the winding and parts tests.',
      draw: drawChart, read: readChart, describe: describeChart
    },
    rig: {
      studio: { make: 'createDiagnostic' },
      title: 'Mystery motor — Find the mystery fault',
      lead: 'Projector: the instructor picks a case and reveals clues while the class inspects and presents a diagnosis. Solo: reveal the clues yourself, then name the fault and the best evidence.',
      caption: 'Simulated cases with illustrative readings. Stalled three-phase motors use a locked-rotor current of ' + STALL.multiple + ' times full load, a teaching assumption. The motor, starter, meter and load show only what has been revealed. Currents were recorded before isolation. Every check from clue 3 onwards is on an isolated motor. Movement is not to speed.',
      hint: 'Tap the motor, starter, meter or load to see its latest clue, or use Inspect.',
      draw: drawCase, read: readCase, describe: describeCase, tap: tapCase
    },
    calc: {
      title: 'Work from readings to a diagnosis',
      intro: 'Supplied exercise: a three-phase motor hums and will not start. The supplied clamp readings are L1 = 0 A, L2 = 38 A and L3 = 37 A. Full-load current is 20 A. What fault is likely?',
      basis: 'The exercise readings are supplied. The stall model is separate and illustrative. These are teaching guides only, not pass limits. Check AS/NZS and IEC requirements separately. Live readings are only for authorised, competent people under WHS live-testing procedures and AS/NZS 4836:2023.',
      steps: [
        { title: 'Compare each line with full load', math: 'L1: 0 ÷ 20 = 0,  L2: 38 ÷ 20 = 1.90,  L3: 37 ÷ 20 = 1.85', say: 'L1 carries nothing. L2 and L3 carry nearly twice full-load current.' },
        { title: 'Match the pattern', math: '0 A in L1 + high current in L2 and L3 = single-phasing', say: 'One supply phase looks lost. The motor cannot make a proper rotating field, so it hums and heats up. This is the likely fault, not yet proved.', answer: true },
        { title: 'Make it safe before going further', math: 'Isolate → lock off and tag out → prove–test–prove → verify isolation', say: 'This comes before any further testing.' },
        { title: 'Rule out a mechanical jam', math: 'Shaft turns freely → not jammed', say: 'After lock-out, check by hand that the shaft turns freely. Where fitted, check that capacitors are discharged and test the centrifugal switch.' },
        { title: 'Find the break and justify it', math: 'Check the L1 supply fuse and L1 contactor pole', say: 'In a star motor an open winding can also stop L1, so good winding readings plus an open fuse or pole prove the fault is in the supply path. Record the readings and the reason.' },
        { title: 'Compare with a modelled stall', math: 'Z = ' + LINE_V + ' ÷ (√3 × ' + STALL.balanced + ') = ' + f(STALL.z, 3) + ' Ω,  I = ' + LINE_V + ' ÷ (2 × ' + f(STALL.z, 3) + ') = ' + f(STALL.single, 1) + ' A', say: 'This is a separate model, not the exercise readings. It assumes a ' + STALL.full + ' A star motor at standstill that would draw ' + STALL.multiple + ' × ' + STALL.full + ' = ' + STALL.balanced + ' A on three phases. The pattern is the same: one line at 0 A and two equal high currents. The size depends on the real motor and supply.' }
      ],
      sum: function (s, d) {
        return 'Compared with ' + s.full + ' A full load: L1 ' + f(s.l1 / s.full, 2) + ' times, L2 ' + f(s.l2 / s.full, 2) + ' times, L3 ' + f(s.l3 / s.full, 2) + ' times. Average = (' + s.l1 + ' + ' + s.l2 + ' + ' + s.l3 + ') ÷ 3 = ' + f(d.p.avg, 1) + ' A';
      },
      // While the worked exercise is still being solved, its own readings must not name the fault first.
      status: function (s, d) {
        var same = Object.keys(EXERCISE).every(function (k) { return s[k] === EXERCISE[k]; });
        return same && !(s.calcStep >= 1) ? 'These are the exercise readings. Decide what the pattern points to, then show the next line.' : d.p.text;
      }
    },
    check: [
      { prompt: 'What is the first safety step before testing a suspect motor?', options: [['a', 'Measure the winding resistance to see if it is safe'], ['b', 'Press stop and turn the shaft by hand'], ['c', 'Isolate, lock off and tag out, prove dead and verify isolation (prove–test–prove)']], answer: 'c',
        right: 'Isolate, lock off and tag out (LOTO), prove dead and verify isolation (prove–test–prove).',
        wrong: { a: 'A resistance test comes later. First isolate, lock off and tag out (LOTO), prove dead and verify isolation (prove–test–prove).', b: 'A stop button is not isolation, and the motor could restart. First isolate, lock off and tag out (LOTO), prove dead and verify isolation (prove–test–prove).' } },
      { prompt: 'Name two symptoms of bearing wear.', options: [['a', 'Rumbling or grinding noise'], ['b', 'Vibration'], ['c', 'One line reading 0 A'], ['d', 'Hot bearing housing'], ['e', 'Rough or stiff shaft rotation'], ['f', 'A winding reading open circuit']], answers: ['a', 'b', 'd', 'e'],
        right: 'Any two of these are correct: noise (rumbling or grinding), vibration, hot bearing housing, rough or stiff shaft rotation.',
        wrong: { c: 'One line at 0 A points to an electrical break, such as a lost supply phase. Think about what you would hear or feel.', f: 'That is a winding fault. Think about what you would hear or feel at the shaft and housing.' } },
      { prompt: 'The three windings read 2.0 Ω, 2.0 Ω and open circuit. What fault is likely?', options: [['a', 'Open-circuit winding'], ['b', 'Worn bearing'], ['c', 'Balanced, healthy windings'], ['d', 'Shorted turns in all three windings']], answer: 'a',
        right: 'Open-circuit winding. Two windings match at 2.0 Ω and the third has no continuous path.',
        wrong: { b: 'A bearing is mechanical and does not change winding resistance. An open-circuit reading means an open-circuit winding.', c: 'Healthy windings would give three nearly equal readings. This one is an open-circuit winding.', d: 'Shorted turns lower the resistance. An open-circuit reading means there is no path, so it is an open-circuit winding.' } }
    ]
  });
  // Reset view must not part a diagnosis from its case. The case and its clues stay together with it. Reset all still clears them.
  var CASE_STATE = ['mode', 'mystery', 'clue', 'clueFor'], lesson = ECD.lessons['mch-11'];
  lesson.resets = lesson.resets.filter(function (key) { return CASE_STATE.indexOf(key) < 0; });
})();
