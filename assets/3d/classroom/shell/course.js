/* ENG-EMT-001 · shell/course.js
   Course settings in one place: the D1 country profile and the lesson list.
   Lesson and visual code must read from here and never test for a country itself. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};

  function ids(prefix, count) {
    var out = [];
    for (var i = 1; i <= count; i++) out.push({ id: prefix + '-' + (i < 10 ? '0' : '') + i });
    return out;
  }

  /* ---------- Studio v1 activation ----------
     TO ACTIVATE A LESSON: change active to true on its one line below. Nothing else needs an edit.
     Before that, every rig and extra file on the line must exist, and boards/<id>.js must exist and register
     window.StudioBoards['<id>'] = { boards, createSketch, preset }.
     rig    a shared rig group: loads rigs/<rig>.js. null means the lesson keeps its own drawn 3D view.
     extra  other files the lesson needs first, loaded after the rig. EM-01 to EM-03 use the coil host. MCH-01 uses the hands-on motor and the motor pictures.
     An active lesson opens on the Whiteboard, and its pins record the style and board point. Its files load in this order,
     only when it is opened: its usual files, rig, extra, board, then the lesson itself. If a rig, extra or board
     file is missing the lesson still opens. MCH-07 uses its approved Studio boards and machine, adapted to this shell. */
  var STUDIO = {
    'em-01': { active: true, rig: 'coil', extra: ['studio/coil-host.js'] },
    'em-02': { active: true, rig: 'coil', extra: ['studio/coil-host.js'] },
    'em-03': { active: true, rig: 'coil', extra: ['studio/coil-host.js'] },
    'em-04': { active: true, rig: 'stator', extra: [] },
    'ac-01': { active: true, rig: 'coil', extra: [] },
    'ac-02': { active: true, rig: 'bench', extra: [] },
    'ac-03': { active: true, rig: 'bench', extra: [] },
    'ac-04': { active: true, rig: 'phasor', extra: [] },
    'ac-05': { active: true, rig: 'circuit', extra: [] },
    'ac-06': { active: true, rig: 'circuit', extra: [] },
    'ac-07': { active: true, rig: 'factory', extra: [] },
    'ac-08': { active: true, rig: 'factory', extra: [] },
    'ac-09': { active: true, rig: 'terminals', extra: [] },
    'ac-10': { active: true, rig: 'distribution', extra: [] },
    'ac-11': { active: true, rig: 'distribution', extra: [] },
    'ac-12': { active: true, rig: 'distribution', extra: [] },
    'mch-01': { active: true, rig: 'cage', extra: [] },
    'mch-02': { active: true, rig: 'cage', extra: [] },
    'mch-03': { active: true, rig: 'stator', extra: [] },
    'mch-04': { active: true, rig: 'terminals', extra: [] },
    'mch-05': { active: true, rig: 'single', extra: [] },
    'mch-06': { active: true, rig: 'single', extra: [] },
    'mch-07': { active: true, rig: 'alternator', extra: [] },
    'mch-08': { active: true, rig: 'testing', extra: [] },
    'mch-09': { active: true, rig: 'testing', extra: [] },
    'mch-10': { active: true, rig: 'diagnostic', extra: [] },
    'mch-11': { active: true, rig: 'diagnostic', extra: [] }
  };

  ECD.course = {
    title: 'Electrical Classroom Demo',
    project: 'ENG-EMT-001',
    qualification: 'UEE30820',
    // Boss Ray's commercial rule, 26 December 2026 AEST. Keep the promise word for word. Shown in Lessons and Settings only, never in a lesson.
    provider: {
      who: 'For training providers, mining and industry',
      promise: 'We can produce in any company ID and any current course content.',
      how: 'White-labelled with your branding and company ID, and built from your existing course content, SOPs, manuals or curriculum.'
    },
    defaultCountry: 'AU',
    countries: {
      AU: {
        name: 'Australia', lineVolts: 400, phaseVolts: 230, hertz: 50,
        siteLineVolts: 415, sitePhaseVolts: 240,
        summary: '230/400 V, 50 Hz',
        note: 'Australian nominal supply is 230 V phase to neutral and 400 V between phases at 50 Hz. 240/415 V is still very standard on Australian sites and equipment nameplates.',
        examples: 'Where an example uses 240 V or 415 V, read it as a site or nameplate figure, not the nominal supply.',
        standard: 'Standard: AS 60038 and AS/NZS 3000, edition and clause TBC.',
        otherStandard: 'IEC rules for other markets are separate. IEC reference TBC.'
      }
    },
    modules: [
      { name: 'Module 0', lessons: ids('em', 4) },
      { name: 'Unit 1', lessons: ids('ac', 12) },
      { name: 'Unit 2', lessons: ids('mch', 11) }
    ],
    // Only lessons listed here can be opened. The hash is checked against this list.
    // The last script is always the lesson itself. The STUDIO list above adds the Studio files just before it.
    ready: {
      'em-01': {
        title: 'Magnetic flux and the right-hand rules',
        scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'viz2d/flux.js', 'viz3d/coil-rig.js', 'lessons/em-01.js']
      },
      'em-02': {
        title: "Making voltage: Faraday's and Lenz's laws",
        scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'math/induction.js', 'shell/motion.js', 'viz2d/magnet-coil.js', 'viz3d/generator-rig.js', 'lessons/em-02.js']
      },
      // math/induction.js and viz2d/magnet-coil.js also hold the shared number, volt and drawing helpers.
      'em-03': {
        title: 'Inductance and back-EMF',
        scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'math/induction.js', 'viz2d/magnet-coil.js', 'math/inductance.js', 'shell/inductor.js', 'viz2d/rl-rise.js', 'viz3d/core-rig.js', 'lessons/em-03.js']
      },
      'em-04': { title: "Three phase windings build a rotating magnetic field", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/em-04.js'] },
      'ac-01': { title: "The AC waveform: peak, RMS, average, period", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/ac-01.js'] },
      'ac-02': { title: "Reading AC with instruments and the CRO", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/ac-02.js'] },
      'ac-03': { title: "Pure R, L and C in AC circuits", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/ac-03.js'] },
      'ac-04': { title: "Series RL, RC and RLC: impedance and phasor triangles", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/ac-04.js'] },
      'ac-05': { title: "Parallel and series-parallel RLC circuits", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/ac-05.js'] },
      'ac-06': { title: "Resonance and harmonics", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/ac-06.js'] },
      'ac-07': { title: "Power, the power triangle and power factor", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/ac-07.js'] },
      'ac-08': { title: "Power factor correction", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/ac-08.js'] },
      'ac-09': { title: "Three-phase generation, phase sequence, star and delta", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/ac-09.js'] },
      'ac-10': { title: "Star-delta interconnected systems and open delta", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/ac-10.js'] },
      'ac-11': { title: "Neutral current, unbalanced loads and the MEN system", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/ac-11.js'] },
      'ac-12': { title: "Fault-loop impedance and fault protection", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/ac-12.js'] },
      'mch-01': { title: "Three-phase induction motor: parts and principle", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/mch-01.js'] },
      'mch-02': { title: "Slip, rotor frequency and the speed–torque curve", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/mch-02.js'] },
      'mch-03': { title: "Wound-rotor induction motors", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/mch-03.js'] },
      'mch-04': { title: "Star and delta terminal connections and reversal", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/mch-04.js'] },
      'mch-05': { title: "Split-phase and capacitor single-phase motors", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/mch-05.js'] },
      'mch-06': { title: "Shaded-pole and universal motors", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/mch-06.js'] },
      'mch-07': { title: "Synchronous machines and alternators", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/mch-07.js'] },
      'mch-08': { title: "Tests before connection: IR, continuity, winding ID", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/mch-08.js'] },
      'mch-09': { title: "Motor protection", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/mch-09.js'] },
      'mch-10': { title: "Efficiency, MEPS and low efficiency", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/mch-10.js'] },
      'mch-11': { title: "Fault finding in AC rotating machines", scripts: ['viz3d/viewport.js', 'viz2d/stills.js', 'shell/lab.js', 'labs/mch-11.js'] }
    },
    firstLesson: 'em-01'
  };

  Object.keys(STUDIO).forEach(function (id) {
    var row = STUDIO[id], info = ECD.course.ready[id];
    if (!row.active) return;
    info.studio = true;
    info.optional = (row.rig ? ['rigs/' + row.rig + '.js'] : []).concat(row.extra, 'boards/' + id + '.js'); // the lesson opens without these
    info.scripts = info.scripts.slice(0, -1).concat(info.optional, info.scripts.slice(-1));
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
