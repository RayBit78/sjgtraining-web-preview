/* ENG-EMT-001 · studio/calculator.js · the student calculator
   Load after shell/app.js, vendor/complex.min.js, calculator-math.js and calculator-guides.js. calculator.css holds the layout.
   SJGMath does every calculation and SJGGuides holds the guided tools. This file is only the interface.

   Study and Exam are two separate sessions. Changing mode builds the dock again, so in Exam the guided tools, the Study history,
   the Study ANS and the text typed in Study are not on the page at all. Nothing is stored or sent: a reload or Reset all clears both.
   Results are kept as numbers {re, im}. The text on screen is never read back, so REC, POL and ENG cannot change a value.

   The dock is a dialog directly under #app, opened with show(), so the lesson stays in use. studio/integration.js already keeps
   Space and the arrow keys in such a dialog away from the whiteboard. */
(function (root) {
  'use strict';
  var doc = document, page = doc.documentElement;
  if (page.dataset.receiver) return; // the second view shows only the model
  var app = doc.getElementById('app'), top = app && app.querySelector('header.top');
  if (!top || typeof root.HTMLDialogElement !== 'function') return;

  var TAPE = 12, LONGEST = 240; // history entries, and characters in one expression
  var GROUPS = { ac: 'AC', power: 'Power', three: '3-phase', motors: 'Motors' }; // short tab names. The full title is above the form
  // Beside the lesson when both fit, and on a phone on its side. Otherwise a sheet under it. calculator.css uses the same answer.
  var beside = root.matchMedia('(min-width: 1100px) and (min-height: 481px), (min-width: 601px) and (max-height: 480px)');

  /* ---------- DOM: nodes and textContent only ---------- */
  function el(tag, attrs) {
    var node = doc.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === undefined || v === null || v === false) return;
      if (k === 'text') node.textContent = v;
      else if (k === 'click') node.addEventListener('click', v);
      else node.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c) node.append(c); });
    return node;
  }
  function svg(d) {
    var NS = 'http://www.w3.org/2000/svg', box = doc.createElementNS(NS, 'svg'), part = doc.createElementNS(NS, d.charAt(0) === '#' ? 'use' : 'path');
    box.setAttribute('class', 'ico'); box.setAttribute('viewBox', '0 0 24 24'); box.setAttribute('aria-hidden', 'true');
    part.setAttribute(d.charAt(0) === '#' ? 'href' : 'd', d);
    box.append(part);
    return box;
  }

  /* ---------- the two sessions ---------- */
  function session() {
    return { expr: '', ans: { re: 0, im: 0 }, value: null, last: '', done: false, angle: 'DEG', form: 'rec', eng: false, tape: [], view: 'keys', tool: {}, entries: {}, results: {} };
  }
  var sessions, mode, s, folded = false;
  function clear() { sessions = { study: session(), exam: session() }; mode = 'study'; s = sessions.study; }
  clear();

  function raw(z) { return { re: Number(z.re), im: Number(z.im) }; }
  function show(z, form) {
    if (!root.SJGMath) return '';
    return root.SJGMath.format(z, { angle: s.angle, form: form || s.form, eng: s.eng });
  }
  function why(error, instead) { return error && error.message ? error.message : instead; }

  /* ---------- keys: name, face, what it types, spoken name ---------- */
  var FUNCTIONS = [
    ['sin', 'sin', 'sin(', 'sine'], ['cos', 'cos', 'cos(', 'cosine'], ['tan', 'tan', 'tan(', 'tangent'],
    ['pi', 'π', 'π', 'pi'], ['sqrt', '√', '√(', 'square root'], ['square', 'x²', '^2', 'squared'],
    ['asin', 'sin⁻¹', 'asin(', 'inverse sine'], ['acos', 'cos⁻¹', 'acos(', 'inverse cosine'], ['atan', 'tan⁻¹', 'atan(', 'inverse tangent'],
    ['reciprocal', '1/x', '^(-1)', 'reciprocal'], ['power', 'xʸ', '^', 'to the power of'], ['abs', '|x|', 'ABS(', 'size, or magnitude'],
    ['j', 'j', 'j', 'j, imaginary part'], ['angle', '∠', '∠', 'at angle'], ['open', '(', '(', 'open bracket'], ['close', ')', ')', 'close bracket'],
    ['left', '◀', '', 'move left'], ['right', '▶', '', 'move right']
  ];
  var PREFIXES = [['micro', 'µ', -6, 'micro, times 10 to the minus 6'], ['milli', 'm', -3, 'milli, times 10 to the minus 3'], ['kilo', 'k', 3, 'kilo, times 10 to the 3'], ['mega', 'M', 6, 'mega, times 10 to the 6']];
  var NUMBERS = [
    ['7', '7', '7'], ['8', '8', '8'], ['9', '9', '9'], ['del', 'DEL', '', 'delete'], ['ac', 'AC', '', 'clear the entry'],
    ['4', '4', '4'], ['5', '5', '5'], ['6', '6', '6'], ['multiply', '×', '×', 'times'], ['divide', '÷', '÷', 'divided by'],
    ['1', '1', '1'], ['2', '2', '2'], ['3', '3', '3'], ['plus', '+', '+', 'plus'], ['minus', '−', '-', 'minus'],
    ['0', '0', '0'], ['dot', '.', '.', 'decimal point'], ['exp', 'EXP', 'E', 'times 10 to the power of'], ['ans', 'ANS', 'ANS', 'last answer'], ['equals', '=', '', 'equals']
  ];
  var CARRY = /^(\^|[+\-×÷*/])/; // straight after an answer, these carry on from ANS. Anything else starts again
  var PHASOR = /(?:(?:ABS|√|sqrt|a?(?:sin|cos|tan))?\([^()]*\)|[\d.]+(?:E[+-]?\d+)?π?|ANS|π)\s*∠\s*[+-]?(?:\([^()]*\)|[\d.]+(?:E[+-]?\d+)?π?|ANS|π)°?$/i; // a whole phasor just before the cursor
  var WHOLE = /(?:×10\^\(-?\d+\)|\^\(-1\)|\^2|a(?:sin|cos|tan)\(|(?:sin|cos|tan|ABS|√|sqrt)\(?|ANS|(?:E-6|E-3|E3|E6))$/i; // DEL takes these in one press

  /* ---------- the dock ---------- */
  var dock = el('dialog', { id: 'student-calculator', 'aria-labelledby': 'sc-title' });
  var opener = el('button', { type: 'button', id: 'student-calculator-open', 'class': 'tool', title: 'Calculator', 'aria-label': 'Calculator', 'aria-expanded': 'false', 'aria-controls': 'student-calculator', click: function (e) { if (dock.open) close(!e.detail); else open(); } },
    svg('#i-calc'), el('span', { text: 'Calculator' }));
  var input, output, other, past, message, body, lamps;

  function say(text, bad) { message.textContent = text || ''; message.classList.toggle('sc-bad', !!bad); input.setAttribute('aria-invalid', String(!!bad)); }
  function paint() {
    output.textContent = s.value ? show(s.value) : '0';
    other.textContent = s.value && s.value.im ? (s.form === 'rec' ? show(s.value, 'pol') : show(s.value, 'rec')) : '';
    past.textContent = s.last;
    lamps.textContent = [s.angle, s.form.toUpperCase(), s.eng ? 'ENG' : ''].filter(Boolean).join('  ·  ');
    dock.querySelectorAll('[data-sc-switch]').forEach(function (b) {
      var name = b.dataset.scKey, on = name === 'eng' ? s.eng : name === s.angle.toLowerCase() || name === s.form;
      b.setAttribute('aria-pressed', String(on));
    });
  }

  /* ---------- typing ---------- */
  // Straight after = the whole expression is selected, so the next digit replaces it.
  function answered() { return s.done && input.selectionStart === 0 && input.selectionEnd === input.value.length; }
  function write(text, at) {
    input.value = s.expr = text; s.done = false;
    input.setSelectionRange(at, at);
    input.scrollLeft = at >= text.length ? input.scrollWidth : input.scrollLeft;
  }
  function insert(text) {
    var from = input.selectionStart, to = input.selectionEnd, was = input.value, before = was.slice(0, from), phasor;
    if (answered() && CARRY.test(text)) text = 'ANS' + text;
    phasor = text.charAt(0) === '^' && PHASOR.exec(before);
    if (phasor) before = before.slice(0, phasor.index) + '(' + phasor[0] + ')'; // the power is of the whole phasor, not of its angle
    fit(before + text, was.slice(to));
  }
  function fit(before, after) {
    if (before.length + after.length > LONGEST) { say('That expression is too long.', true); return; }
    write(before + after, before.length);
    say('');
  }
  // A prefix goes straight into the number as an exponent, so 1÷5µ divides by all of 5 µ.
  function prefix(power) {
    if (answered()) { insert('×10^(' + power + ')'); return; }
    var at = input.selectionStart, before = input.value.slice(0, at), after = input.value.slice(input.selectionEnd), m, sum;
    if (PHASOR.test(before)) before += '×10^(' + power + ')'; // scales the phasor and leaves its angle alone
    else if ((m = /(\d\.?|\.\d+)E([+-]?\d+)$/i.exec(before))) { // the number has an exponent already, so add to it
      sum = Number(m[2]) + power;
      before = before.slice(0, m.index) + m[1] + (sum ? 'E' + sum : '');
    } else if (/(?:\d\.?|\.\d+)$/.test(before) && !/\^[+-]?[\d.]+$/.test(before)) before += 'E' + power;
    else if (/(?:[\d.)πj]|ANS)$/i.test(before)) before += '×10^(' + power + ')';
    else { say('Enter a number first, then its prefix.', true); return; }
    fit(before, after);
  }
  function erase() {
    var from = input.selectionStart, to = input.selectionEnd, text = input.value, m;
    if (from === to) { m = WHOLE.exec(text.slice(0, from)); from = Math.max(0, m ? m.index : from - 1); }
    write(text.slice(0, from) + text.slice(to), from);
    say('');
  }
  function move(by) {
    var at = Math.min(input.value.length, Math.max(0, (by < 0 ? input.selectionStart : input.selectionEnd) + (input.selectionStart === input.selectionEnd ? by : 0)));
    input.setSelectionRange(at, at);
  }
  // On a very short screen the whole dock scrolls. Bring the display back when there is something new to read on it.
  function reveal() { if (output.getBoundingClientRect().top < dock.querySelector('.sc-top').getBoundingClientRect().bottom) dock.scrollTop = 0; }
  function remember(entry) { s.tape.unshift(entry); s.tape.length = Math.min(s.tape.length, TAPE); }
  function equals() {
    var text = input.value.trim(), missing, used = s.ans, value;
    reveal();
    if (!text) { say('Enter a calculation first.', true); return; }
    if (!root.SJGMath) { say('The calculator maths file is missing. Copy the whole course folder again.', true); return; }
    missing = text.split('(').length - text.split(')').length;
    if (missing > 0) text += ')'.repeat(missing); // the closed brackets show in the expression
    try { value = raw(root.SJGMath.evaluate(text, { angle: s.angle, ans: used })); } catch (error) { say(why(error, 'Check the expression.'), true); return; }
    if (!Number.isFinite(value.re) || !Number.isFinite(value.im)) { say('That answer is outside the range of the calculator.', true); return; }
    s.value = s.ans = value;
    s.last = text + ' =';
    write(text, text.length);
    input.select(); s.done = true;
    remember({ expr: text, value: value, ans: used, angle: s.angle });
    say('');
    paint();
  }
  function press(name) {
    var key = FUNCTIONS.concat(NUMBERS).find(function (k) { return k[0] === name; }), pre = PREFIXES.find(function (k) { return k[0] === name; });
    if (name === 'deg' || name === 'rad') s.angle = name.toUpperCase();
    else if (name === 'rec' || name === 'pol') s.form = name;
    else if (name === 'eng') s.eng = !s.eng;
    else if (name === 'equals') { equals(); return; }
    else if (name === 'del') { erase(); return; }
    else if (name === 'ac') { s.value = null; s.last = ''; write('', 0); say(''); }
    else if (name === 'left' || name === 'right') { move(name === 'left' ? -1 : 1); return; }
    else if (pre) { prefix(pre[2]); return; }
    else { insert(key[2]); return; }
    paint();
  }

  /* ---------- the keypad ---------- */
  function key(name, face, spoken, kind, isSwitch) {
    return el('button', { type: 'button', 'class': 'sc-key sc-' + kind, 'data-sc-key': name, 'data-sc-switch': isSwitch, 'aria-pressed': isSwitch && 'false', 'aria-label': spoken || null, title: spoken || null, text: face });
  }
  function keypad() {
    function kind(name) { return /^\d$|^dot$/.test(name) ? 'num' : /^(del|ac)$/.test(name) ? 'clear' : name === 'equals' ? 'equals' : /^(plus|minus|multiply|divide)$/.test(name) ? 'op' : 'fn'; }
    var switches = el('div', { 'class': 'sc-switches' },
      el('div', { 'class': 'sc-seg', role: 'group', 'aria-label': 'Angle unit' }, key('deg', 'DEG', 'degrees', 'switch', true), key('rad', 'RAD', 'radians', 'switch', true)),
      el('div', { 'class': 'sc-seg', role: 'group', 'aria-label': 'Answer form' }, key('rec', 'Rec', 'rectangular form, R plus jX', 'switch', true), key('pol', 'Pol', 'polar form, size at angle', 'switch', true)),
      el('div', { 'class': 'sc-seg' }, key('eng', 'ENG', 'engineering prefixes in the answer', 'switch', true)));
    var functions = el('div', { 'class': 'sc-functions' },
      el('div', { 'class': 'sc-grid sc-six', role: 'group', 'aria-label': 'Functions' }, FUNCTIONS.map(function (k) { return key(k[0], k[1], k[3], /^(j|angle)$/.test(k[0]) ? 'phasor' : 'fn'); })),
      el('div', { 'class': 'sc-grid sc-four', role: 'group', 'aria-label': 'Prefixes' }, PREFIXES.map(function (k) { return key(k[0], k[1], k[3], 'prefix'); })));
    var numbers = el('div', { 'class': 'sc-grid sc-five sc-numbers', role: 'group', 'aria-label': 'Numbers' }, NUMBERS.map(function (k) { return key(k[0], k[1], k[3], kind(k[0])); }));
    var pad = el('div', { 'class': 'sc-pad' }, switches, beside.matches ? [functions, numbers] : [numbers, functions]); // a short sheet shows the numbers first
    pad.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); }); // the cursor stays in the expression
    pad.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sc-key]');
      if (!b) return;
      press(b.dataset.scKey);
      if (e.detail) input.focus({ preventScroll: true }); // with the keyboard, focus stays on the key
    });
    return [pad, el('p', { 'class': 'sc-standard', text: 'General mathematics. Standard: none applies to the keypad.' })];
  }

  /* ---------- history ---------- */
  function history() {
    if (!s.tape.length) return [el('p', { 'class': 'sc-empty', text: 'Your last ' + TAPE + ' answers will be listed here.' })];
    var list = el('ol', { 'class': 'sc-tape', 'aria-label': 'History, newest first' }, s.tape.map(function (item, i) {
      return el('li', {},
        el('p', { 'class': 'sc-was', text: item.expr + (item.angle ? '' : ' (from a guide)') }),
        el('p', { 'class': 'sc-got', text: show(item.value) + (item.unit ? ' ' + item.unit : '') }),
        el('div', { 'class': 'sc-row' },
          item.angle && el('button', { type: 'button', 'data-sc-recall': String(i), text: 'Edit again', 'aria-label': 'Edit again: ' + item.expr, click: function () {
            s.ans = item.ans; s.angle = item.angle; s.expr = item.expr; s.done = false; s.value = null; s.last = '';
            turn('keys');
            reveal();
            say(/ans/i.test(item.expr) ? 'ANS is back to ' + show(item.ans) + ' for this calculation.' : '');
            input.focus({ preventScroll: true });
          } }),
          el('button', { type: 'button', 'data-sc-use': String(i), text: 'Use as ANS', 'aria-label': 'Use as ANS: ' + show(item.value), click: function () { use(item.value, item.expr); } })));
    }));
    return [list, el('button', { type: 'button', 'data-sc-act': 'clear-tape', text: 'Clear history and ANS', click: function () {
      s.tape = []; s.ans = { re: 0, im: 0 }; s.value = null; s.last = '';
      turn('tape'); paint(); say('History and ANS are clear.');
      tab('tape').focus({ preventScroll: true });
    } })];
  }
  // The unrounded number goes to ANS and the keys come back, with the cursor after ANS. The guide keeps its answers for later.
  function use(value, name) {
    s.ans = s.value = raw(value); s.last = name;
    write('ANS', 3);
    turn('keys');
    reveal();
    input.setSelectionRange(3, 3);
    say('ANS is ready, at full precision.');
    input.focus({ preventScroll: true });
  }

  /* ---------- guided calculations. Never called in Exam ---------- */
  function number(text) {
    text = text.trim().replace(/[−–]/g, '-');
    return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(text) ? Number(text) : NaN;
  }
  function guide(id) {
    var group = Array.isArray(root.SJGGuides) && root.SJGGuides.find(function (g) { return g.id === id; }), form = el('div', { 'class': 'sc-form' });
    if (!group || !group.tools.length) return [el('p', { role: 'alert', 'class': 'sc-bad', text: 'The guided calculations are missing. Copy the whole course folder again.' })];
    var pick = el('select', { id: 'sc-tool', 'data-sc-tool': '' }, group.tools.map(function (t) { return el('option', { value: t.id, text: t.title }); }));
    function chosen() { return group.tools.find(function (t) { return t.id === s.tool[id]; }) || group.tools[0]; }
    pick.value = chosen().id;
    pick.addEventListener('change', function () { s.tool[id] = pick.value; fill(); });

    function fill() {
      var tool = chosen(), kept = s.entries[tool.id] = s.entries[tool.id] || {}, boxes = [];
      var trouble = el('p', { 'class': 'sc-bad sc-trouble', role: 'alert' }), results = el('div', { 'class': 'sc-results', role: 'status', 'aria-label': 'Results' });
      var fields = tool.fields.map(function (f, i) {
        var name = 'sc-field-' + i, start = f.value === undefined || f.value === null ? '' : String(f.value), text = Object.hasOwn(kept, f.id) ? kept[f.id] : start;
        var warn = el('p', { 'class': 'sc-bad', id: name + '-error' });
        var box = f.choices ? el('select', { id: name, 'data-sc-field': f.id }, f.choices.map(function (c) { return el('option', { value: c.value, text: c.label }); })) :
          el('input', { id: name, 'data-sc-field': f.id, type: 'text', inputmode: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': name + '-error' });
        box.value = text;
        box.addEventListener(f.choices ? 'change' : 'input', function () { // an answer never stays beside values it was not worked from
          kept[f.id] = box.value; delete s.results[tool.id];
          warn.textContent = trouble.textContent = ''; box.removeAttribute('aria-invalid'); results.replaceChildren();
        });
        boxes.push({ field: f, box: box, warn: warn });
        return el('div', { 'class': 'sc-field' }, el('label', { 'for': name, text: f.label + (f.unit ? ' (' + f.unit + ')' : '') }), box, warn);
      });
      function solve() {
        var values = {}, first = null, found;
        boxes.forEach(function (b) {
          var v = b.field.choices ? b.box.value : number(b.box.value), bad = !b.field.choices && !Number.isFinite(v);
          b.warn.textContent = !bad ? '' : b.box.value.trim() ? 'Use a number, such as 12.5 or 4.7E-6.' : 'Enter a value.';
          if (bad) { b.box.setAttribute('aria-invalid', 'true'); first = first || b.box; } else b.box.removeAttribute('aria-invalid');
          values[b.field.id] = v;
        });
        trouble.textContent = ''; results.replaceChildren(); delete s.results[tool.id];
        if (first) { first.focus(); return; }
        try {
          found = tool.solve(values);
          if (!found.length || !found.every(function (r) { return Number.isFinite(r.value); })) throw new Error('These values do not give a usable answer.');
        } catch (error) { trouble.textContent = why(error, 'Check the values.'); return; }
        s.results[tool.id] = found;
        list(found);
        results.scrollIntoView({ block: 'nearest' });
      }
      function list(found) {
        results.replaceChildren.apply(results, found.map(function (r, i) {
          var shown = root.SJGMath ? root.SJGMath.format({ re: r.value, im: 0 }, { angle: 'DEG', form: 'rec', eng: false }) : String(r.value);
          return el('div', { 'class': 'sc-result', 'data-sc-result': String(i), 'data-sc-raw': String(r.value) },
            el('p', {}, el('span', { text: r.label }), el('strong', { text: shown + (r.unit ? ' ' + r.unit : '') })),
            el('button', { type: 'button', 'data-sc-act': 'to-ans', 'aria-label': 'Copy to ANS: ' + r.label, text: 'To ANS', click: function () {
              remember({ expr: r.label, value: raw({ re: r.value, im: 0 }), unit: r.unit });
              use({ re: r.value, im: 0 }, r.label + (r.unit ? ', in ' + r.unit : ''));
            } }));
        }));
      }
      form.replaceChildren(
        el('p', { 'class': 'sc-formula', text: tool.formula }), tool.note ? el('p', { 'class': 'sc-note', text: tool.note }) : '', el('div', { 'class': 'sc-fields' }, fields), trouble,
        el('div', { 'class': 'sc-row' }, el('button', { type: 'button', 'class': 'main', 'data-sc-act': 'solve', text: 'Calculate', click: solve }),
          el('button', { type: 'button', 'data-sc-act': 'example', text: 'Example values', click: function () { delete s.entries[tool.id]; delete s.results[tool.id]; fill(); form.querySelector('[data-sc-act="example"]').focus({ preventScroll: true }); } })),
        results);
      if (s.results[tool.id]) list(s.results[tool.id]);
      form.onkeydown = function (e) { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); solve(); } };
    }
    fill();
    var place = root.ECD.course.countries.AU;
    return [el('h3', { text: group.title }), el('label', { 'for': 'sc-tool', 'class': 'sc-pick', text: 'Calculation' }), pick, form,
      el('p', { 'class': 'sc-standard', text: 'Teaching example. ' + place.note + ' ' + place.examples }), el('p', { 'class': 'sc-standard', text: place.standard }), el('p', { 'class': 'sc-standard', text: place.otherStandard })];
  }

  /* ---------- views and modes ---------- */
  function tab(view) { return Array.from(dock.querySelectorAll('.sc-tabs button')).find(function (b) { return b.dataset.scView === view || b.dataset.scGroup === view; }); }
  function turn(view) {
    if (mode === 'exam' && view !== 'tape') view = 'keys';
    s.view = view;
    if (folded) fold(false);
    body.replaceChildren.apply(body, view === 'keys' ? keypad() : view === 'tape' ? history() : guide(view));
    body.scrollTop = 0;
    dock.querySelectorAll('.sc-tabs button').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.scView || b.dataset.scGroup) === view)); });
    if (input.value !== s.expr) input.value = s.expr;
    if (s.done) input.select();
    paint();
  }
  function setMode(next) {
    if (next === mode) return;
    mode = next; s = sessions[next];
    build();
    dock.querySelector('[data-sc-mode="' + next + '"]').focus({ preventScroll: true });
  }
  function build() {
    var exam = mode === 'exam';
    function pick(name, text) { return el('button', { type: 'button', 'data-sc-mode': name, 'aria-pressed': String(mode === name), text: text, click: function () { setMode(name); } }); }
    function view(name, text) { return el('button', { type: 'button', 'data-sc-view': name, text: text, click: function () { turn(name); } }); }
    input = el('input', { id: 'sc-expression', type: 'text', inputmode: 'none', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: String(LONGEST), 'aria-label': 'Calculation', 'aria-describedby': 'sc-message', placeholder: 'Enter a calculation' });
    input.addEventListener('input', function () { s.expr = input.value; s.done = false; say(''); });
    input.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); if (!e.repeat) equals(); }
      else if ((e.key === '^' || /^[+\-*/]$/.test(e.key) && answered())) { e.preventDefault(); insert(e.key); }
    });
    output = el('output', { id: 'sc-output', 'for': 'sc-expression', 'aria-live': 'polite' });
    other = el('p', { id: 'sc-other' }); past = el('p', { 'class': 'sc-past' }); lamps = el('p', { 'class': 'sc-lamps' });
    message = el('p', { id: 'sc-message', role: 'status' });
    body = el('div', { 'class': 'sc-body' });
    dock.dataset.mode = mode;
    dock.replaceChildren(
      el('header', { 'class': 'sc-top' },
        el('h2', { id: 'sc-title' }, svg('#i-calc'), el('span', {}, el('b', { text: 'SJG' }), ' Calculator')),
        el('div', { 'class': 'sc-seg sc-modes', role: 'group', 'aria-label': 'Calculator mode' }, pick('study', 'Study'), pick('exam', 'Exam')),
        el('button', { type: 'button', 'class': 'sc-icon', 'data-sc-act': 'fold', click: function () { fold(!folded); } }, svg('M6 9l6 6 6-6')),
        el('button', { type: 'button', 'class': 'sc-icon', 'data-sc-act': 'close', 'aria-label': 'Close calculator', title: 'Close', click: function (e) { close(!e.detail); } }, svg('M6 6l12 12M18 6 6 18'))),
      exam ? el('p', { 'class': 'sc-exam', text: 'Exam mode (practice): scientific and phasor keys only. Your training organisation sets exam rules.' }) : '',
      el('div', { 'class': 'sc-screen' }, el('div', { 'class': 'sc-line' }, past, lamps), input, output, other, message),
      el('div', { 'class': 'sc-tabs', role: 'group', 'aria-label': 'Calculator pages' }, view('keys', 'Keys'), view('tape', 'History'),
        exam ? null : Object.keys(GROUPS).map(function (id) { return el('button', { type: 'button', 'data-sc-group': id, text: GROUPS[id], click: function () { turn(id); } }); })),
      body);
    turn(s.view);
    fold(folded);
  }

  /* ---------- opening, closing and where it sits ---------- */
  function fold(on) { // only the sheet folds. calculator.css hides the button beside a lesson
    var b = dock.querySelector('[data-sc-act="fold"]');
    folded = on;
    b.setAttribute('aria-expanded', String(!on));
    b.setAttribute('aria-label', on ? 'Show the keys' : 'Fold the keys away');
    b.title = on ? 'Show the keys' : 'Fold the keys away';
    if (on && !beside.matches) page.dataset.calculatorFold = ''; else delete page.dataset.calculatorFold;
  }
  function place() {
    if (!dock.open) { delete page.dataset.calculator; delete page.dataset.calculatorFold; return; }
    page.dataset.calculator = beside.matches ? 'side' : 'sheet';
    fold(folded && !beside.matches);
  }
  beside.addEventListener('change', function () {
    var held = doc.activeElement, inKeys = !!body && body.contains(held);
    place();
    if (!dock.open || s.view !== 'keys') return;
    turn('keys');
    if (inKeys) input.focus({ preventScroll: true });
  });
  function open() {
    if (!body) build();
    dock.show(); // never showModal: the lesson stays in use
    opener.setAttribute('aria-expanded', 'true');
    place();
    input.focus({ preventScroll: true });
  }
  // By keyboard, focus goes back to the top bar. After a tap it does not, so Space still works the whiteboard.
  function close(byKeyboard) {
    if (!dock.open) return;
    dock.close();
    opener.setAttribute('aria-expanded', 'false');
    place();
    if (byKeyboard) opener.focus({ preventScroll: true });
    else if (doc.activeElement && doc.activeElement !== doc.body) doc.activeElement.blur();
  }
  dock.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    e.preventDefault(); e.stopPropagation();
    close(true);
  });
  // Reset all is a clean start for the next apprentice, from the top bar or from Settings.
  doc.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-act="reset-all"], [data-act="settings-reset"]')) return;
    close(false);
    clear(); folded = false;
    dock.replaceChildren(); body = null;
  });

  top.insertBefore(opener, top.querySelector('[data-act="settings"]'));
  app.append(dock);
})(window);
