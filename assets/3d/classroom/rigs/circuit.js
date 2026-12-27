/* LESSON-AC-05 and LESSON-AC-06 Studio v1. Switchable parallel RLC board and variable core tuning bench, original procedural geometry on local Three.js r188.
   window.createCircuit(host, id) -> { update(s, d, view, dt), tap(x, y, w, h, s, d), reset(), dispose() }, or null when 3D is not available.
   s is the lesson store, d is spec.model(s), view = { style: 1|2|3, labels, exploded, cutaway, reduced }, dt is seconds.
   tap takes CSS pixels measured from the top left of the host, with the host's width and height. It returns a store patch, {} when nothing was hit.
     ac-05: tap a branch, its switch or its label -> { inR | inL | inC: 'in' | 'out' }
     ac-06: tap an empty socket to add 25 microfarads, a fitted can to take 25 away -> { micro: 50..200 }. Tap a bank fuse -> { fuse: 'whole' | 'blown' }
   d.scene picks what stands on the bench. Each scene is built once, when it is first asked for, and all share one renderer:
     parallel  three switched branches, for LESSON-AC-05 and for the parallel resonance circuit of LESSON-AC-06 (d.tank)
     mixed     R1 and XL1 in series feeding R2 beside XC2, with d.focus 'pair' or 'whole'
     bench     the series tuning bench
     neutral   three electronic loads sharing one neutral
     bank      a drive and LED lights on the same bars as a fused capacitor bank
   Every amp, volt, ohm and hertz shown comes from s and d. Nothing electrical is worked out again here.
   X runs left to right, Y is up, Z comes towards the viewer. Bench top is Y = 0. Active is red, neutral is light blue.
   Illustrative teaching model, not to scale. Live parts are uncovered so they can be seen. The mH scale is even only to match the slider. */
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
  // Same rounding as the lessons, so the 3D labels and the page readout always agree.
  function num(v, places) {
    var t = v.toFixed(places === undefined ? 2 : places);
    if (t.indexOf('.') >= 0) t = t.replace(/0+$/, '').replace(/\.$/, '');
    return t === '-0' ? '0' : t;
  }
  function fmt(v, dp) {
    var bits = Math.abs(v).toFixed(dp || 0).split('.');
    if (bits[0].length > 4) bits[0] = bits[0].replace(/\B(?=(\d{3})+$)/g, '\u00a0');
    return (v < 0 && Number(bits.join('.')) !== 0 ? '\u2212' : '') + bits.join('.');
  }
  // Angles about the X axis: 90 is up, 180 is towards the viewer.
  function polar(x, r, deg) { return [x, r * Math.sin(deg * RAD), -r * Math.cos(deg * RAD)]; }

  /* ---------- geometry kit, the same methods as rigs/cage.js: every piece is position, normal, uv, color so pieces merge by material ---------- */
  function Builder() { this.p = []; this.n = []; this.u = []; }
  Builder.prototype.tri = function (a, b, c, na, nb, nc, ua, ub, uc) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    if (fx * fx + fy * fy + fz * fz < 1e-18) return;
    if (fx * (na[0] + nb[0] + nc[0]) + fy * (na[1] + nb[1] + nc[1]) + fz * (na[2] + nb[2] + nc[2]) < 0) { // wind to agree with the wanted normals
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
  function rect(x0, x1, r0, r1, c) {
    if (!c) return [[x0, r0], [x1, r0], [x1, r1], [x0, r1]];
    if (r0 < 1e-6) return [[x0, 0], [x1, 0], [x1, r1 - c], [x1 - c, r1], [x0 + c, r1], [x0, r1 - c]];
    return [[x0 + c, r0], [x1 - c, r0], [x1, r0 + c], [x1, r1 - c], [x1 - c, r1], [x0 + c, r1], [x0, r1 - c], [x0, r0 + c]];
  }
  // Sweep a closed (x, r) profile about the X axis. byX maps the texture along the axis, for laminations.
  function sweep(profile, a0, a1, segs, byX) {
    var b = new Builder(), area = 0, i, j, m = profile.length, full = Math.abs(a1 - a0) >= 359.9, run = 0;
    for (i = 0; i < m; i++) { var p = profile[i], q = profile[(i + 1) % m]; area += p[0] * q[1] - q[0] * p[1]; }
    var way = area >= 0 ? 1 : -1;
    for (i = 0; i < m; i++) {
      var s = profile[i], e = profile[(i + 1) % m], dx = e[0] - s[0], dr = e[1] - s[1], len = Math.sqrt(dx * dx + dr * dr);
      if (len < 1e-6 || (s[1] < 1e-6 && e[1] < 1e-6)) continue;
      var nx = way * dr / len, nr = -way * dx / len;
      for (j = 0; j < segs; j++) {
        var A = a0 + (a1 - a0) * j / segs, B = a0 + (a1 - a0) * (j + 1) / segs, nA = polar(nx, nr, A), nB = polar(nx, nr, B);
        var v0 = byX ? s[0] : run, v1 = byX ? e[0] : run + len, uA = A * RAD, uB = B * RAD;
        var P = polar(s[0], s[1], A), Q = polar(e[0], e[1], A), R = polar(e[0], e[1], B), S = polar(s[0], s[1], B);
        b.tri(P, Q, R, nA, nA, nB, [uA, v0], [uA, v1], [uB, v1]); b.tri(P, R, S, nA, nB, nB, [uA, v0], [uB, v1], [uB, v0]);
      }
      run += len;
    }
    if (!full) {
      var src = way > 0 ? profile : profile.slice().reverse(), faces = T.ShapeUtils.triangulateShape(src.map(function (v) { return new T.Vector2(v[0], v[1]); }), []);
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
  function lathe(profile, segs, byX) { return sweep(profile, 0, 360, segs || 48, byX); }
  // Round wire through a list of points, with parallel transported frames and capped ends.
  function wire(pts, r, sides, closed) {
    var b = new Builder(), n = pts.length, rings = [], tans = [], i, j, up = null, run = 0, v = pts.map(function (a) { return new T.Vector3(a[0], a[1], a[2]); });
    for (i = 0; i < n; i++) {
      var back = closed ? v[(i + n - 1) % n] : v[Math.max(0, i - 1)], next = closed ? v[(i + 1) % n] : v[Math.min(n - 1, i + 1)], t = next.clone().sub(back).normalize();
      if (!up) up = Math.abs(t.y) < 0.8 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
      up = up.clone().addScaledVector(t, -up.dot(t)).normalize();
      var side = t.clone().cross(up), ring = [];
      for (j = 0; j <= sides; j++) {
        var a = TAU * j / sides, c = Math.cos(a), s = Math.sin(a), nn = [up.x * c + side.x * s, up.y * c + side.y * s, up.z * c + side.z * s];
        ring.push({ n: nn, p: [v[i].x + nn[0] * r, v[i].y + nn[1] * r, v[i].z + nn[2] * r], u: [j / sides, run] });
      }
      rings.push(ring); tans.push(t); if (i + 1 < n) run += v[i].distanceTo(v[i + 1]);
    }
    if (closed) rings.push(rings[0]); // loops here are flat, so the frame comes back to where it started
    for (i = 0; i + 1 < rings.length; i++) for (j = 0; j < sides; j++) {
      var A = rings[i][j], B = rings[i + 1][j], C = rings[i + 1][j + 1], D = rings[i][j + 1];
      b.tri(A.p, B.p, C.p, A.n, B.n, C.n, A.u, B.u, C.u); b.tri(A.p, C.p, D.p, A.n, C.n, D.n, A.u, C.u, D.u);
    }
    if (!closed) [[0, -1], [n - 1, 1]].forEach(function (cap) {
      var t = tans[cap[0]], nrm = [t.x * cap[1], t.y * cap[1], t.z * cap[1]], ring = rings[cap[0]];
      for (j = 0; j < sides; j++) b.tri(pts[cap[0]], ring[j].p, ring[j + 1].p, nrm, nrm, nrm, [0.5, 0.5], [0, 0], [1, 0]);
    });
    return b.done();
  }
  function bend(pts, n) { return new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }), false, 'centripetal').getPoints(n || 24).map(function (p) { return [p.x, p.y, p.z]; }); }
  function plain(g) {
    var out = g.index ? g.toNonIndexed() : g; if (out !== g) g.dispose();
    Object.keys(out.attributes).forEach(function (k) { if (['position', 'normal', 'uv', 'color'].indexOf(k) < 0) out.deleteAttribute(k); });
    out.clearGroups(); return out;
  }
  function tint(g, colour, gain) {
    g = plain(g);
    var c = new T.Color(colour || '#ffffff'), n = g.attributes.position.count, a = new Float32Array(n * 3), k = gain === undefined ? 1 : gain;
    for (var i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
  }
  function merge(list) {
    var g = T.BufferGeometryUtils.mergeGeometries(list.map(function (q) { return q.attributes.color ? plain(q) : tint(q); }), false);
    list.forEach(function (q) { q.dispose(); }); return g;
  }
  function box(w, h, d, x, y, z, r) { var g = new T.RoundedBoxGeometry(w, h, d, 2, Math.min(r === undefined ? 0.02 : r, w / 2.01, h / 2.01, d / 2.01)); g.translate(x, y, z); return g; }
  function cyl(r0, r1, h, x, y, z, seg) { var g = new T.CylinderGeometry(r1, r0, h, seg || 24); g.translate(x, y, z); return g; } // upright, y is the middle
  function flat(g) { g = plain(g); g.computeVertexNormals(); return g; }
  function moved(g, x, y, z) { g.translate(x, y, z); return g; }
  function alongY(g) { g.rotateZ(Math.PI / 2); return g; }  // X axis to Y axis. 180 still faces the viewer, 270 is on the right
  function alongZ(g) { g.rotateY(-Math.PI / 2); return g; } // X axis to Z axis. 90 is still up, 0 is on the right
  function bolt(r, x, y, z) { // hex head standing on y
    return [tint(cyl(r * 1.55, r * 1.5, r * 0.28, x, y + r * 0.14, z, 20), '#c9ced2'), tint(flat(cyl(r, r * 0.94, r * 0.8, x, y + r * 0.66, z, 6)), '#b5aa93')];
  }
  function within(a, range) { a = ((a - range[0]) % 360 + 360) % 360; return a < range[1] - range[0]; }
  // A real helix along X, right-handed, starting and finishing at angle a0. Pieces inside the window lift off for the cutaway.
  function helix(half, r, turns, thick, sides, a0, window, steps) {
    var out = { fixed: [], cover: [] }, n = turns * steps, run = [], was = null, rnd = mulberry(11);
    function at(i) { return polar(-half + 2 * half * i / n, r, a0 + 360 * turns * i / n); }
    function flush() { if (run.length > 1) out[was ? 'cover' : 'fixed'].push(tint(wire(run, thick, sides), '#ffffff', 0.84 + rnd() * 0.22)); }
    for (var i = 0; i < n; i++) {
      var open = !!window && within(a0 + 360 * turns * (i + 0.5) / n, window);
      if (open !== was) { flush(); run = [at(i)]; was = open; }
      run.push(at(i + 1));
    }
    flush(); return out;
  }

  /* ---------- canvas textures ---------- */
  var SANS = '"Helvetica Neue",Arial,sans-serif';
  function canvas(w, h, paint) { var c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); return c; }
  function tex(c, colour, rx, ry) {
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    if (colour) t.colorSpace = T.SRGBColorSpace; if (rx) t.repeat.set(rx, ry); return t;
  }
  function textures() {
    var rnd = mulberry(7);
    function stripes(across) { // 16 plates or foils to a repeat
      return function (c, w, h) {
        for (var i = 0; i < 16; i++) {
          var g = 172 + rnd() * 55 | 0, bar = function (a, n, fill) { c.fillStyle = fill; if (across) c.fillRect(a, 0, n, h); else c.fillRect(0, a, w, n); };
          bar(i * 32, 32, 'rgb(' + g + ',' + (g + 2) + ',' + (g + 5) + ')'); bar(i * 32, 8, '#26292c'); bar(i * 32 + 8, 4, 'rgba(255,255,255,.35)');
        }
      };
    }
    return {
      grain: tex(canvas(256, 256, function (c, w, h) {
        c.fillStyle = '#909090'; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 7000; i++) { var g = rnd() * 255 | 0; c.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',.2)'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 0.5 + rnd() * 1.4, 0, 7); c.fill(); }
      }), false, 3, 3),
      brushed: tex(canvas(256, 256, function (c, w, h) { for (var y = 0; y < h; y++) { var g = 150 + rnd() * 70 | 0; c.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; c.fillRect(0, y, w, 1); } }), false, 1, 1.4),
      plates: tex(canvas(8, 512, stripes(false)), true, 1, 1.5), foil: tex(canvas(512, 8, stripes(true)), true, 3.2, 1),
      blob: tex(canvas(256, 256, function (c, w, h) {
        c.filter = 'blur(18px)'; c.fillStyle = 'rgba(0,0,0,1)'; c.fillRect(46, 46, w - 92, h - 92);
        if (c.getImageData(30, 128, 1, 1).data[3] === 0) { // canvas filters missing: fall back to a radial falloff
          c.clearRect(0, 0, w, h); var g = c.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, 126); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        }
      }), true),
      glow: tex(canvas(128, 128, function (c) { var g = c.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), true)
    };
  }

  /* ---------- studio reflections, the same rooms as the motor rigs ---------- */
  function studio(style) {
    var scene = new T.Scene(), items = [], light = style === 2;
    function card(colour, gain, w, h, x, y, z) {
      var m = new T.MeshBasicMaterial({ color: new T.Color(colour).multiplyScalar(gain), side: T.DoubleSide }), g = new T.PlaneGeometry(w, h), o = new T.Mesh(g, m);
      o.position.set(x, y, z); o.lookAt(0, 0, 0); scene.add(o); items.push(g, m);
    }
    var wall = new T.MeshBasicMaterial({ color: style === 1 ? new T.Color('#00383b').multiplyScalar(0.8) : new T.Color(light ? '#b9bdc2' : '#1b1f24').multiplyScalar(light ? 0.72 : 0.62), side: T.BackSide }), room = new T.BoxGeometry(24, 16, 24);
    scene.add(new T.Mesh(room, wall)); items.push(wall, room);
    if (style === 1) {
      card('#00292c', 0.9, 24, 24, 0, -7.6, 0); card('#fdf8f0', 10, 9, 2.6, -2.5, 7.4, 3); card('#f5f4f0', 7, 7, 1, 5, 7, -4); card('#ffffff', 15, 0.8, 9, -9.5, 2.5, 4.5); card('#fff6ec', 11, 1, 9, -4.5, 2, 10.5);
      card('#ffe9d2', 8, 1.4, 8, 8.5, 2, 8); card('#ffd2a6', 3.5, 2.2, 6, -10, 0, -6); card('#e2e9ef', 1.6, 9, 1.2, 1, -3.5, 11); card('#e6eef4', 3.4, 2.6, 7, 8, 3.5, -9); card('#d5b676', 13, 0.9, 9, 11.4, 1, -2.5); card('#d5b676', 11, 0.7, 8, -2, 1.5, -11.5);
    } else {
      var k = light ? 0.8 : 1;
      card(light ? '#8d9197' : '#0b0d10', light ? 0.5 : 0.7, 24, 24, 0, -7.6, 0); card('#fff6ea', 9 * k, 9, 2.2, -2, 7.4, 3); card('#ffffff', 7 * k, 7, 1.1, 5, 7, -4); card('#ffffff', 11 * k, 1.1, 9, -9, 2.5, 5); card('#eaf3ff', 9 * k, 0.8, 9, -4.5, 2, 10.5);
      card('#fff1de', 7 * k, 1.3, 8, 8.5, 2, 8); card('#e6eefa', 8 * k, 1.6, 9, 10.5, 2, -4); card('#ffd2a6', 4 * k, 2.4, 6, -9, 0, -8); card('#dfe8f2', 1.5 * k, 8, 1.2, 2, -3.5, 11);
      if (light) { card('#15181b', 1, 1.3, 9, -7, 1, 8.6); card('#15181b', 1, 1.2, 9, 3.2, 1, 11); }
    }
    return { scene: scene, dispose: function () { items.forEach(function (i) { i.dispose(); }); } };
  }

  /* ---------- the three looks. Every value a look can change is listed for each one. Shapes and sizes never change ---------- */
  var LOOKS = {
    1: { // SJG Lab
      css: 'cc-dark cc-sjg',
      back: 'radial-gradient(115% 105% at 50% 46%,transparent 48%,rgba(0,20,22,.82) 100%),radial-gradient(48% 15% at 50% 82%,rgba(118,190,184,.34) 0,rgba(60,140,138,.16) 52%,transparent 100%),radial-gradient(34% 30% at 88% 30%,rgba(213,182,118,.13) 0,transparent 100%),radial-gradient(56% 58% at 50% 40%,rgba(38,142,142,.72) 0,rgba(8,104,107,.5) 42%,transparent 100%),linear-gradient(#002e31 0,#004c50 46%,#004549 62%,#002a2d 72%,#003f42 86%,#00292c 100%)',
      env: 0.86, exposure: 1.08, key: ['#fff5e6', 3, [-5.5, 8.5, 5.5]], fill: ['#d3e6e4', 0.55, [5, 2, 9]], rim: ['#d5b676', 2, [6, 3.4, -8]],
      floor: 0.6, blob: 0.95, board: '#4a4d50', bead: '#fff3d6', arrow: '#ffab4a', field: '#4fd6d0', volt: '#b79bff', warn: '#ff5a45', idle: '#5c6166', glow: 0.5
    },
    2: { // Light Studio
      css: 'cc-light', back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      env: 0.95, exposure: 1.02, key: ['#fff3e4', 2.5, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.9, [6, 2, 8]], rim: ['#e2ebf7', 1.2, [5, 5, -8]],
      floor: 0.26, blob: 0.6, board: '#6d747a', bead: '#fff7e6', arrow: '#c24a00', field: '#00788a', volt: '#6a45c4', warn: '#d11f1f', idle: '#8d949a', glow: 0.5
    },
    3: { // Graphite and Copper
      css: 'cc-dark', back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      env: 0.8, exposure: 1.05, key: ['#fff3e4', 2.7, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.55, [6, 2, 8]], rim: ['#e2ebf7', 2.4, [5, 5, -8]],
      floor: 0.5, blob: 0.92, board: '#43484d', bead: '#fff3d6', arrow: '#ffa550', field: '#35d6dc', volt: '#b79bff', warn: '#ff5a45', idle: '#565c62', glow: 0.5
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : 3; }
  var RED = '#c62f38', BLUE = '#5fb1d6';

  window.createCircuit = function (host, id) {
    // Null tells the lab to use its own labelled Canvas view.
    if (!T || !host) return null;
    var board = false, S = null, SCENES = {}, lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* ---------- stage and overlay ---------- */
    var FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif', css = document.createElement('style');
    css.textContent = '.cc-stage{position:absolute;inset:0;overflow:hidden}.cc-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}' +
      '.cc-lab{position:absolute;left:0;top:0;white-space:nowrap;padding:3px 8px;border-radius:5px;font:600 12px/1.35 ' + FONT + ';font-variant-numeric:tabular-nums;text-align:center;will-change:transform}.cc-lab small{display:block;font:inherit;color:var(--amp)}.cc-lab small:empty{display:none}' +
      '.cc-panel{position:absolute;box-sizing:border-box;right:8px;top:8px;bottom:8px;width:196px;border-radius:7px;padding:8px 10px;overflow:hidden;display:flex;flex-direction:column;gap:5px;font:500 12px/1.35 ' + FONT + ';font-variant-numeric:tabular-nums}' +
      '.cc-panel b,.cc-panel span,.cc-panel i,.cc-panel small{display:block;font-style:normal}.cc-panel b{font-weight:700}.cc-panel svg{display:block;flex:none}.cc-panel svg text{font:600 12px ' + FONT + ';fill:currentColor}.cc-sum{font-size:13px;font-weight:700;white-space:nowrap}.cc-sum span{display:block}.cc-panel small{margin-top:auto;font-size:11px;line-height:1.3;opacity:.86}' +
      '.cc-small .cc-lab{font-size:11px;padding:2px 6px}.cc-small .cc-panel{left:6px;right:6px;bottom:6px;top:auto;width:auto;height:104px;padding:5px 8px;gap:2px;font-size:11.5px;line-height:15px}.cc-small .cc-sum{font-size:12px;line-height:15px}.cc-small .cc-sum span{display:inline}.cc-small .cc-more{display:none}.cc-small .cc-note{white-space:nowrap}' +
      '.cc-dark{color:#f1e9e2;--amp:#ffb27a;--volt:#cbb6ff;--field:#6fe0e2;--warn:#ff9c8c;--good:#93e2b4;--bed:rgba(255,255,255,.14)}.cc-light{color:#1b2126;--amp:#963f0b;--volt:#5a3a9c;--field:#075f73;--warn:#a3222c;--good:#1c6b3c;--bed:rgba(30,40,48,.13)}' +
      '.cc-dark svg.cc-lines{color:#d99a6c}.cc-light svg.cc-lines{color:#3a444c}.cc-sjg{color:#f5f4f0}.cc-sjg svg.cc-lines{color:#d5b676}' +
      '.cc-dark :is(.cc-lab,.cc-panel){background:rgba(14,18,22,.88);box-shadow:inset 0 0 0 1px rgba(214,140,88,.42)}.cc-light :is(.cc-lab,.cc-panel){background:rgba(255,255,255,.93);box-shadow:inset 0 0 0 1px rgba(30,40,48,.24)}.cc-sjg :is(.cc-lab,.cc-panel){background:rgba(28,28,28,.92);box-shadow:inset 0 0 0 1px rgba(213,182,118,.6)}' +
      '.cc-stage .cc-lab.cc-hot{background:#a3222c;color:#fff;box-shadow:inset 0 0 0 1px #ffb4a4}.cc-stage .cc-lab.cc-out{opacity:.94}.cc-stage .cc-lab.cc-out small{color:inherit}.cc-warn b{color:var(--warn)}.cc-good b{color:var(--good)}' +
      '.cc-sjg::before{content:"";position:absolute;inset:0;pointer-events:none;background:conic-gradient(from 140deg at 50% -14%,transparent 0,rgba(190,232,226,.13) 13deg,transparent 25deg,transparent 29deg,rgba(190,232,226,.17) 40deg,transparent 51deg,transparent 55deg,rgba(190,232,226,.13) 67deg,transparent 80deg),repeating-linear-gradient(90deg,rgba(0,20,22,.16) 0,rgba(0,20,22,0) 1.2%,rgba(245,244,240,.02) 11.8%,rgba(0,20,22,.16) 12.5%);-webkit-mask-image:linear-gradient(#000 40%,transparent 78%);mask-image:linear-gradient(#000 40%,transparent 78%)}';
    var stage = document.createElement('div'); stage.className = 'cc-stage';
    var el = renderer.domElement; el.setAttribute('role', 'img');
    var ABOUT = {
      parallel: id === 'ac-06' ? 'Interactive 3D board with losses, a coil and capacitors in three parallel branches' : 'Interactive 3D board with a resistor, an inductor and a capacitor in three switched parallel branches',
      mixed: 'Interactive 3D board with a resistor and an inductor in series, feeding a resistor beside a capacitor', bench: 'Interactive 3D series tuning bench with a sliding core coil and a bank of capacitors',
      neutral: 'Interactive 3D board with three electronic loads on three actives and one shared neutral', bank: 'Interactive 3D board with a variable speed drive, LED lights and a fused capacitor bank on the same supply bars'
    };
    function div(name, parent, tag) { var o = document.createElement(tag || 'div'); if (name) o.className = name; parent.appendChild(o); return o; }
    host.appendChild(css); host.appendChild(stage); stage.appendChild(el);
    var layer = div('cc-layer', stage); layer.setAttribute('aria-hidden', 'true'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    var NS = 'http://www.w3.org/2000/svg';
    function shape(tag, attrs, parent) { var o = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { o.setAttribute(k, attrs[k]); }); parent.appendChild(o); return o; }
    function put(node, text) { if (node.textContent !== text) node.textContent = text; }
    var svg = shape('svg', { 'class': 'cc-lines' }, layer); svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible';

    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 90), HOME = new T.Vector3(0.3, 0.86, 1).normalize(), AXIS = new T.Vector3(0, 1, 0);
    var controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.2; controls.maxPolarAngle = 1.5;
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* ---------- materials ---------- */
    var tx = textures(), all = [], screens = [];
    function mat(o, physical) { if (o.vertexColors === undefined) o.vertexColors = true; var m = physical ? new T.MeshPhysicalMaterial(o) : new T.MeshStandardMaterial(o); all.push(m); return m; }
    function basic(o) { o.toneMapped = false; var m = new T.MeshBasicMaterial(o); all.push(m); return m; }
    var COPPER = { color: '#c9713f', metalness: 1, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.14 };
    var M = {
      board: mat({ color: '#43484d', metalness: 0.12, roughness: 0.62, bumpMap: tx.grain, bumpScale: 0.2 }),
      alloy: mat({ color: '#c3c8cc', metalness: 0.95, roughness: 0.32, bumpMap: tx.brushed, bumpScale: 0.2 }),
      steel: mat({ color: '#d6d9dc', metalness: 1, roughness: 0.26 }),
      brass: mat({ color: '#d2a857', metalness: 1, roughness: 0.28 }),
      plastic: mat({ color: '#ffffff', metalness: 0.02, roughness: 0.42 }, false),
      porcelain: mat({ color: '#efe9dc', metalness: 0, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.1 }, true),
      copper: mat(Object.assign({}, COPPER), true),
      active: mat(Object.assign({ emissive: '#7a4dff', emissiveIntensity: 0 }, COPPER), true), // the active rail glows with the voltage of the moment
      coil: mat(Object.assign({ emissive: '#ff6a1c', emissiveIntensity: 0 }, COPPER), true),
      heat: mat({ color: '#9b8f86', metalness: 0.85, roughness: 0.38, emissive: '#ff4a0c', emissiveIntensity: 0 }),
      core: mat({ color: '#b4babf', metalness: 0.82, roughness: 0.42, map: tx.plates }),
      foil: mat({ color: '#d7dade', metalness: 0.7, roughness: 0.4, map: tx.foil }),
      can: mat({ color: '#cfd4d8', metalness: 0.92, roughness: 0.3, side: T.DoubleSide }),
      lead: mat({ color: '#ffffff', metalness: 0.02, roughness: 0.38, clearcoat: 0.4 }, true)
    };
    M.bead = mat({ color: '#fff3d6', vertexColors: false, metalness: 0, roughness: 0.35, emissive: '#ffb347', emissiveIntensity: 0.5 });
    M.arrow = basic({ color: '#ffa550' });
    M.blob = basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false });
    M.floor = new T.ShadowMaterial({ opacity: 0.4, depthWrite: false }); all.push(M.floor);
    M.proxy = basic({ visible: false });
    M.ring = basic({ color: '#ff7a5a' }); // the marker ring round the parallel pair, as on the whiteboard
    M.glass = mat({ color: '#dfeaf0', vertexColors: false, metalness: 0, roughness: 0.08, transparent: true, opacity: 0.28, depthWrite: false });
    M.link = mat({ color: '#c9713f', metalness: 0.9, roughness: 0.3, emissive: '#ff4a0c', emissiveIntensity: 0 });

    /* ---------- groups that move apart. ground and base never move ---------- */
    var SHIFTS = {
      parallel: { ground: [0, 0, 0], base: [0, 0, 0], supply: [-1, 0, 0], rails: [0, 0.35, 0], switches: [0, 0.8, -0.2], parts: [0, 2.7, 0], cover: [0, 2.7, 0], rings: [0, 0.75, 0.35], meters: [0, 0.1, 1], leads: [0, 0, 0] },
      bench: { ground: [0, 0, 0], base: [0, 0, 0], supply: [-0.8, 0, 0.3], resistor: [-0.8, 0.8, 0], winding: [0, 1.15, -0.2], cover: [0, 1.15, -0.2], stands: [0, 0, 0], drive: [0.8, 0, 0], core: [0.35, 2.75, -0.2], bank: [0, 0, 0], cans: [0, 0.95, 0], meters: [0, 0.1, 0.9], leads: [0, 0, 0] },
      mixed: { ground: [0, 0, 0], base: [0, 0, 0], supply: [-1, 0, 0], rails: [0, 0.35, 0], parts: [0, 2.4, 0], cover: [0, 2.4, 0], rings: [0, 0.75, 0.35], meters: [0, 0.1, 1], leads: [0, 0, 0] },
      neutral: { ground: [0, 0, 0], base: [0, 0, 0], supply: [-1, 0, 0], rails: [0, 0.6, -0.2], parts: [0, 1.5, 0], cover: [0, 2.5, 0], rings: [0, 1.3, -0.2], meters: [0, 0.1, 1], leads: [0, 0, 0] },
      bank: { ground: [0, 0, 0], base: [0, 0, 0], supply: [-1, 0, 0], rails: [0, 0.6, -0.4], parts: [0, 0.9, 0.5], cover: [0, 2.1, 0.5], fuses: [0, 2, 0.1], leads: [0, 0, 0] }
    }, SHIFT = null, G = null, root = null;
    function add(group, list, material, cast) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : list, material); m.castShadow = cast !== false; m.receiveShadow = true; group.add(m); return m; }
    function sign(group, geometry, material, order) { var m = add(group, geometry, material, false); m.receiveShadow = false; if (order) m.renderOrder = order; return m; }

    // Digital meter with a tilted face. It only repaints when its words change.
    function meter(group, x, z, w, title, foot, y) {
      var o = new T.Group(), c = canvas(384, 176, function () {}), t = tex(c, true), pen = c.getContext('2d'), was = ''; screens.push(t);
      var tilt = 0.8; o.position.set(x, y === undefined ? 0.34 : y, z); o.rotation.x = -tilt; group.add(o);
      add(o, [tint(box(w, w * 0.56, 0.16, 0, 0, 0, 0.05), '#23272b'), tint(box(w * 0.93, w * 0.5, 0.02, 0, 0, 0.08, 0.01), '#0c0e10')], M.plastic);
      if (y === undefined) add(o, [tint(box(w * 0.7, 0.08, 0.34, 0, w * 0.12, -0.2, 0.02), '#2e3338')], M.plastic);
      var face = sign(o, new T.PlaneGeometry(w * 0.88, w * 0.88 * 176 / 384), basic({ map: t })); face.position.z = 0.0925;
      return { set: function (value, under, hot) {
        var key = value + '|' + (under || foot) + '|' + !!hot; if (key === was) return; was = key;
        pen.fillStyle = hot ? '#ffd9d2' : '#dfe6e2'; pen.fillRect(0, 0, 384, 176); pen.fillStyle = hot ? '#8f1420' : '#12191d'; pen.textBaseline = 'middle';
        pen.font = '700 34px ' + SANS; pen.textAlign = 'left'; pen.fillText(title, 16, 28); pen.font = '600 30px ' + SANS; pen.textAlign = 'right'; pen.fillText(under || foot || '', 368, 28);
        pen.font = '700 88px ' + SANS; pen.textAlign = 'center'; pen.fillText(value, 192, 112); t.needsUpdate = true; dirty = true;
      } };
    }
    // Words printed on a flat surface, one canvas pixel per 1/scale units.
    function print(group, w, d, scale, paint) {
      var t = tex(canvas(Math.round(w * scale), Math.round(d * scale), function (c) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = c.lineJoin = 'round'; paint(c, scale); }), true); screens.push(t);
      var g = new T.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
      return sign(group, g, mat({ map: t, vertexColors: false, transparent: true, metalness: 0, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 1);
    }
    function halo(parent, x, y, z, size, hue) { // hue names a colour of the look, or 'heat'
      var m = new T.SpriteMaterial({ map: tx.glow, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false }), o = new T.Sprite(m); all.push(m);
      o.position.set(x, y, z); o.scale.set(size, size, 1); o.renderOrder = 7; o.visible = false; parent.add(o);
      return { colour: m.color, hue: hue, set: function (v) { v = clamp(v, 0, 1); o.visible = v > 0.01; m.opacity = v; } };
    }
    // Closed magnetic field loops round a coil lying along X, with direction cones on the outside.
    function loops(half, rc, hr, angles, scale) {
      var o = new T.Group(), m = basic({ transparent: true, opacity: 0, depthWrite: false }), tubes = [], cones = new T.Group(), tips = [];
      angles.forEach(function (a) {
        var p = []; for (var i = 0; i < 44; i++) p.push(polar(half * Math.cos(i / 44 * TAU), rc + hr * Math.sin(i / 44 * TAU), a));
        tubes.push(wire(p, 0.014 * scale, 5, true)); var at = polar(0, rc + hr, a), q = cyl(0.07 * scale, 0, 0.2 * scale, 0, 0, 0, 14); q.rotateZ(Math.PI / 2); tips.push({ at: at, g: q }); // points to -X, back outside the coil
      });
      sign(o, tubes.map(function (g) { return tint(g); }), m, 5); o.add(cones);
      tips.forEach(function (t) { var q = sign(cones, t.g, m, 5); q.position.fromArray(t.at); });
      return { group: o, material: m, set: function (level) { // -1 to 1, positive when the coil current runs towards +X
        var v = Math.abs(level); o.visible = v > 0.02; m.opacity = 0.85 * Math.min(1, v); cones.children.forEach(function (q) { q.rotation.z = level < 0 ? Math.PI : 0; });
      } };
    }

    /* ---------- moving charge. It only shuffles back and forth, a quarter cycle behind its own current ---------- */
    var routes = null, beadMesh = null, BEAD = 0.058, dummy = new T.Matrix4();
    function route(name, pts) {
      var lens = [0]; for (var i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
      var span = lens[lens.length - 1], n = Math.max(1, Math.round(span / 0.27)); routes[name] = { pts: pts, lens: lens, span: span, n: n, gap: span / n, shift: 0, on: false };
    }
    function buildBeads() {
      var most = Object.keys(routes).reduce(function (t, k) { return t + routes[k].n; }, 0);
      beadMesh = new T.InstancedMesh(new T.SphereGeometry(BEAD, lite ? 10 : 14, lite ? 8 : 10), M.bead, most); beadMesh.name = 'beads'; beadMesh.frustumCulled = false; beadMesh.count = 0; root.add(beadMesh);
    }
    function drawBeads() {
      var n = 0;
      Object.keys(routes).forEach(function (key) {
        var r = routes[key]; if (!r.on) return;
        for (var k = 0; k < r.n; k++) {
          var t = (((k + 0.5) * r.gap + r.shift) % r.span + r.span) % r.span, i = 1; while (i < r.lens.length - 1 && r.lens[i] < t) i++;
          var f = (t - r.lens[i - 1]) / (r.lens[i] - r.lens[i - 1] || 1), a = r.pts[i - 1], b = r.pts[i], size = Math.max(0.001, smooth(clamp(Math.min(t, r.span - t) / 0.09, 0, 1))); // shrinks into the part, never pops
          dummy.makeScale(size, size, size); dummy.setPosition(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f); beadMesh.setMatrixAt(n++, dummy);
        }
      });
      beadMesh.count = n; beadMesh.instanceMatrix.needsUpdate = true;
    }
    function flow(name, shift, on) { routes[name].shift = shift; routes[name].on = on; }

    /* ---------- parts both benches use ---------- */
    var FLOOR = -0.52;
    function bench(x0, x1, z0, z1, paint) {
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, trim = [], feet = [];
      add(G.base, [box(w, 0.22, d, cx, -0.11, cz, 0.04)], M.board);
      [-1, 1].forEach(function (s) { trim.push(box(w + 0.16, 0.26, 0.09, cx, -0.12, cz + s * (d / 2 + 0.035), 0.03), box(0.09, 0.26, d + 0.16, cx + s * (w / 2 + 0.035), -0.12, cz, 0.03)); });
      [x0 + 0.4, x1 - 0.4].forEach(function (x) { [z0 + 0.4, z1 - 0.4].forEach(function (z) { feet.push(tint(cyl(0.22, 0.26, 0.28, x, FLOOR + 0.14, z), '#17191b')); trim = trim.concat(bolt(0.06, x - Math.sign(x - cx) * -0.16, 0, z + Math.sign(z - cz) * 0.16)); }); });
      add(G.base, trim, M.alloy); add(G.base, feet, M.plastic);
      var deck = print(G.base, w, d, 130, function (c, k) { c.translate(-x0 * k, -z0 * k); paint(c, k); }); deck.position.set(cx, 0.004, cz);
      var blob = new T.Mesh(new T.PlaneGeometry(w * 1.5, d * 1.5), M.blob); blob.rotation.x = -Math.PI / 2; blob.position.set(cx, FLOOR + 0.002, cz); blob.renderOrder = -2; G.ground.add(blob);
      var floor = new T.Mesh(new T.PlaneGeometry(60, 60), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; floor.renderOrder = -3; G.ground.add(floor);
    }
    // Wire-wound power resistor along Z: ceramic tube, resistance ribbon, end bands and feet.
    function resistor(group, x, y, z) {
      add(group, [moved(alongZ(lathe(rect(-0.56, 0.56, 0.12, 0.215, 0.015), 40)), x, y, z)], M.porcelain);
      var ribbon = helix(0.4, 0.222, 13, 0.021, 5, 90, null, 22); ribbon.fixed.forEach(function (g) { moved(alongZ(g), x, y, z); }); add(group, ribbon.fixed, M.heat, false);
      var ends = [], feet = []; [-1, 1].forEach(function (e) {
        ends.push(moved(alongZ(lathe(rect(e * 0.47 - 0.055, e * 0.47 + 0.055, 0.21, 0.25, 0.012), 40)), x, y, z), moved(alongZ(lathe(rect(e * 0.56 - 0.05, e * 0.56 + 0.05, 0, 0.1, 0.015), 20)), x, y, z), box(0.1, y - 0.22, 0.07, x, (y - 0.22) / 2, z + e * 0.47, 0.01));
        feet.push(tint(box(0.44, 0.06, 0.2, x, 0.03, z + e * 0.47, 0.015), '#c9ced2'));
      });
      add(group, ends.concat(feet), M.steel);
    }
    // AC capacitor can standing on y. The window piece of the case and the wound foil open for the cutaway.
    var CANWINDOW = [168, 288];
    function canParts(r, h, windowed) {
      var out = {}, span = windowed ? [CANWINDOW[1], CANWINDOW[0] + 360] : [0, 360], n = lite ? 24 : 36, wall = [[0.02, r - 0.025], [h, r - 0.025], [h, r + 0.012], [h - 0.05, r + 0.012], [h - 0.07, r], [0.02, r]], sleeve = rect(0.06, h * 0.72, r - 0.001, r + 0.008);
      out.can = [alongY(sweep(wall, span[0], span[1], n)), alongY(lathe(rect(0, 0.03, 0, r, 0.008), n))];
      out.sleeve = [tint(alongY(sweep(sleeve, span[0], span[1], n)), '#34495c'), tint(alongY(sweep(rect(h * 0.5, h * 0.56, r + 0.004, r + 0.012), span[0], span[1], n)), '#d9dfe3')];
      if (windowed) {
        out.cover = [alongY(sweep(wall, CANWINDOW[0], CANWINDOW[1], 16))]; out.coverSleeve = [tint(alongY(sweep(sleeve, CANWINDOW[0], CANWINDOW[1], 16)), '#34495c')];
        out.foil = [alongY(sweep(rect(0.08, h - 0.12, 0.05, r - 0.045), CANWINDOW[1] - 14, CANWINDOW[0] + 374, 30))];
      }
      out.top = [tint(alongY(lathe(rect(h - 0.04, h - 0.005, 0, r - 0.02, 0.008), n)), '#20252a')];
      out.studs = []; [-1, 1].forEach(function (s) { out.top.push(tint(cyl(0.075, 0.065, 0.07, 0, h + 0.03, s * r * 0.45, 18), '#5a3528')); out.studs.push(cyl(0.032, 0.032, 0.2, 0, h + 0.13, s * r * 0.45, 14), flat(cyl(0.062, 0.062, 0.05, 0, h + 0.1, s * r * 0.45, 6))); });
      return out;
    }
    function lead(pts, colour, r) { return tint(wire(pts, r || 0.042, lite ? 7 : 10), colour); }
    function supplyBox(x, y, z, w, h, d, slots) {
      var body = [tint(box(w, h, d, x, y + h / 2, z, 0.07), '#2c3237'), tint(box(w * 0.94, 0.03, d * 0.97, x, y + h + 0.004, z, 0.012), '#3b4248')], vents = [];
      for (var i = 0; i < slots; i++) vents.push(tint(box(0.035, h * 0.44, 0.01, x - w * 0.3 + i * 0.085, y + h * 0.42, z + d / 2 + 0.001, 0.004), '#0c0e10'));
      add(G.supply, body.concat(vents), M.plastic);
    }

    /* ---------- LESSON-AC-05: parallel board ---------- */
    var SPOT = { R: -1.02, L: 0.88, C: 2.62 }, KEYS = ['R', 'L', 'C'], STATE = { R: 'inR', L: 'inL', C: 'inC' }, RAIL = 1.75, TOP = 0.47, MID = 0.15, branches = {}, meters = null, halos = null, field = null, targets = null;
    function target(group, w, h, d, x, y, z, name) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), M.proxy); m.position.set(x, y, z); m.name = name; group.add(m); targets.push(m); return m; }
    // Coil on a bobbin and a wound can, each lying at x. Both have a window that lifts off for the cutaway.
    function inductor(x) {
      var y = 0.78, coil = helix(0.46, 0.41, 11, 0.038, lite ? 6 : 8, 90, [350, 460], 40), z3 = function (g) { return moved(alongZ(g), x, y, MID); }, WIN = [350, 460];
      add(G.parts, coil.fixed.map(z3), M.coil); add(G.cover, coil.cover.map(z3), M.coil);
      add(G.parts, [z3(lathe(rect(-0.68, 0.68, 0, 0.24, 0.01), 40, true))], M.core);
      var tube = rect(-0.5, 0.5, 0.3, 0.37), bobbin = [z3(sweep(tube, WIN[1], WIN[0] + 360, 30))]; [-1, 1].forEach(function (e) { bobbin.push(z3(lathe(rect(e * 0.53 - 0.03, e * 0.53 + 0.03, 0.25, 0.52, 0.012), 44)), box(0.62, 0.34, 0.07, x, 0.17, MID + e * 0.53, 0.015)); });
      add(G.parts, bobbin.map(function (g) { return tint(g, '#2a2420'); }), M.plastic); add(G.cover, [tint(z3(sweep(tube, WIN[0], WIN[1], 14)), '#2a2420')], M.plastic);
      add(G.parts, [box(0.78, 0.05, 1.24, x, 0.025, MID, 0.015)], M.alloy);
    }
    function capacitor(x) {
      var can = canParts(0.4, 1.02, true), put3 = function (g) { return moved(g, x, 0.06, MID); };
      add(G.parts, can.can.map(put3), M.can); add(G.parts, can.sleeve.concat(can.top).map(put3), M.plastic); add(G.parts, can.studs.map(put3), M.brass); add(G.parts, can.foil.map(put3), M.foil); add(G.cover, can.cover.map(put3), M.can); add(G.cover, can.coverSleeve.map(put3), M.plastic);
      add(G.parts, [put3(alongY(lathe(rect(-0.05, 0.16, 0.405, 0.45, 0.01), 40))), box(1.02, 0.05, 0.3, x, 0.03, MID, 0.012)], M.steel);
    }
    function mark(x, z, letter, back, ink, size) { // round terminal letter printed on top of the supply unit
      return print(G.supply, size, size, 160, function (c, k) { var r = size / 2 * k; c.fillStyle = back; c.beginPath(); c.arc(r, r, r * 0.92, 0, TAU); c.fill(); c.fillStyle = ink; c.font = '700 ' + r * 1.1 + 'px ' + SANS; c.fillText(letter, r, r * 1.07); }).position.set(x, 0.895, z);
    }
    function posts(list) { // ribbed insulators under a rail
      var body = [], bolts = [];
      list.forEach(function (q) { body.push(tint(moved(alongY(lathe([[0, 0], [0.24, 0], [0.24, 0.08], [0.17, 0.1], [0.15, 0.16], [0.2, 0.2], [0.13, 0.24], [0.12, TOP - 0.1], [0, TOP - 0.1]], 24)), q[0], 0, q[1]), '#8a3b2a')); bolts = bolts.concat(bolt(0.05, q[0], TOP, q[1])); });
      add(G.rails, body, M.porcelain); add(G.rails, bolts, M.steel);
    }
    // Direction arrow along Z, or along X. set(size) takes a signed length.
    function pointer(x, y, z, alongX) {
      var o = new T.Group(), stem = cyl(0.045, 0.045, 1, 0, 0.5, 0, 12), tip = cyl(0.13, 0, 0.26, 0, 0.13, 0, 20); stem.rotateX(Math.PI / 2); tip.rotateX(Math.PI / 2);
      o.position.set(x, y, z); root.add(o); stem = sign(o, stem, M.arrow); tip = sign(o, tip, M.arrow);
      return { set: function (len, on) { var size = Math.abs(len), head = Math.min(0.26, size * 0.62); o.visible = !!on && size > 0.05; if (!o.visible) return; o.rotation.y = (alongX ? Math.PI / 2 : 0) + (len < 0 ? Math.PI : 0); stem.position.z = -size / 2; stem.scale.z = size - head; tip.position.z = size / 2 - head; tip.scale.setScalar(head / 0.26); } };
    }

    /* ---------- LESSON-AC-05: series-parallel board. Active, R1, XL1, then R2 beside XC2, and back along the neutral ---------- */
    var PLACE = { R1: -1.85, L1: -0.2, R2: 1.42, C2: 2.88 }, mixedParts = null;
    function buildMixed() {
      var P0 = PLACE, up = TOP + 0.05, rear = -RAIL;
      bench(-4.25, 3.65, -2.3, 3.2, function (c, k) {
        c.strokeStyle = 'rgba(236,240,242,.5)'; c.fillStyle = 'rgba(244,246,247,.92)'; c.lineWidth = 0.02 * k;
        [['R1', P0.R1], ['XL1', P0.L1], ['R2', P0.R2], ['XC2', P0.C2]].forEach(function (q) { c.font = '700 ' + 0.24 * k + 'px ' + SANS; c.fillText(q[0], q[1] * k, 1.12 * k); });
        c.font = '600 ' + 0.17 * k + 'px ' + SANS; c.fillText('ACTIVE  A', -2.4 * k, -2.08 * k); c.fillText('PAIR JOINS HERE', 1.9 * k, -2.08 * k); c.fillText('NEUTRAL  N', -0.06 * k, 2.06 * k);
      });
      supplyBox(-3.6, 0, 0, 0.98, 0.86, 4.25, 8);
      add(G.supply, [tint(box(0.2, 0.42, 0.5, -3.04, TOP - 0.05, -RAIL, 0.04), RED), tint(box(0.2, 0.42, 0.5, -3.04, TOP - 0.05, RAIL, 0.04), BLUE)], M.plastic);
      mark(-3.6, -RAIL, 'A', RED, '#ffffff', 0.72); mark(-3.6, RAIL, 'N', BLUE, '#0b2230', 0.72);
      meters.volts = meter(G.supply, -3.6, 0.05, 0.9, 'V', '', 1.12);
      function rail(x0, x1, z) { return box(x1 - x0, 0.1, 0.25, (x0 + x1) / 2, TOP - 0.05, z, 0.02); }
      add(G.rails, [rail(-3.05, P0.R1 + 0.2, rear)], M.active).name = 'railA'; add(G.rails, [rail(P0.L1 - 0.2, P0.C2 + 0.2, rear)], M.copper).name = 'railPair'; add(G.rails, [rail(-3.05, P0.C2 + 0.2, RAIL)], M.copper).name = 'railN';
      posts([[-2.15, rear], [0.6, rear], [2.15, rear], [-1.1, RAIL], [0.6, RAIL], [2.15, RAIL]]);
      resistor(G.parts, P0.R1, 0.74, MID); inductor(P0.L1); resistor(G.parts, P0.R2, 0.74, MID); capacitor(P0.C2);
      function backR(x) { return bend([[x, up, rear], [x, 0.7, -1.3], [x, 0.76, -0.8], [x, 0.74, -0.4]], 16); }
      function frontR(x) { return bend([[x, 0.74, 0.72], [x, 0.68, 0.98], [x, 0.66, 1.3], [x, 0.5, 1.68]], 18); }
      var y = 0.78, runs = {
        inR1: [backR(P0.R1), RED], link: [bend([[P0.R1, 0.74, 0.72], [P0.R1 + 0.1, 0.74, 1.0], [(P0.R1 + P0.L1) / 2, 0.76, 1.18], [P0.L1 - 0.1, 1.02, 0.98], [P0.L1, y + 0.41, 0.61]], 26), RED],
        outL: [bend([[P0.L1, y + 0.41, -0.31], [P0.L1, 1.1, -0.75], [P0.L1, 0.8, -1.3], [P0.L1, up, rear]], 18), RED], inR2: [backR(P0.R2), RED],
        inC: [bend([[P0.C2, up, rear], [P0.C2, 0.95, -1.35], [P0.C2, 1.3, -0.7], [P0.C2, 1.27, MID - 0.18]], 22), RED], outR2: [frontR(P0.R2), BLUE],
        outC: [bend([[P0.C2, 1.27, MID + 0.18], [P0.C2, 1.28, 0.6], [P0.C2, 0.9, 0.86], [P0.C2, 0.66, 1.24], [P0.C2, 0.5, 1.68]], 26), BLUE]
      };
      add(G.leads, Object.keys(runs).map(function (n) { route(n, runs[n][0]); return lead(runs[n][0], runs[n][1]); }), M.lead);
      var by = TOP + 0.035; route('railA', [[-2.93, by, rear], [P0.R1, by, rear]]); route('pairI', [[P0.L1, by, rear], [P0.R2, by, rear]]); route('pairC', [[P0.R2, by, rear], [P0.C2, by, rear]]);
      route('backC', [[P0.C2, by, RAIL], [P0.R2, by, RAIL]]); route('backI', [[P0.R2, by, RAIL], [-2.93, by, RAIL]]);
      var rings = [], thin = [], ringA = new T.TorusGeometry(0.22, 0.065, 14, 36); ringA.rotateY(Math.PI / 2); rings.push(tint(moved(ringA, -2.6, TOP - 0.05, rear), '#1d2226'));
      thin.push(lead(bend([[-2.6, 0.16, -1.6], [-2.65, 0.035, -1.2], [-2.75, 0.035, 0.6], [-2.75, 0.035, 2.2], [-2.75, 0.1, 2.5]], 24), '#5d666d', 0.02));
      thin.push(lead(bend([[0.35, 0.4, rear], [0.5, 0.05, -1.4], [0.52, 0.035, 0.6], [-0.2, 0.035, 2.2], [-0.5, 0.1, 2.5]], 24), '#5d666d', 0.02), lead(bend([[0.1, 0.4, RAIL], [0.0, 0.05, 2.0], [-0.4, 0.06, 2.5]], 12), '#5d666d', 0.02));
      [['R2', P0.R2], ['C2', P0.C2]].forEach(function (q) { var ring = new T.TorusGeometry(0.17, 0.062, 14, 36); rings.push(tint(moved(ring, q[1], 0.665, 1.24), '#1d2226'), tint(box(0.12, 0.44, 0.1, q[1] + 0.21, 0.22, 1.24, 0.02), '#1d2226')); thin.push(lead(bend([[q[1] + 0.21, 0.06, 1.28], [q[1] + 0.3, 0.035, 1.6], [q[1] + 0.24, 0.035, 2.3], [q[1] + 0.1, 0.1, 2.5]], 14), '#5d666d', 0.02)); });
      add(G.rings, rings, M.plastic); add(G.leads, thin, M.plastic, false);
      meters.I = meter(G.meters, -2.75, 2.62, 1.16, 'I supply', ''); meters.Vp = meter(G.meters, -0.5, 2.62, 1.16, 'V pair', ''); meters.R2 = meter(G.meters, P0.R2, 2.62, 1.16, 'IR2', ''); meters.C2 = meter(G.meters, P0.C2, 2.62, 1.16, 'IC2', '');
      var x0 = P0.R2 - 0.62, x1 = P0.C2 + 0.62, z0 = -1.4, z1 = 1.42, r = 0.2, loopPts = []; // the ring drawn round the pair on the whiteboard
      [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 90], [x0 + r, z0 + r, 180], [x1 - r, z0 + r, 270]].forEach(function (q) { for (var i = 0; i <= 6; i++) { var a = (q[2] + i * 15) * RAD; loopPts.push([q[0] + r * Math.cos(a), 0.045, q[1] + r * Math.sin(a)]); } });
      var loop = sign(G.base, wire(loopPts, 0.035, 8, true), M.ring); loop.name = 'pairRing';
      field = loops(0.78, 0.5, 0.36, [20, 55, 90, 125, 160], 0.85); field.group.rotation.y = -Math.PI / 2; field.group.position.set(P0.L1, y, MID); root.add(field.group);
      halos.R1 = halo(root, P0.R1, 0.74, MID, 1.7, 'heat'); halos.L1 = halo(root, P0.L1, y, MID, 2.3, 'field'); halos.R2 = halo(root, P0.R2, 0.74, MID, 1.7, 'heat'); halos.C2 = halo(root, P0.C2, 0.62, MID, 2.1, 'volt');
      mixedParts = { loop: loop, arrows: { R1: pointer(P0.R1, 1.3, MID), L1: pointer(P0.L1, 1.58, MID), R2: pointer(P0.R2, 1.3, MID), C2: pointer(P0.C2, 1.84, MID) } };
    }

    /* ---------- LESSON-AC-06: supply bars. Three electronic loads on one neutral, or a drive and LED lights beside a fused capacitor bank ---------- */
    var PHASE = [{ name: 'L1', z: -1.85, colour: '#c8242f' }, { name: 'L2', z: -1.25, colour: '#eef1f2' }, { name: 'L3', z: -0.65, colour: '#1b3a8f' }], LOADX = [-0.75, 1.0, 2.75], CANX = [1.55, 2.35, 3.15], power = {};
    // Metal tray with a circuit board in it, under a lid that lifts off for the cutaway.
    function cabinet(x, z, w, h, d, name, colour) {
      add(G.parts, [box(w, 0.08, d, x, 0.04, z, 0.02)], M.alloy);
      var bits = [tint(box(w * 0.86, 0.03, d * 0.84, x, 0.12, z, 0.006), '#1f4a3c')], metal = [], i;
      for (i = 0; i < 3; i++) bits.push(tint(cyl(0.075, 0.075, h * 0.45, x - w * 0.3 + i * 0.17, 0.13 + h * 0.225, z - d * 0.24, 18), '#26323d'));
      bits.push(tint(box(w * 0.2, 0.05, d * 0.18, x + w * 0.02, 0.155, z + d * 0.16, 0.006), '#0f1214'), tint(box(w * 0.14, h * 0.3, d * 0.2, x - w * 0.27, 0.13 + h * 0.15, z + d * 0.16, 0.01), '#c98b2d'));
      for (i = 0; i < 6; i++) metal.push(box(0.012, h * 0.4, d * 0.5, x + w * 0.2 + i * w * 0.036, 0.13 + h * 0.2, z, 0.003)); // heat sink
      add(G.parts, bits, M.plastic); add(G.parts, metal, M.alloy);
      add(G.cover, [box(w, 0.04, d, x, h, z, 0.015), box(w, h - 0.1, 0.04, x, h / 2 + 0.05, z - d / 2 + 0.02, 0.01), box(w, h - 0.1, 0.04, x, h / 2 + 0.05, z + d / 2 - 0.02, 0.01), box(0.04, h - 0.1, d - 0.06, x - w / 2 + 0.02, h / 2 + 0.05, z, 0.01), box(0.04, h - 0.1, d - 0.06, x + w / 2 - 0.02, h / 2 + 0.05, z, 0.01)].map(function (g) { return tint(g, colour); }), M.plastic);
      print(G.cover, w * 0.9, 0.34, 170, function (c, k) { var size = 0.27 * k; c.fillStyle = '#ffffff'; do { c.font = '700 ' + size + 'px ' + SANS; size *= 0.92; } while (size > 8 && c.measureText(name).width > w * 0.84 * k); c.fillText(name, w * 0.45 * k, 0.18 * k); }).position.set(x, h + 0.024, z);
    }
    function buildPower(bankOn) {
      var up = TOP + 0.05, by = TOP + 0.035, hop = 0.98, face = 0.1, wires = [], bars = [];
      power = S.power = { arrows: [], fuses: null };
      bench(-4.25, 3.75, -2.3, 3.2, function (c, k) {
        c.fillStyle = 'rgba(244,246,247,.92)'; c.font = '600 ' + 0.17 * k + 'px ' + SANS;
        c.fillText(bankOn ? 'SUPPLY BARS' : 'THREE ACTIVES', -2.2 * k, -2.14 * k); c.fillText(bankOn ? 'NEUTRAL FOR THE LIGHTS' : 'ONE SHARED NEUTRAL', -2.0 * k, 2.08 * k); if (bankOn) c.fillText('CAPACITOR BANK', 2.35 * k, 1.5 * k);
      });
      supplyBox(-3.6, 0, 0, 0.98, 0.86, 4.25, 8);
      PHASE.forEach(function (p, n) {
        var end = bankOn ? CANX[n] : LOADX[n];
        bars.push(tint(box(6.45, 0.1, 0.2, 0.18, TOP - 0.05, p.z, 0.02), p.colour)); add(G.supply, [tint(box(0.2, 0.36, 0.34, -3.04, TOP - 0.05, p.z, 0.03), '#23282c')], M.plastic);
        mark(-3.6, p.z, p.name, p.colour, n === 1 ? '#14191d' : '#ffffff', 0.5); route('A' + n, [[bankOn ? -1.85 + n * 0.3 : -2.93, by, p.z], [end, by, p.z]]);
      });
      bars.push(tint(box(6.45, 0.1, 0.24, 0.18, TOP - 0.05, RAIL, 0.02), BLUE)); add(G.supply, [tint(box(0.2, 0.36, 0.4, -3.04, TOP - 0.05, RAIL, 0.03), '#23282c')], M.plastic); mark(-3.6, RAIL, 'N', BLUE, '#0b2230', 0.6);
      add(G.rails, bars, M.lead); posts([[-1.7, -1.85], [3.28, -1.85], [-1.7, -1.25], [3.28, -1.25], [-1.7, -0.65], [3.28, -0.65], [-1.7, RAIL], [3.28, RAIL]]);
      function over(x, z, end) { return bend([[x, up, z], [x, 0.84, z + 0.08], [x, hop, Math.min(z + 0.32, -0.3)], [x, 0.84, -0.08], end], 24); } // clears the other bars
      function drop(name, pts, colour) { if (name) route(name, pts); wires.push(lead(pts, colour)); }
      if (!bankOn) {
        var rings = [], thin = [];
        LOADX.forEach(function (x, n) {
          cabinet(x, 0.62, 1.25, 0.72, 1.0, 'LOAD ' + (n + 1), ['#7c2b31', '#7d868c', '#2c4378'][n]);
          drop('in' + n, over(x, PHASE[n].z, [x, 0.5, face]), PHASE[n].colour); drop('out' + n, bend([[x, 0.5, 1.14], [x, 0.72, 1.34], [x, 0.7, 1.55], [x, up, RAIL]], 14), BLUE);
        });
        route('N2', [[LOADX[2], by, RAIL], [LOADX[1], by, RAIL]]); route('N1', [[LOADX[1], by, RAIL], [LOADX[0], by, RAIL]]); route('N0', [[LOADX[0], by, RAIL], [-2.93, by, RAIL]]);
        PHASE.concat([{ z: RAIL }]).forEach(function (p, n) {
          var ring = new T.TorusGeometry(0.21, 0.06, 14, 36), mx = -2.75 + n * 1.62; ring.rotateY(Math.PI / 2); rings.push(tint(moved(ring, -2.55, TOP - 0.05, p.z), '#1d2226'));
          thin.push(lead(bend([[-2.55, 0.17, p.z + 0.08], [-2.5 + n * 0.12, 0.035, p.z + 0.3], [-2.45 + n * 0.12, 0.035, 2.12], [mx, 0.035, 2.25], [mx, 0.1, 2.5]], 24), '#5d666d', 0.02));
          meters[n] = meter(G.meters, mx, 2.7, 1.16, n === 3 ? 'Neutral' : 'I ' + p.name, ''); power.arrows.push(pointer(-1.75, 0.95, p.z, true));
        });
        add(G.rings, rings, M.plastic); add(G.leads, thin, M.plastic, false); halos.N = halo(root, -1.2, TOP, RAIL, 1.5, 'heat');
      } else {
        cabinet(-1.55, 0.62, 1.35, 1.0, 1.0, 'VSD', '#28577d'); cabinet(0.15, 0.62, 1.2, 0.5, 1.0, 'LED LIGHTS', '#7d6a1f');
        var lamps = []; [-0.25, 0.15, 0.55].forEach(function (x) { lamps.push(tint(cyl(0.09, 0.07, 0.05, x, 0.53, 0.95, 20), '#fff3c4')); }); add(G.cover, lamps, M.porcelain);
        PHASE.forEach(function (p, n) { drop('drive' + n, over(-1.85 + n * 0.3, p.z, [-1.85 + n * 0.3, 0.55, face]).reverse(), p.colour); });
        drop('light', over(0.15, PHASE[0].z, [0.15, 0.36, face]).reverse(), PHASE[0].colour); drop('', bend([[0.15, 0.36, 1.14], [0.15, 0.62, 1.34], [0.15, up, RAIL]], 12), BLUE);
        var ends = [], shells = [], whole = [], broken = [], seats = [], can = canParts(0.3, 0.92, true), pick = function (n, x) { return can[n].map(function (g) { return moved(g.clone(), x, 0.06, 1.0); }); };
        CANX.forEach(function (x, n) {
          var fz = 0.22; seats.push(tint(box(0.3, 0.3, 0.86, x, 0.15, fz, 0.03), '#262b30'));
          shells.push(moved(alongZ(lathe(rect(-0.28, 0.28, 0.105, 0.13, 0.006), 28)), x, 0.5, fz)); [-1, 1].forEach(function (e) { ends.push(moved(alongZ(lathe(rect(e * 0.33 - 0.07, e * 0.33 + 0.07, 0, 0.145, 0.012), 28)), x, 0.5, fz)); });
          whole.push(moved(alongZ(lathe(rect(-0.28, 0.28, 0, 0.028, 0.004), 10)), x, 0.5, fz)); [-1, 1].forEach(function (e) { broken.push(tint(moved(alongZ(lathe(rect(e * 0.19 - 0.09, e * 0.19 + 0.09, 0, 0.03, 0.01), 10)), x, 0.5, fz), '#4a3a32')); });
          drop('fuse' + n, over(x, p3(n), [x, 0.5, -0.17]), PHASE[n].colour); drop('can' + n, bend([[x, 0.5, 0.62], [x, 0.7, 0.66], [x, 1.02, 0.7], [x, 1.2, 0.8], [x, 1.18, 0.87]], 18), '#c98b2d');
          [['can', 'parts', M.can], ['sleeve', 'parts', M.plastic], ['top', 'parts', M.plastic], ['studs', 'parts', M.brass], ['foil', 'parts', M.foil], ['cover', 'cover', M.can], ['coverSleeve', 'cover', M.plastic]].forEach(function (q) { add(G[q[1]], pick(q[0], x), q[2]); });
          target(G.fuses, 0.42, 0.75, 1.0, x, 0.38, fz, 'fuse'); halos['f' + n] = halo(root, x, 0.5, fz, 0.85, 'heat');
        });
        Object.keys(can).forEach(function (n) { can[n].forEach(function (g) { g.dispose(); }); });
        add(G.fuses, seats, M.plastic); add(G.fuses, ends, M.brass); var link = add(G.fuses, whole, M.link, false), gone = add(G.fuses, broken, M.plastic, false), glass = add(G.fuses, shells, M.glass, false); glass.renderOrder = 4; link.name = 'fuseLinks'; gone.name = 'fuseEnds';
        add(G.leads, [box(CANX[2] - CANX[0] + 0.16, 0.035, 0.09, CANX[1], 1.13, 1.135, 0.008)], M.copper); power.fuses = { link: link, gone: gone };
      }
      add(G.leads, wires, M.lead);
    }
    function p3(n) { return PHASE[n].z; }

    function buildBoard() {
      bench(-4.25, 3.65, -2.3, 3.2, function (c, k) {
        c.strokeStyle = 'rgba(236,240,242,.5)'; c.fillStyle = 'rgba(244,246,247,.92)'; c.lineWidth = 0.02 * k;
        KEYS.forEach(function (q) { c.font = '700 ' + 0.3 * k + 'px ' + SANS; c.fillText(q, (SPOT[q] - 0.66) * k, 0.92 * k); c.strokeRect((SPOT[q] - 0.8) * k, -1.42 * k, 1.6 * k, 2.72 * k); });
        c.font = '600 ' + 0.17 * k + 'px ' + SANS; c.fillText('ACTIVE  A', -0.06 * k, -2.08 * k); c.fillText('NEUTRAL  N', -0.06 * k, 2.06 * k);
      });
      /* supply unit */
      supplyBox(-3.6, 0, 0, 0.98, 0.86, 4.25, 8);
      add(G.supply, [tint(box(0.2, 0.42, 0.5, -3.04, TOP - 0.05, -RAIL, 0.04), RED), tint(box(0.2, 0.42, 0.5, -3.04, TOP - 0.05, RAIL, 0.04), BLUE)], M.plastic);
      [['A', -RAIL, RED, '#ffffff'], ['N', RAIL, BLUE, '#0b2230']].forEach(function (q) {
        print(G.supply, 0.72, 0.72, 160, function (c, k) { c.fillStyle = q[2]; c.beginPath(); c.arc(0.36 * k, 0.36 * k, 0.33 * k, 0, TAU); c.fill(); c.fillStyle = q[3]; c.font = '700 ' + 0.46 * k + 'px ' + SANS; c.fillText(q[0], 0.36 * k, 0.385 * k); }).position.set(-3.6, 0.895, q[1]);
      });
      meters.volts = meter(G.supply, -3.6, 0.05, 0.9, 'V', '', 1.12);
      /* rails on ribbed insulators */
      var posts = [], bolts = [];
      [-1, 1].forEach(function (s) {
        add(G.rails, [box(6.1, 0.1, 0.25, 0, TOP - 0.05, s * RAIL, 0.02)], s < 0 ? M.active : M.copper).name = s < 0 ? 'railA' : 'railN';
        [-2.45, -0.07, 1.75, 2.98].forEach(function (x) {
          posts.push(tint(alongY(lathe([[0, 0], [0.37, 0], [0.37, 0.1], [0.3, 0.1], [0.28, 0.14], [0.22, 0.14], [0.2, 0.1], [0.17, 0.1], [0.15, 0.15], [0.08, 0.15], [0.06, 0.12], [0, 0.16]], 28)), '#8a3b2a')); moved(posts[posts.length - 1], x, 0, s * RAIL); bolts = bolts.concat(bolt(0.055, x, TOP, s * RAIL));
        });
      });
      add(G.rails, posts, M.porcelain); add(G.rails, bolts, M.steel);
      /* switches. The jaws are on the supply side, so an open blade is dead */
      KEYS.forEach(function (q) {
        var x = SPOT[q], b = branches[q] = { closed: 1, blade: new T.Group(), arrow: new T.Group() };
        add(G.switches, [box(0.4, 0.4, 0.98, x, 0.2, -1.08, 0.04)], M.porcelain);
        add(G.switches, [box(0.17, 0.05, 0.42, x, TOP - 0.02, -1.56, 0.01), box(0.17, 0.05, 0.26, x, TOP - 0.02, -0.72, 0.01), box(0.03, 0.27, 0.15, x - 0.047, 0.57, -1.42, 0.008), box(0.03, 0.27, 0.15, x + 0.047, 0.57, -1.42, 0.008), box(0.03, 0.24, 0.15, x - 0.047, 0.57, -0.78, 0.008), box(0.03, 0.24, 0.15, x + 0.047, 0.57, -0.78, 0.008)], M.copper);
        b.blade.position.set(x, 0.6, -0.78); b.blade.name = 'blade' + q; G.switches.add(b.blade);
        add(b.blade, [box(0.05, 0.15, 0.8, 0, 0.02, -0.36, 0.01)], M.copper);
        add(b.blade, [tint(box(0.17, 0.1, 0.15, 0, 0.1, -0.7, 0.03), '#15181a'), tint(cyl(0.05, 0.075, 0.34, 0, 0.3, -0.7, 20), RED)], M.plastic);
        var pin = lathe(rect(-0.1, 0.1, 0, 0.035, 0.006), 14); add(b.blade, [pin], M.steel);
        /* direction arrow over the part. Its length is set from the instantaneous current */
        b.arrow.position.set(x, { R: 1.3, L: 1.58, C: 1.84 }[q], MID); root.add(b.arrow); b.arrow.name = 'arrow' + q;
        var stem = cyl(0.045, 0.045, 1, 0, 0.5, 0, 12), tip = cyl(0.13, 0, 0.26, 0, 0.13, 0, 20); stem.rotateX(Math.PI / 2); tip.rotateX(Math.PI / 2); b.stem = sign(b.arrow, stem, M.arrow); b.tip = sign(b.arrow, tip, M.arrow);
        target(G.parts, 1.5, { R: 1.2, L: 1.4, C: 1.6 }[q], 1.9, x, { R: 0.6, L: 0.7, C: 0.8 }[q], 0.25, q); target(G.switches, 0.8, 1.1, 1.3, x, 0.55, -1.1, q);
      });
      /* the three parts */
      resistor(G.parts, SPOT.R, 0.74, MID); inductor(SPOT.L); capacitor(SPOT.C);
      var y = 0.78, x = SPOT.L;

      /* leads, ring sensors and meters */
      var into = {
        R: bend([[SPOT.R, 0.53, -0.64], [SPOT.R, 0.68, -0.52], [SPOT.R, 0.74, -0.4]], 10), L: bend([[x, 0.53, -0.64], [x, 0.86, -0.58], [x, y + 0.41, -0.31]], 14),
        C: bend([[SPOT.C, 0.53, -0.64], [SPOT.C, 0.9, -0.62], [SPOT.C, 1.3, -0.36], [SPOT.C, 1.27, MID - 0.18]], 22)
      }, out = {
        R: bend([[SPOT.R, 0.74, 0.72], [SPOT.R, 0.68, 0.98], [SPOT.R, 0.66, 1.3], [SPOT.R, 0.5, 1.68]], 18), L: bend([[x, y + 0.41, 0.61], [x, 0.98, 0.86], [x, 0.66, 1.22], [x, 0.5, 1.68]], 20),
        C: bend([[SPOT.C, 1.27, MID + 0.18], [SPOT.C, 1.28, 0.6], [SPOT.C, 0.9, 0.86], [SPOT.C, 0.66, 1.24], [SPOT.C, 0.5, 1.68]], 26)
      }, wires = [], rings = [], thin = [];
      KEYS.forEach(function (q) {
        var sx = SPOT[q], up = TOP + 0.05;
        wires.push(lead(into[q], RED), lead(out[q], BLUE));
        route('in' + q, [[sx, up, -RAIL], [sx, up, -1.6], [sx, 0.75, -1.4], [sx, 0.75, -0.8], [sx, 0.62, -0.66]].concat(into[q].slice(2))); route('out' + q, out[q].concat([[sx, up, RAIL]]));
        var ring = new T.TorusGeometry(0.17, 0.062, 14, 36); ring.rotateX(q === 'R' ? 0 : 0.35); rings.push(tint(moved(ring, sx, 0.665, 1.24), '#1d2226'), tint(box(0.12, 0.44, 0.1, sx + 0.21, 0.22, 1.24, 0.02), '#1d2226'));
        thin.push(lead(bend([[sx + 0.21, 0.06, 1.28], [sx + 0.3, 0.035, 1.6], [sx + 0.24, 0.035, 2.3], [sx + 0.1, 0.1, 2.5]], 14), '#5d666d', 0.02));
        meters[q] = meter(G.meters, sx, 2.62, 1.16, 'I' + q, '');
      });
      var ringA = new T.TorusGeometry(0.22, 0.065, 14, 36); ringA.rotateY(Math.PI / 2); rings.push(tint(moved(ringA, -2.05, TOP - 0.05, -RAIL), '#1d2226')); thin.push(lead(bend([[-2.05, 0.16, -1.62], [-2.05, 0.035, -1.3], [-2.2, 0.035, 0.4], [-2.35, 0.035, 2.2], [-2.6, 0.1, 2.5]], 26), '#5d666d', 0.02));
      add(G.leads, wires, M.lead); add(G.leads, thin, M.plastic, false); add(G.rings, rings, M.plastic); meters.I = meter(G.meters, -2.75, 2.62, 1.16, 'I supply', '');
      var beadY = TOP + 0.035;
      [['1', -2.93, SPOT.R], ['2', SPOT.R, SPOT.L], ['3', SPOT.L, SPOT.C]].forEach(function (q) { route('A' + q[0], [[q[1], beadY, -RAIL], [q[2], beadY, -RAIL]]); route('N' + q[0], [[q[2], beadY, RAIL], [q[1], beadY, RAIL]]); });
      /* energy: heat, magnetic field and electric field */
      field = loops(0.78, 0.5, 0.36, [20, 55, 90, 125, 160], 0.85); field.group.rotation.y = -Math.PI / 2; field.group.position.set(x, y, MID); root.add(field.group);
      halos.R = halo(root, SPOT.R, 0.74, MID, 1.7, 'heat'); halos.L = halo(root, x, y, MID, 2.3, 'field'); halos.C = halo(root, SPOT.C, 0.62, MID, 2.1, 'volt');
    }

    /* ---------- LESSON-AC-06: tuning bench. One series path: supply, resistor, coil, capacitor bank, back to supply ---------- */
    var COIL = { x: -0.95, y: 1.15, z: -1.1, half: 1.42, r: 0.68 }, TRAVEL = 2.35, CORE = 1.4, MILLI = [60, 200], UNIT = 25, cans = [], wheel = null, signs = {}, WINDOW = [92, 208];
    function slideFor(milli) { return TRAVEL * (1 - clamp((milli - MILLI[0]) / (MILLI[1] - MILLI[0]), 0, 1)); } // core further in means more inductance
    function socket(i) { return [1.0 + (i % 4) * 0.93, i < 4 ? 0.96 : 1.84]; }
    function buildBench() {
      bench(-4.35, 4.75, -2.35, 3.25, function (c, k) {
        c.fillStyle = 'rgba(244,246,247,.92)'; c.strokeStyle = 'rgba(236,240,242,.5)'; c.lineWidth = 0.02 * k;
        c.font = '700 ' + 0.3 * k + 'px ' + SANS; c.fillText('R', -3.05 * k, -0.35 * k); c.fillText('L', -2.95 * k, -1.95 * k); c.fillText('C', 0.2 * k, 1.55 * k);
        c.font = '600 ' + 0.17 * k + 'px ' + SANS; c.fillText('CORE OUT, LESS L', 2.6 * k, -2.12 * k);
        c.beginPath(); c.moveTo(3.45 * k, -2.12 * k); c.lineTo(4.1 * k, -2.12 * k); c.moveTo(3.95 * k, -2.2 * k); c.lineTo(4.1 * k, -2.12 * k); c.lineTo(3.95 * k, -2.04 * k); c.stroke();
      });
      /* supply unit and resistor */
      supplyBox(-3.3, 0, 1.62, 1.6, 0.92, 1.4, 7);
      add(G.supply, [tint(box(0.34, 0.4, 0.16, -3.6, 0.52, 0.86, 0.04), RED), tint(box(0.16, 0.4, 0.34, -2.44, 0.4, 1.9, 0.04), BLUE)], M.plastic);
      [['A', -3.75, 1.2, RED, '#ffffff'], ['N', -2.8, 1.2, BLUE, '#0b2230']].forEach(function (q) { print(G.supply, 0.5, 0.5, 160, function (c, k) { c.fillStyle = q[3]; c.beginPath(); c.arc(0.25 * k, 0.25 * k, 0.23 * k, 0, TAU); c.fill(); c.fillStyle = q[4]; c.font = '700 ' + 0.32 * k + 'px ' + SANS; c.fillText(q[0], 0.25 * k, 0.268 * k); }).position.set(q[1], 0.955, q[2]); });
      meters.volts = meter(G.supply, -3.3, 1.86, 1.02, 'V', '', 1.16);
      resistor(G.resistor, -3.6, 0.72, -0.3);

      /* coil: former, winding and stands */
      var c0 = COIL, put = function (g) { return moved(g, c0.x, c0.y, c0.z); }, coil = helix(c0.half - 0.06, c0.r, 22, 0.057, lite ? 6 : 8, 180, WINDOW, 40), tube = rect(-c0.half, c0.half, 0.5, 0.605);
      add(G.winding, coil.fixed.map(put), M.coil); add(G.cover, coil.cover.map(put), M.coil);
      var former = [put(sweep(tube, WINDOW[1], WINDOW[0] + 360, 40))]; [-1, 1].forEach(function (e) { former.push(put(lathe(rect(e * (c0.half + 0.045) - 0.045, e * (c0.half + 0.045) + 0.045, 0.49, 0.85, 0.015), 56))); });
      add(G.winding, former.map(function (g) { return tint(g, '#2a2420'); }), M.plastic); add(G.cover, [tint(put(sweep(tube, WINDOW[0], WINDOW[1], 18)), '#2a2420')], M.plastic);
      var stands = []; [-1, 1].forEach(function (e) { stands.push(box(0.13, 0.42, 1.0, c0.x + e * (c0.half + 0.045), 0.21, c0.z, 0.02), box(0.42, 0.06, 1.16, c0.x + e * (c0.half + 0.045), 0.03, c0.z, 0.015)); });
      add(G.stands, stands, M.alloy);
      var post = [], cap = [], front = c0.z + c0.r; [-1, 1].forEach(function (e) {
        var x = c0.x + e * (c0.half - 0.06); post.push(cyl(0.045, 0.045, 0.3, 0, 0, 0, 16)); post[post.length - 1].rotateX(Math.PI / 2); moved(post[post.length - 1], x, c0.y, front + 0.12);
        var knob = cyl(0.1, 0.085, 0.13, 0, 0, 0, 20); knob.rotateX(Math.PI / 2); cap.push(tint(moved(knob, x, c0.y, front + 0.24), e < 0 ? RED : '#c98b2d'));
      });
      add(G.winding, post, M.brass); add(G.winding, cap, M.plastic);

      /* core, carriage and lead screw */
      var coreX = function (g) { return moved(g, c0.x, c0.y, c0.z); };
      add(G.core, [coreX(lathe(rect(-CORE, CORE, 0, 0.43, 0.02), 56, true))], M.core).name = 'core';
      add(G.core, [coreX(lathe(rect(CORE - 0.02, CORE + 0.06, 0, 0.44, 0.015), 48)), coreX(lathe(rect(-CORE - 0.03, -CORE + 0.02, 0, 0.44, 0.012), 48)), coreX(lathe(rect(CORE, CORE + 0.42, 0, 0.11, 0.01), 28))], M.brass);
      var cx = c0.x + CORE + 0.52, carriage = [box(0.24, 1.02, 0.92, cx, 0.88, c0.z, 0.03), box(0.34, 0.24, 1.0, cx, 0.5, c0.z, 0.03)]; add(G.core, carriage, M.alloy);
      var pointer = box(0.045, 0.2, 0.05, cx, 0.62, -0.57, 0.01); add(G.core, [tint(pointer, '#ff8a1c'), tint(box(0.045, 0.045, 0.2, cx, 0.7, -0.63, 0.01), '#ff8a1c')], M.plastic);
      var x0 = 0.78, x1 = 3.68, ends = [], rods = [];
      [x0, x1].forEach(function (x) { ends.push(box(0.13, 0.76, 1.02, x, 0.38, c0.z, 0.02)); });
      [-0.34, 0.34].forEach(function (z) { rods.push(moved(lathe(rect(x0 - 0.06, x1 + 0.06, 0, 0.055, 0.008), 20), 0, 0.48, c0.z + z)); });
      add(G.drive, ends, M.alloy); add(G.drive, rods, M.steel);
      var screw = new T.Group(); wheel = new T.Group(); wheel.name = 'wheel'; screw.position.set(0, 0.62, c0.z); G.drive.add(screw); screw.add(wheel);
      var thread = helix((x1 - x0) / 2 - 0.08, 0.062, 26, 0.014, 4, 0, null, lite ? 10 : 16).fixed; thread.forEach(function (g) { moved(g, (x0 + x1) / 2, 0, 0); });
      add(wheel, thread.concat([lathe(rect(x0, x1 + 0.52, 0, 0.055, 0.008), 18)]), M.steel, false);
      var rim = new T.TorusGeometry(0.44, 0.05, 14, 48), hub = []; rim.rotateY(Math.PI / 2); hub.push(tint(moved(rim, x1 + 0.45, 0, 0), '#1b1f22'));
      add(wheel, hub, M.plastic); var spokes = [lathe(rect(-0.07, 0.07, 0, 0.12, 0.012), 24)]; for (var a = 0; a < 3; a++) { var sp = box(0.05, 0.42, 0.07, 0, 0.22, 0, 0.012); sp.rotateX(a * TAU / 3); spokes.push(sp); } spokes.forEach(function (g) { moved(g, x1 + 0.45, 0, 0); }); add(wheel, spokes, M.alloy);
      var grip = lathe(rect(0, 0.26, 0, 0.055, 0.02), 18); add(wheel, [tint(moved(grip, x1 + 0.48, 0.4, 0), '#c62f38')], M.plastic);
      var ruler = print(G.drive, 2.94, 0.42, 190, function (c, k) {
        c.fillStyle = '#e9ecee'; c.fillRect(0, 0, 2.94 * k, 0.42 * k); c.fillStyle = c.strokeStyle = '#14191d';
        for (var v = MILLI[0]; v <= MILLI[1]; v += 10) { var px = (cx + slideFor(v) - 0.76) * k, big = v % 20 === 0; c.lineWidth = (big ? 0.018 : 0.01) * k; c.beginPath(); c.moveTo(px, 0); c.lineTo(px, (big ? 0.14 : 0.09) * k); c.stroke(); if (big) { c.font = '700 ' + 0.17 * k + 'px ' + SANS; c.fillText(v, px, 0.26 * k); } }
        c.font = '700 ' + 0.12 * k + 'px ' + SANS; c.fillText('mH', 2.84 * k, 0.07 * k);
      }); ruler.position.set(2.23, 0.44, -0.4); ruler.rotation.x = 0.7;
      add(G.drive, [box(2.94, 0.03, 0.42, 0, 0, 0, 0.01)].map(function (g) { g.rotateX(0.7); return moved(g, 2.23, 0.422, -0.412); }).concat([box(0.05, 0.42, 0.05, 0.86, 0.21, -0.44, 0.01), box(0.05, 0.42, 0.05, 3.6, 0.21, -0.44, 0.01)]), M.alloy);

      /* capacitor bank: eight sockets of 25 microfarads, all in parallel between two comb-shaped busbars */
      var comb = [], neutral = [], rings = [], label = [];
      add(G.bank, [tint(box(4.0, 0.2, 2.0, 2.4, 0.1, 1.4, 0.05), '#262b30')], M.plastic);
      comb.push(box(3.62, 0.04, 0.1, 2.26, 0.215, 0.53, 0.008)); neutral.push(box(3.62, 0.04, 0.1, 2.5, 0.215, 2.27, 0.008));
      for (a = 0; a < 4; a++) { var sx = socket(a)[0]; comb.push(box(0.07, 0.04, 1.56, sx - 0.4, 0.215, 1.27, 0.008)); neutral.push(box(0.07, 0.04, 1.56, sx + 0.4, 0.215, 1.53, 0.008)); [0, 4].forEach(function (r) { var z = socket(a + r)[1]; comb.push(box(0.16, 0.03, 0.08, sx - 0.31, 0.22, z, 0.006)); neutral.push(box(0.16, 0.03, 0.08, sx + 0.31, 0.22, z, 0.006)); }); }
      add(G.bank, comb, M.copper); add(G.bank, neutral, M.brass);
      var can = canParts(0.3, 0.92, true), geo = { can: merge(can.can), cover: merge(can.cover), dark: merge(can.sleeve.concat(can.top)), sleeve: merge(can.coverSleeve), studs: merge(can.studs), foil: merge(can.foil) };
      for (a = 0; a < 8; a++) {
        var at = socket(a), o = new T.Group(), lid = new T.Group(); o.position.set(at[0], 0.23, at[1]); o.name = 'can' + a; G.cans.add(o); o.add(lid);
        add(o, geo.can, M.can); add(o, geo.dark, M.plastic); add(o, geo.studs, M.brass); add(o, geo.foil, M.foil); add(lid, geo.cover, M.can); add(lid, geo.sleeve, M.plastic);
        rings.push(moved(alongY(lathe(rect(0, 0.05, 0.315, 0.35, 0.008), 32)), at[0], 0.2, at[1])); label.push(tint(moved(alongY(lathe(rect(0, 0.012, 0, 0.31), 28)), at[0], 0.2, at[1]), '#0f1214'));
        cans.push({ group: o, lid: lid, level: 0, glow: null }); target(G.bank, 0.84, 0.24, 0.84, at[0], 0.2, at[1], 'socket' + a); target(o, 0.66, 1.1, 0.66, 0, 0.5, 0, 'can' + a);
      }
      add(G.bank, rings, M.steel); add(G.bank, label, M.plastic);

      /* wires. Every one carries the same current */
      var left = [c0.x - c0.half + 0.06, c0.y, front + 0.2], right = [c0.x + c0.half - 0.06, c0.y, front + 0.2], runs = {
        supply: [bend([[-3.6, 0.55, 0.78], [-3.6, 0.6, 0.6], [-3.6, 0.72, 0.42], [-3.6, 0.72, 0.28]], 12), RED],
        coil: [bend([[-3.6, 0.72, -0.88], [-3.56, 0.76, -1.12], [-3.2, 0.98, -1.16], [-2.75, 1.14, -0.66], left], 30), RED],
        bank: [bend([right, [0.62, 1.05, 0.02], [0.62, 0.62, 0.3], [0.56, 0.3, 0.42], [0.56, 0.24, 0.53]], 26), RED],
        back: [bend([[0.74, 0.24, 2.27], [0.2, 0.12, 2.32], [-1.0, 0.09, 2.3], [-1.8, 0.2, 2.02], [-2.36, 0.4, 1.9]], 34), BLUE]
      };
      add(G.leads, Object.keys(runs).map(function (n) { route(n, runs[n][0]); return lead(runs[n][0], runs[n][1], 0.046); }), M.lead);
      var ring = new T.TorusGeometry(0.18, 0.062, 14, 36), thin = []; ring.rotateY(Math.PI / 2); add(G.leads, [tint(moved(ring, -0.85, 0.24, 2.3), '#1d2226')], M.plastic);
      thin.push(lead(bend([[-0.85, 0.05, 2.45], [-0.95, 0.035, 2.6], [-1.05, 0.08, 2.7]], 8), '#5d666d', 0.02), lead(bend([left, [-2.3, 0.6, 0.0], [-1.75, 0.05, 0.25], [-1.3, 0.09, 0.4]], 16), '#5d666d', 0.02), lead(bend([right, [0.35, 0.6, 0.05], [-0.2, 0.05, 0.3], [-0.6, 0.09, 0.4]], 16), '#5d666d', 0.02),
        lead(bend([[4.1, 0.24, 0.53], [4.5, 0.12, 0.7], [4.52, 0.035, 2.2], [3.1, 0.05, 2.75]], 22), '#5d666d', 0.02), lead(bend([[2.0, 0.24, 2.29], [2.0, 0.08, 2.5], [2.05, 0.06, 2.66]], 8), '#5d666d', 0.02));
      add(G.leads, thin, M.plastic, false);
      meters.I = meter(G.meters, -1.1, 2.82, 1.16, 'I', ''); meters.L = meter(G.meters, c0.x, 0.5, 1.16, 'VL', ''); meters.C = meter(G.meters, 2.35, 2.82, 1.16, 'VC', '');

      /* warning triangles. They light and stay lit, never flash, when a part sits above the supply voltage */
      [['L', 0.18, 0.42], ['C', 3.4, 2.82]].forEach(function (q) {
        function tri(size) { var s = new T.Shape(); [0, 1, 2].forEach(function (i) { var t = (90 + i * 120) * RAD; s[i ? 'lineTo' : 'moveTo'](size * Math.cos(t), size * Math.sin(t)); }); s.closePath(); return s; }
        var o = new T.Group(); o.position.set(q[1], 0.4, q[2]); o.rotation.x = -0.35; G.meters.add(o); var plateMat = basic({ color: '#565c62' });
        add(o, [tint(new T.ExtrudeGeometry(tri(0.42), { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.015, bevelSegments: 2 }), '#15181a'), tint(box(0.07, 0.3, 0.05, 0, -0.32, -0.02, 0.01), '#2e3338')], M.plastic);
        var plate = sign(o, new T.ShapeGeometry(tri(0.37)), plateMat); plate.position.z = 0.068; var ink = basic({ color: '#15181a' });
        var bar = sign(o, new T.PlaneGeometry(0.07, 0.24), ink); bar.position.set(0, 0.06, 0.072); var dot = sign(o, new T.CircleGeometry(0.045, 18), ink); dot.position.set(0, -0.12, 0.072); signs[q[0]] = plateMat;
      });
      field = loops(1.75, 0.82, 0.55, [28, 62, 98, 134, 168], 1.1); field.group.position.set(c0.x, c0.y, c0.z); root.add(field.group);
      halos.R = halo(root, -3.6, 0.72, -0.3, 1.7, 'heat'); halos.L = halo(root, c0.x, c0.y, c0.z, 4.2, 'field'); cans.forEach(function (c, i) { c.glow = halos['can' + i] = halo(c.group, 0, 0.5, 0, 1.35, 'volt'); });
      halos.hotL1 = halo(root, left[0], left[1], left[2], 0.75, 'warn'); halos.hotL2 = halo(root, right[0], right[1], right[2], 0.75, 'warn'); halos.hotC = halo(root, 0.56, 0.24, 0.53, 0.75, 'warn');
    }

    /* ---------- flat instruments ---------- */
    var KIND = { parallel: 'arrows', neutral: 'arrows', bench: 'bars', bank: 'bars', mixed: 'ohms' };
    var WORDS = { parallel: ['Currents at this instant', ['IR', 'IL', 'IC', 'I']], neutral: ['Currents at this instant', ['L1', 'L2', 'L3', 'N']], bench: ['RMS volts across each part', ['Supply', 'VL', 'VC', 'VR']], bank: ['Capacitor ohms, XC', ['50', '150', '250']], mixed: ['Ohms, tip to tail', []] };
    var panel = null, P = null, PW = 0, PH = 0;
    function buildPanel(name) {
      panel = S.panel = div('cc-panel', layer); P = S.P = { kind: KIND[name] };
      P.title = div('cc-more', panel, 'b'); P.svg = shape('svg', { width: 10, height: 10 }, panel); P.sum = div('cc-sum', panel); P.sumA = div('', P.sum, 'span'); P.gap = document.createTextNode(' '); P.sum.appendChild(P.gap); P.sumB = div('', P.sum, 'span');
      P.compare = div('cc-more', panel, 'span'); P.note = div('cc-note', panel); P.noteB = div('', P.note, 'b'); P.noteS = div('cc-more', P.note, 'span'); P.foot = div('cc-more', panel, 'small'); P.rows = [];
      put(P.title, WORDS[name][0]);
      if (P.kind === 'ohms') { // four sides and the result, longest list first. Pair view uses the last two sides only
        P.sides = ['var(--amp)', 'var(--field)', 'var(--amp)', 'var(--volt)', 'currentColor'].map(function (colour, i) { var o = { line: shape('path', { fill: 'none', 'stroke-width': i === 4 ? 4 : 2.6 }, P.svg), tip: shape('path', { stroke: 'none' }, P.svg), text: shape('text', { 'dominant-baseline': 'middle' }, P.svg) }; o.line.style.stroke = o.tip.style.fill = o.text.style.fill = colour; return o; });
      } else if (P.kind === 'arrows') {
        P.mid = shape('path', { stroke: 'currentColor', 'stroke-width': 1, opacity: 0.5, fill: 'none' }, P.svg); P.up = shape('text', { x: 0, y: 11 }, P.svg); put(P.up, name === 'neutral' ? 'N is L1 + L2 + L3' : 'Up = towards neutral');
        WORDS[name][1].forEach(function (t, i) { P.rows.push({ stem: shape('path', { fill: 'none', 'stroke-width': i === 3 ? 5 : 4 }, P.svg), tip: shape('path', { stroke: 'none' }, P.svg), dot: shape('circle', { r: 2.6 }, P.svg), text: shape('text', { 'text-anchor': 'middle' }, P.svg), name: t }); });
      } else {
        WORDS[name][1].forEach(function (t) { var r = { name: shape('text', { x: 0, 'dominant-baseline': 'middle' }, P.svg), bed: shape('rect', { rx: 2 }, P.svg), bar: shape('rect', { rx: 2 }, P.svg), value: shape('text', { 'text-anchor': 'end', 'dominant-baseline': 'middle' }, P.svg) }; put(r.name, t); r.bed.style.fill = 'var(--bed)'; P.rows.push(r); });
        P.mark = shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-dasharray': '3 3' }, P.svg);
      }
    }
    function sizePanel() {
      PW = small ? W - 28 : 176; PH = small ? (P.kind === 'bars' ? 58 : 60) : (P.kind === 'bars' ? 112 : clamp(H - 278, 84, 158)); P.svg.setAttribute('width', PW); P.svg.setAttribute('height', PH);
      if (P.kind === 'ohms') return; // drawn to fit by drawOhms
      if (P.kind === 'arrows') {
        P.up.style.display = small ? 'none' : ''; P.y0 = small ? 2 : 18; P.y1 = PH - 16; P.my = (P.y0 + P.y1) / 2; P.mid.setAttribute('d', 'M0 ' + P.my + 'H' + PW);
        P.rows.forEach(function (r, i) { r.x = PW / 4 * (i + 0.5); r.text.setAttribute('x', r.x); r.text.setAttribute('y', PH - 3); r.dot.setAttribute('cx', r.x); r.dot.setAttribute('cy', P.my); });
      } else {
        P.bx = 48; P.room = PW - 48 - 56; var each = PH / P.rows.length, thick = Math.min(16, each * 0.66);
        P.rows.forEach(function (r, i) { var y = each * (i + 0.5); r.name.setAttribute('y', y); r.value.setAttribute('y', y); r.value.setAttribute('x', PW); [r.bed, r.bar].forEach(function (b) { b.setAttribute('x', P.bx); b.setAttribute('y', y - thick / 2); b.setAttribute('height', thick); }); r.bed.setAttribute('width', P.room); });
      }
      }
    // Four signed arrows from one zero line.
    function drawArrows(list, k) { // list: { on, now }
      list.forEach(function (b, i) {
        var r = P.rows[i], len = b.now * k, size = Math.abs(len), dot = !b.on || size < 1.5, way = len > 0 ? -1 : 1, head = Math.min(small ? 8 : 11, size), wide = head * 0.55, colour = i < 3 ? 'var(--amp)' : 'currentColor', x = r.x, tip = P.my + way * size, neck = tip - way * head;
        r.stem.style.display = r.tip.style.display = dot ? 'none' : ''; r.dot.style.display = dot ? '' : 'none'; r.stem.style.stroke = r.tip.style.fill = r.dot.style.fill = colour;
        if (!dot) { r.stem.setAttribute('d', 'M' + x + ' ' + P.my + 'V' + neck.toFixed(2)); r.tip.setAttribute('d', 'M' + x + ' ' + tip.toFixed(2) + 'L' + (x - wide).toFixed(2) + ' ' + neck.toFixed(2) + 'H' + (x + wide).toFixed(2) + 'Z'); }
        put(r.text, r.name + (b.on ? '' : ' out'));
      });
    }
    // Impedance sides tip to tail. Inductor ohms go up, capacitor ohms go down, as on the whiteboard.
    function drawOhms(sides, names) { // sides: [r1, xl1, rp, xp], zero for a side that is not shown
      var r1 = sides[0], x1 = sides[1], pts = [[0, 0], [r1, 0], [r1, -x1], [r1 + sides[2], -x1], [r1 + sides[2], sides[3] - x1]], low = Math.max(0, pts[4][1]), k = Math.min((PW - 44) / pts[4][0], (PH - 34) / (low + x1)), ox = 8, oy = 18 + x1 * k;
      P.sides.forEach(function (o, i) {
        var a = i === 4 ? pts[0] : pts[i], b = i === 4 ? pts[4] : pts[i + 1], ax = ox + a[0] * k, ay = oy + a[1] * k, bx = ox + b[0] * k, by = oy + b[1] * k, len = Math.hypot(bx - ax, by - ay), none = len < 1, head = Math.min(i === 4 ? 11 : 8, len * 0.6), ux = (bx - ax) / (len || 1), uy = (by - ay) / (len || 1), nx = bx - ux * head, ny = by - uy * head, w = head * 0.5;
        [o.line, o.tip, o.text].forEach(function (n) { n.style.display = none ? 'none' : ''; }); if (none) return;
        o.line.setAttribute('d', 'M' + ax.toFixed(2) + ' ' + ay.toFixed(2) + 'L' + nx.toFixed(2) + ' ' + ny.toFixed(2)); o.tip.setAttribute('d', 'M' + bx.toFixed(2) + ' ' + by.toFixed(2) + 'L' + (nx - uy * w).toFixed(2) + ' ' + (ny + ux * w).toFixed(2) + 'L' + (nx + uy * w).toFixed(2) + ' ' + (ny - ux * w).toFixed(2) + 'Z');
        // R1 sits under its line, XL1 to the left of its own, Rp above and Xp to the right.
        var at = [[(ax + bx) / 2, by + 11, 'middle'], [ax - 6, (ay + by) / 2, 'end'], [(ax + bx) / 2, by - 10, 'middle'], [ax + 6, (ay + by) / 2, 'start'], [(ax + bx) / 2, (ay + by) / 2 + 14, 'middle']][i];
        o.text.setAttribute('x', at[0].toFixed(1)); o.text.setAttribute('y', at[1].toFixed(1)); o.text.setAttribute('text-anchor', at[2]); put(o.text, names[i]);
      });
    }
    function noteIs(kind, head, body) { var name = 'cc-note' + (kind ? ' cc-' + kind : ''); if (P.note.className !== name) P.note.className = name; put(P.noteB, head); put(P.noteS, body || ''); }

    /* ---------- callouts, in two rows kept in left to right order so the lines never cross ---------- */
    var LABELS = null, tmp = new T.Vector3(), sized = false, flagged = false; // flagged: the supply is not the plain nominal one, so its label always shows
    function label(name, row, group, at, phone, rank, needed) {
      var o = div('cc-lab', layer), main = div('', o, 'span'), sub = div('', o, 'small');
      LABELS.push({ name: name, row: row, group: group, at: new T.Vector3().fromArray(at), phone: phone, rank: rank, needed: needed, div: o, main: main, sub: sub, line: shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }, svg), dot: shape('circle', { r: 2.8, fill: 'currentColor' }, svg), w: 0, h: 0, x: 0, y: 0, left: 0, top: 0, on: true });
    }
    function words(name, main, sub, kind) { var l = LABELS.filter(function (o) { return o.name === name; })[0], cls = 'cc-lab' + (kind ? ' cc-' + kind : ''); if (l.main.textContent !== main || l.sub.textContent !== (sub || '')) { put(l.main, main); put(l.sub, sub || ''); l.w = 0; } if (l.div.className !== cls) l.div.className = cls; }
    function buildLabels(name) {
      if (name === 'mixed') {
        label('R1', 0, G.parts, [PLACE.R1, 0.96, MID - 0.3], true, 7); label('L1', 0, G.parts, [PLACE.L1, 1.2, MID - 0.2], true, 7); label('R2', 0, G.parts, [PLACE.R2, 0.96, MID - 0.3], true, 9); label('C2', 0, G.parts, [PLACE.C2, 1.1, MID - 0.3], true, 9);
        label('supply', 1, G.supply, [-3.3, 0.5, 2.13], false, 9); label('pair', 1, G.base, [(PLACE.R2 + PLACE.C2) / 2, 0.05, 1.42], false, 6); label('neutral', 1, G.rails, [-0.6, TOP, RAIL], false, 3);
      } else if (name === 'neutral') {
        PHASE.forEach(function (p, n) { label(p.name, 0, G.rails, [-1.3 + n * 0.5, TOP, p.z], true, 8 - n); });
        label('load', 0, G.cover, [LOADX[2], 0.74, 0.4], false, 3); label('neutral', 1, G.rails, [-0.2, TOP, RAIL], true, 9); label('supply', 1, G.supply, [-3.3, 0.5, 2.13], false, 5);
      } else if (name === 'bank') {
        label('vsd', 0, G.cover, [-1.55, 1.02, 0.4], true, 6); label('led', 0, G.cover, [0.15, 0.52, 0.4], true, 5); label('fuse', 0, G.fuses, [CANX[1], 0.64, 0.22], true, 9); label('bank', 1, G.parts, [CANX[2], 0.6, 1.3], false, 7); label('supply', 1, G.supply, [-3.3, 0.5, 2.13], false, 5);
      } else if (name === 'parallel') {
        label('R', 0, G.parts, [SPOT.R, 0.96, MID - 0.3], true, 9); label('L', 0, G.parts, [SPOT.L, 1.2, MID - 0.2], true, 9); label('C', 0, G.parts, [SPOT.C, 1.1, MID - 0.3], true, 9);
        label('supply', 1, G.supply, [-3.3, 0.5, 2.13], false, 5); label('neutral', 1, G.rails, [0.0, TOP, RAIL], false, 4); label('switch', 0, G.switches, [SPOT.C + 0.2, 0.36, -1.1], false, 2); label('ring', 1, G.rings, [SPOT.L + 0.2, 0.6, 1.26], false, 1);
      } else {
        label('L', 0, G.winding, [COIL.x - 0.5, COIL.y + COIL.r, COIL.z], true, 9); label('core', 0, G.core, [COIL.x + CORE + 0.52, 1.38, COIL.z], true, 7); label('C', 0, G.cans, [socket(1)[0], 1.2, socket(1)[1]], true, 8);
        label('supply', 1, G.supply, [-3.3, 0.4, 2.32], false, 6); label('R', 0, G.resistor, [-3.6, 0.94, -0.5], false, 5); label('socket', 1, G.bank, [socket(7)[0], 0.24, socket(7)[1]], false, 3); label('wheel', 1, G.drive, [4.13, 0.2, COIL.z + 0.2], false, 1);
      }
    }
    function onScreen(point, matrix) { tmp.copy(point).applyMatrix4(matrix).project(camera); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; }
    function layout(show) {
      if (!sized) { LABELS.forEach(function (l) { l.w = 0; }); sized = true; }
      var x0 = small ? 6 : 8, x1 = W - (small ? 6 : padRight), GAP = small ? 4 : 8;
      [0, 1].forEach(function (row) {
        var list = LABELS.filter(function (l) { return l.row === row && show && (!small || l.phone || (flagged && l.name === 'supply')); }), total;
        function measure(l) { if (!l.on) { l.on = true; l.div.style.display = l.line.style.display = l.dot.style.display = ''; l.w = 0; } if (!l.w) { l.w = l.div.offsetWidth; l.h = l.div.offsetHeight; } }
        list.forEach(measure); list.sort(function (a, b) { return b.rank - a.rank; });
        while (list.length > 1 && (total = list.reduce(function (t, l) { return t + l.w + GAP; }, -GAP)) > x1 - x0) list.pop();
        LABELS.forEach(function (l) { if (l.row === row && l.on && list.indexOf(l) < 0) { l.on = false; l.div.style.display = l.line.style.display = l.dot.style.display = 'none'; } });
        list.forEach(function (l) { var p = onScreen(l.at, l.group.matrixWorld); l.x = p[0]; l.y = p[1]; });
        list.sort(function (a, b) { return a.x - b.x; });
        var edge = x0; list.forEach(function (l) { l.left = Math.max(edge, l.x - l.w / 2); edge = l.left + l.w + GAP; });
        edge = x1; for (var i = list.length - 1; i >= 0; i--) { list[i].left = Math.min(list[i].left, edge - list[i].w); edge = list[i].left - GAP; }
        list.forEach(function (l) {
          l.top = row ? H - (small ? 115 : 8) - l.h : (small ? 5 : 8); var from = clamp(l.x, l.left + 8, l.left + l.w - 8), y = row ? l.top : l.top + l.h;
          l.div.style.transform = 'translate(' + l.left.toFixed(1) + 'px,' + l.top.toFixed(1) + 'px)';
          l.line.setAttribute('d', 'M' + from.toFixed(1) + ' ' + y.toFixed(1) + 'L' + l.x.toFixed(1) + ' ' + l.y.toFixed(1)); l.dot.setAttribute('cx', l.x.toFixed(1)); l.dot.setAttribute('cy', l.y.toFixed(1));
        });
      });
    }

    /* ---------- lights and theme ---------- */
    var key = new T.DirectionalLight(), fill = new T.DirectionalLight(), rimLight = new T.DirectionalLight();
    key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.025; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = -7.5; sc.right = 7.5; sc.top = 6; sc.bottom = -5; sc.near = 1; sc.far = 26; scene.add(key, fill, rimLight);
    var envs = {}, style = 0, small = false, look = LOOKS[3];
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      look = LOOKS[next]; style = next;
      if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure;
      stage.className = 'cc-stage ' + look.css + (small ? ' cc-small' : ''); stage.style.background = look.back;
      lamp(key, look.key); lamp(fill, look.fill); lamp(rimLight, look.rim); M.floor.opacity = look.floor; M.blob.opacity = look.blob; M.board.color.set(look.board); M.bead.color.set(look.bead); M.arrow.color.set(look.arrow); M.ring.color.set(look.warn); if (field) field.material.color.set(look.field);
      Object.keys(halos).forEach(function (n) { halos[n].colour.set(halos[n].hue === 'heat' ? '#ff6a1c' : look[halos[n].hue]); });
    }

    /* ---------- framing: fit the real parts into the space the words leave ---------- */
    var W = 0, H = 0, padTop = 8, padBottom = 8, padRight = 8, dirtySize = true, fitDist = 14, fitTarget = new T.Vector3(), probe = new T.PerspectiveCamera(27, 1, 0.5, 90), framed = false, turn = 0, turnLeft = 0, rest = null;
    function measureParts() {
      scene.updateMatrixWorld(true);
      Object.keys(SHIFT).forEach(function (n) { if (n === 'ground' || n === 'leads') return; var b = new T.Box3().setFromObject(G[n]); if (!b.isEmpty()) rest.push({ name: n, box: b }); });
    }
    function silhouette(e) {
      var out = []; rest.forEach(function (r) { var o = SHIFT[r.name]; [r.box.min.x, r.box.max.x].forEach(function (x) { [r.box.min.y, r.box.max.y].forEach(function (y) { [r.box.min.z, r.box.max.z].forEach(function (z) { out.push(new T.Vector3(x + o[0] * e, y + o[1] * e, z + o[2] * e)); }); }); }); }); return out;
    }
    function homeward() { return HOME.clone().applyAxisAngle(AXIS, -turn * RAD); }
    function fit(e) {
      var pts = silhouette(e), halfW = Math.max(0.3, 1 - ((small ? 8 : 20) + (small ? 0 : padRight)) / W), halfH = Math.max(0.3, 1 - (8 + padTop + padBottom) / H), target = new T.Vector3(0, 0.3 + e * 0.6, 0.4), dist = 16, v = new T.Vector3(), right = new T.Vector3(), upward = new T.Vector3();
      probe.fov = camera.fov; probe.aspect = W / H; probe.updateProjectionMatrix();
      for (var i = 0; i < 16; i++) {
        probe.position.copy(target).addScaledVector(HOME, dist); probe.lookAt(target); probe.updateMatrixWorld(true);
        var a0 = 9, a1 = -9, b0 = 9, b1 = -9; pts.forEach(function (p) { v.copy(p).project(probe); a0 = Math.min(a0, v.x); a1 = Math.max(a1, v.x); b0 = Math.min(b0, v.y); b1 = Math.max(b1, v.y); });
        var hh = Math.tan(probe.fov * RAD / 2) * dist; right.setFromMatrixColumn(probe.matrixWorld, 0); upward.setFromMatrixColumn(probe.matrixWorld, 1);
        target.addScaledVector(right, (a0 + a1) / 2 * hh * probe.aspect).addScaledVector(upward, (b0 + b1) / 2 * hh); dist = clamp(dist * Math.max((a1 - a0) / 2 / halfW, (b1 - b0) / 2 / halfH), 5, 80);
      }
      return { dist: dist, target: target };
    }
    function reframe(e, home) {
      var next = fit(e), start = home || !framed, dir = start ? homeward() : camera.position.clone().sub(controls.target), ratio = start ? 1 : dir.length() / fitDist;
      if (start) controls.target.copy(next.target); else controls.target.add(next.target).sub(fitTarget);
      dir.normalize(); fitDist = next.dist; fitTarget.copy(next.target); controls.minDistance = fitDist * 0.35; controls.maxDistance = fitDist * 1.7; camera.far = fitDist * 4; camera.updateProjectionMatrix();
      camera.position.copy(controls.target).addScaledVector(dir, clamp(fitDist * ratio, controls.minDistance, controls.maxDistance)); camera.lookAt(controls.target); framed = true; dirty = true;
    }
    function resize() {
      dirtySize = false; W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return;
      small = W < 600; sized = false; stage.classList.toggle('cc-small', small); var two = S.name !== 'bench'; padTop = small ? (two ? 42 : 30) : (two ? 54 : 38); padBottom = small ? (flagged || S.name === 'neutral' ? 142 : 114) : 40; padRight = small ? 6 : 212; sizePanel();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.6 : 2)); renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.setViewOffset(W, H, small ? 0 : padRight / 2, (padBottom - padTop) / 2, W, H); camera.updateProjectionMatrix(); reframe(smooth(now.explode)); dirty = true;
    }

    /* ---------- state that eases. The electrical picture never does: it comes straight from the lesson clock ---------- */
    var now = { explode: 0, open: 0, slide: 0 }, began = false, dirty = true, lost = false, live = true, signature = '', homeNext = false, glide = null;
    function towards(o, name, goal, seconds, dt, jump) {
      var v = o[name]; if (v === goal) return false; var step = dt / seconds;
      o[name] = jump || Math.abs(goal - v) <= step ? goal : v + (goal > v ? step : -step); dirty = true; return true;
    }
    function onSize() { dirtySize = true; } function onChange() { dirty = true; }
    function onDown() { glide = null; turnLeft = 0; el.style.cursor = 'grabbing'; } function onUp() { el.style.cursor = 'grab'; }
    function onLost(e) { e.preventDefault(); lost = true; }
    function onBack() { lost = false; envs = {}; style = 0; dirty = true; } // the old reflections died with the old context
    var watcher = null;
    function arrange(e, open) {
      Object.keys(SHIFT).forEach(function (n) { G[n].position.set(SHIFT[n][0] * e, SHIFT[n][1] * e, SHIFT[n][2] * e); });
      var up = open * 1.9, out = open * 1.5; G.leads.visible = e < 0.02; // leads come off before the parts move
      if (S.name !== 'bench') { G.cover.position.x += out * 0.7; G.cover.position.y += up; } else { G.cover.position.y += up; G.cover.position.z += out; G.core.position.x += now.slide; wheel.rotation.x = now.slide / 0.3 * TAU; }
      G.cover.visible = open < 0.985;
    }

    /* LESSON-AC-05: every number comes from d. d.branches[].now is positive towards neutral, d.net is positive when inductive */
    function showBoard(s, d, e, fr) { // fr is given for the parallel resonance circuit of LESSON-AC-06
      var calm = e < 0.02, ref = Math.max(d.full.R, d.full.L, d.full.C) || 1, sine = Math.sin(s.phase * RAD), shift = {}, by = {}, K = 0.034;
      d.branches.forEach(function (b) {
        var q = b.key, o = branches[q], run = b.on && calm && o.closed > 0.98; by[q] = b;
        o.blade.rotation.x = 1.25 * (1 - smooth(o.closed)); shift[q] = run ? -Math.cos((s.phase + b.lead) * RAD) * b.amps * K : 0;
        flow('in' + q, shift[q], run && b.amps > 0.005); flow('out' + q, shift[q], run && b.amps > 0.005);
        var len = 1.6 * b.now / (Math.SQRT2 * ref), size = Math.abs(len), tip = Math.min(0.26, size * 0.62); o.arrow.visible = run && size > 0.07;
        if (o.arrow.visible) { o.arrow.rotation.y = len < 0 ? Math.PI : 0; o.stem.position.z = -size / 2; o.stem.scale.z = size - tip; o.tip.position.z = size / 2 - tip; o.tip.scale.setScalar(tip / 0.26); }
        meters[q].set(num(b.amps) + ' A', (q === 'R' ? 'R ' : 'X' + q + ' ') + num(b.ohms) + ' \u03a9');
        words(q, b.name, b.on ? b.sign + ' ' + num(b.amps) + ' A' : 'out, tap to add', b.on ? '' : 'out');
      });
      // Each length of rail carries only what the branches beyond it draw, so the movement adds up at every joint.
      var far = shift.C, middle = shift.L + shift.C, whole = middle + shift.R, any = calm && d.total > 0.005, pair = calm && Math.abs(d.net) > 0.005, last = calm && by.C.amps > 0.005;
      [['1', whole, any], ['2', middle, pair], ['3', far, last]].forEach(function (q) { flow('A' + q[0], q[1], q[2]); flow('N' + q[0], q[1], q[2]); });
      M.active.emissiveIntensity = calm ? 0.3 * Math.abs(sine) : 0;
      var heat = by.R.on && calm ? clamp(by.R.amps * 20 / d.supplyVolts, 0, 1) : 0, coil = by.L.on && calm ? by.L.now / (Math.SQRT2 * ref) : 0, plates = by.C.on && calm ? Math.abs(sine) * clamp(0.35 + 0.65 * by.C.amps / ref, 0, 1) : 0; // 20 ohms is the lowest setting
      M.heat.emissiveIntensity = 1.3 * heat; halos.R.set(look.glow * 0.5 * heat); field.set(coil); halos.L.set(look.glow * 0.6 * Math.abs(coil)); halos.C.set(look.glow * plates); M.coil.emissiveIntensity = 0.12 * Math.abs(coil);
      meters.volts.set(d.supplyVolts + ' V', num(d.supplyHz) + ' Hz'); meters.I.set(num(d.total) + ' A', d.word === 'none' ? '' : d.word);
      words('supply', d.source); words('neutral', 'Neutral rail'); words('switch', d.tank ? 'Switches stay closed' : 'Switch in the active'); words('ring', 'Ring sensor for the meter');

      /* panel: the same four arrows as the drawn view */
      var most = Math.max(ref, d.full.total, by.R.amps, by.L.amps, by.C.amps, d.total, 0.1) * Math.SQRT2, k = (P.y1 - P.y0) / 2 / most;
      drawArrows(d.branches.concat([{ on: true, now: d.now }]), k);
      var when = d.word === 'none' ? 'no supply current' : d.word === 'in phase' ? 'in phase with voltage' : d.word + ' ' + num(d.angle, 1) + '\u00b0', big = d.branches.reduce(function (a, b) { return b.amps > a.amps ? b : a; });
      put(P.sumA, 'I = ' + num(d.total) + ' A'); put(P.sumB, when); put(P.compare, d.tank ? 'Lowest at fr = ' + num(fr) + ' Hz' : d.all ? 'All three branches are in' : 'Against all three in: ' + d.compare);
      if (!calm) noteIs('', 'Exploded for viewing only', 'Moving charge is shown again when the board goes back together.');
      else if (d.tank) noteIs(d.loop > d.total ? 'warn' : '', (small ? 'Loop ' : 'Loop current ') + num(d.loop) + ' A' + (small ? ': low supply amps can hide it' : ''), 'L and C swap current in the loop. Low supply amps can hide it.');
      else if (!d.any) noteIs('warn', small ? 'All out. The capacitor may hold charge.' : 'Every branch is out', 'The capacitor can still hold charge. Discharge it and prove it dead.');
      else if (d.word === 'none') noteIs('warn', small ? '0 A supply, but ' + num(by.L.amps) + ' A in L and C' : 'IL and IC cancel', 'The supply reads 0 A, but the coil and capacitor still carry ' + num(by.L.amps) + ' A each.');
      else if (!by.C.on) noteIs('warn', small ? 'Capacitor out: it can still hold charge' : 'Capacitor is out', 'It can still hold charge. Discharge it and prove it dead before touching it.');
      else if (big.amps > d.total + 0.005) noteIs('warn', big.sign + ' is bigger than the supply current', 'A low supply reading does not mean low current in every branch.');
      else noteIs('', small ? 'Up = towards neutral. Tap a part to switch it.' : 'Tap a part to switch it', 'Its switch opens the active side.');
    }

    /* LESSON-AC-05 series-parallel: d.network holds the four parts with their own leads, d.mixed the ohms worked on the whiteboard */
    function showMixed(s, d, e) {
      var calm = e < 0.02, n = d.network, m = d.mixed, K = 0.034, by = {}, pairOnly = d.focus === 'pair', most = Math.max(m.amps, m.ir, m.ic) * Math.SQRT2;
      function slip(p) { return -Math.cos((s.phase + p.lead) * RAD) * p.amps * K; }
      n.parts.forEach(function (p) {
        by[p.key] = p; mixedParts.arrows[p.key].set((p.key === 'L1' ? -1 : 1) * 1.6 * p.now / most, calm); // XL1 is fed from the front, so its current runs back
        words(p.key, { R1: 'R1 ', L1: 'XL1 ', R2: 'R2 ', C2: 'XC2 ' }[p.key] + p.ohms + ' \u03a9', p.sign + ' ' + num(p.amps) + ' A');
      });
      ['railA', 'inR1', 'link', 'outL', 'pairI', 'backI'].forEach(function (q) { flow(q, slip(by.R1), calm); }); ['inR2', 'outR2'].forEach(function (q) { flow(q, slip(by.R2), calm); }); ['pairC', 'inC', 'outC', 'backC'].forEach(function (q) { flow(q, slip(by.C2), calm); });
      mixedParts.loop.visible = pairOnly && calm;
      var coil = calm ? by.L1.now / most : 0, volt = calm ? Math.abs(Math.sin((s.phase + n.vpLead) * RAD)) : 0, hot = function (p) { return calm ? clamp(p.amps * p.amps * p.ohms / 900, 0, 1) : 0; };
      M.active.emissiveIntensity = calm ? 0.3 * Math.abs(Math.sin(s.phase * RAD)) : 0; M.heat.emissiveIntensity = 1.1 * Math.max(hot(by.R1), hot(by.R2)); halos.R1.set(look.glow * 0.5 * hot(by.R1)); halos.R2.set(look.glow * 0.5 * hot(by.R2));
      field.set(coil); halos.L1.set(look.glow * 0.6 * Math.abs(coil)); M.coil.emissiveIntensity = 0.12 * Math.abs(coil); halos.C2.set(look.glow * volt * 0.8);
      meters.volts.set(d.supplyVolts + ' V', num(d.supplyHz) + ' Hz'); meters.I.set(num(m.amps) + ' A', m.word); meters.Vp.set(num(m.vp, 1) + ' V', 'Zp ' + num(m.zp) + ' \u03a9'); meters.R2.set(num(m.ir) + ' A', 'R2 ' + s.pairR + ' \u03a9'); meters.C2.set(num(m.ic) + ' A', 'XC2 ' + s.pairX + ' \u03a9');
      words('supply', d.source); words('neutral', 'Neutral rail'); words('pair', pairOnly ? 'The pair: Zp = ' + num(m.zp) + ' \u03a9' : 'Pair voltage Vp = ' + num(m.vp, 1) + ' V');
      put(P.title, pairOnly ? 'The pair as one impedance' : 'Ohms, tip to tail'); drawOhms(pairOnly ? [0, 0, m.rp, m.xp] : [s.serR, s.serX, m.rp, m.xp], ['R1', 'XL1', 'Rp', 'Xp', pairOnly ? 'Zp' : 'Z']);
      if (pairOnly) { put(P.sumA, 'Zp = ' + num(m.zp) + ' \u03a9'); put(P.sumB, 'Rp ' + num(m.rp) + ' \u03a9, Xp ' + num(m.xp) + ' \u03a9'); put(P.compare, 'Xp points down: capacitive'); }
      else { put(P.sumA, 'Z ' + num(m.z) + ' \u03a9, I ' + num(m.amps) + ' A'); put(P.sumB, m.word === 'in phase' ? 'in phase with voltage' : m.word + ' ' + num(m.angle, 1) + '\u00b0'); put(P.compare, 'R ' + num(m.rt) + ' \u03a9, X ' + num(Math.abs(m.x)) + ' \u03a9'); }
      if (!calm) noteIs('', 'Exploded for viewing only', 'Moving charge is shown again when the board goes back together.');
      else if (pairOnly) noteIs('', 'The pair comes first', 'Turn R2 and XC2 into one impedance, then add the series parts.');
      else noteIs('', small ? 'Vp ' + num(m.vp, 1) + ' V: IR2 ' + num(m.ir) + ' A, IC2 ' + num(m.ic) + ' A' : 'Then back to the pair', 'Vp ' + num(m.vp, 1) + ' V gives IR2 ' + num(m.ir) + ' A and IC2 ' + num(m.ic) + ' A.');
    }

    /* LESSON-AC-06 neutral: d.actives and d.neutral are amps at this instant. Movement is the running total of each current */
    function showNeutral(s, d, e) {
      var calm = e < 0.02, share = d.third / d.clean, K = 0.034 * d.clean, most = Math.SQRT2 * (d.clean + d.third), sum = Math.max(most, 3 * Math.SQRT2 * d.third), shift = [0, 1, 2].map(function (n) { return -K * (Math.cos((s.phase - 120 * n) * RAD) + share * Math.cos(3 * s.phase * RAD) / 3); });
      power = S.power;
      [0, 1, 2].forEach(function (n) { ['A', 'in', 'out'].forEach(function (q) { flow(q + n, shift[n], calm); }); power.arrows[n].set(1.3 * d.actives[n] / sum, calm); meters[n].set(num(d.activeRms) + ' A', 'true RMS'); words(PHASE[n].name, PHASE[n].name, num(d.activeRms) + ' A'); });
      flow('N2', shift[2], calm); flow('N1', shift[1] + shift[2], calm); flow('N0', shift[0] + shift[1] + shift[2], calm && d.neutralRms > 0); power.arrows[3].set(-1.3 * d.neutral / sum, calm); // the neutral carries it back to the supply
      halos.N.set(calm ? look.glow * clamp(d.neutralRms / 18, 0, 1) : 0); meters[3].set(num(d.neutralRms) + ' A', 3 * d.supplyHz + ' Hz', d.neutralRms > d.activeRms);
      words('neutral', 'Neutral ' + num(d.neutralRms) + ' A at ' + 3 * d.supplyHz + ' Hz', '', d.neutralRms > d.activeRms ? 'hot' : ''); words('load', 'Electronic loads'); words('supply', d.source);
      drawArrows(d.actives.map(function (v) { return { on: true, now: v }; }).concat([{ on: true, now: d.neutral }]), (P.y1 - P.y0) / 2 / sum);
      put(P.sumA, 'Neutral 3 \u00d7 ' + num(d.third) + ' = ' + num(d.neutralRms) + ' A'); put(P.sumB, 'Each active ' + num(d.activeRms) + ' A'); put(P.compare, num(d.clean) + ' A clean + ' + num(d.third) + ' A of 3rd harmonic');
      if (!calm) noteIs('', 'Exploded for viewing only', 'Moving charge is shown again when the board goes back together.');
      else if (d.neutralRms > 0) noteIs('warn', small ? 'Can overheat cables and neutrals' : '3rd harmonics add', 'The ' + d.supplyHz + ' Hz parts cancel. The 3rds add and can overheat the neutral.');
      else noteIs('good', 'Balanced and clean: no neutral current', 'The three actives cancel.');
    }

    /* LESSON-AC-06 bank: only the capacitor ohms are given. The 5th harmonic movement shows a path, not an amount. The three phases add to zero, as they must with no neutral at the bank */
    function showBank(s, d, e) {
      var calm = e < 0.02, on = calm && !d.blown, ripple = [0, 1, 2].map(function (n) { return -Math.cos(5 * (s.phase - 120 * n) * RAD) * 0.085; }), five = d.bankOhms[2];
      power = S.power;
      [0, 1, 2].forEach(function (n) { ['A', 'drive', 'fuse', 'can'].forEach(function (q) { flow(q + n, ripple[n], on); }); halos['f' + n].set(on ? look.glow * 0.7 : 0); }); flow('light', ripple[0], on);
      M.link.emissiveIntensity = on ? 1.4 : 0; power.fuses.link.visible = !d.blown; power.fuses.gone.visible = d.blown;
      words('vsd', 'VSD', 'makes harmonics'); words('led', 'LED lights', 'make harmonics'); words('fuse', d.blown ? 'Fuses blown' : 'Fuses', d.blown ? 'find the cause' : 'tap to blow', d.blown ? 'hot' : ''); words('bank', 'Capacitor bank, ' + s.micro + ' \u00b5F'); words('supply', d.source);
      d.bankOhms.forEach(function (b, i) { var r = P.rows[i]; put(r.name, b.hertz + ' Hz'); put(r.value, num(b.xc) + ' \u03a9'); r.bar.setAttribute('width', (P.room * b.xc / d.bankOhms[0].xc).toFixed(2)); r.bar.style.fill = 'var(--volt)'; }); P.mark.setAttribute('d', 'M0 0');
      put(P.sumA, 'At ' + five.hertz + ' Hz, XC is'); put(P.sumB, 'only 1/5'); put(P.compare, d.blown ? 'Fuses open: no current in the bank' : 'Harmonics flow easily into the bank');
      if (!calm) noteIs('', 'Exploded for viewing only', 'Movement is shown again when the board goes back together.');
      else if (d.blown) noteIs('warn', 'A bigger fuse hides the cause', 'Find it with a true-RMS clamp meter. Fix it with reactors or filters.');
      else noteIs('warn', 'Isolate, discharge, prove dead', 'Extra harmonic current overheats the bank and its fuses.');
    }

    /* LESSON-AC-06: d.bench is the series circuit at the bench supply. One current, so every wire moves together */
    function showBench(s, d, e) {
      var calm = e < 0.02, v = d.bench, sup = d.supplyVolts, size = v.amps / (sup / 2), force = Math.min(1, size + 0.15), sine = Math.sin(s.phase * RAD), cosine = Math.cos(s.phase * RAD); // 2 ohms is the lowest resistance setting
      var hotL = v.vl > sup, hotC = v.vc > sup, any = hotL || hotC, shift = -cosine * 0.5 * Math.min(1, size), fitted = Math.round(s.micro / UNIT), k = Math.min(1, v.vr / sup);
      ['supply', 'coil', 'bank', 'back'].forEach(function (n) { flow(n, shift, calm); });
      field.set(calm ? sine * force : 0); halos.L.set(calm ? look.glow * 0.62 * Math.abs(sine) * force : 0); M.coil.emissiveIntensity = calm ? 0.12 * Math.abs(sine) * force : 0; M.heat.emissiveIntensity = calm ? 1.3 * k * k : 0; halos.R.set(calm ? look.glow * 0.5 * k * k : 0);
      cans.forEach(function (c, i) {
        var up = 1 - smooth(c.level), open = now.open; c.group.visible = c.level > 0.01; c.group.position.y = 0.23 + up * 1.5; c.group.scale.setScalar(0.35 + 0.65 * smooth(c.level));
        c.lid.position.set(open * 0.5, open * 1.5, open * 0.6); c.lid.visible = open < 0.985; c.glow.set(calm && i < fitted && c.level > 0.98 ? look.glow * 0.85 * Math.abs(cosine) * force : 0);
      });
      halos.hotL1.set(calm && hotL ? 0.62 : 0); halos.hotL2.set(calm && hotL ? 0.62 : 0); halos.hotC.set(calm && hotC ? 0.62 : 0); signs.L.color.set(hotL ? look.warn : look.idle); signs.C.color.set(hotC ? look.warn : look.idle);
      meters.volts.set(sup + ' V', num(v.hertz) + ' Hz'); meters.I.set(fmt(v.amps, 1) + ' A', 'R ' + s.ohms + ' \u03a9'); meters.L.set(fmt(v.vl) + ' V', s.milli + ' mH', hotL); meters.C.set(fmt(v.vc) + ' V', s.micro + ' \u00b5F', hotC);
      words('L', (hotL ? '! ' : '') + 'Coil ' + fmt(v.vl) + ' V', '', hotL ? 'hot' : ''); words('C', (hotC ? '! ' : '') + 'Caps ' + fmt(v.vc) + ' V', '', hotC ? 'hot' : ''); words('core', 'L = ' + s.milli + ' mH');
      words('supply', d.source); words('R', 'R = ' + s.ohms + ' \u03a9'); words('socket', fitted < 8 ? 'Empty socket, tap to add' : 'All 8 cans in, tap to take one out'); words('wheel', 'Core handwheel');

      /* panel: the same four bars as the drawn view, with the supply voltage dashed */
      var most = Math.max(sup * 1.5, v.vl, v.vc);
      [[sup, 'currentColor'], [v.vl, 'var(--field)'], [v.vc, 'var(--volt)'], [v.vr, 'var(--amp)']].forEach(function (q, i) {
        var r = P.rows[i], hot = (i === 1 && hotL) || (i === 2 && hotC), colour = hot ? 'var(--warn)' : q[1]; r.bar.setAttribute('width', (P.room * q[0] / most).toFixed(2)); r.bar.style.fill = colour; r.name.style.fill = r.value.style.fill = colour; put(r.value, fmt(q[0]) + ' V');
      });
      var line = (P.bx + P.room * sup / most).toFixed(1); P.mark.setAttribute('d', 'M' + line + ' 0V' + PH);
      var off = d.fr - v.hertz, exact = Math.abs(off) < 1e-9, near = Math.abs(off) < 1; put(P.sumA, exact ? 'At resonance: XL = XC' : near ? 'At or very near resonance' : 'Resonance is ' + (off > 0 ? 'above ' : 'below ') + d.supplyHz + ' Hz'); put(P.sumB, '(fr = ' + fmt(d.fr, exact ? 2 : 1) + ' Hz)'); put(P.compare, 'Current ' + fmt(v.amps, 1) + ' A in every part');
      if (!calm) noteIs('', 'Exploded for viewing only', 'Moving charge is shown again when the bench goes back together.');
      else if (any) noteIs('warn', 'WARNING: above the supply voltage', 'Capacitors can hold charge after switch-off. Discharge and prove dead.');
      else noteIs('good', 'VL and VC are not above the supply', 'Capacitors can still hold charge after switch-off.');
    }

    /* ---------- scenes. The first visit builds one, and later visits show it again ---------- */
    var BUILD = { parallel: buildBoard, bench: buildBench, mixed: buildMixed, neutral: function () { buildPower(false); }, bank: function () { buildPower(true); } };
    function enter(name) {
      if (!BUILD[name]) throw new Error('circuit.js has no scene called ' + name);
      if (S) { S.root.visible = false; S.panel.style.display = 'none'; S.labels.forEach(function (l) { l.on = false; l.div.style.display = l.line.style.display = l.dot.style.display = 'none'; }); }
      var fresh = !SCENES[name];
      if (fresh) { SCENES[name] = { name: name, root: new T.Group(), G: {}, routes: {}, meters: {}, halos: {}, targets: [], labels: [], rest: [], field: null, beads: null, panel: null, P: null }; scene.add(SCENES[name].root); }
      S = SCENES[name]; board = name === 'parallel'; root = S.root; G = S.G; SHIFT = SHIFTS[name]; routes = S.routes; meters = S.meters; halos = S.halos; targets = S.targets; LABELS = S.labels; rest = S.rest; field = S.field; beadMesh = S.beads; panel = S.panel; P = S.P;
      root.visible = true;
      if (fresh) {
        Object.keys(SHIFT).forEach(function (n) { G[n] = new T.Group(); G[n].name = n; root.add(G[n]); });
        BUILD[name](); buildBeads(); buildPanel(name); buildLabels(name); measureParts(); S.field = field; S.beads = beadMesh;
        var AU = window.ECD && ECD.course && ECD.course.countries && ECD.course.countries.AU;
        put(P.foot, (AU ? AU.phaseVolts + '/' + AU.lineVolts + ' V nominal. ' + AU.sitePhaseVolts + '/' + AU.siteLineVolts + ' V is still very standard on site. ' : '') + 'Model: live parts left uncovered.');
      }
      panel.style.display = ''; el.setAttribute('aria-label', ABOUT[name]);
      // A new scene opens settled and framed, the same way as the first one.
      began = false; framed = false; glide = null; turnLeft = 0; homeNext = false; signature = ''; style = 0; dirtySize = dirty = true;
    }
    function update(s, d, view, dt) {
      if (!live || lost || !s || !d) return;
      view = view || {}; dt = clamp(Number(dt) || 0, 0, 0.1);
      var name = d.scene || (id === 'ac-06' ? 'bench' : 'parallel'); if (!S || S.name !== name) enter(name);
      if (flagged !== !!d.flagged) { flagged = !!d.flagged; dirtySize = true; }
      var it = board && d.tank ? d.tank : d; // what stands on the three-branch board
      var wanted = styleOf(view); if (style !== wanted) { setTheme(wanted); sized = false; dirty = true; }
      if (dirtySize || W < 2 || H < 2) { resize(); if (W < 2 || H < 2) { dirtySize = true; return; } }
      var jump = !!view.reduced || !began, show = view.labels !== false; controls.enableDamping = !view.reduced;

      /* Turn view 30 degrees comes from the lesson store, the same way as the motor rigs */
      var asked = Number(s.angle) || 0;
      if (!began) { turn = asked; framed = false; now.explode = view.exploded ? 1 : 0; reframe(smooth(now.explode)); }
      else if (asked !== turn) { if (!homeNext) turnLeft += wrap(asked - turn); turn = asked; }
      if (turnLeft) { var part = jump || Math.abs(turnLeft) < 0.05 ? turnLeft : turnLeft * (1 - Math.exp(-dt * 9)); turnLeft -= part; camera.position.sub(controls.target).applyAxisAngle(AXIS, -part * RAD).add(controls.target); dirty = true; }

      if (towards(now, 'explode', view.exploded ? 1 : 0, 0.9, dt, jump)) reframe(smooth(now.explode));
      towards(now, 'open', view.cutaway ? 1 : 0, 0.8, dt, jump);
      if (board) it.branches.forEach(function (b) { towards(branches[b.key], 'closed', b.on ? 1 : 0, 0.35, dt, jump); });
      else if (S.name === 'bench') { towards(now, 'slide', slideFor(s.milli), 0.7, dt, jump); cans.forEach(function (c, i) { towards(c, 'level', i < s.micro / UNIT ? 1 : 0, 0.4, dt, jump); }); }
      if (homeNext) {
        homeNext = false; turnLeft = 0; var from = camera.position.clone(), fromTarget = controls.target.clone(); reframe(smooth(now.explode), true);
        glide = jump ? null : { t: 0, dir: from.clone().sub(fromTarget).normalize(), len: from.distanceTo(fromTarget), target: fromTarget };
      }
      if (glide) { // ease home, and give way as soon as the user takes hold
        glide.t = Math.min(1, glide.t + dt / 0.6); var g = smooth(glide.t), home = homeward(), way = glide.dir.clone().lerp(home, g); if (way.lengthSq() < 0.01) way.copy(home);
        controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(way.normalize(), glide.len + (fitDist - glide.len) * g); dirty = true; if (glide.t >= 1) glide = null;
      }
      began = true; controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > 3.2) { tmp.copy(controls.target).sub(fitTarget).multiplyScalar(3.2 / pan - 1); controls.target.add(tmp); camera.position.add(tmp); dirty = true; }

      // A paused, untouched picture keeps its last frame.
      var sig = JSON.stringify([name, show, s.phase, d.source, d.supplyVolts, d.supplyHz].concat({
        parallel: [it.branches, it.total, it.word, it.full, d.fr], bench: [s.ohms, s.milli, s.micro, d.bench, d.fr], mixed: [d.focus, d.network, d.mixed, s.serR, s.serX], neutral: [d.actives, d.neutral, d.third], bank: [d.bankOhms, d.blown, s.micro]
      }[name]));
      if (sig !== signature) { signature = sig; dirty = true; }
      if (!dirty) return;
      var e = smooth(now.explode); arrange(e, smooth(now.open)); if (board) showBoard(s, it, e, d.fr); else ({ bench: showBench, mixed: showMixed, neutral: showNeutral, bank: showBank })[name](s, d, e);
      drawBeads(); dirty = false; renderer.render(scene, camera); layout(show);
    }

    /* ---------- tap: local CSS pixels in, a store patch out ---------- */
    var caster = new T.Raycaster(), point = new T.Vector2();
    function tap(x, y, w, h, s, d) {
      if (!live || lost || !began || !s || W < 2 || H < 2 || !(w > 0 && h > 0) || !isFinite(x) || !isFinite(y)) return {};
      x = x / w * W; y = y / h * H; if (x < 0 || y < 0 || x > W || y > H) return {};
      if (small ? y > H - 110 : x > W - 204) return {}; // the panel is for reading
      var bench = S.name === 'bench', bank = S.name === 'bank'; if (!bench && !bank && !(board && id !== 'ac-06')) return {}; // nothing to switch in the other scenes
      var hit = '', patch = {}, chip = LABELS.filter(function (l) { return l.on && l.w && x >= l.left - 2 && x <= l.left + l.w + 2 && y >= l.top - 11 && y <= l.top + l.h + 11; })[0];
      if (chip) hit = board ? (STATE[chip.name] ? chip.name : '') : bench && chip.name === 'socket' ? 'socket7' : bank && chip.name === 'fuse' ? 'fuse' : '';
      if (!chip) {
        scene.updateMatrixWorld(true); camera.updateMatrixWorld(true); point.set(x / W * 2 - 1, 1 - y / H * 2); caster.setFromCamera(point, camera);
        var list = caster.intersectObjects(targets.filter(function (t) { return t.parent.visible; }), false); if (list.length) hit = list[0].object.name;
      }
      if (!hit) return patch;
      if (bank) { patch.fuse = s.fuse === 'blown' ? 'whole' : 'blown'; return patch; }
      if (board) { patch[STATE[hit]] = s[STATE[hit]] === 'in' ? 'out' : 'in'; return patch; }
      var next = clamp(s.micro + (Number(hit.replace(/\D/g, '')) < s.micro / UNIT ? -UNIT : UNIT), 50, 200); if (next !== s.micro) patch.micro = next; return patch; // the slider's own limits
    }

    function dispose() {
      if (!live) return; live = false;
      if (watcher) watcher.disconnect(); window.removeEventListener('resize', onSize); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('webglcontextlost', onLost); el.removeEventListener('webglcontextrestored', onBack);
      controls.removeEventListener('change', onChange); controls.dispose(); Object.keys(SCENES).forEach(function (n) { if (SCENES[n].beads) SCENES[n].beads.dispose(); });
      scene.traverse(function (o) { if (o.geometry && !o.isSprite) o.geometry.dispose(); }); all.forEach(function (m) { m.dispose(); }); screens.forEach(function (t) { t.dispose(); });
      Object.keys(tx).forEach(function (k) { tx[k].dispose(); }); Object.keys(envs).forEach(function (k) { envs[k].dispose(); });
      key.shadow.dispose(); renderer.dispose(); [css, stage].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    }

    // Scenes are built by the first update that asks for them. If one fails there, the lab closes the rig and shows its drawn view.
    watcher = window.ResizeObserver ? new ResizeObserver(onSize) : null; if (watcher) watcher.observe(host); window.addEventListener('resize', onSize);
    controls.addEventListener('change', onChange); el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);
    return { update: update, tap: tap, reset: function () { homeNext = true; dirty = true; }, dispose: dispose };
  };
})();
