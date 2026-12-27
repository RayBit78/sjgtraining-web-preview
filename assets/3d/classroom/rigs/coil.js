/* LESSON-EM-01, EM-02, EM-03 and AC-01 Studio v1. Shared rig 1: coil, core and pole hardware on local Three.js r188.
   window.createCoil(host, id) -> { update(s, d, view, dt), reset(), dispose() }, or null when 3D or the lesson's math is not available.
   s is the raw lesson store. dt is seconds. view = { style: 1|2|3, labels, exploded, cutaway, reduced }.

   d for each lesson (EM lessons work it out here if it is left out):
     em-01  ECD.model.derive(s)              cutaway halves the winding and shows dots and crosses
     em-02  ECD.induction.derive(s, 'coil')  cutaway does nothing, so leave its button out
     em-03  ECD.inductance.derive(s)         cutaway as em-01. The core slides on s.swap, which the lesson clock runs
     ac-01  model(s) from labs/ac-01.js      cutaway does nothing. The voltage shown always follows s.volts

   Pointer actions. The rig never writes to the store. It sends a bubbling 'studio-rig-action' event from host with
   detail = { id, action, stage: 'start'|'move'|'end'|'tap', value, pixels }. Call event.preventDefault() on 'start' to take a
   drag. If nobody takes it, the drag turns the camera instead. pixels is the sideways movement since the last event.
     em-01  angle   value = new s.angle             store.set({ angle: value, playing: false, ramp: 1 })
     em-01  trace   value = 0 to 100, compass       store.set({ trace: value })
     em-02  coil    value = new place, quarter turns hand = ECD.dragToMove(store, 'coil', () => 0.5 / 90), then hand.grab() on
                                                    start and hand.drag(0, pixels) on move. It keeps the phone and Step mode rules
     em-02  closed  tap the switch, value = boolean store.set({ closed: value })
     em-03  core    tap the core, value = 'iron'|'air'  store.set(ECD.inductance.motion.setCore(store.get(), value, canSlide))
     ac-01  phase   value = degrees                 store.set({ phase: value, playing: false }), whole 15 degree steps in Step mode
   EM-01 turns the model by s.angle, so the readout End facing you stays true. The camera cannot swing sideways there.
   EM-03 and AC-01 turn the camera when s.angle changes. EM-02 has no s.angle.

   Linked whiteboard points. view.point = 1 to 6 while the machine was opened with Bring to 3D, otherwise 0. These points show their own machine:
     em-01  1 bar magnet and pairs, 2 straight conductors, 3 right-hand grip, 6 contactor. Points 4 and 5 are the regular coil.
            s.angle turns them and s.trace moves the compass. Cutaway works on the contactor and does nothing on 1 to 3.
     em-02  1, 3 and 4 a magnet sliding into a coil, 2 three of them side by side. Points 5 and 6 are the regular turning coil.
            The magnet sits where s.coil.f puts it, so every control and readout still agrees. studio/coil-host.js runs Play.
     em-02  slide   sideways drag on the magnet     studio/coil-host.js. closed works on the switch as above.
     ac-01  4 two equal heaters, 5 the average so far. These stand beside the regular coil, which keeps working. The other points are the coil alone.
     ac-01  dc      sideways drag on the DC heater  store.set({ dc: value }), 0 to 600 in tens. Point 4 only

   Axes as in math/model.js: x right, y up, z towards the viewer. Illustrative teaching model, not to scale and not design data. */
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
  function box(w, h, d, r, seg) { return new T.RoundedBoxGeometry(w, h, d, seg || 2, Math.min(r === undefined ? 0.02 : r, w / 2.01, h / 2.01, d / 2.01)); }
  function cyl(r0, r1, h, seg) { return new T.CylinderGeometry(r1, r0, h, seg || 20); } // along Y, r1 at the top
  function alongX(g) { g.rotateZ(Math.PI / 2); return g; } // top of the cylinder faces -X
  function flat(g) { g = plain(g); g.computeVertexNormals(); return g; }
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
      css: 'cl-dark cl-sjg', // light pool on the floor, warm kick, backlight, then the wall curving into the floor
      back: 'radial-gradient(115% 105% at 50% 46%,transparent 48%,rgba(0,20,22,.82) 100%),radial-gradient(48% 15% at 50% 82%,rgba(118,190,184,.34) 0,rgba(60,140,138,.16) 52%,transparent 100%),radial-gradient(34% 30% at 88% 30%,rgba(213,182,118,.13) 0,transparent 100%),radial-gradient(56% 58% at 50% 40%,rgba(38,142,142,.72) 0,rgba(8,104,107,.5) 42%,transparent 100%),linear-gradient(#002e31 0,#004c50 46%,#004549 62%,#002a2d 72%,#003f42 86%,#00292c 100%)',
      env: 0.86, exposure: 1.08,
      key: ['#fff5e6', 3, [-5.5, 7.5, 5.5]], fill: ['#d3e6e4', 0.55, [5, 2, 9]], rim: ['#d5b676', 2, [6, 3.4, -8]],
      floor: 0.6, blob: 0.95, under: 0.85, field: '#4fd6d0', push: '#ffab4a', flow: '#fff3d6', wedge: '#ffcf5a',
      parts: DARK_PARTS
    },
    2: { // Light Studio
      css: 'cl-light', back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      env: 0.95, exposure: 1.02,
      key: ['#fff3e4', 2.5, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.9, [6, 2, 8]], rim: ['#e2ebf7', 1.2, [5, 5, -8]],
      floor: 0.26, blob: 0.6, under: 0.55, field: '#00788a', push: '#c24a00', flow: '#3a1602', wedge: '#d99000', parts: { cast: { color: '#a3a8ad' } }
    },
    3: { // Graphite and Copper
      css: 'cl-dark', back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      env: 0.8, exposure: 1.05,
      key: ['#fff3e4', 2.7, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.55, [6, 2, 8]], rim: ['#e2ebf7', 2.4, [5, 5, -8]],
      floor: 0.5, blob: 0.92, under: 0.82, field: '#35d6dc', push: '#ffa550', flow: '#fff3d6', wedge: '#ffc34a', parts: DARK_PARTS
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : view.light ? 2 : 3; }


  /* ---------- colours for the flat graphs and signs. Copper is current, teal is field, purple is voltage ---------- */
  var INKS = {
    1: { ink: '#f5f4f0', soft: '#cdd8d3', grid: 'rgba(245,244,240,.16)', axis: 'rgba(245,244,240,.55)', sheet: 'rgba(28,28,28,.94)', edge: 'rgba(213,182,118,.6)', current: '#f3ae7c', volts: '#cdb4ff', field: '#5cd6d0', dash: '#b9c6c2' },
    2: { ink: '#14232b', soft: '#4c5d66', grid: '#dfe6e9', axis: '#7d8d95', sheet: 'rgba(255,255,255,.96)', edge: 'rgba(30,40,48,.24)', current: '#a94b12', volts: '#5a3a9c', field: '#0a6a80', dash: '#5d6d76' },
    3: { ink: '#eef1f3', soft: '#b4bec5', grid: 'rgba(233,236,238,.14)', axis: 'rgba(233,236,238,.5)', sheet: 'rgba(14,18,22,.94)', edge: 'rgba(214,140,88,.42)', current: '#f0a672', volts: '#c3a8ff', field: '#35d6dc', dash: '#a9b3ba' }
  };
  var FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif';

  /* ---------- fixed dimensions ---------- */
  var HALF = 1.2, TUBE = 0.62, BORE = 0.54, FLOOR = -2.32, SLIDE = 3.1;                // solenoid
  var WIDE = 0.82, TALL = 0.72, NEAR = 1.12, FAR = 1.95, RING = [1.1, 1.36], RINGR = 0.21; // coil between poles. Same coil as math/induction.js pictures
  var WIRES = { 'em-01': 1, 'em-02': 1, 'em-03': 1, 'ac-01': 1 };

  function smooth(t) { return t * t * (3 - 2 * t); }
  function num(v, places) { return String(Number(v.toFixed(places === undefined ? 1 : places)) + 0).replace('-', '\u2212'); }
  function signed(v, text) { return (v < 0 ? '\u2212' : v > 0 ? '+' : '') + text; }
  function upright(g) { g.rotateZ(Math.PI / 2); return g; } // a part swept about X now stands on Y
  function shift(g, x, y, z) { g.translate(x, y, z); return g; }
  function block(w, h, d, x, y, z, r) { return shift(box(w, h, d, r === undefined ? 0.03 : r, 3), x, y, z); }
  // Points along a path with rounded corners.
  function rounded(pts, radius, bits) {
    var out = [pts[0]], V = function (a) { return new T.Vector3(a[0], a[1], a[2]); };
    for (var i = 1; i < pts.length - 1; i++) {
      var b = V(pts[i]), a = V(pts[i - 1]).sub(b), c = V(pts[i + 1]).sub(b), r = Math.min(radius, a.length() * 0.45, c.length() * 0.45);
      a.setLength(r).add(b); c.setLength(r).add(b);
      for (var k = 0; k <= bits; k++) { var t = k / bits, u = 1 - t; out.push([u * u * a.x + 2 * u * t * b.x + t * t * c.x, u * u * a.y + 2 * u * t * b.y + t * t * c.y, u * u * a.z + 2 * u * t * b.z + t * t * c.z]); }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  // Walk a path: point and direction at a share of its length.
  function walker(pts) {
    var sum = [0], i;
    for (i = 1; i < pts.length; i++) sum.push(sum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
    var all = sum[sum.length - 1];
    return function (share, pos, dir) {
      var at = clamp(share, 0, 1) * all, n = 1; while (n < pts.length - 1 && sum[n] < at) n++;
      var a = pts[n - 1], b = pts[n], t = (at - sum[n - 1]) / (sum[n] - sum[n - 1] || 1);
      pos.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    };
  }

  /* ---------- whiteboard points that open their own machine. Every other point, and every other way in, shows the lesson's regular rig ---------- */
  var SUBJECTS = { 'em-01': { 1: 'magnet', 2: 'wire', 3: 'grip', 6: 'contactor' }, 'em-02': { 1: 'slide', 2: 'race', 3: 'slide', 4: 'slide' } };
  function subjectOf(id, point) { return SUBJECTS[id] && SUBJECTS[id][point] || ''; }

  /* A magnet that slides into a coil, told through the LESSON-EM-02 coil track, so the readout, meter and graphs all use one flux.
     The flux share f is shared. The magnet sits where the same flux would put it: m = 0 right out, 1 fully in, as in math/induction.js.
     Minus flux means the south end goes in first. Places 3 to 4 of the coil are the push in with north first, 1 to 2 with south first. */
  var SLIDE_IN = {
    read: function (k) {
      var size = Math.min(1, Math.abs(k.f)), at = ((k.place % 2) + 2) % 2, rise = size > 1 - 1e-12 || at >= 1 ? 1 : -1; // does a higher place push it further in?
      return { m: Math.acos(1 - 2 * size) / Math.PI, south: k.f < 0, way: (k.way * rise) || 1, move: k.move * rise };
    },
    place: function (f) { return f < 0 ? Math.acos(Math.max(-1, f)) * 2 / Math.PI : 4 - Math.acos(Math.min(1, f)) * 2 / Math.PI; },
    // The same flux on the push-in part of the turn, where a higher place always means further in.
    settle: function (k) { var r = SLIDE_IN.read(k); return Object.assign({}, k, { place: SLIDE_IN.place(k.f), way: r.way, move: r.move }); },
    magnet: function (k) { var r = SLIDE_IN.read(k); return Object.assign({}, k, { kind: 'magnet', place: r.m, way: r.way, move: r.move }); },
    // Play for a magnet: in, held still, out, a short rest, and again. seconds is lesson time. The movement itself is ECD.induction.run.
    play: function (old, seconds, s) {
      var IND = window.ECD.induction, turned = old.f < 0;
      function flip(k) {
        if (!turned) return k;
        return Object.assign({}, k, { f: -k.f, rate: -k.rate, average: k.average === null ? null : -k.average, part: k.part && Object.assign({}, k.part, { f: -k.part.f }), points: k.points.map(function (p) { return [p[0], -p[1], -p[2]]; }) });
      }
      var k = Object.assign(flip(SLIDE_IN.magnet(old)), { turns: s.turns, closed: s.closed });
      if (k.place <= 0 && k.hold < 0) { // resting right out, no change in flux
        var use = Math.min(seconds, -k.hold); seconds -= use;
        k.points = k.points.concat([[k.t, k.f, 0], [k.t + use, k.f, 0]]); k.t += use; k.hold = k.hold + use > -1e-9 ? 0 : k.hold + use;
      }
      if (seconds > 1e-9) { var r = IND.run(k, seconds, s.time); k = r.track; if (r.done) k = Object.assign({}, k, { hold: -s.time / 2 }); }
      k = flip(k); return Object.assign({}, k, { kind: 'coil', place: SLIDE_IN.place(k.f) });
    }
  };

  // Field line of two poles at x = +1 (N) and -1 (S). deg is the angle it leaves N at. Along a line the cosines of its angles at the poles have a fixed sum.
  function poleLine(deg) {
    var a = deg * RAD, sum = 1 + Math.cos(a), mid = Math.acos(sum / 2), half = [], n = 26;
    for (var i = 1; i <= n; i++) { var u = i / n, f = a - (a - mid) * u * u, g = Math.acos(Math.min(1, sum - Math.cos(f))), k = 2 * Math.sin(f) / Math.sin(f + g); half.push([k * Math.cos(g) - 1, k * Math.sin(g)]); }
    return half.concat(half.slice(0, -1).reverse().map(function (q) { return [-q[0], q[1]]; })); // from N to S
  }

  /* ---------- the rig ---------- */
  window.createCoil = function (host, id) {
    var ECD = window.ECD || {}, solenoid = id === 'em-01' || id === 'em-03', turner = id === 'em-01', core3 = id === 'em-03', hand = id === 'em-02', wave = id === 'ac-01', renderer;
    // Null tells the lab to use its own labelled Canvas view.
    if (!T || !host || !WIRES[id] || (solenoid && !ECD.model) || (core3 && !ECD.inductance) || (hand && !ECD.induction)) return null;
    var lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), MODEL = ECD.model, IND = ECD.induction, LAW = ECD.inductance;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* stage and overlay */
    var css = document.createElement('style'), subject = '', act = null, acts = {}; // act: the linked machine on show, or null for the regular rig
    css.textContent = '.cl-stage{position:absolute;inset:0;overflow:hidden}.cl-stage canvas{position:absolute;display:block}.cl-stage canvas.cl-view{inset:0;width:100%;height:100%;cursor:grab}' +
      '.cl-lab{position:absolute;left:0;top:0;white-space:nowrap;padding:3px 8px;border-radius:5px;font:600 12px/1.35 ' + FONT + ';will-change:transform}' +
      '.cl-note{position:absolute;left:10px;top:8px;box-sizing:border-box;border-radius:7px;padding:6px 10px;font:500 12.5px/1.35 ' + FONT + '}.cl-note b{display:block;font-weight:700}.cl-note i{display:block;font-style:normal;opacity:.86}.cl-note span{display:block}' +
      '.cl-small .cl-lab{font-size:11px;padding:2px 6px}.cl-small .cl-note{left:6px;top:4px;padding:3px 8px;font-size:11.5px;line-height:1.3}' +
      '.cl-dark{color:#f1e9e2}.cl-light{color:#1b2126}.cl-dark svg.cl-lines{color:#d99a6c}.cl-light svg.cl-lines{color:#3a444c}' +
      '.cl-dark :is(.cl-lab,.cl-note){background:rgba(14,18,22,.88);box-shadow:inset 0 0 0 1px rgba(214,140,88,.42)}.cl-light :is(.cl-lab,.cl-note){background:rgba(255,255,255,.93);box-shadow:inset 0 0 0 1px rgba(30,40,48,.24)}' +
      '.cl-sjg{color:#f5f4f0}.cl-sjg :is(.cl-lab,.cl-note){background:rgba(28,28,28,.92);box-shadow:inset 0 0 0 1px rgba(213,182,118,.6)}.cl-sjg svg.cl-lines{color:#d5b676}' +
      '.cl-sjg::before{content:"";position:absolute;inset:0;pointer-events:none;background:conic-gradient(from 140deg at 50% -14%,transparent 0,rgba(190,232,226,.13) 13deg,transparent 25deg,transparent 29deg,rgba(190,232,226,.17) 40deg,transparent 51deg,transparent 55deg,rgba(190,232,226,.13) 67deg,transparent 80deg),repeating-linear-gradient(90deg,rgba(0,20,22,.16) 0,rgba(0,20,22,0) 1.2%,rgba(245,244,240,.02) 11.8%,rgba(0,20,22,.16) 12.5%);-webkit-mask-image:linear-gradient(#000 40%,transparent 78%);mask-image:linear-gradient(#000 40%,transparent 78%)}';
    var stage = document.createElement('div'); stage.className = 'cl-stage';
    var el = renderer.domElement; el.className = 'cl-view'; el.setAttribute('role', 'img');
    var ABOUT = { 'em-01': 'Interactive 3D coil on a steel core with a compass on its field line', 'em-02': 'Interactive 3D coil on a shaft between two magnet poles, with slip rings, a load and a switch', 'em-03': 'Interactive 3D coil on a hollow tube with an iron core that slides in and out', 'ac-01': 'Interactive 3D single-turn coil between two poles, linked to a sine wave' }[id];
    el.setAttribute('aria-label', ABOUT);
    function div(name, parent) { var o = document.createElement('div'); o.className = name; parent.appendChild(o); return o; }
    host.appendChild(css); host.appendChild(stage); stage.appendChild(el);
    var layer = div('cl-layer', stage); layer.setAttribute('aria-hidden', 'true'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    var sheet = null, pen = null;
    if (!turner) { sheet = document.createElement('canvas'); sheet.className = 'cl-plot'; layer.appendChild(sheet); pen = sheet.getContext('2d'); }
    var NS = 'http://www.w3.org/2000/svg';
    function shape(tag, attrs, parent) { var o = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { o.setAttribute(k, attrs[k]); }); parent.appendChild(o); return o; }
    var svg = shape('svg', { 'class': 'cl-lines' }, layer); svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible';
    var note = div('cl-note', layer), noteText = '';
    function say(rows) { // rows: [tag name, words]
      var key = JSON.stringify(rows); if (key === noteText) return; noteText = key; note.textContent = '';
      rows.forEach(function (r) { if (!r[1]) return; var o = document.createElement(r[0]); o.textContent = r[1]; note.appendChild(o); });
    }

    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 90), AXIS = new T.Vector3(0, 1, 0);
    var HOME = (solenoid ? new T.Vector3(0, 0.36, 1) : hand ? new T.Vector3(0.32, 0.4, 1) : new T.Vector3(0.42, 0.34, 1)).normalize();
    var controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.62;
    if (turner) controls.minAzimuthAngle = controls.maxAzimuthAngle = 0; // s.angle turns this model
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* materials. Pole red and blue, copper and steel stay the same in every style */
    var tx = textures(), all = [], AMBER = '#ff9a1f';
    tx.plates.repeat.set(1, 2.2);
    function mat(o, physical) { o.vertexColors = true; var m = physical ? new T.MeshPhysicalMaterial(o) : new T.MeshStandardMaterial(o); all.push(m); return m; }
    function basic(o) { o.toneMapped = false; o.vertexColors = true; var m = new T.MeshBasicMaterial(o); all.push(m); return m; }
    function pole(colour) { return mat({ color: colour, metalness: 0.25, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.18 }, true); }
    var M = {
      copper: mat({ color: '#c9713f', metalness: 1, roughness: 0.2, clearcoat: 0.85, clearcoatRoughness: 0.12, emissive: '#ff5a12', emissiveIntensity: 0 }, true),
      cast: mat({ color: '#9a9fa4', metalness: 0.86, roughness: 0.46, bumpMap: tx.cast, bumpScale: 0.55 }),
      steel: mat({ color: '#d6d9dc', metalness: 1, roughness: 0.27, bumpMap: tx.turned, bumpScale: 0.35 }),
      core: mat({ color: '#b4babf', metalness: 0.86, roughness: 0.38, map: tx.plates }),
      brass: mat({ color: '#d9ad55', metalness: 1, roughness: 0.24 }),
      carbon: mat({ color: '#2a2c2f', metalness: 0.2, roughness: 0.7 }),
      resin: mat({ color: '#2b3035', metalness: 0.05, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3 }, true),
      ceramic: mat({ color: '#e7dcc6', metalness: 0, roughness: 0.55 }),
      clear: mat({ color: '#dfeaf0', metalness: 0, roughness: 0.08, transparent: true, opacity: 0.24, side: T.DoubleSide, depthWrite: false, clearcoat: 1 }, true),
      stand: mat({ color: '#4a5056', metalness: 0.7, roughness: 0.5 }),
      north: pole('#b9202b'), south: pole('#1f4b9c'), capA: pole('#9aa1a6'), capB: pole('#9aa1a6'),
      skin: mat({ color: '#c98d68', metalness: 0, roughness: 0.62 }), cuff: mat({ color: '#1f2b45', metalness: 0, roughness: 0.85 }), lamp: mat({ color: '#fff0c8', metalness: 0, roughness: 0.15, transparent: true, opacity: 0.55, emissive: '#ffb12e', emissiveIntensity: 0 }),
      white: mat({ color: '#f6f7f8', metalness: 0.05, roughness: 0.4 }), knob: mat({ color: '#b32219', metalness: 0.1, roughness: 0.35, clearcoat: 0.6 }, true),
      current: basic({ color: '#fff3d6', transparent: true }), volts: basic({ color: '#c3a8ff', transparent: true }), arrow: basic({ color: '#35d6dc', transparent: true }), turn: basic({ color: '#ffa550' }),
      strong: basic({ color: '#35d6dc', transparent: true, opacity: 0.9, depthWrite: false }), weak: basic({ color: '#35d6dc', transparent: true, opacity: 0.22, depthWrite: false }),
      tint: basic({ color: '#35d6dc', transparent: true, opacity: 0.1, side: T.DoubleSide, depthWrite: false }),
      letters: basic({ map: tx.letters, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), mark: basic({ color: '#14181b', side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }),
      blob: basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false })
    };
    // Compass parts always draw on top, because the field line runs inside the steel core for part of the way.
    function over(colour) { return basic({ color: colour, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide }); }
    if (turner) { M.dialRim = over('#c9973f'); M.dialFace = over('#fbfbf8'); M.dialNorth = over('#c4232e'); M.dialSouth = over('#1f4b9c'); M.dialPin = over('#14181b'); }
    var LOOPMATS = []; if (solenoid) for (var li0 = 0; li0 < 6; li0++) LOOPMATS.push(basic({ color: '#35d6dc', transparent: true, opacity: 0, depthWrite: false }));
    if (turner) M.trace = basic({ color: '#35d6dc', transparent: true, opacity: 0, depthWrite: false });
    M.floor = new T.ShadowMaterial({ opacity: 0.4, depthWrite: false }); all.push(M.floor);

    /* groups. body holds the machine, and each named group can move apart from it */
    var body = new T.Group(), G = {}, SHIFT = {}; body.name = 'body'; scene.add(body);
    function group(name, parent, apart) { var g = G[name] = new T.Group(); g.name = name; (parent || body).add(g); if (apart) SHIFT[name] = new T.Vector3().fromArray(apart); return g; }
    function add(parent, list, material, cast) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : plainTint(list), material); m.castShadow = cast !== false; m.receiveShadow = cast !== false; parent.add(m); return m; }
    function plainTint(g) { return g.attributes.color ? g : tint(g); }
    // A pool of small arrowheads, placed one by one. The cone starts along +Y.
    var UP = new T.Vector3(0, 1, 0), qt = new T.Quaternion(), sz = new T.Vector3(), mx = new T.Matrix4(), pp = new T.Vector3(), dd = new T.Vector3();
    function darts(parent, most, material, name, order) {
      var head = tint(cyl(0.5, 0, 1.1, 14)), im = new T.InstancedMesh(head, material, most); im.name = name; im.count = 0; im.frustumCulled = false; if (order) im.renderOrder = order; parent.add(im);
      return {
        mesh: im, start: function () { im.count = 0; }, end: function () { im.instanceMatrix.needsUpdate = true; im.visible = im.count > 0; },
        put: function (pos, dir, way, size) { if (im.count >= most) return; dd.copy(dir).multiplyScalar(way); qt.setFromUnitVectors(UP, dd.normalize()); sz.setScalar(size); im.setMatrixAt(im.count++, mx.compose(pos, qt, sz)); }
      };
    }
    // N or S painted flat on a face. which 0 = N, 1 = S.
    function letter(which, size) { var g = new T.PlaneGeometry(size, size), uv = g.attributes.uv; for (var i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) / 2 + which / 2); return g; }
    function hit(parent, geometry, name) { var m = new T.Mesh(geometry, M.floor); m.visible = false; m.name = name; parent.add(m); return m; } // only ever used to find a finger

    /* ================= solenoid: LESSON-EM-01 and LESSON-EM-03 ================= */
    var loops = [], windings = {}, wound = '', flow = null, push = null, heads = null, compass = null, needle = null, caps = null, coreHit = null, compassHit = null;
    var ROD = core3 ? { half: 1.6, r: 0.44 } : { half: 1.5, r: 0.48 };
    // Same turning sense as math/model.js: seen from the +x end, plus current runs anticlockwise. Starts and ends at the bottom.
    function onCoil(theta, n, r) { return [-HALF + 2 * HALF * theta / (TAU * n), -r * Math.cos(theta), -r * Math.sin(theta)]; }
    function turnsOf(s) { return core3 ? s.turns / LAW.PER_LOOP : MODEL.COIL.drawnTurns; }
    function thickness(n) { return Math.min(0.1, HALF / n * 0.8); }
    function buildWinding(n, cut) {
      var r = thickness(n), R = TUBE + 0.012 + r, per = lite ? 26 : 38, out = [], run = [], k, i;
      var into = rounded([[-HALF, FLOOR + 0.27, 0.36], [-HALF, -R - 0.02, 0.36], [-HALF, -R, 0]], 0.2, 6), away = rounded([[HALF, -R, 0], [HALF, -R - 0.02, -0.36], [HALF, FLOOR + 0.27, -0.36]], 0.2, 6);
      function piece(a, b) { var steps = Math.round((b - a) / TAU * per); for (i = 0; i <= steps; i++) run.push(onCoil(a + (b - a) * i / steps, n, R)); }
      function close() { out.push(wire(run, r, lite ? 8 : 12, false)); run = []; }
      run = into.slice(0, -1);
      if (!cut) { piece(0, n * TAU); run = run.concat(away.slice(1)); close(); }
      else { for (k = 0; k < n; k++) { piece(k * TAU, k * TAU + Math.PI); close(); } run = away; close(); }
      return { mesh: null, geometry: merge(out), r: r, R: R, n: n };
    }
    function useWinding(n, cut) {
      var key = n + (cut ? 'c' : 'f'); if (wound === key) return windings[key];
      if (!windings[key]) { var w = windings[key] = buildWinding(n, cut); w.mesh = add(G.winding, w.geometry, M.copper); w.mesh.name = 'winding' + key; if (cut) cutSigns(w); }
      Object.keys(windings).forEach(function (k) { var w = windings[k], on = k === key; w.mesh.visible = on; if (w.signs) w.signs.visible = on; });
      G.tubeFull.visible = !cut; G.tubeCut.visible = cut; wound = key; return windings[key];
    }
    // Dot and cross on every cut face. The faces look towards +z of the model. Plus current comes out at the top and goes in at the bottom.
    function cutSigns(w) {
      w.signs = new T.Group(); w.signs.name = 'cutSigns'; G.winding.add(w.signs); w.dots = [];
      [1, -1].forEach(function (row) { // 1 = top faces, -1 = bottom faces
        var dot = [], cross = [], k, z = 0.006;
        for (k = 0; k < w.n; k++) {
          var c = onCoil(row > 0 ? k * TAU + Math.PI : (k + 1) * TAU, w.n, w.R);
          dot.push(shift(new T.CircleGeometry(w.r * 0.36, 16), c[0], c[1], z));
          [1, -1].forEach(function (d) { var bar = new T.PlaneGeometry(w.r * 1.35, w.r * 0.26); bar.rotateZ(d * Math.PI / 4); cross.push(shift(bar, c[0], c[1], z)); });
        }
        w.dots.push({ row: row, dot: add(w.signs, dot, M.mark, false), cross: add(w.signs, cross, M.mark, false) });
      });
    }
    function buildSolenoid() {
      group('base', null, [0, -1.15, 0]); group('bobbin', null, [0, 0, 0]); group('winding', null, [0, 2.0, 0]); group('core', null, [0, -1.55, 0]); group('field'); group('tubeFull', G.bobbin); group('tubeCut', G.bobbin);
      /* turntable with a mark each 30 degrees, legs, saddles and terminals */
      var disc = [upright(lathe([[FLOOR, 0], [FLOOR, 1.72], [FLOOR + 0.03, 1.76], [FLOOR + 0.09, 1.76], [FLOOR + 0.12, 1.72], [FLOOR + 0.12, 0]], 96))], ticks = [], legs = [], posts = [], blocks = [], a;
      for (a = 0; a < 360; a += 30) { var t = block(a % 90 ? 0.13 : 0.22, 0.012, 0.028, a % 90 ? 1.62 : 1.575, FLOOR + 0.124, 0, 0.004); t.rotateY(a * RAD); ticks.push(t); }
      [-1, 1].forEach(function (e) {
        legs.push(block(0.14, 1.2, 0.3, e * 1.0, FLOOR + 0.72, 0), block(0.34, 0.1, 0.62, e * 1.0, FLOOR + 0.16, 0));
        // The saddle hugs the tube between the winding and the end cheek.
        legs.push(sweep(rect(e * 1.335 - 0.05, e * 1.335 + 0.05, 0.9, 1.02, 0.01), 235, 305, 18, 'all'), block(0.1, 0.12, 0.4, e * 1.335, -1.06, 0), block(0.42, 0.1, 0.24, e * 1.18, -1.1, 0));
        blocks.push(block(0.34, 0.16, 0.34, e * HALF, FLOOR + 0.2, -e * 0.36, 0.03));
        posts.push(shift(upright(lathe(rect(-0.07, 0.07, 0, 0.075, 0.015), 24)), e * HALF, FLOOR + 0.33, -e * 0.36), shift(flat(cyl(0.11, 0.11, 0.06, 6)), e * HALF, FLOOR + 0.31, -e * 0.36));
      });
      add(G.base, disc, M.stand); add(G.base, ticks, M.white, false); add(G.base, legs, M.resin); add(G.base, blocks, M.resin); add(G.base, posts, M.brass);
      /* bobbin: clear tube with nylon cheeks, whole and cut in half */
      [['tubeFull', 0, 360], ['tubeCut', -90, 90]].forEach(function (p) {
        var n = p[2] - p[1] > 200 ? 72 : 36, cheeks = [];
        add(G[p[0]], sweep(rect(-1.36, 1.36, BORE, TUBE, 0.01), p[1], p[2], n, 'all'), M.clear, false).renderOrder = 3;
        [-1, 1].forEach(function (e) { cheeks.push(sweep(rect(e * 1.335 - 0.045, e * 1.335 + 0.045, BORE - 0.02, 0.9, 0.02), p[1], p[2], n, 'all')); });
        add(G[p[0]], cheeks, M.resin);
      });
      /* round core built from flat steel sheets, with a coloured pole face at each end */
      var rod = lathe(rect(-ROD.half, ROD.half, 0, ROD.r, 0.02), 96), uv = rod.attributes.uv, po = rod.attributes.position;
      for (a = 0; a < uv.count; a++) uv.setXY(a, po.getX(a), po.getY(a));
      add(G.core, rod, M.core).name = 'coreRod'; coreHit = hit(G.core, alongX(cyl(0.62, 0.62, 3.4, 12)), 'coreHit');
      caps = {};
      [['A', 1], ['B', -1]].forEach(function (e) {
        var c = alongX(cyl(ROD.r * 0.93, ROD.r * 0.93, 0.02, 48)); c.translate(e[1] * (ROD.half + 0.008), 0, 0); caps[e[0]] = { cap: add(G.core, c, M['cap' + e[0]], false), N: null, S: null };
        ['N', 'S'].forEach(function (p, k) { var g = letter(k, 0.62); g.rotateY(e[1] * Math.PI / 2); g.translate(e[1] * (ROD.half + 0.024), 0, 0); var m = caps[e[0]][p] = add(G.core, g, M.letters, false); m.visible = false; m.renderOrder = 4; });
      });
      /* field: the loops of math/model.js, spun around the coil. Stretched a little to suit a longer core */
      var planes = 6, wide = ROD.half / MODEL.COIL.coreHalf;
      MODEL.coilLoops().forEach(function (loop, i) {
        var list = [], tr = null, line = loop.map(function (p) { return [p[0] * wide, p[1]]; });
        for (var m = 0; m < planes; m++) (function (m) {
          var ca = Math.cos(m * 60 * RAD), sa = Math.sin(m * 60 * RAD), pts = line.map(function (p) { return [p[0], p[1] * ca, p[1] * sa]; });
          var g = wire(pts, i < 3 ? 0.016 : 0.013, 5, false, true);
          if (turner && i === MODEL.TRACE_LOOP && !m) tr = g; else list.push(g);
          loops.push({ loop: i, plane: m, pts: pts, buried: loop.map(MODEL.inCore) });
        })(m);
        add(G.field, list, LOOPMATS[i], false).name = 'fieldLoop' + i; if (tr) add(G.field, tr, M.trace, false).name = 'traceLine';
      });
      heads = darts(G.field, 24, M.arrow, 'fieldHeads'); flow = darts(G.winding, 64, M.current, 'currentArrows'); push = darts(G.winding, 24, M.volts, 'emfArrows');
      if (turner) {
        compass = new T.Group(); compass.name = 'compass'; G.field.add(compass); needle = new T.Group(); compass.add(needle);
        function dial(g, m, order, parent) { var o = add(parent || compass, g, m, false); o.renderOrder = order; return o; }
        dial(new T.RingGeometry(0.235, 0.29, 48), M.dialRim, 20); dial(new T.CircleGeometry(0.24, 48), M.dialFace, 21);
        var tick = []; for (a = 0; a < 360; a += 45) { var tk = new T.PlaneGeometry(0.035, 0.012); tk.translate(0.212, 0, 0); tk.rotateZ(a * RAD); tick.push(tk); } dial(tick, M.dialPin, 22);
        // The needle lies along +X of the compass, and the compass is turned so +X is the field direction.
        function half(w) { var g = new T.BufferGeometry(), x = w * 0.2; g.setAttribute('position', new T.Float32BufferAttribute([x, 0, 0, 0, w * 0.052, 0, 0, -w * 0.052, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2)); return g; }
        dial(half(1), M.dialNorth, 23, needle).name = 'needleNorth'; dial(half(-1), M.dialSouth, 23, needle).name = 'needleSouth'; dial(new T.CircleGeometry(0.025, 16), M.dialPin, 24);
        compassHit = hit(compass, new T.SphereGeometry(0.42, 12, 8), 'compassHit');
      }
    }
    var toEye = new T.Vector3(), ex = new T.Vector3(), ey = new T.Vector3(), ez = new T.Vector3(), basis = new T.Matrix4(), inv = new T.Matrix4();
    function eyeIn(object, at) { return toEye.copy(camera.position).applyMatrix4(inv.copy(object.matrixWorld).invert()).sub(at); }
    function placeCompass() { // face the viewer as far as possible while the needle keeps its true direction in space
      if (!compass || !compass.visible) return;
      ex.copy(compass.userData.along); ez.copy(eyeIn(compass.parent, compass.position)).addScaledVector(ex, -toEye.dot(ex)); if (ez.lengthSq() < 1e-4) ez.set(0, 0, 1); ez.normalize(); ey.crossVectors(ez, ex);
      compass.quaternion.setFromRotationMatrix(basis.makeBasis(ex, ey, ez)); compass.updateMatrixWorld(true);
    }
    function ghost(opacity) { var m = M.core, see = opacity < 0.999; if (m.transparent !== see) { m.transparent = see; m.needsUpdate = true; } m.opacity = opacity; }
    var AT = new T.Vector3(), DIR = new T.Vector3();
    // Little arrows on the copper. offset is in turns, so moving it slides them along the wire.
    function rideCoil(pool, w, cut, way, size, offset, odd) { // odd: 0 or 1 keeps to every second turn
      if (!way || size <= 0) return;
      for (var c = -9; c < w.n * 3 + 9; c++) {
        var th = (c / 3 + offset) * TAU; if ((odd !== undefined && (Math.floor(th / TAU) % 2 + 2) % 2 !== odd) || th < 0.15 || th > w.n * TAU - 0.15 || (cut && Math.sin(th) < 0.12)) continue;
        var p = onCoil(th, w.n, w.R + w.r * 0.92); AT.set(p[0], p[1], p[2]); DIR.set(HALF / (Math.PI * w.n), (w.R) * Math.sin(th), -(w.R) * Math.cos(th)).normalize(); pool.put(AT, DIR, way, size);
      }
    }
    function showField(circ, level, turn, calm) {
      G.field.visible = !!circ && calm > 0.02; if (!G.field.visible) return;
      var flip = circ < 0 ? -1 : 1; heads.start();
      LOOPMATS.forEach(function (m, i) { m.opacity = clamp(level - i, 0, 1) * 0.78 * calm; }); if (M.trace) M.trace.opacity = calm; M.arrow.opacity = calm;
      G.field.children.forEach(function (c) { if (/^(fieldLoop|traceLine)/.test(c.name)) { c.scale.x = flip; c.visible = c.material.opacity > 0.01; } });
      loops.forEach(function (l) {
        if (l.loop % 2) return; var seen = turner && l.loop === MODEL.TRACE_LOOP && !l.plane ? 1 : clamp(level - l.loop, 0, 1); if (seen < 0.35) return;
        var share = ((turn / 360 + l.plane / 6 + l.loop * 0.13) % 1 + 1) % 1, n = Math.max(1, Math.floor(share * (l.pts.length - 1))); if (l.buried[n]) return;
        var a = l.pts[n - 1], b = l.pts[n]; AT.set(b[0] * flip, b[1], b[2]); DIR.set((b[0] - a[0]) * flip, b[1] - a[1], b[2] - a[2]).normalize(); heads.put(AT, DIR, 1, 0.13 * seen);
      });
      heads.end();
    }
    function showSolenoid(s, d, e, view) {
      var circ = core3 ? (d.amps >= 0.005 ? 1 : 0) : d.circ, calm = 1 - smooth(clamp(e * 1.6, 0, 1)), cut = !!view.cutaway, w = useWinding(turnsOf(s), cut), share = core3 ? d.amps / LAW.LIMITS.amps.max : d.ampsShown / MODEL.LIMITS.amps.max;
      flow.start(); push.start();
      var size = w.r * (0.9 + 0.7 * Math.sqrt(clamp(share, 0, 1)));
      if (core3) {
        // Current arrows and back-EMF arrows ride on different turns, so both can be read. The clock is the lesson time.
        rideCoil(flow, w, cut, calm > 0.98 ? circ : 0, size, 2 * s.t / LAW.MODES[s.mode].span, 0);
        rideCoil(push, w, cut, calm > 0.98 ? d.push : 0, w.r * (1.35 + 0.9 * Math.sqrt(clamp(Math.abs(d.emf) / LAW.range(s.mode), 0, 1))), 0, 1);
        showField(circ, 6 * Math.sqrt(LAW.fluxShare(s, d.amps)), 720 * s.t / LAW.MODES[s.mode].span, calm);
        var going = s.core === 'iron' ? 1 - s.swap : s.swap, slid = smooth(clamp(going, 0, 1)); // the same slide as viz3d/core-rig.js
        G.core.visible = going < 1; G.core.position.x = SLIDE * slid; ghost(clamp((1 - going) * 2.5, 0, 1));
      } else {
        rideCoil(flow, w, cut, calm > 0.98 ? circ : 0, size, circ * s.angle / 360);
        showField(circ, MODEL.coilLevel(d.mmf), s.angle, calm);
        var tr = MODEL.coilTrace(s.trace, s.dir); compass.visible = !!circ; compass.position.set(tr.x, tr.y, 0); compass.userData.along = new T.Vector3(tr.tx, tr.ty, 0).normalize();
        ghost(circ && tr.inside && calm > 0.5 ? 0.3 : 1); body.rotation.y = -s.angle * RAD;
        ['A', 'B'].forEach(function (k) { caps[k].cap.material.color.set(d.poles[k] === 'N' ? '#b9202b' : d.poles[k] === 'S' ? '#1f4b9c' : '#9aa1a6'); });
      }
      ['A', 'B'].forEach(function (k) { var p = core3 ? '' : d.poles[k]; caps[k].cap.visible = !core3; caps[k].N.visible = p === 'N'; caps[k].S.visible = p === 'S'; });
      flow.end(); push.end(); M.copper.emissiveIntensity = 0.16 * clamp(share, 0, 1) * (circ ? 1 : 0);
      if (cut) w.dots.forEach(function (o) { o.dot.visible = o.row * circ > 0; o.cross.visible = o.row * circ < 0; });
    }

    /* ================= coil between poles: LESSON-EM-02 and LESSON-AC-01 =================
       Built once in the EM-02 position: shaft upright, N on the left, S on the right, field towards +x.
       AC-01 lays the same machine down so N is above, S is below and the slip rings face the viewer. */
    var rotor = null, coilPath = null, wireFlow = null, outFlow = null, outPath = null, lines = [], blade = null, own = null, turnArrow = null, coilHit = null, switchHit = null;
    var END = wave ? 1 : -1, BACK = wave ? 1 : -1; // slip ring end along the shaft, and the side the iron frame stands on
    function buildMachine() {
      if (wave) body.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, -1, 0), new T.Vector3(0, 0, 1), new T.Vector3(-1, 0, 0)));
      group('yoke', null, [0, 0, BACK * 1.0]); group('northPole', null, [-0.85, 0, 0]); group('southPole', null, [0.85, 0, 0]); group('rotor', null, wave ? [0, 1.1, 0] : [0, 0.9, 0]); group('field');
      group('base', scene, wave ? [0, -1.0, 0] : [0, -0.55, 0]); rotor = new T.Group(); rotor.name = 'turning'; G.rotor.add(rotor);
      /* flat pole faces, because the lesson uses an even field */
      [[-1, 'northPole', M.north, 0], [1, 'southPole', M.south, 1]].forEach(function (p) {
        var g = G[p[1]], x = p[0] * (NEAR + FAR) / 2, wide = FAR - NEAR; add(g, [block(wide - 0.1, 1.68, 1.44, x + p[0] * 0.05, 0, 0, 0.05)], p[2]);
        add(g, [block(0.1, 1.62, 1.38, p[0] * (NEAR + 0.05), 0, 0, 0.02)], M.steel);
        if (!wave) add(g, [block(0.5, 1.1, 0.9, p[0] * 1.53, -1.4, 0, 0.03), block(0.7, 0.1, 1.1, p[0] * 1.53, -1.965, 0, 0.03)], M.resin);
        // Letters on the front and on the outer face, the right way up for the way this lesson stands.
        [[0, 0.73, 0], [Math.PI, -0.73, 0]].forEach(function (f) { var l = letter(p[3], 0.62); if (wave) return; l.rotateY(f[0]); l.translate(p[0] * 1.57, 0, f[1]); add(g, l, M.letters, false).renderOrder = 4; });
        if (wave) { var l = letter(p[3], 0.62); l.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(-1, 0, 0), new T.Vector3(0, 1, 0))); l.translate(p[0] * 1.57, 0.85, 0); add(g, l, M.letters, false).renderOrder = 4; }
      });
      /* iron frame that joins the backs of the poles */
      add(G.yoke, [block(3.9, 1.3, 0.3, 0, 0, BACK * 1.42, 0.05)].concat([-1, 1].map(function (e) { return block(0.42, 1.3, 0.56, e * 1.74, 0, BACK * 1.0, 0.04); })), M.cast);

      /* shaft, sleeve, slip rings and handwheel */
      var low = wave ? -1.95 : -1.8, high = wave ? 1.62 : 1.2;
      add(rotor, upright(lathe([[low, 0], [low, 0.05], [low + 0.02, 0.07], [high - 0.02, 0.07], [high, 0.05], [high, 0]], 48)), M.steel).name = 'shaft';
      function band(y, h, r0, r1) { return upright(lathe(rect(y - h / 2, y + h / 2, r0, r1, 0.012), 64)); }
      add(rotor, [band(END * 1.23, 0.56, 0.06, 0.175), band(0, 0.34, 0.06, 0.12)].concat([-1, 1].map(function (e) { return block(0.08, 0.07, WIDE * 2 - 0.02, 0, e * (TALL - 0.09), 0, 0.02); })), M.resin);
      add(rotor, RING.map(function (y) { return band(END * y, 0.13, 0.17, RINGR); }), M.brass).name = 'slipRings';
      if (hand) { var spokes = [band(1.16, 0.12, 0.06, 0.13)]; for (var q = 0; q < 3; q++) { var sp = block(0.42, 0.04, 0.05, 0.27, 1.16, 0, 0.015); sp.rotateY(q * 120 * RAD); spokes.push(sp); } var rim = new T.TorusGeometry(0.48, 0.045, 14, 64); rim.rotateX(Math.PI / 2); rim.translate(0, 1.16, 0); add(rotor, spokes, M.steel); add(rotor, rim, M.resin); }

      /* the coil. The marked side sits at local -z. Plus runs along the marked side towards the top (EM-02) or the viewer (AC-01) */
      function z(side) { return -side; }
      var far = [0, END * RING[1], z(0.13)], near = [0, END * RING[0], z(-0.13)], e = END * TALL;
      var tour = END < 0 ? [far, [0, e, z(0.13)], [0, e, z(WIDE)], [0, -e, z(WIDE)], [0, -e, z(-WIDE)], [0, e, z(-WIDE)], [0, e, z(-0.13)], near]
        : [near, [0, e, z(-0.13)], [0, e, z(-WIDE)], [0, -e, z(-WIDE)], [0, -e, z(WIDE)], [0, e, z(WIDE)], [0, e, z(0.13)], far];
      var smoothTour = rounded(tour, 0.12, 6), r = wave ? 0.052 : 0.036, copper = [wire(smoothTour, r, lite ? 8 : 12, false)]; coilPath = walker(smoothTour);
      if (hand) [-0.076, 0.076].forEach(function (x) { // more turns of the same coil, tied beside the first
        var ring = rounded([[x, 0, z(WIDE)], [x, TALL, z(WIDE)], [x, TALL, z(-WIDE)], [x, -TALL, z(-WIDE)], [x, -TALL, z(WIDE)], [x, 0, z(WIDE)]], 0.12, 6); ring.pop(); copper.push(wire(ring, r, lite ? 8 : 12, true));
      });
      if (wave) copper.forEach(function (g) { g = tint(g); var c = g.attributes.color, p = g.attributes.position; for (var i = 0; i < c.count; i++) if (p.getZ(i) > 0) c.setXYZ(i, 0.42, 0.36, 0.34); }); // side B is darker
      add(rotor, copper, M.copper).name = 'coil';
      add(rotor, shift(band(0, hand ? 0.24 : 0.12, 0, hand ? 0.13 : 0.085), 0, hand ? 0.22 : -0.3, z(WIDE)), M.white).name = 'markedSide';
      var pane = new T.PlaneGeometry(WIDE * 2 - 0.1, TALL * 2 - 0.1); pane.rotateY(Math.PI / 2); var tinted = add(rotor, pane, M.tint, false); tinted.name = 'fluxPane'; tinted.renderOrder = 6;
      wireFlow = darts(rotor, 18, wave ? M.volts : M.current, wave ? 'emfArrows' : 'currentArrows');
      if (hand) { own = new T.Group(); own.name = 'ownField'; rotor.add(own); add(own, [alongX(cyl(0.028, 0.028, 0.5, 14)), shift(alongXForward(cyl(0.1, 0, 0.24, 20)), 0.36, 0, 0)], M.arrow, false); }
      coilHit = hit(rotor, shift(cyl(1.0, 1.0, hand ? 2.2 : 1.7, 16), 0, hand ? 0.2 : 0, 0), 'coilHit');

      /* even field from N to S. Lines through the coil are drawn strong */
      [-0.62, -0.31, 0, 0.31, 0.62].forEach(function (zz) {
        [-0.46, 0, 0.46].forEach(function (y) {
          var stem = alongX(cyl(0.011, 0.011, 2 * NEAR, 8)), tips = [-0.72, 0.8].map(function (x) { return shift(alongXForward(cyl(0.045, 0, 0.14, 12)), x, 0, 0); }), m = add(G.field, [stem].concat(tips), M.weak, false);
          m.position.set(0, y, zz); m.name = 'line'; lines.push({ mesh: m, z: zz });
        });
      });
      /* which way it turns. Plus is anticlockwise seen from the top end of the shaft */
      turnArrow = new T.Group(); turnArrow.name = 'turnArrow'; G.rotor.add(turnArrow); var TR = hand ? 0.64 : 1.02, arc = [], spread = hand ? 100 : 46, i;
      for (i = 0; i <= 24; i++) { var th = (hand ? 90 : 180) * RAD + (i / 24 - 0.5) * spread * RAD; arc.push([TR * Math.sin(th - (hand ? 90 : 0) * RAD), 0, TR * Math.cos(th - (hand ? 90 : 0) * RAD)]); }
      var tip = cyl(0.1, 0, 0.24, 18), last = arc[24], prev = arc[23], way = new T.Vector3(last[0] - prev[0], 0, last[2] - prev[2]).normalize(); tip.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, way)); tip.translate(last[0], 0, last[2]);
      add(turnArrow, [wire(arc, 0.03, 8, false), tip], M.turn, false); turnArrow.position.y = hand ? 1.34 : TALL + 0.14;

      /* brushes, stands and the outside circuit, built in the room */
      var brass = [], carbon = [], resin = [], steel = [], deck = hand ? -2.02 : -2.12, w = hand ? 1 : -1;
      RING.forEach(function (y, n) {
        var X = w * 0.66, P = hand ? [X, END * y, n ? 0.13 : -0.13] : [X, 0, y], zc = hand ? 0 : y, yc = hand ? END * y : 0;
        carbon.push(block(0.14, 0.09, 0.1, w * (RINGR + 0.065), yc, zc, 0.012)); brass.push(block(0.2, 0.13, 0.14, w * 0.39, yc, zc, 0.02));
        steel.push(block(0.24, 0.03, 0.05, w * 0.55, yc, zc, 0.01)); if (hand) steel.push(block(0.05, 0.03, 0.18, X, yc, P[2] / 2, 0.01));
        steel.push(block(0.055, P[1] - deck, 0.055, P[0], (P[1] + deck) / 2, P[2], 0.012)); resin.push(block(0.2, 0.12, 0.2, P[0], deck + 0.06, P[2], 0.03));
      });
      if (hand) {
        resin.push(shift(cyl(0.3, 0.22, 0.24, 36), 0, deck + 0.12, 0)); steel.push(shift(upright(lathe(rect(-0.05, 0.05, 0.075, 0.15, 0.012), 40)), 0, deck + 0.27, 0));
        add(G.base, block(4.3, 0.14, 3.5, 0, deck - 0.07, 0.35, 0.05), M.stand);
        /* load and knife switch */
        var Y = deck + 0.03, F = 1.55; add(G.base, [shift(alongX(cyl(0.11, 0.11, 0.62, 28)), 0.35, deck + 0.22, F)], M.ceramic); 
        var coilWire = []; for (i = 0; i <= 90; i++) coilWire.push([0.35 - 0.26 + 0.52 * i / 90, deck + 0.22 + 0.118 * Math.cos(i * 0.62), F + 0.118 * Math.sin(i * 0.62)]);
        [0.05, 0.65].forEach(function (x) { brass.push(block(0.05, 0.24, 0.16, x, deck + 0.12, F, 0.012)); });
        resin.push(block(0.86, 0.06, 0.34, -0.62, deck + 0.03, F, 0.02)); [-0.9, -0.34].forEach(function (x) { brass.push(block(0.09, 0.16, 0.12, x, deck + 0.13, F, 0.015)); });
        blade = new T.Group(); blade.name = 'switchBlade'; blade.position.set(-0.9, deck + 0.18, F); G.base.add(blade); add(blade, block(0.6, 0.035, 0.07, 0.29, 0, 0, 0.012), M.brass); add(blade, shift(alongX(cyl(0.05, 0.06, 0.24, 20)), 0.7, 0, 0), M.knob);
        switchHit = hit(G.base, block(1.15, 0.8, 0.7, -0.6, deck + 0.3, F, 0.02), 'switchHit');
        /* outside circuit, in the direction plus current takes: near ring, load, switch, far ring */
        var ext = rounded([[0.66, Y, -0.13], [1.02, Y, -0.13], [1.02, Y, F], [0.65, Y, F], [0.05, Y + 0.02, F], [-0.34, Y + 0.02, F], [-0.9, Y + 0.02, F], [-1.2, Y, F], [-1.2, Y, 0.75], [0.66, Y, 0.75], [0.66, Y, 0.13]], 0.1, 5);
        var legA = [[0.66, Y, -0.13], [1.02, Y, -0.13], [1.02, Y, F], [0.65, Y, F]], legB = [[0.05, Y, F], [-0.34, Y, F]], legC = [[-0.9, Y, F], [-1.2, Y, F], [-1.2, Y, 0.75], [0.66, Y, 0.75], [0.66, Y, 0.13]];
        add(G.base, [wire(coilWire, 0.014, 6, false)].concat([legA, legB, legC].map(function (p) { return wire(p.length > 2 ? rounded(p, 0.1, 5) : p, 0.026, 8, false); })), M.copper); outPath = walker(ext); outFlow = darts(G.base, 14, M.current, 'loadArrows');
      } else {
        add(G.base, block(3.5, 0.14, 3.9, -0.1, deck - 0.07, -0.1, 0.05), M.stand); resin.push(block(1.5, 0.15, 1.3, 0, deck + 0.07, 0, 0.03));
        [-1.15, -1.7].forEach(function (zz) { resin.push(block(0.34, -deck - 0.12, 0.22, 0, (deck - 0.12) / 2, zz, 0.04)); var b = lathe(rect(-0.11, 0.11, 0.075, 0.2, 0.015), 48); b.rotateY(Math.PI / 2); steel.push(shift(b, 0, 0, zz)); });
      }
      add(G.base, brass, M.brass); add(G.base, carbon, M.carbon); add(G.base, resin, M.resin); add(G.base, steel, M.steel);
    }
    function alongXForward(g) { g.rotateZ(-Math.PI / 2); return g; } // the point faces +X
    function showMachine(s, d, e) {
      var calm = 1 - smooth(clamp(e * 1.6, 0, 1)), deg = hand ? s.coil.place * 90 : s.phase, reach = WIDE * Math.abs(Math.cos(deg * RAD)) - 0.02, k, linked = hand ? Math.abs(s.coil.f) : Math.abs(Math.cos(deg * RAD));
      rotor.rotation.y = deg * RAD; G.field.visible = calm > 0.02; M.strong.opacity = 0.9 * calm; M.weak.opacity = 0.2 * calm; M.tint.opacity = (0.05 + 0.26 * linked) * calm;
      lines.forEach(function (l) { var m = Math.abs(l.z) < reach ? M.strong : M.weak; if (l.mesh.material !== m) l.mesh.material = m; });
      var way = hand ? d.show : Math.abs(d.now) < d.peak * 0.005 ? 0 : Math.sign(d.now), size = hand ? 0.125 : 0.09 + 0.1 * Math.abs(d.now) / (d.peak || 1), fade = hand && d.past ? 0.5 : 1;
      wireFlow.start(); if (way && calm > 0.98) for (k = 0; k < 14; k++) { var at = (k + 0.5) / 14; coilPath(at, AT, DIR); wireFlow.put(AT, DIR, way, size); } wireFlow.end(); M.current.opacity = fade; M.volts.opacity = 1;
      if (hand) {
        outFlow.start(); if (way && calm > 0.98) for (k = 0; k < 9; k++) { outPath((k + 0.5) / 9, AT, DIR); AT.y += 0.01; outFlow.put(AT, DIR, way, 0.12); } outFlow.end();
        blade.rotation.z = s.closed ? 0 : 0.95; own.visible = !!way && calm > 0.98; own.scale.x = way || 1; M.arrow.opacity = fade; M.copper.emissiveIntensity = way ? 0.14 * fade : 0;
      }
      var turning = hand ? s.coil.move : 1; turnArrow.visible = !!turning && calm > 0.98; turnArrow.scale.x = turning < 0 ? -1 : 1; // mirrored, so it stays in front
    }

    /* ================= LESSON-AC-01 whiteboard points 4 and 5 =================
       The regular coil stays on show and keeps turning. These parts stand beside it only while one of those points is linked:
       4 two equal heaters, one on the coil's AC and one on DC. 5 the area under the wave and its average so far.
       Everything follows s and d. Nothing here is used by the EM lessons. */
    var extra = null, extras = {}, ACX = 3.3, ACDECK = -2.12, ACPEN = { ac: '#a94b12', dc: '#0a6a80', green: '#1c6b3c', ink: '#14232b' };
    var AC_PROPS = { 4: acHeat, 5: acAverage };
    function acPoint(view) { // shell/lab.js does not pass the point, so read it where shell/app.js keeps it
      var n = view.point === undefined ? Number(document.documentElement.dataset.linked) : view.point; return wave && AC_PROPS[n] ? n : 0;
    }
    function acBuild(n) {
      var o = { name: 'ac-' + n, root: new T.Group() }; o.root.name = 'linked-' + o.name; scene.add(o.root);
      add(o.root, block(3.1, 0.14, 1.5, ACX, ACDECK - 0.07, 0, 0.05), M.stand);
      add(o.root, [-1.1, 1.1].map(function (x) { return block(0.07, 1.9 - ACDECK, 0.06, ACX + x, (1.9 + ACDECK) / 2, -0.22, 0.012); }), M.steel);
      AC_PROPS[n](o); return o;
    }
    function acChoose(n) {
      var next = n ? extras[n] || (extras[n] = acBuild(n)) : null; if (next === extra) return false;
      if (extra) extra.root.visible = false; extra = next; if (extra) extra.root.visible = true;
      LABELS.forEach(function (l) { l.side = 0; }); el.setAttribute('aria-label', extra ? ABOUT + '. ' + extra.about : ABOUT); return true;
    }
    function acShift(e) { return [0.7 * e, G.base.position.y, 0]; } // Explode: out to the side, and down with the floor
    function acOutline(e) { var out = []; [1.75, 4.88].forEach(function (x) { [-2.26, 1.94].forEach(function (y) { [-0.75, 0.75].forEach(function (z) { out.push(new T.Vector3(x + 0.7 * e, y - 1.0 * e, z)); }); }); }); return out; }
    // A name plate with live words. It is redrawn only when they change.
    function acPlate(g, name, w, h, x, y, z) {
      var c = canvas(1024, Math.round(1024 * h / w), function () {}), q = c.getContext('2d'), t = tx['ac-' + name] = tex(c, true), shown = '';
      add(g, shift(new T.PlaneGeometry(w, h), x, y, z), basic({ map: t }), false).name = name;
      return function (left, right, colour, paper) {
        var id = [left, right, colour, paper].join('|'), tall = c.height, size = Math.round(tall * 0.66); if (id === shown) return; shown = id;
        function font() { q.font = '700 ' + size + 'px ' + FONT; }
        q.fillStyle = paper || '#f7f8f8'; q.fillRect(0, 0, 1024, tall); q.fillStyle = colour; q.textBaseline = 'middle'; font();
        while (size > 24 && q.measureText(left + right).width > (right ? 930 : 976)) { size -= 2; font(); }
        q.textAlign = right ? 'left' : 'center'; q.fillText(left, right ? 24 : 512, tall * 0.53); if (right) { q.textAlign = 'right'; q.fillText(right, 1000, tall * 0.53); }
        t.needsUpdate = true;
      };
    }
    // One heater. Both use the same colour scale, set by average heat only: the square root of heat, from 0 V to the 600 V top of the DC slider.
    function acHeater(g, name, y) {
      var hot = mat({ color: '#463e3e', metalness: 0.3, roughness: 0.55, emissive: '#463e3e', emissiveIntensity: 0 }), glow = basic({ color: '#ff7a28', transparent: true, opacity: 0, depthWrite: false }), rows = [-0.38, 0, 0.38], per = lite ? 8 : 12, turns = 18;
      add(g, block(2.5, 1.3, 0.1, ACX, y, -0.14, 0.03), M.resin); add(g, shift(new T.PlaneGeometry(2.34, 1.14), ACX, y, -0.085), glow, false);
      add(g, [-1, 1].map(function (v) { return block(2.5, 0.06, 0.34, ACX, y + v * 0.63, 0.03, 0.012); }).concat([-1, 1].map(function (v) { return block(0.06, 1.3, 0.34, ACX + v * 1.22, y, 0.03, 0.012); })), M.steel);
      add(g, rows.map(function (v) { return shift(alongX(cyl(0.07, 0.07, 2.4, 16)), ACX, y + v, 0.04); }), M.ceramic);
      add(g, rows.map(function (v) { var pts = [], i; for (i = 0; i <= turns * per; i++) pts.push([ACX - 1.08 + 2.16 * i / (turns * per), y + v + 0.1 * Math.cos(i / per * TAU), 0.04 + 0.1 * Math.sin(i / per * TAU)]); return wire(pts, 0.03, 6, false); }), hot).name = name;
      return function (volts) {
        var k = clamp(volts / 600, 0, 1), c = [[70, 62, 62], [176, 40, 26], [240, 112, 28], [255, 214, 110]], i = Math.min(2, Math.floor(k * 3)), f = k * 3 - i;
        hot.color.set('rgb(' + c[i].map(function (v, n) { return Math.round(v + (c[i + 1][n] - v) * f); }).join(',') + ')'); hot.emissive.copy(hot.color); hot.emissiveIntensity = 2.4 * k; glow.opacity = 0.5 * k;
      };
    }
    function acHeat(o) {
      var g = o.root, acGlow = acHeater(g, 'acHeater', 0.86), dcGlow = acHeater(g, 'dcHeater', -0.94), acName = acPlate(g, 'acPlate', 2.5, 0.34, ACX, 1.71, 0.06), dcName = acPlate(g, 'dcPlate', 2.5, 0.34, ACX, -0.09, 0.06), says = acPlate(g, 'verdict', 1.75, 0.3, ACX - 0.3, -1.89, 0.36);
      o.about = 'Beside it, two equal heaters, one on AC and one on DC'; o.kind = 'dc'; o.hit = hit(g, block(2.6, 2.0, 0.9, ACX, -1.12, 0.1), 'dcHit');
      add(g, block(2.5, 0.44, 0.6, ACX, -1.9, 0.05, 0.04), M.resin); // the DC supply. Its knob follows s.dc
      var knob = new T.Group(); knob.name = 'dcKnob'; knob.position.set(ACX + 0.94, -1.89, 0.36); g.add(knob); var body3 = cyl(0.16, 0.18, 0.12, 28); body3.rotateX(Math.PI / 2); add(knob, body3, M.knob); add(knob, block(0.035, 0.15, 0.02, 0, 0.075, 0.07, 0.006), M.white, false);
      /* leads. The coil feeds the top heater through its brushes. Plus leaves the coil at the front ring and comes back at the other */
      var Y = ACDECK + 0.03, leads = new T.Group(); leads.name = 'heaterLeads'; g.add(leads);
      var there = rounded([[-0.56, Y, 1.36], [1.74, Y, 1.36], [1.74, Y, 0.1], [1.74, 1.1, 0.1], [2.1, 1.1, 0.1]], 0.1, 5), back = rounded([[2.1, 0.6, 0.1], [1.9, 0.6, 0.1], [1.9, Y, 0.1], [1.56, Y, 0.1], [1.56, Y, 1.1], [-0.56, Y, 1.1]], 0.1, 5);
      var up = rounded([[4.54, -1.8, 0.1], [4.84, -1.8, 0.1], [4.84, -0.7, 0.1], [4.5, -0.7, 0.1]], 0.08, 5), down = rounded([[4.5, -1.2, 0.1], [4.68, -1.2, 0.1], [4.68, -1.98, 0.1], [4.54, -1.98, 0.1]], 0.08, 5);
      add(leads, [there, back, up, down].map(function (p) { return wire(p, 0.026, 8, false); }), M.copper);
      var runs = [there, back, up, down].map(walker), flow3 = darts(leads, 24, M.current, 'heaterArrows');
      o.state = function (s) { return s.dc; };
      o.show = function (s, d, e) {
        acGlow(s.volts); dcGlow(s.dc); knob.rotation.z = (135 - 270 * clamp(s.dc / 600, 0, 1)) * RAD; leads.visible = e < 0.02;
        acName('AC ' + num(s.volts, 0) + ' V RMS', num(d.acHeat, 0) + ' W', ACPEN.ac); dcName('DC ' + num(s.dc, 0) + ' V', num(d.dcHeat, 0) + ' W', ACPEN.dc);
        says(d.matched ? 'Same heat' : d.ratio < 1 ? 'DC is cooler' : 'DC is hotter', '', d.matched ? '#ffffff' : ACPEN.ink, d.matched ? ACPEN.green : '#e6ecee');
        var way = Math.abs(d.now) < d.peak * 0.005 ? 0 : Math.sign(d.now), size = 0.08 + 0.08 * Math.abs(d.now) / (d.peak || 1), k; flow3.start();
        for (k = 0; k < 7; k++) if (way) { runs[0]((k + 0.5) / 7, AT, DIR); flow3.put(AT, DIR, way, size); runs[1]((k + 0.5) / 7, AT, DIR); flow3.put(AT, DIR, way, size); }
        for (k = 0; k < 3; k++) if (s.dc > 0) { runs[2]((k + 0.5) / 3, AT, DIR); flow3.put(AT, DIR, 1, 0.12); runs[3]((k + 0.5) / 3, AT, DIR); flow3.put(AT, DIR, 1, 0.12); }
        flow3.end();
      };
      o.drag = function (p, dx, held) { held.free = clamp(held.free + dx * 2, 0, 600); return Math.round(held.free / 10) * 10; }; // sideways, 10 V at a time as the slider does
      o.most = function (s, d) { return Math.max(d.peak, s.dc, 1); };
      o.plot = function (s, d, X, Y) { // the DC level on the coil's own wave. Its name sits over the half where the wave is below zero
        var y = Y(s.dc); trace([[X(0), y], [X(360), y]], ink.field, 3); text('DC ' + num(s.dc, 0) + ' V', X(360) - 2, s.dc < o.most(s, d) * 0.45 ? y - 9 : y + 10, ink.field, 12, 'right', true);
      };
      o.words = function (s, d) { if (small) return [d.matched ? 'Same heat: DC (below) equals the RMS' : d.ratio < 1 ? 'DC (below) is cooler. Raise the DC.' : 'DC (below) is hotter. Lower the DC.', '']; return [d.matched ? 'Same heat: this DC equals the RMS value' : d.ratio < 1 ? 'DC heater is cooler. Raise the DC.' : 'DC heater is hotter. Lower the DC.', 'Equal heaters. Glow shows average heat. Drag the DC heater to change it.']; };
    }
    function acAverage(o) {
      var g = o.root, WIDTH = 2.6, X0 = ACX - WIDTH / 2, AMP = 1.36, N = 36, i, pts = [], so = acPlate(g, 'averagePlate', 2.7, 0.34, ACX, 1.71, 0.06), full = acPlate(g, 'halvesPlate', 2.7, 0.3, ACX, -1.75, 0.06);
      o.about = 'Beside it, the area under the wave and its average so far'; o.kind = 'phase'; o.hit = hit(g, block(WIDTH + 0.2, 3.0, 0.8, ACX, 0, 0), 'areaHit');
      function high(deg) { return AMP * Math.sin(deg * RAD); } function along(deg) { return X0 + WIDTH * deg / 360; }
      add(g, block(WIDTH + 0.14, 3.04, 0.06, ACX, 0, -0.3, 0.02), M.resin);
      add(g, [shift(alongX(cyl(0.018, 0.018, WIDTH + 0.1, 10)), ACX, 0, 0.24), block(0.036, 2 * AMP + 0.1, 0.036, X0, 0, 0.24, 0.01)], M.steel);
      for (i = 0; i <= 90; i++) pts.push([along(i * 4), high(i * 4), 0.24]); add(g, wire(pts, 0.024, 8, false), basic({ color: '#f0a060' }), false).name = 'fullWave';
      /* one column for each 10 degrees. Above zero and below zero have their own colour */
      var bars = [['areaAbove', '#e2765c'], ['areaBelow', '#4f97dd']].map(function (b) { var m = new T.InstancedMesh(tint(new T.BoxGeometry(1, 1, 1)), mat({ color: b[1], metalness: 0, roughness: 0.5 }), N / 2); m.name = b[0]; m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; g.add(m); return m; });
      /* the average so far: a flat block with the same total area, and a bar at its level */
      var level = new T.Group(); level.name = 'averageSoFar'; g.add(level); level.position.x = X0;
      var slab = add(level, shift(new T.BoxGeometry(1, 1, 0.5), 0.5, 0.5, 0), basic({ color: '#3fbf74', transparent: true, opacity: 0.26, depthWrite: false }), false), bar3 = add(level, shift(new T.BoxGeometry(1, 0.05, 0.56), 0.5, 0, 0), basic({ color: '#3fbf74' }), false); slab.renderOrder = 6;
      var spin = new T.Quaternion(), nib = add(g, new T.SphereGeometry(0.075, 20, 14), basic({ color: '#fff3d6' }), false); nib.name = 'waveNow';
      o.state = function () { return ''; };
      o.show = function (s, d) {
        var share = d.soFar / (d.peak || 1), deg = s.phase, k; bars.forEach(function (m) { m.count = 0; });
        for (k = 0; k < N; k++) {
          var to = Math.min(deg, (k + 1) * 10), wide = to - k * 10; if (wide <= 0.01) break;
          var tall = high(k * 10 + 5), m = bars[k < N / 2 ? 0 : 1]; m.setMatrixAt(m.count++, mx.compose(pp.set(along(k * 10 + wide / 2), tall / 2, 0), spin, sz.set(WIDTH * wide / 360 * 0.94, Math.abs(tall), 0.4)));
        }
        bars.forEach(function (m) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; });
        var y = AMP * share, w = WIDTH * deg / 360; level.visible = w > 0.01; slab.visible = y > 0.01; slab.scale.set(Math.max(0.01, w), Math.max(0.01, y), 1); bar3.scale.x = Math.max(0.01, w); bar3.position.y = y; nib.position.set(along(deg), high(deg), 0.27);
        so('Average so far', num(d.soFar) + ' V', ACPEN.green); full('Half cycle ' + num(d.average) + ' V', 'Full cycle 0 V', ACPEN.ink);
      };
      o.drag = function (p) { // the finger's place between the two ends of the wave on screen
        o.root.updateMatrixWorld(true); var a = onScreen(new T.Vector3(X0, 0, 0.24), o.root.matrixWorld), b = onScreen(new T.Vector3(X0 + WIDTH, 0, 0.24), o.root.matrixWorld), x = b[0] - a[0], y = b[1] - a[1], long = x * x + y * y;
        return long < 400 ? last.s.phase : clamp(Math.round(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / long * 72) * 5, 0, 355);
      };
      o.most = function (s, d) { return d.peak || 1; };
      o.plot = function (s, d, X, Y) {
        var green = style === 2 ? '#1c6b3c' : '#6fdc98', a; pen.save(); pen.globalAlpha = 0.24;
        [[0, Math.min(180, s.phase), '#e2765c'], [180, s.phase, '#4f97dd']].forEach(function (h) { if (h[1] <= h[0]) return; pen.beginPath(); pen.moveTo(X(h[0]), Y(0)); for (a = h[0]; a < h[1]; a += 4) pen.lineTo(X(a), Y(d.peak * Math.sin(a * RAD))); pen.lineTo(X(h[1]), Y(d.peak * Math.sin(h[1] * RAD))); pen.lineTo(X(h[1]), Y(0)); pen.closePath(); pen.fillStyle = h[2]; pen.fill(); });
        pen.restore(); trace([[X(0), Y(d.soFar)], [X(s.phase), Y(d.soFar)]], green, 3); text('Average ' + num(d.soFar) + ' V', X(360) - 2, Y(d.peak * 0.3), green, 12, 'right', true);
      };
      o.words = function (s, d) { return [s.phase < 1 ? 'Average so far: starts at zero' : s.phase < 179.5 ? 'First half: the average builds up' : s.phase <= 180.5 ? 'One half cycle: average is 0.637 \u00d7 peak' : 'Second half: it cancels the first half', 'Green block: same net area as the columns. Drag the columns to move along the wave.']; };
    }

    /* ================= machines for linked whiteboard points =================
       Each one is built the first time its point is opened, stands in its own group and is swapped with the regular rig.
       parts: [group, how far it moves when exploded]. outline: points the camera must fit. trace: compass place for ECD.model.coilTrace. */
    function machine(name, about, floor, drop) {
      var o = { name: name, about: about, root: new T.Group(), parts: [], slides: [], switchHit: null, floor: floor, drop: drop || 0, labels: [], state: function () { return ''; } };
      o.root.name = 'linked-' + name; scene.add(o.root);
      o.part = function (n, by) { var g = new T.Group(); g.name = n; o.root.add(g); o.parts.push([g, by]); return g; };
      return o;
    }
    function build(name) { var o = acts[name] = MAKE[name](); o.labels.forEach(function (l) { addLabel(l, l[1], name); }); return o; }
    function choose(name) {
      if (name === subject) return false;
      if (act) act.root.visible = false;
      subject = name; act = name ? acts[name] || build(name) : null;
      body.visible = !act; if (hand) G.base.visible = !act; // that base stands in the room, not on the body
      if (act) { act.root.visible = true; if (act.restart) act.restart(); }
      if (turner) (act ? act.root : G.field).add(compass);
      el.setAttribute('aria-label', act ? act.about : ABOUT); return true;
    }
    function hoops(list) { return function (e) { var out = []; list.forEach(function (h) { for (var a = 0; a < 360; a += 30) out.push(new T.Vector3(h[0] * Math.cos(a * RAD), h[1] + (h[2] || 0) * e, h[0] * Math.sin(a * RAD))); }); return out; }; }
    function table(g) { // the same turntable as the regular coil, marked each 30 degrees
      var ticks = []; for (var a = 0; a < 360; a += 30) { var t = block(a % 90 ? 0.13 : 0.22, 0.012, 0.028, a % 90 ? 1.62 : 1.575, FLOOR + 0.124, 0, 0.004); t.rotateY(a * RAD); ticks.push(t); }
      add(g, upright(lathe([[FLOOR, 0], [FLOOR, 1.72], [FLOOR + 0.03, 1.76], [FLOOR + 0.09, 1.76], [FLOOR + 0.12, 1.72], [FLOOR + 0.12, 0]], 96)), M.stand); add(g, ticks, M.white, false);
    }
    function share1(v) { return ((v % 1) + 1) % 1; }
    // Bar magnet along x with N at +x. Letters are on both sides, so half a turn about y shows it south end first.
    function bar(g, half, high, deep, size, at, flip) {
      at = at || [0, 0, 0];
      [1, -1].forEach(function (e) {
        var south = e < 0 !== !!flip, m = add(g, block(half, high, deep, at[0] + e * half / 2, at[1], at[2], 0.025), south ? M.south : M.north); m.name = south ? 'south' : 'north';
        [0, Math.PI].forEach(function (turned) { var l = letter(south ? 1 : 0, size); l.rotateY(turned); l.translate(at[0] + e * half * 0.52, at[1], at[2] + (turned ? -1 : 1) * (deep / 2 + 0.004)); add(g, l, M.letters, false).renderOrder = 4; });
      });
    }
    function arrowX(length, thick) { return [shift(alongX(cyl(thick, thick, length, 12)), 0, 0, 0), shift(alongXForward(cyl(thick * 3, 0, thick * 8, 18)), length / 2 + thick * 3, 0, 0)]; } // points to +x

    /* wire wound about a local y axis. Seen from the +y end, plus current runs anticlockwise, so in front (+z) it goes left to right */
    function coilAt(w, turns) { var f = (90 + 360 * turns) * RAD; return [w.R * Math.sin(f), -w.half + 2 * w.half * turns / w.n, w.R * Math.cos(f)]; }
    function winding(g, n, half, inner, cut) {
      var r = Math.min(0.08, half / n * 0.8), w = { n: n, half: half, r: r, R: inner + r }, per = lite ? 22 : 32, list = [], k, i;
      if (cut) for (k = 0; k < n; k++) { var bit = []; for (i = 0; i <= per / 2; i++) bit.push(coilAt(w, k + i / per)); list.push(wire(bit, r, lite ? 8 : 12, false)); } // only the half behind is left
      else { var run = []; for (i = 0; i <= n * per; i++) run.push(coilAt(w, i / per)); list.push(wire(run, r, lite ? 8 : 12, false)); }
      w.mesh = add(g, list, M.copper); return w;
    }
    function ride(pool, w, cut, way, size, offset) {
      if (!way || size <= 0) return;
      for (var c = -9; c < w.n * 3 + 9; c++) {
        var t = c / 3 + offset; if (t < 0.03 || t > w.n - 0.03) continue; var f = (90 + 360 * t) * RAD; if (cut && Math.cos(f) > -0.12) continue;
        var p = coilAt(w, t), out = (w.R + w.r * 0.92) / w.R; AT.set(p[0] * out, p[1], p[2] * out); DIR.set(Math.cos(f) * w.R * TAU, 2 * w.half / w.n, -Math.sin(f) * w.R * TAU).normalize(); pool.put(AT, DIR, way, size);
      }
    }
    // Field circles use the six materials the regular coil uses, one for each level of current.
    function ringLights(level, calm) { LOOPMATS.forEach(function (m, i) { m.opacity = clamp(level - i, 0, 1) * 0.85 * calm; }); M.arrow.opacity = calm; }
    function compassHere(o, s, on) { compass.visible = on; if (!on) return; o.trace(MODEL.coilTrace(s.trace, s.dir), compass.position, DIR); compass.userData.along = DIR.clone(); }
    function amount(d) { return d.ampsShown / MODEL.LIMITS.amps.max; }
    function rightFor(k) { return function (v) { return v.e < 0.02 && (!k || k(v)); }; }

    var MAKE = {
      /* ---------- EM-01 point 1. Bar magnet, with an unlike pair and a like pair on the table ---------- */
      magnet: function () {
        var o = machine('magnet', 'Interactive 3D bar magnet with its field lines and a compass. An unlike pair attracts and a like pair repels', FLOOR), base = o.part('base', [0, -0.7, 0]), top = o.part('barMagnet', [0, 0, 0]), field = o.part('field', [0, 0, 0]);
        var half = 1, high = 0.44, D = 0.85, Y = 0.42, paths = []; top.add(o.lift = new T.Group()); o.lift.position.y = Y; bar(o.lift, half, high, 0.44, 0.36);
        table(base); add(base, [-0.55, 0.55].map(function (x) { return block(0.1, Y - high / 2 - FLOOR - 0.12, 0.16, x, (Y - high / 2 + FLOOR + 0.12) / 2, 0); }), M.clear, false);
        [40, 64, 88].forEach(function (deg, i) { for (var k = 0; k < 6; k++) { var c = Math.cos(k * 60 * RAD), z = Math.sin(k * 60 * RAD); paths.push({ i: i, k: k, pts: poleLine(deg).map(function (p) { return [p[0] * D, Y + p[1] * D * c, p[1] * D * z]; }) }); } });
        paths.forEach(function (p) { p.at = walker(p.pts); }); add(field, paths.map(function (p) { return wire(p.pts, 0.013, 5, false, true); }).concat([-1, 1].map(function (e) { return wire([[e * half, Y, 0], [e * (half + 0.55), Y, 0]], 0.013, 5, false, true); })), M.strong, false).name = 'magnetLines';
        /* pairs. Facing ends N and S pull together. Facing ends N and N push apart */
        var small = 0.32, gap = 0.17, py = FLOOR + 0.3;
        [[0.98, false], [-0.98, true]].forEach(function (p) {
          var z = p[0], like = p[1], lines = []; bar(base, small, 0.2, 0.2, 0.17, [-gap - small, py, z]); bar(base, small, 0.2, 0.2, 0.17, [gap + small, py, z], like);
          add(base, block(1.7, 0.08, 0.26, 0, FLOOR + 0.16, z, 0.015), M.resin);
          [1, -1].forEach(function (e) { var a = arrowX(0.16, 0.022).map(function (g) { return like ? g : g.rotateY(Math.PI); }).map(function (g) { if (e < 0) g.rotateY(Math.PI); return shift(g, e * (gap + small * 2 + (like ? 0.12 : 0.24)), py, z); }); add(base, a, M.turn, false).name = (like ? 'repel' : 'attract') + (e > 0 ? 'Right' : 'Left'); });
          if (like) [1, -1].forEach(function (e) { [1, -1].forEach(function (up) { lines.push(wire(rounded([[e * gap, py + up * 0.03, z], [e * 0.035, py + up * 0.06, z], [e * 0.035, py + up * 0.26, z]], 0.08, 5), 0.009, 5, false, true)); }); }); // turned away before the middle
          else [-0.06, 0, 0.06].forEach(function (y) { lines.push(wire([[-gap, py + y, z], [gap, py + y, z]], 0.009, 5, false, true)); lines.push(shift(alongXForward(cyl(0.028, 0, 0.08, 10)), 0, py + y, z)); });
          add(base, lines, M.strong, false);
        });
        var tips = darts(field, 24, M.arrow, 'magnetHeads'), way = poleLine(64).map(function (p) { return [p[0] * D, Y + p[1] * D, 0]; }).filter(function (p) { return Math.abs(p[0]) > half + 0.01 || p[1] > Y + high / 2 + 0.01; });
        var from = way[0], to = way[way.length - 1], outside = walker(way), inside = walker([to, [-0.6, Y, 0], [0.6, Y, 0], from]); // back through the steel, S to N
        o.trace = function (tr, pos, dir) { (tr.core ? inside : outside)(tr.along, pos, dir); };
        o.outline = hoops([[1.76, FLOOR, -0.7], [1.6, 0.42], [0.9, 1.85]]);
        o.show = function (s, d, e) {
          var calm = 1 - smooth(clamp(e * 1.6, 0, 1)); o.root.rotation.y = -s.angle * RAD; field.visible = calm > 0.02; M.strong.opacity = 0.85 * (e ? Math.max(calm, 0.25) : 1); M.arrow.opacity = calm; tips.start();
          paths.forEach(function (p) { if ((p.k + p.i) % 2) return; [0, 0.5].forEach(function (h) { p.at(share1(s.angle / 360 + p.k * 0.13 + p.i * 0.21 + h), AT, DIR); if (Math.abs(AT.x) < half && Math.hypot(AT.y - Y, AT.z) < 0.34) return; tips.put(AT, DIR, 1, 0.12); }); });
          tips.end(); compassHere(o, s, e < 0.02);
        };
        o.words = function (s, d, apart) { return [['b', 'Lines leave north and enter south'], ['span', small ? '' : 'Permanent magnet: the current and turns controls do not change it.'], ['i', small ? '' : apart || 'Close lines: strong field. Orange: force. Not to scale.']]; };
        o.labels = [['North pole', o.lift, [0.95, 0.1, 0.2], 1, always], ['South pole', o.lift, [-0.95, 0.1, 0.2], 1, always], ['Unlike poles attract', base, [0, py + 0.1, 0.98], 1, always], ['Like poles repel', base, [0, py + 0.1, -0.98], 1, always],
          ['Compass, red tip follows the field', compass, null, 0, rightFor()], ['Field line', field, [0, Y + 1.65 * D * 0.5, 1.65 * D * 0.866], 0, rightFor()]];
        return o;
      },

      /* ---------- EM-01 point 2. Two straight conductors, one each way. Each field is drawn by itself ---------- */
      wire: function () {
        var o = machine('wire', 'Interactive 3D pair of straight conductors with opposite currents and circular fields', FLOOR), base = o.part('base', [0, -0.7, 0]), rods = o.part('conductors', [0, 0, 0]), field = o.part('field', [0, 0, 0]);
        var L = 1.3, Z = 1.08, r = 0.17, Y = -0.35, radii = [0.36, 0.49, 0.62, 0.75, 0.88, 1.01], where = [-0.75, 0, 0.75], marks = []; table(base);
        add(base, [1, -1].reduce(function (all, z) { return all.concat([-1, 1].map(function (x) { return block(0.12, Y - r - FLOOR - 0.1, 0.24, x * 1.08, (Y - r + FLOOR + 0.1) / 2, z * Z); })); }, []), M.resin);
        add(rods, [Z, -Z].map(function (z) { return shift(alongX(cyl(r, r, 2 * L, 40)), 0, Y, z); }), M.copper).name = 'conductors';
        [[Z, 1], [-Z, -1]].forEach(function (rod) { [1, -1].forEach(function (end) { // what each cut face shows for forward current
          var x = end * (L + 0.006), dot = new T.CircleGeometry(0.055, 20), cross = [1, -1].map(function (q) { var b = new T.PlaneGeometry(0.24, 0.045); b.rotateZ(q * Math.PI / 4); return b; });
          marks.push({ out: rod[1] * end, dot: add(rods, shift(dot.rotateY(end * Math.PI / 2), x, Y, rod[0]), M.mark, false), cross: add(rods, cross.map(function (b) { return shift(b.rotateY(end * Math.PI / 2), x, Y, rod[0]); }), M.mark, false) });
        }); });
        radii.forEach(function (R, i) { var list = []; [Z, -Z].forEach(function (z) { where.forEach(function (x) { list.push(shift(new T.TorusGeometry(R, 0.014, 6, 64).rotateY(Math.PI / 2), x, Y, z)); }); }); add(field, list, LOOPMATS[i], false).name = 'ring' + i; });
        var tips = darts(field, 72, M.arrow, 'ringHeads'), amps = darts(rods, 60, M.current, 'currentArrows');
        // For current towards +x the field turns with a rising angle in polar().
        function round(a, sense, x, z, R) { var p = polar(x, R, a); AT.set(p[0], p[1] + Y, p[2] + z); DIR.set(0, Math.cos(a * RAD), Math.sin(a * RAD)).multiplyScalar(sense); }
        o.trace = function (tr, pos, dir) { var sense = last && last.s.dir < 0 ? -1 : 1, full = tr.core ? 0.6 + 0.4 * tr.along : 0.6 * tr.along; round(90 + sense * 360 * full, sense, 0, Z, radii[2]); pos.copy(AT); dir.copy(DIR); };
        o.outline = hoops([[1.76, FLOOR, -0.7], [2.05, Y], [1.7, Y + 1.05]]);
        o.show = function (s, d, e) {
          var calm = 1 - smooth(clamp(e * 1.6, 0, 1)), level = MODEL.ringLevel(d.ampsShown); o.root.rotation.y = -s.angle * RAD; field.visible = !!d.circ && calm > 0.02; ringLights(level, calm); tips.start(); amps.start(); M.current.opacity = 1;
          if (d.circ) [[Z, 1], [-Z, -1]].forEach(function (rod) {
            var sense = rod[1] * d.circ, k;
            radii.forEach(function (R, i) { if (clamp(level - i, 0, 1) < 0.35) return; where.forEach(function (x, n) { if ((i + n) % 2) return; [0, 180].forEach(function (h) { round(sense * s.angle + h + i * 47 + n * 60, sense, x, rod[0], R); tips.put(AT, DIR, 1, 0.12); }); }); });
            for (k = 0; k < 6; k++) [45, 135, 225, 315].forEach(function (a) { var p = polar(sense * (-L + 2 * L * share1(s.angle / 180 + k / 6)), r + 0.012, a); AT.set(p[0], p[1] + Y, p[2] + rod[0]); DIR.set(sense, 0, 0); if (calm > 0.98) amps.put(AT, DIR, 1, 0.08 + 0.05 * Math.sqrt(amount(d))); });
          });
          tips.end(); amps.end(); marks.forEach(function (m) { m.dot.visible = m.out * d.circ > 0; m.cross.visible = m.out * d.circ < 0; }); M.copper.emissiveIntensity = 0.12 * amount(d); compassHere(o, s, !!d.circ && e < 0.02);
        };
        function face(end) { return function (s, d) { return !d.circ ? 'No current' : end * d.circ > 0 ? 'Dot: current comes out here' : 'Cross: current goes in here'; }; }
        o.words = function (s, d, apart) { return [['b', d.circ ? 'Current makes a field around each conductor' : 'No current: no field'], ['span', small ? '' : 'Look at a cut end. Dot: anticlockwise. Cross: clockwise.'], ['i', small ? '' : apart || 'More rings: stronger. Each field is drawn by itself. Not to scale.']]; };
        o.labels = [[face(1), rods, [L, Y, Z], 1, always], [face(-1), rods, [L, Y, -Z], 1, always], ['Field circles', field, [0, Y + 0.36, Z], 0, rightFor(function (v) { return v.d.circ; })], ['Compass, red tip follows the field', compass, null, 0, rightFor(function (v) { return v.d.circ; })]];
        return o;
      },

      /* ---------- EM-01 point 3. Right hand on an upright conductor: thumb along the current, fingers around with the field ---------- */
      grip: function () {
        var o = machine('grip', 'Interactive 3D right hand gripping an upright conductor. The thumb points with the current and the fingers curl with the field', FLOOR), base = o.part('base', [0, -0.7, 0]), rod = o.part('conductor', [0, 0, 0]), palm = o.part('hand', [-0.9, 0, 0]), field = o.part('field', [0, 0, 0]);
        var r = 0.16, radii = [0.58, 0.72, 0.86, 1.0, 1.14, 1.28], decks = [1.25, -1.2], turning = new T.Group(); table(base); add(base, upright(lathe(rect(FLOOR + 0.1, FLOOR + 0.3, 0, 0.3, 0.03), 40)), M.resin);
        add(rod, shift(cyl(r, r, 3.95, 40), 0, -0.12, 0), M.copper).name = 'conductor'; palm.add(turning); turning.name = 'rightHand';
        /* built for current up. Fingers start at the left, cross the front from left to right and end behind on the right */
        function at(f, R, y) { return [R * Math.sin(f * RAD), y, R * Math.cos(f * RAD)]; }
        var F0 = -62, flesh = [], b0 = at(F0, 1, 0), bx = Math.cos(F0 * RAD), bz = -Math.sin(F0 * RAD); // bx, bz: the way a finger leaves the palm
        function back(f, R, y, far) { var p = at(f, R, y); return [p[0] - bx * far, y, p[2] - bz * far]; }
        [[0.42, 0.125, 128], [0.14, 0.132, 146], [-0.14, 0.127, 138], [-0.4, 0.108, 112]].forEach(function (f) {
          var R = r + f[1] + 0.01, pts = [back(F0, R + 0.03, f[0] * 0.95, 0.5), back(F0, R + 0.03, f[0], 0.2)], k; for (k = 0; k <= 22; k++) pts.push(at(F0 + (f[2] - F0) * k / 22, R, f[0])); // four fingers
          var end = pts[pts.length - 1]; flesh.push(wire(pts, f[1], 14, false), shift(new T.SphereGeometry(f[1], 16, 12), end[0], end[1], end[2]));
          [22, 100].forEach(function (a) { var c = at(a < f[2] ? a : f[2] - 8, R + 0.012, f[0]), knob = new T.SphereGeometry(f[1] * 1.04, 14, 10); flesh.push(shift(knob, c[0], c[1], c[2])); }); // knuckles
        });
        var slab = box(0.3, 1.04, 0.86, 0.14, 5), mid = back(F0, r + 0.2, 0, 0.46); slab.rotateY(F0 * RAD + Math.PI / 2); flesh.push(shift(slab, mid[0], 0, mid[2])); // back of the hand
        var heel = new T.SphereGeometry(0.34, 20, 14); heel.scale(1, 1.15, 1); var h1 = back(F0, r + 0.2, 0, 0.86); flesh.push(shift(heel, h1[0], h1[1] - 0.04, h1[2]));
        flesh.push(wire([back(F0, r + 0.2, -0.03, 0.8), back(F0, r + 0.22, -0.05, 1.18)], 0.25, 18, false)); // wrist
        var thumb = rounded([back(F0, r + 0.2, 0.16, 0.62), back(F0, r + 0.17, 0.52, 0.3), at(F0 - 6, r + 0.15, 0.78), at(F0 - 4, r + 0.14, 1.08)], 0.2, 6), tipAt = thumb[thumb.length - 1]; flesh.push(wire(thumb, 0.138, 14, false), shift(new T.SphereGeometry(0.138, 16, 12), tipAt[0], tipAt[1], tipAt[2]));
        add(turning, flesh, M.skin).name = 'skin'; add(turning, wire([back(F0, r + 0.22, -0.05, 1.12), back(F0, r + 0.24, -0.06, 1.5)], 0.31, 24, false), M.cuff);
        radii.forEach(function (R, i) { add(field, decks.map(function (y) { return shift(new T.TorusGeometry(R, 0.014, 6, 72).rotateX(Math.PI / 2), 0, y, 0); }), LOOPMATS[i], false).name = 'ring' + i; });
        var tips = darts(field, 40, M.arrow, 'ringHeads'), amps = darts(rod, 40, M.current, 'currentArrows'), sign = new T.Group(); rod.add(sign); add(sign, arrowX(0.55, 0.035).map(function (g) { return g.rotateZ(Math.PI / 2); }), M.turn, false); sign.position.set(0.42, 1.62, 0); sign.name = 'currentWay';
        // For current up the field turns from the front (+z) towards the right (+x).
        function round(a, sense, y, R) { var p = at(a, R, y); AT.set(p[0], p[1], p[2]); DIR.set(Math.cos(a * RAD), 0, -Math.sin(a * RAD)).multiplyScalar(sense); }
        o.trace = function (tr, pos, dir) { var sense = last && last.s.dir < 0 ? -1 : 1; round(sense * 360 * (tr.core ? 0.6 + 0.4 * tr.along : 0.6 * tr.along), sense, decks[0], radii[1]); pos.copy(AT); dir.copy(DIR); };
        o.outline = hoops([[1.76, FLOOR, -0.7], [1.75, 0], [1.3, 1.25], [0.5, 2.2]]);
        o.show = function (s, d, e) {
          var calm = 1 - smooth(clamp(e * 1.6, 0, 1)), level = MODEL.ringLevel(d.ampsShown), k; o.root.rotation.y = -s.angle * RAD; turning.visible = s.grip !== false; turning.rotation.z = s.dir < 0 ? Math.PI : 0; // half a turn keeps it a right hand
          field.visible = !!d.circ && calm > 0.02; ringLights(level, calm); tips.start(); amps.start(); M.current.opacity = 1; sign.visible = !!d.circ; sign.rotation.z = d.circ < 0 ? Math.PI : 0;
          if (d.circ) {
            radii.forEach(function (R, i) { if (clamp(level - i, 0, 1) < 0.35) return; decks.forEach(function (y, n) { [0, 120, 240].forEach(function (h) { round(d.circ * s.angle + h + i * 40 + n * 60, d.circ, y, R); tips.put(AT, DIR, 1, 0.13); }); }); });
            for (k = 0; k < 9; k++) [0, 90, 180, 270].forEach(function (a) { var y = d.circ * (-1.75 + 3.5 * share1(s.angle / 180 + k / 9)), p = at(a, r + 0.012, y - 0.05); AT.set(p[0], p[1], p[2]); DIR.set(0, d.circ, 0); if (calm > 0.98) amps.put(AT, DIR, 1, 0.09 + 0.05 * Math.sqrt(amount(d))); });
          }
          tips.end(); amps.end(); M.copper.emissiveIntensity = 0.12 * amount(d); compassHere(o, s, !!d.circ && e < 0.02);
        };
        o.words = function (s, d, apart) { return [['b', !d.circ ? 'No current: no field to follow' : d.circ > 0 ? 'Thumb up with the current' : 'Thumb down with the current'], ['span', small ? '' : d.circ ? 'Fingers curl with the field. In front it runs ' + (d.circ > 0 ? 'left to right.' : 'right to left.') : 'Raise the current to build the field.'], ['i', small ? '' : apart || 'Never grip a real conductor to test it. Not to scale.']]; };
        o.labels = [[function (s, d) { return !d.circ ? 'Thumb: no current' : 'Thumb: current ' + (d.circ > 0 ? 'up' : 'down'); }, turning, [tipAt[0], 1.05, tipAt[2]], 1, function (v) { return turning.visible; }], ['Fingers: field', turning, at(20, r + 0.27, 0.14), 1, function () { return turning.visible; }],
          ['Conductor', rod, [0, -1.7, r], 0, always], ['Compass, red tip follows the field', compass, null, 0, rightFor(function (v) { return v.d.circ; })]];
        return o;
      },

      /* ---------- EM-01 point 6. Contactor: the upright coil pulls the armature down and the contacts close ---------- */
      contactor: function () {
        var o = machine('contactor', 'Interactive 3D contactor. The coil pulls the armature down and closes the contacts', FLOOR), base = o.part('base', [0, -0.7, 0]), iron = o.part('core', [0, -0.35, 0]), coil = o.part('coil', [0, 0, 0.0]), upper = o.part('armature', [0, 0.9, 0]), field = o.part('field', [0, 0, 0]);
        var GAP = 0.34, FACE = 0.1, CY = -0.75, F = 0.285, closed = 0, fixed = o.part('contacts', [0, 0.45, 0]), mover = new T.Group(); upper.add(mover); mover.name = 'moving'; table(base);
        add(base, [block(2.7, 0.3, 0.8, 0, FLOOR + 0.27, 0)], M.resin); add(iron, [block(2.5, 0.4, 0.5, 0, -1.7, 0), block(0.4, 1.7, 0.5, -1.05, -0.75, 0), block(0.4, 1.7, 0.5, 1.05, -0.75, 0), block(0.5, 1.7, 0.5, 0, -0.75, 0)], M.cast).name = 'fixedCore';
        add(mover, block(2.5, 0.32, 0.5, 0, FACE + 0.16, 0), M.cast).name = 'armatureBar'; add(mover, block(0.3, 0.78, 0.3, 0, FACE + 0.7, 0), M.resin); add(mover, block(1.56, 0.09, 0.26, 0, 1.205, 0, 0.02), M.copper).name = 'bridge';
        add(mover, [-0.62, 0.62].map(function (x) { return shift(cyl(0.09, 0.09, 0.06, 24), x, 1.13, 0); }), M.steel); add(fixed, [-0.62, 0.62].map(function (x) { return shift(cyl(0.09, 0.09, 0.06, 24), x, 1.07, 0); }), M.steel).name = 'fixedContacts';
        add(fixed, [-1, 1].map(function (x) { return block(0.92, 0.07, 0.26, x * 0.99, 1.005, 0, 0.015); }), M.copper); add(fixed, [-1, 1].map(function (x) { return shift(flat(cyl(0.08, 0.08, 0.08, 6)), x * 1.36, 1.075, 0); }), M.brass); add(base, [-1, 1].map(function (x) { return block(0.14, 3.15, 0.4, x * 1.4, -0.61, 0); }), M.resin);
        /* coil on its former, whole and cut in half */
        var whole = new T.Group(), halved = new T.Group(), wound = [], cheeks = [-1, 1]; coil.add(whole, halved); whole.position.y = halved.position.y = CY; whole.name = 'coilWhole'; halved.name = 'coilCut';
        [[whole, 0, 360, false], [halved, -90, 90, true]].forEach(function (p) { add(p[0], [sweep(rect(-0.68, 0.68, 0.37, 0.415, 0.005), p[1], p[2], 40, 'all')].concat(cheeks.map(function (e) { return sweep(rect(e * 0.68 - 0.04, e * 0.68 + 0.04, 0.37, 0.72, 0.01), p[1], p[2], 40, 'all'); })).map(upright), M.resin); wound.push(winding(p[0], 7, 0.56, 0.425, p[3])); });
        var w = wound[0], faces = [];
        [[1, 1], [-1, 0]].forEach(function (row) { for (var k = 0, dot = [], cross = []; k < w.n; k++) { var p = coilAt(w, k + (row[1] ? 0 : 0.5)); dot.push(shift(new T.CircleGeometry(w.r * 0.36, 14), p[0], p[1], 0.008)); [1, -1].forEach(function (q) { var b = new T.PlaneGeometry(w.r * 1.35, w.r * 0.26); b.rotateZ(q * Math.PI / 4); cross.push(shift(b, p[0], p[1], 0.008)); }); } faces.push({ out: -row[0], dot: add(halved, dot, M.mark, false), cross: add(halved, cross, M.mark, false) }); });
        add(coil, [wire(rounded([[w.R, CY - w.half, 0], [w.R, CY - w.half, 0.5], [w.R, -2.1, 0.5]], 0.12, 5), w.r * 0.8, 8, false), wire(rounded([[w.R, CY + w.half, 0], [w.R + 0.12, CY + w.half, 0.74], [w.R + 0.12, -2.1, 0.74]], 0.12, 5), w.r * 0.8, 8, false)], M.copper);
        /* pole signs at the top and bottom of the coil, front and back */
        var plates = [['A', CY + 0.72], ['B', CY - 0.72]].map(function (p) { var out = { key: p[0], cap: null, N: null, S: null }; out.cap = add(coil, [1, -1].map(function (z) { return block(0.36, 0.32, 0.05, 0, p[1], z * 0.76, 0.015); }), M['cap' + p[0]], false); ['N', 'S'].forEach(function (n, i) { out[n] = add(coil, [0, Math.PI].map(function (turned) { var l = letter(i, 0.3); l.rotateY(turned); return shift(l, 0, p[1], (turned ? -1 : 1) * 0.789); }), M.letters, false); out[n].renderOrder = 4; }); return out; });
        /* springs hold the armature up. One unit tall, then stretched to the gap */
        var springs = [-0.6, 0.6].map(function (x) { var pts = []; for (var i = 0; i <= 90; i++) pts.push([0.085 * Math.cos(i * 0.42), i / 90, 0.085 * Math.sin(i * 0.42)]); var m = add(upper, wire(pts, 0.014, 6, false), M.steel); m.position.set(x, CY + 0.72, 0); m.name = 'spring'; return m; });
        /* flux path: up the middle, across the armature, down both sides and back along the bottom */
        add(field, [-1, 1].map(function (e) { return wire([[e * 1.05, FACE, F], [e * 1.05, -1.7, F], [0, -1.7, F]], 0.018, 6, false); }), M.strong, false).name = 'coreFlux'; var across = add(field, wire([[-1.05, FACE + 0.16, F], [1.05, FACE + 0.16, F]], 0.018, 6, false), M.strong, false), gaps = [-1.05, 0, 1.05].map(function (x) { var m = add(field, shift(cyl(0.018, 0.018, 1, 8), 0, 0.5, 0), M.strong, false); m.position.set(x, FACE, x ? F : 0.1); return m; });
        var tips = darts(field, 16, M.arrow, 'fluxHeads'), amps = darts(coil, 48, M.current, 'currentArrows'), load = darts(field, 8, M.current, 'loadArrows'); amps.mesh.position.y = CY; load.path = walker([[-1.4, 1.06, 0.16], [-0.62, 1.06, 0.16], [-0.62, 1.27, 0.16], [0.62, 1.27, 0.16], [0.62, 1.06, 0.16], [1.4, 1.06, 0.16]]);
        function lift() { return (1 - smooth(closed)) * GAP; }
        function loop(side) { var y = FACE + 0.16 + lift(); return [[0, FACE, F], [0, y, F], [side * 1.05, y, F], [side * 1.05, -1.7, F], [0, -1.7, F]]; }
        var insideUp = walker([[0, -1.7, F], [0, FACE, F]]);
        o.trace = function (tr, pos, dir) { var back = last && last.s.dir < 0; (tr.core ? insideUp : walker(loop(1)))(back ? 1 - tr.along : tr.along, pos, dir); if (back) dir.negate(); };
        o.outline = hoops([[1.76, FLOOR, -0.7], [1.55, 1.1, 0.45], [0.85, 1.65, 0.9]]); o.restart = function () { closed = 0; }; o.state = function () { return closed; };
        o.show = function (s, d, e, view, dt, jump) {
          var calm = 1 - smooth(clamp(e * 1.6, 0, 1)), goal = d.circ ? 1 : 0, cut = !!view.cutaway, up, k; closed = jump || Math.abs(goal - closed) <= dt / 0.45 ? goal : closed + (goal > closed ? 1 : -1) * dt / 0.45;
          up = lift(); o.root.rotation.y = -s.angle * RAD; mover.position.y = up; springs.forEach(function (m) { m.scale.y = FACE + up - (CY + 0.72); }); across.position.y = up; gaps.forEach(function (m) { m.scale.y = Math.max(0.001, up + 0.16); });
          whole.visible = !cut; halved.visible = cut; field.visible = calm > 0.02; M.strong.opacity = (0.35 + 0.6 * MODEL.coilLevel(d.mmf) / 6) * calm; M.arrow.opacity = calm; field.children.forEach(function (c) { if (c.material === M.strong) c.visible = !!d.circ; });
          tips.start(); amps.start(); load.start(); M.current.opacity = 1;
          if (d.circ) { [-1, 1].forEach(function (e2) { var at = walker(loop(e2)); for (k = 0; k < 4; k++) { var u = share1(s.angle / 360 + k / 4); at(d.circ > 0 ? u : 1 - u, AT, DIR); tips.put(AT, DIR, d.circ, 0.13); } }); if (calm > 0.98) ride(amps, wound[cut ? 1 : 0], cut, d.circ, w.r * (0.9 + 0.7 * Math.sqrt(amount(d))), d.circ * s.angle / 360); }
          if (closed === 1 && calm > 0.98) for (k = 0; k < 6; k++) { load.path(share1(s.angle / 180 + k / 6), AT, DIR); load.put(AT, DIR, 1, 0.11); }
          tips.end(); amps.end(); load.end(); faces.forEach(function (f) { f.dot.visible = f.out * d.circ > 0; f.cross.visible = f.out * d.circ < 0; });
          plates.forEach(function (p) { var n = d.poles[p.key]; p.cap.material.color.set(n === 'N' ? '#b9202b' : n === 'S' ? '#1f4b9c' : '#9aa1a6'); p.N.visible = n === 'N'; p.S.visible = n === 'S'; });
          M.copper.emissiveIntensity = 0.16 * amount(d); compassHere(o, s, !!d.circ && e < 0.02);
        };
        o.words = function (s, d, apart) { return [['b', !d.circ ? 'Coil off: spring opens the contacts' : 'Coil on: ' + (d.poles.A === 'N' ? 'top end is north' : 'top end is south') + ', armature pulled in'], ['span', small ? '' : 'End A is the top. Set the current to zero to let go. Replay pulls in again.'], ['i', small ? '' : apart || 'DC coil shown. Simplified: a real one needs enough mmf to pull in.']]; };
        o.labels = [[function (s) { return closed === 1 ? 'Contacts closed' : 'Contacts open'; }, fixed, [0.7, 1.1, 0.1], 1, always], ['Armature', mover, [-1.1, FACE + 0.16, 0.25], 1, always], [function (s, d) { return 'Top end' + (d.poles.A ? ': ' + (d.poles.A === 'N' ? 'north' : 'south') : ''); }, coil, [0.18, CY + 0.72, 0.78], 1, always], ['Coil', coil, [-0.35, CY - 0.1, 0.42], 1, always],
          ['Steel core', iron, [1.1, -1.7, 0.25], 0, always], ['Return spring', upper, [0.6, CY + 0.85, 0.08], 0, always], ['Compass, red tip follows the field', compass, null, 0, rightFor(function (v) { return v.d.circ; })]];
        return o;
      },

      /* ---------- EM-02 points 1, 3 and 4. One magnet, one coil, a voltmeter, a lamp and a switch ---------- */
      slide: function () {
        var o = machine('slide', 'Interactive 3D bar magnet sliding into a coil with a voltmeter, a lamp and a switch', -1.44, -0.5), set = bench(o, o.root, true), light = 0; o.slides = [set.magnetHit]; o.switchHit = set.switchHit;
        o.outline = function (e) { var out = []; [-3.25, 2.95].forEach(function (x) { [-0.75, 1.45].forEach(function (z) { out.push(new T.Vector3(x, -1.44 - 0.5 * e, z)); }); out.push(new T.Vector3(x, 1.0 + 1.1 * e, 0)); }); return out; };
        o.show = function (s, d, e) { showBench(set, s, d, e, SLIDE_IN.read(s.coil), d.emf, d.show, d.past, s.turns, s.coil.f, IND.range(s)); light = d.current ? Math.min(1, 0.25 + Math.abs(d.emf) / IND.range(s)) : 0; M.lamp.emissiveIntensity = 2.4 * light; };
        function status(s) { return IND.status(Object.assign({}, s, { magnet: SLIDE_IN.magnet(s.coil) }), 'magnet'); }
        o.words = function (s, d, apart) { return [['b', status(s)], ['span', small ? '' : (s.closed ? 'Circuit closed.' : 'Circuit open: voltage can be made, but no current.')], ['i', small ? '' : apart || 'The readout and graphs follow this magnet.']]; };
        o.labels = [[function (s) { return s.coil.f < 0 ? 'Magnet, south end first' : 'Magnet, north end first'; }, set.magnet, [-0.4, 0.2, 0.2], 1, always], [function (s) { return 'Coil, ' + s.turns + ' turns'; }, set.coil, [1.15, -0.55, 0.3], 1, always], [function (s, d) { return 'Near end: ' + (d.poles.B === 'N' ? 'north' : 'south'); }, set.coil, [0.06, 0.98, 0.04], 1, function (v) { return !!v.d.show; }],
          [function (s, d) { return 'Voltage ' + IND.signedText(d.emf); }, set.room, [2.4, 0.4, 0.1], 0, always], [function (s) { return s.closed ? 'Switch closed' : 'Switch open'; }, set.room, [0.05, -1.05, 1.05], 1, always], [function () { return light ? 'Lamp on' : 'Lamp off'; }, set.room, [1.35, -0.85, 1.0], 0, always], ["Coil's own field", set.coil, [0.85, 1.25, 0], 0, function () { return set.own.visible; }], ['Force on the magnet', set.magnet, [-HM - 0.62, 0.06, 0], 0, function () { return set.force.visible; }]];
        return o;
      },

      /* ---------- EM-02 point 2. The same push three ways: as set, twice as fast, twice the turns ---------- */
      race: function () {
        var o = machine('race', 'Interactive 3D comparison of three magnets and coils: first move, twice as fast, and twice the turns', -1.98, -0.4), rack = o.part('rack', [0, -0.4, 0]), rows = [], K = 0.62, text = ['First move', 'Twice as fast', 'Twice the turns'], volts = [0, 0, 0], step = false;
        add(rack, [block(4.1, 0.1, 1.3, 0, -1.93, 0)], M.stand); add(rack, [-1.86, 1.86].map(function (x) { return block(0.09, 3.6, 0.09, x, -0.14, -0.38, 0.015); }), M.steel);
        [1.22, 0, -1.22].forEach(function (y) { var g = new T.Group(); g.position.y = y; g.scale.setScalar(K); o.root.add(g); add(rack, block(3.72, 0.06, 0.62, 0, y - 0.78 * K - 0.03, -0.12, 0.015), M.stand); rows.push(bench(o, g, false)); }); o.slides = rows.map(function (r) { return r.magnetHit; });
        o.outline = function (e) { var out = []; [-2.05, 2.05].forEach(function (x) { [-0.65, 0.65].forEach(function (z) { out.push(new T.Vector3(x, -1.98 - 0.4 * e, z)); }); out.push(new T.Vector3(x, 1.85 + 0.6 * e, 0)); }); return out; };
        o.show = function (s, d, e) {
          var k = s.coil, a = SLIDE_IN.read(k), b = Object.assign({}, a), sign = a.south ? -1 : 1, T1 = s.time, limit = IND.LIMITS.time.min; step = !k.move && d.ghost !== null;
          volts[0] = step ? d.ghost : d.emf; volts[1] = volts[2] = 2 * volts[0];
          if (!step) { // the fast magnet makes the same push in half the time, then waits
            var t = a.m >= 1 ? T1 : a.way > 0 ? a.m * T1 : 2 * T1 + (1 - a.m) * T1, into = clamp(t / (T1 / 2), 0, 1), out = clamp((t - 2 * T1) / (T1 / 2), 0, 1), live = a.move && (a.move > 0 ? into < 1 : out < 1);
            b.m = into - out; var bend = Math.sin(Math.PI * a.m) * Math.PI / 2, speed = k.goal === null || bend < 0.05 ? 1 / T1 : Math.min(1 / limit, Math.abs(k.rate) / (s.turns || 1) / bend);
            volts[1] = live ? IND.emf(s.turns, s.flux * sign * a.move * Math.sin(Math.PI * b.m) * Math.PI / 2 * 2 * speed, 1) : 0;
          }
          rows.forEach(function (r, i) {
            var at = i === 1 ? b : a, v = volts[i], way = s.closed && Math.abs(v) >= 0.05 && (!step || k.stepClosed) ? Math.sign(v) : 0, share = (1 - Math.cos(Math.PI * at.m)) / 2 * sign;
            showBench(r, s, d, e, at, v, way, step, i === 2 ? s.turns * 2 : s.turns, share, 2 * IND.range(s)); // one scale for all three, wide enough for twice the voltage
          });
        };
        o.words = function (s, d, apart) { return [['b', 'Faster change or more turns: more voltage'], ['span', small ? '' : 'Same magnet and same change in flux in all three.'], ['i', small ? '' : apart || 'The readout and graphs follow the first move.']]; };
        o.labels = text.map(function (name, i) { return [function () { return name + ': ' + IND.signedText(volts[i]) + (step ? ' average' : ''); }, rows[i].room, [2.05, 0.3, 0.1], 1, always]; }); o.volts = function () { return volts; };
        return o;
      }
    };

    /* one magnet on a rail in front of one coil. Plus voltage drives current whose own field runs to the right, as in math/induction.js */
    var CX = 0.85, OUT = -1.72, HM = 0.66; // coil centre, magnet centre when right out, half the magnet
    function bench(o, parent, full) {
      function part(n, by) { var g = new T.Group(); g.name = n; parent.add(g); o.parts.push([g, by]); return g; }
      var room = part('room', full ? [0, -0.5, 0] : [0, -0.2, 0]), coil = part('coil', full ? [0, 1.0, 0] : [0, 0.35, 0]), carrier = part('carrier', [0, 0, 0]), deck = full ? -1.3 : -0.78, set = { room: room, coil: coil, windings: {}, full: full }, resin = [], steel = [], brass = [], copper = [];
      /* magnet with its own field, so the field travels with it */
      set.magnet = new T.Group(); set.magnet.name = 'magnet'; carrier.add(set.magnet); set.turner = new T.Group(); set.magnet.add(set.turner); bar(set.turner, HM, 0.44, 0.44, 0.36);
      set.field = new T.Group(); set.turner.add(set.field); var paths = []; (full ? [40, 64, 84] : [40, 66]).forEach(function (deg, i) { for (var k = 0; k < 6; k++) { var c = Math.cos(k * 60 * RAD), z = Math.sin(k * 60 * RAD); paths.push({ i: i, k: k, pts: poleLine(deg).map(function (p) { return [p[0] * HM * 0.85, p[1] * HM * 0.85 * c, p[1] * HM * 0.85 * z]; }) }); } });
      add(set.field, paths.map(function (p) { return wire(p.pts, full ? 0.011 : 0.014, 5, false, true); }), M.weak, false).name = 'magnetLines'; paths.forEach(function (p) { p.at = walker(p.pts); }); set.tips = darts(set.field, 12, M.strong, 'magnetHeads'); set.tips.start(); paths.forEach(function (p) { if ((p.k + p.i) % 2) return; p.at(0.5, AT, DIR); set.tips.put(AT, DIR, 1, 0.1); }); set.tips.end(); // north to south outside
      set.magnetHit = hit(set.magnet, new T.BoxGeometry(2 * HM + 0.3, 0.9, 0.9), 'magnetHit');
      set.force = new T.Group(); set.force.name = 'forceOnMagnet'; set.magnet.add(set.force); set.force.position.x = -HM - 0.62; // behind the magnet, so the coil never hides it
      add(set.force, arrowX(0.42, 0.034), M.turn, false);
      /* coil on a clear former */
      add(coil, sweep(rect(CX - 0.74, CX + 0.74, 0.46, 0.5, 0.005), 0, 360, 56, 'all'), M.clear, false).renderOrder = 3; add(coil, [-1, 1].map(function (e) { return sweep(rect(CX + e * 0.77 - 0.04, CX + e * 0.77 + 0.04, 0.46, 0.8, 0.012), 0, 360, 56, 'all'); }), M.resin);
      set.wound = new T.Group(); set.wound.rotation.z = -Math.PI / 2; set.wound.position.x = CX; coil.add(set.wound); set.flow = darts(set.wound, 72, M.current, 'currentArrows');
      var pane = new T.CircleGeometry(0.45, 40); pane.rotateY(Math.PI / 2); pane.translate(CX, 0, 0); var glow = add(coil, pane, M.tint, false); glow.renderOrder = 6; glow.name = 'fluxPane';
      set.own = new T.Group(); set.own.name = 'ownField'; coil.add(set.own); set.own.position.set(CX, full ? 1.25 : 0.98, 0); add(set.own, arrowX(0.6, 0.032), M.arrow, false);
      set.plates = [['A', 1], ['B', -1]].map(function (p) { var x = CX + p[1] * 0.77, out = { cap: add(coil, block(0.34, 0.3, 0.07, x, 0.96, 0, 0.015), M['cap' + p[0]], false), key: p[0] }; ['N', 'S'].forEach(function (n, i) { out[n] = add(coil, [0, Math.PI].map(function (turned) { var l = letter(i, 0.29); l.rotateY(turned); return shift(l, x, 0.96, turned ? -0.04 : 0.04); }), M.letters, false); out[n].renderOrder = 4; }); return out; });
      /* rail, stands and voltmeter. The voltmeter goes across the coil, so it reads with the switch open too */
      add(room, [-0.12, 0.12].map(function (z) { return block(4.55, 0.05, 0.05, -0.28, -0.25, z, 0.01); }), M.steel); [-2.5, 1.94].forEach(function (x) { resin.push(block(0.12, -0.22 - deck, 0.42, x, (deck - 0.22) / 2, 0)); }); [-1, 1].forEach(function (e) { resin.push(block(0.12, -0.74 - deck + 0.06, 0.5, CX + e * 0.77, (deck - 0.7) / 2, 0)); });
      add(room, [block(0.86, 0.8, 0.16, 2.42, 0.1, -0.02, 0.06), block(0.12, Math.max(0.05, -0.28 - deck), 0.12, 2.42, (deck - 0.28) / 2, -0.02)], M.resin); add(room, shift(new T.PlaneGeometry(0.74, 0.62), 2.42, 0.13, 0.064), M.white, false);
      var ticks = []; for (var i = -5; i <= 5; i++) { var tk = new T.PlaneGeometry(0.014, i % 5 ? 0.05 : 0.09); tk.translate(0, 0.42, 0); tk.rotateZ(i * 9 * RAD); ticks.push(shift(tk, 2.42, -0.09, 0.07)); } add(room, ticks, M.mark, false);
      set.needle = new T.Group(); set.needle.name = 'needle'; set.needle.position.set(2.42, -0.09, 0.08); room.add(set.needle); add(set.needle, shift(new T.PlaneGeometry(0.022, 0.42), 0, 0.2, 0), M.mark, false); add(set.needle, new T.CircleGeometry(0.035, 18), M.mark, false);
      /* leads. Plus current leaves the coil at its right end and comes back at the left */
      var L = CX - 0.62, R = CX + 0.62, low = deck + 0.05, zl = 0.42;
      copper.push(wire(rounded([[R, -0.56, 0], [R, low, zl]], 0.05, 4), 0.026, 8, false), wire(rounded([[L, -0.56, 0], [L, low, zl]], 0.05, 4), 0.026, 8, false), wire(rounded([[R, low, zl], [2.3, low, zl], [2.3, -0.24, 0.1]], 0.08, 5), 0.016, 6, false), wire(rounded([[L, low, zl], [L, low, zl + 0.13], [2.54, low, zl + 0.13], [2.54, -0.24, 0.1]], 0.08, 5), 0.016, 6, false));
      if (full) {
        var Z = 1.05; add(room, block(5.8, 0.14, 2.2, 0.05, deck - 0.07, 0.35, 0.05), M.stand);
        /* the main wires pass outside the thin voltmeter wires */
        var outer = [[R, low, zl], [2.0, low, zl], [2.0, low, Z], [1.35, low, Z]], middle = [[1.35, low, Z], [0.32, low, Z]], home = [[-0.24, low, Z], [-0.55, low, Z], [-0.55, low, zl], [L, low, zl]];
        copper.push(wire(rounded(outer, 0.1, 5), 0.026, 8, false), wire(middle, 0.026, 8, false), wire(rounded(home, 0.1, 5), 0.026, 8, false)); set.path = walker(rounded(outer.concat([[0.32, low, Z], [-0.24, low, Z]], home.slice(1)), 0.1, 5)); set.load = darts(room, 14, M.current, 'loadArrows');
        brass.push(shift(cyl(0.13, 0.13, 0.14, 24), 1.35, deck + 0.1, Z)); var bulb = add(room, shift(new T.SphereGeometry(0.2, 28, 20), 1.35, deck + 0.34, Z), M.lamp, false); bulb.name = 'lamp'; bulb.renderOrder = 5;
        resin.push(block(0.86, 0.06, 0.34, 0.04, deck + 0.03, Z, 0.02)); [-0.24, 0.32].forEach(function (x) { brass.push(block(0.09, 0.16, 0.12, x, deck + 0.13, Z, 0.015)); });
        set.blade = new T.Group(); set.blade.name = 'switchBlade'; set.blade.position.set(-0.24, deck + 0.18, Z); room.add(set.blade); add(set.blade, block(0.6, 0.035, 0.07, 0.29, 0, 0, 0.012), M.brass); add(set.blade, shift(alongX(cyl(0.05, 0.06, 0.24, 20)), 0.7, 0, 0), M.knob); set.switchHit = hit(room, block(1.15, 0.8, 0.6, 0.05, deck + 0.3, Z, 0.02), 'switchHit');
      }
      add(room, resin, M.resin); if (brass.length) add(room, brass, M.brass); add(room, copper, M.copper); return set;
    }
    // limit: volts at the end of the meter scale. at: where the magnet is. volts: this coil's voltage. way: which way its current runs, 0 for none. past: the move is over, so its arrows are faded.
    function showBench(set, s, d, e, at, volts, way, past, turns, flux, limit) {
      var calm = 1 - smooth(clamp(e * 1.6, 0, 1)), n = Math.max(1, Math.round(turns / 50)), k, on = calm > 0.98; // one loop for 50 turns
      if (!set.windings[n]) set.windings[n] = winding(set.wound, n, 0.62, 0.51, false); Object.keys(set.windings).forEach(function (x) { set.windings[x].mesh.visible = Number(x) === n; }); var w = set.windings[n];
      set.magnet.position.x = OUT + (CX - OUT) * at.m; set.turner.rotation.y = at.south ? Math.PI : 0; set.field.visible = calm > 0.02; M.weak.opacity = 0.5 * calm; M.strong.opacity = 0.9 * calm; M.tint.opacity = (0.04 + 0.3 * Math.abs(flux)) * calm; M.arrow.opacity = M.current.opacity = past ? 0.5 : 1;
      set.needle.rotation.z = -clamp(volts / limit, -1, 1) * 45 * RAD;
      // Charge moved so far follows the flux, so the arrows run one way going in and the other way coming out.
      set.flow.start(); if (on) ride(set.flow, w, false, way, Math.max(0.09, w.r * 1.5), -flux * 1.5); set.flow.end();
      if (set.load) { set.load.start(); if (way && on) for (k = 0; k < 10; k++) { set.path(share1(k / 10 - flux * 0.5), AT, DIR); AT.y += 0.03; set.load.put(AT, DIR, way, 0.12); } set.load.end(); set.blade.rotation.z = s.closed ? 0 : 0.95; }
      var near = way ? (way > 0 ? 'S' : 'N') : '', far = way ? (way > 0 ? 'N' : 'S') : ''; // the coil's own field leaves its north end
      set.plates.forEach(function (p) { var pole = p.key === 'A' ? far : near; p.cap.visible = !!pole; p.cap.material.color.set(p.key === 'A' ? (d.show > 0 ? '#b9202b' : '#1f4b9c') : (d.show > 0 ? '#1f4b9c' : '#b9202b')); p.N.visible = pole === 'N'; p.S.visible = pole === 'S'; });
      set.own.visible = !!way && on; set.own.scale.x = way || 1; set.force.visible = !!way && on; set.force.scale.x = near === (at.south ? 'S' : 'N') ? -1 : 1; // like poles push it back out, unlike poles pull it back in
      M.copper.emissiveIntensity = way ? (past ? 0.07 : 0.14) : 0;
    }

    /* ground, lights */
    var ground = new T.Group(); scene.add(ground); var floorAt = solenoid ? FLOOR : hand ? -2.16 : -2.26;
    function buildGround() {
      var b = new T.Mesh(tint(new T.PlaneGeometry(6.4, 6.4)), M.blob); b.rotation.x = -Math.PI / 2; b.position.y = 0.002; b.renderOrder = -2; ground.add(b);
      var f = new T.Mesh(new T.PlaneGeometry(40, 40), M.floor); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; f.renderOrder = -3; ground.add(f); ground.position.y = floorAt;
    }
    var key = new T.DirectionalLight(), fill = new T.DirectionalLight(), rimLight = new T.DirectionalLight();
    key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.025; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 24; scene.add(key, fill, rimLight);

    /* theme. Colours, light and backdrop only. The shapes and the layout stay as they are */
    var envs = {}, style = 0, ink = INKS[3], small = false, sized = false;
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      var look = LOOKS[next]; style = next; ink = INKS[next];
      if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure;
      stage.className = 'cl-stage ' + look.css + (small ? ' cl-small' : ''); stage.style.background = look.back; sized = false;
      lamp(key, look.key); lamp(fill, look.fill); lamp(rimLight, look.rim); M.cast.color.set(look.parts.cast.color); M.floor.opacity = look.floor; M.blob.opacity = look.blob;
      LOOPMATS.concat([M.strong, M.weak, M.tint, M.arrow]).concat(M.trace ? [M.trace] : []).forEach(function (m) { m.color.set(look.field); });
      M.turn.color.set(look.push); M.current.color.set(look.flow); M.volts.color.set(ink.volts);
    }

    /* callouts: words or a function, group, anchor, shown on phones, when */
    function assembled(v) { return v.e < 0.4; } function always() { return true; }
    var LIST = solenoid ? [
      [function (s, d) { return core3 ? 'Lead 1, current in' : 'End A' + (d.poles.A ? ', ' + (d.poles.A === 'N' ? 'north' : 'south') + ' pole' : ''); }, core3 ? 'base' : 'core', core3 ? [-HALF, FLOOR + 0.4, 0.36] : [ROD.half, 0.1, 0], turner, always],
      [function (s, d) { return core3 ? 'Lead 2, current out' : 'End B' + (d.poles.B ? ', ' + (d.poles.B === 'N' ? 'north' : 'south') + ' pole' : ''); }, core3 ? 'base' : 'core', core3 ? [HALF, FLOOR + 0.4, -0.36] : [-ROD.half, 0.1, 0], turner, always],
      [function (s) { return core3 ? s.turns + ' turns' + (small ? '' : ', each loop is ' + LAW.PER_LOOP) : 'Copper winding, not every turn drawn'; }, 'winding', [0.3, 0.72, 0.3], core3, always],
      [function (s) { return core3 && s.core !== 'iron' ? 'Iron core' : core3 ? 'Laminated iron core' : 'Laminated steel core'; }, 'core', [core3 ? 1.5 : -1.42, 0.3, 0.3], core3, function (v) { return !core3 || (v.s.core === 'iron' ? v.s.swap > 0.6 : v.s.swap < 0.4); }],
      ['Air core: hollow tube', 'bobbin', [1.3, 0.3, 0.42], 1, function (v) { return core3 && v.s.core !== 'iron' && v.s.swap >= 0.4; }], ['Coil former', 'bobbin', [1.335, 0.55, 0.6], 0, always],
      ['Compass, red tip follows the field', 'field', null, 0, function (v) { return turner && v.d.circ && v.e < 0.02; }], ['Field lines', 'field', [0.3, 1.72 * Math.cos(60 * RAD), 1.72 * Math.sin(60 * RAD)], 0, function (v) { return v.e < 0.02 && G.field.visible && (core3 ? LAW.fluxShare(v.s, v.d.amps) > 0.2 : MODEL.coilLevel(v.d.mmf) > 2.8); }]
    ] : [
      ['North pole', 'northPole', wave ? [-1.6, 0.84, 0.6] : [-1.6, 0.84, 0.5], 0, always], ['South pole', 'southPole', wave ? [1.6, 0.84, 0.6] : [1.6, 0.84, 0.5], 0, always],
      [wave ? 'Coil side A' : 'Marked side of the coil', 'rotor', null, 1, always], ['Slip rings', 'rotor', [0.1, END * 1.23, wave ? -0.18 : -0.1], 1, always],
      ['Carbon brushes', 'base', wave ? [-0.36, 0.05, 1.36] : [0.36, -1.36, 0.06], 0, always], ['Iron frame', 'yoke', [0, wave ? 0.6 : 0.62, BACK * 1.45], 0, always],
      ['Field, N to S', 'field', wave ? [-0.95, 0.46, -0.62] : [-0.95, 0.46, 0.62], 0, assembled]
    ].concat(hand ? [[function (s) { return s.closed ? 'Switch closed' : 'Switch open'; }, 'base', [-0.62, -1.86, 1.62], 1, always], ['Load', 'base', [0.35, -1.7, 1.6], 0, always], ["Coil's own field", 'rotor', null, 0, function (v) { return own.visible; }]] : []);
    var LABELS = [];
    function buildLabels() {
      LABELS = []; LIST.forEach(function (l) { addLabel(l, G[l[1]], ''); });
    }
    function addLabel(l, parent, owner) { // owner: the linked machine it belongs to, or nothing for the regular rig
        var i = LABELS.length, o = div('cl-lab', layer), line = shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }, svg), dot = shape('circle', { r: 2.8, fill: 'currentColor' }, svg);
        if (typeof l[0] === 'string') o.textContent = l[0];
        LABELS.push({ id: i, owner: owner, words: l[0], div: o, line: line, dot: dot, group: parent, at: new T.Vector3().fromArray(l[2] || [0, 0, 0]), follow: !l[2], main: l[3], when: l[4], side: 0, w: 0, h: 0, x: 0, y: 0, on: true });
    }
    var tmp = new T.Vector3();
    function onScreen(point, matrix) { tmp.copy(point).applyMatrix4(matrix).project(camera); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; }
    function anchor(l) { // parts that move under their label
      if (turner) return onScreen(l.at.set(0, 0, 0), compass.matrixWorld);
      if (l.group === G.rotor && /own field/.test(l.words)) return onScreen(l.at.set(0.45, 0, 0), own.matrixWorld);
      return onScreen(l.at.set(0, wave ? 0.2 : 0.4, -WIDE), rotor.matrixWorld);
    }
    // Text sits down the left and right of the picture area and never over the dot of another callout.
    function layout(show, seen) {
      if (!sized) { LABELS.forEach(function (l) { l.w = 0; }); sized = true; }
      var sides = [[], []], left = area.x0 + 8, right = area.x1 - 8, mid = (area.x0 + area.x1) / 2;
      LABELS.forEach(function (l) {
        var on = show && l.owner === subject && !!l.when(seen) && (!(small || extra) || !!l.main) && l.group.visible;
        if (on !== l.on) { l.on = on; l.div.style.display = l.line.style.display = l.dot.style.display = on ? '' : 'none'; l.w = 0; }
        if (!on) return;
        if (typeof l.words === 'function') { var t = l.words(seen.s, seen.d); if (l.div.textContent !== t) { l.div.textContent = t; l.w = 0; } }
        if (!l.w) { l.w = l.div.offsetWidth; l.h = l.div.offsetHeight; }
        var p = l.follow ? anchor(l) : onScreen(l.at, l.group.matrixWorld); l.x = clamp(p[0], area.x0, area.x1); l.y = clamp(p[1], area.y0, area.y1);
        if (extra) l.side = -1; // the AC-01 parts stand on the right
        else if (!l.side || Math.abs(l.x - mid) > (area.x1 - area.x0) * 0.07) l.side = l.x < mid ? -1 : 1;
        sides[l.side < 0 ? 0 : 1].push(l);
      });
      sides.forEach(function (list, id) {
        if (!list.length) return;
        list.sort(function (a, b) { return a.y - b.y || a.id - b.id; });
        var top = area.y0 + 4, bottom = area.y1 - 6, gap = small ? 4 : 8, y = top, i, l, tries, block;
        list.forEach(function (o) { o.ty = clamp(o.y - o.h / 2 + (o.y < (area.y0 + area.y1) / 2 ? -H * 0.05 : H * 0.04), top, Math.max(top, bottom - o.h)); });
        function spot(l) { return id === 0 ? left : right - l.w; }
        function covers(l) { var x = spot(l); return LABELS.filter(function (o) { return o.on && o.x > x - 5 && o.x < x + l.w + 5 && o.y > l.ty - 5 && o.y < l.ty + l.h + 5; })[0]; }
        for (i = 0; i < list.length; i++) { l = list[i]; tries = 0; l.ty = Math.max(l.ty, y); while (tries++ < 8 && (block = covers(l))) l.ty = block.y + 6; y = l.ty + l.h + gap; }
        y = bottom;
        for (i = list.length - 1; i >= 0; i--) { l = list[i]; tries = 0; if (l.ty > y - l.h) { l.ty = y - l.h; while (tries++ < 8 && (block = covers(l))) l.ty = block.y - l.h - 6; } y = l.ty - gap; }
        list.forEach(function (l) {
          var x = spot(l), cy = l.ty + l.h / 2, edge = id === 0 ? x + l.w : x, elbow = edge + (id === 0 ? 1 : -1) * 10;
          if (id === 0 ? l.x < elbow : l.x > elbow) { edge = elbow = clamp(l.x, x + 8, Math.max(x + 8, x + l.w - 8)); cy = l.y < l.ty ? l.ty : l.ty + l.h; }
          l.div.style.transform = 'translate(' + x.toFixed(1) + 'px,' + l.ty.toFixed(1) + 'px)';
          l.line.setAttribute('d', 'M' + edge.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + elbow.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + l.x.toFixed(1) + ' ' + l.y.toFixed(1));
          l.dot.setAttribute('cx', l.x.toFixed(1)); l.dot.setAttribute('cy', l.y.toFixed(1));
        });
      });
    }

    /* ---------- flat graphs beside or under the picture ---------- */
    function text(words, x, y, colour, size, align, bold) { pen.font = (bold ? 700 : 500) + ' ' + (size || 12) + 'px ' + FONT; pen.textAlign = align || 'left'; pen.textBaseline = 'middle'; pen.fillStyle = colour || ink.ink; pen.fillText(words, x, y); }
    function trace(pts, colour, width, dash) { if (pts.length < 2) return; pen.save(); pen.setLineDash(dash || []); pen.lineJoin = 'round'; pen.lineCap = dash ? 'butt' : 'round'; pen.beginPath(); pts.forEach(function (p, i) { if (i) pen.lineTo(p[0], p[1]); else pen.moveTo(p[0], p[1]); }); pen.strokeStyle = colour; pen.lineWidth = width; pen.stroke(); pen.restore(); }
    function spot(x, y, r, colour) { pen.beginPath(); pen.arc(x, y, r, 0, TAU); pen.fillStyle = colour; pen.fill(); pen.strokeStyle = ink.sheet; pen.lineWidth = 1.5; pen.stroke(); }
    function within(x, y, w, h, fn) { pen.save(); pen.beginPath(); pen.rect(x, y, w, h); pen.clip(); fn(); pen.restore(); }
    function sheetFrame() { pen.fillStyle = ink.sheet; pen.fillRect(panel.x, panel.y, panel.w, panel.h); pen.strokeStyle = ink.edge; pen.lineWidth = 1; pen.strokeRect(panel.x + 0.5, panel.y + 0.5, panel.w - 1, panel.h - 1); }

    function dialPlot(x, y, w, h, limit, d) {
      var cx = x + w / 2, cy = y + h - 14, r = Math.min(w * 0.42, h - 34), spread = 1.15;
      function at(v, k) { var a = clamp(v / limit, -1, 1) * spread; return [cx + Math.sin(a) * r * k, cy - Math.cos(a) * r * k]; }
      var arc = []; for (var i = -10; i <= 10; i++) { arc.push(at(limit * i / 10, 1)); trace([at(limit * i / 10, 1), at(limit * i / 10, i % 5 ? 0.93 : 0.86)], ink.axis, i % 5 ? 1 : 2); }
      trace(arc, ink.axis, 1.5); text('0', cx, cy - r - 9, ink.soft, 12, 'center'); text('\u2212' + limit, x + 2, cy, ink.soft, 12); text('+' + limit, x + w - 2, cy, ink.soft, 12, 'right'); text('V', cx, cy - r * 0.45, ink.volts, 16, 'center', true);
      if (d.ghost !== null) trace([[cx, cy], at(d.ghost, 0.95)], ink.volts, 2, [4, 5]);
      trace([[cx, cy], at(d.emf, 0.95)], ink.volts, 3); spot(cx, cy, 5, ink.ink);
    }
    function plotCoil(s, d) {
      var k = s.coil, P = panel, limit = IND.range(s), top = P.y + 6, span = Math.max(0.1, 4.5 * s.time), from = Math.max(0, k.t - span), left = P.x + 46, wide = P.w - 56;
      if (!small) { var gh = Math.min(P.h * 0.32, 130); text('Voltmeter', P.x + 10, top + 7, ink.volts, 12.5, 'left', true); dialPlot(P.x + P.w / 2 - Math.min(110, P.w / 2 - 12), top + 8, Math.min(220, P.w - 24), gh - 8, limit, d); top += gh + 2; }
      var each = (P.y + P.h - top) / 2;
      [['Flux, Wb', ink.field, s.flux, function (p) { return s.flux * p[1]; }, '1 s shown = ' + IND.SCALE + ' s'], ['Voltage, V', ink.volts, limit, function (p) { return IND.volts(s, p[2]); }, IND.signedText(d.emf)]].forEach(function (g, row) {
        var t = top + row * each + 20, b = top + (row + 1) * each - 9, mid = (t + b) / 2, amp = (b - t) / 2;
        function X(v) { return left + (v - from) / span * wide; } function Y(v) { return mid - clamp(v / g[2], -1, 1) * amp; }
        text(g[0], left, t - 9, g[1], 12.5, 'left', true); text(g[4], left + wide, t - 9, row ? g[1] : ink.soft, 12, 'right', !!row);
        [1, 0, -1].forEach(function (v) { trace([[left, Y(v * g[2])], [left + wide, Y(v * g[2])]], v ? ink.grid : ink.axis, v ? 1 : 1.3); if (v === 0 ? b - t > 40 : true) text(signed(v, IND.plain(Math.abs(v * g[2]))), left - 5, Y(v * g[2]), ink.soft, 11, 'right'); });
        within(left - 2, t - 3, wide + 7, b - t + 6, function () {
          var pts = k.points.filter(function (p, i) { var n = k.points[i + 1]; return !n || n[0] >= from; }).map(function (p) { return [Math.max(left - 1, X(p[0])), Y(g[3](p))]; });
          trace(pts, g[1], 2.4); var end = pts[pts.length - 1]; if (end) spot(end[0], end[1], 4, g[1]);
        });
      });
    }
    function plotRise(s, d) {
      var m = LAW.MODES[s.mode], fall = s.mode === 'fall', limit = LAW.range(s.mode), most = LAW.LIMITS.amps.max, P = panel, left = P.x + 48, wide = P.w - 60, foot = 18, each = (P.h - foot - 4) / 2;
      var all = LAW.trace(s), done = LAW.trace(s, s.core, s.t), other = LAW.trace(s, s.core === 'iron' ? 'air' : 'iron');
      function X(t) { return left + t / m.span * wide; }
      [['Current, A', ink.current, 1, 0, most, d.amps, LAW.ampsText(d.amps)], ['Back-EMF, V', ink.volts, 2, fall ? 0 : -limit, fall ? limit : 0, d.live ? d.emf : 0, IND.signedText(d.emf)]].forEach(function (g, row) {
        var t = P.y + 2 + row * each + 19, b = P.y + 2 + (row + 1) * each - 6;
        function Y(v) { return b - (clamp(v, g[3], g[4]) - g[3]) / (g[4] - g[3]) * (b - t); } function line(q) { return q.map(function (p) { return [X(p[0]), Y(p[g[2]])]; }); }
        text(g[0], left, t - 10, g[1], 12.5, 'left', true); text(g[6], left + wide, t - 10, g[1], 12.5, 'right', true);
        for (var n = 1; n <= 5; n++) trace([[left + wide * n / 5, t], [left + wide * n / 5, b]], ink.grid, 1);
        [g[3], g[4]].forEach(function (v) { trace([[left, Y(v)], [left + wide, Y(v)]], v ? ink.grid : ink.axis, 1.2); text(signed(row ? v : 0, IND.plain(Math.abs(v), 2)), left - 6, Y(v), ink.soft, 11, 'right'); });
        trace(line(other), ink.dash, 1.7, [6, 5]); pen.globalAlpha = 0.42; trace(line(all), g[1], 2.4); pen.globalAlpha = 1; trace(line(done), g[1], 3);
        if (!row && !fall) { // one time constant: 63% of the final current
          var share = s.amps * LAW.risen(d.tau, d.tau), xx = X(d.tau), yy = Y(share); trace([[left, yy], [xx, yy], [xx, b]], ink.ink, 1.4, [4, 3]); spot(xx, yy, 4, ink.ink);
          var over = Y(s.amps) - 11, note = b - yy > 26 ? yy + 14 : over > t + 5 ? over : b - yy > 13 ? (yy + b) / 2 : null; // never over the graph's title
          if (note !== null) text('63% at \u03c4' + (wide > 200 ? ' = ' + IND.plain(d.tau, 5) + ' s' : ''), xx + 9, note, ink.ink, 12, 'left', true);
        }
        trace([[X(s.t), t], [X(s.t), b]], ink.axis, 1, [2, 3]); spot(X(s.t), Y(g[5]), 4.5, g[1]);
        if (row) text('Dashed: ' + (s.core === 'iron' ? 'air' : 'iron') + ' core', left + wide - 4, fall ? t + 11 : b - 11, ink.soft, 11.5, 'right');
      });
      var base = P.y + P.h - 10; text('0 s', left, base, ink.soft, 11); text(IND.plain(m.span / 2, 4) + ' s', X(m.span / 2), base, ink.soft, 11, 'center'); text(IND.plain(m.span, 4) + ' s', left + wide, base, ink.soft, 11, 'right');
    }
    var waveBox = null, link = null, ends = [], endAt = new T.Vector3();
    function plotWave(s, d) {
      var P = panel, x0 = P.x + (small ? 14 : 22), x1 = P.x + P.w - 14, base, amp, i, pts = [], lines = [], row = '';
      // The standard comes from the course profile, so nothing here names a country or a clause.
      var AU = ECD.course && ECD.course.countries && ECD.course.countries.AU; pen.font = '500 11px ' + FONT;
      ((AU && AU.standard) || 'Standard: TBC.').split(' ').forEach(function (w) { if (row && pen.measureText(row + ' ' + w).width > P.w - 24) { lines.push(row); row = w; } else row += (row ? ' ' : '') + w; }); lines.push(row);
      var room = [P.y + 44, P.y + P.h - (small ? 34 + 14 * Math.min(lines.length, 1) : 64)];
      if (small) { base = (room[0] + room[1]) / 2; amp = (room[1] - room[0]) / 2; }
      else { // same height as the coil, so the dashed line runs level from the usual view
        var hub = onScreen(endAt.set(0, TALL, 0), G.rotor.matrixWorld), rise = onScreen(endAt.set(-WIDE, TALL, 0), G.rotor.matrixWorld); base = clamp(hub[1], room[0] + 40, room[1] - 40); amp = clamp(Math.abs(rise[1] - hub[1]), 36, Math.min(base - room[0], room[1] - base));
      }
      function X(deg) { return x0 + (x1 - x0) * deg / 360; } var full = extra ? extra.most(s, d) : d.peak || 1; function Y(v) { return base - amp * v / full; }
      text('Voltage from the coil', P.x + 10, P.y + 14, ink.volts, 12.5, 'left', true); text(num(d.now) + ' V now', P.x + P.w - 10, P.y + 14, ink.volts, 12.5, 'right', true);
      text('Peak ' + num(d.peak) + ' V', P.x + 10, P.y + 31, ink.ink, 11.5); text(num(s.volts) + ' V RMS, dashed', P.x + P.w - 10, P.y + 31, ink.soft, 11.5, 'right');
      for (i = 0; i <= 4; i++) trace([[X(i * 90), base - amp], [X(i * 90), base + amp]], ink.grid, 1);
      trace([[x0, base], [x1, base]], ink.axis, 1.3); trace([[x0, Y(d.peak)], [x1, Y(d.peak)]], ink.grid, 1); trace([[x0, Y(s.volts)], [x1, Y(s.volts)]], ink.dash, 1.4, [5, 4]);
      if (extra) extra.plot(s, d, X, Y);
      for (i = 0; i <= 90; i++) pts.push([X(i * 4), Y(d.peak * Math.sin(i * 4 * RAD))]);
      pen.globalAlpha = 0.42; trace(pts, ink.volts, 2.4); pen.globalAlpha = 1; var dot = [X(s.phase), Y(d.now)]; trace(pts.filter(function (p) { return p[0] <= dot[0]; }).concat([dot]), ink.volts, 3.2); spot(dot[0], dot[1], 6, ink.volts);
      [0, 180, 360].forEach(function (deg) { text(deg + '\u00b0', X(deg), base + amp + 11, ink.soft, 11, deg === 0 ? 'left' : deg === 360 ? 'right' : 'center'); });
      if (!small || lines.length < 2) text('One cycle ' + num(d.period, 2) + ' ms at ' + num(s.hz) + ' Hz', (x0 + x1) / 2, base + amp + (small ? 24 : 30), ink.ink, 12, 'center', true);
      lines.forEach(function (words, n) { var yy = base + amp + (small ? (lines.length > 1 ? 26 : 39) : 52) + n * 14; if (yy < P.y + P.h - 4) text(words, P.x + 12, yy, ink.soft, 11); });
      waveBox = { x0: x0, x1: x1, y0: P.y, y1: P.y + P.h, dot: dot };
    }
    // Dot = towards the viewer, cross = away. Worked out from where the camera really is.
    function buildEnds() {
      link = shape('path', { fill: 'none', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, svg);
      ends = [['A', '#e08a4f', -WIDE], ['B', '#a06a48', WIDE]].map(function (e) { var g = shape('g', {}, svg); return { z: e[2], g: g, ring: shape('circle', { r: 11, fill: e[1], stroke: '#14181b', 'stroke-width': 1.6 }, g), dot: shape('circle', { r: 3.8, fill: '#14181b' }, g), cross: shape('path', { d: 'M-5.500 -5.500L5.500 5.500M5.500 -5.500L-5.500 5.500', stroke: '#14181b', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, g), name: (function () { var t = shape('text', { x: 0, y: -15, 'text-anchor': 'middle', 'font-family': FONT, 'font-size': 13, 'font-weight': 700, fill: 'currentColor' }, g); t.textContent = e[0]; return t; })() }; });
    }
    function showEnds(s, d, e) {
      var eye = eyeIn(rotor, tmp.set(0, 0, 0)), front = eye.y >= 0 ? 1 : -1, clear = Math.abs(eye.y) / (eye.length() || 1), plus = Math.abs(d.now) < d.peak * 0.005 ? 0 : Math.sign(d.now), on = clear > 0.25 && e < 0.02;
      ends.forEach(function (o, n) {
        var p = onScreen(endAt.set(0, front * TALL, o.z), rotor.matrixWorld), out = plus * front * (n ? -1 : 1); o.at = p; o.out = out;
        o.g.style.display = on ? '' : 'none'; o.g.setAttribute('transform', 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')'); o.dot.style.display = out > 0 ? '' : 'none'; o.cross.style.display = out < 0 ? '' : 'none';
      });
      link.style.opacity = extra ? 0.45 : ''; // it crosses the parts beside the coil
      link.style.display = on ? '' : 'none'; link.setAttribute('stroke', ink.volts); link.setAttribute('d', 'M' + ends[0].at.map(function (v) { return v.toFixed(1); }).join(' ') + 'L' + waveBox.dot.map(function (v) { return v.toFixed(1); }).join(' '));
    }
    function drawSheet(s, d) { pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.clearRect(0, 0, W, H); pen.globalAlpha = 1; sheetFrame(); if (hand) plotCoil(s, d); else if (core3) plotRise(s, d); else plotWave(s, d); }

    /* framing: fit the real silhouette in the space the words and graphs leave */
    var W = 0, H = 0, ratio = 1, area = { x0: 0, y0: 0, x1: 1, y1: 1 }, panel = { x: 0, y: 0, w: 1, h: 1 }, dirtySize = true, fitDist = 10, fitTarget = new T.Vector3(), probe = new T.PerspectiveCamera(27, 1, 0.5, 90), framed = false, turn = 0, turnLeft = 0, bounds = {};
    function measure() { // each group's own box in the room, before anything moves
      Object.keys(SHIFT).forEach(function (n) { G[n].position.set(0, 0, 0); }); if (turner) body.rotation.y = 0; if (rotor) rotor.rotation.y = 0; scene.updateMatrixWorld(true);
      Object.keys(SHIFT).forEach(function (n) { var b = new T.Box3(); G[n].traverse(function (o) { if (o.isMesh && !o.isInstancedMesh && o.name.indexOf('Hit') < 0) b.expandByObject(o); }); if (b.isEmpty()) return; bounds[n] = { box: b, by: SHIFT[n].clone().applyQuaternion(G[n].parent === body && !turner ? body.quaternion : new T.Quaternion()) }; });
    }
    function silhouette(e) {
      var out = [], k, a;
      if (act) return act.outline(e);
      if (solenoid) { // round, so the picture keeps its size as the coil turns
        function hoop(r, y) { for (a = 0; a < 360; a += 30) out.push(new T.Vector3(r * Math.cos(a * RAD), y, r * Math.sin(a * RAD))); }
        hoop(1.76, FLOOR - 1.15 * e); hoop(1.4, 1.6 * (1 - e) + 3.0 * e); hoop(2.05 * (1 - e) + 1.5 * e, 0.9 * (1 - e)); hoop(0.5, 2.05 * (1 - e) + 3.0 * e); return out;
      }
      Object.keys(bounds).forEach(function (n) { var b = bounds[n]; for (k = 0; k < 8; k++) out.push(new T.Vector3(k & 1 ? b.box.min.x : b.box.max.x, k & 2 ? b.box.min.y : b.box.max.y, k & 4 ? b.box.min.z : b.box.max.z).addScaledVector(b.by, e)); });
      if (extra) out = out.concat(acOutline(e));
      return out;
    }
    function homeward() { return HOME.clone().applyAxisAngle(AXIS, -turn * RAD); }
    function fit(e) {
      var pts = silhouette(e), halfW = Math.max(0.12, (area.x1 - area.x0 - 16) / W), halfH = Math.max(0.12, (area.y1 - area.y0 - (small ? 2 : 10)) / H), target = new T.Vector3(0, 0, 0), dist = 12, v = new T.Vector3(), right = new T.Vector3(), above = new T.Vector3();
      probe.fov = camera.fov; probe.aspect = W / H; probe.updateProjectionMatrix();
      for (var i = 0; i < 16; i++) {
        probe.position.copy(target).addScaledVector(HOME, dist); probe.lookAt(target); probe.updateMatrixWorld(true);
        var x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        pts.forEach(function (p) { v.copy(p).project(probe); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
        var hh = Math.tan(probe.fov * RAD / 2) * dist; right.setFromMatrixColumn(probe.matrixWorld, 0); above.setFromMatrixColumn(probe.matrixWorld, 1);
        target.addScaledVector(right, (x0 + x1) / 2 * hh * probe.aspect).addScaledVector(above, (y0 + y1) / 2 * hh); dist = clamp(dist * Math.max((x1 - x0) / 2 / halfW, (y1 - y0) / 2 / halfH), 4, 60);
      }
      if (act && solenoid) { var slip = target.z / HOME.z; target.addScaledVector(HOME, -slip); dist += slip; } // same camera, looking at the turning axis
      if (solenoid) target.x = target.z = 0; return { dist: dist, target: target };
    }
    function reframe(e, home) {
      var next = fit(e), start = home || !framed, dir = start ? homeward() : camera.position.clone().sub(controls.target), size = start ? 1 : dir.length() / fitDist;
      if (start) controls.target.copy(next.target); else controls.target.add(next.target).sub(fitTarget);
      dir.normalize(); fitDist = next.dist; fitTarget.copy(next.target); controls.minDistance = fitDist * 0.35; controls.maxDistance = fitDist * 1.7;
      camera.position.copy(controls.target).addScaledVector(dir, clamp(fitDist * size, controls.minDistance, controls.maxDistance)); camera.lookAt(controls.target); framed = true; dirty = true;
    }
    function resize() {
      dirtySize = false; W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return;
      small = W < 620; sized = false; stage.classList.toggle('cl-small', small);
      var words = small ? 38 : 66;
      if (turner) area = { x0: 0, y0: words, x1: W, y1: H - 4 };
      else if (small) { var cut = Math.round(H * 0.58); area = { x0: 0, y0: words, x1: W, y1: cut }; panel = { x: 4, y: cut + 2, w: W - 8, h: H - cut - 6 }; }
      else { var side = Math.round(W * 0.58); area = { x0: 0, y0: words, x1: side, y1: H - 4 }; panel = { x: side + 4, y: 8, w: W - side - 12, h: H - 16 }; }
      note.style.width = Math.max(40, (turner ? Math.min(W, 520) : area.x1) - (small ? 12 : 20)) + 'px'; note.style.maxHeight = words - 2 + 'px'; note.style.overflow = 'hidden';
      ratio = Math.min(window.devicePixelRatio || 1, lite ? 1.6 : 2); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
      if (sheet) { sheet.width = Math.round(W * ratio); sheet.height = Math.round(H * ratio); sheet.style.cssText = 'left:0;top:0;width:' + W + 'px;height:' + H + 'px'; }
      camera.aspect = W / H; camera.setViewOffset(W, H, W / 2 - (area.x0 + area.x1) / 2, H / 2 - (area.y0 + area.y1) / 2, W, H); camera.updateProjectionMatrix(); reframe(smooth(now.explode)); dirty = true;
    }

    /* ---------- fingers. The rig only reports what was asked for ---------- */
    var ray = new T.Raycaster(), spotAt = new T.Vector2(), last = null, grab = null, hitPoint = new T.Vector3(), planeNormal = new T.Vector3();
    function tell(action, step, value, pixels) {
      var detail = { id: id, action: action, stage: step, value: value, pixels: pixels || 0 }, event = new window.CustomEvent('studio-rig-action', { bubbles: true, cancelable: true, detail: detail });
      return !host.dispatchEvent(event); // true when somebody took it
    }
    function local(e) { var r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * W / (r.width || W), (e.clientY - r.top) * H / (r.height || H)]; }
    function aim(p) { spotAt.set(p[0] / W * 2 - 1, 1 - p[1] / H * 2); scene.updateMatrixWorld(true); camera.updateMatrixWorld(true); ray.setFromCamera(spotAt, camera); }
    function touches(mesh) { return !!mesh && ray.intersectObject(mesh, false).length > 0; }
    function wheel(deg) { return ((deg % 360) + 360) % 360; }
    // Where the finger sits around the shaft, in lesson degrees. Null when the coil is seen too side-on to tell.
    function fingerAngle(p) {
      aim(p); planeNormal.set(0, 0, 1); var dz = ray.ray.direction.z; if (Math.abs(dz) < 0.35) return null;
      var front = camera.position.z >= 0 ? 1 : -1, t = (front * TALL - ray.ray.origin.z) / dz; hitPoint.copy(ray.ray.origin).addScaledVector(ray.ray.direction, t); return Math.hypot(hitPoint.x, hitPoint.y) < 0.12 ? null : Math.atan2(hitPoint.y, hitPoint.x) / RAD;
    }
    function onWave(p) { return !!waveBox && p[0] >= panel.x && p[0] <= panel.x + panel.w && p[1] >= waveBox.y0 && p[1] <= waveBox.y1; }
    function nearestTrace(p) { // the place on the compass line closest to the finger
      var best = 0, gap = 1e9, v = new T.Vector3(); for (var k = 0; k <= 100; k += 5) { var c = MODEL.coilTrace(k, last.s.dir); if (act) act.trace(c, v, DIR); else v.set(c.x, c.y, 0); var q = onScreen(v, compass.parent.matrixWorld), g = Math.hypot(q[0] - p[0], q[1] - p[1]) + (Math.abs(k - last.s.trace) % 100) * 0.05; if (g < gap) { gap = g; best = k; } } return best;
    }
    function pressed(e) {
      if (grab && !e.isPrimary) { finish(null); return; } // a second finger is a zoom
      if (!e.isPrimary || e.button || !last || lost) return;
      var p = local(e), s = last.s, away = now.explode > 0.02; grab = { id: e.pointerId, x: p[0], y: p[1], last: p[0], far: 0, kind: '', tap: '' }; aim(p);
      if (turner) { grab.kind = !away && compass.visible && touches(compassHit) ? 'trace' : 'angle'; grab.value = grab.kind === 'trace' ? s.trace : s.angle; }
      else if (act) { if (touches(act.switchHit)) grab.tap = 'closed'; else if (act.slides.some(touches)) { grab.kind = 'slide'; grab.value = SLIDE_IN.read(s.coil).m; } }
      else if (hand) { if (touches(switchHit)) grab.tap = 'closed'; else if (touches(coilHit)) { grab.kind = 'coil'; grab.value = IND.motion.aim(s.coil); } }
      else if (core3) { if (touches(coreHit)) grab.tap = 'core'; }
      else if (onWave(p)) { grab.kind = 'phase'; grab.wave = true; grab.value = s.phase; } else if (!away && touches(coilHit)) { grab.kind = 'phase'; grab.value = grab.free = s.phase; grab.from = fingerAngle(p); } else if (extra && touches(extra.hit)) { grab.kind = extra.kind; grab.extra = extra; grab.value = grab.free = s[extra.kind]; }
      if (grab.kind) grab.taken = tell(grab.kind, 'start', grab.value, 0);
      if (grab.kind && !grab.taken) { grab.kind = ''; }
      // The compass, coil and wave are held by the finger. Turning EM-01 leaves up and down to the camera.
      if (grab.kind && grab.kind !== 'angle') controls.enabled = false;
      if (grab.wave && grab.kind) moved(e);
    }
    function moved(e) {
      if (!grab || e.pointerId !== grab.id || !last) return;
      var p = local(e), dx = p[0] - grab.last, value = grab.value; grab.far = Math.max(grab.far, Math.hypot(p[0] - grab.x, p[1] - grab.y)); if (!grab.kind) return; grab.last = p[0];
      if (grab.kind === 'angle') value = wheel(value - dx * 0.5); // the near side follows the finger, as in viz3d/coil-rig.js
      else if (grab.kind === 'trace') value = nearestTrace(p);
      else if (grab.kind === 'coil' || grab.kind === 'slide') value += dx * 0.5 / 90;
      else if (grab.extra) value = grab.extra.drag(p, dx, grab);
      else if (grab.wave) value = Math.min(355, Math.max(0, Math.round((p[0] - waveBox.x0) / (waveBox.x1 - waveBox.x0) * 72) * 5));
      else { var a = fingerAngle(p); if (a === null || grab.from === null) grab.free += dx * 0.5; else grab.free += wrap(a - grab.from); grab.from = a; value = wheel(Math.round(grab.free / 5) * 5); }
      if (value === grab.value) return; grab.value = value; tell(grab.kind, 'move', value, dx);
    }
    function finish(e) {
      if (!grab || (e && e.pointerId !== grab.id)) return; var g = grab; grab = null; controls.enabled = true;
      if (g.kind) tell(g.kind, 'end', g.value, 0);
      else if (g.tap && g.far < 8 && e && e.type === 'pointerup' && last) tell(g.tap, 'tap', g.tap === 'closed' ? !last.s.closed : last.s.core === 'iron' ? 'air' : 'iron', 0);
    }
    function hold(e) { if (wave && grab && grab.kind && e.cancelable) e.preventDefault(); } // turning the coil needs up and down too, so the page waits

    /* state that eases. Everything the lesson clock drives comes straight from s and d */
    var now = { explode: 0 }, began = false, dirty = true, lost = false, live = true, signature = '', homeNext = false, glide = null;
    function onSize() { dirtySize = true; } function onChange() { dirty = true; }
    function onDown() { glide = null; turnLeft = 0; el.style.cursor = 'grabbing'; } function onUp(e) { el.style.cursor = 'grab'; finish(e); }
    function onLost(e) { e.preventDefault(); lost = true; finish(null); }
    function onBack() { lost = false; envs = {}; /* the old targets died with the old context */ style = 0; dirty = true; }
    var watcher = null;

    function words(s, d, e) {
      var apart = e > 0.02 ? 'Exploded for viewing only.' : '';
      if (turner) return [['b', !d.circ ? 'No current: no field and no poles' : 'End ' + d.north + ' is the north pole'], ['span', small ? '' : d.circ ? 'Right hand: fingers curl with the current, thumb points to the north end.' : 'Raise the current to build the field.'], ['i', small ? '' : apart || 'Pale arrows: current. Teal: field. Not to scale.']];
      if (hand) return [['b', IND.status(s, 'coil')], ['span', small ? '' : s.closed ? 'Circuit closed.' : 'Circuit open: voltage can be made, but no current.'], ['i', small ? '' : apart || 'Pale arrows: current. Teal: field. Slow motion.']];
      if (core3) return [['b', LAW.status(s)], ['span', small ? '' : IND.plain(d.henries) + ' H with ' + s.turns + ' turns. Teaching model, not a real coil.'], ['i', small ? '' : apart || 'Pale arrows: current. Purple: back-EMF. Teal: field.']];
      var AU = ECD.course && ECD.course.countries && ECD.course.countries.AU, along = Math.abs(Math.sin(s.phase * RAD));
      if (extra) { var told = extra.words(s, d); return [['b', told[0]], ['span', small || !AU ? '' : 'Nominal ' + AU.phaseVolts + ' V RMS. ' + AU.sitePhaseVolts + ' V is still very standard on site.'], ['i', small ? '' : apart || told[1]]]; }
      return [['b', along < 0.01 ? 'Coil sides move along the field: no voltage' : along > 0.99 ? 'Coil sides cut straight across: peak voltage' : 'Coil sides move partly across the field'],
        ['span', small || !AU ? '' : 'Nominal ' + AU.phaseVolts + ' V RMS. ' + AU.sitePhaseVolts + ' V is still very standard on site.'], ['i', small ? '' : apart || 'Purple: induced voltage direction. Teal: field. Not to scale.']];
    }

    function update(s, d, view, dt) {
      if (!live || lost || !s) return;
      if (turner && (!d || !d.poles)) d = MODEL.derive(s); else if (hand && (!d || d.show === undefined)) d = IND.derive(s, 'coil'); else if (core3 && (!d || d.henries === undefined)) d = LAW.derive(s);
      if (!d) return;
      last = { s: s, d: d }; view = view || {}; dt = clamp(Number(dt) || 0, 0, 0.1);
      var wanted = styleOf(view); if (style !== wanted) { setTheme(wanted); dirty = true; }
      var jump = !!view.reduced || !began, lab = view.labels !== false; controls.enableDamping = !view.reduced;
      var asked = turner || hand ? 0 : Number(s.angle) || 0; if (!began) turn = asked;
      if (wave && acChoose(acPoint(view))) { turn = asked; now.explode = view.exploded ? 1 : 0; framed = homeNext = false; glide = null; turnLeft = 0; if (!dirtySize && W >= 2 && H >= 2) reframe(now.explode); dirty = true; }
      if (choose(subjectOf(id, view.point))) { now.explode = view.exploded ? 1 : 0; framed = homeNext = false; glide = null; turnLeft = 0; if (!dirtySize && W >= 2 && H >= 2) reframe(now.explode); dirty = true; }
      if (act && homeNext && act.restart) act.restart();
      if (dirtySize || W < 2 || H < 2) { resize(); if (W < 2 || H < 2) { dirtySize = true; return; } }
      if (began && asked !== turn) { if (!homeNext) turnLeft += wrap(asked - turn); turn = asked; }
      if (turnLeft) { // more angle carries the near side to the right
        var part = jump || Math.abs(turnLeft) < 0.05 ? turnLeft : turnLeft * (1 - Math.exp(-dt * 9)); turnLeft -= part;
        camera.position.sub(controls.target).applyAxisAngle(AXIS, -part * RAD).add(controls.target); dirty = true;
      }
      var goal = view.exploded ? 1 : 0, step = dt / 0.9; if (now.explode !== goal) { now.explode = jump || Math.abs(goal - now.explode) <= step ? goal : now.explode + (goal > now.explode ? step : -step); reframe(smooth(now.explode)); }
      if (homeNext) {
        homeNext = false; turnLeft = 0; var from = camera.position.clone(), fromTarget = controls.target.clone(); reframe(smooth(now.explode), true);
        glide = jump ? null : { t: 0, dir: from.clone().sub(fromTarget).normalize(), len: from.distanceTo(fromTarget), target: fromTarget };
      }
      var e = smooth(now.explode);
      Object.keys(SHIFT).forEach(function (n) { G[n].position.copy(SHIFT[n]).multiplyScalar(e); }); ground.position.y = act ? act.floor + act.drop * e : floorAt + (G.base.position.y);
      if (act) { act.parts.forEach(function (p) { p[0].position.fromArray(p[1]).multiplyScalar(e); }); act.show(s, d, e, view, dt, !!view.reduced); }
      else if (solenoid) showSolenoid(s, d, e, view); else showMachine(s, d, e);
      if (extra) { extra.root.position.fromArray(acShift(e)); extra.show(s, d, e); }
      say(act ? act.words(s, d, e > 0.02 ? 'Exploded for viewing only.' : '') : words(s, d, e)); began = true;

      if (glide) { // ease home, and give way as soon as the user takes hold
        glide.t = Math.min(1, glide.t + dt / 0.6); var g = smooth(glide.t), home = homeward(), way = glide.dir.clone().lerp(home, g); if (way.lengthSq() < 0.01) way.copy(home);
        controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(way.normalize(), glide.len + (fitDist - glide.len) * g); dirty = true; if (glide.t >= 1) glide = null;
      }
      controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > 2) { tmp.copy(controls.target).sub(fitTarget).multiplyScalar(2 / pan - 1); controls.target.add(tmp); camera.position.add(tmp); dirty = true; }
      // Everything drawn from the lesson. A paused, untouched picture keeps its last frame.
      var k = s.coil, sig = [subject, act ? act.state(s) : '', lab, !!view.cutaway, e, noteText, s.volts, s.hz, s.phase].concat(turner ? [s.angle, s.trace, s.turns, d.signed, d.mmf] : hand ? [k.place, k.f, k.t, k.move, k.points.length, d.emf, d.show, d.past, d.ghost, s.closed, s.turns, s.flux, s.time] : core3 ? [s.core, s.swap, s.turns, s.amps, s.time, s.mode, s.t] : [d.now, d.peak, extra ? extra.name + extra.state(s) : '']).join('|');
      if (sig !== signature) { signature = sig; dirty = true; }
      if (!dirty) return; dirty = false;
      scene.updateMatrixWorld(true); camera.updateMatrixWorld(true); placeCompass(); renderer.render(scene, camera);
      if (pen) drawSheet(s, d); if (wave) showEnds(s, d, e); layout(lab, { s: s, d: d, e: e });
    }

    function dispose() {
      if (!live) return; live = false; grab = null; last = null;
      if (watcher) watcher.disconnect(); window.removeEventListener('resize', onSize); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); window.removeEventListener('pointermove', moved);
      stage.removeEventListener('pointerdown', pressed, true); el.removeEventListener('touchstart', hold); el.removeEventListener('pointerdown', onDown); el.removeEventListener('webglcontextlost', onLost); el.removeEventListener('webglcontextrestored', onBack);
      controls.removeEventListener('change', onChange); controls.dispose();
      scene.traverse(function (o) { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); }); all.forEach(function (m) { m.dispose(); });
      Object.keys(tx).forEach(function (n) { tx[n].dispose(); }); Object.keys(envs).forEach(function (n) { envs[n].dispose(); });
      key.shadow.dispose(); renderer.dispose(); [css, stage].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    }

    try { if (solenoid) buildSolenoid(); else buildMachine(); buildGround(); if (wave) buildEnds(); buildLabels(); measure(); } catch (error) { dispose(); throw error; } // the lab reports it and shows its drawn view
    watcher = window.ResizeObserver ? new ResizeObserver(onSize) : null; if (watcher) watcher.observe(host); window.addEventListener('resize', onSize);
    controls.addEventListener('change', onChange); stage.addEventListener('pointerdown', pressed, true); el.addEventListener('pointerdown', onDown); el.addEventListener('touchstart', hold, { passive: false });
    window.addEventListener('pointermove', moved); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);
    return { update: update, reset: function () { homeNext = true; dirty = true; }, dispose: dispose };
  };
  window.createCoil.subjectOf = subjectOf; window.createCoil.slide = SLIDE_IN; // studio/coil-host.js uses these
})();
