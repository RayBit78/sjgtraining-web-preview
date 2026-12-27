/* ENG-EMT-001 · shell/lab.js
   Common runtime for lessons declared with ECD.lab(spec). See CONTRACT.md for the declaration.
   Turns one declaration into the same lesson shape as LESSON-EM-01 to 03, so shell/app.js needs no special case.
   Loads without a page, so Node can check a declaration: ECD.lab throws if a part is missing. */
(function (root) {
  'use strict';
  var phoneLayout = root.matchMedia && root.matchMedia('(max-width: 600px), (max-width: 960px) and (pointer: coarse)');
  var ECD = root.ECD = root.ECD || {};
  var RESERVED = ['part', 'phase', 'angle', 'playing', 'ramp', 'stepMode', 'calcStep', 'answers'];
  var TILT = 22 * Math.PI / 180, TURN = 30, MOST_BUTTONS = 4;
  var has = Object.hasOwn;
  // Picture settings of a Studio rig. They live in the lesson state, so Reset view, Reset all and a Whiteboard preset
  // reach them like any other setting. They are not in spec.state, so a lesson's own settings stay as declared.
  var VIEW_KEYS = { labels: 'rigLabels', exploded: 'rigExploded', cutaway: 'rigCutaway' };

  function wrap(deg) { var d = deg % 360; return d < 0 ? d + 360 : d; }
  function str(v) { return v === undefined || v === null ? '' : String(v); }
  function tidy(n) { return typeof n === 'number' ? String(Math.round(n * 1e4) / 1e4) : str(n); }
  function withUnit(v, unit) { return tidy(v) + (unit ? (/^[°%]/.test(unit) ? '' : ' ') + unit : ''); }
  // Next or previous whole step, even from an in-between value.
  function nextStep(deg, size, way) {
    var k = wrap(deg) / size;
    return wrap((way > 0 ? Math.floor(k + 1e-6) + 1 : Math.ceil(k - 1e-6) - 1) * size);
  }
  // Same test as the phone layout in shell.css and shell/inductor.js.
  function isPhone() { return phoneLayout && phoneLayout.matches; }
  function setText(node, text) { if (node.textContent !== text) node.textContent = text; }

  /* ---------- check the declaration ---------- */
  function validate(spec) {
    var bad = [];
    function need(ok, what) { if (!ok) bad.push(what); }
    function fn(v) { return typeof v === 'function'; }
    need(/^[a-z]+-\d\d$/.test(spec.id), 'id must look like ac-01');
    ['outcome', 'term', 'topic', 'mapping'].forEach(function (k) { need(spec[k] && typeof spec[k] === 'string', k + ' is missing'); });
    need(fn(spec.model), 'model must be a function');
    need(Array.isArray(spec.notes) && spec.notes.length, 'notes are missing');
    Object.keys(spec.state || {}).forEach(function (k) {
      need(RESERVED.indexOf(k) < 0, 'state.' + k + ' is a reserved name');
      need(['number', 'string', 'boolean'].indexOf(typeof spec.state[k]) >= 0, 'state.' + k + ' must be a plain value');
    });
    ['speed', 'step'].forEach(function (k) { need(spec[k] === undefined || spec[k] > 0, k + ' must be above 0'); });
    (spec.controls || []).forEach(function (c) {
      var name = 'control "' + c.label + '"';
      need(c.label, 'a control has no label');
      if (fn(c.action)) return;
      need(has(spec.state || {}, c.key) || c.key === 'phase' || c.key === 'angle', name + ' key is not in state');
      need(Array.isArray(c.options) ? c.options.length > 1 : c.min < c.max && c.step > 0, name + ' needs options, an action, or min, max and step');
    });
    ['teach', 'rig'].forEach(function (k) {
      var v = spec[k] || {};
      ['draw', 'read', 'describe'].forEach(function (f) { need(fn(v[f]), k + '.' + f + ' must be a function'); });
    });
    need(spec.rig && spec.rig.title, 'rig.title is missing');
    if (spec.rig && spec.rig.studio) need(typeof spec.rig.studio.make === 'string', 'rig.studio.make must name the rig builder');
    Object.keys(VIEW_KEYS).forEach(function (k) { need(!has(spec.state || {}, VIEW_KEYS[k]), 'state.' + VIEW_KEYS[k] + ' is a reserved name'); });
    var calc = spec.calc || {};
    need(calc.title && calc.intro && calc.basis, 'calc needs title, intro and basis');
    need(Array.isArray(calc.steps) && calc.steps.length, 'calc.steps are missing');
    need(fn(calc.sum), 'calc.sum must be a function');
    need(Array.isArray(spec.check) && spec.check.length, 'check is missing');
    (spec.check || []).forEach(function (q, i) {
      var name = 'check ' + (i + 1);
      need(q.prompt && q.right, name + ' needs prompt and right');
      if (q.fields) {
        need(q.fields.length && q.fields.every(function (f) { return f.label && Number.isFinite(f.value); }), name + ' fields need a label and a number');
        return;
      }
      var ids = (q.options || []).map(function (o) { return o[0]; }), words = (q.options || []).map(function (o) { return str(o[1]).trim().toLowerCase(); });
      need(ids.length > 1 && new Set(ids).size === ids.length && new Set(words).size === ids.length, name + ' needs different options');
      need(q.answers ? q.answers.length > 1 && q.answers.every(function (a) { return ids.indexOf(a) >= 0; }) : ids.indexOf(q.answer) >= 0, name + ' answer is not an option');
    });
    if (bad.length) throw new Error('ECD.lab ' + spec.id + ': ' + bad.join('; '));
  }

  /* ---------- marking ---------- */
  var UNITS = {
    v: ['volt', 'volts'], a: ['amp', 'amps', 'ampere', 'amperes'], w: ['watt', 'watts'], va: ['voltamp', 'voltamps', 'voltampere', 'voltamperes'], 'var': ['vars'],
    hz: ['hertz'], '\u03c9': ['ohm', 'ohms'], h: ['henry', 'henries', 'henrys'], f: ['farad', 'farads'], n: ['newton', 'newtons'], nm: ['newtonmetre', 'newtonmetres'],
    t: ['tesla', 'teslas'], wb: ['weber', 'webers'], s: ['sec', 'secs', 'second', 'seconds'], m: ['metre', 'metres'], at: ['ampereturn', 'ampereturns'],
    '%': ['percent', 'pc'], '°': ['deg', 'degree', 'degrees'], rpm: ['r/min', 'rev/min', 'revs/min', 'revolutionsperminute']
  };
  var NAMES = {};
  Object.keys(UNITS).forEach(function (k) { NAMES[k] = k; UNITS[k].forEach(function (n) { NAMES[n] = k; }); });
  // k and K are both read as kilo. Capital M is mega, small m is milli.
  var PREFIX = { k: 1e3, K: 1e3, M: 1e6, m: 1e-3, '\u03bc': 1e-6, u: 1e-6 }, WORDS = { kilo: 1e3, mega: 1e6, milli: 1e-3, micro: 1e-6 };

  // Same letters for both ohm signs and both micro signs. Drops spaces, dots and joins, so N·m, N.m and Nm match.
  function cleanUnit(u) { return str(u).normalize('NFKC').replace(/[\s.·⋅*\-‑]/g, ''); }
  function readUnit(u) {
    var low = u.toLowerCase(), word = /^(kilo|mega|milli|micro)(.+)$/.exec(low), rest = low.slice(1);
    if (has(NAMES, low)) return { base: NAMES[low], scale: 1 };
    if (word && has(NAMES, word[2])) return { base: NAMES[word[2]], scale: WORDS[word[1]] };
    if (has(PREFIX, u[0]) && has(UNITS, rest)) return { base: rest, scale: PREFIX[u[0]] };
    return null;
  }
  // What to multiply the typed number by, or 0 if the unit is wrong. 0.12 kV counts as 120 V.
  function unitFactor(typed, field) {
    var t = cleanUnit(typed), want = [field.unit].concat(field.aliases || []).map(cleanUnit).filter(Boolean);
    if (!t || want.indexOf(t) >= 0) return 1;
    var a = readUnit(t), b = readUnit(cleanUnit(field.unit));
    if (a && b && a.base === b.base) return a.scale / b.scale;
    return want.some(function (x) { return x.toLowerCase() === t.toLowerCase(); }) ? 1 : 0;
  }
  // One typed answer against one field: { ok } or { ok: false, why, text }.
  function gradeField(field, typed) {
    var t = str(typed).trim().replace(/[−–]/g, '-').replace(/^[^\d=+\-.][^=]*=\s*|^=\s*/, '').replace(/^[≈~]\s*/, '');
    var m = /^([+-]?)\s*((?:\d{1,3}(?:[,\s]\d{3})+(?!\d)|\d+)(?:\.\d*)?|\.\d+)\s*(.*)$/.exec(t), size = Math.abs(field.value);
    if (!t) return { ok: false, why: 'blank', text: 'type an answer' };
    if (!m || (m[3] && !/^[a-z\u00b5\u03bc\u2126\u03a9%°]/i.test(m[3]))) return { ok: false, why: 'format', text: 'type one number' + (field.unit ? ', with or without ' + field.unit : '') + '. Work out the sum first' };
    var factor = unitFactor(m[3], field);
    if (!factor) return { ok: false, why: 'unit', text: field.unit ? 'check the unit. It should be ' + field.unit : 'leave the unit out. This answer is only a number' };
    if (m[1] === '-' && field.value >= 0) return { ok: false, why: 'sign', text: 'leave out the minus sign' };
    var value = Number(m[2].replace(/[,\s]/g, '')) * factor * (m[1] === '-' ? -1 : 1);
    if (Math.abs(value - field.value) <= size * 0.02 + 1e-9) return { ok: true };
    return { ok: false, why: 'value', text: field.value < 0 ? 'not right yet' : value < field.value ? 'too low' : 'too high' };
  }
  function capital(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function sentence(t) { return t ? (/[.!?]$/.test(t) ? t : t + '.') : ''; }
  function gradeFields(item, answer) {
    var marks = item.fields.map(function (f, i) { return gradeField(f, answer[i]); });
    var missed = marks.map(function (m) { return !m.ok; });
    if (missed.indexOf(true) < 0) return { ok: true, text: item.right, missed: missed };
    var text = marks.map(function (m, i) {
      return sentence(marks.length === 1 ? capital(m.text) : item.fields[i].label + ': ' + (m.ok ? 'correct' : m.text));
    }).join(' ');
    // Give the working only once a real number has missed, not for a blank box or a wrong unit.
    if (marks.some(function (m) { return m.why === 'value'; })) text += ' ' + item.wrong;
    return { ok: false, text: text.trim(), missed: missed };
  }

  // The words say right or wrong too, so the colour is never the only sign.
  function sayRight(t) { return /^(correct\b|yes\b|right[,.!])/i.test(t) ? t : 'Correct. ' + t; }
  function bare(t) { return str(t).replace(/^(not quite|incorrect)[.,:!]?\s*/i, ''); }
  function checkItem(q, i) {
    var item = { id: 'q' + (i + 1), ask: str(q.prompt), right: sayRight(str(q.right)) };
    var again = 'Look at the worked calculation and the notes, then try again.';
    if (q.fields) {
      return Object.assign(item, {
        type: 'fields', fields: q.fields, wrong: bare(typeof q.wrong === 'string' ? q.wrong : again),
        grade: function (answer) { return gradeFields(item, answer); }
      });
    }
    item.options = q.options.map(function (o) { return [str(o[0]), str(o[1])]; });
    item.wrong = {};
    item.options.forEach(function (o) {
      var text = bare(typeof q.wrong === 'string' ? q.wrong : (q.wrong || {})[o[0]] || again);
      item.wrong[o[0]] = q.answers ? text : 'Not quite. ' + text; // the pair marker adds its own "Not quite."
    });
    if (!q.answers) return Object.assign(item, { type: 'choice', answer: str(q.answer) });
    return Object.assign(item, {
      type: 'pair', answers: q.answers.map(str), blank: 'Choose two answers first.', one: 'Choose one more. This question needs two answers.',
      many: 'Choose only two, then check again.'
    });
  }

  /* ---------- state changes ---------- */
  // Every change from a control, tap or drag comes through here. Values with a slider stay on that slider's steps.
  function cleanPatch(lab, s, patch, coarse) {
    var out = {};
    Object.keys(patch || {}).forEach(function (k) {
      var v = patch[k], c = lab.ranges[k];
      if (k === 'phase' || k === 'angle') {
        if (!Number.isFinite(v)) return;
        if (coarse && k === 'phase') v = Math.round(v / lab.step) * lab.step;
        out[k] = wrap(v);
        if (k === 'phase' && !has(patch, 'playing')) out.playing = false; // moved by hand: stay there
      } else if (k === 'playing') out.playing = v === true && !s.stepMode;
      else if (!has(lab.state, k)) root.console.error('ECD.lab ' + lab.id + ': no state called ' + k);
      else if (c && Number.isFinite(v)) {
        v = Math.max(c.min, Math.min(c.max, c.min + Math.round((v - c.min) / c.step) * c.step));
        out[k] = Number(v.toFixed(6));
      } else out[k] = v;
    });
    return out;
  }
  function change(lab, store, patch, coarse) {
    if (patch) store.set(cleanPatch(lab, store.get(), patch, coarse));
  }

  /* ---------- controls ---------- */
  var uid = 0;
  function pick(lab, store, c) {
    function select(value) {
      var p = {};
      p[c.key] = value;
      if (c.fromRest) { p.phase = 0; p.playing = store.get().playing; }
      change(lab, store, p);
    }
    var h = ECD.h, id = 'lab-pick-' + (++uid), longest = 0, fit = 44;
    if (c.options.length > MOST_BUTTONS) { // a long choice becomes one pick list, so the panel still fits a laptop screen
      var list = h('select', { id: id, 'data-key': c.key, on: { change: function () { select(c.options[list.selectedIndex][0]); } } },
        c.options.map(function (o) { return h('option', { value: str(o[0]), text: str(o[1]) }); }));
      return {
        el: h('div', { class: 'lab-pick wide' }, h('label', { for: id, text: str(c.label) }), list),
        sync: function (s) {
          var at = c.options.findIndex(function (o) { return o[0] === s[c.key]; });
          if (list.selectedIndex !== at) list.selectedIndex = at;
        }
      };
    }
    c.options.forEach(function (o) {
      var text = str(o[1]), word = Math.max.apply(null, text.split(/\s+/).map(function (w) { return w.length; }));
      longest = Math.max(longest, text.length);
      fit = Math.max(fit, Math.max(word, Math.ceil(text.length / 2) + 1) * 8.5 + 14); // room for the words on two lines
    });
    // The button keeps the real value, so numbers and true or false stay what they are.
    var buttons = c.options.map(function (o) {
      return ECD.button(str(o[1]), function () { select(o[0]); }, { 'aria-pressed': 'false', 'data-value': str(o[0]) });
    });
    var group = h('div', { class: 'lab-options', role: 'group', 'aria-labelledby': id }, buttons);
    group.style.setProperty('--fit', Math.round(fit) + 'px');
    return {
      el: h('div', { class: 'lab-pick' + (c.options.length > 2 || longest > 9 ? ' wide' : '') }, h('span', { id: id, text: str(c.label) }), group),
      sync: function (s) { buttons.forEach(function (b, i) { ECD.ui.setAttr(b, 'aria-pressed', String(s[c.key] === c.options[i][0])); }); }
    };
  }
  function control(lab, store, c) {
    var made;
    if (c.action) {
      var b = ECD.button(str(c.label), function () { var s = store.get(); change(lab, store, c.action(s, lab.derive(s))); }, { 'data-act': 'lab' });
      made = { el: b, sync: function () {}, button: true };
    } else if (c.options) made = pick(lab, store, c);
    else {
      made = ECD.ui.slider(store, c.key, str(c.label), c, function (v) { return withUnit(v, c.unit); }, {
        read: function (s) { return c.key === 'phase' || c.key === 'angle' ? Math.round(s[c.key]) % 360 : s[c.key]; },
        write: function (v) { var p = {}; p[c.key] = v; return cleanPatch(lab, store.get(), p); }
      });
    }
    return {
      el: made.el, button: made.button,
      sync: function (s) {
        if (c.show) made.el.hidden = !c.show(s, lab.derive(s));
        made.sync(s);
      }
    };
  }
  function controlsFor(lab, part) { return lab.controls.filter(function (c) { return !c.parts || c.parts.indexOf(part) >= 0; }); }

  /* ---------- drawing helpers handed to each lesson as g ---------- */
  function tools(c, angle) {
    var a = angle * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(TILT), st = Math.sin(TILT);
    function line(x1, y1, x2, y2, colour, width) {
      c.save();
      c.strokeStyle = colour || '#163447'; c.lineWidth = width || 2;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.restore();
    }
    return {
      line: line,
      // The tip lands exactly on x2, y2.
      arrow: function (x1, y1, x2, y2, colour, width) {
        var dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), w = width || 2;
        if (!(len > 0.5)) return;
        dx /= len; dy /= len;
        var size = Math.min(len, 6 + w * 2.5), bx = x2 - dx * size, by = y2 - dy * size, half = size * 0.5;
        line(x1, y1, bx + dx * size * 0.2, by + dy * size * 0.2, colour, w);
        c.save();
        c.fillStyle = colour || '#163447';
        c.beginPath(); c.moveTo(x2, y2); c.lineTo(bx - dy * half, by + dx * half); c.lineTo(bx + dy * half, by - dx * half); c.closePath(); c.fill();
        c.restore();
      },
      text: function (text, x, y, colour, size, align, bold) {
        c.save();
        c.font = (bold ? 700 : 500) + ' ' + (size || 14) + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
        c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillStyle = colour || '#163447';
        c.fillText(str(text), x, y);
        c.restore();
      },
      dot: function (x, y, r, colour) {
        c.save();
        c.fillStyle = colour || '#163447';
        c.beginPath(); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2); c.fill();
        c.restore();
      },
      // x right, y down, z towards the viewer. More angle carries the near side to the right.
      project: function (x, y, z) {
        var x1 = x * ca + z * sa, z1 = z * ca - x * sa;
        return [x1, y * ct + z1 * st, z1 * ct - y * st];
      }
    };
  }

  /* ---------- labelled still ----------
     For a device with no canvas. Runs the lesson's own drawing code and keeps the result as SVG, so the still always
     matches the lesson. Covers the path, shape, gradient, clip and text calls. Anything else throws, and the still
     falls back to the description in words. */
  var stillId = 0;
  function svgPen(w, h) {
    var NS = new DOMParser().parseFromString('<svg></svg>', 'text/html').body.firstChild.namespaceURI, TAU = Math.PI * 2, mark = 'lab-still-' + (++stillId) + '-', defCount = 0;
    var KEYS = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'lineDashOffset', 'font', 'textAlign', 'textBaseline', 'globalAlpha'];
    var START = ['#000', '#000', 1, 'butt', 'miter', 10, 0, '10px sans-serif', 'start', 'alphabetic', 1];
    var stack = [], m = [1, 0, 0, 1, 0, 0], dash = [], clip = '', d = [], here = null, first = null;
    function node(tag, attrs, parent) {
      var n = document.createElementNS(NS, tag);
      Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
      if (parent) parent.appendChild(n);
      return n;
    }
    var svg = node('svg', { viewBox: '0 0 ' + w + ' ' + h, 'aria-hidden': 'true' }), defs = node('defs', {}, svg);
    function f(n) { if (!Number.isFinite(n)) throw new Error('A drawing position is not a number'); return Math.round(n * 100) / 100; }
    function at(x, y) { return f(m[0] * x + m[2] * y + m[4]) + ' ' + f(m[1] * x + m[3] * y + m[5]); }
    function scale() { return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1; }
    function times(n) { m = [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; }
    function put(tag, attrs) { return node(tag, attrs, clip ? node('g', { 'clip-path': clip }, svg) : svg); }
    function paint(style) {
      if (!style || !style.stops) return str(style);
      var id = mark + (++defCount), g = node(style.tag, Object.assign({ id: id, gradientUnits: 'userSpaceOnUse', gradientTransform: 'matrix(' + m.join(' ') + ')' }, style.attrs), defs);
      style.stops.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (s) { node('stop', { offset: s[0], 'stop-color': s[1] }, g); });
      return 'url(#' + id + ')';
    }
    function gradient(tag, attrs) { var stops = []; return { tag: tag, attrs: attrs, stops: stops, addColorStop: function (k, colour) { stops.push([k, colour]); } }; }
    function noPath2D(p) { if (p && typeof p === 'object') throw new Error('Path2D cannot be used in a still'); }
    function strokeAttrs() {
      var k = scale(), out = { fill: 'none', stroke: paint(c.strokeStyle), 'stroke-width': f(c.lineWidth * k), 'stroke-linecap': c.lineCap, 'stroke-linejoin': c.lineJoin, 'stroke-miterlimit': c.miterLimit, 'stroke-opacity': c.globalAlpha };
      if (dash.length) { out['stroke-dasharray'] = dash.map(function (n) { return f(n * k); }).join(' '); out['stroke-dashoffset'] = f(c.lineDashOffset * k); }
      return out;
    }
    function textSize() { var t = /([\d.]+)px/.exec(c.font); return t ? Number(t[1]) : 10; }
    function write(text, x, y, max, outline) {
      var size = textSize(), base = { top: 0.8, hanging: 0.8, middle: 0.35, bottom: -0.2, ideographic: -0.2 }[c.textBaseline] || 0;
      var ends = { center: 'middle', right: 'end', end: 'end' }, t = put('text', { transform: 'matrix(' + m.join(' ') + ')', x: f(x), y: f(y + size * base), 'text-anchor': ends[c.textAlign] || 'start' });
      if (max > 0 && c.measureText(text).width > max) { t.setAttribute('textLength', f(max)); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
      // Set as style because shell.css gives the older stills one text size and colour.
      t.style.font = c.font;
      t.style.fill = outline ? 'none' : paint(c.fillStyle);
      if (outline) { t.style.stroke = paint(c.strokeStyle); t.style.strokeWidth = c.lineWidth; t.style.strokeLinejoin = c.lineJoin; }
      t.style.opacity = c.globalAlpha;
      t.textContent = str(text);
    }
    // Draw one shape without touching the path in progress.
    function aside(build, finish) { var keep = [d, here, first]; d = []; here = first = null; build(); finish(); d = keep[0]; here = keep[1]; first = keep[2]; }
    var c = {
      canvas: { width: w, height: h, clientWidth: w, clientHeight: h },
      save: function () { stack.push([KEYS.map(function (k) { return c[k]; }), m, dash, clip]); },
      restore: function () { var s = stack.pop(); if (!s) return; KEYS.forEach(function (k, i) { c[k] = s[0][i]; }); m = s[1]; dash = s[2]; clip = s[3]; },
      translate: function (x, y) { times([1, 0, 0, 1, x, y]); },
      scale: function (x, y) { times([x, 0, 0, y, 0, 0]); },
      rotate: function (a) { times([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); },
      transform: function () { times([].slice.call(arguments)); },
      setTransform: function (a) { m = a && typeof a === 'object' ? [a.a, a.b, a.c, a.d, a.e, a.f] : arguments.length ? [].slice.call(arguments, 0, 6) : [1, 0, 0, 1, 0, 0]; },
      resetTransform: function () { m = [1, 0, 0, 1, 0, 0]; },
      getTransform: function () { return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }; },
      setLineDash: function (list) { dash = [].slice.call(list); },
      getLineDash: function () { return dash.slice(); },
      beginPath: function () { d = []; here = first = null; },
      moveTo: function (x, y) { d.push('M' + at(x, y)); here = first = [x, y]; },
      lineTo: function (x, y) { if (!here) { c.moveTo(x, y); return; } d.push('L' + at(x, y)); here = [x, y]; },
      closePath: function () { if (here) { d.push('Z'); here = first; } },
      quadraticCurveTo: function (a, b, x, y) { if (!here) c.moveTo(a, b); d.push('Q' + at(a, b) + ' ' + at(x, y)); here = [x, y]; },
      bezierCurveTo: function (a, b, e, g, x, y) { if (!here) c.moveTo(a, b); d.push('C' + at(a, b) + ' ' + at(e, g) + ' ' + at(x, y)); here = [x, y]; },
      arc: function (x, y, r, from, to, back) { c.ellipse(x, y, r, r, 0, from, to, back); },
      ellipse: function (x, y, rx, ry, spin, from, to, back) {
        var sweep = to - from, cs = Math.cos(spin), sn = Math.sin(spin);
        if (back) { sweep = sweep <= -TAU ? -TAU : sweep % TAU; if (sweep > 0) sweep -= TAU; } else { sweep = sweep >= TAU ? TAU : sweep % TAU; if (sweep < 0) sweep += TAU; }
        function p(u, v) { return [x + rx * u * cs - ry * v * sn, y + rx * u * sn + ry * v * cs]; }
        var q = p(Math.cos(from), Math.sin(from)), n = Math.ceil(Math.abs(sweep) / (Math.PI / 2) - 1e-9), part = sweep / (n || 1), k = 4 / 3 * Math.tan(part / 4);
        c.lineTo(q[0], q[1]);
        for (var i = 0; i < n; i++) {
          var a = from + part * i, b = a + part, ax = Math.cos(a), ay = Math.sin(a), bx = Math.cos(b), by = Math.sin(b);
          var p1 = p(ax - k * ay, ay + k * ax), p2 = p(bx + k * by, by - k * bx), p3 = p(bx, by);
          c.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
        }
      },
      arcTo: function (x1, y1, x2, y2, r) {
        if (!here) c.moveTo(x1, y1);
        var ax = here[0] - x1, ay = here[1] - y1, bx = x2 - x1, by = y2 - y1, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by), cross = ax * by - ay * bx;
        if (!r || !la || !lb || Math.abs(cross) < 1e-6 * la * lb) { c.lineTo(x1, y1); return; }
        ax /= la; ay /= la; bx /= lb; by /= lb;
        var half = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))) / 2, run = r / Math.tan(half), mid = r / Math.sin(half), ux = ax + bx, uy = ay + by, lu = Math.hypot(ux, uy);
        var ox = x1 + ux / lu * mid, oy = y1 + uy / lu * mid;
        c.arc(ox, oy, r, Math.atan2(y1 + ay * run - oy, x1 + ax * run - ox), Math.atan2(y1 + by * run - oy, x1 + bx * run - ox), cross > 0);
      },
      rect: function (x, y, rw, rh) { c.moveTo(x, y); c.lineTo(x + rw, y); c.lineTo(x + rw, y + rh); c.lineTo(x, y + rh); c.closePath(); },
      roundRect: function (x, y, rw, rh, radii) {
        var r = [].concat(radii === undefined ? 0 : radii).map(function (v) { return typeof v === 'object' ? v.x : v; });
        if (rw < 0) { x += rw; rw = -rw; }
        if (rh < 0) { y += rh; rh = -rh; }
        r = r.length === 1 ? [r[0], r[0], r[0], r[0]] : r.length === 2 ? [r[0], r[1], r[0], r[1]] : r.length === 3 ? [r[0], r[1], r[2], r[1]] : r;
        var fitIn = Math.min(1, rw / (r[0] + r[1] || 1), rh / (r[1] + r[2] || 1), rw / (r[2] + r[3] || 1), rh / (r[3] + r[0] || 1)), q = Math.PI / 2;
        r = r.map(function (v) { return v * fitIn; });
        c.moveTo(x + r[0], y);
        c.arc(x + rw - r[1], y + r[1], r[1], -q, 0); c.arc(x + rw - r[2], y + rh - r[2], r[2], 0, q);
        c.arc(x + r[3], y + rh - r[3], r[3], q, 2 * q); c.arc(x + r[0], y + r[0], r[0], 2 * q, 3 * q);
        c.closePath();
      },
      fill: function (rule) { noPath2D(rule); if (d.length) put('path', { d: d.join(''), fill: paint(c.fillStyle), 'fill-opacity': c.globalAlpha, 'fill-rule': rule || 'nonzero' }); },
      stroke: function (p) { noPath2D(p); if (d.length) put('path', Object.assign({ d: d.join('') }, strokeAttrs())); },
      clip: function (rule) {
        noPath2D(rule);
        var id = mark + (++defCount), box = node('clipPath', clip ? { id: id, 'clip-path': clip } : { id: id }, defs);
        node('path', { d: d.join('') || 'M0 0', 'clip-rule': rule || 'nonzero' }, box);
        clip = 'url(#' + id + ')';
      },
      fillRect: function (x, y, rw, rh) { aside(function () { c.rect(x, y, rw, rh); }, c.fill); },
      strokeRect: function (x, y, rw, rh) { aside(function () { c.rect(x, y, rw, rh); }, c.stroke); },
      clearRect: function () {}, // the still starts empty
      createLinearGradient: function (x1, y1, x2, y2) { return gradient('linearGradient', { x1: x1, y1: y1, x2: x2, y2: y2 }); },
      createRadialGradient: function (x1, y1, r1, x2, y2, r2) { return gradient('radialGradient', { fx: x1, fy: y1, fr: r1, cx: x2, cy: y2, r: r2 }); },
      fillText: function (t, x, y, max) { write(t, x, y, max, false); },
      strokeText: function (t, x, y, max) { write(t, x, y, max, true); },
      measureText: function (t) { // no canvas to measure with, so a close estimate
        var size = textSize(), width = str(t).length * size * (/bold|[6-9]00/.test(c.font) ? 0.57 : 0.53);
        return { width: width, actualBoundingBoxAscent: size * 0.75, actualBoundingBoxDescent: size * 0.2, fontBoundingBoxAscent: size * 0.95, fontBoundingBoxDescent: size * 0.25 };
      }
    };
    KEYS.forEach(function (k, i) { c[k] = START[i]; });
    return { pen: c, svg: svg };
  }

  /* ---------- Studio rig ----------
     A lesson asks for one with rig.studio = { make: 'createCage', cutaway: true, idle: fn }. cutaway is its starting value,
     and leaving it out leaves out the button. idle(s) lists view buttons with nothing to do in that state.
     make names the builder on window:
       make(host, lessonId) -> { update(s, d, view, dt), reset(), dispose() }
       view = { style: 1|2|3, labels, exploded, cutaway, reduced }, dt in seconds.
     A rig may add tap(x, y, w, h, s, d) -> a lesson patch, or nothing if the tap missed. x and y are CSS pixels from the top
     left of its host, w and h are the host's size. A rig with tap owns every tap while it is on show, because the lesson's
     own view.tap measures the drawn view. A rig without one leaves taps to view.tap. Drags turn the rig's camera.
     A rig may also offer a drag of its own by sending a cancelable 'studio-rig-action' event from its host with
     { action, stage: 'start'|'move'|'end'|'tap', value }, as rigs/coil.js does. The lesson takes one with
     actions: { name: fn(value, s, d) -> a lesson patch }. Any other drag stays with the camera.
     hint: words for the live rig, where they differ from the drawn view's own hint.
     The builder keeps no loop of its own, so one frame loop here drives it, playing or paused, only while the 3D part
     is on show. The lesson's own Canvas drawing stays underneath and takes over if WebGL cannot start or stops. */
  function hasWebGL() {
    try {
      var gl = document.createElement('canvas').getContext('webgl2'), spare = gl && gl.getExtension('WEBGL_lose_context');
      if (spare) spare.loseContext();
      return !!gl;
    } catch (e) { return false; }
  }
  function themeStyle() {
    var n = Number(document.documentElement.dataset.style);
    return n === 1 || n === 2 ? n : 3;
  }
  function studioRig(ctx, lab, stage) {
    var store = ctx.store, option = lab.spec.rig.studio, host = null, machine = null, port = null, status = 'waiting';
    var frame = 0, last = 0, drawn = false, disposed = false, answers = store.get().answers, api = { onStatus: null };

    function show(next) { // waiting, live, lost or off
      if (status === next) return;
      status = next;
      stage.classList.toggle('lab-live', next === 'live');
      if (host) host.hidden = next !== 'live';
      if (next !== 'live' && port) port.request();
      if (api.onStatus) api.onStatus();
    }
    // Close the rig and give its WebGL context back at once, not whenever the browser gets round to it.
    function close() {
      var old = machine, box = host;
      machine = host = null;
      if (!box) return;
      box.removeEventListener('webglcontextlost', lost, true);
      box.removeEventListener('webglcontextrestored', restored, true);
      box.removeEventListener('studio-rig-action', act);
      var canvases = Array.from(box.querySelectorAll('canvas'));
      try { if (old) old.dispose(); } catch (e) { root.console.warn('ECD.lab ' + lab.id + ': the 3D rig did not close cleanly.', e); }
      canvases.forEach(function (c) {
        try { var gl = c.getContext('webgl2'), spare = gl && gl.getExtension('WEBGL_lose_context'); if (spare) spare.loseContext(); } catch (e) { /* already gone */ }
      });
      box.remove();
    }
    function drop(error) {
      if (error) root.console.warn('ECD.lab ' + lab.id + ': the 3D rig stopped. Showing the drawn view.', error);
      close();
      show('off');
    }
    function lost() { if (machine) show('lost'); }
    function restored() { if (machine) { show('live'); wake(); } }
    // Taking the start tells the rig to hold its camera still for that drag.
    function act(e) {
      var a = e.detail, f = a && option.actions && has(option.actions, a.action) && option.actions[a.action];
      if (!f) return;
      e.preventDefault();
      var s = store.get(), coarse = s.stepMode || isPhone(), value = a.value;
      if (a.stage === 'start') { if (s.playing) store.set({ playing: false }); return; } // held still while the finger is down
      if (a.stage === 'end') return; // the last move has already set it
      // The last whole step, not a wrap back to 0°, at the far end of a wave.
      if (coarse && a.action === 'phase') value = Math.min(value, 360 - lab.step);
      var patch = cleanPatch(lab, s, f(value, s, lab.derive(s)), coarse);
      // Several small moves can land on the same step. Only a real change is stored.
      if (Object.keys(patch).some(function (k) { return patch[k] !== s[k]; })) store.set(patch);
    }
    function open() {
      if (!root.THREE || typeof root[option.make] !== 'function' || !hasWebGL()) { drop(); return; }
      host = ECD.h('div', { class: 'lab-rig' });
      stage.append(host);
      host.addEventListener('webglcontextlost', lost, true);
      host.addEventListener('webglcontextrestored', restored, true);
      host.addEventListener('studio-rig-action', act);
      stage.classList.add('lab-live'); // the rig measures its host as it is built
      try { machine = root[option.make](host, lab.id); } catch (e) { drop(e); return; }
      if (!machine) { drop(); return; }
      show('live');
    }
    function viewOf(s) {
      return {
        style: themeStyle(), labels: s[VIEW_KEYS.labels] !== false, exploded: s[VIEW_KEYS.exploded] === true,
        cutaway: s[VIEW_KEYS.cutaway] === true, reduced: !!s.stepMode || ctx.osReduced()
      };
    }
    function draw() {
      var s = store.get(), now = root.performance.now(), dt = last ? Math.max(0, Math.min(0.05, (now - last) / 1000)) : 0;
      last = now;
      try { machine.update(s, lab.derive(s), viewOf(s), dt); } catch (e) { drop(e); }
    }
    function wanted() { return !disposed && status !== 'off' && status !== 'lost' && store.get().part === 'rig' && !document.hidden && !!port && port.visible(); }
    function tick() {
      frame = 0;
      if (!wanted()) { last = 0; return; }
      if (!machine) open();
      if (machine) {
        if (drawn) drawn = false; else draw(); // the lesson clock has already drawn this frame
      }
      if (wanted()) frame = root.requestAnimationFrame(tick);
    }
    function wake() { if (!frame && wanted()) { last = 0; drawn = false; frame = root.requestAnimationFrame(tick); } }
    var off = store.subscribe(function (s, inFrame) {
      // Only Reset all swaps the answers for an empty set, so the camera goes home with everything else.
      var cleared = s.answers !== answers && s.answers && !Object.keys(s.answers).length;
      answers = s.answers;
      if (cleared) api.reset();
      // Draw within the clock tick, so the rig and the live readout reach the screen together.
      if (inFrame === true && status === 'live' && frame && wanted()) { draw(); drawn = true; } else drawn = false;
      wake();
    });
    root.addEventListener('studio-style', wake); // a new style shows on the next frame, because every frame reads it

    api.live = function () { return status === 'live'; };
    api.status = function () { return status; };
    // Waiting counts as live, so the words do not change as the rig opens.
    api.hint = function (words) { return option.hint && (status === 'waiting' || status === 'live') ? option.hint : words; };
    api.attach = function (viewport) { port = viewport; wake(); };
    api.wake = wake;
    api.reset = function () {
      if (!machine) return;
      try { machine.reset(); } catch (e) { drop(e); }
    };
    // Offers a tap to the rig. True means the rig owns it, even when it missed every part.
    api.tap = function (e) {
      if (status !== 'live' || !machine || typeof machine.tap !== 'function') return false;
      var r = host.getBoundingClientRect(), s = store.get(), patch = null; // the host, not the stage, which has a border
      try { patch = machine.tap(e.clientX - r.left, e.clientY - r.top, r.width, r.height, s, lab.derive(s)); } catch (error) { drop(error); return true; }
      change(lab, store, patch, s.stepMode || isPhone());
      return true;
    };
    api.dispose = function () {
      if (disposed) return;
      disposed = true;
      off();
      root.removeEventListener('studio-style', wake);
      if (frame) root.cancelAnimationFrame(frame);
      frame = 0;
      api.onStatus = null;
      close();
      stage.classList.remove('lab-live');
    };
    return api;
  }

  // Labels, Explode and Cutaway. Without the 3D rig they turn off but keep their place, so nothing on the page moves.
  function viewButtons(store, option, studio) {
    var names = [['labels', 'Labels'], ['exploded', 'Explode']].concat(option.cutaway === undefined ? [] : [['cutaway', 'Cutaway']]);
    var id = 'lab-view-' + (++uid), title = ECD.ui.room(ECD.h('span', { id: id }));
    title.fit(['3D view', '3D is off']);
    var buttons = names.map(function (n) {
      return ECD.button(n[1], function () { var p = {}; p[VIEW_KEYS[n[0]]] = !store.get()[VIEW_KEYS[n[0]]]; store.set(p); }, { 'aria-pressed': 'false', 'data-view': n[0] });
    });
    return {
      el: ECD.h('div', { class: 'lab-pick wide lab-view' }, title.el, ECD.h('div', { class: 'lab-options', role: 'group', 'aria-labelledby': id }, buttons)),
      sync: function (s) {
        var down = studio.status() === 'off' || studio.status() === 'lost', idle = option.idle ? option.idle(s) : [];
        title.text(down ? '3D is off' : '3D view');
        buttons.forEach(function (b, i) { b.disabled = down || idle.indexOf(names[i][0]) >= 0; ECD.ui.setAttr(b, 'aria-pressed', String(s[VIEW_KEYS[names[i][0]]] === true)); });
      }
    };
  }

  /* ---------- the picture ---------- */
  function hands(el, lab, view, store, studio) {
    var turns = lab.kind(view) === 'rig' && !view.drag, slides = turns || !!view.drag, SIZE = 45, press = null;
    if (!slides && !view.tap) return function () {};
    if (slides) el.classList.add('can-drag'); else el.classList.add('lab-tap');
    function place(e) {
      var r = el.getBoundingClientRect();
      return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))];
    }
    function send(fn, e) { var p = place(e), s = store.get(); change(lab, store, fn(p[0], p[1], s, lab.derive(s)), s.stepMode || isPhone()); }
    // The Studio rig turns its own camera, so its drags are left alone. A tap goes to the rig first, then to the lesson.
    function free() { return !!studio && studio.live(); }
    function down(e) {
      if (free() && !e.isPrimary) { press = null; return; } // a second finger is a zoom, not a tap
      if (!e.isPrimary || e.button) return;
      press = { x: e.clientX, y: e.clientY, last: e.clientX, spare: 0, far: 0, sliding: false };
      if (!free()) el.setPointerCapture(e.pointerId);
    }
    function move(e) {
      if (!press || !e.isPrimary) return;
      press.far = Math.max(press.far, Math.hypot(e.clientX - press.x, e.clientY - press.y));
      if (free()) return;
      if (!slides || (!press.sliding && Math.abs(e.clientX - press.x) < 6)) return;
      press.sliding = true;
      var pixels = e.clientX - press.last, s = store.get();
      press.last = e.clientX;
      if (view.drag) { send(view.drag, e); return; }
      if (!s.stepMode && !isPhone()) { if (pixels) store.set({ angle: wrap(s.angle + pixels * 0.5) }); return; }
      press.spare += pixels;
      while (Math.abs(press.spare) >= SIZE) { // phones and Step mode turn in whole steps
        var way = Math.sign(press.spare);
        press.spare -= way * SIZE;
        store.set({ angle: nextStep(store.get().angle, TURN, way) });
      }
    }
    function up(e) {
      var tapped = press && e.isPrimary && !press.sliding && press.far < 8;
      press = null;
      if (!tapped || (studio && studio.tap(e))) return;
      if (view.tap) send(view.tap, e);
    }
    function cancel() { press = null; } // the page took the touch for scrolling
    var on = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel };
    Object.keys(on).forEach(function (k) { el.addEventListener(k, on[k]); });
    return function () {
      Object.keys(on).forEach(function (k) { el.removeEventListener(k, on[k]); });
      el.classList.remove('can-drag', 'lab-tap');
    };
  }

  function engine(el, config) {
    var store = config.store, lab = config.preset.lab, view = lab.spec[config.preset.kind], rig = config.preset.kind === 'rig', studio = config.preset.studio;
    function covered() { return !!studio && studio.live(); }
    function paint(c, w, h) {
      var s = store.get();
      c.save();
      try { view.draw(c, w, h, s, lab.derive(s), tools(c, rig ? s.angle : 0)); } finally { c.restore(); }
    }
    function still(box) {
      var w = box.clientWidth, h = box.clientHeight, s = store.get();
      if (!w || !h || covered()) return;
      try {
        var made = svgPen(w, h);
        paint(made.pen, w, h);
        box.replaceChildren(made.svg);
      } catch (e) {
        root.console.error('ECD.lab ' + lab.id + ': the still is shown in words only.', e);
        box.replaceChildren(ECD.h('div', { class: 'lab-words' }, ECD.h('p', { text: str(view.lead) }), ECD.h('p', { text: str(view.describe(s, lab.derive(s))) })));
      }
    }
    var port = ECD.viz.viewport(el, { draw: function (c, w, h) { if (w >= 40 && h >= 40 && !covered()) paint(c, w, h); }, still: still });
    var letGo = hands(el, lab, view, store, studio), off = store.subscribe(function (s, inFrame) { if (!covered()) port.request(s, inFrame); });
    // The drawn view repaints for a new style. Hidden under a live rig, it waits until it is needed.
    function restyle() { if (!covered()) port.request(); }
    root.addEventListener('studio-style', restyle);
    if (studio) studio.attach(port);
    return { viewport: port, dispose: function () { if (studio) studio.dispose(); root.removeEventListener('studio-style', restyle); off(); letGo(); port.dispose(); } };
  }

  /* ---------- picture, readout and controls for one part ---------- */
  ECD.buildLab = function (ctx, config) {
    var h = ECD.h, ui = ECD.ui, store = ctx.store, player = ctx.player, lab = config.lab, kind = config.kind, view = lab.spec[kind], rig = kind === 'rig', cleanup = [];
    ECD.viz.register('lab', engine);
    var stage = h('div', { class: 'stage induction lab-stage', role: 'img' }), studio = rig && view.studio ? studioRig(ctx, lab, stage) : null;
    ECD.viz.preset(lab.id + '-' + kind, { lab: lab, kind: kind, studio: studio });
    var visual = ECD.viz.mount(stage, { engine: 'lab', preset: lab.id + '-' + kind, store: store }), fallback = visual.viewport.fallback;
    cleanup.push(visual.dispose);

    var read = ui.readoutList(6), hint = h('p', { class: 'hint' }), looks = studio && viewButtons(store, view.studio, studio);
    var made = controlsFor(lab, kind).map(function (c) { return control(lab, store, c); });
    function els(button) { return made.filter(function (m) { return !!m.button === button; }).map(function (m) { return m.el; }); }
    var settings = els(false), actions = els(true);

    var step = ECD.button('Step on', function () { player.step(1); }, { 'data-act': 'step' });
    var back = ECD.button('Step back', function () { player.step(-1); }, { 'data-act': 'back' });
    var play = ECD.button('Play', function () {
      if (player.active()) { store.set({ playing: false }); return; }
      player.start();
      bar.reveal();
    }, { class: 'main' });
    var replay = ECD.button('Replay', function () { player.replay(); bar.reveal(); }, { 'aria-label': 'Replay: play again from the start' });
    var turn = rig && ECD.button('Turn view 30°', function () { store.set({ angle: nextStep(store.get().angle, TURN, 1) }); }, { 'data-act': 'turn' });
    var mode = ECD.button('Step mode', ctx.toggleStep, { 'data-act': 'mode' });
    var reset = ECD.button('Reset view', function () { ctx.resetView(); if (studio) studio.reset(); }, { 'data-act': 'reset' });

    var figure = h('figure', { class: 'picture' }, stage);
    var buttons = h('div', { class: 'buttons', role: 'group', 'aria-label': 'Picture controls' }, turn, step, back, mode, reset);
    var el = h('section', { class: 'visual lab', 'aria-label': rig ? '3D view' : '2D view' }, figure,
      h('div', { class: 'panel' }, read.el, settings.length && h('div', { class: 'lab-controls' }, settings), actions.length && h('div', { class: 'lab-actions' }, actions), looks && looks.el, hint));
    var bar = ui.playbackBar(stage, back, play, replay), stacked = root.matchMedia('(max-width: 960px)');
    // Side by side, every picture button sits in one row under the picture. Stacked, only Play and Replay stay there
    // and the rest close the panel. The buttons really move, so the Tab order matches the screen.
    function place() {
      var focused = document.activeElement;
      if (stacked.matches) hint.before(buttons); else stage.after(buttons);
      if (buttons.contains(focused)) focused.focus({ preventScroll: true });
    }
    place();
    stacked.addEventListener('change', place);
    cleanup.push(bar.dispose, function () { stacked.removeEventListener('change', place); });
    var words = fallback && ui.room(h('p', { class: 'caption' }));
    figure.append(h('figcaption', {}, view.lead && h('p', { class: 'caption lab-lead', text: str(view.lead) }), view.caption && h('p', { class: 'caption', text: str(view.caption) }), words && words.el,
      fallback && h('p', { class: 'hint', text: 'This device cannot draw the moving view, so a labelled still is shown. The controls and readout work the same.' })));

    function readings(s, d) { return (view.read(s, d) || []).map(function (r) { return [str(r[0]), str(r[1])]; }); }
    // One whole cycle in thirds of a degree, then the last moment before it starts again.
    // Some words appear only at an exact angle. The points between give the longest decimals.
    var makeRoom = ui.onSetting(kind, Object.keys(lab.spec.state || {}), function (s) {
      var reads = [], says = [];
      for (var i = 0; i <= 1080; i++) {
        var at = Object.assign({}, s, { phase: i < 1080 ? i / 3 : 359.99 }), d = lab.spec.model(at);
        reads.push(readings(at, d));
        if (words) says.push(str(view.describe(at, d)));
      }
      read.fit(reads);
      if (words) words.fit(says);
    });

    function sync(s) {
      makeRoom(s);
      var d = lab.derive(s), about = str(view.describe(s, d));
      read.sync(readings(s, d));
      made.forEach(function (m) { m.sync(s); });
      if (looks) looks.sync(s);
      setText(play, player.active() ? 'Pause' : 'Play');
      play.disabled = replay.disabled = s.stepMode;
      ui.setAttr(mode, 'aria-pressed', String(s.stepMode));
      mode.disabled = ctx.osReduced();
      setText(hint, s.stepMode ? (ctx.osReduced() ? 'Your device asks for less motion, so Step mode stays on.' : 'Step mode is on.') + ' Use Step on and Step back.' : str(studio ? studio.hint(view.hint) : view.hint));
      if (words) words.text(about);
      ui.setAttr(stage, 'aria-label', (fallback ? 'Labelled still. ' : '') + (view.lead ? sentence(str(view.lead)) + ' ' : '') + about);
    }
    function refresh() { player.wake(); sync(store.get()); if (studio) studio.wake(); }
    visual.viewport.onVisible = refresh;
    if (studio) studio.onStatus = function () { sync(store.get()); };
    document.addEventListener('visibilitychange', refresh);
    cleanup.push(store.subscribe(sync), function () { document.removeEventListener('visibilitychange', refresh); });
    sync(store.get());
    var disposed = false;
    // resetCamera sends a Studio rig's camera home. The Whiteboard bridge can call it after it applies a preset.
    return { el: el, viewport: visual.viewport, resetCamera: function () { if (studio) studio.reset(); }, dispose: function () {
      if (disposed) return;
      disposed = true;
      cleanup.forEach(function (f) { f(); });
    } };
  };

  /* ---------- one declaration in, one lesson out ---------- */
  ECD.lab = function (spec) {
    validate(spec);
    var id = spec.id, code = 'LESSON-' + id.toUpperCase(), speed = spec.speed || 60, size = spec.step || 15;
    var ready = ECD.course && ECD.course.ready[id], calc = spec.calc, lastState = null, lastData = null;
    var lab = {
      id: id, spec: spec, step: size, state: Object.assign({}, spec.state), controls: spec.controls || [], ranges: {},
      kind: function (view) { return view === spec.rig ? 'rig' : 'teach'; },
      // Both pictures, the readout and Calc ask for the same state, so work it out once.
      derive: function (s) { if (s !== lastState) { lastData = spec.model(s); lastState = s; } return lastData; }
    };
    lab.controls.forEach(function (c) { if (!c.action && !c.options) lab.ranges[c.key] = c; });

    ECD.sliders = ECD.sliders || {};
    var names = controlsFor(lab, 'calc').map(function (c, i) {
      var name = 'lab:' + id + ':' + i;
      ECD.sliders[name] = function (store) { return control(lab, store, c); };
      return name;
    });

    var looks = {};
    if (spec.rig.studio) {
      looks[VIEW_KEYS.labels] = true;
      looks[VIEW_KEYS.exploded] = false;
      if (spec.rig.studio.cutaway !== undefined) looks[VIEW_KEYS.cutaway] = spec.rig.studio.cutaway === true;
    }
    ECD.lessons = ECD.lessons || {};
    ECD.lessons[id] = {
      id: id, code: code, title: ready ? ready.title : code, labSpec: spec,
      outcome: spec.outcome, term: spec.term, topic: spec.topic,
      buildView: 'buildLab',
      state: Object.assign({}, spec.state, looks, { phase: 0, angle: 0 }),
      resets: Object.keys(spec.state || {}).concat(Object.keys(looks), 'phase', 'angle'),
      motion: {
        moving: function (s) { return s.playing; },
        tick: function (s, dt) { return { phase: wrap(s.phase + speed * dt) }; },
        start: function () { return { playing: true }; },
        step: function (s, way) { return { playing: false, phase: nextStep(s.phase, size, way) }; },
        replay: function () { return { phase: 0, playing: true }; }
      },
      teach: {
        lab: lab, kind: 'teach', mapping: spec.mapping,
        notes: spec.notes.map(function (n) { return { title: str(n.title), body: [].concat(n.body).map(str) }; })
      },
      rig: { lab: lab, kind: 'rig', title: spec.rig.title },
      calc: {
        title: calc.title, intro: calc.intro, basis: calc.basis,
        steps: calc.steps.map(function (s) { return { title: str(s.title), math: str(s.math), say: str(s.say), answer: s.answer }; }),
        live: {
          sliders: names, hint: 'Change a setting to recalculate the result.',
          sum: function (s) { return str(calc.sum(s, lab.derive(s))); },
          status: function (s) { return calc.status ? str(calc.status(s, lab.derive(s))) : ''; }
        }
      },
      check: { intro: 'Three quick questions. This is practice, not a formal assessment.', items: spec.check.map(checkItem) }
    };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
