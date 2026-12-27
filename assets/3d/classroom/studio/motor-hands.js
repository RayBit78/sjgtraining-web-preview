/* ENG-EMT-001 · studio/motor-hands.js · LESSON-MCH-01 only
   The hands-on motor: the rendered motor (MOT-TE3-01) as a real 3D object. Turn it, pull its parts out along their own paths,
   open it with one slider, look closer and put it back together. studio/motor-views.js shows it first on the 3D Machine tab.

   Loaded as an extra file by shell/course.js, before motor-views.js. The mesh is a separate, larger file, fetched by a script tag only
   when this view is first shown. No network, no fetch, no storage. studio/motor-views.css holds the styles, under mh- names.

   Rules this file keeps:
   - The words name each part and its job. They never say which parts turn in a running motor, because the live activity asks that.
   - It never writes a prediction, a reveal or an answer. The only lesson setting it writes is rigPart, the chosen part.
   - The parts separate for viewing only. It shows no strip-down order, fit or rating.
   - Only stock Three.js materials, so there is no shader of our own to fail on a classroom computer.

   Axes are the scene's own: metres, x along the shaft towards the drive end, z up. The studio and camera stay still and the motor turns
   on the spot, so the lighting matches the pictures from every side. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {}, RAD = Math.PI / 180;
  var MESH = 'assets/ENG-EMT-001_MOT-TE3-01_Mesh.js';

  /* ================= the maths, with no page and no WebGL ================= */

  // Each train runs from the inside out. A part pulled out takes the parts outside it along, and a part pushed in takes the parts inside it.
  var TRAINS = [['stator', 'rotor', 'bearD', 'shieldD'], ['bearN', 'shieldN', 'fan', 'cowl'], ['box']];
  var GROUPS = [].concat.apply([], TRAINS);
  // The two keys lift out of their slots only once the parts around them have cleared. lag holds the fan key back on the shaft while the fan slides off.
  var LIFT = { fan: { lag: 0.07, from: 0.4, to: 0.75 }, rotor: { lag: 0, from: 0.65, to: 1 } };

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function ease(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function groupOf(part) { return part === 'shaft' ? 'rotor' : part; }
  function all(v) { var out = {}; GROUPS.forEach(function (g) { out[g] = v; }); return out; }
  function spread(f) { return GROUPS.reduce(function (sum, g) { return sum + f[g]; }, 0) / GROUPS.length; }
  function even(f) { return GROUPS.every(function (g) { return Math.abs(f[g] - f[GROUPS[0]]) < 0.005; }); }
  // Travel runs from 0, in place, to 1, where the exploded picture has it.
  function move(f, group, to) {
    var out = Object.assign({}, f), v = clamp(to, 0, 1), train = TRAINS.find(function (t) { return t.indexOf(group) >= 0; });
    if (!train) return out;
    train.forEach(function (g, i) {
      var me = train.indexOf(group);
      out[g] = i === me ? v : i > me ? Math.max(out[g], v) : Math.min(out[g], v);
    });
    return out;
  }
  // Where a node sits at travel f. Straight along its path, except the two keys above. Moving frames pass out, so no new list is made for each part.
  function place(node, f, out) {
    var o = node.offset, up = LIFT[node.group], p = out || [0, 0, 0];
    if (!up || !o[2]) { p[0] = o[0] * f; p[1] = o[1] * f; p[2] = o[2] * f; }
    else { p[0] = o[0] * f + up.lag * Math.sin(Math.PI * f); p[1] = 0; p[2] = o[2] * ease(up.from, up.to, f); }
    return p;
  }

  // The camera stands where the complete picture was taken. Yaw turns the motor under it, so yaw 0 matches that picture.
  function poses(views) {
    var a = views.assembled.toCamera, b = views.exploded.toCamera, turn = Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]);
    return {
      side: Math.atan2(a[1], a[0]),
      home: { yaw: 0, pitch: Math.asin(a[2]) }, apart: { yaw: turn, pitch: Math.asin(b[2]) }
    };
  }
  function axes(side, pitch) { // the camera's right, up and towards-the-camera directions
    var c = Math.cos(side), s = Math.sin(side), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return { right: [-s, c, 0], up: [-c * sp, -s * sp, cp], back: [c * cp, s * cp, sp] };
  }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function turned(v, yaw, out) {
    var c = Math.cos(yaw), s = Math.sin(yaw), x = v[0], y = v[1], p = out || [0, 0, 0];
    p[0] = x * c - y * s; p[1] = x * s + y * c; p[2] = v[2];
    return p;
  }
  // The edges, on the camera's own plane, of every node that passes the test. It runs on every moving frame, so its working lists are kept.
  var spotAt = [0, 0, 0], cornerAt = [0, 0, 0];
  function extent(nodes, f, yaw, ax, test) {
    var e = [Infinity, Infinity, -Infinity, -Infinity], p = cornerAt;
    for (var j = 0; j < nodes.length; j++) {
      var n = nodes[j];
      if (test && !test(n)) continue;
      var at = place(n, f[n.group] || 0, spotAt);
      for (var i = 0; i < 8; i++) {
        p[0] = n.low[0] + at[0] + (i & 1 ? n.size[0] : 0); p[1] = n.low[1] + at[1] + (i & 2 ? n.size[1] : 0); p[2] = n.low[2] + at[2] + (i & 4 ? n.size[2] : 0);
        turned(p, yaw, p);
        var x = dot(p, ax.right), y = dot(p, ax.up);
        e[0] = Math.min(e[0], x); e[1] = Math.min(e[1], y); e[2] = Math.max(e[2], x); e[3] = Math.max(e[3], y);
      }
    }
    return e;
  }
  // Centre and half height that keep an extent inside a stage of this shape.
  function fit(e, shape, room) {
    return { x: (e[0] + e[2]) / 2, y: (e[1] + e[3]) / 2, half: Math.max((e[3] - e[1]) / 2, (e[2] - e[0]) / 2 / shape, 0.02) * room };
  }
  // How much travel a drag of dx, dy pixels asks for. path is the whole path in pixels, y down. A path seen end-on is never treated as very short.
  function pulled(path, full, dx, dy) {
    var floor = Math.max(1, full * 0.3), size = path[0] * path[0] + path[1] * path[1];
    return (dx * path[0] + dy * path[1]) / Math.max(size, floor * floor);
  }

  /* ================= the scene. It needs THREE, but not a page or WebGL ================= */
  function bytes(text) {
    var raw = root.atob(text), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out.buffer;
  }
  // One node: triangle numbers, places, normals, contact shading and the side its texture is laid on from.
  function geometry(T, n) {
    var data = bytes(n.data), wide = n.vertices > 65535, at = n.indices * (wide ? 4 : 2), i, k = n.vertices;
    var index = wide ? new Uint32Array(data, 0, n.indices) : new Uint16Array(data, 0, n.indices);
    at += at % 4;
    var place16 = new Uint16Array(data, at, k * 3), oct = new Int16Array(data, at + k * 6, k * 2), shade = new Uint8Array(data, at + k * 10, k), side = new Uint8Array(data, at + k * 11, k);
    if (data.byteLength !== at + k * 12) throw new Error('The motor mesh is damaged at ' + n.group);
    var P = new Float32Array(k * 3), N = new Float32Array(k * 3), C = new Uint8Array(k * 4), U = new Float32Array(k * 2);
    for (i = 0; i < k; i++) {
      for (var a = 0; a < 3; a++) P[i * 3 + a] = n.low[a] + place16[i * 3 + a] / 65535 * n.size[a];
      var x = oct[i * 2] / 32767, y = oct[i * 2 + 1] / 32767, z = 1 - Math.abs(x) - Math.abs(y), t = Math.max(-z, 0);
      x += x >= 0 ? -t : t; y += y >= 0 ? -t : t;
      var len = Math.hypot(x, y, z) || 1;
      N[i * 3] = x / len; N[i * 3 + 1] = y / len; N[i * 3 + 2] = z / len;
      C[i * 4] = C[i * 4 + 1] = C[i * 4 + 2] = shade[i]; C[i * 4 + 3] = 255;
      U[i * 2] = P[i * 3 + (side[i] === 0 ? 1 : 0)]; U[i * 2 + 1] = P[i * 3 + (side[i] === 2 ? 1 : 2)]; // in metres. Each texture sets its own repeat
    }
    var g = new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(index.slice(), 1));
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
    g.setAttribute('color', new T.BufferAttribute(C, 4, true));
    g.setAttribute('uv', new T.BufferAttribute(U, 2));
    g.computeBoundingSphere();
    return g;
  }

  // Even, repeating noise, the same on every device. cells is how many bumps cross the tile.
  function noise(size, cells, layers, seed) {
    var out = new Float32Array(size * size), weight = 1, sum = 0;
    for (var l = 0; l < layers; l++, cells *= 2, weight *= 0.62) {
      var grid = new Float32Array(cells * cells), state = seed + l * 7919;
      for (var i = 0; i < grid.length; i++) { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; grid[i] = state / 4294967296; }
      sum += weight;
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
        var u = x / size * cells, v = y / size * cells, a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b;
        s = s * s * (3 - 2 * s); t = t * t * (3 - 2 * t);
        var c = (a + 1) % cells, d = (b + 1) % cells;
        out[y * size + x] += weight * ((grid[b * cells + a] * (1 - s) + grid[b * cells + c] * s) * (1 - t) + (grid[d * cells + a] * (1 - s) + grid[d * cells + c] * s) * t);
      }
    }
    for (var j = 0; j < out.length; j++) out[j] /= sum;
    return out;
  }
  function texture(T, data, size, metres) {
    var t = new T.DataTexture(data, size, size, T.RGBAFormat, T.UnsignedByteType);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / metres, 1 / metres);
    t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
  }
  // Slow cloudiness in the colour and polish, and the sand-cast grain. Both sizes come from the scene materials.
  function cloudTexture(T) {
    var S = 256, n = noise(S, 12, 4, 11), d = new Uint8Array(S * S * 4);
    for (var i = 0; i < n.length; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(255 * (0.79 + 0.21 * clamp((n[i] - 0.3) / 0.4, 0, 1))); d[i * 4 + 3] = 255; }
    return texture(T, d, S, 0.25);
  }
  function grainTexture(T) {
    var S = 256, n = noise(S, 26, 3, 29), d = new Uint8Array(S * S * 4), k = 2.6;
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      var i = y * S + x, sx = (n[y * S + (x + 1) % S] - n[y * S + (x + S - 1) % S]) * k, sy = (n[(y + 1) % S * S + x] - n[(y + S - 1) % S * S + x]) * k, len = Math.hypot(sx, sy, 1);
      d[i * 4] = Math.round(127.5 - 127.5 * sx / len); d[i * 4 + 1] = Math.round(127.5 - 127.5 * sy / len); d[i * 4 + 2] = Math.round(127.5 + 127.5 / len); d[i * 4 + 3] = 255;
    }
    return texture(T, d, S, 0.046);
  }
  // Grain strength against cast iron, from the bump settings of each scene material.
  var GRAIN = { '01': 0.34, '02': 0.05, '03': 0.02, '04': 0.05, '05': 0.07, '06': 0.04, '07': 0.09, '08': 0.2 };
  // The squirrel cage is one node: both end rings, their blades and the bars. The mesh file gives it the shaft's finish, so it gets its own here.
  // The glows are as bright as the ones below but neutral, so a chosen cage still looks like cast aluminium.
  var CAGE = { name: 'Cast aluminium cage', part: 'rotor', from: '03', color: [0.80, 0.815, 0.83], metalness: 0.88, rough: 0.5, grain: 0.12, glow: [0.18, 0.174, 0.165], hint: [0.063, 0.061, 0.058] };
  function isCage(n) { return n.part === CAGE.part && n.material === CAGE.from; }
  var LOOK = { exposure: 1.12, light: 1, fill: [0.055, 0.062, 0.072], floor: [0.012, 0.014, 0.018], key: 1.3, top: 0.5, glow: [0.30, 0.150, 0.035], hint: [0.10, 0.055, 0.016], contrast: 1.12 };

  // The softboxes of the picture's own studio, as bright panels around the motor. Their light is baked into one reflection map.
  function studio(T, lights) {
    var scene = new T.Scene(), made = [];
    function panel(w, h, rgb, both) {
      var g = new T.PlaneGeometry(w, h), m = new T.MeshBasicMaterial({ side: both ? T.DoubleSide : T.FrontSide, toneMapped: false });
      m.color.setRGB(rgb[0], rgb[1], rgb[2], T.LinearSRGBColorSpace);
      made.push(g, m);
      var mesh = new T.Mesh(g, m);
      scene.add(mesh);
      return mesh;
    }
    var fill = new T.Color();
    fill.setRGB(LOOK.fill[0], LOOK.fill[1], LOOK.fill[2], T.LinearSRGBColorSpace);
    scene.background = fill;
    lights.forEach(function (l) {
      var power = LOOK.light * l.watts / (Math.PI * l.size[0] * l.size[1]), mesh = panel(l.size[0], l.size[1], l.color.map(function (c) { return c * power; }), true);
      var x = new T.Vector3().fromArray(l.x), y = new T.Vector3().fromArray(l.y);
      mesh.matrix.makeBasis(x, y, new T.Vector3().crossVectors(x, y)).setPosition(l.at[0], l.at[1], l.at[2]);
      mesh.matrixAutoUpdate = false;
    });
    panel(40, 40, LOOK.floor, true).position.z = -0.45;
    // The reflection map is taken from the middle of the motor. The lid sits higher and sees the rim light lower down, so add that view of it.
    var low = panel(1.7, 0.3, [11, 11.6, 12.4], true);
    low.position.set(-0.78, 1.28, 0.34); low.up.set(0, 0, 1); low.lookAt(0, 0, 0);
    return { scene: scene, dispose: function () { made.forEach(function (x) { x.dispose(); }); } };
  }

  function buildScene(T, mesh) {
    var scene = new T.Scene(), motor = new T.Group(), made = [], groups = {}, nodes = [], cloud = cloudTexture(T), grain = grainTexture(T);
    made.push(cloud, grain);
    function castCage(group) { // its own finish beside the group's others, so the steel shaft is untouched and glow() still finds it
      var box = groups[group].paint;
      if (box.cage) return box.cage;
      var skin = new T.MeshStandardMaterial({
        metalness: CAGE.metalness, roughness: CAGE.rough, vertexColors: true, side: T.DoubleSide,
        map: cloud, roughnessMap: cloud, normalMap: grain, normalScale: new T.Vector2(CAGE.grain, CAGE.grain)
      });
      skin.name = CAGE.name;
      skin.color.setRGB(CAGE.color[0], CAGE.color[1], CAGE.color[2], T.LinearSRGBColorSpace);
      made.push(skin);
      return box.cage = skin;
    }
    function paint(group, key) {
      var box = groups[group].paint;
      if (box[key]) return box[key];
      var m = mesh.materials[key], o = {
        metalness: m.metalness, roughness: m.rough[1], vertexColors: true, side: T.DoubleSide,
        map: cloud, roughnessMap: cloud, normalMap: grain, normalScale: new T.Vector2(GRAIN[key], GRAIN[key])
      };
      if (m.coat > 0.1) { o.clearcoat = m.coat; o.clearcoatRoughness = 0.29; }
      if (key === '05') o.specularIntensity = 0.35; // moulded parts stay dark, because nothing here blocks the studio lights for them
      var skin = m.coat > 0.1 || key === '05' ? new T.MeshPhysicalMaterial(o) : new T.MeshStandardMaterial(o);
      skin.name = m.name;
      skin.color.setRGB(m.color[0], m.color[1], m.color[2], T.LinearSRGBColorSpace);
      made.push(skin);
      return box[key] = skin;
    }
    mesh.nodes.forEach(function (n) {
      if (!groups[n.group]) groups[n.group] = { paint: {} };
      var g = geometry(T, n), o = new T.Mesh(g, isCage(n) ? castCage(n.group) : paint(n.group, n.material));
      made.push(g);
      o.castShadow = o.receiveShadow = true;
      o.name = n.part;
      o.userData = n;
      nodes.push(o);
      motor.add(o);
    });
    scene.add(motor);

    var floor = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ color: 0x000000, opacity: 0.62 }));
    floor.position.z = -0.1806;
    floor.receiveShadow = true;
    made.push(floor.geometry, floor.material);
    scene.add(floor);

    function lamp(x, y, z, strength, soft) {
      var l = new T.DirectionalLight(0xffffff, strength);
      l.userData.from = new T.Vector3(x, y, z).normalize();
      l.castShadow = true;
      l.shadow.radius = soft; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.0016;
      scene.add(l, l.target);
      return l;
    }
    // One shadow from the large softbox, and one from overhead that sits the motor on the floor.
    var lamps = [lamp(-0.95, -0.8, 1.55, LOOK.key, 5), lamp(0.12, 0.22, 1, LOOK.top, 9)];

    // pose() and glow() run on moving frames, so what they work with is made once, here.
    var box = new T.Box3(), ball = new T.Sphere(), corner = new T.Vector3(), upright = new T.Vector3(0, 0, 1), at = [0, 0, 0], DARK = [0, 0, 0], skins = [];
    Object.keys(groups).forEach(function (g) {
      Object.keys(groups[g].paint).forEach(function (k) {
        // The rotor and the stator's steel core glow grey. An amber glow makes grey metal look like copper.
        skins.push({ group: g, emissive: groups[g].paint[k].emissive, from: g === 'rotor' || (g === 'stator' && k === '06') ? CAGE : LOOK });
      });
    });

    return {
      scene: scene, motor: motor, nodes: nodes, groups: groups, lamps: lamps,
      pose: function (f, yaw) {
        var i, n;
        motor.rotation.z = yaw;
        // Fit the shadows to the parts, so a closed motor gets a fine shadow and an open one keeps all of its shadow.
        box.makeEmpty();
        for (i = 0; i < nodes.length; i++) {
          n = nodes[i].userData;
          place(n, f[n.group] || 0, at);
          nodes[i].position.set(at[0], at[1], at[2]);
          box.expandByPoint(corner.set(n.low[0] + at[0], n.low[1] + at[1], n.low[2] + at[2]));
          box.expandByPoint(corner.set(n.low[0] + at[0] + n.size[0], n.low[1] + at[1] + n.size[1], n.low[2] + at[2] + n.size[2]));
        }
        box.getBoundingSphere(ball);
        floor.material.opacity = 0.62 - 0.24 * ease(0.5, 1.6, ball.radius); // open parts float, so their shadows are lighter
        ball.center.applyAxisAngle(upright, yaw);
        for (i = 0; i < lamps.length; i++) {
          var l = lamps[i], c = l.shadow.camera, r = ball.radius * 1.12;
          l.target.position.copy(ball.center);
          l.position.copy(l.userData.from).multiplyScalar(r * 2 + 0.5).add(ball.center);
          c.left = c.bottom = -r; c.right = c.top = r; c.near = 0.05; c.far = r * 4 + 1;
          c.updateProjectionMatrix();
        }
      },
      glow: function (chosen, over) {
        for (var i = 0; i < skins.length; i++) {
          var s = skins[i], c = s.group === chosen ? s.from.glow : s.group === over ? s.from.hint : DARK;
          s.emissive.setRGB(c[0], c[1], c[2], T.LinearSRGBColorSpace).multiplyScalar(0.35);
        }
      },
      dispose: function () { made.forEach(function (x) { x.dispose(); }); lamps.forEach(function (l) { l.dispose(); }); }
    };
  }

  function aim(camera, side, view, shape) { // view: { pitch, x, y, half }
    var ax = axes(side, view.pitch), i, p = [0, 0, 0];
    for (i = 0; i < 3; i++) p[i] = ax.right[i] * view.x + ax.up[i] * view.y + ax.back[i] * 7;
    camera.up.set(0, 0, 1);
    camera.position.set(p[0], p[1], p[2]);
    camera.lookAt(p[0] - ax.back[0], p[1] - ax.back[1], p[2] - ax.back[2]);
    camera.top = view.half; camera.bottom = -view.half; camera.right = view.half * shape; camera.left = -view.half * shape;
    camera.near = 0.1; camera.far = 16;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function webgl() {
    try {
      var gl = document.createElement('canvas').getContext('webgl2'), spare = gl && gl.getExtension('WEBGL_lose_context');
      if (spare) spare.loseContext();
      return !!gl;
    } catch (e) { return false; }
  }

  /* ================= the page ================= */
  var NOTE = 'Teaching illustration. The inside is simplified. The parts separate along straight paths for viewing only. This is not a strip-down order, a guide to fits or a service guide, and it carries no ratings. Standard: AS/NZS TBC. Standard: IEC TBC.';
  // Only for the 3D motor. The still pictures use the words in motor-views.js, because they show the bars differently.
  var WORDS = { rotor: 'An iron core with a squirrel cage of aluminium bars and end rings. The cage is die-cast: molten aluminium is forced into the core’s slots and sets. Here the bars show as thin light lines along the darker core. Some other motors use copper.' };
  var STAGE = 'Interactive 3D motor. Arrow keys turn and tilt it. Plus and minus zoom. Page Up takes it apart and Page Down puts it together. Home resets the view.';
  var STAGE_STILL = 'Still picture of the motor. Page Up shows the parts spaced out. Page Down shows the motor together.';
  var FAN_END = -152 * RAD, DRIVE_END = -28 * RAD; // yaw that brings each end of the shaft round to the camera, a little to one side
  var LOW = 3 * RAD, HIGH = 86 * RAD, NEAREST = 9;

  var loading = null, NO_WEBGL = new Error('WebGL is not available'); // expected on some computers, so it is not logged
  function loadMesh() {
    if (ECD.motorMesh) return Promise.resolve(ECD.motorMesh);
    if (!loading) loading = new Promise(function (done, fail) {
      var tag = document.createElement('script');
      tag.src = MESH;
      tag.onload = function () { if (ECD.motorMesh) done(ECD.motorMesh); else { loading = null; fail(new Error('The motor mesh did not register')); } };
      tag.onerror = function () { loading = null; fail(new Error('The motor mesh is missing')); };
      document.head.append(tag);
    });
    return loading;
  }

  /* o: { store, parts, pictures: { complete, exploded }, live(), reduced() }
     Returns { el, sync(state), dispose() }. sync is called whenever this view is on show or the chosen part changes. */
  function build(o) {
    var h = ECD.h, button = ECD.button, store = o.store, disposed = false, status = 'idle', shown = false, seen = true;
    var f = all(0), now = all(0), pose = 0, own = false, yaw = 0, pitch = 0.2, zoom = 1, pan = [0, 0], close = false, mode = 'turn', chosen = '', over = '';
    var cam = null, tween = null, hold = false, frame = 0, last = 0, stale = true, width = 0, height = 0, pose3 = null;
    var T = null, mesh = null, world = null, renderer = null, camera = null, env = null, canvas = null, ray = null, job = 0;

    /* ---------- the picture and its words ---------- */
    var poster = h('img', { class: 'mh-poster', alt: '', draggable: 'false', decoding: 'async' }), holder = h('div', { class: 'mh-canvas' });
    var kind = document.createTextNode('Still '), noun = document.createTextNode('picture'); // the badge says Interactive only while the 3D motor is on show
    var tag = h('p', { class: 'mh-tag', 'aria-hidden': 'true', hidden: true }), badge = h('p', { class: 'mh-badge' }, kind, h('span', { text: 'teaching ' }), noun);
    var noticeText = h('p', {}), retry = button('Try 3D again', function () { stage.focus({ preventScroll: true }); stop(); start(); }, { 'data-mh-act': 'retry', hidden: true });
    var notice = h('div', { class: 'mh-notice', role: 'status' }, noticeText, retry);
    var stage = h('div', { class: 'mh-stage', tabindex: '0', role: 'application', 'data-mh-stage': '', 'aria-label': STAGE }, poster, holder, badge, tag, notice);
    var said = h('p', { class: 'unseen', role: 'status' });

    /* ---------- controls ---------- */
    function act(name, text, label, click, more) { return button(text, click, Object.assign({ 'data-mh-act': name }, label && { 'aria-label': label, title: label }, more)); }
    var amount = h('output', { class: 'mh-amount' }), slider = h('input', { type: 'range', min: '0', max: '100', step: '1', value: '0', 'data-mh-key': 'apart', 'aria-label': 'Take the motor apart' });
    slider.addEventListener('input', function () { tween = null; openTo(Number(slider.value) / 100); wake(); });
    var apart = act('apart', 'Take it apart', '', function () { run(1); tell('Motor apart.'); }, { class: 'main' });
    var together = act('together', 'Put it together', '', function () { run(0); tell('Motor together.'); });
    var home = act('reset', 'Reset view', '', function () { reset(); store.set({ rigPart: '' }); tell('Motor together and view reset.'); });
    var turn = act('turn', 'Turn motor', '', function () { setMode('turn'); }, { 'aria-pressed': 'true' });
    var pull = act('pull', 'Pull parts', '', function () { setMode('pull'); }, { 'aria-pressed': 'false' });
    var hint = h('p', { class: 'hint mh-hint' });
    var tools = h('div', { class: 'mh-tools', role: 'group', 'aria-label': 'Turn and zoom' },
      act('left', '←', 'Turn left', function () { spin(-20, 0); }), act('right', '→', 'Turn right', function () { spin(20, 0); }),
      act('higher', '↑', 'Look from higher up', function () { spin(0, 10); }), act('lower', '↓', 'Look from lower down', function () { spin(0, -10); }),
      act('out', '−', 'Zoom out', function () { closer(1 / 1.35); }), act('in', '+', 'Zoom in', function () { closer(1.35); }),
      act('fan-end', 'Fan end', 'See it from the fan end', function () { face(FAN_END); }, { class: 'mh-word' }), act('drive-end', 'Drive end', 'See it from the drive end', function () { face(DRIVE_END); }, { class: 'mh-word' }));

    var title = h('h2'), words = h('p'), about = h('div', { class: 'mh-about', 'aria-live': 'polite' }, title, words);
    var oneName = h('span'), oneOut = h('output', { class: 'mh-amount' }), one = h('input', { type: 'range', min: '0', max: '100', step: '1', value: '0', 'data-mh-key': 'part', 'aria-label': 'Move the chosen part' });
    one.addEventListener('input', function () { tween = null; f = move(f, groupOf(chosen), Number(one.value) / 100); wake(); });
    var oneRow = h('label', { class: 'mh-one' }, oneName, oneOut, one);
    var outBack = act('part', 'Bring it out', '', function () { var g = groupOf(chosen); glide(move(f, g, f[g] < 0.5 ? 1 : 0), 900); });
    var near = act('close', 'Close-up', '', function () { close = !close; pan = [0, 0]; if (close) zoom = 1; wake(); }, { 'aria-pressed': 'false' });
    var live = act('live', 'Open live 3D', '', function () { o.live(); }, { class: 'main' });
    var names = o.parts.map(function (p) {
      return { part: p, el: button('', function () { store.set({ rigPart: store.get().rigPart === p.id ? '' : p.id }); }, { 'data-mh-part': p.id, 'aria-pressed': 'false' }) };
    });
    names.forEach(function (x) { x.el.replaceChildren(h('b', { text: String(x.part.n), 'aria-hidden': 'true' }), h('span', { text: x.part.name })); });
    var hands = [turn, pull].concat(Array.from(tools.children)); // these need the 3D motor

    var el = h('section', { class: 'mh', 'aria-label': 'Hands-on motor', 'data-mh-status': 'idle' },
      h('div', { class: 'mh-main' }, stage,
        h('div', { class: 'mh-open' }, h('span', { class: 'mh-end', text: 'Together', 'aria-hidden': 'true' }), slider, h('span', { class: 'mh-end', text: 'Apart', 'aria-hidden': 'true' }), amount),
        h('div', { class: 'mh-row' }, apart, together, home),
        h('div', { class: 'mh-row mh-two', role: 'group', 'aria-label': 'What a drag does' }, turn, pull), hint, tools),
      h('div', { class: 'mh-side' }, about, oneRow, h('div', { class: 'mh-acts' }, outBack, near, live), h('div', { class: 'mh-list', role: 'group', 'aria-label': 'Part names' }, names.map(function (x) { return x.el; }))),
      h('p', { class: 'caption mh-note', text: NOTE }), said);

    function put(node, text) { if (node.textContent !== text) node.textContent = text; }
    function press(node, on) { ECD.ui.setAttr(node, 'aria-pressed', String(on)); }
    function tell(text) { said.textContent = ''; root.setTimeout(function () { if (!disposed) said.textContent = text; }, 40); }
    function partOf(id) { return o.parts.find(function (p) { return p.id === id; }) || null; }
    function set(next, text) { // idle, loading, live or still
      status = next;
      el.setAttribute('data-mh-status', next);
      put(noticeText, text || '');
      notice.hidden = !text;
      retry.hidden = next !== 'still';
      refresh();
    }

    // Everything on the page that follows the parts. Cheap enough to run on every moving frame.
    function refresh() {
      var p = partOf(chosen), g = groupOf(chosen), travels = !!p && GROUPS.indexOf(g) >= 0, v = Math.round(spread(f) * 100), same = even(f), still = status === 'still';
      if (Number(slider.value) !== v) slider.value = String(v);
      var state = still ? (spread(f) < 0.5 ? 'Together' : 'Apart') : v === 0 ? 'Together' : v === 100 ? 'Fully apart' : same ? v + '% apart' : 'Some parts out'; // there are only two still pictures
      put(amount, state);
      ECD.ui.setAttr(slider, 'aria-valuetext', state);
      put(kind, status === 'live' ? 'Interactive ' : 'Still '); put(noun, status === 'live' ? 'model' : 'picture');
      ECD.ui.setAttr(stage, 'aria-label', still ? STAGE_STILL : STAGE);
      press(turn, mode === 'turn'); press(pull, mode === 'pull');
      stage.classList.toggle('mh-pulling', mode === 'pull' && !still); // a still picture never stops a finger scrolling the page
      stage.classList.toggle('mh-over', !!over); stage.classList.toggle('mh-held', hold);
      put(hint, still ? 'The slider swaps between the two still pictures.' : mode === 'turn' ? 'Drag the motor to turn it. Tap a part to name it. Pinch, or hold Ctrl and scroll, to zoom.' : 'Drag a part along its path. The parts outside it come along. Drag the housing or the floor to turn the motor.');
      for (var i = 0; i < hands.length; i++) hands[i].disabled = still;
      put(title, p ? p.n + '. ' + p.name : still ? 'See the motor together or apart' : 'Take the motor apart');
      put(words, p ? !still && WORDS[p.id] || p.what : still ? 'These are two still pictures of the motor. Move the slider to swap between them. Then choose a part to see what it does.' : 'This is the motor from the pictures, in 3D. Turn it, slide it open, or choose Pull parts and draw the parts out by hand. Then choose a part to see what it does.');
      oneRow.hidden = outBack.hidden = !p || still;
      one.disabled = outBack.disabled = !travels;
      put(oneName, !p ? '' : !travels ? 'The housing stays in the middle of this view' : 'Move the ' + (g === 'rotor' ? 'rotor and shaft' : p.name.charAt(0).toLowerCase() + p.name.slice(1)));
      var t = travels ? Math.round(f[g] * 100) : 0;
      if (Number(one.value) !== t) one.value = String(t);
      put(oneOut, travels ? t + '%' : '');
      put(outBack, travels && f[g] >= 0.5 ? 'Put it back' : 'Bring it out');
      near.hidden = !p || still;
      press(near, close && !!p);
      put(live, (p ? p.predict ? 'Predict it in ' : 'See it in ' : 'Open ') + (still ? 'the live model' : 'live 3D'));
      names.forEach(function (x) { press(x.el, x.part.id === chosen); });
      var name = over && !p ? over : p ? p.id : '';
      if (over && mode === 'pull') name = over;
      var q = partOf(name);
      put(tag, q ? q.name : '');
      tag.hidden = !q || still;
      if (status === 'loading' || still) picture();
    }
    // The pictures stand in while the model loads, and in place of it if 3D cannot run.
    function picture() {
      var v = o.pictures[spread(f) < 0.5 ? 'complete' : 'exploded'];
      if (poster.getAttribute('src') !== v.src) poster.setAttribute('src', v.src);
      poster.setAttribute('alt', status === 'still' ? v.alt : '');
    }

    /* ---------- changes ---------- */
    function calm() { return !!store.get().stepMode || o.reduced(); }
    function openTo(v) { f = all(clamp(v, 0, 1)); pose = clamp(v, 0, 1); }
    function glide(to, time) {
      if (calm()) { f = to; tween = null; wake(); return; }
      tween = { from: Object.assign({}, f), to: to, pose: [pose, pose], at: 0, time: time };
      wake();
    }
    function run(v) {
      if (calm() || status !== 'live') { openTo(v); tween = null; wake(); return; }
      tween = { from: Object.assign({}, f), to: all(v), pose: [pose, v], at: 0, time: 2200 };
      wake();
    }
    function setMode(m) { mode = m; over = ''; wake(); }
    // Until the learner turns it, the motor swings from the angle of one picture to the angle of the other as it opens.
    function take() { if (!own) { var w = wanted(); yaw = w.yaw; pitch = w.pitch; own = true; } }
    function spin(dy, dp) { take(); yaw += dy * RAD; pitch = clamp(pitch + dp * RAD, LOW, HIGH); wake(); }
    function face(to) { take(); yaw = to + Math.round((yaw - to) / (2 * Math.PI)) * 2 * Math.PI; wake(); }
    function closer(by) { if (status === 'still') return; zoom = clamp(zoom * by, 1, NEAREST); if (zoom < 1.001) { zoom = 1; pan = [0, 0]; } wake(); }
    function reset() { tween = null; f = all(0); pose = 0; own = false; zoom = 1; pan = [0, 0]; close = false; mode = 'turn'; over = ''; hold = false; wake(); }

    /* ---------- the camera ---------- */
    function wanted() {
      if (own || !pose3) return { yaw: yaw, pitch: pitch };
      var t = ease(0, 1, pose), a = pose3.home, b = pose3.apart;
      return { yaw: a.yaw + (b.yaw - a.yaw) * t, pitch: a.pitch + (b.pitch - a.pitch) * t };
    }
    function goal() { // where the camera should be
      var w = wanted(), ax = axes(pose3.side, w.pitch), shape = width / height, g = groupOf(chosen), tight = close && !!partOf(chosen);
      var e = extent(mesh.nodes, f, w.yaw, ax, tight ? function (n) { return n.group === g; } : null), v = fit(e, shape, tight ? 1.3 : 1.17);
      return { yaw: w.yaw, pitch: w.pitch, x: v.x + pan[0] * v.half, y: v.y + pan[1] * v.half, half: v.half / zoom };
    }

    /* ---------- drawing, only when something has changed ---------- */
    function showing() { return !disposed && shown && seen && !document.hidden && store.get().part === 'rig'; }
    function wake() {
      stale = true;
      refresh();
      if (status === 'live' && !frame && showing() && width && height) { last = 0; frame = root.requestAnimationFrame(tick); }
    }
    var SIGHT = ['yaw', 'pitch', 'x', 'y', 'half']; // what goal() returns. The last three are the place and scale
    function toward(a, b, k) { return Math.abs(b - a) < 1e-5 ? b : a + (b - a) * k; }
    function tick(time) {
      frame = 0;
      if (status !== 'live' || !showing() || !width || !height) return;
      var dt = last ? clamp((time - last) / 1000, 0, 0.05) : 0.016, still = calm(), busy = false, moved = false, i, g, v;
      last = time;
      if (tween) {
        tween.at = still ? 1 : Math.min(1, tween.at + dt * 1000 / tween.time);
        var t = ease(0, 1, tween.at);
        for (i = 0; i < GROUPS.length; i++) { g = GROUPS[i]; f[g] = tween.from[g] + (tween.to[g] - tween.from[g]) * t; }
        pose = tween.pose[0] + (tween.pose[1] - tween.pose[0]) * t;
        if (tween.at >= 1) tween = null; else busy = true;
        refresh();
      }
      for (i = 0; i < GROUPS.length; i++) {
        g = GROUPS[i]; v = still ? f[g] : toward(now[g], f[g], 1 - Math.exp(-dt * 26));
        if (v !== now[g]) { now[g] = v; moved = true; }
        if (v !== f[g]) busy = true;
      }
      var to = goal(), k = still || !cam ? 1 : 1 - Math.exp(-dt * 13);
      if (!cam) { cam = Object.assign({}, to); moved = true; }
      for (i = 0; i < SIGHT.length; i++) {
        var key = SIGHT[i];
        if (hold && i > 1) continue; // the scale stays put under the finger while a part is pulled
        v = toward(cam[key], to[key], k);
        if (key === 'yaw' && v !== cam.yaw) moved = true;
        if (v !== cam[key]) stale = true;
        if (v !== to[key]) busy = true;
        cam[key] = v;
      }
      try {
        if (moved) { world.pose(now, cam.yaw); renderer.shadowMap.needsUpdate = true; stale = true; }
        if (stale) {
          world.glow(chosen ? groupOf(chosen) : '', over ? groupOf(over) : '');
          aim(camera, pose3.side, cam, width / height);
          renderer.render(world.scene, camera);
          stale = false;
          el.setAttribute('data-mh-frames', String(1 + Number(el.getAttribute('data-mh-frames') || 0)));
        }
      } catch (e) { failed(e); return; }
      el.setAttribute('data-mh-settled', String(!busy));
      if (busy) frame = root.requestAnimationFrame(tick); else last = 0;
    }

    /* ---------- opening and closing 3D ---------- */
    function failed(e) {
      if (e !== NO_WEBGL) root.console.warn('LESSON-MCH-01: the hands-on motor could not open. Showing the still pictures.', e);
      stop();
      set('still', ECD.motorMesh || e === NO_WEBGL ? '3D could not start here, so these are the still pictures. The names below still work.' : 'The 3D motor file is missing. Copy the whole course folder again. The still pictures and names below still work.');
    }
    async function start() {
      var mine = ++job;
      set('loading', 'Opening the motor…');
      try {
        if (!root.THREE || !webgl()) throw NO_WEBGL;
        var data = await loadMesh();
        await new Promise(function (go) { root.setTimeout(go, 30); }); // let the waiting picture reach the screen first
        if (disposed || mine !== job) return;
        T = root.THREE; mesh = data; pose3 = poses(mesh.views);
        world = buildScene(T, mesh);
        camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 16);
        ray = new T.Raycaster();
        renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        canvas = renderer.domElement;
        canvas.setAttribute('aria-hidden', 'true');
        var broken = '', small = Math.min(root.screen.width, root.screen.height) < 700;
        renderer.debug.onShaderError = function (gl, program, a, b) { broken = String(gl.getProgramInfoLog(program) || gl.getShaderInfoLog(b) || gl.getShaderInfoLog(a) || 'shader'); };
        renderer.outputColorSpace = T.SRGBColorSpace;
        renderer.toneMapping = T.AgXToneMapping; renderer.toneMappingExposure = LOOK.exposure;
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
        renderer.setClearColor(0, 0);
        world.lamps.forEach(function (l) { l.shadow.mapSize.setScalar(small ? 1024 : 2048); });
        var room = null, pm = null;
        try { // the panels and the generator are only needed to make the reflection map, so they go even if making it fails
          room = studio(T, mesh.lights); pm = new T.PMREMGenerator(renderer);
          env = pm.fromScene(room.scene, 0.02, 0.05, 60);
        } finally { if (room) room.dispose(); if (pm) pm.dispose(); }
        world.scene.environment = env.texture;
        canvas.addEventListener('webglcontextlost', lost);
        holder.append(canvas);
        measure();
        cam = null; now = Object.assign({}, f);
        status = 'live';
        if (width && height) {
          world.pose(now, goal().yaw);
          aim(camera, pose3.side, goal(), width / height);
          renderer.shadowMap.needsUpdate = true;
          renderer.render(world.scene, camera);
          if (broken) throw new Error(broken);
        }
        set('live');
        wake();
      } catch (e) { if (!disposed && mine === job) failed(e); }
    }
    function lost(e) {
      e.preventDefault();
      if (disposed) return;
      stop();
      set('still', 'The 3D view stopped, so these are the still pictures. Choose Try 3D again to bring it back.');
    }
    // Gives the graphics memory back at once, not whenever the browser gets round to it.
    function stop() {
      job++;
      if (frame) root.cancelAnimationFrame(frame);
      frame = 0; held.clear(); drag = null; hold = false; over = '';
      stage.classList.remove('mh-held', 'mh-over');
      if (canvas) canvas.removeEventListener('webglcontextlost', lost);
      if (world) { world.scene.environment = null; world.dispose(); }
      if (env) env.dispose();
      if (renderer) { var gone = renderer.getContext().isContextLost(); renderer.dispose(); if (!gone) renderer.forceContextLoss(); }
      if (canvas) canvas.remove();
      world = env = renderer = canvas = camera = null;
      status = 'idle';
    }
    function measure() {
      width = holder.clientWidth; height = holder.clientHeight;
      if (!renderer || !width || !height) return;
      renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
    }

    /* ---------- hands: one finger or the mouse turns or pulls, two fingers zoom and slide ---------- */
    var held = new Map(), drag = null;
    function spot(e) { var r = holder.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function under(p) {
      if (!world || !width) return null;
      ray.setFromCamera(new T.Vector2(p[0] / width * 2 - 1, 1 - p[1] / height * 2), camera);
      var hits = ray.intersectObjects(world.nodes, false);
      return hits.length ? hits[0].object.userData : null;
    }
    function pinch() {
      var p = Array.from(held.values());
      return { gap: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), mid: [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2] };
    }
    function slide(dx, dy) { // moves the picture with the hand
      var half = height / 2;
      pan = [clamp(pan[0] - dx / half / zoom, -2.5, 2.5), clamp(pan[1] + dy / half / zoom, -2.5, 2.5)];
    }
    function down(e) {
      if (status !== 'live' || !cam || e.button > 2 || held.size > 1) return;
      var p = spot(e), node = null;
      held.set(e.pointerId, p);
      stage.setPointerCapture(e.pointerId);
      tween = null;
      if (held.size === 2) { drag = { kind: 'pinch', was: pinch() }; hold = false; return; }
      if (e.button || e.shiftKey) { drag = { kind: 'slide', from: p, far: 9 }; return; }
      node = under(p);
      drag = { kind: 'turn', from: p, far: 0, node: node };
      if (mode === 'pull' && node && GROUPS.indexOf(node.group) >= 0) {
        // The whole path of the piece under the finger, in pixels, as it looks now.
        var ax = axes(pose3.side, cam.pitch), v = turned(node.offset, cam.yaw), scale = height / 2 / cam.half;
        drag.kind = 'pull';
        drag.path = [dot(v, ax.right) * scale, -dot(v, ax.up) * scale];
        drag.full = Math.hypot(v[0], v[1], v[2]) * scale;
        drag.start = f[node.group]; drag.sum = [0, 0];
      }
    }
    function moveTo(e) {
      if (status !== 'live' || !cam) return;
      var p = spot(e), was = held.get(e.pointerId);
      if (!was) { // a mouse passing over a part it could pull
        if (mode !== 'pull' || e.pointerType !== 'mouse') return;
        var n = under(p), next = n && GROUPS.indexOf(n.group) >= 0 ? n.part : '';
        if (next !== over) { over = next; wake(); }
        return;
      }
      held.set(e.pointerId, p);
      if (!drag) return;
      var dx = p[0] - was[0], dy = p[1] - was[1];
      if (drag.kind === 'pinch') {
        if (held.size < 2) return;
        var next2 = pinch();
        closer(next2.gap / Math.max(1, drag.was.gap));
        slide(next2.mid[0] - drag.was.mid[0], next2.mid[1] - drag.was.mid[1]);
        drag.was = next2; wake();
        return;
      }
      drag.far = Math.max(drag.far, Math.hypot(p[0] - drag.from[0], p[1] - drag.from[1]));
      if (drag.far < 5) return; // still a tap
      if (drag.kind === 'slide') slide(dx, dy);
      else if (drag.kind === 'pull') {
        if (!hold) { hold = true; if (groupOf(chosen) !== drag.node.group) store.set({ rigPart: drag.node.part }); }
        drag.sum = [p[0] - drag.from[0], p[1] - drag.from[1]];
        f = move(f, drag.node.group, drag.start + pulled(drag.path, drag.full, drag.sum[0], drag.sum[1]));
      } else { take(); yaw += dx * 0.42 * RAD; pitch = clamp(pitch + dy * 0.32 * RAD, LOW, HIGH); }
      wake();
    }
    function up(e) {
      if (!held.delete(e.pointerId)) return;
      var d = drag;
      drag = null; hold = false;
      if (d && d.kind === 'pinch') { if (held.size) drag = { kind: 'turn', from: held.values().next().value, far: 9, node: null }; }
      else if (d && e.type === 'pointerup' && d.far < 5 && d.node) { var id = d.node.part; store.set({ rigPart: store.get().rigPart === id ? '' : id }); }
      wake();
    }
    // A plain wheel still scrolls the page. Ctrl or Command with the wheel, or a trackpad pinch, zooms.
    function wheel(e) { if (status !== 'live' || !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); closer(Math.exp(-clamp(e.deltaY, -60, 60) * 0.01)); }
    function key(e) {
      if (e.target !== stage || e.altKey || e.ctrlKey || e.metaKey) return;
      var step = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key], still = status === 'still', by = still ? 1 : 0.1; // each still picture is one press away
      if (still && (step || '+=-_'.indexOf(e.key) >= 0)) return; // nothing to turn or zoom, so the arrows scroll the page as usual
      if (step) { if (status === 'live') spin(step[0], step[1]); }
      else if (e.key === '+' || e.key === '=') closer(1.2);
      else if (e.key === '-' || e.key === '_') closer(1 / 1.2);
      else if (e.key === 'PageUp') { tween = null; openTo(spread(f) + by); wake(); }
      else if (e.key === 'PageDown') { tween = null; openTo(spread(f) - by); wake(); }
      else if (e.key === 'Home') home.click();
      else return;
      e.preventDefault(); e.stopPropagation();
    }
    function leave() { if (over && !drag) { over = ''; wake(); } }
    function menu(e) { if (status === 'live') e.preventDefault(); } // the right button slides the picture
    stage.addEventListener('pointerdown', down); stage.addEventListener('pointermove', moveTo);
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('pointerleave', leave);
    stage.addEventListener('wheel', wheel, { passive: false }); stage.addEventListener('keydown', key); holder.addEventListener('contextmenu', menu);

    var sizes = new root.ResizeObserver(function () { var w = width, t = height; measure(); if (w !== width || t !== height) { cam = null; wake(); } });
    sizes.observe(holder);
    var sight = new root.IntersectionObserver(function (list) { seen = list[list.length - 1].isIntersecting; if (seen) wake(); });
    sight.observe(stage);
    document.addEventListener('visibilitychange', wake);
    // Only Reset all swaps the answers for an empty set, so the motor goes back together with everything else.
    var answers = store.get().answers, part = store.get().part;
    var off = store.subscribe(function (s) {
      if (s.answers !== answers) { answers = s.answers; if (answers && !Object.keys(answers).length) reset(); }
      if (s.part !== part) { part = s.part; wake(); }
    });
    set('idle');

    return {
      el: el,
      sync: function (s, on) {
        shown = on;
        if (chosen !== s.rigPart) { chosen = partOf(s.rigPart) ? s.rigPart : ''; if (!chosen) close = false; }
        if (on && status === 'idle') start(); else wake();
      },
      reset: reset,
      // For checks: where the parts and camera are now. Changing the copy changes nothing.
      state: function () { return { status: status, mode: mode, parts: Object.assign({}, f), drawn: Object.assign({}, now), apart: spread(f), camera: cam && Object.assign({}, cam), zoom: zoom, close: close, chosen: chosen, triangles: renderer ? renderer.info.render.triangles : 0 }; },
      dispose: function () {
        if (disposed) return;
        disposed = true;
        off(); sizes.disconnect(); sight.disconnect();
        document.removeEventListener('visibilitychange', wake);
        stop();
      }
    };
  }

  ECD.motorHands = {
    build: build, mesh: MESH, look: LOOK, cage: CAGE, grain: GRAIN, trains: TRAINS, groups: GROUPS, all: all, spread: spread, even: even, move: move, place: place, groupOf: groupOf,
    poses: poses, axes: axes, extent: extent, fit: fit, pulled: pulled, geometry: geometry, buildScene: buildScene, studio: studio, aim: aim, cloud: cloudTexture, grainMap: grainTexture
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
