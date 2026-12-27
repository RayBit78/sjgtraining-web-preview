/* ENG-EMT-001 · viz3d/generator-rig.js
   3D Rig 2 · a coil on an upright shaft between fixed poles. Procedural geometry on a plain 2D canvas.
   The poles stand clear of the coil on each side, so they are drawn first and last. Everything between
   them is cut into short pieces and drawn far to near.

   World axes as in model.js. Turning on (+) is anticlockwise seen from above. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};
  var I = ECD.induction, V = ECD.viz, S = ECD.scope, P = ECD.palette, TAU = Math.PI * 2;
  var CAMERA = 9, HALF = 0.82, TALL = 0.72, POLE = { near: 1.12, far: 1.95, y: 0.84, z: 0.72 };
  var RINGS = [-1.16, -1.38], STRANDS = [-0.075, 0, 0.075], BITS = 6;

  function camera(cx, cy, scale, preset) {
    var a = preset.yaw * Math.PI / 180, b = preset.tilt * Math.PI / 180, c = Math.cos(a), s = -Math.sin(a), ct = Math.cos(b), st = Math.sin(b);
    return function (p) { // [screen x, screen y, depth towards the viewer, size]
      var z = -p[0] * s + p[2] * c, depth = p[1] * st + z * ct, k = scale * CAMERA / (CAMERA - depth);
      return [cx + (p[0] * c + p[2] * s) * k, cy - (p[1] * ct - z * st) * k, depth, k];
    };
  }

  // Directions at an angle. side = towards the marked upright. face = out of the marked face.
  // side × up = face, so plus current (up the marked side, over the top) makes a field out of the marked face.
  function axes(degrees) {
    var a = degrees * Math.PI / 180;
    return { side: [-Math.sin(a), 0, -Math.cos(a)], face: [Math.cos(a), 0, -Math.sin(a)] };
  }
  // The coil in the direction plus current takes, from its lower ring lead round to its upper ring lead.
  function outline(degrees, strand) {
    var x = axes(degrees);
    return [[0.13, -TALL], [HALF, -TALL], [HALF, TALL], [-HALF, TALL], [-HALF, -TALL], [-0.13, -TALL]].map(function (p) {
      return [x.side[0] * p[0] + x.face[0] * strand, p[1], x.side[2] * p[0] + x.face[2] * strand];
    });
  }

  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  function poleBlock(ctx, at, way, letter) {
    var a = way * POLE.near, b = way * POLE.far, Y = POLE.y, Z = POLE.z;
    var c = letter === 'N' ? ['#e4727a', '#b9202b', '#861620', '#f0a3a8'] : ['#6d92d4', '#1f4b9c', '#153670', '#9db7e6'];
    [
      [[[b, -Y, Z], [a, -Y, Z], [a, Y, Z], [b, Y, Z]], [c[0], c[1], c[2]]],       // front
      [[[b, Y, Z], [a, Y, Z], [a, Y, -Z], [b, Y, -Z]], [c[3], c[0]]],             // top
      [[[a, -Y, Z], [a, -Y, -Z], [a, Y, -Z], [a, Y, Z]], [c[1], c[2]]],           // face next to the coil
      [[[b, -Y, -Z], [b, -Y, Z], [b, Y, Z], [b, Y, -Z]], [c[1], c[2]]]            // outer end
    ].forEach(function (f) {
      var q = f[0].map(at), area = 0;
      q.forEach(function (p, i) { var n = q[(i + 1) % 4]; area += p[0] * n[1] - n[0] * p[1]; });
      if (way > 0) area = -area;
      if (area >= 0) return; // turned away from the viewer
      S.fill(ctx, q, S.blend(ctx, q[2][0], Math.min(q[2][1], q[3][1]), q[0][0], q[0][1], f[1]), 'rgba(20,35,43,0.65)');
    });
    var m = at([(a + b) / 2, 0, Z]);
    V.label(ctx, letter, m[0], m[1], { size: Math.round(m[3] * 0.52), weight: 800, colour: '#fff', halo: false });
  }

  function rig(ctx, x, y, w, h, s, d, preset) {
    var k = s.coil, deg = k.place * 90, scale = Math.min(w / 4.6, h / 3.25), cx = x + w / 2;
    var at = camera(cx, y + 1.38 * scale, scale, preset), ax = axes(deg), thick = Math.max(3, scale * 0.06), jobs = [];
    function job(z, f) { jobs.push([z, f]); }

    poleBlock(ctx, at, -1, 'N');

    // Shaft, slip rings and brushes.
    var shaft = [];
    for (var i = 0; i <= 10; i++) shaft.push(at([0, -1.52 + 2.62 * i / 10, 0]));
    shaft.slice(1).forEach(function (p, n) {
      var q = shaft[n], r = scale * 0.045;
      job(p[2], function () {
        ctx.lineCap = 'butt';
        S.path(ctx, [q, p], S.blend(ctx, p[0] - r, 0, p[0] + r, 0, ['#5f6e76', '#eef3f5', '#8a989f', '#4f5c63']), r * 2);
        ctx.lineCap = 'round';
      });
    });
    RINGS.forEach(function (ry) {
      var c = at([0, ry, 0]), e = at([0, ry + 0.12, 0]), r = 0.2 * scale, flat = r * Math.sin(preset.tilt * Math.PI / 180);
      job(c[2] + 0.25, function () {
        ctx.beginPath();
        ctx.ellipse(c[0], c[1], r, flat, 0, 0, Math.PI);
        ctx.ellipse(e[0], e[1], r, flat, 0, Math.PI, TAU);
        ctx.closePath();
        ctx.fillStyle = S.blend(ctx, c[0] - r, 0, c[0] + r, 0, ['#8a6516', '#f6dc8c', '#c99a33', '#75530f']);
        ctx.fill();
        ctx.strokeStyle = '#4d380b';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(e[0], e[1], r, flat, 0, 0, TAU);
        ctx.fillStyle = '#ecd08a';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = P.ink;
        ctx.fillRect(c[0] + r - 2, (c[1] + e[1]) / 2 - 4, 9, 8); // brush
      });
    });

    // Field between the poles. Lines that pass through the coil are drawn strong.
    var reach = HALF * Math.abs(Math.cos(deg * Math.PI / 180)) - 0.02;
    [-0.66, -0.33, 0, 0.33, 0.66].forEach(function (z) {
      [-0.48, 0, 0.48].forEach(function (yy) {
        var linked = Math.abs(z) < reach;
        for (var n = 0; n < 8; n++) (function (n) {
          var a = at([POLE.near * (-1 + n / 4), yy, z]), b = at([POLE.near * (-1 + (n + 1) / 4), yy, z]);
          job((a[2] + b[2]) / 2, function () {
            ctx.globalAlpha = linked ? 0.9 : 0.28;
            S.path(ctx, [a, b], P.field, linked ? 2 : 1.3);
            if (n === 1 || n === 6) V.head(ctx, b[0], b[1], b[0] - a[0], b[1] - a[1], linked ? 6.5 : 5, P.field);
            ctx.globalAlpha = 1;
          });
        })(n);
      });
    });

    // Tint inside the coil: the deeper the teal, the more flux.
    var face = outline(deg, 0).slice(1, 5).map(at);
    job(0, function () { S.fill(ctx, face, 'rgba(10,106,128,' + (0.06 + 0.3 * Math.abs(k.f)).toFixed(3) + ')'); });

    // Coil: dark edge a little further back than the copper.
    STRANDS.forEach(function (strand) {
      var pts = outline(deg, strand);
      pts.slice(1).forEach(function (end, e) {
        for (var n = 0; n < BITS; n++) {
          (function (a, b, marked) {
            var z = (a[2] + b[2]) / 2, near = Math.max(0, Math.min(1, (z + 0.9) / 1.8));
            job(z - 0.06, function () { S.path(ctx, [a, b], P.copperDark, thick + 2.2); });
            job(z, function () {
              S.path(ctx, [a, b], 'rgb(' + Math.round(140 + 85 * near) + ',' + Math.round(68 + 66 * near) + ',' + Math.round(30 + 46 * near) + ')', thick);
              if (marked) S.path(ctx, [a, b], '#fff', thick * 0.8);
            });
          })(at(mix(pts[e], end, n / BITS)), at(mix(pts[e], end, (n + 1) / BITS)), e === 1 && n === 4);
        }
      });
    });
    // Leads from the coil down to the rings, turning with it.
    [[0.13, RINGS[1] + 0.1], [-0.13, RINGS[0] + 0.1]].forEach(function (l) {
      var a = at([ax.side[0] * l[0], -TALL, ax.side[2] * l[0]]), b = at([ax.side[0] * l[0], l[1], ax.side[2] * l[0]]);
      job((a[2] + b[2]) / 2, function () { S.wire(ctx, [a, b], thick * 0.7); });
    });
    if (d.show) {
      var mid = outline(deg, 0);
      [[1, 2], [2, 3], [3, 4]].forEach(function (e) {
        var a = at(mix(mid[e[0]], mid[e[1]], e[0] === 2 ? 0.25 : 0.42)), b = at(mix(mid[e[0]], mid[e[1]], e[0] === 2 ? 0.35 : 0.52));
        job(Math.max(a[2], b[2]) + 0.14, function () {
          ctx.globalAlpha = d.past ? S.FADE : 1;
          [['#fff', 1.75], [P.copperDark, 1.3]].forEach(function (c) { V.head(ctx, a[0], a[1], d.show * (b[0] - a[0]), d.show * (b[1] - a[1]), Math.max(6, thick) * c[1], c[0]); });
          ctx.globalAlpha = 1;
        });
      });
    }
    jobs.map(function (j, i) { return [j[0], i, j[1]]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (j) { j[2](); });

    // Brushes to the load and switch. The wires pass behind the south pole.
    var up = at([0, RINGS[0] + 0.06, 0]), low = at([0, RINGS[1] + 0.06, 0]), out = 0.2 * scale + 8, right = x + w - 10, base = Math.min(y + h - 26, low[1] + 0.34 * scale + 12);
    S.wire(ctx, [[up[0] + out, up[1]], [right, up[1]], [right, base]], 2.5);
    S.wire(ctx, [[low[0] + out, low[1]], [low[0] + out + 8, low[1]], [low[0] + out + 8, base]], 2.5);

    poleBlock(ctx, at, 1, 'S');

    // Which way it is turning, above the coil.
    if (k.move) {
      var arc = [];
      for (i = 0; i <= 20; i++) { // in front of the shaft, so it reads left to right for plus
        var t = (200 + 140 * i / 20) * Math.PI / 180;
        arc.push(at([0.42 * Math.cos(t), 1.02, -0.42 * Math.sin(t)]));
      }
      if (k.move < 0) arc.reverse();
      S.path(ctx, arc, '#fff', 7);
      S.path(ctx, arc, P.ink, 3.5);
      V.head(ctx, arc[20][0], arc[20][1], arc[20][0] - arc[18][0], arc[20][1] - arc[18][1], 9, P.ink);
    }

    // Plus current leaves by the upper ring, so it runs right to left through the load.
    S.branch(ctx, low[0] + out + 8, right, base, s.closed, -d.show, d.past);
  }

  function draw(ctx, w, h, s, preset) {
    var d = I.derive(s, 'coil'), wide = w >= 660;
    ctx.lineCap = ctx.lineJoin = 'round';
    if (wide) {
      var sw = w * 0.56, right = w - sw, gw = Math.min(right - 40, 230), gh = Math.min(h * 0.36, 150);
      rig(ctx, 0, 6, sw, h - 12, s, d, preset);
      S.gauge(ctx, sw + (right - gw) / 2, 8, gw, gh, I.range(s), d);
      S.graphs(ctx, sw, gh + 16, right, h - gh - 16, s, s.coil, d);
    } else {
      var sh = Math.min(h * 0.58, w * 0.8);
      rig(ctx, 0, 2, w, sh, s, d, preset);
      S.graphs(ctx, 0, sh + 4, w, h - sh - 4, s, s.coil, d);
    }
  }

  function still(box, s) {
    var set = ECD.stills.use(box, 'still-rotor'), d = I.derive(s, 'coil');
    S.still(box, set, s, s.coil, d);
    box.querySelector('[data-rotor]').setAttribute('transform', 'rotate(' + -I.degrees(s.coil) + ' 200 105)');
    set('plus', d.show > 0);
    set('minus', d.show < 0);
  }

  function mount(el, config) {
    var store = config.store, hand = ECD.dragToMove(store, 'coil', function () { return 0.5 / 90; }); // near side follows the finger
    var view = V.viewport(el, {
      draw: function (ctx, w, h) { draw(ctx, w, h, store.get(), config.preset); },
      still: function (box) { still(box, store.get()); },
      grab: hand.grab, drag: hand.drag
    });
    var off = store.subscribe(view.request);
    return { viewport: view, dispose: function () { off(); view.dispose(); } };
  }
  ECD.generatorRig = { draw: draw, axes: axes, outline: outline, camera: camera };
  V.register('generator-rig', mount);
})(typeof globalThis !== 'undefined' ? globalThis : this);
