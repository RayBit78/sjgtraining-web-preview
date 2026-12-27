/* LESSON-AC-07 and LESSON-AC-08 Studio v1. One factory rig: switchboard, cable, motor, clutch and conveyor for AC-07;
   supply, clamp meter, switchboard, load and staged capacitor bank for AC-08. Original procedural geometry on local Three.js r188.
   window.createFactory(host, id) -> { update(s, d, view, dt), reset(), dispose(), tap(x, y, w, h, s, d) }, or null when 3D is not available.
   id is 'ac-07' or 'ac-08'. s is the lesson store, d is spec.model(s), view = { style: 1|2|3, labels, exploded, cutaway, reduced }, dt is seconds.

   FOR THE INTEGRATOR
   1. Load studio/vendor/three.js, then rigs/factory.js, before the lesson opens.
   2. In both labs:  rig: { studio: { make: 'createFactory', hint: '...' }, ... }.  Leave cutaway out: Explode opens the board and the motor.
   3. While this rig is live it owns every tap. x, y, w and h are CSS pixels. The answer is a plain R5 store patch, {} for a miss.
        AC-07  conveyor or crates { load: next 25% step, 100 goes back to 0 } | clutch { load: 0 or 100 }
        AC-08  switchboard { job: next job step, phase: 0 }, {} once the job is 'off' | capacitor bank { stages: next stage }, only while the job is 'run'
      Both are the same changes the lesson's own buttons make. Those buttons are the keyboard and screen reader route.
   4. Every number shown comes from d, so a change of supply voltage in the lab needs no edit here. No voltage is written on this rig.
        AC-07 reads s.load, s.phase and d.motor. AC-08 reads s.job, s.load, s.phase and d.line, was, loadAmps, bankAmps, bank, loadQ, net, kva,
        pf3, side, on, place, charge and load { name, p, pf }. The bank picture follows d.bank, so a stage left set in another job shows nothing.
   5. No loop, clock, timer or store access in here. All AC motion, the discharge and the bank moving in come from the lesson's own values.
      dt only eases the camera, clutch and Explode. view.reduced makes those instant.

   Illustrative teaching model, not to scale. Nothing here is an instruction for live work. */
(function () {
  'use strict';
  var T = window.THREE, RAD = Math.PI / 180, TAU = Math.PI * 2;

  /* ---------- small helpers ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrap(deg) { return ((deg + 180) % 360 + 360) % 360 - 180; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function vec(a) { return new T.Vector3(a[0], a[1], a[2]); }
  // The next two print numbers exactly as each lesson's own readout does.
  function fmt(v, dp) {
    var t = Math.abs(v).toFixed(dp || 0), bits = t.split('.');
    if (bits[0].length > 4) bits[0] = bits[0].replace(/\B(?=(\d{3})+$)/g, '\u00a0');
    return (v < 0 && Number(t) !== 0 ? '\u2212' : '') + bits.join('.');
  }
  function fix(v, n) { var t = Number((v + (v < 0 ? -1e-9 : 1e-9)).toFixed(n)); return String(t === 0 ? 0 : t); }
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
    var g = new T.RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); g.translate(x, y, z); return tint(g, colour);
  }
  // Cylinder along an axis, centred on x, y, z.
  function rod(axis, r, len, x, y, z, colour, sides) {
    var g = new T.CylinderGeometry(r, r, len, sides || 28);
    if (axis === 'x') g.rotateZ(-Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    g.translate(x, y, z); return tint(g, colour);
  }
  function ring(axis, r, thick, x, y, z, colour, arc) {
    var g = new T.TorusGeometry(r, thick, 10, 44, arc || TAU);
    if (axis === 'x') g.rotateY(Math.PI / 2); else if (axis === 'y') g.rotateX(Math.PI / 2);
    g.translate(x, y, z); return tint(g, colour);
  }
  function tube(points, r, colour) {
    var curve = new T.CatmullRomCurve3(points.map(vec), false, 'centripetal');
    return tint(new T.TubeGeometry(curve, points.length * 9, r, 10, false), colour);
  }
  // A cable whose path and thickness can change. The arrays are written in place.
  function Cable() {
    var N = 44, S = 12, g = new T.BufferGeometry(), index = [], i, j, pts = [];
    for (i = 0; i < N; i++) for (j = 0; j < S; j++) { var a = i * (S + 1) + j, b = a + S + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array((N + 1) * (S + 1) * 3), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array((N + 1) * (S + 1) * 3), 3));
    g.setIndex(index); for (i = 0; i <= N; i++) pts.push(new T.Vector3());
    this.geometry = g; this.points = pts;
    this.set = function (p0, p1, p2, p3, r) {
      var pos = g.attributes.position, nor = g.attributes.normal, up = new T.Vector3(1, 0, 0), side = new T.Vector3(), t = new T.Vector3(), o = 0;
      for (i = 0; i <= N; i++) {
        var u = i / N, v = 1 - u, A = v * v * v, B = 3 * v * v * u, C = 3 * v * u * u, D = u * u * u;
        pts[i].set(A * p0.x + B * p1.x + C * p2.x + D * p3.x, A * p0.y + B * p1.y + C * p2.y + D * p3.y, A * p0.z + B * p1.z + C * p2.z + D * p3.z);
      }
      for (i = 0; i <= N; i++) {
        t.copy(pts[Math.min(N, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
        up.addScaledVector(t, -up.dot(t)); if (up.lengthSq() < 1e-6) up.set(0, 0, 1).addScaledVector(t, -t.z); up.normalize(); side.crossVectors(t, up);
        for (j = 0; j <= S; j++, o++) {
          var c = Math.cos(TAU * j / S), s = Math.sin(TAU * j / S), nx = up.x * c + side.x * s, ny = up.y * c + side.y * s, nz = up.z * c + side.z * s;
          nor.setXYZ(o, nx, ny, nz); pos.setXYZ(o, pts[i].x + nx * r, pts[i].y + ny * r, pts[i].z + nz * r);
        }
      }
      pos.needsUpdate = nor.needsUpdate = true; g.computeBoundingSphere();
    };
  }
  // A point part way along a list of points.
  function along(pts, u, out) {
    var f = clamp(u, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)); return out.copy(pts[i]).lerp(pts[i + 1], f - i);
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
  function textures() {
    var rnd = mulberry(23);
    return {
      floor: tex(canvas(1024, 1024, function (c, w, h) { // sealed concrete with saw cuts
        c.fillStyle = '#a3a5a6'; c.fillRect(0, 0, w, h); var i, g;
        for (i = 0; i < 90; i++) { g = rnd() < 0.5 ? '70,72,74' : '214,214,210'; c.fillStyle = 'rgba(' + g + ',.045)'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 40 + rnd() * 130, 26 + rnd() * 90, rnd() * 3, 0, TAU); c.fill(); }
        for (i = 0; i < 14000; i++) { g = 60 + rnd() * 170 | 0; c.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',.2)'; c.fillRect(rnd() * w, rnd() * h, 1.8, 1.8); }
        c.fillStyle = 'rgba(44,46,48,.55)'; [341, 682].forEach(function (q) { c.fillRect(q, 0, 3, h); c.fillRect(0, q, w, 3); });
      }), true),
      grain: tex(canvas(256, 256, function (c, w, h) { // powder coat and moulded plastic
        c.fillStyle = '#909090'; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 8000; i++) { var g = rnd() * 255 | 0; c.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',.2)'; c.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); }
      }), false, 2, 2),
      timber: tex(canvas(256, 256, function (c, w, h) { // crate boards
        c.fillStyle = '#bd8b52'; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 190; i++) { c.strokeStyle = rnd() < 0.6 ? 'rgba(92,54,20,.16)' : 'rgba(255,226,178,.14)'; c.lineWidth = 0.6 + rnd() * 2; var y = rnd() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + rnd() * 10 - 5, w * 0.7, y + rnd() * 10 - 5, w, y + rnd() * 6 - 3); c.stroke(); }
        [64, 128, 192].forEach(function (q) { c.fillStyle = 'rgba(48,26,8,.7)'; c.fillRect(0, q - 2, w, 4); });
        [22, w - 22].forEach(function (x) { [32, 96, 160, 224].forEach(function (y) { c.fillStyle = '#3b3f42'; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); }); });
      }), true),
      plates: tex(canvas(256, 8, function (c, w, h) { // stator laminations
        for (var i = 0; i < 64; i++) { var g = 150 + rnd() * 55 | 0; c.fillStyle = 'rgb(' + g + ',' + (g + 2) + ',' + (g + 5) + ')'; c.fillRect(i * 4, 0, 4, h); c.fillStyle = '#34383b'; c.fillRect(i * 4, 0, 1, h); }
      }), true),
      name: tex(canvas(384, 192, function (c, w, h) { // no ratings: this is a teaching motor
        c.fillStyle = '#cfd3d5'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a4247'; c.lineWidth = 6; c.strokeRect(9, 9, w - 18, h - 18);
        words(c, 'TEACHING MOTOR', w / 2, 62, 36, '#1b2226'); words(c, '3 ~   Model only', w / 2, 128, 34, '#1b2226', 'center', 600);
      }), true),
      supply: tex(canvas(192, 512, function (c, w, h) {
        c.fillStyle = '#e8eaea'; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); words(c, 'INCOMING SUPPLY', 0, -34, 48, '#1b2429'); words(c, '3 ~', 0, 38, 54, '#8c1c16'); c.restore();
      }), true),
      lockTag: tex(canvas(192, 256, function (c, w, h) {
        c.fillStyle = '#b3202a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(12, 104, w - 24, 140); c.beginPath(); c.arc(w / 2, 26, 13, 0, TAU); c.fill();
        words(c, 'DANGER', w / 2, 72, 42, '#fff'); words(c, 'LOCKED', w / 2, 148, 40, '#8c1218'); words(c, 'OFF', w / 2, 200, 48, '#8c1218');
      }), true),
      glow: tex(canvas(128, 128, function (c, w) { var g = c.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }), true),
      blob: tex(canvas(256, 256, function (c, w, h) { // soft contact shadow under the slab
        var g = c.createRadialGradient(w / 2, h / 2, 46, w / 2, h / 2, 126); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      }), true)
    };
  }

  /* ---------- studio reflections and looks. These match rigs/cage.js so every Studio lesson shares one light ---------- */
  function studio(style) {
    var scene = new T.Scene(), items = [], light = style === 2;
    function card(colour, gain, w, h, x, y, z) {
      var m = new T.MeshBasicMaterial({ color: new T.Color(colour).multiplyScalar(gain), side: T.DoubleSide }), g = new T.PlaneGeometry(w, h), o = new T.Mesh(g, m);
      o.position.set(x, y, z); o.lookAt(0, 0, 0); scene.add(o); items.push(g, m);
    }
    // The room seen in the metal stays neutral in every look, so the SJG teal is only ever behind the machine and never on it.
    var wall = new T.MeshBasicMaterial({ color: new T.Color(light ? '#b9bdc2' : '#1b1f24').multiplyScalar(light ? 0.72 : 0.62), side: T.BackSide }), room = new T.BoxGeometry(24, 16, 24), k = light ? 0.8 : 1;
    scene.add(new T.Mesh(room, wall)); items.push(wall, room);
    card(light ? '#8d9197' : '#0b0d10', light ? 0.5 : 0.7, 24, 24, 0, -7.6, 0);
    card('#fff6ea', 9 * k, 9, 2.2, -2, 7.4, 3); card('#ffffff', 7 * k, 7, 1.1, 5, 7, -4); card('#ffffff', 11 * k, 1.1, 9, -9, 2.5, 5); card('#eaf3ff', 9 * k, 0.8, 9, -4.5, 2, 10.5); card('#fff1de', 7 * k, 1.3, 8, 8.5, 2, 8);
    card(style === 1 ? '#e6cfa0' : '#e6eefa', 8 * k, 1.6, 9, 10.5, 2, -4); card('#ffd2a6', 4 * k, 2.4, 6, -9, 0, -8); card('#dfe8f2', 1.5 * k, 8, 1.2, 2, -3.5, 11);
    if (light) { card('#15181b', 1, 1.3, 9, -7, 1, 8.6); card('#15181b', 1, 1.2, 9, 3.2, 1, 11); }
    return { scene: scene, dispose: function () { items.forEach(function (i) { i.dispose(); }); } };
  }
  // Every value a look can change is listed for each one, so nothing carries over on a switch. No look changes a shape or a size.
  var LOOKS = {
    1: { // SJG Lab
      css: 'fc-dark fc-sjg',
      back: 'radial-gradient(115% 105% at 50% 46%,transparent 48%,rgba(0,20,22,.82) 100%),radial-gradient(34% 30% at 88% 30%,rgba(213,182,118,.13) 0,transparent 100%),radial-gradient(56% 58% at 50% 40%,rgba(38,142,142,.72) 0,rgba(8,104,107,.5) 42%,transparent 100%),linear-gradient(#002e31 0,#004c50 46%,#004549 62%,#002a2d 72%,#003f42 86%,#00292c 100%)',
      env: 0.62, exposure: 1.05, key: ['#fff5e6', 2.6, [-5.5, 7.5, 5.5]], fill: ['#eef0f2', 0.5, [5, 2, 9]], rim: ['#e0c48c', 1.5, [6, 3.4, -8]], floor: 0.6, blob: 0.95
    },
    2: { // Light Studio
      css: 'fc-light', back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      env: 0.72, exposure: 1.02, key: ['#fff3e4', 2.3, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.8, [6, 2, 8]], rim: ['#e2ebf7', 1, [5, 5, -8]], floor: 0.26, blob: 0.6
    },
    3: { // Graphite and Copper
      css: 'fc-dark', back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      env: 0.6, exposure: 1.05, key: ['#fff3e4', 2.4, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.5, [6, 2, 8]], rim: ['#e2ebf7', 1.9, [5, 5, -8]], floor: 0.5, blob: 0.92
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : 3; }

  /* ---------- fixed places ---------- */
  var SHAFT = 0.62, FRAME_R = 0.42; // shaft height above the floor, and the motor frame radius
  // AC-07. Two turns of the drum move the belt one full length, so nothing slips or jumps when the phase wraps.
  var BELT = 3.4, DRUM = BELT / (4 * Math.PI), FRONT = 1.0, BELT_X = 1.35, BELT_W = 1.1, MOTOR7 = [-0.85, SHAFT, 1.0], BOARD7 = [-1.75, -1.95], CLEATS = 20;
  // AC-08. Three supply conductors, one above the other. The clamp is around the lowest one only.
  var WIRES = [2.3, 1.8, 1.3], WIRE_R = 0.045, CLAMP = [-2.25, WIRES[2], 0], JAW = 0.3, JAW_R = 0.05, CLAMP_YAW = 48;
  var BOARD8 = [-0.35, 0], BANK = [1.75, -0.85], LOAD8 = [1.65, SHAFT, 1.25], WIRE_COLOURS = ['#27479a', '#eceeef', '#c0282c'];
  var JOBS = ['before', 'fit', 'run', 'off'], CANS = 6, AIM = 0.95;

  window.createFactory = function (host, id) {
    // Null tells the lab to use its own labelled Canvas view.
    if (!T || !host || (id !== 'ac-07' && id !== 'ac-08')) return null;
    var seven = id === 'ac-07', lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* ---------- stage and overlay ---------- */
    var FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif', css = document.createElement('style'), NS = 'http://www.w3.org/2000/svg';
    css.textContent = '.fc-stage{position:absolute;inset:0;overflow:hidden;font:600 12px/1.25 ' + FONT + ';font-variant-numeric:tabular-nums}.fc-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}.fc-stage div,.fc-stage span{box-sizing:border-box}' +
      '.fc-tag{position:absolute;left:0;top:0;height:26px;padding:0 8px;border-radius:5px;font-size:12.5px;line-height:26px;font-weight:700;white-space:nowrap;will-change:transform}.fc-panel{position:absolute;left:0;top:0;overflow:hidden}.fc-panel>*{position:absolute}' +
      '.fc-title{font-size:14px;font-weight:700;line-height:18px;overflow:hidden}.fc-note{font-size:12px;line-height:16px;opacity:.88;overflow:hidden}' +
      '.fc-cell span{position:absolute;left:0;right:0;white-space:nowrap;line-height:15px}.fc-cell .fc-val{font-size:13px;font-weight:700}.fc-inline .fc-val{text-align:right}.fc-bar{position:absolute;left:0;right:0;border-radius:3px;background:var(--track)}.fc-bar i{position:absolute;left:0;top:0;bottom:0;width:100%;transform-origin:0 50%;border-radius:3px;background:currentColor}.fc-bar b{position:absolute;top:-3px;bottom:-3px;width:2px;margin-left:-1px;background:var(--ink)}' +
      '.fc-panel text{font:700 12px ' + FONT + '}' +
      '.fc-stage{--ink:#f1e9e2;--track:rgba(255,255,255,.17);--p:#ffa66b;--q:#c9b0ff;--s:#86d3ea;--good:#93e2b4;--warn:#ffc27a;--bad:#ff9d94;--line:#d99a6c;color:var(--ink)}.fc-sjg{--ink:#f5f4f0;--line:#d5b676}' +
      '.fc-light{--ink:#1b2126;--track:rgba(27,33,38,.14);--p:#9c4515;--q:#5a3a9c;--s:#0a5f78;--good:#1c6b3a;--warn:#8a4b00;--bad:#a3222c;--line:#3a444c}' +
      '.fc-dark :is(.fc-tag,.fc-panel){background:rgba(14,18,22,.92);box-shadow:inset 0 0 0 1px rgba(214,140,88,.5)}.fc-light :is(.fc-tag,.fc-panel){background:rgba(255,255,255,.95);box-shadow:inset 0 0 0 1px rgba(30,40,48,.34)}.fc-sjg :is(.fc-tag,.fc-panel){background:rgba(28,28,28,.93);box-shadow:inset 0 0 0 1px rgba(213,182,118,.62)}' +
      '.fc-stage .fc-tag.fc-alert{background:#a3222c;color:#fff;box-shadow:inset 0 0 0 1px #ffd9d4}.fc-lines{position:absolute;inset:0;width:100%;height:100%;overflow:visible;color:var(--line)}';
    var stage = document.createElement('div'), el = renderer.domElement; stage.className = 'fc-stage';
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', seven ? 'Interactive 3D factory with a switchboard, a motor, a clutch and a conveyor' : 'Interactive 3D factory with a supply, a clamp meter, a switchboard, a load and a capacitor bank');
    function node(tag, name, parent, text) { var o = document.createElement(tag); if (name) o.className = name; if (text) o.textContent = text; parent.appendChild(o); return o; }
    function shape(tag, attrs, parent) { var o = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { o.setAttribute(k, attrs[k]); }); parent.appendChild(o); return o; }
    function put(o, text) { if (o.textContent !== text) o.textContent = text; }
    function place(o, x, y, w, h) { o.style.left = x + 'px'; o.style.top = y + 'px'; o.style.width = w + 'px'; o.style.height = h + 'px'; }
    host.appendChild(css); host.appendChild(stage); stage.appendChild(el);
    var layer = node('div', 'fc-layer', stage); layer.setAttribute('aria-hidden', 'true'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    var svg = shape('svg', { 'class': 'fc-lines' }, layer), panel = node('div', 'fc-panel', layer), title = node('div', 'fc-title', panel);

    /* ---------- renderer, camera, controls ---------- */
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 120), AXIS = new T.Vector3(0, 1, 0), HOME = new T.Vector3(seven ? -0.34 : 0.2, seven ? 0.58 : 0.46, 0.92).normalize();
    var controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.48;
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* ---------- materials ---------- */
    var tx = textures(), all = [], made = [];
    function keep(m) { all.push(m); return m; }
    function mat(o) { o.vertexColors = o.vertexColors !== false; return keep(new T.MeshStandardMaterial(o)); }
    function basic(o) { o.toneMapped = false; return keep(new T.MeshBasicMaterial(o)); }
    var M = {
      floor: mat({ map: tx.floor, vertexColors: false, roughness: 0.72, metalness: 0 }),
      paint: keep(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3, bumpMap: tx.grain, bumpScale: 0.2, clearcoat: 0.35, clearcoatRoughness: 0.35 })),
      shell: keep(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3, bumpMap: tx.grain, bumpScale: 0.2, clearcoat: 0.35, clearcoatRoughness: 0.35, side: T.DoubleSide })),
      plastic: mat({ roughness: 0.5, metalness: 0.02, bumpMap: tx.grain, bumpScale: 0.25 }), rubber: mat({ roughness: 0.86, metalness: 0 }),
      metal: mat({ roughness: 0.28, metalness: 1 }), copper: keep(new T.MeshPhysicalMaterial({ color: '#c9713f', metalness: 1, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.14 })),
      plates: mat({ map: tx.plates, vertexColors: false, color: '#aeb4ba', metalness: 0.8, roughness: 0.42 }), timber: mat({ map: tx.timber, vertexColors: false, roughness: 0.78 }),
      blob: basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false }), under: keep(new T.ShadowMaterial({ opacity: 0.4, depthWrite: false }))
    };
    function add(parent, list, material, name, cast) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : list, material); m.castShadow = cast !== false; m.receiveShadow = true; if (name) m.name = name; parent.add(m); return m; }
    function group(name, parent) { var g = new T.Group(); g.name = name; (parent || scene).add(g); return g; }
    function face(parent, w, h, map, x, y, z, lit) { // a printed panel or a lit display, facing +z
      var m = add(parent, new T.PlaneGeometry(w, h), lit ? basic({ map: map }) : mat({ map: map, vertexColors: false, roughness: 0.5 }), '', false); m.position.set(x, y, z); if (lit) m.receiveShadow = false; return m;
    }
    function screen(w, h) { var c = canvas(w, h), t = tex(c, true); made.push(t); return { c: c.getContext('2d'), t: t, w: w, h: h, key: '' }; }
    // One reading on a grey-blue display. It is dark when there is nothing to show.
    function digits(o, text, on) {
      var k = text + on; if (o.key === k) return; o.key = k; o.c.fillStyle = on ? '#d6e2ea' : '#93a0a8'; o.c.fillRect(0, 0, o.w, o.h);
      words(o.c, text, o.w * 0.72, o.h * 0.53, o.h * 0.62, '#14202a', 'right'); words(o.c, 'A', o.w * 0.77, o.h * 0.6, o.h * 0.4, '#14202a', 'left'); o.t.needsUpdate = true;
    }
    function slab(x0, x1, z0, z1) {
      var g = group('floor'), w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, top = new T.BoxGeometry(w, 0.14, d); top.translate(x, -0.07, z); add(g, top, M.floor, 'slab');
      add(g, [box(w + 0.1, 0.17, 0.06, 0.02, x, -0.085, z1 + 0.03, '#8b9297'), box(w + 0.1, 0.17, 0.06, 0.02, x, -0.085, z0 - 0.03, '#8b9297'), box(0.06, 0.17, d, 0.02, x1 + 0.03, -0.085, z, '#8b9297'), box(0.06, 0.17, d, 0.02, x0 - 0.03, -0.085, z, '#8b9297')], M.metal);
      var blob = new T.Mesh(new T.PlaneGeometry(w * 1.42, d * 1.5), M.blob); blob.rotation.x = -Math.PI / 2; blob.position.set(x, -0.19, z); blob.renderOrder = -2; g.add(blob);
      var under = new T.Mesh(new T.PlaneGeometry(44, 44), M.under); under.rotation.x = -Math.PI / 2; under.position.y = -0.195; under.receiveShadow = true; under.renderOrder = -3; g.add(under);
    }
    // Current markers with a thin dark edge, so they read on every look.
    function beads(name, count, colour) {
      var g = new T.SphereGeometry(1, 14, 10), a = new T.InstancedMesh(g, basic({ color: colour }), count), b = new T.InstancedMesh(g, basic({ color: '#22140a', side: T.BackSide }), count), m = new T.Matrix4(), n = 0;
      [a, b].forEach(function (o) { o.frustumCulled = false; o.count = 0; o.visible = false; scene.add(o); made.push(o); }); a.name = name;
      return {
        mesh: a, clear: function () { n = 0; },
        at: function (p, r) { if (n >= count) return; m.makeScale(r, r, r).setPosition(p); a.setMatrixAt(n, m); m.makeScale(r * 1.24, r * 1.24, r * 1.24).setPosition(p); b.setMatrixAt(n, m); n++; },
        done: function () { a.count = b.count = n; a.visible = b.visible = n > 0; a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true; }
      };
    }
    // Boxes that only the tap test sees. The nearest one wins, and 'none' does nothing.
    var proxies = [], proxyMat = basic({ color: '#fff' });
    function target(parent, key, w, h, d, x, y, z) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), proxyMat); m.position.set(x, y, z); m.visible = false; m.name = 'tap-' + key; m.userData.key = key; parent.add(m); proxies.push(m); return m; }
    function shown(o) { for (o = o.parent; o; o = o.parent) if (!o.visible) return false; return true; }

    /* ---------- shared machines ---------- */
    // Floor-standing board. The door swings open on its left hinges to show the isolator and busbars.
    function board(x, z, w, h, d) {
      var g = group('switchboard'), grey = '#b4bcc1', dark = '#4a555c', i; g.position.set(x, 0, z);
      add(g, [box(w, h - 0.1, 0.05, 0.02, 0, h / 2 + 0.05, -d / 2 + 0.025, grey), box(0.05, h - 0.1, d, 0.02, -w / 2 + 0.025, h / 2 + 0.05, 0, grey), box(0.05, h - 0.1, d, 0.02, w / 2 - 0.025, h / 2 + 0.05, 0, grey),
        box(w + 0.06, 0.07, d + 0.08, 0.02, 0, h + 0.005, 0, '#a3acb2'), box(w, 0.05, d, 0.02, 0, 0.13, 0, grey), box(w - 0.04, 0.12, d - 0.06, 0.02, 0, 0.06, 0, dark)], M.paint, 'boardCase');
      add(g, box(w - 0.14, h - 0.32, 0.03, 0.01, 0, h / 2 + 0.05, -d / 2 + 0.07, '#dfe2e3'), M.paint);
      var bars = [], blocks = []; for (i = -1; i < 2; i++) { bars.push(box(0.075, h * 0.62, 0.03, 0.006, i * 0.2, h * 0.58, -d / 2 + 0.19, '#ffffff'), box(0.045, h * 0.16, 0.025, 0.006, i * 0.2, h * 0.22, -d / 2 + 0.2, '#ffffff')); blocks.push(box(0.15, 0.28, 0.16, 0.02, i * 0.2, h * 0.31, -d / 2 + 0.17, '#2a3035')); }
      add(g, bars, M.copper, 'busbars'); add(g, blocks.concat([0.36, 0.6, 0.84].map(function (q) { return box(0.62, 0.06, 0.09, 0.01, 0, h * q, -d / 2 + 0.13, '#8c3a26'); })), M.plastic, 'isolatorPoles');
      var door = group('door', g); door.position.set(-w / 2 + 0.02, 0, d / 2 + 0.02);
      add(door, box(w - 0.04, h - 0.2, 0.05, 0.02, w / 2 - 0.02, h / 2 + 0.06, 0, '#c3cacf'), M.paint, 'doorSkin');
      add(door, [0.2, 0.5, 0.8].map(function (q) { return rod('y', 0.028, 0.16, 0.005, h * q, 0.03, '#8d969b', 14); }).concat(box(0.035, 0.24, 0.05, 0.01, w - 0.12, h * 0.52, 0.045, '#aeb6ba')), M.metal);
      return { g: g, door: door, w: w, h: h };
    }
    // Rotary isolator handle: upright is on, across is off.
    function isolator(door, x, y) {
      add(door, box(0.4, 0.4, 0.02, 0.03, x, y, 0.036, '#e2b12a'), M.plastic); add(door, rod('z', 0.13, 0.06, x, y, 0.07, '#2a3035'), M.plastic);
      var h = group('isolatorHandle', door); h.position.set(x, y, 0.12); add(h, [box(0.085, 0.36, 0.08, 0.025, 0, 0, 0, '#b3202a'), box(0.03, 0.1, 0.012, 0.004, 0, 0.11, 0.043, '#ffffff')], M.plastic); return h;
    }
    // Foot-mounted cage motor lying along x, shaft out to +x. (0, 0, 0) is the shaft centre.
    function motor(at) {
      var g = group('motor'), R = FRAME_R, blue = '#4d647b', dark = '#36485a', i, fins = [[], []]; g.position.set(at[0], at[1], at[2]);
      var halves = [group('frameTop', g), group('frameBase', g)];
      for (i = 0; i < 40; i++) {
        var a = (i + 0.5) * 9, low = a > 90 && a < 270; if (a < 24 || a > 336 || a > 135 && a < 225 || a > 98 && a < 124 || a > 236 && a < 262) continue;
        var f = new T.BoxGeometry(0.98, 0.075, 0.02); f.translate(0, R + 0.03, 0); f.rotateX(a * RAD); fins[low ? 1 : 0].push(tint(f, blue));
      }
      halves.forEach(function (o, n) {
        var skin = new T.CylinderGeometry(R, R, 1.06, 28, 1, true, n ? 0 : Math.PI, Math.PI); skin.rotateZ(-Math.PI / 2); add(o, [tint(skin, blue)].concat(fins[n]), M.shell, n ? 'frameLower' : 'frameUpper');
      });
      add(halves[0], [box(0.42, 0.1, 0.36, 0.02, 0, R + 0.03, 0, dark), box(0.36, 0.16, 0.34, 0.03, 0, R + 0.12, 0, blue), box(0.4, 0.035, 0.38, 0.015, 0, R + 0.21, 0, dark)], M.paint, 'terminalBox');
      add(halves[0], [-0.15, 0.15].reduce(function (l, x) { return l.concat([-0.14, 0.14].map(function (z) { return rod('y', 0.016, 0.02, x, R + 0.232, z, '#c9ced1', 6); })); }, [ring('z', 0.055, 0.016, 0.4, R + 0.09, 0, '#aeb5b9')]), M.metal);
      add(g, [box(1.0, 0.06, 0.24, 0.02, 0, -0.59, 0.32, dark), box(1.0, 0.06, 0.24, 0.02, 0, -0.59, -0.32, dark), box(0.8, 0.28, 0.07, 0.02, 0, -0.46, 0.27, blue), box(0.8, 0.28, 0.07, 0.02, 0, -0.46, -0.27, blue),
        rod('x', R + 0.035, 0.09, 0.56, 0, 0, dark, 48), rod('x', R + 0.035, 0.07, -0.56, 0, 0, dark, 48), rod('x', 0.2, 0.08, 0.63, 0, 0, blue, 36)], M.paint, 'endShields');
      var bolts = []; for (i = 0; i < 6; i++) bolts.push(rod('x', 0.022, 0.03, 0.615, 0.36 * Math.cos(i * 60 * RAD), 0.36 * Math.sin(i * 60 * RAD), '#c9ced1', 6)); [-0.4, 0.4].forEach(function (x) { [-0.36, 0.36].forEach(function (z) { bolts.push(rod('y', 0.034, 0.05, x, -0.545, z, '#c9ced1', 6)); }); }); add(g, bolts, M.metal);
      face(g, 0.36, 0.18, tx.name, 0, -0.2, R + 0.075); add(g, box(0.4, 0.22, 0.05, 0.01, 0, -0.2, R + 0.045, '#aeb5b9'), M.metal);
      // Inside, seen when the frame is lifted: laminated core with copper end windings.
      var core = group('statorInside', g), iron = new T.CylinderGeometry(0.385, 0.385, 0.62, 48); iron.rotateZ(-Math.PI / 2); add(core, iron, M.plates, 'statorIron');
      add(core, [-0.38, 0.38].reduce(function (l, x) { return l.concat(ring('x', 0.29, 0.06, x, 0, 0), ring('x', 0.24, 0.05, x * 1.13, 0, 0)); }, []), M.copper, 'statorWinding');
      // Everything that turns.
      var spin = group('rotor', g), blades = []; add(spin, [rod('x', 0.075, 0.46, 0.8, 0, 0, '#d2d7da'), rod('x', 0.05, 0.2, -0.68, 0, 0, '#c3c9cc')], M.metal);
      for (i = 0; i < 7; i++) { var b = new T.BoxGeometry(0.1, 0.24, 0.02); b.rotateY(0.5); b.translate(-0.74, 0.2, 0); b.rotateX(i / 7 * TAU); blades.push(tint(b, i ? '#c9d0d4' : '#f0a63c')); } blades.push(rod('x', 0.09, 0.12, -0.74, 0, 0, '#aeb6bb')); add(spin, blades, M.plastic, 'fan');
      // Fan cover with an open guard, so the fan can be seen turning.
      var cowl = group('fanCover', g), skin2 = new T.CylinderGeometry(R + 0.03, R + 0.03, 0.27, 48, 1, true); skin2.rotateZ(-Math.PI / 2); skin2.translate(-0.735, 0, 0); add(cowl, tint(skin2, dark), M.shell, 'cowlSkin');
      var guard = [0.1, 0.19, 0.28, 0.37, R + 0.025].map(function (r) { return ring('x', r, 0.011, -0.87, 0, 0, '#6f7d88'); }); for (i = 0; i < 4; i++) { var q = new T.BoxGeometry(0.014, 2 * R + 0.04, 0.018); q.translate(-0.87, 0, 0); q.rotateX(i * 45 * RAD); guard.push(tint(q, '#6f7d88')); } add(cowl, guard, M.metal);
      return { g: g, top: halves[0], spin: spin, cowl: cowl, core: core };
    }

    /* ---------- power triangle, drawn with the corner and base always in the same place ---------- */
    function Triangle() {
      var o = shape('svg', {}, panel), g = {}, box = { w: 10, h: 10, x: 4, y: 10, k: 1 };
      function line(name, attrs) { attrs.fill = attrs.fill || 'none'; attrs['stroke-linejoin'] = 'round'; g[name] = shape('path', attrs, o); }
      line('ghost', { stroke: 'currentColor', 'stroke-opacity': 0.55, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }); line('fill', { fill: 'var(--s)', 'fill-opacity': 0.13 }); line('p', { stroke: 'var(--p)', 'stroke-width': 3.4 }); line('q', { stroke: 'var(--q)', 'stroke-width': 3.4 }); line('s', { stroke: 'var(--s)', 'stroke-width': 3 });
      ['p', 'q', 's'].forEach(function (k) { g[k + 'Word'] = shape('text', { fill: 'var(--' + k + ')' }, o); });
      function arrow(x0, y0, x1, y1) {
        var n = Math.hypot(x1 - x0, y1 - y0); if (n < 0.6) return ''; var ux = (x1 - x0) / n, uy = (y1 - y0) / n, a = Math.min(8, n * 0.6);
        function p(x, y) { return x.toFixed(1) + ' ' + y.toFixed(1); }
        return 'M' + p(x0, y0) + 'L' + p(x1, y1) + 'M' + p(x1 - ux * a - uy * a * 0.55, y1 - uy * a + ux * a * 0.55) + 'L' + p(x1, y1) + 'L' + p(x1 - ux * a + uy * a * 0.55, y1 - uy * a - ux * a * 0.55);
      }
      // most: largest P, largest lagging Q and largest leading Q that the picture has to hold.
      this.size = function (x, y, w, h, most) {
        place(o, x, y, w, h); o.setAttribute('width', w); o.setAttribute('height', h); o.setAttribute('viewBox', '0 0 ' + w + ' ' + h); box.w = w; box.h = h;
        box.k = Math.max(0.1, Math.min((w - 8 - 80) / most[0], (h - 18 - (most[2] ? 4 : 18)) / (most[1] + most[2]))); box.y = 18 + most[1] * box.k;
      };
      this.draw = function (p, q, was, text) {
        var x0 = box.x, x1 = x0 + p * box.k, y0 = box.y, y1 = y0 - q * box.k, lead = q < 0;
        g.ghost.setAttribute('d', was > 0 ? 'M' + x0 + ' ' + y0 + 'L' + x1.toFixed(1) + ' ' + (y0 - was * box.k).toFixed(1) + 'V' + y0.toFixed(1) : ''); g.fill.setAttribute('d', 'M' + x0 + ' ' + y0 + 'H' + x1.toFixed(1) + 'V' + y1.toFixed(1) + 'Z');
        g.p.setAttribute('d', arrow(x0, y0, x1, y0)); g.q.setAttribute('d', arrow(x1, y0, x1, y1)); g.s.setAttribute('d', arrow(x0, y0, x1, y1));
        [['pWord', text[0], x0, y0 + (lead ? -8 : 14)], ['qWord', text[1], x1 + 9, clamp((y0 + y1) / 2 + 4, 24, box.h - 5)], ['sWord', text[2], 1, 11]].forEach(function (a) { put(g[a[0]], a[1]); g[a[0]].setAttribute('x', a[2].toFixed(1)); g[a[0]].setAttribute('y', a[3].toFixed(1)); });
      };
    }
    // A name, a reading, a bar and a short note. inline puts the reading beside the name.
    function Cell(inline) {
      var o = node('div', 'fc-cell' + (inline ? ' fc-inline' : ''), panel), name = node('span', '', o), val = node('span', 'fc-val', o), bar = node('div', 'fc-bar', o), fill = node('i', '', bar), mark = node('b', '', bar), note = node('span', '', o);
      this.size = function (x, y, w, bars) { place(o, x, y, w, bars + (inline ? 34 : 54)); val.style.top = (inline ? 0 : 15) + 'px'; bar.style.top = (inline ? 18 : 33) + 'px'; bar.style.height = bars + 'px'; note.style.top = (inline ? 20 : 36) + bars + 'px'; };
      this.set = function (label, value, part, tone, at, small) {
        put(name, label); put(val, value); put(note, small || ''); bar.style.color = 'var(--' + tone + ')'; val.style.color = 'var(--' + tone + ')'; fill.style.transform = 'scaleX(' + clamp(part, 0, 1).toFixed(3) + ')';
        mark.style.display = at === undefined ? 'none' : ''; if (at !== undefined) mark.style.left = (clamp(at, 0, 1) * 100).toFixed(1) + '%';
      };
    }

    /* ---------- what each lesson supplies ---------- */
    var show = null, parts = null, tags = [], moving = false, tmp = new T.Vector3();
    function world(o, x, y, z) { return o.localToWorld(new T.Vector3(x, y, z)); }

    /* ================= LESSON-AC-07 ================= */
    function conveyorFactory() {
      slab(-2.75, 2.35, -2.8, 1.95);
      var B = board(BOARD7[0], BOARD7[1], 1.3, 2.4, 0.62), meter = screen(384, 144), m = motor(MOTOR7), i, x, z;
      add(B.door, box(0.86, 0.42, 0.04, 0.02, 0.63, 1.86, 0.035, '#2a3035'), M.plastic); face(B.door, 0.76, 0.285, meter.t, 0.63, 1.86, 0.058, true).name = 'lineMeter'; isolator(B.door, 0.63, 0.98);
      var lamp = mat({ color: '#f2d9a0', vertexColors: false, roughness: 0.3, emissive: '#ffb02e', emissiveIntensity: 1.1 }); add(B.door, rod('z', 0.055, 0.05, 0.63, 1.46, 0.05), lamp, 'supplyLamp', false);
      add(B.g, [rod('y', 0.15, 0.09, 0, 2.47, 0, '#2a3035'), rod('y', 0.19, 0.05, 0, 2.44, 0, '#555f66')], M.plastic, 'cableGland');

      /* clutch: one half on the motor shaft, the other on the drum shaft */
      var gx = MOTOR7[0], gz = MOTOR7[2], halfA = group('clutchMotor'), halfB = group('clutchDrum'); halfA.position.set(gx + 1.05, SHAFT, gz); halfB.position.set(gx + 1.16, SHAFT, gz);
      [halfA, halfB].forEach(function (g, n) {
        var w = n ? 1 : -1; add(g, [rod('x', 0.235, 0.09, 0, 0, 0, '#c98f35', 48), rod('x', 0.13, 0.12, w * 0.09, 0, 0, '#8f979c', 32)], M.metal, n ? 'clutchB' : 'clutchA'); add(g, rod('x', 0.2, 0.018, -w * 0.05, 0, 0, '#33302c', 40), M.rubber);
        var marks = []; for (var k = 0; k < 3; k++) { var q = new T.BoxGeometry(0.094, 0.012, 0.1); q.translate(0, 0.235, 0); q.rotateX(k / 3 * TAU); marks.push(tint(q, '#2c1f0c')); } add(g, marks, M.plastic);
      });

      /* drums, belt, frame and rollers. The top of the belt runs towards +z, the way the drum turns */
      var back = FRONT - BELT, R = DRUM, drums = [FRONT, back].map(function (q, n) {
        var g = group(n ? 'tailDrum' : 'driveDrum'), stripes = []; g.position.set(BELT_X, SHAFT, q); add(g, rod('x', R, BELT_W + 0.06, 0, 0, 0, '#8d979d', 48), M.metal);
        add(g, rod('x', 0.05, BELT_W + 0.34, 0, 0, 0, '#c3c9cc'), M.metal); for (var k = 0; k < 4; k++) [-1, 1].forEach(function (w) { var b = new T.BoxGeometry(0.012, 0.17, 0.05); b.translate(w * (BELT_W / 2 + 0.036), 0.15, 0); b.rotateX(k / 4 * TAU); stripes.push(tint(b, '#f0a63c')); }); add(g, stripes, M.plastic); return g;
      });
      var link = group('drumShaft'); link.position.set(0, SHAFT, FRONT); add(link, rod('x', 0.05, BELT_X - BELT_W / 2 - gx - 1.2, (BELT_X - BELT_W / 2 + gx + 1.2) / 2, 0, 0, '#c3c9cc'), M.metal);
      var belt = group('conveyor'), skin = [box(BELT_W, 0.025, BELT, 0.01, BELT_X, SHAFT + R + 0.015, FRONT - BELT / 2, '#31373b'), box(BELT_W, 0.025, BELT, 0.01, BELT_X, SHAFT - R - 0.015, FRONT - BELT / 2, '#31373b')];
      [[FRONT, Math.PI], [back, 0]].forEach(function (e) { var g = new T.CylinderGeometry(R + 0.027, R + 0.027, BELT_W, 28, 1, true, e[1], Math.PI); g.rotateZ(-Math.PI / 2); g.rotateX(Math.PI / 2); g.translate(BELT_X, SHAFT, e[0]); skin.push(tint(g, '#31373b')); });
      add(belt, skin, mat({ roughness: 0.86, side: T.DoubleSide }), 'belt');
      var frame = [], legs = [], rollers = []; [-1, 1].forEach(function (w) {
        x = BELT_X + w * (BELT_W / 2 + 0.09); frame.push(box(0.06, 0.16, BELT - 0.56, 0.02, x, SHAFT + 0.08, FRONT - BELT / 2, '#c2922f'));
        [FRONT - 0.5, FRONT - BELT / 2, back + 0.5].forEach(function (q) { legs.push(box(0.07, SHAFT, 0.09, 0.015, x, SHAFT / 2, q, '#5a666e'), box(0.17, 0.03, 0.2, 0.01, x, 0.015, q, '#5a666e')); });
        [FRONT, back].forEach(function (q) { if (w > 0 || q === back) legs.push(box(0.05, SHAFT - 0.02, 0.2, 0.015, BELT_X + w * (BELT_W / 2 + 0.15), SHAFT / 2, q, '#5a666e'), box(0.09, 0.2, 0.26, 0.03, BELT_X + w * (BELT_W / 2 + 0.15), SHAFT, q, '#46525a')); });
      }); for (i = 1; i < 7; i++) rollers.push(rod('x', 0.045, BELT_W + 0.14, BELT_X, SHAFT + R - 0.05, back + BELT * i / 7, '#aeb5b9', 16)); add(belt, frame.concat(legs), M.paint, 'conveyorFrame'); add(belt, rollers, M.metal, 'rollers');
      var cleats = new T.InstancedMesh(new T.BoxGeometry(BELT_W - 0.04, 0.014, 0.035), mat({ color: '#646d73', vertexColors: false, roughness: 0.8 }), CLEATS); cleats.name = 'cleats'; cleats.frustumCulled = false; belt.add(cleats); made.push(cleats);
      var m4 = new T.Matrix4(), eul = new T.Euler(), qt = new T.Quaternion(), one = new T.Vector3(1, 1, 1), loop = 2.5 * BELT; // two straights and one drum circumference, which is half a belt length
      function setBelt(shift) {
        for (var k = 0; k < CLEATS; k++) {
          var u = ((k * loop / CLEATS + shift) % loop + loop) % loop, h = Math.PI * R, r = R + 0.034, a = 0, y = SHAFT + r, q = back + u;
          if (u >= BELT && u < BELT + h) { a = (u - BELT) / R; y = SHAFT + r * Math.cos(a); q = FRONT + r * Math.sin(a); } else if (u >= BELT + h && u < 2 * BELT + h) { a = Math.PI; y = SHAFT - r; q = FRONT - (u - BELT - h); } else if (u >= 2 * BELT + h) { a = Math.PI + (u - 2 * BELT - h) / R; y = SHAFT + r * Math.cos(a); q = back + r * Math.sin(a); }
          m4.compose(tmp.set(BELT_X, y, q), qt.setFromEuler(eul.set(a, 0, 0)), one); cleats.setMatrixAt(k, m4);
        } cleats.instanceMatrix.needsUpdate = true;
      }
      var crates = [0, 1, 2, 3].map(function (n) {
        var g = group('crate' + n, belt), c = new T.BoxGeometry(0.56, 0.46, 0.56); c.translate(0, 0.25, 0); add(g, c, M.timber); var strap = []; [-0.255, 0.255].forEach(function (a) { [-0.255, 0.255].forEach(function (b) { strap.push(box(0.09, 0.5, 0.09, 0.008, a, 0.25, b, '#8d6233')); }); }); add(g, strap, M.plastic); return g;
      });
      target(belt, 'conveyor', BELT_W + 0.4, 1.0, BELT + 2 * R, BELT_X, 0.95, FRONT - BELT / 2); target(scene, 'clutch', 0.44, 0.62, 0.62, gx + 1.12, SHAFT, gz); target(m.g, 'none', 1.85, 1.2, 0.95, -0.1, 0, 0); target(B.g, 'none', 1.34, 2.5, 0.7, 0, 1.25, 0);

      /* cable from the board to the motor. Its thickness follows line current */
      var cable = new Cable(); add(scene, cable.geometry, mat({ color: '#2b3034', vertexColors: false, roughness: 0.5 }), 'supplyCable').frustumCulled = false;
      var P0 = new T.Vector3(BOARD7[0], 2.47, BOARD7[1]), P1 = new T.Vector3(BOARD7[0], 3.35, BOARD7[1] + 0.35), P2 = new T.Vector3(), P3 = new T.Vector3(), cableKey = '';
      var pBeads = beads('trueBeads', 9, '#ff9a4d'), qBeads = beads('reactiveBeads', 9, '#a586ee'), glow = ['#8f68ee', '#36b8dc'].map(function (c, n) { var s = new T.Sprite(keep(new T.SpriteMaterial({ map: tx.glow, color: c, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }))); s.scale.setScalar(0.72); s.renderOrder = 8; s.name = 'field' + n; m.g.add(s); return s; });

      /* overlay */
      var tri = new Triangle(), cells = [new Cell(true), new Cell(true), new Cell(true)], note = node('div', 'fc-note', panel, 'Working and magnetising amps are out of step, so they do not simply add.');
      tags.push({ row: 0, main: true, at: function () { return world(B.door, 0.63, 2.05, 0.06); } }, { row: 0, main: true, key: 'conveyor', at: function () { return new T.Vector3(BELT_X, SHAFT + R + 0.03, FRONT - BELT * 0.62); } },
        { row: 1, main: true, at: function () { return world(m.g, -0.1, 0, FRAME_R + 0.07); } }, { row: 1, main: true, key: 'clutch', at: function () { return new T.Vector3(gx + 1.1, SHAFT - 0.12, gz + 0.2); } },
        { row: 0, text: 'Copper busbars', apart: true, at: function () { return world(B.g, 0.2, 1.9, -0.1); } }, { row: 1, text: 'Stator winding', apart: true, at: function () { return world(m.g, -0.4, 0.2, 0.28); } }, { row: 1, text: 'Fan', apart: true, at: function () { return world(m.g, -0.74, -0.1, 0.25); } });

      var gap = 0;
      parts = {
        board: B, motor: m, cable: cable, beads: [pBeads, qBeads], crates: crates, cleats: cleats, clutch: [halfA, halfB], drums: drums, glow: glow,
        size: function (W, H, small) {
          var w = small ? W : Math.round(clamp(W * 0.33, 210, 250)), h = small ? Math.round(clamp(H * 0.34, 118, 142)) : H, full = [16, 12, 0]; place(panel, small ? 0 : W - w, small ? H - h : 0, w, h);
          if (small) { var tw = Math.round((w - 24) * 0.58); place(title, 9, 5, w - 18, 18); tri.size(8, 24, tw, h - 28, full); cells.forEach(function (c, n) { c.size(tw + 14, 26 + n * (h - 30) / 3, w - tw - 23, 6); }); note.style.display = 'none'; }
          else { var roomy = h >= 340; place(title, 13, 12, w - 26, 18); tri.size(13, 38, w - 26, h - 38 - 126 - (roomy ? 62 : 6), full); cells.forEach(function (c, n) { c.size(13, h - 126 - (roomy ? 56 : 0) + n * 41, w - 26, 9); }); note.style.display = roomy ? '' : 'none'; place(note, 13, h - 56, w - 26, 50); }
          return { right: small ? 0 : w, top: 38, bottom: (small ? h : 0) + 38 };
        },
        hull: function (e) { return [[-2.82, -0.2, 2.02], [2.42, -0.2, 2.02], [-2.82, -0.2, -2.87], [2.42, -0.2, -2.87], [-2.4, 2.45, -2.2], [-1.1, 2.45, -1.6], [-1.6, 2.98 + 0.25 * e, -1], [-0.85, 2.3 + 1.0 * e, 0.8], [2, 1.45, -2.4], [2, 1.45, 1]]; },
        target: new T.Vector3(-0.2, 0.9, -0.3), acts: {
          conveyor: function (s) { return { load: s.load >= 100 ? 0 : clamp(Math.floor(s.load / 25) * 25 + 25, 0, 100) }; }, clutch: function (s) { return { load: s.load > 0 ? 0 : 100 }; }, none: function () { return {}; }
        }
      };

      show = function (s, d, dt, jump, e) {
        var q = d.motor, running = s.load > 0, spin = s.phase * RAD * 2, turn = running ? spin : 0, tidy = e < 0.02, goal = running ? 0 : 0.14, was = gap, k, n;
        gap = jump || Math.abs(goal - gap) < 0.002 ? goal : gap + (goal - gap) * (1 - Math.exp(-dt * 10)); moving = gap !== goal || gap !== was;
        B.door.rotation.y = -100 * RAD * e; m.top.position.y = 1.0 * e; m.cowl.position.x = -0.55 * e; m.core.visible = !tidy;
        m.spin.rotation.x = spin; halfA.rotation.x = spin; halfB.position.x = gx + 1.16 + gap; halfB.rotation.x = turn; link.rotation.x = turn; drums.forEach(function (g) { g.rotation.x = turn; });
        setBelt(running ? s.phase / 360 * BELT : 0);
        var count = Math.round(s.load / 25);
        crates.forEach(function (g, i) { g.visible = i < count; if (!g.visible) return; var u = ((i + 0.5) / count + s.phase / 360) % 1, size = clamp(Math.min(u, 1 - u) * 12, 0.05, 1); g.position.set(BELT_X, SHAFT + R + 0.045, back + u * BELT); g.scale.setScalar(size); });
        // Thicker with line current. Beads: P one way, Q to and fro. Their size follows each part of the current.
        var r = 0.03 + 0.0036 * clamp(q.amps, 0, 40), key = r.toFixed(4) + '|' + e.toFixed(3); P3.set(MOTOR7[0], SHAFT + FRAME_R + 0.22 + e, MOTOR7[2]); P2.set(MOTOR7[0], P3.y + 1.15, MOTOR7[2] - 0.05);
        if (key !== cableKey) { cableKey = key; cable.set(P0, P1, P2, P3, r); }
        pBeads.clear(); qBeads.clear();
        if (tidy) for (k = 0; k < 8; k++) {
          n = 0.03 + Math.sqrt(clamp(q.working / 16, 0, 1.4)) * 0.045; along(cable.points, ((k + 0.5) / 8 + s.phase / 360 * 0.5) % 1, tmp); tmp.x -= r + n * 0.7; pBeads.at(tmp, n);
          n = 0.03 + Math.sqrt(clamp(q.reactive / 12, 0, 1.4)) * 0.045; along(cable.points, (k + 0.5) / 8 + 0.045 * Math.sin(spin), tmp); tmp.x += r + n * 0.7; qBeads.at(tmp, n);
        }
        pBeads.done(); qBeads.done();
        // The stronger the magnetising current, the stronger this turning field.
        glow.forEach(function (o, i) { var a = spin + i * Math.PI; o.visible = tidy; o.position.set(0, 0.2 * Math.cos(a), 0.2 * Math.sin(a)); o.material.opacity = clamp(q.magnetising / 10, 0, 1) * 0.72; });
        digits(meter, fmt(q.amps, 1), true);
        put(title, tidy ? 'Power factor ' + fmt(q.pf, 2) + ' lagging' : 'Apart for viewing only');
        tri.draw(q.working, q.reactive, 0, ['P ' + fmt(q.p) + ' W', 'Q ' + fmt(q.q) + ' var', 'S ' + fmt(q.va) + ' VA']);
        cells[0].set('Line', fmt(q.amps, 1) + ' A', q.amps / 20, 's'); cells[1].set('Working', fmt(q.working, 1) + ' A', q.working / 20, 'p'); cells[2].set('Magnetising', fmt(q.magnetising, 1) + ' A', q.magnetising / 20, 'q');
        tags[0].text = 'Supply ' + fmt(q.amps, 1) + ' A'; tags[1].text = running ? 'Conveyor ' + s.load + '% load' : 'Conveyor stopped'; tags[2].text = 'Magnetising ' + fmt(q.magnetising, 1) + ' A'; tags[3].text = running ? 'Clutch closed' : 'Clutch open';
        tags.forEach(function (t) { t.off = t.apart ? e < 0.9 : !tidy; });
        return [s.phase, s.load, q.amps, q.working, q.magnetising, q.p, q.q, q.va, q.pf];
      };
    }

    /* ================= LESSON-AC-08 ================= */
    function correctionFactory() {
      slab(-3.35, 3.65, -1.75, 2.0);
      var B = board(BOARD8[0], BOARD8[1], 1.2, 2.6, 0.8), i, face8 = screen(480, 1004), fh = 2.26, fy = 1.36, handleY = fy - 0.2 * fh; face(B.door, 1.06, fh, face8.t, 0.58, fy, 0.0275);
      var handle = isolator(B.door, 0.58, handleY), lock = group('padlock', B.door); lock.position.set(0.8, handleY - 0.13, 0.12);
      add(lock, [box(0.15, 0.13, 0.06, 0.015, 0, -0.1, 0, '#c9a23a'), ring('z', 0.045, 0.014, 0, -0.03, 0, '#d2d7da', Math.PI), rod('z', 0.018, 0.02, 0, -0.1, 0.035, '#2a3035', 12)], M.metal, 'lockBody'); face(lock, 0.23, 0.31, tx.lockTag, 0.03, -0.33, 0.01).name = 'lockTag';
      target(B.g, 'board', 1.26, 2.7, 0.9, 0, 1.33, 0.02);

      /* incoming supply: three conductors, one above the other */
      var g = group('incoming'), x0 = -3.0, x1 = BOARD8[0] - 0.6;
      add(g, [box(0.3, 2.62, 0.5, 0.03, x0, 1.31, 0, '#7b878e'), box(0.44, 0.06, 0.64, 0.02, x0, 0.03, 0, '#4a555c')], M.paint, 'supplyPost'); face(g, 0.24, 0.64, tx.supply, x0, 0.72, 0.256);
      WIRES.forEach(function (y, n) { add(g, rod('x', WIRE_R, x1 - x0, (x0 + x1) / 2, y, 0, WIRE_COLOURS[n]), M.rubber, 'supplyWire' + n); });
      add(g, WIRES.reduce(function (l, y) { return l.concat([0, 0.06, 0.12].map(function (q) { return rod('x', 0.12 - q * 0.3, 0.035, x0 + 0.18 + q, y, 0, '#8c3a26'); }), rod('x', 0.09, 0.07, x1 - 0.02, y, 0, '#2a3035')); }, []), M.plastic, 'insulators');

      /* clamp meter. In its own frame the jaw ring lies in the YZ plane, the body hangs along -Y and the display faces +X */
      var lcd = screen(384, 176), cm = group('clampMeter'), orange = '#d9531f'; cm.position.set(CLAMP[0], CLAMP[1], CLAMP[2]); cm.rotation.y = -CLAMP_YAW * RAD;
      add(cm, [ring('x', JAW, JAW_R, 0, 0, 0, orange), box(0.17, 0.2, 0.44, 0.05, 0, -JAW - 0.1, 0, orange), box(0.19, 0.74, 0.42, 0.06, 0, -JAW - 0.52, 0, '#39464e'), box(0.06, 0.18, 0.05, 0.015, 0, -JAW - 0.12, 0.24, '#2a3035')], M.plastic, 'clampBody'); add(cm, box(0.115, 0.13, 0.014, 0.004, 0, JAW, 0, '#c3c9cc'), M.metal, 'jawTips');
      var f = face(cm, 0.36, 0.2, lcd.t, 0.1, -JAW - 0.34, 0, true); f.rotation.y = Math.PI / 2; f.name = 'clampDisplay'; add(cm, [rod('x', 0.1, 0.035, 0.105, -JAW - 0.63, 0, '#20272b'), box(0.02, 0.035, 0.13, 0.006, 0.126, -JAW - 0.63, 0.02, '#eceeef')], M.plastic);

      /* two parallel branches out of the right side of the board */
      function run(name, paths) { var o = group(name); paths.forEach(function (p, n) { add(o, tube(p, WIRE_R * 0.9, WIRE_COLOURS[n]), M.rubber, name + n); }); return o; }
      var bx = BOARD8[0] + 0.6, loadPaths = [], bankPaths = [];
      for (i = 0; i < 3; i++) { var up = (1 - i) * 0.13, out = (i - 1) * 0.07; loadPaths.push([[bx, 0.95 + up, 0.15], [bx + 0.35, 1.0 + up, 0.18], [bx + 0.85, 1.3 + up * 0.7, 0.75], [1.28, 1.24 + up * 0.5, 1.2 + out], [1.5, LOAD8[1] + FRAME_R + 0.12, 1.25 + out]]); bankPaths.push([[bx, 2.05 + up, -0.12], [bx + 0.22, 2.05 + up, -0.16], [0.75, 2.02 + up, -0.78], [1.06, 2.02 + up, BANK[1]]]); }
      run('loadWires', loadPaths); var bankWires = run('bankWires', bankPaths);
      function trail(p) { return new T.CatmullRomCurve3(p.map(vec), false, 'centripetal').getSpacedPoints(40); }
      var lineTrail = [new T.Vector3(x0 + 0.42, WIRES[2], 0), new T.Vector3(x1 - 0.1, WIRES[2], 0)], loadTrail = trail(loadPaths[2]), bankTrail = trail(bankPaths[2]), flow = beads('currentBeads', 16, '#ffd24a');
      add(scene, [0.82, 0.95, 1.08].map(function (y) { return rod('x', 0.075, 0.05, bx + 0.015, y, 0.15, '#2a3035'); }).concat([1.92, 2.05, 2.18].map(function (y) { return rod('x', 0.075, 0.05, bx + 0.015, y, -0.12, '#2a3035'); })), M.plastic, 'glands');

      /* capacitor bank: open rack, two shelves, six cans. Each can has a bleed resistor across its terminals and a stage lamp */
      g = group('capacitorBank'); g.position.set(BANK[0], 0, BANK[1]); var steel = '#8b979e', W2 = 0.75, rack = [], q;
      [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { rack.push(box(0.07, 2.45, 0.07, 0.012, a * (W2 - 0.035), 1.225, b * 0.3, steel)); }); });
      [0.27, 1.32, 2.42].forEach(function (y) { rack.push(box(2 * W2, 0.05, 0.67, 0.012, 0, y, 0, steel)); }); rack.push(box(2 * W2, 2.3, 0.025, 0.008, 0, 1.28, -0.32, '#c3cacf')); add(g, rack, M.paint, 'bankRack');
      add(g, box(0.1, 0.42, 0.2, 0.02, -W2 + 0.09, 2.03, 0, '#2a3035'), M.plastic, 'bankTerminals');
      var cans = [], cool = new T.Color('#b3bdc3'), warm = new T.Color('#e8891c');
      for (i = 0; i < CANS; i++) {
        var o = group('can' + (i + 1), g), y = i < 3 ? 1.345 : 0.295, skin = mat({ color: '#b3bdc3', vertexColors: false, metalness: 0.75, roughness: 0.34, emissive: '#ff8a1a', emissiveIntensity: 0 }), lens = mat({ color: '#6b4a22', vertexColors: false, roughness: 0.25, emissive: '#ffa21f', emissiveIntensity: 0 });
        o.position.set(-0.47 + (i % 3) * 0.47, y, 0.02); add(o, rod('y', 0.185, 0.58, 0, 0.31, 0, '#ffffff', 40), skin, 'canBody'); add(o, [ring('y', 0.18, 0.014, 0, 0.6, 0, '#d2d7da'), ring('y', 0.18, 0.014, 0, 0.022, 0, '#d2d7da'), rod('y', 0.018, 0.12, -0.08, 0.68, 0, '#d9b65a', 12), rod('y', 0.018, 0.12, 0.08, 0.68, 0, '#d9b65a', 12)], M.metal);
        add(o, [rod('y', 0.04, 0.06, -0.08, 0.63, 0, '#8c3a26'), rod('y', 0.04, 0.06, 0.08, 0.63, 0, '#8c3a26')], M.plastic); add(o, [rod('x', 0.034, 0.13, 0, 0.75, 0, '#e4d6b4', 16), rod('x', 0.036, 0.018, -0.03, 0.75, 0, '#6b4a2a', 16), rod('x', 0.036, 0.018, 0.03, 0.75, 0, '#6b4a2a', 16)], M.plastic, 'bleedResistor'); add(o, tube([[-0.08, 0.72, 0], [-0.1, 0.75, 0], [0, 0.75, 0], [0.1, 0.75, 0], [0.08, 0.72, 0]], 0.009, '#c3c9cc'), M.metal);
        (function (n) { var t = tex(canvas(128, 128, function (c, w) { c.fillStyle = '#f2f3f2'; c.fillRect(0, 0, w, w); c.strokeStyle = '#26343c'; c.lineWidth = 7; c.strokeRect(6, 6, w - 12, w - 12); words(c, String(n), 64, 68, 92, '#1b2429'); }), true); made.push(t); face(o, 0.19, 0.19, t, 0, 0.34, 0.19); })(i + 1);
        add(o, rod('z', 0.03, 0.03, 0, 0.14, 0.19), lens, 'stageLamp', false); cans.push({ g: o, skin: skin, lens: lens });
      }
      target(g, 'bank', 1.56, 2.5, 0.8, 0, 1.22, 0.02);

      /* loads. A tap on the load changes nothing: the lesson's own Factory load control does that */
      var mg = group('motorLoad'), m = motor(LOAD8); mg.add(m.g); var lx = LOAD8[0], lz = LOAD8[2]; add(mg, [rod('x', 0.17, 0.1, lx + 1.0, SHAFT, lz, '#c98f35', 40)], M.metal, 'couplingMotor');
      var tick = group('couplingMark', mg); tick.position.set(lx + 1.0, SHAFT, lz); add(tick, box(0.104, 0.03, 0.07, 0.005, 0, 0.165, 0, '#2c1f0c'), M.plastic);
      var pump = group('drivenMachine', mg), wheel = group('drivenShaft', pump); wheel.position.set(lx + 1.11, SHAFT, lz); add(wheel, [rod('x', 0.17, 0.1, 0, 0, 0, '#8f979c', 40), rod('x', 0.06, 0.2, 0.12, 0, 0, '#c3c9cc')], M.metal); add(wheel, box(0.104, 0.03, 0.07, 0.005, 0, 0.165, 0, '#2c1f0c'), M.plastic);
      add(pump, [box(0.44, 0.62, 0.62, 0.08, lx + 1.44, 0.6, lz, '#b0622c'), box(0.52, 0.12, 0.74, 0.02, lx + 1.44, 0.06, lz, '#4a555c'), box(0.3, 0.18, 0.4, 0.03, lx + 1.44, 0.24, lz, '#8f4c1f'), rod('y', 0.12, 0.14, lx + 1.44, 0.97, lz, '#8f4c1f')], M.paint, 'compressor'); add(pump, [-0.2, -0.07, 0.07, 0.2].map(function (a) { return box(0.46, 0.035, 0.66, 0.01, lx + 1.44, 0.62 + a, lz, '#b0622c'); }), M.paint);
      var hg = group('heaterLoad'), hot = mat({ roughness: 0.55, metalness: 0.3, emissive: '#ff4a10', emissiveIntensity: 0 }); hg.position.set(lx, 0, lz);
      add(hg, [box(1.44, 0.98, 0.04, 0.015, 0, 0.55, -0.3, '#9aa5ab'), box(1.44, 0.06, 0.64, 0.02, 0, 1.03, 0, '#b4bcc1'), box(1.44, 0.06, 0.64, 0.02, 0, 0.09, 0, '#b4bcc1'), box(0.06, 0.98, 0.64, 0.02, -0.69, 0.55, 0, '#b4bcc1'), box(0.06, 0.98, 0.64, 0.02, 0.69, 0.55, 0, '#b4bcc1'), box(0.36, 0.17, 0.34, 0.03, 0, 1.14, 0, '#6b7880'), box(1.3, 0.05, 0.5, 0.01, 0, 0.03, 0, '#4a555c')], M.paint, 'heaterCase');
      add(hg, [0.3, 0.55, 0.8].map(function (y) { return rod('x', 0.05, 1.26, 0, y, 0.02, '#8f7f70'); }), hot, 'elements'); var grille = []; for (i = 0; i < 9; i++) grille.push(rod('y', 0.012, 0.9, -0.6 + i * 0.15, 0.55, 0.29, '#c3c9cc', 10)); var screenG = group('heaterGuard', hg); add(screenG, grille.concat([0.12, 0.98].map(function (y) { return rod('x', 0.016, 1.32, 0, y, 0.29, '#c3c9cc', 10); })), M.metal);

      // Solid things that do nothing when tapped. They stop a tap reaching the bank or board behind them.
      target(mg, 'none', 2.0, 1.3, 0.98, lx, SHAFT + 0.04, lz); target(pump, 'none', 0.62, 1.05, 0.76, lx + 1.42, 0.52, lz); target(hg, 'none', 1.46, 1.24, 0.7, 0, 0.62, 0); target(cm, 'none', 0.3, 1.3, 0.75, 0, -0.55, 0);

      function paintDoor(on, fitted, stages) {
        var k = [on, fitted, stages].join(); if (face8.key === k) return; face8.key = k; var c = face8.c, w = face8.w, live = on ? '#b3261e' : '#7d8a92';
        function line(pts, colour, width) { c.strokeStyle = colour; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); pts.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.stroke(); }
        c.fillStyle = '#e4e8ea'; c.fillRect(0, 0, w, face8.h); c.strokeStyle = '#59666e'; c.lineWidth = 7; c.strokeRect(10, 10, w - 20, face8.h - 20); words(c, 'SWITCHBOARD', w / 2, 62, 50, '#1b2429');
        line([[34, 390], [120, 390]], '#b3261e', 12); line(on ? [[120, 390], [210, 390]] : [[120, 390], [190, 322]], '#1b2429', 14); line([[214, 390], [290, 390]], live, 12); line([[290, 210], [290, 540]], live, 20);
        line([[290, 230], [440, 230]], fitted ? (stages ? '#b45f00' : '#7d8a92') : '#c3cacf', 12); line([[290, 520], [440, 520]], live, 12);
        words(c, 'Incoming', 92, 440, 32, '#1b2429'); words(c, 'Isolator', 160, 282, 32, '#1b2429'); words(c, 'Bank', 382, 188, 36, fitted ? '#1b2429' : '#7d8a92'); words(c, 'Load', 382, 478, 36, '#1b2429'); words(c, 'ON', w / 2, 588, 32, '#1b2429'); words(c, 'OFF', w / 2 - 146, 704, 32, '#1b2429'); face8.t.needsUpdate = true;
      }

      /* overlay */
      var tri = new Triangle(), seen = node('div', 'fc-note', panel, 'Seen by the supply'), cells = [new Cell(), new Cell(), new Cell()], idle = node('div', 'fc-note', panel, 'Isolated: no current');
      tags.push({ row: 0, main: true, at: function () { return new T.Vector3(-2.6, WIRES[0], 0.05); } }, { row: 0, main: true, key: 'board', at: function () { return handle.visible && lock.visible ? world(lock, 0.03, -0.2, 0.02) : world(B.door, 0.58, 2.45, 0.03); } }, { row: 0, main: true, key: 'bank', at: function () { return world(g, 0, 2.4, 0.33); } },
        { row: 1, main: true, at: function () { return world(cm, 0.1, -JAW - 0.8, 0); } }, { row: 1, main: true, at: function () { return new T.Vector3(lx, 0.36, lz + 0.42); } }, { row: 1, text: 'Bleed resistor', bleed: true, at: function () { return world(cans[3].g, 0, 0.75, 0.03); } },
        { row: 0, text: 'Copper busbars', apart: true, at: function () { return world(B.g, 0.2, 1.7, -0.18); } }, { row: 0, text: 'Capacitor cans', apart: true, can: true, at: function () { return world(cans[1].g, 0, 0.5, 0.19); } }, { row: 1, text: 'Bleed resistor', apart: true, can: true, at: function () { return world(cans[3].g, 0, 0.75, 0.03); } });

      function pfWords(d) { return d.pf3.toFixed(d.pf3 >= 0.995 && d.side !== 'unity' ? 3 : 2) + (d.side === 'unity' ? '' : ' ' + d.side); }
      function left(d) { return d.charge < 0.01 ? 'under 1%' : Math.round(d.charge * 100) + '%'; }
      function verdict(s, d) {
        if (s.job === 'before') return 'No bank fitted: pf ' + pfWords(d); if (s.job === 'fit') return 'Isolated and locked before fitting'; if (s.job === 'off') return 'Switched off but still charged';
        return (d.net < -0.005 ? 'Overcorrected' : d.pf3 < AIM ? 'More correction needed' : 'Target reached') + ': pf ' + pfWords(d);
      }
      parts = {
        board: B, clamp: cm, handle: handle, lock: lock, cans: cans, bank: g, flow: flow, motor: m, heater: hg, wires: bankWires, hot: hot, pump: pump, trails: [lineTrail, loadTrail, bankTrail],
        size: function (W, H, small) {
          var w = small ? W : Math.round(clamp(W * 0.31, 208, 244)), h = small ? 104 : H, most = [30, 27, 30]; place(panel, small ? 0 : W - w, small ? H - h : 0, w, h);
          if (small) { place(title, 9, 5, w - 18, 18); cells.forEach(function (c, n) { c.size(9 + n * (w - 10) / 3, 27, (w - 10) / 3 - 10, 8); }); tri.size(0, 0, 0, 0, most); }
          else { place(title, 13, 12, w - 26, 37); var base = h - 186; place(seen, 13, 52, w - 26, 17); tri.size(13, 72, w - 26, Math.max(40, base - 78), most); place(idle, 13, 78, w - 26, 17); cells.forEach(function (c, n) { c.size(13, base + n * 61, w - 26, 8); }); }
          parts.small = small; seen.style.display = small ? 'none' : ''; return { right: small ? 0 : w, top: 38, bottom: (small ? h : 0) + 38 };
        },
        hull: function (e) { return [[-3.42, -0.2, 2.06], [3.72, -0.2, 2.06], [-3.42, -0.2, -1.8], [3.72, -0.2, -1.8], [-3.2, 2.66, 0.25], [-0.95, 2.66, 0.4], [0.3, 2.66, -0.4], [3.45, 2.5, -1.2], [1, 2.5, -1.2], [-0.95, 2.6, 0.4 + 1.2 * e]]; },
        target: new T.Vector3(0, 1, 0), acts: {
          // The same next steps as the lesson's own buttons. The job ends at 'off' with the bank still charged, so a tap there does nothing. Each job starts from the beginning, so a bank just switched off shows its full charge.
          board: function (s) { return s.job === 'off' ? {} : { job: JOBS[JOBS.indexOf(s.job) + 1], phase: 0 }; }, bank: function (s) { return s.job === 'run' ? { stages: (s.stages + 1) % (CANS + 1) } : {}; }, none: function () { return {}; }
        }
      };

      show = function (s, d, dt, jump, e) {
        var on = !!d.on, fitted = s.job !== 'before', settled = fitted && d.place >= 1, used = d.bank > 0 ? clamp(Math.round(s.stages), 0, CANS) : 0, tidy = e < 0.02, heat = s.load === 'heat', t = s.phase * RAD, k; moving = false;
        B.door.rotation.y = -100 * RAD * e; handle.rotation.z = on ? 0 : Math.PI / 2; lock.visible = !on; paintDoor(on, settled, used);
        g.visible = fitted; g.position.x = BANK[0] + (1 - d.place) * 1.1; bankWires.visible = settled; // no wires until the bank is in place
        cans.forEach(function (c, n) {
          c.g.position.z = 0.02 + 0.62 * e; var part = s.job === 'off' ? d.charge : n < used ? 1 : 0; c.skin.color.copy(cool).lerp(warm, part * 0.85); c.skin.emissiveIntensity = part * 0.12; c.lens.emissiveIntensity = n < used ? 1.8 : 0; // the lamp means switched in, never safe or dead
        });
        mg.visible = !heat; hg.visible = heat; hot.emissiveIntensity = heat && on ? 1.5 : 0; m.core.visible = !tidy; m.cowl.position.x = -0.4 * e; m.top.position.y = 0; screenG.position.z = 0.4 * e;
        m.spin.rotation.x = tick.rotation.x = on ? t : 0; pump.position.x = s.load === 'idle' ? 0.2 : 0; wheel.rotation.x = on && s.load === 'work' ? t : 0; // idling: uncoupled, so only the motor turns
        // Red phase currents at this instant. Line current is always load current plus bank current.
        var iLoad = on ? d.loadAmps * Math.cos(t - Math.acos(clamp(d.load.pf, -1, 1))) : 0, iBank = on ? -d.bankAmps * Math.sin(t) : 0, iLine = iLoad + iBank; parts.now = [iLine, iLoad, iBank]; flow.clear();
        function rock(trail, count, amps) { var len = trail.length === 2 ? trail[0].distanceTo(trail[1]) : 1.6; for (k = 0; k < count; k++) flow.at(along(trail, (k + 0.5) / count + clamp(amps / 60, -1.2, 1.2) * 0.17 / len, tmp), 0.062); }
        if (on && tidy) { rock(lineTrail, 5, iLine); rock(loadTrail, 4, iLoad); if (used) rock(bankTrail, 3, iBank); } flow.done();
        digits(lcd, d.line.toFixed(1), true);

        var good = on && d.net > -0.005 && d.pf3 >= AIM, tone = good ? 'good' : s.job === 'before' ? 'ink' : on ? 'warn' : 'bad'; put(title, tidy ? (W < 340 && on ? verdict(s, d).split(':')[0] : verdict(s, d)) : 'Apart for viewing only'); title.style.color = 'var(--' + (tidy ? tone : 'ink') + ')';
        if (on) {
          cells[0].set('Supply', d.line.toFixed(1) + ' A', d.line / 70, d.line > d.was + 0.05 ? 'bad' : 's', d.was / 70, 'was ' + d.was.toFixed(1) + ' A'); cells[1].set('Power factor', pfWords(d).split(' ')[0], d.pf3, good ? 'good' : 'warn', AIM, d.side); cells[2].set('Reactive', fix(Math.abs(d.net), 1) + ' kvar', Math.abs(d.net) / 30, d.net < -0.005 ? 'bad' : 'q', undefined, d.side === 'leading' ? 'leading' : 'from supply');
        } else if (s.job === 'off') { cells[0].set('Supply', '0 A', 0, 's', undefined, 'isolated'); cells[1].set('Charge', d.charge < 0.01 ? '<1%' : left(d), d.charge, 'bad', undefined, 'draining'); cells[2].set('Warning', 'Hands off', 1, 'bad', undefined, 'prove dead'); }
        else { cells[0].set('Supply', '0 A', 0, 's', undefined, 'not proof'); cells[1].set('Isolator', 'Locked off', 1, 'bad', undefined, 'padlock on'); cells[2].set('Load side', 'Proved dead', 1, 'good', undefined, 'incoming live'); }
        if (!parts.small) { mark(on); if (on) tri.draw(d.load.p, d.net, d.loadQ > 0.01 && d.bank > 0 ? d.loadQ : 0, ['P ' + d.load.p + ' kW', 'Q ' + fix(Math.abs(d.net), 1) + ' kvar', 'S ' + fix(d.kva, 1) + ' kVA']); } else mark(false, true);

        function tag(n, text, alert) { tags[n].text = text; tags[n].alert = !!alert; }
        var narrow = W < 340; tag(0, on ? 'Supply' : narrow ? 'Live' : 'Still live', !on); tag(1, on ? (narrow ? 'Board' : 'Switchboard') : 'Locked off', !on); tag(2, s.job === 'off' ? 'Charge ' + left(d) : s.job === 'run' ? 'Bank ' + d.bank + ' kvar' : small ? 'Bank' : 'Capacitor bank', s.job === 'off'); tag(3, 'Clamp ' + d.line.toFixed(1) + ' A'); tag(4, (narrow ? d.load.name.replace(' motors', '') : d.load.name) + (on ? ' ' + d.loadAmps.toFixed(1) + ' A' : ' off'));
        tags.forEach(function (q, n) { q.off = q.apart ? e < 0.9 || q.can && !fitted : n === 2 ? !fitted || !tidy && s.job !== 'off' : q.bleed ? s.job !== 'off' || !tidy : !tidy && on && n !== 3; });
        return [on ? s.phase : 0, s.job, s.load, d.bank, used, d.place, d.charge, d.line, d.loadAmps, d.bankAmps, d.net, d.pf3];
      };
      function mark(live, hide) { panel.getElementsByTagName('svg')[0].style.display = live ? '' : 'none'; idle.style.display = live || hide ? 'none' : ''; }
    }

    /* ---------- lights and look ---------- */
    var key = new T.DirectionalLight(), fill = new T.DirectionalLight(), rim = new T.DirectionalLight(), envs = {}, style = 0, small = false;
    key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 5.5; sc.bottom = -5.5; sc.near = 1; sc.far = 26; scene.add(key, fill, rim);
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      var look = LOOKS[next]; style = next;
      if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure; stage.className = 'fc-stage ' + look.css; stage.style.background = look.back;
      lamp(key, look.key); lamp(fill, look.fill); lamp(rim, look.rim); M.under.opacity = look.floor; M.blob.opacity = look.blob;
    }

    /* ---------- name tags. One fixed row above and one below, in left to right order, so leader lines do not cross ---------- */
    var pt = new T.Vector3(), W = 0, H = 0, pad = { right: 0, top: 0, bottom: 0 }, TAG = 26;
    function onScreen(p) { pt.copy(p).project(camera); return [(pt.x + 1) / 2 * W, (1 - pt.y) / 2 * H, pt.z]; }
    function buildOverlay() { tags.forEach(function (t) { t.el = node('div', 'fc-tag', layer); t.line = shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.3 }, svg); t.dot = shape('circle', { r: 3.4, fill: '#ffc34a', stroke: '#14232b', 'stroke-width': 1.2 }, svg); }); }
    function layout(labels) {
      [0, 1].forEach(function (row) {
        var x0 = 6, x1 = W - pad.right - 6, gap = small ? 4 : 5, edge, list = tags.filter(function (t) { return t.row === row && labels && !t.off; });
        list.forEach(function (t) { t.el.style.display = ''; put(t.el, t.text); t.el.classList.toggle('fc-alert', !!t.alert); if (t.size !== t.text) { t.size = t.text; t.w = t.el.offsetWidth; } t.at2 = onScreen(t.at()); });
        function wide() { return list.reduce(function (n, t) { return n + t.w + gap; }, -gap); }
        while (list.length > 1 && wide() > x1 - x0) { var drop = list.filter(function (t) { return !t.main; }).pop() || list.filter(function (t) { return !t.alert; }).pop() || list[list.length - 1]; list.splice(list.indexOf(drop), 1); }
        tags.forEach(function (t) { if (t.row === row) { t.on = list.indexOf(t) >= 0; t.el.style.display = t.line.style.display = t.dot.style.display = t.on ? '' : 'none'; } });
        list.sort(function (a, b) { return a.at2[0] - b.at2[0]; }); edge = x0; list.forEach(function (t) { t.x = Math.max(edge, t.at2[0] - t.w / 2); edge = t.x + t.w + gap; });
        edge = x1; list.slice().reverse().forEach(function (t) { t.x = Math.min(t.x, edge - t.w); edge = t.x - gap; });
        list.forEach(function (t) {
          t.y = row ? H - pad.bottom + 6 : 6; t.el.style.transform = 'translate(' + t.x.toFixed(1) + 'px,' + t.y + 'px)'; var p = t.at2;
          t.line.setAttribute('d', 'M' + clamp(p[0], t.x + 6, t.x + t.w - 6).toFixed(1) + ' ' + (row ? t.y : t.y + TAG) + 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)); t.dot.setAttribute('cx', p[0].toFixed(1)); t.dot.setAttribute('cy', p[1].toFixed(1));
        });
      });
    }

    /* ---------- framing: one outline covers every load, stage and job, so only Explode moves the camera ---------- */
    var fitDist = 10, fitTarget = new T.Vector3(), probeCam = new T.PerspectiveCamera(27, 1, 0.5, 120), framed = false, turn = 0, turnLeft = 0, dirtySize = true;
    function homeward() { return HOME.clone().applyAxisAngle(AXIS, -turn * RAD); }
    function fit(e) {
      var pts = parts.hull(e).map(vec), halfW = Math.max(0.3, 1 - (pad.right + 12) / W), halfH = Math.max(0.25, 1 - (pad.top + pad.bottom + 8) / H), aim = parts.target.clone(), dist = 14, v = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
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
      dirtySize = false; W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return; small = W < 560; pad = parts.size(W, H, small); title.style.fontSize = W < 340 ? '12.5px' : ''; tags.forEach(function (t) { t.el.style.padding = small ? '0 6px' : ''; t.size = ''; }); // measure the names again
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
      var goal = view.exploded ? 1 : 0;
      if (explode !== goal) { var step = dt / 0.9; explode = jump || Math.abs(goal - explode) <= step ? goal : explode + (goal > explode ? step : -step); reframe(smooth(explode)); }
      if (homeNext) {
        homeNext = false; turnLeft = 0; var from = camera.position.clone(), old = controls.target.clone(); reframe(smooth(explode), true);
        glide = jump ? null : { t: 0, dir: from.clone().sub(old).normalize(), len: from.distanceTo(old), target: old };
      }
      var was = moving, sig = show(s, d, dt, jump, smooth(explode)).concat(view.labels !== false).join('|'); began = true;
      if (moving || was || sig !== signature) { signature = sig; dirty = true; }
      if (glide) { // ease home, and give way as soon as the user takes hold
        glide.t = Math.min(1, glide.t + dt / 0.6); var g = smooth(glide.t), home = homeward(), way = glide.dir.clone().lerp(home, g); if (way.lengthSq() < 0.01) way.copy(home);
        controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(way.normalize(), glide.len + (fitDist - glide.len) * g); dirty = true; if (glide.t >= 1) glide = null;
      }
      controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > 2.4) { pt.copy(controls.target).sub(fitTarget).multiplyScalar(2.4 / pan - 1); controls.target.add(pt); camera.position.add(pt); dirty = true; }
      if (!dirty) return; dirty = false; // a paused, untouched picture keeps its last frame
      scene.updateMatrixWorld(); camera.updateMatrixWorld(); renderer.render(scene, camera); layout(view.labels !== false);
    }

    /* ---------- taps ---------- */
    var ray = new T.Raycaster();
    function tap(x, y, w, h, s, d) {
      if (!alive || !began || lost || !s || !d || !isFinite(x) || !isFinite(y)) return {};
      x *= W / (w > 0 ? w : W); y *= H / (h > 0 ? h : H); if (x < 0 || y < 0 || x > W - pad.right || y > H - pad.bottom + 38) return {};
      // A name tag works too, with a 44 px target around it.
      for (var i = 0; i < tags.length; i++) { var t = tags[i]; if (t.on && t.key && x >= t.x - 2 && x <= t.x + t.w + 2 && Math.abs(y - t.y - TAG / 2) <= 22) return parts.acts[t.key](s, d); }
      camera.updateMatrixWorld(); scene.updateMatrixWorld(); ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera);
      var hit = ray.intersectObjects(proxies.filter(shown), false)[0];
      return hit ? parts.acts[hit.object.userData.key](s, d) : {};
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

    try { if (seven) conveyorFactory(); else correctionFactory(); buildOverlay(); } catch (error) { dispose(); throw error; } // the lab reports it and shows its drawn view
    watcher = window.ResizeObserver ? new ResizeObserver(onSize) : null; if (watcher) watcher.observe(host); window.addEventListener('resize', onSize);
    controls.addEventListener('change', onChange); el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);
    return { update: update, reset: function () { homeNext = true; dirty = true; }, dispose: dispose, tap: tap };
  };
})();
