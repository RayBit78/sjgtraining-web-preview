/* ENG-EMT-001 · shell/app.js
   Navigation, lesson loading, the six parts, settings, and one-click reset.
   studio/display.js owns Split-Screen and Dual-Screen. With displays.receiver set, this page only shows the model it is sent.
   studio/integration.js owns the styles and the shared whiteboard. A lesson not yet moved to Studio v1 has no whiteboard. */
(function (root) {
  'use strict';
  var ECD = root.ECD, h = ECD.h, course = ECD.course, progress = ECD.progress, studio = ECD.studio, displays = ECD.displays;
  // name, words, icon, and the icon Style 1 uses in its place
  var PARTS = [['whiteboard', 'Whiteboard', 'board'], ['teach', '2D & Graphs', 'graph'], ['rig', '3D Machine', 'cube'], ['calc', 'Calc', 'calc'], ['check', 'Check', 'check', 'guard'], ['faq', 'FAQ', 'faq']];
  var STANDARD = '. These examples are for practice. Before real work, check the current AS/NZS standard and check the applicable IEC standard separately.';
  var motion = root.matchMedia('(prefers-reduced-motion: reduce)');
  var app = document.getElementById('app'), current = null, userStep = false, currentId = null, link = 0; // link: the whiteboard point that opened 3D, or 0

  function osReduced() { return motion.matches; }
  function stepMode() { return osReduced() || userStep; }
  function start(id) { return { part: studio.marked(id) ? 'whiteboard' : 'teach', ramp: 1, playing: false, calcStep: 0, answers: {}, stepMode: stepMode() }; }

  /* ---------- frame ---------- */
  var say = h('p', { class: 'unseen', role: 'status' });
  var main = h('main', { id: 'main', tabindex: '-1' });
  function icon(name, more) {
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), use = document.createElementNS(NS, 'use');
    svg.setAttribute('class', 'ico' + (more ? ' ' + more : ''));
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#i-' + name);
    svg.append(use);
    return svg;
  }
  // data-part is the course's own hook. data-go tells the whiteboard this is the open tab, so Space still works the board.
  var tabs = PARTS.map(function (p) {
    return h('button', { type: 'button', 'data-part': p[0], 'data-go': p[0], on: { click: function () { goPart(p[0]); } } },
      icon(p[2], p[3] ? 'std-icon' : ''), p[3] && icon(p[3], 'lab-icon'), h('span', { text: p[1] }));
  });
  var nav = h('nav', { class: 'parts', 'aria-label': 'Lesson parts' }, tabs);
  function tool(act, text, name, click) { return h('button', { type: 'button', class: 'tool', 'data-act': act, 'aria-label': text, title: text, on: { click: click } }, icon(name), h('span', { text: text })); }

  /* ---------- the way back to the whiteboard, shown only when a board point opened the 3D machine ---------- */
  var pill = h('button', { type: 'button', id: 'back-to-board', on: { click: returnToBoard } }, icon('return'), h('span', { text: 'Back to Whiteboard' }));
  var linkTitle = h('strong'), bridge = h('section', { id: 'bridge', 'aria-label': 'Whiteboard link', hidden: true },
    h('div', { class: 'strip' }, pill, h('p', { class: 'why' }, linkTitle, h('span', { text: 'Starts at the settings drawn on the board. Change a control and watch what happens.' }))));

  function announce(text) { say.textContent = ''; root.setTimeout(function () { say.textContent = text; }, 30); }

  function dialog(title, content) {
    var d = h('dialog', { 'aria-label': title },
      h('div', { class: 'dialog-top' }, h('h2', { text: title }), ECD.button('Close', function () { d.close(); })), content);
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); // tap outside to close
    return d;
  }

  /* ---------- lesson drawer ---------- */
  var drawerList = h('div');
  // The offer to training providers. One wording, kept in shell/course.js.
  function providerNote() {
    var offer = course.provider;
    return h('section', { class: 'provider', 'aria-label': offer.who }, h('p', { class: 'who', text: offer.who }), h('p', { class: 'promise', text: offer.promise }), h('p', { class: 'how', text: offer.how }));
  }
  var drawer = dialog('Lessons', h('div', {}, drawerList, providerNote()));
  drawer.className = 'drawer';
  function lessonCode(id) { return id.toUpperCase(); }
  function fillDrawer() {
    drawerList.replaceChildren.apply(drawerList, course.modules.map(function (m) {
      var ready = m.lessons.some(function (l) { return Object.hasOwn(course.ready, l.id); });
      return h('details', { open: ready }, h('summary', { text: m.name + ' (' + m.lessons.length + ' lessons)' }),
        h('ul', {}, m.lessons.map(function (l) {
          var info = Object.hasOwn(course.ready, l.id) ? course.ready[l.id] : null;
          if (!info) return h('li', { class: 'soon' }, h('span', { text: lessonCode(l.id) }), h('span', { text: 'Coming soon' }));
          var done = progress.data.done.indexOf(l.id) >= 0;
          return h('li', {}, h('a', { 'data-studio': studio.marked(l.id) ? 'v1' : null, href: '#' + l.id, 'aria-current': l.id === currentId ? 'page' : null, on: { click: function () { drawer.close(); } } },
            h('span', { text: lessonCode(l.id) + ' · ' + info.title }), !studio.marked(l.id) && h('span', { class: 'earlier', text: 'Earlier version. Whiteboard still to come' }), done && h('span', { class: 'done', text: '✓ Completed' })));
        })));
    }));
  }

  /* ---------- settings ---------- */
  var countryNote = h('p'), countryStandard = h('p', { class: 'hint' });
  var countryInputs = Object.keys(course.countries).map(function (code) {
    return h('input', { type: 'radio', name: 'country', value: code, on: { change: function () {
      progress.data.country = code;
      progress.save();
      syncSettings();
    } } });
  });
  var stepButton = ECD.button('Step mode', toggleStep);
  var settings = dialog('Course settings', h('div', {},
    h('fieldset', {}, h('legend', { text: 'Country' }),
      countryInputs.map(function (i) { return h('label', {}, i, h('span', { text: course.countries[i.value].name + ': ' + course.countries[i.value].summary })); }), countryNote, countryStandard),
    h('p', { text: 'Only Australian supply values are available in this course.' }),
    h('h3', { text: 'Motion' }), h('p', { text: 'Step mode stops the moving pictures. Use the step buttons to move backwards or forwards.' }), stepButton,
    h('h3', { text: 'About this course' }),
    h('p', { text: course.title + ' (' + course.project + '), ' + course.qualification + '. The checks are practice, not a formal assessment.' }),
    h('p', { text: 'It works offline. Only lesson ticks and the country choice are kept, and only on this device. Use Reset all before the next apprentice starts.' }),
    providerNote(),
    h('div', { class: 'buttons' }, ECD.button('Reset all', function () { settings.close(); resetAll(); }, { 'data-act': 'settings-reset' }))));
  function syncSettings() {
    countryInputs.forEach(function (i) { i.checked = i.value === progress.data.country; });
    var place = course.countries[progress.data.country];
    countryNote.textContent = place.note + ' ' + place.examples;
    countryStandard.textContent = place.standard + ' ' + place.otherStandard;
    supplyLines();
    stepButton.setAttribute('aria-pressed', String(stepMode()));
    stepButton.disabled = osReduced();
  }

  function toggleStep() { userStep = !userStep; displays.step(userStep); applyStep(); }
  function applyStep() {
    syncSettings();
    if (!current) return;
    current.store.set(stepMode() ? { stepMode: true, playing: false, ramp: 1 } : { stepMode: false });
  }
  if (motion.addEventListener) motion.addEventListener('change', applyStep);

  /* ---------- parts ---------- */
  // point is given only by the whiteboard's Bring to 3D. Every other way in clears the link.
  function goPart(part, point) {
    if (displays.receiver || !current || !current.panels[part]) return;
    link = part === 'rig' && point || 0;
    var s = current.store.get(), rig = current.visuals.rig;
    // A lesson may choose what its 3D tab shows first. A board point always shows the live machine it has just set.
    var first = part === 'rig' && s.part !== 'rig' && !link && rig.enter ? rig.enter(s) : null;
    current.store.set(Object.assign({ part: part }, first));
    showPart();
    main.scrollTop = 0;
    main.focus({ preventScroll: true });
  }
  function showPart() {
    var part = current.store.get().part;
    if (part !== 'whiteboard') studio.close(); // before its panel goes, so the board can rest
    document.documentElement.dataset.screen = part;
    PARTS.forEach(function (p, i) {
      if (current.panels[p[0]]) current.panels[p[0]].hidden = p[0] !== part;
      tabs[i].disabled = !current.panels[p[0]];
      if (tabs[i].disabled) tabs[i].title = 'The whiteboard for this lesson is still to come'; else tabs[i].removeAttribute('title');
      if (p[0] === part) tabs[i].setAttribute('aria-current', 'step'); else tabs[i].removeAttribute('aria-current');
    });
    bridge.hidden = !link;
    if (link) {
      linkTitle.textContent = link + '. ' + studio.title(current.id, link);
      document.documentElement.dataset.linked = String(link);
    } else delete document.documentElement.dataset.linked;
    if (part === 'whiteboard') studio.show(); // after its panel, so the board can measure itself
    current.player.wake();
  }
  // With a second view open the teacher stays at the board, and the model moves there instead.
  studio.onGo(function (part) {
    if (displays.active() && (part === 'teach' || part === 'rig')) { displays.show(part); return; }
    goPart(part);
  });
  // Bring to 3D: the same lesson state, set to what the board shows. The apprentice's answers and worked steps stay.
  root.openBoardMachine = function (point) {
    if (!current) return false;
    if (displays.active() && current.store.get().part === 'whiteboard') {
      displays.show('rig');
      announce('3D Machine is on the second view.');
      return true;
    }
    if (displays.section() !== 'theory') point = displays.point(); // practice pages have their own numbers
    var patch = studio.settings(current.id, point, current.store.get(), current.store.defaults);
    if (!patch) return false;
    current.store.set(patch);
    if (current.visuals.rig.resetCamera) current.visuals.rig.resetCamera();
    goPart('rig', point);
    pill.focus({ preventScroll: true });
    announce('3D Machine. ' + linkTitle.textContent);
    return true;
  };
  function returnToBoard() {
    goPart('whiteboard');
    var from = studio.host.querySelector('[data-wb="machine"]'); // the pill has gone, so go back to the button that opened it
    if (from) from.focus({ preventScroll: true });
  }

  // Reset view puts the picture back, but it must not wipe the apprentice's guarded progress.
  // Same exact names as the Whiteboard preset guard in studio/integration.js (lines 241-247).
  var RESET_VIEW_KEEP = ['part', 'answers', 'calcStep', 'stepMode'];
  var RESET_VIEW_GUARD = ['interlock', 'safe', 'done', 'doneFor', 'charged', // LESSON-MCH-08 safety steps, readings and discharge
    'guess', 'guessAt', 'guessFor', 'shownFor', 'area', 'proof', 'markFor', 'answerFor']; // predictions, diagnosis, and what has been revealed or marked
  function resetViewHeld(key, state) {
    // LESSON-MCH-08 treats either sign as charged. The motor on the bench then stays there until it is discharged.
    var charged = state.charged === 1 || /\.1$/.test(state.interlock);
    return RESET_VIEW_KEEP.indexOf(key) >= 0 || RESET_VIEW_GUARD.indexOf(key) >= 0 || (key === 'unit' && (charged || state.safe > 0 && state.doneFor === state.unit)) || // its progress shows only while it is on the bench
      (charged && ['meter', 'red', 'black', 'next'].indexOf(key) >= 0); // LESSON-MCH-08 holds the test until the windings are discharged
  }
  function resetView() {
    var d = current.store.defaults;
    var s = current.store.get();
    var back = { ramp: 1, playing: false };
    current.resets.forEach(function (key) { if (!resetViewHeld(key, s)) back[key] = d[key]; });
    current.store.set(back);
    announce('2D and 3D views reset.');
  }
  // One click for shared devices: lesson, answers, ticks, country and motion all go back to the start.
  function resetAll() {
    displays.exit();
    displays.step(false);
    progress.clear();
    userStep = false;
    link = 0;
    studio.resetStyle();
    studio.reset();
    if (current) { current.faq.reset(); current.store.set(Object.assign({}, current.store.defaults, start(current.id))); showPart(); main.scrollTop = 0; }
    syncSettings();
    announce('Everything is reset for the next apprentice.');
  }

  /* ---------- lesson loading: active lesson only, plain script tags ---------- */
  var scripts = new Map(), generation = 0;
  function loadScript(src) {
    if (!scripts.has(src)) {
      scripts.set(src, new Promise(function (resolve, reject) {
        document.head.append(h('script', { src: src, on: {
          load: function () { resolve(); },
          error: function () { scripts.delete(src); reject(new Error('Lesson script unavailable')); }
        } }));
      }));
    }
    return scripts.get(src);
  }

  async function openLesson(id) {
    if (id === currentId) return;
    var request = ++generation;
    currentId = id;
    link = 0;
    bridge.hidden = true;
    delete document.documentElement.dataset.linked;
    studio.close();
    tabs.forEach(function (b) { b.disabled = true; b.removeAttribute('aria-current'); });
    delete document.documentElement.dataset.screen;
    if (current) { current.dispose(); current = null; ECD.current = null; }
    main.replaceChildren(h('p', { text: 'Loading lesson…' }));
    try {
      for (var src of course.ready[id].scripts) {
        try { await loadScript(src); } catch (error) {
          // Without its board or rig file a lesson still opens: the board shows a message and 3D uses the drawn view.
          if ((course.ready[id].optional || []).indexOf(src) < 0) throw error;
          root.console.error('A Studio file is missing: ' + src);
        }
        if (request !== generation) return;
      }
      if (studio.marked(id) && !studio.ready(id)) scripts.delete('boards/' + id + '.js'); // try a damaged board again next time
      if (!ECD.lessons || !Object.hasOwn(ECD.lessons, id)) {
        scripts.delete(course.ready[id].scripts.at(-1));
        throw new Error('Lesson did not register');
      }
    } catch (error) {
      if (request !== generation) return;
      currentId = null;
      main.replaceChildren(h('p', { text: 'A lesson file is missing or incomplete. Copy the whole course folder again, then reopen index.html.' }));
      return;
    }
    build(ECD.lessons[id]);
  }

  function build(lesson) {
    var store = ECD.createStore(Object.assign({}, lesson.state, start(lesson.id)));
    var player = ECD.createPlayer(store, lesson.motion), buildView = ECD[lesson.buildView] || (lesson.motion ? ECD.buildMotion : ECD.buildVisual);
    var ctx = { store: store, player: player, resetView: resetView, toggleStep: toggleStep, osReduced: osReduced, goPart: goPart };
    var teach = buildView(ctx, lesson.teach, lesson.term), rig = buildView(ctx, lesson.rig, lesson.term);
    var calc = ECD.buildCalc(ctx, lesson.calc, lesson.term);
    var check = ECD.buildCheck(ctx, lesson.check, function () { return progress.data.done.indexOf(lesson.id) >= 0; }, function () {
      var at = progress.data.done.indexOf(lesson.id);
      if (at >= 0) progress.data.done.splice(at, 1); else progress.data.done.push(lesson.id);
      progress.save();
    });
    var faq = ECD.buildFaq(lesson.id); // plain disclosures: nothing in them is stored
    var isStudio = studio.marked(lesson.id), supplies = [];
    function supplyLine() { var p = h('p', { class: 'standard supply' }); supplies.push(p); return p; }
    function panel(name, title, nodes) {
      return h('div', { class: 'part', 'data-panel': name }, h('div', { class: 'title' }, h('p', { text: lesson.code }), h('h1', { text: title })), nodes,
        !isStudio && h('p', { class: 'standard earlier', text: 'Earlier version of this lesson. Its whiteboard and Studio update are still to come. ' + course.countries[progress.data.country].examples }),
        h('p', { class: 'standard', text: 'This lesson covers ' + lesson.topic + STANDARD }), isStudio && supplyLine());
    }
    var notes = h('div', { class: 'notes' }, lesson.teach.notes.map(function (n) {
      return h('section', { class: 'card' }, h('h2', { text: n.title }), n.body.map(function (b) { return h('p', { text: b }); }));
    }));
    var panels = {
      teach: panel('teach', lesson.title, [teach.el, h('p', { class: 'lead', text: 'Learning outcome: ' + lesson.outcome + ' ' + lesson.term }), notes]),
      calc: panel('calc', lesson.calc.title, calc.el),
      rig: panel('rig', lesson.rig.title, rig.el),
      check: panel('check', 'Check what you know', check.el),
      faq: panel('faq', 'Questions apprentices ask', faq.el)
    };
    if (isStudio && !displays.receiver) {
      studio.use(lesson.id);
      panels.whiteboard = h('div', { class: 'part', 'data-panel': 'whiteboard' }, h('div', { class: 'title unseen' }, h('p', { text: lesson.code }), h('h1', { text: lesson.title })), studio.host);
    }
    current = {
      id: lesson.id, supplies: supplies, store: store, player: player, panels: panels, resets: lesson.resets, visuals: { teach: teach, rig: rig }, faq: faq,
      dispose: function () { player.dispose(); [teach, rig, calc, check].forEach(function (p) { p.dispose(); }); }
    };
    ECD.current = current;
    main.replaceChildren.apply(main, PARTS.map(function (p) { return panels[p[0]]; }).filter(Boolean));
    supplyLines();
    document.title = lesson.title + ' · ' + course.title;
    if (displays.receiver) { applied = ''; presentNow(); return; }
    showPart();
    displays.lesson(lesson.id);
  }

  /* ---------- second view: this page shows the model the whiteboard asks for ---------- */
  var wanted = null, applied = '', appliedPlay = null;
  function present(next) {
    wanted = next;
    studio.setStyle(next.style);
    if (userStep !== next.step) { userStep = next.step; applyStep(); }
    if (next.lesson !== currentId) openLesson(next.lesson);
    else if (current) presentNow(); // otherwise the lesson is still loading, and build() calls it
  }
  // A new cue sets the model from the lesson's first settings and the board point. A style or a pause changes nothing else.
  function presentNow() {
    var store = current.store, cue = [wanted.lesson, wanted.point, wanted.view, wanted.cue].join('/'), fresh = cue !== applied;
    if (fresh) {
      var base = Object.assign({}, store.defaults, start(current.id));
      var patch = studio.settings(current.id, wanted.point, base, store.defaults);
      applied = cue;
      link = wanted.view === 'rig' && patch ? wanted.point : 0;
      store.set(Object.assign(base, patch, { part: wanted.view }));
      if (current.visuals.rig.resetCamera) current.visuals.rig.resetCamera();
      showPart();
      main.scrollTop = 0;
    }
    if (!fresh && wanted.play === appliedPlay) return;
    appliedPlay = wanted.play;
    if (wanted.play === true && !stepMode() && !store.get().playing) current.player.start();
    else if (wanted.play === false && store.get().playing) store.set({ playing: false });
  }
  function lost(text) {
    generation++; // a lesson still loading must not replace the message
    if (current) { current.dispose(); current = null; ECD.current = null; }
    currentId = null;
    bridge.hidden = true;
    main.replaceChildren(h('p', { role: 'alert', text: text }));
  }

  // Every Studio lesson says which supply and which standard it uses, from the one country profile.
  function supplyLines() {
    var place = course.countries[progress.data.country];
    if (current) current.supplies.forEach(function (p) { p.textContent = place.note + ' ' + place.examples + ' ' + place.standard + ' ' + place.otherStandard; });
  }

  // Only ready lessons can be opened. Anything else goes to the first lesson.
  function route() {
    var id = root.location.hash.slice(1);
    if (!Object.hasOwn(course.ready, id)) {
      id = course.firstLesson;
      root.location.replace('#' + id);
    }
    openLesson(id);
  }

  progress.load();
  app.replaceChildren(
    h('header', { class: 'top' },
      tool('lessons', 'Lessons', 'menu', function () { fillDrawer(); drawer.showModal(); }),
      h('div', { class: 'brand' }, icon('shield', 'logo-dark'), icon('spark', 'logo-lab'), icon('bolt', 'logo-light'), h('p', {}, h('strong', {}, 'Electrical ', h('span', { text: 'Classroom' })))),
      nav, studio.picker,
      tool('settings', 'Settings', 'settings', function () { syncSettings(); settings.showModal(); }),
      tool('reset-all', 'Reset all', 'reset', resetAll)),
    bridge, main, displays.divider || '', displays.pane || '', drawer, settings, say);
  if (displays.receiver) {
    main.replaceChildren(h('p', { text: 'Connecting to the whiteboard…' }));
    root.addEventListener('pagehide', function (e) { if (!e.persisted && current) { current.dispose(); current = null; } });
    displays.receive(present, lost);
    return;
  }
  root.addEventListener('hashchange', route);
  route();
})(typeof globalThis !== 'undefined' ? globalThis : this);
