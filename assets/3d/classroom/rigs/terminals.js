/* LESSON-MCH-04 and LESSON-AC-09 Studio v1. Six-terminal connection rigs, original procedural geometry on local Three.js r188.
   window.createTerminals(host, id) -> { update(s, d, view, dt), reset(), dispose(), tap(x, y, w, h, s, d) }, or null when 3D is not available.
   s is the lesson store, d is spec.model(s), view = { style: 1|2|3, labels, exploded, cutaway, reduced }, dt is seconds.
   tap takes CSS pixels measured from the top left of the picture, with the picture size, and returns the same patch as the lesson's own tap:
   it fits or removes one link and always isolates the simulated supply. {} means nothing was hit.
   Every reading comes from s and d. The rig works nothing out for itself except positions and words.
   MCH-04: +X is the shaft end, the terminal box faces +Z. AC-09: the block lies flat, supply at the back, elements at the front.
   Two Whiteboard points open other equipment, chosen by lesson state through d, with no link to tap:
   AC-09 d.windings shows the star supply windings, correct beside winding 3 as it is now. MCH-04 d.starter shows a star-delta starter with the links out.
   Illustrative teaching model, not to scale and not a wiring procedure. The geometry kit and studio lights are shared in style with rigs/cage.js. */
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
      css: 'tm-dark tm-sjg', // light pool on the floor, warm kick, backlight, then the wall curving into the floor
      back: 'radial-gradient(115% 105% at 50% 46%,transparent 48%,rgba(0,20,22,.82) 100%),radial-gradient(48% 15% at 50% 82%,rgba(118,190,184,.34) 0,rgba(60,140,138,.16) 52%,transparent 100%),radial-gradient(34% 30% at 88% 30%,rgba(213,182,118,.13) 0,transparent 100%),radial-gradient(56% 58% at 50% 40%,rgba(38,142,142,.72) 0,rgba(8,104,107,.5) 42%,transparent 100%),linear-gradient(#002e31 0,#004c50 46%,#004549 62%,#002a2d 72%,#003f42 86%,#00292c 100%)',
      env: 0.86, exposure: 1.08,
      key: ['#fff5e6', 3, [-5.5, 7.5, 5.5]], fill: ['#d3e6e4', 0.55, [5, 2, 9]], rim: ['#d5b676', 2, [6, 3.4, -8]],
      floor: 0.6, blob: 0.95, under: 0.85, field: '#4fd6d0', push: '#ffab4a', flow: '#fff3d6', wedge: '#ffcf5a',
      parts: DARK_PARTS
    },
    2: { // Light Studio
      css: 'tm-light', back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      env: 0.95, exposure: 1.02,
      key: ['#fff3e4', 2.5, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.9, [6, 2, 8]], rim: ['#e2ebf7', 1.2, [5, 5, -8]],
      floor: 0.26, blob: 0.6, under: 0.55, field: '#00788a', push: '#c24a00', flow: '#3a1602', wedge: '#d99000', parts: { cast: { color: '#a3a8ad' } }
    },
    3: { // Graphite and Copper
      css: 'tm-dark', back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      env: 0.8, exposure: 1.05,
      key: ['#fff3e4', 2.7, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.55, [6, 2, 8]], rim: ['#e2ebf7', 2.4, [5, 5, -8]],
      floor: 0.5, blob: 0.92, under: 0.82, field: '#35d6dc', push: '#ffa550', flow: '#fff3d6', wedge: '#ffc34a', parts: DARK_PARTS
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : view.light ? 2 : 3; }

  /* ---------- the six terminals. Both lessons use the same layout: U1 V1 W1 over W2 U2 V2 ---------- */
  var PITCH = 0.9, ROW = 0.45, PAD = 0.05, BAR = 0.055;
  var STUDS = ['U1', 'V1', 'W1', 'W2', 'U2', 'V2'].map(function (n, i) { return { name: n, x: (i % 3 - 1) * PITCH, y: i < 3 ? ROW : -ROW }; });
  // Position pairs in each lesson's own order, with the lesson's own state keys.
  var LESSONS = {
    'mch-04': {
      links: [[0, 3], [1, 4], [2, 5], [3, 4], [4, 5]], bit: [1, 2, 4, 8, 16],
      fitted: function (s, n) { return (Number(s.bits) & this.bit[n]) !== 0; },
      chosen: function (s, n) { return Number(s.pos) === this.bit[n]; },
      patch: function (s, n) { return { bits: String(Number(s.bits) ^ this.bit[n]), pos: String(this.bit[n]), run: 'off' }; }
    },
    'ac-09': {
      links: [[3, 4], [4, 5], [0, 3], [1, 4], [2, 5]],
      fitted: function (s, n) { return s.links[n] === '1'; },
      chosen: function (s, n) { return s.slot === String(n); },
      patch: function (s, n) { var next = s.links.split(''); next[n] = next[n] === '1' ? '0' : '1'; return { links: next.join(''), slot: String(n), live: 'off' }; }
    }
  };
  var LEAD = { R: ['Red', '#c0261f'], W: ['White', '#f1f3f4'], B: ['Blue', '#2147b0'] }, KEYS = ['R', 'W', 'B'], ROOT3 = Math.sqrt(3);
  var CUT = [52, 143], CORECUT = [57, 138], FLOOR = -1.75;
  function volts(v) { return Math.round(v) + ' V'; }
  function amps(v) { return v.toFixed(1) + ' A'; }
  function each(list, show) { var t = list.map(show); return t[0] === t[1] && t[1] === t[2] ? t[0] + ' each' : t.join(', '); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  // Points along a path with rounded corners.
  function bend(pts, r) {
    var out = [pts[0]], i, k;
    for (i = 1; i < pts.length - 1; i++) {
      var A = pts[i - 1], P = pts[i], B = pts[i + 1], a = [0, 1, 2].map(function (n) { return A[n] - P[n]; }), b = [0, 1, 2].map(function (n) { return B[n] - P[n]; });
      var la = Math.hypot(a[0], a[1], a[2]), lb = Math.hypot(b[0], b[1], b[2]), g = Math.min(r, la * 0.48, lb * 0.48);
      if (la < 1e-6 || lb < 1e-6) continue;
      for (k = 0; k <= 6; k++) { var t = k / 6, u = (1 - t) * (1 - t), v = t * t; out.push([0, 1, 2].map(function (n) { return P[n] + a[n] / la * g * u + b[n] / lb * g * v; })); }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  function facing(g) { g.rotateX(Math.PI / 2); return g; } // +Y becomes +Z
  function move(g, x, y, z) { g.translate(x, y, z); return g; }
  // Flat strip with round ends and two holes, lying along X, thickness on Z.
  function strip(length, half, hole, thick, bevel) {
    var s = new T.Shape(), e = length / 2; s.moveTo(-e, -half); s.lineTo(e, -half); s.absarc(e, 0, half, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-e, half); s.absarc(-e, 0, half, Math.PI / 2, Math.PI * 1.5, false);
    [-e, e].forEach(function (x) { var h = new T.Path(); h.absarc(x, 0, hole, 0, TAU, true); s.holes.push(h); });
    var g = new T.ExtrudeGeometry(s, { depth: thick - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 18 });
    g.translate(0, 0, bevel - thick / 2); return T.BufferGeometryUtils.toCreasedNormals(g, 0.6);
  }
  function outline(length, half, line) { // stadium ring, for the chosen link only
    var s = new T.Shape(), h = new T.Path(), e = length / 2, i = half - line;
    s.moveTo(-e, -half); s.lineTo(e, -half); s.absarc(e, 0, half, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-e, half); s.absarc(-e, 0, half, Math.PI / 2, Math.PI * 1.5, false);
    h.moveTo(-e, -i); h.absarc(-e, 0, i, Math.PI * 1.5, Math.PI / 2, true); h.lineTo(e, i); h.absarc(e, 0, i, Math.PI / 2, -Math.PI / 2, true); h.lineTo(-e, -i); s.holes.push(h);
    return new T.ShapeGeometry(s, 18);
  }

  window.createTerminals = function (host, id) {
    var L = LESSONS[id]; if (!T || !host || !L) return null;
    var motor = id === 'mch-04', lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* stage and overlay */
    var css = document.createElement('style'), CARD = ':is(.tm-lab,.tm-tag,.tm-card)';
    css.textContent = '.tm-stage{position:absolute;inset:0;overflow:hidden;font:500 12.5px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif}.tm-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}' +
      '.tm-lab,.tm-tag,.tm-num{position:absolute;left:0;top:0;white-space:nowrap;will-change:transform}.tm-lab{padding:3px 8px;border-radius:5px;font-weight:600;font-size:12px}' +
      '.tm-tag{padding:1px 5px;border-radius:4px;font-weight:700;font-size:12px;line-height:1.25;text-align:center}.tm-tag i{display:block;font-style:normal}' +
      '.tm-num{box-sizing:border-box;width:22px;height:22px;border-radius:50%;text-align:center;font-weight:700;font-size:12px;line-height:18px;border:2px solid #14232b;background:#fff;color:#14232b}.tm-num.tm-on{background:#14232b;color:#fff;border-color:#fff}.tm-num.tm-pick{box-shadow:0 0 0 3px #f2b632}' +
      '.tm-card{position:absolute;box-sizing:border-box;border-radius:7px;padding:6px 10px}.tm-card b{display:block;font-weight:700}.tm-card span{display:block}' +
      '.tm-plate{left:8px;top:8px;max-width:calc(100% - 90px)}.tm-plate b{font-size:15px}.tm-plate small{display:block;font-size:11px;opacity:.88}.tm-dial{right:8px;top:8px;padding:3px 5px;text-align:center;font-size:11px;line-height:1.2;font-weight:600}.tm-dial svg{display:block;margin:0 auto}' +
      '.tm-note{left:50%;bottom:8px;transform:translateX(-50%);width:max-content;max-width:calc(100% - 16px);text-align:center}.tm-note b{font-size:15px}' +
      '.tm-panel{display:flex;gap:10px;align-items:center}.tm-wide .tm-panel{right:8px;top:8px;bottom:8px;width:32%;flex-direction:column;justify-content:center}.tm-small .tm-panel{left:6px;right:6px;bottom:6px;padding:4px 8px}.tm-panel svg{flex:none;display:block}.tm-panel h5{margin:0;font-size:13.5px;font-weight:700}.tm-small .tm-panel h5{display:none}.tm-panel p{margin:0;line-height:1.4}.tm-wide .tm-panel p{width:100%;font-size:13.5px}' +
      '.tm-small .tm-lab{font-size:11px;padding:2px 6px}.tm-small .tm-tag{font-size:11px;padding:0 3px}.tm-small .tm-card{font-size:11.5px;line-height:1.3}.tm-small .tm-plate{left:6px;top:6px;padding:4px 8px}.tm-small .tm-plate b{font-size:13px}.tm-small .tm-plate small{display:none}.tm-small .tm-dial{right:6px;top:6px;padding:2px 4px}.tm-small .tm-note{bottom:5px;padding:4px 8px}.tm-small .tm-note b{font-size:13px}' +
      '.tm-dark{color:#f1e9e2;--p0:#ff7d74;--p1:#ffffff;--p2:#8eb0ff;--v:#cdb4ff;--a:#ffb072;--good:#93e2b4;--bad:#ffb4a4;--face:#0c1013}.tm-light{color:#1b2126;--p0:#a81f26;--p1:#5d6e77;--p2:#24418f;--v:#5a3a9c;--a:#a13f08;--good:#1c6b3c;--bad:#9c1f0c;--face:#fff}' +
      '.tm-dark ' + CARD + '{background:rgba(14,18,22,.9);box-shadow:inset 0 0 0 1px rgba(214,140,88,.42)}.tm-light ' + CARD + '{background:rgba(255,255,255,.94);box-shadow:inset 0 0 0 1px rgba(30,40,48,.24)}.tm-sjg{color:#f5f4f0}.tm-sjg ' + CARD + '{background:rgba(28,28,28,.92);box-shadow:inset 0 0 0 1px rgba(213,182,118,.6)}' +
      '.tm-dark .tm-lines{color:#d99a6c}.tm-light .tm-lines{color:#3a444c}.tm-sjg .tm-lines{color:#d5b676}.tm-good{color:var(--good)}.tm-bad{color:var(--bad)}.tm-v{color:var(--v)}.tm-a{color:var(--a)}';
    function div(name, parent, tag) { var o = document.createElement(tag || 'div'); if (name) o.className = name; parent.appendChild(o); return o; }
    function put(node, text) { if (node.textContent !== text) node.textContent = text; }
    function named(node, name) { if (node.className !== name) node.className = name; }
    var stage = document.createElement('div'); stage.className = 'tm-stage'; host.appendChild(css); host.appendChild(stage);
    var el = renderer.domElement; stage.appendChild(el); el.setAttribute('role', 'img');
    el.setAttribute('aria-label', motor ? 'Interactive 3D motor with an open six-terminal box' : 'Interactive 3D terminal block with three heating elements');
    var layer = div('', stage); layer.setAttribute('aria-hidden', 'true'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    var NS = 'http://www.w3.org/2000/svg';
    function shape(tag, attrs, parent) { var o = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { o.setAttribute(k, attrs[k]); }); parent.appendChild(o); return o; }
    var svg = shape('svg', { 'class': 'tm-lines' }, layer); svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible';

    /* renderer, camera */
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 90), probe = new T.PerspectiveCamera(27, 1, 0.5, 90), AXIS = new T.Vector3(0, 1, 0);
    var HOME = (motor ? new T.Vector3(0.5, 0.36, 1) : new T.Vector3(0.22, 0.98, 1)).normalize();
    var controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.2; controls.maxPolarAngle = 1.5;
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* materials */
    var tx = textures(), all = [];
    function mat(o, physical) { if (o.vertexColors === undefined) o.vertexColors = true; var m = physical ? new T.MeshPhysicalMaterial(o) : new T.MeshStandardMaterial(o); all.push(m); return m; }
    function basic(o) { o.toneMapped = false; var m = new T.MeshBasicMaterial(o); all.push(m); return m; }
    function copper(extra) { return mat(Object.assign({ color: '#c9713f', metalness: 1, roughness: 0.2, clearcoat: 0.85, clearcoatRoughness: 0.12 }, extra), true); }
    var M = {
      cast: mat({ color: '#8b9196', metalness: 0.86, roughness: 0.46, bumpMap: tx.cast, bumpScale: 0.55 }),
      cut: mat({ color: '#d3d6d8', metalness: 0.9, roughness: 0.3, bumpMap: tx.cast, bumpScale: 0.2 }),
      steel: mat({ color: '#d6d9dc', metalness: 1, roughness: 0.27, bumpMap: tx.turned, bumpScale: 0.35 }),
      brass: mat({ color: '#d9b266', metalness: 1, roughness: 0.24 }),
      core: mat({ color: '#aeb4ba', metalness: 0.82, roughness: 0.42, map: tx.plates }),
      tin: mat({ color: '#e3e6e8', metalness: 1, roughness: 0.22 }),
      dark: mat({ color: '#2b3034', metalness: 0.15, roughness: 0.55, bumpMap: tx.cast, bumpScale: 0.15 }),
      deck: mat({ color: '#262b30', metalness: 0.05, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, transparent: true }, true),
      inside: mat({ color: '#c3c8cb', metalness: 0.35, roughness: 0.5 }),
      ceramic: mat({ color: '#ece7db', metalness: 0, roughness: 0.62 }),
      link: copper(), wrong: copper({ color: '#cf4a34', emissive: '#d01c10', emissiveIntensity: 0.6 }), mark: mat({ color: '#d02418', metalness: 0.1, roughness: 0.4, emissive: '#d02418', emissiveIntensity: 0.25 }),
      pick: basic({ color: '#35d6dc', side: T.DoubleSide }), turn: basic({ color: '#35d6dc', side: T.DoubleSide }), gap: basic({ color: '#a79f8a' }), flow: basic({ color: '#fff3d6' }),
      blob: basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false }), floor: new T.ShadowMaterial({ opacity: 0.4, depthWrite: false })
    };
    all.push(M.floor);
    var LEADS = {}; KEYS.forEach(function (k) { LEADS[k] = mat({ color: LEAD[k][1], metalness: 0, roughness: 0.36, clearcoat: 0.4, emissive: LEAD[k][1], emissiveIntensity: 0 }, true); });

    var G = {}; function group(name, parent) { var g = new T.Group(); g.name = name; (parent || scene).add(g); G[name] = g; return g; }
    function add(parent, list, material, cast) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : tint(list), material); m.castShadow = cast !== false; m.receiveShadow = true; parent.add(m); return m; }
    function sign(parent, list, material) { var m = add(parent, list, material, false); m.receiveShadow = false; return m; }

    /* ---------- board: studs, copper links, printed names. Local X and Y lie on the board and Z points out at the reader ---------- */
    var links = [], tops = [], spacers = [], board = null, decals = [];
    function buildBoard(parent, deckParent, deep) {
      board = group('board', parent); var deckHome = deckParent || board;
      var deck = add(deckHome, [move(box(2.62, 1.72, deep, 0.045, 3), 0, 0, -deep / 2)].concat(STUDS.map(function (p) { return move(facing(cyl(0.225, 0.2, PAD, 32)), p.x, p.y, PAD / 2); })), M.deck); deck.name = 'deck';
      var fixed = [];
      STUDS.forEach(function (p, i) {
        fixed.push(move(facing(cyl(0.062, 0.058, 0.44, 24)), p.x, p.y, 0.25), move(facing(cyl(0.086, 0.086, 0.12, 24)), p.x, p.y, PAD + 0.06));
        for (var k = 0; k < 6; k++) fixed.push(move(new T.TorusGeometry(0.061, 0.006, 6, 24), p.x, p.y, 0.3 + k * 0.027)); // thread
        var nut = add(board, [tint(facing(cyl(0.165, 0.165, 0.022, 28)), '#e8dcc2'), move(flat(facing(cyl(0.125, 0.125, 0.1, 6))), 0, 0, 0.06)], M.brass); nut.position.set(p.x, p.y, 0); tops.push(nut);
        if (i < 3) { var sp = add(board, move(facing(cyl(0.14, 0.14, BAR, 28)), 0, 0, BAR / 2), M.brass); sp.position.set(p.x, p.y, PAD); spacers.push(sp); }
        var t = tex(canvas(128, 80, function (c, w, h) { c.font = '700 68px "Helvetica Neue",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(p.name, w / 2, h / 2 + 4); }), true); decals.push(t);
        var name = new T.Mesh(new T.PlaneGeometry(0.4, 0.25), basic({ map: t, transparent: true, depthWrite: false })); name.position.set(p.x + 0.31, p.y + (i < 3 ? 0.19 : -0.23), 0.006); name.renderOrder = 2; deckHome.add(name);
      });
      add(board, fixed, M.brass);
      var bar = strip(PITCH, 0.13, 0.092, BAR, 0.01), ring = outline(PITCH, 0.185, 0.035);
      L.links.forEach(function (e, n) {
        var a = STUDS[e[0]], b = STUDS[e[1]], across = a.y === b.y, g = new T.Group(); g.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0); g.rotation.z = across ? 0 : Math.PI / 2; g.name = 'position' + n; board.add(g);
        var metal = add(g, bar.clone(), M.link), halo = sign(g, ring.clone(), M.pick); metal.name = 'link' + n;
        // Two short dashes with a clear break. An open position never shows a bridge.
        var dashes = sign(g, [-0.2, 0.2].map(function (x) { return move(box(0.09, 0.05, 0.012, 0.004), x, 0, 0.008); }), M.gap);
        links.push({ group: g, metal: metal, halo: halo, dashes: dashes, ends: e, across: across, t: 0, z: 0 });
      });
      bar.dispose(); ring.dispose();
    }
    function setLinks(s, bad, dt, jump) {
      var on = L.links.map(function (e, n) { return L.fitted(s, n); }), high = [0, 0, 0, 0, 0, 0], busy = false;
      // Straight links go on first, then the two star links stack over them.
      links.map(function (l, n) { return n; }).sort(function (a, b) { return links[a].across - links[b].across || a - b; }).forEach(function (n) {
        var l = links[n], level = Math.max(high[l.ends[0]], high[l.ends[1]]);
        if (on[n]) { high[l.ends[0]] = high[l.ends[1]] = level + 1; l.z = PAD + BAR * (level + 0.5); }
        var goal = on[n] ? 1 : 0; if (l.t !== goal) { l.t = jump ? goal : goal ? Math.min(1, l.t + dt / 0.35) : Math.max(0, l.t - dt / 0.35); busy = true; }
        var chosen = !special && L.chosen(s, n);
        l.metal.visible = l.t > 0; l.metal.position.z = l.z + (1 - smooth(l.t)) * 0.7; l.metal.material = bad && on[n] ? M.wrong : M.link;
        l.halo.visible = chosen && on[n]; l.halo.position.z = l.z + BAR / 2 + 0.004; l.dashes.visible = !on[n]; l.dashes.material = chosen ? M.pick : M.gap; l.dashes.scale.set(1, chosen ? 2 : 1, 1);
      });
      tops.forEach(function (o, i) { o.position.z = PAD + BAR * Math.max(i < 3 ? 1 : 0, high[i]) + (i < 3 ? 0.035 : 0); }); // supply lugs sit over the top row
      spacers.forEach(function (o, i) { o.visible = !high[i]; });
      return busy;
    }
    function lugs(parent) { add(parent, STUDS.slice(0, 3).reduce(function (list, p) { return list.concat(move(facing(cyl(0.15, 0.15, 0.03, 28)), p.x, p.y, PAD + BAR + 0.018), move(cyl(0.062, 0.062, 0.16, 20), p.x, p.y + 0.2, PAD + BAR + 0.04)); }, []), M.tin); }

    /* ---------- MCH-04: motor with its box open ---------- */
    var leads = {}, WIND = [], spin = null, arrow = null, tails = null, CORE = 0.62;
    function outside(r) { return [r[1], r[0] + 360]; }
    function inside(a, r) { return ((a - r[0]) % 360 + 360) % 360 < r[1] - r[0]; }
    function buildMotor() {
      ['ground', 'frame', 'frameCover', 'stator', 'statorCover', 'nde', 'de', 'deCover', 'fan', 'cowl', 'rotor', 'box'].forEach(function (n) { group(n); });
      function piece(profile, solid, lid, step) { // one turned part, split where the cutaway lifts off
        var keep = outside(CUT), n = Math.round((keep[1] - keep[0]) / (step || 4)), m = Math.round((CUT[1] - CUT[0]) / (step || 4));
        add(solid, sweep(profile, keep[0], keep[1], n, 'skin'), M.cast); add(solid, sweep(profile, keep[0], keep[1], n, 'caps'), M.cut); add(lid, sweep(profile, CUT[0], CUT[1], m, 'all'), M.cast);
      }
      piece(rect(-1.45, 1.35, 1.2, 1.32, 0.02), G.frame, G.frameCover);
      [-1.39, 1.29].forEach(function (x) { piece(rect(x - 0.06, x + 0.06, 1.21, 1.42, 0.02), G.frame, G.frameCover); });
      var fins = [], lids = []; for (var a = 3; a < 360; a += 8) { if ((a > 141 && a < 219) || (a > 228 && a < 312) || Math.abs(a - CUT[0]) < 3 || Math.abs(a - CUT[1]) < 3) continue; (inside(a, CUT) ? lids : fins).push(place(box(2.5, 0.17, 0.045, 0.018), -0.05, 1.38, a)); }
      add(G.frame, fins, M.cast); add(G.frameCover, lids, M.cast);
      piece([[1.35, 1.2], [1.35, 1.42], [1.45, 1.42], [1.5, 1.34], [1.6, 0.62], [1.72, 0.55], [1.72, 0.25], [1.42, 0.25], [1.42, 0.58], [1.42, 1.2]], G.de, G.deCover);
      var steel = [], ears = []; [22, 67, 112, 157, 202, 247, 292, 337].forEach(function (e) { var b = alongX(bolt(0.055)); b.rotateY(Math.PI); var p = polar(1.45, 1.33, e); (inside(e, CUT) ? ears : steel).push(move(b, p[0], p[1], p[2])); }); add(G.de, steel, M.steel); add(G.deCover, ears, M.steel);
      add(G.nde, [lathe([[-1.45, 1.2], [-1.45, 1.42], [-1.54, 1.42], [-1.58, 1.32], [-1.64, 0.4], [-1.64, 0.25], [-1.48, 0.25], [-1.48, 1.2]], 96)], M.cast);
      var fan = [lathe(rect(-1.86, -1.72, 0.18, 0.34, 0.02), 48), lathe(rect(-1.76, -1.73, 0.3, 0.95, 0.008), 64)]; for (a = 0; a < 9; a++) fan.push(place(box(0.2, 0.66, 0.04, 0.012), -1.84, 0.68, a * 40));
      var fanSpin = new T.Group(); G.fan.add(fanSpin); add(fanSpin, fan, M.cast);
      var cowl = [lathe([[-1.56, 1.36], [-1.56, 1.4], [-2.04, 1.4], [-2.14, 1.3], [-2.14, 1.15], [-2.11, 1.15], [-2.11, 1.28], [-2.02, 1.36]], 96)]; [0.25, 0.47, 0.69, 0.91, 1.13].forEach(function (r) { cowl.push(lathe(rect(-2.135, -2.115, r - 0.018, r + 0.018), 64)); }); for (a = 0; a < 8; a++) cowl.push(place(box(0.02, 1.0, 0.04, 0.006), -2.125, 0.68, a * 45)); add(G.cowl, cowl, M.cast);

      /* feet, base plate and the neck behind the box */
      var feet = [move(box(2.9, 0.13, 2.7, 0.04, 3), -0.05, FLOOR + 0.065, 0), move(box(1.7, 1.36, 0.4, 0.05, 3), -0.1, 0, 1.24)], nuts = [];
      [-0.95, 0.85].forEach(function (x) { [-1, 1].forEach(function (z) { feet.push(move(box(0.42, 0.62, 0.32, 0.05, 3), x, -1.32, z * 0.7), move(box(0.5, 0.13, 0.66, 0.04, 3), x, FLOOR + 0.19, z * 0.95)); nuts.push(move(bolt(0.075), x, FLOOR + 0.255, z * 1.12)); }); });
      add(G.frame, feet, M.cast); add(G.frame, nuts, M.steel);
      var eye = new T.TorusGeometry(0.1, 0.03, 12, 32); add(G.frameCover, [move(eye, 0.8, 1.52, 0), move(cyl(0.11, 0.09, 0.12, 24), 0.8, 1.38, 0)], M.steel);

      /* laminated core, three sets of coils */
      var keep = outside(CORECUT); [[keep, G.stator], [CORECUT, G.statorCover]].forEach(function (e) {
        var n = Math.round((e[0][1] - e[0][0]) / 3), list = [sweep(rect(-CORE, CORE, 0.98, 1.19, 0.008), e[0][0], e[0][1], n, 'all', true)];
        for (var q = 0; q < 24; q++) { var at = q * 15 + 7.5, u = at < e[0][0] ? at + 360 : at; if (u - 4 > e[0][0] && u + 4 < e[0][1]) list.push(sweep(rect(-CORE, CORE, 0.81, 0.985), u - 3.6, u + 3.6, 2, 'all', true)); }
        add(e[1], list, M.core);
      });
      ['#c9713f', '#d58a4e', '#b9602f'].forEach(function (colour, n) {
        var m = copper({ color: colour, emissive: '#ff6a1a', emissiveIntensity: 0 }), coils = []; WIND.push(m);
        for (var g = 0; g < 4; g++) for (var k = 0; k < 9; k++) {
          var u = k % 3, v = k / 3 | 0, c = 90 - n * 30 + g * 90, half = 37.5 + (u - 1) * 1.6, X = CORE + 0.16 + n * 0.13 + (u - 1) * 0.045, r = 0.87 + v * 0.045, R = 0.98 + v * 0.05, p = [], q;
          for (q = 0; q <= 10; q++) p.push(polar(X, q === 0 || q === 10 ? R - 0.05 : R, c - half + 2 * half * q / 10));
          p.push(polar(CORE + 0.04, r, c + half), polar(-CORE - 0.04, r, c + half));
          for (q = 10; q >= 0; q--) p.push(polar(-X, q === 0 || q === 10 ? R - 0.05 : R, c - half + 2 * half * q / 10));
          p.push(polar(-CORE - 0.04, r, c - half), polar(CORE + 0.04, r, c - half));
          coils.push(wire(p, 0.021, lite ? 5 : 6, true));
        }
        add(G.stator, coils, m, false).name = 'winding' + 'UVW'[n];
      });

      /* rotor. The red mark starts at the top */
      spin = group('spin', G.rotor);
      add(spin, [lathe([[-1.95, 0], [-1.95, 0.16], [-1.5, 0.18], [-1.45, 0.24], [1.45, 0.24], [1.62, 0.2], [2.46, 0.2], [2.5, 0.17], [2.5, 0]], 72)], M.steel);
      var iron = lathe(rect(-CORE, CORE, 0.24, 0.755, 0.006), 72); (function (uv, po) { for (var i = 0; i < uv.count; i++) uv.setY(i, po.getX(i)); })(iron.attributes.uv, iron.attributes.position); add(spin, iron, M.core);
      var bars = [lathe(rect(CORE, CORE + 0.12, 0.55, 0.77, 0.015), 72), lathe(rect(-CORE - 0.12, -CORE, 0.55, 0.77, 0.015), 72)]; for (a = 0; a < 20; a++) { var b0 = box(1.28, 0.05, 0.1, 0.012); b0.rotateY(0.1); bars.push(place(b0, 0, 0.752, a * 18)); } add(spin, bars, M.link);
      add(spin, [move(box(0.72, 0.03, 0.075, 0.01), 2.1, 0.2, 0), move(box(0.02, 0.19, 0.06, 0.006), 2.502, 0.1, 0)], M.mark).name = 'shaftMark'; G.fanSpin = fanSpin;
      // Drawn for the anticlockwise case. Mirrored top to bottom for clockwise, seen from the shaft end, so the near side always shows.
      arrow = group('arrow', G.rotor); var arc = []; for (a = 0; a <= 40; a++) arc.push(polar(2.2, 0.44, 40 + a * 6)); var tip = cyl(0.11, 0, 0.24, 24), way = new T.Vector3(0, Math.cos(280 * RAD), Math.sin(280 * RAD)), end = arc[40];
      tip.applyQuaternion(new T.Quaternion().setFromUnitVectors(AXIS, way)); move(tip, end[0], end[1] + way.y * 0.1, end[2] + way.z * 0.1); sign(arrow, [wire(arc, 0.033, 10, false), tip], M.turn);

      /* terminal box, cover off */
      var walls = [], X0 = -0.1, sh = new T.Shape(), hole = new T.Path(), W2 = 1.4, H2 = 1.05, w = 0.08;
      sh.moveTo(-W2, -H2); sh.lineTo(W2, -H2); sh.lineTo(W2, H2); sh.lineTo(-W2, H2); sh.closePath(); hole.moveTo(-W2 + w, -H2 + w); hole.lineTo(-W2 + w, H2 - w); hole.lineTo(W2 - w, H2 - w); hole.lineTo(W2 - w, -H2 + w); hole.closePath(); sh.holes.push(hole);
      var ring = new T.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }); walls.push(move(T.BufferGeometryUtils.toCreasedNormals(ring, 0.5), 0, 0, 1.45));
      [-1, 1].forEach(function (x) { [-1, 1].forEach(function (y) { walls.push(move(box(0.17, 0.17, 0.56, 0.03), x * 1.27, y * 0.92, 1.76)); }); });
      G.box.position.x = X0; add(G.box, walls, M.cast).name = 'boxWalls'; add(G.box, move(box(2.7, 2.0, 0.06, 0.01), 0, 0, 1.46), M.inside);
      add(G.box, [-1, 1].reduce(function (l, x) { return l.concat([-1, 1].map(function (y) { return move(flat(facing(cyl(0.045, 0.045, 0.02, 6))), x * 1.27, y * 0.92, 2.045); })); }, []), M.dark);
      buildBoard(G.box, null, 0.14); board.position.set(0, -0.1, 1.64); lugs(board);
      var GX = -0.95; // cable gland in the top wall
      add(G.box, [flat(move(cyl(0.24, 0.24, 0.1, 6), GX, 1.13, 1.84)), move(cyl(0.2, 0.17, 0.2, 28), GX, 1.26, 1.84)], M.brass);
      add(G.box, wire(bend([[GX, 1.3, 1.84], [GX, 1.62, 1.84], [-2.05, 1.62, 1.84]], 0.28), 0.145, 20, false), M.dark);
      KEYS.forEach(function (k, n) {
        var y = 0.95 - n * 0.09, z = 0.1 + n * 0.1, gx = GX + (n - 1) * 0.1;
        leads[k] = [0, 1, 2].map(function (c) { var x = STUDS[c].x; return add(board, wire(bend([[gx, 1.25, z], [gx, y, z], [x + 0.001, y, z], [x, ROW + 0.36, z], [x, ROW + 0.3, PAD + BAR + 0.04], [x, ROW + 0.2, PAD + BAR + 0.04]], 0.07), 0.046, 14, false), LEADS[k]); });
      });
      // Six winding tails between the board and the motor. They show when the box is drawn away.
      tails = group('tails', G.frame); add(tails, STUDS.map(function (p) { var x = X0 + p.x; return wire([[X0 + p.x * 0.6, p.y * 0.7, 0], [X0 + p.x * 0.7, p.y * 0.8, 0.3], [x, p.y - 0.1, 0.7], [x, p.y - 0.1, 1]], 0.035, 10, false); }), WIND[0]); tails.position.z = 1.4;
    }

    /* ---------- MCH-04, point 5: star-delta starter. Main feeds U1 V1 W1. Star bridges W2 U2 V2. Delta joins U1-W2, V1-U2, W1-V2 ---------- */
    var special = false, CON = [], FEED = [], extra = null;
    function sheet(text, w, h, colour) { // a printed name
      var t = tex(canvas(256, 64, function (c, cw, ch) { c.font = '700 50px "Helvetica Neue",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = colour; c.fillText(text, cw / 2, ch / 2 + 3); }), true); decals.push(t);
      return new T.Mesh(new T.PlaneGeometry(w, h), basic({ map: t, transparent: true, depthWrite: false }));
    }
    function buildStarter() {
      group('starter'); var p = group('starterPanel', G.starter), POLE = [-0.3, 0, 0.3], ROWS = [['MAIN', 0.98], ['STAR', 0], ['DELTA', -0.98]], TOP = 0.3, Z = 0.3; p.position.set(-3.2, -0.08, 1.5);
      add(p, [move(box(1.7, 3.16, 0.08, 0.04, 3), 0, 0, 0), move(box(1.7, 0.08, 0.5, 0.03), 0, 1.56, 0.22), move(box(1.7, 0.08, 0.5, 0.03), 0, -1.56, 0.22), move(box(1.9, 0.1, 0.9, 0.03), 0, -1.62, 0.1)], M.cast);
      add(p, move(box(1.58, 3.02, 0.02, 0.01), 0, 0, 0.05), M.inside);
      add(p, ROWS.map(function (r) { return move(box(1.3, 0.1, 0.05, 0.01), 0, r[1], 0.08); }), M.steel); // mounting rails
      ROWS.forEach(function (r) {
        var g = new T.Group(); g.position.y = r[1]; p.add(g);
        add(g, move(box(0.96, 0.6, 0.26, 0.03, 3), 0, 0, 0.2), M.dark);
        add(g, POLE.reduce(function (l, x) { return l.concat([-1, 1].map(function (y) { return move(facing(cyl(0.062, 0.062, 0.07, 20)), x, y * 0.22, Z + 0.04); })); }, []), M.brass);
        // The moving bars bridge the two rows of contacts only when they are pulled in.
        var bars = add(g, POLE.map(function (x) { return box(0.085, 0.5, 0.035, 0.01).translate(x, 0, 0); }), M.link), lamp = mat({ color: '#6a5a3a', metalness: 0, roughness: 0.3, emissive: '#ffb01c', emissiveIntensity: 0 });
        var name = sheet(r[0], 0.6, 0.15, '#14232b'); name.position.set(0, 0, Z + 0.21); name.renderOrder = 2;
        var hood = new T.Group(); g.add(hood); add(hood, move(box(0.72, 0.17, 0.05, 0.015), 0, 0, Z + 0.17), M.ceramic); hood.add(name); // moves with the bars
        add(g, move(new T.SphereGeometry(0.045, 18, 12), 0.43, 0, 0.345), lamp); CON.push({ group: g, bars: bars, hood: hood, lamp: lamp });
      });
      var yM = ROWS[0][1], yS = ROWS[1][1], yD = ROWS[2][1], z = Z + 0.03, dark = [], order = [[], [], []];
      POLE.forEach(function (x, i) {
        var l = -0.6 - i * 0.055, r = 0.6 + i * 0.055, f = 0.08 + i * 0.05, hi = 0.4 + i * 0.035;
        order[i].push(wire([[x, 1.52, 0.2], [x, yM + 0.36, z], [x, yM + 0.22, z]], 0.026, 10, false)); // supply into Main
        order[i].push(wire(bend([[x, yM - 0.22, z], [x, yM - hi, z], [r, yM - hi, f], [r, 1.52, f]], 0.05), 0.026, 10, false)); // Main out to U1 V1 W1
        order[i].push(wire(bend([[x, yM - 0.24, z], [x, yM - hi, z], [l, yM - hi, f], [l, yD + hi, f], [x, yD + hi, z], [x, yD + 0.22, z]], 0.05), 0.026, 10, false)); // and across to Delta
        dark.push(wire(bend([[x, yD - 0.22, z], [x, yD - hi, z], [r, yD - hi, f], [r, yS + hi, f], [x, yS + hi, z], [x, yS + 0.22, z]], 0.05), 0.026, 10, false), wire(bend([[r, yD - hi, f], [r, -1.52, f]], 0.05), 0.026, 10, false)); // Delta and Star to W2 U2 V2
      });
      FEED = order.map(function (l) { return add(p, l, M.dark); }); add(p, dark, M.dark);
      add(p, move(box(0.74, 0.07, 0.04, 0.01), 0, yS - 0.27, z + 0.03), M.link); // the star point
      /* two motor cables, and the second set of leads inside the terminal box */
      add(G.starter, [wire(bend([[-2.15, 1.62, 1.84], [-2.6, 1.62, 1.84], [-2.6, 1.46, 1.84]], 0.1), 0.145, 20, false), wire(bend([[-1.05, -1.1, 1.84], [-1.05, -1.42, 1.84], [-2.45, -1.42, 1.84]], 0.18), 0.145, 20, false)], M.dark);
      add(G.starter, flat(move(cyl(0.24, 0.24, 0.1, 6), -1.05, -1.13, 1.84)), M.brass);
      extra = new T.Group(); board.add(extra);
      add(extra, [0, 1, 2].map(function (c) { var x = STUDS[c].x, zz = 0.1 + c * 0.1, y = -0.9 + c * 0.03, gx = -0.95 + (c - 1) * 0.1; return wire(bend([[gx, -1.06, zz], [gx, y, zz], [x + 0.001, y, zz], [x, -ROW - 0.34, PAD + 0.04], [x, -ROW - 0.2, PAD + 0.04]], 0.04), 0.04, 12, false); }), M.dark);
      add(extra, STUDS.slice(3).reduce(function (l, q) { return l.concat(move(facing(cyl(0.15, 0.15, 0.03, 28)), q.x, q.y, PAD + 0.018), move(cyl(0.056, 0.056, 0.16, 20), q.x, q.y - 0.2, PAD + 0.04)); }, []), M.tin);
      G.starter.visible = extra.visible = false;
    }
    function showStarter(s, d) {
      [d.main, d.star, d.delta].forEach(function (on, i) { var c = CON[i]; c.bars.position.z = on ? 0.393 : 0.47; c.hood.position.z = on ? 0 : 0.077; c.lamp.emissiveIntensity = on ? 2.2 : 0; });
      FEED.forEach(function (m, i) { m.material = LEADS[s.order[i]]; });
    }

    /* ---------- AC-09, point 5: star supply windings as arrows, set out as on the board. Tip to tip is line voltage ---------- */
    var FANS = [], RADIUS = 0.86;
    function buildWindings() {
      group('wind'); var desk = group('desk', G.wind); desk.rotation.x = -Math.PI / 4; desk.position.set(0, 1.12, 0);
      add(desk, move(box(4.5, 2.36, 0.1, 0.05, 3), 0, 0, -0.05), M.deck.clone()); all.push(desk.children[0].material); desk.children[0].material.transparent = false;
      add(G.wind, [move(box(3.4, 0.09, 1.7, 0.03), 0, 0.045, 0), move(box(0.18, 1.0, 0.18, 0.03), -1.3, 0.55, -0.1), move(box(0.18, 1.0, 0.18, 0.03), 1.3, 0.55, -0.1)], M.cast);
      var side = basic({ color: '#a98be6' }), dim = basic({ color: '#ff8f6a' });
      [-1.13, 1.13].forEach(function (x, n) {
        var fan = { group: new T.Group(), arms: [], sides: [], tags: [] }; fan.group.position.set(x, -0.18, 0.12); desk.add(fan.group);
        KEYS.forEach(function (key) {
          var arm = new T.Group(), coil = [], q; fan.group.add(arm);
          for (q = 0; q <= 160; q++) { var a = q / 160 * TAU * 8; coil.push([0.092 * Math.cos(a), 0.17 + 0.4 * q / 160, 0.092 * Math.sin(a)]); }
          var tip = cyl(0.085, 0, 0.18, 24);
          add(arm, [move(cyl(0.035, 0.035, RADIUS - 0.17, 16), 0, (RADIUS - 0.17) / 2, 0), move(tip, 0, RADIUS - 0.09, 0)], LEADS[key]);
          add(arm, move(cyl(0.066, 0.066, 0.44, 20), 0, 0.37, 0), M.ceramic); add(arm, wire(coil, 0.02, 8, false), M.link);
          var mark = add(fan.group, new T.SphereGeometry(0.048, 18, 12), M.mark); // the marked start of the winding
          fan.arms.push({ group: arm, mark: mark });
        });
        for (var k = 0; k < 3; k++) { var line = sign(fan.group, cyl(0.013, 0.013, 1, 10), side); fan.sides.push(line); }
        add(fan.group, new T.SphereGeometry(0.075, 24, 16), M.brass); fan.normal = side; fan.low = dim; fan.now = n === 1; FANS.push(fan);
      });
      G.wind.visible = false;
    }
    var point = [new T.Vector3(), new T.Vector3(), new T.Vector3()], along = new T.Vector3(), swap = 1;
    function showWindings(s, d) {
      FANS.forEach(function (fan) {
        var k3 = fan.now ? swap : 1, moving = fan.now && Math.abs(k3) < 0.999;
        fan.arms.forEach(function (arm, k) {
          var a = d.rightLags[k] * RAD, size = k === 2 ? k3 : 1, sx = Math.sin(a), sy = Math.cos(a), at = k === 2 ? 0.37 + 0.27 * k3 : 0.64;
          // Swapping the ends takes the arrow back through nothing and out the other way. It never swings round.
          arm.group.rotation.z = -a + (size < 0 ? Math.PI : 0); arm.group.scale.y = Math.max(0.02, Math.abs(size));
          point[k].set(sx * RADIUS * size, sy * RADIUS * size, 0);
          var dir = size < 0 ? -1 : 1; arm.mark.position.set(sx * dir * at, sy * dir * at, 0.13);
        });
        fan.sides.forEach(function (line, k) {
          var a = point[k], b = point[(k + 1) % 3], len; along.copy(b).sub(a); len = Math.max(0.001, along.length()); line.position.copy(a).add(b).multiplyScalar(0.5); line.scale.y = len; line.quaternion.setFromUnitVectors(AXIS, along.divideScalar(len));
          var low = fan.now && !moving && d.supplyVolts[k] < s.volts - 1; line.material = low ? fan.low : fan.normal;
          if (fan.tags.length) {
            var t = fan.tags[3 + k]; if (t) { t.at.copy(line.position).multiplyScalar(1 + 0.2 / Math.max(0.2, line.position.length())); put(t.el, moving ? '-' : volts(d.supplyVolts[k])); named(t.el, 'tm-tag ' + (low ? 'tm-bad' : 'tm-v')); t.el.style.visibility = k === 0 && k3 < 0.999 ? 'hidden' : ''; } // the reversed arrow crosses this side, so its reading is in the panel only
            var e = fan.tags[k]; e.at.copy(point[k]).multiplyScalar(1 + 0.17 / Math.max(0.17, point[k].length()));
          }
        });
        put(fan.title.el, fan.now ? (d.reversed ? 'Winding 3 reversed' : 'Winding 3 correct') : 'Correct: ' + volts(s.volts) + ' each'); named(fan.title.el, 'tm-tag ' + (fan.now && d.reversed ? 'tm-bad' : 'tm-good'));
      });
      KEYS.forEach(function (k, i) { LEADS[k].emissiveIntensity = 0.45 * Math.abs(d.now[i]); }); // each phase glows as its wave peaks, either way
      put(panel.head, 'Line voltages now'); panel.svg.style.display = 'none';
      var names = ['L1 to L2: ', 'L2 to L3: ', 'L3 to L1: '], au = window.ECD && ECD.course && ECD.course.countries && ECD.course.countries.AU, still = Math.abs(swap) > 0.999;
      var rows = [[!still ? 'Supply isolated: ends changing' : d.reversed ? 'Two are phase voltage' : 'All three are equal', !still ? '' : d.reversed ? 'tm-bad' : 'tm-good']].concat(names.map(function (n, k) { return [n + (still ? volts(d.supplyVolts[k]) : '-'), d.supplyVolts[k] < s.volts - 1 ? 'tm-bad' : 'tm-v']; }));
      rows.push([(au ? 'On ' + au.siteLineVolts + ' V site: ' + d.supplyVolts.map(function (v) { return Math.round(v / s.volts * au.siteLineVolts); }).join(', ') + ' V. ' : '') + 'Load isolated.', '']);
      panel.rows.forEach(function (o, n) { put(o, rows[n][0]); named(o, rows[n][1]); o.style.fontWeight = n < 4 ? 700 : 500; });
      return false;
    }

    /* ---------- AC-09: terminal block, supply isolator and three elements ---------- */
    var beads = [], HEAT = [], handle = null, lock = null, LAMP = null;
    function buildBlock() {
      ['ground', 'base', 'block', 'top', 'load'].forEach(function (n) { group(n); });
      [G.block, G.top, G.load].forEach(function (g) { g.rotation.x = -Math.PI / 2; g.position.y = 0.42; });
      add(G.base, move(box(3.1, 0.08, 3.4, 0.03, 3), 0, 0.04, -0.12), M.cast);
      buildBoard(G.top, G.block, 0.3); lugs(board);
      /* isolator at the back */
      add(G.base, move(box(2.7, 0.62, 0.5, 0.05, 3), 0, 0.39, -1.5), M.dark);
      add(G.base, [-1, 0, 1].map(function (x) { return move(facing(cyl(0.095, 0.085, 0.08, 24)), x * PITCH, 0.545, -1.23); }), M.brass);
      add(G.base, move(cyl(0.21, 0.2, 0.05, 40), 0, 0.72, -1.5), M.tin);
      handle = group('handle', G.base); handle.position.set(0, 0.78, -1.5); add(handle, [move(cyl(0.13, 0.12, 0.09, 32), 0, 0, 0), move(box(0.38, 0.09, 0.1, 0.025, 3), 0, 0.07, 0)], M.mark);
      lock = group('lock', G.base); lock.position.set(0.42, 0.75, -1.5); var bow = new T.TorusGeometry(0.06, 0.017, 10, 24, Math.PI); add(lock, move(box(0.2, 0.15, 0.09, 0.02, 3), 0, 0.03, 0), M.brass); add(lock, move(bow, 0, 0.1, 0), M.steel);
      LAMP = mat({ color: '#5a3a28', metalness: 0, roughness: 0.25, emissive: '#ff7a1c', emissiveIntensity: 0 }); add(G.base, move(new T.SphereGeometry(0.065, 20, 12), -0.62, 0.71, -1.5), LAMP);
      STUDS.slice(0, 3).forEach(function (p, k) {
        add(board, wire([[p.x, ROW + 0.2, PAD + BAR + 0.04], [p.x, ROW + 0.4, PAD + BAR + 0.02], [p.x, 1.24, PAD + BAR + 0.02]], 0.05, 16, false), LEADS[KEYS[k]]);
        var bead = sign(board, new T.SphereGeometry(0.078, 20, 14), M.flow); bead.position.set(p.x, 0.97, PAD + BAR + 0.02); beads.push(bead);
        /* element: ceramic former with a resistance coil */
        var y = -1.24, z = -0.1, hot = mat({ color: '#a9a39c', metalness: 0.9, roughness: 0.36, emissive: '#ff4a0c', emissiveIntensity: 0 }), coil = [], q; HEAT.push(hot);
        for (q = 0; q <= 180; q++) { var a = q / 180 * TAU * 9; coil.push([p.x - 0.23 + 0.46 * q / 180, y + 0.105 * Math.cos(a), z + 0.105 * Math.sin(a)]); }
        var rod = alongX(cyl(0.085, 0.085, 0.6, 28)); add(G.load, move(rod, p.x, y, z), M.ceramic); add(G.load, wire(coil, 0.017, 8, false), hot);
        add(G.load, [-1, 1].reduce(function (l, e) { return l.concat(move(alongX(cyl(0.115, 0.115, 0.06, 28)), p.x + e * 0.29, y, z), move(facing(cyl(0.035, 0.035, 0.2, 14)), p.x + e * 0.29, y, z - 0.18)); }, []), M.steel);
        /* the joins inside the moulding: U1-U2, V1-V2, W1-W2, each on its own level */
        var far = STUDS[[4, 5, 3][k]], deep = k === 2 ? -0.23 : -0.15, turn = k === 2 ? -0.74 : -0.62, l = p.x - 0.3, r = p.x + 0.3;
        add(G.load, [wire(bend([[p.x, ROW, 0], [p.x, ROW, -0.07], [l, ROW, -0.07], [l, y, -0.07], [l, y, z]], 0.05), 0.026, 10, false), wire(bend([[far.x, far.y, 0], [far.x, far.y, deep], [far.x, turn, deep], [r, turn, deep], [r, y, deep], [r, y, z]], 0.05), 0.026, 10, false)], LEADS[KEYS[k]]);
      });
    }

    /* ---------- cards ---------- */
    var cards = [], plate = null, dial = null, note = null, panel = null, tags = [], nums = [], pins = []; // pins are the tags of the supply winding view
    function card(name) { var o = div('tm-card ' + name, layer); cards.push(o); return o; }
    function buildCards() {
      if (motor) {
        plate = { el: card('tm-plate') }; plate.top = div('', plate.el, 'span'); plate.volts = div('', plate.el, 'b'); plate.foot = div('', plate.el, 'small');
        dial = { el: card('tm-dial') }; var v = shape('svg', { viewBox: '-28 -28 56 56', width: 46, height: 46 }, dial.el);
        shape('circle', { r: 26, fill: 'var(--face)', stroke: 'currentColor', 'stroke-width': 1.5 }, v); shape('circle', { r: 11, fill: '#aeb9be', stroke: 'currentColor', 'stroke-width': 1.5 }, v); dial.key = shape('path', { d: 'M0 -4V-11', stroke: '#c81e14', 'stroke-width': 4 }, v);
        dial.turn = shape('path', { d: 'M0 -19A19 19 0 1 1 -17.9 6.5M-22.5 11L-17.9 6.5L-12.5 10.5', fill: 'none', stroke: 'var(--good)', 'stroke-width': 3 }, v); put(div('', dial.el), 'shaft end');
        note = { el: card('tm-note') }; note.main = div('', note.el, 'b'); note.sub = div('', note.el, 'span'); return;
      }
      function pin(text, group, x, y) { var t = { el: div('tm-tag', layer), at: new T.Vector3(x, y, 0.1), group: group, w: 0, h: 0, x: 0, y: 0 }; put(t.el, text); t.el.style.display = 'none'; pins.push(t); return t; }
      FANS.forEach(function (fan) {
        for (var i = 0; i < 3; i++) { var t = pin('L' + (i + 1), fan.group, 0, 0); t.el.style.color = 'var(--p' + i + ')'; fan.tags.push(t); }
        if (fan.now) for (i = 0; i < 3; i++) fan.tags.push(pin('-', fan.group, 0, 0));
        fan.title = pin('', fan.group, 0, -0.92);
      });
      panel = { el: card('tm-panel'), rows: [], volts: [], amps: [] }; panel.head = div('', panel.el, 'h5'); put(panel.head, 'Size and angle now');
      var q = panel.svg = shape('svg', { viewBox: '-100 -100 200 200' }, panel.el); shape('circle', { r: 97, fill: 'var(--face)', stroke: 'currentColor', 'stroke-opacity': 0.5, 'stroke-width': 1.5 }, q); shape('path', { d: 'M-97 0H97M0 -97V97', stroke: 'currentColor', 'stroke-opacity': 0.18 }, q);
      function ray(colour, width) { var g = shape('g', {}, q); return { g: g, line: shape('path', { stroke: colour, 'stroke-width': width, fill: 'none' }, g), head: shape('path', { fill: colour }, g) }; }
      for (var k = 0; k < 3; k++) { var r = ray('var(--p' + k + ')', 5); r.text = shape('text', { fill: 'var(--p' + k + ')', 'font-size': 17, 'font-weight': 700, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, r.g); r.text.textContent = 'E' + (k + 1); panel.volts.push(r); }
      for (k = 0; k < 3; k++) panel.amps.push(ray('var(--a)', 3.2));
      panel.word = shape('text', { 'font-size': 27, 'font-weight': 700, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: 'currentColor' }, q);
      var words = div('', panel.el); words.style.minWidth = 0; for (k = 0; k < 5; k++) panel.rows.push(div('', words, 'p'));
      STUDS.slice(0, 3).forEach(function (p, i) { tags.push({ el: div('tm-tag', layer), at: new T.Vector3(p.x, 1.5, 0.34), group: G.top, w: 0, h: 0, x: 0, y: 0, line: true, k: i }); });
      STUDS.slice(0, 3).forEach(function (p, i) { var t = { el: div('tm-tag', layer), at: new T.Vector3(p.x, -1.58, -0.2), group: G.load, w: 0, h: 0, x: 0, y: 0, k: i }; t.name = document.createTextNode('E' + (i + 1)); t.el.appendChild(t.name); t.value = div('tm-a', t.el, 'i'); tags.push(t); });
      for (k = 0; k < 3; k++) { put(tags[k].el, 'L' + (k + 1)); tags[k].el.style.color = 'var(--p' + k + ')'; }
      L.links.forEach(function (e, n) { var o = div('tm-num', layer); o.textContent = String(n + 1); nums.push(o); });
    }
    function setRay(r, x, y, width) {
      var len = Math.hypot(x, y); r.g.style.display = len < 2 ? 'none' : ''; if (len < 2) return;
      var ux = x / len, uy = y / len, h = Math.min(len, width), bx = x - ux * h, by = y - uy * h, f = function (n) { return n.toFixed(2); };
      r.line.setAttribute('d', 'M0 0L' + f(bx) + ' ' + f(by)); r.head.setAttribute('d', 'M' + f(x) + ' ' + f(y) + 'L' + f(bx - uy * h * 0.5) + ' ' + f(by + ux * h * 0.5) + 'L' + f(bx + uy * h * 0.5) + ' ' + f(by - ux * h * 0.5) + 'Z');
    }

    /* ---------- show the lesson ---------- */
    var CONN = { delta: 'Delta', star: 'Star', short: 'Phases joined', partial: 'Check links', open: 'No links' };
    function showMotor(s, d, e, open, seen) {
      var turn = d.turn, bad = d.over || d.conn === 'short' || d.stage === 'blocked', name = CONN[d.conn], delta = s.nameplate === 'd';
      spin.rotation.x = G.fanSpin.rotation.x = -turn * RAD; arrow.visible = d.turning; arrow.scale.y = d.dir > 0 ? -1 : 1;
      KEYS.forEach(function (k) {
        var c = s.order.indexOf(k); leads[k].forEach(function (m, i) { m.visible = i === c; });
        LEADS[k].emissiveIntensity = (d.starter ? d.main : d.running) ? 0.45 * Math.max(0, Math.cos((s.phase * 2 * d.dir - c * 120) * RAD)) : 0;
      });
      WIND.forEach(function (m, i) { m.emissiveIntensity = d.running ? 0.4 * Math.abs(Math.cos((s.phase * 2 - i * 120 * d.dir) * RAD)) : 0; });
      var au = window.ECD && ECD.course && ECD.course.countries && ECD.course.countries.AU;
      put(plate.top, 'NAMEPLATE \u00b7 ' + s.flc + ' A \u00b7 ' + (au && au.hertz || 50) + ' Hz');
      put(plate.volts, delta ? volts(d.rated) + ' \u0394' : volts(d.rated) + ' \u0394 / ' + volts(d.rated * ROOT3) + ' Y');
      put(plate.foot, au ? 'Example plate. AU nominal supply ' + au.phaseVolts + '/' + au.lineVolts + ' V' : '');
      dial.key.setAttribute('transform', 'rotate(' + (turn % 360).toFixed(2) + ')'); dial.turn.style.display = d.turning ? '' : 'none'; dial.turn.setAttribute('transform', d.dir > 0 ? '' : 'scale(-1 1)');
      var way = d.dir > 0 ? 'clockwise' : 'anticlockwise', check = !d.linked ? 'not ready' : d.over ? 'wrong: too much voltage' : d.low ? 'reduced voltage only' : 'matches';
      if (d.starter) showStarter(s, d);
      put(note.main, d.starter ? d.words[0] : d.over ? 'Blocked: ' + volts(d.windingV) + ' on a ' + volts(d.rated) + ' winding' : d.conn === 'short' ? 'Blocked: links join supply phases' : !d.linked ? name + ': cannot run' : d.running ? 'Bump test: turns ' + way : name + ' linked and isolated');
      named(note.main, bad ? 'tm-bad' : d.running ? 'tm-good' : '');
      put(note.sub, d.starter ? d.words[1] : !seen ? 'Terminal box is behind. Turn the motor.' : e > 0.02 ? 'Exploded for viewing. A real motor runs only when assembled.' : d.linked ? volts(d.windingV) + ' per winding' + (d.running ? '' : ' when on') + ' \u00b7 ' + check : 'Place links to suit the nameplate');
      return bad;
    }
    function showBlock(s, d) {
      if (d.windings) return showWindings(s, d);
      put(panel.head, 'Size and angle now'); panel.svg.style.display = '';
      var most = Math.max(1e-9, s.volts / s.ohms), i;
      for (i = 0; i < 3; i++) {
        var line = d.lineAmps[i], size = d.lineSizes[i], on = d.powered && size > 0.01, share = d.powered ? Math.pow(d.elementAmps[i] / most, 2) : 0;
        beads[i].visible = on; if (on) beads[i].position.y = 0.97 - 0.16 * Math.min(1, Math.max(0.35, size / (ROOT3 * most))) * Math.sin(s.phase * RAD + Math.atan2(line[1], line[0]));
        HEAT[i].emissiveIntensity = 1.9 * Math.sqrt(share); put(tags[3 + i].value, d.powered ? amps(d.elementAmps[i]) : '0 A');
      }
      handle.rotation.y = d.powered ? Math.PI / 2 : d.tripped ? Math.PI / 4 : 0; lock.visible = s.live !== 'on'; LAMP.emissive.set(d.tripped ? '#ff1c10' : '#ffa21c'); LAMP.emissiveIntensity = d.powered || d.tripped ? 2 : 0;
      var ct = Math.cos(s.phase * RAD), sn = Math.sin(s.phase * RAD);
      function ray(r, p, k, w) { var x = (p[0] * ct - p[1] * sn) * k, y = -(p[0] * sn + p[1] * ct) * k; setRay(r, d.powered ? x : 0, d.powered ? y : 0, w); return [x, y]; }
      panel.volts.forEach(function (r, k) { var p = ray(r, d.volts[k], 80 / s.volts, 14), len = Math.hypot(p[0], p[1]) || 1; r.text.setAttribute('x', (p[0] * (1 + 11 / len)).toFixed(1)); r.text.setAttribute('y', (p[1] * (1 + 11 / len)).toFixed(1)); });
      panel.amps.forEach(function (r, k) { ray(r, d.lineAmps[k], 76 * s.ohms / (ROOT3 * s.volts), 10); });
      put(panel.word, d.powered ? '' : d.tripped ? 'TRIPPED' : 'OFF'); panel.word.setAttribute('fill', d.tripped ? 'var(--bad)' : 'currentColor');
      var rows = [[{ star: 'Star', delta: 'Delta', short: 'Wrong: lines joined', part: 'Not star or delta' }[d.kind], d.clean ? 'tm-good' : 'tm-bad']];
      if (d.tripped) rows.push(['Protection opened the supply.', 'tm-bad'], ['Isolate and fix the links.', 'tm-bad']);
      else if (!d.powered) rows.push(['Supply isolated.', ''], [d.short ? 'Two lines are joined.' : 'Check the links,', d.short ? 'tm-bad' : ''], [d.short ? 'Do not switch on.' : 'then switch it on.', d.short ? 'tm-bad' : '']);
      else rows.push(['Element volts', 'tm-v'], [each(d.elementVolts, volts), ''], ['Line amps (copper)', 'tm-a'], [each(d.lineSizes, amps), '']);
      panel.rows.forEach(function (o, n) { var r = rows[n] || ['', '']; put(o, r[0]); named(o, r[1]); o.style.fontWeight = n === 0 || (d.powered && (n === 1 || n === 3)) ? 700 : 500; });
      nums.forEach(function (o, n) { named(o, 'tm-num' + (L.fitted(s, n) ? ' tm-on' : '') + (L.chosen(s, n) ? ' tm-pick' : '')); });
      return d.tripped;
    }

    /* ---------- callouts ---------- */
    var mode = { open: 0, explode: 0, fitted: false, seen: true }, LABELS = [];
    function opened(v) { return v.open > 0.5 || v.explode > 0.5; } function always(v) { return motor || !v.special; } function near(v) { return v.seen; } function only(v) { return v.special; }
    function buildLabels() { // words, group, anchor, shown on phones, when
      (motor ? [
        ['Supply leads', 'box', [-0.95, 1.5, 1.95], 1, function (v) { return !v.special; }], ['Cable to U1, V1, W1', 'box', [-0.95, 1.5, 1.95], 1, only], ['Terminal box, cover off', 'box', [1.38, 0.8, 2.04], 0, near], ['Terminal board', 'box', [1.2, -0.75, 1.65], 0, near], ['Copper link', 'link', [0, 0, 0], 0, function (v) { return v.fitted && v.seen; }],
        ['Shaft', 'rotor', [2.3, 0.1, 0.18], 1, always], ['Stator windings U, V, W', 'stator', polar(0.95, 1.06, 100), 0, opened], ['Rotor', 'rotor', polar(0.1, 0.77, 105), 1, function (v) { return v.explode > 0.5 || v.open > 0.5; }], ['Fan cowl', 'cowl', polar(-1.9, 1.4, 110), 0, function (v) { return !v.special; }],
        ['Star\u2013delta starter', 'starterPanel', [-0.7, 1.5, 0.3], 1, only], ['Star point bar', 'starterPanel', [0.3, -0.27, 0.36], 0, only], ['Cable to W2, U2, V2', 'starter', [-1.7, -1.42, 1.98], 0, only]
      ] : [
        ['Star point', 'desk', [-1.13, -0.18, 0.2], 0, only], ['Winding start mark', 'desk', [-1.13, 0.46, 0.25], 0, only],
        ['Supply isolator', 'base', [1.2, 0.7, -1.5], 1, always], ['Terminal block', 'block', [1.31, -0.1, -0.05], 0, always], ['Copper link', 'link', [0.3, 0, 0], 0, function (v) { return v.fitted && !v.special; }], ['Heating element', 'load', [-1.2, -1.24, 0], 0, always], ['Joins inside the block', 'load', [1.2, -0.95, -0.2], 1, function (v) { return !v.special && opened(v); }]
      ]).forEach(function (l) {
        var o = div('tm-lab', layer); o.textContent = l[0]; LABELS.push({ div: o, line: shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }, svg), dot: shape('circle', { r: 2.8, fill: 'currentColor' }, svg), group: l[1] === 'link' ? null : G[l[1]], at: new T.Vector3().fromArray(l[2]), main: l[3], when: l[4], side: 0, w: 0, h: 0, x: 0, y: 0, on: true });
      });
    }
    var tmp = new T.Vector3(), nrm = new T.Vector3();
    function onScreen(point, matrix) { tmp.copy(point).applyMatrix4(matrix).project(camera); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; }
    function shift(node, x, y) { node.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; }
    function layout(show, s) {
      if (!sized) { LABELS.concat(tags, pins).forEach(function (l) { l.w = 0; }); sized = true; }
      var winding = special && !motor, blocks = winding ? [] : STUDS.map(function (p) { var q = onScreen(tmp.set(p.x, p.y, 0.2).clone(), board.matrixWorld); return { x: q[0], y: q[1], w: 26, h: 26 }; }), left = 8, right = W - safe.r;
      var shownTags = winding ? pins : tags;
      shownTags.forEach(function (t) {
        var size = t.el.textContent.length; if (!t.w || t.len !== size) { t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; t.len = size; }
        var p = onScreen(t.at, t.group.matrixWorld); t.x = p[0]; t.y = clamp(p[1], t.h / 2 + 2, H - (small ? safe.b - 8 : 2) - t.h / 2);
      });
      (winding ? [] : [tags.slice(0, 3), tags.slice(3)]).forEach(function (three) { // the outer two give way to the middle one
        if (three.length < 3) return; three.sort(function (a, b) { return a.x - b.x; });
        [[0, -1], [2, 1]].forEach(function (o) { var t = three[o[0]], m = three[1], need = (t.w + m.w) / 2 + 2; if (Math.abs(t.y - m.y) < (t.h + m.h) / 2 && (t.x - m.x) * o[1] < need) t.x = m.x + o[1] * need; });
      });
      shownTags.forEach(function (t) { t.x = clamp(t.x, t.w / 2 + 2, Math.max(t.w / 2 + 2, right - t.w / 2)); shift(t.el, t.x - t.w / 2, t.y - t.h / 2); blocks.push(t); });
      if (!winding) nums.forEach(function (o, n) { var l = links[n], p = onScreen(tmp.set(0, 0, l.metal.visible ? l.z + 0.05 : 0.02).clone(), l.group.matrixWorld); shift(o, p[0] - 11, p[1] - 11); blocks.push({ x: p[0], y: p[1], w: 24, h: 24 }); });
      var sides = [[], []], firstLink = links.filter(function (l, n) { return L.fitted(s, n); })[0];
      LABELS.forEach(function (l) {
        var on = show && l.when(mode) && (!small || !!l.main); if (on !== l.on) { l.on = on; l.div.style.display = l.line.style.display = l.dot.style.display = on ? '' : 'none'; } if (!on) return;
        if (!l.w) { l.w = l.div.offsetWidth; l.h = l.div.offsetHeight; }
        if (!l.group) tmp.set(0.25, 0, firstLink.z + 0.03); var p = l.group ? onScreen(l.at, l.group.matrixWorld) : onScreen(tmp.clone(), firstLink.group.matrixWorld); l.x = p[0]; l.y = p[1];
        var mid = (left + right) / 2; if (!l.side || Math.abs(l.x - mid) > W * 0.05) l.side = l.x < mid ? -1 : 1; sides[l.side < 0 ? 0 : 1].push(l); blocks.push({ x: l.x, y: l.y, w: 8, h: 8 });
      });
      sides.forEach(function (list, id) {
        list.sort(function (a, b) { return a.y - b.y; }); var top = safe.t + 4, bottom = H - safe.b - 4, gap = small ? 5 : 8;
        // Keep the left callouts below the actual nameplate, including a wrapped voltage line.
        if (motor && !id && plate) top = Math.max(top, plate.el.offsetTop + plate.el.offsetHeight + gap);
        var y = top;
        function spot(l) { return id ? right - 4 - l.w : left; }
        function covers(l, ty) { var x = spot(l); return blocks.filter(function (o) { return Math.abs(o.x - x - l.w / 2) < (o.w + l.w) / 2 + 2 && Math.abs(o.y - ty - l.h / 2) < (o.h + l.h) / 2 + 2; })[0]; }
        list.forEach(function (l) { var n = 0, hit; l.ty = Math.max(y, clamp(l.y - l.h / 2 + (l.y < H * 0.45 ? -H * 0.06 : H * (small ? 0.1 : 0.05)), top, Math.max(top, bottom - l.h))); while (n++ < 8 && (hit = covers(l, l.ty))) l.ty = hit.y + hit.h / 2 + 3; y = l.ty + l.h + gap; });
        y = bottom; for (var i = list.length - 1; i >= 0; i--) { var l = list[i], n = 0, hit; if (l.ty > y - l.h) { l.ty = y - l.h; while (n++ < 8 && (hit = covers(l, l.ty))) l.ty = hit.y - hit.h / 2 - l.h - 3; } y = l.ty - gap; }
        list.forEach(function (l) {
          var x = spot(l), cy = l.ty + l.h / 2, edge = id ? x : x + l.w, elbow = edge + (id ? -10 : 10); if (id ? l.x > elbow : l.x < elbow) { edge = elbow = clamp(l.x, x + 6, x + l.w - 6); cy = l.y < l.ty ? l.ty : l.ty + l.h; }
          shift(l.div, x, l.ty); l.line.setAttribute('d', 'M' + edge.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + elbow.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + l.x.toFixed(1) + ' ' + l.y.toFixed(1)); l.dot.setAttribute('cx', l.x.toFixed(1)); l.dot.setAttribute('cy', l.y.toFixed(1));
        });
      });
    }

    /* ---------- lights and looks ---------- */
    var key = new T.DirectionalLight(), fill = new T.DirectionalLight(), rim = new T.DirectionalLight(); key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = sc.bottom = -6.5; sc.right = sc.top = 6.5; sc.near = 1; sc.far = 26; scene.add(key, fill, rim);
    var envs = {}, style = 0, small = false, sized = false;
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      var look = LOOKS[next]; style = next; if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure; classes(); stage.style.background = look.back;
      lamp(key, look.key); lamp(fill, look.fill); lamp(rim, look.rim); if (motor) key.position.x *= -0.5; M.cast.color.set(look.parts.cast.color); M.floor.opacity = look.floor; M.blob.opacity = look.blob; M.pick.color.set(style === 2 ? '#00a5bd' : look.field); M.turn.color.set(look.field); M.flow.color.set(style === 2 ? '#e2560a' : '#ffb45e');
    }
    function classes() { stage.className = 'tm-stage ' + LOOKS[style || 3].css + (small ? ' tm-small' : ' tm-wide'); sized = false; }

    /* ---------- framing ---------- */
    var W = 0, H = 0, safe = { l: 8, r: 8, t: 8, b: 8 }, dirtySize = true, fitDist = 10, fitTarget = new T.Vector3(), framed = false, turn = 0, turnLeft = 0;
    // How far each group travels when pulled apart: x, y, z.
    var SHIFT = motor ? { cowl: [-2, 0, 0], fan: [-1.3, 0, 0], nde: [-0.7, 0, 0], rotor: [2.6, 0, 0], de: [2.9, 0, 0], deCover: [2.9, 0, 0], box: [0, 0, 1.3] } : { top: [0, 0.95, 0], load: [0, 0, 1.5] };
    function silhouette(e) {
      var out = []; function pt(x, y, z) { out.push(new T.Vector3(x, y, z)); }
      if (special && !motor) { [-2.25, 2.25].forEach(function (x) { pt(x, 0.26, 0.88); pt(x, 2.0, -0.84); pt(x * 0.75, 0, 0.85); }); return out; }
      if (special) [-1.72, 1.52].forEach(function (y) { pt(-4.1, y, 1.5); pt(-4.1, y, 2); });
      if (motor) {
        [-1.5, 1.4].forEach(function (x) { pt(x, FLOOR, 1.35); pt(x, FLOOR, -1.35); }); [-1.5, 1.3].forEach(function (x) { pt(x, 1.05, 2.07 + 1.3 * e); pt(x, -1.05, 2.07 + 1.3 * e); });
        for (var a = 0; a < 360; a += 45) { var p = polar(0, 1.42, a); pt(-2.14 - 2 * e, p[1], p[2]); pt(1.4 + 2.9 * e, p[1], p[2]); } pt(2.5 + 2.6 * e, 0.45, 0); pt(2.5 + 2.6 * e, -0.45, 0); pt(-2.05, 1.78, 1.84 + 1.3 * e);
      } else [-1.55, 1.55].forEach(function (x) { pt(x, 0, -1.82); pt(x, 0.88, -1.7); pt(x, 0, 1.6 + 1.5 * e); pt(x, 0.75 + 0.95 * e, 0.7); pt(x, 0.8 + 0.95 * e, -1.4); });
      return out;
    }
    function homeward() { return HOME.clone().applyAxisAngle(AXIS, -turn * RAD); }
    function fit(e) {
      var pts = silhouette(e), halfW = Math.max(0.3, 1 - (safe.l + safe.r + 8) / W), halfH = Math.max(0.3, 1 - (safe.t + safe.b + 8) / H), target = new T.Vector3(), dist = 14, v = new T.Vector3(), right = new T.Vector3(), upward = new T.Vector3();
      probe.aspect = W / H; probe.updateProjectionMatrix();
      for (var i = 0; i < 14; i++) {
        probe.position.copy(target).addScaledVector(HOME, dist); probe.lookAt(target); probe.updateMatrixWorld(true); var x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        pts.forEach(function (p) { v.copy(p).project(probe); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
        var hh = Math.tan(probe.fov * RAD / 2) * dist; right.setFromMatrixColumn(probe.matrixWorld, 0); upward.setFromMatrixColumn(probe.matrixWorld, 1);
        target.addScaledVector(right, (x0 + x1) / 2 * hh * probe.aspect).addScaledVector(upward, (y0 + y1) / 2 * hh); dist = clamp(dist * Math.max((x1 - x0) / 2 / halfW, (y1 - y0) / 2 / halfH), 4, 60);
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
      dirtySize = false; W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return; small = W < 560; classes();
      if (motor) safe = small ? { l: 6, r: 6, t: 62, b: 52 } : { l: 8, r: 8, t: 34, b: 62 };
      else { safe = small ? { l: 8, r: 8, t: 16, b: Math.round(H * 0.36) + 14 } : { l: 10, r: Math.round(W * 0.32) + 14, t: 12, b: 26 }; var q = small ? Math.round(H * 0.36) - 12 : Math.round(Math.min(W * 0.27, H * 0.5)); panel.svg.setAttribute('width', q); panel.svg.setAttribute('height', q); panel.el.style.height = small ? Math.round(H * 0.36) + 'px' : ''; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.6 : 2)); renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.setViewOffset(W, H, (safe.r - safe.l) / 2, (safe.b - safe.t) / 2, W, H); camera.updateProjectionMatrix(); reframe(smooth(now.explode)); dirty = true;
    }

    /* ---------- state that eases. Shaft, phasors and readings come straight from the lesson ---------- */
    var now = { explode: 0, open: 0 }, began = false, dirty = true, lost = false, live = true, signature = '', homeNext = false, glide = null, watcher = null;
    function towards(name, goal, seconds, dt, jump) { var v = now[name], step = dt / seconds; if (v === goal) return false; now[name] = jump || Math.abs(goal - v) <= step ? goal : v + (goal > v ? step : -step); return true; }
    function onSize() { dirtySize = true; } function onChange() { dirty = true; }
    function onDown() { glide = null; turnLeft = 0; el.style.cursor = 'grabbing'; } function onUp() { el.style.cursor = 'grab'; }
    function onLost(e) { e.preventDefault(); lost = true; } function onBack() { lost = false; envs = {}; style = 0; dirty = true; }
    function arrange(e, open) {
      Object.keys(SHIFT).forEach(function (n) { var v = SHIFT[n], o = G[n].position; o.set((n === 'box' ? -0.1 : 0) + v[0] * e, (motor ? 0 : 0.42) + v[1] * e, v[2] * e); });
      if (motor) { // covers lift off for the cutaway
        ['frameCover', 'statorCover', 'deCover'].forEach(function (n, i) { G[n].position.y = open * (3 - i * 0.4); G[n].visible = open < 0.985; });
        tails.scale.z = Math.max(0.05, 0.1 + 1.3 * e); tails.visible = e > 0.02;
      } else { M.deck.opacity = 1 - 0.8 * open; M.deck.depthWrite = open < 0.5; }
    }
    // The board can be used only while its face is towards the reader.
    function seen() { nrm.set(0, 0, 1).transformDirection(board.matrixWorld); board.getWorldPosition(tmp); return tmp.sub(camera.position).normalize().dot(nrm) < -0.12; }

    // Change between the ordinary lab equipment and the equipment for Whiteboard point 5.
    var fresh = false;
    function equip(on, first) {
      special = on; mode.special = on; fresh = true; dirty = true; if (!first) homeNext = true;
      if (motor) { G.starter.visible = extra.visible = on; return; }
      G.wind.visible = on; ['base', 'block', 'top', 'load'].forEach(function (n) { G[n].visible = !on; });
      tags.forEach(function (t) { t.el.style.display = on ? 'none' : ''; }); nums.forEach(function (o) { o.style.display = on ? 'none' : ''; }); pins.forEach(function (t) { t.el.style.display = on ? '' : 'none'; });
      sized = false;
    }

    function update(s, d, view, dt) {
      if (!live || lost || !s || !d) return;
      view = view || {}; dt = clamp(Number(dt) || 0, 0, 0.1);
      var other = !!(motor ? d.starter : d.windings); if (other !== special) equip(other, !began);
      if (other) view = { style: view.style, labels: view.labels, reduced: view.reduced, exploded: false, cutaway: motor && view.cutaway };
      if (!motor && other) { // the ends of winding 3 change over only while the load is isolated
        var ends = d.reversed ? -1 : 1; if (swap !== ends) { swap = view.reduced || !began || fresh ? ends : ends > swap ? Math.min(ends, swap + dt / 0.6) : Math.max(ends, swap - dt / 0.6); dirty = true; } fresh = false;
      }
      var wanted = styleOf(view); if (style !== wanted) { setTheme(wanted); dirty = true; }
      if (dirtySize || W < 2 || H < 2) { resize(); if (W < 2 || H < 2) { dirtySize = true; return; } }
      var jump = !!view.reduced || !began, asked = Number(s.angle) || 0; controls.enableDamping = !view.reduced;
      if (!began) { turn = asked; framed = false; reframe(smooth(now.explode)); } else if (asked !== turn) { if (!homeNext) turnLeft += wrap(asked - turn); turn = asked; }
      if (turnLeft) { var part = jump || Math.abs(turnLeft) < 0.05 ? turnLeft : turnLeft * (1 - Math.exp(-dt * 9)); turnLeft -= part; camera.position.sub(controls.target).applyAxisAngle(AXIS, -part * RAD).add(controls.target); dirty = true; }
      if (towards('open', view.cutaway ? 1 : 0, 0.8, dt, jump)) dirty = true;
      if (towards('explode', view.exploded ? 1 : 0, 0.9, dt, jump)) reframe(smooth(now.explode));
      if (homeNext) { homeNext = false; turnLeft = 0; var from = camera.position.clone(), aim = controls.target.clone(); reframe(smooth(now.explode), true); glide = jump ? null : { t: 0, dir: from.clone().sub(aim).normalize(), len: from.distanceTo(aim), target: aim }; }
      if (glide) { glide.t = Math.min(1, glide.t + dt / 0.6); var g = smooth(glide.t), home = homeward(), way = glide.dir.clone().lerp(home, g); if (way.lengthSq() < 0.01) way.copy(home); controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(way.normalize(), glide.len + (fitDist - glide.len) * g); dirty = true; if (glide.t >= 1) glide = null; }
      controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > 2.4) { tmp.copy(controls.target).sub(fitTarget).multiplyScalar(2.4 / pan - 1); controls.target.add(tmp); camera.position.add(tmp); dirty = true; }
      var e = smooth(now.explode); arrange(e, smooth(now.open)); scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
      mode.open = now.open; mode.explode = e; mode.seen = seen(); mode.fitted = L.links.some(function (q, n) { return L.fitted(s, n); });
      var bad = motor ? showMotor(s, d, e, now.open, mode.seen) : showBlock(s, d);
      // Links glide into place only on a dead rig. With the supply on they are already home.
      if (setLinks(s, bad, dt, jump || (motor ? d.running : d.powered || d.tripped))) dirty = true;
      began = true;
      var sig = [view.labels !== false, mode.seen].concat(motor ? [s.bits, s.pos, s.order, s.nameplate, s.flc, d.rated, d.windingV, d.turning && s.phase, d.dir, d.starter, d.stage, s.mult] : [s.source, s.links, s.slot, s.live, s.phase, s.order, s.volts, s.ohms]).join('|'); if (sig !== signature) { signature = sig; dirty = true; }
      if (!dirty) return; dirty = false; renderer.render(scene, camera); layout(view.labels !== false, s);
    }

    /* ---------- tap ---------- */
    var ray = new T.Raycaster();
    function hidden(o) { for (; o; o = o.parent) if (!o.visible) return true; return false; }
    function tap(x, y, w, h, s) {
      if (!live || lost || !began || special || !s || !(w > 0) || !(h > 0)) return {}; // no links to fit at Whiteboard point 5
      x *= W / w; y *= H / h; if (!(x >= 0 && y >= 0 && x <= W && y <= H) || !seen()) return {};
      if (cards.some(function (o) { var a = o.getBoundingClientRect(), b = stage.getBoundingClientRect(), k = b.width ? W / b.width : 1; return x >= (a.left - b.left) * k && x <= (a.right - b.left) * k && y >= (a.top - b.top) * k && y <= (a.bottom - b.top) * k; })) return {};
      var best = -1, close = Infinity, spot = new T.Vector3();
      links.forEach(function (l, n) {
        var p = onScreen(new T.Vector3(0, 0, 0.1), l.group.matrixWorld), a = onScreen(new T.Vector3(-PITCH / 2, 0, 0.1), l.group.matrixWorld), b = onScreen(new T.Vector3(PITCH / 2, 0, 0.1), l.group.matrixWorld);
        var gap = Math.hypot(x - p[0], y - p[1]), reach = clamp(Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.55, 24, 60); if (gap <= reach && gap < close) { close = gap; best = n; }
      });
      if (best < 0) return {};
      spot.set(0, 0, 0.1).applyMatrix4(links[best].group.matrixWorld); tmp.copy(spot).sub(camera.position); var reach = tmp.length(); ray.set(camera.position, tmp.normalize()); ray.far = reach - 0.03;
      var solid = []; scene.traverse(function (o) { if (o.isMesh && o.castShadow && !hidden(o)) { for (var p = o; p; p = p.parent) if (p === board || p === G.block) return; solid.push(o); } });
      return ray.intersectObjects(solid, false).length ? {} : L.patch(s, best); // something solid is in the way
    }

    function dispose() {
      if (!live) return; live = false; if (watcher) watcher.disconnect(); window.removeEventListener('resize', onSize); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('webglcontextlost', onLost); el.removeEventListener('webglcontextrestored', onBack); controls.removeEventListener('change', onChange); controls.dispose();
      scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); all.forEach(function (m) { m.dispose(); }); decals.forEach(function (t) { t.dispose(); }); Object.keys(tx).forEach(function (k) { tx[k].dispose(); }); Object.keys(envs).forEach(function (k) { envs[k].dispose(); });
      key.shadow.dispose(); renderer.dispose(); [css, stage].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    }
    try {
      if (motor) { buildMotor(); buildStarter(); } else { buildBlock(); buildWindings(); }
      var ground = motor ? FLOOR : 0, blob = new T.Mesh(new T.PlaneGeometry(6.4, 6), M.blob), floor = new T.Mesh(new T.PlaneGeometry(40, 40), M.floor);
      [blob, floor].forEach(function (o, i) { o.rotation.x = -Math.PI / 2; o.position.y = ground + (i ? 0 : 0.002) - 0.004; o.renderOrder = i ? -3 : -2; G.ground.add(o); }); floor.receiveShadow = true;
      buildCards(); buildLabels();
    } catch (error) { dispose(); throw error; } // the lab reports it and shows its drawn view
    watcher = window.ResizeObserver ? new ResizeObserver(onSize) : null; if (watcher) watcher.observe(host); window.addEventListener('resize', onSize);
    controls.addEventListener('change', onChange); el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp); el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);
    return { update: update, reset: function () { homeNext = true; dirty = true; }, dispose: dispose, tap: tap };
  };
})();
