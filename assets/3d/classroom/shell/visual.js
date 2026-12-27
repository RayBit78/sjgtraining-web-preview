/* ENG-EMT-001 · shell/visual.js
   A visual with its live readout and controls. Teach (2D) and 3D use the same builder,
   so both always have the same controls driving the same state. */
(function (root) {
  'use strict';
  var ECD = root.ECD, h = ECD.h, M = ECD.model;
  var uid = 0;

  function button(text, fn, props) {
    return h('button', Object.assign({ type: 'button', text: text, on: { click: fn } }, props || {}));
  }

  // Writes only real changes, so a moving picture does not keep touching the page.
  function setAttr(el, name, value) { if (el.getAttribute(name) !== value) el.setAttribute(name, value); }

  /* ---------- room for changing words ----------
     Playing must not move the controls. Each changing line also holds unseen copies of the longest wording it can
     show, stacked in one grid cell, so the browser keeps the tallest height at any width or text size.
     Nothing is measured, and nothing here runs on a frame. */
  var NUMBER = /[+−-]?\d[\d,]*(?:\.\d+)?/g;
  // One line for each different wording, with every number at its widest. Digits all share one width.
  function widest(texts) {
    var forms = new Map();
    texts.forEach(function (text) {
      var form = text.replace(NUMBER, '#'), slots = forms.get(form), i = 0;
      if (!slots) forms.set(form, slots = []);
      (text.match(NUMBER) || []).forEach(function (n) {
        var slot = slots[i] || (slots[i] = { sign: '', whole: '', part: '' }), bits = n.replace(/^[+−-]/, '').replace(/\d/g, '0').split('.');
        if (/^[+−-]/.test(n)) slot.sign = '−';
        if (bits[0].length > slot.whole.length) slot.whole = bits[0];
        if (bits[1] && bits[1].length >= slot.part.length) slot.part = '.' + bits[1];
        i++;
      });
    });
    return Array.from(forms, function (f) {
      var i = 0;
      return f[0].replace(/#/g, function () { var n = f[1][i++]; return n ? n.sign + n.whole + n.part : '#'; });
    });
  }
  function room(el) {
    var live = h('span');
    el.classList.add('room');
    el.append(live);
    return {
      el: el,
      text: function (text) { if (live.textContent !== text) live.textContent = text; },
      fit: function (texts) {
        el.replaceChildren.apply(el, [live].concat(widest(texts).map(function (t) { return h('span', { 'data-room': t, 'aria-hidden': 'true' }); })));
      }
    };
  }
  // Runs fn when a setting changes while this part is on show. Never for the clock.
  function onSetting(part, keys, fn) {
    var old = null;
    return function (s) {
      if (s.part !== part || (old && keys.every(function (k) { return old[k] === s[k]; }))) return;
      old = s;
      fn(s);
    };
  }

  // link: optional { read(state), write(value) } for a value that is not a plain entry in the state.
  function slider(store, key, name, limits, format, link) {
    var id = 'range-' + (++uid);
    var out = h('output', { for: id }), value = room(out);
    value.fit([format(limits.min), format(limits.min + limits.step), format(limits.max)].concat(limits.room || []));
    var input = h('input', {
      id: id, type: 'range', min: limits.min, max: limits.max, step: limits.step, 'data-key': key,
      on: { input: function () {
        if (link) { store.set(link.write(Number(input.value))); return; }
        var patch = { ramp: 1 };
        patch[key] = Number(input.value);
        store.set(patch);
      } }
    });
    return {
      el: h('div', { class: 'slider' }, h('label', { for: id, text: name }), out, input),
      sync: function (s) {
        var now = link ? link.read(s) : s[key], text = format(now);
        if (Number(input.value) !== now) input.value = now;
        if (out.textContent !== text) { value.text(text); input.setAttribute('aria-valuetext', text); }
      }
    };
  }

  ECD.sliders = {
    amps: function (store) { return slider(store, 'amps', 'Set current (I)', M.LIMITS.amps, function (v) { return v.toFixed(1) + ' A'; }); },
    turns: function (store) { return slider(store, 'turns', 'Number of turns', M.LIMITS.turns, function (v) { return v + ' turns'; }); },
    trace: function (store) {
      return slider(store, 'trace', 'Move the compass', { min: 0, max: 100, step: 5 }, function (v) { return v + '% of the way round'; });
    }
  };

  // A row of choices where one is on.
  function choices(name, list, pick) {
    var buttons = list.map(function (o) { return button(o[1], function () { pick(o[0]); }, { 'aria-pressed': 'false', 'data-value': o[0] }); });
    return {
      el: h('div', { class: 'choices', role: 'group', 'aria-label': name }, buttons),
      sync: function (v) { buttons.forEach(function (b) { setAttr(b, 'aria-pressed', String(b.dataset.value === v)); }); }
    };
  }

  function readoutList(rowCount) {
    var rows = [];
    for (var i = 0; i < rowCount; i++) rows.push([room(h('dt')), room(h('dd'))]);
    var divs = rows.map(function (r) { return h('div', {}, r[0].el, r[1].el); });
    return {
      el: h('dl', { class: 'readout', 'aria-label': 'Live readout' }, divs),
      sync: function (data) {
        rows.forEach(function (r, i) {
          divs[i].hidden = !data[i];
          if (!data[i]) return;
          r.forEach(function (cell, n) { cell.text(data[i][n]); });
        });
      },
      // Every reading a run can show with the settings as they are.
      fit: function (runs) {
        rows.forEach(function (r, i) {
          var seen = runs.filter(function (data) { return data[i]; });
          r.forEach(function (cell, n) { cell.fit(seen.map(function (data) { return data[i][n]; })); });
        });
      }
    };
  }

  // Stacked layout (same width as in shell.css): Play and Replay sit straight under the picture.
  // On a wide screen they sit after the button given. The buttons themselves move, so the Tab order
  // always matches what is on screen.
  function playbackBar(stage, after, play, replay) {
    var stacked = root.matchMedia('(max-width: 960px)');
    var playback = h('div', { class: 'buttons', role: 'group', 'aria-label': 'Playback' });
    function place() {
      var focused = document.activeElement;
      if (stacked.matches) {
        playback.append(play, replay);
        stage.after(playback);
      } else {
        after.after(play, replay);
        playback.remove();
      }
      if (focused === play || focused === replay) focused.focus({ preventScroll: true });
    }
    place();
    stacked.addEventListener('change', place);
    return {
      // On an explicit start, scroll only as far as needed to show the picture with its Play button.
      // If both cannot fit, the button stays in full view with as much picture above it as there is room for.
      reveal: function () {
        var main = stage.closest('main');
        if (!main) return;
        var view = main.getBoundingClientRect(), a = stage.getBoundingClientRect(), b = play.getBoundingClientRect();
        var top = Math.min(a.top, b.top), bottom = Math.max(a.bottom, b.bottom), spare = view.height - (bottom - top);
        var gap = Math.max(0, Math.min(8, spare / 2));
        if (bottom > view.bottom || spare < 0) main.scrollTop += bottom + gap - view.bottom;
        else if (top < view.top) main.scrollTop += top - gap - view.top;
      },
      dispose: function () { stacked.removeEventListener('change', place); }
    };
  }

  // As ECD.model.describe: the angle is left out while moving, so the words change only when the meaning does.
  function sayRows(rows, playing) {
    return rows.filter(function (r) { return !playing || r[0] !== 'Angle step'; }).map(function (r) { return r[0] + ': ' + r[1]; }).join('. ') + '.';
  }

  /* ---------- the machine a whiteboard point opens ----------
     config.points names the machine for each linked point and config.machines holds its words. shell/app.js keeps the linked
     point in the page data. When the 3D rig cannot show that machine, the lesson's regular picture, controls and words stay,
     with a note that says so. Lessons without points are not touched. */
  function linkedMachine(config, live, picture, redraw) {
    var page = document.documentElement, note = h('p', { class: 'status', text: config.missing }), watch = null;
    note.hidden = true;
    // The link changes after the lesson state does, and the rig may be off, so watch the link itself.
    if (config.points && root.MutationObserver) {
      watch = new root.MutationObserver(function () { redraw(); });
      watch.observe(page, { attributes: true, attributeFilter: ['data-linked'] });
    }
    return {
      note: note,
      // { name, words, missing }. words is null for the regular picture.
      now: function () {
        var name = config.points && config.points[Number(page.dataset.linked)] || '', on = !!name && !!live && live.subject() === name;
        note.hidden = !name || on;
        var title = on ? config.machines[name].title : config.title, part = config.points && picture.closest('.part'), head = part && part.querySelector('.title h1');
        if (head && head.textContent !== title) head.textContent = title;
        return { name: on ? name : '', words: on ? config.machines[name] : null, missing: name && !on ? config.missing + ' ' : '' };
      },
      dispose: function () { if (watch) watch.disconnect(); }
    };
  }

  // ctx: { store, player, resetView, toggleStep, osReduced(), announce }
  ECD.buildVisual = function (ctx, config, term) {
    var store = ctx.store, player = ctx.player, is3d = !config.scenes, cleanup = [];
    function viewName(s) { return is3d ? 'coil3d' : s.scene; }

    var stage = h('div', { class: 'stage', role: 'img' });
    // Mounted first, so the words below can match what this device is able to draw.
    var live = is3d && config.studio && ECD.coilHost ? ECD.coilHost.create(ctx, stage, config.studio) : null; // the live 3D rig, over the drawn one
    var visual = ECD.viz.mount(stage, { engine: config.visual.engine, preset: config.visual.preset, store: live ? live.store : store });
    var fallback = visual.viewport.fallback;
    if (live) { live.attach(visual.viewport); cleanup.push(live.dispose); }
    cleanup.push(visual.dispose);
    function captionFor(s) {
      if (is3d) return fallback ? config.stillCaption : config.caption;
      return (fallback ? config.stillCaptions : config.captions)[s.scene];
    }
    var lead = fallback ? 'Labelled still of the coil, cut in half and side on. ' : 'Three-dimensional coil. ';

    var caption = h('p', { class: 'caption' }), meaning = h('p', { class: 'caption', text: term });
    var status = room(h('p', { class: 'status' }));
    var read = readoutList(6);
    var amps = ECD.sliders.amps(store), turns = ECD.sliders.turns(store), trace = is3d ? ECD.sliders.trace(store) : null;
    var scenes = is3d ? null : choices('Choose a picture', config.scenes, function (v) { store.set({ scene: v }); });
    var arrange = is3d ? null : choices('Choose the magnets', config.arrangements, function (v) { store.set({ magnets: v }); });

    var reverse = button('Reverse current', function () { store.set({ dir: -store.get().dir, ramp: 1 }); });
    var grip = is3d ? null : button('Right hand', function () { store.set({ grip: !store.get().grip }); }, { 'aria-label': 'Show the right hand' });
    // Off screen the clock waits and this button reads Play, so a tap brings the picture back and carries on.
    var play = button('Play', function () {
      if (player.active()) { store.set({ playing: false }); return; }
      store.set({ playing: true });
      reveal();
    }, { class: 'main' });
    var replay = button('Replay', function () { player.replay(); reveal(); }, { 'aria-label': 'Replay: raise the current from zero' });
    var back = button(is3d ? 'Turn back 30°' : 'Back 30°', function () { player.step(-1); }, { 'data-act': 'back' });
    var step = button(is3d ? 'Turn on 30°' : 'Step 30°', function () { player.step(1); }, { 'data-act': 'step' });
    var reset = button('Reset view', function () { ctx.resetView(); if (live) live.reset(); }, { 'data-act': 'reset' });
    var mode = button('Step mode', ctx.toggleStep, { 'data-act': 'mode' });
    var hint = h('p', { class: 'hint' }), looks = live && live.buttons();

    var el = h('section', { class: 'visual', 'aria-label': is3d ? '3D view' : '2D view' },
      h('figure', { class: 'picture' }, scenes && scenes.el, stage),
      h('div', { class: 'panel' },
        read.el, status.el,
        h('div', { class: 'pair' }, amps.el, turns.el), trace && trace.el, arrange && arrange.el,
        h('div', { class: 'buttons' }, back, step, play, replay, reverse, grip, mode, reset),
        looks && looks.el, hint));
    var figure = el.firstChild;
    var link = linkedMachine(config, live, stage, function () { sync(store.get()); });
    cleanup.push(link.dispose);
    figure.append(h('figcaption', {}, config.points && link.note, meaning, caption));

    var bar = playbackBar(stage, step, play, replay), reveal = bar.reveal;
    cleanup.push(bar.dispose);

    // One turn at full current, and the current rising from zero.
    var makeRoom = onSetting(is3d ? 'rig' : 'teach', ['amps', 'turns', 'dir', 'trace', 'scene', 'magnets', 'machine'], function (s) {
      var own = config.machines && config.machines[s.machine];
      var runs = [];
      for (var i = 0; i <= 72; i++) {
        [[i * 5, 1], [i * 5, 0], [0, i / 72]].forEach(function (at) {
          [true, false].forEach(function (on) { runs.push(Object.assign({}, s, { angle: at[0], ramp: at[1], playing: on })); });
        });
      }
      read.fit(runs.map(function (r) { return own ? own.readouts(r) : M.readouts(r, viewName(s)); }));
      status.fit(runs.map(M.currentStatus));
    });

    function sync(s) {
      var now3d = link.now(), own = now3d.words;
      makeRoom(Object.assign({}, s, { machine: now3d.name }));
      var view = viewName(s), magnets = own ? !own.current : view === 'magnets', data = own ? own.readouts(s) : M.readouts(s, view);
      var plain = own ? !own.coil : view === 'conductor'; // no turns to set, so no mmf
      read.sync(data);
      amps.sync(s); turns.sync(s);
      amps.el.hidden = magnets;
      turns.el.hidden = magnets || plain;
      reverse.hidden = magnets;
      if (trace) trace.sync(s);
      if (scenes) {
        scenes.sync(s.scene);
        arrange.sync(s.magnets);
        arrange.el.hidden = !magnets;
        grip.hidden = magnets;
        setAttr(grip, 'aria-pressed', String(s.grip));
      }
      var active = player.active(), now = M.currentStatus(Object.assign({}, s, { playing: active })), about = own ? own.caption : captionFor(s);
      status.text(now);
      status.el.hidden = magnets;
      if (caption.textContent !== about) caption.textContent = about;
      meaning.hidden = magnets || plain;
      var label = active ? 'Pause' : 'Play';
      if (play.textContent !== label) play.textContent = label;
      play.disabled = replay.disabled = s.stepMode;
      replay.hidden = magnets;
      setAttr(mode, 'aria-pressed', String(s.stepMode));
      mode.disabled = ctx.osReduced();
      if (looks) looks.sync(s);
      var words = s.stepMode
        ? (ctx.osReduced() ? 'Your device asks for less motion, so Step mode stays on. ' : 'Step mode is on. ') + 'Use Back and Step.'
        : is3d && fallback ? 'Use the turn buttons to change the angle in the readout.'
        : own ? own.hint
        : is3d ? 'Swipe the picture sideways to turn the coil, or use the turn buttons.' : 'The 2D and 3D views share the same angle and current.';
      if (hint.textContent !== words) hint.textContent = words;
      // Kept right while playing too. It is a plain label, not a live region, so it is never read out by itself.
      setAttr(stage, 'aria-label', now3d.missing + (own ? own.lead + ' ' + sayRows(data, s.playing) : (is3d ? lead : about + ' ') + M.describe(s, view)));
    }
    function refresh() { player.wake(); sync(store.get()); if (live) live.wake(); }
    visual.viewport.onVisible = refresh;
    if (live) live.onStatus = function () { sync(store.get()); };
    document.addEventListener('visibilitychange', refresh);
    cleanup.push(store.subscribe(sync), function () { document.removeEventListener('visibilitychange', refresh); });
    sync(store.get());

    if (fallback) {
      figure.append(h('p', { class: 'hint', text: 'This device cannot draw the moving view, so a labelled still is shown. The controls and readout work the same.' }));
    }
    var disposed = false;
    // resetCamera sends the live rig's camera home. The Whiteboard link calls it after it applies a preset.
    return { el: el, viewport: visual.viewport, resetCamera: function () { if (live) live.reset(); }, dispose: function () {
      if (disposed) return;
      disposed = true;
      cleanup.forEach(function (f) { f(); });
    } };
  };
  ECD.button = button;
  ECD.ui = { linkedMachine: linkedMachine, slider: slider, readoutList: readoutList, playbackBar: playbackBar, setAttr: setAttr, room: room, onSetting: onSetting };
})(typeof globalThis !== 'undefined' ? globalThis : this);
