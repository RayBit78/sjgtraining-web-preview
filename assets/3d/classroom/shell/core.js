/* ENG-EMT-001 · shell/core.js
   Safe DOM builder, shared store, animation clock, local progress. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};

  /* ---------- DOM: nodes and textContent only ---------- */
  ECD.h = function (tag, props) {
    var el = document.createElement(tag), p = props || {};
    Object.keys(p).forEach(function (k) {
      var v = p[k];
      if (v === undefined || v === null || v === false) return;
      // Keep a number and its unit on one line.
      if (k === 'text') el.textContent = v.replace(/(\d) (?=(?:A|V|Hz|At|Wb|H|s)\b|Ω)/g, '$1\u00a0');
      else if (k === 'on') Object.keys(v).forEach(function (e) { el.addEventListener(e, v[e]); });
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      [].concat(arguments[i]).forEach(function (c) { if (c) el.append(c); });
    }
    return el;
  };

  /* ---------- one state per lesson, shared by all four parts ---------- */
  ECD.createStore = function (defaults) {
    var state = Object.assign({}, defaults), subs = [];
    return {
      defaults: defaults,
      get: function () { return state; },
      set: function (patch, inFrame) {
        state = Object.assign({}, state, patch);
        subs.slice().forEach(function (f) { f(state, inFrame); });
      },
      subscribe: function (f) { subs.push(f); return function () { subs = subs.filter(function (g) { return g !== f; }); }; }
    };
  };

  /* ---------- one clock ----------
     Runs only while playing, on screen, tab visible and Step mode off.
     A lesson can bring its own motion: { moving, tick, halt, start, replay, step }. Without one, the clock
     turns the shared angle and lifts the current. */
  ECD.createPlayer = function (store, motion) {
    var M = ECD.model, frame = 0, last = 0, disposed = false, player = { frames: 0 };
    var way = motion || {
      moving: function (s) { return s.playing; },
      tick: function (s, dt) { return { angle: M.wrap(s.angle + 30 * dt), ramp: Math.min(1, s.ramp + dt / 4) }; },
      start: function () { return { playing: true }; },
      step: function (s, turn) { return { playing: false, ramp: 1, angle: M.stepAngle(s.angle, turn) }; },
      replay: function () { return { angle: store.defaults.angle, ramp: 0, playing: true }; }
    };
    function allowed() {
      var s = store.get();
      return !disposed && way.moving(s) && !s.stepMode && !document.hidden && ECD.viz.anyVisible();
    }
    function tick(now) {
      frame = 0;
      if (!allowed()) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016, s = store.get();
      last = now;
      player.frames++;
      // Draw within this tick so the graph and live text reach the screen together.
      frame = -1;
      store.set(way.tick(s, dt), true);
      if (disposed) return;
      frame = root.requestAnimationFrame(tick);
    }
    function wake() {
      var go = allowed();
      if (!frame && go) { last = 0; frame = root.requestAnimationFrame(tick); }
      if (!go && !disposed && way.halt) {
        var still = way.halt(store.get());
        if (still) store.set(still);
      }
    }
    var off = store.subscribe(wake);
    document.addEventListener('visibilitychange', wake);
    player.wake = wake;
    player.running = function () { return frame !== 0; };
    // True only while the pictures are really moving, not just asked to. Inside a tick that is already known.
    player.active = function () { return store.get().playing && (frame === -1 || allowed()); };
    player.step = function (turn) { store.set(way.step(store.get(), turn)); };
    player.start = function () { store.set(way.start(store.get())); };
    player.replay = function () { store.set(way.replay(store.get())); };
    player.dispose = function () {
      if (disposed) return;
      disposed = true;
      if (frame) root.cancelAnimationFrame(frame);
      frame = 0;
      off();
      document.removeEventListener('visibilitychange', wake);
    };
    return player;
  };

  /* ---------- progress: lesson ticks and country only, on this device only ---------- */
  var KEY = 'ecd.v1';
  ECD.progress = {
    data: { done: [], country: ECD.course.defaultCountry },
    load: function () {
      try {
        var raw = JSON.parse(root.localStorage.getItem(KEY)) || {};
        if (Array.isArray(raw.done)) this.data.done = raw.done.filter(function (id) { return Object.hasOwn(ECD.course.ready, id); });
        if (Object.hasOwn(ECD.course.countries, raw.country)) this.data.country = raw.country;
      } catch (e) { /* storage blocked or damaged: carry on with defaults */ }
    },
    save: function () { try { root.localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* not saved */ } },
    clear: function () {
      this.data = { done: [], country: ECD.course.defaultCountry };
      try { root.localStorage.removeItem(KEY); } catch (e) { /* nothing stored */ }
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
