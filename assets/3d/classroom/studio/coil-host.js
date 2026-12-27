/* ENG-EMT-001 · studio/coil-host.js
   Puts the live Studio coil (rigs/coil.js) on the 3D Machine part of LESSON-EM-01, EM-02 and EM-03.
   shell/visual.js, motion.js and inductor.js use it when a lesson's rig has studio settings. Without this file, the rig
   builder or WebGL, each lesson keeps its own drawn 3D view, and every control still works.

   window.createCoil(host, lessonId) -> { update(s, d, view, dt), reset(), dispose() }, or null. Same contract as rigs/cage.js.
     s     the lesson state exactly as it is stored
     d     the lesson's own derived values: ECD.model.derive(s), ECD.induction.derive(s, 'coil') or ECD.inductance.derive(s)
     view  { style: 1|2|3, labels, exploded, cutaway, reduced, point }. point: the whiteboard point it was opened from, or 0
            dt  seconds, 0 on the first frame

   studio settings in a lesson: { make, id, derive(s), actions(store), cutaway, hint }
     actions  what a finger on the rig does. The rig sends 'studio-rig-action' with { action, stage, value, pixels }, and the
              function of that name makes the change the lesson's own controls would make. The rig keeps its camera for the rest.
     cutaway  its starting value. Leave it out to leave out the button.
     hint     words for the live rig, if they differ from the drawn view.

   The rig fills the picture and draws its own meter and graphs. The drawn view waits underneath and takes over if the rig
   cannot start or stops. The frame loop follows shell/lab.js, which keeps its own copy for lessons made with ECD.lab. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {}, uid = 0;
  // In the lesson state, so Reset view, Reset all and a Whiteboard preset put them back like any other setting.
  var KEYS = { labels: 'rigLabels', exploded: 'rigExploded', cutaway: 'rigCutaway' };
  var CSS = '.coil-box{position:absolute;inset:0;overflow:hidden;background:var(--stage,#0d1216)}.coil-box[hidden]{display:none}' +
    '.coil-box>.lab-rig{position:relative;width:100%;height:100%;overflow:hidden}.coil-box canvas{touch-action:pan-y !important}' +
    '.coil-view button{min-height:44px;padding:4px 6px}';

  function addStyle() {
    if (document.getElementById('coil-host-style')) return;
    var css = document.createElement('style');
    css.id = 'coil-host-style';
    css.textContent = CSS;
    document.head.append(css);
  }
  function hasWebGL() {
    try {
      var gl = document.createElement('canvas').getContext('webgl2'), spare = gl && gl.getExtension('WEBGL_lose_context');
      if (spare) spare.loseContext();
      return !!gl;
    } catch (e) { return false; }
  }
  function themeStyle() {
    var n = Number(document.documentElement.dataset.style);
    return n === 1 || n === 2 ? n : 3;
  }

  // ctx: { store, osReduced }. stage: the picture. Make this first, mount the drawn view with api.store, then attach its viewport.
  function create(ctx, stage, option) {
    var store = ctx.store, status = 'waiting', box = null, host = null, machine = null, port = null, actions = option.actions ? option.actions(store) : {};
    var frame = 0, last = 0, drawn = false, disposed = false, answers = store.get().answers, lastState = null, lastData = null;
    var api = { onStatus: null };

    // A covered drawn view does not need to draw. It catches up as soon as it is shown again.
    function hidden() { return !!box && (status === 'waiting' || status === 'live'); }
    api.store = {
      defaults: store.defaults, get: store.get, set: store.set,
      subscribe: function (f) { return store.subscribe(function (s, inFrame) { if (!hidden()) f(s, inFrame); }); }
    };

    function show(next) { // waiting, live, lost or off
      if (status === next) return;
      status = next;
      if (box) box.hidden = next !== 'live';
      if (next !== 'live' && port) port.request();
      if (api.onStatus) api.onStatus();
    }
    // Close the rig and give its WebGL context back at once, not whenever the browser gets round to it.
    function close() {
      var old = machine, was = box, inner = host;
      machine = box = host = null;
      if (!was) return;
      inner.removeEventListener('webglcontextlost', lost, true);
      inner.removeEventListener('webglcontextrestored', restored, true);
      inner.removeEventListener('studio-rig-action', act);
      inner.removeEventListener('pointerdown', keep);
      var canvases = Array.from(inner.querySelectorAll('canvas'));
      try { if (old) old.dispose(); } catch (e) { root.console.warn('ECD.coilHost ' + option.id + ': the 3D rig did not close cleanly.', e); }
      canvases.forEach(function (c) {
        try { var gl = c.getContext('webgl2'), spare = gl && gl.getExtension('WEBGL_lose_context'); if (spare) spare.loseContext(); } catch (e) { /* already gone */ }
      });
      was.remove();
    }
    function drop(error) {
      if (error) root.console.warn('ECD.coilHost ' + option.id + ': the 3D rig stopped. Showing the drawn view.', error);
      close();
      show('off');
    }
    function lost(e) { e.preventDefault(); if (machine) show('lost'); } // preventDefault asks the browser to bring it back
    function restored() {
      if (!machine) return;
      show('live');
      // The drawn coil may have turned past edge-on meanwhile. The sliding magnet starts again right out, north end first.
      if (sliding() && store.get().coil.f < 0) store.set({ coil: ECD.induction.track('coil', 3) });
      wake();
    }
    // The drawn view has its own drag on the same picture. A touch on the rig is for the rig alone.
    function keep(e) { e.stopPropagation(); }
    // Taking an action tells the rig to leave its camera still for that drag.
    function act(e) {
      var f = e.detail && Object.hasOwn(actions, e.detail.action) && actions[e.detail.action];
      if (!f) return;
      e.preventDefault();
      f(e.detail);
    }

    function open() {
      if (!root.THREE || typeof root[option.make] !== 'function' || !hasWebGL()) { drop(); return; }
      try { machine = root[option.make](host, option.id); } catch (e) { drop(e); return; }
      if (!machine) { drop(); return; }
      show('live');
    }
    /* ---------- LESSON-EM-02 whiteboard points 1 to 4: the magnet slides instead of the coil turning ----------
       shell/app.js keeps the linked point in the page data. The shared coil track still holds the flux, so the readout, sliders,
       steps, meter and graphs all agree with the picture. rigs/coil.js holds the few sums that turn one into the other. */
    function linked() { return Number(document.documentElement.dataset.linked) || 0; }
    // The linked point's own machine, while the rig is on show or about to open. '' = the lesson's regular machine or the drawn view.
    function subject() {
      var make = root[option.make];
      return (status === 'waiting' || status === 'live') && make && make.subjectOf ? make.subjectOf(option.id, linked()) : '';
    }
    function sliding() {
      var name = subject();
      return (name === 'slide' || name === 'race') && status === 'live' ? root[option.make].slide : null;
    }
    var seen = store.get().coil, spare = 0, phone = root.matchMedia && root.matchMedia('(max-width: 600px), (max-width: 960px) and (pointer: coarse)'); // the same phones as shell/motion.js
    if (option.id === 'em-02') actions.slide = function (a) {
      var math = sliding(), s = store.get(), k;
      if (!math) return;
      if (a.stage === 'start') { spare = 0; return; }
      if (a.stage !== 'move' || !a.pixels) return;
      k = math.settle(s.coil);
      var low = k.f < 0 ? 1 : 3, motion = ECD.induction.motion; // the push in, south or north end first
      s = Object.assign({}, s, { coil: k });
      if (!s.stepMode && !(phone && phone.matches)) { store.set(motion.send(s, Math.max(low, Math.min(low + 1, motion.aim(k) + a.pixels * 0.5 / 90)), true)); return; }
      spare += a.pixels; // Step mode and phones: whole steps, as the other pictures do
      while (Math.abs(spare) >= 60) {
        var way = Math.sign(spare);
        spare -= way * 60;
        k = math.settle(store.get().coil);
        if (way > 0 ? k.place < low + 1 - 1e-9 : k.place > low + 1e-9) store.set(motion.step(Object.assign({}, store.get(), { coil: k }), way));
      }
    };
    // Play: push in, hold still, pull out. The lesson clock has just turned the coil by this much time, so use that time for the magnet.
    // The new track goes into the same state object, before the picture and the readout see it, so nothing is drawn twice.
    function slide(s, inFrame) {
      var math = inFrame === true && s.playing && s.part === 'rig' && seen && sliding(), time = math ? s.coil.t - seen.t : 0;
      if (time > 0) s.coil = math.play(seen, time, s);
      else if (inFrame !== true && s.coil && s.part === 'rig' && sliding()) {
        var k = s.coil, stepped = !k.move && k.stepRate !== null;
        if (k.t === 0 && k.place === 0) s.coil = ECD.induction.track('coil', 3); // Replay and Reset view start right out, north end first
        else if (stepped && k.place === 5) s.coil = Object.assign({}, k, { place: 3 }); // stepped all the way out: the next step is a new push
        else if (stepped && seen.f === 0 && seen.place === 3 && Math.abs(k.place - 8 / 3) < 1e-6) s.coil = seen; // already right out, so no step back
      }
      seen = s.coil;
    }
    function derive(s) { if (s !== lastState) { lastData = option.derive(s); lastState = s; } return lastData; }
    function viewOf(s) {
      return {
        style: themeStyle(), labels: s[KEYS.labels] !== false, exploded: s[KEYS.exploded] === true,
        point: linked(), cutaway: s[KEYS.cutaway] === true, reduced: !!s.stepMode || ctx.osReduced()
      };
    }
    function draw() {
      var s = store.get(), now = root.performance.now(), dt = last ? Math.max(0, Math.min(0.05, (now - last) / 1000)) : 0;
      last = now;
      try { machine.update(s, derive(s), viewOf(s), dt); } catch (e) { drop(e); }
    }
    function wanted() { return !disposed && status !== 'off' && status !== 'lost' && store.get().part === 'rig' && !document.hidden && !!port && port.visible(); }
    function tick() {
      frame = 0;
      if (!wanted()) { last = 0; return; }
      if (!machine) open();
      if (machine) {
        if (drawn) drawn = false; else draw(); // the lesson clock has already drawn this frame
        if (shown !== linked()) { shown = linked(); if (api.onStatus) api.onStatus(); } // the hint follows the machine on show
      }
      if (wanted()) frame = root.requestAnimationFrame(tick);
    }
    function wake() { if (!frame && wanted()) { last = 0; drawn = false; frame = root.requestAnimationFrame(tick); } }

    var shown = -1, off = store.subscribe(function (s, inFrame) {
      slide(s, inFrame);
      // Only Reset all swaps the answers for an empty set, so the camera goes home with everything else.
      var cleared = s.answers !== answers && s.answers && !Object.keys(s.answers).length;
      answers = s.answers;
      if (cleared) api.reset();
      // Draw within the clock tick, so the rig and the live readout reach the screen together.
      if (inFrame === true && status === 'live' && frame && wanted()) { draw(); drawn = true; } else drawn = false;
      wake();
    });
    root.addEventListener('studio-style', wake); // a new style shows on the next frame, because every frame reads it

    api.status = function () { return status; };
    api.subject = subject;
    api.math = function () { return root[option.make].slide; }; // turns the coil track into the sliding magnet and back
    // Words for the picture on show. Waiting counts as live, so nothing changes under the apprentice as the rig opens.
    api.hint = function (words) {
      if (sliding()) return 'Drag the magnet sideways to slide it. Stop and the voltage drops to zero. Drag beside it to look around.';
      return option.hint && (status === 'waiting' || status === 'live') ? option.hint : words;
    };
    api.wake = wake;
    api.attach = function (viewport) {
      port = viewport;
      if (viewport.fallback) { status = 'off'; return; } // no canvas at all: the labelled still stays
      addStyle();
      host = ECD.h('div', { class: 'lab-rig' });
      box = ECD.h('div', { class: 'coil-box' }, host);
      host.addEventListener('webglcontextlost', lost, true);
      host.addEventListener('webglcontextrestored', restored, true);
      host.addEventListener('studio-rig-action', act);
      host.addEventListener('pointerdown', keep);
      stage.append(box);
      wake();
    };
    api.reset = function () {
      if (!machine) return;
      try { machine.reset(); } catch (e) { drop(e); }
    };
    api.dispose = function () {
      if (disposed) return;
      disposed = true;
      off();
      root.removeEventListener('studio-style', wake);
      if (frame) root.cancelAnimationFrame(frame);
      frame = 0;
      api.onStatus = null;
      close();
    };

    /* Labels, Explode and Cutaway. Without the 3D rig they turn off but keep their place, so nothing moves. */
    var names = [['labels', 'Labels'], ['exploded', 'Explode']].concat(option.cutaway === undefined ? [] : [['cutaway', 'Cutaway']]);
    api.buttons = function () {
      var h = ECD.h, id = 'coil-view-' + (++uid), title = ECD.ui.room(h('span', { id: id }));
      title.fit(['3D view', '3D is off']);
      var list = names.map(function (n) {
        return ECD.button(n[1], function () { var p = {}; p[KEYS[n[0]]] = !store.get()[KEYS[n[0]]]; store.set(p); }, { 'aria-pressed': 'false', 'data-view': n[0] });
      });
      return {
        el: h('div', { class: 'lab-pick lab-view coil-view' }, title.el, h('div', { class: 'lab-options', role: 'group', 'aria-labelledby': id }, list)),
        sync: function (s) {
          var down = status === 'off' || status === 'lost';
          title.text(down ? '3D is off' : '3D view');
          list.forEach(function (b, i) {
            var none = names[i][0] === 'cutaway' && ['magnet', 'wire', 'grip'].indexOf(subject()) >= 0; // nothing to cut on these
            b.disabled = down || none;
            ECD.ui.setAttr(b, 'aria-pressed', String(!none && s[KEYS[names[i][0]]] === true));
          });
        }
      };
    };
    return api;
  }

  ECD.coilHost = { create: create, KEYS: KEYS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
