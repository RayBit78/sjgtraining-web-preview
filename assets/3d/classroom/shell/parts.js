/* ENG-EMT-001 · shell/parts.js
   Worked-calc stepper and mastery runner, which read the lesson file, and the FAQ, which reads studio/faq-data.js. */
(function (root) {
  'use strict';
  var ECD = root.ECD, h = ECD.h, M = ECD.model;

  ECD.buildCalc = function (ctx, calc, term) {
    var store = ctx.store;
    var items = calc.steps.map(function (s, i) {
      return h('li', { class: s.answer ? 'answer' : null },
        h('h3', { text: (i + 1) + '. ' + s.title }), h('p', { class: 'math', text: s.math }), h('p', { text: s.say }));
    });
    function go(n) { store.set({ calcStep: Math.max(0, Math.min(items.length - 1, n)) }); }
    var back = ECD.button('Hide last line', function () { go(store.get().calcStep - 1); });
    var next = ECD.button('Show next line', function () { go(store.get().calcStep + 1); }, { class: 'main' });
    var all = ECD.button('Show all', function () { go(items.length - 1); });

    // A lesson can bring its own sliders and live sum. The defaults are for magnetomotive force.
    var own = calc.live || {
      sliders: ['turns', 'amps'], hint: 'These sliders also set the coil in the 2D and 3D views.',
      // The same live current as the pictures, so a paused Replay reads the same in every part.
      sum: function (s) { return 'F = ' + M.mmfSum(s.turns, M.derive(s).ampsShown); }, status: M.currentStatus
    };
    var sliders = own.sliders.map(function (name) { return ECD.sliders[name](store); });
    var live = h('p', { class: 'math', 'aria-live': 'polite' }), status = h('p', { class: 'status' });
    function sync(s) {
      items.forEach(function (li, i) { li.hidden = i > s.calcStep; });
      back.disabled = s.calcStep === 0;
      next.disabled = all.disabled = s.calcStep === items.length - 1;
      sliders.forEach(function (r) { r.sync(s); });
      var text = own.sum(s), words = own.status(s);
      if (live.textContent !== text) live.textContent = text;
      if (status.textContent !== words) status.textContent = words;
    }
    var off = store.subscribe(sync);
    var el = h('div', { class: 'calc' },
      h('section', { class: 'card', 'aria-label': 'Worked example' },
        h('h2', { text: 'Worked example' }), h('p', { class: 'lead', text: calc.intro }), h('p', { text: term }),
        h('ol', { class: 'steps', 'aria-live': 'polite' }, items),
        h('div', { class: 'buttons' }, back, next, all),
        h('p', { class: 'hint', text: calc.basis })),
      h('section', { class: 'card', 'aria-label': 'Try your own numbers' },
        h('h2', { text: 'Try your own numbers' }), live, status, sliders.map(function (r) { return r.el; }),
        h('p', { class: 'hint', text: own.hint })));
    sync(store.get());
    return { el: el, dispose: off };
  };

  ECD.gradeItem = function (item, answer) {
    if (item.type === 'choice') {
      if (!answer) return { ok: false, text: 'Choose an answer first.' };
      return answer === item.answer ? { ok: true, text: item.right } : { ok: false, text: item.wrong[answer] };
    }
    if (item.type === 'pair') { // any two different right answers
      var picks = answer || [], bad = picks.filter(function (p) { return item.answers.indexOf(p) < 0; });
      if (picks.length !== 2) return { ok: false, text: !picks.length ? item.blank : picks.length < 2 ? item.one : item.many };
      if (bad.length) return { ok: false, text: 'Not quite. ' + bad.map(function (p) { return item.wrong[p]; }).join(' ') };
      return { ok: true, text: item.right };
    }
    if (item.type === 'fields') return item.grade(answer || []); // one or more numbers, marked box by box
    var r = (item.parse || M.parseMmf)(answer || '');
    if (!r.ok) return { ok: false, text: item[r.reason] };
    if (M.withinTolerance(r.value, item.expected, item.tolerance)) return { ok: true, text: item.right };
    return { ok: false, text: r.value < item.expected ? item.low : item.high };
  };

  ECD.buildCheck = function (ctx, check, isDone, toggleDone) {
    var store = ctx.store, syncs = [], seen = null;
    function save(id, patch) {
      var answers = Object.assign({}, store.get().answers);
      answers[id] = Object.assign({}, answers[id], patch);
      store.set({ answers: answers });
    }
    var cards = check.items.map(function (item, n) {
      var titleId = item.id + '-title', inputs = [], body;
      if (item.type === 'choice') {
        body = h('div', { class: 'options' }, item.options.map(function (o) {
          var input = h('input', { type: 'radio', name: item.id, value: o[0], on: { change: function () { save(item.id, { value: o[0], checked: false }); } } });
          inputs.push(input);
          return h('label', {}, input, h('span', { text: o[1] }));
        }));
      } else if (item.type === 'pair') {
        body = h('div', { class: 'options' }, item.options.map(function (o) {
          var tick = h('input', { type: 'checkbox', name: item.id, value: o[0], on: { change: function () {
            save(item.id, { value: inputs.filter(function (i) { return i.checked; }).map(function (i) { return i.value; }), checked: false });
          } } });
          inputs.push(tick);
          return h('label', {}, tick, h('span', { text: o[1] }));
        }));
      } else if (item.type === 'fields') {
        body = h('div', { class: 'fields' }, item.fields.map(function (f, i) {
          var id = item.id + '-input-' + i, cell = h('input', { type: 'text', id: id, autocomplete: 'off', spellcheck: 'false', maxlength: '40', on: {
            input: function () { save(item.id, { value: inputs.map(function (c) { return c.value; }), checked: false }); },
            keydown: function (e) { if (e.key === 'Enter') save(item.id, { checked: true }); }
          } });
          inputs.push(cell);
          return h('div', { class: 'number' }, h('label', { for: id, text: f.label + (f.unit ? ' (' + f.unit + ')' : '') }), cell);
        }));
      } else {
        var box = h('input', { type: 'text', id: item.id + '-input', autocomplete: 'off', spellcheck: 'false', maxlength: '40', on: {
          input: function () { save(item.id, { value: box.value, checked: false }); },
          keydown: function (e) { if (e.key === 'Enter') save(item.id, { checked: true }); }
        } });
        inputs.push(box);
        body = h('div', { class: 'number' }, h('label', { for: item.id + '-input', text: item.label }), box);
      }
      var mark = h('p', { class: 'feedback', role: 'status' });
      var review = ECD.button('Review Worked Calc', function () { ctx.goPart('calc'); });
      syncs.push(function (s) {
        var a = s.answers[item.id] || {}, text = '', ok = false;
        inputs.forEach(function (i, n) {
          var typed = (item.type === 'fields' ? (a.value || [])[n] : a.value) || '';
          if (i.type === 'radio') i.checked = a.value === i.value;
          else if (i.type === 'checkbox') i.checked = (a.value || []).indexOf(i.value) >= 0;
          else if (i.value !== typed) i.value = typed;
        });
        if (a.checked) { var g = ECD.gradeItem(item, a.value); text = g.text; ok = g.ok; }
        if (item.type === 'fields') inputs.forEach(function (i, n) { i.setAttribute('aria-invalid', String(!!(a.checked && g.missed[n]))); });
        if (mark.textContent !== text) mark.textContent = text;
        mark.className = 'feedback' + (text ? (ok ? ' right' : ' wrong') : '');
        review.hidden = !text;
      });
      return h('section', { class: 'card question', role: 'group', 'aria-labelledby': titleId },
        h('h2', { id: titleId, text: (n + 1) + '. ' + item.ask }), body,
        h('div', { class: 'buttons' }, ECD.button('Check answer', function () { save(item.id, { checked: true }); }, { class: 'main' }), review), mark);
    });

    var score = h('p', { class: 'lead', role: 'status' });
    var tick = ECD.button('', function () { toggleDone(); sync(store.get()); });
    function sync(s) {
      seen = s.answers;
      syncs.forEach(function (f) { f(s); });
      var right = check.items.filter(function (i) { var a = s.answers[i.id]; return a && a.checked && ECD.gradeItem(i, a.value).ok; }).length;
      var text = right + ' of ' + check.items.length + ' correct';
      if (score.textContent !== text) score.textContent = text;
      tick.textContent = isDone() ? 'Remove completed tick' : 'Mark lesson completed';
    }
    // Every change to an answer makes a new answers object, so moving pictures never re-mark the questions.
    var off = store.subscribe(function (s) { if (s.answers !== seen) sync(s); });
    var el = h('div', { class: 'check' }, h('p', { class: 'lead', text: check.intro }), cards,
      h('section', { class: 'card', 'aria-label': 'Finish' }, score,
        h('p', { text: 'You can tick this lesson off at any time. The tick stays on this device.' }), h('div', { class: 'buttons' }, tick)));
    sync(store.get());
    return { el: el, dispose: off };
  };

  // The open lesson's questions, all closed at first. The browser's own details element does the opening, so nothing is stored.
  // An answer is plain text. A new line starts a new paragraph, and a line that is only a sum is set out like the worked calc.
  function isSum(line) { return line.length <= 90 && line.indexOf('=') > 0 && !/[.?!:;,]$/.test(line); }
  ECD.buildFaq = function (id) {
    var all = ECD.faqData, given = all && Object.hasOwn(all, id) && Array.isArray(all[id]) ? all[id] : [];
    var good = given.filter(function (f) { return f && typeof f.q === 'string' && typeof f.a === 'string' && f.q.trim() && f.a.trim(); });
    if (good.length !== given.length) root.console.error('FAQ ' + id + ': ' + (given.length - good.length) + ' item(s) without a question or an answer were left out.');
    var items = good.map(function (f, n) {
      return h('details', { class: 'card faq-item' },
        h('summary', {}, h('span', { class: 'faq-n', 'aria-hidden': 'true', text: String(n + 1) }),
          h('h2', {}, h('span', { class: 'unseen', text: 'Question ' + (n + 1) + '. ' }), h('span', { text: f.q.trim() }))),
        h('div', { class: 'faq-a' }, f.a.split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean).map(function (line) {
          return h('p', { class: isSum(line) ? 'math' : null, text: line });
        })));
    });
    var el = h('div', { class: 'faq' }, h('p', { class: 'lead', text: !items.length ? 'The questions for this lesson are still to come.' :
      'Common questions about this lesson, answered in plain words. Choose a question to open or close its answer.' }), items);
    return { el: el, reset: function () { items.forEach(function (d) { d.open = false; }); } };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
