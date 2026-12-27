/* LESSON-MCH-08 and LESSON-MCH-09 Studio v1. Motor tests before connection, and motor protection. Original procedural geometry on local Three.js r188.
   window.createTesting(host, id) -> { update(s, d, view, dt), reset(), dispose(), tap(x, y, w, h, s, d) }, or null when 3D is not available.
   id is 'mch-08' or 'mch-09'. s is the lesson store, d is spec.model(s), view = { style: 1|2|3, labels, exploded, cutaway, reduced }, dt is seconds.

   FOR THE INTEGRATOR
   1. Load studio/vendor/three.js, then rigs/testing.js, before the lesson opens.
   2. In both labs:  rig: { studio: { make: 'createTesting' }, ... }.  Leave cutaway out: neither lesson uses it. Both use Explode.
   3. Taps. x and y are CSS pixels from the top left of the stage, w and h are the stage size in CSS pixels. The answer is a plain R5 store patch
      for the normal change(). {} means nothing to change. tap() never writes to the store.
        MCH-08 places the ringed lead, the same patch as the lesson's 'terminal' action. Before the three safety steps, and while the windings are charged, it always answers {}.
               Confirm, Test and record, Discharge and Next motor stay on the lesson's own buttons. No tap does those jobs.
        MCH-09 dial { dial: d.wanted } | motor { event: 'over', phase, playing } | cable { event: 'phase', phase, playing }, the same patches as the lesson's actions.
               The dial scale is printed from d.dialLow to d.dialHigh.
   4. The overlay is hidden from screen readers. Keep the lab's controls, readout and description. They are the keyboard and screen reader route.
   5. No loop, clock, timer or store access in here. Shaft and current markers come only from s.phase. dt only eases leads, links, camera and Explode.

   KEPT IN STEP WITH THE LABS. The words and holds below are private to labs/mch-08.js and labs/mch-09.js, so they are repeated here:
   pointName, notice, SAFETY, WINDING, TESTS (mch-08) and verdict, alarm, fit, EVENT (mch-09). Change both places together.
   This rig never reads d.rows or d.shown, and shows a verdict only when d.finished. In MCH-09 it draws d.now, not the rest of the run.

   Illustrative teaching model, not to scale. The terminal box and starter parts are drawn large. The tester has no brand and no safety rating.
   This is a simulation. It is not a test procedure, a wiring diagram, a trip curve or permission to work on real equipment. */
(function () {
  'use strict';
  var T = window.THREE, RAD = Math.PI / 180, TAU = Math.PI * 2;

  /* ---------- small helpers ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrap(deg) { return ((deg + 180) % 360 + 360) % 360 - 180; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function vec(a) { return new T.Vector3(a[0], a[1], a[2]); }
  function has(done, bit) { return (done >> bit & 1) === 1; }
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
    var g = new T.RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); g.translate(x, y, z); return colour ? tint(g, colour) : g;
  }
  // Cylinder along an axis, centred on x, y, z. r1 is the radius at the plus end.
  function rod(axis, r0, r1, len, x, y, z, colour, sides) {
    var g = new T.CylinderGeometry(r1, r0, len, sides || 28);
    if (axis === 'x') g.rotateZ(-Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    g.translate(x, y, z); return colour ? tint(g, colour) : g;
  }
  function hex(axis, r, len, x, y, z, colour) { var g = plain(rod(axis, r, r, len, x, y, z, null, 6)); g.computeVertexNormals(); return tint(g, colour); }
  // Closed [x, radius] outline turned about the shaft. List the outer edge with x rising, then the inner edge with x falling.
  function turned(profile, colour, sides) {
    var pts = profile.concat([profile[0]]).map(function (p) { return new T.Vector2(p[1], p[0]); }), g = new T.LatheGeometry(pts, sides || 64);
    g.rotateZ(-Math.PI / 2); g = T.BufferGeometryUtils.toCreasedNormals(plain(g), 0.6); return colour ? tint(g, colour) : g;
  }
  // Laminated iron: the plate edges ring the shaft and the end faces stay plain.
  function laminated(profile) { var g = turned(profile, '#ffffff'), uv = g.attributes.uv, p = g.attributes.position; for (var i = 0; i < uv.count; i++) uv.setY(i, p.getX(i)); return g; }
  // Stand a piece built at the origin on a radius. 0 degrees is the top, 90 is towards the viewer.
  function radial(g, r, deg) { g.translate(0, r, 0); g.rotateX(deg * RAD); return g; }
  function tube(points, r, sides) {
    var curve = new T.CatmullRomCurve3(points, false, 'centripetal'); return new T.TubeGeometry(curve, Math.max(10, points.length * 4), r, sides || 10, false);
  }
  // Points along a path with rounded corners.
  function bend(pts, r) {
    var out = [pts[0].clone()], i, k;
    for (i = 1; i < pts.length - 1; i++) {
      var a = pts[i - 1].clone().sub(pts[i]), b = pts[i + 1].clone().sub(pts[i]), g = Math.min(r, a.length() * 0.45, b.length() * 0.45); a.normalize(); b.normalize();
      for (k = 0; k <= 6; k++) { var t = k / 6; out.push(pts[i].clone().addScaledVector(a, g * (1 - t) * (1 - t)).addScaledVector(b, g * t * t)); }
    }
    out.push(pts[pts.length - 1].clone()); return out;
  }
  // A cable whose ends move. The arrays are written in place, so no geometry is made while it moves.
  function Cable(r) {
    var N = 44, S = 9, g = new T.BufferGeometry(), index = [], pts = [], i, j;
    for (i = 0; i < N; i++) for (j = 0; j < S; j++) { var a = i * (S + 1) + j, b = a + S + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array((N + 1) * (S + 1) * 3), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array((N + 1) * (S + 1) * 3), 3));
    g.setIndex(index); for (i = 0; i <= N; i++) pts.push(new T.Vector3());
    this.geometry = g;
    this.set = function (p0, p1, p2, p3) { // a cubic curve that rests on the bench and never goes through it
      var pos = g.attributes.position, nor = g.attributes.normal, up = new T.Vector3(0, 0, 1), side = new T.Vector3(), t = new T.Vector3(), o = 0;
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
  function textures() {
    var rnd = mulberry(23);
    return {
      wood: tex(canvas(1024, 512, function (c, w, h) {
        c.fillStyle = '#b98d5c'; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 520; i++) {
          var y = rnd() * h, dark = rnd() < 0.6; c.strokeStyle = dark ? 'rgba(96,58,24,' + (0.05 + rnd() * 0.13) + ')' : 'rgba(255,226,180,' + (0.04 + rnd() * 0.1) + ')';
          c.lineWidth = 0.6 + rnd() * 2.2; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + rnd() * 14 - 7, w * 0.7, y + rnd() * 14 - 7, w, y + rnd() * 8 - 4); c.stroke();
        }
      }), true),
      cast: tex(canvas(256, 256, function (c, w, h) { // sand-cast and moulded grain
        c.fillStyle = '#909090'; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 9000; i++) { var g = rnd() * 255 | 0; c.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',.2)'; c.fillRect(rnd() * w, rnd() * h, 1.7, 1.7); }
      }), false, 3, 3),
      plates: tex(canvas(8, 256, function (c, w, h) { // laminations, stacked along the shaft
        for (var i = 0; i < 16; i++) { var g = 168 + rnd() * 50 | 0; c.fillStyle = 'rgb(' + g + ',' + (g + 2) + ',' + (g + 5) + ')'; c.fillRect(0, i * 16, w, 16); c.fillStyle = '#2a2d30'; c.fillRect(0, i * 16, w, 3); }
      }), true, 1, 1.5),
      blob: tex(canvas(256, 256, function (c, w, h) {
        c.filter = 'blur(18px)'; c.fillStyle = '#000'; c.fillRect(52, 52, w - 104, h - 104);
        if (c.getImageData(30, 128, 1, 1).data[3] === 0) { // canvas filters missing: fall back to a radial falloff
          c.clearRect(0, 0, w, h); var g = c.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, 126); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        }
      }), true)
    };
  }

  /* ---------- studio reflections and looks. These match rigs/bench.js and rigs/cage.js so every Studio lesson shares one light ---------- */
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
      css: 'ts-dark ts-sjg',
      back: 'radial-gradient(115% 105% at 50% 46%,transparent 48%,rgba(0,20,22,.82) 100%),radial-gradient(48% 15% at 50% 82%,rgba(118,190,184,.34) 0,rgba(60,140,138,.16) 52%,transparent 100%),radial-gradient(34% 30% at 88% 30%,rgba(213,182,118,.13) 0,transparent 100%),radial-gradient(56% 58% at 50% 40%,rgba(38,142,142,.72) 0,rgba(8,104,107,.5) 42%,transparent 100%),linear-gradient(#002e31 0,#004c50 46%,#004549 62%,#002a2d 72%,#003f42 86%,#00292c 100%)',
      env: 0.66, exposure: 1.05, key: ['#fff5e6', 2.6, [-5.5, 8.5, 5.5]], fill: ['#d3e6e4', 0.5, [5, 2, 9]], rim: ['#d5b676', 1.6, [6, 3.4, -8]], floor: 0.6, blob: 0.95
    },
    2: { // Light Studio
      css: 'ts-light', back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      env: 0.74, exposure: 1.02, key: ['#fff3e4', 2.3, [-4.5, 9, 6.5]], fill: ['#dbe8ff', 0.8, [6, 2, 8]], rim: ['#e2ebf7', 1, [5, 5, -8]], floor: 0.26, blob: 0.6
    },
    3: { // Graphite and Copper
      css: 'ts-dark', back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      env: 0.64, exposure: 1.05, key: ['#fff3e4', 2.4, [-4.5, 9, 6.5]], fill: ['#dbe8ff', 0.5, [6, 2, 8]], rim: ['#e2ebf7', 1.9, [5, 5, -8]], floor: 0.5, blob: 0.92
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : 3; }

  /* ---------- MCH-08 words and holds, the same as labs/mch-08.js ---------- */
  var PHASES = ['U', 'V', 'W'], TINT = ['#b9202b', '#f2f5f6', '#1f4b9c'], BARE = '#8b969c';
  var POINTS = ['1', '2', '3', '4', '5', '6', 'E', 'F'], WINDING = { 1: 0, 2: 1, 3: 2, 4: 2, 5: 0, 6: 1 }, TESTS = 13;
  var SAFETY = ['Isolated, locked off, tagged out', 'Proved dead: prove, test, prove', 'Links, variable speed drive (VSD) and soft starter disconnected'];
  var METER = { ohm: 'Ohmmeter', ir: 'IR, 500 V DC max', polarity: 'Start / finish' };
  // Where the leads touch. 1 2 3 are the near row and 4 5 6 the far row, as in the drawn view.
  var SPOT = { 1: [-1.15, 3.3, 0.55], 2: [-0.15, 3.3, 0.55], 3: [0.85, 3.3, 0.55], 4: [-1.15, 3.3, -0.55], 5: [-0.15, 3.3, -0.55], 6: [0.85, 3.3, -0.55], E: [1.58, 3.14, 0], F: [-2.16, 3.0, 0.1] };
  function locked(d) { return !d.ready || d.charged; }
  function pointName(d, p) {
    if (p === 'E') return 'Earth';
    if (p === 'F') return 'Frame';
    var w = WINDING[p];
    if (has(d.done, 3 + w) && d.motor.ohms[w] !== null) return PHASES[w] + (Number(p) <= 3 ? '1' : '2');
    return has(d.done, w) ? PHASES[w] + ' (' + p + ')' : p;
  }
  function notice(s, d) {
    if (d.charged) return d.reading.say + ' Windings charged. Discharge now.';
    if (d.finished) return (d.reading.held ? (WINDING[s.red] === WINDING[s.black] ? d.reading.say + ' ' : 'IR held. Terminal 3 only. ') :
      d.reading.partial ? 'Partial IR from terminal 3. ' : '') + d.motor.verdict + '.';
    if (!d.live) return 'Leads placed. Keep off thermistors. Test and record applies the IR test.';
    return d.reading.say + (d.kept ? ' Recorded.' : '');
  }

  /* ---------- MCH-09 words, the same as labs/mch-09.js ---------- */
  var EVENT = 35, REASON = { fuse: 'Fuses cleared the fault', phase: 'Phase failure trip', overload: 'Overload tripped' };
  var LINE = [['L1', '#c0232b'], ['L2', '#f6f8f9'], ['L3', '#2450ad']], DEAD = '#8e999f';
  function fit(s, d) { return s.dial < d.set * 0.95 ? 'low' : s.dial > d.set * 1.05 ? 'high' : 'suits'; }
  function verdict(s, d) {
    if (d.now.off) {
      if (d.now.off === 'overload') {
        if (s.event === 'starts' ? fit(s, d) === 'low' : s.event === 'run' || d.offAt < EVENT) return 'Nuisance trip: dial too low';
        return d.hot ? 'Late trip: winding hot' : s.event === 'starts' ? 'Tripped: repeat starts' : 'Overload tripped in time';
      }
      return REASON[d.now.off];
    }
    if (d.hot) return 'Winding too hot and no trip';
    if (d.now.rest) return 'Stopped briefly';
    if (s.event === 'short' && d.event) return 'Short circuit!';
    if (s.event === 'over' && d.event) return 'Overloaded, heat rising';
    if (s.event === 'phase' && d.event) return 'L1 lost, L2 and L3 rising';
    if (s.event === 'starts') return 'Each start adds heat';
    return d.time < 7 ? 'Starting current' : 'Running normally';
  }
  function alarm(s, d) { return !!d.now.off || d.hot || d.event && (s.event === 'over' || s.event === 'phase' || s.event === 'short'); }
  function heatName(part, d) { return d.now.off || d.now.rest ? part + ' cools' : part + ' heat'; }
  // The dial turns 270 degrees over the range the lesson gives it.
  function dialAngle(amps, low, high) { return 225 - 270 * clamp((amps - low) / (high - low), 0, 1); }

  window.createTesting = function (host, id) {
    // Null tells the lab to use its own labelled Canvas view.
    if (!T || !host || (id !== 'mch-08' && id !== 'mch-09')) return null;
    var first = id === 'mch-08', lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* ---------- stage and overlay ---------- */
    var FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif', css = document.createElement('style');
    css.textContent = '.ts-stage{position:absolute;inset:0;overflow:hidden;font:600 12px/15px ' + FONT + '}.ts-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}' +
      '.ts-stage :is(div,p){box-sizing:border-box;margin:0}.ts-tag,.ts-panel,.ts-flag{position:absolute;left:0;top:0}' +
      '.ts-tag{white-space:nowrap;padding:2px 6px;border-radius:5px;font-weight:700;border-bottom:3px solid transparent;will-change:transform}.ts-flag{left:6px;top:6px;padding:4px 8px;border-radius:5px;font-weight:700}' +
      '.ts-panel{overflow:hidden}.ts-side{padding:12px 13px;display:flex;flex-direction:column;gap:9px;font-size:13px;line-height:17px}.ts-strip{padding:5px 8px;display:grid;gap:4px 9px;align-content:start}' +
      '.ts-name{font-weight:700}.ts-side .ts-name{font-size:16px;line-height:20px}.ts-lcd{border-radius:7px;display:flex;align-items:center;justify-content:center;font-weight:700;white-space:nowrap;background:#1c2a30;color:#c8f5d0;box-shadow:inset 0 0 0 1.5px #5b6f78}.ts-side .ts-lcd{height:52px;font-size:25px;flex:none}.ts-strip .ts-lcd{height:45px;font-size:19px}' +
      '.ts-note b{display:block}.ts-test.ts-strip{grid-template-columns:100px minmax(0,1fr)}.ts-test.ts-strip :is(.ts-note,.ts-list){grid-column:1/3}' +
      '.ts-list p{display:flex;gap:8px;align-items:flex-start;padding:2px 0}.ts-list i{flex:none;width:16px;height:16px;border-radius:8px;font:700 12px/16px ' + FONT + ';text-align:center;color:transparent;box-shadow:inset 0 0 0 1.6px #8b979e}.ts-list i.ts-yes{background:#1d6b3a;color:#fff;box-shadow:none}.ts-side .ts-list p{padding:5px 0}' +
      '.ts-guard.ts-strip{grid-template-columns:1fr 1fr}.ts-guard.ts-strip :is(.ts-name,.ts-foot){grid-column:1/3}.ts-guard.ts-strip .ts-name{font-size:14px;line-height:17px;text-align:center}.ts-row{display:flex;align-items:center;gap:6px;height:18px;white-space:nowrap}.ts-side .ts-row{height:24px}.ts-row span:first-child{width:18px}.ts-row span:last-child{width:50px;text-align:right}' +
      '.ts-bar{position:relative;flex:1;height:11px;overflow:hidden;background:var(--track);box-shadow:inset 0 0 0 1px var(--line)}.ts-bar i{position:absolute;left:0;top:0;bottom:0;width:100%;transform-origin:0 0}.ts-bar u{position:absolute;left:80%;top:0;bottom:0;width:2px;background:var(--ink)}.ts-heat{height:27px}.ts-side .ts-heat{height:36px}.ts-heat p{display:flex;justify-content:space-between;white-space:nowrap}' +
      '.ts-stage{--ink:#f1e9e2;--track:#384148;--line:#d99a6c;--good:#93e2b4;--bad:#ffb4a4;--p0:#ff7d74;--p1:#ffffff;--p2:#8eb0ff;color:var(--ink)}.ts-light{--ink:#1b2126;--track:#dfe5e8;--line:#5b6b73;--good:#1c6b3a;--bad:#a61b1b;--p0:#b9202b;--p1:#6a7a82;--p2:#1f4b9c}.ts-sjg{--ink:#f5f4f0;--line:#d5b676}' +
      '.ts-dark :is(.ts-tag,.ts-panel,.ts-flag){background:rgba(14,18,22,.92);box-shadow:inset 0 0 0 1px rgba(214,140,88,.5)}.ts-light :is(.ts-tag,.ts-panel,.ts-flag){background:rgba(255,255,255,.95);box-shadow:inset 0 0 0 1px rgba(30,40,48,.34)}.ts-sjg :is(.ts-tag,.ts-panel,.ts-flag){background:rgba(28,28,28,.93);box-shadow:inset 0 0 0 1px rgba(213,182,118,.62)}' +
      '.ts-stage .ts-good{color:var(--good)}.ts-stage .ts-bad{color:var(--bad)}.ts-p0{border-bottom-color:var(--p0)}.ts-p1{border-bottom-color:var(--p1)}.ts-p2{border-bottom-color:var(--p2)}.ts-stage .ts-panel.ts-alert{box-shadow:inset 0 0 0 3px var(--bad)}.ts-lines{position:absolute;inset:0;width:100%;height:100%;overflow:visible;color:var(--line)}';
    var stage = document.createElement('div'), el = renderer.domElement, NS = 'http://www.w3.org/2000/svg'; stage.className = 'ts-stage';
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', first ? 'Interactive 3D motor with an open terminal box, a tester and two test leads' : 'Interactive 3D motor starter with fuses, contactor and overload relay, joined to a motor');
    function node(tag, name, parent, text) { var o = document.createElement(tag); if (name) o.className = name; if (text) o.textContent = text; parent.appendChild(o); return o; }
    function shape(tag, attrs, parent) { var o = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { o.setAttribute(k, attrs[k]); }); parent.appendChild(o); return o; }
    function put(o, text) { if (o.textContent !== text) o.textContent = text; }
    function mark(o, name, on) { o.classList.toggle(name, !!on); }
    host.appendChild(css); host.appendChild(stage); stage.appendChild(el);
    var layer = node('div', '', stage); layer.setAttribute('aria-hidden', 'true'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    var svg = shape('svg', { 'class': 'ts-lines' }, layer), apartNote = node('div', 'ts-flag', layer, 'Apart for viewing only'), panel = node('div', 'ts-panel', layer); apartNote.style.display = 'none';

    /* ---------- renderer, camera, controls ---------- */
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 90), AXIS = new T.Vector3(0, 1, 0), HOME = (first ? new T.Vector3(0.16, 1.15, 0.95) : new T.Vector3(0.24, 0.32, 1)).normalize();
    var controls = new T.OrbitControls(camera, el);
    // MCH-08 stays above the box walls, so the terminals are never hidden behind them.
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.2; controls.maxPolarAngle = first ? 1.05 : 1.5;
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* ---------- materials ---------- */
    var tx = textures(), all = [], made = [], texs = [];
    function keep(m) { all.push(m); return m; }
    function mat(o) { o.vertexColors = o.vertexColors !== false; return keep(new T.MeshStandardMaterial(o)); }
    function solid(colour, o) { return mat(Object.assign({ color: colour, vertexColors: false, roughness: 0.42, metalness: 0.02 }, o)); }
    function basic(o) { o.toneMapped = false; return keep(new T.MeshBasicMaterial(o)); }
    function print(c) { var t = tex(c, true); texs.push(t); return t; }
    var M = {
      wood: mat({ map: tx.wood, vertexColors: false, roughness: 0.62, metalness: 0 }),
      plastic: mat({ roughness: 0.46, metalness: 0.02, bumpMap: tx.cast, bumpScale: 0.25 }),
      paint: mat({ roughness: 0.42, metalness: 0.35, bumpMap: tx.cast, bumpScale: 0.25 }),
      cast: mat({ roughness: 0.46, metalness: 0.7, bumpMap: tx.cast, bumpScale: 0.5 }),
      metal: mat({ roughness: 0.27, metalness: 1 }),
      core: mat({ roughness: 0.44, metalness: 0.8, map: tx.plates }),
      copper: keep(new T.MeshPhysicalMaterial({ color: '#c9713f', metalness: 1, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.14 })),
      coil: keep(new T.MeshPhysicalMaterial({ color: '#c9713f', metalness: 1, roughness: 0.26, clearcoat: 0.7, clearcoatRoughness: 0.16, emissive: '#ff4a10', emissiveIntensity: 0 })),
      clear: keep(new T.MeshPhysicalMaterial({ color: '#dfeaf0', metalness: 0, roughness: 0.1, transparent: true, opacity: 0.16, depthWrite: false })),
      red: solid('#c0232b'), black: solid('#24292d'),
      blob: basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false }), floor: keep(new T.ShadowMaterial({ opacity: 0.4, depthWrite: false }))
    };
    function add(group, list, material, cast) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : list.attributes.color || !material.vertexColors ? list : tint(list), material); m.castShadow = cast !== false; m.receiveShadow = true; group.add(m); return m; }
    function group(name, parent) { var g = new T.Group(); g.name = name; (parent || scene).add(g); return g; }
    function face(parent, w, h, map, glow) { var m = add(parent, new T.PlaneGeometry(w, h), glow ? basic({ map: map }) : mat({ map: map, vertexColors: false, roughness: 0.5 }), false); if (glow) m.receiveShadow = false; return m; }
    function bench(w, z0, z1, x) {
      var g = group('bench'), d = z1 - z0, z = (z0 + z1) / 2, top = new T.BoxGeometry(w, 0.13, d); top.translate(0, -0.065, z); add(g, top, M.wood); g.position.x = x || 0;
      add(g, [box(w + 0.1, 0.17, 0.08, 0.02, 0, -0.085, z1 + 0.04, '#9da4a9'), box(w + 0.1, 0.17, 0.08, 0.02, 0, -0.085, z0 - 0.04, '#9da4a9'), box(0.08, 0.17, d, 0.02, w / 2 + 0.04, -0.085, z, '#9da4a9'), box(0.08, 0.17, d, 0.02, -w / 2 - 0.04, -0.085, z, '#9da4a9')], M.metal);
      var blob = new T.Mesh(new T.PlaneGeometry(w * 1.42, d * 1.5), M.blob); blob.rotation.x = -Math.PI / 2; blob.position.set(0, -0.318, z); blob.renderOrder = -2; g.add(blob);
      var floor = new T.Mesh(new T.PlaneGeometry(40, 40), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.32; floor.receiveShadow = true; floor.renderOrder = -3; g.add(floor);
    }
    // Totally enclosed fan-cooled cage motor along X, shaft end at plus X. All the winding is one plain copper mass, so nothing here gives away a pair or a fault.
    function motor(parent, L, R, x, y, shell) {
      var g = group('motor', parent), h = L / 2, steel = '#d6d9dc', grey = '#a4abb0', out = { group: g, shell: shell }; g.position.set(x, y, 0);
      var frame = group('frame', g), de = group('endShield', g), cowl = group('cowl', g), fan = group('fan', g), rotor = group('rotor', g), a, list;
      add(frame, [turned([[-h, R], [h, R], [h, R * 0.9], [-h, R * 0.9]], grey), turned([[-h - 0.02, R * 1.06], [-h + 0.12, R * 1.06], [-h + 0.12, R * 0.92], [-h - 0.02, R * 0.92]], grey), turned([[h - 0.12, R * 1.06], [h + 0.02, R * 1.06], [h + 0.02, R * 0.92], [h - 0.12, R * 0.92]], grey), turned([[-h - 0.1, R * 0.98], [-h, R * 0.98], [-h, R * 0.2], [-h - 0.1, R * 0.2]], grey)], shell);
      list = []; for (a = 0; a < 360; a += 9) if (a > 34 && a < 326 && (a < 146 || a > 214)) list.push(radial(box(L - 0.26, R * 0.15, 0.045, 0.018, 0, 0, 0, grey), R * 1.05, a)); add(frame, list, shell);
      list = []; [-0.62, 0.62].forEach(function (k) { [-1, 1].forEach(function (z) { list.push(box(0.42, y - R * 0.72, 0.3, 0.05, k * h, -(y + R * 0.72) / 2, z * R * 0.6, grey), box(0.52, 0.13, 0.62, 0.04, k * h, 0.075 - y, z * R * 0.86, grey)); }); }); add(frame, list, shell);
      add(frame, [-0.62, 0.62].reduce(function (l, k) { return l.concat([-1, 1].map(function (z) { return hex('y', 0.08, 0.09, k * h, 0.18 - y, z * R * 1.0, steel); })); }, []), M.metal);
      add(frame, laminated([[-h + 0.3, R * 0.9], [h - 0.3, R * 0.9], [h - 0.3, R * 0.64], [-h + 0.3, R * 0.64]]), M.core);
      list = []; [-1, 1].forEach(function (e) { for (var n = 0; n < 3; n++) { var t = new T.TorusGeometry(R * (0.7 + n * 0.065), R * 0.05, 10, 56); t.rotateY(Math.PI / 2); t.translate(e * (h - 0.24 + (n % 2) * 0.05), 0, 0); list.push(t); } for (n = 0; n < 24; n++) { var lap = new T.TorusGeometry(R * 0.085, R * 0.022, 6, 14); lap.rotateX(Math.PI / 2); lap.translate(e * (h - 0.22), 0, 0); list.push(radial(lap, R * 0.765, n * 15)); } });
      list = list.map(plain); var wind = T.BufferGeometryUtils.mergeGeometries(list, false); list.forEach(function (q) { q.dispose(); }); add(frame, wind, M.coil).name = 'winding';
      add(de, turned([[0, R * 1.06], [0.1, R * 1.06], [0.2, R * 0.56], [0.32, R * 0.46], [0.32, R * 0.17], [0, R * 0.17]], grey), shell); de.position.x = h + 0.02;
      list = []; for (a = 0; a < 6; a++) list.push(radial(hex('x', 0.055, 0.08, 0.12, 0, 0, steel), R * 0.97, a * 60 + 30)); add(de, list, M.metal);
      list = [turned([[-0.05, R * 0.3], [0.1, R * 0.3], [0.1, R * 0.15], [-0.05, R * 0.15]], '#30373c')]; for (a = 0; a < 9; a++) list.push(radial(box(0.17, R * 0.52, 0.04, 0.012, 0, 0, 0, '#30373c'), R * 0.55, a * 40)); add(fan, list, M.plastic); fan.position.x = -h - 0.24;
      list = [turned([[-0.42, R * 0.9], [-0.36, R], [0.02, R], [0.02, R * 0.96], [-0.35, R * 0.96], [-0.39, R * 0.88]], '#7c858b')]; [0.16, 0.34, 0.52, 0.7, 0.86].forEach(function (k) { var t = new T.TorusGeometry(R * k, 0.018, 8, 48); t.rotateY(Math.PI / 2); t.translate(-0.4, 0, 0); list.push(tint(t, '#7c858b')); });
      for (a = 0; a < 8; a++) list.push(radial(box(0.025, R * 0.9, 0.035, 0.008, -0.4, 0, 0, '#7c858b'), R * 0.45, a * 45)); add(cowl, list, M.cast); cowl.position.x = -h - 0.06;
      add(rotor, [turned([[-h - 0.3, 0.01], [-h - 0.3, R * 0.15], [h + 0.86, R * 0.15], [h + 0.9, R * 0.12], [h + 0.9, 0.01]], steel)], M.metal);
      add(rotor, laminated([[-h + 0.3, R * 0.62], [h - 0.3, R * 0.62], [h - 0.3, R * 0.14], [-h + 0.3, R * 0.14]]), M.core); list = []; [-1, 1].forEach(function (e) { var q = e * (h - 0.25); list.push(turned([[q - 0.05, R * 0.61], [q + 0.05, R * 0.61], [q + 0.05, R * 0.46], [q - 0.05, R * 0.46]], '#c3c9cd')); }); add(rotor, list, M.metal);
      out.apart = function (e, left, right) { cowl.position.x = -h - 0.06 - left * e; fan.position.x = -h - 0.24 - left * 0.45 * e; de.position.x = h + 0.02 + right * e; rotor.position.x = right * 0.42 * e; };
      out.rotor = rotor; out.fan = fan; out.de = de; out.cowl = cowl; out.frame = frame; return out;
    }

    /* ---------- what each lesson supplies ---------- */
    var show = null, parts = null, tags = [], moving = false, pt = new T.Vector3();

    /* ================= LESSON-MCH-08 ================= */
    function tests() {
      bench(6.6, -1.9, 4.0, 0.1);
      var AXLE = 1.42, body = motor(null, 4.7, 1.12, 0, AXLE, M.cast), g, i, list;

      /* open terminal box on top of the motor, with a six-stud board */
      g = group('terminalBox'); var CX = 0.12, HW = 1.88, HD = 1.24;
      add(g, [box(2.6, 0.3, 1.5, 0.06, CX, 2.5, 0, '#8d959b'), box(HW * 2, 0.1, HD * 2, 0.04, CX, 2.66, 0, '#aeb5ba'), box(HW * 2, 0.56, 0.1, 0.04, CX, 2.92, HD - 0.05, '#8d959b'), box(HW * 2, 0.56, 0.1, 0.04, CX, 2.92, -HD + 0.05, '#8d959b'), box(0.1, 0.56, HD * 2, 0.04, CX + HW - 0.05, 2.92, 0, '#8d959b'), box(0.1, 0.56, HD * 2, 0.04, CX - HW + 0.05, 2.92, 0, '#8d959b')], M.cast);
      list = []; [-1, 1].forEach(function (x) { [-1, 1].forEach(function (z) { list.push(rod('y', 0.1, 0.1, 0.5, CX + x * (HW - 0.14), 2.93, z * (HD - 0.14), '#8d959b', 16)); }); }); add(g, list, M.cast);
      add(g, [hex('x', 0.24, 0.1, CX + HW + 0.05, 2.9, 0.62, '#d9b266'), rod('x', 0.19, 0.16, 0.18, CX + HW + 0.18, 2.9, 0.62, '#d9b266')], M.metal); add(g, rod('x', 0.12, 0.12, 0.02, CX + HW + 0.28, 2.9, 0.62, '#15191c'), M.plastic);
      add(g, box(2.62, 0.16, 1.86, 0.05, -0.15, 2.78, 0, '#2c3338'), M.plastic).name = 'board';
      // Numbers only, printed on the board. The lesson gives each terminal its name as it is proved.
      POINTS.slice(0, 6).forEach(function (p) { var q = SPOT[p], t = print(canvas(96, 96, function (c) { words(c, p, 48, 52, 84, '#ffffff'); })), n = new T.Mesh(new T.PlaneGeometry(0.24, 0.24), basic({ map: t, transparent: true, depthWrite: false })); n.rotation.x = -Math.PI / 2; n.position.set(q[0] + 0.32, 2.868, q[2] + (q[2] > 0 ? 0.24 : -0.24)); n.renderOrder = 2; g.add(n); });
      var collars = [0, 1, 2].map(function () { return solid(BARE, { roughness: 0.38 }); });
      POINTS.slice(0, 6).forEach(function (p) { add(g, rod('y', 0.26, 0.23, 0.09, SPOT[p][0], 2.9, SPOT[p][2], null, 32), collars[WINDING[p]]).name = 'collar' + p; });
      list = [];
      POINTS.slice(0, 6).forEach(function (p) { var x = SPOT[p][0], z = SPOT[p][2]; list.push(rod('y', 0.17, 0.17, 0.03, x, 2.96, z, '#ead7a4'), hex('y', 0.135, 0.1, x, 3.1, z, '#d9b266'), rod('y', 0.068, 0.062, 0.44, x, 3.08, z, '#d9b266', 20)); for (i = 0; i < 4; i++) { var th = new T.TorusGeometry(0.067, 0.007, 6, 20); th.rotateX(Math.PI / 2); th.translate(x, 3.18 + i * 0.032, z); list.push(tint(th, '#d9b266')); } });
      list.push(rod('y', 0.06, 0.055, 0.44, SPOT.E[0], 2.92, 0, '#d9b266', 20), hex('y', 0.13, 0.09, SPOT.E[0], 2.93, 0, '#d9b266')); add(g, list, M.metal);
      add(g, [rod('y', 0.2, 0.2, 0.1, SPOT.E[0], 2.76, 0, '#2f8f45'), box(0.4, 0.03, 0.09, 0.01, SPOT.E[0], 2.825, 0, '#f0cf3a')], M.plastic).name = 'earth';
      add(g, tint(tube([vec([SPOT.E[0], 2.86, 0.06]), vec([1.72, 2.95, 0.4]), vec([1.66, 2.86, 0.74]), vec([1.6, 2.74, 0.9])], 0.035), '#3c9a4c'), M.plastic);
      add(g, [rod('y', 0.2, 0.17, 0.34, SPOT.F[0], 2.62, SPOT.F[2], '#a4abb0')], M.cast); add(g, [hex('y', 0.15, 0.1, SPOT.F[0], 2.84, SPOT.F[2], '#d6d9dc'), rod('y', 0.07, 0.06, 0.12, SPOT.F[0], 2.94, SPOT.F[2], '#d6d9dc', 20)], M.metal).name = 'frameStud';

      /* star links across 4, 5 and 6. They come off with the third safety step and rest on the bench */
      var links = group('links'), OFF = new T.Vector3(-1.7, -2.82, 3.15), linkT = 0;
      add(links, [-0.65, 0.35].map(function (x, n) { return box(1.24, 0.05, 0.24, 0.02, x, 3.0 + n * 0.052, -0.55); }), M.copper).name = 'starLinks';
      function stepLinks(offNow, dt, jump) { var goal = offNow ? 1 : 0; if (linkT !== goal) linkT = jump ? goal : goal ? Math.min(1, linkT + dt / 0.7) : Math.max(0, linkT - dt / 0.7); var k = smooth(linkT); links.position.copy(OFF).multiplyScalar(k); links.position.y += 1.6 * Math.sin(Math.PI * k); return linkT === goal; }

      /* box cover, laid on the bench */
      var lid = group('lid'); lid.position.set(-1.85, 0, 2.6); add(lid, [box(1.7, 0.1, 1.2, 0.05, 0, 0.06, 0, '#8d959b'), box(1.36, 0.05, 0.88, 0.03, 0, 0.12, 0, '#9aa2a8')], M.cast);

      /* isolator with its lock and tag. They show only once that step is confirmed */
      var iso = group('isolator'); iso.position.set(-2.55, 0, 1.75); add(iso, box(0.66, 0.86, 0.42, 0.06, 0, 0.43, 0, '#c9ced1'), M.paint); add(iso, [rod('z', 0.22, 0.22, 0.03, 0, 0.55, 0.22, '#f0cf3a'), rod('z', 0.15, 0.14, 0.08, 0, 0.55, 0.27, '#b9202b'), box(0.38, 0.09, 0.07, 0.025, 0, 0.55, 0.33, '#b9202b')], M.plastic);
      var lock = group('lock', iso); add(lock, box(0.2, 0.16, 0.1, 0.02, 0.13, 0.3, 0.32, '#c0232b'), M.plastic); var bow = new T.TorusGeometry(0.065, 0.018, 8, 20, Math.PI); bow.translate(0.13, 0.38, 0.32); add(lock, tint(bow, '#d6d9dc'), M.metal);
      var danger = face(lock, 0.3, 0.38, print(canvas(240, 304, function (c, w, h) { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#b9202b'; c.fillRect(0, 0, w, 88); words(c, 'DANGER', w / 2, 48, 48, '#fff'); words(c, 'DO NOT', w / 2, 146, 50, '#1b2429'); words(c, 'OPERATE', w / 2, 214, 46, '#1b2429'); }))); danger.position.set(-0.14, 0.23, 0.33);
      var proved = face(iso, 0.52, 0.17, print(canvas(416, 136, function (c, w, h) { c.fillStyle = '#1d6b3a'; c.fillRect(0, 0, w, h); words(c, 'PROVED DEAD', w / 2, 72, 54, '#fff'); }))); proved.position.set(0, 0.79, 0.216);

      /* tester: a plain yellow instrument with one selector and two sockets at the motor end */
      var kit = group('tester'); kit.position.set(1.55, 0, 2.95); kit.rotation.x = 0.13;
      add(kit, [box(1.62, 0.4, 1.9, 0.12, 0, 0.36, 0, '#30383d'), box(0.18, 0.5, 0.1, 0.02, 0.5, 0.2, -0.86, '#30383d'), box(0.18, 0.5, 0.1, 0.02, -0.5, 0.2, -0.86, '#30383d')], M.plastic); add(kit, box(1.42, 0.12, 1.7, 0.05, 0, 0.55, 0, '#e8b530'), M.plastic);
      var LCD = canvas(512, 208), lcdTex = print(LCD), lcdKey = null, glass = face(kit, 1.16, 0.47, lcdTex, true); glass.rotation.x = -Math.PI / 2; glass.position.set(0, 0.622, -0.46); add(kit, box(1.26, 0.03, 0.57, 0.02, 0, 0.605, -0.46, '#1b2226'), M.plastic, false).position.y = -0.008;
      var scale = face(kit, 1.1, 0.8, print(canvas(550, 400, function (c, w, h) { c.fillStyle = '#23292d'; c.fillRect(0, 0, w, h); words(c, '\u03a9', 92, 150, 78, '#fff'); words(c, '+ / \u2212', w / 2, 44, 62, '#fff'); words(c, 'IR', 458, 150, 70, '#ffd25a'); words(c, '500 V DC max', w / 2, 366, 44, '#ffd25a'); }))); scale.rotation.x = -Math.PI / 2; scale.position.set(0, 0.613, 0.36);
      var knob = group('selector', kit); knob.position.set(0, 0.62, 0.38); add(knob, [rod('y', 0.2, 0.18, 0.12, 0, 0.06, 0, '#aeb6ba', 36), box(0.07, 0.05, 0.34, 0.02, 0, 0.13, -0.02, '#1b2226')], M.plastic);
      var warnLamp = solid('#5a2420', { roughness: 0.25, emissive: '#ff2a18', emissiveIntensity: 0 }), bulb = new T.SphereGeometry(0.075, 20, 12); bulb.translate(0.6, 0.62, 0.02); add(kit, bulb, warnLamp, false).name = 'chargeLamp';
      add(kit, [-0.34, 0.34].map(function (x, n) { return rod('z', 0.13, 0.13, 0.1, x, 0.4, -0.98, n ? '#c0232b' : '#24292d'); }), M.plastic); kit.updateMatrixWorld(true);
      function screen(text) { if (lcdKey === text) return; lcdKey = text; var c = LCD.getContext('2d'); c.fillStyle = text ? '#c9e6c2' : '#8b9a94'; c.fillRect(0, 0, 512, 208); if (text) words(c, text, 256, 112, text.length > 7 ? 84 : 112, '#14232b'); lcdTex.needsUpdate = true; }

      /* test leads. Each tip rests on the point the lesson names */
      var leads = ['red', 'black'].map(function (name, n) {
        var c = new Cable(0.042), m = add(scene, c.geometry, M[name]), probe = group(name + 'Probe'); m.frustumCulled = false; m.name = name + 'Lead';
        add(probe, [rod('y', 0.012, 0.03, 0.34, 0, 0.17, 0, '#e2e6e8', 14)], M.metal); add(probe, [rod('y', 0.05, 0.05, 0.05, 0, 0.36, 0, null, 20), rod('y', 0.14, 0.14, 0.035, 0, 0.42, 0, null, 24), rod('y', 0.075, 0.09, 0.82, 0, 0.85, 0, null, 20), rod('y', 0.06, 0.045, 0.16, 0, 1.33, 0, null, 16)].map(function (q) { return tint(q, n ? '#24292d' : '#c0232b'); }), M.plastic);
        var ring = add(scene, tint((function () { var q = new T.TorusGeometry(0.31, 0.03, 10, 44); q.rotateX(Math.PI / 2); return q; })()), basic({ color: n ? '#1b2226' : '#ff3b36' }), false), halo = add(ring, tint((function () { var q = new T.TorusGeometry(0.35, 0.018, 8, 44); q.rotateX(Math.PI / 2); return q; })()), basic({ color: '#ffd25a' }), false);
        ring.name = name + 'Next'; ring.receiveShadow = halo.receiveShadow = false;
        return { name: name, cable: c, probe: probe, ring: ring, jack: kit.localToWorld(new T.Vector3(n ? -0.34 : 0.34, 0.4, -1.03)), park: { p: vec([-0.72 + n * 0.12, 0.13, 1.62 + n * 0.3]), d: vec([0.98, 0.04, 0.06]).normalize() }, at: null, t: 1, p: new T.Vector3(), d: new T.Vector3(0, 1, 0), p0: new T.Vector3(), d0: new T.Vector3() };
      }), b1 = new T.Vector3(), b2 = new T.Vector3(), b3 = new T.Vector3(), aimAt = new T.Vector3();
      function stepLead(l, to, lean, dt, jump) {
        var key = to + '|' + lean; if (l.at !== key) { l.t = jump || !l.at ? 1 : 0; l.at = key; l.p0.copy(l.p); l.d0.copy(l.d); l.moved = true; } else if (l.t < 1) l.t = jump ? 1 : Math.min(1, l.t + dt / 0.4); else if (!l.moved) return true;
        var k = smooth(l.t); if (to) { aimAt.fromArray(SPOT[to]); b3.set(lean * 0.62, 0.95, 0.16).normalize(); } else { aimAt.copy(l.park.p); b3.copy(l.park.d); }
        l.p.copy(l.p0).lerp(aimAt, k); if (l.t < 1) l.p.y += 0.45 * Math.sin(Math.PI * k); l.d.copy(l.d0).lerp(b3, k).normalize(); l.probe.position.copy(l.p); l.probe.quaternion.setFromUnitVectors(AXIS, l.d);
        b3.copy(l.p).addScaledVector(l.d, 1.4); b1.copy(l.jack); if (to) { b1.y += 1.6; b1.z -= 0.1; } else b1.z -= 0.6; b2.copy(b3).addScaledVector(l.d, to ? 0.9 : 0.5); if (to) b2.z += 1.5; l.cable.set(l.jack, b1, b2, b3);
        l.moved = l.t < 1; return l.t >= 1;
      }

      /* panel */
      mark(panel, 'ts-test', true);
      var name = node('div', 'ts-name', panel), lcd = node('div', 'ts-lcd', panel), info = node('div', 'ts-info', panel), who = node('p', '', info), what = node('p', '', info), put1 = node('p', '', info), count = node('p', '', info), note = node('div', 'ts-note', panel), warn = node('b', 'ts-bad', note), say = node('span', '', note), list2 = node('div', 'ts-list', panel), head = node('p', 'ts-name', list2);
      var steps = SAFETY.map(function (t) { var p = node('p', '', list2), k = node('i', '', p, '\u2713'); node('span', '', p, t); return k; }), strip = false;
      POINTS.forEach(function (p) { tags.push({ key: p, main: true, point: true, text: p, at: function () { return pt.fromArray(SPOT[p]); } }); });
      function partTag(text, at, when) { var t = { text: text, at: at, off: true, when: when }; tags.push(t); return t; }
      var extra = [partTag('Links off', function () { return pt.set(-1.85, 0.2, 2.6); }, function (e, d) { return d.ready && linkT === 1 && e < 0.02; }), partTag('Isolator', function () { return pt.set(-2.55, 0.86, 1.8); }, function (e, d) { return d.safe >= 1 && e < 0.02; }),
        partTag('Fan cowl', function () { return pt.set(-2.6 + body.cowl.position.x + 2.41, AXLE + 1.1, 0); }, apart), partTag('End shield', function () { return pt.set(body.de.position.x + 0.1, AXLE + 1.15, 0); }, apart), partTag('Rotor', function () { return pt.set(body.rotor.position.x + 1.9, AXLE + 0.6, 0.3); }, apart)];
      extra[1].name = function (d) { return d.safe >= 2 ? 'Locked off, proved dead' : 'Locked off, tagged out'; };
      function apart(e) { return e > 0.9; }

      parts = {
        size: function (W, H, small) { strip = small; return layoutPanel(W, H, small, 124); },
        hull: function (e, small) {
          var left = (small ? -2.6 : -2.9) - 1.5 * e, right = (small ? 2.6 : 3.3) + 2.3 * e, pts = [[left, AXLE + 1, 0], [right, AXLE, 0], [-1.8, 3.25, -1.3], [2.05, 3.25, -1.3], [-1.8, 3.3, 1.3], [-0.9, small ? 3.8 : 4.4, -0.5]];
          // On a phone the tester sits partly under the reading panel and the motor ends run to the edges, so the terminals stay big enough to tap.
          return pts.concat(small ? [[-1.6, 2.2, 1.3], [1.6, 2.2, 1.3]] : [[left, AXLE - 1, 0.4], [-2.9, 0, 3.3], [2.4, 0.2, 3.95], [-2.95, 0, 1.6]]);
        }, target: new T.Vector3(0, 2, 0.4), pan: 2.6
      };
      tapRig = function (x, y, s, d) {
        if (locked(d)) return {};
        var best = null, near = 10;
        function nearest() { POINTS.forEach(function (p) { var q = onScreen(pt.fromArray(SPOT[p])), r = Math.hypot(q[0] - x, q[1] - y); if (q[2] < 1 && r <= near) { near = r; best = p; } }); }
        nearest(); // right on a terminal always means that terminal, even if a name lies near it
        if (!best) tags.forEach(function (t) { if (t.point && t.on && x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) best = t.key; }); // a name counts as its terminal
        if (!best) { near = 30; nearest(); } // the same reach as the lesson's own tap
        if (!best) return {};
        var lead = s.next === 'black' ? 'black' : 'red', other = lead === 'red' ? 'black' : 'red', patch = { next: other };
        if (best === s[other]) patch[other] = s[lead]; // the leads swap places, never share a point
        patch[lead] = best; return patch;
      };
      show = function (s, d, view, dt, jump, e) {
        var ready = d.ready, next = s.next === 'black' ? 'black' : 'red', red = SPOT[s.red] || SPOT[1], black = SPOT[s.black] || SPOT[2], meter = METER[s.meter] ? s.meter : 'ohm', still = stepLinks(ready, dt, jump), on = d.live ? d.reading.text : 'READY', lean = red[0] >= black[0] ? 1 : -1;
        leads.forEach(function (l, n) { var to = ready && SPOT[s[l.name]] ? s[l.name] : '', q = n ? black : red; if (!stepLead(l, to, n ? -lean : lean, dt, jump)) still = false; l.ring.visible = ready && !d.charged && next === l.name; l.ring.position.set(q[0], q[1] - 0.12, q[2]); });
        moving = !still; lock.visible = d.safe >= 1; proved.visible = d.safe >= 2;
        collars.forEach(function (m, w) { m.color.set(has(d.done, w) ? TINT[w] : BARE); });
        knob.rotation.y = { ohm: 55, polarity: 0, ir: -55 }[meter] * RAD; warnLamp.emissiveIntensity = d.charged ? 2.2 : 0; warnLamp.color.set(d.charged ? '#ff4a3a' : '#5a2420');
        screen(ready && still ? on : ''); body.apart(e, 1.5, 2.3);
        /* words */
        var fault = d.finished && d.motor.fault; name.style.display = strip ? 'none' : ''; who.style.display = 'none';
        [lcd, info, note].forEach(function (o) { o.style.display = ready ? '' : 'none'; }); list2.style.display = ready ? 'none' : '';
        put(name, d.motor.name); put(lcd, ready ? on : ''); put(what, strip ? d.motor.name + ', ' + (meter === 'ir' ? 'IR 500 V DC max' : METER[meter]) : METER[meter]);
        put(put1, ready ? 'Red ' + pointName(d, s.red) + ', black ' + pointName(d, s.black) : ''); put(count, d.total + ' of ' + TESTS + (d.partials ? ', ' + d.partials + ' partial' : ' recorded'));
        warn.style.display = d.charged ? 'block' : 'none'; put(warn, d.charged ? 'Windings charged. Discharge now.' : ''); put(say, !ready ? '' : d.charged ? d.reading.say : notice(s, d)); mark(say, 'ts-bad', d.charged || fault); mark(panel, 'ts-alert', d.charged);
        put(head, d.charged ? 'Windings charged. Discharge now.' : (strip ? d.motor.name + ': before' : 'Before') + ' any resistance test'); mark(head, 'ts-bad', d.charged); steps.forEach(function (k, n) { mark(k, 'ts-yes', d.safe > n); });
        tags.forEach(function (t) {
          if (!t.point) { t.off = !t.when(e, d); if (t.name) t.text = t.name(d); return; }
          t.text = pointName(d, t.key); var w = WINDING[t.key]; t.cls = w !== undefined && has(d.done, w) ? 'ts-p' + w : '';
        });
        return [d.motor.name, d.done, d.safe, ready, d.charged, s.meter, s.red, s.black, s.next, on, d.reading.say, d.live, d.kept, d.finished, linkT];
      };
    }

    /* ================= LESSON-MCH-09 ================= */
    function starter() {
      bench(7.0, -1.3, 2.1, 0.3);
      var X = [-2.15, -1.7, -1.25], g, i, list, shell = mat({ roughness: 0.46, metalness: 0.65, bumpMap: tx.cast, bumpScale: 0.5, emissive: '#ff3a08', emissiveIntensity: 0 }), body = motor(null, 1.8, 0.82, 1.95, 1.08, shell), wire = LINE.map(function (l) { return solid(l[1], { roughness: 0.36 }); }), feed = LINE.map(function (l) { return solid(l[1], { roughness: 0.36 }); });

      /* mounting plate */
      g = group('starter');
      add(g, [box(2.5, 3.6, 0.08, 0.04, -1.62, 1.88, -0.16, '#d3d9dc'), box(2.5, 0.09, 0.9, 0.03, -1.62, 0.05, 0, '#59646b'), box(0.1, 0.7, 0.55, 0.03, -2.7, 0.4, -0.3, '#59646b'), box(0.1, 0.7, 0.55, 0.03, -0.54, 0.4, -0.3, '#59646b')], M.paint);
      add(g, [2.98, 2.0, 0.9].map(function (y) { return box(2.3, 0.16, 0.05, 0.01, -1.62, y, -0.1, '#c3c9cc'); }), M.metal);

      /* HRC fuses in open holders. Two go dark when they clear the L1 to L2 short */
      add(g, box(1.5, 0.8, 0.26, 0.05, -1.7, 3.0, 0.03, '#39434a'), M.plastic); var fuses = X.map(function (x, n) { var m = solid('#f1ecdf', { roughness: 0.6 }); add(g, rod('y', 0.115, 0.115, 0.36, x, 3.0, 0.29, null, 32), m).name = 'fuse' + n; return m; });
      list = []; X.forEach(function (x) { [-1, 1].forEach(function (e) { list.push(rod('y', 0.125, 0.125, 0.1, x, 3.0 + e * 0.21, 0.29, '#d9b266', 32), box(0.2, 0.07, 0.24, 0.015, x, 3.0 + e * 0.3, 0.24, '#d9b266')); }); }); add(g, list, M.metal);

      /* contactor. One bridge a pole, all on one carrier: up and closed, or down and open */
      add(g, [box(1.62, 0.95, 0.3, 0.05, -1.7, 2.0, 0.05, '#39434a'), box(1.62, 0.16, 0.5, 0.03, -1.7, 1.58, 0.12, '#222a2f')], M.plastic);
      list = []; X.forEach(function (x) { [-1, 1].forEach(function (e) { list.push(box(0.13, 0.09, 0.2, 0.012, x + e * 0.12, 2.09, 0.29, '#d9b266'), rod('y', 0.045, 0.045, 0.03, x + e * 0.12, 2.03, 0.31, '#eef1f2', 18), rod('y', 0.026, 0.026, 0.42, x + e * 0.12, 2.09 + (e < 0 ? 0.23 : -0.21), 0.225, '#d9b266', 12)); }); }); add(g, list, M.metal).name = 'fixedContacts';
      var bridges = group('bridges', g); add(bridges, X.map(function (x) { return box(0.38, 0.05, 0.1, 0.012, x, 1.99, 0.33); }), M.copper); add(bridges, [box(1.2, 0.07, 0.07, 0.015, -1.7, 1.925, 0.33, '#e4e8e9')], M.plastic);
      var cover = group('arcCover', g); add(cover, box(1.5, 0.72, 0.34, 0.04, -1.7, 2.04, 0.36), M.clear, false);

      /* links between the three devices */
      list = []; X.forEach(function (x) { list.push(tube([vec([x, 2.7, 0.24]), vec([x, 2.6, 0.24]), vec([x - 0.12, 2.5, 0.225]), vec([x - 0.12, 2.42, 0.225])], 0.04), tube([vec([x + 0.12, 1.74, 0.225]), vec([x + 0.12, 1.5, 0.3]), vec([x, 1.38, 0.24]), vec([x, 1.24, 0.2])], 0.04)); }); list = list.map(function (q) { return tint(q, '#2a3136'); }); add(g, list, M.plastic);

      /* thermal overload relay: three heated strips behind a cover that carries the dial */
      add(g, box(1.62, 0.95, 0.24, 0.05, -1.7, 0.85, 0.02, '#39434a'), M.plastic); var strips = X.map(function (x) {
        var o = group('strip', g), m = solid('#c9a37a', { metalness: 0.9, roughness: 0.32, emissive: '#ff4a10', emissiveIntensity: 0 }), coil = [], n; o.position.set(x - 0.05, 1.22, 0.2);
        add(o, box(0.05, 0.66, 0.11, 0.01, 0, -0.33, 0), m); for (n = 0; n <= 70; n++) coil.push(new T.Vector3(0.055 * Math.cos(n / 10 * TAU), -0.12 - 0.36 * n / 70, 0.085 * Math.sin(n / 10 * TAU))); add(o, tint(tube(coil, 0.012, 6), '#8f7f70'), M.metal); return { group: o, material: m };
      });
      var relay = group('relayCover', g); add(relay, box(1.62, 0.93, 0.36, 0.06, -1.7, 0.85, 0.42, '#262d32'), M.plastic);
      var DIAL = new T.Vector3(-2.0, 0.85, 0.62), SCALE = canvas(552, 528), scaleTex = print(SCALE), scaleKey = '', scale = face(relay, 0.92, 0.88, scaleTex);
      function printScale(low, high) {
        var c = SCALE.getContext('2d'), w = 552, h = 528; if (scaleKey === low + '|' + high) return; scaleKey = low + '|' + high; scaleTex.needsUpdate = true;
        c.fillStyle = '#e8ebea'; c.fillRect(0, 0, w, h); for (var a = Math.ceil(low); a <= high; a++) { var t = dialAngle(a, low, high) * RAD, big = a === low || a % 10 === 0, r1 = big ? 196 : 184; c.strokeStyle = '#1b2429'; c.lineWidth = big ? 8 : 4; c.beginPath(); c.moveTo(w / 2 + 166 * Math.cos(t), h / 2 - 166 * Math.sin(t)); c.lineTo(w / 2 + r1 * Math.cos(t), h / 2 - r1 * Math.sin(t)); c.stroke(); if (big) words(c, String(a), w / 2 + 230 * Math.cos(t), h / 2 - 226 * Math.sin(t), 48, '#1b2429'); }
        words(c, 'A', w / 2, h - 36, 48, '#1b2429');
      } scale.position.set(DIAL.x, DIAL.y, 0.605);
      var dial = group('dial', relay); dial.position.copy(DIAL); add(dial, rod('z', 0.25, 0.23, 0.1, 0, 0, 0.03, '#f0c94c', 40), M.plastic); add(dial, [box(0.23, 0.045, 0.03, 0.008, 0.12, 0, 0.09, '#1b2429')], M.plastic).name = 'pointer';
      var flag = solid('#6b7b83', { roughness: 0.3, emissive: '#ffd23f', emissiveIntensity: 0 }); add(relay, box(0.26, 0.15, 0.05, 0.015, -1.2, 0.66, 0.61), flag).name = 'tripFlag'; add(relay, [rod('z', 0.09, 0.09, 0.07, -1.2, 1.05, 0.63, '#2f62ad'), box(0.32, 0.03, 0.02, 0.005, -1.2, 0.86, 0.605, '#59646b')], M.plastic);

      /* phase failure relay */
      var watch = solid('#3a4248', { roughness: 0.25, emissive: '#35c46a', emissiveIntensity: 0 }); add(g, [box(0.36, 0.78, 0.4, 0.04, -0.62, 0.9, 0.08, '#d9dedf')], M.plastic); var eye = new T.SphereGeometry(0.075, 20, 12); eye.translate(-0.62, 1.05, 0.28); add(g, eye, watch, false).name = 'phaseLamp';
      add(g, [0.82, 0.75, 0.68].map(function (y) { return box(0.24, 0.025, 0.02, 0.005, -0.62, y, 0.28, '#59646b'); }), M.plastic, false);

      /* supply tails in at the top, then the three motor cables */
      X.forEach(function (x, n) { add(g, tube([vec([x, 3.95, 0.05]), vec([x, 3.62, 0.16]), vec([x, 3.34, 0.24])], 0.05), feed[n]).name = 'supply' + n; });
      add(g, X.map(function (x) { return rod('y', 0.075, 0.075, 0.14, x, 0.36, 0.14, '#d9b266', 20); }), M.metal);
      var paths = X.map(function (x, n) { return bend([vec([x, 0.36, 0.14]), vec([x, 0.15, 0.3]), vec([x + 0.05, 0.1, 0.78 + n * 0.17]), vec([0.2 + n * 0.1, 0.1, 1.0 + n * 0.17]), vec([0.42 + n * 0.06, 1.0, 1.1 - n * 0.02]), vec([0.72, 2.12, 0.42 - n * 0.2]), vec([1.42, 2.12, 0.22 - n * 0.2])], 0.3); });
      var runs = paths.map(function (p, n) { var a = add(g, tube(p, 0.05), wire[n]), b = add(g, tube(p, 0.07), wire[n]); a.name = 'cable' + n; b.visible = false; var curve = new T.CatmullRomCurve3(p, false, 'centripetal'), pts = curve.getSpacedPoints(80); return { thin: a, thick: b, pts: pts }; });
      var beadGeo = new T.SphereGeometry(1, 14, 10), beads = new T.InstancedMesh(beadGeo, basic({ color: '#ffb43a' }), 12), rims = new T.InstancedMesh(new T.SphereGeometry(1.2, 14, 10), basic({ color: '#3a1602', side: T.BackSide }), 12), mx = new T.Matrix4(); [beads, rims].forEach(function (o) { o.frustumCulled = false; o.count = 0; scene.add(o); made.push(o); }); beads.name = 'current';

      /* motor terminal box, nameplate and a coupling with one bright spoke */
      var MX = 1.95, MY = 1.08, top = body.frame; add(top, [box(0.8, 0.14, 0.6, 0.03, 0, 0.84, 0, '#8d959b'), box(1.06, 0.46, 0.86, 0.06, 0, 1.06, 0, '#a4abb0'), box(1.12, 0.07, 0.92, 0.03, 0, 1.31, 0, '#8d959b')], shell); add(top, [0.22, 0.02, -0.18].map(function (z) { return rod('x', 0.09, 0.09, 0.1, -0.57, 1.04, z, '#d9b266', 20); }), M.metal);
      var PLATE = canvas(640, 256), plateTex = print(PLATE), plateKey = '', plate = face(top, 0.9, 0.36, plateTex); plate.position.set(0, 1.06, 0.436);
      function nameplate(s, d) { var key = s.kw + '|' + d.flc.toFixed(1); if (key === plateKey) return; plateKey = key; var c = PLATE.getContext('2d'); c.fillStyle = '#dfe3e4'; c.fillRect(0, 0, 640, 256); c.strokeStyle = '#31404a'; c.lineWidth = 8; c.strokeRect(12, 12, 616, 232); words(c, s.kw + ' kW   FLC ' + d.flc.toFixed(1) + ' A', 320, 96, 68, '#1b2429'); words(c, 'Example motor', 320, 184, 50, '#1b2429', 'center', 600); plateTex.needsUpdate = true; }
      var hub = group('coupling', body.rotor); add(hub, [rod('x', 0.17, 0.17, 0.26, 1.72, 0, 0, '#c3ccd0'), turned([[1.68, 0.46], [1.78, 0.46], [1.78, 0.38], [1.68, 0.38]], '#c3ccd0')].concat([90, 180, 270].map(function (a) { return radial(box(0.07, 0.24, 0.09, 0.015, 1.73, 0, 0, '#c3ccd0'), 0.28, a); })), M.metal); add(hub, radial(box(0.09, 0.32, 0.1, 0.015, 1.73, 0, 0, '#e05a2b'), 0.3, 0), M.plastic).name = 'spoke';

      /* panel */
      mark(panel, 'ts-guard', true); var title = node('div', 'ts-name', panel), left = node('div', '', panel), right = node('div', '', panel), foot = node('div', 'ts-foot', panel);
      function bar(parent, colour, trip) { var b = node('div', 'ts-bar', parent), f = node('i', '', b); f.style.background = colour; if (trip) node('u', '', b); return f; }
      var rows = LINE.map(function (l) { var r = node('div', 'ts-row', left); node('span', '', r, l[0]); var f = bar(r, 'var(--p' + LINE.indexOf(l) + ')'); return { fill: f, text: node('span', '', r) }; });
      var heats = ['Overload', 'Winding'].map(function (n, k) { var o = node('div', 'ts-heat', right), p = node('p', '', o); return { part: n, name: node('span', '', p), pct: node('span', '', p), fill: bar(o, k ? '#c96f33' : '#d9912b', true), colour: k ? '#c96f33' : '#d9912b' }; });
      function fill(f, share) { f.style.transform = 'scaleX(' + clamp(share, 0, 1).toFixed(4) + ')'; }

      function dialAt() { return dial.getWorldPosition(pt); }
      function dialSeen() { var p = dialAt(), z = camera.position.z - p.z; return z > 0.16 * camera.position.distanceTo(p); }
      function atMotor() { return pt.set(MX, MY, 0.86); } function atCable() { return pt.copy(runs[1].pts[36]); }
      var T1 = { key: 'dial', main: true, text: '', at: function () { var p = dialAt(); p.y -= 0.32; return p; }, below: true }, T2 = { key: 'motor', main: true, text: '', at: atMotor }, T3 = { key: 'cable', main: true, text: 'Cables', at: atCable, below: true };
      var T4 = { text: 'Fuses', at: function () { return pt.set(-0.98, 3.05, 0.2); } }, T5 = { text: '', at: function () { return pt.set(-0.95, 2.05, 0.3); } }, T6 = { text: '', at: function () { return pt.set(-0.62, 1.28, 0.2); } }, T7 = { text: 'Trip flag', at: function () { return pt.set(-1.2, 0.66, 0.64 + relay.position.z); }, below: true }, T8 = { text: 'Heated strips', at: function () { return pt.set(-1.7, 1.1, 0.26); } }, T9 = { text: 'End shield', at: function () { return pt.set(MX + body.de.position.x + 0.1, MY + 0.86, 0); } };
      tags.push(T1, T2, T3, T4, T5, T6, T7, T8, T9);

      parts = {
        size: function (W, H, small) { return layoutPanel(W, H, small, 122); },
        hull: function (e) { return [[-2.9, 3.95, 0], [-2.9, 0, 0.45], [-0.4, 3.7, -0.2], [-2.9, 0, -0.45], [0.3, 0, 1.45], [2.7, 0, 1.0], [MX + 1.85 + 1.5 * e, MY + 0.45, 0], [MX + 1.85 + 1.5 * e, MY - 0.45, 0.2], [-2.5, 0.4, 0.7 + 1.1 * e], [MX + 0.5, 2.5, 0.4]]; },
        target: new T.Vector3(0.3, 1.8, 0.2), pan: 2.6
      };
      var hitMotor = new T.Mesh(new T.BoxGeometry(2.9, 1.9, 1.75), M.floor), hitBox = new T.Mesh(new T.BoxGeometry(1.1, 0.7, 0.9), M.floor), hitPlate = new T.Mesh(new T.BoxGeometry(2.5, 3.6, 0.2), M.floor), ray = new T.Raycaster();
      hitMotor.position.set(MX - 0.1, 0.98, 0); hitBox.position.set(MX, 2.12, 0); hitPlate.position.set(-1.62, 1.88, -0.12); [hitMotor, hitBox, hitPlate].forEach(function (m) { m.visible = false; scene.add(m); });
      function jump(s, event) { return { event: event, phase: s.stepMode ? 135 : 120, playing: !s.stepMode }; } // just before the event, or just after it in Step mode, as in the lesson
      tapRig = function (x, y, s, d) {
        function near(p) { var q = onScreen(p); return q[2] < 1 ? Math.hypot(q[0] - x, q[1] - y) : 1e9; }
        function act(key) { return key === 'dial' ? { dial: d.wanted } : jump(s, key === 'motor' ? 'over' : 'phase'); }
        if (dialSeen() && near(dialAt()) <= 24) return act('dial');
        var named = tags.filter(function (t) { return t.key && t.on && x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h; })[0]; if (named && (named.key !== 'dial' || dialSeen())) return act(named.key);
        ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera); var hit = ray.intersectObjects([hitMotor, hitBox, hitPlate], false)[0], best = 22, cable = false;
        runs.forEach(function (r) { r.pts.forEach(function (p, n) { if (n % 2) return; var q = near(p); if (q <= best && !(hit && hit.distance + 0.4 < camera.position.distanceTo(p))) { best = q; cable = true; } }); });
        if (hit && hit.object !== hitPlate && !(cable && best <= 7)) return act('motor');
        return cable ? act('cable') : {};
      };
      show = function (s, d, view, dt, quick, e) {
        var now = d.now, off = !!now.off, blown = now.off === 'fuse', open = off && !blown || now.rest, amps = now.lines, tidy = e < 0.02, lost = s.event === 'phase' && d.event, state = verdict(s, d), bad = alarm(s, d), goal = open ? -0.17 : 0;
        if (bridges.position.y !== goal) { var step = dt / 0.08 * 0.17; bridges.position.y = quick || Math.abs(goal - bridges.position.y) <= step ? goal : bridges.position.y + (goal < bridges.position.y ? -step : step); } moving = bridges.position.y !== goal;
        fuses.forEach(function (m, n) { m.color.set(blown && n < 2 ? '#2c211d' : '#f1ecdf'); });
        flag.color.set(off && !blown ? '#ffd23f' : '#6b7b83'); flag.emissiveIntensity = off && !blown ? 0.8 : 0;
        var guard = s.guard === 'on'; watch.emissive.set(now.off === 'phase' ? '#ff2a18' : '#35c46a'); watch.emissiveIntensity = guard ? 1.5 : 0;
        var low = d.dialLow || 3, high = d.dialHigh || 40; printScale(low, high); dial.rotation.z = dialAngle(s.dial, low, high) * RAD;
        var heat = clamp(now.relay, 0, 1); strips.forEach(function (o) { o.group.rotation.z = 0.24 * heat; o.material.emissiveIntensity = 0.5 * heat; });
        M.coil.emissiveIntensity = 0.7 * clamp(now.winding, 0, 1); shell.emissiveIntensity = d.hot ? 0.3 : 0;
        feed.forEach(function (m, n) { m.color.set(!(amps[n] > 0) && lost && n === 0 ? DEAD : LINE[n][1]); });
        wire.forEach(function (m, n) { m.color.set(amps[n] > 0 ? LINE[n][1] : DEAD); var big = amps[n] > d.flc * 1.2; runs[n].thick.visible = big; runs[n].thin.visible = !big; });
        // Same positions as the drawn view: four markers a cable, moved only by the lesson phase. Bigger means more current.
        var n = 0; if (tidy) runs.forEach(function (r, j) { if (!(amps[j] > 0)) return; var size = clamp(0.066 + 0.02 * amps[j] / d.flc, 0.066, 0.14); for (var m = 0; m < 4; m++) { var p = r.pts[Math.round((s.phase / 60 + m / 4 + 0.12) % 1 * 80)]; mx.makeScale(size, size, size); mx.setPosition(p.x, p.y, p.z); beads.setMatrixAt(n, mx); rims.setMatrixAt(n, mx); n++; } });
        beads.count = rims.count = n; beads.visible = rims.visible = n > 0; beads.instanceMatrix.needsUpdate = rims.instanceMatrix.needsUpdate = true;
        var turnBy = off || now.rest || !tidy ? 40 : s.phase * 8; body.rotor.rotation.x = body.fan.rotation.x = turnBy * RAD;
        body.apart(e, 0, 1.5); relay.position.z = 1.0 * e; cover.position.z = 0.8 * e; nameplate(s, d);
        /* words */
        put(title, state); mark(title, 'ts-bad', bad); mark(title, 'ts-good', !bad);
        rows.forEach(function (r, j) { fill(r.fill, amps[j] / d.flc / 2); put(r.text, amps[j].toFixed(1) + ' A'); });
        [now.relay, now.winding].forEach(function (v, j) { var o = heats[j]; put(o.name, heatName(o.part, d)); put(o.pct, Math.round(v * 100) + '%'); fill(o.fill, 0.8 * v); o.fill.style.background = v >= 1 ? '#c22a22' : o.colour; });
        put(foot, 'Dial ' + s.dial.toFixed(1) + ' A, ' + (s.place === 'delta' ? 'overload inside delta loop' : 'overload in supply line') + '. Overload sees ' + now.sensed.toFixed(1) + ' A.');
        T1.text = 'Dial ' + s.dial.toFixed(1) + ' A'; T2.text = 'Motor FLC ' + d.flc.toFixed(1) + ' A'; T4.text = blown ? 'L1 and L2 fuses blown' : 'Fuses'; T5.text = open ? 'Contacts open' : 'Contacts closed'; T6.text = 'Phase failure protection ' + (guard ? 'on' : 'off');
        T1.seen = dialSeen; T4.seen = T5.seen = T6.seen = dialSeen; T7.seen = dialSeen; T7.off = !(off && !blown) || !tidy; T8.off = T9.off = e < 0.9; T3.off = !tidy;
        return [s.phase, s.event, s.dial, low, high, s.place, s.guard, s.kw, s.pf, s.eff, state, bad, now.sensed, now.relay, now.winding, amps.join(), open];
      };
    }

    // Beside the picture when there is room, under it on a phone. The size never depends on the words.
    function layoutPanel(W, H, small, low) {
      var w = small ? W : Math.round(clamp(W * 0.32, 206, 240)), h = small ? low : H; mark(panel, 'ts-strip', small); mark(panel, 'ts-side', !small);
      panel.style.width = w + 'px'; panel.style.height = h + 'px'; panel.style.transform = 'translate(' + (W - w) + 'px,' + (H - h) + 'px)'; return { right: small ? 0 : w, top: 8, bottom: small ? h : 4 };
    }

    /* ---------- lights and look ---------- */
    var tapRig = null, key = new T.DirectionalLight(), fillLight = new T.DirectionalLight(), rim = new T.DirectionalLight(), envs = {}, style = 0, small = false;
    key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -5; sc.near = 1; sc.far = 26; scene.add(key, fillLight, rim);
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      var look = LOOKS[next]; style = next;
      if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure; stage.className = 'ts-stage ' + look.css; stage.style.background = look.back;
      lamp(key, look.key); lamp(fillLight, look.fill); lamp(rim, look.rim); M.floor.opacity = look.floor; M.blob.opacity = look.blob;
    }

    /* ---------- name tags ---------- */
    var W = 0, H = 0, pad = { right: 0, top: 0, bottom: 0 }, spot = new T.Vector3();
    function onScreen(p) { spot.copy(p).project(camera); return [(spot.x + 1) / 2 * W, (1 - spot.y) / 2 * H, spot.z]; }
    function buildTags() { tags.forEach(function (t) { t.el = node('div', 'ts-tag', layer); t.line = shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }, svg); t.side = -1; t.cls = t.cls || ''; }); }
    function layout(labels) {
      var used = [], right = W - pad.right - 4, low = H - pad.bottom - 3, studs = tags.filter(function (t) { return t.point; }).map(function (t) { var p = onScreen(t.at()); return [t, p[0], p[1]]; });
      tags.forEach(function (t) {
        var p = null; t.on = labels && !t.off && (!small || !!t.main) && (!t.seen || t.seen()); if (t.on) { p = onScreen(t.at()); if (p[2] >= 1) t.on = false; }
        t.el.style.display = t.line.style.display = t.on ? '' : 'none'; if (!t.on) return;
        var name = 'ts-tag ' + t.cls; if (t.el.className !== name) t.el.className = name; put(t.el, t.text); if (t.size !== t.text) { t.size = t.text; t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; }
        // Four places to try. The first clear one wins, and a name holds its place unless something is in the way.
        var gap = t.point ? 11 : 13, spots = [[p[0] - t.w / 2, p[1] - t.h - gap], [p[0] - t.w / 2, p[1] + gap], [p[0] - t.w - 14, p[1] - t.h / 2], [p[0] + 14, p[1] - t.h / 2]], best = null, cost = 1e9;
        if (t.below) spots.unshift(spots.splice(1, 1)[0]);
        spots.forEach(function (q, n) {
          var x = clamp(q[0], 4, Math.max(4, right - t.w)), y = clamp(q[1], 4, Math.max(4, low - t.h)), c = n * 6 + 3 * Math.hypot(x - q[0], y - q[1]) - (n === t.side ? 5 : 0);
          used.forEach(function (u) { c += Math.max(0, Math.min(x + t.w, u.x + u.w) - Math.max(x, u.x) + 3) * Math.max(0, Math.min(y + t.h, u.y + u.h) - Math.max(y, u.y) + 2); });
          studs.forEach(function (q) { if (q[0] !== t && q[1] > x - 8 && q[1] < x + t.w + 8 && q[2] > y - 8 && q[2] < y + t.h + 8) c += 90; }); // keep off the other terminals
          if (c < cost) { cost = c; best = [x, y, n]; }
        });
        t.x = best[0]; t.y = best[1]; t.side = best[2]; used.push({ x: t.x, y: t.y, w: t.w, h: t.h }); t.el.style.transform = 'translate(' + t.x.toFixed(1) + 'px,' + t.y.toFixed(1) + 'px)';
        t.line.setAttribute('d', 'M' + clamp(p[0], t.x, t.x + t.w).toFixed(1) + ' ' + clamp(p[1], t.y, t.y + t.h).toFixed(1) + 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1));
      });
    }

    /* ---------- framing: one outline covers every state, so only Explode and a new size move the camera ---------- */
    var fitDist = 10, fitTarget = new T.Vector3(), probeCam = new T.PerspectiveCamera(27, 1, 0.5, 90), framed = false, turn = 0, turnLeft = 0, dirtySize = true;
    function homeward() { return HOME.clone().applyAxisAngle(AXIS, -turn * RAD); }
    function fitView(e) {
      var pts = parts.hull(e, small).map(vec), halfW = Math.max(0.3, 1 - (pad.right + 14) / W), halfH = Math.max(0.25, 1 - (pad.top + pad.bottom + 10) / H), aim = parts.target.clone(), dist = 14, v = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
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
      var next = fitView(e), start = home || !framed, dir = start ? homeward() : camera.position.clone().sub(controls.target), ratio = start ? 1 : dir.length() / fitDist;
      if (start) controls.target.copy(next.target); else controls.target.add(next.target).sub(fitTarget);
      dir.normalize(); fitDist = next.dist; fitTarget.copy(next.target); controls.minDistance = fitDist * 0.35; controls.maxDistance = fitDist * 1.7;
      camera.position.copy(controls.target).addScaledVector(dir, clamp(fitDist * ratio, controls.minDistance, controls.maxDistance)); camera.lookAt(controls.target); framed = true; dirty = true;
    }
    function resize() {
      dirtySize = false; W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return; small = W < 560; pad = parts.size(W, H, small);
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
      // Turn view 30 degrees comes from the lesson store. More angle carries the near side to the right.
      var asked = Number(s.angle) || 0;
      if (!began) { turn = asked; framed = false; reframe(smooth(explode)); } else if (asked !== turn) { if (!homeNext) turnLeft += wrap(asked - turn); turn = asked; }
      if (turnLeft) { var part = jump || Math.abs(turnLeft) < 0.05 ? turnLeft : turnLeft * (1 - Math.exp(-dt * 9)); turnLeft -= part; camera.position.sub(controls.target).applyAxisAngle(AXIS, -part * RAD).add(controls.target); dirty = true; }
      var goal = view.exploded ? 1 : 0;
      if (explode !== goal) { var step = dt / 0.9; explode = jump || Math.abs(goal - explode) <= step ? goal : explode + (goal > explode ? step : -step); reframe(smooth(explode)); }
      if (homeNext) {
        homeNext = false; turnLeft = 0; var from = camera.position.clone(), old = controls.target.clone(); reframe(smooth(explode), true);
        glide = jump ? null : { t: 0, dir: from.clone().sub(old).normalize(), len: from.distanceTo(old), target: old };
      }
      var was = moving, e = smooth(explode), sig = show(s, d, view, dt, jump, e).concat(view.labels !== false).join('|'); began = true; apartNote.style.display = e > 0.02 ? '' : 'none';
      if (moving || was || sig !== signature) { signature = sig; dirty = true; }
      if (glide) { // ease home, and give way as soon as the user takes hold
        glide.t = Math.min(1, glide.t + dt / 0.6); var g = smooth(glide.t), home = homeward(), way = glide.dir.clone().lerp(home, g); if (way.lengthSq() < 0.01) way.copy(home);
        controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(way.normalize(), glide.len + (fitDist - glide.len) * g); dirty = true; if (glide.t >= 1) glide = null;
      }
      controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > parts.pan) { pt.copy(controls.target).sub(fitTarget).multiplyScalar(parts.pan / pan - 1); controls.target.add(pt); camera.position.add(pt); dirty = true; }
      if (!dirty) return; dirty = false; // a paused, untouched picture keeps its last frame
      renderer.render(scene, camera); layout(view.labels !== false);
    }

    function tap(x, y, w, h, s, d) {
      if (!alive || !began || lost || !s || !d || !isFinite(x) || !isFinite(y)) return {};
      x *= W / (w > 0 ? w : W); y *= H / (h > 0 ? h : H); if (x < 0 || y < 0 || x > W - pad.right || y > H - (small ? pad.bottom : 0)) return {}; // off the picture or on the reading panel
      camera.updateMatrixWorld(); scene.updateMatrixWorld(); return tapRig(x, y, s, d);
    }

    function dispose() {
      if (!alive) return; alive = false;
      if (watcher) watcher.disconnect(); window.removeEventListener('resize', onSize); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('webglcontextlost', onLost); el.removeEventListener('webglcontextrestored', onBack);
      controls.removeEventListener('change', onChange); controls.dispose();
      scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); made.forEach(function (o) { o.dispose(); }); all.forEach(function (m) { m.dispose(); });
      Object.keys(tx).forEach(function (k) { tx[k].dispose(); }); texs.forEach(function (t) { t.dispose(); }); Object.keys(envs).forEach(function (k) { envs[k].dispose(); });
      key.shadow.dispose(); renderer.dispose(); [css, stage].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    }

    try { if (first) tests(); else starter(); buildTags(); } catch (error) { dispose(); throw error; } // the lab reports it and shows its drawn view
    watcher = window.ResizeObserver ? new ResizeObserver(onSize) : null; if (watcher) watcher.observe(host); window.addEventListener('resize', onSize);
    controls.addEventListener('change', onChange); el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);
    return { update: update, reset: function () { homeNext = true; dirty = true; }, dispose: dispose, tap: tap };
  };
})();
