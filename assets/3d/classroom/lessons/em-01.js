/* LESSON-EM-01 · Magnetic flux and the right-hand rules. Content only; the shell does the rest. */
(function (root) {
  'use strict';
  var ECD = root.ECD, M = ECD.model;

  ECD.viz.preset('em-01-flux', { arrowsPerRing: 3, arrowsPerLoop: 2 });
  ECD.viz.preset('em-01-coil', { tilt: 20, fieldPlanes: 6, compass: true });

  /* Readings for the machines that whiteboard points 1, 2, 3 and 6 open in rigs/coil.js. Six rows at most.
     The numbers and directions come from math/model.js. The words follow how each machine stands on the screen. */
  function angle(s) { return ['Angle step', Math.round(M.wrap(s.angle)) % 360 + '°']; }
  function amount(d) { return d.ampsShown.toFixed(1) + ' A'; }
  function core(s) { return M.coilTrace(s.trace, s.dir).core; }
  function magnetRows(s) {
    return [['Field outside', 'North to south'], ['Unlike poles', 'Attract'], ['Like poles', 'Repel'],
      ['Compass', core(s) ? 'Inside, south to north' : 'Outside, north to south'], angle(s)];
  }
  // Whichever way the pair is turned, forward current shows a dot at the left near end and a cross at the right one.
  function wireRows(s) {
    var d = M.derive(s);
    function end(c) { return !d.circ ? 'No current, no field' : !d.facing ? 'Side on, turn to see it' : (c > 0 ? 'Dot, field ' : 'Cross, field ') + M.circulationName(c).toLowerCase(); }
    return [['Current in each', d.circ ? amount(d) + ', opposite ways' : '0 A'], ['Left end facing you', end(d.circ)], ['Right end facing you', end(-d.circ)],
      ['Compass', d.circ ? 'Follows the field circle' : 'No field to follow'], angle(s)];
  }
  function gripRows(s) {
    var d = M.derive(s), up = d.circ > 0;
    return [['Current', d.circ ? amount(d) + (up ? ', up' : ', down') : '0 A'], ['Thumb', d.circ ? (up ? 'Up' : 'Down') + ', with the current' : 'No current to follow'],
      ['Field seen from above', d.circ ? M.circulationName(d.circ) : 'No current, no field'], ['Field at the front', d.circ ? (up ? 'Left to right' : 'Right to left') : 'None'],
      ['Compass', d.circ ? 'Follows the field circle' : 'No field to follow'], angle(s)];
  }
  function contactorRows(s) {
    var d = M.derive(s);
    return [['mmf = N × I', M.mmfSum(s.turns, d.ampsShown)], ['Seen from above, End A', d.circ ? 'Current ' + M.circulationName(d.circ).toLowerCase() : 'No current'],
      ['North pole', d.north ? (d.north === 'A' ? 'Top, End A' : 'Bottom, End B') : 'None'], ['Armature and contacts', d.circ ? 'Pulled in, closed' : 'Released, open'],
      ['Compass', !d.circ ? 'No field to follow' : core(s) ? 'Inside, south to north' : 'Outside, north to south'], angle(s)];
  }

  ECD.lessons = ECD.lessons || {};
  ECD.lessons['em-01'] = {
    id: 'em-01',
    code: 'LESSON-EM-01',
    title: 'Magnetic flux and the right-hand rules',
    outcome: 'The apprentice can sketch the field around a magnet, a straight conductor and a coil, use the right-hand grip rule to find field direction, and calculate magnetomotive force.',
    term: 'Magnetomotive force (mmf) is the magnetic push of a coil: turns × amps. Its unit is the ampere-turn (At).',
    topic: 'general magnetism',
    resets: ['magnets', 'turns', 'amps', 'dir', 'angle', 'trace', 'grip', 'rigLabels', 'rigExploded', 'rigCutaway'], // put back by Reset view
    state: { scene: 'conductor', magnets: 'unlike', turns: 250, amps: 2, dir: 1, angle: 30, trace: 20, grip: true, rigLabels: true, rigExploded: false, rigCutaway: false },

    teach: {
      visual: { engine: 'flux', preset: 'em-01-flux' },
      scenes: [['conductor', 'Conductor'], ['coil', 'Coil'], ['magnets', 'Magnets']],
      arrangements: [['single', 'One magnet'], ['unlike', 'Unlike poles'], ['like', 'Like poles']],
      captions: {
        conductor: 'You are looking at the cut end of a conductor. A dot means current towards you. A cross means current away from you. More rings mean a stronger field. Not to scale.',
        coil: 'The coil is cut in half so both sides of each turn show. The dots and crosses show the current in the turns. Not to scale.',
        magnets: 'Field lines leave the north pole and enter the south pole. Lines never cross. With two magnets, the black arrows show the force on each one: pull or push. Not to scale.'
      },
      // Used with the labelled stills when the moving view will not start.
      stillCaptions: {
        conductor: 'You are looking at the cut end of a conductor. A dot means current towards you. A cross means current away from you. The two rings show the field direction. At zero current the rings disappear. Not to scale.',
        coil: 'The coil is cut in half so both sides of each turn show. The dots and crosses show the current in the turns. The lines show the field direction. At zero current the lines disappear. Not to scale.',
        magnets: 'Field lines leave the north pole and enter the south pole. Lines never cross. Not to scale.'
      },
      notes: [
        { title: 'Flux and field lines', body: ['Magnetic flux is the total magnetic field passing through an area. We draw it as field lines. Lines packed close together mean a strong field.', 'Outside a magnet the lines run from north to south. Unlike poles attract. Like poles repel.'] },
        { title: 'Around a conductor', body: ['A conductor is the metal path that carries current. Current makes a field that circles the conductor. More current gives a stronger field.', 'Right-hand grip rule: grip the conductor with your right hand. Point your thumb the way the current flows. Your fingers curl the way the field circles. Reverse the current and the field reverses.'] },
        { title: 'Around a coil', body: ['Wind the conductor into a coil and the fields of all the turns add up. One end becomes a north pole and the other a south pole.', 'For a coil, curl your right-hand fingers the way the current runs around the turns. Your thumb points to the north end. Looking at an end, anticlockwise current means north. Clockwise means south.'] },
        { title: 'On the job', body: ['On a workshop job, working out which end of a contactor or solenoid coil becomes the north pole when it pulls in: the right-hand grip rule gives the answer.', 'A contactor is a switch worked by a coil. A solenoid is a coil that pulls on a metal core. These pictures show steady direct current (DC). On an alternating current (AC) coil the poles swap every half cycle.'] }
      ],
      mapping: 'Unit mapping: UEE30820, UEEEL0021. Magnetism, electromagnetism, and the direction of the field around a conductor and a coil.'
    },

    calc: {
      title: 'Calculate magnetomotive force',
      intro: 'A coil has 250 turns and carries 2 A. Find its magnetomotive force.',
      steps: [
        { title: 'Write down what you know', math: 'N = 250 turns,  I = 2 A', say: 'N is the number of turns. I is the current in amps.' },
        { title: 'Choose the formula', math: 'F = N × I', say: 'F is the magnetomotive force.' },
        { title: 'Put the numbers in', math: 'F = 250 × 2', say: 'Turns first, then amps.' },
        { title: 'Work it out', math: 'F = ' + M.mmf(250, 2) + ' At', say: 'The coil makes ' + M.mmf(250, 2) + ' ampere-turns.', answer: true },
        { title: 'Check the idea: double the turns', math: '500 × 2 = ' + M.mmf(500, 2) + ' At', say: 'Same current, twice the turns, twice the mmf.' }
      ],
      basis: 'This is a practice example. It does not use values from a standard.'
    },

    rig: {
      title: 'Turn the coil and find the north pole',
      visual: { engine: 'coil-rig', preset: 'em-01-coil' },
      studio: {
        make: 'createCoil', id: 'em-01', cutaway: false, derive: M.derive,
        actions: function (store) {
          return {
            angle: function (a) { if (a.stage === 'move') store.set({ angle: M.wrap(a.value), playing: false, ramp: 1 }); }, // turns the coil, so the end facing you stays true
            trace: function (a) { if (a.stage === 'move') store.set({ trace: a.value, ramp: 1 }); }
          };
        }
      },
      // Whiteboard points that open their own machine, as in rigs/coil.js. Points 4 and 5 open the coil.
      points: { 1: 'magnet', 2: 'wire', 3: 'grip', 6: 'contactor' },
      missing: 'This device cannot show the 3D machine for this whiteboard point. The lesson’s coil is shown instead, and the controls and readout are for that coil.',
      // current: has a current to set. coil: has turns, so it has an mmf.
      machines: {
        magnet: {
          title: 'Follow the field around a bar magnet', readouts: magnetRows, current: false, coil: false,
          lead: 'Three-dimensional bar magnet, with an unlike pair and a like pair of magnets below it.',
          caption: 'Move the compass around the bar magnet. Its red tip points the way the field points: north to south outside, and south to north inside. On the table, unlike poles attract and like poles repel. Not to scale.',
          hint: 'Swipe the picture sideways to turn the magnets, or use the turn buttons.'
        },
        wire: {
          title: 'See the field around two straight conductors', readouts: wireRows, current: true, coil: false,
          lead: 'Three-dimensional pair of straight conductors carrying the same current in opposite directions.',
          caption: 'Look at the cut ends facing you. A dot means current towards you, and the field circles anticlockwise. A cross means current away from you, and the field circles clockwise. More rings mean a stronger field. Each field is drawn by itself. Not to scale.',
          hint: 'Swipe the picture sideways to turn the conductors, or use the turn buttons.'
        },
        grip: {
          title: 'Use the right-hand grip rule', readouts: gripRows, current: true, coil: false,
          lead: 'Three-dimensional right hand gripping an upright conductor.',
          caption: 'The thumb points the way the current flows. The fingers curl the way the field circles. Reverse the current and both reverse. This is a drawing to help you remember. Never grip a real conductor to test it. Not to scale.',
          hint: 'Swipe the picture sideways to turn the conductor and hand, or use the turn buttons.'
        },
        contactor: {
          title: 'Find the north pole of a contactor coil', readouts: contactorRows, current: true, coil: true,
          lead: 'Three-dimensional contactor with an upright coil. End A of the coil is at the top.',
          caption: 'Current in the coil magnetises the steel core. The armature pulls in and the contacts close. Set the current to zero and the springs open them. Steady direct current (DC) is shown. Simplified: a real contactor needs enough mmf to pull in. Not to scale.',
          hint: 'Swipe the picture sideways to turn the contactor, or use the turn buttons.'
        }
      },
      caption: 'Turn the coil and look at each end. Move the compass along the field line from the north end, around the outside and back through the core. Its red tip points the way the field points. Not every turn is drawn, and the field is not to scale.',
      stillCaption: 'This still shows the coil cut in half and side on. It does not turn. The turn buttons change the end facing you in the readout. Move the compass along the field line from the north end, around the outside and back through the core. Its red tip points the way the field points. At zero current the compass and field lines disappear. The dots and crosses show the current in the turns. Not to scale.'
    },

    check: {
      intro: 'Three quick questions. This is practice, not a formal assessment.',
      items: [
        {
          id: 'q1', type: 'choice', ask: 'Current flows towards you in a conductor. Which way does the field circle?',
          options: [['cw', 'Clockwise'], ['acw', 'Anticlockwise'], ['out', 'Straight out from the conductor']], answer: 'acw',
          right: 'Correct. Right-hand grip rule: thumb towards you, fingers curl anticlockwise.',
          wrong: { cw: 'Not quite. Point your right thumb towards you and watch your fingers. They curl anticlockwise.', out: 'Not quite. The field circles the conductor. With your right thumb towards you, your fingers curl anticlockwise.' }
        },
        {
          id: 'q2', type: 'choice', ask: 'What happens to the field direction if the current reverses?',
          options: [['same', 'It stays the same'], ['stop', 'The field disappears'], ['rev', 'It reverses and circles the other way']], answer: 'rev',
          right: 'Correct. The field direction reverses. It circles the other way.',
          wrong: { same: 'Not quite. Turn your thumb the other way and your fingers curl the other way. The field direction reverses.', stop: 'Not quite. There is still current, so there is still a field. It circles the other way.' }
        },
        {
          id: 'q3', type: 'number', ask: 'A 400-turn coil carries 1.5 A. Find the mmf.', label: 'Your answer in ampere-turns (At)',
          expected: M.mmf(400, 1.5), tolerance: 0.02,
          right: 'Correct. 400 × 1.5 = 600 At.',
          low: 'Too low. Multiply the turns by the amps: F = N × I.',
          high: 'Too high. Multiply the turns by the amps: F = N × I.',
          unit: 'Check the unit. Magnetomotive force is in ampere-turns, written At.',
          format: 'Type one number, such as 250 or 250 At. Work out the multiplication first.',
          blank: 'Type your answer first.'
        }
      ]
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
