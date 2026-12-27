/* LESSON-MCH-05 and LESSON-MCH-06 Studio v1. Single-phase motors, original procedural geometry on local Three.js r188.
   window.createSingle(host, id) -> { update(s, d, view, dt), tap(x, y, w, h, s, d), reset(), dispose() }, or null when 3D is not available.
   s is the lesson store, d is spec.model(s), view = { style: 1|2|3, labels, exploded, cutaway, reduced }, dt is seconds.
   tap takes CSS pixels from the top left of the host, with the host's size. It returns a lesson patch and never writes to the store. {} is a miss.
     mch-05: a part or its name -> { pick: 'run'|'start'|'sw'|'cap'|'rotor' }, only for parts this motor type has
     mch-06: a part or its name -> { spotlight: 0..3 }. Anywhere else on the motor, or the part already picked, steps to the next part
   Shaft is the X axis. The viewing end is -X: the switch end in MCH-05, the front (away from the fan) in MCH-06.
   Clockwise from that end is a positive turn about X. The viewer's right is +Z.
   MCH-05: the lesson clock is one whole start, not one supply cycle, so the start-up field is drawn on its own dial and never over the turning rotor.
   MCH-06: the rotors repeat every 30 degrees and the lesson turns them 300 a cycle, so the loop has no jump. Nothing on them may break that pattern.
   Illustrative teaching models, not to scale and not machine design data. The geometry kit and studio lights are shared in style with rigs/cage.js. */
(function () {
  'use strict';
  var T = window.THREE, RAD = Math.PI / 180, TAU = Math.PI * 2;

  /* ---------- small helpers ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrap(deg) { return ((deg + 180) % 360 + 360) % 360 - 180; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function mulberry(seed) {
    return function () {
      seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // 0 is the viewer's left, 90 the top, 180 the viewer's right.
  function polar(x, r, deg) { return [x, r * Math.sin(deg * RAD), -r * Math.cos(deg * RAD)]; }
  function within(a, range) { a = ((a - range[0]) % 360 + 360) % 360; return a < range[1] - range[0]; }
  function outside(range) { return [range[1], range[0] + 360]; }

  /* ---------- geometry kit: every piece is non-indexed position, normal, uv, color so pieces merge by material ---------- */
  function Builder() { this.p = []; this.n = []; this.u = []; }
  Builder.prototype.tri = function (a, b, c, na, nb, nc, ua, ub, uc) {
    // Wind the triangle to agree with the wanted normals.
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    if (fx * fx + fy * fy + fz * fz < 1e-18) return;
    if (fx * (na[0] + nb[0] + nc[0]) + fy * (na[1] + nb[1] + nc[1]) + fz * (na[2] + nb[2] + nc[2]) < 0) {
      var t = b; b = c; c = t; t = nb; nb = nc; nc = t; t = ub; ub = uc; uc = t;
    }
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.n.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]);
    this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };
  Builder.prototype.done = function () {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    return g;
  };
  // Chamfered rectangle in the (x, r) half plane.
  function rect(x0, x1, r0, r1, c) {
    if (!c) return [[x0, r0], [x1, r0], [x1, r1], [x0, r1]];
    return [[x0 + c, r0], [x1 - c, r0], [x1, r0 + c], [x1, r1 - c], [x1 - c, r1], [x0 + c, r1], [x0, r1 - c], [x0, r0 + c]];
  }
  // Sweep a closed (x, r) profile about the shaft. part: 'all', 'skin' or 'caps'. byX maps the texture along the shaft, for laminations.
  function sweep(profile, a0, a1, segs, part, byX) {
    var b = new Builder(), area = 0, i, j, m = profile.length, full = Math.abs(a1 - a0) >= 359.9;
    segs = Math.max(1, Math.round(segs));
    for (i = 0; i < m; i++) { var p = profile[i], q = profile[(i + 1) % m]; area += p[0] * q[1] - q[0] * p[1]; }
    var sign = area >= 0 ? 1 : -1;
    if (part !== 'caps') {
      var run = 0;
      for (i = 0; i < m; i++) {
        var s = profile[i], e = profile[(i + 1) % m], dx = e[0] - s[0], dr = e[1] - s[1], len = Math.sqrt(dx * dx + dr * dr);
        if (len < 1e-6 || (s[1] < 1e-6 && e[1] < 1e-6)) continue;
        var nx = sign * dr / len, nr = -sign * dx / len;
        for (j = 0; j < segs; j++) {
          var A = a0 + (a1 - a0) * j / segs, B = a0 + (a1 - a0) * (j + 1) / segs;
          var nA = polar(nx, nr, A), nB = polar(nx, nr, B), v0 = byX ? s[0] : run, v1 = byX ? e[0] : run + len;
          var P = polar(s[0], s[1], A), Q = polar(e[0], e[1], A), R = polar(e[0], e[1], B), S = polar(s[0], s[1], B);
          var uA = A * RAD, uB = B * RAD;
          b.tri(P, Q, R, nA, nA, nB, [uA, v0], [uA, v1], [uB, v1]);
          b.tri(P, R, S, nA, nB, nB, [uA, v0], [uB, v1], [uB, v0]);
        }
        run += len;
      }
    }
    if (part !== 'skin' && !full) {
      var flatten = profile.map(function (v) { return new T.Vector2(v[0], v[1]); });
      var faces = T.ShapeUtils.triangulateShape(sign > 0 ? flatten : flatten.slice().reverse(), []);
      var src = sign > 0 ? profile : profile.slice().reverse();
      [[a0, -1], [a1, 1]].forEach(function (cap) {
        var n = [0, cap[1] * Math.cos(cap[0] * RAD), cap[1] * Math.sin(cap[0] * RAD)];
        faces.forEach(function (f) {
          var k = f.map(function (id) { return src[id]; }), w = k.map(function (v) { return polar(v[0], v[1], cap[0]); }), t = k.map(function (v) { return [v[1], v[0]]; });
          b.tri(w[0], w[1], w[2], n, n, n, t[0], t[1], t[2]);
        });
      });
    }
    return b.done();
  }
  function lathe(profile, segs) { return sweep(profile, 0, 360, segs || 72, 'skin'); }
  // Round wire through a list of points, with parallel transported frames and capped ends.
  function wire(pts, r, sides) {
    var b = new Builder(), n = pts.length, rings = [], i, j, up = null, run = 0, tans = [];
    var v = pts.map(function (a) { return new T.Vector3(a[0], a[1], a[2]); });
    for (i = 0; i < n; i++) {
      var t = v[Math.min(n - 1, i + 1)].clone().sub(v[Math.max(0, i - 1)]).normalize();
      if (!up) up = Math.abs(t.y) < 0.8 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
      up = up.clone().addScaledVector(t, -up.dot(t)).normalize();
      var side = t.clone().cross(up), ring = [];
      for (j = 0; j <= sides; j++) {
        var a = TAU * j / sides, c = Math.cos(a), s = Math.sin(a), nn = [up.x * c + side.x * s, up.y * c + side.y * s, up.z * c + side.z * s];
        ring.push({ n: nn, p: [v[i].x + nn[0] * r, v[i].y + nn[1] * r, v[i].z + nn[2] * r], u: [j / sides, run] });
      }
      rings.push(ring); tans.push(t);
      if (i + 1 < n) run += v[i].distanceTo(v[i + 1]);
    }
    for (i = 0; i + 1 < n; i++) for (j = 0; j < sides; j++) {
      var A = rings[i][j], B = rings[i + 1][j], C = rings[i + 1][j + 1], D = rings[i][j + 1];
      b.tri(A.p, B.p, C.p, A.n, B.n, C.n, A.u, B.u, C.u); b.tri(A.p, C.p, D.p, A.n, C.n, D.n, A.u, C.u, D.u);
    }
    [[0, -1], [n - 1, 1]].forEach(function (cap) {
      var t = tans[cap[0]], nrm = [t.x * cap[1], t.y * cap[1], t.z * cap[1]], ring = rings[cap[0]];
      for (j = 0; j < sides; j++) b.tri(pts[cap[0]], ring[j].p, ring[j + 1].p, nrm, nrm, nrm, [0.5, 0.5], [0, 0], [1, 0]);
    });
    return b.done();
  }
  function bend(points, r, sides, count) { // a smooth lead through a few points
    var c = new T.CatmullRomCurve3(points.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }), false, 'centripetal');
    return wire(c.getPoints(count || 22).map(function (p) { return [p.x, p.y, p.z]; }), r, sides || 8);
  }
  function plain(g) {
    var out = g.index ? g.toNonIndexed() : g;
    if (out !== g) g.dispose();
    Object.keys(out.attributes).forEach(function (k) { if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') out.deleteAttribute(k); });
    out.clearGroups(); return out;
  }
  function tint(g, colour, gain) {
    g = plain(g);
    var c = new T.Color(colour || '#ffffff'), n = g.attributes.position.count, a = new Float32Array(n * 3), k = gain === undefined ? 1 : gain;
    for (var i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
  }
  // Local X stays along the shaft, local Y points out along the radius, local Z runs around the circumference.
  function place(g, x, r, deg) { g.rotateX((deg - 90) * RAD); var p = polar(x, r, deg); g.translate(p[0], p[1], p[2]); return g; }
  function shift(g, x, y, z) { g.translate(x, y, z); return g; }
  function box(w, h, d, r, seg) { return new T.RoundedBoxGeometry(w, h, d, seg || 2, Math.min(r === undefined ? 0.02 : r, w / 2.01, h / 2.01, d / 2.01)); }
  function cyl(r0, r1, h, seg) { return new T.CylinderGeometry(r1, r0, h, seg || 20); } // along Y, r1 at the top
  function alongX(g) { g.rotateZ(Math.PI / 2); return g; } // top of the cylinder faces -X
  function flat(g) { g = plain(g); g.computeVertexNormals(); return g; }
  function merge(list) {
    var g = T.BufferGeometryUtils.mergeGeometries(list.map(function (q) { return q.attributes.color ? plain(q) : tint(q); }), false);
    list.forEach(function (q) { q.dispose(); }); return g;
  }
  // Hex bolt standing on Y = 0 and pointing up.
  function bolt(r) {
    var parts = [tint(cyl(r * 1.55, r * 1.5, r * 0.28, 24), '#c9ced2'), tint(flat(cyl(r, r * 0.94, r * 0.8, 6)), '#b9b6ad')];
    parts[0].translate(0, r * 0.14, 0); parts[1].translate(0, r * 0.66, 0); return merge(parts);
  }
  // Bolt head facing out of an end: dir -1 is the viewing end.
  function endBolt(r, dir, x, rad, deg) { var b = alongX(bolt(r)), p = polar(x, rad, deg); if (dir > 0) b.rotateY(Math.PI); return shift(b, p[0], p[1], p[2]); }
  // Push an outline drawn in the (z, y) plane along the shaft from x0 to x1. Edges carry the lamination texture, end faces do not.
  function extrude(outline, x0, x1, bevel) {
    var shape = new T.Shape(outline.map(function (p) { return new T.Vector2(-p[0], p[1]); })), b = bevel || 0;
    var g = new T.ExtrudeGeometry(shape, { depth: x1 - x0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, steps: 1 });
    if (g.index) g = g.toNonIndexed();
    var caps = 0; g.groups.forEach(function (q) { if (q.materialIndex === 0) caps = q.start + q.count; });
    g.rotateY(Math.PI / 2); g.translate(x0 + b, 0, 0);
    function part(from, to) {
      var o = new T.BufferGeometry();
      ['position', 'normal', 'uv'].forEach(function (k) { var a = g.attributes[k]; o.setAttribute(k, new T.Float32BufferAttribute(Array.prototype.slice.call(a.array, from * a.itemSize, to * a.itemSize), a.itemSize)); }); return o;
    }
    var faces = part(0, caps), edges = part(caps, g.attributes.position.count), uv = edges.attributes.uv, po = edges.attributes.position;
    for (var i = 0; i < uv.count; i++) uv.setXY(i, po.getY(i), po.getX(i));
    g.dispose(); return { faces: faces, edges: edges };
  }
  function byShaft(g) { var uv = g.attributes.uv, po = g.attributes.position; for (var n = 0; n < uv.count; n++) uv.setY(n, po.getX(n)); return g; }
  // Split an arc at the edges of the opening. Pieces go to list.fixed or list.cover.
  function sectors(out, profile, a0, a1, open, byX, colour, gain) {
    var cuts = [a0, a1];
    open.forEach(function (e) { [e - 360, e, e + 360].forEach(function (v) { if (v > a0 + 0.2 && v < a1 - 0.2) cuts.push(v); }); });
    cuts.sort(function (a, b) { return a - b; });
    for (var i = 1; i < cuts.length; i++) {
      var g = sweep(profile, cuts[i - 1], cuts[i], (cuts[i] - cuts[i - 1]) / 3.5, 'all', byX);
      out[within((cuts[i - 1] + cuts[i]) / 2, open) ? 'cover' : 'fixed'].push(colour ? tint(g, colour, gain) : g);
    }
  }
  // Split a wire of (x, r, angle) points the same way. isOpen(a, b) says which side a stretch belongs to.
  function cutWire(out, pts, open, isOpen, r, sides, colour, gain) {
    var p = [pts[0]], i;
    for (i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], ks = [];
      open.forEach(function (e) { [e - 360, e, e + 360].forEach(function (v) { if ((a[2] - v) * (b[2] - v) < 0) ks.push((v - a[2]) / (b[2] - a[2])); }); });
      ks.sort(function (m, n) { return m - n; }).forEach(function (k) { p.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]); });
      p.push(b);
    }
    var run = [p[0]], was = null;
    function flush() { if (run.length > 1) out[was ? 'cover' : 'fixed'].push(tint(wire(run.map(function (o) { return polar(o[0], o[1], o[2]); }), r, sides), colour, gain)); }
    for (i = 1; i < p.length; i++) { var now = isOpen(p[i - 1], p[i]); if (was !== null && now !== was) { flush(); run = [p[i - 1]]; } was = now; run.push(p[i]); }
    flush();
  }

  /* ---------- canvas textures ---------- */
  function canvas(w, h, paint) { var c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); return c; }
  function tex(c, colour, rx, ry) {
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    if (colour) t.colorSpace = T.SRGBColorSpace; if (rx) t.repeat.set(rx, ry); return t;
  }
  // Words that read along the shaft on the near side of a can.
  function canLabel(ground, ink, lines) {
    return tex(canvas(512, 512, function (c, w, h) {
      c.fillStyle = ground; c.fillRect(0, 0, w, h); c.fillStyle = ink; c.fillRect(0, 26, w, 6); c.fillRect(0, h - 32, w, 6);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      [0.08, 0.58].forEach(function (u) {
        c.save(); c.translate(w * u, h / 2); c.rotate(Math.PI / 2);
        lines.forEach(function (t, i) { c.font = (i ? '600 40px' : '700 78px') + ' "Helvetica Neue",Arial,sans-serif'; c.fillText(t, 0, i ? 34 : -22); }); c.restore();
      });
    }), true);
  }
  function textures() {
    var rnd = mulberry(11);
    return {
      turned: tex(canvas(8, 512, function (c, w, h) { for (var y = 0; y < h; y++) { var g = 150 + rnd() * 70 | 0; c.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; c.fillRect(0, y, w, 1); } }), false, 1, 1.4),
      cast: tex(canvas(256, 256, function (c, w, h) {
        c.fillStyle = '#909090'; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 7000; i++) { var g = rnd() * 255 | 0; c.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',.22)'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 0.5 + rnd() * 1.6, 0, 7); c.fill(); }
      }), false, 3, 3),
      plates: tex(canvas(8, 512, function (c, w) { // 16 laminations to a repeat
        for (var i = 0; i < 16; i++) {
          var g = 172 + rnd() * 55 | 0; c.fillStyle = 'rgb(' + g + ',' + (g + 2) + ',' + (g + 5) + ')'; c.fillRect(0, i * 32, w, 32);
          c.fillStyle = '#26292c'; c.fillRect(0, i * 32, w, 8); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, i * 32 + 8, w, 4);
        }
      }), true, 1, 1.5),
      letters: tex(canvas(512, 256, function (c) {
        [['N', '#b3261e', 128], ['S', '#1f4b9c', 384]].forEach(function (l) {
          c.fillStyle = l[1]; c.beginPath(); c.arc(l[2], 128, 120, 0, 7); c.fill(); c.lineWidth = 10; c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(l[2], 128, 112, 0, 7); c.stroke();
          c.font = '700 160px "Helvetica Neue",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(l[0], l[2], 136);
        });
      }), true),
      startCan: canLabel('#1d1f22', '#e8e4da', ['START', 'CAPACITOR']),
      runCan: canLabel('#d5d8da', '#1a1e22', ['RUN', 'CAPACITOR']),
      blob: tex(canvas(256, 256, function (c, w, h) {
        var g = c.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, 126); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      }), true)
    };
  }

  /* ---------- studio reflections, the same three rooms as the other rigs ---------- */
  function studio(style) {
    var scene = new T.Scene(), items = [], light = style === 2;
    function card(colour, gain, w, h, x, y, z) {
      var m = new T.MeshBasicMaterial({ color: new T.Color(colour).multiplyScalar(gain), side: T.DoubleSide }), g = new T.PlaneGeometry(w, h), o = new T.Mesh(g, m);
      o.position.set(x, y, z); o.lookAt(0, 0, 0); scene.add(o); items.push(g, m);
    }
    var wall = new T.MeshBasicMaterial({ color: style === 1 ? new T.Color('#00383b').multiplyScalar(0.8) : new T.Color(light ? '#b9bdc2' : '#1b1f24').multiplyScalar(light ? 0.72 : 0.62), side: T.BackSide }), room = new T.BoxGeometry(24, 16, 24);
    scene.add(new T.Mesh(room, wall)); items.push(wall, room);
    if (style === 1) lab(card); else classic(card, light);
    return { scene: scene, dispose: function () { items.forEach(function (i) { i.dispose(); }); } };
  }
  function lab(card) { // pearl softboxes on the viewer's side keep copper and steel true. The room is deep teal, the machine is not
    card('#00292c', 0.9, 24, 24, 0, -7.6, 0); card('#fdf8f0', 10, 9, 2.6, -2.5, 7.4, 3); card('#f5f4f0', 7, 7, 1, 5, 7, -4);
    card('#ffffff', 15, 0.8, 9, -9.5, 2.5, 4.5); card('#fff6ec', 11, 1, 9, -4.5, 2, 10.5); card('#ffe9d2', 8, 1.4, 8, 8.5, 2, 8);
    card('#ffd2a6', 3.5, 2.2, 6, -10, 0, -6); card('#e2e9ef', 1.6, 9, 1.2, 1, -3.5, 11); card('#e6eef4', 3.4, 2.6, 7, 8, 3.5, -9);
    card('#e6eef4', 1.6, 3, 5, -8, -2.5, -9.5); card('#d5b676', 13, 0.9, 9, 11.4, 1, -2.5); card('#d5b676', 11, 0.7, 8, -2, 1.5, -11.5); card('#004c50', 5, 4, 5, -11, -1, -2);
  }
  function classic(card, light) {
    var k = light ? 0.8 : 1; card(light ? '#8d9197' : '#0b0d10', light ? 0.5 : 0.7, 24, 24, 0, -7.6, 0);
    card('#fff6ea', 9 * k, 9, 2.2, -2, 7.4, 3); card('#ffffff', 7 * k, 7, 1.1, 5, 7, -4); card('#ffffff', 11 * k, 1.1, 9, -9, 2.5, 5);
    card('#eaf3ff', 9 * k, 0.8, 9, -4.5, 2, 10.5); card('#fff1de', 7 * k, 1.3, 8, 8.5, 2, 8); card('#e6eefa', 8 * k, 1.6, 9, 10.5, 2, -4);
    card('#ffd2a6', 4 * k, 2.4, 6, -9, 0, -8); card('#dfe8f2', 1.5 * k, 8, 1.2, 2, -3.5, 11);
    if (light) { card('#15181b', 1, 1.3, 9, -7, 1, 8.6); card('#15181b', 1, 1.2, 9, 3.2, 1, 11); }
  }

  /* ---------- the three looks ---------- */
  var LOOKS = {
    1: { // SJG Lab
      css: 'sg-dark sg-sjg',
      back: 'radial-gradient(115% 105% at 50% 46%,transparent 48%,rgba(0,20,22,.82) 100%),radial-gradient(48% 15% at 50% 82%,rgba(118,190,184,.34) 0,rgba(60,140,138,.16) 52%,transparent 100%),radial-gradient(34% 30% at 88% 30%,rgba(213,182,118,.13) 0,transparent 100%),radial-gradient(56% 58% at 50% 40%,rgba(38,142,142,.72) 0,rgba(8,104,107,.5) 42%,transparent 100%),linear-gradient(#002e31 0,#004c50 46%,#004549 62%,#002a2d 72%,#003f42 86%,#00292c 100%)',
      env: 0.86, exposure: 1.08, key: ['#fff5e6', 3, [-5.5, 7.5, 5.5]], fill: ['#d3e6e4', 0.55, [5, 2, 9]], rim: ['#d5b676', 2, [6, 3.4, -8]],
      floor: 0.6, blob: 0.95, field: '#4fd6d0', turn: '#ffab4a', flow: '#fff3d6', spot: '#ffcf5a', bad: '#ff7a66'
    },
    2: { // Light Studio
      css: 'sg-light', back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      env: 0.95, exposure: 1.02, key: ['#fff3e4', 2.5, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.9, [6, 2, 8]], rim: ['#e2ebf7', 1.2, [5, 5, -8]],
      floor: 0.26, blob: 0.6, field: '#00788a', turn: '#c24a00', flow: '#3a1602', spot: '#e09a00', bad: '#c02414'
    },
    3: { // Graphite and Copper
      css: 'sg-dark', back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      env: 0.8, exposure: 1.05, key: ['#fff3e4', 2.7, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.55, [6, 2, 8]], rim: ['#e2ebf7', 2.4, [5, 5, -8]],
      floor: 0.5, blob: 0.92, field: '#35d6dc', turn: '#ffa550', flow: '#fff3d6', spot: '#ffc34a', bad: '#ff7a66'
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : view.light ? 2 : 3; }

  /* ---------- words. The part names match the lessons ---------- */
  var KEYS = ['run', 'start', 'sw', 'cap', 'rotor'], OPENS = 75; // the lesson's switch opens at 75% speed
  var PARTS5 = {
    run: ['Run winding', 'Heavier wire. It carries current from start to stop.'], start: ['Start winding', 'Finer wire. It makes the second field that starts the rotor.'],
    sw: ['Centrifugal switch', 'The weights fly out and the contact opens near full speed.'], cap: ['Capacitor', 'It shifts the start-winding current ahead.'],
    rotor: ['Rotor', 'A cast cage. It has no supply connection.']
  };
  var PARTS6 = {
    shaded: [['Shading rings', 'Closed copper loops. Each delays the field in its part of the pole.'], ['Main coil', 'The only winding fed from the supply.'], ['Cage rotor', 'No wires, brushes or commutator. Its current is induced.'], ['Laminated poles', 'Thin steel sheets that guide the field.']],
    universal: [['Commutator', 'Copper segments that switch the armature coils as they turn.'], ['Brushes', 'Carbon blocks that carry current into the commutator.'], ['Field coils', 'Fixed coils, in series with the armature.'], ['Armature', 'The wound rotor. It carries the same current as the field coils.']]
  };
  function way(dir) { return dir > 0 ? 'clockwise' : 'anticlockwise'; }

  /* ---------- flat drawings: the matching circuit and the small dials, as SVG markup made only from numbers and fixed words ---------- */
  function n1(v) { return Number(v).toFixed(1); }
  function ln(points, cls) { return '<path class="' + cls + '" d="M' + points.map(function (p) { return n1(p[0]) + ' ' + n1(p[1]); }).join('L') + '"/>'; }
  function coilMark(x0, x1, y, cls) { var n = Math.max(4, Math.round((x1 - x0) / 13)), r = (x1 - x0) / (2 * n), d = 'M' + n1(x0) + ' ' + n1(y); for (var i = 0; i < n; i++) d += 'a' + r.toFixed(2) + ' ' + r.toFixed(2) + ' 0 0 1 ' + (2 * r).toFixed(2) + ' 0'; return '<path class="' + cls + '" d="' + d + '"/>'; }
  function txt(x, y, t, anchor, cls) { return '<text x="' + n1(x) + '" y="' + n1(y) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + (cls ? ' class="' + cls + '"' : '') + '>' + t + '</text>'; }
  function dot(x, y, r, cls) { return '<circle class="' + (cls || 'pt') + '" cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + r + '"/>'; }
  function capMark(x, y, cls) { return ln([[x - 3, y - 8], [x - 3, y + 8]], cls) + ln([[x + 3, y - 8], [x + 3, y + 8]], cls); }

  // Run winding straight across the supply. Switch, start capacitor and start winding in series. A run capacitor goes round the switch, never through it.
  function circuitFive(s, d, w, h) {
    var t = d.type, L = 20, R = w - 20, y1 = 17, y2 = 45, y3 = h - 10, mid = L + (R - L) * 0.6, live = d.startOn ? 'st' : 'off', o = '';
    var sx = L + (mid - L) * 0.14, cx = L + (mid - L) * (t.sw ? 0.62 : 0.4), sw = d.closed && !d.stopped ? 'st' : 'off', cw = 26, tight = w < 230; // a phone card keeps only the words it has room for
    o += txt(3, y1 + 4, 'A') + txt(w - 3, y1 + 4, 'N', 'end') + ln([[L, y1], [L, t.start && t.stay ? y3 : y2]], 'wr') + ln([[R, y1], [R, y2]], 'wr');
    o += ln([[L, y1], [mid, y1]], 'rn') + coilMark(mid, R - 6, y1, 'rn') + ln([[R - 6, y1], [R, y1]], 'rn') + dot(mid - 5, y1 - 6, 2.2, 'pt') + txt(mid - 12, y1 - 4, 'Run', 'end');
    if (t.sw) {
      o += ln([[L, y2], [sx, y2]], sw) + ln([[sx, y2], d.closed ? [sx + cw, y2] : [sx + cw - 4, y2 - 13]], !d.closed ? 'op' : d.stuck && d.speed >= OPENS ? 'bad' : 'ok');
      o += t.start ? ln([[sx + cw, y2], [cx - 3, y2]], sw) + capMark(cx, y2, sw) + ln([[cx + 3, y2], [mid, y2]], sw) : ln([[sx + cw, y2], [mid, y2]], sw);
      o += dot(sx, y2, 2.6) + dot(sx + cw, y2, 2.6) + (tight ? '' : txt(sx - 4, y2 + 15, d.stuck && d.speed >= OPENS ? 'Stuck' : d.closed ? 'Closed' : 'Open'));
      if (t.start) o += txt(cx + 7, y2 + 15, Number(s.startCap) + ' \u00b5F', 'middle');
      if (t.start && t.stay) { var rc = d.runCapOn ? 'st' : 'off'; o += ln([[L, y3], [cx - 3, y3]], rc) + capMark(cx, y3, rc) + ln([[cx + 3, y3], [mid, y3], [mid, y2]], rc) + dot(mid, y2, 2.6) + txt(cx - 9, y3 - 5, Number(s.runCap) + ' \u00b5F', 'end'); }
    } else o += ln([[L, y2], [cx - 3, y2]], live) + capMark(cx, y2, live) + ln([[cx + 3, y2], [mid, y2]], live) + txt(cx + 9, y2 + 15, Number(s.runCap) + ' \u00b5F' + (tight ? '' : ' run'));
    var from = mid + 16; // the break is in the start-winding lead, after both capacitor paths join
    if (d.open) o += ln([[mid, y2], [mid + 3, y2]], 'off') + ln([[mid + 3, y2 - 6], [mid + 13, y2 + 6]], 'bad') + ln([[mid + 13, y2 - 6], [mid + 3, y2 + 6]], 'bad') + ln([[mid + 13, y2], [from, y2]], 'off');
    else o += ln([[mid, y2], [from, y2]], live);
    // The dot marks the same end of the winding each time. Swapping the start leads moves it, and the run winding's dot stays put.
    o += coilMark(from, R - 6, y2, live) + ln([[R - 6, y2], [R, y2]], live) + dot(s.reversed ? R - 5 : from - 1, y2 - 8, 2.2) + txt((from + R) / 2, y2 + 15, s.reversed ? tight ? 'Swapped' : 'Start, swapped' : 'Start', 'middle');
    return o;
  }
  // The field at the moment of switch-on, in the lesson's own scale. Never stretched to fill, so a weak start looks weak.
  function dialFive(d) {
    var F = 25, a = [], i, c = [52, 40], gone = !d.startOn && !d.stopped;
    for (i = 0; i <= 48; i++) { var p = i * 7.5 * RAD; a.push([c[0] + F * Math.sin(p - d.runLag * RAD), c[1] - F * d.dir * d.startSize * Math.sin(p + d.startLead * RAD)]); }
    var tip = [c[0] + F * d.fx, c[1] - F * d.fy], len = Math.hypot(tip[0] - c[0], tip[1] - c[1]), k = Math.atan2(tip[1] - c[1], tip[0] - c[0]), o = '<g' + (gone ? ' opacity=".42"' : '') + '>' + dot(c[0], c[1], 37, 'rim') + ln(a, 'locus') + ln([c, tip], 'fd');
    if (len > 7) o += '<path class="fh" d="M' + [[tip[0] + 5 * Math.cos(k), tip[1] + 5 * Math.sin(k)], [tip[0] + 5 * Math.cos(k + 2.4), tip[1] + 5 * Math.sin(k + 2.4)], [tip[0] + 5 * Math.cos(k - 2.4), tip[1] + 5 * Math.sin(k - 2.4)]].map(function (q) { return n1(q[0]) + ' ' + n1(q[1]); }).join('L') + 'Z"/>';
    return o + '</g>' + txt(52, 88, gone ? 'Switch-on only' : d.open ? 'Pulses only' : 'Field at start', 'middle');
  }
  function arrowMark(x, y, dir, cls) { return '<path class="' + cls + '" d="M' + n1(x - 4 * dir) + ' ' + n1(y - 4) + 'L' + n1(x + 4 * dir) + ' ' + n1(y) + 'L' + n1(x - 4 * dir) + ' ' + n1(y + 4) + '"/>'; }
  function circuitSix(s, d, w, h, uni) {
    var L = 20, R = w - 20, dc = s.supply === 'dc', swap = uni && s.leads === 'supply', y = uni ? h * 0.45 : 26, o = '', ends = dc ? ['+', '\u2212'] : ['A', 'N'];
    o += txt(3, y + 4, ends[swap ? 1 : 0]) + txt(w - 3, y + 4, ends[swap ? 0 : 1], 'end');
    if (!uni) {
      var a = L + (R - L) * 0.24, b = L + (R - L) * 0.76, on = 'rn';
      o += ln([[L, y], [a, y]], on) + coilMark(a, b, y, on) + ln([[b, y], [R, y]], on) + txt(w / 2, 11, 'Main coil', 'middle');
      var ry = y + 20; o += '<rect class="ring" x="' + n1(w / 2 - 30) + '" y="' + n1(ry) + '" width="60" height="13" rx="4"/>' + txt(w / 2, ry + 29, w < 230 ? 'Shading ring: no leads' : 'Shading ring: closed loop, no leads', 'middle');
      return o;
    }
    var m = w / 2, r = 13, q = 0.13 * (R - L), f1 = [L + 8, m - r - 26], f2 = [m + r + 26, R - 8], cross = s.leads === 'arm', P = m - r - 20, Q = m + r + 20;
    o += ln([[L, y], [f1[0], y]], 'rn') + coilMark(f1[0], f1[1], y, 'rn') + ln([[f1[1], y], [P, y]], 'rn') + ln([[Q, y], [f2[0], y]], 'rn') + coilMark(f2[0], f2[1], y, 'rn') + ln([[f2[1], y], [R, y]], 'rn');
    if (!cross) o += ln([[P, y], [m - r - 5, y]], 'rn') + ln([[m + r + 5, y], [Q, y]], 'rn');
    else o += ln([[P, y], [P, y - r - 7], [Q - 7, y - r - 7], [Q - 7, y], [m + r + 5, y]], 'rn') + ln([[Q, y], [Q, y + r + 7], [P + 7, y + r + 7], [P + 7, y], [m - r - 5, y]], 'rn');
    o += dot(m, y, r, 'rim') + txt(m, y + 4, 'M', 'middle') + '<path class="brush" d="M' + n1(m - r - 5) + ' ' + n1(y - 5) + 'h5v10h-5zM' + n1(m + r) + ' ' + n1(y - 5) + 'h5v10h-5z"/>';
    if (Math.abs(d.un.field) > 0.05) { var sgn = d.un.field > 0 ? 1 : -1; o += arrowMark(f1[1] + 2, y, sgn, 'fh2') + arrowMark(f2[0] - 2, y, sgn, 'fh2'); }
    o += w < 230 ? txt(3, y + 17, 'Field') + txt(w - 3, y + 17, 'Field', 'end') : txt((f1[0] + f1[1]) / 2, y + 17, 'Field', 'middle') + txt((f2[0] + f2[1]) / 2, y + 17, 'Field', 'middle');
    return o + txt(m, h - 4, swap ? 'Supply leads swapped' : cross ? 'Armature leads swapped' : 'One path, in series', 'middle');
  }
  function dialSix(d, uni) {
    var rows = uni ? [['Field', d.un.field], ['Armature', d.un.arm], ['Torque', d.un.torque]] : [['Unshaded', d.sh.plain], ['Shaded', d.sh.shaded], ['Ring current', d.sh.ringNow]], o = '';
    rows.forEach(function (r, i) {
      var y = 11 + i * 30, v = clamp(r[1], -1, 1), x = 52 + Math.min(0, v) * 46;
      o += txt(52, y, r[0], 'middle') + '<path class="wr thin" d="M52 ' + (y + 5) + 'v11"/><rect class="b' + i + '" x="' + n1(x) + '" y="' + (y + 6) + '" width="' + n1(Math.abs(v) * 46) + '" height="8" rx="1.5"/>';
    });
    return o;
  }

  /* ---------- the rig ---------- */
  window.createSingle = function (host, id) {
    // Null tells the lab to use its own labelled Canvas view.
    if (!T || !host) return null;
    var five = id !== 'mch-06', lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* stage and overlay */
    var FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif', css = document.createElement('style'), CARDS = ':is(.sg-lab,.sg-note,.sg-card)';
    css.textContent = '.sg-stage{position:absolute;inset:0;overflow:hidden}.sg-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}' +
      '.sg-lab{position:absolute;left:0;top:0;white-space:nowrap;padding:3px 8px;border-radius:5px;font:600 12px/1.35 ' + FONT + ';will-change:transform}' +
      '.sg-note{position:absolute;box-sizing:border-box;left:10px;top:8px;max-width:min(560px,calc(100% - 20px));padding:6px 10px;border-radius:7px;font:500 12.5px/1.35 ' + FONT + '}.sg-note b{display:block;font-weight:700}.sg-note span{display:block}' +
      '.sg-card{position:absolute;bottom:8px;box-sizing:border-box;border-radius:7px;padding:4px}.sg-card svg{display:block;font:600 11.5px ' + FONT + '}.sg-wire{left:10px}.sg-dial{right:10px}' +
      '.sg-small .sg-lab{font-size:11px;padding:2px 6px}.sg-small .sg-note{left:6px;top:5px;max-width:calc(100% - 12px);padding:4px 8px;font-size:11.5px;line-height:1.3}.sg-small .sg-card{bottom:5px;padding:2px}.sg-small .sg-wire{left:6px}.sg-small .sg-dial{right:6px}.sg-small .sg-card svg{font-size:11px}' +
      '.sg-card text{fill:currentColor}.sg-card path{fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.sg-card .wr{stroke:currentColor;stroke-width:1.8}.sg-card .thin{stroke-width:1;opacity:.6}.sg-card .pt{fill:currentColor}.sg-card .rim{fill:none;stroke:currentColor;stroke-width:1.4}.sg-card .off{stroke:currentColor;opacity:.38;stroke-dasharray:3 4}.sg-card .brush{fill:currentColor}' +
      '.sg-dark :is(.rn,.fh2){stroke:#f0a06c}.sg-light :is(.rn,.fh2){stroke:#a94b12}.sg-dark .st{stroke:#5fd6e0}.sg-light .st{stroke:#0a6a80}.sg-dark .ok{stroke:#7fe0a6}.sg-light .ok{stroke:#1c6b3c}.sg-card .op{stroke:currentColor}.sg-dark .bad{stroke:#ff8f7d}.sg-light .bad{stroke:#a3222c}' +
      '.sg-dark .fd{stroke:#cba6ee;stroke-width:3.4}.sg-light .fd{stroke:#6a3d8a;stroke-width:3.4}.sg-dark .fh{fill:#cba6ee}.sg-light .fh{fill:#6a3d8a}.sg-dark .locus{stroke:#cba6ee}.sg-light .locus{stroke:#6a3d8a}.sg-card .locus{stroke-width:1.4;stroke-dasharray:3 3}' +
      '.sg-dark .ring{fill:none;stroke:#f0a06c;stroke-width:4}.sg-light .ring{fill:none;stroke:#a94b12;stroke-width:4}.sg-dark .b0{fill:#5fd6e0}.sg-light .b0{fill:#0a6a80}.sg-dark .b1{fill:#cba6ee}.sg-light .b1{fill:#7a2f78}.sg-dark .b2{fill:#f0a06c}.sg-light .b2{fill:#a94b12}' +
      '.sg-dark{color:#f1e9e2}.sg-light{color:#1b2126}.sg-dark svg.sg-lines{color:#d99a6c}.sg-light svg.sg-lines{color:#3a444c}' +
      '.sg-dark ' + CARDS + '{background:rgba(14,18,22,.88);box-shadow:inset 0 0 0 1px rgba(214,140,88,.42)}.sg-light ' + CARDS + '{background:rgba(255,255,255,.93);box-shadow:inset 0 0 0 1px rgba(30,40,48,.24)}' +
      '.sg-sjg{color:#f5f4f0}.sg-sjg ' + CARDS + '{background:rgba(28,28,28,.92);box-shadow:inset 0 0 0 1px rgba(213,182,118,.6)}.sg-sjg svg.sg-lines{color:#d5b676}' +
      '.sg-dark .sg-pick{background:#5a3a08;box-shadow:inset 0 0 0 1.5px #ffbe50}.sg-light .sg-pick{background:#ffe6b3;box-shadow:inset 0 0 0 1.5px #8a5200}' +
      '.sg-dark .sg-good b{color:#93e2b4}.sg-dark .sg-bad b{color:#ffb4a4}.sg-light .sg-good b{color:#1c6b3c}.sg-light .sg-bad b{color:#9c1f0c}' +
      '.sg-sjg::before{content:"";position:absolute;inset:0;pointer-events:none;background:conic-gradient(from 140deg at 50% -14%,transparent 0,rgba(190,232,226,.13) 13deg,transparent 25deg,transparent 29deg,rgba(190,232,226,.17) 40deg,transparent 51deg,transparent 55deg,rgba(190,232,226,.13) 67deg,transparent 80deg);-webkit-mask-image:linear-gradient(#000 40%,transparent 78%);mask-image:linear-gradient(#000 40%,transparent 78%)}';
    var stage = document.createElement('div'); stage.className = 'sg-stage';
    var el = renderer.domElement; el.setAttribute('role', 'img');
    el.setAttribute('aria-label', five ? 'Interactive 3D single-phase motor cutaway with run and start windings, centrifugal switch and capacitors' : 'Interactive 3D shaded-pole and universal motors to compare');
    function div(name, parent) { var o = document.createElement('div'); o.className = name; parent.appendChild(o); return o; }
    host.appendChild(css); host.appendChild(stage); stage.appendChild(el);
    var layer = div('sg-layer', stage); layer.setAttribute('aria-hidden', 'true'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    var NS = 'http://www.w3.org/2000/svg';
    function mark(tag, attrs, parent) { var o = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { o.setAttribute(k, attrs[k]); }); parent.appendChild(o); return o; }
    var svg = mark('svg', { 'class': 'sg-lines' }, layer); svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible';
    var note = div('sg-note', layer), noteText = '', wireCard = div('sg-card sg-wire', layer), dialCard = div('sg-card sg-dial', layer), wireSvg = mark('svg', {}, wireCard), dialSvg = mark('svg', { width: 104, height: 92, viewBox: '0 0 104 92' }, dialCard), wireSize = [300, 92], wireText = '', dialText = '';
    function say(kind, title, words) {
      var key = kind + title + '|' + words; if (key === noteText) return; noteText = key; note.className = 'sg-note' + (kind ? ' sg-' + kind : ''); note.textContent = '';
      [['b', title], ['span', words]].forEach(function (r) { if (r[1]) { var o = document.createElement(r[0]); o.textContent = r[1]; note.appendChild(o); } });
    }
    // The circuit helpers describe only these SVG shapes. Build fresh nodes
    // from the numeric attributes and fixed labels, never insert parsed nodes.
    var cardParser = new DOMParser();
    var cardShapes = new Set(['g', 'text', 'circle', 'path', 'rect']);
    var cardAttrs = new Set(['class', 'd', 'x', 'y', 'cx', 'cy', 'r', 'rx', 'width', 'height', 'text-anchor', 'opacity']);
    function paintCard(target, drawing) {
      var source = cardParser.parseFromString('<svg xmlns="' + NS + '">' + drawing + '</svg>', 'image/svg+xml');
      var fragment = document.createDocumentFragment();
      function copy(parent, node) {
        if (node.namespaceURI !== NS || !cardShapes.has(node.localName)) throw Error('Unexpected diagram shape');
        var shape = mark(node.localName, {}, parent);
        Array.from(node.attributes).forEach(function (attr) {
          if (!cardAttrs.has(attr.name)) throw Error('Unexpected diagram attribute');
          shape.setAttribute(attr.name, attr.value);
        });
        if (node.localName === 'text') shape.textContent = node.textContent;
        else Array.from(node.children).forEach(function (child) { copy(shape, child); });
      }
      Array.from(source.documentElement.children).forEach(function (node) { copy(fragment, node); });
      target.replaceChildren(fragment);
    }
    function drawCards(a, b) {
      if (a !== wireText) { paintCard(wireSvg, a); wireText = a; }
      if (b !== dialText) { paintCard(dialSvg, b); dialText = b; }
    }

    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 120), HOME = (five ? new T.Vector3(-0.98, 0.42, 0.92) : new T.Vector3(-1.12, 0.42, 0.82)).normalize(), AXIS = new T.Vector3(0, 1, 0), FLOOR = five ? -2.62 : -2.95;
    var controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.66;
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* materials. Every machine part is a real metal, enamel or plastic colour */
    var tx = textures(), all = [], AMBER = '#ff9a1f';
    function mat(o, physical) { o.vertexColors = o.vertexColors !== false; if (!o.emissive) { o.emissive = AMBER; o.emissiveIntensity = 0; } var m = physical ? new T.MeshPhysicalMaterial(o) : new T.MeshStandardMaterial(o); all.push(m); return m; }
    function basic(o) { o.toneMapped = false; var m = new T.MeshBasicMaterial(o); all.push(m); return m; }
    function copper(o) { return mat(Object.assign({ color: '#c9713f', metalness: 1, roughness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.12 }, o), true); }
    var M = {
      paint: mat({ color: '#5d646b', metalness: 0.35, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.22 }, true),
      cast: mat({ color: '#9ba0a5', metalness: 0.86, roughness: 0.46, bumpMap: tx.cast, bumpScale: 0.55 }),
      steel: mat({ color: '#d6d9dc', metalness: 1, roughness: 0.27, bumpMap: tx.turned, bumpScale: 0.35 }),
      core: mat({ color: '#aeb4ba', metalness: 0.82, roughness: 0.42, map: tx.plates }), face: mat({ color: '#9aa1a7', metalness: 0.84, roughness: 0.38 }),
      iron: mat({ color: '#8d9399', metalness: 0.84, roughness: 0.42, map: tx.plates }), ironFace: mat({ color: '#8d9399', metalness: 0.84, roughness: 0.4 }), alu: mat({ color: '#d9dcde', metalness: 0.92, roughness: 0.34 }),
      run: copper(), start: mat({ color: '#8f2f1c', metalness: 0.72, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.08 }, true), coil: copper(), field: copper(), arm: copper({ color: '#b9602f' }), ring: copper({ emissive: '#ff5a12', emissiveIntensity: 0 }),
      com: copper({ color: '#d98a55', roughness: 0.16 }), brass: mat({ color: '#c9a04e', metalness: 1, roughness: 0.26 }), carbon: mat({ color: '#2b2d30', metalness: 0.25, roughness: 0.62 }), holder: mat({ color: '#c9a04e', metalness: 1, roughness: 0.3 }),
      weight: mat({ color: '#c0c5c9', metalness: 1, roughness: 0.3 }), board: mat({ color: '#6b3a22', metalness: 0.05, roughness: 0.5, clearcoat: 0.5 }, true), nylon: mat({ color: '#e4ddcc', metalness: 0, roughness: 0.5 }),
      dark: mat({ color: '#25282b', metalness: 0.1, roughness: 0.48 }), startCan: mat({ color: '#ffffff', map: tx.startCan, vertexColors: false, metalness: 0.05, roughness: 0.38, clearcoat: 0.6 }, true), startBody: mat({ color: '#1d1f22', metalness: 0.05, roughness: 0.38, clearcoat: 0.6 }, true),
      runCan: mat({ color: '#ffffff', map: tx.runCan, vertexColors: false, metalness: 0.7, roughness: 0.32 }), runBody: mat({ color: '#cdd1d4', metalness: 0.95, roughness: 0.28 }), lead: mat({ color: '#ffffff', metalness: 0, roughness: 0.5 }), mark: mat({ color: '#ff960a', metalness: 0.1, roughness: 0.34, emissive: '#ff8a00', emissiveIntensity: 0.22 }), stand: mat({ color: '#4a5056', metalness: 0.7, roughness: 0.5 })
    };
    M.core2 = mat({ color: '#aeb4ba', metalness: 0.82, roughness: 0.42, map: tx.plates }); M.iron2 = mat({ color: '#8d9399', metalness: 0.84, roughness: 0.42, map: tx.plates });
    M.flux = basic({ color: '#35d6dc', side: T.DoubleSide }); M.turn = basic({ color: '#ffa550', side: T.DoubleSide }); M.flow = basic({ color: '#fff3d6', side: T.DoubleSide }); M.spot = basic({ color: '#ffc34a', side: T.DoubleSide }); M.bad = basic({ color: '#ff7a66' });
    M.letters = basic({ map: tx.letters, transparent: true, side: T.DoubleSide, depthWrite: false }); M.blob = basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false });
    M.floor = new T.ShadowMaterial({ opacity: 0.4, depthWrite: false }); all.push(M.floor);

    /* a motor is a root with groups that move apart. The covers lift towards the viewer for the cutaway */
    var ground = new T.Group(); ground.name = 'ground'; scene.add(ground);
    function motor(name, moves, covers) {
      var m = { name: name, root: new T.Group(), moves: moves, covers: covers || [], G: {}, spin: [], points: {} }; m.root.name = name; scene.add(m.root);
      Object.keys(moves).forEach(function (n) { var g = m.G[n] = new T.Group(); g.name = n; m.root.add(g); }); return m;
    }
    function add(group, list, material, piece, cast) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : list, material); m.castShadow = cast !== false; m.receiveShadow = true; if (piece !== undefined && piece !== null) m.userData.piece = piece; group.add(m); return m; }
    function sign(group, list, material, order) { var m = add(group, list, material, null, false); m.receiveShadow = false; m.userData.sign = true; if (order) m.renderOrder = order; return m; }
    function sub(parent, name) { var g = new T.Group(); g.name = name; parent.add(g); return g; }
    function pair(m, a, b, out, material, piece, cast) { if (out.fixed.length) add(m.G[a], out.fixed, material, piece, cast); if (out.cover.length) add(m.G[b], out.cover, material, piece, cast); }
    function two() { return { fixed: [], cover: [] }; }
    function turnArrow(parent, x, r) { // drawn clockwise. A mirror makes it anticlockwise
      var g = sub(parent, 'turnArrow'), pts = [], a; for (a = 35; a <= 138; a += 5) pts.push(polar(0, r, a));
      var cone = cyl(0.15, 0, 0.36, 22); cone.rotateX(Math.PI / 2); sign(g, [wire(pts, 0.05, 10), place(cone, 0, r, 146)], M.turn); g.position.x = x; return g;
    }

    /* ---------- MCH-05: four-pole, 36-slot capacitor or split-phase motor ---------- */
    var OPEN = { shell: [94, 233], core: [104, 223], turns: [116, 209] }, CORE = 0.9, V = {}; // V holds the parts that change with the type and the fault
    function rolled(m) {
      var G = m.G, shell = two(), i, base = [], steel = [];
      sectors(shell, rect(-1.66, 1.66, 1.885, 1.98, 0.02), 0, 360, OPEN.shell, false);
      [-1.6, 1.6].forEach(function (x) { sectors(shell, rect(x - 0.05, x + 0.05, 1.97, 2.02, 0.015), 0, 360, OPEN.shell, false); }); // rolled beads
      pair(m, 'frame', 'frameCover', shell, M.paint);
      // Resilient cradle: a rubber ring at each end, carried in a pressed-steel base.
      [-1.28, 1.28].forEach(function (x) { base.push(sweep(rect(x - 0.1, x + 0.1, 2.0, 2.09, 0.015), 236, 304, 24, 'all'), shift(box(0.24, 0.5, 2.3, 0.04, 3), x, -2.27, 0)); [-1, 1].forEach(function (z) { base.push(shift(box(0.2, 0.62, 0.2, 0.04, 3), x, -1.9, z * 1.08)); }); });
      base.push(shift(box(3.5, 0.11, 2.75, 0.04, 3), 0, FLOOR + 0.06, 0)); add(G.frame, base, M.stand);
      [-1.55, 1.55].forEach(function (x) { [-1.22, 1.22].forEach(function (z) { steel.push(shift(bolt(0.085), x, FLOOR + 0.115, z)); }); });
      add(G.frame, steel, M.steel);

      /* end bells. The switch end is open past the viewer's side when cut */
      [[-1, 'bellA', 'bellACover'], [1, 'bellB', 'bellBCover']].forEach(function (e) {
        var dir = e[0], cast = two(), hard = [];
        function ring(list) { sectors(cast, list.map(function (p) { return [dir * p[0], p[1]]; }), 0, 360, OPEN.shell, false); }
        ring([[1.665, 1.9], [1.665, 2.04], [1.8, 2.04], [2.06, 1.8], [2.15, 1.5], [2.15, 0.92], [2.06, 0.92], [2.06, 1.46], [1.98, 1.72], [1.74, 1.9]]);
        for (i = 0; i < 12; i++) { var a = i * 30 + 15, rib = place(box(0.05, 0.66, 0.06, 0.02), dir * 2.165, 1.22, a); cast[within(a, OPEN.shell) ? 'cover' : 'fixed'].push(rib); }
        pair(m, e[1], e[2], cast, M.cast);
        [[45, 0], [135, 1], [225, 1], [315, 0]].forEach(function (b) { var g = endBolt(0.075, dir, dir * 2.15, 1.38, b[0]); if (b[1]) add(G[e[2]], g, M.steel); else hard.push(g); });
        add(G[e[1]], lathe(rect(dir * 2.12 - 0.17, dir * 2.12 + 0.17, 0.66, 0.94, 0.04), 72), M.cast); // the whole bearing housing stays
        hard.push(lathe(rect(dir * 2.12 - 0.13, dir * 2.12 + 0.13, 0.565, 0.665, 0.02), 64));
        for (i = 0; i < 11; i++) { var p = polar(dir * 2.15, 0.5, i * 360 / 11); hard.push(shift(new T.SphereGeometry(0.07, 14, 10), p[0], p[1], p[2])); }
        add(G[e[1]], hard, M.steel);
      });
    }
    function wound(m) {
      var core = two(), pack = [two(), two()], coil = [two(), two()], rnd = mulberry(5), i, g, k, u, a;
      sectors(core, rect(-CORE, CORE, 1.5, 1.88, 0.008), 0, 360, OPEN.core, true);
      for (i = 0; i < 36; i++) { // teeth sit between slot centres at 0, 10, 20 ... degrees
        a = i * 10 + 5; var side = within(a, OPEN.core) ? 'cover' : 'fixed';
        core[side].push(sweep(rect(-CORE, CORE, 1.275, 1.51), a - 2.2, a + 2.2, 2, 'all', true), sweep(rect(-CORE, CORE, 1.24, 1.28, 0.008), a - 3.7, a + 3.7, 2, 'all', true));
      }
      pair(m, 'stator', 'statorCover', core, M.core);
      function open(p, q) { var mid = (p[2] + q[2]) / 2; return within(mid, p[0] * q[0] < 0 ? OPEN.core : OPEN.turns); }
      // One concentric coil. It leaves the slot, clears the other winding, then arcs round in its own plane.
      function loop(n, c, half, X, R, rs, da, r, colour, gain) {
        var p = [], step = lite ? 8 : 5, count = Math.max(5, Math.round(2 * half / step)), list = [];
        for (var q = 0; q <= count; q++) list.push(c - half + 2 * half * q / count);
        function end(sign, l) {
          var a0 = l[0] + (l[0] < c ? da : -da), a1 = l[l.length - 1] + (l[0] < c ? -da : da), rise = Math.min(0.05, (R - rs) / 2);
          p.push([sign * (X - 0.06), rs, a0], [sign * (X - 0.015), rs + rise * 0.3, a0], [sign * X, rs + rise, a0]);
          l.forEach(function (v, at) { p.push([sign * X, R, at === 0 ? a0 : at === l.length - 1 ? a1 : v]); });
          p.push([sign * X, rs + rise, a1], [sign * (X - 0.015), rs + rise * 0.3, a1], [sign * (X - 0.06), rs, a1]);
        }
        end(-1, list); end(1, list.slice().reverse()); p.push(p[0]);
        cutWire(coil[n], p, OPEN.turns.concat(OPEN.core), open, r, lite ? 5 : 6, colour, gain);
      }
      // Run winding: four groups of heavy wire at the slot bottoms. Start winding: four groups of finer wire on top, midway between them.
      for (g = 0; g < 4; g++) for (k = 0; k < 3; k++) {
        var cr = g * 90 + 5, cs = g * 90 + 50, hr = 15 + k * 10, hs = 20 + k * 10;
        for (i = 0; i < 4; i++) { u = i % 2; loop(0, cr, hr, 1.05 + (i >> 1) * 0.062 + u * 0.012, 1.53 + k * 0.105 + u * 0.052, 1.415 + (i >> 1) * 0.05, (u ? 1 : -1) * 0.95, 0.029, '#ffffff', 0.84 + rnd() * 0.24); }
        for (i = 0; i < 6; i++) { u = i % 3; loop(1, cs, hs, 1.24 + (i >> 1) * 0.038, 1.335 + k * 0.06 + (i % 2) * 0.028, 1.3 + (i >> 1) * 0.022, (i % 2 ? 1 : -1) * (0.5 + u * 0.35), 0.0145, '#ffffff', 0.8 + rnd() * 0.4); }
        [-1, 1].forEach(function (e) { [[cr + e * hr, 1.4, 1.495, 0], [cs + e * hs, 1.285, 1.385, 1]].forEach(function (b) { pack[b[3]][within(b[0], OPEN.core) ? 'cover' : 'fixed'].push(tint(sweep(rect(-CORE - 0.03, CORE + 0.03, b[1], b[2]), b[0] - 2.5, b[0] + 2.5, 2, 'all'), '#ffffff', 0.5)); }); });
      }
      ['run', 'start'].forEach(function (n, q) { pair(m, 'stator', 'statorCover', { fixed: coil[q].fixed.concat(pack[q].fixed), cover: coil[q].cover.concat(pack[q].cover) }, M[n], n); });
      /* the two start-winding leads land on the two studs of the strip. Swapping them reverses the motor */
      V.leads = {};
      [0, 1].forEach(function (rev) {
        ['whole', 'broken'].forEach(function (state) {
          var h = sub(m.G.stator, 'leads-' + (rev ? 'swapped' : 'normal') + '-' + state), stud = [100, 111], from = [101, 112], copperEnds = [], list = [];
          stud.forEach(function (at, n) {
            var to = from[rev ? 1 - n : n], bow = n ? 1.66 : 1.5, pts = [polar(-1.78, 1.45, at), polar(-1.7, bow, at), polar(-1.55, bow, (at + to) / 2), polar(-1.42, 1.5, to), polar(-1.36, 1.4, to)], tone = (rev ? 1 - n : n) ? '#3a3d40' : '#f2eee4';
            if (n || state === 'whole') list.push(tint(bend(pts, 0.034), tone));
            else { // open start path: the lead from the switch and capacitor side has parted
              list.push(tint(bend([pts[0], pts[1], polar(-1.64, bow + 0.06, at - 1)], 0.034), tone), tint(bend([polar(-1.48, 1.57, to), pts[3], pts[4]], 0.034), tone));
              copperEnds.push(bend([polar(-1.64, bow + 0.06, at - 1), polar(-1.61, bow + 0.1, at - 1.6)], 0.016), bend([polar(-1.48, 1.57, to), polar(-1.51, 1.62, to + 0.8)], 0.016));
              var ring = new T.TorusGeometry(0.15, 0.022, 10, 36), c = polar(-1.57, 1.6, (at + to) / 2); ring.rotateY(-Math.PI / 4); sign(h, shift(ring, c[0], c[1], c[2]), M.bad).name = 'break';
            }
          });
          add(h, list, M.lead, 'start'); if (copperEnds.length) add(h, copperEnds, M.run, 'start'); V.leads[rev + state] = h;
        });
      });
    }
    function switchgear(m) {
      var strip = [sweep(rect(-1.9, -1.82, 1.37, 1.52, 0.01), 66, 152, 28, 'all')], studs = [], G = m.G, plate = sub(G.board, 'contactPlate');
      [100, 111].forEach(function (a) { studs.push(place(alongXpin(0.045, 0.14), -1.78, 1.45, a), place(alongXpin(0.075, 0.04), -1.8, 1.45, a)); });
      function alongXpin(r, l) { return alongX(cyl(r, r, l, 18)); }
      add(G.board, strip, M.board); add(G.board, studs, M.brass); V.plate = plate;
      add(plate, sweep(rect(-1.9, -1.82, 0.78, 1.38, 0.01), 119, 151, 12, 'all'), M.board, 'sw');
      add(plate, [place(alongXpin(0.085, 0.05), -1.795, 1.0, 135), place(alongXpin(0.05, 0.1), -1.79, 1.32, 131), place(alongXpin(0.05, 0.1), -1.79, 1.32, 139)], M.brass, 'sw');
      // The moving contact is a spring leaf. The collar holds it shut, and it springs away from the plate when the collar slides back.
      var holder = sub(plate, 'leafHolder'), leaf = V.leaf = sub(holder, 'leaf'); holder.rotation.x = 45 * RAD; leaf.position.set(-1.745, 1.32, 0); // place() at 135 degrees
      add(leaf, [shift(box(0.022, 0.8, 0.16, 0.008), 0, -0.4, 0), tint(shift(alongX(cyl(0.075, 0.075, 0.03, 18)), -0.018, -0.32, 0), '#f1ece2'), shift(box(0.05, 0.1, 0.18, 0.015), 0.01, -0.76, 0)], M.brass, 'sw');

      var gov = V.gov = sub(m.spin[0], 'governor'), g;
      add(gov, [lathe(rect(-1.14, -1.08, 0.4, 0.74, 0.012), 56), tint(lathe(rect(-1.2, -1.08, 0.38, 0.46, 0.01), 48), '#8f959a')], M.weight, 'sw');
      V.weights = []; V.springs = [];
      [0, 180].forEach(function (a) {
        g = sub(gov, 'weight' + a); g.rotation.x = (a - 90) * RAD; var arm = sub(g, 'arm'); // local Y points out along the radius
        add(arm, [shift(box(0.24, 0.24, 1.2, 0.05, 3), -1.29, 0.78, 0), shift(box(0.05, 0.42, 0.3, 0.01), -1.17, 0.62, 0)], M.weight, 'sw'); add(arm, [-0.38, 0.38].map(function (z) { return shift(alongX(cyl(0.05, 0.05, 0.05, 14)), -1.43, 0.78, z); }), M.brass, 'sw'); V.weights.push(arm);
      });
      [-0.56, 0.56].forEach(function (y) { // return springs pull the two weights together, passing either side of the shaft
        var pts = [], n = lite ? 90 : 150; for (var i = 0; i <= n; i++) { var t = i / n, c = t * 13 * TAU; pts.push([-1.29 + 0.055 * Math.cos(c), 0.055 * Math.sin(c), -0.7 + 1.4 * t]); }
        g = sub(gov, 'spring'); g.position.y = y; add(g, wire(pts, 0.013, 5), M.steel, 'sw'); V.springs.push(g);
      });
      var collar = V.collar = sub(gov, 'collar'); add(collar, [lathe(rect(-1.71, -1.65, 0.4, 0.66, 0.015), 64), lathe(rect(-1.66, -1.46, 0.4, 0.49, 0.01), 56)], M.nylon, 'sw');
    }
    function caged(m) {
      var spin = sub(m.G.rotor, 'spin'), i, b = new Builder(), bars = 20, skew = 14, rBar = 1.153, h = 4; m.spin = [spin];
      var shaft = [[-2.7, 0], [-2.7, 0.24], [-2.66, 0.28], [-2.34, 0.28], [-2.32, 0.4], [2.32, 0.4], [2.34, 0.36], [3.26, 0.36], [3.3, 0.32], [3.3, 0]];
      add(spin, [lathe(shaft, 72), tint(shift(box(0.7, 0.12, 0.12, 0.02), 2.86, 0.37, 0), '#8f959a')], M.steel, 'rotor').name = 'shaft';
      add(spin, byShaft(lathe(rect(-CORE, CORE, 0.4, 1.145, 0.006), 96)), M.iron, 'rotor').name = 'rotorCore';
      for (i = 0; i < bars; i++) for (var j = 0; j < 8; j++) { // skewed cast bars show as bright lines in the iron
        var x0 = -CORE + 2 * CORE * j / 8, x1 = x0 + 2 * CORE / 8, c0 = i * 18 + skew * x0 / (2 * CORE), c1 = i * 18 + skew * x1 / (2 * CORE), nA = polar(0, 1, c0), nB = polar(0, 1, c1);
        var P = polar(x0, rBar, c0 - h / 2), Q = polar(x1, rBar, c1 - h / 2), R = polar(x1, rBar, c1 + h / 2), S = polar(x0, rBar, c0 + h / 2); b.tri(P, Q, R, nA, nB, nB, [0, x0], [0, x1], [1, x1]); b.tri(P, R, S, nA, nB, nA, [0, x0], [1, x1], [1, x0]);
      }
      var cage = [b.done()];
      [-1, 1].forEach(function (e) { cage.push(lathe(rect(Math.min(e * CORE, e * 1.05), Math.max(e * CORE, e * 1.05), 0.78, 1.15, 0.02), 96)); });
      for (i = 0; i < 10; i++) cage.push(place(box(0.26, 0.22, 0.05, 0.015), 1.17, 0.96, i * 36)); // cast fan blades at the drive end only, clear of the governor
      add(spin, cage, M.alu, 'rotor').name = 'cage';
      var stripe = add(spin, [sweep(rect(-0.84, 0.84, 1.15, 1.162), 87.4, 92.6, 3, 'all'), shift(box(0.03, 0.2, 0.06, 0.01), -2.7, 0.15, 0)], M.mark, 'rotor'); stripe.name = 'paintMark';
    }
    function cans(m) {
      V.caps = {}; V.humps = {};
      [['startCap', -0.86, M.startBody, M.startCan], ['runCap', 0.86, M.runBody, M.runCan]].forEach(function (c, i) {
        var g = V.caps[c[0]] = sub(m.G.caps, c[0]), z = -0.52, y = 2.42, r = i ? 0.3 : 0.34, metal = [], tube = alongX(new T.CylinderGeometry(r + 0.004, r + 0.004, 0.96, 48, 1, true));
        add(g, shift(alongX(cyl(r, r, 1.22, 48)), c[1], y, z), c[2], 'cap'); add(g, shift(tube, c[1] + 0.03, y, z), c[3], 'cap', false);
        add(g, i ? shift(alongX(cyl(r + 0.02, r + 0.02, 0.05, 48)), c[1] - 0.62, y, z) : shift(alongX(cyl(r - 0.05, r - 0.05, 0.04, 40)), c[1] - 0.62, y, z), i ? M.runBody : M.board, 'cap');
        [-0.12, 0.12].forEach(function (s) { metal.push(shift(box(0.16, 0.09, 0.025, 0.006), c[1] - 0.7, y, z + s)); });
        add(g, metal, M.brass, 'cap');
        add(g, [-0.36, 0.36].map(function (q) { var s = new T.TorusGeometry(r + 0.02, 0.03, 8, 40); s.rotateY(Math.PI / 2); return shift(s, c[1] + q, y, z); }).concat(shift(box(1.1, 0.2, 0.34, 0.03), c[1], 2.02, z)), M.weight, 'cap');
        // Both leads drop through the grommet beside the can, inside the cover.
        add(g, [-0.12, 0.12].map(function (s, n) { return tint(bend([[c[1] - 0.76, y, z + s], [c[1] - 0.84, y - 0.06, z + s], [c[1] - 0.82, y - 0.32, z + s * 0.6], [c[1] - 0.76, 1.9, z + s * 0.4]], 0.032), n ? '#3a3d40' : '#f2eee4'); }), M.lead, 'cap');
        add(g, shift(cyl(0.13, 0.13, 0.06, 24), c[1] - 0.76, 1.94, z), M.dark, 'cap');
        var hump = [], n, over = V.humps[c[0]] = sub(m.G.hump, 'cover-' + c[0]); hump.push([z - 0.47, 1.84]); for (n = 0; n <= 16; n++) { var a = 180 - n * 180 / 16; hump.push([z + 0.47 * Math.cos(a * RAD), 2.4 + 0.45 * Math.sin(a * RAD)]); } hump.push([z + 0.47, 1.84]);
        var solid = extrude(hump, c[1] - 0.95, c[1] + 0.72, 0.04); add(over, [solid.faces, solid.edges], M.paint, 'cap');
      });
    }
    function buildFive() {
      var m = motor('five', { frame: 4.1, frameCover: 4.1, stator: 0.6, statorCover: 0.6, bellA: -4.9, bellACover: -4.9, board: -4, bellB: 6, bellBCover: 6, rotor: -2.5, caps: 4.1, hump: 4.1 }, ['frameCover', 'statorCover', 'bellACover', 'bellBCover', 'hump']);
      rolled(m); wound(m); caged(m); switchgear(m); cans(m); m.arrow = turnArrow(m.G.bellA, -2.75, 0.72); return m;
    }

    /* ---------- MCH-06, shaded pole: a C-core with one coil, two copper rings and a cast cage ---------- */
    var STACK = 0.7;
    // w is the side of the top ring: 1 is the viewer's right. The bottom pole is the top one turned half way round, so both push the same way.
    function poleCore(w) {
      var top = [], zs = 0.7 * w, gap = 0.08, yb = Math.sqrt(1.24 * 1.24 - 0.49), done = false, a;
      for (a = 167.9; a >= 12; a -= 3.1175) {
        var z = -1.24 * Math.cos(a * RAD), y = 1.24 * Math.sin(a * RAD);
        if (Math.abs(z - zs) < gap + 0.012 || (z < zs && !done)) { if (!done) { done = true; top.push([zs + gap, yb], [zs + gap, 1.52], [zs - gap, 1.52], [zs - gap, yb]); } if (Math.abs(z - zs) < gap + 0.012) continue; }
        top.push([z, y]);
      }
      return [[-3.69, 2.5], [1.58, 2.5], [1.58, 0.26]].concat(top, [[-1.5, 0.26], [-1.5, 1.64], [-2.8, 1.64], [-2.8, -1.64], [-1.5, -1.64], [-1.5, -0.26]], top.map(function (p) { return [-p[0], -p[1]]; }), [[1.58, -0.26], [1.58, -2.5], [-3.69, -2.5]]);
    }
    function ringSet(w) { // each closed loop passes through the slot and around the outside of the pole tip
      var out = [];
      [1, -1].forEach(function (q) {
        var s = w * q, inner = 0.7 * s, outer = s > 0 ? 1.655 : -1.575, y = 1.3 * q, len = Math.abs(outer - inner) + 0.13, mid = (inner + outer) / 2, e = STACK + 0.075;
        [inner, outer].forEach(function (z) { out.push(shift(box(2 * e + 0.13, 0.27, 0.13, 0.035, 3), 0, y, z)); });
        [-e, e].forEach(function (x) { out.push(shift(box(0.13, 0.27, len, 0.035, 3), x, y, mid)); });
      });
      return out;
    }
    function bridge(dir) { // die-cast strap with the bearing in the middle
      var x = dir * 1.62, cast = [shift(box(0.12, 4.5, 0.5, 0.05, 3), x, 0, 0), lathe(rect(x - 0.13, x + 0.13, 0.24, 0.5, 0.04), 56)], hard = [lathe(rect(x + dir * 0.02 - 0.15, x + dir * 0.02 + 0.15, 0.19, 0.27, 0.015), 40)];
      [-1, 1].forEach(function (y) { cast.push(shift(alongX(cyl(0.16, 0.16, 0.9, 28)), dir * 1.13, y * 2.07, 0), shift(box(0.1, 1.5, 0.16, 0.03), x + dir * 0.07, y * 1.2, 0)); hard.push(shift(endBolt(0.09, dir, 0, 0, 0), x + dir * 0.06, y * 2.07, 0)); });
      return { cast: cast, hard: hard };
    }
    function fanBlades(count, x, r0, r1, wide, pitch) { var out = []; for (var i = 0; i < count; i++) { var b = box(wide, r1 - r0, 0.045, 0.02, 2); b.rotateY(pitch * RAD); out.push(place(b, x, (r0 + r1) / 2, i * 360 / count)); } return out; }
    function buildShaded() {
      var m = motor('shaded', { core: 0, wrap: 0, front: -4.1, rear: 1.5, rotor: -2.7, fan: 2.6 }, ['front', 'wrap']), G = m.G, i, spin = sub(G.rotor, 'spin'), fan = sub(G.fan, 'fanSpin'); m.spin = [spin, fan]; m.sides = {};
      [1, -1].forEach(function (w) {
        var g = m.sides[w] = sub(G.core, w > 0 ? 'ringRight' : 'ringLeft'), c = extrude(poleCore(w), -STACK, STACK, 0); add(g, c.edges, M.core, 3); add(g, c.faces, M.face, 3); add(g, ringSet(w), M.ring, 0).name = 'shadingRings';
      });
      add(G.core, [[-3.4, 2.2], [-3.4, -2.2]].map(function (p) { return shift(endBolt(0.08, -1, 0, 0, 0), -STACK, p[1], p[0]); }), M.steel, 3);
      /* one coil on a moulded bobbin around the back limb */
      var bob = [], turns = [], path = [], rows = lite ? 22 : 30; [-1.46, 1.46].forEach(function (y) { bob.push(shift(box(2.3, 0.08, 2.2, 0.03, 3), 0, y, -3.245)); }); bob.push(shift(box(1.56, 2.9, 1.06, 0.04, 3), 0, 0, -3.245)); add(G.core, bob, M.nylon, 1);
      function round(hx, hz, r, y, out) { [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(function (c, n) { for (var k = 0; k <= 5; k++) { var a = (n * 90 + k * 18) * RAD; out.push([c[0] * (hx - r) + r * Math.cos(a), y, -3.245 + c[1] * (hz - r) + r * Math.sin(a)]); } }); out.push(out[out.length - 24].slice()); }
      turns.push(tint(shift(box(1.96, 2.8, 1.72, 0.2, 5), 0, 0, -3.245), '#ffffff', 0.45));
      for (i = 0; i < rows; i++) { path = []; round(1.01, 0.89, 0.24, -1.37 + 2.74 * i / (rows - 1), path); turns.push(tint(wire(path, 1.3 / rows, lite ? 5 : 7), '#ffffff', 0.88 + 0.2 * (i * 7 % 5) / 5)); }
      add(G.core, turns, M.coil, 1).name = 'mainCoil';
      add(G.wrap, shift(box(2.14, 2.3, 1.9, 0.26, 5), 0, 0, -3.245), M.dark, 1); // insulating wrap, lifted for the cutaway
      add(G.core, [-0.4, 0.4].map(function (x, n) { return tint(bend([[x, 1.3, -4.1], [x, 1.62, -4.3], [x * 0.7, 1.2, -4.75], [x * 0.6, 0.2, -4.85]], 0.045), n ? '#3a3d40' : '#f2eee4'); }), M.lead, 1);
      /* cage rotor */
      add(spin, lathe([[-2.15, 0], [-2.15, 0.15], [-2.11, 0.19], [2.95, 0.19], [2.99, 0.15], [2.99, 0]], 48), M.steel, 2);
      add(spin, byShaft(lathe(rect(-STACK, STACK, 0.19, 1.145, 0.006), 96)), M.iron, 2);
      var cage = [], b = new Builder(); [-1, 1].forEach(function (e) { cage.push(lathe(rect(Math.min(e * STACK, e * 0.84), Math.max(e * STACK, e * 0.84), 0.72, 1.15, 0.02), 96)); });
      for (i = 0; i < 12; i++) {
        [-1, 1].forEach(function (e) { cage.push(place(alongX(cyl(0.085, 0.085, 0.06, 18)), e * 0.86, 0.95, i * 30 + 15)); }); // riveted bar ends
        for (var j = 0; j < 8; j++) {
          var x0 = -STACK + STACK * j / 4, x1 = x0 + STACK / 4, c0 = i * 30 + 15 + 8 * x0, c1 = i * 30 + 15 + 8 * x1, nA = polar(0, 1, c0), nB = polar(0, 1, c1), P = polar(x0, 1.153, c0 - 3.2), Q = polar(x1, 1.153, c1 - 3.2), R = polar(x1, 1.153, c1 + 3.2), S = polar(x0, 1.153, c0 + 3.2);
          b.tri(P, Q, R, nA, nB, nB, [0, x0], [0, x1], [1, x1]); b.tri(P, R, S, nA, nB, nA, [0, x0], [1, x1], [1, x0]);
        }
      }
      cage.push(b.done()); add(spin, cage, M.alu, 2).name = 'cage';
      [[-1, 'front'], [1, 'rear']].forEach(function (e) { var h = bridge(e[0]); add(G[e[1]], h.cast, M.cast); add(G[e[1]], h.hard, M.steel); });
      add(fan, [lathe(rect(2.3, 2.78, 0.19, 0.52, 0.05), 48)].concat(fanBlades(6, 2.54, 0.45, 1.95, 0.8, 38)), M.dark).name = 'fan';
      add(G.core, [-1, 1].reduce(function (l, x) { return l.concat(shift(box(0.24, 0.42, 5.4, 0.04, 3), x * 0.42, -2.7, -1.05)); }, [shift(box(2.2, 0.09, 5.8, 0.03, 3), 0, FLOOR + 0.045, -1.05)]), M.stand);
      /* signs: flux in the plain and shaded part of each pole, and the strongest spot */
      m.flux = []; var stem = box(0.05, 1, 0.1, 0.012), head = cyl(0.13, 0, 0.24, 20); head.scale(0.5, 1, 1); stem = tint(stem); head = tint(head);
      [0, 180].forEach(function (half) { [['plain', 0.3], ['shaded', 0.9]].forEach(function (f) { var h = sub(G.core, 'flux-' + f[0]); m.flux.push({ g: h, key: f[0], at: f[1], half: half, stem: sign(h, stem, M.flux, 2), head: sign(h, head, M.flux, 2) }); }); });
      m.spots = [0, 180].map(function () { return sign(G.core, sweep(rect(-0.93, -0.89, 1.17, 1.33, 0.01), 82, 98, 6, 'all'), M.spot, 3); });
      m.arrow = turnArrow(G.core, -1.9, 0.72); return m;
    }

    /* ---------- MCH-06, universal: series field coils, wound armature, commutator and brushes ---------- */
    var CUT = { shell: [48, 200], core: [58, 176] }, U = 0.9;
    function buildUniversal() {
      var m = motor('universal', { frame: 4.3, frameCover: 4.3, field: 0.4, fieldCover: 0.4, front: -4.9, frontCover: -4.9, brushes: -3.7, rotor: -1.9, rear: 5, rearCover: 5, fan: 6.2 }, ['frameCover', 'fieldCover', 'frontCover', 'rearCover']), G = m.G, i, spin = sub(G.rotor, 'spin'), fan = sub(G.fan, 'fanSpin'); m.spin = [spin, fan];
      var shell = two(); sectors(shell, rect(-1.45, 1.45, 2.03, 2.14, 0.025), 0, 360, CUT.shell); [-1.4, 1.4].forEach(function (x) { sectors(shell, rect(x - 0.07, x + 0.07, 2.12, 2.2, 0.02), 0, 360, CUT.shell); }); pair(m, 'frame', 'frameCover', shell, M.cast);
      add(G.frame, [-0.95, 0.95].reduce(function (l, x) { return l.concat(sweep(rect(x - 0.15, x + 0.15, 2.13, 2.24, 0.02), 240, 300, 18, 'all'), shift(box(0.3, 0.72, 1.7, 0.05, 3), x, -2.5, 0)); }, [shift(box(3, 0.1, 2.5, 0.03, 3), 0, FLOOR + 0.05, 0)]), M.stand);
      /* two-pole field iron, poles left and right */
      var iron = two(), coils = two(); sectors(iron, rect(-U, U, 1.74, 2.02, 0.008), 0, 360, CUT.core, true);
      [0, 180].forEach(function (c) {
        sectors(iron, rect(-U, U, 1.34, 1.76), c - 21, c + 21, CUT.core, true); sectors(iron, rect(-U, U, 1.24, 1.37, 0.008), c - 52, c + 52, CUT.core, true);
        for (var u = 0; u < 5; u++) for (var v = 0; v < 5; v++) {
          var h = 24.5 + u * 3.1, X = U + 0.09 + u * 0.072, R = 1.43 + v * 0.068, p = [], a; // legs beside the pole, then round each end
          for (a = -h + 4; a <= h - 4 + 0.01; a += (2 * h - 8) / 10) p.push([-X, R, c + a]); p.push([-X + 0.035, R, c + h - 1.2], [-X + 0.14, R, c + h], [X - 0.14, R, c + h], [X - 0.035, R, c + h - 1.2]);
          for (a = h - 4; a >= -h + 4 - 0.01; a -= (2 * h - 8) / 10) p.push([X, R, c + a]); p.push([X - 0.035, R, c - h + 1.2], [X - 0.14, R, c - h], [-X + 0.14, R, c - h], [-X + 0.035, R, c - h + 1.2], p[0]);
          cutWire(coils, p, CUT.core, function (q, w) { return within((q[2] + w[2]) / 2, CUT.core); }, 0.032, lite ? 5 : 6, '#ffffff', 0.82 + 0.3 * ((u * 5 + v * 3) % 7) / 7);
        }
      });
      pair(m, 'field', 'fieldCover', iron, M.core2); pair(m, 'field', 'fieldCover', coils, M.field, 2);
      /* end brackets with bearings */
      [[-1, 'front', 'frontCover', 2.62], [1, 'rear', 'rearCover', 1.86]].forEach(function (e) {
        var c = two(), x = e[3], hard = [], d = e[0], rim = [[1.46, 2.03], [1.46, 2.2], [1.6, 2.2], [x - 0.06, 1.72], [x, 1.5], [x, 1.28], [x - 0.09, 1.28], [x - 0.09, 1.46], [x - 0.16, 1.62], [1.54, 2.03]];
        sectors(c, rim.map(function (p) { return [d * p[0], p[1]]; }), 0, 360, CUT.shell); pair(m, e[1], e[2], c, M.cast);
        var spokes = [lathe(rect(d * x - 0.13, d * x + 0.13, 0.42, 0.66, 0.03), 56)], over = [];
        [30, 90, 150, 210, 270, 330].forEach(function (a) { (within(a, CUT.shell) ? over : spokes).push(place(box(0.1, 0.72, 0.2, 0.03), d * (x - 0.045), 0.98, a)); }); add(G[e[1]], spokes, M.cast); if (over.length) add(G[e[2]], over, M.cast);
        hard.push(lathe(rect(d * x - 0.1, d * x + 0.1, 0.34, 0.425, 0.012), 48)); for (i = 0; i < 9; i++) { var b = polar(d * (x + 0.05), 0.31, i * 40); hard.push(shift(new T.SphereGeometry(0.05, 12, 8), b[0], b[1], b[2])); } add(G[e[1]], hard, M.steel);
      });
      /* armature: 12 slots, 12 coils, 12 segments */
      add(spin, lathe([[-3.2, 0], [-3.2, 0.2], [-3.16, 0.24], [2.9, 0.24], [2.94, 0.2], [2.94, 0]], 48), M.steel, 3);
      var out = [], teeth; for (i = 0; i < 12; i++) [[-9.5, 1.145], [-4.5, 1.145], [0, 1.15], [4.5, 1.145], [9.5, 1.145], [9.5, 1.07], [7.2, 1.03], [7.2, 0.74], [22.8, 0.74], [22.8, 1.03], [20.5, 1.07]].forEach(function (p) { var q = polar(0, p[1], i * 30 + p[0]); out.push([q[2], q[1]]); });
      teeth = extrude(out, -U, U, 0); add(spin, teeth.edges, M.iron2, 3); add(spin, teeth.faces, M.ironFace, 3).name = 'armatureCore';
      var wound = []; m.flows = [];
      for (i = 0; i < 12; i++) {
        var a0 = i * 30 + 15; wound.push(tint(sweep(rect(-U - 0.04, U + 0.04, 0.76, 1.03, 0.02), a0 - 6.6, a0 + 6.6, 3, 'all'), '#ffffff', 0.62));
        [-1, 1].forEach(function (e) { // every end turn spans five slots and dives under the next one
          for (var k = 0; k < 4; k++) { var pts = []; for (var t = 0; t <= 10; t++) { var f = t / 10; pts.push(polar(e * (U + 0.02 + (0.2 + 0.045 * k) * Math.pow(Math.sin(Math.PI * f), 0.6)), 1 - 0.2 * f - 0.028 * (k % 2), a0 - 4 + k * 2.4 + 150 * f)); } wound.push(tint(wire(pts, 0.024, 5), '#ffffff', 0.82 + 0.08 * k)); }
        });
        for (var z = -1; z <= 1; z += 2) wound.push(tint(bend([polar(-1.04, 0.86, a0 + z * 3), polar(-1.3, 0.7, a0 + z * 4), polar(-1.5, 0.64, a0 + z * 5), polar(-1.6, 0.62, a0 + z * 6)], 0.022, 6, 10), '#ffffff', 0.95));
        var dart = [-0.5, 0, 0.5].map(function (x) { var q = cyl(0.085, 0, 0.26, 14); q.rotateZ(-Math.PI / 2); q.scale(1, 0.4, 1); return place(q, x, 1.12, a0); }), h = sub(spin, 'flow' + i); sign(h, dart, M.flow, 1); m.flows.push({ g: h, at: a0 });
      }
      add(spin, wound, M.arm, 3).name = 'armatureWinding'; add(spin, [lathe(rect(-1.16, -U, 0.24, 0.5, 0.02), 48), lathe(rect(-2.3, -1.5, 0.24, 0.37, 0.01), 48)], M.nylon, 3);
      var segs = []; for (i = 0; i < 12; i++) segs.push(sweep(rect(-2.24, -1.62, 0.36, 0.6, 0.012), i * 30 + 1.3, i * 30 + 28.7, 7, 'all'), sweep(rect(-1.63, -1.52, 0.36, 0.68, 0.012), i * 30 + 1.3, i * 30 + 28.7, 7, 'all')); add(spin, segs, M.com, 0).name = 'commutator';
      add(fan, [lathe(rect(2.2, 2.62, 0.24, 0.5, 0.03), 48), lathe(rect(2.56, 2.6, 0.45, 1.62, 0.01), 72)].concat(fanBlades(12, 2.4, 0.5, 1.6, 0.32, 0)), M.dark).name = 'fan';
      /* brush ring: carbon blocks top and bottom, spring caps, and leads that cross when the armature is swapped */
      var brass = [], carbon = []; add(G.brushes, lathe(rect(-1.98, -1.88, 1.2, 1.4, 0.02), 80), M.board, 1);
      [90, 270].forEach(function (a) { carbon.push(place(box(0.42, 0.5, 0.24, 0.02), -1.93, 0.855, a)); [-1, 1].forEach(function (s) { brass.push(place(shift(box(0.5, 0.62, 0.03, 0.01), 0, 0, s * 0.145), -1.93, 1.17, a), place(shift(box(0.03, 0.62, 0.3, 0.01), s * 0.24, 0, 0), -1.93, 1.17, a)); }); brass.push(place(cyl(0.17, 0.14, 0.1, 24), -1.93, 1.52, a)); });
      add(G.brushes, carbon, M.carbon, 1).name = 'brushes'; add(G.brushes, brass, M.holder, 1); m.leads = {};
      [0, 1].forEach(function (swap) { // field coil ends sit at 325 (left coil) and 215 (right coil)
        var g = m.leads[swap] = sub(G.field, swap ? 'armatureSwapped' : 'armatureNormal'), ends = [325, 215], tops = swap ? [270, 90] : [90, 270];
        add(g, ends.map(function (a, n) {
          var to = tops[n], from = n ? a : a - 360, goal = n ? to : to === 90 ? 90 : -90, mid = (from + goal) / 2, r = n ? 1.62 : 1.52, x = n ? -1.66 : -1.54;
          return tint(bend([polar(-1.12, 1.55, from), polar(-1.36, r, from), polar(x, r, from + (goal - from) * 0.25), polar(x, r, mid), polar(x, r, from + (goal - from) * 0.75), polar(-1.7, 1.5, goal), polar(-1.8, 1.44, goal)], 0.036, 8, 40), n ? '#3a3d40' : '#f2eee4');
        }), M.lead, 1);
      });
      /* signs: pole letters and the field through the armature */
      m.poles = [2, 188].map(function (a, side) { return [0, 1].map(function (south) { var g = new T.PlaneGeometry(0.5, 0.5), uv = g.attributes.uv; g.rotateY(-Math.PI / 2); for (var n = 0; n < uv.count; n++) uv.setX(n, uv.getX(n) / 2 + south / 2); var p = polar(-1.74, 1.62, a), o = sign(G.field, shift(g, p[0], p[1], p[2]), M.letters, 6); o.name = (side ? 'right' : 'left') + (south ? 'S' : 'N'); return o; }); });
      m.lines = [-0.86, 0.86].map(function (y) { var g = sub(G.field, 'fieldArrow'), s = box(0.05, 0.09, 1.1, 0.012), c = cyl(0.14, 0, 0.3, 20); c.rotateX(Math.PI / 2); c.scale(0.5, 1, 1); sign(g, [shift(s, 0, 0, -0.1), shift(c, 0, 0, 0.55)], M.flux, 5); g.position.set(-1.42, y, 0); return g; });
      m.arrow = turnArrow(G.front, -3.05, 0.78); return m;
    }

    /* lights */
    var key = new T.DirectionalLight(), fill = new T.DirectionalLight(), rimLight = new T.DirectionalLight(); // colour, strength and place come from the look
    key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.025; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 28; scene.add(key, fill, rimLight);

    /* theme */
    var envs = {}, style = 0, small = false, sized = false;
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      var look = LOOKS[next]; style = next;
      if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure;
      stage.className = 'sg-stage ' + look.css + (small ? ' sg-small' : ''); stage.style.background = look.back; sized = false;
      lamp(key, look.key); lamp(fill, look.fill); lamp(rimLight, look.rim); M.floor.opacity = look.floor; M.blob.opacity = look.blob;
      M.flux.color.set(look.field); M.turn.color.set(look.turn); M.flow.color.set(look.flow); M.spot.color.set(look.spot); M.bad.color.set(look.bad);
    }

    /* callouts: words, group, anchor, shown on phones, lesson part, when */
    var LABELS = [], mode = { open: 0, explode: 0, pick: null, type: null, ring: 1, motor: '', compare: false };
    function seen(v) { return v.open > 0.5 || v.explode > 0.6; }
    function listFive() {
      function sw(v) { return !!v.type && v.type.sw && seen(v); } function closedUp(v) { return !seen(v); }
      return [
        ['1 Run winding', 'stator', polar(1.12, 1.7, 100), 1, 'run', seen], ['2 Start winding', 'stator', polar(-1.38, 1.44, 86), 1, 'start', seen], ['3 Centrifugal switch', 'board', polar(-1.8, 1.0, 141), 1, 'sw', sw],
        ['4 Start capacitor', 'caps', [-1.2, 2.55, -0.24], 1, 'cap', function (v) { return !!v.type && v.type.start && v.open > 0.5; }], ['4 Run capacitor', 'caps', [1.1, 2.55, -0.26], 1, 'cap', function (v) { return !!v.type && v.type.stay && v.open > 0.5; }], ['5 Rotor', 'rotor', polar(0.25, 1.15, 166), 1, 'rotor', seen],
        ['Capacitor cover', 'hump', [0, 0, 0], 1, 'cap', function (v) { return !!v.type && (v.type.start || v.type.stay) && v.open < 0.5; }], ['Rolled steel shell', 'frame', polar(0.6, 1.99, 236), 1, null, closedUp], ['End bell, switch end', 'bellA', polar(-2.15, 1.2, 250), 0, null, closedUp], ['Shaft, drive end', 'rotor', polar(3.1, 0.36, 150), 0, null, function () { return true; }], ['Start leads', 'stator', polar(-1.6, 1.56, 107), 0, 'start', sw]
      ];
    }
    function listShaded() {
      function m(v) { return v.motor === 'shaded'; }
      return [['Shading ring', 'core', [-0.84, 1.3, 1.2], 1, 0, function (v) { return m(v) && v.ring > 0; }], ['Shading ring', 'core', [-0.84, 1.3, -1.2], 1, 0, function (v) { return m(v) && v.ring < 0; }], ['Main coil', 'core', [-1.05, -0.6, -3.3], 1, 1, m], ['Cage rotor', 'rotor', polar(-0.85, 0.95, 215), 1, 2, m], ['Laminated poles', 'core', [-0.6, 2.5, -0.6], 1, 3, m], ['Cooling fan', 'fan', polar(2.5, 1.7, 165), 0, null, m], ['Bearing bracket', 'front', [-1.68, -1.6, 0], 0, null, function (v) { return m(v) && v.open < 0.5; }]];
    }
    function listUniversal() {
      function m(v) { return v.motor === 'universal' && seen(v); }
      return [['Commutator', 'rotor', polar(-1.8, 0.6, 165), 1, 0, m], ['Brush', 'brushes', polar(-2.15, 0.85, 92), 1, 1, m], ['Field coil', 'field', polar(-1.2, 1.7, 196), 1, 2, m], ['Armature', 'rotor', polar(0.2, 1.15, 128), 1, 3, m], ['Laminated field iron', 'field', polar(0.6, 1.9, 57), 0, null, m], ['Cooling fan', 'fan', polar(2.45, 1.6, 120), 0, null, m], ['Motor housing', 'frame', polar(0.3, 2.14, 203), 1, null, function (v) { return v.motor === 'universal'; }]];
    }
    function buildLabels() {
      motors.forEach(function (m) {
        (m.name === 'five' ? listFive() : m.name === 'shaded' ? listShaded() : listUniversal()).forEach(function (l) {
          var o = div('sg-lab', layer); o.textContent = l[0]; var line = mark('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }, svg), dt = mark('circle', { r: 2.8, fill: 'currentColor' }, svg);
          LABELS.push({ div: o, line: line, dot: dt, motor: m, group: m.G[l[1]], at: new T.Vector3().fromArray(l[2]), main: l[3], piece: l[4], when: l[5], text: l[0], side: 0, w: 0, h: 0, x: 0, y: 0, tx: 0, ty: 0, on: true, pick: false });
        });
      });
    }
    var tmp = new T.Vector3();
    function onScreen(point, matrix) { tmp.copy(point).applyMatrix4(matrix).project(camera); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; }
    function layout(show) {
      if (!sized) { LABELS.forEach(function (l) { l.w = 0; }); sized = true; }
      var sides = [[], []];
      LABELS.forEach(function (l) {
        if (l.text === 'Capacitor cover') l.at.set(mode.type && mode.type.start ? -0.6 : 0.9, 2.84, -0.45);
        var pick = l.piece !== null && l.piece === mode.pick, on = show && l.motor === main && l.when(mode) && l.group.visible && (!small || !!l.main);
        if (on !== l.on) { l.on = on; l.div.style.display = l.line.style.display = l.dot.style.display = on ? '' : 'none'; if (on) l.w = 0; }
        if (pick !== l.pick) { l.pick = pick; l.div.classList.toggle('sg-pick', pick); }
        if (!on) return;
        if (!l.w) { l.w = l.div.offsetWidth; l.h = l.div.offsetHeight; }
        var p = onScreen(l.at, l.group.matrixWorld); l.x = p[0]; l.y = p[1]; if (!l.side || Math.abs(l.x - W / 2) > W * 0.05) l.side = l.x < W / 2 ? -1 : 1; sides[l.side < 0 ? 0 : 1].push(l);
      });
      // Names never outgrow their side. The lowest one crosses over when a short screen has no room for it.
      var top = padTop + 4, bottom = H - padBottom - 4, gap = small ? 5 : 9, room = bottom - top;
      function tall(list) { return list.reduce(function (a, l) { return a + l.h + gap; }, -gap); }
      [[0, 1], [1, 0]].forEach(function (e) { sides[e[0]].sort(function (a, b) { return Math.abs(b.x - W / 2) - Math.abs(a.x - W / 2); }); while (tall(sides[e[0]]) > room && sides[e[0]].length > sides[e[1]].length + 1) sides[e[1]].push(sides[e[0]].pop()); });
      sides.forEach(function (list, id) {
        if (!list.length) return; list.sort(function (a, b) { return a.y - b.y; });
        var y = top, i, l; list.forEach(function (o) { o.ty = clamp(o.y - o.h / 2 + (o.y < H * 0.45 ? -H * 0.05 : H * 0.04), top, Math.max(top, bottom - o.h)); });
        for (i = 0; i < list.length; i++) { l = list[i]; l.ty = Math.max(l.ty, y); y = l.ty + l.h + gap; }
        y = bottom; for (i = list.length - 1; i >= 0; i--) { l = list[i]; l.ty = Math.min(l.ty, y - l.h); y = l.ty - gap; }
        list.forEach(function (l) {
          var x = id === 0 ? 8 : W - 8 - l.w, cy = l.ty + l.h / 2, edge = id === 0 ? x + l.w : x, elbow = edge + (id === 0 ? 1 : -1) * 10; l.tx = x;
          if (id === 0 ? l.x < elbow : l.x > elbow) { edge = elbow = clamp(l.x, x + 8, x + l.w - 8); cy = l.y < l.ty ? l.ty : l.ty + l.h; }
          l.div.style.transform = 'translate(' + x.toFixed(1) + 'px,' + l.ty.toFixed(1) + 'px)';
          l.line.setAttribute('d', 'M' + edge.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + elbow.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + l.x.toFixed(1) + ' ' + l.y.toFixed(1)); l.dot.setAttribute('cx', l.x.toFixed(1)); l.dot.setAttribute('cy', l.y.toFixed(1));
        });
      });
      var c = show && mode.compare && other; compareTag.style.display = c ? '' : 'none';
      if (c) { var q = onScreen(tmp2.set(0, 2.75, 0), other.root.matrixWorld); if (!compareTag.dataset.w || compareTag.dataset.t !== compareTag.textContent) { compareTag.dataset.t = compareTag.textContent; compareTag.dataset.w = compareTag.offsetWidth; } compareTag.style.transform = 'translate(' + clamp(q[0] - compareTag.dataset.w / 2, 4, W - compareTag.dataset.w - 4).toFixed(1) + 'px,' + clamp(q[1] - 24, padTop, H - padBottom - 24).toFixed(1) + 'px)'; }
    }
    var tmp2 = new T.Vector3(), compareTag = div('sg-lab', layer); compareTag.style.display = 'none';

    /* framing: fit the real outline of the motors in the space the words and cards leave */
    var W = 0, H = 0, padTop = 8, padBottom = 8, dirtySize = true, fitDist = 10, fitTarget = new T.Vector3(), probe = new T.PerspectiveCamera(27, 1, 0.5, 120), framed = false, turn = 0, turnLeft = 0, motors = [], main = null, other = null;
    var SMALL = 0.5, ASIDE = 5.5, RIGHT = new T.Vector3().crossVectors(AXIS, HOME).normalize();
    function measure(m) { // the outermost points of every group, taken once while nothing has moved
      m.root.updateMatrixWorld(true); var dirs = [], x, y, z; for (x = -1; x < 2; x++) for (y = -1; y < 2; y++) for (z = -1; z < 2; z++) if (x || y || z) dirs.push([x, y, z]);
      Object.keys(m.G).forEach(function (n) {
        var best = dirs.map(function () { return [-1e9, null]; }), v = new T.Vector3();
        m.G[n].traverse(function (o) {
          if (!o.isMesh || o.userData.sign) return; var p = o.geometry.attributes.position, step = p.count > 6000 ? 5 : 1;
          for (var i = 0; i < p.count; i += step) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); for (var k = 0; k < dirs.length; k++) { var q = v.x * dirs[k][0] + v.y * dirs[k][1] + v.z * dirs[k][2]; if (q > best[k][0]) best[k] = [q, v.clone()]; } }
        }); m.points[n] = best.filter(function (b) { return b[1]; }).map(function (b) { return b[1]; });
      });
    }
    function silhouette(e) {
      var out = []; Object.keys(main.G).forEach(function (n) { main.points[n].forEach(function (p) { out.push(p.clone().add(tmp2.set(main.moves[n] * e, 0, 0))); }); });
      if (mode.compare && other) Object.keys(other.G).forEach(function (n) { other.points[n].forEach(function (p) { out.push(p.clone().multiplyScalar(SMALL).add(other.root.position)); }); }); return out;
    }
    function homeward() { return HOME.clone().applyAxisAngle(AXIS, -turn * RAD); }
    function fit(e) {
      var pts = silhouette(e), halfW = Math.max(0.5, 1 - 2 * 14 / W), halfH = Math.max(0.3, 1 - (12 + padTop + padBottom) / H), target = new T.Vector3(e * 0.6, -0.1, 0), dist = 16, v = new T.Vector3(), right = new T.Vector3(), upward = new T.Vector3();
      if (!small) halfW *= mode.compare ? 0.94 : 0.8; // names stand beside the motor, not on it
      probe.fov = camera.fov; probe.aspect = W / H; probe.updateProjectionMatrix();
      for (var i = 0; i < 14; i++) {
        probe.position.copy(target).addScaledVector(HOME, dist); probe.lookAt(target); probe.updateMatrixWorld(true); var x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        pts.forEach(function (p) { v.copy(p).project(probe); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
        var hh = Math.tan(probe.fov * RAD / 2) * dist; right.setFromMatrixColumn(probe.matrixWorld, 0); upward.setFromMatrixColumn(probe.matrixWorld, 1);
        target.addScaledVector(right, (x0 + x1) / 2 * hh * probe.aspect).addScaledVector(upward, (y0 + y1) / 2 * hh); dist = clamp(dist * Math.max((x1 - x0) / 2 / halfW, (y1 - y0) / 2 / halfH), 6, 80);
      }
      return { dist: dist, target: target };
    }
    function reframe(e, home) {
      var next = fit(e), start = home || !framed, dir = start ? homeward() : camera.position.clone().sub(controls.target), ratio = start ? 1 : dir.length() / fitDist;
      if (start) controls.target.copy(next.target); else controls.target.add(next.target).sub(fitTarget);
      dir.normalize(); fitDist = next.dist; fitTarget.copy(next.target); controls.minDistance = fitDist * 0.35; controls.maxDistance = fitDist * 1.7;
      camera.position.copy(controls.target).addScaledVector(dir, clamp(fitDist * ratio, controls.minDistance, controls.maxDistance)); camera.lookAt(controls.target); framed = true; dirty = true;
    }
    function resize() {
      dirtySize = false; W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return;
      small = W < 560; sized = false; stage.classList.toggle('sg-small', small); var pad = small ? 2 : 4, edge = small ? 6 : 10;
      wireSize = [Math.min(small ? 420 : 340, Math.round(W - 2 * edge - 104 - 4 * pad - (small ? 6 : 10))), 92]; wireSvg.setAttribute('width', wireSize[0]); wireSvg.setAttribute('height', wireSize[1]); wireSvg.setAttribute('viewBox', '0 0 ' + wireSize[0] + ' ' + wireSize[1]);
      padTop = small ? 58 : 56; padBottom = small ? 105 : 112;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.6 : 2)); renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.setViewOffset(W, H, 0, (padBottom - padTop) / 2, W, H); camera.updateProjectionMatrix(); dirty = true;
    }

    /* state that eases. Rotor angles, contacts and signs never do: they come straight from the lesson clock */
    var now = { explode: 0, open: 0 }, began = false, dirty = true, lost = false, live = true, signature = '', homeNext = false, glide = null;
    function towards(name, goal, seconds, dt, jump) {
      var v = now[name]; if (v === goal) return false; var step = dt / seconds;
      now[name] = jump || Math.abs(goal - v) <= step ? goal : v + (goal > v ? step : -step); return true;
    }
    function onSize() { dirtySize = true; } function onChange() { dirty = true; }
    function onDown() { glide = null; turnLeft = 0; el.style.cursor = 'grabbing'; } function onUp() { el.style.cursor = 'grab'; }
    function onLost(e) { e.preventDefault(); lost = true; }
    function onBack() { lost = false; envs = {}; /* the old targets died with the old context */ style = 0; dirty = true; }
    var watcher = null;
    function arrange(m, e, open) {
      Object.keys(m.G).forEach(function (n) { m.G[n].position.set(m.moves[n] * e, 0, 0); m.G[n].visible = true; });
      var away = polar(0, 1, 150); m.covers.forEach(function (n, i) { var g = m.G[n], far = open * (4.4 - i * 0.4); g.position.y += away[1] * far; g.position.z += away[2] * far; g.visible = open < 0.985; });
    }
    function glow(material, level) { material.emissiveIntensity = level; }
    function shadeTo(material, k) { if (!material.userData.stock) material.userData.stock = material.color.clone(); material.color.copy(material.userData.stock).multiplyScalar(k); }

    /* LESSON-MCH-05: the start sequence */
    function showFive(s, d, e) {
      var m = main, t = d.type, at = d.speed / OPENS, flown = t.sw && at >= 1, f = flown ? 1 : 0.32 * at * at, pick = s.pick;
      m.spin[0].rotation.x = d.dir * d.turned * RAD; // clockwise from the switch end is positive
      V.gov.visible = V.plate.visible = t.sw;
      V.weights.forEach(function (w) { w.position.y = 0.2 * f; }); V.springs.forEach(function (g) { g.scale.z = (1.4 + 0.4 * f) / 1.4; });
      V.collar.position.x = flown ? 0.25 : 0; V.leaf.rotation.z = d.closed ? 0 : 0.27; // a stuck contact stays shut with the weights out
      V.caps.startCap.visible = V.humps.startCap.visible = t.start; V.caps.runCap.visible = V.humps.runCap.visible = t.stay;
      Object.keys(V.leads).forEach(function (k) { V.leads[k].visible = k === (s.reversed ? 1 : 0) + (d.open ? 'broken' : 'whole'); });
      function hot(k) { return pick === k ? 0.26 : 0; }
      glow(M.run, hot('run') + 0.07); var over = d.stuck && d.speed >= OPENS; M.start.emissive.set(over ? '#ff3a10' : AMBER); glow(M.start, hot('start') + (d.startOn ? over ? 0.34 : 0.12 : 0)); shadeTo(M.start, d.startOn || pick === 'start' ? 1 : 0.5);
      ['weight', 'brass', 'nylon'].forEach(function (k) { glow(M[k], hot('sw') * 0.6); }); glow(M.startBody, hot('cap') * 0.7); glow(M.startCan, hot('cap') * 0.7); glow(M.runBody, hot('cap') * 0.7); glow(M.runCan, hot('cap') * 0.7); glow(M.alu, hot('rotor') * 0.7); glow(M.iron, hot('rotor') * 0.7);
      m.arrow.visible = !d.stopped && d.turned > 0 && e < 0.02; m.arrow.scale.z = d.dir;
      var kind = '', title, none = pick === 'sw' && !t.sw || pick === 'cap' && !d.uF, part = PARTS5[pick] || PARTS5.sw;
      if (d.stopped) { kind = 'bad'; title = 'Hums but does not start'; } else if (d.turned === 0) title = 'Supply on, rotor about to move';
      else if (over) { kind = 'bad'; title = 'Fault: start winding still on'; } else if (d.atSpeed) { kind = 'good'; title = 'Running at full speed'; }
      else title = t.sw && !d.closed ? t.stay ? 'Switch open, start capacitor off' : 'Switch open, start winding off' : 'Speeding up';
      title += ' \u00b7 ' + d.rpm.toFixed(0) + ' rpm';
      var words = e > 0.02 ? 'Exploded for viewing only. A real motor runs assembled.' : none ? 'This type has no ' + (pick === 'sw' ? 'centrifugal switch.' : 'capacitor.') : s.fault === 'stuck' && !t.sw ? 'No centrifugal switch, so that fault does not apply.' : part[0] + ': ' + (now.open < 0.5 && pick !== 'cap' ? 'choose Cutaway to see it.' : part[1]);
      say(kind, title, words); drawCards(circuitFive(s, d, wireSize[0], wireSize[1]), dialFive(d));
    }

    /* LESSON-MCH-06: two motors on the same clock */
    function poseShaded(m, s, d) {
      var q = d.sh; m.spin.forEach(function (g) { g.rotation.x = q.turn * RAD; }); var w = s.ring === 'right' ? 1 : -1; m.sides[1].visible = w > 0; m.sides[-1].visible = w < 0;
      function angle(u, half) { return half + (w > 0 ? 25 + 130 * u : 155 - 130 * u); } // 0 is the far unshaded edge, 1 is inside the ring
      m.flux.forEach(function (f) {
        var v = q[f.key], a = angle(f.at, f.half), len = 0.75 * Math.abs(v), inward = v > 0 === (f.half === 0), p = polar(-1.02, 1.24, a); // down through the top pole and the rotor when positive
        f.g.visible = len > 0.09; f.g.position.set(p[0], p[1], p[2]); f.g.rotation.x = (a - 90 + (inward ? 180 : 0)) * RAD; f.stem.scale.y = Math.max(0.01, len); f.stem.position.y = -0.12; f.head.position.y = len / 2;
      });
      m.spots.forEach(function (o, i) { o.visible = q.dir !== 0; o.rotation.x = (angle(q.spot, i * 180) - 90) * RAD; });
      m.arrow.visible = q.dir !== 0; m.arrow.scale.z = q.dir || 1;
    }
    function poseUniversal(m, s, d) {
      var q = d.un; m.spin.forEach(function (g) { g.rotation.x = q.turn * RAD; }); m.leads[0].visible = s.leads !== 'arm'; m.leads[1].visible = s.leads === 'arm';
      var on = Math.abs(q.field) > 0.05; m.poles.forEach(function (pairOf, right) { var north = on && (right ? q.field < 0 : q.field > 0); pairOf[0].visible = north; pairOf[1].visible = on && !north; });
      m.lines.forEach(function (g) { g.visible = on; g.scale.set(1, 0.5 + 0.8 * Math.abs(q.field), q.field < 0 ? -1 : 1); }); // left to right when the left pole is N
      m.flows.forEach(function (f) { // positive armature current comes towards the viewer on the left and goes away on the right
        var left = Math.cos((f.at + q.turn) * RAD), show = Math.abs(left) > 0.24 && Math.abs(q.arm) > 0.05, towardsViewer = left * q.arm > 0; f.g.visible = show; f.g.scale.x = towardsViewer ? -1 : 1;
      });
      m.arrow.visible = q.dir !== 0; m.arrow.scale.z = q.dir || 1;
    }
    function showSix(s, d, e) {
      var uni = d.uni, spot = PARTS6[uni ? 'universal' : 'shaded'][s.spotlight] || ['', ''], pick = s.spotlight, q = d.now;
      motors.forEach(function (m) { if (m.root.visible) (m.name === 'shaded' ? poseShaded : poseUniversal)(m, s, d); });
      function hot(u, k) { return uni === u && pick === k ? 0.24 : 0; }
      glow(M.ring, 0.55 * d.sh.ringNow + (hot(false, 0) ? 0.12 : 0)); shadeTo(M.ring, hot(false, 0) ? 1.12 : 1); glow(M.coil, hot(false, 1) + 0.03); glow(M.alu, hot(false, 2) * 0.7);
      glow(M.core, hot(false, 3) * 0.6); glow(M.face, hot(false, 3) * 0.6); glow(M.com, hot(true, 0)); glow(M.carbon, hot(true, 1) * 0.6); glow(M.holder, hot(true, 1)); glow(M.field, hot(true, 2) + 0.14 * Math.abs(d.un.field)); glow(M.arm, hot(true, 3) + 0.14 * Math.abs(d.un.arm)); glow(M.ironFace, hot(true, 3) * 0.5); glow(M.iron2, hot(true, 3) * 0.5); glow(M.iron, hot(false, 2) * 0.5);
      main.arrow.visible = main.arrow.visible && e < 0.02;
      var title = (uni ? 'Universal' : 'Shaded pole') + ' on ' + (s.supply === 'dc' ? 'DC' : 'AC') + ': ' + (q.dir ? 'turns ' + way(q.dir) : 'does not start');
      say(q.dir ? '' : 'bad', title, e > 0.02 ? 'Exploded for viewing only. A real motor runs assembled.' : spot[0] + ': ' + (uni && now.open < 0.5 ? 'choose Cutaway to see inside.' : spot[1]));
      drawCards(circuitSix(s, d, wireSize[0], wireSize[1], uni), dialSix(d, uni));
      var words = 'Compare: ' + (uni ? 'shaded pole' : 'universal'); if (compareTag.textContent !== words) compareTag.textContent = words;
    }

    function choose(d, view) { // which motor stands in front, and whether the other stands beside it
      if (five) { main = motors[0]; return false; }
      var next = motors[d.uni ? 1 : 0], side = W >= 640 && !view.exploded && now.explode < 0.001, changed = next !== main || side !== mode.compare; if (!changed) return false;
      main = next; other = motors[d.uni ? 0 : 1]; mode.compare = side; main.root.position.set(0, 0, 0); main.root.scale.setScalar(1);
      other.root.visible = side; main.root.visible = true; other.root.scale.setScalar(SMALL); other.root.position.copy(RIGHT).multiplyScalar(ASIDE + (d.uni ? 0.5 : 0)); other.root.position.y = FLOOR * (1 - SMALL); return true;
    }
    function update(s, d, view, dt) {
      if (!live || lost || !s || !d) return;
      view = view || {}; dt = clamp(Number(dt) || 0, 0, 0.1);
      var wanted = styleOf(view), refit = false; if (style !== wanted) { setTheme(wanted); dirty = true; }
      if (dirtySize || W < 2 || H < 2) { resize(); if (W < 2 || H < 2) { dirtySize = true; return; } refit = true; }
      var jump = !!view.reduced || !began, names = view.labels !== false; controls.enableDamping = !view.reduced;

      var moved = towards('explode', view.exploded ? 1 : 0, 0.9, dt, jump); if (towards('open', view.cutaway ? 1 : 0, 0.8, dt, jump)) dirty = true;
      if (choose(d, view)) refit = true;
      /* Turn view 30 degrees comes from the lesson store. More angle carries the near side to the right */
      var asked = Number(s.angle) || 0;
      if (!began) { turn = asked; framed = false; refit = true; }
      else if (asked !== turn) { if (!homeNext) turnLeft += wrap(asked - turn); turn = asked; }
      if (moved || refit) reframe(smooth(now.explode));
      if (turnLeft) {
        var part = jump || Math.abs(turnLeft) < 0.05 ? turnLeft : turnLeft * (1 - Math.exp(-dt * 9)); turnLeft -= part;
        camera.position.sub(controls.target).applyAxisAngle(AXIS, -part * RAD).add(controls.target); dirty = true;
      }
      if (homeNext) {
        homeNext = false; turnLeft = 0; var from = camera.position.clone(), fromTarget = controls.target.clone(); reframe(smooth(now.explode), true);
        glide = jump ? null : { t: 0, dir: from.clone().sub(fromTarget).normalize(), len: from.distanceTo(fromTarget), target: fromTarget };
      }
      var e = smooth(now.explode), open = smooth(now.open); arrange(main, e, open); if (other && mode.compare) arrange(other, 0, 1); // the smaller motor is always shown cut
      mode.open = open; mode.explode = e; mode.pick = five ? s.pick : s.spotlight; mode.type = d.type || null; mode.ring = s.ring === 'left' ? -1 : 1; mode.motor = main.name;
      if (five) showFive(s, d, e); else showSix(s, d, e);
      began = true;

      if (glide) { // ease home, and give way as soon as the user takes hold
        glide.t = Math.min(1, glide.t + dt / 0.6); var g = smooth(glide.t), home = homeward(), dir = glide.dir.clone().lerp(home, g); if (dir.lengthSq() < 0.01) dir.copy(home);
        controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(dir.normalize(), glide.len + (fitDist - glide.len) * g); dirty = true; if (glide.t >= 1) glide = null;
      }
      controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > 2.6) { tmp.copy(controls.target).sub(fitTarget).multiplyScalar(2.6 / pan - 1); controls.target.add(tmp); camera.position.add(tmp); dirty = true; }
      // Everything drawn from the lesson. A paused, untouched picture keeps its last frame.
      var sig = [names, noteText, wireText, dialText, W, H].concat(five ? [s.type, s.fault, s.reversed, s.pick, d.turned, d.speed, d.closed, d.startOn] : [s.motor, s.supply, s.ring, s.leads, s.spotlight, s.phase]).join('|');
      if (sig !== signature) { signature = sig; dirty = true; }
      if (!dirty) return; dirty = false; renderer.render(scene, camera); layout(names);
    }

    /* ---------- tap ---------- */
    var ray = new T.Raycaster(), aim = new T.Vector2();
    function shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
    function tap(x, y, w, h, s, d) {
      if (!live || lost || !began || !s || !d || !(w > 0) || !(h > 0)) return {};
      x *= W / w; y *= H / h; if (!(x >= 0 && y >= 0 && x <= W && y <= H)) return {};
      function fitted(k) { return KEYS.indexOf(k) >= 0 && (k !== 'sw' || d.type.sw) && (k !== 'cap' || d.uF > 0); }
      function answer(p) { return five ? fitted(p) ? { pick: p } : {} : { spotlight: p === null || p === undefined || p === s.spotlight ? (s.spotlight + 1) % 4 : p }; }
      // Names first. Each reaches 44 px tall, and the nearest one wins where two overlap.
      function named(reach) {
        var best = null, near = 1e9; LABELS.forEach(function (l) { if (!l.on || l.piece === null) return; var r = reach ? Math.max(0, (44 - l.h) / 2) : 0; if (x < l.tx - r / 2 || x > l.tx + l.w + r / 2 || y < l.ty - r || y > l.ty + l.h + r) return; var g = Math.abs(y - l.ty - l.h / 2); if (g < near) { near = g; best = l; } }); return best;
      }
      var hit = named(false); if (hit) return answer(hit.piece);
      if (y > H - padBottom + 4 || y < padTop - 8) return (hit = named(true)) ? answer(hit.piece) : {}; // the words and the circuit are not the motor
      aim.set(x / W * 2 - 1, 1 - y / H * 2); camera.updateMatrixWorld(); scene.updateMatrixWorld(); ray.setFromCamera(aim, camera); var solid = [];
      main.root.traverse(function (o) { if (o.isMesh && !o.userData.sign && shown(o)) solid.push(o); });
      var first = ray.intersectObjects(solid, false)[0]; if (first && first.object.userData.piece !== undefined && (!five || fitted(first.object.userData.piece))) return answer(first.object.userData.piece);
      hit = named(true); if (hit) return answer(hit.piece);
      var close = 24, spot = null; LABELS.forEach(function (l) { if (!l.on || l.piece === null) return; var g = Math.hypot(l.x - x, l.y - y); if (g < close) { close = g; spot = l; } }); if (spot) return answer(spot.piece);
      return first && !five ? answer(null) : {};
    }

    function dispose() {
      if (!live) return; live = false;
      if (watcher) watcher.disconnect(); window.removeEventListener('resize', onSize); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('webglcontextlost', onLost); el.removeEventListener('webglcontextrestored', onBack);
      controls.removeEventListener('change', onChange); controls.dispose();
      scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); all.forEach(function (m) { m.dispose(); });
      Object.keys(tx).forEach(function (k) { tx[k].dispose(); }); Object.keys(envs).forEach(function (k) { envs[k].dispose(); });
      key.shadow.dispose(); renderer.dispose(); [css, stage].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    }

    try {
      motors = five ? [buildFive()] : [buildShaded(), buildUniversal()]; motors.forEach(measure);
      var blob = new T.Mesh(new T.PlaneGeometry(five ? 7 : 8, 7), M.blob), floor = new T.Mesh(new T.PlaneGeometry(60, 60), M.floor);
      [blob, floor].forEach(function (o, i) { o.rotation.x = -Math.PI / 2; o.position.y = FLOOR + (i ? 0 : 0.002) - 0.004; o.renderOrder = i ? -3 : -2; ground.add(o); }); floor.receiveShadow = true;
      buildLabels();
    } catch (error) { dispose(); throw error; } // the lab reports it and shows its drawn view
    watcher = window.ResizeObserver ? new ResizeObserver(onSize) : null; if (watcher) watcher.observe(host); window.addEventListener('resize', onSize);
    controls.addEventListener('change', onChange); el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);
    return { update: update, tap: tap, reset: function () { homeNext = true; dirty = true; }, dispose: dispose };
  };
})();
