/* ENG-EMT-001 · viz2d/stills.js
   Labelled SVG stills for devices where canvas will not start. Same controls, same readouts.
   The artwork sits in <template> tags in index.html; this updates the labels, visibility and compass position. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};
  function use(box, id) {
    if (box.dataset.still !== id) {
      box.dataset.still = id;
      box.replaceChildren(document.getElementById(id).content.cloneNode(true));
    }
    return function (key, value) {
      box.querySelectorAll('[data-' + key + ']').forEach(function (n) {
        if (typeof value === 'boolean') n.style.display = value ? '' : 'none';
        else n.textContent = value;
      });
    };
  }
  // Where the compass sits on that line, in still units, and which way its red tip turns.
  function stillTrace(percent, dir) {
    var t = ECD.model.coilTrace(percent, dir), k = t.along, u = 1 - k, x, y, dx, dy;
    if (t.core) {
      x = 80 + 240 * k; y = 145; dx = 1; dy = 0;
    } else { // same corner points as the upper path in index.html
      x = 320 * u * u * u + 3 * 400 * u * u * k + 80 * k * k * k;
      y = 145 * u * u * u + 3 * 20 * u * u * k + 3 * 20 * u * k * k + 145 * k * k * k;
      dx = 3 * (u * u * (400 - 320) + 2 * u * k * (0 - 400) + k * k * (80 - 0));
      dy = 3 * (u * u * (20 - 145) + k * k * (145 - 20));
    }
    if (dir < 0) { x = 400 - x; dx = -dx; } // reversed current: the same line, mirrored end for end
    return { x: x, y: y, turn: Math.atan2(dy, dx) * 180 / Math.PI };
  }

  ECD.stills = {
    use: use,
    conductor: function (box, s) {
      var set = use(box, 'still-conductor'), c = ECD.model.derive(s).circ;
      set('dot', c > 0); set('cross', c < 0); set('acw', c > 0); set('cw', c < 0); set('on', c !== 0);
      set('text', c ? 'Field: ' + ECD.model.circulationName(c).toLowerCase() : 'No current, no field');
      set('grip', s.grip && c !== 0);
    },
    // compass is on for the 3D part only. It rides on the upper field line drawn in this still:
    // the curve outside, then the straight line back through the core.
    coil: function (box, s, compass) {
      var set = use(box, 'still-coil'), d = ECD.model.derive(s);
      set('compass', !!compass && d.circ !== 0);
      if (compass && d.circ) {
        var p = stillTrace(s.trace, d.circ);
        box.querySelector('[data-compass]').setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ') rotate(' + p.turn.toFixed(1) + ')');
      }
      set('plus', d.circ > 0); set('minus', d.circ < 0); set('on', d.circ !== 0); set('grip', d.circ !== 0 && (!!compass || s.grip));
      set('a', 'End A' + (d.poles.A ? ' · ' + d.poles.A : '')); set('b', 'End B' + (d.poles.B ? ' · ' + d.poles.B : ''));
    },
    magnets: function (box, s) {
      var set = use(box, 'still-magnets'), force = ECD.model.magnetForce(s.magnets);
      set('pair', force !== ''); set('unlike', force === 'attract'); set('like', force === 'repel'); set('p3', s.magnets === 'like' ? 'N' : 'S'); set('p4', s.magnets === 'like' ? 'S' : 'N');
      set('text', force === 'attract' ? 'Unlike poles attract' : force ? 'Like poles repel' : 'Field runs north to south outside');
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
