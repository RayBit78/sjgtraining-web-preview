/* LESSON-MCH-01 and LESSON-MCH-02 Studio v1. Three-phase squirrel-cage induction motor, original procedural geometry on local Three.js r188.
   window.createCage(host, id) -> { update(s, d, view, dt), reset(), dispose() }, or null when 3D is not available.
   s is the lesson store, d is spec.model(s), view = { style: 1|2|3, labels, exploded, cutaway, reduced }, dt is seconds.
   Shaft is the X axis with the drive end at -X. Clockwise seen from the drive end is a positive turn about X, the same way round as the R5 lessons.
   MCH-01 peels with s.peel and holds still until the answer is revealed. MCH-02 uses view.cutaway and can ride the field.
   Illustrative teaching model, not to scale and not machine design data. The air gap is drawn wider than it is, and 12 bars match the lesson. */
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
      css: 'cg-dark cg-sjg', // light pool on the floor, warm kick, backlight, then the wall curving into the floor
      back: 'radial-gradient(115% 105% at 50% 46%,transparent 48%,rgba(0,20,22,.82) 100%),radial-gradient(48% 15% at 50% 82%,rgba(118,190,184,.34) 0,rgba(60,140,138,.16) 52%,transparent 100%),radial-gradient(34% 30% at 88% 30%,rgba(213,182,118,.13) 0,transparent 100%),radial-gradient(56% 58% at 50% 40%,rgba(38,142,142,.72) 0,rgba(8,104,107,.5) 42%,transparent 100%),linear-gradient(#002e31 0,#004c50 46%,#004549 62%,#002a2d 72%,#003f42 86%,#00292c 100%)',
      env: 0.86, exposure: 1.08,
      key: ['#fff5e6', 3, [-5.5, 7.5, 5.5]], fill: ['#d3e6e4', 0.55, [5, 2, 9]], rim: ['#d5b676', 2, [6, 3.4, -8]],
      floor: 0.6, blob: 0.95, under: 0.85, field: '#4fd6d0', push: '#ffab4a', flow: '#3a1602', /* dark on aluminium, in every look */ wedge: '#ffcf5a',
      parts: DARK_PARTS
    },
    2: { // Light Studio
      css: 'cg-light', back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      env: 0.95, exposure: 1.02,
      key: ['#fff3e4', 2.5, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.9, [6, 2, 8]], rim: ['#e2ebf7', 1.2, [5, 5, -8]],
      floor: 0.26, blob: 0.6, under: 0.55, field: '#00788a', push: '#c24a00', flow: '#3a1602', wedge: '#d99000', parts: { cast: { color: '#a3a8ad' } }
    },
    3: { // Graphite and Copper
      css: 'cg-dark', back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      env: 0.8, exposure: 1.05,
      key: ['#fff3e4', 2.7, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.55, [6, 2, 8]], rim: ['#e2ebf7', 2.4, [5, 5, -8]],
      floor: 0.5, blob: 0.92, under: 0.82, field: '#35d6dc', push: '#ffa550', flow: '#3a1602', wedge: '#ffc34a', parts: DARK_PARTS
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : view.light ? 2 : 3; }

  /* ---------- fixed dimensions ---------- */
  var HALF = 0.82, BORE = 1.24, SLOT = 1.5, CORE = 1.74, SHELL = 1.94, FLOOR = -2.5, BARS = 12, BAR = 1.15;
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
  // Phase sleeves: a 9 degree band every 30 degrees round the end turns, clear of the cut faces at 119 and 209.
  var BAND = [10.5, 19.5];
  function banded(a) { a = (a % 30 + 30) % 30; return a > BAND[0] && a < BAND[1]; }
  // Returns { fixed: [U, V, W], cover: [U, V, W], packs: { fixed, cover }, marks: { fixed: [U, V, W], cover: [U, V, W] } }. Cover is the piece that lifts off for the cutaway.
  // marks is only filled when sleeves is set: phase-coloured sleeves over the copper end turns, and slot closers along the bore.
  function winding(poles, lite, colours, sleeves) {
    var slots = slotsFor(poles), q = slots / (3 * poles), pitch = 360 / slots, f = pitch / 10, rows = q > 3 ? 1 : 2, rnd = mulberry(5);
    var out = { fixed: [[], [], []], cover: [[], [], []], packs: { fixed: [], cover: [] }, marks: { fixed: [[], [], []], cover: [[], [], []] } };
    for (var n = 0; n < 3; n++) for (var g = 0; g < poles / 2; g++) for (var k = 0; k < q; k++) {
      var c = up(n * 240 / poles + g * 720 / poles), half = 180 / poles + (k - (q - 1) / 2) * pitch;
      [-1, 1].forEach(function (e) {
        var a = c + e * half, open = within(a, OPEN.core); // varnished slot pack
        out.packs[open ? 'cover' : 'fixed'].push(tint(sweep(rect(-HALF - 0.03, HALF + 0.03, BORE + 0.022, SLOT - 0.006), a - 2.5 * f, a + 2.5 * f, 2, 'all'), colours[n], 0.5));
        if (sleeves) out.marks[open ? 'cover' : 'fixed'][n].push(tint(sweep(rect(-HALF - 0.03, HALF + 0.03, BORE + 0.014, BORE + 0.022), a - 2.5 * f, a + 2.5 * f, 2, 'all'))); // closes the slot over the copper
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
      if (sleeves) for (i = Math.floor((c - half) / 30) * 30; i < c + half; i += 30) BAND.forEach(function (b) { if (i + b > c - half + 0.5 && i + b < c + half - 0.5) angles.push(i + b); }); // clean sleeve ends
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
      if (!sleeves) return;
      var held = [], lifts = false; // the sleeves follow the copper's own points, a little fatter, so the copper runs on underneath
      function wrapUp() { if (held.length > 1) out.marks[lifts ? 'cover' : 'fixed'][n].push(tint(wire(held.map(function (o) { return polar(o[0], o[1], o[2]); }), 0.0252, 6, false), '#ffffff', gain)); held = []; }
      for (i = 1; i < p.length; i++) {
        var from = p[i - 1], to = p[i], middle = (from[2] + to[2]) / 2, away = within(middle, OPEN.turns);
        if (from[0] !== to[0] || Math.min(from[1], to[1]) < R - 0.02 || !banded(middle)) { wrapUp(); continue; }
        if (held.length && lifts !== away) wrapUp();
        if (!held.length) { held = [from]; lifts = away; } held.push(to);
      }
      wrapUp();
    }
    return out;
  }

  /* ---------- squirrel-cage rotor: bars, end rings and iron. Nothing is wired to it ---------- */
  // One bar centred on the top. skew is the twist along the core in degrees.
  function barGeometry(skew) {
    var b = new Builder(), n = skew ? 12 : 2, h = 5, r0 = 1.0, i, len = HALF + 0.02;
    function at(x, r, side) { return polar(x, r, up(skew * x / (2 * HALF) + side * h)); }
    for (i = 0; i < n; i++) {
      var x0 = -len + 2 * len * i / n, x1 = -len + 2 * len * (i + 1) / n;
      for (var j = 0; j < 4; j++) {
        var s0 = -1 + j / 2, s1 = s0 + 0.5, n0 = polar(0, 1, up(skew * x0 / (2 * HALF) + s0 * h)), n1 = polar(0, 1, up(skew * x0 / (2 * HALF) + s1 * h));
        var P = at(x0, BAR, s0), Q = at(x1, BAR, s0), R = at(x1, BAR, s1), S = at(x0, BAR, s1);
        b.tri(P, Q, R, n0, n0, n1, [s0, x0], [s0, x1], [s1, x1]); b.tri(P, R, S, n0, n1, n1, [s0, x0], [s1, x1], [s1, x0]);
      }
      [-1, 1].forEach(function (e) {
        var m = polar(0, 1, up(e * 90)), P = at(x0, r0, e), Q = at(x1, r0, e), R = at(x1, BAR, e), S = at(x0, BAR, e);
        b.tri(P, Q, R, m, m, m, [0, x0], [0, x1], [1, x1]); b.tri(P, R, S, m, m, m, [0, x0], [1, x1], [1, x0]);
      });
    }
    return tint(b.done());
  }
  // The orange reference mark: a painted stripe just proud of bar 0's outer face. The aluminium shows along both edges and at both ends.
  function stripeGeometry() {
    var b = new Builder(), r = BAR + 0.004, h = 3.6, len = HALF - 0.04, n = 4;
    for (var j = 0; j < n; j++) {
      var a0 = up(-h + 2 * h * j / n), a1 = up(-h + 2 * h * (j + 1) / n), n0 = polar(0, 1, a0), n1 = polar(0, 1, a1);
      var P = polar(-len, r, a0), Q = polar(len, r, a0), R = polar(len, r, a1), S = polar(-len, r, a1);
      b.tri(P, Q, R, n0, n0, n1, [0, 0], [0, 1], [1, 1]); b.tri(P, R, S, n0, n1, n1, [0, 0], [1, 1], [1, 0]);
    }
    return tint(b.done());
  }

  // The colours that tell the three phases apart. They sit on the copper as sleeves, never in place of it.
  var PHASE = [['U', '#c62f2b'], ['V', '#e9edf0'], ['W', '#24479c']];
  var PLATE = [['Output', '7.5 kW'], ['Volts', '415 V \u0394'], ['Full load', '14.5 A'], ['Speed', '1455 rpm'], ['Supply', '3 ph, 50 Hz'], ['Power factor', '0.83'], ['Sealing', 'IP55'], ['Duty', 'S1']];
  // Which layers of the peel show each named part, as in the lesson's own model.
  var SEEN = { housing: [0, 0], stator: [1, 2], gap: [2, 2], rotor: [2, 3], shaft: [0, 3], plate: [0, 0] };
  function plateTexture(first) {
    return tex(canvas(512, 256, function (c, w, h) {
      c.fillStyle = '#d5d8da'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a2f33'; c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24);
      c.fillStyle = '#14181b'; c.textAlign = 'center'; c.textBaseline = 'middle';
      (first ? ['SJG TRAINING MOTOR', '7.5 kW   415 V \u0394   14.5 A', '1455 rpm   3 ph 50 Hz', 'pf 0.83   IP55   S1'] : ['SJG TRAINING MOTOR', '3 ph   50 Hz', 'Squirrel-cage rotor', 'Illustrative model']).forEach(function (t, i) {
        c.font = (i ? '600 34px' : '700 36px') + ' "Helvetica Neue",Arial,sans-serif'; c.fillText(t, w / 2, 50 + i * 52);
      });
    }), true);
  }

  /* ---------- the motor ---------- */
  window.createCage = function (host, id) {
    // Null tells the lab to use its own labelled Canvas view.
    if (!T || !host) return null;
    var first = id !== 'mch-02', lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* stage and overlay */
    var FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif', css = document.createElement('style');
    css.textContent = '.cg-stage{position:absolute;inset:0;overflow:hidden}.cg-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}' +
      '.cg-lab,.cg-tag{position:absolute;left:0;top:0;white-space:nowrap;padding:3px 8px;border-radius:5px;font:600 12px/1.35 ' + FONT + ';will-change:transform}' +
      '.cg-note,.cg-plate,.cg-dial{position:absolute;box-sizing:border-box;border-radius:7px;font:500 12.5px/1.35 ' + FONT + '}' +
      '.cg-note{left:10px;max-width:min(580px,calc(100% - 20px));padding:6px 10px}.cg-note b{display:block;font-weight:700}.cg-note i{display:block;font-style:normal;opacity:.86}.cg-note span{display:block}' +
      '.cg-plate{right:10px;width:210px;padding:7px 10px;font-size:12px}.cg-plate b{display:block;text-align:center}.cg-plate p{margin:0;display:flex;justify-content:space-between;gap:8px}.cg-plate p :last-child{font-weight:700}.cg-plate small{display:block;margin-top:4px;font-size:11px;line-height:1.25}' +
      '.cg-dial{bottom:8px;text-align:center;padding:5px 6px 4px;font-size:12px;font-weight:600}.cg-dial svg{display:block;margin:0 auto}.cg-dial.cg-load{left:10px}.cg-dial.cg-fixed{right:10px}' +
      '.cg-small .cg-lab,.cg-small .cg-tag{font-size:11px;padding:2px 6px}.cg-small .cg-note{left:6px;max-width:calc(100% - 12px);padding:4px 8px;font-size:11.5px;line-height:1.3}.cg-small .cg-plate{right:6px;width:min(190px,60%);font-size:11px;padding:4px 7px}.cg-small .cg-dial{bottom:5px;padding:3px 4px 2px;font-size:11px}.cg-small .cg-load{left:6px}.cg-small .cg-fixed{right:6px}' +
      '.cg-dark{color:#f1e9e2}.cg-light{color:#1b2126}.cg-dark svg.cg-lines{color:#d99a6c}.cg-light svg.cg-lines{color:#3a444c}' +
      '.cg-dark :is(.cg-lab,.cg-tag,.cg-note,.cg-plate,.cg-dial){background:rgba(14,18,22,.88);box-shadow:inset 0 0 0 1px rgba(214,140,88,.42)}.cg-light :is(.cg-lab,.cg-tag,.cg-note,.cg-plate,.cg-dial){background:rgba(255,255,255,.93);box-shadow:inset 0 0 0 1px rgba(30,40,48,.24)}' +
      '.cg-sjg{color:#f5f4f0}.cg-sjg :is(.cg-lab,.cg-tag,.cg-note,.cg-plate,.cg-dial){background:rgba(28,28,28,.92);box-shadow:inset 0 0 0 1px rgba(213,182,118,.6)}.cg-sjg svg.cg-lines{color:#d5b676}' +
      '.cg-dark .cg-pick{background:#5a3a08;box-shadow:inset 0 0 0 1.5px #ffbe50}.cg-light .cg-pick{background:#ffe6b3;box-shadow:inset 0 0 0 1.5px #8a5200}' +
      '.cg-dark .cg-good b{color:#93e2b4}.cg-dark .cg-bad b{color:#ffb4a4}.cg-light .cg-good b{color:#1c6b3c}.cg-light .cg-bad b{color:#9c1f0c}.cg-dark .cg-tag{color:#8ee9ec}.cg-light .cg-tag{color:#045b61}' +
      // Style 1 backdrop, the same light pool and wall panels as the template stage.
      '.cg-sjg::before{content:"";position:absolute;inset:0;pointer-events:none;background:conic-gradient(from 140deg at 50% -14%,transparent 0,rgba(190,232,226,.13) 13deg,transparent 25deg,transparent 29deg,rgba(190,232,226,.17) 40deg,transparent 51deg,transparent 55deg,rgba(190,232,226,.13) 67deg,transparent 80deg),repeating-linear-gradient(90deg,rgba(0,20,22,.16) 0,rgba(0,20,22,0) 1.2%,rgba(245,244,240,.02) 11.8%,rgba(0,20,22,.16) 12.5%);-webkit-mask-image:linear-gradient(#000 40%,transparent 78%);mask-image:linear-gradient(#000 40%,transparent 78%)}';
    var stage = document.createElement('div'); stage.className = 'cg-stage';
    var el = renderer.domElement; el.setAttribute('role', 'img');
    el.setAttribute('aria-label', first ? 'Interactive 3D three-phase squirrel-cage motor that peels back in layers' : 'Interactive 3D squirrel-cage motor with field and painted-bar pointers');
    function div(name, parent) { var o = document.createElement('div'); o.className = name; parent.appendChild(o); return o; }
    host.appendChild(css); host.appendChild(stage); stage.appendChild(el);
    var layer = div('cg-layer', stage); layer.setAttribute('aria-hidden', 'true'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    var NS = 'http://www.w3.org/2000/svg';
    function shape(tag, attrs, parent) { var o = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { o.setAttribute(k, attrs[k]); }); parent.appendChild(o); return o; }
    var svg = shape('svg', { 'class': 'cg-lines' }, layer); svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible';
    var note = div('cg-note', layer), tag = div('cg-tag', layer), noteText = '', plate = null, dials = null; tag.textContent = 'Field';
    note.style[first ? 'bottom' : 'top'] = '8px';
    function say(kind, rows) { // rows: [tag name, words]
      var key = kind + JSON.stringify(rows); if (key === noteText) return; noteText = key;
      note.className = 'cg-note' + (kind ? ' cg-' + kind : ''); note.textContent = '';
      rows.forEach(function (r) { if (!r[1]) return; var o = document.createElement(r[0]); o.textContent = r[1]; note.appendChild(o); });
    }

    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 90), HOME = new T.Vector3(-0.92, 0.42, 1).normalize(), AXIS = new T.Vector3(0, 1, 0);
    var controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.66;
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* materials */
    var tx = textures(), all = []; tx.plate = plateTexture(first);
    function mat(o, physical) { o.vertexColors = o.vertexColors !== false; var m = physical ? new T.MeshPhysicalMaterial(o) : new T.MeshStandardMaterial(o); all.push(m); return m; }
    function basic(o) { o.toneMapped = false; var m = new T.MeshBasicMaterial(o); all.push(m); return m; }
    var AMBER = '#ff9a1f', COPPER = { color: '#c9713f', metalness: 1, roughness: 0.2, clearcoat: 0.85, clearcoatRoughness: 0.12 };
    function copper(extra) { return mat(Object.assign({}, COPPER, extra), true); }
    // Cast aluminium for every bar and both end rings: satin, slightly cool, so the gold studio lights do not turn it to brass.
    // Its glow is neutral and low, so a bar gets brighter with current and never looks like copper. The arrows on it carry the direction and size.
    function aluminium() { return mat({ color: '#e0e6eb', metalness: 0.72, roughness: 0.46, bumpMap: tx.cast, bumpScale: 0.18, emissive: '#f2f6fa', emissiveIntensity: 0 }); }
    var M = {
      cast: mat({ color: '#9a9fa4', metalness: 0.86, roughness: 0.46, bumpMap: tx.cast, bumpScale: 0.55, emissive: AMBER, emissiveIntensity: 0 }),
      cut: mat({ color: '#d3d6d8', metalness: 0.9, roughness: 0.3, bumpMap: tx.cast, bumpScale: 0.2 }),
      steel: mat({ color: '#d6d9dc', metalness: 1, roughness: 0.27, bumpMap: tx.turned, bumpScale: 0.35 }),
      shaft: mat({ color: '#d6d9dc', metalness: 1, roughness: 0.27, bumpMap: tx.turned, bumpScale: 0.35, emissive: AMBER, emissiveIntensity: 0 }),
      core: mat({ color: '#aeb4ba', metalness: 0.82, roughness: 0.42, map: tx.plates, emissive: '#e6ebf0', emissiveIntensity: 0 }), // grey highlight, as for the rotor iron below
      iron: mat({ color: '#6b737a', metalness: 0.84, roughness: 0.4, map: tx.plates, emissive: '#e6ebf0', emissiveIntensity: 0 }), // darker than the stator core, so the aluminium stands out. Its highlight is grey, because amber made the iron look like copper
      fan: mat({ color: '#b8bdc1', metalness: 0.8, roughness: 0.38 }),
      ring: aluminium(),
      paint: mat({ color: '#ff960a', metalness: 0.1, roughness: 0.34, emissive: '#ff8a00', emissiveIntensity: 0.22 }),
      plate: mat({ color: '#ffffff', map: tx.plate, vertexColors: false, metalness: 0.55, roughness: 0.36, emissive: AMBER, emissiveIntensity: 0 }),
      stand: mat({ color: '#4a5056', metalness: 0.7, roughness: 0.5 })
    };
    // Both lessons wind the stator in the same copper. MCH-01 adds the phase colours on top, as sleeves and slot closers.
    M.winding = copper({ emissive: AMBER, emissiveIntensity: 0 });
    var SLEEVES = first ? PHASE.map(function (p) { return mat({ color: p[1], metalness: 0.08, roughness: 0.48, emissive: p[1], emissiveIntensity: 0 }); }) : [];
    var BARMAT = []; for (var bi = 0; bi < BARS; bi++) BARMAT.push(aluminium());
    var BAR_GLOW = 0.24; // at full bar current
    // Names for checks. Bars and rings are cage-aluminium-*, windings are winding-copper, and overlays say what they mark.
    M.ring.name = 'cage-aluminium-rings'; BARMAT.forEach(function (m, i) { m.name = 'cage-aluminium-bar' + i; }); M.iron.name = 'rotor-iron'; M.core.name = 'stator-iron'; M.shaft.name = 'shaft-steel';
    M.paint.name = 'reference-mark-orange'; M.winding.name = 'winding-copper'; SLEEVES.forEach(function (m, i) { m.name = 'phase-mark-' + PHASE[i][0]; });
    M.field = basic({ color: '#35d6dc' }); M.push = basic({ color: '#ffa550', side: T.DoubleSide }); M.flow = basic({ color: '#3a1602', side: T.DoubleSide });
    M.gap = basic({ color: '#00bed7', transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false });
    M.film = basic({ color: '#00bed7', transparent: true, opacity: 0.26, depthWrite: false });
    M.north = basic({ color: '#127c94' }); M.south = basic({ color: '#96cdd8' });
    M.wedge = basic({ color: '#ffc34a', transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false });
    M.mark = basic({ color: '#ff9a1a' });
    M.letters = basic({ map: tx.letters, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); M.lettersDark = basic({ map: tx.letters, color: '#0b2a33', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    M.blob = basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false });
    M.under = basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    M.floor = new T.ShadowMaterial({ opacity: 0.4, depthWrite: false }); all.push(M.floor);

    /* groups that move apart. ground and stand never move */
    var G = {}; ['ground', 'stand', 'saddle', 'frame', 'frameCover', 'stator', 'statorCover', 'de', 'deCover', 'nde', 'ndeCover', 'cowl', 'cowlCover', 'rotor', 'fan'].forEach(function (n) { G[n] = new T.Group(); G[n].name = n; scene.add(G[n]); });
    var spin = new T.Group(), fanSpin = new T.Group(); spin.name = 'spin'; fanSpin.name = 'fanSpin'; G.rotor.add(spin); G.fan.add(fanSpin);
    function add(group, list, material, cast) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : list, material); m.castShadow = cast !== false; m.receiveShadow = true; group.add(m); return m; }
    function sign(group, geometry, material, order) { var m = add(group, geometry, material, false); m.receiveShadow = false; if (order) m.renderOrder = order; return m; }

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
    function cowl(range, cover) {
      var cast = [], cut = [], n = segs(range), pr = [[1.66, 2.0], [1.66, 2.05], [2.64, 2.05], [2.8, 1.93], [2.8, 1.7], [2.77, 1.7], [2.77, 1.9], [2.62, 2.0]];
      cast.push(sweep(pr, range[0], range[1], n, 'skin')); (cover ? cast : cut).push(sweep(pr, range[0], range[1], n, 'caps'));
      [0.3, 0.55, 0.8, 1.05, 1.3, 1.55].forEach(function (r) { cast.push(sweep(rect(2.765, 2.795, r - 0.022, r + 0.022), range[0], range[1], n, 'all')); });
      for (var i = 0; i < 12; i++) if (lift(i * 30 + 15, range, 1)) cast.push(place(box(0.03, 1.46, 0.05, 0.01), 2.78, 1.0, i * 30 + 15));
      return { cast: cast, cut: cut };
    }
    function build() {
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
      /* terminal box with its lid, screws and cable gland */
      var neck = box(1.0, 0.24, 0.86, 0.05, 3), body = box(1.24, 0.42, 1.06, 0.07, 4), lid = box(1.32, 0.09, 1.14, 0.04, 3);
      neck.translate(-0.16, 2.0, 0); body.translate(-0.16, 2.27, 0); lid.translate(-0.16, 2.53, 0); f.cast.push(neck, body, tint(lid, '#d9dcde'));
      [-1, 1].forEach(function (x) { [-1, 1].forEach(function (z) { var b = bolt(0.042); b.translate(-0.16 + x * 0.57, 2.575, z * 0.48); steel.push(b); }); });
      var nut = flat(cyl(0.17, 0.17, 0.12, 6)), gland = cyl(0.12, 0.14, 0.22, 24); nut.rotateX(Math.PI / 2); nut.translate(-0.16, 2.26, 0.58); gland.rotateX(Math.PI / 2); gland.translate(-0.16, 2.26, 0.72); steel.push(nut, gland);
      var boss = cyl(0.17, 0.13, 0.16, 28); boss.translate(1.0, SHELL + 0.14, 0); f.cast.push(boss);
      var eye = new T.TorusGeometry(0.11, 0.034, 14, 36); eye.translate(1.0, SHELL + 0.33, 0); steel.push(tint(eye, '#aeb3b7'));
      add(G.frame, f.cast, M.cast); add(G.frame, f.cut, M.cut); add(G.frame, steel, M.steel);
      var fc = shell(OPEN.shell, true); fc.cast.push(place(box(1.16, 0.12, 0.66, 0.03), 0, SHELL + 0.05, 162)); add(G.frameCover, fc.cast, M.cast);
      var face = new T.PlaneGeometry(1.06, 0.54); face.rotateX(-Math.PI / 2); // lies on the pad, words upright from outside
      var plateMesh = add(G.frameCover, place(face, 0, SHELL + 0.115, 162), M.plate, false); plateMesh.name = 'nameplate';

      /* end shields, bearings and cowl */
      [[-1, 'de'], [1, 'nde']].forEach(function (e) {
        var a = shield(e[0], fixed), b = bearing(e[0]), c = shield(e[0], OPEN.shell, true), g = G[e[1]], over = G[e[1] + 'Cover'];
        add(g, a.cast.concat(b.cast), M.cast); add(g, a.steel.concat(b.steel), M.steel); add(g, a.cut, M.cut); add(over, c.cast, M.cast); add(over, c.steel, M.steel);
      });
      var co = cowl(fixed); add(G.cowl, co.cast, M.cast); add(G.cowl, co.cut, M.cut); add(G.cowlCover, cowl(OPEN.shell, true).cast, M.cast);

      /* rotor. Everything here repeats every 30 degrees, so one bar gap of turn is seamless */
      var c = 0.025, shaft = [[-3.3, 0], [-3.3, 0.05], [-3.24, 0.09], [-3.3, 0.1], [-3.3, 0.27], [-3.26, 0.31], [-2.42, 0.31], [-2.4, 0.33], [-2.4, 0.36], [-2.4 + c, 0.385], [-1.98, 0.385], [-1.95, 0.41], [-1.95, 0.42], [-1.5, 0.42], [-1.5, 0.5], [-1.5 + c, 0.53], [-1.26, 0.53], [-1.24, 0.51], [-1.24, 0.44],
        [1.24, 0.44], [1.24, 0.5], [1.27, 0.53], [1.5, 0.53], [1.5, 0.42], [1.92, 0.42], [1.95, 0.36], [2.62, 0.36], [2.65, 0.33], [2.65, 0]];
      var sh = [lathe(shaft, 96), tint(lathe(rect(-3.04, -2.86, 0.3, 0.64, 0.03), 72), '#8f959a'), tint(lathe(rect(-2.88, -2.56, 0.3, 0.44, 0.03), 72), '#8f959a')];
      [-1.72, 1.72].forEach(function (x) { sh.push(lathe(rect(x - 0.13, x + 0.13, 0.42, 0.515, 0.02), 72)); }); // inner races turn with the shaft
      for (q = 0; q < 12; q++) { var b2 = alongX(bolt(0.036)); b2.translate(-3.04, 0, 0); sh.push(place(b2, 0, 0.53, q * 30)); }
      add(spin, sh, M.shaft).name = 'shaft';
      add(spin, [lathe(rect(-HALF, HALF, 0.43, 1.128, 0.006), 96), tint(lathe(rect(-0.98, -HALF, 0.43, 0.62, 0.02), 72), '#8b9196'), tint(lathe(rect(HALF, 0.98, 0.43, 0.62, 0.02), 72), '#8b9196')].map(function (g, i) {
        if (!i) { var uv = g.attributes.uv, po = g.attributes.position; for (var n = 0; n < uv.count; n++) uv.setY(n, po.getX(n)); } return g; // laminations run along the shaft
      }), M.iron).name = 'rotorCore';
      var rings = [];
      [-1, 1].forEach(function (e) {
        rings.push(lathe(rect(Math.min(e * HALF, e * 1.0), Math.max(e * HALF, e * 1.0), 0.86, BAR, 0.02), 96));
        for (q = 0; q < 12; q++) rings.push(place(box(0.1, 0.16, 0.05, 0.015), e * 1.03, 0.98, up(q * 30 + 15))); // cast stirring blades
      });
      add(spin, rings, M.ring).name = 'endRings';

      /* fan */
      var fan = [lathe(rect(2.16, 2.52, 0.36, 0.56, 0.03), 72), lathe(rect(2.2, 2.245, 0.5, 1.42, 0.012), 72)];
      for (q = 0; q < 12; q++) fan.push(place(box(0.3, 1.0, 0.045, 0.015), 2.39, 1.04, q * 30));
      add(fanSpin, fan, M.fan);

      /* display stand for the opened motor, with rollers under the shaft */
      var st = [], roll = [], bed = box(4.4, 0.12, 2.3, 0.04, 3); bed.translate(-0.08, FLOOR + 0.06, 0); st.push(bed);
      [-1.88, 1.74].forEach(function (x) {
        var post = box(0.16, 1.8, 0.34, 0.03, 3), yoke = box(0.16, 0.16, 0.86, 0.03, 3); post.translate(x, FLOOR + 1.0, 0); yoke.translate(x, -0.66, 0); st.push(post, yoke);
        [-1, 1].forEach(function (z) { var r = alongX(cyl(0.11, 0.11, 0.2, 28)), dy = Math.sqrt(0.53 * 0.53 - 0.3 * 0.3); r.translate(x, -dy, z * 0.3); roll.push(r); });
      });
      add(G.stand, st, M.stand); add(G.stand, roll, M.steel);
      add(G.saddle, [-0.5, 0.5].reduce(function (list, x) {
        var leg = box(0.22, 0.7, 1.3, 0.03, 3); leg.translate(x, FLOOR + 0.41, 0); return list.concat(sweep(rect(x - 0.11, x + 0.11, CORE + 0.004, CORE + 0.13, 0.01), 246, 294, 16, 'all'), leg);
      }, []), M.stand);

      /* ground */
      var blob = new T.Mesh(new T.PlaneGeometry(7, 7), M.blob); blob.rotation.x = -Math.PI / 2; blob.position.y = FLOOR + 0.002; blob.renderOrder = -2; G.ground.add(blob);
      var under = new T.Mesh(new T.PlaneGeometry(4.3, 4.5), M.under); under.rotation.x = -Math.PI / 2; under.position.y = FLOOR + 0.2; G.frame.add(under);
      var floor = new T.Mesh(new T.PlaneGeometry(40, 40), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; floor.renderOrder = -3; G.ground.add(floor);
    }

    /* bars, each with its own glow, current arrows and push arrow */
    var SKEW = first ? 10 : 0, bars = [];
    function buildBars() {
      var bar = barGeometry(SKEW), stem = box(0.06, 0.1, 1, 0.012), head = cyl(0.135, 0, 0.22, 20); stem.translate(0, 0, 0.5); stem = tint(stem); head.rotateX(Math.PI / 2); head.translate(0, 0, 0.11); head = tint(head);
      var dart = merge([-0.42, 0, 0.42].map(function (x) { var d = cyl(0.045, 0, 0.17, 12); d.rotateZ(-Math.PI / 2); d.scale(1, 0.4, 1); d.translate(0, 0, 0); return place(d, x, BAR + 0.018, up(0)); }));
      for (var i = 0; i < BARS; i++) {
        var g = new T.Group(); g.name = 'bar' + i; g.rotation.x = i * 30 * RAD; spin.add(g); add(g, bar, BARMAT[i]).name = 'aluminiumBar' + i;
        if (!first && !i) add(g, stripeGeometry(), M.paint, false).name = 'referenceMark'; // orange paint on an aluminium bar
        var flow = new T.Group(), push = new T.Group(); g.add(flow, push);
        sign(flow, dart, M.flow, 0); if (SKEW) flow.rotation.y = -Math.atan(SKEW * RAD * BAR / (2 * HALF));
        push.position.set(-1.17, 1.0, 0); var s = sign(push, stem, M.push, 0), h = sign(push, head, M.push, 0);
        bars.push({ group: g, flow: flow, push: push, stem: s, head: h, material: BARMAT[i], level: 0 });
      }
    }

    /* stators are made on first use and kept, because the coil layout follows the pole count */
    var stators = {}, wound = 0;
    function useStator(p) {
      if (wound === p) return;
      if (!stators[p]) {
        var w = winding(p, lite, ['#ffffff', '#f2e6dc', '#ffeedd'], first), slots = slotsFor(p), s = stators[p] = { fixed: new T.Group(), cover: new T.Group() };
        s.fixed.name = 'stator' + p; G.stator.add(s.fixed); G.statorCover.add(s.cover);
        [['fixed', outside(OPEN.core)], ['cover', OPEN.core]].forEach(function (e) {
          add(s[e[0]], statorCore(e[1], slots), M.core).name = 'statorCore'; add(s[e[0]], w.packs[e[0]], M.winding, false).name = 'copperSlots';
          w[e[0]].forEach(function (list, n) { if (list.length) add(s[e[0]], list, M.winding, false).name = 'phase' + PHASE[n][0]; });
          w.marks[e[0]].forEach(function (list, n) { if (list.length) add(s[e[0]], list, SLEEVES[n], false).name = 'phaseMark' + PHASE[n][0]; });
        });
      }
      Object.keys(stators).forEach(function (k) { stators[k].fixed.visible = stators[k].cover.visible = Number(k) === p; }); wound = p;
    }

    /* teaching signs */
    var fieldSpin = new T.Group(), arrow = null, gapSign = null, guide = null, rotorMark = null, wedge = null, poleSets = {}, polesShown = 0, WEDGE = 90; fieldSpin.name = 'fieldSpin';
    // A flat sector across the shaft, and a sleeve facing the shaft so only the far side shows.
    function sector(b, x, r0, r1, a0, a1, n) {
      [-1, 1].forEach(function (way) {
        var m = [way, 0, 0]; for (var i = 0; i < n; i++) {
          var A = a0 + (a1 - a0) * i / n, B = a0 + (a1 - a0) * (i + 1) / n, X = x + way * 0.02, P = polar(X, r0, A), Q = polar(X, r1, A), R = polar(X, r1, B), S = polar(X, r0, B);
          b.tri(P, Q, R, m, m, m, [0, 0], [0, 1], [1, 1]); b.tri(P, R, S, m, m, m, [0, 0], [1, 1], [1, 0]);
        }
      });
    }
    function sleeve(b, r, a0, a1, n) {
      for (var i = 0; i < n; i++) {
        var A = a0 + (a1 - a0) * i / n, B = a0 + (a1 - a0) * (i + 1) / n, nA = polar(0, -1, A), nB = polar(0, -1, B), P = polar(-HALF, r, A), Q = polar(HALF, r, A), R = polar(HALF, r, B), S = polar(-HALF, r, B);
        b.tri(P, Q, R, nA, nA, nB, [0, 0], [0, 1], [1, 1]); b.tri(P, R, S, nA, nB, nB, [0, 0], [1, 1], [1, 0]);
      }
    }
    function letter(b, x, r, deg, south, size) { // reads the right way round from either end
      var u0 = south ? 0.5 : 0, t = polar(0, 1, deg), side = polar(0, 1, deg + 90), c = polar(x, r, deg);
      [-1, 1].forEach(function (way) {
        function at(h, v) { h *= -way; return [x + way * 0.024, c[1] + side[1] * h * size + t[1] * v * size, c[2] + side[2] * h * size + t[2] * v * size]; }
        var m = [way, 0, 0], P = at(-1, -1), Q = at(1, -1), R = at(1, 1), S = at(-1, 1);
        b.tri(P, Q, R, m, m, m, [u0, 0], [u0 + 0.5, 0], [u0 + 0.5, 1]); b.tri(P, R, S, m, m, m, [u0, 0], [u0 + 0.5, 1], [u0, 1]);
      });
    }
    function buildSigns() {
      if (first) { // the field arrow lies across the drive end of the bore and points at the S side of the stator
        scene.add(fieldSpin); arrow = new T.Group(); fieldSpin.add(arrow);
        var tail = box(0.06, 0.74, 0.16, 0.015), stem = box(0.06, 0.4, 0.16, 0.015), tip = cyl(0.27, 0, 0.44, 26); tip.scale(0.3, 1, 1); tail.translate(0, -0.92, 0); stem.translate(0, 0.72, 0); tip.translate(0, 1.06, 0);
        sign(arrow, [tail, stem, tip], M.field, 0); arrow.position.x = -1.36;
        gapSign = new T.Group(); gapSign.name = 'airGap'; scene.add(gapSign); // a filled ring at each end and a faint film between, so the bars still show
        var ends = new Builder(); [-1, 1].forEach(function (e) { sector(ends, e * (HALF + 0.03), BAR + 0.012, BORE - 0.008, 0, 360, 72); });
        sign(gapSign, tint(ends.done()), M.gap, 5); sign(gapSign, lathe(rect(-HALF, HALF, BAR + 0.03, BORE - 0.02), 96), M.film, 4);
        return;
      }
      guide = new T.Group(); guide.name = 'guide'; G.rotor.add(guide); guide.add(fieldSpin); G.rotor.add(G.poles = new T.Group()); G.poles.name = 'poles';
      var line = box(0.05, 0.86, 0.075, 0.012), end = cyl(0.1, 0, 0.2, 20); end.scale(0.5, 1, 1); line.translate(0, 0.72, 0); end.translate(0, 1.21, 0); sign(fieldSpin, [line, end], M.field, 0).name = 'fieldMark';
      rotorMark = new T.Group(); rotorMark.name = 'rotorMark'; guide.add(rotorMark); var pin = box(0.05, 0.72, 0.1, 0.012), ball = new T.SphereGeometry(0.095, 20, 14); pin.translate(0.03, 0.68, 0); ball.translate(0.03, 1.06, 0); sign(rotorMark, [pin, ball], M.mark, 0);
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(WEDGE * 18), 3)); g.setDrawRange(0, 0);
      wedge = sign(rotorMark, g, M.wedge, 5); wedge.name = 'lagWedge'; wedge.frustumCulled = false;
    }
    function usePoles(p) {
      if (first || polesShown === p) return;
      if (!poleSets[p]) {
        var n = [new Builder(), new Builder()], w = [new Builder(), new Builder()], l = [new Builder(), new Builder()], pitch = 360 / p, s = poleSets[p] = { dial: new T.Group(), sleeve: new T.Group() };
        for (var i = 0; i < p; i++) { var a = up(i * pitch), h = pitch / 2 - 1.5, k = i % 2, q = Math.max(4, Math.round(pitch / 5)); sector(n[k], 0, 1.35, 1.69, a - h, a + h, q); sleeve(w[k], 1.2, a - h, a + h, q); letter(l[k], 0, 1.52, a, k, p > 6 ? 0.13 : 0.15); }
        [M.north, M.south].forEach(function (m, k) { sign(s.dial, tint(n[k].done()), m, 0); sign(s.sleeve, tint(w[k].done()), m, 0); });
        sign(s.dial, l[0].done(), M.letters, 6); sign(s.dial, l[1].done(), M.lettersDark, 6); fieldSpin.add(s.dial); G.poles.add(s.sleeve);
      }
      Object.keys(poleSets).forEach(function (k) { poleSets[k].dial.visible = poleSets[k].sleeve.visible = Number(k) === p; }); polesShown = p;
    }
    // One gold wedge from the painted bar forward to the field, in shaft degrees. It can pass half a turn, so it is never wrapped.
    var wedgeAt = -1;
    function setWedge(lag) {
      if (lag === wedgeAt) return; wedgeAt = lag;
      var a = wedge.geometry.attributes.position, n = Math.min(WEDGE, Math.max(1, Math.ceil(lag / 4))), o = 0;
      for (var i = 0; i < n; i++) {
        var A = up(lag * i / n), B = up(lag * (i + 1) / n), P = polar(-0.005, 0.56, A), Q = polar(-0.005, 0.98, A), R = polar(-0.005, 0.98, B), S = polar(-0.005, 0.56, B);
        [P, Q, R, P, R, S].forEach(function (v) { a.setXYZ(o++, v[0], v[1], v[2]); });
      }
      a.needsUpdate = true; wedge.geometry.setDrawRange(0, n * 6); wedge.visible = lag > 0.2;
    }

    /* flat instruments: nameplate, load lever and the view from the floor */
    function buildPanels() {
      if (first) {
        plate = div('cg-plate', layer); plate.style.display = 'none';
        var b = document.createElement('b'); b.textContent = 'SJG training nameplate'; plate.appendChild(b);
        PLATE.forEach(function (r) { var p = document.createElement('p'); r.forEach(function (t) { var s = document.createElement('span'); s.textContent = t; p.appendChild(s); }); plate.appendChild(p); });
        var au = window.ECD && ECD.course && ECD.course.countries && ECD.course.countries.AU, foot = document.createElement('small');
        foot.textContent = 'Example values, not a real product.' + (au && au.lineVolts ? ' Course supply is ' + au.phaseVolts + '/' + au.lineVolts + ' V. ' + au.sitePhaseVolts + '/' + au.siteLineVolts + ' V is still very standard on site.' : ''); plate.appendChild(foot); return;
      }
      var load = div('cg-dial cg-load', layer), fixedView = div('cg-dial cg-fixed', layer), D = dials = { boxes: [load, fixedView] };
      var a = shape('svg', { viewBox: '-50 -52 100 60', width: 100, height: 60 }, load);
      function rim(deg0, deg1) { return 'M' + (42 * Math.sin(deg0 * RAD)).toFixed(2) + ' ' + (-42 * Math.cos(deg0 * RAD)).toFixed(2) + 'A42 42 0 0 1 ' + (42 * Math.sin(deg1 * RAD)).toFixed(2) + ' ' + (-42 * Math.cos(deg1 * RAD)).toFixed(2); }
      D.rim = rim; shape('path', { d: rim(-52, 52), fill: 'none', stroke: '#8b979e', 'stroke-width': 6 }, a); D.used = shape('path', { d: '', fill: 'none', 'stroke-width': 6 }, a);
      D.lever = shape('g', {}, a); shape('path', { d: 'M0 0V-44', stroke: 'currentColor', 'stroke-width': 4, 'stroke-linecap': 'round' }, D.lever); shape('circle', { cy: -44, r: 6, fill: '#c56c3b', stroke: 'currentColor', 'stroke-width': 1.4 }, D.lever); shape('circle', { r: 6, fill: '#8fa0a9', stroke: 'currentColor', 'stroke-width': 1.4 }, a);
      D.load = div('', load);
      D.head = div('', fixedView); D.head.textContent = 'Fixed view, floor';
      var c = shape('svg', { viewBox: '-50 -50 100 100', width: 92, height: 92 }, fixedView); D.face = c;
      shape('circle', { r: 46, fill: 'none', stroke: '#16a0b4', 'stroke-width': 4 }, c); shape('circle', { r: 30, fill: '#8f9aa0', 'fill-opacity': 0.4, stroke: 'currentColor', 'stroke-width': 1.2 }, c);
      D.field = shape('path', { d: 'M0 0V-45', stroke: '#16a0b4', 'stroke-width': 5 }, c); D.bar = shape('path', { d: 'M0 0V-30', stroke: '#e07800', 'stroke-width': 5 }, c);
      D.turn = shape('path', { d: 'M-15.6 -9A18 18 0 0 1 11.6 -13.8M4.4 -15.6L13 -12.6L11.4 -21.6', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.6 }, c); shape('circle', { r: 6, fill: 'currentColor' }, c);
      D.speed = div('', fixedView); D.way = div('', fixedView); D.way.textContent = 'Shaft turns forward';
    }
    function put(node, text) { if (node.textContent !== text) node.textContent = text; }

    /* lights */
    var key = new T.DirectionalLight(), fill = new T.DirectionalLight(), rimLight = new T.DirectionalLight(); // colour, strength and place come from the look
    key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.025; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = -8.5; sc.right = 8.5; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 26; scene.add(key, fill, rimLight);

    /* theme */
    var envs = {}, style = 0, small = false, sized = false, stock = { cast: M.cast.color.clone() };
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      var look = LOOKS[next]; style = next;
      if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure;
      stage.className = 'cg-stage ' + look.css + (small ? ' cg-small' : ''); stage.style.background = look.back; sized = false;
      lamp(key, look.key); lamp(fill, look.fill); lamp(rimLight, look.rim); M.cast.color.set(look.parts.cast ? look.parts.cast.color : stock.cast);
      M.floor.opacity = look.floor; M.blob.opacity = look.blob; M.under.opacity = look.under;
      M.field.color.set(look.field); M.push.color.set(look.push); M.flow.color.set(look.flow); M.wedge.color.set(look.wedge);
    }

    /* callouts: words, group, anchor, shown on phones, lesson part, when */
    var INSIDE = function (v) { return (v.open > 0.5 || v.explode > 0.5) && !v.ride; }, FLOORED = function (v) { return !v.ride; }, ALWAYS = function () { return true; };
    function at(lo, hi) { return function (v) { return v.layer >= lo && v.layer <= hi; }; }
    // Pulled apart, the stator and rotor show at every layer that still has them. The air gap is only there when assembled.
    function apart(lo, hi) { return function (v) { return v.layer <= hi && (v.layer >= lo || v.explode > 0.5); }; }
    function gapSeen(v) { return v.explode < 0.3 && !v.ride && (first ? v.layer === 2 : v.open > 0.5); }
    // The middle of bar 2 at rest, between two current arrows. It is fixed to the motor, not the turning rotor, so the words hold still.
    // Only the words use it once the cage turns. The dot and leader ride a real bar, see trackBar below.
    var ONBAR = polar(0.21, BAR, up(60 + SKEW * 0.21 / (2 * HALF)));
    var LABELS = [], LIST = first ? [
      ['Housing', 'frame', polar(0.95, 2.1, 122), 1, 'housing', at(0, 0)], ['Terminal box', 'frame', [-0.5, 2.5, 0.56], 1, '', at(0, 0)], ['Nameplate', 'frameCover', polar(-0.3, 2.06, 162), 1, 'plate', at(0, 0)], ['End shield', 'deCover', polar(-1.72, 1.4, 190), 0, '', at(0, 0)], ['Fan cowl', 'cowl', polar(2.3, 2.05, 100), 0, '', at(0, 0)],
      ['Stator windings U, V, W', 'stator', polar(-1.25, 1.74, 70), 1, 'stator', apart(1, 2)], ['Laminated stator core', 'stator', polar(0.4, 1.74, 100), 0, '', apart(1, 2)], ['Air gap', 'stator', polar(0.45, 1.195, 214), 1, 'gap', gapSeen],
      ['Rotor bars', 'rotor', ONBAR, 1, 'rotor', apart(2, 3)], ['End ring', 'rotor', polar(-1.0, 1.06, 205), 0, '', apart(2, 3)], ['Cooling fan', 'fan', polar(2.45, 1.5, 100), 0, '', apart(1, 2)], ['Shaft', 'rotor', polar(-2.3, 0.38, 150), 1, 'shaft', at(0, 3)]
    ] : [
      ['Ribbed cast frame', 'frame', polar(0.95, 2.1, 98), 0, '', FLOORED], ['Stator windings', 'stator', polar(-1.2, 1.72, 118), 0, '', INSIDE], ['Laminated stator core', 'stator', polar(0.5, 1.63, 109), 0, '', INSIDE], ['Rotor bars', 'rotor', ONBAR, 1, '', function (v) { return v.ride || INSIDE(v); }],
      ['Air gap', 'stator', polar(0.5, 1.195, 216), 0, '', gapSeen], ['Field poles, N and S', 'guide', polar(0, 1.6, 205), 1, '', ALWAYS], ['Cooling fan', 'fan', polar(2.45, 1.45, 150), 0, '', function (v) { return v.ride || INSIDE(v); }], ['Shaft, drive end', 'rotor', polar(-2.75, 0.43, 170), 0, '', ALWAYS]
    ];
    function buildLabels() {
      G.guide = guide;
      LABELS = LIST.map(function (l) {
        var o = div('cg-lab', layer); o.textContent = l[0]; var line = shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }, svg), dot = shape('circle', { r: 2.8, fill: 'currentColor' }, svg);
        return { div: o, line: line, dot: dot, group: G[l[1]], at: new T.Vector3().fromArray(l[2]), main: l[3], piece: l[4], when: l[5], side: 0, w: 0, h: 0, x: 0, y: 0, left: 0, tipX: 0, tipY: 0, on: true, pick: false, track: l[2] === ONBAR, seen: true };
      });
      buildScreens();
    }

    /* The Rotor bars pointer. It rides one aluminium bar as the cage turns and steps to another visible bar when that one goes out of sight.
       It never slides across the iron between bars. Whether it shows depends on the view alone, so turning never makes it blink. */
    var POSTS = [0.21, -0.21, 0.27, -0.27, 0.15, -0.15, 0.36, -0.36, 0.45, -0.45], MAIN = 6; // places in the middle of a bar, between its three current arrows. The rest are only for the exploded view, which has no current arrows
    var FACE = 0.24, CLEAR = 4; // how squarely a bar must face the camera, and the pixels kept between the dot and an end ring
    var ring = [], active = [], blocks = [], held = -1, spot = new T.Vector3(), front = 0, STEPS = 144, gaps = [], last = 0, rim = [], dotSize = 2.8, lens = 1000; // rim holds the end rings' outlines in pixels. lens is the pixels one unit takes at a distance of 1
    // What can hide the cage: rings [group, x0, x1, r0, r1, from, to, when, parent, phase] and blocks [group, x0, x1, y0, y1, z0, z1].
    // A ring with a phase is only there at that phase's slots: the winding legs, with real gaps between them. The last value marks a ring drawn to true size, which needs hardly any margin.
    // Parts that stay inside the bar radius cannot hide the outside of a bar. The turning arrows are in markerHides.
    function buildScreens() {
      function both(name, x0, x1, r0, r1, range) { ring.push([G[name], x0, x1, r0, r1].concat(outside(range)), [G[name + 'Cover'], x0, x1, r0, r1].concat(range)); }
      if (!first) { both('stator', -HALF - 0.03, HALF + 0.03, BORE, CORE, OPEN.core); both('stator', -1.5, -HALF, 1.29, 1.77, OPEN.turns); both('stator', HALF, 1.5, 1.29, 1.77, OPEN.turns); }
      else [-1, 1].forEach(function (e) { // the two-pole coils as winding() lays them: straight legs, risers, then an arc in each phase's own plane
        function end(name, x0, x1, r0, r1, range, n) { ring.push([G[name], Math.min(e * x0, e * x1), Math.max(e * x0, e * x1), r0, r1, range[0], range[1], null, null, n, true]); }
        end('statorCover', 0, HALF + 0.03, BORE, CORE, OPEN.core); end('statorCover', HALF, 1.5, 1.29, 1.77, OPEN.turns);
        end('stator', 0, HALF, BORE, CORE, outside(OPEN.core)); end('stator', 0, HALF + 0.03, BORE + 0.014, SLOT, outside(OPEN.core));
        for (var n = 0; n < 3; n++) { // the inner layer of each phase bends up first, the outer layer 0.09 further out
          var X = 1.04 + 0.18 * n, legs = outside(OPEN.core), over = outside(OPEN.turns);
          end('stator', HALF, X - 0.06, 1.303, 1.347, legs, n); end('stator', X - 0.11, X + 0.001, 1.318, 1.77, over, n);
          end('stator', HALF, X + 0.016, 1.393, 1.437, legs, n); end('stator', X - 0.03, X + 0.087, 1.408, 1.77, over, n); end('stator', X - 0.091, X + 0.091, 1.492, 1.765, over);
        }
      });
      both('frame', -1.46, 1.46, CORE + 0.03, SHELL + 0.17, OPEN.shell);
      [[-1, 'de'], [1, 'nde']].forEach(function (e) { // end shield: rim, dome, then the bolt ears that stand out past the rim
        [[1.465, 1.64, 0.88, 2.063], [1.56, 1.81, 0.88, 1.86], [1.45, 1.74, 1.9, 2.22, 'ears']].forEach(function (s) {
          [['', outside(OPEN.shell)], ['Cover', OPEN.shell]].forEach(function (part) { ring.push([G[e[1] + part[0]], Math.min(e[0] * s[0], e[0] * s[1]), Math.max(e[0] * s[0], e[0] * s[1]), s[2], s[3], part[1][0], part[1][1], null, null, s[4], true]); });
        });
      });
      both('cowl', 1.66, 2.81, 1.99, 2.06, OPEN.shell); both('cowl', 2.6, 2.81, 1.68, 2.06, OPEN.shell); both('cowl', 2.74, 2.81, 0.27, 1.95, OPEN.shell);
      if (!first) ring.push([G.fan, 2.15, 2.56, 0, 1.55, 0, 360]);
      else ring.push([G.fan, 2.195, 2.25, 0, 1.423, 0, 360, null, null, undefined, true], [G.fan, 2.235, 2.545, 0.53, 1.543, 0, 359, null, null, 'blades', true]); // its blades turn in line with the bars
      if (first) ring.push([scene, -0.88, -0.82, BAR + 0.012, BORE, 0, 360, function () { return gapSign.visible; }], [scene, 0.82, 0.88, BAR + 0.012, BORE, 0, 360, function () { return gapSign.visible; }]);
      else ring.push([guide, -0.024, 0.024, 1.35, 1.69, 0, 360, null, G.rotor]);
      blocks.push([G.frame, -0.84, 0.52, 1.9, 2.62, -0.59, 0.85], [G.frame, 0.82, 1.18, 1.9, 2.43, -0.18, 0.18], [G.frame, -1.8, 1.8, FLOOR, -1.4, -2, 2],
        [G.stand, -1.98, -1.78, FLOOR, -0.56, -0.45, 0.45], [G.stand, 1.64, 1.84, FLOOR, -0.56, -0.45, 0.45], [G.saddle, -0.64, 0.64, FLOOR, -1.6, -0.7, 0.7]);
    }
    function bearingOf(y, z) { return Math.atan2(y, -z) / RAD; } // the same angle that polar() takes
    // Does this ring stand between a point on the bar at angle bar and the camera? Its sides are widened by side, so the whole dot stays clear of an edge.
    function ringHides(o, p, careful, bar, side) {
      var pad = o[10] ? (careful ? 0.012 : 0.004) : careful ? 0.036 : 0.008, edge = side * 46;
      var g = o[0].position, x = p.x - g.x - (o[8] ? o[8].position.x : 0), y = p.y - g.y, z = p.z - g.z, c = camera.position, dx = c.x - p.x, dy = c.y - p.y, dz = c.z - p.z, lo = 0, hi = 1, t0, t1, q;
      var x0 = o[1] - side, x1 = o[2] + side, r0 = o[3] - pad, r1 = o[4] + pad;
      if (Math.abs(dx) < 1e-9) { if (x < x0 || x > x1) return false; }
      else { t0 = (x0 - x) / dx; t1 = (x1 - x) / dx; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); if (lo >= hi) return false; }
      var A = dy * dy + dz * dz, B = y * dy + z * dz, C = y * y + z * z; if (A < 1e-9) return C > r0 * r0 && C < r1 * r1 && (o[6] - o[5] >= 360 || within(bearingOf(y, z), [o[5], o[6]]));
      q = B * B - A * (C - r1 * r1); if (q <= 0) return false; q = Math.sqrt(q); lo = Math.max(lo, (-B - q) / A); hi = Math.min(hi, (-B + q) / A); if (lo >= hi) return false;
      q = r0 > 0 ? B * B - A * (C - r0 * r0) : 0; if (q <= 0) return crosses(o, edge, bar, y, z, dy, dz, lo, hi);
      q = Math.sqrt(q); return crosses(o, edge, bar, y, z, dy, dz, lo, Math.min(hi, (-B - q) / A)) || crosses(o, edge, bar, y, z, dy, dz, Math.max(lo, (-B + q) / A), hi);
    }
    // Does a stretch of the sight line pass through the ring's arc? The line turns one way only about the shaft, so its two ends give the arc it covers.
    function crosses(o, edge, bar, y, z, dy, dz, a, b) {
      if (a >= b) return false; if (o[6] - o[5] >= 360) return true;
      var from = bearingOf(y + dy * a, z + dz * a), over = wrap(bearingOf(y + dy * b, z + dz * b) - from), start = o[5] - edge, size = o[6] - o[5] + 2 * edge; if (over < 0) { from += over; over = -over; }
      if (o[9] === 'blades') { var wide = 0.95 + edge; return Math.floor((from + over + wide - bar) / 30) >= Math.ceil((from - wide - bar) / 30); }
      var s, half; if (o[9] === 'ears') {
        half = 4.4 + edge; for (s = Math.ceil((from - half - EARS[0]) / 45) * 45 + EARS[0]; s <= from + over + half; s += 45) if (((s - o[5]) % 360 + 360) % 360 < o[6] - o[5]) return true;
        return false;
      }
      if (o[9] !== undefined) { // legs stand 5 degrees off every tenth, and each phase has twelve of them
        half = 2.2 + edge; for (s = Math.ceil((from - half - 5) / 10) * 10 + 5; s <= from + over + half; s += 10) { var turnFrom = Math.abs(wrap(s - up(120 * o[9]))); if (turnFrom > 60 && turnFrom < 120 && ((s - o[5]) % 360 + 360) % 360 < o[6] - o[5]) return true; }
        return false;
      }
      return ((from - start) % 360 + 360) % 360 < size || ((start - from) % 360 + 360) % 360 < over;
    }
    function blockHides(o, p, pad) {
      if (!o[0].visible) return false; var g = o[0].position, c = camera.position, lo = 0, hi = 1;
      for (var k = 0; k < 3; k++) {
        var from = p.getComponent(k) - g.getComponent(k), by = c.getComponent(k) - p.getComponent(k), a = o[1 + k * 2] - pad, b = o[2 + k * 2] + pad;
        if (Math.abs(by) < 1e-9) { if (from < a || from > b) return false; continue; }
        a = (a - from) / by; b = (b - from) / by; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); if (lo >= hi) return false;
      }
      return true;
    }
    // The turning field arrow, push arrows and marks are thin, so they only make the pointer prefer another bar.
    function markerHides(p) {
      if (first) {
        if (arrow.visible && onArrow(p, arrow.position.x, fieldSpin.rotation.x, -1.33, 1.33, -0.16, 0.16)) return true;
        for (var i = 0; i < BARS; i++) {
          var b = bars[i], tip = b.head.position.z; if (!b.push.visible) continue;
          if (onArrow(p, G.rotor.position.x + b.push.position.x, spin.rotation.x + b.group.rotation.x, 0.82, 1.18, tip < 0 ? tip - 0.27 : -0.06, tip < 0 ? 0.06 : tip + 0.27)) return true;
        }
        return false;
      }
      var x = G.rotor.position.x + guide.position.x; return onArrow(p, x, fieldSpin.rotation.x, 0, 1.34, -0.13, 0.13) || onArrow(p, x + 0.03, rotorMark.rotation.x, 0, 1.18, -0.12, 0.12);
    }
    // Where the sight line crosses the plane of an arrow at x, is it on the arrow? The arrow is a box u0 to u1 out from the shaft, v0 to v1 across, turned about the shaft.
    function onArrow(p, x, turnedBy, u0, u1, v0, v1) {
      var c = camera.position, t = (x - p.x) / (c.x - p.x); if (!(t > 0 && t < 1)) return false;
      var y = p.y + (c.y - p.y) * t, z = p.z + (c.z - p.z) * t, k = Math.cos(turnedBy), s = Math.sin(turnedBy), u = y * k + z * s, v = z * k - y * s;
      return u > u0 && u < u1 && v > v0 && v < v1;
    }
    // The slope a sight line needs to clear the next current arrow on its way to the camera. The arrows sit at 0 and 0.42 either way, 0.085 each side.
    function overArrow(x, way) {
      var near = 1e9; for (var i = -1; i < 2; i++) { var off = (i * 0.42 - x) * way; if (off > 0) near = Math.min(near, off - 0.085); }
      return 0.0374 / near;
    }
    // Is this a clear place to point at: the middle of a bar that faces the camera, with room for the whole dot? Leaves the point in spot, its pixel in tmp and how squarely it faces in front.
    // careful also allows for the half step of turning between two scanned angles, so a place that passes the scan still passes at every angle between.
    function sees(x, a, careful) {
      var y = Math.sin(a * RAD), z = -Math.cos(a * RAD), c = camera.position; spot.set(x + G.rotor.position.x, y * BAR, z * BAR);
      var dx = c.x - spot.x, rise = (c.y - spot.y) * y + (c.z - spot.z) * z, reach = c.distanceTo(spot), spare = careful ? 0.026 : 0, room, side, i;
      front = rise / reach; if (front < sight.least + spare) return false;
      if (now.explode < 1 && rise < Math.abs(dx) * (overArrow(x, dx < 0 ? -1 : 1) + (careful ? 0.03 : 0))) return false;
      tmp.copy(spot).project(camera); tmp.x = (tmp.x + 1) / 2 * W; tmp.y = (1 - tmp.y) / 2 * H; room = dotSize + 1.2 + spare * lens / reach;
      if (tmp.z > 1 || underWords(tmp.x, tmp.y, room) || !shows(x - SPAN, y, z, room) || !shows(x + SPAN, y, z, room)) return false;
      side = (dotSize + 1) * reach / lens + spare;
      if (last < active.length && ringHides(active[last], spot, careful, a - twist(x), side)) return false; // whatever hid the last point most likely hides this one
      for (i = 0; i < active.length; i++) if (i !== last && ringHides(active[i], spot, careful, a - twist(x), side)) { last = i; return false; }
      for (i = 0; i < blocks.length; i++) if (blockHides(blocks[i], spot, side)) return false;
      return !nearRim(tmp.x, tmp.y, room + CLEAR - 1.2); // the slowest check, so it goes last
    }
    // A bar cut off by the edge of the picture looks like a plain silver band. So a good length of it, SPAN each way from the dot, must be in the picture too.
    var SPAN = 0.17, along = new T.Vector3();
    function shows(x, y, z, room) {
      along.set(x + G.rotor.position.x, y * BAR, z * BAR).project(camera); var px = (along.x + 1) / 2 * W, py = (1 - along.y) / 2 * H;
      return along.z < 1 && px > room && px < W - room && py > room && py < H - room;
    }
    function twist(x) { return SKEW * x / (2 * HALF); }
    // Is there always a bar in clear sight at one place along the cage, or else at all of them together? Finds the squarest angle on the way.
    // gaps keeps a bit for each step of a bar gap still without a bar.
    function covered() {
      var left = 4095; sight.from = 0; sight.best = 0;
      for (var k = 0; k < sight.posts; k++) {
        var top = 0, at = 0; gaps[k] = 4095;
        for (var i = 0; i < STEPS; i++) if (sees(POSTS[k], i * 2.5 + twist(POSTS[k]), true)) { gaps[k] &= ~(1 << i % 12); if (front > top) { top = front; at = i * 2.5; } }
        if (top > sight.best || !gaps[k]) { sight.best = top; sight.aim = at; }
        if (!gaps[k]) { sight.from = k; sight.to = k + 1; return true; }
        left &= gaps[k]; if (k >= MAIN - 1 && !left) { sight.to = k + 1; return true; }
      }
      return false;
    }
    // Is a dot this wide off the picture, or under the note, a dial or a name? These stay put while the cage turns.
    function underWords(x, y, room) {
      if (x < room || x > W - room || y < padTop + room || y > H - room - (first ? padBottom : x < 114 + room ? corner[0] : x > W - 114 - room ? corner[1] : 0)) return true;
      for (var i = 0; i < LABELS.length; i++) { var o = LABELS[i]; if (o.on && x > o.left - room && x < o.left + o.w + room && y > o.ty - room && y < o.ty + o.h + room) return true; }
      for (i = 0; i < dialBox.length; i++) { o = dialBox[i]; if (x > o[0] - room && x < o[2] + room && y > o[1] - room && y < o[3] + room) return true; }
      return false;
    }
    // The real edges of the two dials, a pixel wider for rounding. Read only when their size can have changed: a new panel size, look or font.
    var dialBox = [], dialsRead = false, dialWatcher = null;
    function readDials() {
      dialsRead = true; dialBox = dials ? dials.boxes.map(function (n) { return [n.offsetLeft - 1, n.offsetTop - 1, n.offsetLeft + n.offsetWidth + 1, n.offsetTop + n.offsetHeight + 1]; }) : [];
      sight.key.length = 0; // look for the bar again
    }
    function onDials() { dialsRead = false; dirty = true; }
    // The field tag turns with the field, so it only makes the pointer prefer another bar.
    function underTag(x, y) { return x > tagBox[0] - 4 && x < tagBox[0] + tagSize[0] + 4 && y > tagBox[1] - 4 && y < tagBox[1] + tagSize[1] + 4; }
    // The part of each end ring that faces the camera, as line pieces in pixels: its two edges, and the whole outline of a flat end turned this way.
    function drawRim() {
      var c = camera.position, x0 = G.rotor.position.x; rim.length = 0;
      [-HALF, HALF, -1, 1].forEach(function (e) {
        var x = x0 + e, flat = Math.abs(e) === 1 && (c.x - x) * e > 0, px = 0, py = 0, had = false;
        for (var i = 0; i <= 48; i++) {
          var y = Math.sin(i * 7.5 * RAD), z = -Math.cos(i * 7.5 * RAD), on = flat || (c.y - y * BAR) * y + (c.z - z * BAR) * z > 0;
          if (on) { tmp.set(x, y * BAR, z * BAR).project(camera); on = tmp.z < 1; }
          var qx = (tmp.x + 1) / 2 * W, qy = (1 - tmp.y) / 2 * H; if (on) rim.push(had ? px : qx, had ? py : qy, qx, qy); had = on; px = qx; py = qy;
        }
      });
    }
    function nearRim(x, y, room) {
      room *= room;
      for (var i = 0; i < rim.length; i += 4) {
        var ax = rim[i] - x, ay = rim[i + 1] - y, bx = rim[i + 2] - rim[i], by = rim[i + 3] - rim[i + 1], n = bx * bx + by * by, t = n ? clamp(-(ax * bx + ay * by) / n, 0, 1) : 0;
        ax += bx * t; ay += by * t; if (ax * ax + ay * ay < room) return true;
      }
      return false;
    }
    // What this view shows of the cage: is there always a bar in sight, at which places along it, and near which angle. Worked out again only when the camera or the parts move.
    var sight = { key: [], ok: false, from: 0, to: 0, posts: MAIN, facing: 0, aim: 0, best: 0, least: FACE };
    function changed(i, v) { if (sight.key[i] === v) return 0; sight.key[i] = v; return 1; }
    function lookAgain() {
      var c = camera.position, q = camera.quaternion, k, i, l;
      var moved = changed(0, c.x) + changed(1, c.y) + changed(2, c.z) + changed(3, now.explode) + changed(4, now.open) + changed(5, now.peel) + changed(6, mode.layer) + changed(7, mode.ride) + changed(8, first && gapSign.visible) +
        changed(9, q.x) + changed(10, q.y) + changed(11, q.z) + changed(12, q.w) + changed(13, W) + changed(14, H);
      for (i = 0; i < LABELS.length; i++) { l = LABELS[i]; moved += changed(15 + i * 4, l.on && l.left) + changed(16 + i * 4, l.on && l.ty) + changed(17 + i * 4, l.on && l.w) + changed(18 + i * 4, l.on && l.h); }
      if (!moved) return;
      sight.facing = bearingOf(c.y, c.z); active.length = 0; lens = H / 2 / Math.tan(camera.fov * RAD / 2);
      tmp.set(G.rotor.position.x, 0, 0); dotSize = Math.round(clamp(lens / c.distanceTo(tmp) * 0.09, 2, 2.8) * 10) / 10; drawRim(); // a smaller dot where a bar is narrow
      var low = Math.min(c.x, G.rotor.position.x - HALF) - 0.05, high = Math.max(c.x, G.rotor.position.x + HALF) + 0.05; // only what stands between the cage and the camera
      for (i = 0; i < ring.length; i++) {
        var o = ring[i], move = o[0].position.x + (o[8] ? o[8].position.x : 0);
        if (o[0].visible && o[2] + move > low && o[1] + move < high && (!o[7] || o[7]())) active.push(o);
      }
      k = Math.hypot(c.y, c.z) - BAR; sight.least = Math.max(FACE, 0.6 * k / Math.hypot(k, c.x - G.rotor.position.x)); // at least 0.6 of how squarely a bar could face from here, so never one at the edge of the cage
      last = 0; sight.posts = now.explode === 1 ? POSTS.length : MAIN; sight.ok = covered();
      k = POSTS[sight.from]; if (sees(k, up(60) + twist(k), true) && front > sight.best * 0.93) sight.aim = up(60); // where bar 2 rests at the start
    }
    var tip = { cost: 0, bar: -1, x: 0, y: 0 };
    function choose(from, to, extra) { // the best bar now at any of these places
      var turned = spin.rotation.x / RAD;
      for (var i = 0; i < BARS; i++) for (var k = from; k < to; k++) {
        var a = up(i * 30) + turned, painted = !first && !i, aside = painted ? (wrap(a - sight.facing) > 0 ? -4.3 : 4.3) : 0; // bare aluminium beside the orange stripe
        if (!sees(POSTS[k], a + twist(POSTS[k]) + aside, false) && !(painted && sees(POSTS[k], a + twist(POSTS[k]) - aside, false))) continue;
        // The bar that faces the camera best. The bar in use gets a small head start, so two equal bars never flicker.
        var x = tmp.x, y = tmp.y, cost = extra + 10 + Math.abs(wrap(a - sight.aim)) - (i === held && turned ? 6 : 0) + (k - from) * 0.1 + (painted ? 500 : 0) + (underTag(x, y) ? 1000 : 0) + (markerHides(spot) ? 2000 : 0);
        if (cost < tip.cost) { tip.cost = cost; tip.bar = i; tip.x = x; tip.y = y; }
      }
    }
    function trackBar(l) {
      lookAgain(); if (!sight.ok) { held = -1; return false; } // some or all of the turn has no clear place to point at from here
      if (l.r !== dotSize) { l.r = dotSize; l.dot.setAttribute('r', dotSize); }
      tip.cost = 1e9; tip.bar = -1; choose(sight.from, sight.to, 0);
      if (tip.cost >= 1000) choose(0, sight.posts, 200); // under the tag or behind an arrow: try the other places
      held = tip.bar; l.tipX = tip.x; l.tipY = tip.y; return held >= 0;
    }
    var tmp = new T.Vector3(), mode = { layer: 0, open: 0, explode: 0, ride: false, piece: '', card: false };
    function onScreen(point, matrix) { tmp.copy(point).applyMatrix4(matrix).project(camera); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; }
    function layout(show) {
      if (!sized) { LABELS.forEach(function (l) { l.w = 0; }); sized = true; dialsRead = false; }
      if (!dialsRead) readDials();
      var sides = [[], []];
      LABELS.forEach(function (l) {
        var pick = !!l.piece && l.piece === mode.piece, on = show && l.when(mode) && l.group.visible && (!small || !!l.main || pick) && (!mode.card || pick);
        if (on !== l.on) { l.on = on; l.div.style.display = l.line.style.display = l.dot.style.display = on ? '' : 'none'; if (on) l.w = 0; }
        if (pick !== l.pick) { l.pick = pick; l.div.classList.toggle('cg-pick', pick); }
        if (!on) return;
        if (!l.w) { l.w = l.div.offsetWidth; l.h = l.div.offsetHeight; }
        var p = onScreen(l.at, l.group.matrixWorld); l.x = p[0]; l.y = p[1];
        if (!l.side || Math.abs(l.x - W / 2) > W * 0.05) l.side = l.x < W / 2 ? -1 : 1;
        if (mode.card) l.side = -1; // the nameplate card fills the right
        sides[l.side < 0 ? 0 : 1].push(l);
      });
      sides.forEach(function (list, id) {
        if (!list.length) return;
        list.sort(function (a, b) { return a.y - b.y; });
        var top = padTop + 6, bottom = H - (first ? padBottom : id ? corner[1] : corner[0]) - 6, gap = small ? 5 : 9, y, i, l, tries, hit;
        if (dialBox[id]) bottom = Math.min(bottom, dialBox[id][1] - 5); // above the real dial on this side
        y = top;
        list.forEach(function (o) { o.ty = clamp(o.y - o.h / 2 + (o.y < H * 0.45 ? -H * 0.07 : H * 0.05), top, Math.max(top, bottom - o.h)); });
        function covers(l, ty) { // text never sits on the dot of any callout
          var x = id === 0 ? 10 : W - 10 - l.w;
          return LABELS.filter(function (o) { return o.on && o.x > x - 5 && o.x < x + l.w + 5 && o.y > ty - 5 && o.y < ty + l.h + 5; })[0];
        }
        for (i = 0; i < list.length; i++) { l = list[i]; tries = 0; l.ty = Math.max(l.ty, y); while (tries++ < 8 && (hit = covers(l, l.ty))) l.ty = hit.y + 6; y = l.ty + l.h + gap; }
        y = bottom;
        for (i = list.length - 1; i >= 0; i--) { l = list[i]; tries = 0; if (l.ty > y - l.h) { l.ty = y - l.h; while (tries++ < 8 && (hit = covers(l, l.ty))) l.ty = hit.y - l.h - 6; } y = l.ty - gap; }
        list.forEach(function (l) {
          l.left = id === 0 ? 10 : W - 10 - l.w; l.div.style.transform = 'translate(' + l.left.toFixed(1) + 'px,' + l.ty.toFixed(1) + 'px)';
        });
      });
      // The words are placed from fixed points first. Then each leader is drawn, so a turning bar never moves any words.
      LABELS.forEach(function (l) {
        if (!l.on) return; l.tipX = l.x; l.tipY = l.y; var seen = !l.track || trackBar(l);
        if (seen !== l.seen) { l.seen = seen; l.div.style.visibility = l.line.style.visibility = l.dot.style.visibility = seen ? '' : 'hidden'; }
        if (seen) leader(l);
      });
    }
    function leader(l) {
      var near = l.side < 0, cy = l.ty + l.h / 2, edge = near ? l.left + l.w : l.left, elbow = edge + (near ? 12 : -12), x = l.tipX, y = l.tipY;
      if (near ? x < elbow : x > elbow) { edge = elbow = clamp(x, l.left + 8, l.left + l.w - 8); cy = y < l.ty ? l.ty : l.ty + l.h; }
      l.line.setAttribute('d', 'M' + edge.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + elbow.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + x.toFixed(1) + ' ' + y.toFixed(1));
      l.dot.setAttribute('cx', x.toFixed(1)); l.dot.setAttribute('cy', y.toFixed(1));
    }
    var tagAt = new T.Vector3(first ? -1.36 : 0, first ? 1.5 : 1.86, 0), tagSize = [38, 20], tagBox = [-1e4, -1e4];
    function placeTag(show) {
      tag.style.display = show ? '' : 'none'; if (!show) { tagBox[0] = -1e4; return; }
      if (tag.dataset.small !== String(small)) { tag.dataset.small = String(small); tagSize = [tag.offsetWidth, tag.offsetHeight]; }
      var p = onScreen(tagAt, fieldSpin.matrixWorld);
      tagBox[0] = clamp(p[0] - tagSize[0] / 2, 4, W - tagSize[0] - 4); tagBox[1] = clamp(p[1] - tagSize[1] / 2, padTop + 2, H - padBottom - tagSize[1] - 2);
      tag.style.transform = 'translate(' + tagBox[0].toFixed(1) + 'px,' + tagBox[1].toFixed(1) + 'px)';
    }

    /* framing: fit the real silhouette in the space the words and dials leave */
    var W = 0, H = 0, padTop = 8, padBottom = 8, corner = [8, 8], dirtySize = true, fitDist = 10, fitTarget = new T.Vector3(), probe = new T.PerspectiveCamera(27, 1, 0.5, 90), framed = false, turn = 0, turnLeft = 0;
    var SHIFT = { frame: 2.2, frameCover: 2.2, stator: 0, statorCover: 0, de: -3.9, deCover: -3.9, nde: 3.6, ndeCover: 3.6, cowl: 5.2, cowlCover: 5.2, rotor: -2.6, fan: 3.9 };
    function silhouette(e) {
      var out = []; function pt(x, y, z) { out.push(new T.Vector3(x, y, z)); }
      [-1.7, 1.7].forEach(function (x) { [-1.97, 1.97].forEach(function (z) { pt(x + e * SHIFT.frame, FLOOR, z); }); });
      for (var a = 0; a < 360; a += 30) { var p = polar(0, 2.18, a); pt(-1.65 + e * SHIFT.de, p[1], p[2]); pt(2.8 + e * SHIFT.cowl, p[1], p[2]); }
      [-1, 1].forEach(function (y) { pt(-3.3 + e * SHIFT.rotor, y * 0.64, 0); }); pt(-0.6 + e * SHIFT.frame, 2.6, 0.5); return out;
    }
    function homeward() { return HOME.clone().applyAxisAngle(AXIS, -turn * RAD); }
    function fit(e) {
      var pts = silhouette(e), halfW = Math.max(0.5, 1 - 2 * 12 / W), halfH = Math.max(0.34, 1 - (16 + padTop + padBottom) / H), target = new T.Vector3(e * 0.6, -0.1, 0), dist = 14, v = new T.Vector3(), right = new T.Vector3(), upward = new T.Vector3();
      probe.fov = camera.fov; probe.aspect = W / H; probe.updateProjectionMatrix();
      for (var i = 0; i < 14; i++) {
        probe.position.copy(target).addScaledVector(HOME, dist); probe.lookAt(target); probe.updateMatrixWorld(true);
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
      dir.normalize(); fitDist = next.dist; fitTarget.copy(next.target); controls.minDistance = fitDist * 0.35; controls.maxDistance = fitDist * 1.7;
      camera.position.copy(controls.target).addScaledVector(dir, clamp(fitDist * ratio, controls.minDistance, controls.maxDistance)); camera.lookAt(controls.target); framed = true; dirty = true;
    }
    function resize() {
      dirtySize = false; W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return;
      small = W < 560; sized = false; stage.classList.toggle('cg-small', small);
      if (first) { padTop = 6; padBottom = small ? 98 : 88; if (plate) plate.style.bottom = padBottom + 'px'; }
      else {
        padTop = small ? 62 : 76; padBottom = small ? 72 : 40; corner = small ? [82, 104] : [96, 162];
        dials.face.setAttribute('width', small ? 52 : 92); dials.face.setAttribute('height', small ? 52 : 92);
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.6 : 2)); renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.setViewOffset(W, H, 0, (padBottom - padTop) / 2, W, H); camera.updateProjectionMatrix(); reframe(smooth(now.explode)); dirty = true;
    }

    /* state that eases. Field and rotor angles never do: they come straight from the lesson clock */
    var now = { explode: 0, open: 0, peel: 0 }, began = false, dirty = true, lost = false, live = true, signature = '', homeNext = false, glide = null;
    function smooth(t) { return t * t * (3 - 2 * t); }
    function towards(name, goal, seconds, dt, jump) {
      var v = now[name]; if (v === goal) return false; var step = dt / seconds;
      now[name] = jump || Math.abs(goal - v) <= step ? goal : v + (goal > v ? step : -step); return true;
    }
    function onSize() { dirtySize = true; } function onChange() { dirty = true; }
    function onWheel() { glide = null; }
    function onDown() { glide = null; turnLeft = 0; el.style.cursor = 'grabbing'; } function onUp() { el.style.cursor = 'grab'; }
    function onLost(e) { e.preventDefault(); lost = true; }
    function onBack() { lost = false; envs = {}; /* the old targets died with the old context */ style = 0; dirty = true; }
    var watcher = null;

    function arrange(e, housing, open, stator, ride, layerNow) {
      Object.keys(SHIFT).forEach(function (n) { G[n].position.set(SHIFT[n] * e, 0, 0); });
      // The housing slides off along the shaft, the way it comes off on the bench. Covers lift towards the viewer.
      ['frame', 'frameCover', 'nde', 'ndeCover', 'cowl', 'cowlCover'].forEach(function (n) { G[n].position.x += housing * 7; G[n].visible = !ride && housing < 0.985; });
      ['de', 'deCover'].forEach(function (n) { G[n].position.x -= housing * 7; G[n].visible = !ride && housing < 0.985; });
      ['stator', 'statorCover'].forEach(function (n) { G[n].position.x += stator * 6; G[n].visible = !ride && stator < 0.985; });
      if (!housing && !open && !e) G.stator.visible = G.statorCover.visible = false; // nothing of it shows inside the closed housing
      var away = polar(0, 1, 168), far = open * 4.2;
      (first ? ['statorCover'] : ['frameCover', 'statorCover', 'ndeCover', 'cowlCover']).forEach(function (n, i) { G[n].position.y += away[1] * far * (1 - i * 0.12); G[n].position.z += away[2] * far * (1 - i * 0.12); G[n].visible = G[n].visible && open < 0.985; });
      if (!first) { G.deCover.position.x -= open * 3; G.deCover.visible = G.deCover.visible && open < 0.985; }
      G.stand.visible = first && housing >= 0.985 && e < 0.02; G.saddle.visible = G.stand.visible && stator < 0.02;
      G.fan.visible = !first || layerNow < 3; G.ground.visible = !ride;
    }

    function angleWords(v, unit) { var one = v > 0 && v < 1; return one ? 'less than 1' + unit : String(Math.round(v)) + unit; }
    function speedWords(v) { return String(Number(v.toFixed(1))) + ' rpm'; }

    /* LESSON-MCH-01: peel, predict, reveal */
    function showFirst(s, d, e) {
      var shown = !!d.shown, piece = s.piece, seen = SEEN[piece] || SEEN.rotor, pulled = e > 0.5, inView = d.layer <= seen[1] && (d.layer >= seen[0] || pulled) && !(pulled && piece === 'gap'), calm = 1 - e;
      spin.rotation.x = fanSpin.rotation.x = (shown ? d.rotor : 0) * RAD; fieldSpin.rotation.x = d.field * RAD;
      arrow.visible = d.layer > 0 && calm > 0.02 && s.tesla > 0; var thick = 0.65 + 0.6 * clamp(s.tesla, 0, 1.2) / 1.2; arrow.scale.set(1, 1, thick);
      var amps = Math.sqrt(clamp(s.amps, 0, 100) / 100), push = Math.sqrt(clamp(d.force / 36, 0, 1)); // 36 N is the largest force the sliders allow
      bars.forEach(function (b, i) {
        var k = shown ? d.way * Math.cos((d.rotor + i * 30 - d.field) * RAD) : 0, level = Math.abs(k) * amps * calm; b.level = level;
        b.material.emissiveIntensity = BAR_GLOW * level;
        b.flow.visible = level > 0.12 && d.layer > 1; b.flow.scale.set((k > 0 ? 1 : -1), 1, 0.45 + 0.75 * level); // current away from the drive end is positive
        var on = shown && d.force > 0 && k * k > 0.3 && calm > 0.98 && d.layer > 0, len = 1.5 * (0.12 + 0.24 * push) * k * k; b.push.visible = on;
        if (on) { b.stem.scale.z = len * d.way; b.stem.position.z = 0.09 * d.way; b.head.position.z = (0.09 + len) * d.way; b.head.scale.z = d.way; }
      });
      // The phase pulse stays on the coloured sleeves. The copper only warms a little when the stator is chosen.
      M.winding.emissiveIntensity = piece === 'stator' ? 0.08 : 0;
      SLEEVES.forEach(function (m, n) { m.emissiveIntensity = (piece === 'stator' ? 0.3 : 0) + 0.3 * calm * Math.abs(Math.cos((d.field - n * 120) * RAD)); });
      M.cast.emissiveIntensity = piece === 'housing' ? 0.13 : 0; M.core.emissiveIntensity = piece === 'stator' ? 0.08 : 0; M.iron.emissiveIntensity = piece === 'rotor' ? 0.09 : 0; M.shaft.emissiveIntensity = piece === 'shaft' ? 0.24 : 0; M.plate.emissiveIntensity = piece === 'plate' ? 0.3 : 0;
      gapSign.visible = piece === 'gap' && (d.layer === 1 || d.layer === 2) && e < 0.02 && now.peel > 0.985 && now.peel < 2.015;
      mode.card = piece === 'plate' && d.layer === 0; plate.style.display = mode.card ? '' : 'none';
      var rows = [], name = d.part.name, kind = '';
      // The note keeps inside a fixed space, so the picture never moves. Phones get the shorter set of lines.
      var hint = inView || (small && shown) ? '' : name + ': ' + (pulled && piece === 'gap' ? 'only there when the motor is assembled.' : d.layer < seen[0] && seen[0] === 1 ? 'take the housing off to see it.' : seen[1] === 0 ? 'put the housing back on to see it.' : 'choose Cut away to see it.');
      rows.push(['span', hint]);
      if (!shown) rows.push(['b', d.guessed ? 'You said: ' + (s.guess === 'turns' ? 'turns' : 'stays still') + '. Now reveal the answer.' : name + ': will it turn or stay still? Predict first.'], ['span', small ? '' : 'Parts are held still until you reveal.']);
      else { kind = d.right ? 'good' : 'bad'; rows.push(['b', (d.right ? 'Correct. ' : 'Not this time. ') + name + (d.part.turns ? ': turns.' : ': stays still.')], ['span', d.part.why]); }
      if (!hint && !(small && shown)) rows.push(['i', e > 0.02 ? (small ? 'Exploded for viewing only.' : 'Exploded for viewing. A real motor runs only when assembled.') : d.layer > 0 ? 'Teal: field, 2-pole teaching model.' + (shown ? d.force > 0 ? ' Orange: push on the bars.' : ' No bar current, so no push.' : '') : '']);
      say(kind, rows); placeTagNext = arrow.visible;
    }

    /* LESSON-MCH-02: the rotor drops behind the field */
    function showSecond(s, d, e, ride) {
      var field = ride ? 0 : d.field, rotor = field - d.lag, calm = 1 - e, share = clamp(d.current / 3, 0, 1), D = dials;
      spin.rotation.x = fanSpin.rotation.x = rotor * RAD; fieldSpin.rotation.x = field * RAD; rotorMark.rotation.x = rotor * RAD; G.poles.rotation.x = field * RAD;
      guide.position.x = ride ? -1.36 : -2.14; G.poles.scale.set(1, ride ? 1.2 : 1, ride ? 1.2 : 1); G.poles.visible = e < 0.02; setWedge(d.lag);
      bars.forEach(function (b, i) {
        var k = -Math.cos((i * 30 - d.lag) * d.poles / 2 * RAD), level = share * Math.abs(k) * calm; b.level = level; // angle from the N pole centre
        b.material.emissiveIntensity = BAR_GLOW * level;
        b.flow.visible = level > 0.06; b.flow.scale.set(k > 0 ? 1 : -1, 1, 0.45 + 0.75 * level); b.push.visible = false;
      });
      say('', [['b', s.load === 0 ? 'Ideal limit: no slip, so no lag' : s.phase === 0 ? 'Lined up. Press Play or Step on' : 'Painted bar is ' + angleWords(d.lag, '\u00b0') + ' behind'],
        ['span', ride ? 'Riding the field: it looks parked.' + (small ? '' : ' Fixed parts hidden.') : 'Standing on the floor: both turn forward.'],
        ['i', e > 0.02 ? (small ? 'Exploded for viewing only.' : 'Exploded for viewing. A real motor runs only when assembled.') : small ? 'Teal field, orange bar, gold lag.' : 'Teal: field. Orange: painted bar. Gold: lag.']]);
      // The inset always keeps the real angles, so the shaft is seen turning forward in both views.
      D.field.setAttribute('transform', 'rotate(' + (d.field % 360).toFixed(3) + ')'); D.bar.setAttribute('transform', 'rotate(' + ((d.field - d.lag) % 360).toFixed(3) + ')');
      D.turn.style.display = d.speed > 0 ? '' : 'none'; put(D.speed, speedWords(d.speed));
      var lever = -52 + clamp(s.load, 0, 300) / 300 * 104; D.lever.setAttribute('transform', 'rotate(' + lever.toFixed(2) + ')');
      D.used.setAttribute('d', s.load ? D.rim(-52, lever) : ''); D.used.setAttribute('stroke', s.load > 100 ? '#d8432f' : '#2f9a5c'); put(D.load, 'Load ' + s.load + '%');
      placeTagNext = true;
    }
    var placeTagNext = false;

    function update(s, d, view, dt) {
      if (!live || lost || !s || !d) return;
      view = view || {}; dt = clamp(Number(dt) || 0, 0, 0.1);
      var wanted = styleOf(view); if (style !== wanted) { setTheme(wanted); dirty = true; }
      if (dirtySize || W < 2 || H < 2) { resize(); if (W < 2 || H < 2) { dirtySize = true; return; } }
      var jump = !!view.reduced || !began, lab = view.labels !== false, ride = !first && s.view === 'ride';
      controls.enableDamping = !view.reduced;

      /* Turn view 30 degrees comes from the lesson store. More angle carries the near side to the right */
      var asked = Number(s.angle) || 0;
      if (!began) { turn = asked; framed = false; reframe(smooth(now.explode)); }
      else if (asked !== turn) { if (!homeNext) turnLeft += wrap(asked - turn); turn = asked; }
      if (turnLeft) {
        var part = jump || Math.abs(turnLeft) < 0.05 ? turnLeft : turnLeft * (1 - Math.exp(-dt * 9)); turnLeft -= part;
        camera.position.sub(controls.target).applyAxisAngle(AXIS, -part * RAD).add(controls.target); dirty = true;
      }

      var moved = towards('explode', view.exploded && !ride ? 1 : 0, 0.9, dt, jump);
      if (towards('peel', first ? d.layer : 0, 0.5, dt, jump)) dirty = true;
      if (towards('open', !first && view.cutaway ? 1 : 0, 0.8, dt, jump)) dirty = true;
      if (moved) reframe(smooth(now.explode));
      if (homeNext) {
        homeNext = false; turnLeft = 0; var from = camera.position.clone(), fromTarget = controls.target.clone(); reframe(smooth(now.explode), true);
        glide = jump ? null : { began: performance.now(), dir: from.clone().sub(fromTarget).normalize(), len: from.distanceTo(fromTarget), target: fromTarget };
      }
      var e = smooth(now.explode), housing = first ? smooth(clamp(now.peel, 0, 1)) : 0, open = smooth(first ? clamp(now.peel - 1, 0, 1) : now.open), off = first ? smooth(clamp(now.peel - 2, 0, 1)) : 0;
      arrange(e, housing, open, off, ride, first ? d.layer : 0);
      mode.layer = first ? d.layer : 0; mode.open = open; mode.explode = e; mode.ride = ride; mode.piece = first ? s.piece : '';
      useStator(first ? 2 : d.poles); usePoles(d.poles);
      if (first) showFirst(s, d, e); else showSecond(s, d, e, ride);
      began = true;

      if (glide) { // ease home in 0.6 s of real time, however slow the frames are, and give way as soon as the user takes hold
        var gone = clamp((performance.now() - glide.began) / 600, 0, 1), g = smooth(gone), home = homeward(), way = glide.dir.clone().lerp(home, g); if (way.lengthSq() < 0.01) way.copy(home);
        controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(way.normalize(), glide.len + (fitDist - glide.len) * g); turnLeft = 0; /* home already allows for the turn */ dirty = true; if (gone >= 1) glide = null;
      }
      controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > 2.6) { tmp.copy(controls.target).sub(fitTarget).multiplyScalar(2.6 / pan - 1); controls.target.add(tmp); camera.position.add(tmp); dirty = true; }
      // Everything drawn from the lesson. A paused, untouched picture keeps its last frame.
      var sig = [spin.rotation.x, fieldSpin.rotation.x, lab, ride, noteText].concat(first ? [s.tesla, s.amps, d.force, d.way, d.layer, s.piece, d.shown] : [d.lag, d.current, d.poles, d.speed, s.load, d.field]).join('|');
      if (sig !== signature) { signature = sig; dirty = true; }
      if (!dirty) return; dirty = false;
      renderer.render(scene, camera); placeTag(lab && placeTagNext); layout(lab); // the tag first, so the bar pointer can keep out from under it
    }

    function dispose() {
      if (!live) return; live = false;
      if (watcher) watcher.disconnect(); if (dialWatcher) dialWatcher.disconnect(); window.removeEventListener('resize', onSize); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('wheel', onWheel); el.removeEventListener('webglcontextlost', onLost); el.removeEventListener('webglcontextrestored', onBack);
      controls.removeEventListener('change', onChange); controls.dispose();
      scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); all.forEach(function (m) { m.dispose(); });
      Object.keys(tx).forEach(function (k) { tx[k].dispose(); }); Object.keys(envs).forEach(function (k) { envs[k].dispose(); });
      key.shadow.dispose(); renderer.dispose(); [css, stage].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    }

    try { build(); buildBars(); buildSigns(); buildPanels(); buildLabels(); } catch (error) { dispose(); throw error; } // the lab reports it and shows its drawn view
    watcher = window.ResizeObserver ? new ResizeObserver(onSize) : null; if (watcher) watcher.observe(host); window.addEventListener('resize', onSize);
    if (dials && window.ResizeObserver) { dialWatcher = new ResizeObserver(onDials); dials.boxes.forEach(function (n) { dialWatcher.observe(n, { box: 'border-box' }); }); }
    controls.addEventListener('change', onChange); el.addEventListener('pointerdown', onDown); el.addEventListener('wheel', onWheel, { passive: true }); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);
    return { update: update, reset: function () { homeNext = true; held = -1; dirty = true; }, dispose: dispose };
  };
})();
