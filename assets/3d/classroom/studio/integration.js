/* ENG-EMT-001 · studio/integration.js
   Joins the Studio template parts to the course shell: the three styles, one whiteboard shared by every lesson, and
   the settings each whiteboard point opens in 3D. It also feeds the board the Worked calc and Questions pages and marks the answers.
   Load after bridge.js, before shell/app.js.
   A lesson joins through the STUDIO list in shell/course.js. Its board file loads with it and registers window.StudioBoards[id]. */
(function (root) {
  'use strict';
  var ECD = root.ECD, h = ECD.h, doc = document, look = doc.documentElement.dataset;
  var POINTS = 6;

  /* ---------- styles: only colours change, so nothing on the page is rebuilt or moved ---------- */
  var STYLES = [[1, 'SJG Lab'], [2, 'Light Studio'], [3, 'Graphite & Copper']], FIRST = 3;
  function style() { return Number(look.style); }
  // Keep ?style in step with the choice, so a reload or a copied address opens the same way. The lesson stays in #.
  function writeAddress() {
    var to = new URL(root.location.href);
    if ((Number(to.searchParams.get('style')) || FIRST) === style()) return;
    to.searchParams.set('style', style());
    try { root.history.replaceState(root.history.state, '', to.href); } catch (e) { /* some browsers lock the address of a local file */ }
  }
  function setStyle(n) {
    if (n === style() || !STYLES.some(function (x) { return x[0] === n; })) return;
    look.style = String(n);
    look.theme = n === 2 ? 'light' : 'dark';
    writeAddress();
    syncPicker();
    root.dispatchEvent(new root.CustomEvent('studio-style', { detail: { style: n } }));
  }
  var picks = STYLES.map(function (x) {
    var name = 'Style ' + x[0] + ' · ' + x[1];
    return h('button', { type: 'button', 'data-style-to': String(x[0]), title: name, 'aria-label': name, on: { click: function () { setStyle(x[0]); openStyles(false, true); } } },
      h('i', { 'aria-hidden': 'true' }), h('small', {}, h('em', { text: 'Style ' }), String(x[0])), h('span', { text: x[1] }));
  });
  // Phones have no room for three names side by side. There this button shows the style in use, and opens the same three buttons as a list.
  // studio/theme.css decides which layout shows. The list closes on a choice, Escape, a press elsewhere, or when the keyboard moves on.
  var nowName = h('span'), nowButton = h('button', { type: 'button', class: 'styles-now', 'aria-expanded': 'false', 'aria-controls': 'styles-list', on: { click: function () { openStyles(!stylesOpen()); } } },
    h('i', { 'aria-hidden': 'true' }), nowName);
  var picker = h('div', { class: 'styles', role: 'group', 'aria-label': 'Studio style' }, nowButton, h('div', { class: 'styles-list', id: 'styles-list' }, picks));
  function stylesOpen() { return nowButton.getAttribute('aria-expanded') === 'true'; }
  function openStyles(on, back) {
    if (on === stylesOpen()) return;
    nowButton.setAttribute('aria-expanded', String(on));
    if (back) nowButton.focus({ preventScroll: true });
  }
  doc.addEventListener('pointerdown', function (e) { if (!picker.contains(e.target)) openStyles(false); }, true);
  // The board drops the focus after a mouse press in the header. That has no relatedTarget and must not shut the list.
  picker.addEventListener('focusout', function (e) { if (e.relatedTarget && !picker.contains(e.relatedTarget)) openStyles(false); });
  picker.addEventListener('keydown', function (e) { if (e.key === 'Escape' && stylesOpen()) { e.preventDefault(); openStyles(false, true); } });
  function syncPicker() {
    picks.forEach(function (b, i) { b.setAttribute('aria-pressed', String(STYLES[i][0] === style())); });
    var name = STYLES.find(function (x) { return x[0] === style(); })[1];
    nowName.textContent = name;
    nowButton.title = 'Studio style: ' + name;
    nowButton.setAttribute('aria-label', name + ', studio style. Choose another');
  }
  syncPicker();
  root.addEventListener('hashchange', writeAddress); // Back can bring in an address from before the choice
  root.addEventListener('popstate', writeAddress);

  /* ---------- Worked calc and Questions pages ----------
     One lesson state serves the board and the tabs. A calc page and the Calc tab show the same line. A question here and in
     the Check tab share one answer and one marker, so neither can disagree. Nothing about the right answer is on the page before it is checked. */
  var made = {}, store = null, off = null, now = { section: 'theory', page: null }, card = null; // card: the question whose controls are built
  function pages(section, tall) {
    var key = section + (tall ? '/tall' : '/wide'), list;
    if (made[key]) return made[key];
    if (!ECD.lessons || !Object.hasOwn(ECD.lessons, lesson)) throw new Error('The lesson is not loaded: ' + lesson);
    list = ECD.practicePages(ECD.lessons[lesson], section, tall);
    if (!Array.isArray(list) || !list.length) throw new Error('No ' + section + ' pages for ' + lesson);
    return (made[key] = list);
  }
  function names(section) {
    var count = {};
    return pages(section, false).map(function (p) {
      var text = section === 'check' ? 'Question ' + (p.questionIndex + 1) : p.kind === 'problem' ? 'The problem' : 'Step ' + (p.stepIndex + 1);
      count[text] = (count[text] || 0) + 1;
      return text + (count[text] > 1 ? ', part ' + count[text] : '');
    });
  }
  // The first calc page for the line now showing in the Calc tab.
  function line() {
    var step = store ? store.get().calcStep : 0;
    return Math.max(0, pages('calc', false).findIndex(function (p) { return p.stepIndex === step; }));
  }

  var strip = h('div', { class: 'wbp-strip', role: 'group', 'aria-label': 'Worked calc', hidden: true },
    ECD.button('Open Calc tab', function () { go('calc'); }), ECD.button('Try the questions', function () { board.section('check'); }));
  var ask = h('div'), result = h('div', { class: 'wbp-mark', role: 'status' }), score = h('p', { class: 'status' }), WAITING = 'Your result shows here.';
  var review = ECD.button('Review Worked Calc', function () { board.section('calc'); }, { hidden: true });
  var panel = h('section', { class: 'wbp', 'aria-label': 'Answer the question', hidden: true }, ask,
    ECD.button('Check answer', function () { if (card) save({ checked: true }); }, { class: 'main' }), result, h('div', { class: 'wbp-foot' }, score, review));

  function save(patch) {
    if (!store || !card) return;
    var answers = Object.assign({}, store.get().answers);
    answers[card.item.id] = Object.assign({}, answers[card.item.id], patch);
    store.set({ answers: answers });
  }
  function given() { return store && card && store.get().answers[card.item.id] || {}; }
  function choose(value) {
    if (card.item.type !== 'pair') { save({ value: value, checked: false }); return; }
    var had = given().value || [];
    save({ value: card.item.options.map(function (o) { return o[0]; }).filter(function (v) { return (had.indexOf(v) >= 0) !== (v === value); }), checked: false });
  }
  // Names start with wb- because the Check tab has its own controls for the same questions.
  function buildCard(item) {
    var inputs = [], body, many = item.type === 'fields', pick = item.type === 'choice' || item.type === 'pair';
    function typed() { save({ value: many ? inputs.map(function (c) { return c.value; }) : inputs[0].value, checked: false }); }
    if (pick) {
      body = h('div', { class: 'options' }, item.options.map(function (o, i) {
        var input = h('input', { type: item.type === 'pair' ? 'checkbox' : 'radio', name: 'wb-' + item.id, value: o[0], on: { change: function () { choose(o[0]); } } });
        inputs.push(input);
        return h('label', {}, input, h('span', { class: 'wbp-letter', text: String.fromCharCode(65 + i) }), h('span', { text: o[1] }));
      }));
    } else {
      body = h('div', { class: 'fields' }, (many ? item.fields : [{ label: item.label }]).map(function (f, i) {
        var id = 'wb-' + item.id + '-input-' + i, cell = h('input', { type: 'text', id: id, autocomplete: 'off', spellcheck: 'false', maxlength: '40', on: {
          input: typed, keydown: function (e) { if (e.key === 'Enter') save({ checked: true }); }
        } });
        inputs.push(cell);
        return h('div', { class: 'number' }, h('label', { for: id, text: f.label + (f.unit ? ' (' + f.unit + ')' : '') }), cell);
      }));
    }
    ask.replaceChildren(h('fieldset', {}, h('legend', { text: item.ask }), body));
    card = { item: item, inputs: inputs, pick: pick, hits: [], seen: null };
    panel.scrollTop = 0;
  }
  function sync(force) {
    if (!card || !store) return;
    var all = store.get().answers, item = card.item, a = all[item.id] || {}, mark = null;
    if (!force && all === card.seen) return;
    card.seen = all;
    function at(i) { return String((item.type === 'fields' ? (a.value || [])[i] : a.value) || ''); }
    function on(i) { return item.type === 'pair' ? (a.value || []).indexOf(item.options[i][0]) >= 0 : a.value === item.options[i][0]; }
    if (a.checked) mark = ECD.gradeItem(item, a.value);
    card.inputs.forEach(function (x, i) {
      if (card.pick) x.checked = on(i); else if (x.value !== at(i)) x.value = at(i);
      if (!card.pick) x.setAttribute('aria-invalid', String(!!mark && (mark.missed ? mark.missed[i] : !mark.ok)));
    });
    card.hits.forEach(function (x) {
      // With two picks the marker speaks for the pair, so a wrong pair is not coloured pick by pick.
      var chosen = card.pick ? on(x.index) : !!at(x.index), good = mark && (mark.missed ? !mark.missed[x.index] : mark.ok);
      x.el.setAttribute('class', 'wbp-hit' + (!chosen ? '' : good ? ' right' : mark && item.type !== 'pair' ? ' wrong' : card.pick ? ' on' : ''));
      if (x.text) x.text.textContent = at(x.index);
    });
    var words = mark ? mark.text : WAITING;
    if (result.textContent !== words) { result.textContent = words; result.scrollTop = 0; }
    if (mark) result.dataset.result = mark.ok ? 'right' : 'wrong'; else delete result.dataset.result;
    // Long marking scrolls in its own space, so the keyboard must be able to reach it.
    if (result.scrollHeight > result.clientHeight + 1) result.setAttribute('tabindex', '0'); else result.removeAttribute('tabindex');
    review.hidden = !mark;
    var items = ECD.lessons[lesson].check.items;
    var tally = items.filter(function (q) { var b = all[q.id]; return b && b.checked && ECD.gradeItem(q, b.value).ok; }).length + ' of ' + items.length + ' correct';
    if (score.textContent !== tally) score.textContent = tally;
  }
  var practice = {
    strip: strip, panel: panel, pages: pages, names: names, line: line,
    // Runs before the page is drawn, so the controls already have their full size when the pen starts.
    open: function (section, n) {
      var page = section === 'theory' ? null : pages(section, false)[n], item = section === 'check' ? ECD.lessons[lesson].check.items[page.questionIndex] : null;
      if (section !== now.section || (item && (!card || card.item !== item))) host.scrollTop = 0;
      now = { section: section, page: page };
      strip.hidden = section !== 'calc';
      panel.hidden = !item;
      if (item && (!card || card.item !== item)) buildCard(item);
      if (item) sync(true);
      if (section === 'calc' && store && store.get().calcStep !== page.stepIndex) store.set({ calcStep: page.stepIndex });
    },
    close: function () { now = { section: 'theory', page: null }; card = null; ask.replaceChildren(); strip.hidden = panel.hidden = true; host.scrollTop = 0; },
    // The written options and answer boxes take a tap as well. These are a shortcut only: the labelled controls do the same for a keyboard or screen reader.
    targets: function (svg, page) {
      if (!card || now.section !== 'check') return;
      var NS = 'http://www.w3.org/2000/svg';
      function node(tag, attrs) { var el = doc.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); }); return el; }
      card.hits = (page.targets || []).map(function (t) {
        var el = node('rect', { x: t.x, y: t.y, width: t.width, height: t.height, rx: 10, class: 'wbp-hit' }), hit = { el: el, index: t.index };
        svg.append(el);
        if (t.kind === 'field') {
          var size = Math.min(34, t.height * 0.6), box = node('svg', { x: t.x, y: t.y, width: t.width, height: t.height });
          hit.text = node('text', { x: 12, y: t.height / 2 + size * 0.35, 'font-size': size });
          box.append(hit.text); svg.append(box);
          el.addEventListener('click', function () { card.inputs[t.index].focus(); });
        } else el.addEventListener('click', function () { choose(card.item.options[t.index][0]); });
        return hit;
      });
      sync(true);
    }
  };
  function leave() { if (off) off(); off = store = null; }
  function join() {
    leave();
    if (!ECD.current || ECD.current.id !== lesson) return;
    store = ECD.current.store;
    off = store.subscribe(function (s, inFrame) { if (!inFrame) follow(); });
  }
  // Something else changed the lesson: the Calc tab, the Check tab, a review pin or Reset all.
  function follow() {
    if (!store || !board) return;
    if (now.section === 'check') sync(false);
    else if (now.section === 'calc' && now.page.stepIndex !== store.get().calcStep) board.section('calc');
  }

  /* ---------- whiteboard: made on first use, then kept for every lesson ---------- */
  var host = h('section', { id: 'whiteboard', 'aria-label': 'Whiteboard', hidden: true });
  var board = null, open = false, lesson = null, go = function () {};

  function marked(id) { return !!(Object.hasOwn(ECD.course.ready, id) && ECD.course.ready[id].studio); }
  function entry(id) {
    var all = root.StudioBoards || {}, e = Object.hasOwn(all, id) ? all[id] : null;
    return e && ['boards', 'createSketch', 'preset'].every(function (k) { return typeof e[k] === 'function'; }) ? e : null;
  }
  function failed(error) {
    root.console.error('The whiteboard stopped.', error);
    var old = board;
    board = null;
    if (old) { try { old.hide(); } catch (e) { /* already stopped */ } }
    host.hidden = false;
    host.replaceChildren(h('p', { class: 'card board-error', role: 'alert', text: 'The whiteboard could not open. Copy the whole course folder again, then reopen index.html. The other tabs still work.' }));
  }
  function close() {
    if (!open) return;
    open = false;
    leave();
    if (board) { try { board.hide(); } catch (e) { failed(e); } }
    host.hidden = true;
  }
  // Points the shared board at one lesson. It starts again at point 1, drawn when it is next shown.
  function use(id) {
    close();
    lesson = id;
    made = {};
    var e = entry(id);
    root.MCH07Boards = e ? e.boards : null;
    root.createSketch = e ? e.createSketch : null;
    if (board) { try { board.reset(); } catch (error) { failed(error); } }
  }
  function show() {
    if (open) return;
    open = true;
    host.hidden = false;
    try {
      if (!entry(lesson)) throw new Error('No whiteboard is registered for ' + lesson);
      if (!board) board = root.createWhiteboard(host, function (part) { go(part); }, practice);
      join();
      board.show();
      follow();
    } catch (e) { failed(e); }
  }
  // Opens one page at once, already drawn. section is theory, calc or check, and point counts from 1. False if there is no such page.
  function openPage(section, point) {
    if (!open || !board) return false;
    try { return board.openPage(section, point); } catch (e) { failed(e); return false; }
  }
  function reset() { if (board) { try { board.reset(); } catch (e) { failed(e); } } }

  // Arrows and Space belong to an open course dialog, not to the board behind it. Added before the board's own listeners.
  root.addEventListener('keydown', function (e) {
    if (open && /^(ArrowLeft|ArrowRight| )$/.test(e.key) && e.target.closest && e.target.closest('#app > dialog')) e.stopImmediatePropagation();
  }, true);

  /* ---------- a whiteboard point, as settings for the 3D machine ---------- */
  var KEEP = ['part', 'answers', 'calcStep', 'stepMode']; // the apprentice's own work, never set by a board
  // Exact names, so ordinary settings such as checked, power, started, guard and clue still work.
  var GUARD = ['interlock', 'safe', 'done', 'doneFor', 'charged', // LESSON-MCH-08 safety steps, readings and discharge
    'guess', 'guessAt', 'guessFor', 'shownFor', 'area', 'proof', 'markFor', 'answerFor']; // predictions, diagnosis, and what has been revealed or marked
  // LESSON-MCH-08 treats either sign as charged. The motor on the bench then stays there until it is discharged.
  function charged(state) { return state.charged === 1 || /\.1$/.test(state.interlock); }
  function guarded(k, state) { return KEEP.indexOf(k) >= 0 || GUARD.indexOf(k) >= 0 || (k === 'unit' && charged(state)); }
  function finite(v) { return Number.isFinite(v); }
  // The only settings that are objects are the LESSON-EM-02 magnet and coil tracks. A board may only place one at rest.
  function restingTrack(v, start) {
    return !!v && v.kind === start.kind && ['turns', 'place', 'f', 't', 'rate', 'move', 'way', 'hold'].every(function (k) { return finite(v[k]); }) &&
      !v.rate && !v.move && v.goal === null && v.part === null && Array.isArray(v.stepLegs) &&
      Array.isArray(v.points) && v.points.length > 0 && v.points.every(function (p) { return Array.isArray(p) && p.length === 3 && p.every(finite); });
  }
  function fits(v, start) {
    if (typeof v !== typeof start) return false;
    if (typeof v === 'object') return !!start && !!start.kind && restingTrack(v, start);
    return typeof v !== 'number' || finite(v);
  }
  function settings(id, point, state, defaults) {
    var e = entry(id), raw, patch = {};
    if (!e || !Number.isInteger(point) || point < 1 || point > POINTS) return null;
    try { raw = e.preset(point) || {}; } catch (error) { root.console.error('Whiteboard ' + id + ' point ' + point + ' has no settings.', error); return null; }
    // Labels, Explode and Cutaway go back to their first setting, unless this point asks for its own.
    Object.keys(defaults).forEach(function (k) { if (/^rig[A-Z]/.test(k)) patch[k] = defaults[k]; });
    patch.ramp = 1; // full current, even if a replay in LESSON-EM-01 was left part-way
    Object.keys(raw).forEach(function (k) {
      var known = Object.hasOwn(defaults, k), held = guarded(k, state);
      if (known && !held && fits(raw[k], defaults[k])) patch[k] = raw[k];
      // A board may list a guarded setting at its first value, as LESSON-MCH-11 does. It is left alone without a warning.
      else if (!(known && held && raw[k] === defaults[k])) root.console.error('Whiteboard ' + id + ' point ' + point + ': setting not used, ' + k);
    });
    patch.playing = raw.playing !== false && !state.stepMode; // reduced motion and Step mode open the machine still
    return patch;
  }
  function title(id, point) {
    try { return String(entry(id).boards(point - 1, false).title || ''); } catch (e) { return ''; }
  }

  ECD.studio = {
    host: host, points: POINTS,
    picker: picker,
    style: style, setStyle: setStyle, resetStyle: function () { setStyle(FIRST); },
    marked: marked, ready: function (id) { return marked(id) && !!entry(id); },
    onGo: function (f) { go = f; },
    use: use, show: show, close: close, reset: reset, openPage: openPage, settings: settings, title: title
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
