/* ENG-EMT-001 · viz3d/coil-rig.js
   3D Rig 1 · Coil / core / pole. Procedural geometry on a plain 2D canvas, drawn far to near.
   The points are worked out once. Each frame turns them, sorts them into thin depth slices and
   draws everything of one colour in a slice as one path, so a full-strength field stays light. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};
  var M = ECD.model, TAU = Math.PI * 2;
  var CAMERA = 9, DEFAULT_TILT = 20;

  // World to view. Rotation only (no mirroring), so handedness is kept. depth grows towards the viewer.
  // angle 0 = side on with End A to the right; 90 = End A faces the viewer.
  function axes(deg, tiltDeg) {
    var tilt = (tiltDeg === undefined ? DEFAULT_TILT : tiltDeg) * Math.PI / 180, a = -deg * Math.PI / 180;
    return { c: Math.cos(a), s: Math.sin(a), ct: Math.cos(tilt), st: Math.sin(tilt) };
  }
  function turnPoint(p, v) {
    var z = -p[0] * v.s + p[2] * v.c;
    return [p[0] * v.c + p[2] * v.s, p[1] * v.ct - z * v.st, p[1] * v.st + z * v.ct];
  }
  function toScreen(q, cam) {
    var k = cam.scale * CAMERA / (CAMERA - q[2]);
    return [cam.cx + q[0] * k, cam.cy - q[1] * k, q[2]];
  }
  function toView(p, deg, tiltDeg) { return turnPoint(p, axes(deg, tiltDeg)); }
  function project(p, deg, cam) { return toScreen(toView(p, deg, cam.tilt), cam); }

  // A fixed set of world points with room for their screen places. Nothing new is made while moving.
  function cloud(points) {
    var n = points.length, w = new Float64Array(n * 3);
    points.forEach(function (p, i) { w.set(p, i * 3); });
    return { n: n, w: w, x: new Float64Array(n), y: new Float64Array(n), z: new Float64Array(n) };
  }
  // The same sums as turnPoint and toScreen, run over a whole cloud. flip -1 swaps the coil end for end.
  function place(g, v, cam, flip) {
    for (var i = 0, w = 0; i < g.n; i++, w += 3) {
      var px = g.w[w] * flip, py = g.w[w + 1], pz = g.w[w + 2];
      var d = -px * v.s + pz * v.c, z = py * v.st + d * v.ct, k = cam.scale * CAMERA / (CAMERA - z);
      g.x[i] = cam.cx + (px * v.c + pz * v.s) * k;
      g.y[i] = cam.cy - (py * v.ct - d * v.st) * k;
      g.z[i] = z;
    }
  }

  // Depth slices, far to near. A slice edge falls exactly on depth 0.
  var DEPTH = 3, SLICES = 120, THIN = 2 * DEPTH / SLICES, FIELD_STEP = 4;
  function sliceOf(z) { return Math.max(0, Math.min(SLICES - 1, Math.floor((z + DEPTH) / THIN))); }
  // One linked list per slice. Add from the last item to the first and each list reads in rising order.
  function pile(size) { return { first: new Int32Array(SLICES).fill(-1), next: new Int32Array(size) }; }
  function add(p, slice, item) { p.next[item] = p.first[slice]; p.first[slice] = item; }
  // Item i is the piece from point i to point i + 1. Neighbours join up into one longer line.
  function strokePile(ctx, p, slice, g, width, colour) {
    var i = p.first[slice], last = -2;
    if (i < 0) return;
    ctx.beginPath();
    for (; i >= 0; i = p.next[i]) {
      if (i !== last + 1) ctx.moveTo(g.x[i], g.y[i]);
      ctx.lineTo(g.x[i + 1], g.y[i + 1]);
      last = i;
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.stroke();
  }

  // Coil path in the direction the current takes when dir = +1.
  function winding(theta) {
    var turns = M.COIL.drawnTurns;
    return [-M.COIL.half + 2 * M.COIL.half * theta / (TAU * turns),
      M.COIL.radius * Math.cos(theta), M.COIL.radius * Math.sin(theta)];
  }

  // Three current arrows per turn, so at least one always faces the viewer whichever way current runs.
  function arrowAngles(circ, deg) {
    var out = [], turns = M.COIL.drawnTurns;
    for (var c = -3; c < turns * 3 + 3; c++) {
      var th = (c / 3 + circ * deg / 360) * TAU;
      if (th >= 0 && th <= turns * TAU) out.push(th);
    }
    return out;
  }

  var STRIPS = 24, CUTS = 10, PER_TURN = 26;
  var copperShades = [];
  for (var shade = 0; shade < SLICES; shade++) {
    var near = Math.max(0, Math.min(1, ((shade + 0.5) * THIN - DEPTH + 1) / 2));
    copperShades.push('rgb(' + Math.round(130 + 82 * near) + ',' + Math.round(62 + 58 * near) + ',' + Math.round(26 + 34 * near) + ')');
  }

  // Everything that never changes shape: winding, core surface, and each field loop spun around the axis.
  function geometry(planes) {
    var wire = [], core = [], field = [], lines = [], i, j;
    for (i = 0; i <= M.COIL.drawnTurns * PER_TURN; i++) wire.push(winding(i / PER_TURN * TAU));
    for (i = 0; i <= STRIPS; i++) {
      for (j = 0; j <= CUTS; j++) {
        core.push([-M.COIL.coreHalf + 2 * M.COIL.coreHalf * j / CUTS,
          M.COIL.coreRadius * Math.cos(i / STRIPS * TAU), M.COIL.coreRadius * Math.sin(i / STRIPS * TAU)]);
      }
    }
    M.coilLoops().forEach(function (loop, li) {
      for (var m = 0; m < planes; m++) {
        var ca = Math.cos(m / planes * TAU), sa = Math.sin(m / planes * TAU);
        lines.push({ loop: li, plane: m, from: field.length, count: loop.length, buried: loop.map(M.inCore) });
        loop.forEach(function (p) { field.push([p[0], p[1] * ca, p[1] * sa]); });
      }
    });
    return { wire: cloud(wire), core: cloud(core), field: cloud(field), lines: lines };
  }

  function mount(el, config) {
    var store = config.store, preset = config.preset; // { tilt, fieldPlanes, compass }
    var geo = null, piles = null;
    // Built on the first draw, so opening the lesson does not wait for it.
    function setUp() {
      geo = geometry(preset.fieldPlanes);
      piles = { core: pile(STRIPS * CUTS), dark: pile(geo.wire.n), lit: pile(geo.wire.n), full: pile(geo.field.n), part: pile(geo.field.n) };
    }
    var patchStrip = new Int32Array(STRIPS * CUTS), patchFrom = new Int32Array(STRIPS * CUTS), patchTo = new Int32Array(STRIPS * CUTS);
    var stripColour = [];

    // Core: outward-facing side strips. Each is cut where it passes from one depth slice to the next.
    function sortCore(v) {
      var g = geo.core, row = CUTS + 1, count = 0;
      for (var i = 0; i < STRIPS; i++) {
        var a = i * row, b = a + CUTS, c = b + row, e = a + row; // the four corners of the whole strip
        var area = (g.x[c] - g.x[a]) * (g.y[e] - g.y[b]) - (g.x[e] - g.x[b]) * (g.y[c] - g.y[a]);
        if (area <= 0) continue;
        var mid = (i + 0.5) / STRIPS * TAU, n = turnPoint([0, Math.cos(mid), Math.sin(mid)], v);
        var grey = Math.round(150 + 62 * Math.max(0, n[1] * 0.75 + n[2] * 0.45));
        stripColour[i] = 'rgb(' + grey + ',' + (grey + 9) + ',' + (grey + 14) + ')';
        var open = -1;
        for (var j = 0; j < CUTS; j++) {
          var slice = sliceOf((g.z[a + j] + g.z[e + j + 1]) / 2);
          if (slice === open) { patchTo[count - 1] = j + 1; continue; }
          patchStrip[count] = i;
          patchFrom[count] = j;
          patchTo[count] = j + 1;
          add(piles.core, slice, count++);
          open = slice;
        }
      }
    }
    function drawCore(ctx, slice) {
      var g = geo.core, row = CUTS + 1;
      for (var q = piles.core.first[slice]; q >= 0; q = piles.core.next[q]) {
        var a = patchStrip[q] * row + patchFrom[q], b = patchStrip[q] * row + patchTo[q];
        ctx.beginPath();
        ctx.moveTo(g.x[a], g.y[a]);
        ctx.lineTo(g.x[b], g.y[b]);
        ctx.lineTo(g.x[b + row], g.y[b + row]);
        ctx.lineTo(g.x[a + row], g.y[a + row]);
        ctx.closePath();
        ctx.fillStyle = ctx.strokeStyle = stripColour[patchStrip[q]];
        ctx.lineWidth = 0.8;
        ctx.fill();
        ctx.stroke();
      }
    }

    function draw(ctx, w, h) {
      if (!geo) setUp();
      var P = ECD.palette, s = store.get(), d = M.derive(s), deg = s.angle, H = M.COIL.coreHalf, R = M.COIL.coreRadius;
      var cam = { tilt: preset.tilt, cx: w / 2, cy: h * 0.5, scale: Math.min(w / 5.3, h / 5) }, v = axes(deg, preset.tilt);
      var marks = []; // the few single shapes: end faces, leads and arrowheads
      function at(p) { return toScreen(turnPoint(p, v), cam); }
      function mark(z, f) { marks.push({ z: z, f: f }); }
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      Object.keys(piles).forEach(function (k) { piles[k].first.fill(-1); });

      place(geo.core, v, cam, 1);
      sortCore(v);

      // Core end faces, coloured and lettered as poles, with the current direction drawn on.
      [['A', 1], ['B', -1]].forEach(function (end) {
        var facing = turnPoint([end[1], 0, 0], v)[2];
        if (facing < 0.03) return;
        var rim = [], c0 = at([end[1] * H, 0, 0]);
        for (var i = 0; i <= 36; i++) rim.push(at([end[1] * H, R * Math.cos(i / 36 * TAU), R * Math.sin(i / 36 * TAU)]));
        mark(c0[2] + 0.15, function () {
          ctx.beginPath();
          rim.forEach(function (c, m) { if (m) ctx.lineTo(c[0], c[1]); else ctx.moveTo(c[0], c[1]); });
          ctx.fillStyle = d.circ ? ECD.viz.poleColour(d.poles[end[0]]) : P.steel;
          ctx.fill();
          ctx.strokeStyle = P.ink;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          if (!d.circ || facing < 0.2) return;
          // Letter painted flat on the face: map its right and down directions through the camera.
          var right = at([end[1] * H, 0, -end[1] * 0.1]), down = at([end[1] * H, -0.1, 0]), u = 0.1 * 100;
          ctx.save();
          ctx.transform((right[0] - c0[0]) / u, (right[1] - c0[1]) / u, (down[0] - c0[0]) / u, (down[1] - c0[1]) / u, c0[0], c0[1]);
          ECD.viz.label(ctx, d.poles[end[0]], 0, 0, { size: 62, weight: 800, colour: '#fff', halo: false });
          ctx.restore();
        });
      });

      // Winding, leads and current arrows. The dark edge sits a little further back than the copper.
      var turns = M.COIL.drawnTurns, wire = cam.scale * 0.13, z = geo.wire.z, i;
      place(geo.wire, v, cam, 1);
      for (i = geo.wire.n - 2; i >= 0; i--) {
        var mid = (z[i] + z[i + 1]) / 2;
        add(piles.dark, sliceOf(mid - 0.07), i);
        add(piles.lit, sliceOf(mid), i);
      }
      [winding(0), winding(turns * TAU)].forEach(function (p, i) {
        // Leads leave the top of the coil: End B lead carries current in, End A lead carries it out, for dir +1.
        var a = at(p), b = at([p[0], M.COIL.radius + 0.75, p[2]]), depth = (a[2] + b[2]) / 2;
        [[wire + 2.4, P.copperDark, -0.07], [wire, P.copper, 0]].forEach(function (l) {
          mark(depth + l[2], function () {
            ctx.strokeStyle = l[1];
            ctx.lineWidth = l[0];
            ctx.beginPath();
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
            ctx.stroke();
          });
        });
        if (d.circ) {
          var inward = (i === 0) === (d.circ > 0), sgn = inward ? -1 : 1;
          mark(depth + 0.2, function () {
            ECD.viz.head(ctx, (a[0] + b[0] * 2) / 3, (a[1] + b[1] * 2) / 3, sgn * (b[0] - a[0]), sgn * (b[1] - a[1]), wire * 1.25, P.copperDark);
          });
        }
      });
      if (d.circ) {
        arrowAngles(d.circ, deg).forEach(function (theta) {
          var p = at(winding(theta)), q = at(winding(theta + d.circ * 0.05));
          var dx = q[0] - p[0], dy = q[1] - p[1], seen = Math.sqrt(dx * dx + dy * dy) / (0.05 * M.COIL.radius * cam.scale);
          if (seen < 0.35) return;
          mark(p[2] + 0.12, function () { ECD.viz.head(ctx, p[0], p[1], dx, dy, wire * 0.72 * Math.min(1, seen), '#ffffff'); });
        });
      }

      // Field: the same loops as the 2D coil view, spun around the axis. The run through the steel is
      // left out because the core always hides it. At most one loop is part strength at a time.
      var level = M.coilLevel(d.mmf), partAlpha = 0, f = geo.field;
      if (d.circ) {
        place(f, v, cam, d.circ);
        geo.lines.forEach(function (line) {
          var li = line.loop, strength = Math.max(0, Math.min(1, level - li));
          // The compass follows the top line of its loop, so that one is always drawn.
          var alpha = preset.compass && li === M.TRACE_LOOP && !line.plane ? 1 : strength;
          if (!alpha) return;
          if (alpha < 1) partAlpha = alpha;
          for (var i = line.count - 2; i >= 0; i--) {
            if (line.buried[i] && line.buried[i + 1]) continue;
            var k = line.from + i, slice = sliceOf((f.z[k] + f.z[k + 1]) / 2);
            add(alpha < 1 ? piles.part : piles.full, slice - slice % FIELD_STEP, k);
          }
          if (li % 2) return;
          var phase = (deg / 360 + line.plane / 6 + li * 0.13) % 1, n = Math.max(1, Math.floor(phase * (line.count - 1)));
          if (line.buried[n]) return;
          var b = line.from + n, a = b - 1;
          mark(f.z[b] + 0.02, function () {
            ctx.globalAlpha = alpha * (f.z[b] > 0 ? 1 : 0.45);
            ECD.viz.head(ctx, f.x[b], f.y[b], f.x[b] - f.x[a], f.y[b] - f.y[a], 6.5, P.field);
            ctx.globalAlpha = 1;
          });
        });
      }

      marks.sort(function (a, b) { return a.z - b.z; });
      for (var slice = 0, m = 0; slice < SLICES; slice++) {
        drawCore(ctx, slice);
        strokePile(ctx, piles.dark, slice, geo.wire, wire + 2.4, P.copperDark);
        strokePile(ctx, piles.lit, slice, geo.wire, wire, copperShades[slice]);
        // Field slices are thicker. Each is drawn halfway through its own depth.
        if (slice % FIELD_STEP === FIELD_STEP / 2) {
          var front = slice >= SLICES / 2, base = slice - FIELD_STEP / 2;
          [[piles.full, 1], [piles.part, partAlpha]].forEach(function (l) {
            strokePile(ctx, l[0], base, f, front ? 2 : 1.4, 'rgba(10,106,128,' + (l[1] * (front ? 0.85 : 0.35)).toFixed(2) + ')');
          });
        }
        while (m < marks.length && (slice === SLICES - 1 || sliceOf(marks[m].z) <= slice)) marks[m++].f();
      }

      // Compass on one field line: the red tip points the way the field points.
      if (d.circ && preset.compass) {
        var tr = M.coilTrace(s.trace, d.circ);
        var o = at([tr.x, tr.y, 0]), tip = at([tr.x + tr.tx * 0.2, tr.y + tr.ty * 0.2, 0]), tail = at([tr.x - tr.tx * 0.2, tr.y - tr.ty * 0.2, 0]);
        var rad = cam.scale * 0.24;
        ctx.beginPath();
        ctx.arc(o[0], o[1], rad, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = P.ink;
        ctx.stroke();
        [[tip, P.north], [tail, P.south]].forEach(function (e) {
          ctx.beginPath();
          ctx.moveTo(o[0], o[1]);
          ctx.lineTo(e[0][0], e[0][1]);
          ctx.strokeStyle = e[1];
          ctx.lineWidth = Math.max(3, rad * 0.28);
          ctx.stroke();
        });
      }

      // End tags. The far end's tag goes away when the coil hides it.
      [['A', 1], ['B', -1]].forEach(function (end) {
        var e = turnPoint([end[1], 0, 0], v);
        if (e[2] < -0.75) return;
        var p = at([end[1] * (H + 0.1), 0, 0]);
        ECD.viz.poleTag(ctx, w, p[0] + e[0] * 34, p[1] + cam.scale * 0.72, end[0], d.poles[end[0]]);
      });
    }

    var view = ECD.viz.viewport(el, {
      draw: draw,
      still: function (box) { ECD.stills.coil(box, store.get(), preset.compass); },
      drag: function (deg) { var s = store.get(); store.set({ angle: M.wrap(s.angle + deg), playing: false, ramp: 1 }); }
    });
    var off = store.subscribe(view.request);
    return { viewport: view, dispose: function () { off(); view.dispose(); } };
  }

  ECD.coilRig = { project: project, toView: toView, winding: winding, arrowAngles: arrowAngles };
  if (ECD.viz) ECD.viz.register('coil-rig', mount);
})(typeof globalThis !== 'undefined' ? globalThis : this);
