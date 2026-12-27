/* LESSON-MCH-07 Studio v1. Synchronous alternator and motor, original procedural geometry on local Three.js r188.
   window.createAlternator(host) -> { update(s, d, view, dt), reset(), dispose() }, or null when 3D is not available.
   s is the lesson store, d is spec.model(s), view = { style: 1|2|3, labels, exploded, cutaway, reduced }, dt is seconds.
   The approved MCH-07 machine, fitted to the course stage: no toolbar over the picture, and the Style 1 backdrop drawn here.
   Shaft is the X axis, slip rings at +X, drive end at -X. Angles are degrees in the lesson frame: 0 far side, 90 top, 180 viewer side.
   Illustrative teaching model, not to scale and not machine design data. */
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
      letters: tex(canvas(512, 256, function (c) {
        c.font = '700 214px "Helvetica Neue",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
        c.fillText('N', 128, 138); c.fillText('S', 384, 138);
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
      css: 'mx-dark mx-sjg', back: 'transparent', // the course stage shows through, with the light pool below
      env: 0.86, exposure: 1.08,
      key: ['#fff5e6', 3, [-5.5, 7.5, 5.5]], fill: ['#d3e6e4', 0.55, [5, 2, 9]], rim: ['#d5b676', 2, [6, 3.4, -8]],
      floor: 0.6, blob: 0.95, under: 0.85, flux: ['#ffb14a', false], rotorArrow: '#f5f4f0', guide: '#d5b676',
      parts: DARK_PARTS
    },
    2: { // Light Studio
      css: 'mx-light', back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      env: 0.95, exposure: 1.02,
      key: ['#fff3e4', 2.5, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.9, [6, 2, 8]], rim: ['#e2ebf7', 1.2, [5, 5, -8]],
      floor: 0.26, blob: 0.6, under: 0.55, flux: ['#d24a00', true], rotorArrow: '#14181b', guide: '#00848c', parts: { cast: { color: '#a3a8ad' } }
    },
    3: { // Graphite and Copper
      css: 'mx-dark', back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      env: 0.8, exposure: 1.05,
      key: ['#fff3e4', 2.7, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.55, [6, 2, 8]], rim: ['#e2ebf7', 2.4, [5, 5, -8]],
      floor: 0.5, blob: 0.92, under: 0.82, flux: ['#ffa550', false], rotorArrow: '#ffffff', guide: '#35d6dc', parts: DARK_PARTS
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : view.light ? 2 : 3; }

  /* ---------- fixed dimensions ---------- */
  var HALF = 0.82, BORE = 1.24, SLOT = 1.5, CORE = 1.74, SHELL = 1.94, FLOOR = -2.5, SLOTS = 36;
  var OPEN = { shell: [103, 233], core: [109, 223], turns: [119, 209] };
  var TIES = []; for (var tieAt = 15; tieAt < 360; tieAt += 41) TIES.push(tieAt);
  var IRON = '#aeb4b9';

  function outside(range) { return [range[1], range[0] + 360]; }

  /* ---------- end turns: a bundle of separately drawn varnished strands ---------- */
  function endTurns(side, range, lite, stubs) {
    var rnd = mulberry(side > 0 ? 41 : 97), copper = [], ties = [], a0 = range[0], a1 = range[1], steps = Math.max(12, Math.round((a1 - a0) / (lite ? 5 : 3.4)));
    var RC = 1.485, RR = 0.235, XC = 1.2, XR = 0.285, count = 31;
    function pinch(a) { var best = 99; TIES.forEach(function (t) { best = Math.min(best, Math.abs(wrap(a - t))); }); return Math.exp(-best * best / 34); }
    function at(a, phi, depth, w) {
      var k = depth * (1.035 - 0.075 * pinch(a) + 0.014 * Math.sin(a * RAD * 9 + w * 2)), f = phi + 0.2 * Math.sin(a * RAD * 3 + 1) + 0.028 * Math.sin(a * RAD * 9 + w * 7);
      return polar(side * (XC + XR * k * Math.sin(f)), RC + RR * k * Math.cos(f), a);
    }
    for (var i = 0; i < count; i++) {
      var pts = [], phi = TAU * i / count, w = rnd() * TAU, lift = 0.97 + rnd() * 0.06, j;
      for (j = 0; j <= steps; j++) pts.push(at(a0 + (a1 - a0) * j / steps, phi, lift, w));
      copper.push(tint(wire(pts, 0.0285, lite ? 5 : 7, false), '#ffffff', 0.72 + rnd() * 0.36));
    }
    // Inner strands only show at the cut faces, so only short lengths are drawn.
    if (stubs) [[a0, 1], [a1, -1]].forEach(function (end) {
      [[0.73, 17], [0.45, 10], [0.17, 4]].forEach(function (layer) {
        for (var q = 0; q < layer[1]; q++) {
          var f = TAU * (q + rnd() * 0.3) / layer[1], away = rnd() * 1.6;
          copper.push(tint(wire([at(end[0] - end[1] * away, f, layer[0], 0), at(end[0] + end[1] * 3, f, layer[0], 0)], 0.031, 9, false), '#ffffff', 0.65 + rnd() * 0.3));
        }
      });
    });
    var heart = []; for (i = 0; i < 14; i++) heart.push([side * (XC + XR * 0.86 * Math.sin(TAU * i / 14)), RC + RR * 0.86 * Math.cos(TAU * i / 14)]);
    var core = tint(sweep(heart, a0 + 0.7, a1 - 0.7, steps, 'all'), '#2a0f06');
    TIES.forEach(function (t) {
      [t, t + 360].forEach(function (c) {
        if (c < a0 + 4 || c > a1 - 4) return;
        for (var n = -2; n <= 2; n++) {
          var loop = [], a = c + n * 1.65; for (var m = 0; m < 26; m++) { var f = TAU * m / 26, p = polar(side * (XC + XR * 1.06 * Math.sin(f)), RC + RR * 1.07 * Math.cos(f), a + Math.sin(f) * 0.5); loop.push(p); }
          ties.push(tint(wire(loop, 0.027, 6, true), n % 2 ? '#b98f68' : '#d8b48c'));
        }
      });
    });
    return { copper: copper, core: core, ties: ties };
  }
  // Conductors in the slots, with elbows that sweep up into the end turns.
  function slotCopper(range, lite) {
    var out = [], rnd = mulberry(5);
    for (var i = 0; i < SLOTS; i++) {
      var a = i * 360 / SLOTS, u = a < range[0] ? a + 360 : a; if (u < range[0] + 3 || u > range[1] - 3) continue;
      for (var row = 0; row < 4; row++) [-1, 1].forEach(function (col) {
        var r = 1.292 + row * 0.056, da = col * 1.32, p = [], seg = lite ? 4 : 6, j, gain = 0.72 + rnd() * 0.32, lean = (col > 0 ? 1 : -1) * 9;
        if (u + lean < range[0] + 1 || u + lean > range[1] - 1) lean = 0;
        for (j = seg; j >= 1; j--) { var t = j / seg; p.push(polar(-HALF - 0.05 - 0.27 * Math.sin(t * Math.PI / 2), r + 0.1 * t * t, a + da + lean * t * t)); }
        p.push(polar(-HALF, r, a + da), polar(HALF, r, a + da));
        for (j = 1; j <= seg; j++) { t = j / seg; p.push(polar(HALF + 0.05 + 0.27 * Math.sin(t * Math.PI / 2), r + 0.1 * t * t, a + da + lean * t * t)); }
        out.push(tint(wire(p, 0.0265, lite ? 5 : 6, false), '#ffffff', gain));
      });
    }
    return out;
  }
  function statorCore(range) {
    var out = [sweep(rect(-HALF, HALF, SLOT, CORE, 0.008), range[0], range[1], Math.round((range[1] - range[0]) / 3), 'all', true)], half = 360 / SLOTS / 2;
    for (var i = 0; i < SLOTS; i++) {
      var a = (i + 0.5) * 360 / SLOTS; if (a < range[0]) a += 360; if (a - half + 1 < range[0] || a + half - 1 > range[1]) continue;
      out.push(sweep(rect(-HALF, HALF, BORE + 0.035, SLOT + 0.01), a - 2.2, a + 2.2, 2, 'all', true));
      out.push(sweep(rect(-HALF, HALF, BORE, BORE + 0.04, 0.008), a - 3.6, a + 3.6, 2, 'all', true));
    }
    return out;
  }

  /* ---------- rotor for one pole count ---------- */
  var ROTOR = { 2: { hub: 0.52, half: 0.36, span: 112, layers: 5 }, 4: { hub: 0.56, half: 0.27, span: 60, layers: 4 }, 6: { hub: 0.62, half: 0.205, span: 41, layers: 3 }, 8: { hub: 0.7, half: 0.155, span: 31, layers: 2 } };
  function rotorParts(poles, lite) {
    var R = ROTOR[poles], paint = [], copper = [], steel = [], glyph = new Builder(), flux = [], i, TIP = 1.165, SHOE = 0.93, L = 0.72;
    steel.push(tint(lathe(rect(-0.86, 0.86, 0.3, R.hub, 0.03), 64), '#7d848a'));
    [-1, 1].forEach(function (e) { steel.push(tint(lathe(rect(e > 0 ? 0.84 : -0.98, e > 0 ? 0.98 : -0.84, 0.3, R.hub - 0.09, 0.03), 64), '#a5abb0')); });
    for (i = 0; i < poles; i++) {
      var a = i * 360 / poles, south = i % 2, colour = south ? '#0b3f9e' : '#b30d18', h = R.span / 2, seg = Math.max(8, Math.round(R.span / 3));
      paint.push(tint(sweep([[-0.8, SHOE], [0.8, SHOE], [0.86, SHOE + 0.05], [0.86, TIP - 0.035], [0.825, TIP], [-0.825, TIP], [-0.86, TIP - 0.035], [-0.86, SHOE + 0.05]], a - h, a + h, seg, 'all'), colour));
      // Rounded shoe tips, so the ends read as machined rather than sliced.
      [-1, 1].forEach(function (e) { paint.push(tint(place(box(1.66, TIP - SHOE - 0.05, 0.07, 0.03, 3), 0, (TIP + SHOE) / 2 - 0.004, a + e * h), colour)); });
      paint.push(tint(place(box(L * 2, SHOE + 0.02 - R.hub + 0.06, R.half * 2, 0.025), 0, (SHOE + 0.02 + R.hub - 0.06) / 2, a), colour, 0.8));
      steel.push(tint(place(box(1.5, 0.05, R.half * 2 + 0.05, 0.015), 0, R.hub + 0.012, a), '#50565b'));
      // Field coil wound round the pole body.
      var rows = Math.floor((SHOE - R.hub - 0.05) / 0.056), rnd = mulberry(200 + i);
      for (var row = 0; row < rows; row++) for (var lay = 0; lay < R.layers; lay++) {
        if (lay < R.layers - 1 && row > 0 && row < rows - 1) continue; // buried turns are never seen
        var y = R.hub + 0.062 + row * 0.056, hw = R.half + 0.034 + lay * 0.05, hl = L + 0.034 + lay * 0.05, cr = 0.06 + lay * 0.05, loop = [], c, q;
        for (c = 0; c < 4; c++) for (q = 0; q <= 4; q++) {
          var ang = (c * 90 + q * 22.5) * RAD, cx = (c === 0 || c === 3 ? 1 : -1) * (hl - cr), cz = (c < 2 ? 1 : -1) * (hw - cr);
          loop.push([cx + cr * Math.cos(ang), y, cz + cr * Math.sin(ang)]);
        }
        copper.push(tint(place(wire(loop, 0.0275, lite ? 5 : 7, true), 0, 0, a), '#ffffff', 0.8 + rnd() * 0.3));
      }
      // One centred N or S per pole shoe, also visible from the drive end.
      var u0 = south ? 0.5 : 0, size = poles > 6 ? 0.3 : poles > 4 ? 0.34 : 0.4;
      {
        var x = 0;
        var arc = size / TIP / RAD, steps = 6;
        for (var k = 0; k < steps; k++) {
          var f0 = k / steps, f1 = (k + 1) / steps, A = a - arc / 2 + arc * f0, B = a - arc / 2 + arc * f1, r = TIP + 0.004, nA = polar(0, 1, A), nB = polar(0, 1, B);
          var P = polar(x - size / 2, r, A), Q = polar(x + size / 2, r, A), S = polar(x + size / 2, r, B), W = polar(x - size / 2, r, B);
          glyph.tri(P, Q, S, nA, nA, nB, [u0, 1 - f0], [u0 + 0.5, 1 - f0], [u0 + 0.5, 1 - f1]); glyph.tri(P, S, W, nA, nB, nB, [u0, 1 - f0], [u0 + 0.5, 1 - f1], [u0, 1 - f1]);
        }
      }
      var mid = (SHOE + TIP) / 2, s2 = 0.105, th = (a - 90) * RAD, face = [-1, 0, 0];
      var corner = function (z, yy) { return [-0.864, (mid + yy) * Math.cos(th) - z * Math.sin(th), (mid + yy) * Math.sin(th) + z * Math.cos(th)]; };
      var c0 = corner(-s2, -s2), c1 = corner(s2, -s2), c2 = corner(s2, s2), c3 = corner(-s2, s2);
      glyph.tri(c0, c1, c2, face, face, face, [u0, 0], [u0 + 0.5, 0], [u0 + 0.5, 1]); glyph.tri(c0, c2, c3, face, face, face, [u0, 0], [u0 + 0.5, 1], [u0, 1]);
      // Field lines leave each N face, cross the air gap and return at the next S face.
      if (!south) [-1, 1].forEach(function (dir) {
        [-0.5, 0, 0.5].forEach(function (x) {
          [0.16, 0.4].forEach(function (inset, id) {
            var pitch = 360 / poles, from = h * (1 - inset * 1.6), pts = [], n = 28;
            for (var k = 0; k <= n; k++) { var t = k / n; pts.push(polar(x, TIP + 0.01 + (0.2 + id * 0.17) * Math.pow(Math.sin(Math.PI * t), 0.55), a + dir * (from + (pitch - 2 * from) * t))); }
            flux.push(tint(wire(pts, 0.0095, 5, false, true)));
            var cone = cyl(0.036, 0, 0.11, 10); cone.rotateX(dir * Math.PI / 2);
            flux.push(tint(place(cone, x, TIP + 0.01 + 0.2 + id * 0.17, a + dir * pitch / 2)));
          });
        });
      });
    }
    return { paint: merge(paint), copper: merge(copper), steel: merge(steel), glyph: glyph.done(), flux: merge(flux) };
  }

  /* ---------- the machine ---------- */
  window.createAlternator = function (host) {
    // Let the shell use its labelled Canvas view if renderer creation fails.
    if (!T) return null;
    var lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* stage and overlay */
    var css = document.createElement('style');
    css.textContent = '.mx-lab{position:absolute;left:0;top:0;white-space:nowrap;padding:3px 8px;border-radius:5px;font:600 12px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.01em;will-change:transform}' +
      '.mx-dark .mx-lab{color:#f1e9e2;background:rgba(14,18,22,.8);box-shadow:inset 0 0 0 1px rgba(214,140,88,.42)}.mx-light .mx-lab{color:#1b2126;background:rgba(255,255,255,.88);box-shadow:inset 0 0 0 1px rgba(30,40,48,.2)}' +
      '.mx-small .mx-lab{font-size:11px;padding:2px 6px}.mx-small .mx-state{font-size:11.5px;padding:4px 8px}.mx-dark svg{color:#d99a6c}.mx-light svg{color:#3a444c}' +
      '.mx-state{position:absolute;left:12px;max-width:calc(100% - 24px);box-sizing:border-box;padding:6px 10px;border-radius:7px;font:600 12.5px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif}' +
      '.mx-dark .mx-state{color:#8ee9ec;background:rgba(10,20,24,.86);box-shadow:inset 0 0 0 1px rgba(70,205,212,.5)}.mx-light .mx-state{color:#045b61;background:rgba(255,255,255,.93);box-shadow:inset 0 0 0 1px rgba(4,110,118,.45)}' +
      '.mx-dark .mx-state.mx-lost{color:#ffb4a4;background:rgba(40,12,8,.9);box-shadow:inset 0 0 0 1px #e2604a}.mx-light .mx-state.mx-lost{color:#9c1f0c;background:rgba(255,243,240,.96);box-shadow:inset 0 0 0 1px #c63a22}' +
      '.mx-sjg .mx-lab,.mx-sjg .mx-state{color:#f5f4f0;background:rgba(28,28,28,.9);box-shadow:inset 0 0 0 1px rgba(213,182,118,.6)}.mx-sjg svg{color:#d5b676}' +
      // Style 1 backdrop, the same light pool and wall panels as the template stage.
      '.mx-sjg::before{content:"";position:absolute;inset:0;pointer-events:none;background:conic-gradient(from 140deg at 50% -14%,transparent 0,rgba(190,232,226,.13) 13deg,transparent 25deg,transparent 29deg,rgba(190,232,226,.17) 40deg,transparent 51deg,transparent 55deg,rgba(190,232,226,.13) 67deg,transparent 80deg),repeating-linear-gradient(90deg,rgba(0,20,22,.16) 0,rgba(0,20,22,0) 1.2%,rgba(245,244,240,.02) 11.8%,rgba(0,20,22,.16) 12.5%);-webkit-mask-image:linear-gradient(#000 40%,transparent 78%);mask-image:linear-gradient(#000 40%,transparent 78%)}';
    host.appendChild(css);
    var stage = document.createElement('div'); stage.style.cssText = 'position:absolute;inset:0;overflow:hidden'; host.appendChild(stage);
    var el = renderer.domElement; el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab'; stage.appendChild(el);
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Interactive 3D cutaway of a synchronous machine');
    var layer = document.createElement('div'); layer.setAttribute('aria-hidden', 'true'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none'; stage.appendChild(layer);
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible'; layer.appendChild(svg);
    var stateBox = document.createElement('div'); stateBox.className = 'mx-state'; stateBox.style.display = 'none'; layer.appendChild(stateBox);

    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 80), HOME = new T.Vector3(-0.8, 0.42, 1).normalize();
    var controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.66;
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* materials */
    var tx = textures(), all = [];
    function mat(o, physical) { o.vertexColors = o.vertexColors !== false; var m = physical ? new T.MeshPhysicalMaterial(o) : new T.MeshStandardMaterial(o); all.push(m); return m; }
    var M = {
      cast: mat({ color: '#9a9fa4', metalness: 0.86, roughness: 0.46, bumpMap: tx.cast, bumpScale: 0.55 }),
      cut: mat({ color: '#d3d6d8', metalness: 0.9, roughness: 0.3, bumpMap: tx.cast, bumpScale: 0.2 }),
      steel: mat({ color: '#d6d9dc', metalness: 1, roughness: 0.27, bumpMap: tx.turned, bumpScale: 0.35 }),
      core: mat({ color: '#aeb4ba', metalness: 0.82, roughness: 0.42, map: tx.plates }),
      copper: mat({ color: '#c9713f', metalness: 1, roughness: 0.2, clearcoat: 0.85, clearcoatRoughness: 0.12 }, true),
      field: mat({ color: '#c56c3b', metalness: 1, roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.15, emissive: '#ff5a12', emissiveIntensity: 0 }, true),
      ties: mat({ color: '#d9a57c', metalness: 0.7, roughness: 0.36 }),
      heart: mat({ color: '#6a3015', metalness: 0.4, roughness: 0.8 }),
      paint: mat({ color: '#ffffff', metalness: 0.38, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.14 }, true),
      brass: mat({ color: '#ffffff', metalness: 1, roughness: 0.2, emissive: '#ff9a3a', emissiveIntensity: 0 }),
      dark: mat({ color: '#ffffff', metalness: 0.15, roughness: 0.55 })
    };
    function basic(o) { var m = new T.MeshBasicMaterial(o); all.push(m); return m; }
    M.glyph = mat({ color: '#ffffff', map: tx.letters, transparent: true, vertexColors: false, metalness: 0, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
    M.flux = basic({ color: '#ffb066', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    M.fieldArrow = basic({ color: '#35d6dc', transparent: true, opacity: 0.96, toneMapped: false });
    M.rotorArrow = basic({ color: '#ffffff', transparent: true, opacity: 0.96, toneMapped: false });
    M.wedge = basic({ color: '#35d6dc', transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false, toneMapped: false });
    M.blob = basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false });
    M.under = basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    M.floor = new T.ShadowMaterial({ opacity: 0.4, depthWrite: false }); all.push(M.floor);

    // Factory finish of each part. A look overrides some of it, and the rest always returns to this.
    var FINISH = ['metalness', 'roughness', 'clearcoat', 'clearcoatRoughness'], stock = {};
    ['cast', 'cut', 'steel', 'core', 'copper', 'field', 'ties', 'heart', 'paint', 'brass', 'dark'].forEach(function (n) {
      var o = stock[n] = { color: M[n].color.clone() }; FINISH.forEach(function (k) { if (M[n][k] !== undefined) o[k] = M[n][k]; });
    });
    function finish(parts) {
      Object.keys(stock).forEach(function (n) {
        var o = stock[n], mine = parts[n] || {};
        M[n].color.set(mine.color || o.color); FINISH.forEach(function (k) { if (o[k] !== undefined) M[n][k] = mine[k] === undefined ? o[k] : mine[k]; });
      });
    }

    /* groups that move apart */
    var G = {}; ['frame', 'frameCover', 'stator', 'statorCover', 'de', 'deCover', 'nde', 'ndeCover', 'brush', 'rotor'].forEach(function (n) { G[n] = new T.Group(); scene.add(G[n]); });
    var spin = new T.Group(); G.rotor.add(spin);
    function add(group, list, material, cast) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : list, material); m.castShadow = cast !== false; m.receiveShadow = true; group.add(m); return m; }

    function shell(range, cover) {
      var cast = [], cut = [], n = Math.round((range[1] - range[0]) / 3), body = rect(-1.42, 1.42, CORE + 0.03, SHELL, 0.03), a;
      cast.push(sweep(body, range[0], range[1], n, 'skin')); (cover ? cast : cut).push(sweep(body, range[0], range[1], n, 'caps'));
      for (a = 3; a < 362; a += 7.25) {
        var u = a < range[0] ? a + 360 : a; if (u < range[0] + 3 || u > range[1] - 3) continue;
        if (a > 236 && a < 304) continue; // clear of the feet
        if (Math.abs(a - 90) < 8) [-0.73, 0.73].forEach(function (x) { cast.push(place(box(0.98, 0.2, 0.055, 0.025), x, SHELL + 0.055, a)); }); // clear of the lifting eye
        else cast.push(place(box(2.44, 0.2, 0.055, 0.025), 0, SHELL + 0.055, a));
      }
      // Machined spigot bands at both ends of the frame.
      [-1.38, 1.38].forEach(function (x) { cast.push(tint(sweep(rect(x - 0.075, x + 0.075, CORE + 0.05, SHELL + 0.13, 0.025), range[0], range[1], n, 'skin'), '#d9dcde')); (cover ? cast : cut).push(sweep(rect(x - 0.075, x + 0.075, CORE + 0.05, SHELL + 0.13, 0.025), range[0], range[1], n, 'caps')); });
      return { cast: cast, cut: cut };
    }
    var EARS = [22, 67, 112, 157, 202, 247, 292, 337];
    // End ring with bolt ears. dir -1 is the drive end.
    function flange(dir, range, cast, steel, cut) {
      var x0 = dir * 1.465, x1 = dir * 1.64, lo = Math.min(x0, x1), hi = Math.max(x0, x1), n = Math.round((range[1] - range[0]) / 3), pr = rect(lo, hi, CORE + 0.04, SHELL + 0.12, 0.035);
      cast.push(sweep(pr, range[0], range[1], n, 'skin')); (cut || cast).push(sweep(pr, range[0], range[1], n, 'caps'));
      EARS.forEach(function (e) {
        var u = e < range[0] ? e + 360 : e; if (u < range[0] + 3 || u > range[1] - 3) return;
        var ear = alongX(cyl(0.155, 0.145, 0.2, 28)), p = polar(dir * 1.555, SHELL + 0.12, e); ear.translate(p[0], p[1], p[2]); cast.push(ear);
        var b = bolt(0.068); alongX(b); if (dir > 0) b.rotateY(Math.PI); p = polar(dir * 1.655, SHELL + 0.12, e); b.translate(p[0], p[1], p[2]); steel.push(b);
      });
    }
    function build() {
      var fixed = outside(OPEN.shell), k, i;
      /* frame, feet, base plate */
      var f = shell(fixed), steel = [];
      [-0.92, 0.92].forEach(function (x) {
        [-1, 1].forEach(function (z) {
          var s = new T.Shape(); s.moveTo(0.42, -1.72); s.lineTo(1.0, -1.42); s.lineTo(1.3, -1.52); s.quadraticCurveTo(1.32, -1.95, 1.62, FLOOR + 0.34); s.lineTo(1.62, FLOOR + 0.16); s.lineTo(0.72, FLOOR + 0.16); s.quadraticCurveTo(0.7, -2.05, 0.42, -1.95); s.closePath();
          var g = new T.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 10 });
          g = T.BufferGeometryUtils.toCreasedNormals(g, 0.7); g.translate(0, 0, -0.2); g.rotateY(-Math.PI / 2 ); if (z < 0) { g.rotateY(Math.PI); } g.translate(x, 0, 0); f.cast.push(g);
          var pad = box(0.86, 0.15, 0.72, 0.045, 3); pad.translate(x * 1.32, FLOOR + 0.235, z * 1.54); f.cast.push(pad);
          var b = bolt(0.115); b.translate(x * 1.45, FLOOR + 0.31, z * 1.66); steel.push(b);
        });
        var web = box(0.3, 0.14, 2.6, 0.03); web.translate(x, FLOOR + 0.26, 0); f.cast.push(web);
      });
      var plate = box(3.4, 0.19, 3.94, 0.05, 3); plate.translate(0, FLOOR + 0.1, 0); f.cast.push(plate);
      var boss = cyl(0.17, 0.13, 0.16, 28); boss.translate(0, SHELL + 0.06, 0); f.cast.push(boss);
      var eye = new T.TorusGeometry(0.11, 0.034, 14, 36); eye.translate(0, SHELL + 0.26, 0); steel.push(tint(eye, '#aeb3b7'));
      add(G.frame, f.cast, M.cast); add(G.frame, f.cut, M.cut); add(G.frame, steel, M.steel);
      var fc = shell(OPEN.shell, true); add(G.frameCover, fc.cast, M.cast);

      /* stator */
      var coreFixed = outside(OPEN.core), turns = outside(OPEN.turns);
      function winding(group, range, stubs) {
        var copper = slotCopper(group === G.stator ? coreFixed : OPEN.core, lite), ties = [], hearts = [];
        [-1, 1].forEach(function (side) { var e = endTurns(side, range, lite, stubs); copper = copper.concat(e.copper); ties = ties.concat(e.ties); hearts.push(e.core); });
        add(group, copper, M.copper, false); add(group, ties, M.ties, false); add(group, hearts, M.heart);
      }
      add(G.stator, statorCore(coreFixed), M.core); winding(G.stator, turns, true);
      add(G.statorCover, statorCore(OPEN.core), M.core); winding(G.statorCover, OPEN.turns, false);

      /* end shields and bearings */
      function bearing(x, cast, st, dir) {
        cast.push(lathe(rect(x - 0.16, x + 0.16, 0.79, 0.93, 0.035), 72));
        cast.push(tint(lathe(rect(x - 0.19, x + 0.19, 0.74, 0.83, 0.03), 72), '#dfe2e4'));
        st.push(lathe(rect(x - 0.13, x + 0.13, 0.655, 0.75, 0.02), 72), lathe(rect(x - 0.13, x + 0.13, 0.42, 0.515, 0.02), 72));
        st.push(tint(lathe(rect(x - 0.05, x + 0.05, 0.56, 0.61, 0.01), 48), '#6d5a35'));
        for (var q = 0; q < 13; q++) { var ball = new T.SphereGeometry(0.078, 16, 12), p = polar(x + dir * 0.03, 0.585, q * 360 / 13); ball.translate(p[0], p[1], p[2]); st.push(ball); }
      }
      function arms(x, list, cast, steelList, dir) {
        list.forEach(function (a) {
          cast.push(place(box(0.13, 0.9, 0.17, 0.045, 3), x, 1.38, a)); cast.push(place(box(0.24, 0.84, 0.06, 0.025), x - dir * 0.03, 1.36, a));
          cast.push(place(box(0.2, 0.18, 0.34, 0.05, 3), x, 1.8, a));
        });
      }
      var cast = [], st = [], cut = [];
      flange(-1, fixed, cast, st, cut); bearing(-1.68, cast, st, -1); arms(-1.6, [285, 338, 28], cast, st, -1);
      add(G.de, cast, M.cast); add(G.de, st, M.steel); add(G.de, cut, M.cut);
      cast = []; st = []; flange(-1, OPEN.shell, cast, st);
      cast.push(lathe([[-1.6, 0.96], [-1.52, 0.96], [-1.5, 1.8], [-1.6, 1.8], [-1.66, 1.62], [-1.7, 1.1]], 90));
      for (i = 0; i < 16; i++) cast.push(place(box(0.1, 0.56, 0.05, 0.02), -1.7, 1.36, i * 22.5));
      add(G.deCover, cast, M.cast); add(G.deCover, st, M.steel);
      cast = []; st = []; cut = []; flange(1, fixed, cast, st, cut); bearing(1.68, cast, st, 1); arms(1.6, [55, 85, 250], cast, st, 1);
      var web = [[1.52, 0.96], [1.6, 0.96], [1.68, 1.1], [1.66, 1.62], [1.6, 1.8], [1.52, 1.8]];
      cast.push(tint(sweep(web, 262, 402, 50, 'skin'), IRON)); cut.push(sweep(web, 262, 402, 50, 'caps'));
      add(G.nde, cast, M.cast); add(G.nde, st, M.steel); add(G.nde, cut, M.cut);
      cast = []; st = []; flange(1, OPEN.shell, cast, st); cast.push(sweep(web, 42, 262, 72, 'all')); add(G.ndeCover, cast, M.cast); add(G.ndeCover, st, M.steel);

      /* brush gear, fixed to the frame */
      var brass = [], dark = [], lead = [];
      [2.2, 2.56].forEach(function (x, id) {
        [128, 308].forEach(function (a) {
          dark.push(tint(place(box(0.15, 0.24, 0.2, 0.012), x, 0.68, a), '#24262a'));
          [-1, 1].forEach(function (z) { var side = box(0.2, 0.3, 0.035, 0.012), cap = box(0.035, 0.3, 0.27, 0.012); side.translate(0, 0, z * 0.12); cap.translate(z * 0.095, 0, 0); brass.push(tint(place(side, x, 0.82, a), '#c79a4a'), tint(place(cap, x, 0.82, a), '#c79a4a')); });
          var coil = []; for (var n = 0; n <= 60; n++) { var w = n / 60 * TAU * 6; coil.push([Math.cos(w) * 0.05, n / 60 * 0.2, Math.sin(w) * 0.05]); }
          brass.push(tint(place(wire(coil, 0.011, 5, false), x, 0.92, a), '#d9d3c4')); brass.push(tint(place(box(0.2, 0.03, 0.27, 0.01), x, 1.13, a), '#c79a4a'));
          var tail = []; for (n = 0; n <= 12; n++) { var t = n / 12; tail.push([t * 0.02, 1.13 - 0.36 * t + 0.16 * Math.sin(Math.PI * t), 0.1 + 0.14 * Math.sin(Math.PI * t)]); }
          lead.push(place(wire(tail, 0.018, 6, false), x, 0, a));
        });
      });
      [128, 308].forEach(function (a) {
        [-1, 1].forEach(function (z) { var rod = alongX(cyl(0.03, 0.03, 1.2, 14)); rod.translate(0, 0, z * 0.17); brass.push(tint(place(rod, 2.24, 0.93, a), '#c9ced2')); });
        dark.push(tint(place(box(0.12, 0.26, 0.52, 0.03), 1.86, 0.98, a), '#3a2019'), tint(place(box(0.1, 0.2, 0.46, 0.03), 2.78, 0.96, a), '#3a2019'));
      });
      add(G.brush, brass, M.brass); add(G.brush, dark, M.dark); add(G.brush, lead, M.copper);

      /* shaft, slip rings, key: shared by every rotor */
      var c = 0.025, shaft = [[-3.3, 0], [-3.3, 0.05], [-3.24, 0.09], [-3.3, 0.1], [-3.3, 0.27], [-3.26, 0.31], [-2.42, 0.31], [-2.4, 0.33], [-2.4, 0.36], [-2.4 + c, 0.385], [-1.98, 0.385], [-1.95, 0.41], [-1.95, 0.42], [-1.5, 0.42], [-1.5, 0.5], [-1.5 + c, 0.53], [-1.26, 0.53], [-1.24, 0.51], [-1.24, 0.44],
        [1.24, 0.44], [1.24, 0.5], [1.27, 0.53], [1.5, 0.53], [1.5, 0.42], [1.92, 0.42], [1.95, 0.39], [2.8, 0.39], [2.8, 0.3], [2.83, 0.28], [2.98, 0.28], [3, 0.26], [3, 0]];
      var sh = [lathe(shaft, 96)], key = box(0.6, 0.1, 0.13, 0.03, 3); sh.push(tint(place(key, -2.86, 0.325, 90), '#8d9398'));
      sh.push(tint(lathe(rect(-1.46, -1.28, 0.4, 0.6, 0.03), 72), '#c4c8cb'), tint(lathe(rect(-1.2, -1.02, 0.38, 0.5, 0.03), 72), '#8b9196'));
      add(spin, sh, M.steel);
      add(spin, [2.2, 2.56].map(function (x) { return tint(lathe([[x - 0.12, 0.42], [x + 0.12, 0.42], [x + 0.12, 0.535], [x + 0.095, 0.56], [x + 0.02, 0.56], [x + 0.012, 0.55], [x - 0.012, 0.55], [x - 0.02, 0.56], [x - 0.095, 0.56], [x - 0.12, 0.535]], 80), '#d8a13f'); }), M.brass);
      add(spin, [tint(lathe(rect(1.98, 2.77, 0.38, 0.44, 0.01), 64), '#4a1d14'), tint(lathe(rect(2.34, 2.42, 0.4, 0.62, 0.015), 64), '#4a1d14')], M.dark);

      /* ground */
      var blob = new T.Mesh(new T.PlaneGeometry(6.4, 7), M.blob); blob.rotation.x = -Math.PI / 2; blob.position.y = FLOOR + 0.002; blob.renderOrder = -2; G.frame.add(blob);
      // Baked occlusion on the base plate, under the machine.
      var under = new T.Mesh(new T.PlaneGeometry(4.3, 4.5), M.under); under.rotation.x = -Math.PI / 2; under.position.y = FLOOR + 0.2; G.frame.add(under);
      var floor = new T.Mesh(new T.PlaneGeometry(40, 40), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; floor.renderOrder = -3; scene.add(floor);
    }
    build();

    /* rotors are made on first use and kept */
    var rotors = {}, shown = 0;
    function useRotor(p) {
      if (!ROTOR[p]) p = 4; if (shown === p) return;
      if (!rotors[p]) {
        var parts = rotorParts(p, lite), g = new T.Group(); add(g, parts.steel, M.steel); add(g, parts.paint, M.paint); add(g, parts.copper, M.field, false);
        var gl = add(g, parts.glyph, M.glyph, false); gl.renderOrder = 1; var fl = add(g, parts.flux, M.flux, false); fl.receiveShadow = false; fl.renderOrder = 3; g.userData.flux = fl; spin.add(g); rotors[p] = g;
      }
      Object.keys(rotors).forEach(function (k) { rotors[k].visible = Number(k) === p; }); shown = p;
    }

    /* motor overlay: stator field arrows, rotor N axis and the lag between them */
    var guide = new T.Group(), fieldSpin = new T.Group(), lagSpin = new T.Group(), OX = -1.98; G.rotor.add(guide); guide.add(fieldSpin, lagSpin);
    var arrows = {}, wedge = new T.Mesh(new T.BufferGeometry(), M.wedge); wedge.renderOrder = 20; wedge.frustumCulled = false; lagSpin.add(wedge);
    function arrowSet(pairs) {
      if (!arrows[pairs]) {
        var a = [], b = [];
        for (var i = 0; i < pairs; i++) {
          var deg = i * 360 / pairs, stem = box(0.03, 0.42, 0.06, 0.01), tip = cyl(0.12, 0, 0.27, 20);
          a.push(place(stem, OX, 1.17, deg), place(tip, OX, 1.5, deg)); b.push(place(box(0.03, 0.5, 0.034, 0.01), OX, 1.21, deg), place(new T.SphereGeometry(0.068, 16, 12), OX, 1.47, deg));
        }
        var A = new T.Mesh(merge(a), M.fieldArrow), B = new T.Mesh(merge(b), M.rotorArrow); A.renderOrder = 22; B.renderOrder = 21; fieldSpin.add(A); lagSpin.add(B); arrows[pairs] = [A, B];
      }
      Object.keys(arrows).forEach(function (k) { arrows[k].forEach(function (m) { m.visible = Number(k) === pairs; }); });
    }
    var wedgeKey = '';
    function setWedge(pairs, mech) {
      var key = pairs + ':' + mech.toFixed(2); if (key === wedgeKey) return; wedgeKey = key;
      var p = [], n = 20;
      for (var i = 0; i < pairs; i++) for (var j = 0; j < n; j++) {
        var a = i * 360 / pairs + mech * j / n, b = i * 360 / pairs + mech * (j + 1) / n, P = polar(OX, 1.0, a), Q = polar(OX, 1.36, a), R = polar(OX, 1.36, b), S = polar(OX, 1.0, b);
        p.push.apply(p, P.concat(Q, R, P, R, S));
      }
      wedge.geometry.dispose(); wedge.geometry = new T.BufferGeometry(); wedge.geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    }

    /* lights */
    var key = new T.DirectionalLight(), fill = new T.DirectionalLight(), rim = new T.DirectionalLight(); // colour, strength and place come from the look
    key.castShadow = true;
    key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.025; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = -7.5; sc.right = 7.5; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 24; scene.add(key, fill, rim);

    /* theme */
    var envs = {}, style = 0, light = false;
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      var look = LOOKS[next]; style = next; light = style === 2;
      if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure;
      stage.className = look.css + (small ? ' mx-small' : ''); stage.style.background = look.back; sized = false;
      lamp(key, look.key); lamp(fill, look.fill); lamp(rim, look.rim); finish(look.parts);
      M.floor.opacity = look.floor; M.blob.opacity = look.blob; M.under.opacity = look.under;
      M.flux.color.set(look.flux[0]); M.flux.blending = look.flux[1] ? T.NormalBlending : T.AdditiveBlending; M.flux.needsUpdate = true;
      M.rotorArrow.color.set(look.rotorArrow);
    }

    /* callouts */
    var LABELS = [
      ['Ribbed cast frame', 'frame', polar(0.75, 2.1, 90), 1, 0, 1], ['Stator end turns', 'stator', polar(-1.3, 1.62, 72), 1], ['Laminated stator core', 'stator', polar(0.3, 1.63, 109), 0],
      ['Rotor pole, N and S', 'rotor', polar(0.1, 1.17, 165), 1, { deg: 165, r: 1.17, x: -0.05, reach: function (R) { return R.span / 2 - 5; } }], ['Air gap', 'stator', polar(0.35, 1.2, 222), 0, 0, 0, 1], ['DC field winding', 'rotor', polar(-0.9, 0.82, 215), 0, { deg: 200, r: 0.83, x: -0.86, reach: function (R) { return Math.atan(R.half / 0.83) / RAD; } }],
      ['Slip rings', 'rotor', polar(2.56, 0.56, 160), 1], ['Carbon brushes', 'brush', polar(2.56, 0.86, 128), 0], ['Bearing', 'de', polar(-1.84, 0.7, 250), 0, 0, 1], ['Shaft, drive end', 'rotor', polar(-2.95, 0.3, 225), 1, 0, 1]
    ].map(function (l) {
      var div = document.createElement('div'); div.className = 'mx-lab'; div.textContent = l[0]; layer.appendChild(div);
      var line = document.createElementNS(NS, 'path'), dot = document.createElementNS(NS, 'circle');
      line.setAttribute('fill', 'none'); line.setAttribute('stroke', 'currentColor'); line.setAttribute('stroke-width', '1.2'); dot.setAttribute('r', '2.8'); dot.setAttribute('fill', 'currentColor'); svg.appendChild(line); svg.appendChild(dot);
      return { div: div, line: line, dot: dot, group: G[l[1]], at: new T.Vector3().fromArray(l[2]), main: l[3], pole: l[4], outer: !!l[5], gap: !!l[6], side: 0, w: 0, h: 0, x: 0, y: 0, on: true };
    });
    var small = false, sized = false, tmp = new T.Vector3();
    function layout(show) {
      layer.style.visibility = 'visible'; svg.style.display = show ? '' : 'none';
      LABELS.forEach(function (l) { var on = show && (!small || !!l.main) && (l.outer || now.cover > 0.5 || now.explode > 0.5) && !(l.gap && now.explode > 0.3); if (on !== l.on) { l.on = on; l.div.style.display = on ? '' : 'none'; l.line.style.display = l.dot.style.display = on ? '' : 'none'; if (on) l.w = 0; } });
      if (!show) return;
      if (!sized) { LABELS.forEach(function (l) { l.w = 0; }); sized = true; }
      var sides = [[], []];
      LABELS.forEach(function (l) {
        if (!l.on) return;
        if (!l.w) { l.w = l.div.offsetWidth; l.h = l.div.offsetHeight; }
        tmp.copy(l.at).applyMatrix4(l.group.matrixWorld).project(camera); l.x = (tmp.x + 1) / 2 * W; l.y = (1 - tmp.y) / 2 * H; l.dx = l.x; l.dy = l.y;
        if (l.pole) { // the dot rides on the pole nearest the viewer while the text stays put
          var q = l.pole, pitch = 360 / shown, near = prev.angle + Math.round((q.deg - prev.angle) / pitch) * pitch, reach = q.reach(ROTOR[shown]); near = clamp(q.deg, near - reach, near + reach);
          tmp.fromArray(polar(q.x, q.r, near)).applyMatrix4(l.group.matrixWorld).project(camera); l.dx = (tmp.x + 1) / 2 * W; l.dy = (1 - tmp.y) / 2 * H;
        }
        if (!l.side || Math.abs(l.x - W / 2) > W * 0.05) l.side = l.x < W / 2 ? -1 : 1;
        sides[l.side < 0 ? 0 : 1].push(l);
      });
      sides.forEach(function (list, id) {
        if (!list.length) return;
        list.sort(function (a, b) { return a.y - b.y; });
        var widest = Math.max.apply(null, list.map(function (l) { return l.w; })), under = stateBox.style.display !== 'none' && (id === 0 || 12 + stateBox.offsetWidth + 10 > W - 10 - widest);
        var top = 12, bottom = H - foot - (under ? 16 + stateBox.offsetHeight : 8), gap = small ? 5 : 9, y = top, i;
        list.forEach(function (l) { l.ty = clamp(l.y - l.h / 2 + (l.y < H * 0.45 ? -H * 0.07 : H * 0.05), top, bottom - l.h); });
        // Keep the text apart, and never let it sit on the dot of any callout.
        function covers(l, ty) {
          var x = id === 0 ? 10 : W - 10 - l.w;
          return LABELS.filter(function (o) { return o.on && o.dx > x - 5 && o.dx < x + l.w + 5 && o.dy > ty - 5 && o.dy < ty + l.h + 5; })[0];
        }
        for (i = 0; i < list.length; i++) {
          var l = list[i], tries = 0, hit; l.ty = Math.max(l.ty, y);
          while (tries++ < 8 && (hit = covers(l, l.ty))) l.ty = hit.dy + 6;
          y = l.ty + l.h + gap;
        }
        y = bottom;
        for (i = list.length - 1; i >= 0; i--) {
          l = list[i]; tries = 0;
          if (l.ty > y - l.h) { l.ty = y - l.h; while (tries++ < 8 && (hit = covers(l, l.ty))) l.ty = hit.dy - l.h - 6; }
          y = l.ty - gap;
        }
        list.forEach(function (l) {
          var x = id === 0 ? 10 : W - 10 - l.w, cy = l.ty + l.h / 2, edge = id === 0 ? x + l.w : x, elbow = edge + (id === 0 ? 1 : -1) * 12;
          // A part directly above or below its own text gets a leader from the text edge, not back across it.
          if (id === 0 ? l.dx < elbow : l.dx > elbow) { edge = elbow = clamp(l.dx, x + 8, x + l.w - 8); cy = l.dy < l.ty ? l.ty : l.ty + l.h; }
          l.div.style.transform = 'translate(' + x.toFixed(1) + 'px,' + l.ty.toFixed(1) + 'px)';
          l.line.setAttribute('d', 'M' + edge.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + elbow.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + l.dx.toFixed(1) + ' ' + l.dy.toFixed(1));
          l.dot.setAttribute('cx', l.dx.toFixed(1)); l.dot.setAttribute('cy', l.dy.toFixed(1));
        });
      });
    }

    /* framing: fit the real silhouette. The course buttons sit outside the picture, so foot stays 0 */
    var W = 0, H = 0, foot = 0, dirtySize = true, fitDist = 10, fitTarget = new T.Vector3(), probe = new T.PerspectiveCamera(27, 1, 0.5, 80), framed = false;
    var SHIFT = { frame: 1.55, frameCover: 1.55, stator: 0, statorCover: 0, de: -2.75, deCover: -3.6, nde: 2.5, ndeCover: 2.5, brush: 3.1, rotor: -1.85 };
    function silhouette(e) {
      var out = [], a, add2 = function (x, y, z) { out.push(new T.Vector3(x, y, z)); };
      [-1.7, 1.7].forEach(function (x) { [-1.97, 1.97].forEach(function (z) { add2(x + e * SHIFT.frame, FLOOR, z); }); });
      for (a = 0; a < 360; a += 30) { var p = polar(0, 2.18, a); add2(-1.65 + e * SHIFT.de, p[1], p[2]); add2(1.65 + e * SHIFT.nde, p[1], p[2]); }
      add2(-3.3 + e * SHIFT.rotor, 0.3, 0); add2(-3.3 + e * SHIFT.rotor, -0.3, 0); add2(2.85 + e * SHIFT.brush, 0.9, 0); add2(2.85 + e * SHIFT.brush, -0.9, 0); add2(e * SHIFT.frame, 2.34, 0); return out;
    }
    function fit(e) {
      var pts = silhouette(e), halfW = 1 - 2 * 12 / W, halfH = 1 - (24 + foot) / H, target = new T.Vector3(e * 0.4, -0.2, 0), dist = 14, v = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
      halfW = Math.max(0.5, halfW); halfH = Math.max(0.4, halfH); probe.fov = camera.fov; probe.aspect = W / H; probe.updateProjectionMatrix();
      for (var i = 0; i < 14; i++) {
        probe.position.copy(target).addScaledVector(HOME, dist); probe.lookAt(target); probe.updateMatrixWorld(true);
        var x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        pts.forEach(function (p) { v.copy(p).project(probe); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
        var hh = Math.tan(probe.fov * RAD / 2) * dist; right.setFromMatrixColumn(probe.matrixWorld, 0); up.setFromMatrixColumn(probe.matrixWorld, 1);
        target.addScaledVector(right, (x0 + x1) / 2 * hh * probe.aspect).addScaledVector(up, (y0 + y1) / 2 * hh);
        dist = clamp(dist * Math.max((x1 - x0) / 2 / halfW, (y1 - y0) / 2 / halfH), 4, 60);
      }
      return { dist: dist, target: target };
    }
    function reframe(e, home) {
      var next = fit(e), dir = home || !framed ? HOME.clone() : camera.position.clone().sub(controls.target), len = dir.length(), ratio = home || !framed ? 1 : len / fitDist;
      if (home || !framed) controls.target.copy(next.target); else controls.target.add(next.target).sub(fitTarget);
      dir.normalize(); fitDist = next.dist; fitTarget.copy(next.target);
      controls.minDistance = fitDist * 0.35; controls.maxDistance = fitDist * 1.7;
      camera.position.copy(controls.target).addScaledVector(dir, clamp(fitDist * ratio, controls.minDistance, controls.maxDistance)); camera.lookAt(controls.target); framed = true; dirty = true;
    }
    function resize() {
      dirtySize = false; W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return;
      stateBox.style.bottom = foot + 8 + 'px';
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.6 : 2)); renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.setViewOffset(W, H, 0, foot / 2, W, H); camera.updateProjectionMatrix();
      small = W < 560; sized = false; stage.classList.toggle('mx-small', small); reframe(smooth(now.explode)); dirty = true;
    }
    var watcher = window.ResizeObserver ? new ResizeObserver(function () { dirtySize = true; }) : null, onWin = function () { dirtySize = true; };
    if (watcher) watcher.observe(host); window.addEventListener('resize', onWin);

    /* state that eases */
    var now = { explode: 0, cover: 0, field: 0, lag: 0 }, began = false, dirty = true, lost = false, signature = '', homeNext = false, glide = null, prev = { mode: '', held: true, poles: 0, angle: 0 }, slip = 0, live = true;
    function smooth(t) { return t * t * (3 - 2 * t); }
    function towards(name, goal, seconds, dt, jump) {
      var v = now[name]; if (v === goal) return false;
      if (jump) now[name] = goal; else { var step = dt / seconds; now[name] = Math.abs(goal - v) <= step ? goal : v + Math.sign(goal - v) * step; }
      return true;
    }
    function onChange() { dirty = true; }
    function onDown() { glide = null; el.style.cursor = 'grabbing'; } function onUp() { el.style.cursor = 'grab'; }
    controls.addEventListener('change', onChange); el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    function onLost(e) { e.preventDefault(); lost = true; }
    function onBack() { lost = false; envs = {}; /* the old targets died with the old context */ style = 0; dirty = true; }
    el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);

    function arrange(e, c) {
      Object.keys(SHIFT).forEach(function (n) { G[n].position.set(SHIFT[n] * e, 0, 0); });
      // Covers slide off towards the viewer, or along the shaft at the drive end, then disappear.
      var away = polar(0, 1, 168), far = c * 4.2;
      ['frameCover', 'statorCover', 'ndeCover'].forEach(function (n, i) { G[n].position.y += away[1] * far * (1 - i * 0.12); G[n].position.z += away[2] * far * (1 - i * 0.12); G[n].visible = c < 0.985; });
      G.deCover.position.x -= c * 3; G.deCover.visible = c < 0.985;
    }

    function update(s, d, view, dt) {
      if (!live || lost || !s || !d) return;
      view = view || {}; dt = clamp(Number(dt) || 0, 0, 0.1);
      // A new style may also reshape the stage. Measure it on this frame; reframing keeps the viewer's own orbit, zoom and pan.
      var wanted = styleOf(view); if (style !== wanted) { setTheme(wanted); dirtySize = dirty = true; }
      if (dirtySize || W < 2 || H < 2) { resize(); if (W < 2 || H < 2) { dirtySize = true; return; } }
      var jump = !!view.reduced || !began, poles = ROTOR[d.poles] ? d.poles : 4, pairs = poles / 2, motor = s.machine === 'motor', lab = view.labels !== false;
      controls.enableDamping = !view.reduced;

      /* eased quantities */
      var moved = towards('explode', view.exploded ? 1 : 0, 0.9, dt, jump);
      if (towards('cover', view.cutaway === false ? 0 : 1, 0.8, dt, jump)) dirty = true;
      if (towards('field', clamp((motor ? s.excite : d.field) || 0, 0, 150) / 100, 0.6, dt, jump)) dirty = true;
      if (towards('lag', d.held ? d.lag : 0, 1 / 90, dt, jump || !motor || !d.held)) dirty = true; // 90 electrical degrees a second
      if (moved) { reframe(smooth(now.explode)); dirty = true; }
      if (homeNext) {
        homeNext = false; var from = camera.position.clone(), fromTarget = controls.target.clone(); reframe(smooth(now.explode), true);
        glide = jump ? null : { t: 0, dir: from.clone().sub(fromTarget).normalize(), len: from.distanceTo(fromTarget), target: fromTarget };
      }
      arrange(smooth(now.explode), smooth(now.cover));

      /* rotor angle. The motor rotor follows the field; if it cannot, it stalls and rocks as the field sweeps past. */
      var fieldAt = s.phase || 0, target = !motor ? d.shaftTurn : d.held ? fieldAt - now.lag / pairs : 7 / pairs * Math.sin(pairs * fieldAt * RAD);
      if (began && poles === prev.poles && (prev.mode !== s.machine || (motor && prev.held !== d.held))) slip = wrap(prev.angle - target);
      if (jump || poles !== prev.poles) slip = 0; else if (slip) { slip *= Math.exp(-dt * 5); if (Math.abs(slip) < 0.05) slip = 0; dirty = true; }
      var angle = target + slip; prev.mode = s.machine; prev.held = d.held; prev.poles = poles; prev.angle = angle;
      useRotor(poles); spin.rotation.x = angle * RAD;

      /* excitation */
      var x = now.field, glow = Math.min(x, 1.5);
      M.field.emissiveIntensity = 0.085 * glow * glow; M.brass.emissiveIntensity = 0.05 * glow; M.flux.opacity = clamp(glow * (light ? 0.75 : 0.62), 0, 0.95);
      rotors[poles].userData.flux.visible = glow > 0.01;

      /* motor guides */
      guide.visible = motor; stateBox.style.display = motor ? '' : 'none';
      if (motor) {
        arrowSet(pairs); fieldSpin.rotation.x = fieldAt * RAD; lagSpin.rotation.x = angle * RAD; wedge.visible = d.held && now.lag > 0.2 && !slip; if (d.held) setWedge(pairs, now.lag / pairs);
        var bad = !d.held, tone = bad ? (light ? '#c63a22' : '#ff6a50') : LOOKS[style].guide; M.fieldArrow.color.set(tone); M.wedge.color.set(tone);
        var text = bad ? (small ? 'Lost step: field slips past rotor' : 'Lost step: the stator field slips past the rotor') : (small ? 'In step: rotor lag ' : 'In step: rotor lags the field by ') + Math.round(d.lag) + '\u00b0 electrical' + (pairs > 1 && !small ? ' (' + (d.lag / pairs).toFixed(1) + '\u00b0 on the shaft)' : '');
        if (stateBox.dataset.text !== text) { stateBox.dataset.text = text; stateBox.textContent = text; var note = document.createElement('div'); note.textContent = 'Arrow: stator field. Pin: rotor N pole.'; note.style.cssText = 'font-weight:500;opacity:.82'; stateBox.appendChild(note); stateBox.classList.toggle('mx-lost', bad); }
      }
      began = true;

      if (glide) { // ease home, and give way as soon as the user takes hold
        glide.t = Math.min(1, glide.t + dt / 0.6); var g = smooth(glide.t), way = glide.dir.clone().lerp(HOME, g); if (way.lengthSq() < 0.01) way.copy(HOME);
        controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(way.normalize(), glide.len + (fitDist - glide.len) * g); dirty = true; if (glide.t >= 1) glide = null;
      }
      controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > 2.2) { tmp.copy(controls.target).sub(fitTarget).multiplyScalar(2.2 / pan - 1); controls.target.add(tmp); camera.position.add(tmp); dirty = true; }
      var sig = [angle.toFixed(3), motor ? fieldAt.toFixed(3) : '', poles, motor, d.held, lab, x].join('|');
      if (sig !== signature) { signature = sig; dirty = true; }
      if (!dirty) return; dirty = false; // paused and untouched: keep the last frame
      renderer.render(scene, camera); layout(lab);
    }

    return {
      update: update,
      reset: function () { homeNext = true; slip = 0; dirty = true; },
      dispose: function () {
        if (!live) return; live = false;
        if (watcher) watcher.disconnect(); window.removeEventListener('resize', onWin); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
        el.removeEventListener('pointerdown', onDown); el.removeEventListener('webglcontextlost', onLost); el.removeEventListener('webglcontextrestored', onBack);
        controls.removeEventListener('change', onChange); controls.dispose();
        scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); all.forEach(function (m) { m.dispose(); });
        Object.keys(tx).forEach(function (k) { tx[k].dispose(); }); Object.keys(envs).forEach(function (k) { envs[k].dispose(); });
        key.shadow.dispose(); renderer.dispose(); [css, stage].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
      }
    };
  };
})();
