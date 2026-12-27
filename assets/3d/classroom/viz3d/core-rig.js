/* ENG-EMT-001 · viz3d/core-rig.js
   3D Rig 3 · a coil on a hollow tube, with an iron core that slides in or out. Real points in space,
   turned and projected onto a plain 2D canvas, cut into short pieces and drawn far to near.

   World axes as in model.js. The coil lies along x. Plus current goes in at lead 1 (-x end), winds
   anticlockwise seen from the +x end, and leaves by lead 2. Swiping right turns the near side right. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};
  var L = ECD.inductance, V = ECD.viz, S = ECD.scope, R = ECD.rl, P = ECD.palette, TAU = Math.PI * 2;
  var CAMERA = 9, HALF = 1.2, RADIUS = 0.72, TUBE = { half: 1.36, r: 0.56 }, ROD = { half: 1.6, r: 0.44 }, LEAD = 0.28, SLIDE = 3.1;
  var PER_LOOP = 40, SIDES = 20, FACES = 32, CUTS = 12;

  // World to screen: [x, y, depth towards the viewer].
  function camera(cx, cy, scale, angle, tilt) {
    var a = angle * Math.PI / 180, b = tilt * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), ct = Math.cos(b), st = Math.sin(b);
    function at(p) {
      var z = -p[0] * s + p[2] * c, depth = p[1] * st + z * ct, k = scale * CAMERA / (CAMERA - depth);
      return [cx + (p[0] * c + p[2] * s) * k, cy - (p[1] * ct - z * st) * k, depth];
    }
    // How far a direction in the coil's cross-section, or along it, leans towards the viewer.
    at.toward = function (d) { return d[1] * st + (-d[0] * s + d[2] * c) * ct; };
    at.nearest = Math.atan2(-c * ct, -st); // winding angle of the side facing the viewer
    return at;
  }
  // Starts and ends at the bottom, where the leads come off. theta runs the way plus current flows.
  function winding(theta, loops) {
    return [-HALF + 2 * HALF * theta / (TAU * loops), -RADIUS * Math.cos(theta), -RADIUS * Math.sin(theta)];
  }
  function ring(x, r, theta) { return [x, r * Math.cos(theta), r * Math.sin(theta)]; }

  function scene(ctx, x, y, w, h, s, d, preset) {
    var loops = s.turns / L.PER_LOOP, scale = Math.min(w / 3.55, (h - 22) / 2.62), cy = y + (h - 22 - 2.62 * scale) / 2 + 1.1 * scale, at = camera(x + w / 2, cy, scale, s.angle, preset.tilt);
    var thick = Math.max(3.5, Math.min(scale * 0.13, scale * 2 * HALF / loops * 0.62)), jobs = [], i, j;
    function job(z, f) { jobs.push([z, f]); }
    function outline(cx, r, n) { var out = []; for (var k = 0; k < n; k++) out.push(at(ring(cx, r, k / n * TAU))); return out; }

    // Shadow on the bench, so the coil sits in space.
    ctx.beginPath();
    ctx.ellipse(x + w / 2, cy + scale * 1.08, scale * (0.55 + 0.95 * Math.abs(Math.cos(s.angle * Math.PI / 180))), scale * 0.17, 0, 0, TAU);
    ctx.fillStyle = 'rgba(20,35,43,0.09)';
    ctx.fill();

    // Clear tube the coil is wound on: the inside wall away from the viewer, then a rim at each end.
    for (i = 0; i < SIDES; i++) (function (i) {
      var a = i / SIDES * TAU, b = (i + 1) / SIDES * TAU, m = (a + b) / 2, lean = at.toward([0, Math.cos(m), Math.sin(m)]);
      if (lean < 0) {
        var q = [ring(-TUBE.half, TUBE.r, a), ring(TUBE.half, TUBE.r, a), ring(TUBE.half, TUBE.r, b), ring(-TUBE.half, TUBE.r, b)].map(at);
        job((q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4, function () { S.fill(ctx, q, 'rgba(196,212,220,' + (0.30 - 0.2 * lean).toFixed(3) + ')'); });
      }
      [-1, 1].forEach(function (end) {
        var p = at(ring(end * TUBE.half, TUBE.r, a)), n = at(ring(end * TUBE.half, TUBE.r, b));
        job((p[2] + n[2]) / 2, function () { S.path(ctx, [p, n], '#7f929b', 4); S.path(ctx, [p, n], '#dfe8ec', 2); });
      });
    })(i);

    // Iron bar. It slides along the coil when swapped.
    var going = s.core === 'iron' ? 1 - s.swap : s.swap, ease = going * going * (3 - 2 * going), shift = SLIDE * ease;
    if (going < 1) {
      var fade = Math.min(1, (1 - going) * 2.5);
      for (i = 0; i < FACES; i++) (function (i) {
        var a = i / FACES * TAU, b = (i + 1) / FACES * TAU, m = (a + b) / 2, up = [0, Math.cos(m), Math.sin(m)];
        var step = 2 * ROD.half / CUTS, eye = at.toward(up) - ROD.r / CAMERA;
        if (eye <= 0) return;
        var light = Math.max(0, 0.72 * Math.cos(m) + 0.5 * eye), grey = Math.round(118 + 104 * Math.min(1, light));
        var shade = 'rgb(' + (grey - 8) + ',' + grey + ',' + (grey + 5) + ')';
        for (j = 0; j < CUTS; j++) (function (l) {
          var q = [ring(l, ROD.r, a), ring(l + step, ROD.r, a), ring(l + step, ROD.r, b), ring(l, ROD.r, b)].map(at);
          job((q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4, function () {
            ctx.globalAlpha = fade;
            S.fill(ctx, q, shade, shade);
            if (i % 2) S.path(ctx, [q[0], q[1]], 'rgba(40,52,60,0.16)', 1); // edges of the iron sheets
            ctx.globalAlpha = 1;
          });
        })(shift - ROD.half + j * step);
      })(i);
      [-1, 1].forEach(function (end) {
        var centre = at([shift + end * ROD.half, 0, 0]);
        // Facing test with the true camera position, so an end never shows through the bar.
        var e = outline(shift + end * ROD.half, ROD.r, 32), area = 0;
        e.forEach(function (p, n) { var q = e[(n + 1) % 32]; area += p[0] * q[1] - q[0] * p[1]; });
        if (area * end >= 0) return;
        job(centre[2] + 0.12, function () {
          ctx.globalAlpha = fade;
          S.fill(ctx, e, S.blend(ctx, centre[0], centre[1] - scale * ROD.r, centre[0], centre[1] + scale * ROD.r, ['#dfe6e9', '#aebac0']), '#3f4c54');
          for (var n = -3; n <= 3; n++) {
            var y0 = n / 4 * ROD.r, z0 = Math.sqrt(ROD.r * ROD.r - y0 * y0);
            S.path(ctx, [at([shift + end * ROD.half, y0, -z0]), at([shift + end * ROD.half, y0, z0])], 'rgba(40,52,60,0.4)', 1);
          }
          ctx.globalAlpha = 1;
        });
      });
    }

    // Winding. The dark edge sits a little further back than the copper.
    var pts = [], total = loops * PER_LOOP;
    for (i = 0; i <= total; i++) pts.push(at(winding(i / PER_LOOP * TAU, loops)));
    function wire(a, b) {
      var z = (a[2] + b[2]) / 2, near = Math.max(0, Math.min(1, (z + 1) / 2));
      job(z - 0.12, function () { S.path(ctx, [a, b], P.copperDark, thick + 2.2); });
      job(z, function () { S.path(ctx, [a, b], 'rgb(' + Math.round(132 + 88 * near) + ',' + Math.round(62 + 66 * near) + ',' + Math.round(26 + 42 * near) + ')', thick); });
    }
    for (i = 0; i < total; i++) wire(pts[i], pts[i + 1]);
    var ends = [pts[0], pts[total]], feet = [at([-HALF, -RADIUS - LEAD, 0]), at([HALF, -RADIUS - LEAD, 0])];
    wire(feet[0], ends[0]);
    wire(ends[1], feet[1]);

    // Arrows on the winding: white = current, purple = back-EMF, on different loops so both can be read.
    function mark(theta, way, colour, edge, size) {
      if (theta < 0.1 || theta > loops * TAU - 0.1) return;
      var p = at(winding(theta, loops)), q = at(winding(theta + way * 0.06, loops));
      job(p[2] + 0.13, function () {
        V.head(ctx, p[0], p[1], q[0] - p[0], q[1] - p[1], size * 1.45, edge);
        V.head(ctx, p[0], p[1], q[0] - p[0], q[1] - p[1], size, colour);
      });
    }
    var big = Math.max(6.5, thick * 0.95);
    [1, 2, 3, 4].forEach(function (n) {
      var face = at.nearest + Math.round(n * loops / 5 + 0.2) * TAU;
      if (n % 2) { if (d.amps >= 0.005) mark(face, 1, '#fff', P.copperDark, big); }
      else if (d.push) mark(face, d.push, P.volts, '#fff', big);
    });

    // Terminals, named so the leads can be followed as the coil turns. The far one can go out of sight.
    feet.forEach(function (f, n) {
      job(f[2] + 0.13, function () {
        S.disc(ctx, f[0], f[1], 5, '#fff', P.ink);
        V.label(ctx, n ? 'Out' : 'In', f[0], f[1] + 15, { size: 13, weight: 700 });
      });
    });

    jobs.map(function (q, n) { return [q[0], n, q[1]]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (q) { q[2](); });

  }

  function draw(ctx, w, h, s, preset) {
    var d = L.derive(s), wide = w >= 660, rw = wide ? w * 0.5 : w, rh = wide ? h - 8 : h * 0.56, bar = wide ? 56 : 38;
    ctx.lineCap = ctx.lineJoin = 'round';
    scene(ctx, 0, wide ? 34 : 18, rw, rh - bar - (wide ? 34 : 18), s, d, preset);
    V.label(ctx, s.turns + ' turns, ' + (s.core === 'iron' ? 'iron core' : 'air core (hollow tube)'), wide ? rw / 2 : 8, wide ? 20 : 12, { size: wide ? 16 : 14, weight: 700, align: wide ? 'center' : 'left' });
    R.strip(ctx, 6, rh - bar, rw - 12, bar - 2, s, d);
    if (wide) R.graphs(ctx, rw + 4, 6, w - rw - 4, h - 10, s, true);
    else R.graphs(ctx, 0, rh + 2, w, h - rh - 3, s, true);
  }

  function mount(el, config) {
    var store = config.store, hand = ECD.swipeToTurn(store);
    var view = V.viewport(el, {
      draw: function (ctx, w, h) { draw(ctx, w, h, store.get(), config.preset); },
      still: function (box) { R.still(box, 'still-core', store.get()); },
      grab: hand.grab, drag: hand.drag
    });
    var off = store.subscribe(view.request);
    return { viewport: view, dispose: function () { off(); view.dispose(); } };
  }
  ECD.coreRig = { camera: camera, winding: winding, draw: draw };
  V.register('core-rig', mount);
})(typeof globalThis !== 'undefined' ? globalThis : this);
