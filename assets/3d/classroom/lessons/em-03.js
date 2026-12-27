/* LESSON-EM-03 · Inductance and back-EMF. Content only; the shell does the rest. */
(function (root) {
  'use strict';
  var ECD = root.ECD, L = ECD.inductance, plain = ECD.induction.plain;

  ECD.viz.preset('em-03-rise', {});
  ECD.viz.preset('em-03-core', { tilt: 20 });

  ECD.lessons = ECD.lessons || {};
  ECD.lessons['em-03'] = {
    id: 'em-03',
    code: 'LESSON-EM-03',
    title: ECD.course.ready['em-03'].title,
    outcome: "The apprentice can explain self-induction and back-EMF, state what changes an inductor's inductance, and calculate the induced voltage when current changes.",
    term: 'An inductor is a coil. Inductance (L), in henries (H), is how strongly it opposes a change in its own current. Back-EMF is the voltage it makes to do that.',
    topic: 'general physics',
    motion: L.motion,
    buildView: 'buildInductor',
    resets: ['core', 'turns', 'amps', 'time', 'mode', 't', 'started', 'swap', 'angle', 'rigLabels', 'rigExploded', 'rigCutaway'],
    state: { core: 'iron', turns: 200, amps: 5, time: 0.01, mode: 'rise', t: 0.02, started: false, swap: 1, angle: 30, rigLabels: true, rigExploded: false, rigCutaway: false },

    teach: {
      view: 'circuit',
      visual: { engine: 'rl-rise', preset: 'em-03-rise' },
      lead: 'A DC supply, switch, 25 ohm resistance and coil in one loop, with graphs of current and back-EMF.',
      captions: {
        rise: 'A DC supply is switched on at 0 s. The dashed lines mark one time constant (τ), when the current reaches 63% of its final value. Copper is current. Purple is back-EMF. More teal lines mean more magnetic field. Slow motion: 1 second on screen is ' + L.MODES.rise.scale + ' s. Not to scale.',
        fall: 'The worked example. The supply forces the current down evenly to 0 A in the time you set. This is a different case from the curved rise. Slow motion: 1 second on screen is ' + L.MODES.fall.scale + ' s. Not to scale.'
      },
      stillCaptions: {
        rise: 'A DC supply is switched on at 0 s. The dashed lines mark one time constant (τ), when the current reaches 63% of its final value. The dots show the time picked. Not to scale.',
        fall: 'The worked example. The supply forces the current down evenly to 0 A in the time you set. This is a different case from the curved rise. The dots show the time picked. Not to scale.'
      },
      hint: 'Pick Rising or Falling, then Play. Both pictures share the same coil and time.',
      notes: [
        { title: 'Self-induction: a coil fights change', body: ['Current through a coil makes a magnetic field. When the current changes, that field changes and induces a voltage in the same coil. This is self-induction. The voltage is called back-EMF.', 'Back-EMF opposes the change in current, not the current itself. Current rising: it pushes against the current. Current falling: it tries to keep the current going. Steady current: no back-EMF.'] },
        { title: 'Why the current curves up', body: ['In this DC circuit the supply voltage is shared: supply = voltage across the resistance + back-EMF size. At switch-on there is no current, so the back-EMF equals the whole supply.', 'As the current rises, the resistance takes more and the back-EMF shrinks. After one time constant, τ = L ÷ R, the current is at 63% of its final value. After about five it is almost steady. More inductance makes the back-EMF last longer here. It does not start any higher.'] },
        { title: 'What gives a coil more inductance', body: ['More turns. An iron (magnetic) core in place of air. A larger core area. The same turns wound closer together.', 'Mutual inductance is the same effect between two coils: a changing current in one induces a voltage in the other. A transformer works this way.'] },
        { title: 'On the job', body: ['Switching off a contactor or relay coil can make a small arc at the contact that opens. Opening the contact tries to stop the coil current suddenly. The coil opposes that sudden change, and its back-EMF can push the voltage across the opening gap high enough to arc.', 'This explains what you may see. It is not an instruction to work on or test live equipment.'] }
      ],
      mapping: 'Goes further than the course activity “Move a coil” in LESSON-EM-02, where the change in flux came from movement. Leads on to LESSON-AC-03, inductive reactance. Unit mapping: UEE30820. UEEEL0021, inductance: self-induction, inductance, mutual inductance, time constants, physical parameters, and the relationship between load voltage, current and self-induced EMF in a DC circuit with inductance.'
    },

    calc: {
      title: 'Calculate self-induced EMF',
      intro: 'A 0.5\u00a0H coil carries 5 A. The current falls to 0 A in 0.01 s. Find the size of the self-induced EMF.',
      steps: [
        { title: 'Write down what you know', math: 'L = 0.5 H,  ΔI = 5 A,  Δt = 0.01 s', say: 'L is inductance in henries. Δ (delta) means “change in”. The current goes from 5 A to 0 A, a change of 5 A.' },
        { title: 'Choose the formula', math: 'e = L × ΔI ÷ Δt', say: 'e is the average self-induced EMF, in volts. This gives the size only.' },
        { title: 'Put the numbers in and work it out', math: 'e = ' + L.sum(0.5, 5, 0.01), say: 'The average back-EMF is ' + plain(L.size(0.5, 5, 0.01)) + ' V. It opposes the fall, so it tries to keep the current going.', answer: true },
        { title: 'Find the time constant, with 25 Ω in the circuit', math: 'τ = L ÷ R = ' + L.tauSum(0.5, 25), say: 'τ (tau) is about something else: how fast the current rises after switch-on. It reaches 63% of its final value in ' + plain(L.timeConstant(0.5, 25)) + ' s, along a curve.' },
        { title: 'Keep the two apart', math: plain(L.size(0.5, 5, 0.01)) + ' V is not from the curve', say: 'The 250 V is an average over a fall forced to take 0.01 s. The curved rise has a back-EMF that starts at the supply voltage and fades away.' }
      ],
      basis: 'Illustrative example with made-up practice values. It does not use values from a standard.',
      live: {
        sliders: ['coreChoice', 'coreTurns', 'coreAmps', 'coreTime'],
        sum: function (s) { return 'e = ' + L.sum(L.derive(s).henries, s.amps, s.time); },
        status: function (s) { var d = L.derive(s); return s.turns + ' turns on the ' + L.coreName(s) + ': L = ' + plain(d.henries) + ' H. Rise time constant: τ = ' + L.tauSum(d.henries, d.ohms) + '.'; },
        hint: 'These settings also change both pictures. For this practice coil, twice the turns gives four times the inductance, and iron gives ' + L.IRON + ' times the air value. A real coil will differ.'
      }
    },

    rig: {
      title: 'Swap the core and change the turns',
      view: 'core',
      visual: { engine: 'core-rig', preset: 'em-03-core' },
      studio: {
        make: 'createCoil', id: 'em-03', cutaway: false, derive: L.derive,
        actions: function (store) { return { core: function (a) { ECD.swapCore(store, a.value); } }; } // a tap on the core
      },
      lead: 'A coil in 3D on a hollow tube, with graphs of current and back-EMF.',
      captions: {
        rise: 'Dashed curves show the other core with the same turns. More inductance: a slower rise and a back-EMF that lasts longer. Each loop drawn is ' + L.PER_LOOP + ' turns. Teaching model: same coil size, L follows turns squared, and iron gives ' + L.IRON + ' times the air value. Real iron varies with its type, its shape and the current.',
        fall: 'Dashed lines show the other core with the same turns. Same fall in current: more inductance gives a bigger back-EMF. Each loop drawn is ' + L.PER_LOOP + ' turns. Teaching model: same coil size, L follows turns squared, and iron gives ' + L.IRON + ' times the air value. Real iron varies with its type, its shape and the current.'
      },
      stillCaptions: {
        rise: 'More inductance: a slower rise and a back-EMF that lasts longer. Each loop drawn is ' + L.PER_LOOP + ' turns. Teaching model: same coil size, L follows turns squared, and iron gives ' + L.IRON + ' times the air value. Real iron varies with its type, its shape and the current.',
        fall: 'Same fall in current: more inductance gives a bigger back-EMF. Each loop drawn is ' + L.PER_LOOP + ' turns. Teaching model: same coil size, L follows turns squared, and iron gives ' + L.IRON + ' times the air value. Real iron varies with its type, its shape and the current.'
      },
      hint: 'Swap the core or change the turns and watch both graphs. Swipe the picture to turn the coil.'
    },

    check: {
      intro: 'Three quick questions. This is practice, not a formal assessment.',
      items: [
        {
          id: 'q1', type: 'choice', ask: 'Why can the current through an inductor not jump to its final value instantly?',
          options: [['slow', 'Electricity takes time to travel along all that wire'], ['oppose', 'The changing current induces an EMF that opposes the change'], ['heat', 'The resistance is higher until the coil warms up']], answer: 'oppose',
          right: 'Correct. The change in current induces a self-induced EMF, and that EMF opposes the change. So the current builds up over time.',
          wrong: { slow: 'Not quite. Travel time along the wire is far too short to matter here. The changing current induces an EMF that opposes the change.', heat: 'Not quite. Resistance limits the final current, and it goes up with heat, not down. The changing current induces an EMF that opposes the change.' }
        },
        {
          id: 'q2', type: 'pair', ask: 'Which factors increase the inductance of a coil? Choose two.',
          options: [
            ['volts', 'A higher supply voltage'], ['turns', 'More turns on the coil'], ['quick', 'A faster change in current'], ['iron', 'An iron (magnetic) core'],
            ['area', 'A larger core area'], ['ohms', 'More resistance in the circuit'], ['close', 'The same turns wound closer together']
          ],
          answers: ['turns', 'iron', 'area', 'close'],
          right: 'Correct. Both increase inductance. The full list is more turns, an iron (magnetic) core, a larger core area, and turns wound closer together.',
          blank: 'Choose two factors first.', one: 'Choose one more. This question needs two factors.', many: 'Choose only two, then check again. Any two correct factors will do.',
          wrong: {
            volts: 'Supply voltage changes the current, not the inductance.',
            quick: 'A faster change gives more back-EMF, but the inductance stays the same.',
            ohms: 'Resistance changes the final current and the time constant, not the inductance.'
          }
        },
        {
          id: 'q3', type: 'number', ask: 'The current in a 0.2\u00a0H coil changes by 3 A in 0.005 s. Find the size of the average self-induced EMF (e).', label: 'Your answer in volts (V)',
          expected: L.size(0.2, 3, 0.005), tolerance: 0.02, parse: L.parseVolts,
          right: 'Correct. ' + L.sum(0.2, 3, 0.005) + '.',
          low: 'Too low. Multiply the inductance by the change in current, then divide by the time.',
          high: 'Too high. Multiply the inductance by the change in current, then divide by the time.',
          sign: 'This question asks for the size only. Leave out the minus sign.',
          unit: 'Check the unit. Self-induced EMF is in volts, written V.',
          format: 'Type one number, such as 25 or 25 V. Work out the sum first.',
          blank: 'Type your answer first.'
        }
      ]
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
