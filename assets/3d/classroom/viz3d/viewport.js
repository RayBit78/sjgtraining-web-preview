/* ENG-EMT-001 · viz3d/viewport.js
   Shared native-canvas viewport used by the 2D engine and the 3D rig:
   lifecycle, resize, pixel-ratio cap, on-screen check, swipe to rotate, fallback, disposal.
   Also the single mount(el, config) entry point for every visual. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};
  var engines = {}, presets = {}, live = [];

  // Copper is always current. Teal is always field. Purple is always voltage. Poles also carry letters.
  ECD.palette = {
    ink: '#14232b', soft: '#4c5d66', paper: '#ffffff', line: '#c9d3d8',
    current: '#a94b12', copper: '#c96f33', copperDark: '#6d2f0c', volts: '#5a3a9c',
    field: '#0a6a80', north: '#b9202b', south: '#1f4b9c', steel: '#aab6bc', glove: '#f0bf4c'
  };

  function viewport(el, opts) {
    var canvas = document.createElement('canvas');
    var ctx = null, w = 0, h = 0, queued = 0, disposed = false, onScreen = true;
    try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }

    var still = null;
    if (ctx) {
      el.appendChild(canvas);
    } else {
      still = document.createElement('div');
      still.className = 'still';
      el.appendChild(still);
    }

    function draw() {
      queued = 0;
      if (disposed) return;
      if (still) { opts.still(still); return; }
      if (!w || !h) return;
      var ratio = Math.min(root.devicePixelRatio || 1, 2);
      var pw = Math.round(w * ratio), ph = Math.round(h * ratio);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      opts.draw(ctx, w, h);
      api.draws++;
    }
    function request(state, inFrame) {
      if (disposed) return;
      if (inFrame === true) {
        // A queued control or resize redraw is covered by this same clock tick.
        if (queued) root.cancelAnimationFrame(queued);
        draw();
      } else if (!queued) queued = root.requestAnimationFrame(draw);
    }
    function measure() {
      w = el.clientWidth;
      h = el.clientHeight;
      request();
    }
    var ro = new ResizeObserver(measure);
    ro.observe(el);
    var io = new IntersectionObserver(function (entries) {
      onScreen = entries[entries.length - 1].isIntersecting;
      if (api.onVisible) api.onVisible(); // coming or going: the clock and the Play button both need to know
    });
    io.observe(el);

    // Sideways swipe turns the coil. Up and down still scrolls the page (touch-action: pan-y).
    var lastX = null;
    function down(e) { if (opts.grab) opts.grab(); lastX = e.clientX; el.setPointerCapture(e.pointerId); }
    function move(e) {
      if (lastX === null) return;
      opts.drag((lastX - e.clientX) * 0.5, e.clientX - lastX); // degrees for the EM-01 coil, then plain pixels
      lastX = e.clientX;
    }
    function up() { lastX = null; }
    if (opts.drag) {
      el.classList.add('can-drag');
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    }

    var api = {
      draws: 0, request: request, fallback: !ctx,
      visible: function () { return !disposed && onScreen && el.clientWidth > 0; },
      // Safe to call twice: the second call must not take another view off the list.
      dispose: function () {
        if (disposed) return;
        disposed = true;
        if (queued) root.cancelAnimationFrame(queued);
        queued = 0;
        api.onVisible = null;
        ro.disconnect();
        io.disconnect();
        el.removeEventListener('pointerdown', down);
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        el.classList.remove('can-drag');
        el.replaceChildren();
        var at = live.indexOf(api);
        if (at >= 0) live.splice(at, 1);
      }
    };
    live.push(api);
    measure();
    return api;
  }

  /* ---------- small drawing helpers shared by both engines ---------- */
  function head(ctx, x, y, dx, dy, size, colour) {
    var a = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.7, size * 0.72);
    ctx.lineTo(-size * 0.35, 0);
    ctx.lineTo(-size * 0.7, -size * 0.72);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.restore();
  }

  function label(ctx, text, x, y, opts) {
    var o = opts || {};
    ctx.font = (o.weight || 600) + ' ' + (o.size || 14) + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (o.halo !== false) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = o.colour || ECD.palette.ink;
    ctx.fillText(text, x, y);
  }

  function poleColour(p) { return p === 'N' ? ECD.palette.north : p === 'S' ? ECD.palette.south : ECD.palette.soft; }

  // Letter plus end name, kept inside the canvas.
  function poleTag(ctx, w, x, y, end, pole) {
    var text = (end ? 'End ' + end : '') + (end && pole ? ' · ' : '') + pole;
    ctx.font = '700 15px system-ui, -apple-system, "Segoe UI", sans-serif';
    var tw = ctx.measureText(text).width + 16;
    x = Math.max(tw / 2 + 2, Math.min(w - tw / 2 - 2, x));
    ctx.fillStyle = poleColour(pole);
    ctx.beginPath();
    ctx.rect(x - tw / 2, y - 13, tw, 26);
    ctx.fill();
    label(ctx, text, x, y + 0.5, { size: 15, weight: 700, colour: '#ffffff', halo: false });
  }

  ECD.viz = {
    viewport: viewport, head: head, label: label, poleTag: poleTag, poleColour: poleColour, live: live,
    register: function (name, fn) { engines[name] = fn; },
    // Named presets live in the lesson file, one set per lesson.
    preset: function (name, values) { presets[name] = values; },
    mount: function (el, config) { return engines[config.engine](el, { store: config.store, preset: presets[config.preset] }); },
    anyVisible: function () { return live.some(function (v) { return v.visible(); }); }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
