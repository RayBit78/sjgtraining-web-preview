/* LESSON-EM-04 and LESSON-MCH-03 Studio v1. Two machines on one stator rig, original procedural geometry on local Three.js r188.
   window.createStator(host, id) -> { update(s, d, view, dt), reset(), dispose() }, or null when 3D is not available.
   s is the lesson store, d is spec.model(s), view = { style: 1|2|3, labels, exploded, cutaway, reduced }, dt is seconds. Same contract as rigs/cage.js.

   Lab hook-up. Load this file after studio/vendor/three.js, then set on the lesson's rig:
     em-04   studio: { make: 'createStator' }                  Labels, Explode, Reset, Turn view. No Cutaway: the bore is already open.
     mch-03  studio: { make: 'createStator', cutaway: true }   the same, plus Cutaway, which starts on so the wound rotor shows.
   The lesson keeps its own controls. The rig only reads the store:
     em-04   show (u, v, w, all), leads (normal, swapped), phase. s.poles and s.hz belong to Calc and are ignored: this field is 2-pole, as captioned.
     mch-03  mode, rstep, load and phase, all through d. s.poles only sets the coil layout. Tap on the picture still reaches the lesson.

   Shaft is the X axis with the front (drive end) at -X. Bearings run clockwise from the top seen from there, and are a positive turn about X.
   Every angle, arrow length and contact position comes straight from s and d. Nothing is integrated here, so step, replay and reset always agree.
   EM-04 has six wound poles, two for each winding, star connected at the back. Positive current points a winding's field at its own letter.
   MCH-03 does not draw a rotating field, because the lesson model has no field angle.
   Illustrative teaching models, not to scale and not machine design data. */
(function () {
  'use strict';
  var T = window.THREE, RAD = Math.PI / 180, TAU = Math.PI * 2;

  /* ---------- small helpers ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrap(deg) { return ((deg + 180) % 360 + 360) % 360 - 180; }
  function mulberry(seed) {
    return function () {
      seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function polar(x, r, deg) { return [x, r * Math.sin(deg * RAD), -r * Math.cos(deg * RAD)]; }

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
      var flat = profile.map(function (v) { return new T.Vector2(v[0], v[1]); });
      var faces = T.ShapeUtils.triangulateShape(sign > 0 ? flat : flat.slice().reverse(), []);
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
  function wire(pts, r, sides, closed, noCaps) {
    var b = new Builder(), n = pts.length, rings = [], i, j, up = null, run = 0;
    var V = function (a) { return new T.Vector3(a[0], a[1], a[2]); }, v = pts.map(V), first = null, tans = [];
    for (i = 0; i < n; i++) {
      var back = closed ? v[(i + n - 1) % n] : v[Math.max(0, i - 1)], next = closed ? v[(i + 1) % n] : v[Math.min(n - 1, i + 1)];
      var t = next.clone().sub(back).normalize();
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
    if (closed) {
      // Match the first ring to the drifted frame so the closing seam does not twist.
      first = rings[0].map(function (q) { return q; }); var best = 0, bd = 1e9;
      for (j = 0; j < sides; j++) { var L = rings[n - 1][0].n, F = first[j].n, dd = Math.pow(L[0] - F[0], 2) + Math.pow(L[1] - F[1], 2) + Math.pow(L[2] - F[2], 2); if (dd < bd) { bd = dd; best = j; } }
      rings.push(first.map(function (q, id) { var o = first[(id + best) % sides]; return { n: o.n, p: o.p, u: [id / sides, run] }; }));
    }
    for (i = 0; i + 1 < rings.length; i++) for (j = 0; j < sides; j++) {
      var A = rings[i][j], B = rings[i + 1][j], C = rings[i + 1][j + 1], D = rings[i][j + 1];
      b.tri(A.p, B.p, C.p, A.n, B.n, C.n, A.u, B.u, C.u); b.tri(A.p, C.p, D.p, A.n, C.n, D.n, A.u, C.u, D.u);
    }
    if (!closed && !noCaps) [[0, -1], [n - 1, 1]].forEach(function (cap) {
      var t = tans[cap[0]], nrm = [t.x * cap[1], t.y * cap[1], t.z * cap[1]], ring = rings[cap[0]];
      for (j = 0; j < sides; j++) b.tri(pts[cap[0]], ring[j].p, ring[j + 1].p, nrm, nrm, nrm, [0.5, 0.5], [0, 0], [1, 0]);
    });
    return b.done();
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
  function box(w, h, d, r, seg) { return new T.RoundedBoxGeometry(w, h, d, seg || 2, Math.min(r === undefined ? 0.02 : r, w / 2.01, h / 2.01, d / 2.01)); }
  function cyl(r0, r1, h, seg) { return new T.CylinderGeometry(r1, r0, h, seg || 20); } // along Y, r1 at the top
  function alongX(g) { g.rotateZ(Math.PI / 2); return g; } // top of the cylinder faces -X
  function flat(g) { g = plain(g); g.computeVertexNormals(); return g; }
  // Socket or hex bolt standing on Y = 0 and pointing up.
  function bolt(r) {
    var parts = [tint(cyl(r * 1.55, r * 1.5, r * 0.28, 24), '#c9ced2'), tint(flat(cyl(r, r * 0.94, r * 0.8, 6)), '#b5aa93'), tint(cyl(r * 0.5, r * 0.5, r * 0.02, 16), '#1a1c1e')];
    parts[0].translate(0, r * 0.14, 0); parts[1].translate(0, r * 0.66, 0); parts[2].translate(0, r * 1.08, 0);
    return merge(parts);
  }
  function merge(list) {
    var g = T.BufferGeometryUtils.mergeGeometries(list.map(function (q) { return q.attributes.color ? plain(q) : tint(q); }), false);
    list.forEach(function (q) { q.dispose(); }); return g;
  }

  // A route through points with rounded corners, for leads.
  function bend(pts, r) {
    var v = pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }), out = [pts[0]];
    for (var i = 1; i < v.length - 1; i++) {
      var a = v[i - 1].clone().sub(v[i]), b = v[i + 1].clone().sub(v[i]), k = Math.min(r, a.length() * 0.48, b.length() * 0.48);
      a.setLength(k).add(v[i]); b.setLength(k).add(v[i]);
      for (var j = 0; j <= 6; j++) { var t = j / 6, m = 1 - t; out.push(['x', 'y', 'z'].map(function (c) { return m * m * a[c] + 2 * m * t * v[i][c] + t * t * b[c]; })); }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  // Points round the shaft at one radius. Bearings are from the top, so the kit's up() is added.
  function arc(x, r, b0, b1) { var n = Math.max(2, Math.ceil(Math.abs(b1 - b0) / 5)), out = []; for (var i = 0; i <= n; i++) out.push(polar(x, r, up(b0 + (b1 - b0) * i / n))); return out; }

  /* ---------- canvas textures ---------- */
  function canvas(w, h, paint) { var c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); return c; }
  function tex(c, colour, rx, ry) {
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    if (colour) t.colorSpace = T.SRGBColorSpace; if (rx) t.repeat.set(rx, ry); return t;
  }
  function textures() {
    var rnd = mulberry(7);
    return {
      turned: tex(canvas(8, 512, function (c, w, h) { // tool marks around a turned shaft
        for (var y = 0; y < h; y++) { var g = 150 + rnd() * 70 | 0; c.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; c.fillRect(0, y, w, 1); }
      }), false, 1, 1.4),
      cast: tex(canvas(256, 256, function (c, w, h) { // fine sand-cast grain
        c.fillStyle = '#909090'; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 9000; i++) { var g = rnd() * 255 | 0; c.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',.22)'; var r = 0.5 + rnd() * 1.6; c.beginPath(); c.arc(rnd() * w, rnd() * h, r, 0, 7); c.fill(); }
      }), false, 3, 3),
      plates: tex(canvas(8, 512, function (c, w, h) { // 16 laminations to a repeat
        for (var i = 0; i < 16; i++) {
          var g = 172 + rnd() * 55 | 0; c.fillStyle = 'rgb(' + g + ',' + (g + 2) + ',' + (g + 5) + ')'; c.fillRect(0, i * 32, w, 32);
          c.fillStyle = '#26292c'; c.fillRect(0, i * 32, w, 8); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, i * 32 + 8, w, 4);
        }
      }), true, 1, 1.5),
      letters: tex(canvas(512, 256, function (c) { // round badges for the windings and the supply
        c.textAlign = 'center'; c.textBaseline = 'middle';
        ['U', 'V', 'W', 'L1', 'L2', 'L3'].forEach(function (t, i) {
          var x = 64 + i % 4 * 128, y = 64 + (i >> 2) * 128, k = Math.max(0, i - 2), fill = ['#10181d', '#c62f2b', '#f2f5f6', '#24479c'][k];
          c.fillStyle = '#f4f6f7'; c.beginPath(); c.arc(x, y, 60, 0, 7); c.fill(); c.fillStyle = fill; c.beginPath(); c.arc(x, y, k === 2 ? 54 : 53, 0, 7); c.fill();
          if (k === 2) { c.strokeStyle = '#22323a'; c.lineWidth = 6; c.stroke(); }
          c.fillStyle = k === 2 ? '#10181d' : '#fff'; c.font = '700 ' + (k ? 58 : 76) + 'px "Helvetica Neue",Arial,sans-serif'; c.fillText(t, x, y + 5);
        });
      }), true),
      blob: tex(canvas(256, 256, function (c, w, h) {
        c.filter = 'blur(18px)'; c.fillStyle = 'rgba(0,0,0,1)'; c.fillRect(52, 52, w - 104, h - 104);
        if (c.getImageData(30, 128, 1, 1).data[3] === 0) { // canvas filters missing: fall back to a radial falloff
          c.clearRect(0, 0, w, h); var g = c.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, 126);
          g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        }
      }), true)
    };
  }

  /* ---------- studio reflections ---------- */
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
  // SJG Lab: broad pearl softboxes face the viewer's side so copper and steel stay true. Champagne gold strips behind and at the far edges make the rim, and the room is deep teal.
  function lab(card) {
    card('#00292c', 0.9, 24, 24, 0, -7.6, 0);
    card('#fdf8f0', 10, 9, 2.6, -2.5, 7.4, 3);       // overhead softbox
    card('#f5f4f0', 7, 7, 1, 5, 7, -4);              // lifts the top edges
    card('#ffffff', 15, 0.8, 9, -9.5, 2.5, 4.5);     // narrow strips draw crisp lines along the turned parts
    card('#fff6ec', 11, 1, 9, -4.5, 2, 10.5);
    card('#ffe9d2', 8, 1.4, 8, 8.5, 2, 8);           // warm lift for the copper
    card('#ffd2a6', 3.5, 2.2, 6, -10, 0, -6);
    card('#e2e9ef', 1.6, 9, 1.2, 1, -3.5, 11);       // low front fill
    card('#e6eef4', 3.4, 2.6, 7, 8, 3.5, -9);        // satin sheen on faces that look up or towards the shaft end
    card('#e6eef4', 1.6, 3, 5, -8, -2.5, -9.5);
    card('#d5b676', 13, 0.9, 9, 11.4, 1, -2.5);      // champagne gold edges
    card('#d5b676', 11, 0.7, 8, -2, 1.5, -11.5);
    card('#004c50', 7, 4, 5, -11, -1, -2);           // deep teal bounce, rear side only
  }
  function classic(card, light) {
    card(light ? '#8d9197' : '#0b0d10', light ? 0.5 : 0.7, 24, 24, 0, -7.6, 0);
    var k = light ? 0.8 : 1;
    card('#fff6ea', 9 * k, 9, 2.2, -2, 7.4, 3);      // overhead softbox
    card('#ffffff', 7 * k, 7, 1.1, 5, 7, -4);
    card('#ffffff', 11 * k, 1.1, 9, -9, 2.5, 5);     // tall strips
    card('#eaf3ff', 9 * k, 0.8, 9, -4.5, 2, 10.5);
    card('#fff1de', 7 * k, 1.3, 8, 8.5, 2, 8);
    card('#e6eefa', 8 * k, 1.6, 9, 10.5, 2, -4);     // cool rim
    card('#ffd2a6', 4 * k, 2.4, 6, -9, 0, -8);       // warm kick
    card('#dfe8f2', 1.5 * k, 8, 1.2, 2, -3.5, 11);   // low front fill
    if (light) { card('#15181b', 1, 1.3, 9, -7, 1, 8.6); card('#15181b', 1, 1.2, 9, 3.2, 1, 11); } // black flags keep edges crisp on white
  }

  /* ---------- the three looks. Every value a look can change is listed for each one, so nothing carries over on a switch ---------- */
  var DARK_PARTS = { cast: { color: '#8b9196' } }; // one machine finish, shared by both dark studios
  var LOOKS = {
    1: { // SJG Lab
      css: 'st-dark st-sjg', // light pool on the floor, warm kick, backlight, then the wall curving into the floor
      back: 'radial-gradient(115% 105% at 50% 46%,transparent 48%,rgba(0,20,22,.82) 100%),radial-gradient(48% 15% at 50% 82%,rgba(118,190,184,.34) 0,rgba(60,140,138,.16) 52%,transparent 100%),radial-gradient(34% 30% at 88% 30%,rgba(213,182,118,.13) 0,transparent 100%),radial-gradient(56% 58% at 50% 40%,rgba(38,142,142,.72) 0,rgba(8,104,107,.5) 42%,transparent 100%),linear-gradient(#002e31 0,#004c50 46%,#004549 62%,#002a2d 72%,#003f42 86%,#00292c 100%)',
      env: 0.86, exposure: 1.08,
      key: ['#fff5e6', 3, [-5.5, 7.5, 5.5]], fill: ['#d3e6e4', 0.55, [5, 2, 9]], rim: ['#d5b676', 2, [6, 3.4, -8]],
      floor: 0.6, blob: 0.95, under: 0.85, field: '#4fd6d0',
      parts: DARK_PARTS
    },
    2: { // Light Studio
      css: 'st-light', back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      env: 0.95, exposure: 1.02,
      key: ['#fff3e4', 2.5, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.9, [6, 2, 8]], rim: ['#e2ebf7', 1.2, [5, 5, -8]],
      floor: 0.26, blob: 0.6, under: 0.55, field: '#00788a', parts: { cast: { color: '#a3a8ad' } }
    },
    3: { // Graphite and Copper
      css: 'st-dark', back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      env: 0.8, exposure: 1.05,
      key: ['#fff3e4', 2.7, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.55, [6, 2, 8]], rim: ['#e2ebf7', 2.4, [5, 5, -8]],
      floor: 0.5, blob: 0.92, under: 0.82, field: '#35d6dc', parts: DARK_PARTS
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : view.light ? 2 : 3; }

  /* ---------- fixed dimensions ---------- */
  var HALF = 0.82, BORE = 1.24, SLOT = 1.5, CORE = 1.74, SHELL = 1.94, FLOOR = -2.5;
  var OPEN = { shell: [103, 233], core: [109, 223], turns: [119, 209] };
  function outside(range) { return [range[1], range[0] + 360]; }
  function within(a, range) { a = ((a - range[0]) % 360 + 360) % 360; return a < range[1] - range[0]; }
  // R5 measures from the top, clockwise seen from the drive end. The geometry kit has the top at 90 and turns the same way.
  function up(deg) { return deg + 90; }

  /* ---------- stator. Slots, coil spans and phase belts are a real single-layer, three-plane winding for the pole count ---------- */
  function slotsFor(poles) { return poles === 8 ? 48 : 36; } // 8 poles need 48 for two whole slots per pole and phase
  function statorCore(range, slots) {
    var pitch = 360 / slots, f = pitch / 10, i, a, u, half = pitch / 2;
    var out = [sweep(rect(-HALF, HALF, SLOT, CORE, 0.008), range[0], range[1], Math.round((range[1] - range[0]) / 3), 'all', true)];
    for (i = 0; i < slots; i++) {
      a = i * pitch; u = a < range[0] ? a + 360 : a; if (u - half + 1 < range[0] || u + half - 1 > range[1]) continue;
      out.push(sweep(rect(-HALF, HALF, BORE + 0.035, SLOT + 0.01), u - 2.2 * f, u + 2.2 * f, 2, 'all', true));
      out.push(sweep(rect(-HALF, HALF, BORE, BORE + 0.04, 0.008), u - 3.6 * f, u + 3.6 * f, 2, 'all', true));
    }
    return out;
  }
  // Returns { fixed: [U, V, W], cover: [U, V, W], packs: { fixed, cover } }. Cover is the piece that lifts off for the cutaway.
  function winding(poles, lite, colours) {
    var slots = slotsFor(poles), q = slots / (3 * poles), pitch = 360 / slots, f = pitch / 10, rows = q > 3 ? 1 : 2, rnd = mulberry(5);
    var out = { fixed: [[], [], []], cover: [[], [], []], packs: { fixed: [], cover: [] } };
    for (var n = 0; n < 3; n++) for (var g = 0; g < poles / 2; g++) for (var k = 0; k < q; k++) {
      var c = up(n * 240 / poles + g * 720 / poles), half = 180 / poles + (k - (q - 1) / 2) * pitch;
      [-1, 1].forEach(function (e) {
        var a = c + e * half, open = within(a, OPEN.core); // varnished slot pack, tinted by phase
        out.packs[open ? 'cover' : 'fixed'].push(tint(sweep(rect(-HALF - 0.03, HALF + 0.03, BORE + 0.022, SLOT - 0.006), a - 2.5 * f, a + 2.5 * f, 2, 'all'), colours[n], 0.5));
      });
      for (var j = 0; j < 4 * rows; j++) {
        var u = j % 4, v = j / 4 | 0, X = 1.04 + 0.18 * n + (u - 1.5) * 0.043, R = 1.535 + (k * rows + v) * 0.04;
        var rs = 1.325 + ((u >> 1) + 2 * v) * (rows > 1 ? 0.045 : 0.09), da = (u % 2 ? 1 : -1) * 1.2 * f, gain = 0.78 + rnd() * 0.34;
        loop(n, c, half, X, R, rs, da, gain);
      }
    }
    function loop(n, c, half, X, R, rs, da, gain) {
      var p = [], step = lite ? 7 : 4, count = Math.max(6, Math.round(2 * half / step)), angles = [], i;
      for (i = 0; i <= count; i++) angles.push(c - half + 2 * half * i / count);
      OPEN.turns.forEach(function (edge) { [edge, edge + 360].forEach(function (e) { if (e > c - half + 0.5 && e < c + half - 0.5) angles.push(e); }); }); // clean cut faces
      angles.sort(function (a, b) { return a - b; });
      function side(sign, list) {
        var a0 = list[0] + (list[0] < c ? da : -da), a1 = list[list.length - 1] + (list[0] < c ? -da : da);
        // Straight out under the other planes, then up into this phase's own plane.
        p.push([sign * (X - 0.05), rs, a0], [sign * (X - 0.015), rs + 0.015, a0], [sign * X, rs + 0.055, a0], [sign * X, R - 0.05, a0]);
        list.forEach(function (a, i) { var near = Math.min(i, list.length - 1 - i); p.push([sign * X, near ? R : R - 0.015, i === 0 ? a0 : i === list.length - 1 ? a1 : a]); });
        p.push([sign * X, R - 0.05, a1], [sign * X, rs + 0.055, a1], [sign * (X - 0.015), rs + 0.015, a1], [sign * (X - 0.05), rs, a1]);
      }
      side(-1, angles); side(1, angles.slice().reverse()); p.push(p[0]);
      var run = [], was = null;
      function flush() { if (run.length > 1) out[was ? 'cover' : 'fixed'][n].push(tint(wire(run.map(function (o) { return polar(o[0], o[1], o[2]); }), 0.0215, lite ? 5 : 6, false), colours[n], gain)); }
      for (i = 1; i < p.length; i++) {
        var a = p[i - 1], b = p[i], inSlot = a[0] * b[0] < 0, mid = (a[2] + b[2]) / 2, open = within(mid, inSlot ? OPEN.core : OPEN.turns);
        if (was !== open) { flush(); run = [a]; was = open; } run.push(b);
      }
      flush();
    }
    return out;
  }

  /* ---------- EM-04: one coil for a wound pole, lying round the local Y axis so place() can stand it at any bearing ---------- */
  var DEEP = 0.6, YOKE = 1.6, RIM = 1.95, WINDINGS = ['U', 'V', 'W'], AT = [0, 120, 240];
  var SUPPLY = [['L1', '#c62f2b', '#5e0f0d'], ['L2', '#e9edf0', '#22323a'], ['L3', '#24479c', '#0a1a44']]; // the lesson's phase colours and a dark edge for each
  function poleCoil(lite) {
    var list = [], rnd = mulberry(11);
    for (var layer = 0; layer < 3; layer++) for (var row = 0; row < 7; row++) {
      var hx = DEEP + 0.07 + layer * 0.05, hz = 0.315 + layer * 0.05, c = 0.12 + layer * 0.04, y = 1.14 + row * 0.051, pts = [], n = lite ? 3 : 5;
      [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].forEach(function (q) {
        for (var i = 0; i <= n; i++) { var a = (q[2] + 90 * i / n) * RAD; pts.push([q[0] * (hx - c) + c * Math.cos(a), y, q[1] * (hz - c) + c * Math.sin(a)]); }
      });
      list.push(tint(wire(pts, 0.0245, lite ? 5 : 7, true), '#ffffff', 0.84 + rnd() * 0.16));
    }
    return list;
  }

  /* ---------- MCH-03: a two-layer lap winding on the rotor. Spans follow the pole count ---------- */
  var RSLOTS = 36, RINGS = [2.36, 2.7, 3.04], RING = 0.5;
  function rotorCoils(poles, lite) {
    var pitch = 360 / RSLOTS, span = Math.round(RSLOTS / poles) * pitch, list = [], rnd = mulberry(3), T0 = 1.088, B0 = 1.018;
    for (var i = 0; i < RSLOTS; i++) for (var e = -1; e <= 1; e += 2) {
      var a = up(i * pitch) + e * 1.42, b = a + span, m = (a + b) / 2, p = [], n = lite ? 3 : 5, j, t;
      function end(way) { // out of the top layer, round the nose, back along the bottom layer
        var q = [[way * (HALF + 0.05), T0, a]];
        for (j = 0; j <= n; j++) { t = j / n; q.push([way * (HALF + 0.09 + 0.3 * t), T0, a + (m - a) * 0.94 * t]); }
        q.push([way * (HALF + 0.425), (T0 + B0) / 2, m]);
        for (j = n; j >= 0; j--) { t = j / n; q.push([way * (HALF + 0.09 + 0.3 * t), B0, b + (m - b) * 0.94 * t]); }
        q.push([way * (HALF + 0.05), B0, b]); return q;
      }
      p = end(1).concat(end(-1).reverse());
      list.push(tint(wire(p.map(function (v) { return polar(v[0], v[1], v[2]); }), 0.0235, lite ? 5 : 6, true), '#ffffff', 0.82 + rnd() * 0.18));
    }
    return list;
  }

  function plateTexture() {
    return tex(canvas(512, 256, function (c, w, h) {
      c.fillStyle = '#d5d8da'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a2f33'; c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24);
      c.fillStyle = '#14181b'; c.textAlign = 'center'; c.textBaseline = 'middle';
      ['SJG TRAINING MOTOR', '3 ph   50 Hz', 'Wound rotor', 'Illustrative model'].forEach(function (t, i) { c.font = (i ? '600 34px' : '700 36px') + ' "Helvetica Neue",Arial,sans-serif'; c.fillText(t, w / 2, 50 + i * 52); });
    }), true);
  }

  /* ---------- the rig ---------- */
  window.createStator = function (host, id) {
    // Null tells the lab to use its own labelled Canvas view.
    if (!T || !host) return null;
    var field = id !== 'mch-03', lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* stage and overlay */
    var FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif', css = document.createElement('style');
    css.textContent = '.st-stage{position:absolute;inset:0;overflow:hidden}.st-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}' +
      '.st-lab,.st-tag{position:absolute;left:0;top:0;white-space:nowrap;padding:3px 8px;border-radius:5px;font:600 12px/1.35 ' + FONT + ';will-change:transform}' +
      // One fixed width, so changing numbers never move the box.
      '.st-note{position:absolute;box-sizing:border-box;border-radius:7px;left:10px;top:8px;width:min(430px,calc(100% - 20px));padding:6px 10px;font:500 12.5px/1.35 ' + FONT + ';font-variant-numeric:tabular-nums}' +
      '.st-note>*{display:block;font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:1.35em}.st-note b{font-weight:700}.st-note i{opacity:.86}' +
      '.st-small .st-lab,.st-small .st-tag{font-size:11px;padding:2px 6px}.st-small .st-note{left:6px;top:6px;width:calc(100% - 12px);padding:4px 8px;font-size:11.5px;line-height:1.3}' +
      '.st-dark{color:#f1e9e2}.st-light{color:#1b2126}.st-dark svg.st-lines{color:#d99a6c}.st-light svg.st-lines{color:#3a444c}' +
      '.st-dark :is(.st-lab,.st-tag,.st-note){background:rgba(14,18,22,.88);box-shadow:inset 0 0 0 1px rgba(214,140,88,.42)}.st-light :is(.st-lab,.st-tag,.st-note){background:rgba(255,255,255,.93);box-shadow:inset 0 0 0 1px rgba(30,40,48,.24)}' +
      '.st-sjg{color:#f5f4f0}.st-sjg :is(.st-lab,.st-tag,.st-note){background:rgba(28,28,28,.92);box-shadow:inset 0 0 0 1px rgba(213,182,118,.6)}.st-sjg svg.st-lines{color:#d5b676}' +
      '.st-dark .st-good b{color:#93e2b4}.st-dark .st-bad b{color:#ffb4a4}.st-light .st-good b{color:#1c6b3c}.st-light .st-bad b{color:#9c1f0c}.st-dark .st-tag{color:#8ee9ec}.st-light .st-tag{color:#045b61}' +
      '.st-dark .st-tag.st-bank{color:#ffc592}.st-light .st-tag.st-bank{color:#8a3c08}' +
      // Style 1 backdrop, the same light pool and wall panels as the template stage.
      '.st-sjg::before{content:"";position:absolute;inset:0;pointer-events:none;background:conic-gradient(from 140deg at 50% -14%,transparent 0,rgba(190,232,226,.13) 13deg,transparent 25deg,transparent 29deg,rgba(190,232,226,.17) 40deg,transparent 51deg,transparent 55deg,rgba(190,232,226,.13) 67deg,transparent 80deg),repeating-linear-gradient(90deg,rgba(0,20,22,.16) 0,rgba(0,20,22,0) 1.2%,rgba(245,244,240,.02) 11.8%,rgba(0,20,22,.16) 12.5%);-webkit-mask-image:linear-gradient(#000 40%,transparent 78%);mask-image:linear-gradient(#000 40%,transparent 78%)}';
    var stage = document.createElement('div'); stage.className = 'st-stage';
    var el = renderer.domElement; el.setAttribute('role', 'img');
    el.setAttribute('aria-label', field ? 'Interactive 3D stator with windings U, V and W and their magnetic field arrows' : 'Interactive 3D wound-rotor motor with slip rings, brushes and a stepped resistor bank');
    function div(name, parent) { var o = document.createElement('div'); o.className = name; parent.appendChild(o); return o; }
    host.appendChild(css); host.appendChild(stage); stage.appendChild(el);
    var layer = div('st-layer', stage); layer.setAttribute('aria-hidden', 'true'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    var NS = 'http://www.w3.org/2000/svg';
    function shape(tag, attrs, parent) { var o = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { o.setAttribute(k, attrs[k]); }); parent.appendChild(o); return o; }
    var svg = shape('svg', { 'class': 'st-lines' }, layer); svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible';
    var note = div('st-note', layer), tag = div('st-tag' + (field ? '' : ' st-bank'), layer), noteText = '', lines = ['b', 'span', 'i'].map(function (n) { var o = document.createElement(n); note.appendChild(o); return o; });
    function say(kind, words) { // always three lines, so the box keeps its height
      var key = kind + '|' + words.join('|'); if (key === noteText) return; noteText = key;
      note.className = 'st-note' + (kind ? ' st-' + kind : ''); lines.forEach(function (o, i) { if (o.textContent !== words[i]) o.textContent = words[i]; });
    }

    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    // EM-04 opens nearly face on, so clockwise reads as clockwise. MCH-03 opens beside the slip rings.
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 90), HOME = (field ? new T.Vector3(-1, 0.28, 0.46) : new T.Vector3(0.3, 0.42, 1)).normalize(), AXIS = new T.Vector3(0, 1, 0);
    var controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.66;
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* materials */
    var tx = textures(), all = []; if (!field) tx.plate = plateTexture();
    function mat(o, physical) { o.vertexColors = o.vertexColors !== false; var m = physical ? new T.MeshPhysicalMaterial(o) : new T.MeshStandardMaterial(o); all.push(m); return m; }
    function basic(o) { o.toneMapped = false; var m = new T.MeshBasicMaterial(o); all.push(m); return m; }
    var COPPER = { color: '#c9713f', metalness: 1, roughness: 0.2, clearcoat: 0.85, clearcoatRoughness: 0.12 };
    function copper(extra) { return mat(Object.assign({}, COPPER, extra), true); }
    var M = {
      cast: mat({ color: '#9a9fa4', metalness: 0.86, roughness: 0.46, bumpMap: tx.cast, bumpScale: 0.55 }),
      cut: mat({ color: '#d3d6d8', metalness: 0.9, roughness: 0.3, bumpMap: tx.cast, bumpScale: 0.2 }),
      steel: mat({ color: '#d6d9dc', metalness: 1, roughness: 0.27, bumpMap: tx.turned, bumpScale: 0.35 }),
      core: mat({ color: '#aeb4ba', metalness: 0.82, roughness: 0.42, map: tx.plates }),
      copper: copper({}),
      brass: mat({ color: '#d2a95a', metalness: 1, roughness: 0.24 }),
      dark: mat({ color: '#2b3034', metalness: 0.15, roughness: 0.55 }),
      stand: mat({ color: '#4a5056', metalness: 0.7, roughness: 0.5 }),
      lead: mat({ color: '#7d858c', metalness: 0.05, roughness: 0.5 }),
      paint: mat({ color: '#ff960a', metalness: 0.1, roughness: 0.34, emissive: '#ff8a00', emissiveIntensity: 0.22 })
    };
    M.blob = basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false });
    M.floor = new T.ShadowMaterial({ opacity: 0.4, depthWrite: false }); all.push(M.floor);

    /* groups that move apart. ground never moves */
    var G = {}; (field ? ['ground', 'base', 'signs', 'coil0', 'coil1', 'coil2'] : ['ground', 'frame', 'frameCover', 'stator', 'statorCover', 'de', 'deCover', 'nde', 'ndeCover', 'rotor', 'bank']).forEach(function (n) { G[n] = new T.Group(); G[n].name = n; scene.add(G[n]); });
    function group(name, parent) { var g = new T.Group(); g.name = name; parent.add(g); return g; }
    function add(parent, list, material, cast) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : list, material); m.castShadow = cast !== false; m.receiveShadow = true; parent.add(m); return m; }
    function sign(parent, geometry, material, order) { var m = add(parent, geometry, material, false); m.receiveShadow = false; if (order) m.renderOrder = order; return m; }
    function ground(w, d, x) {
      var blob = new T.Mesh(new T.PlaneGeometry(w, d), M.blob); blob.rotation.x = -Math.PI / 2; blob.position.set(x, FLOOR + 0.002, 0); blob.renderOrder = -2; G.ground.add(blob);
      var floor = new T.Mesh(new T.PlaneGeometry(40, 40), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; floor.renderOrder = -3; G.ground.add(floor);
    }

    /* ---------- EM-04 parts ---------- */
    var coils = [], supplyLeads = [], extras = null, comps = [], total = null, ghosts = [], pulse = null, locus = null, axisLine = null, UNIT = 0.86 / 1.5, FACE = -0.98;
    // An arrow from the shaft line outwards. Drawn after the steel with no depth test, so it never disappears. A dark edge keeps the white one visible.
    function makeArrow(name, parent, w, order, fill, edge) {
      var g = group(name, parent), a = { group: g, w: w, len: 0 };
      function pair(r, grow, m, o) {
        var stem = cyl(r, r, 1, 16), head = cyl(w * 2.2 + grow, 0, w * 4.8 + grow * 2.6, 24); stem.translate(0, 0.5, 0); head.translate(0, -w * 2.4, 0); // tip near the origin
        return [sign(g, stem, m, o), sign(g, head, m, o)];
      }
      a.edge = pair(w + 0.016, 0.02, edge, order); a.fill = pair(w, 0, fill, order + 0.5); return a;
    }
    function setArrow(a, len, bearing) {
      var h = a.w * 4.8, k = Math.min(1, len * 0.62 / h), show = len > 1e-3; a.len = len; a.group.visible = show; if (!show) return;
      a.group.rotation.x = bearing * RAD; var stem = len - h * k * 0.9, thick = 0.55 + 0.45 * k;
      [a.edge, a.fill].forEach(function (p, i) { p[0].scale.set(thick, stem, thick); p[1].scale.setScalar(k); p[1].position.y = len + (i ? 0 : 0.026 * k); });
    }
    function over(colour, opacity) { return basic({ color: colour, transparent: true, opacity: opacity === undefined ? 1 : opacity, depthTest: false, depthWrite: false }); }
    function letterQuad(cell, centre, right, upward, size) { // one round badge from the letters picture
      var b = new Builder(), n = new T.Vector3().crossVectors(new T.Vector3().fromArray(right), new T.Vector3().fromArray(upward)).toArray(), u0 = (cell % 4) / 4, v0 = cell < 4 ? 0.5 : 0;
      function at(h, v) { return [0, 1, 2].map(function (i) { return centre[i] + (right[i] * h + upward[i] * v) * size; }); }
      var P = at(-1, -1), Q = at(1, -1), R = at(1, 1), S = at(-1, 1), t = [[u0, v0], [u0 + 0.25, v0], [u0 + 0.25, v0 + 0.5], [u0, v0 + 0.5]];
      b.tri(P, Q, R, n, n, n, t[0], t[1], t[2]); b.tri(P, R, S, n, n, n, t[0], t[2], t[3]); return tint(b.done());
    }
    function buildField() {
      M.letters = basic({ map: tx.letters, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      M.total = over('#35d6dc'); M.ghost = [over('#35d6dc', 0.26), over('#35d6dc', 0.12)]; M.edge = over('#0b2a33'); M.locus = over('#35d6dc', 0.7);
      M.flux = basic({ color: '#35d6dc', transparent: true, opacity: 0.5, depthWrite: false });
      M.dart = basic({ color: '#fff3d6' }); M.dartEdge = basic({ color: '#16212a' });
      M.supply = SUPPLY.map(function (p) { return mat({ color: p[1], metalness: 0.05, roughness: 0.38 }); });
      M.compFill = SUPPLY.map(function (p) { return over(p[1]); }); M.compEdge = SUPPLY.map(function (p) { return over(p[2]); });

      /* laminated ring with six poles */
      var steel = [sweep(rect(-DEEP, DEEP, YOKE, RIM, 0.012), 0, 360, 144, 'skin', true)];
      for (var q = 0; q < 6; q++) {
        var a = up(q * 60); steel.push(sweep(rect(-DEEP, DEEP, 1.02, YOKE + 0.02), a - 9, a + 9, 5, 'all', true), sweep(rect(-DEEP, DEEP, 0.93, 1.06, 0.014), a - 22, a + 22, 14, 'all', true));
      }
      add(G.base, steel, M.core).name = 'steel';
      var bolts = [];
      for (q = 0; q < 6; q++) [-1, 1].forEach(function (e) { var b = alongX(bolt(0.05)); if (e > 0) b.rotateY(Math.PI); var p = polar(e * DEEP, 1.76, up(q * 60 + 30)); b.translate(p[0], p[1], p[2]); bolts.push(b); });
      add(G.base, bolts, M.steel);

      /* cradle and terminal board */
      var st = []; [-0.34, 0.34].forEach(function (x) { var leg = box(0.2, 0.56, 1.7, 0.03, 3); leg.translate(x, FLOOR + 0.36, 0); st.push(sweep(rect(x - 0.1, x + 0.1, RIM + 0.004, RIM + 0.12, 0.01), 236, 304, 20, 'all'), leg); });
      var bed = box(3.05, 0.12, 2.9, 0.04, 3); bed.translate(-0.72, FLOOR + 0.06, 0); st.push(bed); add(G.base, st, M.stand);
      var TILT = 38 * RAD, C = [-1.62, -2.0, 0], along = [Math.cos(TILT), Math.sin(TILT), 0], out = [-Math.sin(TILT), Math.cos(TILT), 0];
      function on(u, h, z) { return [C[0] + along[0] * u + out[0] * h, C[1] + along[1] * u + out[1] * h, z]; }
      var board = box(1.24, 0.1, 2.3, 0.03, 3); board.rotateZ(TILT); board.translate(C[0], C[1], 0); add(G.base, board, M.dark);
      var studs = [], badges = [], POST = [-0.74, 0, 0.74];
      POST.forEach(function (z, n) {
        [-0.22, 0.27].forEach(function (u, row) {
          var s = bolt(0.062), foot = cyl(0.11, 0.11, 0.05, 28), p = on(u, 0.05, z); [s, foot].forEach(function (g, i) { g.translate(0, i ? 0.02 : 0.045, 0); g.rotateZ(TILT); g.translate(p[0], p[1], p[2]); studs.push(tint(g)); });
          badges.push(letterQuad(row ? n : n + 3, on(row ? 0.47 : -0.44, 0.053, z), [0, 0, 1], along, 0.135));
        });
      });
      add(G.base, studs, M.brass);
      AT.forEach(function (b, n) { [0, 180].forEach(function (side) { var p = polar(-DEEP - 0.004, 1.765, up(b + side)); badges.push(letterQuad(n, p, [0, 0, 1], [0, 1, 0], 0.13)); }); });
      sign(G.base, badges, M.letters, 3).name = 'badges';
      // Supply leads for both orders. When L2 and L3 change places, L3 bridges over L2.
      ['normal', 'swapped'].forEach(function (way, w) {
        var g = group(way, G.base), feed = w ? [0, 2, 1] : [0, 1, 2];
        feed.forEach(function (k, n) { var high = w && k === 2 ? 0.42 : 0.17; add(g, wire(bend([on(-0.22, 0.13, POST[k]), on(-0.16, high, POST[k] * 0.94 + POST[n] * 0.06), on(0.21, high, POST[k] * 0.06 + POST[n] * 0.94), on(0.27, 0.13, POST[n])], 0.16), 0.038, 10, false), M.supply[k]).name = way + SUPPLY[k][0]; });
        supplyLeads.push(g);
      });

      /* windings. Fixed in place. The supply colour is set as the leads change, the letter never is */
      var turns = merge(poleCoil(lite)), former = merge([1.095, 1.5].map(function (y) { var g = box(2 * DEEP + 0.38, 0.03, 0.9, 0.012); g.translate(0, y, 0); return g; }));
      var dart = merge([(function () { var g = box(0.02, 0.055, 0.3, 0.008); g.translate(0, 0, -0.09); return g; })(), (function () { var g = cyl(0.11, 0, 0.2, 24); g.rotateX(Math.PI / 2); g.scale(0.12, 1, 1); g.translate(0, 0, 0.13); return g; })()]);
      AT.forEach(function (b, n) {
        var m = mat({ color: '#ffffff', metalness: 0.62, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15, emissive: '#ffffff', emissiveIntensity: 0 }, true), c = { material: m, darts: [] };
        [0, 180].forEach(function (side) {
          add(G['coil' + n], place(turns.clone(), 0, 0, up(b + side)), m).name = WINDINGS[n] + (side ? 'far' : 'near'); add(G['coil' + n], place(former.clone(), 0, 0, up(b + side)), M.dark);
          [-1, 1].forEach(function (end) { // current across the end turns. Both coils of a winding push the field the same way
            var holder = group('dart' + n, G['coil' + n]), p = polar(end * (DEEP + 0.2), 1.29, up(b + side)); holder.position.fromArray(p); holder.rotation.x = (b + side) * RAD;
            var back = sign(holder, dart.clone(), M.dartEdge), front = sign(holder, dart.clone(), M.dart); back.scale.set(1, 1.5, 1.22); front.position.x = end * 0.012;
            c.darts.push({ holder: holder, way: (side ? -1 : 1) * -end });
          });
        });
        coils.push(c);
      });
      turns.dispose(); former.dispose(); dart.dispose();

      /* tails from the board, links to the far coil of each winding and the star point, all fixed */
      extras = group('tails', G.base); var X = -DEEP - 0.07, tails = [], end = DEEP + 0.07;
      function tail(n, x, b0, b1, b2) { var p = on(0.27, 0.13, POST[n]); tails.push(wire(bend([p, [x - 0.2, p[1] + 0.12, p[2]]].concat([polar(x, 1.92, up(b0))]), 0.12).concat(arc(x, 1.92, b0, b1).slice(1), [polar(x, 1.8, up(b2)), polar(-DEEP - 0.16, 1.5, up(b2))]), 0.028, 8, false)); }
      tail(0, X, 203, 344, 349); tail(1, X, 180, 136, 131); tail(2, X - 0.13, 157, 224, 229);
      AT.forEach(function (b, n) { var x = end + n * 0.065; tails.push(wire([polar(DEEP + 0.16, 1.5, up(b + 11))].concat(arc(x, 1.9, b + 16, b + 164), [polar(DEEP + 0.16, 1.5, up(b + 169))]), 0.026, 8, false)); });
      tails.push(wire([polar(DEEP + 0.16, 1.5, up(71))].concat(arc(end, 1.68, 76, 284), [polar(DEEP + 0.16, 1.5, up(289))]), 0.026, 8, false), wire([polar(end, 1.68, up(191)), polar(DEEP + 0.16, 1.5, up(191))], 0.026, 8, false));
      add(extras, tails, M.lead);

      /* field signs */
      locus = group('locus', G.signs); var dash = [], i;
      for (i = 0; i < 36; i++) dash.push(wire(arc(FACE, 0.86, i * 10, i * 10 + 5), 0.0075, 5, false, true)); sign(locus, dash, M.locus, 20);
      M.ghost.forEach(function (m, k) { ghosts.push(makeArrow('ghost' + k, G.signs, 0.042, 21, m, m)); ghosts[k].edge.forEach(function (o) { o.visible = false; }); });
      total = makeArrow('total', G.signs, 0.062, 22, M.total, M.edge);
      ghosts.concat(total).forEach(function (o) { o.group.position.x = FACE; });
      AT.forEach(function (b, n) {
        var holder = G['coil' + n], a = makeArrow('field' + WINDINGS[n], holder, 0.034, 24 + n, over('#ffffff'), over('#000000')); a.group.position.x = FACE - 0.03; comps.push(a);
        var ax = []; for (var k = -8; k < 8; k++) { var g = cyl(0.007, 0.007, 0.06, 6); g.translate(0, (k + 0.5) * 0.107, 0); ax.push(g); }
        a.axis = sign(holder, ax, M.locus, 20); a.axis.rotation.x = b * RAD; a.axis.position.x = FACE;
      });
      G.hub = sign(G.signs, new T.SphereGeometry(0.045, 18, 12), M.edge, 30); G.hub.position.x = FACE;
      // Field lines straight across the bore. They turn with the total, or pulse with one winding.
      pulse = group('fluxLines', G.base); var flux = [];
      [-0.66, -0.33, 0, 0.33, 0.66].forEach(function (z) {
        var y = Math.sqrt(0.9 * 0.9 - z * z) - 0.03, l = cyl(0.011, 0.011, 2 * y, 8), h = cyl(0.045, 0, 0.13, 14); l.translate(0, 0, z); h.translate(0, y - 0.35, z); flux.push(l, h);
      });
      sign(pulse, flux, M.flux, 6).position.x = -0.12;
      ground(5.2, 5, -0.7);
    }

    /* ---------- MCH-03 parts ---------- */
    var spin = null, contacts = [], sections = [], leadSets = {}, bankFoot = null;
    var EARS = [22, 67, 112, 157, 202, 247, 292, 337];
    function segs(range) { return Math.round((range[1] - range[0]) / 3); }
    function lift(a, range, margin) { var u = a < range[0] ? a + 360 : a; return u >= range[0] + margin && u <= range[1] - margin; }
    function shell(range, cover) {
      var cast = [], cut = [], n = segs(range), body = rect(-1.42, 1.42, CORE + 0.03, SHELL, 0.03);
      cast.push(sweep(body, range[0], range[1], n, 'skin')); (cover ? cast : cut).push(sweep(body, range[0], range[1], n, 'caps'));
      for (var a = 3; a < 362; a += 7.25) {
        if (!lift(a, range, 3) || (a > 236 && a < 304)) continue; // clear of the feet
        if (Math.abs(a - 90) < 17) cast.push(place(box(0.62, 0.2, 0.055, 0.025), 0.91, SHELL + 0.055, a), place(box(0.3, 0.2, 0.055, 0.025), -1.07, SHELL + 0.055, a)); // clear of the terminal box
        else if (Math.abs(a - 162) < 12) cast.push(place(box(0.55, 0.2, 0.055, 0.025), 0.945, SHELL + 0.055, a), place(box(0.55, 0.2, 0.055, 0.025), -0.945, SHELL + 0.055, a)); // clear of the nameplate
        else cast.push(place(box(2.44, 0.2, 0.055, 0.025), 0, SHELL + 0.055, a));
      }
      [-1.38, 1.38].forEach(function (x) { // machined spigot bands
        var pr = rect(x - 0.075, x + 0.075, CORE + 0.05, SHELL + 0.13, 0.025);
        cast.push(tint(sweep(pr, range[0], range[1], n, 'skin'), '#d9dcde')); (cover ? cast : cut).push(sweep(pr, range[0], range[1], n, 'caps'));
      });
      return { cast: cast, cut: cut };
    }
    // Closed end shield with a bolted rim. dir -1 is the drive end.
    function shield(dir, range, cover) {
      var cast = [], cut = [], steel = [], n = segs(range);
      function ring(list) { var pr = list.map(function (p) { return [dir * p[0], p[1]]; }); cast.push(sweep(pr, range[0], range[1], n, 'skin')); (cover ? cast : cut).push(sweep(pr, range[0], range[1], n, 'caps')); }
      ring(rect(1.465, 1.64, CORE + 0.04, SHELL + 0.12, 0.035));
      ring([[1.56, 1.84], [1.56, 1.6], [1.6, 0.88], [1.74, 0.88], [1.78, 1.02], [1.7, 1.62], [1.64, 1.84]]);
      EARS.forEach(function (e) {
        if (!lift(e, range, 4)) return;
        var ear = alongX(cyl(0.155, 0.145, 0.2, 28)), p = polar(dir * 1.555, SHELL + 0.12, e); ear.translate(p[0], p[1], p[2]); cast.push(ear);
        var b = bolt(0.068); alongX(b); if (dir > 0) b.rotateY(Math.PI); p = polar(dir * 1.655, SHELL + 0.12, e); b.translate(p[0], p[1], p[2]); steel.push(b);
      });
      for (var i = 0; i < 12; i++) if (lift(i * 30 + 7, range, 5)) cast.push(place(box(0.1, 0.62, 0.055, 0.02), dir * 1.755, 1.33, i * 30 + 7));
      return { cast: cast, cut: cut, steel: steel };
    }
    function bearing(dir) {
      var x = dir * 1.72, cast = [lathe(rect(x - 0.16, x + 0.16, 0.76, 0.93, 0.035), 72), tint(lathe(rect(x - 0.19, x + 0.19, 0.74, 0.83, 0.03), 72), '#dfe2e4')];
      var st = [lathe(rect(x - 0.13, x + 0.13, 0.655, 0.75, 0.02), 72), tint(lathe(rect(x - 0.05, x + 0.05, 0.56, 0.61, 0.01), 48), '#6d5a35')];
      for (var q = 0; q < 13; q++) { var ball = new T.SphereGeometry(0.078, 16, 12), p = polar(x + dir * 0.03, 0.585, q * 360 / 13); ball.translate(p[0], p[1], p[2]); st.push(ball); }
      return { cast: cast, steel: st };
    }
    function buildWound() {
      M.plate = mat({ color: '#ffffff', map: tx.plate, vertexColors: false, metalness: 0.55, roughness: 0.36 });
      M.under = basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      M.windings = copper({ emissive: '#ff9a1f', emissiveIntensity: 0 }); M.rotorCopper = copper({ emissive: '#ff5a12', emissiveIntensity: 0 });
      M.shut = mat({ color: '#2f9a5c', metalness: 0.35, roughness: 0.3, emissive: '#27b566', emissiveIntensity: 0.35 }); M.open = mat({ color: '#9aa2a8', metalness: 0.85, roughness: 0.34 });
      M.tube = mat({ color: '#d9d4c8', metalness: 0, roughness: 0.7 });
      M.sections = [0, 1, 2].map(function () { return mat({ color: '#a5683f', metalness: 0.9, roughness: 0.36, emissive: '#ff4a08', emissiveIntensity: 0 }); });
      var fixed = outside(OPEN.shell), f = shell(fixed), steel = [], q;
      /* feet and base plate */
      [-0.92, 0.92].forEach(function (x) {
        [-1, 1].forEach(function (z) {
          var s = new T.Shape(); s.moveTo(0.42, -1.72); s.lineTo(1.0, -1.42); s.lineTo(1.3, -1.52); s.quadraticCurveTo(1.32, -1.95, 1.62, FLOOR + 0.34); s.lineTo(1.62, FLOOR + 0.16); s.lineTo(0.72, FLOOR + 0.16); s.quadraticCurveTo(0.7, -2.05, 0.42, -1.95); s.closePath();
          var g = new T.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 10 });
          g = T.BufferGeometryUtils.toCreasedNormals(g, 0.7); g.translate(0, 0, -0.2); g.rotateY(-Math.PI / 2); if (z < 0) g.rotateY(Math.PI); g.translate(x, 0, 0); f.cast.push(g);
          var pad = box(0.86, 0.15, 0.72, 0.045, 3); pad.translate(x * 1.32, FLOOR + 0.235, z * 1.54); f.cast.push(pad);
          var b = bolt(0.115); b.translate(x * 1.45, FLOOR + 0.31, z * 1.66); steel.push(b);
        });
        var web = box(0.3, 0.14, 2.6, 0.03); web.translate(x, FLOOR + 0.26, 0); f.cast.push(web);
      });
      var base = box(3.4, 0.19, 3.94, 0.05, 3); base.translate(0, FLOOR + 0.1, 0); f.cast.push(base);
      /* terminal box for the stator supply */
      var neck = box(1.0, 0.24, 0.86, 0.05, 3), body = box(1.24, 0.42, 1.06, 0.07, 4), lid = box(1.32, 0.09, 1.14, 0.04, 3);
      neck.translate(-0.16, 2.0, 0); body.translate(-0.16, 2.27, 0); lid.translate(-0.16, 2.53, 0); f.cast.push(neck, body, tint(lid, '#d9dcde'));
      [-1, 1].forEach(function (x) { [-1, 1].forEach(function (z) { var b = bolt(0.042); b.translate(-0.16 + x * 0.57, 2.575, z * 0.48); steel.push(b); }); });
      var nut = flat(cyl(0.17, 0.17, 0.12, 6)), gland = cyl(0.12, 0.14, 0.22, 24); nut.rotateX(Math.PI / 2); nut.translate(-0.16, 2.26, 0.58); gland.rotateX(Math.PI / 2); gland.translate(-0.16, 2.26, 0.72); steel.push(nut, gland);
      add(G.frame, f.cast, M.cast); add(G.frame, f.cut, M.cut); add(G.frame, steel, M.steel);
      var fc = shell(OPEN.shell, true); fc.cast.push(place(box(1.16, 0.12, 0.66, 0.03), 0, SHELL + 0.05, 162)); add(G.frameCover, fc.cast, M.cast);
      var face = new T.PlaneGeometry(1.06, 0.54); face.rotateX(-Math.PI / 2); add(G.frameCover, place(face, 0, SHELL + 0.115, 162), M.plate, false).name = 'nameplate';
      [[-1, 'de'], [1, 'nde']].forEach(function (e) {
        var a = shield(e[0], fixed), b = bearing(e[0]), c = shield(e[0], OPEN.shell, true), g = G[e[1]], cover = G[e[1] + 'Cover'];
        add(g, a.cast.concat(b.cast), M.cast); add(g, a.steel.concat(b.steel), M.steel); add(g, a.cut, M.cut); add(cover, c.cast, M.cast); add(cover, c.steel, M.steel);
      });

      /* turning parts: shaft, coupling, iron, coils and slip rings */
      spin = group('spin', G.rotor); var c = 0.025;
      var shaft = [[-3.3, 0], [-3.3, 0.27], [-3.26, 0.31], [-2.42, 0.31], [-2.4, 0.36], [-2.4 + c, 0.385], [-1.98, 0.385], [-1.95, 0.42], [-1.5, 0.42], [-1.5, 0.5], [-1.5 + c, 0.53], [-1.26, 0.53], [-1.24, 0.51], [-1.24, 0.44], [1.24, 0.44], [1.24, 0.5], [1.27, 0.53], [1.5, 0.53], [1.5, 0.42], [1.95, 0.42], [2.0, 0.34], [3.42, 0.34], [3.46, 0.3], [3.46, 0]];
      var sh = [lathe(shaft, 96), tint(lathe(rect(-3.04, -2.86, 0.3, 0.64, 0.03), 72), '#8f959a'), tint(lathe(rect(-2.88, -2.56, 0.3, 0.44, 0.03), 72), '#8f959a')];
      [-1.72, 1.72].forEach(function (x) { sh.push(lathe(rect(x - 0.13, x + 0.13, 0.42, 0.515, 0.02), 72)); });
      for (q = 0; q < 12; q++) { var b2 = alongX(bolt(0.036)); b2.translate(-3.04, 0, 0); sh.push(place(b2, 0, 0.53, q * 30)); }
      add(spin, sh, M.steel).name = 'shaft';
      var iron = [lathe(rect(-HALF, HALF, 0.43, 0.985, 0.006), 96)], uv = iron[0].attributes.uv, po = iron[0].attributes.position; for (q = 0; q < uv.count; q++) uv.setY(q, po.getX(q));
      for (q = 0; q < RSLOTS; q++) { var t = up((q + 0.5) * 360 / RSLOTS); iron.push(sweep(rect(-HALF, HALF, 0.98, 1.128), t - 2.15, t + 2.15, 2, 'all', true)); }
      add(spin, iron, M.core).name = 'rotorCore';
      var dark = [lathe(rect(2.06, 3.34, 0.33, 0.425, 0.01), 64)]; [2.19, 2.53, 2.87, 3.21].forEach(function (x) { dark.push(lathe(rect(x - 0.03, x + 0.03, 0.42, 0.56, 0.012), 72)); });
      [-1, 1].forEach(function (e) { dark.push(lathe(rect(Math.min(e * 0.84, e * 1.2), Math.max(e * 0.84, e * 1.2), 0.62, 0.97, 0.02), 72), tint(lathe(rect(e * 1.07 - 0.05, e * 1.07 + 0.05, 1.114, 1.135, 0.005), 96), '#c8b48c')); });
      add(spin, dark, M.dark);
      add(spin, RINGS.map(function (x) { return lathe(rect(x - 0.105, x + 0.105, 0.42, RING, 0.012), 96); }), M.brass).name = 'slipRings';
      // Three winding ends run into the hollow shaft, one for each ring.
      add(spin, [0, 120, 240].map(function (b) { return wire(bend([polar(1.17, 1.0, up(b)), polar(1.32, 0.9, up(b)), polar(1.38, 0.5, up(b))], 0.1), 0.034, 8, false); }), M.lead).name = 'rotorTails';
      // Orange paint on one tooth, the coupling and each ring, so turning is easy to see.
      var mark = [sweep(rect(-HALF, HALF, 1.126, 1.136), up(5) - 2.1, up(5) + 2.1, 3, 'all'), sweep(rect(-3.045, -2.855, 0.6, 0.647), up(5) - 7, up(5) + 7, 4, 'all')];
      RINGS.forEach(function (x) { mark.push(sweep(rect(x - 0.08, x + 0.08, RING - 0.01, RING + 0.003), up(5) - 7, up(5) + 7, 6, 'all')); }); add(spin, mark, M.paint).name = 'paint';

      /* brush gear, held by the fixed end shield. Carbon sits on the ring, the ring slides under it */
      var rods = [-1, 1].map(function (z) { var g = alongX(cyl(0.032, 0.032, 1.72, 14)); g.translate(2.52, 0.96, z * 0.19); return g; }), holders = [], carbon = [];
      RINGS.forEach(function (x) {
        var h = box(0.2, 0.32, 0.44, 0.025, 3), clip = box(0.1, 0.05, 0.3, 0.02), post = cyl(0.045, 0.045, 0.08, 16), b = box(0.13, 0.28, 0.17, 0.008); h.translate(x, 0.9, 0); clip.translate(x, 1.08, 0); post.translate(x, 1.12, 0); b.translate(x, RING + 0.14, 0); holders.push(h, clip, post); carbon.push(tint(b, '#8b9298'));
      });
      add(G.nde, rods, M.stand); add(G.nde, holders, M.brass).name = 'holders'; add(G.nde, carbon, M.dark).name = 'brushes';

      buildBank();
      var under = new T.Mesh(new T.PlaneGeometry(4.3, 4.5), M.under); under.rotation.x = -Math.PI / 2; under.position.y = FLOOR + 0.2; G.frame.add(under);
      ground(7.4, 7, 0.2);
    }

    /* three resistor legs in the lesson's 1 : 1 : 2 sections, the largest nearest the star point */
    var TAPS = [0.62, 0.02, -0.58, -1.78], LEGS = [-0.8, 0, 0.8], REST = 0.27;
    function buildBank() {
      var B = G.bank, dark = [], frame = [], metal = [], tubes = [], coil = [[], [], []];
      var back = box(2.5, 3.0, 0.07, 0.03, 3); back.translate(0, -0.6, -0.24); dark.push(back);
      [-1.29, 1.29].forEach(function (x) { var up1 = box(0.1, 3.62, 0.16, 0.025, 3), foot = box(0.2, 0.09, 1.1, 0.03, 3); up1.translate(x, -0.65, -0.24); foot.translate(x, FLOOR + 0.045, -0.05); frame.push(up1, foot); });
      [1.1, -2.2].forEach(function (y) { var bar = box(2.68, 0.09, 0.14, 0.025, 3); bar.translate(0, y, -0.24); frame.push(bar); });
      LEGS.forEach(function (x) {
        var top = wire([[x, 1.0, 0], [x, TAPS[0], 0]], 0.03, 10, false), post = cyl(0.075, 0.075, 0.12, 20); post.translate(x, 0.98, 0); metal.push(top, post);
        TAPS.forEach(function (y, n) { var pad = cyl(0.062, 0.062, n < 3 ? 0.42 : 0.14, 20), g = cyl(0.03, 0.03, 0.14, 10); pad.rotateX(Math.PI / 2); pad.translate(x, y, n < 3 ? 0.12 : 0); g.translate(x, y, 0); metal.push(pad, g); });
        for (var n = 0; n < 3; n++) {
          var a = TAPS[n] - 0.08, b = TAPS[n + 1] + 0.08, len = a - b, turns = Math.round(len / 0.072), pts = [], k, steps = lite ? 8 : 12, core = cyl(0.115, 0.115, len, 24); core.translate(x, (a + b) / 2, 0); tubes.push(core);
          for (k = 0; k <= turns * steps; k++) { var w = TAU * k / steps; pts.push([x + 0.13 * Math.cos(w), a - 0.03 - (len - 0.06) * k / (turns * steps), 0.13 * Math.sin(w)]); }
          coil[n].push(wire(pts, 0.021, 5, false));
        }
      });
      var star = box(1.86, 0.1, 0.05, 0.015); star.translate(0, TAPS[3], 0.09); metal.push(star);
      add(B, dark, M.dark); add(B, frame, M.stand); add(B, metal, M.copper).name = 'taps'; add(B, tubes, M.tube);
      coil.forEach(function (list, n) { sections.push(add(B, list, M.sections[n])); sections[n].name = 'section' + n; });
      // One moving bar on each row. Shut, it joins all three legs. Open, it stands clear of them.
      for (var n = 0; n < 3; n++) {
        var g = group('contact' + n, B), bar = box(1.86, 0.12, 0.05, 0.015), tips = LEGS.map(function (x) { var t = cyl(0.055, 0.055, 0.03, 18); t.rotateX(Math.PI / 2); t.translate(x, 0, -0.035); return t; }), grip = cyl(0.03, 0.03, 0.1, 12); grip.rotateX(Math.PI / 2); grip.translate(0, 0, 0.07);
        g.position.set(0, TAPS[n], 0.38); contacts.push({ group: g, mesh: add(g, [bar, grip].concat(tips), M.open), gap: -1 });
      }
      bankFoot = new T.Vector3(0, -2.36, 0);
    }
    // The bank stands beside the motor. On a narrow screen it comes round to the front, so both stay large enough to read.
    var BANK = { wide: { at: [5.25, 0, 0.3], size: 1 }, front: { at: [3.7, FLOOR * 0.2, 2.8], size: 0.8 } }, bankPlace = '';
    function bankAt(name) {
      if (field || bankPlace === name) return; bankPlace = name;
      var b = BANK[name]; G.bank.position.fromArray(b.at); G.bank.scale.setScalar(b.size); G.bank.updateMatrixWorld(true);
      if (!leadSets[name]) {
        leadSets[name] = group('leads-' + name, scene);
        add(leadSets[name], RINGS.map(function (x, i) {
          var leg = LEGS[name === 'wide' ? 2 - i : i], top = [b.at[0] + leg * b.size, b.at[1] + 1.03 * b.size, b.at[2]], y = name === 'wide' ? 2.2 - i * 0.24 : 1.5; // nested, so no lead crosses another
          return wire(bend(name === 'wide' ? [[x, 1.14, 0], [x, y, 0], [top[0], y, top[2]], top] : [[x, 1.14, 0], [x, y, 0.1], [top[0], top[1] + 0.5, top[2]], top], 0.22), 0.036, 10, false);
        }), M.lead);
      }
      Object.keys(leadSets).forEach(function (k) { leadSets[k].visible = k === name; });
    }

    /* coil layouts are made on first use and kept, because they follow the pole count */
    var layouts = {}, wound = 0;
    function usePoles(p) {
      if (!slotsFor(p) || wound === p) return;
      if (!layouts[p]) {
        var w = winding(p, lite, ['#ffffff', '#f2e6dc', '#ffeedd']), L = layouts[p] = { parts: [] };
        [['fixed', 'stator', outside(OPEN.core)], ['cover', 'statorCover', OPEN.core]].forEach(function (e) {
          L.parts.push(add(G[e[1]], statorCore(e[2], slotsFor(p)), M.core), add(G[e[1]], w.packs[e[0]], M.windings, false), add(G[e[1]], [].concat.apply([], w[e[0]]), M.windings, false));
        });
        L.parts.push(add(spin, rotorCoils(p, lite), M.rotorCopper)); L.parts[L.parts.length - 1].name = 'rotorCoils';
      }
      Object.keys(layouts).forEach(function (k) { layouts[k].parts.forEach(function (m) { m.visible = Number(k) === p; }); }); wound = p;
    }

    /* lights */
    var key = new T.DirectionalLight(), fill = new T.DirectionalLight(), rimLight = new T.DirectionalLight(); // colour, strength and place come from the look
    key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.025; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = -8.5; sc.right = 8.5; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 26; scene.add(key, fill, rimLight);

    /* theme */
    var envs = {}, style = 0, small = false, sized = false;
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      var look = LOOKS[next]; style = next;
      if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure;
      stage.className = 'st-stage ' + look.css + (small ? ' st-small' : ''); stage.style.background = look.back; sized = false;
      lamp(key, look.key); lamp(fill, look.fill); lamp(rimLight, look.rim); M.cast.color.set(look.parts.cast.color);
      M.floor.opacity = look.floor; M.blob.opacity = look.blob;
      if (field) [M.total, M.locus, M.flux].concat(M.ghost).forEach(function (m) { m.color.set(look.field); }); else M.under.opacity = look.under;
    }

    /* callouts: words, group, anchor, shown on phones, when */
    function ALWAYS() { return true; } function INSIDE(v) { return v.open > 0.5 || v.explode > 0.5; } function CLOSED(v) { return v.explode < 0.02 && !v.behind; } function BANKED(v) { return !v.behind; }
    var LABELS = [], LIST = field ? [
      ['U', 'coil0', polar(-0.62, 1.5, up(-11)), 1, ALWAYS], ['V', 'coil1', polar(-0.62, 1.46, up(131)), 1, ALWAYS], ['W', 'coil2', polar(-0.62, 1.46, up(229)), 1, ALWAYS],
      ['Laminated steel, fixed', 'base', polar(-0.2, 1.95, up(42)), 0, ALWAYS], ['Supply terminals', 'base', [-1.8, -2.1, -0.95], 0, CLOSED], ['Arrow on coil: current now', 'coil1', polar(-0.82, 1.29, up(120)), 0, function (v) { return CLOSED(v) && v.arrows; }]
    ] : [
      ['Slip rings', 'rotor', polar(2.7, 0.5, 200), 1, ALWAYS], ['Brushes', 'nde', [2.36, 0.72, 0.14], 1, function (v) { return !small || v.explode < 0.5; }], ['Wound rotor', 'rotor', polar(-0.35, 1.13, 165), 1, INSIDE], ['Stator windings', 'stator', polar(-1.2, 1.72, 118), 0, INSIDE], ['Shaft, drive end', 'rotor', polar(-2.7, 0.44, 170), 0, ALWAYS],
      ['Wound-rotor motor', 'frame', polar(0.95, 2.1, 122), 0, function (v) { return !INSIDE(v); }], ['Shorting contacts', 'bank', [1.0, 0.02, 0.4], 0, BANKED], ['Star point', 'bank', [0.94, -1.78, 0.1], 0, BANKED]
    ];
    function buildLabels() {
      LABELS = LIST.map(function (l) {
        var o = div('st-lab', layer); o.textContent = l[0]; var line = shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }, svg), dot = shape('circle', { r: 2.8, fill: 'currentColor' }, svg);
        return { div: o, line: line, dot: dot, group: G[l[1]], at: new T.Vector3().fromArray(l[2]), main: l[3], when: l[4], side: 0, w: 0, h: 0, x: 0, y: 0, on: true };
      });
    }
    function rename(l, words) { if (l.div.textContent !== words) { l.div.textContent = words; l.w = 0; } }
    var tmp = new T.Vector3(), mode = { open: 0, explode: 0, behind: false, arrows: true }; // behind: the camera is past the terminal board or the resistor bank
    function onScreen(point, matrix) { tmp.copy(point).applyMatrix4(matrix).project(camera); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; }
    function layout(show) {
      if (!sized) { LABELS.forEach(function (l) { l.w = 0; }); sized = true; }
      var sides = [[], []];
      LABELS.forEach(function (l) {
        var on = show && l.when(mode) && l.group.visible && (!small || !!l.main);
        if (on !== l.on) { l.on = on; l.div.style.display = l.line.style.display = l.dot.style.display = on ? '' : 'none'; if (on) l.w = 0; }
        if (!on) return;
        if (!l.w) { l.w = l.div.offsetWidth; l.h = l.div.offsetHeight; }
        var p = onScreen(l.at, l.group.matrixWorld); l.x = p[0]; l.y = p[1];
        if (!l.side || Math.abs(l.x - W / 2) > W * 0.05) l.side = l.x < W / 2 ? -1 : 1;
        sides[l.side < 0 ? 0 : 1].push(l);
      });
      sides.forEach(function (list, id) {
        if (!list.length) return;
        list.sort(function (a, b) { return a.y - b.y; });
        var top = padTop + 6, bottom = H - padBottom - 6, gap = small ? 5 : 9, y = top, i, l, tries, hit;
        list.forEach(function (o) { o.ty = clamp(o.y - o.h / 2 + (o.y < H * 0.45 ? -H * 0.07 : H * 0.05), top, Math.max(top, bottom - o.h)); });
        function covers(l, ty) { // text never sits on the dot of any callout
          var x = id === 0 ? 10 : W - 10 - l.w;
          return LABELS.filter(function (o) { return o.on && o.x > x - 5 && o.x < x + l.w + 5 && o.y > ty - 5 && o.y < ty + l.h + 5; })[0];
        }
        for (i = 0; i < list.length; i++) { l = list[i]; tries = 0; l.ty = Math.max(l.ty, y); while (tries++ < 8 && (hit = covers(l, l.ty))) l.ty = hit.y + 6; y = l.ty + l.h + gap; }
        y = bottom;
        for (i = list.length - 1; i >= 0; i--) { l = list[i]; tries = 0; if (l.ty > y - l.h) { l.ty = y - l.h; while (tries++ < 8 && (hit = covers(l, l.ty))) l.ty = hit.y - l.h - 6; } y = l.ty - gap; }
        list.forEach(function (l) {
          var x = id === 0 ? 10 : W - 10 - l.w, cy = l.ty + l.h / 2, edge = id === 0 ? x + l.w : x, elbow = edge + (id === 0 ? 1 : -1) * 12;
          if (id === 0 ? l.x < elbow : l.x > elbow) { edge = elbow = clamp(l.x, x + 8, x + l.w - 8); cy = l.y < l.ty ? l.ty : l.ty + l.h; }
          l.div.style.transform = 'translate(' + x.toFixed(1) + 'px,' + l.ty.toFixed(1) + 'px)';
          l.line.setAttribute('d', 'M' + edge.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + elbow.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + l.x.toFixed(1) + ' ' + l.y.toFixed(1));
          l.dot.setAttribute('cx', l.x.toFixed(1)); l.dot.setAttribute('cy', l.y.toFixed(1));
        });
      });
    }
    var tagAt = new T.Vector3(), origin = new T.Vector3(FACE, 0, 0), tagFrom = null, tagSize = [0, 0], tagWords = '';
    function placeTag(show) {
      tag.style.display = show ? '' : 'none'; if (!show) return;
      var words = tag.textContent + small; if (tagWords !== words) { tagWords = words; tagSize = [tag.offsetWidth, tag.offsetHeight]; }
      var p = onScreen(tagAt, tagFrom.matrixWorld);
      if (field) { // just past the arrow tip, so the words never cover it
        var c = onScreen(origin, tagFrom.matrixWorld), x = p[0] - c[0], y = p[1] - c[1], q = Math.hypot(x, y) || 1;
        p = [p[0] + x / q * (tagSize[0] / 2 + 5), p[1] + y / q * (tagSize[1] / 2 + 5)];
      }
      tag.style.transform = 'translate(' + clamp(p[0] - tagSize[0] / 2, 4, W - tagSize[0] - 4).toFixed(1) + 'px,' + clamp(p[1] - tagSize[1] / 2, padTop + 2, H - padBottom - tagSize[1] - 2).toFixed(1) + 'px)';
    }

    /* framing: fit the real silhouette in the space the words leave */
    var W = 0, H = 0, padTop = 8, padBottom = 8, dirtySize = true, fitDist = 10, fitTarget = new T.Vector3(), probe = new T.PerspectiveCamera(27, 1, 0.5, 90), framed = false, turn = 0, turnLeft = 0, aim = null;
    var SHIFT = field ? { base: 1.3, signs: -1.6, coil0: -1.6, coil1: -1.6, coil2: -1.6 } : { frame: -3.8, frameCover: -3.8, stator: -3.8, statorCover: -3.8, de: -5.5, deCover: -5.5, nde: 0, ndeCover: 0, rotor: 0 };
    function silhouette(e) {
      var out = [], a, p; function pt(x, y, z) { out.push(new T.Vector3(x, y, z)); }
      if (field) {
        [-2.25, 0.8].forEach(function (x) { [-1.45, 1.45].forEach(function (z) { pt(x + e * SHIFT.base, FLOOR, z); }); });
        for (a = 0; a < 360; a += 30) { p = polar(0, RIM, a); pt(e * SHIFT.base - 0.7, p[1], p[2]); pt(e * SHIFT.base + 0.7, p[1], p[2]); if (e > 0) { p = polar(0, 1.52, a); pt(e * SHIFT.coil0 - 0.8, p[1], p[2]); } }
        return out;
      }
      [-1.7, 1.7].forEach(function (x) { [-1.97, 1.97].forEach(function (z) { pt(x + e * SHIFT.frame, FLOOR, z); }); });
      for (a = 0; a < 360; a += 30) { p = polar(0, 2.1, a); pt(-1.65 + e * SHIFT.de, p[1], p[2]); pt(1.75, p[1], p[2]); }
      [-1, 1].forEach(function (y) { pt(-3.3, y * 0.64, 0); }); [-0.86, 0.54].forEach(function (x) { pt(x + e * SHIFT.frame, 2.64, 0.55); pt(x + e * SHIFT.frame, 2.64, -0.6); }); if (bankPlace !== 'front') { pt(2.32, 2.25, 0); pt(6.1, 2.25, 0.3); }
      var b = BANK[bankPlace || 'wide']; [-1.35, 1.35].forEach(function (x) { [FLOOR, 1.5].forEach(function (y) { [-0.6, 0.5].forEach(function (z) { pt(b.at[0] + x * b.size, b.at[1] + y * b.size, b.at[2] + z * b.size); }); }); }); return out;
    }
    function homeward() { return HOME.clone().applyAxisAngle(AXIS, -turn * RAD); }
    function fit(e) {
      var pts = silhouette(e), halfW = Math.max(0.5, 1 - 2 * 12 / W), halfH = Math.max(0.34, 1 - (16 + padTop + padBottom) / H), target = new T.Vector3(e * 0.6, -0.1, 0), dist = 14, v = new T.Vector3(), right = new T.Vector3(), upward = new T.Vector3();
      probe.fov = camera.fov; probe.aspect = W / H; probe.updateProjectionMatrix();
      for (var i = 0; i < 14; i++) {
        probe.position.copy(target).addScaledVector(homeward(), dist); probe.lookAt(target); probe.updateMatrixWorld(true);
        var x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        pts.forEach(function (p) { v.copy(p).project(probe); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
        var hh = Math.tan(probe.fov * RAD / 2) * dist; right.setFromMatrixColumn(probe.matrixWorld, 0); upward.setFromMatrixColumn(probe.matrixWorld, 1);
        target.addScaledVector(right, (x0 + x1) / 2 * hh * probe.aspect).addScaledVector(upward, (y0 + y1) / 2 * hh);
        dist = clamp(dist * Math.max((x1 - x0) / 2 / halfW, (y1 - y0) / 2 / halfH), 4, 70);
      }
      return { dist: dist, target: target };
    }
    function reframe(e, home) {
      var next = fit(e), start = home || !framed, dir = start ? homeward() : camera.position.clone().sub(controls.target), ratio = start ? 1 : dir.length() / fitDist;
      if (start) controls.target.copy(next.target); else controls.target.add(next.target).sub(fitTarget);
      dir.normalize(); fitDist = next.dist; fitTarget.copy(next.target); aim = null; controls.minDistance = fitDist * 0.35; controls.maxDistance = fitDist * 1.7;
      camera.position.copy(controls.target).addScaledVector(dir, clamp(fitDist * ratio, controls.minDistance, controls.maxDistance)); camera.lookAt(controls.target); framed = true; dirty = true;
    }
    // Carry the target and distance part of the way to the fit for the new angle, keeping the user's own pan and zoom.
    function follow(part) {
      var by = aim.target.clone().sub(fitTarget).multiplyScalar(part), size = 1 + (aim.dist / fitDist - 1) * part, arm = camera.position.clone().sub(controls.target).multiplyScalar(size);
      fitTarget.add(by); controls.target.add(by); camera.position.copy(controls.target).add(arm); fitDist *= size; controls.minDistance = fitDist * 0.35; controls.maxDistance = fitDist * 1.7; if (!turnLeft) aim = null;
    }
    function resize() {
      dirtySize = false; W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return;
      small = W < 560; sized = false; stage.classList.toggle('st-small', small);
      padTop = small ? 62 : 74; padBottom = 6; bankAt(W < 640 ? 'front' : 'wide');
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.6 : 2)); renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.setViewOffset(W, H, 0, (padBottom - padTop) / 2, W, H); camera.updateProjectionMatrix(); reframe(smooth(now.explode)); dirty = true;
    }

    /* what eases: Explode, Cutaway, the camera and the short travel of a contact. Field and rotor angles never do */
    var now = { explode: 0, open: 0 }, began = false, dirty = true, lost = false, live = true, signature = '', homeNext = false, glide = null;
    function smooth(t) { return t * t * (3 - 2 * t); }
    function towards(name, goal, seconds, dt, jump) {
      var v = now[name]; if (v === goal) return false; var step = dt / seconds;
      now[name] = jump || Math.abs(goal - v) <= step ? goal : v + (goal > v ? step : -step); return true;
    }
    function onSize() { dirtySize = true; } function onChange() { dirty = true; }
    function onDown() { glide = null; turnLeft = 0; el.style.cursor = 'grabbing'; } function onUp() { el.style.cursor = 'grab'; }
    function onLost(e) { e.preventDefault(); lost = true; }
    function onBack() { lost = false; envs = {}; /* the old targets died with the old context */ style = 0; dirty = true; }
    var watcher = null;

    /* LESSON-EM-04: three fixed windings, one turning field */
    var ink = new T.Color(), GREY = new T.Color('#8d969c');
    function percent(v) { return String(Math.round(v * 100) + 0).replace('-', '\u2212') + '%'; }
    function showField(s, d, e) {
      var one = d.one, turning = d.strength > 1e-6, reverse = d.direction === 'anticlockwise';
      supplyLeads[0].visible = !d.swapped; supplyLeads[1].visible = !!d.swapped; extras.visible = e < 0.02;
      d.parts.forEach(function (p, n) {
        var c = coils[n], a = comps[n], on = !one || one.name === p.name, size = Math.abs(p.current), shown = on && size >= 0.005, len = shown ? Math.max(0.1, size * UNIT) : 0;
        ink.set(SUPPLY[p.feed][1]); c.material.emissive.copy(ink); c.material.emissiveIntensity = on ? 0.2 * size : 0;
        c.material.color.copy(on ? ink.multiplyScalar(0.6 + 0.4 * size) : GREY);
        c.darts.forEach(function (o) { o.holder.visible = on && size > 0.04; o.holder.scale.set(1, 0.6 + 0.5 * size, (p.current < 0 ? -1 : 1) * o.way * (0.5 + 0.7 * size)); });
        setArrow(a, len, p.at + (p.current < 0 ? 180 : 0)); a.fill[0].material.color.set(SUPPLY[p.feed][1]); a.edge[0].material.color.set(SUPPLY[p.feed][2]);
        a.axis.visible = !!one && on;
        rename(LABELS[n], p.name + ', fed by ' + p.supply);
      });
      setArrow(total, one || !turning ? 0 : d.strength * UNIT, d.bearing);
      ghosts.forEach(function (g, k) { setArrow(g, one ? 0 : d.strength * UNIT, d.bearing + (reverse ? 30 : -30) * (k + 1)); });
      locus.visible = !one; pulse.visible = e < 0.3 && (one ? Math.abs(one.current) >= 0.005 : turning);
      if (one) { pulse.rotation.x = (one.at + (one.current < 0 ? 180 : 0)) * RAD; M.flux.opacity = 0.5 * Math.abs(one.current); } else { pulse.rotation.x = d.bearing * RAD; M.flux.opacity = 0.42 * d.strength / 1.5; }
      var last = e > 0.02 ? 'Exploded for viewing. Real coils sit on the steel.' : 'Seen from the front. Slowed down.' + (small ? '' : one ? ' The arrow is this winding\u2019s field.' : ' Teal is the total.');
      if (one) say('', ['Winding ' + one.name + ' alone: it pulses, it does not turn', 'Current ' + percent(one.current) + ' of peak. ' + (Math.abs(one.current) < 0.005 ? 'No field now.' : 'Field ' + (one.current > 0 ? 'towards ' : 'away from ') + one.name + '.'), last]);
      else say('', ['Total field turns ' + d.direction + (d.swapped ? '. L2, L3 swapped' : ''), 'Current now: ' + d.parts.map(function (p) { return p.name + ' ' + percent(p.current); }).join(', '), last]);
      tagAt.copy(tmp.fromArray(polar(FACE, d.strength * UNIT, up(d.bearing)))); tagFrom = G.signs; if (tag.textContent !== (small ? 'Total' : 'Total field')) tag.textContent = small ? 'Total' : 'Total field'; return !one && turning;
    }

    /* LESSON-MCH-03: resistance steps on a wound rotor */
    function speedWords(v) { return Math.round(v) + ' rpm'; }
    function showWound(s, d, e, dt, jump) {
      var heat = clamp(d.current / 4, 0, 1), moved = false;
      spin.rotation.x = d.turn * RAD; M.rotorCopper.emissiveIntensity = 0.42 * heat;
      contacts.forEach(function (c, n) { // row n is shut once n or fewer steps are left in
        var shut = d.step <= n, goal = shut ? 0 : 1; if (c.gap < 0 || jump) { if (c.gap !== goal) moved = true; c.gap = goal; } else if (c.gap !== goal) { c.gap = goal > c.gap ? Math.min(goal, c.gap + dt / 0.22) : Math.max(goal, c.gap - dt / 0.22); moved = true; }
        c.shut = shut; c.mesh.material = c.gap === 0 ? M.shut : M.open; c.group.position.z = 0.38 + REST * smooth(c.gap);
      });
      M.sections.forEach(function (m, n) { var used = d.step > n; m.emissiveIntensity = used ? 0.12 + 0.75 * heat : 0; m.color.set(used ? '#b5673a' : '#737a80'); });
      var words = d.step ? d.step + (d.step === 1 ? ' step in' : ' steps in') : 'Rings shorted', where = tag.textContent;
      if (where !== words) tag.textContent = words;
      say(d.stuck ? 'bad' : d.settled ? 'good' : '', [d.stuck ? 'Will not start: not enough torque' : d.settled ? 'Settled at ' + speedWords(d.speed) : d.slip === 1 ? 'At standstill, ready to start' : 'Speeding up: ' + speedWords(d.speed),
        'Torque ' + d.torque.toFixed(2) + '\u00d7, rotor current ' + d.current.toFixed(2) + '\u00d7 full load',
        e > 0.02 ? 'Exploded for viewing. Real motors run assembled.' : d.step ? 'Orange: resistance in use. Green: shorted.' : 'Green: the rings are shorted together.']);
      tagAt.copy(bankFoot); tagFrom = G.bank; return moved;
    }

    function arrange(e, open) {
      Object.keys(SHIFT).forEach(function (n) { G[n].position.set(SHIFT[n] * e, 0, 0); });
      if (field) return;
      var away = polar(0, 1, 168), far = open * 4.2;
      ['frameCover', 'statorCover', 'ndeCover', 'deCover'].forEach(function (n, i) { G[n].position.y += away[1] * far * (1 - i * 0.12); G[n].position.z += away[2] * far * (1 - i * 0.12); G[n].visible = open < 0.985; });
      if (!open && !e) G.stator.visible = G.statorCover.visible = false; else G.stator.visible = true; // nothing of it shows inside the closed housing
    }

    function update(s, d, view, dt) {
      if (!live || lost || !s || !d) return;
      view = view || {}; dt = clamp(Number(dt) || 0, 0, 0.1);
      var wanted = styleOf(view); if (style !== wanted) { setTheme(wanted); dirty = true; }
      if (dirtySize || W < 2 || H < 2) { resize(); if (W < 2 || H < 2) { dirtySize = true; return; } }
      var jump = !!view.reduced || !began, lab = view.labels !== false;
      controls.enableDamping = !view.reduced;

      /* Turn view 30 degrees comes from the lesson store. More angle carries the near side to the right */
      var asked = Number(s.angle) || 0;
      if (!began) { turn = asked; framed = false; reframe(smooth(now.explode)); }
      else if (asked !== turn) { if (!homeNext) turnLeft += wrap(asked - turn); turn = asked; aim = fit(smooth(now.explode)); }
      if (turnLeft) {
        var part = jump || Math.abs(turnLeft) < 0.05 ? turnLeft : turnLeft * (1 - Math.exp(-dt * 9)); turnLeft -= part;
        camera.position.sub(controls.target).applyAxisAngle(AXIS, -part * RAD).add(controls.target); dirty = true;
        if (aim) follow(part / (part + turnLeft)); // the picture still fits after each turn
      }

      var moved = towards('explode', view.exploded ? 1 : 0, 0.9, dt, jump);
      if (towards('open', !field && view.cutaway ? 1 : 0, 0.8, dt, jump)) dirty = true;
      if (moved) reframe(smooth(now.explode));
      if (homeNext) {
        homeNext = false; turnLeft = 0; var from = camera.position.clone(), fromTarget = controls.target.clone(); reframe(smooth(now.explode), true);
        glide = jump ? null : { t: 0, dir: from.clone().sub(fromTarget).normalize(), len: from.distanceTo(fromTarget), target: fromTarget };
      }
      var e = smooth(now.explode), open = smooth(now.open), marked;
      arrange(e, open); mode.open = open; mode.explode = e;
      if (field) marked = showField(s, d, e); else { usePoles(Number(s.poles) || 6); if (showWound(s, d, e, dt, jump)) dirty = true; marked = true; }
      began = true;

      if (glide) { // ease home, and give way as soon as the user takes hold
        glide.t = Math.min(1, glide.t + dt / 0.6); var g = smooth(glide.t), home = homeward(), way = glide.dir.clone().lerp(home, g); if (way.lengthSq() < 0.01) way.copy(home);
        controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(way.normalize(), glide.len + (fitDist - glide.len) * g); dirty = true; if (glide.t >= 1) glide = null;
      }
      controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > 2.6) { tmp.copy(controls.target).sub(fitTarget).multiplyScalar(2.6 / pan - 1); controls.target.add(tmp); camera.position.add(tmp); dirty = true; }
      // Everything drawn from the lesson. A paused, untouched picture keeps its last frame.
      var sig = [lab, noteText].concat(field ? [d.x, d.y, s.show, d.swapped, d.parts.map(function (p) { return p.current; })] : [d.turn, d.step, d.current, d.settled, wound]).join('|');
      if (sig !== signature) { signature = sig; dirty = true; }
      if (!dirty) return; dirty = false;
      mode.behind = field ? camera.position.x > controls.target.x : camera.position.z < G.bank.position.z; mode.arrows = !d.one || d.one.name === 'V';
      renderer.render(scene, camera); layout(lab); placeTag(lab && marked);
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

    try { if (field) buildField(); else buildWound(); buildLabels(); } catch (error) { dispose(); throw error; } // the lab reports it and shows its drawn view
    watcher = window.ResizeObserver ? new ResizeObserver(onSize) : null; if (watcher) watcher.observe(host); window.addEventListener('resize', onSize);
    controls.addEventListener('change', onChange); el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);
    return { update: update, reset: function () { homeNext = true; dirty = true; }, dispose: dispose };
  };
})();
