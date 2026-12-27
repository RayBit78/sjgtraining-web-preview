/* LESSON-AC-02 and LESSON-AC-03 Studio v1. One bench rig: instruments for AC-02, single R, L and C parts for AC-03. Original procedural geometry on local Three.js r188.
   window.createBench(host, id) -> { update(s, d, view, dt), reset(), dispose(), tap(x, y, w, h, s, d) }, or null when 3D is not available.
   id is 'ac-02' or 'ac-03'. s is the lesson store, d is spec.model(s), view = { style: 1|2|3, labels, exploded, cutaway, reduced }, dt is seconds.

   FOR THE INTEGRATOR
   1. Load studio/vendor/three.js, then rigs/bench.js, before the lesson opens.
   2. In the lab:  rig: { studio: { make: 'createBench' }, ... }.  Leave cutaway out: neither lesson uses it.
      AC-02 has nothing to pull apart, so add  idle: function () { return ['exploded']; }  there. AC-03 uses Explode.
   3. Taps. While this rig is live it owns every tap, because spec.rig.tap reads hit areas from the hidden drawn view. shell/lab.js already
      does this:  patch = machine.tap(x, y, w, h, s, d).  x and y are CSS pixels from the top left of the stage, w and h are the
      stage size in CSS pixels (not 0..1). Send it only for a press that moved less than 8 px, so turning the bench is never a tap.
      The answer is a plain R5 store patch to pass through the normal change(). {} means nothing to change. tap() never writes to the store.
        AC-02 instrument { meter, checked: false, power: false } | placement { place, power: false } | supply: the same next safe step as the button.
        AC-03 part { comp }.
   4. The name buttons in the picture are drawn 44 px high and are found by tap(). They are not DOM buttons, and the overlay is hidden from
      screen readers, so keep the lab's own controls, readout and description. They are the keyboard and screen reader route.
   5. No loop, clock, timer or store access in here. AC motion comes only from s.phase. dt only eases probes, clamp, camera and Explode. view.reduced makes those instant.

   Illustrative teaching model, not to scale. The instruments carry no brand and no safety rating, and nothing here is an instruction for live work. */
(function () {
  'use strict';
  var T = window.THREE, RAD = Math.PI / 180, TAU = Math.PI * 2;

  /* ---------- small helpers ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrap(deg) { return ((deg + 180) % 360 + 360) % 360 - 180; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function num(v, places) { return String(Number(v.toFixed(places)) + 0); }
  function vec(a) { return new T.Vector3(a[0], a[1], a[2]); }
  function mulberry(seed) {
    return function () {
      seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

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
    var g = new T.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); g.translate(x, y, z); return colour ? tint(g, colour) : g;
  }
  // Cylinder along an axis, centred on x, y, z. r1 is the radius at the plus end.
  function rod(axis, r0, r1, len, x, y, z, colour, sides) {
    var g = new T.CylinderGeometry(r1, r0, len, sides || 28);
    if (axis === 'x') g.rotateZ(-Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    g.translate(x, y, z); return colour ? tint(g, colour) : g;
  }
  function tube(points, r, sides, closed) {
    var curve = new T.CatmullRomCurve3(points, !!closed, 'centripetal');
    return new T.TubeGeometry(curve, Math.max(8, points.length * 3), r, sides || 8, !!closed);
  }
  // A cable whose ends move. The arrays are written in place, so no geometry is made while it moves.
  function Cable(r) {
    var N = 44, S = 9, g = new T.BufferGeometry(), index = [], i, j;
    for (i = 0; i < N; i++) for (j = 0; j < S; j++) { var a = i * (S + 1) + j, b = a + S + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array((N + 1) * (S + 1) * 3), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array((N + 1) * (S + 1) * 3), 3));
    g.setIndex(index);
    this.geometry = g; this.points = []; for (i = 0; i <= N; i++) this.points.push(new T.Vector3());
    // p0 to p3 is a cubic curve. The cable rests on the bench and never goes through it.
    this.set = function (p0, p1, p2, p3) {
      var pos = g.attributes.position, nor = g.attributes.normal, pts = this.points, up = new T.Vector3(0, 0, 1), side = new T.Vector3(), t = new T.Vector3(), o = 0;
      for (i = 0; i <= N; i++) {
        var u = i / N, v = 1 - u, A = v * v * v, B = 3 * v * v * u, C = 3 * v * u * u, D = u * u * u;
        pts[i].set(A * p0.x + B * p1.x + C * p2.x + D * p3.x, Math.max(r + 0.012, A * p0.y + B * p1.y + C * p2.y + D * p3.y), A * p0.z + B * p1.z + C * p2.z + D * p3.z);
      }
      for (i = 0; i <= N; i++) {
        t.copy(pts[Math.min(N, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
        up.addScaledVector(t, -up.dot(t)); if (up.lengthSq() < 1e-6) up.set(1, 0, 0).addScaledVector(t, -t.x); up.normalize(); side.crossVectors(t, up);
        for (j = 0; j <= S; j++, o++) {
          var c = Math.cos(TAU * j / S), s = Math.sin(TAU * j / S), nx = up.x * c + side.x * s, ny = up.y * c + side.y * s, nz = up.z * c + side.z * s;
          nor.setXYZ(o, nx, ny, nz); pos.setXYZ(o, pts[i].x + nx * r, pts[i].y + ny * r, pts[i].z + nz * r);
        }
      }
      pos.needsUpdate = nor.needsUpdate = true;
    };
  }

  /* ---------- canvas textures ---------- */
  var FACE = '"Helvetica Neue",Arial,sans-serif';
  function canvas(w, h, paint) { var c = document.createElement('canvas'); c.width = w; c.height = h; if (paint) paint(c.getContext('2d'), w, h); return c; }
  function tex(c, colour, rx, ry) {
    var t = new T.CanvasTexture(c); t.anisotropy = 8; if (colour) t.colorSpace = T.SRGBColorSpace;
    if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); } return t;
  }
  function words(c, text, x, y, size, colour, align, weight) {
    c.font = (weight || 700) + ' ' + size + 'px ' + FACE; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillStyle = colour; c.fillText(text, x, y);
  }
  function textures(first) {
    var rnd = mulberry(11), out = {
      wood: tex(canvas(1024, 512, function (c, w, h) { // straight-grained ply, darker at the joins
        c.fillStyle = '#b98d5c'; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 520; i++) {
          var y = rnd() * h, dark = rnd() < 0.6; c.strokeStyle = dark ? 'rgba(96,58,24,' + (0.05 + rnd() * 0.13) + ')' : 'rgba(255,226,180,' + (0.04 + rnd() * 0.1) + ')';
          c.lineWidth = 0.6 + rnd() * 2.2; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + rnd() * 14 - 7, w * 0.7, y + rnd() * 14 - 7, w, y + rnd() * 8 - 4); c.stroke();
        }
        [128, 256, 384].forEach(function (y) { c.fillStyle = 'rgba(52,30,10,.55)'; c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(255,232,196,.3)'; c.fillRect(0, y + 2, w, 1.5); });
      }), true),
      grain: tex(canvas(256, 256, function (c, w, h) { // moulded plastic and paint
        c.fillStyle = '#909090'; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 8000; i++) { var g = rnd() * 255 | 0; c.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',.2)'; c.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); }
      }), false, 2, 2),
      blob: tex(canvas(256, 256, function (c, w, h) {
        c.filter = 'blur(18px)'; c.fillStyle = '#000'; c.fillRect(52, 52, w - 104, h - 104);
        if (c.getImageData(30, 128, 1, 1).data[3] === 0) { // canvas filters missing: fall back to a radial falloff
          c.clearRect(0, 0, w, h); var g = c.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, 126); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        }
      }), true)
    };
    if (first) {
      out.dialFace = tex(canvas(512, 512, function (c, w, h) { // the ring of functions around the multimeter knob
        c.fillStyle = '#23292d'; c.fillRect(0, 0, w, h);
        [['OFF', -60], ['V~', 0], ['V\u2393', 60], ['\u03a9', 120], ['A~', 240]].forEach(function (f) {
          var a = f[1] * RAD, on = f[0] === 'V~'; words(c, f[0], 256 + 206 * Math.sin(a), 256 - 206 * Math.cos(a), 54, on ? '#ffd25a' : '#e6eaec');
          c.strokeStyle = on ? '#ffd25a' : '#aab2b7'; c.lineWidth = 7; c.beginPath(); c.moveTo(256 + 150 * Math.sin(a), 256 - 150 * Math.cos(a)); c.lineTo(256 + 170 * Math.sin(a), 256 - 170 * Math.cos(a)); c.stroke();
        });
      }), true);
      out.supplyFace = tex(canvas(512, 256, function (c, w, h) {
        c.fillStyle = '#eceeed'; c.fillRect(0, 0, w, h); c.strokeStyle = '#31404a'; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28);
        words(c, 'TRAINING SUPPLY', w / 2, 74, 48, '#1b2429'); words(c, 'Isolated. Simulated.', w / 2, 136, 40, '#1b2429', 'center', 600); words(c, 'AC  ~', w / 2, 198, 50, '#8c1c16');
      }), true);
      out.scopeFace = tex(canvas(256, 512, function (c, w, h) {
        c.fillStyle = '#d3d8da'; c.fillRect(0, 0, w, h);
        words(c, 'CRO', w / 2, 38, 44, '#1b2429'); words(c, 'V/div', w / 2, 92, 36, '#1b2429'); words(c, 'ms/div', w / 2, 296, 36, '#1b2429');
      }), true);
    } else {
      out.sourceFace = tex(canvas(512, 256, function (c, w, h) {
        c.fillStyle = '#eceeed'; c.fillRect(0, 0, w, h); c.strokeStyle = '#31404a'; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28);
        words(c, 'AC', w / 2 - 84, 134, 128, '#1b2429'); c.strokeStyle = '#8c1c16'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath();
        for (var i = 0; i <= 40; i++) c.lineTo(w / 2 + 26 + i * 3.6, 130 - 44 * Math.sin(i / 40 * TAU)); c.stroke();
      }), true);
      out.plates = tex(canvas(8, 256, function (c, w, h) { // laminations
        for (var i = 0; i < 16; i++) { var g = 165 + rnd() * 55 | 0; c.fillStyle = 'rgb(' + g + ',' + (g + 2) + ',' + (g + 5) + ')'; c.fillRect(0, i * 16, w, 16); c.fillStyle = '#2a2d30'; c.fillRect(0, i * 16, w, 3); }
      }), true);
      ['+', '\u2212'].forEach(function (t, i) {
        out[i ? 'minus' : 'plus'] = tex(canvas(128, 128, function (c) {
          c.fillStyle = i ? '#1f4b9c' : '#a3202f'; c.beginPath(); c.arc(64, 64, 58, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke(); words(c, t, 64, 66, 96, '#fff');
        }), true);
      });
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
      css: 'bn-dark bn-sjg',
      back: 'radial-gradient(115% 105% at 50% 46%,transparent 48%,rgba(0,20,22,.82) 100%),radial-gradient(48% 15% at 50% 82%,rgba(118,190,184,.34) 0,rgba(60,140,138,.16) 52%,transparent 100%),radial-gradient(34% 30% at 88% 30%,rgba(213,182,118,.13) 0,transparent 100%),radial-gradient(56% 58% at 50% 40%,rgba(38,142,142,.72) 0,rgba(8,104,107,.5) 42%,transparent 100%),linear-gradient(#002e31 0,#004c50 46%,#004549 62%,#002a2d 72%,#003f42 86%,#00292c 100%)',
      env: 0.62, exposure: 1.05, key: ['#fff5e6', 2.6, [-5.5, 7.5, 5.5]], fill: ['#d3e6e4', 0.5, [5, 2, 9]], rim: ['#d5b676', 1.6, [6, 3.4, -8]], floor: 0.6, blob: 0.95, field: '#4fd6d0'
    },
    2: { // Light Studio
      css: 'bn-light', back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      env: 0.72, exposure: 1.02, key: ['#fff3e4', 2.3, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.8, [6, 2, 8]], rim: ['#e2ebf7', 1, [5, 5, -8]], floor: 0.26, blob: 0.6, field: '#00788a'
    },
    3: { // Graphite and Copper
      css: 'bn-dark', back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      env: 0.6, exposure: 1.05, key: ['#fff3e4', 2.4, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.5, [6, 2, 8]], rim: ['#e2ebf7', 1.9, [5, 5, -8]], floor: 0.5, blob: 0.92, field: '#35d6dc'
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : 3; }

  /* ---------- fixed places. AC-02 follows the R5 bench: x along the conductors, z towards the viewer ---------- */
  var WIRE_Y = 1.1, NEAR = -0.5, FAR = -1.25, WIRE_R = 0.055, BLOCK_X = 0.95, SCREW_Y = WIRE_Y + 0.15;
  var JAW = 0.64, JAW_R = 0.085, SWING = 28; // jaw ring centre line, its half thickness, and the turn that lets the display face the viewer
  var SPOT = { both: [-0.95, WIRE_Y, (NEAR + FAR) / 2], one: [-0.125, WIRE_Y, NEAR], across: [BLOCK_X, SCREW_Y, (NEAR + FAR) / 2] };
  var METERS = [['multi', 'Multimeter'], ['clamp', 'Clamp meter'], ['cro', 'CRO']];
  var PLACES = [['both', 'Both conductors', 'Both wires'], ['one', 'One conductor', 'One wire'], ['across', 'Terminals', 'Terminals']];
  // AC-03 parts. In every part, positive current goes in at the left post and out at the right post.
  var PART = { R: [-1.9, 0.75], L: [0, -1.5], C: [1.95, 0.75] }, COIL_Y = 0.78, COIL_R = 0.5, COIL_HALF = 1.0;
  var POSTS = { R: [[-2.75, 0.42, 1.33], [-1.05, 0.42, 1.33]], L: [[-1.3, 0.42, -0.86], [1.3, 0.42, -0.86]], C: [[1.4, 0.42, 1.5], [2.5, 0.42, 1.5]] }, SOURCE = [[-0.26, 0.86, 0.12], [0.26, 0.86, 0.12]];

  window.createBench = function (host, id) {
    // Null tells the lab to use its own labelled Canvas view.
    if (!T || !host || (id !== 'ac-02' && id !== 'ac-03')) return null;
    var first = id === 'ac-02', lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* ---------- stage and overlay ---------- */
    var FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif', css = document.createElement('style');
    css.textContent = '.bn-stage{position:absolute;inset:0;overflow:hidden}.bn-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}' +
      '.bn-stage div{box-sizing:border-box}.bn-chip,.bn-tag,.bn-panel{position:absolute;left:0;top:0;font:600 13px/1.25 ' + FONT + '}' +
      '.bn-chip{height:44px;border-radius:7px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-weight:700;padding:0 3px;white-space:nowrap}.bn-chip small{font:600 12.5px/1.2 ' + FONT + '}' +
      '.bn-tag{white-space:nowrap;padding:3px 8px;border-radius:5px;font-size:12px;will-change:transform}' +
      '.bn-side{padding:12px 13px;border-radius:0;display:flex;flex-direction:column;overflow:hidden}.bn-side .bn-name{font-size:16px;font-weight:700}.bn-lcd{margin:8px 0 10px;height:52px;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:700;white-space:nowrap;background:#c9d3d0;color:#14232b;box-shadow:inset 0 0 0 1.5px #33464f}.bn-lcd.bn-on{background:#d5f4c4}' +
      '.bn-side p{margin:0;height:25px;display:flex;align-items:center;gap:8px;font-size:13.5px}.bn-side p i{flex:none;width:18px;height:18px;border-radius:9px;font:700 13px/18px ' + FONT + ';text-align:center;color:transparent;box-shadow:inset 0 0 0 1.6px currentColor}.bn-side p i.bn-yes{background:#1c6b3a;color:#fff}.bn-side p i:not(.bn-yes){box-shadow:inset 0 0 0 1.6px #8b979e}' +
      '.bn-side small{margin-top:9px;font:600 12px/1.3 ' + FONT + ';opacity:.85}.bn-next{font-size:14px;font-weight:700;height:36px}.bn-tip{font-size:13px;font-weight:700;margin-top:6px}' +
      '.bn-strip{height:56px;padding:5px 9px}.bn-strip .bn-row{display:flex;justify-content:space-between;align-items:baseline;white-space:nowrap}.bn-strip .bn-read{font-size:16.5px;font-weight:700}.bn-strip .bn-tip{margin-top:3px;text-align:center;white-space:nowrap}' +
      '.bn-wave{padding:4px 9px}.bn-wave .bn-row{display:flex;gap:10px;height:18px;font-size:13px;font-weight:700;white-space:nowrap}.bn-wave .bn-row :last-child{margin-left:auto}.bn-wave svg{position:absolute;left:0;bottom:0}.bn-wave text{font:700 12px ' + FONT + ';fill:currentColor;text-anchor:middle}' +
      '.bn-stage{--volt:#c9b0ff;--amp:#ffa66b;--good:#93e2b4;--warn:#ffc27a;--hot:#8a4718;--line:#d99a6c;color:#f1e9e2}.bn-light{--volt:#5a3a9c;--amp:#a94b12;--good:#1c6b3a;--warn:#8a4b00;--hot:#a5490f;--line:#3a444c;color:#1b2126}.bn-sjg{--line:#d5b676;--hot:#00696e;color:#f5f4f0}' +
      '.bn-dark :is(.bn-chip,.bn-tag,.bn-panel){background:rgba(14,18,22,.92);box-shadow:inset 0 0 0 1px rgba(214,140,88,.5)}.bn-light :is(.bn-chip,.bn-tag,.bn-panel){background:rgba(255,255,255,.95);box-shadow:inset 0 0 0 1px rgba(30,40,48,.34)}.bn-sjg :is(.bn-chip,.bn-tag,.bn-panel){background:rgba(28,28,28,.93);box-shadow:inset 0 0 0 1px rgba(213,182,118,.62)}' +
      '.bn-stage .bn-chip.bn-hot{background:var(--hot);color:#fff;box-shadow:inset 0 0 0 2px var(--line)}.bn-stage .bn-chip.bn-hot.bn-bad{background:#7a4300;box-shadow:inset 0 0 0 2px #ffbe50}.bn-good{color:var(--good)}.bn-warn{color:var(--warn)}' +
      '.bn-lines{position:absolute;inset:0;width:100%;height:100%;overflow:visible;color:var(--line)}';
    var stage = document.createElement('div'), el = renderer.domElement, NS = 'http://www.w3.org/2000/svg'; stage.className = 'bn-stage';
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', first ? 'Interactive 3D instrument bench with a multimeter, a clamp meter and a CRO' : 'Interactive 3D bench with a resistor, an inductor and a capacitor around one AC supply');
    function node(tag, name, parent, text) { var o = document.createElement(tag); if (name) o.className = name; if (text) o.textContent = text; parent.appendChild(o); return o; }
    function shape(tag, attrs, parent) { var o = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { o.setAttribute(k, attrs[k]); }); parent.appendChild(o); return o; }
    function put(o, text) { if (o.textContent !== text) o.textContent = text; }
    function mark(o, name, on) { o.classList.toggle(name, !!on); }
    host.appendChild(css); host.appendChild(stage); stage.appendChild(el);
    var layer = node('div', 'bn-layer', stage); layer.setAttribute('aria-hidden', 'true'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    var svg = shape('svg', { 'class': 'bn-lines' }, layer);

    /* ---------- renderer, camera, controls ---------- */
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 90), AXIS = new T.Vector3(0, 1, 0), HOME = new T.Vector3(first ? 0.4 : 0.2, first ? 0.57 : 0.68, 0.92).normalize();
    var controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.45;
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* ---------- materials ---------- */
    var tx = textures(first), all = [], made = [];
    function keep(m) { all.push(m); return m; }
    function mat(o) { o.vertexColors = o.vertexColors !== false; return keep(new T.MeshStandardMaterial(o)); }
    function basic(o) { o.toneMapped = false; return keep(new T.MeshBasicMaterial(o)); }
    var COPPER = { color: '#c9713f', metalness: 1, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.14 };
    var M = {
      wood: mat({ map: tx.wood, vertexColors: false, roughness: 0.62, metalness: 0 }),
      plastic: mat({ roughness: 0.48, metalness: 0.02, bumpMap: tx.grain, bumpScale: 0.25 }),
      paint: mat({ roughness: 0.42, metalness: 0.35, bumpMap: tx.grain, bumpScale: 0.2 }),
      metal: mat({ roughness: 0.28, metalness: 1 }),
      copper: keep(new T.MeshPhysicalMaterial(COPPER)),
      red: mat({ color: '#c0232b', vertexColors: false, roughness: 0.42, metalness: 0.02 }),
      black: mat({ color: '#24292d', vertexColors: false, roughness: 0.42, metalness: 0.02 }),
      dot: basic({ color: '#ffffff' }), dotEdge: basic({ color: '#3a1602', side: T.BackSide }),
      blob: basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false }), floor: keep(new T.ShadowMaterial({ opacity: 0.4, depthWrite: false }))
    };
    function add(group, list, material, cast) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : list, material); m.castShadow = cast !== false; m.receiveShadow = true; group.add(m); return m; }
    function group(name, parent) { var g = new T.Group(); g.name = name; (parent || scene).add(g); return g; }
    function face(parent, w, h, map, glow) { // a printed panel or a lit display, facing +z until the caller turns it
      var m = add(parent, new T.PlaneGeometry(w, h), glow ? basic({ map: map }) : mat({ map: map, vertexColors: false, roughness: 0.5 }), false); if (glow) m.receiveShadow = false; return m;
    }
    function bench(w, z0, z1) {
      var g = group('bench'), d = z1 - z0, z = (z0 + z1) / 2, top = new T.BoxGeometry(w, 0.13, d); top.translate(0, -0.065, z); add(g, top, M.wood).name = 'benchTop';
      add(g, [box(w + 0.1, 0.17, 0.08, 0.02, 0, -0.085, z1 + 0.04, '#9da4a9'), box(w + 0.1, 0.17, 0.08, 0.02, 0, -0.085, z0 - 0.04, '#9da4a9'), box(0.08, 0.17, d, 0.02, w / 2 + 0.04, -0.085, z, '#9da4a9'), box(0.08, 0.17, d, 0.02, -w / 2 - 0.04, -0.085, z, '#9da4a9')], M.metal);
      var feet = []; [-1, 1].forEach(function (x) { [z0 + 0.3, z1 - 0.3].forEach(function (q) { feet.push(rod('y', 0.14, 0.17, 0.16, x * (w / 2 - 0.3), -0.24, q, '#24292d')); }); }); add(g, feet, M.plastic);
      var blob = new T.Mesh(new T.PlaneGeometry(w * 1.42, d * 1.5), M.blob); blob.rotation.x = -Math.PI / 2; blob.position.set(0, -0.318, z); blob.renderOrder = -2; g.add(blob);
      var floor = new T.Mesh(new T.PlaneGeometry(40, 40), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.32; floor.receiveShadow = true; floor.renderOrder = -3; g.add(floor);
    }
    // White charge dots with a thin dark edge, so they read on every look.
    function dots(count, r) {
      var g = new T.SphereGeometry(r, 14, 10), e = new T.SphereGeometry(r * 1.24, 14, 10), a = new T.InstancedMesh(g, M.dot, count), b = new T.InstancedMesh(e, M.dotEdge, count), m = new T.Matrix4(), n = 0;
      [a, b].forEach(function (o) { o.frustumCulled = false; o.count = 0; scene.add(o); made.push(o); }); a.name = 'charge';
      return {
        clear: function () { n = 0; }, at: function (p) { if (n < count) { m.makeTranslation(p.x, p.y, p.z); a.setMatrixAt(n, m); b.setMatrixAt(n, m); n++; } },
        done: function () { a.count = b.count = n; a.visible = b.visible = n > 0; a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true; }, mesh: a
      };
    }
    // Boxes that only the tap test sees.
    var proxies = [], proxyMat = basic({ color: '#fff' });
    function target(parent, key, w, h, d, x, y, z) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), proxyMat); m.position.set(x, y, z); m.visible = false; m.name = 'tap-' + key; m.userData.key = key; parent.add(m); proxies.push(m); return m; }
    // Turn unit Y to a direction, for probes.
    function aim(dir) { return new T.Quaternion().setFromUnitVectors(AXIS, dir); }

    /* ---------- what each lesson supplies ---------- */
    var show = null, parts = null, chips = [], tags = [], moving = false;

    /* ================= LESSON-AC-02 ================= */
    function instruments() {
      bench(5.7, -1.72, 2.3);
      var lcds = {}, kit = {}, clampMeter, charge = dots(24, 0.075), IN_USE = ['#d5f4c4', '#14232b'];

      /* training supply, with a rocker, a lamp and two output glands */
      var g = group('supply'), x = -2.18;
      add(g, [box(0.78, 1.42, 1.2, 0.07, x, 0.74, -0.875, '#5f7884'), box(0.84, 0.07, 1.26, 0.03, x, 0.05, -0.875, '#2c373d')], M.paint);
      add(g, [NEAR, FAR].map(function (z, i) { return rod('x', 0.12, 0.1, 0.12, x + 0.44, WIRE_Y, z, i ? '#24292d' : '#a81f27'); }), M.plastic);
      var vents = []; for (var i = 0; i < 5; i++) vents.push(box(0.012, 0.035, 0.62, 0.005, x + 0.392, 0.28 + i * 0.09, -0.875, '#1e272c')); add(g, vents, M.plastic, false);
      var label = face(g, 0.66, 0.33, tx.supplyFace); label.position.set(x, 1.13, -0.271);
      add(g, box(0.34, 0.42, 0.04, 0.02, x, 0.62, -0.268, '#1f262a'), M.plastic);
      var rocker = group('rocker', g); rocker.position.set(x, 0.62, -0.245); add(rocker, [box(0.2, 0.3, 0.07, 0.02, 0, 0, 0, '#d9dedf'), box(0.1, 0.035, 0.02, 0.005, 0, 0.09, 0.032, '#1c6b3a')], M.plastic);
      add(g, rod('y', 0.12, 0.12, 0.06, x, 1.47, -0.6, '#c3c9cc'), M.metal);
      var lampMat = mat({ color: '#6e2a26', vertexColors: false, roughness: 0.25, emissive: '#ff2a18', emissiveIntensity: 0 }), dome = new T.SphereGeometry(0.095, 24, 12, 0, TAU, 0, Math.PI / 2); dome.translate(x, 1.5, -0.6); add(g, dome, lampMat, false).name = 'lamp';
      target(g, 'supply', 0.84, 1.6, 1.26, x, 0.8, -0.875);

      /* two insulated conductors, bared where they pass through the terminal block */
      g = group('conductors');
      [[NEAR, M.red], [FAR, M.black]].forEach(function (w, n) {
        add(g, [rod('x', WIRE_R, WIRE_R, BLOCK_X - 0.24 + 1.76, (BLOCK_X - 0.24 - 1.76) / 2, WIRE_Y, w[0]), rod('x', WIRE_R, WIRE_R, 0.46, BLOCK_X + 0.47, WIRE_Y, w[0])], w[1]).name = n ? 'returnWire' : 'supplyWire';
        add(g, rod('x', 0.032, 0.032, 0.6, BLOCK_X, WIRE_Y, w[0], '#ffffff'), M.copper);
        add(g, [box(0.24, 0.2, 0.26, 0.03, BLOCK_X, WIRE_Y, w[0], '#d9b65a'), rod('y', 0.085, 0.085, 0.06, BLOCK_X, WIRE_Y + 0.12, w[0], '#e8cf86'), box(0.13, 0.012, 0.022, 0.003, BLOCK_X, SCREW_Y, w[0], '#5d4a12')], M.metal).name = n ? 'terminalFar' : 'terminalNear';
      });
      add(g, [box(0.36, 0.98, 1.24, 0.05, BLOCK_X, 0.49, -0.875, '#e9ece8'), box(0.42, 0.26, 0.06, 0.02, BLOCK_X, 1.05, -0.875, '#e9ece8'), box(0.62, 0.07, 1.34, 0.03, BLOCK_X, 0.04, -0.875, '#c9cec9')], M.plastic).name = 'terminalBlock';

      /* load: a wound ceramic resistor across the two conductors */
      g = group('load'); var LX = 2.16, hot = mat({ roughness: 0.55, metalness: 0.5, emissive: '#ff4a10', emissiveIntensity: 0 });
      add(g, [box(0.84, 0.09, 1.3, 0.03, LX, 0.05, -0.875, '#39444a'), box(0.06, 1.0, 1.3, 0.02, LX + 0.39, 0.58, -0.875, '#7c8a92')], M.paint);
      add(g, [NEAR, FAR].map(function (z) { return box(0.16, 1.12, 0.1, 0.02, 1.68, 0.6, z, '#e4e7e2'); }), M.plastic);
      add(g, [NEAR, FAR].reduce(function (list, z) { return list.concat(box(0.2, 0.18, 0.18, 0.03, 1.68, WIRE_Y, z, '#d9b65a'), rod('x', 0.035, 0.035, 0.4, 1.94, WIRE_Y, z, '#c9b27a'), rod('z', 0.2, 0.2, 0.09, LX, WIRE_Y, z, '#c3c9cc')); }, []), M.metal);
      add(g, rod('z', 0.15, 0.15, 0.75, LX, WIRE_Y, -0.875, '#d8c9ac'), M.plastic);
      var turns = []; for (i = 0; i <= 16 * 14; i++) { var a = i / 16 * TAU; turns.push(new T.Vector3(LX + 0.165 * Math.cos(a), WIRE_Y + 0.165 * Math.sin(a), NEAR - 0.06 - 0.63 * i / (16 * 14))); }
      add(g, tint(tube(turns, 0.018, 6), '#8f7f70'), hot).name = 'element';
      var bars = []; for (i = 0; i < 6; i++) bars.push(rod('z', 0.014, 0.014, 1.26, LX - 0.3 + i * 0.13, WIRE_Y + 0.3, -0.875, '#c3c9cc', 10)); [NEAR + 0.24, FAR - 0.24].forEach(function (z) { bars.push(rod('x', 0.02, 0.02, 0.8, LX, WIRE_Y + 0.3, z, '#c3c9cc', 10), rod('y', 0.02, 0.02, 1.3, LX - 0.36, 0.74, z, '#c3c9cc', 10)); }); add(g, bars, M.metal);

      function screen(w, h) { var c = canvas(w, h), t = tex(c, true); return { c: c, g: c.getContext('2d'), t: t, w: w, h: h, key: '' }; }
      // Big digits, with the unit beside them. Only a live reading is lit.
      function digits(o, value, unit) {
        var key = value + '|' + unit; if (o.key === key) return false; o.key = key; var c = o.g, on = value !== '';
        c.fillStyle = on ? IN_USE[0] : '#7f8f88'; c.fillRect(0, 0, o.w, o.h);
        if (on) { words(c, value, o.w * 0.72, o.h * 0.54, o.h * 0.66, IN_USE[1], 'right'); words(c, unit, o.w * 0.75, o.h * 0.62, o.h * 0.34, IN_USE[1], 'left'); }
        o.t.needsUpdate = true; return true;
      }
      function sticker(parent, x, y, z) { var m = add(parent, rod('y', 0.05, 0.05, 0.012, 0, 0, 0, '#2faa5c'), M.plastic, false); m.position.set(x, y, z); m.name = 'checked'; return m; }

      /* multimeter, leaning on its stand */
      g = group('multimeter'); g.position.set(-2.0, 0.17, 1.42); g.rotation.x = 13 * RAD;
      add(g, [box(0.98, 0.22, 1.42, 0.09, 0, 0, 0, '#e5a823'), box(0.84, 0.05, 1.28, 0.04, 0, 0.1, 0, '#23292d')], M.plastic);
      add(g, box(0.5, 0.03, 0.34, 0.01, 0, -0.15, -0.5, '#23292d'), M.plastic);
      lcds.multi = screen(384, 144); var f = face(g, 0.7, 0.27, lcds.multi.t, true); f.rotation.x = -Math.PI / 2; f.position.set(0, 0.128, -0.43); f.name = 'multiDisplay';
      f = face(g, 0.72, 0.72, tx.dialFace); f.rotation.x = -Math.PI / 2; f.position.set(0, 0.127, 0.09);
      var dial = group('multiDial', g); dial.position.set(0, 0.15, 0.09); add(dial, [rod('y', 0.19, 0.17, 0.07, 0, 0, 0, '#3b454b'), box(0.045, 0.03, 0.3, 0.01, 0, 0.045, -0.01, '#e9edef')], M.plastic);
      var jackM = [[0.2, '#c0232b'], [-0.02, '#15191c']].map(function (j) { add(g, rod('y', 0.062, 0.062, 0.07, j[0], 0.13, 0.555, j[1]), M.plastic); return new T.Vector3(j[0], 0.17, 0.555); });
      var okM = sticker(g, -0.32, 0.13, 0.55); target(g, 'multi', 1.02, 0.4, 1.46, 0, 0.05, 0); kit.multi = { group: g, jacks: jackM, ok: okM };

      /* CRO, facing the viewer */
      g = group('cro'); g.position.set(1.86, 0.62, 1.12);
      add(g, [box(1.62, 1.12, 0.86, 0.07, 0, 0, 0, '#8b9aa2'), box(1.54, 1.04, 0.05, 0.03, 0, 0, 0.425, '#d3d8da'), box(1.02, 0.86, 0.05, 0.03, -0.22, 0.03, 0.436, '#1b2226'), box(0.8, 0.05, 0.06, 0.02, 0, 0.62, 0, '#23292d'), box(0.05, 0.09, 0.06, 0.02, -0.4, 0.58, 0, '#23292d'), box(0.05, 0.09, 0.06, 0.02, 0.4, 0.58, 0, '#23292d')], M.paint);
      var feet = []; [-0.65, 0.65].forEach(function (q) { [-0.3, 0.3].forEach(function (z) { feet.push(rod('y', 0.07, 0.07, 0.07, q, -0.585, z, '#23292d')); }); }); add(g, feet, M.plastic);
      lcds.cro = screen(500, 400); f = face(g, 0.95, 0.76, lcds.cro.t, true); f.position.set(-0.22, 0.03, 0.4635); f.name = 'croScreen';
      f = face(g, 0.4, 0.8, tx.scopeFace); f.position.set(0.53, 0.03, 0.4515);
      var knobs = [0.2, -0.13].map(function (y) { var k = group('knob', g); k.position.set(0.53, y - 0.03, 0.47); add(k, [rod('z', 0.115, 0.1, 0.09, 0, 0, 0.02, '#2c373d'), box(0.026, 0.09, 0.02, 0.005, 0, 0.05, 0.068, '#ffffff')], M.plastic); return k; });
      var beam = add(g, new T.SphereGeometry(0.024, 14, 10), basic({ color: '#ffffff' }), false); beam.name = 'beam';
      var jackC = [0.17, -0.12].map(function (z) { add(g, rod('x', 0.06, 0.06, 0.09, -0.83, -0.2, z, '#c3c9cc'), M.metal); return new T.Vector3(-0.88, -0.2, z); });
      var okC = sticker(g, 0.55, 0.565, 0.3); target(g, 'cro', 1.66, 1.2, 0.95, 0, 0, 0); kit.cro = { group: g, jacks: jackC, ok: okC };

      /* clamp meter. In its own frame the jaw ring lies in the YZ plane, the handle runs along +Z and the display faces +X */
      g = clampMeter = group('clampMeter'); var warnJaw = mat({ color: '#d9531f', vertexColors: false, roughness: 0.42 });
      var jaws = [1, -1].map(function (way) {
        var hinge = group(way > 0 ? 'jawUpper' : 'jawLower', g); hinge.position.set(0, 0, JAW);
        var arc = new T.TorusGeometry(JAW, JAW_R, 14, 40, Math.PI); arc.rotateY(Math.PI / 2); if (way < 0) arc.scale(1, -1, 1); if (way < 0) flip(arc); arc.translate(0, 0, -JAW);
        add(hinge, arc, warnJaw).name = 'jaw'; add(hinge, box(0.19, 0.045, 0.19, 0.015, 0, way * 0.024, -2 * JAW, '#c3c9cc'), M.metal); return hinge;
      });
      function flip(q) { var ix = q.index.array; for (var n = 0; n < ix.length; n += 3) { var k = ix[n]; ix[n] = ix[n + 1]; ix[n + 1] = k; } }
      add(g, [box(0.24, 0.44, 0.98, 0.08, 0, 0, 1.2, '#39464e'), box(0.2, 0.6, 0.2, 0.06, 0, 0, 0.76, '#d9531f'), box(0.27, 0.36, 0.3, 0.06, 0, 0, 1.5, '#23292d')], M.plastic);
      lcds.clamp = screen(384, 176); f = face(g, 0.54, 0.25, lcds.clamp.t, true); f.rotation.y = Math.PI / 2; f.position.set(0.123, 0.03, 1.06); f.name = 'clampDisplay';
      var okK = sticker(g, 0.137, 0, 1.5); okK.rotation.z = -Math.PI / 2; target(g, 'clamp', 0.3, 0.6, 1.1, 0, 0, 1.2);
      kit.clamp = { group: g, ok: okK };

      /* clamp poses */
      var yaw = new T.Quaternion().setFromAxisAngle(AXIS, -SWING * RAD), back = new T.Vector3(0, 0, 1).applyQuaternion(yaw);
      var flat = new T.Quaternion().setFromAxisAngle(AXIS, -50 * RAD).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI / 2));
      var POSE = {
        park: { p: new T.Vector3(-0.04, 0.14, 0.92), q: flat, out: new T.Vector3(0, 0.5, 0), around: false },
        both: { p: vec(SPOT.both), q: yaw, out: back.clone().multiplyScalar(1.4), around: true },
        one: { p: new T.Vector3(SPOT.one[0], WIRE_Y, NEAR + 0.3), q: yaw, out: back.clone().multiplyScalar(1.4), around: true }, // far conductor stays outside the ring
        across: { p: new T.Vector3(0.7, WIRE_Y + 0.2, 0.62), q: yaw, out: back.clone().multiplyScalar(0.3), around: false } // held near the terminals, around nothing
      };
      var hold = { at: '', t: 1, dock: 1, jaw: 0, from: new T.Vector3(), turn: new T.Quaternion() }, tmp = new T.Vector3();
      function away(o) { return tmp.copy(o.p).add(o.out); }
      // Open, back off the conductor, travel, slide on, close. A closed jaw never passes through a conductor.
      function stepClamp(goal, dt, jump) {
        var o = POSE[hold.at];
        if (jump || !o) { hold.at = goal; hold.t = hold.dock = 1; hold.jaw = 0; o = POSE[goal]; clampMeter.position.copy(o.p); clampMeter.quaternion.copy(o.q); }
        else if (hold.at !== goal) {
          if (hold.t >= 1 && o.around && hold.dock > 0 && hold.jaw < 1) hold.jaw = Math.min(1, hold.jaw + dt / 0.16);
          else if (hold.t >= 1 && hold.dock > 0) hold.dock = Math.max(0, hold.dock - dt / 0.32);
          else { hold.from.copy(clampMeter.position); hold.turn.copy(clampMeter.quaternion); hold.at = goal; hold.t = hold.dock = 0; o = POSE[goal]; }
        } else if (hold.t < 1) { hold.t = Math.min(1, hold.t + dt / 0.5); hold.jaw = o.around && hold.t > 0.6 ? Math.min(1, hold.jaw + dt / 0.16) : Math.max(0, hold.jaw - dt / 0.16); }
        else if (hold.dock < 1) { if (o.around && hold.jaw < 1) hold.jaw = Math.min(1, hold.jaw + dt / 0.16); else hold.dock = Math.min(1, hold.dock + dt / 0.36); }
        else if (hold.jaw > 0) hold.jaw = Math.max(0, hold.jaw - dt / 0.16);
        if (!jump) {
          if (hold.t < 1) { var k = smooth(hold.t); clampMeter.position.copy(hold.from).lerp(away(o), k); clampMeter.position.y += 0.55 * Math.sin(Math.PI * k); clampMeter.quaternion.copy(hold.turn).slerp(o.q, k); }
          else { clampMeter.position.copy(away(o)).lerp(o.p, smooth(hold.dock)); clampMeter.quaternion.copy(o.q); }
        }
        jaws[0].rotation.x = smooth(hold.jaw) * 20 * RAD; jaws[1].rotation.x = -smooth(hold.jaw) * 20 * RAD;
        return hold.at === goal && hold.t >= 1 && hold.dock >= 1 && hold.jaw <= 0;
      }

      /* probes: shrouded tip, finger guard and grip. The group's origin is the very tip and the grip runs along +Y */
      var LEAN = [new T.Vector3(0.3, 0.72, 0.5).normalize(), new T.Vector3(-0.1, 0.72, 0.42).normalize()];
      function probe(red) {
        var q = group(red ? 'probeRed' : 'probeBlack'), c = red ? '#c0232b' : '#24292d';
        add(q, rod('y', 0.004, 0.018, 0.1, 0, 0.05, 0, '#e8cf86', 12), M.metal);
        add(q, [rod('y', 0.034, 0.042, 0.2, 0, 0.19, 0, c), rod('y', 0.105, 0.105, 0.035, 0, 0.305, 0, c), rod('y', 0.058, 0.066, 0.44, 0, 0.54, 0, c), rod('y', 0.05, 0.026, 0.14, 0, 0.83, 0, '#15191c')].concat([0.44, 0.52, 0.6].map(function (y) { return rod('y', 0.07, 0.07, 0.02, 0, y, 0, '#15191c'); })), M.plastic);
        return q;
      }
      ['multi', 'cro'].forEach(function (key) {
        var o = kit[key]; o.at = ''; o.t = 1; o.group.updateMatrixWorld(true);
        o.probes = [true, false].map(function (red, n) {
          var c = new Cable(0.032), q = probe(red), cable = add(scene, c.geometry, red ? M.red : M.black); cable.frustumCulled = false; cable.name = key + 'Lead' + n;
          return { group: q, cable: c, jack: o.group.localToWorld(o.jacks[n].clone()), from: new T.Vector3(), turn: new T.Quaternion(), p: new T.Vector3(), q: new T.Quaternion() };
        });
      });
      function probeGoal(key, place, n, out) {
        if (place === 'park') { out.p.set(key === 'multi' ? -1.55 : 1.35, 0.11, 0.42 - n * 0.24); out.q.copy(aim(new T.Vector3(key === 'multi' ? -1 : 1, 0, 0))); return; }
        if (place === 'across') out.p.set(BLOCK_X, SCREW_Y + 0.004, n ? FAR : NEAR); // screw heads
        else if (place === 'both') out.p.set(SPOT.both[0], WIRE_Y + WIRE_R, n ? FAR : NEAR); // on the insulation of each conductor
        else out.p.set(SPOT.one[0] + (n ? 0.24 : -0.24), WIRE_Y + WIRE_R, NEAR); // both on the same conductor
        out.q.copy(aim(LEAN[key === 'cro' ? 1 : 0]));
      }
      var A = new T.Vector3(), B = new T.Vector3(), E = new T.Vector3(), UP = new T.Vector3();
      function stepProbes(key, place, dt, jump) {
        var o = kit[key], fresh = o.at !== place;
        if (fresh) { o.at = place; o.t = jump ? 1 : 0; o.probes.forEach(function (p, n) { p.from.copy(p.group.position); p.turn.copy(p.group.quaternion); probeGoal(key, place, n, p); }); }
        else if (o.t >= 1) return true;
        else o.t = jump ? 1 : Math.min(1, o.t + dt / 0.65);
        o.probes.forEach(function (p, n) {
          var k = smooth(o.t);
          p.group.position.copy(p.from).lerp(p.p, k); p.group.position.y += o.t < 1 ? 0.5 * Math.sin(Math.PI * k) : 0; p.group.quaternion.copy(p.turn).slerp(p.q, k); p.group.updateMatrixWorld(true);
          UP.set(0, 1, 0).applyQuaternion(p.group.quaternion); E.copy(p.group.position).addScaledVector(UP, 0.9);
          var reach = E.distanceTo(p.jack), loose = clamp(reach * 0.36, 0.25, 0.95); B.copy(E).addScaledVector(UP, loose * 0.75);
          if (key === 'multi') A.copy(p.jack).add(tmp.set(0.12 + 0.3 * loose, 0.55 * loose + 0.12, 0.3 * loose)); else A.copy(p.jack).add(tmp.set(-0.9 * loose, 0.1 * loose - n * 0.08, 0));
          p.cable.set(p.jack, A, B, E);
        });
        return o.t >= 1;
      }

      /* the CRO picture. The bench signal is always the AC one, so this reads the signal itself and not the 2D tab's DC or counting settings */
      function wave(s, d, div) { return clamp(s.vpp / d.vdiv / 2 * Math.sin(div * d.tdiv / d.period * TAU), -4, 4); }
      function trace(s, d, on) {
        var o = lcds.cro, key = on ? [s.vpp, d.vdiv, d.tdiv, d.period].join('|') : 'off'; if (o.key === key) return false; o.key = key; var c = o.g, i;
        c.fillStyle = on ? '#0b3335' : '#0a2426'; c.fillRect(0, 0, 500, 400); c.lineWidth = 1.5;
        for (i = 0; i <= 10; i++) { c.strokeStyle = i === 5 ? 'rgba(200,240,234,.75)' : 'rgba(160,212,205,.34)'; c.beginPath(); c.moveTo(i * 50, 0); c.lineTo(i * 50, 400); c.stroke(); }
        for (i = 0; i <= 8; i++) { c.strokeStyle = i === 4 ? 'rgba(200,240,234,.75)' : 'rgba(160,212,205,.34)'; c.beginPath(); c.moveTo(0, i * 50); c.lineTo(500, i * 50); c.stroke(); }
        c.strokeStyle = on ? '#a8ffd0' : '#4f8a78'; c.lineWidth = on ? 8 : 4; c.lineJoin = 'round'; c.beginPath(); for (i = 0; i <= 250; i++) c.lineTo(i * 2, 200 - (on ? wave(s, d, i / 25) * 50 : 0)); c.stroke();
        if (on) { c.fillStyle = 'rgba(4,24,26,.85)'; c.fillRect(0, 360, 330, 40); words(c, d.vdiv + ' V/div   ' + d.tdiv + ' ms/div', 12, 381, 28, '#ffffff', 'left'); }
        o.t.needsUpdate = true; return true;
      }

      /* overlay: placement names above, instrument names below, reading panel beside or under */
      PLACES.forEach(function (p) { chips.push({ row: 0, key: p[0], full: p[1], short: p[2], spot: function () { return vec(SPOT[p[0]]); }, act: function (s) { return s.place === p[0] ? {} : { place: p[0], power: false }; } }); });
      METERS.forEach(function (p) {
        chips.push({ row: 1, key: p[0], full: p[1], short: p[1], act: function (s) { return s.meter === p[0] ? {} : { meter: p[0], checked: false, power: false }; },
          spot: function () { return kit[p[0]].group.localToWorld(p[0] === 'multi' ? new T.Vector3(0, 0.12, 0.5) : p[0] === 'cro' ? new T.Vector3(-0.22, -0.46, 0.46) : new T.Vector3(0.13, 0, 1.4)); } });
      });
      var side = node('div', 'bn-panel bn-side', layer), sName = node('div', 'bn-name', side), lcd = node('div', 'bn-lcd', side), rows = ['Checked', 'Suitable placement', 'Simulated supply on'].map(function (t) { var p = node('p', '', side), i = node('i', '', p, '\u2713'); node('span', '', p, t); return i; });
      node('small', '', side, 'Next safe step'); var next = node('div', 'bn-next', side), tip = node('div', 'bn-tip', side);
      var strip = node('div', 'bn-panel bn-strip', layer), row = node('div', 'bn-row', strip), tName = node('span', '', row), tRead = node('span', 'bn-read', row), tTip = node('div', 'bn-tip', strip);
      tags.push({ text: 'Supply off', main: true, at: function () { return new T.Vector3(-2.18, 1.66, -0.9); } }, { text: 'Load', main: true, at: function () { return new T.Vector3(2.16, 1.45, -0.875); } });

      function safeStep(s, d) { // the same steps, in the same order, as the lesson's own button
        if (!s.checked) return { checked: true, power: false };
        if (!d.fits) return { place: d.home, power: false };
        return { power: !d.on };
      }
      parts = {
        kit: kit, clamp: clampMeter, pose: POSE, hold: hold, charge: charge, beam: beam, lcds: lcds,
        size: function (W, H, small) {
          var w = small ? 0 : Math.round(clamp(W * 0.32, 200, 236)); side.style.display = small ? 'none' : ''; strip.style.display = small ? '' : 'none';
          side.style.width = w + 'px'; side.style.height = H + 'px'; side.style.transform = 'translate(' + (W - w) + 'px,0)'; strip.style.width = W + 'px'; strip.style.transform = 'translate(0,' + (H - 56) + 'px)';
          return { right: w, top: 52, bottom: small ? 108 : 52, rows: [4, H - (small ? 104 : 48)] };
        },
        act: safeStep, supply: function () { return new T.Vector3(-2.18, 0.8, -0.3); },
        hull: function () { return [[-2.9, -0.3, 2.38], [2.9, -0.3, 2.38], [-2.9, -0.3, -1.8], [2.9, -0.3, -1.8], [-2.55, 2, -1.45], [-2.55, 1.6, -0.3], [2.6, 1.45, -1.5], [1.2, 2.0, -0.6], [2.67, 1.28, 1.5]]; },
        target: new T.Vector3(0, 0.3, 0.2)
      };

      show = function (s, d, view, dt, jump) {
        var on = !!d.on, using = s.meter, still = true, clampAt = using === 'clamp' ? s.place : 'park';
        if (!stepClamp(clampAt, dt, jump)) still = false;
        ['multi', 'cro'].forEach(function (key) { if (!stepProbes(key, using === key ? s.place : 'park', dt, jump)) still = false; });
        moving = !still;
        // A display is lit only when the lesson says there is a reading and the instrument has arrived.
        var bits = on && still && using !== 'cro' ? /^(\S+)\s+(\S+)/.exec(d.reading) : null;
        digits(lcds.multi, bits && using === 'multi' ? bits[1] : '', bits && using === 'multi' ? bits[2] : ''); digits(lcds.clamp, bits && using === 'clamp' ? bits[1] : '', bits && using === 'clamp' ? bits[2] : '');
        var scope = on && still && using === 'cro'; trace(s, d, scope); beam.visible = scope;
        var div = s.phase / 360 * 10; if (scope) beam.position.set(-0.22 + (div / 10 - 0.5) * 0.95, 0.03 + wave(s, d, div) / 8 * 0.76, 0.468);
        knobs[0].rotation.z = -({ 50: 0, 100: 50, 200: 100 }[d.vdiv] || 0) * RAD; knobs[1].rotation.z = -({ 2: 0, 5: 50, 10: 100 }[d.tdiv] || 0) * RAD;
        dial.rotation.y = using === 'multi' && s.checked ? 0 : 60 * RAD; // set to volts as part of the check, before it touches anything
        Object.keys(kit).forEach(function (k) { kit[k].ok.visible = using === k && !!s.checked; });
        rocker.rotation.x = (on ? 11 : -11) * RAD; lampMat.emissiveIntensity = on ? 1.7 : 0; hot.emissiveIntensity = on ? 0.95 : 0;
        warnJaw.color.set(using === 'clamp' && !d.fits ? '#ffae1a' : '#d9531f');
        // Equal and opposite in the two conductors at every instant. That is why both together read zero.
        charge.clear(); if (on) [[NEAR, 1], [FAR, -1]].forEach(function (w) { for (var n = 0; n < 9; n++) charge.at(tmp.set(-1.55 + n * 0.375 - w[1] * 0.15 * Math.cos(s.phase * RAD), WIRE_Y, w[0])); }); charge.done();
        chips.forEach(function (c) { var hit = c.key === (c.row ? using : s.place); mark(c.el, 'bn-hot', hit); mark(c.el, 'bn-bad', hit && (c.row ? !d.right : !d.fits)); c.hot = hit; });
        var name = METERS.filter(function (m) { return m[0] === using; })[0][1], good = d.right && d.fits && !(using === 'clamp' && s.place === 'both');
        [sName, tName].forEach(function (o) { put(o, name); }); put(lcd, d.reading); put(tRead, d.reading); mark(lcd, 'bn-on', on); [s.checked, d.fits, on].forEach(function (v, i) { mark(rows[i], 'bn-yes', v); });
        put(next, d.next); [tip, tTip].forEach(function (o) { put(o, d.tip); mark(o, 'bn-good', good); mark(o, 'bn-warn', !good); });
        tags[0].text = on ? 'Supply on' : 'Supply off'; tags[1].text = 'Load ' + num(d.vrms / d.amps, 1) + ' \u03a9';
        return [on, using, s.place, s.checked, s.job, on ? s.phase : 0, d.reading, d.vdiv, d.tdiv];
      };
    }

    /* ================= LESSON-AC-03 ================= */
    function components() {
      bench(6.6, -2.42, 2.05);
      var L0 = vec([PART.L[0], COIL_Y, PART.L[1]]), g, i, charge = dots(90, 0.078), ends = {}, stubs = {};
      function post(list, x, z, red) { list.brass.push(rod('y', 0.05, 0.05, 0.2, x, 0.26, z, '#d9b65a')); list.caps.push(rod('y', 0.095, 0.085, 0.1, x, 0.33, z, red ? '#c0232b' : '#24292d')); }
      function base(key, w, d, x, z) {
        var o = group('part' + key), list = { brass: [], caps: [] }; add(o, box(w, 0.13, d, 0.05, x, 0.07, z, '#2f3a40'), M.plastic);
        POSTS[key].forEach(function (p, n) { post(list, p[0], p[2], !n); }); add(o, list.brass, M.metal); add(o, list.caps, M.plastic); return o;
      }
      function strap(o, pts) { add(o, tint(tube(pts.map(vec), 0.036, 8), '#ffffff'), M.copper); }

      /* one AC source with two sockets */
      g = group('source'); add(g, [box(1.12, 0.62, 0.86, 0.07, 0, 0.35, 0, '#5f7884'), box(1.18, 0.07, 0.92, 0.03, 0, 0.05, 0, '#2c373d')], M.paint);
      var f = face(g, 0.86, 0.43, tx.sourceFace); f.position.set(0, 0.36, 0.4345);
      add(g, SOURCE.map(function (p, n) { return rod('y', 0.11, 0.1, 0.12, p[0], 0.71, p[2], n ? '#24292d' : '#c0232b'); }), M.plastic);

      /* resistor: wound ceramic tube under a lift-off guard */
      g = base('R', 2.3, 1.5, PART.R[0], PART.R[1]); var RY = 0.62, hot = mat({ roughness: 0.55, metalness: 0.5, emissive: '#ff4a10', emissiveIntensity: 0 }), clay = mat({ roughness: 0.7, emissive: '#ff3a08', emissiveIntensity: 0 });
      add(g, rod('x', 0.23, 0.23, 1.5, PART.R[0], RY, PART.R[1], '#dccdaf'), clay);
      add(g, [-1, 1].reduce(function (l, w) { return l.concat(rod('x', 0.27, 0.27, 0.14, PART.R[0] + w * 0.78, RY, PART.R[1], '#c3c9cc'), box(0.07, 0.5, 0.2, 0.02, PART.R[0] + w * 0.88, 0.36, PART.R[1], '#aeb5b9')); }, []), M.metal);
      var turns = []; for (i = 0; i <= 14 * 18; i++) { var a = i / 14 * TAU; turns.push(new T.Vector3(PART.R[0] - 0.68 + 1.36 * i / (14 * 18), RY + 0.245 * Math.cos(a), PART.R[1] + 0.245 * Math.sin(a))); }
      add(g, tint(tube(turns, 0.021, 6), '#8f7f70'), hot).name = 'element';
      [0, 1].forEach(function (n) { var p = POSTS.R[n], x = PART.R[0] + (n ? 0.88 : -0.88); strap(g, [[p[0], 0.22, p[2]], [p[0] + (n ? 0.04 : -0.04), 0.3, p[2] - 0.2], [x, 0.36, PART.R[1] + 0.1]]); });
      var guard = group('guard', g), bars = []; for (i = 0; i < 5; i++) { a = (-60 + i * 30) * RAD; bars.push(rod('x', 0.013, 0.013, 1.72, PART.R[0], RY + 0.4 * Math.cos(a), PART.R[1] + 0.4 * Math.sin(a), '#c3c9cc', 10)); }
      [-0.8, 0, 0.8].forEach(function (x) { var hoop = new T.TorusGeometry(0.4, 0.016, 8, 30, Math.PI * 0.86); hoop.rotateZ(Math.PI * 0.07); hoop.rotateY(Math.PI / 2); hoop.translate(PART.R[0] + x, RY, PART.R[1]); bars.push(tint(hoop, '#c3c9cc')); }); add(guard, bars, M.metal);
      target(g, 'R', 2.3, 1.1, 1.5, PART.R[0], 0.5, PART.R[1]);

      /* inductor: laminated core, bobbin and a copper winding whose turns follow the inductance */
      g = base('L', 3.0, 1.5, PART.L[0], PART.L[1]); var core = group('core', g), iron = new T.BoxGeometry(2.7, 0.56, 0.56); iron.translate(L0.x, L0.y, L0.z);
      add(core, iron, mat({ map: tx.plates, vertexColors: false, color: '#aeb4ba', metalness: 0.8, roughness: 0.42 })).name = 'coreIron';
      add(g, [-1, 1].reduce(function (l, w) { return l.concat(flange(w)); }, []), M.plastic);
      function flange(w) { // open middle, so the core can slide out
        var x = L0.x + w * (COIL_HALF + 0.11), c = '#e4e7e2', out = [box(0.07, 0.17, 1.2, 0.02, x, L0.y + 0.44, L0.z, c), box(0.07, 0.2, 1.2, 0.02, x, L0.y - 0.42, L0.z, c), box(0.07, 0.8, 0.28, 0.02, x, L0.y, L0.z + 0.46, c), box(0.07, 0.8, 0.28, 0.02, x, L0.y, L0.z - 0.46, c), box(0.12, 0.3, 0.7, 0.02, x, 0.24, L0.z, c)];
        return out;
      }
      add(g, [[0.32, 0], [-0.32, 0], [0, 0.32], [0, -0.32]].map(function (p) { return box(2.12, p[0] ? 0.04 : 0.6, p[1] ? 0.04 : 0.6, 0.01, L0.x, L0.y + p[0], L0.z + p[1], '#d5d9d3'); }), M.plastic);
      var coils = {}, coilNow = 0;
      function coilPoints(n) { // a right-handed winding from left to right, starting and ending at the front
        var out = [], count = n * 20; for (var k = 0; k <= count; k++) { var b = (90 + k * 18) * RAD; out.push(new T.Vector3(L0.x - COIL_HALF + 2 * COIL_HALF * k / count, L0.y + COIL_R * Math.cos(b), L0.z + COIL_R * Math.sin(b))); } return out;
      }
      function useCoil(n) {
        if (coilNow === n) return; coilNow = n;
        if (!coils[n]) { var pts = coilPoints(n); coils[n] = { points: pts, mesh: add(g0, tint(tube(pts, 0.062, 9), '#ffffff'), M.copper) }; coils[n].mesh.name = 'coil' + n; }
        Object.keys(coils).forEach(function (k) { coils[k].mesh.visible = Number(k) === n; });
      }
      var g0 = g; stubs.L = [0, 1].map(function (n) { var p = POSTS.L[n], w = n ? 1 : -1, list = [[p[0], 0.24, p[2]], [p[0] - w * 0.12, 0.42, p[2] - 0.04], [L0.x + w * COIL_HALF, L0.y, L0.z + COIL_R]]; strap(g0, list); return list.map(vec); });
      target(g, 'L', 3.0, 1.4, 1.5, PART.L[0], 0.7, PART.L[1]);

      /* its magnetic field. Right-hand rule: positive current makes the field run left to right inside the core and back outside */
      var field = group('field'), fieldMat = basic({ color: '#35d6dc', transparent: true, opacity: 0.8, depthWrite: false }), heads = [], loops = [];
      [[0.3, [0, 90, -90]], [0.46, [0, 90, -90]]].forEach(function (s) {
        s[1].forEach(function (turn) {
          var k = s[0], pts = [], A = (0.55 + k * 0.42) * 2.5, C = (0.1 + k * 0.5) * 2.5, E = (0.02 + k * 0.42) * 2.5, ct = Math.cos(turn * RAD), st = Math.sin(turn * RAD);
          for (var b = 0; b < 360; b += 12) { var r = C + E * Math.sin(b * RAD); pts.push(new T.Vector3(L0.x + A * Math.cos(b * RAD), L0.y + r * ct, L0.z + r * st)); }
          loops.push(tube(pts, 0.017, 6, true)); var h = add(field, rod('x', 0.075, 0, 0.24, 0, 0, 0, '#ffffff', 14), fieldMat, false); h.position.set(L0.x, L0.y + (C + E) * ct, L0.z + (C + E) * st); heads.push(h);
        });
      });
      add(field, loops, fieldMat, false).receiveShadow = false;

      /* capacitor: an aluminium can over a foil roll. Can height follows the capacitance */
      g = base('C', 1.7, 1.9, PART.C[0], PART.C[1] + 0.12); var CX = PART.C[0], CZ = PART.C[1], can = group('can', g), roll = group('foilRoll', g), lid = group('lid', can);
      add(g, rod('y', 0.66, 0.64, 0.08, CX, 0.17, CZ, '#d5d9d3', 48), M.plastic);
      var shell = add(can, tint(new T.CylinderGeometry(0.58, 0.58, 1, 56, 1, true), '#a9bccd'), mat({ metalness: 0.85, roughness: 0.32, side: T.DoubleSide })); shell.position.set(CX, 0, CZ); shell.name = 'canWall';
      var sleeve = add(can, tint(new T.CylinderGeometry(0.588, 0.588, 1, 56, 1, true), '#2b5b8c'), M.plastic); sleeve.position.set(CX, 0, CZ);
      add(lid, [rod('y', 0.58, 0.54, 0.05, CX, 0.02, CZ, '#c3ccd2', 56), rod('y', 0.12, 0.1, 0.05, CX, 0.06, CZ, '#aeb5b9')], M.metal);
      add(roll, rod('y', 0.47, 0.47, 0.98, CX, 0.49, CZ, '#e3cf9e', 48), M.plastic);
      [0.49, 0.41, 0.33, 0.25, 0.17].forEach(function (r, n) { var q = new T.TorusGeometry(r - 0.02, 0.016, 8, 48); q.rotateX(Math.PI / 2); q.translate(CX, 0.985, CZ); add(roll, tint(q, n % 2 ? '#c9713f' : '#c3ccd2'), M.metal, false); });
      [0, 1].forEach(function (n) { var p = POSTS.C[n]; strap(g, [[p[0], 0.22, p[2]], [p[0] + (n ? -0.05 : 0.05), 0.24, p[2] - 0.2], [CX + (n ? 0.4 : -0.4), 0.2, CZ + 0.42]]); });
      var signs = ['plus', 'minus'].map(function (k) { var m = keep(new T.SpriteMaterial({ map: tx[k], transparent: true, depthTest: false, toneMapped: false })), o = new T.Sprite(m); o.scale.setScalar(0.4); o.renderOrder = 9; o.name = k; scene.add(o); return o; });
      var tapC = target(g, 'C', 1.5, 1, 1.5, CX, 0.5, CZ);

      /* one pair of leads. They move to the chosen part, so only one part is ever connected */
      var leads = [0, 1].map(function (n) {
        var c = new Cable(0.04), m = add(scene, c.geometry, n ? M.black : M.red), plug = group('plug' + n), home = group('homePlug' + n); m.frustumCulled = false; m.name = 'lead' + n;
        [plug, home].forEach(function (o) { add(o, [rod('y', 0.075, 0.06, 0.24, 0, 0.12, 0, n ? '#24292d' : '#c0232b'), rod('y', 0.08, 0.08, 0.03, 0, 0.05, 0, '#15191c')], M.plastic); }); home.position.set(SOURCE[n][0], 0.75, SOURCE[n][2]);
        return { cable: c, plug: plug, from: new T.Vector3(), to: new T.Vector3() };
      }), link = { at: '', t: 1 }, p0 = new T.Vector3(), p1 = new T.Vector3(), p2 = new T.Vector3(), p3 = new T.Vector3();
      function stepLeads(key, dt, jump) {
        if (link.at !== key) { link.at = key; link.t = jump ? 1 : 0; leads.forEach(function (l, n) { l.from.copy(l.plug.position); l.to.set(POSTS[key][n][0], 0.37, POSTS[key][n][2]); }); }
        else if (link.t >= 1) return true; else link.t = jump ? 1 : Math.min(1, link.t + dt / 0.7);
        var k = smooth(link.t);
        leads.forEach(function (l, n) {
          l.plug.position.copy(l.from).lerp(l.to, k); if (link.t < 1) l.plug.position.y += 0.9 * Math.sin(Math.PI * k);
          p0.set(SOURCE[n][0], 0.97, SOURCE[n][2]); p3.copy(l.plug.position); p3.y += 0.22; var far = clamp(p0.distanceTo(p3) * 0.42, 0.3, 1.1);
          p1.copy(p0); p1.y += far * 0.75; p2.copy(p3); p2.y += far * (n === (p3.x > 0 ? 1 : 0) ? 1.05 : 0.7); if (key !== 'L' && n === (p3.x > 0 ? 1 : 0)) { p1.z += 0.75; p2.z += 0.85; } // the lead to the far post goes round the front of the part
          l.cable.set(p0, p1, p2, p3);
        });
        return link.t >= 1;
      }
      // Charge shuttles along a path. Its shift is the build-up of the current, so it trails the current by a quarter cycle.
      function shuffle(points, gap, shift) {
        var len = 0, n = 1, total = 0, j, t, pos; for (j = 1; j < points.length; j++) total += points[j].distanceTo(points[j - 1]);
        var count = Math.max(1, Math.round(total / gap)); gap = total / count;
        for (var k = -1; k <= count; k++) {
          pos = (k + 0.5) * gap + shift; if (pos < 0 || pos > total) continue; // gone into the supply or the part
          while (n < points.length - 1 && len + points[n].distanceTo(points[n - 1]) < pos) { len += points[n].distanceTo(points[n - 1]); n++; }
          t = points[n].distanceTo(points[n - 1]); charge.at(p0.copy(points[n - 1]).lerp(points[n], t ? (pos - len) / t : 0));
        }
      }

      /* overlay: part names above, voltage and current below */
      [['R', 'Resistor'], ['L', 'Inductor'], ['C', 'Capacitor']].forEach(function (p) {
        chips.push({ row: 0, key: p[0], full: p[1], short: p[1], note: true, act: function (s) { return s.comp === p[0] ? {} : { comp: p[0] }; },
          spot: function () { return p[0] === 'R' ? new T.Vector3(PART.R[0], 1.02, PART.R[1]) : p[0] === 'L' ? new T.Vector3(L0.x, L0.y + 0.54, L0.z) : new T.Vector3(CX, ends.top || 1.6, CZ); } });
      });
      var panel = node('div', 'bn-panel bn-wave', layer), row = node('div', 'bn-row', panel), kV = node('span', '', row, 'V'), kI = node('span', '', row), kF = node('span', '', row), chart = shape('svg', {}, panel); kV.style.color = 'var(--volt)'; kI.style.color = 'var(--amp)';
      function line(attrs) { attrs.fill = attrs.fill || 'none'; return shape('path', attrs, chart); }
      var C = { grid: line({ stroke: 'currentColor', 'stroke-opacity': 0.28, 'stroke-width': 1 }), volt: line({ stroke: 'var(--volt)', 'stroke-width': 2.4 }), amp: line({ stroke: 'var(--amp)', 'stroke-width': 3, 'stroke-dasharray': '9 5', 'stroke-linecap': 'round' }), gap: line({ stroke: 'currentColor', 'stroke-width': 1.6 }), gapWord: shape('text', {}, chart), cursor: line({ stroke: 'currentColor', 'stroke-width': 1.4 }), v: shape('circle', { r: 4.5, fill: 'var(--volt)', stroke: '#fff', 'stroke-width': 1.3 }, chart), i: shape('circle', { r: 4.5, fill: 'var(--amp)', stroke: '#fff', 'stroke-width': 1.3 }, chart) }, plot = { w: 0, h: 0, key: '' };
      function pathOf(f) { var out = ''; for (var a = 0; a <= 360; a += 4) out += (a ? 'L' : 'M') + (9 + (plot.w - 18) * a / 360).toFixed(1) + ' ' + f(a).toFixed(1); return out; }
      function drawWave(s, d, q) {
        var w = plot.w - 18, mid = plot.h / 2, top = plot.h / 2 - 5, tall = 0.32 + 0.46 * q.amps / (q.amps + 6), key = [plot.w, plot.h, q.amps, q.lead].join('|'); // as in the 2D view: current always below voltage, so both stay visible
        function X(a) { return 9 + w * a / 360; }
        if (plot.key !== key) {
          plot.key = key; C.grid.setAttribute('d', 'M9 ' + mid + 'H' + (9 + w) + [90, 180, 270].map(function (a) { return 'M' + X(a).toFixed(1) + ' 3V' + (plot.h - 3); }).join(''));
          C.volt.setAttribute('d', pathOf(function (a) { return mid - Math.sin(a * RAD) * top; })); C.amp.setAttribute('d', pathOf(function (a) { return mid - Math.sin((a + q.lead) * RAD) * top * tall; }));
          var peak = 90 - q.lead, y = mid + top * 0.72, way = peak > 90 ? -1 : 1; // the quarter cycle between the two positive peaks
          C.gap.setAttribute('d', q.lead ? 'M' + X(90).toFixed(1) + ' ' + y + 'L' + X(peak).toFixed(1) + ' ' + y + 'm' + way * 6 + ' -4l' + -way * 6 + ' 4l' + way * 6 + ' 4' : ''); C.gapWord.setAttribute('x', q.lead ? X((90 + peak) / 2) : X(90)); C.gapWord.setAttribute('y', y - (q.lead ? 5 : -3)); put(C.gapWord, q.lead ? '\u00bc cycle' : 'peaks together');
        }
        var x = X(s.phase).toFixed(1); C.cursor.setAttribute('d', 'M' + x + ' 2V' + (plot.h - 2)); C.v.setAttribute('cx', x); C.v.setAttribute('cy', (mid - d.now * top).toFixed(1)); C.i.setAttribute('cx', x); C.i.setAttribute('cy', (mid - q.now * top * tall).toFixed(1));
      }
      tags.push({ text: 'AC supply', at: function () { return new T.Vector3(0.45, 0.3, 0.44); }, below: true },
        { text: 'Iron core', main: true, apart: true, at: function () { return new T.Vector3(L0.x - 0.9 + core.position.x, L0.y + 0.3, L0.z); } }, { text: 'Copper winding', apart: true, at: function () { return new T.Vector3(L0.x + 0.8, L0.y + 0.55, L0.z); } },
        { text: 'Foil roll', main: true, apart: true, below: true, at: function () { return new T.Vector3(CX, 0.7, CZ + 0.5); } }, { text: 'Wound ceramic tube', apart: true, below: true, at: function () { return new T.Vector3(PART.R[0], RY - 0.1, PART.R[1] + 0.25); } });

      parts = {
        charge: charge, field: field, heads: heads, signs: signs, leads: leads, link: link, can: can, core: core, coilPoints: coilPoints, hot: hot,
        size: function (W, H) {
          var h = Math.round(clamp(H * 0.23, 76, 104)); panel.style.width = W + 'px'; panel.style.height = h + 'px'; panel.style.transform = 'translate(0,' + (H - h) + 'px)';
          plot.w = W; plot.h = h - 24; chart.setAttribute('width', W); chart.setAttribute('height', plot.h); chart.setAttribute('viewBox', '0 0 ' + W + ' ' + plot.h); return { right: 0, top: 52, bottom: h + 4, rows: [4] };
        },
        hull: function (e) { return [[-3.38, -0.3, 2.13], [3.38, -0.3, 2.13], [-3.38, -0.3, -2.5], [3.38, -0.3, -2.5], [2.5, 2.2 + 1.5 * e, 0.75], [1.4, 2.2 + 1.5 * e, 0.75], [0, 2.3, L0.z], [-1.3, 1.9, L0.z], [1.3, 1.9, L0.z], [-1.35 - 2.1 * e, L0.y, L0.z]]; },
        target: new T.Vector3(0, 0.3, 0)
      };

      show = function (s, d, view, dt, jump, e) {
        var q = d.pick, key = s.comp, tidy = e < 0.02, still = stepLeads(key, dt, jump), live = still && tidy, by = {}; moving = !still; d.items.forEach(function (o) { by[o.key] = o; });
        useCoil(Math.round(5 + s.henry * 10));
        var tall = (0.48 + 0.28 * s.micro / 100) * 2.5, up = e * 1.5; shell.scale.y = tall; shell.position.y = 0.2 + tall / 2; sleeve.scale.y = tall * 0.74; sleeve.position.y = 0.2 + tall * 0.43; lid.position.y = 0.2 + tall; can.position.y = up; roll.position.y = 0.21; roll.scale.y = tall * 0.92; ends.top = 0.27 + tall + up; tapC.scale.y = tall + up; tapC.position.y = 0.2 + (tall + up) / 2;
        core.position.x = -2.1 * e; guard.position.y = 0.9 * e;
        // Resistor heat follows current squared.
        var r = by.R, heat = live && key === 'R' ? r.now * r.now * r.amps / (r.amps + 6) : 0; hot.emissiveIntensity = 1.9 * heat; clay.emissiveIntensity = 0.4 * heat;
        // Coil field follows the coil current, in strength and direction.
        var b = by.L.now, seen = live && key === 'L' && Math.abs(b) > 0.04; field.visible = seen; fieldMat.opacity = 0.9 * Math.abs(b); heads.forEach(function (h) { h.rotation.z = b > 0 ? Math.PI : 0; });
        // Capacitor charge follows its voltage: the left plate is positive while the voltage is positive.
        var charged = live && key === 'C' && Math.abs(d.now) > 0.04; signs.forEach(function (o, n) { o.visible = charged; o.material.opacity = 0.25 + 0.75 * Math.abs(d.now); o.position.set(CX + (d.now > 0 ? 1 : -1) * (n ? 0.82 : -0.82), 0.2 + tall * 0.55, CZ + 0.1); });
        charge.clear();
        if (live) {
          var shift = q.amps < 0.005 ? 0 : -Math.cos((s.phase + q.lead) * RAD) * (0.05 + 0.2 * q.amps / (q.amps + 6)) * 2.5, out = leads[0].cable.points, home = leads[1].cable.points.slice().reverse();
          if (key === 'L') shuffle(out.concat(stubs.L[0], coils[coilNow].points, stubs.L[1].slice().reverse(), home), 1.25, shift); else { shuffle(out, 0.62, shift); shuffle(home, 0.62, shift); } // nothing crosses the capacitor gap
        }
        charge.done();
        chips.forEach(function (c) { mark(c.el, 'bn-hot', c.key === key); c.hot = c.key === key; put(c.small, num(by[c.key].ohms, 1) + ' \u03a9'); });
        put(kI, tidy ? 'I = ' + num(q.amps, 2) + ' A, ' + q.timing : 'Apart for viewing only'); put(kF, Math.round(q.amps * q.ohms) + ' V, ' + s.freq + ' Hz'); drawWave(s, d, q);
        tags.forEach(function (t) { t.off = t.apart && e < 0.9; });
        return [s.phase, key, s.freq, s.ohms, s.henry, s.micro, q.amps, q.ohms];
      };
    }

    /* ---------- lights and look ---------- */
    var key = new T.DirectionalLight(), fill = new T.DirectionalLight(), rim = new T.DirectionalLight(), envs = {}, style = 0, small = false;
    key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 24; scene.add(key, fill, rim);
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      var look = LOOKS[next]; style = next;
      if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure; stage.className = 'bn-stage ' + look.css; stage.style.background = look.back;
      lamp(key, look.key); lamp(fill, look.fill); lamp(rim, look.rim); M.floor.opacity = look.floor; M.blob.opacity = look.blob;
      scene.traverse(function (o) { if (o.name === 'field') o.children.forEach(function (c) { c.material.color.set(look.field); }); });
    }

    /* ---------- name buttons, leader lines and tags ---------- */
    var pt = new T.Vector3(), W = 0, H = 0, pad = { right: 0, top: 0, bottom: 0, rows: [0] };
    function onScreen(p) { pt.copy(p).project(camera); return [(pt.x + 1) / 2 * W, (1 - pt.y) / 2 * H, pt.z]; }
    function buildOverlay() {
      chips.forEach(function (c) { c.el = node('div', 'bn-chip', layer); c.name = node('span', '', c.el, c.full); if (c.note) c.small = node('small', '', c.el, '\u00a0'); c.line = shape('path', { fill: 'none', stroke: 'currentColor' }, svg); c.dot = shape('circle', { r: 4, stroke: '#14232b', 'stroke-width': 1.3 }, svg); });
      tags.forEach(function (t) { t.el = node('div', 'bn-tag', layer); t.line = shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }, svg); });
    }
    function layoutChips() {
      [0, 1].forEach(function (row) {
        var list = chips.filter(function (c) { return c.row === row; }), gap = 6, w = (W - pad.right - gap * (list.length + 1)) / list.length;
        list.forEach(function (c, n) { c.x = gap + n * (w + gap); c.y = pad.rows[row]; c.w = w; c.el.style.width = w.toFixed(1) + 'px'; c.el.style.transform = 'translate(' + c.x.toFixed(1) + 'px,' + c.y + 'px)'; put(c.name, w < 120 ? c.short : c.full); });
      });
    }
    function layout(labels) {
      chips.forEach(function (c) {
        var p = onScreen(c.spot()), y = c.row ? c.y : c.y + 44; c.at = p;
        c.line.style.display = labels ? '' : 'none'; c.line.setAttribute('d', 'M' + (c.x + c.w / 2).toFixed(1) + ' ' + y + 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)); c.line.setAttribute('stroke-width', c.hot ? 2 : 1); c.line.setAttribute('stroke-dasharray', c.hot ? '' : '3 4');
        c.dot.setAttribute('cx', p[0].toFixed(1)); c.dot.setAttribute('cy', p[1].toFixed(1)); c.dot.setAttribute('fill', c.hot ? '#ffc34a' : '#ffffff'); // always there, so a tap has something to aim at
      });
      var used = [];
      tags.forEach(function (t) {
        var on = labels && !t.off && (!small || t.main); t.el.style.display = t.line.style.display = on ? '' : 'none'; if (!on) return;
        put(t.el, t.text); if (t.size !== t.text) { t.size = t.text; t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; }
        var p = onScreen(t.at()), x = clamp(p[0] - t.w / 2, 4, W - pad.right - t.w - 4), lo = pad.top + 2, hi = H - pad.bottom - t.h - 2, y = clamp(t.below ? p[1] + 14 : p[1] - t.h - 12, lo, hi);
        used.forEach(function (u) { if (x < u.x + u.w + 4 && x + t.w + 4 > u.x && y < u.y + u.h + 3 && y + t.h + 3 > u.y) y = clamp(t.below ? u.y + u.h + 4 : u.y - t.h - 4, lo, hi); });
        used.push({ x: x, y: y, w: t.w, h: t.h }); t.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        t.line.setAttribute('d', 'M' + clamp(p[0], x + 4, x + t.w - 4).toFixed(1) + ' ' + (y > p[1] ? y : y + t.h).toFixed(1) + 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1));
      });
    }

    /* ---------- framing: one outline covers every meter, placement and slider, so only Explode moves the camera ---------- */
    var fitDist = 10, fitTarget = new T.Vector3(), probeCam = new T.PerspectiveCamera(27, 1, 0.5, 90), framed = false, turn = 0, turnLeft = 0, dirtySize = true;
    function homeward() { return HOME.clone().applyAxisAngle(AXIS, -turn * RAD); }
    function fit(e) {
      var pts = parts.hull(e).map(vec), halfW = Math.max(0.3, 1 - (pad.right + 14) / W), halfH = Math.max(0.25, 1 - (pad.top + pad.bottom + 10) / H), aim3 = parts.target.clone(), dist = 14, v = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
      probeCam.aspect = W / H; probeCam.updateProjectionMatrix();
      for (var i = 0; i < 16; i++) {
        probeCam.position.copy(aim3).addScaledVector(HOME, dist); probeCam.lookAt(aim3); probeCam.updateMatrixWorld(true); var x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        pts.forEach(function (p) { v.copy(p).project(probeCam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
        var hh = Math.tan(probeCam.fov * RAD / 2) * dist; right.setFromMatrixColumn(probeCam.matrixWorld, 0); up.setFromMatrixColumn(probeCam.matrixWorld, 1);
        aim3.addScaledVector(right, (x0 + x1) / 2 * hh * probeCam.aspect).addScaledVector(up, (y0 + y1) / 2 * hh); dist = clamp(dist * Math.max((x1 - x0) / 2 / halfW, (y1 - y0) / 2 / halfH), 4, 70);
      }
      return { dist: dist, target: aim3 };
    }
    function reframe(e, home) {
      var next = fit(e), start = home || !framed, dir = start ? homeward() : camera.position.clone().sub(controls.target), ratio = start ? 1 : dir.length() / fitDist;
      if (start) controls.target.copy(next.target); else controls.target.add(next.target).sub(fitTarget);
      dir.normalize(); fitDist = next.dist; fitTarget.copy(next.target); controls.minDistance = fitDist * 0.35; controls.maxDistance = fitDist * 1.7;
      camera.position.copy(controls.target).addScaledVector(dir, clamp(fitDist * ratio, controls.minDistance, controls.maxDistance)); camera.lookAt(controls.target); framed = true; dirty = true;
    }
    function resize() {
      dirtySize = false; W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return; small = W < 560; pad = parts.size(W, H, small); layoutChips();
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
      if (!began) { turn = asked; framed = false; reframe(smooth(explode)); } else if (asked !== turn) { if (!homeNext) turnLeft += wrap(asked - turn); turn = asked; }
      if (turnLeft) { var part = jump || Math.abs(turnLeft) < 0.05 ? turnLeft : turnLeft * (1 - Math.exp(-dt * 9)); turnLeft -= part; camera.position.sub(controls.target).applyAxisAngle(AXIS, -part * RAD).add(controls.target); dirty = true; }
      var goal = view.exploded && !first ? 1 : 0;
      if (explode !== goal) { var step = dt / 0.9; explode = jump || Math.abs(goal - explode) <= step ? goal : explode + (goal > explode ? step : -step); reframe(smooth(explode)); }
      if (homeNext) {
        homeNext = false; turnLeft = 0; var from = camera.position.clone(), old = controls.target.clone(); reframe(smooth(explode), true);
        glide = jump ? null : { t: 0, dir: from.clone().sub(old).normalize(), len: from.distanceTo(old), target: old };
      }
      var was = moving, sig = show(s, d, view, dt, jump, smooth(explode)).concat(view.labels !== false).join('|'); began = true;
      if (moving || was || sig !== signature) { signature = sig; dirty = true; }
      if (glide) { // ease home, and give way as soon as the user takes hold
        glide.t = Math.min(1, glide.t + dt / 0.6); var g = smooth(glide.t), home = homeward(), way = glide.dir.clone().lerp(home, g); if (way.lengthSq() < 0.01) way.copy(home);
        controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(way.normalize(), glide.len + (fitDist - glide.len) * g); dirty = true; if (glide.t >= 1) glide = null;
      }
      controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > 2.4) { pt.copy(controls.target).sub(fitTarget).multiplyScalar(2.4 / pan - 1); controls.target.add(pt); camera.position.add(pt); dirty = true; }
      if (!dirty) return; dirty = false; // a paused, untouched picture keeps its last frame
      renderer.render(scene, camera); layout(view.labels !== false);
    }

    /* ---------- taps ---------- */
    var ray = new T.Raycaster(), REACH = 22;
    function tap(x, y, w, h, s, d) {
      if (!alive || !began || lost || !s || !d || !isFinite(x) || !isFinite(y)) return {};
      x *= W / (w > 0 ? w : W); y *= H / (h > 0 ? h : H); if (x < 0 || y < 0 || x > W || y > H) return {};
      var i, c; for (i = 0; i < chips.length; i++) { c = chips[i]; if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + 44) return c.act(s, d); }
      if (x > W - pad.right || y > H - pad.bottom) return {}; // on the reading panel
      camera.updateMatrixWorld(); scene.updateMatrixWorld();
      ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera);
      // The clamp in use has nothing to change, so a tap goes through it to whatever it covers.
      var hit = ray.intersectObjects(proxies.filter(function (o) { return !(first && s.meter === 'clamp' && o.userData.key === 'clamp'); }), false)[0], best = null, near = REACH;
      function consider(p, act) { var q = onScreen(p), r = Math.hypot(q[0] - x, q[1] - y); if (q[2] < 1 && r <= near) { near = r; best = act; } }
      // Placement marks come first, because the clamp in use lies over them. A solid object in front still wins.
      var front = hit && hit.object.userData.key !== 'clamp' ? hit.distance : 1e9;
      if (first) chips.forEach(function (c) { var p = c.spot(); if (!c.row && p.distanceTo(camera.position) < front + 0.3) consider(p, c.act); });
      if (best) return best(s, d);
      function act(key) { return key === 'supply' ? parts.act : chips.filter(function (c) { return c.key === key && (!first || c.row); })[0].act; }
      if (hit) return act(hit.object.userData.key)(s, d);
      chips.forEach(function (c) { if (!first || c.row) consider(c.spot(), c.act); }); if (first) consider(parts.supply(), parts.act);
      return best ? best(s, d) : {};
    }

    function dispose() {
      if (!alive) return; alive = false;
      if (watcher) watcher.disconnect(); window.removeEventListener('resize', onSize); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('webglcontextlost', onLost); el.removeEventListener('webglcontextrestored', onBack);
      controls.removeEventListener('change', onChange); controls.dispose();
      scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); made.forEach(function (o) { o.dispose(); }); all.forEach(function (m) { m.dispose(); if (m.map) m.map.dispose(); });
      Object.keys(tx).forEach(function (k) { tx[k].dispose(); }); Object.keys(envs).forEach(function (k) { envs[k].dispose(); });
      key.shadow.dispose(); renderer.dispose(); [css, stage].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    }

    try { if (first) instruments(); else components(); buildOverlay(); } catch (error) { dispose(); throw error; } // the lab reports it and shows its drawn view
    watcher = window.ResizeObserver ? new ResizeObserver(onSize) : null; if (watcher) watcher.observe(host); window.addEventListener('resize', onSize);
    controls.addEventListener('change', onChange); el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);
    return { update: update, reset: function () { homeNext = true; dirty = true; }, dispose: dispose, tap: tap };
  };
})();
