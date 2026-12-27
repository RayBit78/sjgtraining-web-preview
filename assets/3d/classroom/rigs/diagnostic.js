/* LESSON-MCH-10 and LESSON-MCH-11 Studio v1. One motor set: energy losses for MCH-10, the "Mystery motor" for MCH-11. Original procedural geometry on local Three.js r188.
   window.createDiagnostic(host, id) -> { update(s, d, view, dt), reset(), dispose(), tap(x, y, w, h, s, d) }, or null when 3D is not available.
   id is 'mch-10' or 'mch-11'. s is the lesson store, d is spec.model(s), view = { style: 1|2|3, labels, exploded, cutaway, reduced }, dt is seconds.

   FOR THE INTEGRATOR
   1. Load studio/vendor/three.js, then rigs/diagnostic.js, before the lesson opens.
   2. MCH-10  rig: { studio: { make: 'createDiagnostic', cutaway: true }, ... }.  Cutaway shows the windings and rotor.
      MCH-11  rig: { studio: { make: 'createDiagnostic' }, ... }.  No cutaway. Explode waits for clue 3, because nothing comes apart before isolation.
      An idle function can grey the button to match: return ['exploded'] while fewer than 3 clues are out.
   3. tap() takes CSS pixels from the top left of the host and the host size. It only returns a patch and never writes to the store.
        MCH-10  { fault }, the same as the Motor state buttons.   MCH-11  { inspect }, the same as the Inspect buttons.
      It can never reveal a clue, mark a diagnosis or show an answer. {} means nothing to change.
   4. The overlay is hidden from screen readers. The lab's controls, readout and description are the keyboard and screen reader route.
   5. No loop, clock, timer or store access in here. Motion comes from s.phase. dt only eases the camera and moving parts.

   MYSTERY RULE: evidenceOf(d) is the only source of case pictures. It reads what has been revealed and nothing else. It never reads the 2D example
   (d.teach, d.chart) or the supplied 0/38/37 A Calc exercise (s.l1 to s.l3, d.p). A fault is drawn only after a shown clue says it in words.
   Illustrative teaching model, not to scale. Nothing here is an instruction for live work. */
(function () {
  'use strict';
  var T = window.THREE, RAD = Math.PI / 180, TAU = Math.PI * 2;

  /* ---------- small helpers ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrap(deg) { return ((deg + 180) % 360 + 360) % 360 - 180; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function vec(a) { return new T.Vector3(a[0], a[1], a[2]); }
  function mulberry(seed) {
    return function () {
      seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // The shaft is the X axis. 90 degrees is the top, 180 faces the viewer.
  function polar(x, r, deg) { return [x, r * Math.sin(deg * RAD), -r * Math.cos(deg * RAD)]; }

  /* ---------- geometry kit: position, normal, uv and colour, so pieces merge by material ---------- */
  function plain(g) {
    var out = g.index ? g.toNonIndexed() : g;
    if (out !== g) g.dispose();
    Object.keys(out.attributes).forEach(function (k) { if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') out.deleteAttribute(k); });
    out.clearGroups(); return out;
  }
  function tint(g, colour) {
    g = plain(g);
    var c = new T.Color(colour || '#ffffff'), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
  }
  function merge(list) {
    var flat = list.map(function (g) { return g.attributes.color ? plain(g) : tint(g); }), out = T.BufferGeometryUtils.mergeGeometries(flat, false);
    flat.forEach(function (g) { g.dispose(); }); return out;
  }
  function box(w, h, d, r, x, y, z, colour) {
    var g = new T.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); g.translate(x || 0, y || 0, z || 0); return colour ? tint(g, colour) : g;
  }
  // Cylinder along an axis, centred on x, y, z. r1 is the radius at the plus end.
  function rod(axis, r0, r1, len, x, y, z, colour, sides) {
    var g = new T.CylinderGeometry(r1, r0, len, sides || 32);
    if (axis === 'x') g.rotateZ(-Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    g.translate(x || 0, y || 0, z || 0); return colour ? tint(g, colour) : g;
  }
  function tube(points, r, sides, closed) {
    var curve = new T.CatmullRomCurve3(points.map(function (p) { return p.isVector3 ? p : vec(p); }), !!closed, 'centripetal');
    return new T.TubeGeometry(curve, Math.max(10, points.length * 5), r, sides || 10, !!closed);
  }
  // Hexagon bolt along the shaft axis. way -1 puts the head towards -X.
  function boltX(x, y, z, r, way) { return [rod('x', r * 1.5, r * 1.5, r * 0.4, x, y, z, '#c9ced2', 20), rod('x', r, r, r * 0.9, x + way * r * 0.6, y, z, '#b9b09c', 6)]; }
  // Chamfered rectangle in the (x, r) half plane.
  function rect(x0, x1, r0, r1, c) {
    c = c || 0; if (!c) return [[x0, r0], [x1, r0], [x1, r1], [x0, r1]];
    return [[x0 + c, r0], [x1 - c, r0], [x1, r0 + c], [x1, r1 - c], [x1 - c, r1], [x0 + c, r1], [x0, r1 - c], [x0, r0 + c]];
  }
  // Sweep a closed (x, r) profile about the shaft from a0 to a1 degrees, with flat faces where it is cut.
  function sweep(profile, a0, a1, segs, byX) {
    var P = [], N = [], U = [], area = 0, i, j, m = profile.length, full = Math.abs(a1 - a0) >= 359.9;
    function tri(a, b, c, na, nb, nc, ua, ub, uc) { // wind the triangle to agree with the wanted normals
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      var fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx, t;
      if (fx * fx + fy * fy + fz * fz < 1e-18) return;
      if (fx * (na[0] + nb[0] + nc[0]) + fy * (na[1] + nb[1] + nc[1]) + fz * (na[2] + nb[2] + nc[2]) < 0) { t = b; b = c; c = t; t = nb; nb = nc; nc = t; t = ub; ub = uc; uc = t; }
      P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); N.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]); U.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    }
    for (i = 0; i < m; i++) { var p = profile[i], q = profile[(i + 1) % m]; area += p[0] * q[1] - q[0] * p[1]; }
    var sign = area >= 0 ? 1 : -1, run = 0;
    for (i = 0; i < m; i++) {
      var s = profile[i], e = profile[(i + 1) % m], dx = e[0] - s[0], dr = e[1] - s[1], len = Math.sqrt(dx * dx + dr * dr);
      if (len < 1e-6 || (s[1] < 1e-6 && e[1] < 1e-6)) continue;
      var nx = sign * dr / len, nr = -sign * dx / len, v0 = byX ? s[0] : run, v1 = byX ? e[0] : run + len; run += len;
      for (j = 0; j < segs; j++) {
        var A = a0 + (a1 - a0) * j / segs, B = a0 + (a1 - a0) * (j + 1) / segs, nA = polar(nx, nr, A), nB = polar(nx, nr, B), uA = A * RAD, uB = B * RAD;
        var a = polar(s[0], s[1], A), b = polar(e[0], e[1], A), c = polar(e[0], e[1], B), d = polar(s[0], s[1], B);
        tri(a, b, c, nA, nA, nB, [uA, v0], [uA, v1], [uB, v1]); tri(a, c, d, nA, nB, nB, [uA, v0], [uB, v1], [uB, v0]);
      }
    }
    if (!full) {
      var src = sign > 0 ? profile : profile.slice().reverse(), faces = T.ShapeUtils.triangulateShape(src.map(function (v) { return new T.Vector2(v[0], v[1]); }), []);
      [[a0, -1], [a1, 1]].forEach(function (cap) {
        var n = [0, cap[1] * Math.cos(cap[0] * RAD), cap[1] * Math.sin(cap[0] * RAD)];
        faces.forEach(function (f) { var k = f.map(function (id) { return src[id]; }), w = k.map(function (v) { return polar(v[0], v[1], cap[0]); }), t = k.map(function (v) { return [v[1], v[0]]; }); tri(w[0], w[1], w[2], n, n, n, t[0], t[1], t[2]); });
      });
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return g;
  }
  function lathe(profile, segs, byX) { return sweep(profile, 0, 360, segs || 72, byX); }
  // Local X stays along the shaft, local Y points out along the radius.
  function place(g, x, r, deg) { g.rotateX((deg - 90) * RAD); var p = polar(x, r, deg); g.translate(p[0], p[1], p[2]); return g; }

  /* ---------- canvas textures ---------- */
  var FACE = '"Helvetica Neue",Arial,sans-serif';
  function canvas(w, h, paint) { var c = document.createElement('canvas'); c.width = w; c.height = h; if (paint) paint(c.getContext('2d'), w, h); return c; }
  function tex(c, colour, rx, ry) {
    var t = new T.CanvasTexture(c); t.anisotropy = 8; if (colour) t.colorSpace = T.SRGBColorSpace;
    if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); } return t;
  }
  function words(c, text, x, y, size, colour, align, weight) { c.font = (weight || 700) + ' ' + size + 'px ' + FACE; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillStyle = colour; c.fillText(text, x, y); }
  function radial(inner, outer) {
    return tex(canvas(128, 128, function (c) { var g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, inner); g.addColorStop(1, outer); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), true);
  }
  function textures(first) {
    var rnd = mulberry(23), out = {
      turned: tex(canvas(8, 512, function (c, w, h) { for (var y = 0; y < h; y++) { var g = 150 + rnd() * 70 | 0; c.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; c.fillRect(0, y, w, 1); } }), false, 1, 1.4),
      cast: tex(canvas(256, 256, function (c, w, h) { // fine sand-cast grain
        c.fillStyle = '#909090'; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 9000; i++) { var g = rnd() * 255 | 0; c.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',.22)'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 0.5 + rnd() * 1.6, 0, 7); c.fill(); }
      }), false, 3, 3),
      plates: tex(canvas(8, 512, function (c, w, h) { // 16 laminations to a repeat
        for (var i = 0; i < 16; i++) { var g = 172 + rnd() * 55 | 0; c.fillStyle = 'rgb(' + g + ',' + (g + 2) + ',' + (g + 5) + ')'; c.fillRect(0, i * 32, w, 32); c.fillStyle = '#26292c'; c.fillRect(0, i * 32, w, 8); }
      }), true, 1, 2.4),
      blob: radial('rgba(0,0,0,.95)', 'rgba(0,0,0,0)'), glow: radial('rgba(255,226,150,1)', 'rgba(255,70,20,0)')
    };
    out.plate = tex(canvas(512, 256, function (c, w, h) {
      c.fillStyle = '#d5d8da'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a2f33'; c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24);
      (first ? ['SJG TRAINING MOTOR', '7.5 kW   3 ph   50 Hz', '1455 rpm   4 pole', 'Example nameplate'] : ['SJG TRAINING MOTOR', 'Mystery motor', 'Motor details are', 'on the case board']).forEach(function (t, i) { words(c, t, w / 2, 50 + i * 52, i ? 34 : 36, '#14181b', 'center', i ? 600 : 700); });
    }), true);
    if (!first) {
      out.starter = tex(canvas(640, 128, function (c, w, h) { c.fillStyle = '#e4e7e8'; c.fillRect(0, 0, w, h); words(c, 'MOTOR STARTER', 24, 44, 46, '#1b2429', 'left'); words(c, 'Simulated. Not a work procedure.', 24, 94, 32, '#1b2429', 'left', 600); }), true);
      out.tag = tex(canvas(128, 192, function (c, w, h) { c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#b3161f'; c.fillRect(0, 30, w, 62); words(c, 'DANGER', w / 2, 62, 28, '#fff'); words(c, 'DO NOT', w / 2, 122, 24, '#14181b'); words(c, 'OPERATE', w / 2, 154, 24, '#14181b'); }), true);
    }
    return out;
  }

  /* ---------- studio reflections and looks. These match rigs/cage.js so every Studio lesson shares one light ---------- */
  function studio(style) {
    var scene = new T.Scene(), items = [], light = style === 2;
    function card(colour, gain, w, h, x, y, z) {
      var m = new T.MeshBasicMaterial({ color: new T.Color(colour).multiplyScalar(gain), side: T.DoubleSide }), g = new T.PlaneGeometry(w, h), o = new T.Mesh(g, m);
      o.position.set(x, y, z); o.lookAt(0, 0, 0); scene.add(o); items.push(g, m);
    }
    var wall = new T.MeshBasicMaterial({ color: style === 1 ? new T.Color('#00383b').multiplyScalar(0.8) : new T.Color(light ? '#b9bdc2' : '#1b1f24').multiplyScalar(light ? 0.72 : 0.62), side: T.BackSide }), room = new T.BoxGeometry(24, 16, 24);
    scene.add(new T.Mesh(room, wall)); items.push(wall, room);
    if (style === 1) {
      card('#00292c', 0.9, 24, 24, 0, -7.6, 0); card('#fdf8f0', 10, 9, 2.6, -2.5, 7.4, 3); card('#f5f4f0', 7, 7, 1, 5, 7, -4); card('#ffffff', 15, 0.8, 9, -9.5, 2.5, 4.5); card('#fff6ec', 11, 1, 9, -4.5, 2, 10.5); card('#ffe9d2', 8, 1.4, 8, 8.5, 2, 8);
      card('#ffd2a6', 3.5, 2.2, 6, -10, 0, -6); card('#e2e9ef', 1.6, 9, 1.2, 1, -3.5, 11); card('#e6eef4', 3.4, 2.6, 7, 8, 3.5, -9); card('#e6eef4', 1.6, 3, 5, -8, -2.5, -9.5); card('#d5b676', 13, 0.9, 9, 11.4, 1, -2.5); card('#d5b676', 11, 0.7, 8, -2, 1.5, -11.5); card('#004c50', 7, 4, 5, -11, -1, -2);
    } else {
      card(light ? '#8d9197' : '#0b0d10', light ? 0.5 : 0.7, 24, 24, 0, -7.6, 0); var k = light ? 0.8 : 1;
      card('#fff6ea', 9 * k, 9, 2.2, -2, 7.4, 3); card('#ffffff', 7 * k, 7, 1.1, 5, 7, -4); card('#ffffff', 11 * k, 1.1, 9, -9, 2.5, 5); card('#eaf3ff', 9 * k, 0.8, 9, -4.5, 2, 10.5); card('#fff1de', 7 * k, 1.3, 8, 8.5, 2, 8); card('#e6eefa', 8 * k, 1.6, 9, 10.5, 2, -4); card('#ffd2a6', 4 * k, 2.4, 6, -9, 0, -8); card('#dfe8f2', 1.5 * k, 8, 1.2, 2, -3.5, 11);
      if (light) { card('#15181b', 1, 1.3, 9, -7, 1, 8.6); card('#15181b', 1, 1.2, 9, 3.2, 1, 11); }
    }
    return { scene: scene, dispose: function () { items.forEach(function (i) { i.dispose(); }); } };
  }
  // Every value a look can change is listed for each one, so nothing carries over on a switch. No look changes a shape or a size.
  var LOOKS = {
    1: { // SJG Lab
      css: 'dg-dark dg-sjg',
      back: 'radial-gradient(115% 105% at 50% 46%,transparent 48%,rgba(0,20,22,.82) 100%),radial-gradient(48% 15% at 50% 82%,rgba(118,190,184,.34) 0,rgba(60,140,138,.16) 52%,transparent 100%),radial-gradient(34% 30% at 88% 30%,rgba(213,182,118,.13) 0,transparent 100%),radial-gradient(56% 58% at 50% 40%,rgba(38,142,142,.72) 0,rgba(8,104,107,.5) 42%,transparent 100%),linear-gradient(#002e31 0,#004c50 46%,#004549 62%,#002a2d 72%,#003f42 86%,#00292c 100%)',
      env: 0.8, exposure: 1.06, key: ['#fff5e6', 2.8, [-5.5, 7.5, 5.5]], fill: ['#d3e6e4', 0.55, [5, 2, 9]], rim: ['#d5b676', 1.9, [6, 3.4, -8]], floor: 0.6, blob: 0.9, cast: '#8b9196', air: '#7fe6e8', out: '#4fd6d0', input: '#ffc766', bead: '#ffffff'
    },
    2: { // Light Studio
      css: 'dg-light', back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      env: 0.9, exposure: 1.02, key: ['#fff3e4', 2.4, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.85, [6, 2, 8]], rim: ['#e2ebf7', 1.1, [5, 5, -8]], floor: 0.26, blob: 0.55, cast: '#a3a8ad', air: '#1b7f9c', out: '#0a6a80', input: '#c77700', bead: '#ffffff'
    },
    3: { // Graphite and Copper
      css: 'dg-dark', back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      env: 0.76, exposure: 1.05, key: ['#fff3e4', 2.6, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.55, [6, 2, 8]], rim: ['#e2ebf7', 2.2, [5, 5, -8]], floor: 0.5, blob: 0.9, cast: '#8b9196', air: '#74d8f0', out: '#35d6dc', input: '#ffc34a', bead: '#ffffff'
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : 3; }

  /* ---------- fixed dimensions ---------- */
  var FLOOR = -1.5, OPEN = [112, 214], SHUT = [214, 472], CORE = 0.8;
  var LOSSES = [['copper', 'Copper', -0.85], ['iron', 'Iron', 0.55], ['mech', 'Mechanical', 1.3]], LOSS_Y = 1.3, LOSS_K = 0.6; // one length scale for the three loss arrows
  var STEPS = ['Report', 'Readings', 'Isolate', 'Mechanical', 'Windings', 'Parts'];

  /* ---------- MCH-11: what the class has been told so far. Pure, and the only source of case pictures ---------- */
  function evidenceOf(d) {
    var shown = d.shown || [], clue = shown.length, kind = d.kind || '', full = /full load (\d+(?:\.\d+)?) A/.exec(kind), three = /^Three-phase/.test(kind), told = shown.map(function (q) { return q[0]; }).join(' ');
    function says(re) { return re.test(told); }
    // The display keeps the last revealed reading, or the one being used as evidence.
    var pick = -1; shown.forEach(function (q, i) { if (q[1] === 'meter') pick = i; }); if (d.at >= 0 && d.at < clue && shown[d.at][1] === 'meter') pick = d.at;
    var fuse = /L([123]) fuse reads open/.exec(told), isolated = clue >= 3;
    return {
      clue: clue, three: three, full: full ? Number(full[1]) : 0, place: d.place, at: d.at, isolated: isolated,
      run: isolated ? 'off' : d.run, turn: clue === 4 ? d.turn : 'none', amps: clue > 1 && d.amps ? d.amps.slice() : null,
      apart: clue >= 4 && says(/coupling apart/), offset: clue >= 4 && says(/do not line up/), dust: says(/rubber dust/), shake: !isolated && d.run === 'run' && says(/vibrates/), hotEnd: !isolated && says(/drive-end housing was reported hot/),
      wet: says(/water in the terminal box/), testing: clue >= 5, parts: clue >= 6, fuse: fuse ? Number(fuse[1]) : 0, coil: says(/contactor coil reads open/), tripped: says(/overload relay had tripped/),
      meter: pick < 0 ? null : { clue: pick + 1, lines: shown[pick][2].slice() }, note: d.at >= 0 && d.at < clue ? shown[d.at][2].slice() : null
    };
  }

  window.createDiagnostic = function (host, id) {
    // Null tells the lab to use its own labelled Canvas view.
    if (!T || !host || (id !== 'mch-10' && id !== 'mch-11')) return null;
    var first = id === 'mch-10', lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* ---------- stage and overlay ---------- */
    var FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif', css = document.createElement('style');
    css.textContent = '.dg-stage{position:absolute;inset:0;overflow:hidden}.dg-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}.dg-stage div{box-sizing:border-box}' +
      '.dg-tag,.dg-note,.dg-panel{position:absolute;left:0;top:0;font:600 12px/1.3 ' + FONT + '}.dg-tag{white-space:nowrap;padding:3px 8px;border-radius:5px;will-change:transform}.dg-tag small{display:block;font:600 12px/1.25 ' + FONT + ';opacity:.92}.dg-tag small:empty{display:none}' +
      '.dg-note{padding:4px 8px;border-radius:5px;left:8px;top:auto;max-width:calc(100% - 16px)}.dg-panel{padding:10px 12px;overflow:hidden;display:flex;flex-direction:column}' +
      '.dg-head{display:flex;justify-content:space-between;align-items:center;font-size:16px;font-weight:700;flex:none;gap:8px;white-space:nowrap}.dg-chips{display:flex;gap:3px}.dg-chips i{font:700 12px/21px ' + FONT + ';width:22px;height:21px;text-align:center;border-radius:3px;box-shadow:inset 0 0 0 1px currentColor;opacity:.62}.dg-chips i.dg-out{background:var(--ink);color:var(--paper);opacity:1}.dg-chips i.dg-now{background:var(--hot);color:#fff;opacity:1}' +
      '.dg-kind{flex:none;height:35px;margin-top:5px;font-size:13px;opacity:.88;overflow:hidden}.dg-body{flex:1 1 0;min-height:0;overflow:hidden;font-weight:600;line-height:1.3;margin:4px 0}.dg-body.dg-good{color:var(--good)}' +
      '.dg-amps{flex:none;height:72px;border-top:1px solid var(--line);padding-top:4px}.dg-amps p{margin:0;display:flex;justify-content:space-between;height:17px;font-size:12px;white-space:nowrap}.dg-amps section{display:flex;align-items:center;gap:6px;height:16px}.dg-amps b{width:40px;font-size:12px}.dg-amps em{font:700 12px ' + FONT + ';width:52px;text-align:right}' +
      '.dg-track{position:relative;flex:1;height:9px;background:var(--track);box-shadow:inset 0 0 0 1px var(--edge)}.dg-track u{position:absolute;left:0;top:0;bottom:0;text-decoration:none;box-shadow:inset 0 0 0 1px var(--edge)}.dg-track s{position:absolute;top:-3px;bottom:-3px;width:2px;margin-left:-1px;background:var(--ink);text-decoration:none}' +
      '.dg-list{flex:none;height:118px;border-top:1px solid var(--line);padding-top:3px}.dg-list p{margin:0;height:19px;display:flex;justify-content:space-between;gap:8px;font-size:12px;white-space:nowrap;overflow:hidden}.dg-list p span:last-child{font-weight:500;overflow:hidden;text-overflow:ellipsis}.dg-list p.dg-now{color:var(--mark)}' +
      '.dg-low .dg-amps{display:none}.dg-loss{margin-top:7px}.dg-loss p{margin:0 0 3px;display:flex;justify-content:space-between;align-items:baseline;font-size:12.5px;white-space:nowrap}.dg-loss p b{font-size:15px}.dg-loss .dg-track{flex:none;height:11px}.dg-thin{margin-top:5px}.dg-thin p b{font-size:13px}.dg-thin .dg-track{height:8px}.dg-sub{margin-top:9px;padding-top:6px;border-top:1px solid var(--line);font-size:12px;white-space:nowrap}.dg-foot{margin-top:auto;padding-top:5px;font:500 12px/1.28 ' + FONT + ';opacity:.9}.dg-low .dg-foot{display:none}' +
      '.dg-small .dg-panel{padding:6px 8px}.dg-small .dg-head{font-size:13px}.dg-small :is(.dg-kind,.dg-amps,.dg-list,.dg-foot,.dg-sub){display:none}.dg-small .dg-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px 9px}.dg-small .dg-loss{margin-top:3px}.dg-small .dg-loss p{font-size:12px;margin-bottom:2px;display:block}.dg-small .dg-loss p span{display:block}.dg-small .dg-loss p b{font-size:13px;display:block}.dg-small .dg-loss .dg-track{height:8px}.dg-small .dg-thin p b{font-size:12px}' +
      '.dg-stage{--line:rgba(214,140,88,.5);--good:#93e2b4;--mark:#ffc27a;--hot:#a5490f;--ink:#f1e9e2;--paper:#14191d;--track:#39424a;--edge:#8b979e;color:#f1e9e2}.dg-light{--line:rgba(30,40,48,.34);--good:#1c6b3a;--mark:#8a3f0f;--ink:#1b2126;--paper:#fff;--track:#e3e9ec;color:#1b2126}.dg-sjg{--line:rgba(213,182,118,.62);--ink:#f5f4f0;--paper:#1c1c1c;--hot:#00696e;--mark:#d5b676;color:#f5f4f0}' +
      '.dg-dark :is(.dg-tag,.dg-note,.dg-panel){background:rgba(14,18,22,.93);box-shadow:inset 0 0 0 1px var(--line)}.dg-light :is(.dg-tag,.dg-note,.dg-panel){background:rgba(255,255,255,.96);box-shadow:inset 0 0 0 1px var(--line)}.dg-sjg :is(.dg-tag,.dg-note,.dg-panel){background:rgba(28,28,28,.94)}.dg-stage .dg-tag.dg-pick{box-shadow:inset 0 0 0 2px var(--mark)}' +
      '.dg-lines{position:absolute;inset:0;width:100%;height:100%;overflow:visible;color:var(--mark)}';
    var stage = document.createElement('div'), el = renderer.domElement, NS = 'http://www.w3.org/2000/svg'; stage.className = 'dg-stage';
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', first ? 'Interactive 3D motor driving a load, with energy loss indicators' : 'Interactive 3D motor, starter, meter and driven load');
    function node(tag, name, parent, text) { var o = document.createElement(tag); if (name) o.className = name; if (text) o.textContent = text; parent.appendChild(o); return o; }
    function shape(tag, attrs, parent) { var o = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { o.setAttribute(k, attrs[k]); }); parent.appendChild(o); return o; }
    function put(o, text) { if (o.textContent !== text) o.textContent = text; }
    function mark(o, name, on) { o.classList.toggle(name, !!on); }
    host.appendChild(css); host.appendChild(stage); stage.appendChild(el);
    var layer = node('div', 'dg-layer', stage); layer.setAttribute('aria-hidden', 'true'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    var svg = shape('svg', { 'class': 'dg-lines' }, layer), note = node('div', 'dg-note', layer), panel = node('div', 'dg-panel', layer); note.style.display = 'none';

    /* ---------- renderer, camera, controls ---------- */
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 90), AXIS = new T.Vector3(0, 1, 0), HOME = (first ? new T.Vector3(-0.42, 0.36, 0.92) : new T.Vector3(-0.3, 0.4, 0.92)).normalize();
    var controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.6;
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* ---------- materials ---------- */
    var tx = textures(first), all = [], made = [], AMBER = '#ff9a1f';
    function keep(m) { all.push(m); return m; }
    function mat(o) { o.vertexColors = o.vertexColors !== false; return keep(new T.MeshStandardMaterial(o)); }
    function basic(o) { o.toneMapped = false; return keep(new T.MeshBasicMaterial(o)); }
    function cast() { return mat({ color: '#8b9196', metalness: 0.86, roughness: 0.46, bumpMap: tx.cast, bumpScale: 0.55, emissive: AMBER, emissiveIntensity: 0 }); }
    function copper() { return keep(new T.MeshPhysicalMaterial({ vertexColors: true, color: '#c9713f', metalness: 1, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.14, emissive: '#ff4a10', emissiveIntensity: 0 })); }
    var M = {
      motor: cast(), load: cast(), bearing: mat({ color: '#c3c8cc', metalness: 0.95, roughness: 0.3, emissive: '#ff3d0c', emissiveIntensity: 0 }), box: mat({ color: '#8b9196', metalness: 0.8, roughness: 0.46, bumpMap: tx.cast, bumpScale: 0.4, emissive: AMBER, emissiveIntensity: 0 }),
      steel: mat({ color: '#d6d9dc', metalness: 1, roughness: 0.27, bumpMap: tx.turned, bumpScale: 0.3 }), core: mat({ color: '#aeb4ba', metalness: 0.82, roughness: 0.42, map: tx.plates, emissive: '#ff5a20', emissiveIntensity: 0 }),
      winding: copper(), hot: copper(), plastic: mat({ roughness: 0.5, metalness: 0.02 }), paint: mat({ roughness: 0.4, metalness: 0.45, bumpMap: tx.cast, bumpScale: 0.15 }), coupling: mat({ roughness: 0.34, metalness: 0.9 }),
      plate: mat({ color: '#ffffff', map: tx.plate, vertexColors: false, metalness: 0.5, roughness: 0.38 }), skid: mat({ color: '#4a5056', metalness: 0.7, roughness: 0.5 }),
      dirt: mat({ roughness: 0.98, metalness: 0 }), turn: basic({ color: '#35d6dc' }), blob: basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false }), floor: keep(new T.ShadowMaterial({ opacity: 0.4, depthWrite: false }))
    };
    function add(group, list, material, shade) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : list, material); m.castShadow = shade !== false; m.receiveShadow = true; group.add(m); return m; }
    function sign(group, list, material) { var m = add(group, list, material, false); m.receiveShadow = false; return m; }
    function group(name, parent) { var g = new T.Group(); g.name = name; (parent || scene).add(g); return g; }
    function crowd(name, geometry, material, count, parent) { var m = new T.InstancedMesh(geometry, material, count); m.name = name; m.frustumCulled = false; m.count = 0; (parent || scene).add(m); made.push(m); return m; }
    function sprite(name, parent) { var m = keep(new T.SpriteMaterial({ map: tx.glow, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })), o = new T.Sprite(m); o.name = name; o.renderOrder = 8; o.visible = false; parent.add(o); return o; }

    // Boxes that only the tap test sees. They ride on the moving groups, so taps still land when the set is apart.
    var proxies = [], proxyMat = basic({ color: '#fff' });
    function target(parent, key, w, h, d, x, y, z) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), proxyMat); m.position.set(x, y, z); m.visible = false; m.name = 'tap-' + key; m.userData.key = key; parent.add(m); proxies.push(m); }

    /* ---------- the motor set, the same shapes for every state and every case ---------- */
    var G = {}, SHIFT = first ? { cowl: -2.3, fan: -1.45, nde: -0.75, rotor: 2.55, shield: 3.0, halfA: 3.45, load: 3.9 } : { cowl: -1.1, fan: -0.55, nde: 0, rotor: 0, shield: 0, halfA: 0.35, load: 1.05 };
    ['ground', 'set'].forEach(function (n) { G[n] = group(n); });
    ['frame', 'cover', 'lid', 'nde', 'cowl', 'fan', 'rotor', 'shield', 'halfA', 'load'].forEach(function (n) { G[n] = group(n, G.set); });
    var spin = group('spin', G.rotor), fanSpin = group('fanSpin', G.fan), spinA = group('spinA', G.halfA), spinB = group('spinB', G.load), glow = null, dirt = null, dirtAt = [], hotEnd = null;
    function motorSet() {
      var c = [], st = [], i, a;
      function within(deg, range, margin) { var u = deg < range[0] ? deg + 360 : deg; return u >= range[0] + margin && u <= range[1] - margin; }
      function shell(range) {
        var n = Math.round((range[1] - range[0]) / 4), list = [sweep(rect(-1.2, 1.0, 0.95, 1.0, 0.012), range[0], range[1], n)];
        [-1.16, 0.96].forEach(function (x) { list.push(tint(sweep(rect(x - 0.05, x + 0.05, 0.95, 1.09, 0.015), range[0], range[1], n), '#d3d7da')); });
        for (var q = 4; q < 364; q += 8) {
          if (!within(q, range, 2.5) || (q > 238 && q < 302)) continue; // clear of the feet
          if (Math.abs(q - 90) < 24) list.push(place(box(0.42, 0.13, 0.035, 0.012), 0.68, 1.05, q), place(box(0.36, 0.13, 0.035, 0.012), -0.88, 1.05, q)); // clear of the terminal box
          else if (Math.abs(q - 166) < 13) list.push(place(box(0.5, 0.13, 0.035, 0.012), 0.62, 1.05, q), place(box(0.5, 0.13, 0.035, 0.012), -0.8, 1.05, q)); // clear of the nameplate
          else list.push(place(box(1.98, 0.13, 0.035, 0.012), -0.1, 1.05, q));
        }
        return list;
      }
      /* frame, feet and terminal box */
      c = shell(SHUT);
      [-0.82, 0.62].forEach(function (x) { [-1, 1].forEach(function (z) {
        var s = new T.Shape(); s.moveTo(0.3, -0.88); s.lineTo(0.72, -0.62); s.lineTo(0.86, -1.02); s.lineTo(1.08, -1.24); s.lineTo(1.08, -1.34); s.lineTo(0.5, -1.34); s.closePath();
        var g = new T.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2 }); g.translate(0, 0, -0.12); g.rotateY(-Math.PI / 2); if (z < 0) g.rotateY(Math.PI); g.translate(x, 0, 0); c.push(g);
        st.push(rod('y', 0.075, 0.075, 0.03, x, -1.23, z * 0.98, '#c9ced2', 20), rod('y', 0.05, 0.05, 0.07, x, -1.19, z * 0.98, '#b9b09c', 6));
      }); });
      add(G.frame, c, M.motor).name = 'shell'; add(G.frame, st, M.steel);
      add(G.cover, shell(OPEN).concat(place(box(0.72, 0.07, 0.42, 0.02), -0.09, 1.03, 166)), M.motor).name = 'cover';
      var np = new T.PlaneGeometry(0.66, 0.36); np.rotateX(-Math.PI / 2); add(G.cover, place(np, -0.09, 1.07, 166), M.plate, false).name = 'nameplate';
      add(G.frame, [box(0.74, 0.22, 0.62, 0.03, -0.1, 1.09, 0), box(0.96, 0.4, 0.82, 0.05, -0.1, 1.37, 0)], M.box).name = 'terminalBox';
      add(G.frame, box(0.82, 0.03, 0.68, 0.01, -0.1, 1.575, 0, '#2b3338'), M.plastic, false);
      var studs = []; for (i = 0; i < 6; i++) studs.push(rod('y', 0.035, 0.035, 0.06, -0.36 + (i % 3) * 0.26, 1.61, i < 3 ? 0.14 : -0.14, '#d9b65a', 12)); add(G.frame, studs, M.steel, false).name = 'studs';
      add(G.lid, [box(1.02, 0.1, 0.88, 0.03, -0.1, 1.62, 0, '#d3d7da')].concat([-1, 1].reduce(function (l, x) { return l.concat([-1, 1].map(function (z) { return rod('y', 0.032, 0.032, 0.02, -0.1 + x * 0.43, 1.675, z * 0.36, '#ffffff', 14); })); }, [])), M.box).name = 'boxLid';
      add(G.frame, [rod('z', 0.13, 0.13, 0.1, -0.1, 1.38, -0.45, '#c3c9cc', 6), rod('z', 0.1, 0.09, 0.14, -0.1, 1.38, -0.55, '#aeb5b9')], M.steel);

      /* laminated core with copper in the slots, and end turns at both ends. The cover takes its share of them away */
      add(G.frame, sweep(rect(-CORE, CORE, 0.66, 0.94, 0.006), SHUT[0], SHUT[1], 64, true), M.core).name = 'stator';
      add(G.cover, sweep(rect(-CORE, CORE, 0.66, 0.94, 0.006), OPEN[0], OPEN[1], 26, true), M.core);
      var slots = [[], []], turns = [[], []];
      for (i = 0; i < 24; i++) { a = i * 15 + 7.5; slots[within(a, OPEN, 3) ? 1 : 0].push(tint(place(box(2 * CORE + 0.08, 0.08, 0.07, 0.015), 0, 0.655, a), i % 3 ? '#ffffff' : '#ffe2cc')); }
      [-1, 1].forEach(function (e) {
        for (i = 0; i < 48; i++) {
          var from = i * 7.5, k = i % 3, pts = [], cut = false, hit = 0;
          for (var q = 0; q <= 10; q++) { a = from + 78 * q / 10; if (within(a % 360, OPEN, -1)) hit++; pts.push(polar(e * (0.86 + 0.05 * k + 0.16 * Math.sin(Math.PI * q / 10)), 0.72 + 0.06 * k + 0.05 * Math.sin(Math.PI * q / 10), a)); }
          cut = hit > 0; turns[cut ? 1 : 0].push(tint(tube(pts, 0.026, 6), ['#ffffff', '#f3dfd0', '#ffd9b8'][k]));
        }
      });
      add(G.frame, slots[0].concat(turns[0]), M.winding).name = 'windings'; add(G.cover, slots[1].concat(turns[1]), M.winding, false);
      if (first) { // one coil end that stays in view across the opening, so shorted turns can be pointed at
        var arc = []; [0, 1, 2, 3].forEach(function (n) { var p = []; for (var q = 0; q <= 16; q++) p.push(polar(-0.93 - 0.05 * (n % 2), 0.78 + 0.05 * (n >> 1), 104 + 118 * q / 16)); arc.push(tint(tube(p, 0.027, 7), '#ffffff')); });
        add(G.frame, arc, M.hot).name = 'faultCoil'; glow = sprite('shortGlow', G.set); glow.position.fromArray(polar(-0.95, 1.06, 166));
      }

      /* fan end: shield, fan and vented cowl */
      add(G.nde, [lathe(rect(-1.34, -1.2, 0.36, 1.04, 0.03)), tint(lathe(rect(-1.42, -1.3, 0.22, 0.42, 0.02)), '#d3d7da')], M.motor);
      var blades = [tint(rod('x', 0.26, 0.26, 0.3, -1.66), '#d9dddf'), tint(rod('x', 0.62, 0.62, 0.025, -1.52), '#c3c8cc')]; for (i = 0; i < 9; i++) { var bl = box(0.24, 0.62, 0.03, 0.01); bl.rotateY(24 * RAD); blades.push(place(bl, -1.67, 0.54, i * 40)); } add(fanSpin, blades, M.coupling).name = 'blades';
      var cw = [lathe([[-1.26, 1.1], [-1.26, 1.13], [-2.0, 1.13], [-2.1, 1.05], [-2.1, 0.94], [-2.07, 0.94], [-2.07, 1.03], [-1.99, 1.1]])]; [0.2, 0.36, 0.52, 0.68, 0.84].forEach(function (r) { cw.push(lathe(rect(-2.1, -2.07, r - 0.018, r + 0.018, 0.004))); }); for (i = 0; i < 8; i++) cw.push(place(box(0.035, 0.98, 0.035, 0.008), -2.085, 0.5, i * 45 + 22.5)); cw.push(rod('x', 0.12, 0.12, 0.04, -2.09));
      add(G.cowl, cw, M.motor).name = 'cowl';

      /* drive end: shield, bearing housing and balls */
      c = [lathe([[1.0, 0.3], [1.0, 1.05], [1.13, 1.05], [1.17, 0.98], [1.26, 0.5], [1.26, 0.3]])]; for (i = 0; i < 8; i++) c.push(place(box(0.1, 0.5, 0.05, 0.015), 1.23, 0.68, i * 45 + 22.5)); add(G.shield, c, M.motor).name = 'shieldDE';
      st = []; for (i = 0; i < 8; i++) { a = polar(0, 0.99, i * 45); st = st.concat(boltX(1.13, a[1], a[2], 0.045, 1)); } add(G.shield, st, M.steel);
      c = [lathe(rect(1.2, 1.46, 0.34, 0.45, 0.02)), tint(lathe(rect(1.25, 1.44, 0.29, 0.335, 0.008)), '#e6eaec')]; for (i = 0; i < 11; i++) { var ball = new T.SphereGeometry(0.048, 16, 12), at = polar(1.42, 0.255, i * 360 / 11); ball.translate(at[0], at[1], at[2]); c.push(ball); } add(G.shield, c, M.bearing).name = 'bearing';

      /* rotor and shaft */
      add(spin, lathe(rect(-CORE, CORE, 0.16, 0.6, 0.006), 72, true), M.core).name = 'rotorCore';
      c = [lathe([[-1.9, 0], [-1.9, 0.12], [-1.3, 0.12], [-1.28, 0.17], [1.1, 0.17], [1.12, 0.2], [1.5, 0.2], [1.52, 0.165], [2.06, 0.165], [2.08, 0.14], [2.08, 0]]), box(0.34, 0.05, 0.07, 0.01, 1.7, 0.175, 0, '#8f959a')]; [-1, 1].forEach(function (e) { c.push(tint(lathe(rect(Math.min(e * CORE, e * 0.95), Math.max(e * CORE, e * 0.95), 0.44, 0.6, 0.02)), '#c3ccd2')); }); for (i = 0; i < 16; i++) c.push(tint(place(box(1.66, 0.03, 0.05, 0.008), 0, 0.6, i * 22.5), '#c3ccd2')); add(spin, c, M.steel).name = 'shaft';

      /* jaw coupling. Each half turns with its own shaft */
      function half(x, way) { var l = [lathe(rect(Math.min(x, x + way * 0.2), Math.max(x, x + way * 0.2), 0.17, 0.42, 0.025)), tint(lathe(rect(Math.min(x - way * 0.1, x), Math.max(x - way * 0.1, x), 0.17, 0.28, 0.02)), '#e8eaeb')]; for (var n = 0; n < 3; n++) l.push(place(box(0.12, 0.17, 0.2, 0.02), x + way * 0.24, 0.31, n * 120 + (way > 0 ? 0 : 60))); l.push(tint(place(box(0.2, 0.012, 0.1, 0.004), x + way * 0.1, 0.424, 90), '#1b2226')); return l; }
      add(spinA, half(1.78, 1), M.coupling).name = 'couplingMotor'; add(spinB, half(2.44, -1), M.coupling).name = 'couplingLoad';
      add(spinB, [lathe(rect(2.04, 2.18, 0.19, 0.36, 0.02))].map(function (g) { return tint(g, '#3a2a20'); }), M.plastic).name = 'rubber'; add(spinB, rod('x', 0.165, 0.165, 0.5, 2.6), M.steel);

      /* driven load: a split gear housing with lifting eye, sight glass and output boss */
      c = [box(1.5, 1.5, 1.36, 0.12, 3.62, -0.05, 0), tint(box(1.62, 0.1, 1.5, 0.03, 3.62, 0.02, 0), '#d3d7da'), box(1.6, 0.16, 1.6, 0.04, 3.62, -1.2, 0), rod('x', 0.46, 0.4, 0.2, 2.82), rod('x', 0.38, 0.38, 0.14, 4.42), box(0.9, 0.3, 0.8, 0.06, 3.62, -0.98, 0)]; [-0.45, 0, 0.45].forEach(function (x) { c.push(box(0.06, 1.2, 1.46, 0.02, 3.62 + x, -0.12, 0)); });
      add(G.load, c, M.load).name = 'loadCase'; st = [tint(tube(Array.apply(null, Array(12)).map(function (v, n) { return [3.62, 0.86 + 0.1 * Math.sin(n / 12 * TAU), 0.1 * Math.cos(n / 12 * TAU)]; }), 0.028, 8, true), '#aeb3b7')]; [-0.68, 0.68].forEach(function (x) { [-0.68, 0.68].forEach(function (z) { st.push(rod('y', 0.05, 0.05, 0.08, 3.62 + x, 0.1, z, '#b9b09c', 6)); }); }); for (i = 0; i < 6; i++) { a = polar(0, 0.34, i * 60); st = st.concat(boltX(2.73, a[1], a[2], 0.03, -1)); } st.push(rod('z', 0.13, 0.13, 0.04, 3.62, -0.42, 0.74, '#d9b65a')); add(G.load, st, M.steel);
      add(G.load, rod('z', 0.09, 0.09, 0.05, 3.62, -0.42, 0.75, '#5a3d16'), M.plastic, false);

      /* skid and ground */
      add(G.ground, [box(first ? 6.3 : 6.4, 0.14, 0.26, 0.02, 1.2, -1.42, 0.92), box(6.3, 0.14, 0.26, 0.02, 1.2, -1.42, -0.92)].concat([-1.7, 0, 1.9, 4.1].map(function (x) { return box(0.2, 0.12, 1.7, 0.02, x, -1.42, 0); })), M.skid);
      var blob = new T.Mesh(new T.PlaneGeometry(9.4, 5), M.blob); blob.rotation.x = -Math.PI / 2; blob.position.set(1.15, FLOOR + 0.004, 0); blob.renderOrder = -2; G.ground.add(blob);
      var floor = new T.Mesh(new T.PlaneGeometry(50, 50), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; floor.renderOrder = -3; G.ground.add(floor);
    }

    var show = null, parts = null, tags = [], ease = {}, moving = false;
    // Eases one value towards a goal and says so while it is moving.
    function to(name, goal, seconds, dt, jump) {
      var v = ease[name] === undefined ? goal : ease[name], step = dt / seconds; v = jump || Math.abs(goal - v) <= step ? goal : v + (goal > v ? step : -step);
      ease[name] = v; if (v !== goal) moving = true; return smooth(v);
    }
    var tmp = new T.Vector3(), mx = new T.Matrix4(), qt = new T.Quaternion(), sz = new T.Vector3();
    function world(g, a) { return function () { return g.localToWorld(vec(a)); }; }

    /* ================= LESSON-MCH-10 ================= */
    function energy() {
      var cable = [[-0.1, 1.38, -0.6], [-0.1, 1.36, -1.05], [-0.7, 0.9, -1.7], [-1.9, 0.1, -2.0], [-3.0, -0.3, -2.1]], feed = group('feed'), sleeve = add(feed, tint(tube(cable, 0.1, 12), '#2b3338'), M.plastic); sleeve.name = 'cable';
      var flowMat = { input: basic({ color: '#ffc34a' }), out: basic({ color: '#35d6dc' }), copper: basic({ color: '#e07a3c' }), iron: basic({ color: '#9fb0ba' }), mech: basic({ color: '#a88cf0' }), rule: basic({ color: '#ffffff' }), air: basic({ color: '#74d8f0', transparent: true, opacity: 0.85, depthWrite: false }) };
      var power = group('energy'), arrows = {}, beads = crowd('beads', new T.SphereGeometry(0.035, 10, 8), basic({ color: '#ffffff' }), 24, power);
      // Unit arrow along +Y. The stem carries the scale and the head sits on the end of it.
      function arrow(key, at, turnZ) {
        var g = group('arrow-' + key, power); g.position.fromArray(at); g.rotation.z = turnZ || 0; var stem = sign(g, rod('y', 1, 1, 1, 0, 0.5, 0, '#ffffff', 28), flowMat[key]), head = sign(g, rod('y', 1, 0, 1, 0, 0.5, 0, '#ffffff', 28), flowMat[key]); arrows[key] = { group: g, stem: stem, head: head, len: 0, r: 0 }; return arrows[key];
      }
      function stretch(o, len, r) { o.len = len; o.r = r; o.stem.scale.set(r, Math.max(0.001, len), r); o.head.position.y = len; o.head.scale.set(r * 2, Math.max(0.12, r * 2), r * 2); }
      arrow('input', [-0.1, 3.15, 0], Math.PI); arrow('out', [1.62, 0.85, 0], -Math.PI / 2);
      LOSSES.forEach(function (l) { arrow(l[0], [l[2], LOSS_Y, 0]); arrows[l[0]].ring = sign(power, tint(new T.TorusGeometry(0.17, 0.016, 8, 40).rotateX(Math.PI / 2), '#ffffff'), flowMat.rule); arrows[l[0]].ring.name = 'healthy-' + l[0]; });
      sign(power, tint(rod('y', 0.012, 0.012, LOSS_Y - 0.45, 1.3, (LOSS_Y + 0.45) / 2, 0), '#ffffff'), flowMat.mech); // ties the mechanical arrow to the bearing

      /* dirt that closes over the grille, and cooling air along the fins */
      dirt = crowd('dirt', tint(new T.DodecahedronGeometry(0.12, 1).scale(0.28, 1, 1), '#80603c'), M.dirt, 60, G.cowl); var rnd = mulberry(9), i, a;
      for (i = 0; i < 60; i++) { a = i * 137.508; dirtAt.push([polar(-2.12, 0.94 * Math.sqrt((i + 0.5) / 60), a), 0.8 + rnd() * 0.7, rnd() * TAU]); }
      dirtAt.sort(function (p, q) { return (p[2] * 7) % 1 - (q[2] * 7) % 1; });
      dirtAt.forEach(function (p, n) { dirt.setMatrixAt(n, mx.compose(vec(p[0]), qt.setFromAxisAngle(new T.Vector3(1, 0, 0), p[2]), sz.set(1, p[1], p[1]))); }); dirt.instanceMatrix.needsUpdate = true;
      var LANES = [40, 68, 122, 146, 192, 208], air = crowd('air', rod('x', 0.045, 0, 0.2, 0, 0, 0, '#ffffff', 10), flowMat.air, 48);

      target(G.cowl, 'vents', 0.95, 2.3, 2.3, -1.7, 0, 0); target(G.shield, 'bearing', 0.5, 1.1, 1.1, 1.32, 0, 0); target(G.frame, 'supply', 1.04, 0.62, 0.9, -0.1, 1.42, 0); target(G.frame, 'winding', 1.95, 2.0, 2.0, -0.2, 0, 0);

      /* panel: three meters, then the three losses. Black or white mark = healthy motor at the same load */
      var head = node('div', 'dg-head', panel), title = node('span', '', head), grid = node('div', 'dg-grid', panel), bars = {};
      function meter(key, name, colour, thin) { var o = node('div', 'dg-loss' + (thin ? ' dg-thin' : ''), grid), p = node('p', '', o); node('span', '', p, name); var v = node('b', '', p), t = node('div', 'dg-track', o), u = node('u', '', t), s = node('s', '', t); u.style.background = colour; bars[key] = { value: v, fill: u, ok: s }; }
      meter('amps', 'Input current', '#d9773a'); meter('out', 'Shaft output', '#1c93a8'); meter('eta', 'Efficiency', '#8c6fd6');
      var sub = node('div', 'dg-sub', grid, 'Losses, one shared scale'); LOSSES.forEach(function (l, n) { meter(l[0], l[1] + ' loss', ['#d9773a', '#7f929c', '#8c6fd6'][n], true); });
      var AU = window.ECD && ECD.course && ECD.course.countries && ECD.course.countries.AU, foot = node('div', 'dg-foot', panel);
      var supplyWords = AU && AU.lineVolts ? ' Nominal supply is ' + AU.phaseVolts + '/' + AU.lineVolts + ' V, ' + AU.hertz + ' Hz. ' + AU.sitePhaseVolts + '/' + AU.siteLineVolts + ' V is still very standard on site.' : '';
      function set(key, v, ok, max, unit, places) { var o = bars[key], diff = v - ok, same = Math.abs(diff) < Math.pow(10, -places) / 2; put(o.value, v.toFixed(places) + unit + (same ? '' : diff > 0 ? ' \u25b2' : ' \u25bc')); o.fill.style.width = (clamp(v / max, 0, 1) * 100).toFixed(2) + '%'; o.ok.style.left = (clamp(ok / max, 0, 1) * 100).toFixed(2) + '%'; }

      tags = [
        { key: 'vents', at: world(G.cowl, [-2.1, 0.3, 0.7]), main: true, below: true }, { key: 'supply', at: world(G.frame, [0.3, 1.5, 0.4]), wide: true }, { key: 'bearing', at: world(G.shield, [1.46, -0.1, 0.36]), main: true, below: true }, { key: 'winding', at: world(G.frame, polar(-0.95, 1.06, 166)), below: true },
        { key: 'load', at: world(G.load, [3.62, -0.3, 0.72]), below: true, text: 'Driven load' }, { key: 'input', at: function () { return new T.Vector3(-0.1, 3.0, 0); }, main: true }, { key: 'out', at: function () { return new T.Vector3(2.3, 0.95, 0); }, main: true }
      ].concat(LOSSES.map(function (l) { return { key: l[0], at: function () { return new T.Vector3(l[2], LOSS_Y + arrows[l[0]].len * 0.6, 0); } }; }));
      function tag(key) { return tags.filter(function (t) { return t.key === key; })[0]; }
      parts = {
        size: function (W, H, small) { var w = small ? W : Math.round(clamp(W * 0.32, 200, 232)), h = small ? 122 : H; mark(stage, 'dg-low', H < 390); panel.style.width = w + 'px'; panel.style.height = h + 'px'; panel.style.transform = 'translate(' + (small ? 0 : W - w) + 'px,' + (small ? H - h : 0) + 'px)'; return { right: small ? 0 : w, top: 6, bottom: small ? h + 4 : 6 }; },
        hull: function (e) { var a = SHIFT.cowl * e, b = SHIFT.load * e, top = 3.2 - 1.2 * e; return [[-2.15 + a, FLOOR, 1.15], [-2.15 + a, FLOOR, -1.15], [4.5 + b, FLOOR, 0.9], [4.5 + b, FLOOR, -0.9], [-2.15 + a, 1.15, 0], [4.4 + b, 0.95, 0], [-0.85, top, 0], [1.3, top, 0], [-0.1, top, 0]]; },
        target: new T.Vector3(1.1, 0.4, 0), arrows: arrows, look: function (k) { flowMat.input.color.set(k.input); flowMat.out.color.set(k.out); flowMat.air.color.set(k.air); flowMat.rule.color.set(style === 2 ? '#1b2126' : '#ffffff'); }
      };

      show = function (s, d, view, dt, jump, e) {
        var n = d.now, ok = d.ok, f = s.fault, x = clamp(d.x, 0, 1), calm = e < 0.02, pulse = 0.6 + 0.4 * Math.cos(2 * s.phase * RAD), open = to('open', view.cutaway ? 1 : 0, 0.8, dt, jump);
        G.cover.position.set(0, 2.2 * open, 3.2 * open); G.cover.visible = open < 0.985;
        var turn = calm ? 2 * s.phase * RAD : 0; spin.rotation.x = fanSpin.rotation.x = spinA.rotation.x = spinB.rotation.x = turn; // two whole turns a cycle, so the wrap is seamless
        /* heat and faults follow the lesson's own numbers */
        var gain = clamp((n.copper - ok.copper) / 1.6, 0, 1), rough = f === 'bearing' ? x : 0, shorted = f === 'winding' ? x : 0;
        M.motor.emissive.set('#ff3310'); M.motor.emissiveIntensity = 0.3 * clamp(d.heat, 0, 1); M.winding.emissiveIntensity = 0.5 * gain; M.hot.emissiveIntensity = 0.5 * gain + 1.5 * shorted * pulse;
        M.core.emissiveIntensity = 0.06 * clamp(d.heat, 0, 1); M.bearing.emissiveIntensity = rough ? (0.5 + 1.1 * rough) * pulse : 0; M.box.emissive.set('#ff5a14'); M.box.emissiveIntensity = f === 'supply' ? 0.12 + 0.3 * x : 0;
        glow.visible = shorted > 0 && calm; glow.scale.setScalar((0.55 + 0.7 * shorted) * (0.85 + 0.15 * pulse)); glow.material.opacity = 0.85;
        dirt.count = f === 'vents' ? Math.round(60 * x) : 0;
        /* energy arrows: thickness for input and output, length for losses, each on its own fixed scale */
        power.visible = calm; stretch(arrows.input, 1.05, 0.02 * n.pin); stretch(arrows.out, 0.72, 0.02 * n.out);
        LOSSES.forEach(function (l) { stretch(arrows[l[0]], n[l[0]] * LOSS_K, 0.085); arrows[l[0]].ring.position.set(l[2], LOSS_Y + ok[l[0]] * LOSS_K, 0); });
        var step = s.phase / 360 * 3, count = 0; ['input', 'out', 'copper', 'iron', 'mech'].forEach(function (k) { var o = arrows[k]; o.group.updateMatrix(); for (var q = 0; q < 3; q++) { var u = ((q + step) / 3) % 1; tmp.set(0, o.len * u, o.r + 0.02).applyMatrix4(o.group.matrix); beads.setMatrixAt(count++, mx.makeTranslation(tmp.x, tmp.y, tmp.z)); } }); beads.count = count; beads.instanceMatrix.needsUpdate = true;
        /* fewer, shorter streams as the vents block */
        var flow = f === 'vents' ? 1 - 0.85 * x : 1, reach = 2.9 * flow, each = Math.max(1, Math.round(8 * flow)), c = 0;
        if (calm) LANES.forEach(function (deg, lane) { for (var q = 0; q < each; q++) { var u = ((q + step + lane * 0.37) / each) % 1, p = polar(-1.85 + reach * u, 1.23, deg), k = 0.45 + 0.55 * Math.sin(Math.PI * u); air.setMatrixAt(c++, mx.compose(vec(p), qt.identity(), sz.set(1, k, k))); } }); air.count = c; air.instanceMatrix.needsUpdate = true;

        put(foot, 'Mark on each bar: healthy motor, same load. Example motor on ' + ok.volts.toFixed(0) + ' V.' + supplyWords); // the voltage always comes from the lesson
        put(title, d.fault.name + (x ? ', ' + s.severity + '%' : '')); set('amps', n.amps, ok.amps, 22, ' A', 1); set('out', n.out, ok.out, 9, ' kW', 2); set('eta', n.eta, ok.eta, 100, '%', 1); LOSSES.forEach(function (l) { set(l[0], n[l[0]], ok[l[0]], 3, ' kW', 2); });
        [['vents', f === 'vents' ? 'Blocked vents' : 'Fan and vents'], ['bearing', f === 'bearing' ? 'Dragging bearing' : 'Drive-end bearing'], ['supply', f === 'supply' ? 'Low, unbalanced: ' + n.volts.toFixed(0) + ' V' : 'Terminal box'], ['winding', f === 'winding' ? 'Shorted turns inside' : 'Windings inside'], ['input', 'Input ' + n.pin.toFixed(2) + ' kW'], ['out', 'Output ' + n.out.toFixed(2) + ' kW'], ['copper', 'Copper ' + n.copper.toFixed(2)], ['iron', 'Iron ' + n.iron.toFixed(2)], ['mech', 'Mech ' + n.mech.toFixed(2)]].forEach(function (t) { var o = tag(t[0]); o.text = t[1]; o.pick = f === t[0]; o.off = !calm && !/^(vents|bearing|supply|winding)$/.test(t[0]); });
        put(note, calm ? '' : 'Apart for viewing only. A real motor runs only when assembled.');
        return [s.phase, f, s.severity, s.load, n.pin, n.out, open];
      };
    }

    /* ================= LESSON-MCH-11 ================= */
    function mystery() {
      /* starter: enclosure, isolator, window door, fuses, contactor and overload relay */
      var S = group('starter'), i; S.position.set(-0.8, 1.3, -2.35); M.case = mat({ roughness: 0.42, metalness: 0.4, bumpMap: tx.cast, bumpScale: 0.12, emissive: AMBER, emissiveIntensity: 0 });
      add(S, [box(2.3, 2.3, 0.06, 0.02, 0, 0, -0.2, '#d3dbdf'), box(0.06, 2.3, 0.44, 0.02, -1.12, 0, 0, '#c3ccd1'), box(0.06, 2.3, 0.44, 0.02, 1.12, 0, 0, '#c3ccd1'), box(2.3, 0.06, 0.44, 0.02, 0, 1.12, 0, '#c3ccd1'), box(2.3, 0.06, 0.44, 0.02, 0, -1.12, 0, '#c3ccd1'), box(2.3, 0.62, 0.44, 0.03, 0, 0.82, 0, '#d3dbdf')], M.case).name = 'enclosure';
      add(G.ground, [-1.7, 0.1].reduce(function (l, x) { return l.concat(box(0.12, 1.7, 0.12, 0.02, x, -0.65, -2.4), box(0.3, 0.06, 0.7, 0.02, x, FLOOR + 0.03, -2.4)); }, []), M.skid);
      var f = add(S, new T.PlaneGeometry(1.5, 0.3), mat({ map: tx.starter, vertexColors: false, roughness: 0.5 }), false); f.position.set(-0.3, 0.96, 0.2255);
      add(S, rod('z', 0.09, 0.09, 0.06, -0.92, 0.68, 0.24, '#c3c9cc'), M.steel); M.lamp = mat({ color: '#24513a', vertexColors: false, roughness: 0.25, emissive: '#2dff8a', emissiveIntensity: 0 }); var dome = new T.SphereGeometry(0.075, 20, 10, 0, TAU, 0, Math.PI / 2); dome.rotateX(Math.PI / 2); dome.translate(-0.92, 0.68, 0.265); add(S, dome, M.lamp, false).name = 'runLamp';
      add(S, [rod('z', 0.24, 0.24, 0.04, 0.8, 0.82, 0.235, '#f2c21c'), rod('z', 0.12, 0.12, 0.07, 0.8, 0.82, 0.28, '#b3161f')], M.plastic); var handle = group('isolator', S); handle.position.set(0.8, 0.82, 0.32); add(handle, [box(0.1, 0.4, 0.07, 0.03, 0, 0, 0, '#c51f29'), box(0.03, 0.12, 0.01, 0.003, 0, 0.12, 0.04, '#ffffff')], M.plastic);
      var lock = group('padlock', S); lock.position.set(0.98, 0.66, 0.34); add(lock, box(0.2, 0.17, 0.08, 0.025, 0, -0.1, 0, '#c51f29'), M.paint); add(lock, tint(tube([[-0.06, -0.04, 0], [-0.06, 0.08, 0], [0, 0.14, 0], [0.06, 0.08, 0], [0.06, -0.04, 0]], 0.018, 8), '#d6d9dc'), M.steel); var paper = add(lock, new T.PlaneGeometry(0.26, 0.39), mat({ map: tx.tag, vertexColors: false, roughness: 0.8, side: T.DoubleSide }), false); paper.position.set(0, -0.4, 0.03);
      add(S, [box(2.0, 0.05, 0.03, 0.005, 0, 0.32, -0.14), box(2.0, 0.05, 0.03, 0.005, 0, -0.36, -0.14)], M.steel);
      var fuses = [0, 1, 2].map(function (n) { var g = group('fuse' + (n + 1), S), x = -0.72 + n * 0.3; add(S, box(0.24, 0.46, 0.14, 0.02, x, 0.24, -0.09, '#2b3338'), M.plastic); g.position.set(x, 0.24, 0); add(g, [box(0.18, 0.3, 0.08, 0.02, 0, 0, 0.0, '#e9ece8')], M.plastic); add(g, [rod('y', 0.045, 0.045, 0.06, 0, 0.12, -0.03, '#d9b65a'), rod('y', 0.045, 0.045, 0.06, 0, -0.12, -0.03, '#d9b65a')], M.steel, false); return g; });
      add(S, [box(0.6, 0.42, 0.24, 0.03, 0.55, 0.24, -0.04, '#39464e'), box(0.4, 0.16, 0.05, 0.02, 0.55, 0.26, 0.09, '#dfe3e2'), box(0.62, 0.4, 0.22, 0.03, 0.55, -0.32, -0.05, '#e4e7e2'), rod('z', 0.09, 0.09, 0.05, 0.4, -0.3, 0.07, '#39464e'), box(0.7, 0.24, 0.14, 0.02, -0.42, -0.5, -0.09, '#d5d9d3')], M.plastic);
      add(S, [0, 1, 2].reduce(function (l, n) { return l.concat(rod('z', 0.035, 0.035, 0.03, 0.35 + n * 0.2, 0.41, 0.085, '#d9b65a', 12), rod('z', 0.035, 0.035, 0.03, 0.35 + n * 0.2, 0.08, 0.085, '#d9b65a', 12)); }, []), M.steel);
      var trip = group('tripButton', S); trip.position.set(0.72, -0.3, 0.06); add(trip, rod('z', 0.045, 0.045, 0.06, 0, 0, 0, '#2166b3'), M.plastic);
      add(S, ['#c5232e', '#eef1f2', '#1f3f94'].reduce(function (l, colour, n) { var x = -0.72 + n * 0.3, t = 0.35 + n * 0.2; return l.concat(tint(tube([[x, 0.0, -0.05], [x, -0.12 - n * 0.045, -0.05], [t - 0.12, -0.12 - n * 0.045 + 0.02, -0.06], [t, 0.04, 0.02]], 0.02, 7), colour)); }, []), M.plastic, false);
      var door = group('door', S); door.position.set(-1.12, -0.3, 0.23); add(door, [box(0.12, 1.6, 0.05, 0.015, 0.06, 0, 0, '#d3dbdf'), box(0.12, 1.6, 0.05, 0.015, 2.18, 0, 0, '#d3dbdf'), box(2.24, 0.12, 0.05, 0.015, 1.12, 0.74, 0, '#d3dbdf'), box(2.24, 0.12, 0.05, 0.015, 1.12, -0.74, 0, '#d3dbdf'), box(0.06, 0.22, 0.06, 0.02, 2.16, 0, 0.05, '#39464e')], M.case); var glass = add(door, new T.PlaneGeometry(2.02, 1.38), keep(new T.MeshStandardMaterial({ color: '#dfeef2', transparent: true, opacity: 0.16, roughness: 0.08, metalness: 0, depthWrite: false, side: T.DoubleSide })), false); glass.position.set(1.12, 0, 0); glass.receiveShadow = false;
      var ring = sign(S, new T.TorusGeometry(0.23, 0.02, 8, 44), basic({ color: '#ffb02e' })); ring.name = 'foundMark'; // sits only where a shown clue has named a part

      /* cable from the starter to the terminal box, with a clamp that comes off before isolation */
      var run = [[0.36, 0.85, -2.3], [0.75, 1.1, -2.1], [0.95, 1.8, -1.55], [0.35, 1.72, -1.0], [-0.1, 1.42, -0.85], [-0.1, 1.38, -0.55]]; add(scene, tint(tube(run, 0.075, 12), '#2b3338'), M.plastic).name = 'cable';
      var jaw = group('clamp'); jaw.position.set(0.95, 1.79, -1.53); jaw.rotation.set(0.2, 0.5, 0.3); add(jaw, new T.TorusGeometry(0.2, 0.05, 12, 36).rotateX(Math.PI / 2).translate(0, 0, 0), mat({ color: '#d9531f', vertexColors: false, roughness: 0.42 })); add(jaw, box(0.5, 0.12, 0.2, 0.04, 0.45, 0, 0, '#39464e'), M.plastic);

      /* meter on its stand */
      var K = group('meter'); K.position.set(-0.75, -0.72, 2.0); K.rotation.x = -0.32; M.meter = mat({ roughness: 0.46, metalness: 0.02, emissive: AMBER, emissiveIntensity: 0 });
      add(K, [box(1.9, 1.24, 0.2, 0.09, 0, 0, 0, '#e5a823'), box(1.74, 1.08, 0.05, 0.04, 0, 0, 0.09, '#23292d')], M.meter); add(G.ground, [box(1.7, 0.08, 0.7, 0.02, -0.75, -1.44, 2.0), box(0.12, 0.8, 0.08, 0.02, -0.75, -1.05, 1.78)], M.skid);
      var lcd = { c: canvas(512, 300), key: '' }; lcd.g = lcd.c.getContext('2d'); lcd.t = tex(lcd.c, true); tx.lcd = lcd.t; f = add(K, new T.PlaneGeometry(1.6, 0.9375), basic({ map: lcd.t }), false); f.position.set(0, 0.02, 0.118); f.name = 'display'; f.receiveShadow = false;
      add(K, [rod('z', 0.045, 0.045, 0.05, 0.7, -0.555, 0.1, '#c0232b'), rod('z', 0.045, 0.045, 0.05, 0.54, -0.555, 0.1, '#15191c')], M.plastic);
      var leads = group('testLeads'); [['#c0232b', 0.7, [-0.36, 1.66, 0.14]], ['#24292d', 0.54, [-0.1, 1.66, 0.14]]].forEach(function (l, n) { var a = K.localToWorld(vec([l[1], -0.555, 0.13])); add(leads, tint(tube([a, [a.x + 0.35 + n * 0.1, -1.25, 2.5], [a.x + 0.95 + n * 0.12, -0.9, 1.9], [0.75 + n * 0.12, 0.7, 1.55], [0.35 + n * 0.1, 1.95, 0.75], l[2]], 0.022, 8), l[0]), M.plastic); });
      K.updateMatrixWorld(true);
      function display(m, late) {
        var title = !m ? 'NO READING YET' : m.clue === 2 ? late ? 'BEFORE ISOLATION' : 'SIMULATED READING' : 'ISOLATED TEST', lines = m ? m.lines : [], key = title + lines.join('|'); if (lcd.key === key) return; lcd.key = key; var c = lcd.g;
        c.fillStyle = m ? '#d5f4c4' : '#8b9a92'; c.fillRect(0, 0, 512, 300); words(c, title, 256, 34, 32, '#14232b'); var gap = lines.length > 2 ? 78 : 104; lines.forEach(function (t, n) { words(c, t, 256, 66 + gap * (n + 0.5) + (lines.length < 2 ? 50 : 0), lines.length > 2 ? 66 : 76, '#14232b'); }); lcd.t.needsUpdate = true;
      }

      /* only a capacitor-start motor carries the capacitor housing. The case names that motor type from the start */
      var hump = group('capacitor', G.frame), can = add(hump, [rod('x', 0.16, 0.16, 0.74, 0.12, 0, 0, '#cfd6da')], M.steel), hood = add(hump, [rod('x', 0.21, 0.21, 0.9, 0.12, 0, 0), box(0.8, 0.12, 0.26, 0.03, 0.12, -0.2, 0)], M.motor); can.name = 'capacitorCan'; hood.name = 'capacitorHood'; hump.position.fromArray(polar(0.35, 1.32, 118)); hump.rotation.x = 28 * RAD;
      var water = sign(G.frame, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { var g = new T.SphereGeometry(0.035 + (n % 3) * 0.012, 14, 10); g.scale(1, 0.55, 1); g.translate(-0.42 + (n * 0.37 % 0.66), 1.6, -0.27 + (n * 0.23 % 0.54)); return g; }), keep(new T.MeshStandardMaterial({ color: '#9fd4ee', vertexColors: true, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 }))); water.name = 'water';
      var dust = sign(G.ground, Array.apply(null, Array(26)).map(function (v, n) { return tint(new T.DodecahedronGeometry(0.022 + (n % 4) * 0.009, 0).translate(2.1 + 0.42 * Math.cos(n * 2.4) * Math.sqrt(n / 26), FLOOR + 0.02, 0.55 + 0.6 * Math.sin(n * 2.4) * Math.sqrt(n / 26)), '#1a1512'); }), M.dirt); dust.name = 'dust';
      hotEnd = sprite('hotEnd', G.shield); hotEnd.position.set(1.4, 0.05, 0.42);
      /* hand-turn arrow and hum rings */
      var hand = group('handTurn'), arc = []; for (i = 0; i <= 12; i++) arc.push(polar(1.62, 0.56, 80 + i * 9)); sign(hand, tint(tube(arc, 0.03, 8), '#ffffff'), M.turn); [80, 188].forEach(function (deg, n) { var g = rod('y', 0.085, 0, 0.2, 0, 0, 0, '#ffffff', 16); g.rotateX((n ? 188 : 260) * RAD); var p = polar(1.62, 0.56, deg); g.translate(p[0], p[1], p[2]); sign(hand, g, M.turn); });
      var hum = group('humRings'), humMat = basic({ color: '#e08a4a' }), rings = []; [0, 1].forEach(function (n) { [-0.7, Math.PI - 0.7].forEach(function (from) { var g = new T.TorusGeometry(0.45 + n * 0.2, 0.016, 8, 24, 1.4); g.rotateZ(from); rings.push(sign(hum, g, humMat)); }); }); hum.position.set(-0.1, -0.1, 1.32);

      target(G.frame, 'motor', 2.4, 2.9, 2.2, -0.1, 0.2, 0); target(G.cowl, 'motor', 0.95, 2.3, 2.3, -1.7, 0, 0); target(G.shield, 'motor', 0.6, 2.1, 2.1, 1.25, 0, 0); target(G.halfA, 'motor', 0.7, 0.9, 0.9, 1.85, 0, 0); target(G.load, 'load', 2.2, 2.4, 1.7, 3.4, -0.2, 0); target(S, 'starter', 2.3, 2.3, 0.6, 0, 0, 0); target(K, 'meter', 1.9, 1.24, 0.4, 0, 0, 0);

      /* clue board. Its parts keep fixed places, so a new clue never moves the picture */
      var head = node('div', 'dg-head', panel), title = node('span', '', head), chips = node('div', 'dg-chips', head), kind = node('div', 'dg-kind', panel), body = node('div', 'dg-body', panel), gauge = node('div', 'dg-amps', panel), list = node('div', 'dg-list', panel), rows = [], bars = [];
      for (i = 0; i < 6; i++) { var r = node('p', '', list); rows.push({ chip: node('i', '', chips, String(i + 1)), row: r, step: node('span', '', r), text: node('span', '', r) }); }
      var top = node('p', '', gauge), gLeft = node('span', '', top), gRight = node('span', '', top); for (i = 0; i < 3; i++) { var q = node('section', '', gauge), b = node('b', '', q), t = node('div', 'dg-track', q), u = node('u', '', t), one = node('s', '', t), six = node('s', '', t); bars.push({ row: q, name: b, fill: u, one: one, six: six, value: node('em', '', q) }); }
      function fits() { return body.scrollHeight <= body.clientHeight + 1; }
      // The largest size that fits. A long reason that cannot fit is pointed to in the readout, never cut off.
      var fitted = '';
      function say(text, latest, short, big, good) {
        var key = [text, big, good, W, H].join('|'); if (key === fitted) return; fitted = key; mark(body, 'dg-good', good); var size = small ? big ? 16 : 15 : big ? 23 : 18;
        function tryAt(words) { put(body, words); for (var n = size; n >= 12; n--) { body.style.fontSize = n + 'px'; if (fits()) return true; } return false; }
        if (!tryAt(text) && !(latest && tryAt(latest))) tryAt(short);
      }
      function shortOf(d, ev) {
        if (d.verdict) return d.solved ? d.verdict.replace(/^Correct, and clue \d backs it up\. /, '').split('. ')[0] + '. The reason is in the readout.' : 'Not proved yet. See the feedback in the readout.';
        return ev.at >= 0 ? 'Clue ' + (ev.at + 1) + ' \u00b7 ' + STEPS[ev.at] + '. ' + d.shown[ev.at][2].join(', ') + '. Full words are in the readout.' : 'See the readout.';
      }
      function gauges(d, ev) {
        put(gLeft, ev.clue < 2 ? 'Line currents: not revealed' : !ev.amps ? 'No running readings taken' : ev.isolated ? 'Recorded before isolation' : 'Simulated readings');
        // The stall figure is the case model for the 20 A star motors. It is a fixed scale mark, the same for every one of them.
        var model = ev.three && d.stall && d.stall.full === ev.full ? d.stall : null, max = model ? model.balanced * 1.15 : ev.full * 5; put(gRight, ev.amps ? 'Marks: ' + ev.full + ' A full load' + (model ? ', ' + model.multiple + '\u00d7' : '') : '');
        var places = (ev.amps || []).some(function (v) { return v % 1; }) ? 1 : 0; // 27.0 stays 27.0, as the clue gives it
        bars.forEach(function (o, n) {
          var on = !!ev.amps && n < ev.amps.length, v = on ? ev.amps[n] : 0; o.row.style.visibility = on ? '' : 'hidden'; if (!on) { put(o.name, ''); put(o.value, ''); o.fill.style.width = '0%'; return; }
          put(o.name, ev.three ? 'L' + (n + 1) : 'Active'); put(o.value, v.toFixed(places) + ' A'); o.fill.style.width = (clamp(v / max, 0, 1) * 100).toFixed(2) + '%'; o.fill.style.background = ev.three ? ['#c5232e', '#f4f6f7', '#1f3f94'][n] : '#c5232e'; o.one.style.left = (ev.full / max * 100).toFixed(2) + '%'; o.six.style.display = model ? '' : 'none'; if (model) o.six.style.left = (model.balanced / max * 100).toFixed(2) + '%';
        });
      }

      tags = [{ key: 'starter', at: world(S, [0.2, 0.75, 0.25]), main: true, side: -1 }, { key: 'load', at: world(G.load, [3.62, 0.5, 0.66]), main: true, side: 1 }, { key: 'motor', at: world(G.frame, polar(-0.75, 1.1, 172)), main: true, below: true, side: 1 }, { key: 'meter', at: world(K, [-0.6, -0.55, 0.12]), main: true, below: true, side: -1 }];
      parts = {
        size: function (W, H, small) { var w = small ? W : Math.round(clamp(W * 0.4, 244, 440)), h = small ? Math.round(clamp(H * 0.37, 116, 170)) : H; mark(stage, 'dg-low', H < 400); fitted = ''; panel.style.width = w + 'px'; panel.style.height = h + 'px'; panel.style.transform = 'translate(' + (small ? 0 : W - w) + 'px,' + (small ? H - h : 0) + 'px)'; return { right: small ? 0 : w, top: small ? 26 : 34, bottom: small ? h + 28 : 40 }; },
        hull: function (e) { var a = SHIFT.cowl * e, b = SHIFT.load * e; return [[-2.15 + a, -1.1, 1.1], [4.5 + b, FLOOR, 0.9], [4.5 + b, 0.9, 0], [-2.0, 2.45, -2.2], [0.35, 2.45, -2.2], [-1.75, FLOOR, 2.3], [0.25, FLOOR, 2.3], [-2.15 + a, 1.1, 0]]; },
        target: new T.Vector3(1, 0.2, 0), look: function (k) { M.turn.color.set(k.out); }
      };
      var LAST = '';
      show = function (s, d, view, dt, jump, e) {
        var ev = evidenceOf(d), here = s.mode + '|' + d.number + '|' + ev.clue, back = LAST && (LAST.split('|').slice(0, 2).join() !== here.split('|').slice(0, 2).join() || Number(LAST.split('|')[2]) > ev.clue); LAST = here; if (back) jump = true; // a new case starts clean, with nothing easing over from the last one
        var calm = e < 0.02, wave = Math.sin(s.phase * RAD), live = ev.run === 'hum' || ev.run === 'run', beat = Math.sin(12 * s.phase * RAD);
        /* the shaft: motion only from the report, or from the hand check at clue 4 */
        var turn = ev.run === 'run' ? 2 * s.phase : ev.run === 'hum' ? 3 * beat : 0, other = turn;
        if (ev.turn === 'free') { turn = 50 * wave; other = ev.apart ? 32 * wave : turn; } else if (ev.turn === 'jam') { turn = 50 * wave; other = 0; } else if (ev.turn === 'rough') { turn = Math.round(wave * 4) * 9; other = 32 * wave; }
        if (!calm) turn = other = 0; spin.rotation.x = fanSpin.rotation.x = spinA.rotation.x = turn * RAD; spinB.rotation.x = other * RAD;
        G.set.position.y = calm ? ev.shake ? 0.018 * beat : ev.run === 'hum' ? 0.005 * beat : 0 : 0;
        var gap = to('gap', ev.apart ? 1 : 0, 0.6, dt, jump), skew = to('skew', ev.offset ? 1 : 0, 0.6, dt, jump); G.load.position.x += 0.34 * gap; G.load.position.y = -0.1 * skew; G.load.position.z = 0.09 * skew;
        /* isolation, then access. The box and door open the same way in every case */
        handle.rotation.z = -Math.PI / 2 * to('off', ev.isolated ? 1 : 0, 0.35, dt, jump); lock.visible = ev.isolated && ease.off >= 1; M.lamp.emissiveIntensity = live ? 1.5 : 0;
        var lift = to('lid', ev.wet || ev.testing ? 1 : 0, 0.6, dt, jump); G.lid.position.set(1.0 * lift, 0.5 * Math.sin(Math.PI * lift) - 0.41 * lift + 0.3 * e * (1 - lift), 0); // set down on the frame, clear of the starter
        door.rotation.y = -115 * RAD * to('door', ev.parts ? 1 : 0, 0.7, dt, jump);
        water.visible = ev.wet && lift > 0.5; dust.visible = ev.dust; hotEnd.visible = ev.hotEnd; hotEnd.scale.setScalar(0.9); hotEnd.material.opacity = 0.5; hump.visible = !ev.three; hood.position.y = 0.42 * to('hood', ev.parts ? 1 : 0, 0.6, dt, jump);
        leads.visible = ev.testing && calm && lift >= 1; jaw.visible = ev.clue === 2 && !!ev.amps; hand.visible = ev.turn !== 'none' && calm; hum.visible = ev.run === 'hum'; rings.forEach(function (r) { r.scale.setScalar(1 + 0.06 * Math.sin(6 * s.phase * RAD)); });
        fuses.forEach(function (g, n) { g.visible = ev.three || n === 0; g.position.z = ev.fuse === n + 1 ? 0.2 : 0; }); trip.position.z = ev.tripped ? 0.12 : 0.06; ring.visible = !!(ev.fuse || ev.coil || ev.tripped); if (ev.fuse) ring.position.set(-0.72 + (ev.fuse - 1) * 0.3, 0.24, 0.26); else if (ev.coil) ring.position.set(0.55, 0.26, 0.17); else ring.position.set(0.72, -0.3, 0.17);
        /* the part being looked at. One neutral amber for every clue, good news or bad */
        [['motor', M.motor], ['load', M.load], ['starter', M.case], ['meter', M.meter]].forEach(function (p) { p[1].emissiveIntensity = ev.place === p[0] ? 0.16 : 0; });
        display(ev.meter, ev.isolated);

        put(title, 'Case ' + d.number); put(kind, d.kind); rows.forEach(function (o, n) { var on = n < ev.clue; mark(o.chip, 'dg-out', on); mark(o.chip, 'dg-now', on && n === ev.at); mark(o.row, 'dg-now', on && n === ev.at); put(o.step, on ? n + 1 + '  ' + STEPS[n] : ''); put(o.text, on ? d.shown[n][2].join(' \u00b7 ') : ''); });
        gauges(d, ev); say(d.verdict || d.board, !d.verdict && ev.at >= 0 ? 'Clue ' + (ev.at + 1) + ' \u00b7 ' + STEPS[ev.at] + '. ' + d.shown[ev.at][0] : '', shortOf(d, ev), s.mode === 'projector', d.solved);
        tags.forEach(function (t) {
          t.text = t.key === 'starter' ? ev.isolated ? 'Starter: locked off' : 'Starter' : t.key === 'load' ? 'Driven load' : t.key === 'motor' ? 'Motor' : ev.meter ? 'Meter' : 'Meter: blank'; t.pick = ev.place === t.key;
          t.more = t.key === 'meter' ? ev.meter ? ev.meter.lines.join(' \u00b7 ') : '' : t.pick && ev.note ? ev.note.join(' \u00b7 ') : '';
        });
        put(note, !calm ? 'Apart for viewing only.' : view.exploded && !ev.isolated ? 'Explode waits until the set is isolated.' : '');
        return [live || hand.visible ? s.phase : 0, here, ev.place, ev.at, d.verdict, d.board];
      };
      parts.apart = function (d) { return (d.shown || []).length >= 3; }; // nothing comes apart before isolation
    }

    /* ---------- lights and look ---------- */
    var key = new T.DirectionalLight(), fill = new T.DirectionalLight(), rim = new T.DirectionalLight(), envs = {}, style = 0, small = false;
    key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 28; scene.add(key, fill, rim);
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      var look = LOOKS[next]; style = next;
      if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure; stage.className = 'dg-stage ' + look.css + (small ? ' dg-small' : '') + (stage.classList.contains('dg-low') ? ' dg-low' : ''); stage.style.background = look.back;
      lamp(key, look.key); lamp(fill, look.fill); lamp(rim, look.rim); M.floor.opacity = look.floor; M.blob.opacity = look.blob; [M.motor, M.load, M.box].forEach(function (m) { m.color.set(look.cast); }); parts.look(look);
    }

    /* ---------- callouts ---------- */
    var W = 0, H = 0, pad = { right: 0, top: 0, bottom: 0 }, pt = new T.Vector3();
    function onScreen(p) { pt.copy(p).project(camera); return [(pt.x + 1) / 2 * W, (1 - pt.y) / 2 * H, pt.z]; }
    function buildOverlay() { tags.forEach(function (t) { t.el = node('div', 'dg-tag', layer); t.name = node('span', '', t.el); t.sub = node('small', '', t.el); t.line = shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.3 }, svg); t.dot = shape('circle', { r: 3, fill: 'currentColor' }, svg); }); }
    function layout(labels) {
      var used = [], right = W - pad.right;
      tags.forEach(function (t) {
        var on = labels && !t.off && (!small || t.main || t.pick); t.on = on; [t.el, t.line, t.dot].forEach(function (o) { o.style.display = on ? '' : 'none'; }); if (!on) return;
        put(t.name, t.text || ''); put(t.sub, t.more || ''); mark(t.el, 'dg-pick', t.pick); var stamp = [t.text, t.more, small].join('|'); if (t.stamp !== stamp) { t.stamp = stamp; t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; }
        var p = onScreen(t.at()), lo = 4, hi = H - (small ? pad.bottom - 24 : 6) - t.h, fromLeft = t.side === -1 ? 6 : t.side === 1 ? right - t.w - 6 : p[0] - t.w / 2, x = clamp(fromLeft, 4, Math.max(4, right - t.w - 4));
        var y = t.side ? t.below ? hi : lo : clamp(t.below ? p[1] + 16 : p[1] - t.h - 14, lo, hi), base = y;
        for (var n = 1; n < 24 && used.some(function (u) { return x < u.x + u.w + 4 && x + t.w + 4 > u.x && y < u.y + u.h + 3 && y + t.h + 3 > u.y; }); n++) y = clamp(base + (n % 2 ? 1 : -1) * (t.below ? 1 : -1) * Math.ceil(n / 2) * 11, lo, hi);
        t.x = x; t.y = y; used.push({ x: x, y: y, w: t.w, h: t.h }); t.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        t.line.setAttribute('d', 'M' + clamp(p[0], x + 5, Math.max(x + 5, x + t.w - 5)).toFixed(1) + ' ' + (y > p[1] ? y : y + t.h).toFixed(1) + 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)); t.dot.setAttribute('cx', p[0].toFixed(1)); t.dot.setAttribute('cy', p[1].toFixed(1));
      });
      note.style.display = note.textContent ? '' : 'none'; note.style.bottom = small ? 'auto' : (first ? 8 : 48) + 'px'; note.style.top = small ? '46px' : 'auto'; note.style.maxWidth = Math.max(80, right - 16) + 'px';
    }

    /* ---------- framing: one outline covers every state, so only Explode moves the camera ---------- */
    var fitDist = 10, fitTarget = new T.Vector3(), probeCam = new T.PerspectiveCamera(27, 1, 0.5, 90), framed = false, turnAt = 0, turnLeft = 0, dirtySize = true;
    function homeward() { return HOME.clone().applyAxisAngle(AXIS, -turnAt * RAD); }
    function fit(e) {
      var pts = parts.hull(e).map(vec), halfW = Math.max(0.3, 1 - (pad.right + 16) / W), halfH = Math.max(0.25, 1 - (pad.top + pad.bottom + 8) / H), aim = parts.target.clone(), dist = 14, v = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
      probeCam.aspect = W / H; probeCam.updateProjectionMatrix();
      for (var i = 0; i < 16; i++) {
        probeCam.position.copy(aim).addScaledVector(HOME, dist); probeCam.lookAt(aim); probeCam.updateMatrixWorld(true); var x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        pts.forEach(function (p) { v.copy(p).project(probeCam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
        var hh = Math.tan(probeCam.fov * RAD / 2) * dist; right.setFromMatrixColumn(probeCam.matrixWorld, 0); up.setFromMatrixColumn(probeCam.matrixWorld, 1);
        aim.addScaledVector(right, (x0 + x1) / 2 * hh * probeCam.aspect).addScaledVector(up, (y0 + y1) / 2 * hh); dist = clamp(dist * Math.max((x1 - x0) / 2 / halfW, (y1 - y0) / 2 / halfH), 4, 70);
      }
      return { dist: dist, target: aim };
    }
    function reframe(e, home) {
      var next = fit(e), start = home || !framed, dir = start ? homeward() : camera.position.clone().sub(controls.target), ratio = start ? 1 : dir.length() / fitDist;
      if (start) controls.target.copy(next.target); else controls.target.add(next.target).sub(fitTarget);
      dir.normalize(); fitDist = next.dist; fitTarget.copy(next.target); controls.minDistance = fitDist * 0.35; controls.maxDistance = fitDist * 1.7;
      camera.position.copy(controls.target).addScaledVector(dir, clamp(fitDist * ratio, controls.minDistance, controls.maxDistance)); camera.lookAt(controls.target); framed = true; dirty = true;
    }
    function resize() {
      dirtySize = false; W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return; small = W < 560; mark(stage, 'dg-small', small); pad = parts.size(W, H, small); tags.forEach(function (t) { t.stamp = ''; });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.6 : 2)); renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.setViewOffset(W, H, pad.right / 2, (pad.bottom - pad.top) / 2, W, H); camera.updateProjectionMatrix(); reframe(smooth(explode)); dirty = true;
    }

    /* ---------- frame ---------- */
    var explode = 0, began = false, dirty = true, lost = false, alive = true, signature = '', homeNext = false, glide = null, watcher = null;
    function onSize() { dirtySize = true; } function onChange() { dirty = true; }
    function onDown() { glide = null; turnLeft = 0; el.style.cursor = 'grabbing'; } function onUp() { el.style.cursor = 'grab'; }
    function onLost(e) { e.preventDefault(); lost = true; }
    function onBack() { lost = false; envs = {}; /* the old targets died with the old context */ style = 0; dirty = true; }

    function update(s, d, view, dt) {
      if (!alive || lost || !s || !d) return;
      view = view || {}; dt = clamp(Number(dt) || 0, 0, 0.1);
      var wanted = styleOf(view), jump = !!view.reduced || !began; if (style !== wanted) { setTheme(wanted); dirty = true; }
      if (dirtySize || W < 2 || H < 2) { resize(); if (W < 2 || H < 2) { dirtySize = true; return; } }
      controls.enableDamping = !view.reduced;
      /* Turn view 30 degrees comes from the lesson store. More angle carries the near side to the right */
      var asked = Number(s.angle) || 0;
      if (!began) { turnAt = asked; framed = false; reframe(smooth(explode)); } else if (asked !== turnAt) { if (!homeNext) turnLeft += wrap(asked - turnAt); turnAt = asked; }
      if (turnLeft) { var part = jump || Math.abs(turnLeft) < 0.05 ? turnLeft : turnLeft * (1 - Math.exp(-dt * 9)); turnLeft -= part; camera.position.sub(controls.target).applyAxisAngle(AXIS, -part * RAD).add(controls.target); dirty = true; }
      var may = !parts.apart || parts.apart(d), goal = view.exploded && may ? 1 : 0;
      if (explode !== goal) { var step = dt / 0.9; explode = jump || !may || Math.abs(goal - explode) <= step ? goal : explode + (goal > explode ? step : -step); reframe(smooth(explode)); }
      if (homeNext) {
        homeNext = false; turnLeft = 0; var from = camera.position.clone(), old = controls.target.clone(); reframe(smooth(explode), true);
        glide = jump ? null : { t: 0, dir: from.clone().sub(old).normalize(), len: from.distanceTo(old), target: old };
      }
      var e = smooth(explode), was = moving; moving = false; Object.keys(SHIFT).forEach(function (k) { G[k].position.x = SHIFT[k] * e; }); if (first) G.lid.position.y = 0.5 * e;
      var sig = show(s, d, view, dt, jump, e).concat(view.labels !== false, !!view.exploded, e).join('|'); began = true;
      if (moving || was || sig !== signature) { signature = sig; dirty = true; }
      if (glide) { // ease home, and give way as soon as the user takes hold
        glide.t = Math.min(1, glide.t + dt / 0.6); var g = smooth(glide.t), home = homeward(), way = glide.dir.clone().lerp(home, g); if (way.lengthSq() < 0.01) way.copy(home);
        controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(way.normalize(), glide.len + (fitDist - glide.len) * g); dirty = true; if (glide.t >= 1) glide = null;
      }
      controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > 2.6) { pt.copy(controls.target).sub(fitTarget).multiplyScalar(2.6 / pan - 1); controls.target.add(pt); camera.position.add(pt); dirty = true; }
      if (!dirty) return; dirty = false; // a paused, untouched picture keeps its last frame
      renderer.render(scene, camera); layout(view.labels !== false);
    }

    /* ---------- taps ---------- */
    var ray = new T.Raycaster(), REACH = 26;
    function tap(x, y, w, h, s, d) {
      if (!alive || !began || lost || !s || !d || !isFinite(x) || !isFinite(y)) return {};
      x *= W / (w > 0 ? w : W); y *= H / (h > 0 ? h : H); if (x < 0 || y < 0 || x > W || y > H) return {};
      if (!first && s.mode === 'solo' && d.all) return {}; // Inspect is hidden while the apprentice weighs the evidence
      var FAULT = /^(vents|bearing|supply|winding)$/, found = '';
      function patch(k) { return first ? FAULT.test(k) && s.fault !== k ? { fault: k } : {} : { inspect: k || 'latest' }; }
      tags.forEach(function (t) { if (t.on && x >= t.x - 4 && x <= t.x + t.w + 4 && y >= t.y - 8 && y <= t.y + t.h + 8) found = t.key; }); if (found) return patch(found);
      if (small ? y > H - parseFloat(panel.style.height) : x > W - pad.right) return {}; // on the panel
      camera.updateMatrixWorld(); scene.updateMatrixWorld(); ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera);
      var hit = ray.intersectObjects(proxies, false)[0]; if (hit) return patch(hit.object.userData.key);
      var near = REACH; tags.forEach(function (t) { if (first && !FAULT.test(t.key)) return; var q = onScreen(t.at()), r = Math.hypot(q[0] - x, q[1] - y); if (q[2] < 1 && r <= near) { near = r; found = t.key; } });
      return patch(found);
    }

    function dispose() {
      if (!alive) return; alive = false;
      if (watcher) watcher.disconnect(); window.removeEventListener('resize', onSize); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('webglcontextlost', onLost); el.removeEventListener('webglcontextrestored', onBack);
      controls.removeEventListener('change', onChange); controls.dispose();
      scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); made.forEach(function (o) { o.dispose(); }); all.forEach(function (m) { m.dispose(); });
      Object.keys(tx).forEach(function (k) { tx[k].dispose(); }); Object.keys(envs).forEach(function (k) { envs[k].dispose(); });
      key.shadow.dispose(); renderer.dispose(); [css, stage].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    }

    try { motorSet(); if (first) energy(); else mystery(); buildOverlay(); } catch (error) { dispose(); throw error; } // the lab reports it and shows its drawn view
    watcher = window.ResizeObserver ? new ResizeObserver(onSize) : null; if (watcher) watcher.observe(host); window.addEventListener('resize', onSize);
    controls.addEventListener('change', onChange); el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);
    return { update: update, reset: function () { homeNext = true; dirty = true; }, dispose: dispose, tap: tap };
  };
})();
