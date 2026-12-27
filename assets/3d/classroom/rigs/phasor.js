/* LESSON-AC-04 Studio v1. 3D phasor clock for series RL, RC and RLC, original procedural geometry on local Three.js r188.
   window.createPhasor(host, id) -> { update(s, d, view, dt), reset(), dispose(), tap(x, y, w, h, s, d) }, or null when 3D is not available.
   s is the lesson store, d is spec.model(s), view = { style: 1|2|3, labels, exploded, reduced }, dt is seconds.
   The front of the dial faces +Z. Hands turn anticlockwise seen from the front, so a hand at angle a points along (cos a, sin a).
   Hand length is RMS volts on one scale for all hands. Current is the reference at s.phase: VR with it, VL 90 degrees ahead, VC 90 degrees behind, supply at phase + phi.
   Tip height is RMS x sin(angle). The volts at this instant are that height x root 2, which the rail on the right collects.
   Explode only moves parts along the shaft, so every angle, length and height stays true. Illustrative teaching model with ideal parts. */
(function () {
  'use strict';
  var T = window.THREE, RAD = Math.PI / 180, TAU = Math.PI * 2, ROOT2 = Math.SQRT2;

  /* ---------- small helpers ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrap(deg) { return ((deg + 180) % 360 + 360) % 360 - 180; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function num(v, places) { // same rounding as the lesson
    var t = v.toFixed(places); if (t.indexOf('.') >= 0) t = t.replace(/0+$/, '').replace(/\.$/, ''); return t === '-0' ? '0' : t;
  }
  function volts(v) { return num(v, v >= 100 ? 0 : 1) + ' V'; }

  /* ---------- geometry kit ---------- */
  function plain(g) { var out = g.index ? g.toNonIndexed() : g; if (out !== g) g.dispose(); out.clearGroups(); return out; }
  function merge(list) {
    var parts = list.map(plain), g = T.BufferGeometryUtils.mergeGeometries(parts, false);
    parts.forEach(function (p) { p.dispose(); }); return g;
  }
  function box(w, h, d, r) { return new T.RoundedBoxGeometry(w, h, d, 3, Math.min(r === undefined ? 0.02 : r, w / 2.01, h / 2.01, d / 2.01)); }
  // A ring or disc about the shaft, with small chamfers. z0 to z1 along the shaft, r0 to r1 outwards.
  function ring(r0, r1, z0, z1, c, segs) {
    c = c || 0.004; var p = [[r0, z0 + c], [r0 + c, z0], [r1 - c, z0], [r1, z0 + c], [r1, z1 - c], [r1 - c, z1], [r0 + c, z1], [r0, z1 - c], [r0, z0 + c]];
    if (r0 <= 0) p = [[0, z0], [r1 - c, z0], [r1, z0 + c], [r1, z1 - c], [r1 - c, z1], [0, z1]];
    var g = new T.LatheGeometry(p.map(function (v) { return new T.Vector2(v[0], v[1]); }), segs || 64); g.rotateX(Math.PI / 2);
    return T.BufferGeometryUtils.toCreasedNormals(g, 0.6);
  }
  function rod(r, sides) { var g = new T.CylinderGeometry(r, r, 1, sides || 20); g.rotateZ(-Math.PI / 2); g.translate(0.5, 0, 0); return g; } // 0 to 1 along X
  function cone(r, len) { var g = new T.ConeGeometry(r, len, 28); g.rotateZ(-Math.PI / 2); g.translate(-len / 2, 0, 0); return g; } // tip at 0, pointing along X
  function around(g, r, deg) { g.translate(r, 0, 0); g.rotateZ(deg * RAD); return g; }

  /* ---------- canvas textures ---------- */
  function canvas(w, h, paint) { var c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); return c; }
  function tex(c, colour) { var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = T.SRGBColorSpace; return t; }
  var DEGREES = ['0\u00b0', '90\u00b0', '180\u00b0', '270\u00b0'], SANS = '"Helvetica Neue",Arial,sans-serif';
  function textures() {
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    return {
      turned: tex(canvas(8, 512, function (c, w, h) { for (var y = 0; y < h; y++) { var g = 150 + rnd() * 70 | 0; c.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; c.fillRect(0, y, w, 1); } })),
      degrees: tex(canvas(1024, 128, function (c) {
        c.font = '700 96px ' + SANS; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; DEGREES.forEach(function (t, i) { c.fillText(t, 128 + 256 * i + (i ? 8 : 10), 68); });
      }), true),
      plate: tex(canvas(1024, 96, function (c, w, h) {
        c.fillStyle = '#d5b676'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1c1c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 50px ' + SANS; c.fillText('PHASOR CLOCK   HAND LENGTH = RMS VOLTS', w / 2, h / 2 + 3, w - 60);
      }), true),
      blob: tex(canvas(256, 256, function (c, w, h) {
        var g = c.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 126); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.5, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      }), true)
    };
  }

  /* ---------- studio reflections, the same three rooms as the other Studio rigs ---------- */
  function studio(style) {
    var scene = new T.Scene(), items = [], light = style === 2, k = light ? 0.8 : 1;
    function card(colour, gain, w, h, x, y, z) {
      var m = new T.MeshBasicMaterial({ color: new T.Color(colour).multiplyScalar(gain), side: T.DoubleSide }), g = new T.PlaneGeometry(w, h), o = new T.Mesh(g, m);
      o.position.set(x, y, z); o.lookAt(0, 0, 0); scene.add(o); items.push(g, m);
    }
    var wall = new T.MeshBasicMaterial({ color: style === 1 ? new T.Color('#00383b').multiplyScalar(0.8) : new T.Color(light ? '#b9bdc2' : '#1b1f24').multiplyScalar(light ? 0.72 : 0.62), side: T.BackSide }), room = new T.BoxGeometry(24, 16, 24);
    scene.add(new T.Mesh(room, wall)); items.push(wall, room);
    if (style === 1) {
      card('#00292c', 0.9, 24, 24, 0, -7.6, 0); card('#fdf8f0', 10, 9, 2.6, -2.5, 7.4, 3); card('#f5f4f0', 7, 7, 1, 5, 7, -4);
      card('#ffffff', 15, 0.8, 9, -9.5, 2.5, 4.5); card('#fff6ec', 11, 1, 9, -4.5, 2, 10.5); card('#ffe9d2', 8, 1.4, 8, 8.5, 2, 8); card('#ffd2a6', 3.5, 2.2, 6, -10, 0, -6);
      card('#e2e9ef', 1.6, 9, 1.2, 1, -3.5, 11); card('#e6eef4', 3.4, 2.6, 7, 8, 3.5, -9); card('#e6eef4', 3, 3, 6, -6, 2, -9.5);
      card('#d5b676', 13, 0.9, 9, 11.4, 1, -2.5); card('#d5b676', 9, 0.7, 8, -2, 1.5, -11.5); card('#004c50', 7, 4, 5, -11, -1, -2);
    } else {
      card(light ? '#8d9197' : '#0b0d10', light ? 0.5 : 0.7, 24, 24, 0, -7.6, 0); card('#fff6ea', 9 * k, 9, 2.2, -2, 7.4, 3); card('#ffffff', 7 * k, 7, 1.1, 5, 7, -4);
      card('#ffffff', 11 * k, 1.1, 9, -9, 2.5, 5); card('#eaf3ff', 9 * k, 0.8, 9, -4.5, 2, 10.5); card('#fff1de', 7 * k, 1.3, 8, 8.5, 2, 8);
      card('#e6eefa', 8 * k, 1.6, 9, 10.5, 2, -4); card('#ffd2a6', 4 * k, 2.4, 6, -9, 0, -8); card('#e6eefa', 5 * k, 2, 7, 3, 2.5, -10.5); card('#dfe8f2', 1.5 * k, 8, 1.2, 2, -3.5, 11);
      if (light) { card('#15181b', 1, 1.3, 9, -7, 1, 8.6); card('#15181b', 1, 1.2, 9, 3.2, 1, 11); }
    }
    return { scene: scene, dispose: function () { items.forEach(function (i) { i.dispose(); }); } };
  }

  /* ---------- the three looks. Only colour and light change, never geometry ---------- */
  var BRIGHT = { VR: '#a184f5', VL: '#ee62c6', VC: '#4fa3fa', V: '#f5efe4', I: '#ef9355' }, DEEP = { VR: '#5a3a9c', VL: '#96308c', VC: '#23559e', V: '#14232b', I: '#a94b12' };
  var LOOKS = {
    1: { // SJG Lab
      css: 'ph-dark ph-sjg', env: 0.86, exposure: 1.08, key: ['#fff5e6', 3, [-4, 6, 6]], fill: ['#d3e6e4', 0.6, [5, 2, 8]], rim: ['#d5b676', 2.2, [4, 4, -7]],
      back: 'radial-gradient(115% 105% at 50% 46%,transparent 48%,rgba(0,20,22,.82) 100%),radial-gradient(48% 15% at 50% 82%,rgba(118,190,184,.34) 0,rgba(60,140,138,.16) 52%,transparent 100%),radial-gradient(56% 58% at 50% 40%,rgba(38,142,142,.72) 0,rgba(8,104,107,.5) 42%,transparent 100%),linear-gradient(#002e31 0,#004c50 46%,#004549 62%,#002a2d 72%,#003f42 86%,#00292c 100%)',
      floor: 0.55, blob: 0.8, glass: ['#071c1e', 0.42], base: '#3b4045', wedge: '#ffcf5a', line: '#f5f4f0', hands: BRIGHT, glow: 0.2
    },
    2: { // Light Studio
      css: 'ph-light', env: 0.95, exposure: 1.02, key: ['#fff3e4', 2.5, [-4, 7, 6]], fill: ['#dbe8ff', 0.9, [6, 2, 8]], rim: ['#e2ebf7', 1.4, [4, 5, -7]],
      back: 'radial-gradient(ellipse at 48% 42%,#ffffff 0%,#eceef0 48%,#cfd3d7 100%)',
      floor: 0.24, blob: 0.42, glass: ['#ffffff', 0.5], base: '#565d64', wedge: '#b36b00', line: '#38434b', hands: DEEP, glow: 0.06
    },
    3: { // Graphite and Copper
      css: 'ph-dark', env: 0.8, exposure: 1.05, key: ['#fff3e4', 2.7, [-4, 7, 6]], fill: ['#dbe8ff', 0.55, [6, 2, 8]], rim: ['#e2ebf7', 2.4, [4, 5, -7]],
      back: 'radial-gradient(ellipse at 48% 48%,#222a31 0%,#11161b 48%,#07090c 100%)',
      floor: 0.5, blob: 0.8, glass: ['#0b1014', 0.42], base: '#3b4045', wedge: '#ffc34a', line: '#e9e2da', hands: BRIGHT, glow: 0.2
    }
  };
  function styleOf(view) { var n = Number(view.style); return LOOKS[n] ? n : 3; }

  /* ---------- fixed dimensions. Every hand has its own plane along the shaft ---------- */
  var REACH = 0.98, INNER = 1.02, OUTER = 1.37, TRACK = 1.295, FACE = 0.07, RAIL = 1.68, FLOOR = -1.78, HEAD = 0.19;
  var HANDS = [{ id: 'VR', z: 0.14, turn: 0 }, { id: 'VL', z: 0.235, turn: 90 }, { id: 'VC', z: 0.33, turn: -90 }, { id: 'V', z: 0.425, turn: 0 }];
  var SPREAD = [0.28, 0.72, 1.16, 1.6], CAP = 1.95, SWING = -52; // explode distances along the shaft, and how far the camera swings round to see them
  function shownFor(kind, id) { return id === 'VL' ? kind !== 'RC' : id === 'VC' ? kind !== 'RL' : true; }

  window.createPhasor = function (host) {
    if (!T || !host) return null; // null tells the lab to use its own drawn view
    var lite = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }

    /* ---------- stage and overlay ---------- */
    var FONT = 'system-ui,-apple-system,"Segoe UI",sans-serif', css = document.createElement('style');
    css.textContent = '.ph-stage{position:absolute;inset:0;overflow:hidden}.ph-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}' +
      '.ph-layer{position:absolute;inset:0;pointer-events:none;font-variant-numeric:tabular-nums}.ph-lines{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
      '.ph-tag{position:absolute;left:0;top:0;white-space:nowrap;padding:3px 8px 3px 13px;border-radius:5px;font:600 13px/1.35 ' + FONT + ';font-variant-numeric:tabular-nums;will-change:transform}' +
      '.ph-tag::before{content:"";position:absolute;left:5px;top:5px;bottom:5px;width:4px;border-radius:2px;background:var(--ink)}.ph-stripe::before{background:repeating-linear-gradient(var(--ink) 0 4px,transparent 4px 6px)!important}' +
      '.ph-note{position:absolute;left:10px;top:8px;box-sizing:border-box;max-width:calc(100% - 20px);padding:6px 10px;border-radius:7px;font:500 12.5px/1.35 ' + FONT + '}.ph-note b,.ph-note span{display:block}.ph-note b{font-weight:700}.ph-note span:last-child{opacity:.88}' +
      '.ph-now{position:absolute;left:10px;right:10px;bottom:8px;height:58px;box-sizing:border-box;padding:5px 4px 4px;border-radius:7px;display:grid;font:600 13px/1.3 ' + FONT + ';font-variant-numeric:tabular-nums;text-align:center}' +
      '.ph-cell{position:relative;min-width:0;padding:0 11px}.ph-cell i{display:block;position:relative;height:6px;margin:4px 0 3px;border-radius:3px;background:rgba(140,150,158,.34)}.ph-cell i::after{content:"";position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:currentColor}' +
      '.ph-cell u{position:absolute;left:50%;top:0;width:50%;height:100%;border-radius:3px;background:var(--ink);transform-origin:0 50%}.ph-cell em{position:absolute;left:0;bottom:0;transform:translateX(-50%);font-style:normal;opacity:.85}' +
      '.ph-small .ph-tag{font-size:12px;padding:2px 6px 2px 11px}.ph-small .ph-note{left:6px;top:6px;max-width:calc(100% - 12px);padding:4px 8px;font-size:12px;line-height:1.3}.ph-small .ph-now{left:6px;right:6px;bottom:6px;height:52px;font-size:12px;padding:3px 1px}.ph-small .ph-cell{padding:0 9px}' +
      '.ph-wide .ph-note{width:236px}.ph-wide .ph-note span{margin-top:3px}' + // beside the clock, so the clock gets the full height
      '.ph-dark{color:#f1e9e2}.ph-light{color:#1b2126}.ph-dark .ph-lines{color:#d99a6c}.ph-light .ph-lines{color:#3a444c}' +
      '.ph-dark :is(.ph-tag,.ph-note,.ph-now){background:rgba(14,18,22,.88);box-shadow:inset 0 0 0 1px rgba(214,140,88,.42)}.ph-light :is(.ph-tag,.ph-note,.ph-now){background:rgba(255,255,255,.93);box-shadow:inset 0 0 0 1px rgba(30,40,48,.24)}' +
      '.ph-sjg{color:#f5f4f0}.ph-sjg :is(.ph-tag,.ph-note,.ph-now){background:rgba(28,28,28,.92);box-shadow:inset 0 0 0 1px rgba(213,182,118,.6)}.ph-sjg .ph-lines{color:#d5b676}';
    function div(name, parent, tag) { var o = document.createElement(tag || 'div'); o.className = name; parent.appendChild(o); return o; }
    var NS = 'http://www.w3.org/2000/svg';
    function shape(tag, attrs, parent) { var o = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { o.setAttribute(k, attrs[k]); }); parent.appendChild(o); return o; }
    function put(node, text) { if (node.textContent !== text) { node.textContent = text; return true; } return false; }
    var stage = document.createElement('div'); stage.className = 'ph-stage';
    var el = renderer.domElement; el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Interactive 3D phasor clock. The hands are the voltage drops of a series circuit');
    host.appendChild(css); host.appendChild(stage); stage.appendChild(el);
    var layer = div('ph-layer', stage), svg = shape('svg', { 'class': 'ph-lines' }, layer); layer.setAttribute('aria-hidden', 'true'); // the lab describes the picture in words
    var note = div('ph-note', layer), noteRows = [div('', note, 'b'), div('', note, 'span'), div('', note, 'span')], strip = div('ph-now', layer);
    function say(rows) { rows.forEach(function (t, i) { if (put(noteRows[i], t)) noteRows[i].style.display = t ? '' : 'none'; }); }

    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0, 0);
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(27, 1, 0.5, 90), HOME = new T.Vector3(0.3, 0.2, 1).normalize(), AXIS = new T.Vector3(0, 1, 0), controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.rotateSpeed = 0.75; controls.zoomSpeed = 0.8; controls.minPolarAngle = 0.4; controls.maxPolarAngle = 1.66;
    controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

    /* ---------- materials ---------- */
    var tx = textures(), all = [];
    function mat(o, physical) { var m = physical ? new T.MeshPhysicalMaterial(o) : new T.MeshStandardMaterial(o); all.push(m); return m; }
    function basic(o) { o.toneMapped = false; var m = new T.MeshBasicMaterial(o); all.push(m); return m; }
    var M = {
      steel: mat({ color: '#c9ced2', metalness: 1, roughness: 0.3, bumpMap: tx.turned, bumpScale: 0.3 }), brass: mat({ color: '#d5b676', metalness: 1, roughness: 0.24, clearcoat: 0.5, clearcoatRoughness: 0.15 }, true),
      copper: mat({ color: '#d9824d', metalness: 1, roughness: 0.2, clearcoat: 0.85, clearcoatRoughness: 0.12, emissive: '#c25a1c', emissiveIntensity: 0.28 }, true),
      base: mat({ color: '#3b4045', metalness: 0.72, roughness: 0.42 }), dark: mat({ color: '#1f2428', metalness: 0.4, roughness: 0.5 }), plate: mat({ map: tx.plate, metalness: 0.6, roughness: 0.38 }), pearl: mat({ color: '#f5f4f0', metalness: 0.1, roughness: 0.3 }),
      glass: mat({ color: '#071c1e', transparent: true, opacity: 0.4, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, side: T.DoubleSide, depthWrite: false }, true),
      degrees: basic({ map: tx.degrees, color: '#14181b', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
      ringline: basic({ color: '#f5f4f0', transparent: true, opacity: 0.4, depthWrite: false }), dash: basic({ color: '#f5f4f0' }),
      wedge: basic({ color: '#ffcf5a', side: T.DoubleSide }), sheet: basic({ color: '#ffcf5a', transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false }), guide: basic({ color: '#f5f4f0', transparent: true, opacity: 0.6 }),
      blob: basic({ map: tx.blob, transparent: true, opacity: 0.8, depthWrite: false }), floor: new T.ShadowMaterial({ opacity: 0.4, depthWrite: false })
    };
    all.push(M.floor);

    /* ---------- the clock ---------- */
    function group(name, parent) { var g = new T.Group(); g.name = name; parent.add(g); return g; }
    function add(parent, list, material, quiet) { var m = new T.Mesh(Array.isArray(list) ? merge(list) : list, material); m.castShadow = !quiet; m.receiveShadow = !quiet; parent.add(m); return m; }
    var fixed = group('fixed', scene), capGroup = group('cap', scene), dot = group('current', scene), guide = null, rings = [], hands = [], sum = {};

    function buildCase() {
      add(fixed, ring(INNER, OUTER, -FACE, FACE, 0.018, 128), M.steel).name = 'bezel';
      add(fixed, [ring(INNER - 0.022, INNER + 0.006, -FACE - 0.012, FACE + 0.012, 0.006, 128), ring(OUTER - 0.006, OUTER + 0.014, -0.03, 0.03, 0.006, 128)], M.brass);
      var track = [], ticks = [], a, side;
      for (side = -1; side <= 1; side += 2) { // both faces carry the same marks, so the dial reads from behind
        track.push(ring(TRACK - 0.017, TRACK + 0.017, side > 0 ? FACE - 0.004 : -FACE - 0.003, side > 0 ? FACE + 0.003 : -FACE + 0.004, 0.001, 128));
        for (a = 0; a < 360; a += 15) if (a % 90) ticks.push(around(box(a % 30 ? 0.05 : 0.11, 0.014, 0.008, 0.002), 1.055 + (a % 30 ? 0.025 : 0.055), a).translate(0, 0, side * (FACE + 0.001)));
        for (var n = 0; n < 4; n++) {
          var g = new T.PlaneGeometry(0.28, 0.14), uv = g.attributes.uv, i; for (i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + n) / 4);
          if (side < 0) g.rotateY(Math.PI); g.translate(1.155 * Math.cos(n * 90 * RAD), 1.155 * Math.sin(n * 90 * RAD), side * (FACE + 0.003)); add(fixed, g, M.degrees, true).renderOrder = 3;
        }
        // Turning arrow. It is one real direction, so it reads anticlockwise from the front and clockwise from behind.
        var arc = []; for (a = 38; a < 53; a += 1.5) arc.push(around(box(0.022, 0.034, 0.008, 0.002), 1.2, a).translate(0, 0, side * (FACE + 0.001)));
        var tip = cone(0.05, 0.1); tip.scale(1, 1, 0.12); tip.rotateZ(Math.PI / 2); arc.push(around(tip, 1.2, 57.5).translate(0, 0, side * (FACE + 0.002))); ticks = ticks.concat(arc);
      }
      add(fixed, track.concat(ticks), M.dark, true);
      var glass = add(fixed, ring(0, INNER - 0.01, -0.012, 0.012, 0.003, 96), M.glass, true); glass.renderOrder = 1; glass.name = 'glass';
      /* one shaft through the glass */
      add(fixed, [ring(0, 0.17, -0.09, -0.012, 0.012), ring(0, 0.17, 0.012, 0.075, 0.012), ring(0, 0.1, -0.15, -0.09, 0.012)], M.steel);
      add(fixed, ring(0, 0.045, -0.2, 0.5, 0.008, 32), M.steel).name = 'shaft'; add(capGroup, [ring(0, 0.085, 0.485, 0.535, 0.012), ring(0, 0.05, 0.53, 0.57, 0.012)], M.brass);
      /* stand, clear of the glass so nothing hides the hands from behind */
      var stand = [box(3.36, 0.16, 1.16, 0.05)], posts = [], feet = []; stand[0].translate(0.17, FLOOR + 0.1, 0);
      [-0.46, 0.46].forEach(function (x) { var p = box(0.13, 0.42, 0.1, 0.02), f = box(0.3, 0.06, 0.32, 0.02); p.translate(x, FLOOR + 0.36, 0); f.translate(x, FLOOR + 0.2, 0); posts.push(p); feet.push(f); });
      var mast = box(0.1, 2.72, 0.05, 0.015), foot = box(0.3, 0.06, 0.32, 0.02), zero = box(0.24, 0.022, 0.07, 0.005); mast.translate(RAIL, FLOOR + 1.52, 0.03); foot.translate(RAIL, FLOOR + 0.2, 0.03); zero.translate(RAIL, 0, 0.03); feet.push(foot);
      add(fixed, stand, M.base); add(fixed, posts.concat(mast), M.steel); add(fixed, feet.concat(zero), M.brass);
      [1, -1].forEach(function (s) { var g = new T.PlaneGeometry(1.2, 0.1125); if (s < 0) g.rotateY(Math.PI); g.translate(0, FLOOR + 0.1, s * 0.582); add(fixed, g, M.plate, true); });
      /* equal-volt rings on the glass, resized to the scale */
      for (var r = 0; r < 4; r++) { var q = add(fixed, new T.TorusGeometry(1, 0.005, 8, 96), M.ringline, true); q.renderOrder = 2; q.name = 'volts' + r; rings.push(q); }
      /* the current: a copper dot on both faces of the rim */
      [1, -1].forEach(function (s) { var g = new T.SphereGeometry(0.068, 28, 20); g.translate(TRACK, 0, s * (FACE + 0.02)); add(dot, g, M.copper); });
      guide = add(scene, new T.CylinderGeometry(0.008, 0.008, 1, 10).rotateX(Math.PI / 2), M.guide, true); guide.name = 'guide';
      var blob = new T.Mesh(new T.PlaneGeometry(5.6, 3.2), M.blob); blob.rotation.x = -Math.PI / 2; blob.position.set(0.17, FLOOR + 0.002, 0); blob.renderOrder = -2; scene.add(blob);
      var floor = new T.Mesh(new T.PlaneGeometry(40, 40), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; floor.renderOrder = -3; scene.add(floor);
    }
    function buildHands() {
      HANDS.forEach(function (def, n) {
        var plane = group('plane' + def.id, scene), spin = group('spin' + def.id, plane), thin = def.id === 'V' ? 0.024 : 0.03, m = mat({ color: '#ffffff', metalness: 0.5, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.12, emissiveIntensity: 0.2 }, true), ray = basic({ transparent: true, opacity: 0.75 });
        var h = { id: def.id, n: n, def: def, plane: plane, spin: spin, mat: m, ray: ray, bands: [], shown: true, len: 0, angle: 0, tip: new T.Vector3(), base: new T.Vector3() };
        add(spin, ring(0.047, 0.105, -0.036, 0.036, 0.01, 48), m); h.shaft = add(spin, rod(thin), m); h.head = add(spin, cone(0.078, HEAD), m); h.head.name = 'tip' + def.id;
        if (def.id === 'VC') { // pearl bands, so the capacitor hand is not told apart by colour alone
          var band = ring(thin - 0.004, thin + 0.004, -0.019, 0.019, 0.001, 24).rotateY(Math.PI / 2); for (var i = 0; i < 6; i++) { var b = add(spin, band, M.pearl); b.position.x = 0.17 + i * 0.115; h.bands.push(b); }
        }
        /* this hand's own rail: its height, carried straight across, and marks at its two peaks */
        var bar = new T.CylinderGeometry(0.012, 0.012, 2 * REACH + 0.1, 14); bar.translate(RAIL, 0, 0); add(plane, bar, M.steel);
        h.bead = add(plane, new T.SphereGeometry(0.044, 24, 16), m); h.bead.name = 'bead' + def.id; h.line = add(plane, rod(0.0065, 8), ray, true);
        var stop = new T.CylinderGeometry(0.03, 0.03, 0.016, 20); h.peaks = [1, -1].map(function () { var p = add(plane, stop, m); p.position.x = RAIL; return p; }); hands.push(h);
      });
      /* in the supply hand's plane: the voltage triangle, the angle, and what is left of VL against VC */
      var g = group('triangle', hands[3].plane); sum.spin = g; g.position.z = -0.05;
      var flat = new T.BufferGeometry(); flat.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)); sum.sheet = add(g, flat, M.sheet, true); sum.sheet.renderOrder = 4; sum.sheet.frustumCulled = false;
      var arc = new T.BufferGeometry(), index = []; arc.setAttribute('position', new T.BufferAttribute(new Float32Array(41 * 6), 3)); for (var k = 0; k < 40; k++) index.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2); arc.setIndex(index);
      sum.arc = add(g, arc, M.wedge, true); sum.arc.frustumCulled = false; sum.link = group('link', g); sum.dashes = []; var dash = rod(0.011, 10); for (k = 0; k < 12; k++) sum.dashes.push(add(sum.link, dash, M.dash, true)); sum.x = null;
    }

    /* ---------- lights and theme ---------- */
    var key = new T.DirectionalLight(), fill = new T.DirectionalLight(), rimLight = new T.DirectionalLight(), envs = {}, style = 0, small = false, wide = false, glassFull = 0.4;
    key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.015; key.shadow.radius = 4;
    var sc = key.shadow.camera; sc.left = -3.6; sc.right = 3.6; sc.top = 3.2; sc.bottom = -3.2; sc.near = 1; sc.far = 20; scene.add(key, fill, rimLight);
    function lamp(l, set) { l.color.set(set[0]); l.intensity = set[1]; l.position.fromArray(set[2]); }
    function setTheme(next) {
      var look = LOOKS[next], ink = look.hands; style = next;
      if (!envs[style]) { var pm = new T.PMREMGenerator(renderer), room = studio(style); envs[style] = pm.fromScene(room.scene, 0.012, 0.1, 60); room.dispose(); pm.dispose(); }
      scene.environment = envs[style].texture; scene.environmentIntensity = look.env; renderer.toneMappingExposure = look.exposure;
      stage.className = 'ph-stage ' + look.css + (small ? ' ph-small' : wide ? ' ph-wide' : ''); stage.style.background = look.back; lamp(key, look.key); lamp(fill, look.fill); lamp(rimLight, look.rim);
      M.floor.opacity = look.floor; M.blob.opacity = look.blob; M.glass.color.set(look.glass[0]); glassFull = look.glass[1]; M.base.color.set(look.base);
      M.wedge.color.set(look.wedge); M.sheet.color.set(look.wedge); [M.ringline, M.dash, M.guide].forEach(function (m) { m.color.set(look.line); });
      hands.forEach(function (h) { h.mat.color.set(ink[h.id]); h.mat.emissive.set(ink[h.id]); h.mat.emissiveIntensity = look.glow; h.ray.color.set(ink[h.id]); });
      TAGS.forEach(function (t) { t.div.style.setProperty('--ink', ink[t.id] || look.line); }); cells.forEach(function (c) { c.el.style.setProperty('--ink', ink[c.id]); });
    }

    /* ---------- volts at this instant. The figures come from the lesson model ---------- */
    var cells = [['VR', 'vR', 'nowR'], ['VL', 'vL', 'nowL'], ['VC', 'vC', 'nowC'], ['V', 'Supply', 'now']].map(function (c) {
      var o = div('ph-cell', strip), name = div('', o), bar = div('', o, 'i'), run = div('', bar, 'u'), value = div('', o), sign = div('', o, 'em'); put(name, c[1]);
      return { id: c[0], key: c[2], el: o, run: run, value: value, sign: sign };
    }), cellCount = 0;
    function setStrip(s, d, most) {
      var shown = cells.filter(function (c) { var on = shownFor(s.kind, c.id); c.el.style.display = on ? '' : 'none'; return on; });
      if (cellCount !== shown.length) { cellCount = shown.length; strip.style.gridTemplateColumns = 'repeat(' + cellCount + ',minmax(0,1fr))'; }
      shown.forEach(function (c, i) {
        var v = d[c.key], w = Math.round(v); put(c.value, (w > 0 ? '+' : w < 0 ? '\u2212' : '') + Math.abs(w) + ' V'); put(c.sign, !i ? '' : i === shown.length - 1 ? '=' : '+');
        c.run.style.transform = 'scaleX(' + clamp(v / (ROOT2 * most), -1, 1).toFixed(4) + ')';
      });
    }

    /* ---------- tags. Each sits just past its own arrow tip and moves smoothly with it ---------- */
    var TAGS = [['V', 1], ['VR', 1], ['VL', 1], ['VC', 1], ['I', 1], ['rail', 0]].map(function (t) {
      var o = div('ph-tag' + (t[0] === 'VC' ? ' ph-stripe' : ''), layer); return { id: t[0], phone: t[1], div: o, line: shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }, svg), text: '', w: 0, h: 0, at: new T.Vector3(), from: new T.Vector3(), want: true, on: true, x: 0, y: 0, gx: 0, gy: 0, fresh: true };
    }), tmp = new T.Vector3(), easing = false;
    function onScreen(v) { tmp.copy(v).project(camera); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; }
    function layout(show, dt, jump) {
      var list = [], left = wide ? 254 : 4, top = padTop + 2, bottom = H - padBottom - 2, i, j, k; easing = false;
      TAGS.forEach(function (t) {
        var on = show && t.want && (!small || !!t.phone); if (on !== t.on) { t.on = on; t.div.style.display = t.line.style.display = on ? '' : 'none'; t.fresh = true; if (on) t.w = 0; } if (!on) return;
        if (!t.w) { t.w = t.div.offsetWidth; t.h = t.div.offsetHeight; }
        var p = onScreen(t.at), c = onScreen(t.from), dx = p[0] - c[0], dy = p[1] - c[1], far = Math.hypot(dx, dy);
        // Seen edge on, a hand can point straight at the camera. Ease its tag to straight up or down instead of letting it spin.
        var calm = clamp(far / 24, 0, 1); dx = far ? dx / far * calm : 0; dy = (far ? dy / far * calm : 0) + (1 - calm) * (t.id === 'VC' ? 1 : -1); far = Math.hypot(dx, dy) || 1; dx /= far; dy /= far;
        var out = Math.min((t.w / 2 + 7) / Math.max(1e-6, Math.abs(dx)), (t.h / 2 + 7) / Math.max(1e-6, Math.abs(dy)));
        t.px = p[0]; t.py = p[1]; t.gx = p[0] + dx * out; t.gy = p[1] + dy * out; list.push(t);
      });
      function hold(t) { t.gx = clamp(t.gx, left + t.w / 2, Math.max(left + t.w / 2, W - 4 - t.w / 2)); t.gy = clamp(t.gy, top + t.h / 2, Math.max(top + t.h / 2, bottom - t.h / 2)); }
      // Each tag heads for its own place from where it is now, then tags that touch are eased apart. Working from where they are means none ever hops.
      list.forEach(function (t) {
        var part = t.fresh || jump ? 1 : 1 - Math.exp(-dt * 14); t.snap = part === 1; t.fresh = false; t.gx = t.x + (t.gx - t.x) * part; t.gy = t.y + (t.gy - t.y) * part; hold(t);
      });
      for (k = 0; k < 40; k++) {
        var moved = false;
        for (i = 0; i < list.length; i++) for (j = i + 1; j < list.length; j++) {
          var a = list[i], b = list[j], ox = (a.w + b.w) / 2 + 3 - Math.abs(a.gx - b.gx), oy = (a.h + b.h) / 2 + 3 - Math.abs(a.gy - b.gy); if (ox <= 0.05 || oy <= 0.05) continue;
          moved = true; var way;
          if (ox < oy) { way = a.gx < b.gx ? -1 : 1; a.gx += way * ox / 2; b.gx -= way * ox / 2; } else { way = a.gy - b.gy > 0.01 ? 1 : -1; a.gy += way * oy / 2; b.gy -= way * oy / 2; }
          hold(a); hold(b);
        }
        if (!moved) break;
      }
      list.forEach(function (t) {
        var go = Math.hypot(t.gx - t.x, t.gy - t.y), most = t.snap ? 1 : Math.min(1, 540 * dt / Math.max(go, 1e-6)); // a tag squeezed out of a gap still glides
        if (go > 0.08) easing = true; t.x += (t.gx - t.x) * most; t.y += (t.gy - t.y) * most;
        t.div.style.transform = 'translate(' + (t.x - t.w / 2).toFixed(1) + 'px,' + (t.y - t.h / 2).toFixed(1) + 'px)';
        var ex = clamp(t.px, t.x - t.w / 2, t.x + t.w / 2), ey = clamp(t.py, t.y - t.h / 2, t.y + t.h / 2), long = Math.hypot(ex - t.px, ey - t.py) > 3;
        t.line.setAttribute('d', long ? 'M' + t.px.toFixed(1) + ' ' + t.py.toFixed(1) + 'L' + ex.toFixed(1) + ' ' + ey.toFixed(1) : '');
      });
    }
    function name(id, text, want) { var t = TAGS.filter(function (q) { return q.id === id; })[0]; t.want = want; if (t.text !== text) { if (t.text.length !== text.length) t.w = 0; t.text = text; put(t.div, text); } return t; }

    /* ---------- framing: the whole fixed clock, never the moving tips, so the picture does not breathe ---------- */
    var W = 0, H = 0, padTop = 60, padLeft = 0, padBottom = 72, dirtySize = true, fitDist = 10, fitTarget = new T.Vector3(), probe = new T.PerspectiveCamera(27, 1, 0.5, 90), framed = false, turn = 0, turnLeft = 0, swung = 0;
    function homeward(e) { return HOME.clone().applyAxisAngle(AXIS, (e * SWING - turn) * RAD); }
    function fit(e) {
      var pts = [], a, dir = homeward(e), halfW = Math.max(0.4, 1 - (24 + padLeft) / W), halfH = Math.max(0.34, 1 - (12 + padTop + padBottom) / H), target = new T.Vector3(0.15, -0.2, 0.2 + e * 0.8), dist = 10, v = new T.Vector3(), right = new T.Vector3(), upward = new T.Vector3();
      for (a = 0; a < 360; a += 30) { [-FACE, FACE].forEach(function (z) { pts.push(new T.Vector3(OUTER * Math.cos(a * RAD), OUTER * Math.sin(a * RAD), z)); }); pts.push(new T.Vector3(REACH * Math.cos(a * RAD), REACH * Math.sin(a * RAD), HANDS[3].z + e * SPREAD[3])); }
      [-1.51, 1.85].forEach(function (x) { [-0.58, 0.58].forEach(function (z) { pts.push(new T.Vector3(x, FLOOR, z)); }); }); [1.1, -1].forEach(function (y) { pts.push(new T.Vector3(RAIL + 0.05, y, 0), new T.Vector3(RAIL + 0.05, y, HANDS[3].z + e * SPREAD[3])); });
      probe.aspect = W / H; probe.updateProjectionMatrix();
      for (var i = 0; i < 14; i++) {
        probe.position.copy(target).addScaledVector(dir, dist); probe.lookAt(target); probe.updateMatrixWorld(true); var x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        pts.forEach(function (p) { v.copy(p).project(probe); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
        var hh = Math.tan(probe.fov * RAD / 2) * dist; right.setFromMatrixColumn(probe.matrixWorld, 0); upward.setFromMatrixColumn(probe.matrixWorld, 1);
        target.addScaledVector(right, (x0 + x1) / 2 * hh * probe.aspect).addScaledVector(upward, (y0 + y1) / 2 * hh); dist = clamp(dist * Math.max((x1 - x0) / 2 / halfW, (y1 - y0) / 2 / halfH), 4, 60);
      }
      return { dist: dist, target: target };
    }
    function reframe(e, home) {
      var next = fit(e), start = home || !framed, dir = start ? homeward(e) : camera.position.clone().sub(controls.target), ratio = start ? 1 : dir.length() / fitDist;
      if (start) controls.target.copy(next.target); else { controls.target.add(next.target).sub(fitTarget); dir.applyAxisAngle(AXIS, (e - swung) * SWING * RAD); }
      swung = e; dir.normalize(); fitDist = next.dist; fitTarget.copy(next.target); controls.minDistance = fitDist * 0.35; controls.maxDistance = fitDist * 1.7;
      camera.position.copy(controls.target).addScaledVector(dir, clamp(fitDist * ratio, controls.minDistance, controls.maxDistance)); camera.lookAt(controls.target); framed = true; dirty = true;
    }
    function resize() {
      W = host.clientWidth; H = host.clientHeight; if (W < 2 || H < 2) return; dirtySize = false;
      small = W < 620; wide = !small; stage.classList.toggle('ph-small', small); stage.classList.toggle('ph-wide', wide); padTop = small ? 62 : 8; padLeft = wide ? 250 : 0; padBottom = small ? 60 : 68; TAGS.forEach(function (t) { t.w = 0; t.fresh = true; });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.6 : 2)); renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.setViewOffset(W, H, -padLeft / 2, (padBottom - padTop) / 2, W, H); camera.updateProjectionMatrix(); reframe(smooth(burst));
    }

    /* ---------- the lesson. Angles and lengths are never eased: they come straight from the model ---------- */
    var burst = 0, began = false, dirty = true, lost = false, live = true, signature = '', homeNext = false, glide = null, watcher = null;
    function onSize() { dirtySize = true; } function onChange() { dirty = true; }
    function onDown() { glide = null; turnLeft = 0; el.style.cursor = 'grabbing'; } function onUp() { el.style.cursor = 'grab'; }
    function onLost(e) { e.preventDefault(); lost = true; }
    function onBack() { lost = false; envs = {}; style = 0; dirty = true; } // the old targets died with the old context
    function pose(s, d, e) {
      var value = { VR: d.vr, VL: d.vl, VC: d.vc, V: d.supplyVolts }, most = Math.max(d.supplyVolts, d.vr, d.vl, d.vc), phase = Number(s.phase) || 0, across = d.vr / most * REACH, rise = (d.vl - d.vc) / most * REACH;
      hands.forEach(function (h, i) {
        h.shown = h.plane.visible = shownFor(s.kind, h.id); h.plane.position.z = h.def.z + e * SPREAD[i]; if (!h.shown) return;
        var len = value[h.id] / most * REACH, a = phase + h.def.turn + (h.id === 'V' ? d.phi : 0), k = Math.min(1, len / (HEAD * 1.4)), x = len * Math.cos(a * RAD), y = len * Math.sin(a * RAD); h.len = len; h.angle = a;
        h.spin.rotation.z = a * RAD; h.head.position.x = len; h.head.scale.setScalar(Math.max(1e-4, k)); h.shaft.scale.set(Math.max(1e-4, len - HEAD * k * 0.95), 1, 1);
        h.bands.forEach(function (b) { b.visible = b.position.x + 0.03 < len - HEAD * k; });
        h.bead.position.set(RAIL, y, 0); h.line.position.set(x, y, 0); h.line.scale.x = RAIL - x; h.peaks[0].position.y = len; h.peaks[1].position.y = -len;
        h.tip.set(x, y, h.plane.position.z); h.base.set(0, 0, h.plane.position.z);
      });
      dot.rotation.z = sum.spin.rotation.z = phase * RAD; capGroup.position.z = e * CAP; guide.visible = e > 0.02; guide.scale.z = Math.max(0.01, e * CAP); guide.position.z = 0.49 + e * CAP / 2;
      var gap = most <= 300 ? 100 : most <= 600 ? 200 : 300; rings.forEach(function (r, i) { var q = (i + 1) * gap / most * REACH; r.visible = !small && q <= REACH * 1.001; r.scale.set(q, q, 1); });
      var shape3 = across + '|' + rise; if (sum.x !== shape3) { // geometry only changes when the circuit does
        sum.x = shape3; var p = sum.sheet.geometry.attributes.position; p.setXYZ(0, 0, 0, 0); p.setXYZ(1, across, 0, 0); p.setXYZ(2, across, rise, 0); p.needsUpdate = true;
        var q = sum.arc.geometry.attributes.position, r1 = Math.min(0.32, across * 0.45), i, a; for (i = 0; i <= 40; i++) { a = d.phi * i / 40 * RAD; q.setXYZ(2 * i, (r1 - 0.02) * Math.cos(a), (r1 - 0.02) * Math.sin(a), 0); q.setXYZ(2 * i + 1, r1 * Math.cos(a), r1 * Math.sin(a), 0); } q.needsUpdate = true;
        var size = Math.abs(rise), count = clamp(Math.ceil(size / 0.14), 1, 12), each = size / (2 * count - 1), any = size > 0.004; sum.arc.visible = sum.sheet.visible = sum.link.visible = any;
        sum.link.position.x = across; sum.link.rotation.z = (rise < 0 ? -90 : 90) * RAD; sum.dashes.forEach(function (o, n) { o.visible = any && n < count; if (o.visible) { o.position.x = n * 2 * each; o.scale.x = each; } });
      }
      setStrip(s, d, most);
      var words = { VR: 'VR ', VL: 'VL ', VC: 'VC ', V: 'Supply ' }; hands.forEach(function (h) { var t = name(h.id, words[h.id] + volts(value[h.id]), h.shown); t.at.copy(h.tip); t.from.copy(h.base); });
      var t = name('I', small ? 'I' : 'Current, I', true), away = camera.position.z >= 0 ? 1 : -1; t.at.set(TRACK * Math.cos(phase * RAD), TRACK * Math.sin(phase * RAD), away * (FACE + 0.02)); t.from.set(0, 0, away * (FACE + 0.02));
      t = name('rail', 'Volts now = height \u00d7 \u221a2', true); t.at.set(RAIL, 1.1, 0.03); t.from.set(RAIL, 0, 0.03);
      return gap;
    }
    var profile = window.ECD && ECD.course && ECD.course.countries && ECD.course.countries.AU;
    function words(s, d, e, gap) {
      tmp.copy(camera.position).sub(controls.target).normalize(); var facing = tmp.z, quiet = Math.abs(d.phi) < 0.05;
      M.glass.opacity = glassFull * (0.35 + 0.65 * smooth(clamp(facing * 2 + 0.5, 0, 1))); // clearer from behind, where the hands are seen through it
      var where = Math.abs(facing) < 0.3 ? 'Side view: only the heights show.' : facing > 0 ? 'Front: hands turn anticlockwise.' : 'Behind: hands look clockwise.';
      say([(quiet ? 'Current is in phase with the supply' : 'Current ' + (d.phi > 0 ? 'lags' : 'leads') + ' the supply by ' + num(Math.abs(d.phi), 1) + '\u00b0'),
        where + (small ? '' : (e > 0.02 ? ' Pulled apart along the shaft for viewing. Angles stay true.' : s.kind === 'RLC' ? Math.abs(d.x) < 0.01 ? ' VL and VC cancel, so nothing is left over.' : ' Dashed line: what is left of VL against VC.' : ' Dashed line: ' + (s.kind === 'RC' ? 'VC' : 'VL') + ' added on the end of VR.')),
        small ? 'Volts now = tip height \u00d7 \u221a2' : 'Rings ' + gap + ' V apart, RMS.' + (profile ? ' Supply ' + d.supplyVolts + ' V nominal, ' + d.supplyHz + ' Hz. ' + profile.sitePhaseVolts + ' V is still very standard on site. ' + profile.standard : '')]);
    }

    function update(s, d, view, dt) {
      if (!live || lost || !s || !d) return;
      view = view || {}; dt = clamp(Number(dt) || 0, 0, 0.1); var next = styleOf(view), jump = !!view.reduced || !began;
      if (style !== next) { setTheme(next); dirty = true; }
      if (dirtySize || W < 2 || H < 2) { resize(); if (W < 2 || H < 2) return; }
      controls.enableDamping = !view.reduced;
      /* Turn view 30 degrees comes from the lesson store. More angle carries the near side to the right */
      var asked = Number(s.angle) || 0;
      if (!began) { turn = asked; framed = false; burst = view.exploded ? 1 : 0; reframe(burst); } else if (asked !== turn) { if (!homeNext) turnLeft += wrap(asked - turn); turn = asked; }
      if (turnLeft) { var part = jump || Math.abs(turnLeft) < 0.05 ? turnLeft : turnLeft * (1 - Math.exp(-dt * 9)); turnLeft -= part; camera.position.sub(controls.target).applyAxisAngle(AXIS, -part * RAD).add(controls.target); dirty = true; }
      var goal = view.exploded ? 1 : 0;
      if (burst !== goal) { glide = null; var stepBy = dt / 0.9; burst = jump || Math.abs(goal - burst) <= stepBy ? goal : burst + (goal > burst ? stepBy : -stepBy); reframe(smooth(burst)); }
      var e = smooth(burst);
      if (homeNext) {
        homeNext = false; turnLeft = 0; var from = camera.position.clone(), fromTarget = controls.target.clone(); reframe(e, true);
        glide = jump ? null : { t: 0, dir: from.clone().sub(fromTarget).normalize(), len: from.distanceTo(fromTarget), target: fromTarget };
      }
      if (glide) { // ease home round the outside of the clock, and give way as soon as the user takes hold
        glide.t = Math.min(1, glide.t + dt / 0.6); var g = smooth(glide.t), home = homeward(e), a0 = Math.atan2(glide.dir.x, glide.dir.z), a1 = Math.atan2(home.x, home.z), az = a0 + wrap((a1 - a0) / RAD) * RAD * g, y = glide.dir.y + (home.y - glide.dir.y) * g, flat = Math.sqrt(Math.max(0, 1 - y * y));
        controls.target.copy(glide.target).lerp(fitTarget, g); camera.position.copy(controls.target).addScaledVector(tmp.set(Math.sin(az) * flat, y, Math.cos(az) * flat), glide.len + (fitDist - glide.len) * g); dirty = true; if (glide.t >= 1) glide = null;
      }
      controls.update(dt || undefined);
      var pan = controls.target.distanceTo(fitTarget); if (pan > 1.6) { tmp.copy(controls.target).sub(fitTarget).multiplyScalar(1.6 / pan - 1); controls.target.add(tmp); camera.position.add(tmp); dirty = true; }
      began = true; var labels = view.labels !== false, sig = [s.kind, s.phase, d.vr, d.vl, d.vc, d.phi, d.supplyVolts, labels].join('|');
      if (sig !== signature) { signature = sig; dirty = true; }
      if (!dirty && !easing) return; // a paused, untouched picture keeps its last frame
      if (dirty) { dirty = false; camera.updateMatrixWorld(); words(s, d, e, pose(s, d, e)); renderer.render(scene, camera); }
      layout(labels, dt, jump);
    }

    /* ---------- tap the dial to send the current hand there. x, y, w and h are CSS pixels measured from the top left of the host ---------- */
    var ray = new T.Raycaster(), spot = new T.Vector2(), face = new T.Plane(), hit = new T.Vector3();
    function tap(x, y, w, h) {
      if (!live || lost || !began) return null; w = w || W; h = h || H; if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null;
      camera.updateMatrixWorld(); ray.setFromCamera(spot.set(x / w * 2 - 1, 1 - y / h * 2), camera); if (Math.abs(ray.ray.direction.z) < 0.15) return null; // too edge on to mean anything
      face.set(hit.set(0, 0, 1), camera.position.z >= 0 ? -FACE : FACE); if (!ray.ray.intersectPlane(face, hit)) return null;
      var r = Math.hypot(hit.x, hit.y); if (r < 0.18 || r > OUTER + 0.08) return null;
      return { phase: (Math.round(Math.atan2(hit.y, hit.x) / RAD) + 360) % 360, playing: false };
    }

    function dispose() {
      if (!live) return; live = false; if (watcher) watcher.disconnect();
      window.removeEventListener('resize', onSize); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('webglcontextlost', onLost); el.removeEventListener('webglcontextrestored', onBack); controls.removeEventListener('change', onChange); controls.dispose();
      scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); all.forEach(function (m) { m.dispose(); }); Object.keys(tx).forEach(function (k) { tx[k].dispose(); }); Object.keys(envs).forEach(function (k) { envs[k].dispose(); });
      key.shadow.dispose(); renderer.dispose(); [css, stage].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    }

    try { buildCase(); buildHands(); } catch (error) { dispose(); throw error; } // the lab reports it and shows its drawn view
    watcher = window.ResizeObserver ? new ResizeObserver(onSize) : null; if (watcher) watcher.observe(host); window.addEventListener('resize', onSize);
    controls.addEventListener('change', onChange); el.addEventListener('pointerdown', onDown); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    el.addEventListener('webglcontextlost', onLost); el.addEventListener('webglcontextrestored', onBack);
    return { update: update, reset: function () { homeNext = true; dirty = true; }, dispose: dispose, tap: tap };
  };
})();
