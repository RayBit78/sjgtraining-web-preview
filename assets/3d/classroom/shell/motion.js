/* ENG-EMT-001 · shell/motion.js
   Picture, readout and controls for lessons where the apprentice moves something by hand (LESSON-EM-02).
   Uses the same slider, readout and playback parts as shell/visual.js. */
(function (root) {
  'use strict';
  var phoneLayout = root.matchMedia && root.matchMedia('(max-width: 600px), (max-width: 960px) and (pointer: coarse)');
  var ECD = root.ECD, h = ECD.h, I = ECD.induction, ui = ECD.ui, motion = I.motion;

  ECD.sliders.coilTurns = function (store) { return ui.slider(store, 'turns', 'Number of turns', I.LIMITS.turns, function (v) { return v + ' turns'; }); };
  ECD.sliders.flux = function (store) {
    return ui.slider(store, 'flux', 'Change in flux (ΔΦ)', I.LIMITS.flux, function (v) { return I.plain(v) + ' Wb'; }, {
      read: function (s) { return s.flux; }, write: function (v) { return motion.setFlux(store.get(), v); }
    });
  };
  ECD.sliders.time = function (store) { return ui.slider(store, 'time', 'Time taken', I.LIMITS.time, function (v) { return I.plain(v) + ' s'; }); };

  // config: { kind, visual, caption, stillCaption, lead, words: { step, back, slider, hint, stillHint } }
  ECD.buildMotion = function (ctx, config, term) {
    var store = ctx.store, player = ctx.player, kind = config.kind, words = config.words, cleanup = [];
    // The clock can only glide something that is on show.
    function live(s) { return !s.stepMode && !document.hidden && ECD.viz.anyVisible(); }

    var stage = h('div', { class: 'stage induction', role: 'img' });
    var live3d = config.studio && ECD.coilHost ? ECD.coilHost.create(ctx, stage, config.studio) : null; // the live 3D rig, over the drawn one
    var visual = ECD.viz.mount(stage, { engine: config.visual.engine, preset: config.visual.preset, store: live3d ? live3d.store : store });
    var fallback = visual.viewport.fallback;
    if (live3d) { live3d.attach(visual.viewport); cleanup.push(live3d.dispose); }
    cleanup.push(visual.dispose);

    var read = ui.readoutList(6), status = ui.room(h('p', { class: 'status' })), hint = h('p', { class: 'hint' });
    var turns = ECD.sliders.coilTurns(store), time = ECD.sliders.time(store), coil = kind === 'coil';
    var place = ui.slider(store, kind, words.slider, coil ? { min: 0, max: 355, step: 5 } : { min: 0, max: 100, step: 5 },
      function (v) { return coil ? v + '°' : v + '% in'; }, {
        read: function (s) { var at = motion.aim(s[kind]); return coil ? I.degrees({ place: at }) : Math.round(at * 100); },
        write: function (v) {
          var s = store.get(), at = motion.aim(s[kind]);
          return motion.send(s, coil ? at + (v - I.degrees({ place: at })) / 90 : v / 100, live(s));
        }
      });

    /* Linked whiteboard points that slide a magnet instead (config.machines). The rig still keeps its flux in the coil track, so
       the magnet is read from that track, moved by the same rules as the 2D magnet, and written back. */
    var slides = config.points && ui.slider(store, 'magnet', 'Move the magnet', { min: 0, max: 100, step: 5 }, function (v) { return v + '% in'; }, {
      read: function (s) { return link.now().name ? Math.round(motion.aim(asMagnet(s).magnet) * 100) : 0; },
      write: function (v) { var s = store.get(); return fromMagnet(motion.send(asMagnet(s), v / 100, live(s))); }
    });
    function asMagnet(s) {
      var math = live3d.math(), k = s.coil, m = math.magnet(k);
      if (k.goal !== null) m.goal = math.read({ f: I.share('coil', k.goal), place: k.goal, way: 1, move: 0 }).m;
      return Object.assign({}, s, { part: 'teach', magnet: m });
    }
    function fromMagnet(patch) {
      var math = live3d.math(), k = patch.magnet;
      return { playing: patch.playing, coil: Object.assign({}, k, {
        kind: 'coil', place: math.place(k.f), goal: k.goal === null ? null : math.place(I.share('magnet', k.goal))
      }) };
    }
    // One change, made to whichever thing moves in the picture.
    function move(name, way) {
      var s = store.get();
      store.set(link.now().name ? fromMagnet(motion[name](asMagnet(s), way)) : motion[name](s, way));
    }

    var step = ECD.button(words.step, function () { move('step', 1); }, { 'data-act': 'step' });
    var back = ECD.button(words.back, function () { move('step', -1); }, { 'data-act': 'back' });
    var play = ECD.button('Play', function () {
      if (player.active()) { store.set({ playing: false }); return; }
      move('start');
      bar.reveal();
    }, { class: 'main' });
    var replay = ECD.button('Replay', function () { move('replay'); bar.reveal(); }, { 'aria-label': 'Replay: clear the graph and start again' });
    var reverse = ECD.button('Reverse', function () {
      move('reverse');
      if (store.get().playing) bar.reveal();
    }, { 'data-act': 'reverse', 'aria-label': 'Reverse the movement' });
    var circuit = ECD.button('', function () { store.set({ closed: !store.get().closed }); }, { 'data-act': 'circuit' });
    var mode = ECD.button('Step mode', ctx.toggleStep, { 'data-act': 'mode' });
    var reset = ECD.button('Reset view', function () { ctx.resetView(); if (live3d) live3d.reset(); }, { 'data-act': 'reset' }), looks = live3d && live3d.buttons();

    var figure = h('figure', { class: 'picture' }, stage);
    var el = h('section', { class: 'visual', 'aria-label': coil ? '3D view' : '2D view' }, figure,
      h('div', { class: 'panel' }, read.el, status.el, h('div', { class: 'pair' }, turns.el, time.el), place.el, slides && slides.el,
        h('div', { class: 'buttons' }, step, back, reverse, circuit, mode, reset), looks && looks.el, hint));
    var bar = ui.playbackBar(stage, back, play, replay);
    cleanup.push(bar.dispose);
    var link = ui.linkedMachine(config, live3d, stage, function () { sync(store.get()); }), caption = h('p', { class: 'caption' });
    cleanup.push(link.dispose);
    figure.append(h('figcaption', {}, config.points && link.note, h('p', { class: 'caption', text: term }), caption));
    if (fallback) figure.append(h('p', { class: 'hint', text: 'This device cannot draw the moving view, so a labelled still is shown. The controls and readout work the same.' }));

    function setText(node, text) { if (node.textContent !== text) node.textContent = text; }
    // Moving each way, stopped, and after a step, from places all along the run.
    var makeRoom = ui.onSetting(coil ? 'rig' : 'teach', ['turns', 'flux', 'time', 'closed', 'machine'], function (s) {
      var runs = [], kind = s.machine ? 'magnet' : config.kind, coil = kind === 'coil';
      function add(k) { var r = Object.assign({}, s); r[kind] = k; runs.push(r); }
      for (var i = 0; i <= 24; i++) {
        [1, -1].forEach(function (way) {
          var from = Object.assign(I.track(kind, coil ? i / 6 : i / 24, way), { turns: s.turns, closed: s.closed });
          add(from);
          add(I.step(from, way, s.time));
          [s.time, I.LIMITS.time.min].forEach(function (time) { // a drag can be quicker than Play
            var k = I.run(from, time / 1e5, time).track;
            add(k);
            add(I.stop(k));
            add(Object.assign({}, k, { average: k.rate }));
          });
        });
      }
      read.fit(runs.map(function (r) { return I.readouts(r, kind); }));
      status.fit(runs.map(function (r) { return I.status(r, kind); }));
    });

    function sync(s) {
      var now = link.now(), own = now.words, shown = own ? asMagnet(s) : s, thing = own ? 'magnet' : kind, says = own ? own.words : words;
      makeRoom(Object.assign({}, s, { machine: now.name }));
      read.sync(I.readouts(shown, thing));
      status.text(I.status(shown, thing));
      [turns, time, own ? slides : place].forEach(function (r) { r.sync(s); });
      place.el.hidden = !!own;
      if (slides) slides.el.hidden = !own;
      setText(step, says.step);
      setText(back, says.back);
      setText(caption, own ? own.caption : fallback ? config.stillCaption : config.caption);
      setText(play, player.active() ? 'Pause' : 'Play');
      play.disabled = replay.disabled = s.stepMode;
      setText(circuit, s.closed ? 'Open circuit' : 'Close circuit');
      ui.setAttr(mode, 'aria-pressed', String(s.stepMode));
      mode.disabled = ctx.osReduced();
      if (looks) looks.sync(s);
      setText(hint, s.stepMode ? (ctx.osReduced() ? 'Your device asks for less motion, so Step mode stays on.' : 'Step mode is on.') + (fallback ? ' Use the step buttons.' : ' Drag or use the step buttons.')
        : own ? says.hint : fallback ? words.stillHint : live3d ? live3d.hint(words.hint) : words.hint);
      ui.setAttr(stage, 'aria-label', now.missing + (fallback ? 'Labelled still. ' : '') + (own ? own.lead : config.lead) + ' ' + I.describe(shown, thing));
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

  /* Dragging, shared by both pictures. perPixel() = how far one pixel moves it.
     Step mode: every so many pixels makes one whole step, and nothing glides. */
  ECD.dragToMove = function (store, kind, perPixel) {
    var spare = 0;
    return {
      grab: function () { spare = 0; },
      drag: function (deg, pixels) {
        var s = store.get(), size = Math.max(36, Math.min(60, 1 / I.STEPS / perPixel()));
        if (!pixels) return;
        // Phone swipes turn the coil in steps even when Play is available.
        var phoneCoil = kind === 'coil' && phoneLayout && phoneLayout.matches;
        if (!s.stepMode && !phoneCoil) { store.set(motion.send(s, motion.aim(s[kind]) + pixels * perPixel(), true)); return; }
        spare += pixels;
        while (Math.abs(spare) >= size) {
          var way = Math.sign(spare);
          spare -= way * size;
          store.set(motion.step(store.get(), way));
        }
      }
    };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
