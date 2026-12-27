/* LESSON-AC-10, LESSON-AC-11 and LESSON-AC-12 Studio v1. Distribution rigs, original procedural geometry on local Three.js r188.
   window.createDistribution(host, id) -> { update(s, d, view, dt), reset(), dispose(), tap(x, y, w, h, s, d) }, or null when 3D is not available.
   id is 'ac-10' (supply and load winding blocks), 'ac-11' (switchboard, MEN link and broken neutral) or 'ac-12' (earth fault loop).
   s is the lesson store, d is spec.model(s), view = { style: 1|2|3, labels, exploded, cutaway, reduced }, dt is seconds.

   FOR THE INTEGRATOR
   1. Load studio/vendor/three.js, then rigs/distribution.js, before the lesson opens.
   2. In each lab:  rig: { studio: { make: 'createDistribution' }, ... }.  Leave cutaway out: none of the three uses it.
   3. tap takes CSS pixels from the top left of the stage, with the stage size in CSS pixels. It returns a plain lesson patch and never writes to the store.
        AC-10  S1 or S2 { arr }, any E block { arr }, S3 { bank }. A miss gives {}.
        AC-11  the joint in use, or anywhere else in the picture { joint: next }. The other joint { where }, or { where, joint: 'r5' } from a good neutral.
        AC-12  a loop part { seg: 1 to 6 }. A miss gives { seg: 0 }, the whole loop.
   4. The name buttons in the picture are 44 px high and are found by tap(). They are not DOM buttons and the overlay is hidden from screen readers,
      so keep the lab's own controls, readout and description. They are the keyboard and screen reader route.
   5. No loop, clock, timer or store access in here. AC motion comes only from s.phase. dt only eases links, units, camera and Explode. view.reduced makes those instant.
   6. Every value shown comes from s and d. No supply voltage is written in this file.
   7. AC-12 follows the lab's 3D words: the picture is held just before the breaker trips, so it uses d.amps and d.frame, not the 2D tab's clock.

   Explode takes covers and cores off for a look inside. The picture then counts as isolated: nothing glows and no charge moves.
   Illustrative teaching model, not to scale, not a wiring or test procedure and not for live work. Conductor colours are the Australian ones used in the labs. */
(function () {
  'use strict';
  var T = window.THREE, RAD = Math.PI / 180, TAU = Math.PI * 2, ROOT3 = Math.sqrt(3);

  /* ---------- small helpers ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrap(deg) { return ((deg + 180) % 360 + 360) % 360 - 180; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function toward(now, goal, step) { return Math.abs(goal - now) <= step ? goal : now + (goal > now ? step : -step); }
  function fix(v, n) { return String(Number((v + 1e-9).toFixed(n))); }
  function volts(v) { return Math.round(v) + ' V'; }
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
  function ball(r, x, y, z, colour) { var g = new T.SphereGeometry(r, 18, 12); g.translate(x, y, z); return colour ? tint(g, colour) : g; }
  // Straight runs with rounded corners. The number of points depends only on the number of corners, so a run can be reshaped in place.
  function bend(points, radius) {
    var p = points.map(vec), out = [p[0]], STEPS = 6;
    for (var i = 1; i < p.length - 1; i++) {
      var a = p[i - 1].clone().sub(p[i]), b = p[i + 1].clone().sub(p[i]), r = Math.min(radius, a.length() * 0.48, b.length() * 0.48);
      a.normalize().multiplyScalar(r).add(p[i]); b.normalize().multiplyScalar(r).add(p[i]);
      for (var k = 0; k <= STEPS; k++) { var t = k / STEPS, v = 1 - t; out.push(new T.Vector3().addScaledVector(a, v * v).addScaledVector(p[i], 2 * v * t).addScaledVector(b, t * t)); }
    }
    out.push(p[p.length - 1]); return out;
  }
  // Round tube with one ring at each point. set() writes the arrays in place.
  function Tube(points, r, sides) {
    var N = points.length, S = sides || 12, g = new T.BufferGeometry(), index = [], i, j;
    for (i = 0; i < N - 1; i++) for (j = 0; j < S; j++) { var a = i * (S + 1) + j, b = a + S + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * (S + 1) * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N * (S + 1) * 3), 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(N * (S + 1) * 2), 2)); g.setIndex(index);
    this.geometry = g;
    this.set = function (pts) {
      var pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, up = new T.Vector3(0.13, 0.31, 0.94), side = new T.Vector3(), t = new T.Vector3(), o = 0, run = 0;
      for (i = 0; i < N; i++) {
        if (i) run += pts[i].distanceTo(pts[i - 1]);
        t.copy(pts[Math.min(N - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]); if (t.lengthSq() < 1e-12) t.set(1, 0, 0); t.normalize();
        up.addScaledVector(t, -up.dot(t)); if (up.lengthSq() < 1e-6) up.set(0.6, 0.8, 0).addScaledVector(t, -(0.6 * t.x + 0.8 * t.y)); up.normalize(); side.crossVectors(t, up);
        for (j = 0; j <= S; j++, o++) {
          var c = Math.cos(TAU * j / S), s = Math.sin(TAU * j / S), nx = up.x * c + side.x * s, ny = up.y * c + side.y * s, nz = up.z * c + side.z * s;
          nor.setXYZ(o, nx, ny, nz); pos.setXYZ(o, pts[i].x + nx * r, pts[i].y + ny * r, pts[i].z + nz * r); uv.setXY(o, j / S, run);
        }
      }
      pos.needsUpdate = nor.needsUpdate = uv.needsUpdate = true; g.computeBoundingSphere();
    };
    this.set(points);
  }
  function tube(points, r, sides) { return new Tube(points, r, sides).geometry; }
  // A winding. axis 'x' or 'y', starting and ending on the +z side.
  function helix(axis, x, y, z, radius, from, to, turns) {
    var out = [], count = turns * 20;
    for (var k = 0; k <= count; k++) { var a = k * 18 * RAD, u = from + (to - from) * k / count, p = radius * Math.sin(a), q = radius * Math.cos(a); out.push(axis === 'y' ? new T.Vector3(x + p, y + u, z + q) : new T.Vector3(x + u, y + p, z + q)); }
    return out;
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
  function plate(lines, w, h, size) {
    return tex(canvas(w, h, function (c) {
      c.fillStyle = '#eceeed'; c.fillRect(0, 0, w, h); c.strokeStyle = '#31404a'; c.lineWidth = 7; c.strokeRect(9, 9, w - 18, h - 18);
      lines.forEach(function (t, i) { words(c, t, w / 2, h * (i + 0.5 + 0.04) / lines.length + (lines.length > 1 ? (i ? -10 : 10) : 0), size, '#1b2429'); });
    }), true);
  }
  function textures(id) {
    var rnd = mulberry(23), out = {
      wood: tex(canvas(1024, 512, function (c, w, h) {
        c.fillStyle = '#b98d5c'; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 520; i++) {
          var y = rnd() * h; c.strokeStyle = rnd() < 0.6 ? 'rgba(96,58,24,' + (0.05 + rnd() * 0.13) + ')' : 'rgba(255,226,180,' + (0.04 + rnd() * 0.1) + ')';
          c.lineWidth = 0.6 + rnd() * 2.2; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + rnd() * 14 - 7, w * 0.7, y + rnd() * 14 - 7, w, y + rnd() * 8 - 4); c.stroke();
        }
        [128, 256, 384].forEach(function (y) { c.fillStyle = 'rgba(52,30,10,.55)'; c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(255,232,196,.3)'; c.fillRect(0, y + 2, w, 1.5); });
      }), true),
      grain: tex(canvas(256, 256, function (c, w, h) {
        c.fillStyle = '#909090'; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 8000; i++) { var g = rnd() * 255 | 0; c.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',.2)'; c.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); }
      }), false, 2, 2),
      blob: tex(canvas(256, 256, function (c, w, h) {
        var g = c.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, 126); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      }), true),
      laminate: tex(canvas(256, 8, function (c, w, h) { // steel sheets on edge
        for (var i = 0; i < 32; i++) { var g = 158 + rnd() * 60 | 0; c.fillStyle = 'rgb(' + g + ',' + (g + 2) + ',' + (g + 5) + ')'; c.fillRect(i * 8, 0, 8, h); c.fillStyle = '#2a2d30'; c.fillRect(i * 8, 0, 1.6, h); }
      }), true),
      earth: tex(canvas(64, 64, function (c, w, h) { // green with a yellow spiral
        c.fillStyle = '#1b8a40'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe14d';
        for (var i = -1; i < 2; i++) { c.beginPath(); c.moveTo(0, i * h + 6); c.lineTo(w, (i + 1) * h + 6); c.lineTo(w, (i + 1) * h + 30); c.lineTo(0, i * h + 30); c.closePath(); c.fill(); }
      }), true, 1, 3.2)
    };
    if (id === 'ac-10') {
      ['S1', 'S2', 'S3', 'E1', 'E2', 'E3'].forEach(function (n) { out[n] = plate([n], 256, 112, 84); }); out.isolator = plate(['SUPPLY', 'ISOLATOR'], 256, 160, 46);
    } else {
      out.supply = plate(['SUPPLY'], 320, 128, 66); out.soil = tex(canvas(128, 128, function (c, w, h) {
        c.fillStyle = '#6b4a2c'; c.fillRect(0, 0, w, h); for (var i = 0; i < 1500; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(40,24,10,.4)' : 'rgba(186,140,92,.35)'; c.fillRect(rnd() * w, rnd() * h, 2.6, 2.6); }
      }), true);
      if (id === 'ac-11') out.dial = tex(canvas(512, 440, function (c, w, h) { // 0 to 500 V over 100 degrees, the same sweep as the needle
        c.fillStyle = '#fbfbf7'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1b2429';
        for (var v = 0; v <= 500; v += 50) {
          var a = (v / 5 - 50) * RAD, big = v % 100 === 0, r0 = big ? 276 : 292; c.lineWidth = big ? 8 : 5; c.beginPath(); c.moveTo(256 + r0 * Math.sin(a), 392 - r0 * Math.cos(a)); c.lineTo(256 + 314 * Math.sin(a), 392 - 314 * Math.cos(a)); c.stroke();
          if (big) words(c, String(v), 256 + 236 * Math.sin(a), 392 - 236 * Math.cos(a), 44, '#1b2429');
        }
        words(c, 'V ~', 256, 300, 54, '#1b2429');
      }), true);
      else out.spark = tex(canvas(128, 128, function (c) {
        function star(r, colour) { c.fillStyle = colour; c.beginPath(); for (var i = 0; i < 16; i++) { var q = i % 2 ? r * 0.42 : r, a = i * Math.PI / 8; c.lineTo(64 + q * Math.cos(a), 64 + q * Math.sin(a)); } c.closePath(); c.fill(); }
        star(62, '#a34a00'); star(54, '#ffc21a'); star(30, '#ffffff');
      }), true);
    }
    return out;
  }

  /* ---------- studio reflections and looks. These match rigs/bench.js so every Studio lesson shares one light ---------- */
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
      css: 'ds-dark ds-sjg',
      back: 'radial-gradient(115% 105% at 50% 46%,transparent 48%,rgba(0,20,22,.82) 100%),radial-gradient(48% 15% at 50% 82%,rgba(118,190,184,.34) 0,rgba(60,140,138,.16) 52%,transparent 100%),radial-gradient(34% 30% at 88% 30%,rgba(213,182,118,.13) 0,transparent 100%),radial-gradient(56% 58% at 50% 40%,rgba(38,142,142,.72) 0,rgba(8,104,107,.5) 42%,transparent 100%),linear-gradient(#002e31 0,#004c50 46%,#004549 62%,#002a2d 72%,#003f42 86%,#00292c 100%)',
      env: 0.62, exposure: 1.05, key: ['#fff5e6', 2.6, [-5.5, 7.5, 5.5]], fill: ['#d3e6e4', 0.5, [5, 2, 9]], rim: ['#d5b676', 1.6, [6, 3.4, -8]], floor: 0.6, blob: 0.95
    },
    2: { // Light Studio
      css: 'ds-light', back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      env: 0.72, exposure: 1.02, key: ['#fff3e4', 2.3, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.8, [6, 2, 8]], rim: ['#e2ebf7', 1, [5, 5, -8]], floor: 0.26, blob: 0.6
    },
    3: { // Graphite and Copper
      css: 'ds-dark', back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      env: 0.6, exposure: 1.05, key: ['#fff3e4', 2.4, [-4.5, 8, 6.5]], fill: ['#dbe8ff', 0.5, [6, 2, 8]], rim: ['#e2ebf7', 1.9, [5, 5, -8]], floor: 0.5, blob: 0.92
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : 3; }

  var RED = '#c22a2f', BLUE = '#24418f', WHITE = '#f4f6f7', BLACK = '#24292d', BRASS = '#d9b65a', STEEL = '#c3c9cc', DARK = '#2c373d', HOT = '#ffd24a';
  var STAGE = { // where the camera starts and what it aims at
    'ac-10': { home: [0.3, 0.92, 1], target: [0, 0.5, 0], label: 'Interactive 3D bench with three supply winding blocks and three load winding blocks joined by three lines' },
    'ac-11': { home: [0.2, 0.28, 1], target: [0, 1.7, 0], label: 'Interactive 3D switchboard with an MEN link, two neutral joints and three loads with voltmeters' },
    'ac-12': { home: [0.16, 0.3, 1], target: [0, 1.4, 0], label: 'Interactive 3D earth fault loop with a supply transformer, switchboard, cable and appliance' }
  };

  window.createDistribution = function (host, id) {
    // Null tells the lab to use its own labelled Canvas view.
    if (!T || !host || !STAGE[id]) return null;
    var lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* ---------- stage and overlay ---------- */
    var FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif', css = document.createElement('style');
    css.textContent = '.ds-stage{position:absolute;inset:0;overflow:hidden}.ds-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}.ds-stage div{box-sizing:border-box}' +
      '.ds-chip,.ds-tag,.ds-panel{position:absolute;left:0;top:0;font:600 13px/1.25 ' + FONT + '}' +
      '.ds-chip{height:44px;border-radius:7px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-weight:700;padding:0 3px;white-space:nowrap}.ds-chip small{font:600 12.5px/1.2 ' + FONT + '}' +
      '.ds-tag{white-space:nowrap;padding:3px 7px;border-radius:5px;font-size:12px;will-change:transform}.ds-panel{padding:5px 9px;overflow:hidden;white-space:nowrap}' +
      '.ds-row{display:flex;justify-content:space-between;align-items:center;gap:8px;height:19px;font-weight:700}.ds-note{font-size:12.5px;font-weight:600}.ds-row b{font-size:15px}.ds-cols{display:flex;gap:12px}.ds-cols>div{flex:1 1 0;min-width:0}.ds-word{font-size:12px;height:16px}' +
      '.ds-bar{position:relative;height:10px;margin:3px 0;border-radius:2px;overflow:hidden;background:var(--track);box-shadow:inset 0 0 0 1px var(--edge)}.ds-bar i{position:absolute;left:0;top:0;bottom:0;width:100%;transform-origin:0 50%}.ds-bar u{position:absolute;top:0;bottom:0;left:0;width:3px;background:currentColor}' +
      '.ds-stage{--good:#93e2b4;--warn:#ffb08f;--low:#a9c8ff;--fill:#4fae78;--bad:#d9583c;--cool:#5d8fe0;--ze:#c98a3a;--track:#39444b;--edge:rgba(255,255,255,.35);--hot:#8a4718;--line:#d99a6c;color:#f1e9e2}' +
      '.ds-light{--good:#1c6b3a;--warn:#a3222c;--low:#24418f;--fill:#5fae7d;--bad:#d06a5a;--cool:#7090d0;--ze:#d29a4c;--track:#dfe5e8;--edge:rgba(30,40,48,.45);--hot:#a5490f;--line:#3a444c;color:#1b2126}.ds-sjg{--line:#d5b676;--hot:#00696e;color:#f5f4f0}' +
      '.ds-dark :is(.ds-chip,.ds-tag,.ds-panel){background:rgba(14,18,22,.92);box-shadow:inset 0 0 0 1px rgba(214,140,88,.5)}.ds-light :is(.ds-chip,.ds-tag,.ds-panel){background:rgba(255,255,255,.95);box-shadow:inset 0 0 0 1px rgba(30,40,48,.34)}.ds-sjg :is(.ds-chip,.ds-tag,.ds-panel){background:rgba(28,28,28,.93);box-shadow:inset 0 0 0 1px rgba(213,182,118,.62)}' +
      '.ds-stage .ds-chip.ds-hot{background:var(--hot);color:#fff;box-shadow:inset 0 0 0 2px var(--line)}.ds-stage .ds-chip.ds-bad{background:#8c2a1c;color:#fff;box-shadow:inset 0 0 0 2px #ffbe50}.ds-stage .ds-tag.ds-bad{background:#7a1f6c;color:#fff}.ds-good{color:var(--good)}.ds-warn{color:var(--warn)}.ds-low{color:var(--low)}' +
      '.ds-lines{position:absolute;inset:0;width:100%;height:100%;overflow:visible;color:var(--line)}';
    var stage = document.createElement('div'), el = renderer.domElement, NS = 'http://www.w3.org/2000/svg'; stage.className = 'ds-stage';
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', STAGE[id].label);
    function node(tag, name, parent, text) { var o = document.createElement(tag); if (name) o.className = name; if (text) o.textContent = text; parent.appendChild(o); return o; }
    function shape(tag, attrs, parent) { var o = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { o.setAttribute(k, attrs[k]); }); parent.appendChild(o); return o; }
    function put(o, text) { if (o.textContent !== text) o.textContent = text; }
    function mark(o, name, on) { o.classList.toggle(name, !!on); }
    host.appendChild(css); host.appendChild(stage); stage.appendChild(el);
    var layer = node('div', 'ds-layer', stage); layer.setAttribute('aria-hidden', 'true'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    var svg = shape('svg', { 'class': 'ds-lines' }, layer), panel = node('div', 'ds-panel', layer), PANEL = 84;
    function rowOf(parent) { return node('div', 'ds-row', parent || panel); }
    // Bars are scaled, not resized, so a new value never moves the layout.
    function bar(parent, count) {
      var o = node('div', 'ds-bar', parent), fills = [], i; for (i = 0; i < count; i++) fills.push(node('i', '', o)); var tick = node('u', '', o);
      return { fill: function (n, from, share, colour) { fills[n].style.background = colour; fills[n].style.transform = 'translateX(' + (clamp(from, 0, 1) * 100).toFixed(2) + '%) scaleX(' + clamp(share, 0, 1).toFixed(4) + ')'; }, tick: function (share) { tick.style.left = 'calc(' + (clamp(share, 0, 1) * 100).toFixed(2) + '% - 1.5px)'; }, hideTick: function () { tick.style.display = 'none'; } };
    }

    /* ---------- renderer, camera, controls ---------- */
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 90), AXIS = new T.Vector3(0, 1, 0), HOME = vec(STAGE[id].home).normalize();
    var controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.5;
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* ---------- materials ---------- */
    var tx = textures(id), all = [], made = [];
    function keep(m) { all.push(m); return m; }
    function mat(o) { o.vertexColors = o.vertexColors !== false; return keep(new T.MeshStandardMaterial(o)); }
    function basic(o) { o.toneMapped = false; return keep(new T.MeshBasicMaterial(o)); }
    function insulation(colour) { return mat({ color: colour, vertexColors: false, roughness: 0.42, metalness: 0.02 }); }
    function copper() { return keep(new T.MeshPhysicalMaterial({ color: '#c9713f', metalness: 1, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.14, emissive: '#ff8a2a', emissiveIntensity: 0 })); }
    var M = {
      wood: mat({ map: tx.wood, vertexColors: false, roughness: 0.62, metalness: 0 }), plastic: mat({ roughness: 0.48, metalness: 0.02, bumpMap: tx.grain, bumpScale: 0.25 }),
      paint: mat({ roughness: 0.42, metalness: 0.35, bumpMap: tx.grain, bumpScale: 0.2 }), metal: mat({ roughness: 0.28, metalness: 1 }), copper: copper(),
      iron: mat({ map: tx.laminate, vertexColors: false, color: '#aeb4ba', metalness: 0.8, roughness: 0.42 }),
      red: insulation(RED), white: insulation(WHITE), blue: insulation(BLUE), black: insulation(BLACK), teal: insulation('#0c8f9c'), warn: insulation('#d8303a'),
      earth: mat({ map: tx.earth, vertexColors: false, roughness: 0.45, metalness: 0.02 }),
      edgeDark: basic({ color: '#39464e', side: T.BackSide }), edgeLight: basic({ color: '#98a4ab', side: T.BackSide }),
      dot: basic({ color: HOT }), dotEdge: basic({ color: '#3a1602', side: T.BackSide }),
      blob: basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false }), floor: keep(new T.ShadowMaterial({ opacity: 0.4, depthWrite: false }))
    };
    function add(group, list, material, cast) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : list, material); m.castShadow = cast !== false; m.receiveShadow = true; group.add(m); return m; }
    function group(name, parent) { var g = new T.Group(); g.name = name; (parent || scene).add(g); return g; }
    function face(parent, w, h, map, x, y, z) { var m = add(parent, new T.PlaneGeometry(w, h), mat({ map: map, vertexColors: false, roughness: 0.5 }), false); m.position.set(x, y, z); return m; }
    // An insulated conductor. White gets a dark edge and black a light one, so both read on every look.
    function wire(parent, name, points, r, colour) {
      var t = new Tube(points, r, 12), m = add(parent, t.geometry, M[colour]), rim = null; m.name = name;
      if (colour === 'white' || colour === 'black') { rim = new Tube(points, r * 1.3, 12); add(parent, rim.geometry, colour === 'white' ? M.edgeDark : M.edgeLight, false).receiveShadow = false; }
      return { mesh: m, points: points, set: function (p) { this.points = p; t.set(p); if (rim) rim.set(p); } };
    }
    function bench(w, z0, z1) {
      var g = group('bench'), d = z1 - z0, z = (z0 + z1) / 2, top = new T.BoxGeometry(w, 0.13, d), edge = '#9da4a9'; top.translate(0, -0.065, z); add(g, top, M.wood).name = 'benchTop';
      add(g, [box(w + 0.1, 0.17, 0.08, 0.02, 0, -0.085, z1 + 0.04, edge), box(w + 0.1, 0.17, 0.08, 0.02, 0, -0.085, z0 - 0.04, edge), box(0.08, 0.17, d, 0.02, w / 2 + 0.04, -0.085, z, edge), box(0.08, 0.17, d, 0.02, -w / 2 - 0.04, -0.085, z, edge)], M.metal);
      var feet = []; [-1, 1].forEach(function (x) { [z0 + 0.3, z1 - 0.3].forEach(function (q) { feet.push(rod('y', 0.14, 0.17, 0.16, x * (w / 2 - 0.3), -0.24, q, '#24292d')); }); }); add(g, feet, M.plastic);
      var blob = new T.Mesh(new T.PlaneGeometry(w * 1.42, d * 1.5), M.blob); blob.rotation.x = -Math.PI / 2; blob.position.set(0, -0.318, z); blob.renderOrder = -2; g.add(blob);
      var floor = new T.Mesh(new T.PlaneGeometry(40, 40), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.32; floor.receiveShadow = true; floor.renderOrder = -3; g.add(floor);
    }
    // Charge dots with a thin dark edge. Alternating current makes them rock to and fro.
    function dots(count, r) {
      var a = new T.InstancedMesh(new T.SphereGeometry(r, 14, 10), M.dot, count), b = new T.InstancedMesh(new T.SphereGeometry(r * 1.24, 14, 10), M.dotEdge, count), m = new T.Matrix4(), q = new T.Vector3(), n = 0;
      [a, b].forEach(function (o) { o.frustumCulled = false; o.count = 0; scene.add(o); made.push(o); }); a.name = 'charge';
      return {
        mesh: a, clear: function () { n = 0; },
        along: function (pts, gap, swing) { // swing runs from -1 to 1. Plus is forward along the points.
          var total = 0, j, i = 1, run = 0; for (j = 1; j < pts.length; j++) total += pts[j].distanceTo(pts[j - 1]);
          var many = Math.max(1, Math.round(total / gap)); gap = total / many;
          for (var k = 0; k < many && n < count; k++) {
            var at = (k + 0.5 + 0.45 * swing) * gap; while (i < pts.length - 1 && run + pts[i].distanceTo(pts[i - 1]) < at) { run += pts[i].distanceTo(pts[i - 1]); i++; }
            var len = pts[i].distanceTo(pts[i - 1]); q.copy(pts[i - 1]).lerp(pts[i], len ? (at - run) / len : 0); m.makeTranslation(q.x, q.y, q.z); a.setMatrixAt(n, m); b.setMatrixAt(n, m); n++;
          }
        },
        done: function () { a.count = b.count = n; a.visible = b.visible = n > 0; a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true; }
      };
    }
    // Boxes that only the tap test sees.
    var proxies = [], proxyMat = basic({ color: '#fff' });
    function target(parent, key, w, h, d, x, y, z) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), proxyMat); m.position.set(x, y, z); m.visible = false; m.name = 'tap-' + key; m.userData.key = key; parent.add(m); proxies.push(m); return m; }
    function chip(row, key, name, spot, small) { var c = { row: row, key: key, name: name, spot: spot, hasSmall: small !== false }; chips.push(c); return c; }
    function tag(text, at, more) { var t = { text: text, at: at }; Object.keys(more || {}).forEach(function (k) { t[k] = more[k]; }); tags.push(t); return t; }
    // A laminated E core that lifts out of its winding, on a fixed bottom piece. w is the outside width.
    function transformer(g, x, y, z, w, tall) {
      var half = w / 2 - 0.11, bottom = new T.BoxGeometry(w, 0.2, 0.5), core = group('core', g); bottom.translate(x, y + 0.1, z); add(g, bottom, M.iron);
      var parts = [[w, 0.2, y + 0.3 + tall, 0], [0.22, tall, y + 0.2 + tall / 2, -half], [0.22, tall, y + 0.2 + tall / 2, half], [0.38, tall, y + 0.2 + tall / 2, 0]].map(function (p) { var b = new T.BoxGeometry(p[0], p[1], 0.5); b.translate(x + p[3], p[2], z); return b; });
      add(core, parts, keepIron()).name = 'eCore';
      add(g, rod('y', 0.335, 0.335, tall - 0.06, x, y + 0.2 + tall / 2, z, '#e3d3a8', 36), M.plastic); return core;
    }
    var ironTwo = null; function keepIron() { return ironTwo || (ironTwo = mat({ map: tx.laminate, color: '#aeb4ba', metalness: 0.8, roughness: 0.42 })); }
    // The earth electrode: a copper-clad rod in a tub of soil.
    function electrode(x, z, from) {
      var g = group('electrode'), soil = new T.BoxGeometry(0.8, 0.2, 0.5); add(g, [box(0.92, 0.2, 0.62, 0.04, x, 0.1, z, '#5b666c')], M.paint); soil.translate(x, 0.115, z); add(g, soil, mat({ map: tx.soil, vertexColors: false, roughness: 0.95 }));
      add(g, rod('y', 0.035, 0.035, 0.46, x, 0.4, z, '#ffffff'), M.copper); add(g, box(0.13, 0.1, 0.13, 0.02, x, 0.53, z, BRASS), M.metal);
      wire(g, 'electrodeWire', bend([from, [from[0], 0.53, from[2] + 0.18], [x, 0.53, z]], 0.16), 0.04, 'earth');
    }

    /* ---------- what each lesson supplies: show, plus hull, size, act and miss in parts ---------- */
    var show = null, parts = null, chips = [], tags = [], moving = false;

    /* ================= LESSON-AC-10: supply set S1 to S3 at the back, load set E1 to E3 at the front ================= */
    function windingBlocks() {
      bench(8.2, -2.55, 2.55);
      var X = [-2.2, 0, 2.2], ROW = [-1.68, 1.68], TZ = [-0.9, 0.9], TY = 1.24, DX = 0.42, units = [[], []], links = [], i;
      function terminal(list, x, z, r) { list.stand.push(rod('y', 0.075, 0.06, TY - 0.12, x, (TY - 0.12) / 2, z, r ? '#e4e7e2' : '#d5d9d3')); list.brass.push(rod('y', 0.1, 0.1, 0.12, x, TY - 0.06, z, BRASS), rod('y', 0.055, 0.055, 0.16, x, TY + 0.02, z, '#e8cf86')); }
      function stand(parent, x, z, r) { var l = { stand: [], brass: [] }; terminal(l, x, z, r); add(parent, l.stand, M.plastic); return add(parent, l.brass, M.metal); }
      function lead(parent, pts, material) { return add(parent, tube(bend(pts, 0.1), 0.036, 10), material); }

      ROW.forEach(function (z, r) {
        var way = r ? -1 : 1, tz = TZ[r];
        X.forEach(function (x, k) {
          var fixed = group((r ? 'loadBase' : 'supplyBase') + (k + 1)), g = group((r ? 'load' : 'supply') + (k + 1)), glow = copper(), o = { group: g, glow: glow };
          stand(fixed, x - DX, tz, r).name = 'terminalA'; stand(g, x + DX, tz, r).name = 'terminalB';
          if (!r) { // a transformer output winding on its core
            add(g, box(1.62, 0.1, 0.92, 0.03, x, 0.05, z, DARK), M.paint); o.lift = transformer(g, x, 0.1, z, 1.5, 0.98);
            var pts = helix('y', x, 0.4, z, 0.4, 0, 0.78, 9); add(g, tube(pts, 0.041, 10), glow).name = 'winding';
            face(o.lift, 0.5, 0.2, tx['S' + (k + 1)], x, 1.38, z + 0.253); var P = pts[0], Q = pts[pts.length - 1];
            function ends(a, b, material) { var s = group(material === M.warn ? 'crossed' : 'straight', g); lead(s, [P.toArray(), [x + a * DX, P.y + 0.1, tz - 0.22], [x + a * DX, TY - 0.14, tz - 0.08]], material); lead(s, [Q.toArray(), [x + b * DX, Q.y, tz - 0.24], [x + b * DX, TY - 0.1, tz - 0.08]], material); return s; }
            o.straight = ends(-1, 1, M.copper); if (k === 2) o.crossed = ends(1, -1, M.warn); // the start of winding 3 moves to the other terminal
            o.start = add(g, new T.SphereGeometry(0.07, 18, 12), basic({ color: '#ffffff' }), false); o.start.name = 'windingStart'; o.start.position.set(x - DX, 0.86, tz + 0.1);
          } else { // a load element under a lift-off guard
            add(g, [box(1.62, 0.1, 0.92, 0.03, x, 0.05, z, '#35535d'), box(1.5, 0.3, 0.05, 0.02, x, 0.24, z + 0.42, '#5f8794')], M.paint);
            add(g, [rod('x', 0.21, 0.21, 1.14, x, 0.56, z, '#dccdaf'), box(0.08, 0.6, 0.3, 0.02, x - 0.6, 0.36, z, '#e4e7e2'), box(0.08, 0.6, 0.3, 0.02, x + 0.6, 0.36, z, '#e4e7e2')], M.plastic);
            var coil = helix('x', x, 0.56, z, 0.245, -0.5, 0.5, 10); o.glow = mat({ roughness: 0.5, metalness: 0.6, emissive: '#ff5a14', emissiveIntensity: 0 }); add(g, tint(tube(coil, 0.03, 8), '#8f8078'), o.glow).name = 'element';
            face(g, 0.52, 0.22, tx['E' + (k + 1)], x, 0.24, z + 0.448);
            lead(g, [coil[0].toArray(), [x - 0.52, 0.86, z - 0.1], [x - DX, TY - 0.12, tz + 0.07]], M.copper); lead(g, [coil[coil.length - 1].toArray(), [x + 0.52, 0.86, z - 0.1], [x + DX, TY - 0.12, tz + 0.07]], M.copper);
            o.lift = group('guard', g); var list = []; [-0.72, 0.72].forEach(function (q) { [-0.36, 0.36].forEach(function (w) { list.push(rod('y', 0.026, 0.026, 0.86, x + q, 0.53, z + w, '#7fa2ad')); }); list.push(rod('z', 0.026, 0.026, 0.76, x + q, 0.96, z, '#7fa2ad')); });
            for (i = 0; i < 6; i++) list.push(rod('x', 0.016, 0.016, 1.46, x, 0.96, z - 0.36 + i * 0.144, '#9fbac2')); add(o.lift, list, M.paint);
          }
          target(fixed, (r ? 'E' : 'S') + (k + 1), 1.7, 1.55, 1.85, x, 0.78, (z + tz) / 2 - way * 0.05); units[r].push(o);
        });

        /* two sets of teal straps. One lifts off before the other one seats */
        var y = TY + 0.07, high = y + 0.3, out = tz + way * 0.3, set = { star: group('star' + r), delta: group('delta' + r) };
        function A(k) { return [X[k] - DX, y, tz]; } function B(k) { return [X[k] + DX, y, tz]; }
        function strap(parent, pts, colour) { var g = group('strap', parent); add(g, tube(bend(pts, 0.14), 0.058, 12), M[colour || 'teal']); [pts[0], pts[pts.length - 1]].forEach(function (p) { add(g, rod('y', 0.1, 0.1, 0.05, p[0], p[1], p[2], BRASS), M.metal); }); return g; }
        function star(count) { var g = group('starBar' + count, set.star), legs = []; for (var k = 0; k < count; k++) legs.push(tube(bend([B(k), [X[k] + DX, high, tz], [X[k] + DX, high, out]], 0.1), 0.058, 12)); legs.push(tube([vec([X[0] + DX - 0.05, high, out]), vec([X[count - 1] + DX + 0.05, high, out])], 0.058, 12)); add(g, legs.map(function (q) { return tint(q); }), M.tealTint); for (k = 0; k < count; k++) add(g, rod('y', 0.1, 0.1, 0.05, B(k)[0], y, tz, BRASS), M.metal); return g; }
        M.tealTint = M.tealTint || mat({ color: '#0c8f9c', roughness: 0.42, metalness: 0.02 });
        set.three = star(3); if (!r) set.two = star(2);
        strap(set.delta, [B(0), [(B(0)[0] + A(1)[0]) / 2, y + 0.12, tz], A(1)]); strap(set.delta, [B(1), [(B(1)[0] + A(2)[0]) / 2, y + 0.12, tz], A(2)]);
        set.close = strap(set.delta, [B(2), [B(2)[0], high, tz], [B(2)[0], high, out], [A(0)[0], high, out], [A(0)[0], high, tz], A(0)]);
        if (!r) { // left open at the last corner: the strap stops short of S1
          set.open = group('openCorner', set.delta); var stop = [A(0)[0] + 0.62, high, out]; add(set.open, tube(bend([B(2), [B(2)[0], high, tz], [B(2)[0], high, out], stop], 0.14), 0.058, 12), M.warn); add(set.open, [ball(0.085, stop[0], stop[1], stop[2], BRASS), rod('y', 0.1, 0.1, 0.05, B(2)[0], y, tz, BRASS)], M.metal);
        }
        links.push(set);
      });

      /* three lines from the supply set to the load set */
      var lines = ['red', 'white', 'blue'].map(function (c, k) { var x = X[k] - DX, g = group('line' + (k + 1)); wire(g, 'L' + (k + 1), bend([[x, TY + 0.04, TZ[0]], [x, 0.74, -0.42], [x, 0.74, 0.42], [x, TY + 0.04, TZ[1]]], 0.2), 0.06, c); return g; });

      /* where S3 was: an empty outline */
      var edge = new T.BoxGeometry(1.62, 1.4, 0.92), ghost = new T.LineSegments(new T.EdgesGeometry(edge), keep(new T.LineBasicMaterial({ color: '#e2505a', toneMapped: false }))); edge.dispose(); ghost.position.set(X[2], 0.72, ROW[0]); ghost.name = 'emptyPlace'; scene.add(ghost);

      /* simulated supply isolator */
      var g = group('isolator'), ix = -3.62; add(g, [box(0.62, 1.02, 0.5, 0.05, ix, 0.55, 0, '#5f7884'), box(0.68, 0.06, 0.56, 0.02, ix, 0.03, 0, DARK)], M.paint); face(g, 0.5, 0.31, tx.isolator, ix, 0.84, 0.253);
      add(g, rod('z', 0.19, 0.19, 0.03, ix, 0.42, 0.26, '#ffd23a'), M.plastic); var knob = group('handle', g); knob.position.set(ix, 0.42, 0.31); add(knob, [rod('z', 0.12, 0.1, 0.08, 0, 0, 0, '#a81f27'), box(0.075, 0.32, 0.07, 0.02, 0, 0, 0.05, RED)], M.plastic);
      add(g, rod('y', 0.1, 0.1, 0.05, ix, 1.08, 0, STEEL), M.metal); var lamp = mat({ color: '#6e2a26', vertexColors: false, roughness: 0.25, emissive: '#ff2a18', emissiveIntensity: 0 }), dome = new T.SphereGeometry(0.08, 24, 12, 0, TAU, 0, Math.PI / 2); dome.translate(ix, 1.1, 0); add(g, dome, lamp, false);

      /* overlay */
      var NAMES = { y: 'Star', d: 'Delta' }, STATE = { full: 'Fitted', out: 'Removed', rev: 'Reversed' };
      var cS = chip(0, 'S1', 'Supply set', function () { return new T.Vector3(X[0], 1.35, ROW[0] + 0.25); }), c3 = chip(0, 'S3', 'Unit S3', function () { return new T.Vector3(X[2], 1.2, ROW[0] + 0.25); }), cE = chip(0, 'E1', 'Load set', function () { return new T.Vector3(X[1], 0.24, ROW[1] + 0.45); });
      ['S1', 'S2', 'S3'].forEach(function (n, k) { units[0][k].tag = tag(n, function () { return new T.Vector3(X[k], 1.6 + explodeNow, ROW[0]); }, {}); });
      ['E1', 'E2', 'E3'].forEach(function (n, k) { tag(n, function () { return new T.Vector3(X[k], 0.98, ROW[1] + 0.3); }, { below: true }); });
      var lineTags = [0, 1, 2].map(function (k) { return tag('L' + (k + 1), function () { return new T.Vector3(X[k] - DX, 0.76, 0); }, { main: true }); });
      var gapTag = tag('Gap', function () { return new T.Vector3(X[0] - DX + 0.3, TY + 0.37, TZ[0] + 0.3); }, { main: true, warn: true }), isoTag = tag('Isolated', function () { return new T.Vector3(ix, 1.2, 0); }, { main: true });
      var r1 = rowOf(), title = node('span', '', r1), read = node('b', '', r1), note = node('div', 'ds-row ds-note', panel), room = bar(panel, 2), use = node('div', 'ds-row ds-note', panel);
      function k1(x) { return (Math.abs(x - Math.round(x)) < 0.05 ? String(Math.round(x)) : x.toFixed(1)) + ' kVA'; }
      function message(s, d) { // the lesson's own words
        if (d.state === 'open') return 'Open delta: three line volts, less capacity';
        if (d.state === 'lost') return 'Not open delta: L3 has lost its supply';
        if (d.state === 'loop') return 'Do not close: ' + volts(d.gap) + ' across the corner';
        if (d.state === 'uneven') return 'Winding 3 reversed: line volts are uneven';
        return 'Supply winding ' + volts(d.sourceVolts) + ', load phase ' + volts(d.loadVolts);
      }
      function flip(d, n) { var pair = d.arr.split(''); pair[n] = pair[n] === 'y' ? 'd' : 'y'; return { arr: pair.join('') }; }

      var mixNow = [0, 0], gone = 0, explodeNow = 0;
      parts = {
        size: function () { return { top: 50, bottom: PANEL + 2, rows: [4] }; }, // one row of buttons, so a phone keeps room for the blocks
        hull: function (e) { return [[-4.1, -0.2, 2.6], [4.1, -0.2, 2.6], [-4.1, -0.2, -2.6], [4.1, -0.2, -2.6], [-3, 1.75 + 1.15 * e, -1.95], [3, 1.75 + 1.15 * e, -1.95], [-3, 1 + 0.95 * e, 2.05], [3, 1 + 0.95 * e, 2.05]]; },
        act: function (key, s, d) { return key === 'S3' ? { bank: s.bank === 'full' ? 'out' : 'full' } : flip(d, key[0] === 'S' ? 0 : 1); }, miss: function () { return {}; }
      };
      show = function (s, d, view, dt, jump, e) {
        var out = s.bank === 'out', turned = s.bank === 'rev', busy = !!d.moving; explodeNow = 1.1 * e;
        [d.sourceMix, d.loadMix].forEach(function (goal, r) { // the tour moves the links itself. A button press is eased here.
          var step = s.arr === 'tour' ? Math.max(dt / 0.9, 0.06) : dt / 0.9; mixNow[r] = jump ? goal : toward(mixNow[r], goal, step); if (mixNow[r] !== goal) busy = true;
          var L = links[r], m = mixNow[r], up = smooth(m * 2), down = smooth(2 - m * 2), missing = !r && out;
          L.star.visible = m < 0.5; L.star.position.y = 1.0 * up; L.delta.visible = m >= 0.5; L.delta.position.y = 1.0 * down;
          L.three.visible = !missing; if (L.two) L.two.visible = missing; L.close.visible = !missing && !(turned && !r); if (L.open) L.open.visible = turned;
        });
        gone = jump ? (out ? 1 : 0) : toward(gone, out ? 1 : 0, dt / 0.8); if (gone !== (out ? 1 : 0)) busy = true;
        var last = units[0][2], g3 = smooth(gone), size = 1 - 0.92 * smooth(gone * 2 - 1); last.group.visible = gone < 1; last.group.scale.setScalar(size); last.group.position.set(X[2] * (1 - size), 0.9 * g3, ROW[0] * (1 - size) - 0.5 * g3); ghost.visible = gone > 0.5;
        last.straight.visible = !turned; last.crossed.visible = turned; last.start.position.x = X[2] + (turned ? DX : -DX); last.start.material.color.set(turned ? '#ff4a55' : '#ffffff');
        moving = busy;
        var on = !busy && e < 0.02 && d.state !== 'loop'; // links change only with the simulated supply isolated
        units.forEach(function (list, r) { list.forEach(function (o, k) { o.lift.position.y = (r ? 0.95 : 1.1) * e; o.glow.emissiveIntensity = on && (!r || d.ok) && !(!r && k === 2 && out) ? (r ? 1.5 : 0.75) * d.glow[k] : 0; }); });
        lines[2].visible = d.state !== 'lost'; knob.rotation.z = on ? 0 : Math.PI / 2; lamp.emissiveIntensity = on ? 1.7 : 0;
        put(cS.small, NAMES[d.source]); put(cE.small, NAMES[d.load]); put(c3.small, STATE[s.bank] || ''); c3.bad = !d.ok; c3.hot = s.bank !== 'full';
        lineTags[2].text = d.state === 'lost' ? 'L3 lost' : 'L3'; lineTags[2].warn = d.state === 'lost'; units[0][2].tag.off = gone > 0.5;
        gapTag.off = d.state !== 'loop' || busy; gapTag.text = 'Gap ' + volts(d.gap); isoTag.text = on ? 'Supply on' : 'Isolated';
        put(title, NAMES[d.source] + ' supply, ' + NAMES[d.load].toLowerCase() + ' load'); put(read, !on ? 'Isolated' : d.state === 'lost' ? 'L1-L2 ' + volts(d.lines[0]) : d.ok ? 'VL ' + volts(d.lines[0]) : d.lines.map(function (v) { return Math.round(v); }).join('/') + ' V');
        put(note, e > 0.02 ? 'Apart for viewing only: isolated' : message(s, d)); mark(note, 'ds-warn', !d.ok && e <= 0.02);
        var full = Math.max(d.closed, s.demand) || 1; room.fill(0, 0, d.closed / full, 'var(--edge)'); room.fill(1, 0, d.room / full, d.over ? 'var(--bad)' : 'var(--fill)'); room.tick(s.demand / full);
        put(use, !d.ok ? 'Not usable like this. Load asks for ' + k1(s.demand) : 'Supplies ' + k1(d.room) + '. Load ' + k1(s.demand) + (d.over ? ': overloaded' : '')); mark(use, 'ds-warn', !d.ok || d.over);
        return [s.phase, d.arr, d.state, s.bank, d.sourceMix, d.loadMix, s.volts, s.kva, s.demand];
      };
    }

    /* A meter is not needed to know the nominal phase voltage. The three supply arrows are equal and 120 degrees apart, so for any neutral shift
       the mean of the squared load voltages is nominal squared plus shift squared. The lesson keeps the one supply setting. */
    function nominalOf(d) { return Math.sqrt(Math.max(1, (d.volts[0] * d.volts[0] + d.volts[1] * d.volts[1] + d.volts[2] * d.volts[2]) / 3 - d.shift * d.shift)); }

    /* ================= LESSON-AC-11: switchboard on the left, three loads on the right ================= */
    function switchboard() {
      bench(6.9, -0.95, 1.2);
      var Y = [3.0, 2.22, 1.44], NY = 0.86, EY = 0.42, KEY = ['a', 'b', 'c'], LAG = [0, -120, 120], colours = ['red', 'white', 'blue'], JOIN = { up: -2.36, down: -0.5 }, covers = group('covers'), g, i;
      var metal = mat({ roughness: 0.4, metalness: 0.45, emissive: '#b01fa0', emissiveIntensity: 0 }), charge = dots(150, 0.072), heat = [], live = [];

      /* supply entry and enclosure */
      g = group('supply'); add(g, box(0.34, 3.1, 0.62, 0.05, -3.28, 1.75, -0.05, '#5f7884'), M.paint); add(g, box(0.44, 0.24, 0.72, 0.03, -3.28, 0.12, -0.05, DARK), M.paint); face(g, 0.31, 0.13, tx.supply, -3.28, 3.12, 0.263);
      g = group('enclosure'); var L = -2.9, R = -0.08, mid = (L + R) / 2, w = R - L;
      add(g, [box(w, 3.36, 0.06, 0.02, mid, 1.82, -0.42, '#dfe4e6'), box(w, 0.06, 0.5, 0.02, mid, 3.5, -0.2, '#aab4b9'), box(w, 0.06, 0.5, 0.02, mid, 0.14, -0.2, '#aab4b9'), box(0.05, 3.36, 0.42, 0.02, L, 1.82, -0.24, '#aab4b9'), box(0.05, 3.36, 0.42, 0.02, R, 1.82, -0.24, '#aab4b9'), box(w * 0.7, 0.14, 0.5, 0.02, mid, 0.06, -0.2, DARK)], M.paint);

      /* one breaker, one voltmeter and one heater load for each phase */
      var needles = [], marks = [];
      Y.forEach(function (y, n) {
        g = group('phase' + 'ABC'[n]); add(g, [box(0.62, 0.52, 0.3, 0.04, -1.98, y, -0.12, '#39444a'), box(0.11, 0.2, 0.1, 0.02, -2.24, y, 0.03, '#15191c'), box(0.11, 0.2, 0.1, 0.02, -1.72, y, 0.03, '#15191c')], M.plastic);
        var c = group('breakerCover', covers); add(c, [box(0.36, 0.5, 0.12, 0.03, -1.98, y, 0.09, '#e9ece8'), box(0.16, 0.26, 0.03, 0.01, -1.98, y, 0.155, '#c9cec9'), box(0.1, 0.13, 0.13, 0.02, -1.98, y + 0.06, 0.2, '#23292d')], M.plastic);
        wire(g, 'supply' + n, [vec([-3.2, y, 0]), vec([-2.2, y, 0])], 0.05, colours[n]); var out = wire(g, 'active' + n, [vec([-1.76, y, 0]), vec([1.36, y, 0])], 0.05, colours[n]); live.push(out.points);
        /* voltmeter: needle and dial share one scale, 0 to 500 V over 100 degrees */
        add(g, [box(0.74, 0.64, 0.2, 0.05, 0.58, y, 0.13, '#23292d'), box(0.16, 0.5, 0.36, 0.02, 0.58, y, -0.14, '#8b9aa2')], M.plastic); face(g, 0.66, 0.567, tx.dial, 0.58, y, 0.236);
        var py = y + 0.2835 - 0.567 * 392 / 440, m = group('nominalMark', g); m.position.set(0.58, py, 0.24); add(m, box(0.022, 0.07, 0.004, 0.001, 0, 0.43, 0, '#14803c'), M.plastic, false); marks.push(m);
        var q = group('needle', g); q.position.set(0.58, py, 0.25); add(q, [box(0.016, 0.4, 0.008, 0.003, 0, 0.2, 0, '#c22a2f'), rod('z', 0.035, 0.035, 0.02, 0, 0, 0.004, '#23292d')], M.plastic, false); needles.push(q);
        /* heater load: earthed metal case, three elements and a lift-off guard */
        add(g, [box(1.0, 0.6, 0.06, 0.02, 1.86, y, -0.2, '#c3cacd'), box(1.0, 0.05, 0.4, 0.02, 1.86, y + 0.28, -0.02, '#c3cacd'), box(1.0, 0.05, 0.4, 0.02, 1.86, y - 0.28, -0.02, '#c3cacd'), box(0.05, 0.6, 0.4, 0.02, 1.38, y, -0.02, '#aeb6ba'), box(0.05, 0.6, 0.4, 0.02, 2.34, y, -0.02, '#aeb6ba')], metal).name = 'loadCase';
        var hot = mat({ roughness: 0.5, metalness: 0.4, emissive: '#ff4a10', emissiveIntensity: 0 }); heat.push(hot); add(g, [-0.15, 0, 0.15].map(function (o) { return rod('x', 0.032, 0.032, 0.9, 1.86, y + o, 0.05, '#8d7a70'); }), hot);
        c = group('guard', covers); var bars = []; for (i = 0; i < 7; i++) bars.push(rod('y', 0.011, 0.011, 0.54, 1.5 + i * 0.12, y, 0.19, STEEL, 10)); [-0.25, 0.25].forEach(function (o) { bars.push(rod('x', 0.014, 0.014, 0.94, 1.86, y + o, 0.19, STEEL, 10)); }); add(c, bars, M.metal);
        wire(g, 'return' + n, bend([[2.32, y, 0], [2.72, y, 0], [2.72, n < 2 ? Y[n + 1] : NY, 0]], 0.12), 0.045, 'black');
      });
      g = group('loadStand'); add(g, [box(0.07, 3.3, 0.07, 0.02, 1.5, 1.65, -0.27, '#8b979e'), box(0.07, 3.3, 0.07, 0.02, 2.22, 1.65, -0.27, '#8b979e'), box(1.2, 0.07, 0.6, 0.02, 1.86, 0.04, -0.2, DARK)], M.paint);

      /* neutral: loads, load side joint, neutral bar, supply side joint, supply */
      g = group('neutral'); var toBar = wire(g, 'neutralLoads', bend([[2.72, NY + 0.4, 0], [2.72, NY, 0], [JOIN.down + 0.16, NY, 0]], 0.13), 0.055, 'black'); wire(g, 'neutralToBar', [vec([JOIN.down - 0.16, NY, 0]), vec([-0.96, NY, 0])], 0.055, 'black');
      wire(g, 'neutralFromBar', [vec([-1.84, NY, 0]), vec([JOIN.up + 0.16, NY, 0])], 0.055, 'black'); var toSupply = wire(g, 'neutralSupply', [vec([JOIN.up - 0.16, NY, 0]), vec([-3.2, NY, 0])], 0.055, 'black');
      function busbar(y, material, colour) { var b = [box(0.94, 0.16, 0.16, 0.02, -1.4, y, 0, colour)]; add(g, b, material); add(g, [-0.36, -0.18, 0, 0.18, 0.36].map(function (o) { return rod('z', 0.042, 0.042, 0.03, -1.4 + o, y, 0.09, '#8f7a3a', 14); }), M.metal); add(g, [box(0.1, 0.12, 0.3, 0.02, -1.78, y, -0.23, '#24292d'), box(0.1, 0.12, 0.3, 0.02, -1.02, y, -0.23, '#24292d')], M.plastic); }
      busbar(NY, M.metal, BRASS); busbar(EY, metal, '#3f9a5a'); add(g, box(0.12, 0.62, 0.035, 0.01, -1.4, (NY + EY) / 2, 0.125, '#ffffff'), M.copper).name = 'menLink';
      add(g, [NY, EY].map(function (y) { return rod('z', 0.05, 0.05, 0.05, -1.4, y, 0.16, '#e8cf86', 6); }), M.metal);
      var joints = {}; Object.keys(JOIN).forEach(function (key) { // two halves that part when the joint is open
        var o = group('joint-' + key), m = mat({ roughness: 0.35, metalness: 0.7, emissive: '#ff7a10', emissiveIntensity: 0 }); o.position.set(JOIN[key], NY, 0);
        var halves = [-1, 1].map(function (way) { var h = group('half', o); add(h, box(0.17, 0.2, 0.2, 0.025, way * 0.088, 0, 0, '#e2e6e8'), m); add(h, rod('z', 0.045, 0.045, 0.04, way * 0.088, 0, 0.11, '#ffffff', 16), m); return h; });
        joints[key] = { halves: halves, mat: m }; target(o, key, 0.6, 0.5, 0.5, 0, 0, 0);
      });

      /* protective earth */
      g = group('earth'); wire(g, 'earthLoads', bend([[-0.96, EY, 0], [-0.2, EY, 0], [1.86, EY, -0.3], [1.86, Y[0], -0.3]], 0.2), 0.045, 'earth'); electrode(-2.2, 0.72, [-1.72, EY, 0.06]);

      /* overlay */
      var NAME = { good: 'Good', r5: '5 \u03a9', r50: '50 \u03a9', open: 'Open' }, ORDER = ['good', 'r5', 'r50', 'open'], ends = {};
      [['up', 'Supply side joint'], ['down', 'Load side joint']].forEach(function (p) { ends[p[0]] = chip(0, p[0], p[1], function () { return new T.Vector3(JOIN[p[0]], NY - 0.06, 0.12); }); });
      var loadTags = Y.map(function (y, n) { return tag('', function () { return new T.Vector3(1.86, y + 0.3, 0.15); }, { main: true, tight: true }); });
      tag('MEN link', function () { return new T.Vector3(-1.4, 0.64, 0.15); }, { main: true, below: true }); tag('Neutral bar', function () { return new T.Vector3(-1.1, NY + 0.08, 0.08); }, {}); tag('Earth electrode', function () { return new T.Vector3(-2.2, 0.5, 0.72); }, { below: true });
      var metalTag = tag('Earth wire', function () { return new T.Vector3(1.0, 0.42, -0.2); }, { main: true, below: true });
      var cols = node('div', 'ds-cols', panel), cells = ['A', 'B', 'C'].map(function () { var o = node('div', '', cols), a = rowOf(o); a.style.fontSize = '15px'; var b = bar(o, 1), w = node('div', 'ds-word', o); return { read: a, bar: b, word: w }; }), foot = node('div', 'ds-row ds-note', panel), f1 = node('span', '', foot), f2 = node('span', '', foot), f3 = node('span', '', foot);

      function next(s) { return ORDER[(ORDER.indexOf(s.joint) + 1) % 4]; }
      parts = {
        size: function (W, H) { return { top: 6, bottom: PANEL + 50, rows: [H - PANEL - 47] }; },
        hull: function (e) { return [[-3.5, 0, 0.3], [2.85, 0, 0.3], [-3.5, 3.6, -0.3], [2.85, 3.5, -0.3], [-2.7, -0.15, 1.25], [2.6, -0.15, 1.25]].concat(e ? [[-2.2, 3.3, 0.3 + e], [2.4, 3.3, 0.3 + e]] : []); },
        act: function (key, s) { return s.where === key ? { joint: next(s) } : s.joint === 'good' ? { where: key, joint: 'r5' } : { where: key }; },
        miss: function (s) { return { joint: next(s) }; } // the lesson's hint: tap the picture to step the neutral joint
      };
      show = function (s, d, view, dt, jump, e) {
        var apart = e > 0.02, V = nominalOf(d), top = V * ROOT3, hurt = d.metal > 0.5 && !apart; covers.position.z = 1.0 * e; moving = false; charge.clear();
        d.volts.forEach(function (v, n) {
          var hot = v > V + 0.5, cold = v < V - 0.5, share = clamp(v / V, 0, 2), a = function (x) { return (50 - clamp(x, 0, 500) / 5) * RAD; };
          needles[n].rotation.z = a(apart ? 0 : v); marks[n].rotation.z = a(V); heat[n].emissiveIntensity = apart ? 0 : 0.8 * share * share; // heat follows voltage squared
          if (!apart) charge.along(live[n], 0.3, Math.cos((s.phase + LAG[n]) * RAD) * clamp(s[KEY[n]] * share / 20, 0.12, 1));
          loadTags[n].text = 'ABC'[n] + ': ' + s[KEY[n]] + ' A load';
          var c = cells[n]; put(c.read, 'ABC'[n] + '  ' + (apart ? '\u2013' : volts(v))); c.bar.fill(0, 0, apart ? 0 : v / top, hot ? 'var(--bad)' : cold ? 'var(--cool)' : 'var(--fill)'); c.bar.tick(V / top);
          put(c.word, apart ? 'Isolated' : (hot ? 'Above ' : cold ? 'Below ' : 'At ') + volts(V)); mark(c.word, 'ds-warn', hot && !apart); mark(c.word, 'ds-low', cold && !apart); mark(c.word, 'ds-good', !hot && !cold && !apart);
        });
        // Current leaves by the neutral as the loads send it back. It never uses the MEN link here, because the lesson leaves the ground path out.
        if (!apart && d.neutralNow > 0.005) { var swing = Math.cos((s.phase + d.turn) * RAD) * clamp(d.neutralNow / 20, 0.12, 1); charge.along(toBar.points, 0.3, swing); charge.along(toSupply.points, 0.3, swing); }
        charge.done();
        Object.keys(joints).forEach(function (key) {
          var here = s.where === key, bad = here && s.joint !== 'good', open = here && s.joint === 'open', o = joints[key];
          o.halves.forEach(function (h, n) { var way = n ? 1 : -1; h.position.set(open ? way * 0.09 : 0, open ? -0.02 : 0, 0); h.rotation.z = open ? way * 0.16 : 0; });
          o.mat.color.set(open ? '#c9675e' : bad ? '#c9853a' : '#c9d0d3'); o.mat.roughness = bad ? 0.85 : 0.35; o.mat.emissiveIntensity = bad && !open && !apart ? 0.35 : 0;
          ends[key].hot = here; ends[key].bad = bad; put(ends[key].small, bad ? NAME[s.joint] : 'Good');
        });
        metal.emissiveIntensity = hurt ? 0.25 + 0.6 * clamp(d.metal / V, 0, 1) : 0; metalTag.text = hurt ? 'Metal ' + volts(d.metal) + ': shock risk' : 'Earth wire'; metalTag.warn = hurt;
        if (apart) { put(f1, 'Covers off for viewing: isolated'); put(f2, ''); put(f3, ''); } else { put(f1, 'Neutral ' + fix(d.neutralNow, 2) + ' A'); put(f2, 'Shift ' + volts(d.shift)); put(f3, 'Metal ' + volts(d.metal)); } mark(f3, 'ds-warn', hurt);
        return [s.phase, s.a, s.b, s.c, s.joint, s.where, d.shift, V];
      };
    }

    /* ================= LESSON-AC-12: one ordered loop from the supply winding, out and back ================= */
    function faultLoop() {
      bench(7.3, -0.85, 1.2);
      var TX = -2.95, BX = -1.1, AY = 2.4, NY = 1.42, EY = 0.86, Z = 0.1, charge = dots(170, 0.074), covers = group('covers'), g, i, ax = 0;
      // The six names and colours are the lesson's own.
      var LOOP = [['Supply', 'Supply transformer winding', '#e08a1e'], ['Active', 'Active conductor to the fault', '#e0403a'], ['Fault', 'Fault to the earthed metal', '#b04ac8'], ['Earth wire', 'Protective earthing conductor', '#2fae5c'], ['MEN', 'MEN connection', '#c98a3a'], ['Neutral', 'Neutral return to the supply', '#9aa7ad']];
      function reach(metres) { return 0.85 + 1.95 * clamp((metres - 5) / 145, 0, 1); }

      /* supply transformer on a plinth */
      g = group('supply'); add(g, [box(1.2, 0.92, 0.9, 0.05, TX, 0.46, -0.1, '#7c878d'), box(1.28, 0.08, 0.98, 0.02, TX, 0.95, -0.1, '#5f6a70')], M.paint); face(g, 0.62, 0.25, tx.supply, TX, 0.56, 0.353);
      var core = transformer(g, TX, 1.0, -0.1, 1.4, 1.25), coil = helix('y', TX, 1.36, -0.1, 0.4, 0, 0.94, 9), glow = copper(); add(g, tube(coil, 0.043, 10), glow).name = 'supplyWinding'; target(g, '1', 1.45, 1.7, 0.9, TX, 1.8, -0.1);

      /* building: slab, wall and switchboard */
      g = group('building'); add(g, [box(3.9, 2.95, 0.07, 0.01, 1.62, 1.5, -0.62, '#e6e4dc'), box(3.9, 0.12, 0.12, 0.01, 1.62, 0.08, -0.56, '#b9b4a6')], M.plastic);
      add(g, [box(1.66, 2.66, 0.06, 0.02, BX, 1.68, -0.36, '#dfe4e6'), box(1.7, 0.06, 0.4, 0.02, BX, 3.02, -0.2, '#aab4b9'), box(1.7, 0.06, 0.4, 0.02, BX, 0.36, -0.2, '#aab4b9'), box(0.05, 2.66, 0.34, 0.02, BX - 0.83, 1.68, -0.23, '#aab4b9'), box(0.05, 2.66, 0.34, 0.02, BX + 0.83, 1.68, -0.23, '#aab4b9'), box(1.2, 0.34, 0.3, 0.02, BX, 0.17, -0.25, DARK)], M.paint);

      /* breaker with a window, so the closed contact can be seen */
      g = group('breaker'); add(g, [box(0.96, 0.74, 0.2, 0.04, BX, AY, -0.16, '#39444a'), box(0.96, 0.1, 0.3, 0.02, BX, AY - 0.32, 0.02, '#4a565d')], M.plastic);
      add(g, [box(0.16, 0.14, 0.16, 0.02, BX - 0.36, AY, Z, BRASS), box(0.16, 0.14, 0.16, 0.02, BX + 0.36, AY, Z, BRASS), ball(0.055, BX + 0.26, AY, Z, '#eef1f2'), ball(0.055, BX - 0.26, AY, Z, '#eef1f2')], M.metal); add(g, box(0.5, 0.055, 0.075, 0.015, BX, AY + 0.02, Z + 0.03, '#ffffff'), M.copper).name = 'contactArm';
      add(covers, [box(0.98, 0.26, 0.14, 0.03, BX, AY + 0.27, 0.13, '#e9ece8'), box(0.98, 0.16, 0.14, 0.03, BX, AY - 0.3, 0.13, '#e9ece8'), box(0.12, 0.76, 0.14, 0.03, BX - 0.45, AY, 0.17, '#e9ece8'), box(0.12, 0.76, 0.14, 0.03, BX + 0.45, AY, 0.17, '#e9ece8'), box(0.12, 0.2, 0.18, 0.02, BX, AY + 0.3, 0.25, '#23292d')], M.plastic).name = 'breakerCover';

      /* neutral bar, earth bar, MEN link and electrode */
      g = group('bars'); [[NY, BRASS], [EY, '#3f9a5a']].forEach(function (b) { add(g, box(0.96, 0.15, 0.15, 0.02, BX, b[0], 0, b[1]), M.metal); add(g, [-0.32, -0.12, 0.08, 0.28].map(function (o) { return rod('z', 0.04, 0.04, 0.03, BX + o, b[0], 0.085, '#8f7a3a', 14); }), M.metal); add(g, [box(0.1, 0.12, 0.3, 0.02, BX - 0.4, b[0], -0.2, BLACK), box(0.1, 0.12, 0.3, 0.02, BX + 0.4, b[0], -0.2, BLACK)], M.plastic); });
      var LX = BX - 0.4; add(g, box(0.13, NY - EY + 0.16, 0.035, 0.01, LX, (NY + EY) / 2, 0.1, '#ffffff'), M.copper).name = 'menLink'; add(g, [NY, EY].map(function (y) { return rod('z', 0.05, 0.05, 0.05, LX, y, 0.13, '#e8cf86', 6); }), M.metal);
      electrode(-1.75, 0.76, [BX - 0.1, EY, 0.06]);

      /* appliance on a shelf. The front of the case is cut away. It slides along the wall as the cable gets longer */
      var frame = mat({ roughness: 0.3, metalness: 0.75, emissive: '#ff2a12', emissiveIntensity: 0 }), toaster = group('appliance'), inside = group('heaterCage', toaster);
      add(toaster, [box(1.06, 0.68, 0.04, 0.02, 0, 1.34, -0.24, '#d5dbde'), box(0.05, 0.68, 0.56, 0.02, -0.52, 1.34, 0.02, '#c3cacd'), box(0.05, 0.68, 0.56, 0.02, 0.52, 1.34, 0.02, '#c3cacd'), box(1.06, 0.05, 0.56, 0.02, 0, 1.02, 0.02, '#c3cacd'), box(1.06, 0.045, 0.12, 0.02, 0, 1.68, -0.2, '#d5dbde'), box(1.06, 0.045, 0.1, 0.02, 0, 1.68, 0.03, '#d5dbde'), box(1.06, 0.045, 0.08, 0.02, 0, 1.68, 0.26, '#d5dbde'), box(0.2, 0.1, 0.12, 0.015, 0, 1.09, Z, '#e2e6e8')], frame).name = 'metalFrame';
      add(toaster, [box(0.09, 0.06, 0.14, 0.02, 0.59, 1.5, 0.05, '#23292d'), rod('y', 0.085, 0.085, 0.07, 0, 1.72, Z, '#23292d'), box(1.2, 0.06, 0.7, 0.02, 0, 0.93, 0, '#b98d5c'), box(0.06, 0.92, 0.5, 0.01, -0.54, 0.46, -0.02, '#8b979e'), box(0.06, 0.92, 0.5, 0.01, 0.54, 0.46, -0.02, '#8b979e')], M.plastic);
      var mica = [], zig = []; [-0.3, 0.3].forEach(function (q) { mica.push(box(0.3, 0.46, 0.02, 0.005, q, 1.33, -0.06, '#d8cba6')); for (i = 0; i < 6; i++) zig.push(rod('x', 0.011, 0.011, 0.27, q, 1.16 + i * 0.068, -0.043, '#8d7a70', 8)); }); add(inside, mica, M.plastic); add(inside, zig, M.metal);

      /* the loop. Six runs that meet end to end, in the order the fault current takes them */
      function runs(x) {
        return [coil, bend([coil[coil.length - 1].toArray(), [TX + 0.8, AY, 0.28], [BX - 0.38, AY, Z]], 0.2).concat(bend([[BX + 0.38, AY, Z], [x, AY, Z], [x, 1.42, Z]], 0.16)), [vec([x, 1.42, Z]), vec([x, 1.12, Z])],
          bend([[x, 1.12, Z], [x, 0.6, Z], [-0.12, 0.6, Z], [-0.12, EY, Z], [BX + 0.42, EY, Z]], 0.12), bend([[BX + 0.42, EY, Z], [LX, EY, Z], [LX, NY, Z]], 0.14), bend([[LX, NY, Z], [TX + 0.8, NY, 0.28], coil[0].toArray()], 0.2)];
      }
      var path = runs(reach(30)), COLOUR = [null, 'red', null, 'earth', null, 'black'], wires = COLOUR.map(function (c, n) { return c && n !== 1 ? wire(scene, 'loop' + (n + 1), path[n], 0.05, c) : null; }), split = 9; // the breaker sits between two active pieces of nine points: one corner and two ends each
      function pieces(p) { return [p.slice(0, split), p.slice(split)]; }
      var actives = pieces(path[1]).map(function (p, n) { return wire(scene, 'loop2' + 'ab'[n], p, 0.05, 'red'); });
      var halos = path.map(function (p, n) { var t = new Tube(p, n ? 0.082 : 0.075, 10), m = basic({ color: LOOP[n][2], transparent: true, opacity: 0.5, depthWrite: false }), o = add(scene, t.geometry, m, false); o.receiveShadow = false; o.name = 'halo' + (n + 1); o.renderOrder = 3; return { tube: t, mesh: o, mat: m }; });
      var clips = []; for (i = 0; i < 6; i++) { var q = add(group('clip'), box(0.07, 0.16, 0.6, 0.02, 0, AY, -0.27, '#c9cec9'), M.plastic); q.position.x = 0.35 + i * 0.44; clips.push(q); }
      var spark = new T.Sprite(keep(new T.SpriteMaterial({ map: tx.spark, transparent: true, toneMapped: false, depthWrite: false }))); spark.name = 'faultSpark'; spark.renderOrder = 5; scene.add(spark);

      /* overlay: active side above, return side below, each button close to its part */
      function middle(n) { return function () { return n === 0 ? new T.Vector3(TX, 2.2, 0.3) : n === 1 ? new T.Vector3(ax * 0.5, AY + 0.05, Z) : n === 2 ? new T.Vector3(ax, 1.27, Z) : n === 3 ? new T.Vector3((ax - 0.12) / 2, 0.58, Z) : n === 4 ? new T.Vector3(LX, (NY + EY) / 2, 0.12) : new T.Vector3((LX + TX) / 2 + 0.2, NY - 0.04, Z); }; }
      [[0, 0], [0, 1], [0, 2], [1, 5], [1, 4], [1, 3]].forEach(function (p) { chip(p[0], String(p[1] + 1), (p[1] + 1) + ' ' + LOOP[p[1]][0], middle(p[1]), false); });
      tag('Breaker closed', function () { return new T.Vector3(BX, AY + 0.4, 0.2); }, {}); var cableTag = tag('', function () { return new T.Vector3((ax + 0.2) / 2 + 0.1, 1.95, -0.5); }, { main: true }), frameTag = tag('', function () { return new T.Vector3(ax + 0.2, 1.05, 0.3); }, { main: true, below: true });
      tag('Neutral bar', function () { return new T.Vector3(BX + 0.2, NY + 0.07, 0.08); }, {});
      var r1 = rowOf(), head = node('span', '', r1), r2 = node('div', 'ds-row ds-note', panel), sum = node('span', '', r2), stack = bar(panel, 2), r3 = node('div', 'ds-row ds-note', panel), amps = node('span', '', r3), trip = node('span', '', r3); stack.hideTick(); trip.style.fontWeight = 700;
      function ohms(v) { return fix(v, 3) + ' \u03a9'; }
      function seconds(t) { return fix(t, t < 1 ? 2 : t < 10 ? 1 : 0) + ' s'; }

      parts = {
        size: function (W, H) { return { top: 50, bottom: PANEL + 50, rows: [4, H - PANEL - 47] }; },
        hull: function (e) { return [[-3.65, 0, 0.4], [3.55, 0, 0.4], [-3.6, 2.6 + 1.3 * e, -0.3], [3.55, 2.95, -0.6], [-3.5, -0.15, 1.2], [3.5, -0.15, 1.2], [-1.95, 3.1, 0.05], [-0.25, 3.1, 0.05]]; }, // the wall covers the longest cable run
        near: function () { return path.map(function (p, n) { return { key: String(n + 1), points: n ? p : [p[0], p[p.length - 1]] }; }); },
        act: function (key) { return { seg: Number(key) }; }, miss: function () { return { seg: 0 }; }
      };
      show = function (s, d, view, dt, jump, e) {
        var goal = reach(s.metres), was = ax; ax = jump || !ax ? goal : toward(ax, goal, dt * 3.5); moving = ax !== goal;
        if (ax !== was) { path = runs(ax); pieces(path[1]).forEach(function (p, n) { actives[n].set(p); }); wires[3].set(path[3]); [1, 2, 3].forEach(function (n) { halos[n].tube.set(path[n]); }); toaster.position.x = ax; spark.position.set(ax, 1.27, Z + 0.16); clips.forEach(function (c) { c.visible = c.position.x < ax - 0.12; }); }
        var apart = e > 0.02, heat = clamp(d.frame / (s.volts / 2), 0, 1); core.position.y = 1.25 * e; covers.position.z = 0.9 * e; inside.position.z = 0.85 * e;
        var swing = Math.sin(s.phase * RAD) * clamp(d.amps / 500, 0.12, 1); charge.clear();
        halos.forEach(function (h, n) { var on = !s.seg || s.seg === n + 1; h.mesh.visible = on && !apart; h.mat.opacity = s.seg ? 0.68 : 0.42; if (on && !apart && n !== 2) charge.along(path[n], n ? 0.24 : 0.42, swing); }); charge.done(); // one direction right round the loop at any instant
        glow.emissiveIntensity = !apart && (!s.seg || s.seg === 1) ? 0.3 : 0; frame.emissiveIntensity = apart ? 0 : 0.7 * heat; spark.visible = !apart && (!s.seg || s.seg === 3); spark.scale.setScalar(s.seg === 3 ? 0.46 : 0.34);
        chips.forEach(function (c) { c.hot = c.key === String(s.seg); });
        cableTag.text = 'Cable run ' + s.metres + ' m'; frameTag.text = apart ? 'Metal frame' : 'Frame ' + volts(d.frame); frameTag.warn = !apart && d.frame >= 1;
        put(head, apart ? 'Apart for viewing only: isolated' : s.seg ? s.seg + ' of 6: ' + LOOP[s.seg - 1][1] : 'Whole fault loop, just before the trip');
        put(sum, 'Zs ' + ohms(d.zs) + ' = Ze ' + ohms(s.ze) + ' + cable ' + ohms(d.cable)); stack.fill(0, 0, s.ze / 4, 'var(--ze)'); stack.fill(1, s.ze / 4, d.cable / 4, 'var(--cool)');
        put(amps, apart ? 'Prospective ' + fix(d.amps, 1) + ' A' : 'Fault ' + fix(d.amps, 1) + ' A, fast trip ' + s.trip + ' A'); put(trip, (d.fast ? 'Fast, ' : 'Slow, ') + seconds(d.time)); mark(trip, 'ds-good', d.fast); mark(trip, 'ds-warn', !d.fast);
        return [s.phase, s.seg, s.metres, s.ze, s.trip, s.volts, d.amps];
      };
    }

    /* ---------- lights and look ---------- */
    var key = new T.DirectionalLight(), fill = new T.DirectionalLight(), rim = new T.DirectionalLight(), envs = {}, style = 0, small = false;
    key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 5.5; sc.bottom = -5; sc.near = 1; sc.far = 26; scene.add(key, fill, rim);
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      var look = LOOKS[next]; style = next;
      if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure; stage.className = 'ds-stage ' + look.css; stage.style.background = look.back;
      lamp(key, look.key); lamp(fill, look.fill); lamp(rim, look.rim); M.floor.opacity = look.floor; M.blob.opacity = look.blob;
    }

    /* ---------- name buttons, leader lines and tags ---------- */
    var pt = new T.Vector3(), W = 0, H = 0, pad = { top: 0, bottom: 0, rows: [0] };
    function onScreen(p) { pt.copy(p).project(camera); return [(pt.x + 1) / 2 * W, (1 - pt.y) / 2 * H, pt.z]; }
    function buildOverlay() {
      chips.forEach(function (c) { c.el = node('div', 'ds-chip', layer); node('span', '', c.el, c.name); if (c.hasSmall) c.small = node('small', '', c.el, '\u00a0'); c.line = shape('path', { fill: 'none', stroke: 'currentColor' }, svg); c.dot = shape('circle', { r: 4, stroke: '#14232b', 'stroke-width': 1.3 }, svg); });
      tags.forEach(function (t) { t.el = node('div', 'ds-tag', layer); t.line = shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }, svg); });
    }
    function layoutChips() {
      pad.rows.forEach(function (y, row) {
        var list = chips.filter(function (c) { return c.row === row; }), gap = 6, w = Math.min(230, (W - gap * (list.length + 1)) / list.length), left = (W - list.length * w - (list.length - 1) * gap) / 2;
        list.forEach(function (c, n) { c.x = left + n * (w + gap); c.y = y; c.w = w; c.above = y < H / 2; c.el.style.width = w.toFixed(1) + 'px'; c.el.style.transform = 'translate(' + c.x.toFixed(1) + 'px,' + y + 'px)'; });
      });
    }
    function layout(labels) {
      chips.forEach(function (c) {
        var p = onScreen(c.spot()), y = c.above ? c.y + 44 : c.y; mark(c.el, 'ds-hot', c.hot); mark(c.el, 'ds-bad', c.bad);
        c.line.style.display = labels ? '' : 'none'; c.line.setAttribute('d', 'M' + (c.x + c.w / 2).toFixed(1) + ' ' + y + 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)); c.line.setAttribute('stroke-width', c.hot ? 2 : 1); c.line.setAttribute('stroke-dasharray', c.hot ? '' : '3 4');
        c.dot.setAttribute('cx', p[0].toFixed(1)); c.dot.setAttribute('cy', p[1].toFixed(1)); c.dot.setAttribute('fill', c.hot ? '#ffc34a' : '#ffffff'); // always there, so a tap has something to aim at
      });
      var used = [];
      tags.slice().sort(function (a, b) { return (b.warn ? 2 : b.main ? 1 : 0) - (a.warn ? 2 : a.main ? 1 : 0); }).forEach(function (t) { // warnings get their place first
        var on = labels && !t.off && (!small || t.main); t.el.style.display = t.line.style.display = on ? '' : 'none'; if (!on) return;
        put(t.el, t.text); mark(t.el, 'ds-bad', t.warn); if (t.size !== t.text) { t.size = t.text; t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; }
        var p = onScreen(t.at()), x = clamp(p[0] - t.w / 2, 4, Math.max(4, W - t.w - 4)), lo = pad.top + 2, hi = Math.max(lo, H - pad.bottom - t.h - 2), y = clamp(t.below ? p[1] + 14 : t.tight ? p[1] - t.h / 2 : p[1] - t.h - 12, lo, hi), first = y, best = null;
        // Take the wanted place, or the nearest free one above or below it.
        for (var n = 0; n < 25; n++) { var q = clamp(first + (n % 2 ? -1 : 1) * Math.ceil(n / 2) * 8, lo, hi); if (!used.some(function (u) { return x < u.x + u.w + 3 && x + t.w + 3 > u.x && q < u.y + u.h + 2 && q + t.h + 2 > u.y; })) { best = q; break; } }
        if (best === null) { t.el.style.display = t.line.style.display = 'none'; return; } // no room for it at this size
        y = best; used.push({ x: x, y: y, w: t.w, h: t.h }); t.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        t.line.setAttribute('d', 'M' + clamp(p[0], x + 4, x + t.w - 4).toFixed(1) + ' ' + (y > p[1] ? y : y + t.h).toFixed(1) + 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1));
      });
    }

    /* ---------- framing: one outline covers every setting, so only Explode moves the camera ---------- */
    var fitDist = 10, fitTarget = new T.Vector3(), probeCam = new T.PerspectiveCamera(27, 1, 0.5, 90), framed = false, turn = 0, turnLeft = 0, dirtySize = true;
    function homeward() { return HOME.clone().applyAxisAngle(AXIS, -turn * RAD); }
    function fit(e) {
      var pts = parts.hull(e).map(vec), halfW = Math.max(0.3, 1 - 14 / W), halfH = Math.max(0.25, 1 - (pad.top + pad.bottom + 10) / H), aim = vec(STAGE[id].target), dist = 14, v = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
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
      dirtySize = false; W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return; small = W < 560; pad = parts.size(W, H); layoutChips();
      panel.style.width = W + 'px'; panel.style.height = PANEL + 'px'; panel.style.transform = 'translate(0,' + (H - PANEL) + 'px)';
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.6 : 2)); renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.setViewOffset(W, H, 0, (pad.bottom - pad.top) / 2, W, H); camera.updateProjectionMatrix(); reframe(smooth(explode)); dirty = true;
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
      if (explode !== goal) { explode = jump ? goal : toward(explode, goal, dt / 0.9); reframe(smooth(explode)); }
      if (homeNext) {
        homeNext = false; turnLeft = 0; var from = camera.position.clone(), old = controls.target.clone(); reframe(smooth(explode), true);
        glide = jump ? null : { t: 0, dir: from.clone().sub(old).normalize(), len: from.distanceTo(old), target: old };
      }
      var was = moving, sig = show(s, d, view, dt, jump, smooth(explode)).concat(view.labels !== false).join('|'); began = true;
      if (moving || was || sig !== signature) { signature = sig; dirty = true; }
      if (glide) { // ease home, and give way as soon as the user takes hold
        glide.t = view.reduced ? 1 : Math.min(1, glide.t + dt / 0.6); var g = smooth(glide.t), home = homeward(), way = glide.dir.clone().lerp(home, g); if (way.lengthSq() < 0.01) way.copy(home);
        controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(way.normalize(), glide.len + (fitDist - glide.len) * g); dirty = true; if (glide.t >= 1) glide = null;
      }
      controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > 2.4) { pt.copy(controls.target).sub(fitTarget).multiplyScalar(2.4 / pan - 1); controls.target.add(pt); camera.position.add(pt); dirty = true; }
      if (!dirty) return; dirty = false; // a paused, untouched picture keeps its last frame
      renderer.render(scene, camera); layout(view.labels !== false);
    }

    /* ---------- taps ---------- */
    var ray = new T.Raycaster(), REACH = 22;
    function gapTo(x, y, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, t = q ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / q, 0, 1) : 0; return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); }
    function tap(x, y, w, h, s, d) {
      if (!alive || !began || lost || !s || !d || !isFinite(x) || !isFinite(y)) return {};
      x *= W / (w > 0 ? w : W); y *= H / (h > 0 ? h : H); if (x < 0 || y < 0 || x > W || y > H) return {};
      var i, c; for (i = 0; i < chips.length; i++) { c = chips[i]; if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + 44) return parts.act(c.key, s, d); }
      if (y > H - PANEL) return {}; // on the reading panel
      camera.updateMatrixWorld(); scene.updateMatrixWorld();
      var best = '', near = REACH;
      function consider(key, r) { if (r < near) { near = r; best = key; } }
      if (parts.near) parts.near().forEach(function (o) { for (var n = 1; n < o.points.length; n++) consider(o.key, gapTo(x, y, onScreen(o.points[n - 1]), onScreen(o.points[n]))); }); // thin conductors: the closest one within a finger's width
      if (best) return parts.act(best, s, d);
      ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera);
      var hit = ray.intersectObjects(proxies, false)[0]; if (hit) return parts.act(hit.object.userData.key, s, d);
      chips.forEach(function (o) { var p = onScreen(o.spot()); consider(o.key, Math.hypot(p[0] - x, p[1] - y)); });
      return best ? parts.act(best, s, d) : parts.miss(s, d);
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

    try { ({ 'ac-10': windingBlocks, 'ac-11': switchboard, 'ac-12': faultLoop })[id](); buildOverlay(); } catch (error) { dispose(); throw error; } // the lab reports it and shows its drawn view
    watcher = window.ResizeObserver ? new ResizeObserver(onSize) : null; if (watcher) watcher.observe(host); window.addEventListener('resize', onSize);
    controls.addEventListener('change', onChange); el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);
    return { update: update, reset: function () { homeNext = true; dirty = true; }, dispose: dispose, tap: tap };
  };
})();
