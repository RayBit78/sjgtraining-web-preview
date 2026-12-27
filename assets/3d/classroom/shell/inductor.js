/* ENG-EMT-001 · shell/inductor.js
   Picture, readout and controls for LESSON-EM-03. Both parts use this builder and the same state.
   Uses the same slider, readout and playback parts as shell/visual.js. */
(function (root) {
  'use strict';
  var ECD = root.ECD, h = ECD.h, L = ECD.inductance, ui = ECD.ui, motion = L.motion, plain = ECD.induction.plain;
  var phone = root.matchMedia('(max-width: 600px), (max-width: 960px) and (pointer: coarse)');

  function setText(node, text) { if (node.textContent !== text) node.textContent = text; }
  // Two buttons where one is on.
  function pick(name, list, read, write) {
    var buttons = list.map(function (o) { return ECD.button(o[1], function () { write(o[0]); }, { 'data-value': o[0], 'aria-pressed': 'false' }); });
    return {
      el: h('div', { class: 'choices two', role: 'group', 'aria-label': name }, buttons),
      sync: function (s) { buttons.forEach(function (b) { ui.setAttr(b, 'aria-pressed', String(b.dataset.value === read(s))); }); }
    };
  }
  // The iron only slides on a wide screen that is on show. Phones, Step mode and Calc swap at once.
  function canSlide(s) { return !s.stepMode && !phone.matches && s.part === 'rig' && !document.hidden && ECD.viz.anyVisible(); }

  // The core buttons and a tap on the core in the 3D rig both come here.
  ECD.swapCore = function (store, core) { store.set(motion.setCore(store.get(), core, canSlide(store.get()))); };

  function setting(store, key) {
    return { read: function (s) { return s[key]; }, write: function (v) { var patch = {}; patch[key] = v; return motion.change(store.get(), patch); } };
  }

  Object.assign(ECD.sliders, {
    coreChoice: function (store) {
      return pick('Choose the core', [['air', 'Air core'], ['iron', 'Iron core']], function (s) { return s.core; },
        function (v) { ECD.swapCore(store, v); });
    },
    coreTurns: function (store) { return ui.slider(store, 'turns', 'Number of turns', L.LIMITS.turns, function (v) { return v + ' turns'; }, setting(store, 'turns')); },
    coreAmps: function (store) { return ui.slider(store, 'amps', 'Change in current', L.LIMITS.amps, function (v) { return plain(v) + ' A'; }, setting(store, 'amps')); },
    coreFull: function (store) { return ui.slider(store, 'amps', 'Full current (I)', L.LIMITS.amps, function (v) { return plain(v) + ' A'; }, setting(store, 'amps')); },
    coreTime: function (store) {
      return ui.slider(store, 'time', 'Time taken to fall', L.LIMITS.time, function (v) { return plain(v) + ' s'; }, {
        read: function (s) { return s.time; }, write: function (v) { return motion.setTime(store.get(), v); }
      });
    },
    coreMoment: function (store) {
      return ui.slider(store, 't', 'Time (t)', { min: 0, max: 100, step: 1, room: ['0.00000 s'] }, function () { return L.timeText(store.get()); }, {
        read: function (s) { return Math.round(s.t / L.MODES[s.mode].span * 100); },
        write: function (v) { var s = store.get(); return motion.to(s, v / 100 * L.MODES[s.mode].span); }
      });
    }
  });

  // config: { view: 'circuit' or 'core', visual, captions, lead, hint }
  ECD.buildInductor = function (ctx, config, term) {
    var store = ctx.store, player = ctx.player, rig = config.view === 'core', cleanup = [];
    var stage = h('div', { class: 'stage induction', role: 'img' });
    var live3d = config.studio && ECD.coilHost ? ECD.coilHost.create(ctx, stage, config.studio) : null; // the live 3D rig, over the drawn one
    var visual = ECD.viz.mount(stage, { engine: config.visual.engine, preset: config.visual.preset, store: live3d ? live3d.store : store });
    var fallback = visual.viewport.fallback;
    if (live3d) { live3d.attach(visual.viewport); cleanup.push(live3d.dispose); }
    cleanup.push(visual.dispose);

    var read = ui.readoutList(6), status = ui.room(h('p', { class: 'status' })), hint = h('p', { class: 'hint' }), caption = h('p', { class: 'caption' });
    var mode = pick('Choose what the current does', [['rise', 'Rising'], ['fall', 'Falling']], function (s) { return s.mode; },
      function (v) { store.set(motion.setMode(store.get(), v)); });
    var core = ECD.sliders.coreChoice(store), moment = ECD.sliders.coreMoment(store), time = ECD.sliders.coreTime(store), amps = ECD.sliders.coreFull(store);
    var turns = rig ? null : ECD.sliders.coreTurns(store);

    var step = ECD.button('Step on', function () { player.step(1); }, { 'data-act': 'step' });
    var back = ECD.button('Step back', function () { player.step(-1); }, { 'data-act': 'back' });
    var play = ECD.button('Play', function () {
      if (player.active()) { store.set({ playing: false }); return; }
      player.start();
      bar.reveal();
    }, { class: 'main' });
    var replay = ECD.button('Replay', function () { player.replay(); bar.reveal(); }, { 'aria-label': 'Replay: start again from 0 seconds' });
    var tau = rig ? null : ECD.button('Go to 63%', function () { store.set(motion.toTau(store.get())); }, { 'data-act': 'tau', 'aria-label': 'Go to 63%, one time constant' });
    var fewer = rig && ECD.button('Remove ' + L.LIMITS.turns.step + ' turns', function () { store.set(motion.addTurns(store.get(), -1)); }, { 'data-act': 'fewer' });
    var more = rig && ECD.button('Add ' + L.LIMITS.turns.step + ' turns', function () { store.set(motion.addTurns(store.get(), 1)); }, { 'data-act': 'more' });
    var turn = rig && ECD.button('Turn view 30°', function () { store.set({ angle: ECD.model.stepAngle(store.get().angle, 1) }); }, { 'data-act': 'turn' });
    var stepMode = ECD.button('Step mode', ctx.toggleStep, { 'data-act': 'mode' });
    var reset = ECD.button('Reset view', function () { ctx.resetView(); if (live3d) live3d.reset(); }, { 'data-act': 'reset' }), looks = live3d && live3d.buttons();

    var figure = h('figure', { class: 'picture' }, stage);
    var el = h('section', { class: 'visual', 'aria-label': rig ? '3D view' : '2D view' }, figure,
      h('div', { class: 'panel' }, read.el, status.el, h('div', { class: 'pair' }, core.el, mode.el),
        h('div', { class: 'pair' }, turns && turns.el, moment.el, amps.el, time.el),
        h('div', { class: 'buttons' }, fewer, more, turn, step, back, tau, stepMode, reset), looks && looks.el, hint));
    var bar = ui.playbackBar(stage, back, play, replay);
    cleanup.push(bar.dispose);
    figure.append(h('figcaption', {}, h('p', { class: 'caption', text: term }), caption));
    if (fallback) figure.append(h('p', { class: 'hint', text: 'This device cannot draw the moving view, so a labelled still is shown. The controls and readout work the same.' }));

    // The whole graph, and the core part-way across.
    var makeRoom = ui.onSetting(rig ? 'rig' : 'teach', ['mode', 'core', 'turns', 'amps', 'time'], function (s) {
      var runs = [];
      for (var i = 0; i <= 300; i++) runs.push(Object.assign({}, s, { t: L.MODES[s.mode].span * i / 300, swap: 1 }));
      read.fit(runs.map(L.readouts));
      status.fit(runs.concat(Object.assign({}, s, { swap: 0 })).map(L.status));
    });

    function sync(s) {
      makeRoom(s);
      read.sync(L.readouts(s));
      status.text(L.status(s));
      setText(caption, (fallback ? 'The still updates with each setting. ' : '') + (fallback ? config.stillCaptions : config.captions)[s.mode]);
      [turns, core, mode, moment, amps, time].forEach(function (r) { if (r) r.sync(s); });
      // The turns buttons need the room in the 3D panel, so it shows the one setting that matters most.
      time.el.hidden = s.mode !== 'fall';
      amps.el.hidden = rig && s.mode === 'fall';
      if (tau) tau.hidden = s.mode === 'fall';
      if (rig) {
        fewer.disabled = s.turns <= L.LIMITS.turns.min;
        more.disabled = s.turns >= L.LIMITS.turns.max;
        turn.hidden = fallback;
      }
      setText(play, player.active() ? 'Pause' : 'Play');
      play.disabled = replay.disabled = s.stepMode;
      ui.setAttr(stepMode, 'aria-pressed', String(s.stepMode));
      stepMode.disabled = ctx.osReduced();
      if (looks) looks.sync(s);
      setText(hint, s.stepMode ? (ctx.osReduced() ? 'Your device asks for less motion, so Step mode stays on.' : 'Step mode is on.') + ' Use the step buttons or the time slider.'
        : fallback ? 'Change a setting and the still redraws at once.' : config.hint);
      ui.setAttr(stage, 'aria-label', (fallback ? 'Labelled still. ' : '') + config.lead + ' ' + L.describe(s));
    }
    function refresh() { player.wake(); sync(store.get()); if (live3d) live3d.wake(); }
    visual.viewport.onVisible = refresh;
    if (live3d) live3d.onStatus = function () { sync(store.get()); };
    document.addEventListener('visibilitychange', refresh);
    cleanup.push(store.subscribe(sync), function () { document.removeEventListener('visibilitychange', refresh); });
    sync(store.get());
    var disposed = false;
    return { el: el, viewport: visual.viewport, resetCamera: function () { if (live3d) live3d.reset(); }, dispose: function () {
      if (disposed) return;
      disposed = true;
      cleanup.forEach(function (f) { f(); });
    } };
  };

  // Swipe to turn the 3D coil. The near side follows the finger. Phones and Step mode turn in 30 degree steps.
  ECD.swipeToTurn = function (store) {
    var spare = 0, SIZE = 45;
    return {
      grab: function () { spare = 0; },
      drag: function (deg, pixels) {
        var s = store.get();
        if (!pixels) return;
        if (!s.stepMode && !phone.matches) { store.set({ angle: ECD.model.wrap(s.angle + pixels * 0.5) }); return; }
        spare += pixels;
        while (Math.abs(spare) >= SIZE) {
          var way = Math.sign(spare);
          spare -= way * SIZE;
          store.set({ angle: ECD.model.stepAngle(store.get().angle, way) });
        }
      }
    };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
