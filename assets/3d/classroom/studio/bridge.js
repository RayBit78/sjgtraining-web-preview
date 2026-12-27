/* ENG-EMT-001 · MCH-07 Studio v1 · bridge.js
   Wraps window.createWhiteboard and adds the sketch and machine controls under the board. bridge.css adds the aluminium frame and tray.
   Load after whiteboard.js and before studio.js. createSketch and openBoardMachine are looked up only when they are pressed.
   This file never marks or moves the board's own drawing, so Still sketch leaves it exactly as written.
   The sketch also starts by itself, once, when whiteboard.js sends 'wb-drawn': a theory point drawn to its end at 1× or 1.5×, after the hand has left.
   host.dataset.sketch is still, playing or paused. host.dataset.sketchBy is auto while a sketch that started by itself is still running untouched. */
(function (root) {
  'use strict';
  var doc = document, make = root.createWhiteboard, NS = 'http://www.w3.org/2000/svg';
  if (typeof make !== 'function') return; // studio.js then shows its own message

  function h(tag, attrs) {
    var node = doc.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'text') node.textContent = attrs[k]; else node.setAttribute(k, attrs[k]); });
    for (var i = 2; i < arguments.length; i++) node.append(arguments[i]);
    return node;
  }
  function icon(name) {
    var svg = doc.createElementNS(NS, 'svg'), path = doc.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', 'wbx-ico wbx-ico-' + name); svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', ICON[name]);
    svg.append(path);
    return svg;
  }
  var ICON = {
    play: 'M7 4.500v15l12-7.500z', pause: 'M8 5v14M16 5v14', rewind: 'M4 12a8 8 0 1 0 2.700-6M4 3.500V8h4.500',
    still: 'M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500l3.500 3.500',
    machine: 'm12 2.500 8.500 4.700v9.600L12 21.500l-8.500-4.700V7.200zM3.500 7.200 12 12l8.500-4.800M12 12v9.500'
  };

  root.createWhiteboard = function (host, go, practice) {
    var sketch = null, playing = false, seconds = 0, last = 0, frame = 0, open = false, ink = null, point = 0;
    var calm = root.matchMedia('(prefers-reduced-motion: reduce)');

    /* ---------- controls ---------- */
    function button(key, name, label) { return h('button', { type: 'button', 'data-wb': key, 'class': 'wbx-btn wbx-' + key }, icon(name), h('span', { text: label })); }
    var animate = button('animate', 'play', 'Play 2D'), machine = button('machine', 'machine', 'Bring to 3D');
    var rewind = button('rewind', 'rewind', 'Reset 2D'), still = button('still', 'still', 'Still sketch');
    var note = h('p', { 'class': 'unseen', role: 'status' });
    var bar = h('div', { 'class': 'wbx-bar', role: 'group', 'aria-label': 'Sketch and machine' }, animate, machine, rewind, still, note);

    animate.addEventListener('click', toggle);
    rewind.addEventListener('click', function () {
      if (!sketch) return;
      seconds = 0; halt(false); draw();
    });
    still.addEventListener('click', function () { animate.focus({ preventScroll: true }); stop(); }); // focus first, because Still sketch then turns off
    machine.addEventListener('click', function () {
      stop();
      if (typeof root.openBoardMachine === 'function') root.openBoardMachine(Number(host.dataset.point)); else go('rig');
    });

    function sync() {
      var state = !sketch ? 'still' : playing ? 'playing' : 'paused';
      if (state === host.dataset.sketch) return;
      host.dataset.sketch = state;
      animate.replaceChildren(icon(state === 'playing' ? 'pause' : 'play'), h('span', { text: { still: 'Play 2D', playing: 'Pause 2D', paused: 'Resume' }[state] }));
      rewind.disabled = still.disabled = state === 'still';
    }

    /* ---------- the sketch and its clock ---------- */
    function run() { playing = true; last = 0; if (!frame) frame = root.requestAnimationFrame(tick); sync(); }
    // keep: a hidden page, which carries on when it is seen again. Anything else is the apprentice's own pause, reset or stop.
    function halt(keep) { if (!keep) { playing = false; delete host.dataset.sketchBy; } if (frame) root.cancelAnimationFrame(frame); frame = 0; sync(); }
    function stop() {
      var old = sketch;
      sketch = null; ink = null; seconds = 0;
      halt(false);
      if (old) { try { old.dispose(); } catch (e) { root.console.error('The 2D sketch did not close.', e); } }
    }
    function failed(e) { root.console.error('The 2D sketch stopped.', e); stop(); note.textContent = 'The 2D sketch is not available for this point.'; }
    function draw() { try { sketch.render(seconds); return true; } catch (e) { failed(e); return false; } }
    // A new point, a redraw or a new board layout all replace the ink this sketch belongs to.
    function stale() { return host.dataset.section !== 'theory' || !ink[0].isConnected || Number(host.dataset.point) !== point || host.dataset.status !== 'finished'; }
    function tick(now) {
      frame = 0;
      if (!sketch || !playing) return;
      if (stale()) { stop(); return; }
      if (last) seconds += Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (draw()) frame = root.requestAnimationFrame(tick);
    }
    function toggle() {
      if (sketch && stale()) stop();
      if (sketch) { if (playing) halt(false); else run(); return; }
      begin(false);
    }
    // Starts the sketch on the finished ink. auto: the drawing has just ended by itself and nobody pressed Play 2D.
    function begin(auto) {
      note.textContent = '';
      try {
        finish();
        attach();
      } catch (e) { failed(e); return; }
      if (!draw()) return;
      if (auto) host.dataset.sketchBy = 'auto'; // display.js reads this, so the second view is not taken from 3D to 2D
      run();
    }
    // Once for each point drawn to its end. Play 2D pressed early, Instant, a pin, Worked calc, Questions and a redraw never come here.
    host.addEventListener('wb-drawn', function () {
      if (sketch || !open || doc.hidden || calm.matches || host.dataset.section !== 'theory' || host.dataset.status !== 'finished') return;
      begin(true);
    });
    // Makes the sketch from the ink on the board now.
    function attach() {
      var svg = host.querySelector('.wb-ink'), box = svg.viewBox.baseVal, portrait = box.height > box.width;
      point = Number(host.dataset.point);
      ink = Array.from(svg.querySelectorAll('path'));
      if (!ink.length || ink.length !== root.MCH07Boards(point - 1, portrait).strokes.length) throw new Error('The ink does not match boards.js.');
      sketch = root.createSketch(svg, ink, point - 1, portrait);
    }
    // The same finished point, redrawn wide or tall by a resize: the sketch carries on from the same moment, playing or paused.
    function refit() {
      if (!sketch || !stale()) return;
      if (host.dataset.section !== 'theory' || Number(host.dataset.point) !== point || host.dataset.status !== 'finished') { stop(); return; }
      try { sketch.dispose(); } catch (e) { root.console.error('The 2D sketch did not close.', e); }
      sketch = null;
      try { attach(); } catch (e) { failed(e); return; }
      draw();
    }
    // Complete the ink without changing the apprentice's selected speed.
    function finish() {
      board.finish();
      if (host.dataset.status !== 'finished') throw new Error('The board did not finish.');
    }

    /* ---------- these run before the board's own handlers, so a sketch is away before the board redraws ---------- */
    root.addEventListener('click', function (e) {
      var b = sketch && e.target.closest && e.target.closest('button');
      if (b && host.contains(b) && !bar.contains(b) && !b.closest('.wb-speeds, #wb-displays')) stop();
    }, true);
    host.addEventListener('change', function (e) { if (sketch && e.target.closest('#wb-sections')) stop(); }, true); // the section list on a narrow screen
    root.addEventListener('keydown', function (e) {
      if (!open || !sketch || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        var step = host.querySelector(e.key === 'ArrowLeft' ? '[data-wb=back]' : '[data-wb=next]');
        if (!e.repeat && !step.disabled) stop();
        return;
      }
      if (e.key !== ' ') return;
      var on = doc.activeElement;
      if (on && on !== doc.body && on.closest('button, a, input, select, textarea, summary') && !on.closest('[data-go][aria-current]')) return; // a focused control keeps its own Space press
      e.preventDefault(); e.stopImmediatePropagation(); // Space works the sketch while there is one
      if (!e.repeat) toggle();
    }, true);
    calm.addEventListener('change', function (event) {
      if (event.matches && playing) halt(false);
    });
    doc.addEventListener('visibilitychange', function () { if (!playing) return; if (doc.hidden) halt(true); else run(); });

    var board = make(host, go, practice), surface = host.querySelector('.wb-surface');
    host.querySelector('.wb-frame').after(bar);
    sync();
    // The board listens to its own size first. If it changed between wide and tall, its ink is new.
    new root.ResizeObserver(refit).observe(surface);

    return {
      show: function () { open = true; board.show(); },
      reset: function () { stop(); board.reset(); },
      hide: function () { open = false; stop(); board.hide(); },
      section: function (name) { stop(); return board.section(name); },
      openPage: function (name, page) { stop(); return board.openPage(name, page); }
    };
  };
})(window);
